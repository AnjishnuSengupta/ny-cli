import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

/**
 * Generates a unique mpv JSON IPC socket/pipe path for the current platform.
 * @returns {string}
 */
export function getMpvIpcSocketPath() {
  const id = `${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
  if (process.platform === 'win32') {
    return `\\\\.\\pipe\\ny-cli-mpv-${id}`;
  }
  return path.join(os.tmpdir(), `ny-cli-mpv-${id}.sock`);
}

/**
 * Formats seconds as M:SS or H:MM:SS.
 * @param {number} seconds
 * @returns {string}
 */
export function formatTimestamp(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/**
 * Computes integer completion percentage 0..100.
 * @param {number} watchTime
 * @param {number} duration
 * @returns {number}
 */
export function computeWatchPercent(watchTime, duration) {
  const dur = Number(duration) || 0;
  const pos = Number(watchTime) || 0;
  if (dur <= 0 || pos <= 0) return 0;
  return Math.min(100, Math.round((pos / dur) * 100));
}

/**
 * Returns integer start time in seconds when resuming is meaningful (> 2s, matching nyanimev2),
 * otherwise 0.
 * @param {number} [watchTime]
 * @param {number} [duration]
 * @returns {number}
 */
export function shouldResumeAt(watchTime, duration = 0) {
  const pos = Math.floor(Number(watchTime) || 0);
  if (pos <= 2) return 0;
  const dur = Math.floor(Number(duration) || 0);
  if (dur > 0 && pos >= dur) return Math.max(0, dur - 5);
  return pos;
}

/**
 * Force-kills a child process across platforms.
 * @param {import('node:child_process').ChildProcess | null | undefined} proc
 */
function forceKillProcess(proc) {
  if (!proc?.pid) return;
  try {
    if (os.platform() === 'win32') {
      spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      process.kill(proc.pid, 'SIGKILL');
    }
  } catch {}
}

/**
 * Removes POSIX IPC socket file if it exists.
 * @param {string} socketPath
 */
function removeSocketFile(socketPath) {
  if (!socketPath || process.platform === 'win32') return;
  try {
    if (fs.existsSync(socketPath)) fs.unlinkSync(socketPath);
  } catch {}
}

/**
 * @typedef {{ watchTime: number; duration: number; eof: boolean }} MpvPlaybackState
 * @typedef {{
 *   getState: () => MpvPlaybackState;
 *   queryNow: () => Promise<MpvPlaybackState>;
 *   stopPlayerGracefully: () => Promise<MpvPlaybackState>;
 *   cleanup: () => void;
 * }} MpvProgressTracker
 */

/**
 * Attaches a JSON IPC observer to a spawned mpv process to track `time-pos`, `duration`,
 * and natural EOF completion. Guarantees `onClose` fires at most once when the process exits
 * and safely cleans up the IPC socket file.
 *
 * @param {{
 *   proc: import('node:child_process').ChildProcess;
 *   socketPath: string;
 *   initialWatchTime?: number;
 *   initialDuration?: number;
 *   pollMs?: number;
 *   flushIntervalMs?: number;
 *   onProgress?: (state: MpvPlaybackState & { final: boolean }) => void;
 *   onClose?: (state: MpvPlaybackState) => void;
 * }} opts
 * @returns {MpvProgressTracker}
 */
export function attachMpvProgressTracker(opts) {
  const {
    proc,
    socketPath,
    initialWatchTime = 0,
    initialDuration = 0,
    pollMs = 2000,
    flushIntervalMs = 15000,
    onProgress,
    onClose,
  } = opts;

  let watchTime = Math.max(0, Number(initialWatchTime) || 0);
  let duration = Math.max(0, Number(initialDuration) || 0);
  let eof = false;

  let socket = null;
  let connected = false;
  let recvBuffer = '';
  let reqId = 1;
  /** @type {Map<number, { prop: string; resolve: (v: unknown) => void; timer: ReturnType<typeof setTimeout> }>} */
  const pending = new Map();

  let retryTimer = null;
  let pollTimer = null;
  let closed = false;
  let finalized = false;
  let connectAttempts = 0;
  const maxConnectAttempts = 400; // ~60s at 150ms

  let lastFlushTime = Date.now();
  let lastFlushPos = watchTime;

  const getState = () => {
    const dur = duration > 0 ? Math.floor(duration) : 0;
    const rawPos = Math.max(0, Math.floor(watchTime));
    const clampedPos = dur > 0 ? Math.min(dur, rawPos) : rawPos;
    return { watchTime: clampedPos, duration: dur, eof };
  };

  const maybeFlushProgress = () => {
    if (!onProgress || closed) return;
    const now = Date.now();
    const state = getState();
    if (state.watchTime <= 0 && state.duration <= 0) return;
    if (Math.abs(state.watchTime - lastFlushPos) >= 5 && now - lastFlushTime >= flushIntervalMs) {
      lastFlushTime = now;
      lastFlushPos = state.watchTime;
      try {
        onProgress({ ...state, final: false });
      } catch {}
    }
  };

  const resolveAllPending = () => {
    for (const [, entry] of pending) {
      clearTimeout(entry.timer);
      entry.resolve(undefined);
    }
    pending.clear();
  };

  const handleMessage = (msg) => {
    if (!msg || typeof msg !== 'object') return;

    if (msg.event === 'end-file') {
      if (msg.reason === 'eof') {
        eof = true;
        if (duration > 0) {
          watchTime = duration;
        }
      }
      return;
    }

    if (typeof msg.request_id === 'number' && pending.has(msg.request_id)) {
      const entry = pending.get(msg.request_id);
      pending.delete(msg.request_id);
      clearTimeout(entry.timer);

      if (msg.error === 'success') {
        if (entry.prop === 'time-pos' && typeof msg.data === 'number' && Number.isFinite(msg.data) && msg.data >= 0) {
          watchTime = msg.data;
          maybeFlushProgress();
        } else if (entry.prop === 'duration' && typeof msg.data === 'number' && Number.isFinite(msg.data) && msg.data > 0) {
          duration = msg.data;
          if (eof) watchTime = duration;
          maybeFlushProgress();
        }
      }
      entry.resolve(msg.data);
    }
  };

  const sendGetProperty = (prop, timeoutMs = 400) => {
    return new Promise((resolve) => {
      if (!socket || !connected || socket.destroyed || !socket.writable) {
        resolve(undefined);
        return;
      }
      const id = reqId++;
      const timer = setTimeout(() => {
        if (pending.has(id)) {
          pending.delete(id);
          resolve(undefined);
        }
      }, timeoutMs);
      pending.set(id, { prop, resolve, timer });
      try {
        socket.write(`${JSON.stringify({ command: ['get_property', prop], request_id: id })}\n`);
      } catch {
        clearTimeout(timer);
        pending.delete(id);
        resolve(undefined);
      }
    });
  };

  const queryNow = async (timeoutMs = 300) => {
    if (connected && socket && !socket.destroyed && socket.writable) {
      await Promise.allSettled([
        sendGetProperty('duration', timeoutMs),
        sendGetProperty('time-pos', timeoutMs),
      ]);
    }
    return getState();
  };

  const pollOnce = () => {
    if (closed || !connected) return;
    void sendGetProperty('duration', 500);
    void sendGetProperty('time-pos', 500);
  };

  const cleanup = () => {
    closed = true;
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    resolveAllPending();
    if (socket && !socket.destroyed) {
      try { socket.destroy(); } catch {}
    }
    connected = false;
    removeSocketFile(socketPath);
  };

  const finalize = () => {
    if (finalized) return;
    finalized = true;
    const state = getState();
    cleanup();
    if (onClose) {
      try {
        onClose(state);
      } catch {}
    }
  };

  const scheduleReconnect = () => {
    if (closed || finalized) return;
    if (connectAttempts >= maxConnectAttempts) return;
    connectAttempts++;
    retryTimer = setTimeout(tryConnect, 150);
    if (retryTimer.unref) retryTimer.unref();
  };

  const tryConnect = () => {
    if (closed || finalized) return;
    if (process.platform !== 'win32' && !fs.existsSync(socketPath)) {
      scheduleReconnect();
      return;
    }

    const client = net.createConnection(socketPath);
    socket = client;
    recvBuffer = '';

    client.on('connect', () => {
      if (closed) {
        client.destroy();
        return;
      }
      connected = true;
      pollOnce();
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = setInterval(pollOnce, pollMs);
      if (pollTimer.unref) pollTimer.unref();
    });

    client.on('data', (chunk) => {
      recvBuffer += chunk.toString('utf8');
      let nlIdx;
      while ((nlIdx = recvBuffer.indexOf('\n')) !== -1) {
        const line = recvBuffer.slice(0, nlIdx).trim();
        recvBuffer = recvBuffer.slice(nlIdx + 1);
        if (!line) continue;
        try {
          handleMessage(JSON.parse(line));
        } catch {}
      }
    });

    client.on('error', () => {
      connected = false;
      resolveAllPending();
      if (!closed && !finalized) {
        if (pollTimer) {
          clearInterval(pollTimer);
          pollTimer = null;
        }
        scheduleReconnect();
      }
    });

    client.on('close', () => {
      connected = false;
      resolveAllPending();
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    });
  };

  proc.once('exit', () => {
    // Allow brief drain in case mpv sent end-file right before exiting
    setTimeout(finalize, 20);
  });
  proc.once('close', finalize);

  tryConnect();

  const stopPlayerGracefully = async () => {
    if (finalized) return getState();
    const state = await queryNow(300);
    if (socket && connected && !socket.destroyed && socket.writable) {
      try {
        socket.write(`${JSON.stringify({ command: ['quit'] })}\n`);
      } catch {}
    }

    const alreadyExited = proc.exitCode !== null || proc.signalCode !== null;
    if (!alreadyExited && proc.pid) {
      await new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(killTimer);
          resolve(undefined);
        };
        const killTimer = setTimeout(() => {
          forceKillProcess(proc);
          setTimeout(finish, 80);
        }, 500);
        if (killTimer.unref) killTimer.unref();
        proc.once('exit', finish);
      });
    }

    finalize();
    return getState().watchTime > 0 || getState().duration > 0 ? getState() : state;
  };

  return {
    getState,
    queryNow,
    stopPlayerGracefully,
    cleanup,
  };
}
