import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { spawn, spawnSync } from 'node:child_process';
import {
  pidFile,
  logFile,
  sessionsDir,
  configDir,
  stateDir,
  ensureDirs,
  ensureSecureFiles,
  resolveLogFile,
  clearPidFile,
  readPidInfo,
  writePidInfo,
} from '../../paths.mjs';

export function rotateLogFileIfNeeded() {
  try {
    if (!fs.existsSync(logFile)) return;
    const stat = fs.statSync(logFile);
    const MAX_SIZE = 2 * 1024 * 1024;
    if (stat.size > MAX_SIZE) {
      const KEEP_SIZE = 512 * 1024;
      const fd = fs.openSync(logFile, 'r');
      const buffer = Buffer.alloc(KEEP_SIZE);
      fs.readSync(fd, buffer, 0, KEEP_SIZE, stat.size - KEEP_SIZE);
      fs.closeSync(fd);
      const firstNewline = buffer.indexOf('\n');
      const tail = firstNewline !== -1 ? buffer.subarray(firstNewline + 1) : buffer;
      fs.writeFileSync(logFile, tail, { mode: 0o600 });
      try { fs.chmodSync(logFile, 0o600); } catch {}
    }
  } catch {}
}

export function isProcessAlive(pid) {
  try {
    if (fs.existsSync(`/proc/${pid}/status`)) {
      const status = fs.readFileSync(`/proc/${pid}/status`, 'utf8');
      if (status.includes('State:\tZ')) return false;
      return true;
    }
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function stopProcess(pid, waitMs = 3000) {
  if (!pid || !isProcessAlive(pid)) return;
  if (process.platform === 'win32') {
    try {
      spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
    } catch {}
    return;
  }
  try {
    process.kill(pid, 'SIGTERM');
  } catch {
    return;
  }

  const start = Date.now();
  while (isProcessAlive(pid) && Date.now() - start < waitMs) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
  }

  if (isProcessAlive(pid)) {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {}
  }
}

function getProcessCmdline(pid) {
  try {
    if (process.platform === 'linux' && fs.existsSync(`/proc/${pid}/cmdline`)) {
      const raw = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8');
      return raw.replace(/\0/g, ' ').trim();
    }
    const res = spawnSync('ps', ['-p', String(pid), '-o', 'args='], { stdio: 'pipe' });
    if (res.status === 0) {
      return (res.stdout.toString() || '').trim();
    }
  } catch {}
  return null;
}

function getProcessStartTime(pid) {
  try {
    if (process.platform === 'linux' && fs.existsSync(`/proc/${pid}/stat`)) {
      const statContent = fs.readFileSync(`/proc/${pid}/stat`, 'utf8');
      const lastParen = statContent.lastIndexOf(')');
      if (lastParen !== -1) {
        const fields = statContent.slice(lastParen + 2).split(' ');
        const starttimeTicks = fields[19];
        if (starttimeTicks) return `ticks:${starttimeTicks}`;
      }
    }
    const res = spawnSync('ps', ['-p', String(pid), '-o', 'lstart='], { stdio: 'pipe' });
    if (res.status === 0) {
      return (res.stdout.toString() || '').trim();
    }
  } catch {}
  return null;
}

export function isBackendProcess(pid, pidInfo = null, packageRoot = '') {
  if (!pid || !isProcessAlive(pid)) return false;

  if (process.platform === 'win32') {
    try {
      const psRes = spawnSync('powershell.exe', [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        `(Get-CimInstance Win32_Process -Filter "ProcessId = ${pid}").CommandLine`,
      ], { encoding: 'utf8', timeout: 3000 });
      if (psRes.status === 0 && psRes.stdout) {
        return psRes.stdout.trim().includes('backend.mjs');
      }
    } catch {}

    if (pidInfo && pidInfo.port) {
      try {
        const res = spawnSync(process.execPath, [
          '-e',
          `fetch("http://127.0.0.1:${pidInfo.port}/", { signal: AbortSignal.timeout(1000) }).then(r=>r.json()).then(j=>{ if (j.status==='ok') process.exit(0); else process.exit(1); }).catch(()=>process.exit(1))`,
        ], { timeout: 2000 });
        if (res.status === 0) return true;
      } catch {}
    }
    return false;
  }

  const backendScript = packageRoot ? path.join(packageRoot, 'backend.mjs') : 'backend.mjs';
  const cmdline = getProcessCmdline(pid);
  if (!cmdline || (!cmdline.includes(backendScript) && !cmdline.includes('backend.mjs'))) {
    return false;
  }
  if (pidInfo && pidInfo.startTime) {
    const currentStartTime = getProcessStartTime(pid);
    if (currentStartTime && currentStartTime !== pidInfo.startTime) {
      return false;
    }
  }
  return true;
}

function getSessionFilePath(pid = process.pid) {
  return path.join(sessionsDir, `${pid}.json`);
}

function cleanupDeadSessions() {
  try {
    if (!fs.existsSync(sessionsDir)) return;
    const entries = fs.readdirSync(sessionsDir);
    for (const entry of entries) {
      if (!entry.endsWith('.json')) continue;
      const sFile = path.join(sessionsDir, entry);
      try {
        const session = JSON.parse(fs.readFileSync(sFile, 'utf8'));
        if (!session.pid || !isProcessAlive(session.pid)) {
          fs.unlinkSync(sFile);
        }
      } catch {
        try { fs.unlinkSync(sFile); } catch {}
      }
    }
  } catch {}
}

export function registerSession() {
  cleanupDeadSessions();
  try {
    ensureDirs();
    const sFile = getSessionFilePath(process.pid);
    fs.writeFileSync(sFile, JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }, null, 2), { mode: 0o600 });
  } catch {}
}

