#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { spawnSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { configDir, stateDir, configFile, authFile, historyFile, ensureDirs, resolvePidFile, readPidInfo } from './paths.mjs';
import { loadConfig } from './config.mjs';
import { httpFetch } from './net.mjs';
import { resolveHost, getLayerFailures, resolveDoH, resolveUdp, recordLayerFailure } from './dns.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function findFreePort(preferred = 43299) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.on('error', () => {
      const s2 = net.createServer();
      s2.unref();
      s2.listen(0, '127.0.0.1', () => {
        const port = s2.address().port;
        s2.close(() => resolve(port));
      });
    });
    server.listen(preferred, '127.0.0.1', () => {
      server.close(() => resolve(preferred));
    });
  });
}

function checkTool(cmd) {
  const candidates = process.platform === 'win32'
    ? (cmd === 'webtorrent' ? ['webtorrent.cmd', 'webtorrent'] : [cmd, `${cmd}.exe`, `${cmd}.cmd`])
    : [cmd];
  const flag = cmd === 'ffmpeg' ? '-version' : '--version';
  for (const bin of candidates) {
    try {
      const res = spawnSync(bin, [flag], {
        stdio: 'pipe',
        shell: process.platform === 'win32' && bin.endsWith('.cmd'),
      });
      if (res.status === 0) {
        const line = (res.stdout.toString() || res.stderr.toString()).trim().split('\n')[0];
        return { present: true, info: line.slice(0, 45) };
      }
    } catch {}
  }
  return { present: false };
}

function isWritable(dir) {
  try {
    ensureDirs();
    const testFile = path.join(dir, `.doctor-write-test-${Date.now()}`);
    fs.writeFileSync(testFile, 'test');
    fs.unlinkSync(testFile);
    return true;
  } catch {
    return false;
  }
}

async function testEndpoint(url, options = {}) {
  try {
    const res = await httpFetch(url, {
      ...options,
      signal: AbortSignal.timeout( options.timeout || 6000 ),
    });
    if (res.ok) {
      return { ok: true, status: res.status, message: `reachable (${res.status} OK)` };
    }
    const raw = await res.text().catch(() => '');
    const snippet = raw.slice(0, 200).replace(/\s+/g, ' ').trim();
    return {
      ok: false,
      status: res.status,
      message: `HTTP ${res.status}${snippet ? ` (${snippet})` : ''}`,
    };
  } catch (err) {
    const cause = err.cause?.code || err.cause?.message || err.code || err.message || 'unknown error';
    return { ok: false, status: 0, message: `network error: ${cause}` };
  }
}

async function testBackend(pkgVersion) {
  // 1. Check if backend is already running via pidInfo
  const info = readPidInfo();
  if (info && info.port) {
    try {
      const res = await fetch(`http://127.0.0.1:${info.port}/`, {
        signal: AbortSignal.timeout(2000),
      }).catch(() => null);
      if (res && res.ok) {
        const body = await res.json().catch(() => ({}));
        return {
          ok: body.version === pkgVersion,
          message: `running on port ${info.port} (reported v${body.version || 'unknown'})`,
          version: body.version,
        };
      }
    } catch {}
  }

  // 2. Start a temporary backend on a free port
  const freePort = await findFreePort();
  const backendScript = path.join(__dirname, 'backend.mjs');
  let child = null;
  try {
    child = spawn(process.execPath, [backendScript], {
      env: { ...process.env, PORT: String(freePort) },
      stdio: 'pipe',
    });

    const start = Date.now();
    let healthy = false;
    let reportedVersion = null;

    while (Date.now() - start < 8000) {
      try {
        const res = await fetch(`http://127.0.0.1:${freePort}/`, {
          signal: AbortSignal.timeout(1000),
        });
        if (res.ok) {
          const data = await res.json();
          healthy = true;
          reportedVersion = data.version;
          break;
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 200));
    }

    if (healthy) {
      return {
        ok: reportedVersion === pkgVersion,
        message: `started successfully on port ${freePort} (reported v${reportedVersion})`,
        version: reportedVersion,
      };
    } else {
      return { ok: false, message: 'failed to start or respond to health check within 8s' };
    }
  } catch (err) {
    return { ok: false, message: `launch error: ${err.message}` };
  } finally {
    if (child) {
      try { child.kill('SIGKILL'); } catch {}
    }
  }
}