export function unregisterSession() {
  try {
    const sFile = getSessionFilePath(process.pid);
    if (fs.existsSync(sFile)) fs.unlinkSync(sFile);
  } catch {}
}

export function getOtherActiveSessionCount() {
  cleanupDeadSessions();
  try {
    if (!fs.existsSync(sessionsDir)) return 0;
    const entries = fs.readdirSync(sessionsDir);
    let count = 0;
    for (const entry of entries) {
      if (!entry.endsWith('.json')) continue;
      const sessionPid = Number(entry.slice(0, -5));
      if (sessionPid === process.pid) continue;
      if (isProcessAlive(sessionPid)) count++;
    }
    return count;
  } catch {
    return 0;
  }
}

export function stopRunningBackend({ packageRoot = '', quiet = false } = {}) {
  const info = readPidInfo();
  let stoppedPid = null;
  if (info && info.pid) {
    if (isBackendProcess(info.pid, info, packageRoot)) {
      if (!quiet) process.stderr.write(`[ny-cli] stopping running backend (PID ${info.pid})...\n`);
      stopProcess(info.pid);
      stoppedPid = info.pid;
      if (!quiet) process.stderr.write(`[ny-cli] stopped backend (PID ${info.pid})\n`);
    } else if (!quiet) {
      process.stderr.write(`[ny-cli] PID file points to stale process (PID ${info.pid}), clearing stale PID file\n`);
    }
  }
  try { fs.unlinkSync(pidFile); } catch {}
  try {
    if (fs.existsSync(sessionsDir)) {
      for (const entry of fs.readdirSync(sessionsDir)) {
        try { fs.unlinkSync(path.join(sessionsDir, entry)); } catch {}
      }
    }
  } catch {}
  return stoppedPid;
}

export async function checkHealth(port) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(1000) });
    if (res.ok) return await res.json();
    return null;
  } catch {
    return null;
  }
}

async function isPortFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.on('error', () => resolve(false));
    server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)));
  });
}

async function findFreePort(preferred = 43201) {
  if (await isPortFree(preferred)) return preferred;
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}

export function checkDirectoryPermissions({ quiet = false } = {}) {
  if (quiet) return;
  const dirs = [
    { name: 'Configuration', path: configDir },
    { name: 'State', path: stateDir },
  ];
  for (const d of dirs) {
    if (fs.existsSync(d.path)) {
      try {
        fs.accessSync(d.path, fs.constants.R_OK | fs.constants.W_OK);
      } catch (err) {
        process.stderr.write(`[ny-cli] warning: ${d.name} directory '${d.path}' is not writable (${err.message}).\n`);
        if (process.platform === 'win32') {
          process.stderr.write(`[ny-cli] hint: verify write permissions for your user account.\n`);
        } else {
          process.stderr.write(`[ny-cli] hint: sudo chown -R $USER:$USER "${d.path}"\n`);
        }
      }
    }
  }
}

function startBackendProcess(port, packageRoot, pkgVersion) {
  rotateLogFileIfNeeded();
  const backendPath = path.join(packageRoot, 'backend.mjs');
  const targetLog = resolveLogFile();
  let logFd;
  try {
    logFd = fs.openSync(targetLog, 'a', 0o600);
  } catch {
    logFd = 'ignore';
  }

  const child = spawn(process.execPath, [backendPath], {
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', logFd, logFd],
    detached: true,
  });
  if (typeof logFd === 'number') {
    try { fs.closeSync(logFd); } catch {}
  }
  child.unref();

  writePidInfo({
    pid: child.pid,
    port,
    version: pkgVersion,
    startedAt: new Date().toISOString(),
    startTime: getProcessStartTime(child.pid),
  });
  return child;
}

async function waitForBackendReady(port, maxWaitMs = 15000, child = null) {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    if (child && !isProcessAlive(child.pid)) {
      return { ready: false, exitedEarly: true };
    }
    const health = await checkHealth(port);
    if (health && health.status === 'ok') {
      return { ready: true };
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  return { ready: false, timeout: true };
}

/**
 * Ensures the local ny-cli backend is running and matches pkgVersion.
 * All progress chatter goes strictly to stderr (silenced when quiet=true).
 */
export async function ensureBackendReady({ packageRoot, pkgVersion, quiet = false }) {
  checkDirectoryPermissions({ quiet });
  ensureDirs();
  ensureSecureFiles();
  rotateLogFileIfNeeded();

  const pidInfo = readPidInfo();
  let chosenPort = pidInfo?.port || 43201;
  let backendStartedByUs = null;

  if (pidInfo && pidInfo.pid && isBackendProcess(pidInfo.pid, pidInfo, packageRoot)) {
    const health = await checkHealth(chosenPort);
    if (!health || health.version !== pkgVersion) {
      if (!quiet) {
        process.stderr.write(`[ny-cli] replacing backend v${health?.version || 'unknown'} with v${pkgVersion}...\n`);
      }
      stopProcess(pidInfo.pid);
      clearPidFile();
      chosenPort = await findFreePort(43201);
      backendStartedByUs = startBackendProcess(chosenPort, packageRoot, pkgVersion);
    }
  } else {
    clearPidFile();
    chosenPort = await findFreePort(43201);
    backendStartedByUs = startBackendProcess(chosenPort, packageRoot, pkgVersion);
  }

  registerSession();

  if (backendStartedByUs && !quiet) {
    process.stderr.write(`[ny-cli] starting backend on port ${chosenPort}...`);
  }

  const healthResult = await waitForBackendReady(chosenPort, 15000, backendStartedByUs);
  if (!healthResult.ready) {
    if (backendStartedByUs && !quiet) process.stderr.write(' failed!\n');
    const targetLog = resolveLogFile();
    let logTail = '';
    if (fs.existsSync(targetLog)) {
      const lines = fs.readFileSync(targetLog, 'utf8').trim().split('\n');
      logTail = lines.slice(-15).join('\n');
    }
    if (backendStartedByUs) {
      stopProcess(backendStartedByUs.pid);
      clearPidFile();
    }
    unregisterSession();
    const err = new Error(
      healthResult.exitedEarly
        ? `Backend process (PID ${backendStartedByUs?.pid}) exited prematurely`
        : `Backend failed to start on port ${chosenPort} within 15s`
    );
    err.logTail = logTail;
    throw err;
  }

  if (backendStartedByUs && !quiet) process.stderr.write(' ready.\n');

  const cleanup = () => {
    unregisterSession();
    if (getOtherActiveSessionCount() > 0) return;
    const info = readPidInfo();
    const pidToStop = backendStartedByUs ? backendStartedByUs.pid : info?.pid;
    if (pidToStop && isBackendProcess(pidToStop, info, packageRoot)) {
      stopProcess(pidToStop, 2000);
      clearPidFile();
    }
  };

  return { port: chosenPort, backendStartedByUs, cleanup };
}

export async function fetchBackendJson(port, apiPath, timeoutMs = 20000) {
  const res = await fetch(`http://127.0.0.1:${port}${apiPath}`, {
    signal: AbortSignal.timeout(timeoutMs),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body?.success === false) {
    const err = new Error(body?.error || body?.message || `Backend HTTP ${res.status}`);
    err.status = res.status;
    err.data = body;
    throw err;
  }
  return body?.data !== undefined ? body.data : body;
}