export async function runDoctor(options = {}) {
  const jsonMode = Boolean(options.json);
  const colorPref = options.color || 'auto';
  const useColor =
    !jsonMode &&
    (colorPref === 'always' ||
      (colorPref === 'auto' &&
        Boolean(process.stdout.isTTY) &&
        !(process.env.NO_COLOR && process.env.NO_COLOR !== '') &&
        process.env.TERM !== 'dumb'));
  const c = (code, txt) => (useColor ? `\x1b[${code}m${txt}\x1b[0m` : txt);
  const log = (msg = '') => {
    if (!jsonMode) console.log(msg);
  };

  log(c('1;35', '◈ ny-cli doctor'));
  log(c('2', '─'.repeat(40)));

  let hasFatalError = false;
  const checks = [];
  const remediations = [];

  // 1. Package version
  let pkgVersion = 'unknown';
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
    pkgVersion = pkg.version;
  } catch {}
  log(`Package Version: ${pkgVersion}`);

  // 2. Node version
  const nodeVersion = process.version;
  const [major] = process.versions.node.split('.').map(Number);
  const nodeSupported = major >= 22;
  checks.push({ name: 'node', ok: nodeSupported, value: nodeVersion, required: '>=22.0.0' });
  if (nodeSupported) {
    log(`Node.js:         ${nodeVersion} ${c('32', '(supported: >=22.0.0)')}`);
  } else {
    log(`Node.js:         ${nodeVersion} ${c('1;31', '(UNSUPPORTED: needs >=22.0.0)')}`);
    remediations.push('Upgrade Node.js to >= 22.0.0');
    hasFatalError = true;
  }

  // 3. UI Runtime
  const uiRuntime = `node (${nodeVersion})`;
  log(`UI Runtime:      ${uiRuntime}`);

  // 4. Directories
  ensureDirs();
  const configWritable = isWritable(configDir);
  const stateWritable = isWritable(stateDir);
  checks.push({ name: 'configDir', ok: configWritable, path: configDir });
  checks.push({ name: 'stateDir', ok: stateWritable, path: stateDir });
  log(`Config Dir:      ${configDir} (${configWritable ? c('32', 'writable') : c('1;31', 'NOT WRITABLE')})`);
  log(`State Dir:       ${stateDir} (${stateWritable ? c('32', 'writable') : c('1;31', 'NOT WRITABLE')})`);
  if (!configWritable || !stateWritable) {
    hasFatalError = true;
    const fix = process.platform === 'win32'
      ? `Grant Full Control over "${configDir}" and "${stateDir}"`
      : `sudo chown -R $USER:$USER "${configDir}" "${stateDir}"`;
    remediations.push(fix);
    log(`  ${c('1;33', '[!] Permission issue: Directories are not writable.')}`);
    log(`  ${c('1;36', `[!] Fix: ${fix}`)}`);
  }

  // Check file permissions for sensitive files
  const sensitiveChecks = [
    { name: 'Config file', path: configFile },
    { name: 'Auth credentials', path: authFile },
    { name: 'Watch history', path: historyFile },
  ];
  const permissionWarnings = [];
  for (const item of sensitiveChecks) {
    if (fs.existsSync(item.path)) {
      try {
        const stat = fs.statSync(item.path);
        const mode = stat.mode & 0o777;
        const isLoose = (stat.mode & 0o077) !== 0;
        if (isLoose) {
          const msg = `${item.name} (${item.path}) has loose permissions (0${mode.toString(8)}), expected 0600`;
          permissionWarnings.push(msg);
          log(`  ${c('33', `WARNING: ${msg}!`)}`);
        }
      } catch {}
    }
  }
  const authConfigured = fs.existsSync(authFile) && fs.readFileSync(authFile, 'utf8').trim().length > 0;
  checks.push({ name: 'auth', ok: true, configured: authConfigured, source: authConfigured ? 'file' : 'guest' });

  // 5. DNS Resolution & Layer Diagnostics
  const config = loadConfig();
  const dnsMode = config.dns || process.env.NY_DNS || 'cloudflare-doh';
  log(`DNS Mode:        ${dnsMode}`);

  log('\nChecking DNS Layers:');
  const testHost = 'cloudflare.com';
  const dnsResults = {};

  for (const [label, fn] of [
    ['doh_1_1_1_1', () => resolveDoH(testHost, 0, '1.1.1.1')],
    ['doh_8_8_8_8', () => resolveDoH(testHost, 0, '8.8.8.8')],
    ['udp_cloudflare', () => resolveUdp(testHost, 0, ['1.1.1.1', '1.0.0.1'])],
  ]) {
    try {
      const res = await fn();
      dnsResults[label] = { ok: true, address: res[0]?.address };
      log(`  ${label.padEnd(16)} ${c('32', 'PASS')} (${res[0]?.address})`);
    } catch (err) {
      recordLayerFailure(label, err);
      dnsResults[label] = { ok: false, error: err.message };
      log(`  ${label.padEnd(16)} ${c('31', 'FAIL')} (${err.message})`);
    }
  }

  // Configured resolution
  try {
    const dnsRes = await resolveHost(testHost, { mode: dnsMode });
    dnsResults.active = { ok: true, mode: dnsRes.mode, address: dnsRes.address, timeMs: dnsRes.timeMs };
    log(`  Active (${dnsMode}): ${c('32', 'PASS')} via ${dnsRes.mode} (${dnsRes.address} in ${dnsRes.timeMs}ms)`);
  } catch (err) {
    dnsResults.active = { ok: false, mode: dnsMode, error: err.message };
    log(`  Active (${dnsMode}): ${c('31', 'FAIL')} (${err.message})`);
    hasFatalError = true;
  }
  checks.push({ name: 'dns', ok: Boolean(dnsResults.active?.ok), mode: dnsMode, layers: dnsResults });

  const failures = getLayerFailures();
  const failureEntries = Object.entries(failures);
  if (failureEntries.length > 0) {
    log('  Failed DNS Layers (cached 60s cooldown):');
    for (const [layer, info] of failureEntries) {
      log(`    - ${layer}: ${info.error}`);
    }
  }

  // 6. Backend check
  log('\nChecking Backend:');
  const backendResult = await testBackend(pkgVersion);
  checks.push({ name: 'backend', ...backendResult });
  if (backendResult.ok) {
    log(`  Backend:       ${c('32', 'PASS')} - ${backendResult.message}`);
  } else {
    log(`  Backend:       ${c('31', 'FAIL')} - ${backendResult.message}`);
    hasFatalError = true;
  }

  // 7. Network Endpoints
  log('\nChecking Network Endpoints:');
  const anilistResult = await testEndpoint('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query: '{ Media(id: 1) { id } }' }),
  });
  log(`  AniList:       ${anilistResult.message}`);

  const jikanResult = await testEndpoint('https://api.jikan.moe/v4/anime/1');
  log(`  Jikan:         ${jikanResult.message}`);

  const kitsuResult = await testEndpoint('https://kitsu.io/api/edge/anime?page[limit]=1');
  log(`  Kitsu:         ${kitsuResult.message}`);

  const anikotoResult = await testEndpoint('https://ani-koto-api-three.vercel.app/api');
  log(`  AniKoto:       ${anikotoResult.message}`);

  const endpoints = { anilist: anilistResult, jikan: jikanResult, kitsu: kitsuResult, anikoto: anikotoResult };
  const anyMetadataOk = anilistResult.ok || jikanResult.ok || kitsuResult.ok || anikotoResult.ok;
  if (!anyMetadataOk) {
    log('  WARNING: All external metadata providers failed (upstream outages).');
    log('  NOTE: Local system is healthy, but anime discovery requires upstream recovery or a configured Relay.');
  }

  // Relay (if configured)
  const relayUrl = config.relayUrl || process.env.NY_RELAY_URL;
  if (!relayUrl) {
    log('  Relay:         not configured (optional)');
  } else {
    const relayResult = await testEndpoint(relayUrl);
    endpoints.relay = relayResult;
    log(`  Relay (${relayUrl}): ${relayResult.message}`);
    if (!relayResult.ok) {
      hasFatalError = true;
    }
  }
  checks.push({ name: 'endpoints', ok: anyMetadataOk, details: endpoints });

  // 8. Media Tools
  log('\nChecking Media Tools:');
  const mpv = checkTool('mpv');
  const vlc = checkTool('vlc');
  const ffmpeg = checkTool('ffmpeg');
  const ytdlp = checkTool('yt-dlp');
  const webtorrent = checkTool('webtorrent');
  const chafa = checkTool('chafa');
  const syncplay = checkTool('syncplay');

  log(`  mpv:           ${mpv.present ? `installed (${mpv.info})` : 'not installed (recommended)'}`);
  log(`  vlc:           ${vlc.present ? `installed (${vlc.info})` : 'not installed'}`);
  log(`  ffmpeg:        ${ffmpeg.present ? `installed (${ffmpeg.info})` : 'not installed'}`);
  log(`  chafa:         ${chafa.present ? `installed (${chafa.info}) (artwork)` : 'not installed (optional, artwork fallback used)'}`);
  log(`  yt-dlp:        ${ytdlp.present ? `installed (${ytdlp.info}) (optional)` : 'not installed (optional)'}`);
  log(`  webtorrent:    ${webtorrent.present ? `installed (${webtorrent.info}) (optional, needed for torrents)` : 'not installed (optional, needed for torrents)'}`);
  log(`  syncplay:      ${syncplay.present ? `installed (${syncplay.info}) (optional, watch with friends)` : 'not installed (optional, watch with friends)'}`);

  if (!mpv.present && !vlc.present) {
    remediations.push('Install mpv (recommended) or vlc for video playback');
    log(`  ${c('33', 'WARNING: Neither mpv nor vlc was found. Playback will fail without a video player.')}`);
  }
  checks.push({
    name: 'mediaTools',
    ok: mpv.present || vlc.present,
    tools: { mpv, vlc, ffmpeg, chafa, ytdlp, webtorrent, syncplay },
  });

  if (jsonMode) {
    console.log(JSON.stringify({
      ok: !hasFatalError,
      version: pkgVersion,
      node: nodeVersion,
      auth: { configured: authConfigured },
      checks,
      permissionWarnings,
      remediations,
    }, null, 2));
    return hasFatalError ? 1 : 0;
  }

  log('\n' + c('2', '─'.repeat(40)));
  if (hasFatalError) {
    log(c('1;31', 'Doctor result: FAIL (one or more required checks failed)'));
    return 1;
  } else {
    log(c('1;32', 'Doctor result: PASS (all required checks passed)'));
    return 0;
  }
}

function isMain() {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
  } catch {
    return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  }
}

if (isMain()) {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const colorArg = args.find((a) => a.startsWith('--color='))?.split('=')[1] || (args.includes('--no-color') ? 'never' : 'auto');
  runDoctor({ json, color: colorArg })
    .then((code) => process.exit(code))
    .catch((err) => {
      if (json) {
        console.error(JSON.stringify({ ok: false, error: { code: 'DOCTOR_FATAL', message: err.message } }));
      } else {
        console.error('Doctor fatal error:', err.message || err);
      }
      process.exit(1);
    });
}
