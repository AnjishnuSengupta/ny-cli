import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

import { parseArgv } from '../bin/lib/parser.mjs';
import { pickFields, sanitizeTerminalText, suggestMatch } from '../bin/lib/term.mjs';
import { buildPlayerCommandArgs, sortSubtitleTracks } from '../bin/lib/commands.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BIN = path.join(ROOT, 'bin', 'ny-cli.mjs');

async function importTsModule(relPath) {
  const cacheRoot = path.join(ROOT, 'node_modules', '.cache', 'ny-cli-test');
  fs.mkdirSync(cacheRoot, { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(cacheRoot, 'ts-'));
  const outFile = path.join(tmpDir, 'mod.mjs');
  await esbuild.build({
    entryPoints: [path.join(ROOT, relPath)],
    outfile: outFile,
    bundle: true,
    platform: 'node',
    format: 'esm',
    packages: 'external',
  });
  const mod = await import(`${pathToFileURL(outFile).href}?t=${Date.now()}`);
  return { mod, cleanup: () => fs.rmSync(tmpDir, { recursive: true, force: true }) };
}

test('parseArgv supports POSIX flags, --flag=value, bundling, and -- separator', () => {
  const res = parseArgv(['search', '-qf', '--limit=5', '--fields', 'id,title', '--', '--weird-title']);
  assert.equal(res.error, null);
  assert.deepEqual(res.positionals, ['search', '--weird-title']);
  assert.equal(res.flags.quiet, true);
  assert.equal(res.flags.force, true);
  assert.equal(res.flags.limit, 5);
  assert.deepEqual(res.flags.fields, ['id', 'title']);
});

test('parseArgv rejects unknown flags cleanly', () => {
  const res = parseArgv(['--nonexistent-flag']);
  assert.ok(res.error);
  assert.equal(res.unknownFlag, '--nonexistent-flag');
});

test('sanitizeTerminalText neutralizes ESC, C0, C1, and bidi overrides (verified on bytes)', () => {
  const dirty = 'Anime\x1b[2J\x07\u0085\u202eTitle';
  const clean = sanitizeTerminalText(dirty);
  const bytes = Array.from(Buffer.from(clean, 'utf8'));
  assert.equal(bytes.includes(0x1b), false, 'raw ESC byte must not survive');
  assert.equal(bytes.includes(0x07), false, 'BEL byte must not survive');
  assert.equal(clean.includes('\u0085'), false, 'C1 NEL must not survive');
  assert.equal(clean.includes('\u202e'), false, 'bidi override must not survive');
  assert.ok(clean.includes('Anime\\x1b[2JTitle'));
});

test('pickFields and suggestMatch behave deterministically', () => {
  assert.deepEqual(pickFields({ id: '1', title: 'Frieren', extra: 9 }, ['id', 'title']), {
    id: '1',
    title: 'Frieren',
  });
  assert.equal(suggestMatch('serch', ['search', 'browse', 'doctor']), 'search');
});

test('CLI: --help and --version exit 0 with clean stdout', () => {
  const h = spawnSync(process.execPath, [BIN, '--help'], { encoding: 'utf8' });
  assert.equal(h.status, 0);
  assert.equal(h.stderr, '');
  assert.ok(h.stdout.includes('ny-cli'));
  assert.ok(h.stdout.includes('EXIT CODES'));

  const v = spawnSync(process.execPath, [BIN, '--version'], { encoding: 'utf8' });
  assert.equal(v.status, 0);
  assert.match(v.stdout.trim(), /^ny-cli v\d+\.\d+\.\d+/);
});

test('CLI: unknown command exits 2 with typo hint in human mode and strict JSON error in --json mode', () => {
  const human = spawnSync(process.execPath, [BIN, 'serch', 'frieren'], { encoding: 'utf8' });
  assert.equal(human.status, 2);
  assert.equal(human.stdout, '');
  assert.ok(human.stderr.includes("Did you mean 'search'"));

  const machine = spawnSync(process.execPath, [BIN, 'serch', '--json'], { encoding: 'utf8' });
  assert.equal(machine.status, 2);
  assert.equal(machine.stdout, '');
  const errObj = JSON.parse(machine.stderr.trim());
  assert.equal(errObj.ok, false);
  assert.equal(errObj.error.code, 'UNKNOWN_COMMAND');
});

test('CLI: non-TTY invocation with no args fails fast with exit 2 instead of hanging', () => {
  const res = spawnSync(process.execPath, [BIN], { input: '', encoding: 'utf8', timeout: 3000 });
  assert.equal(res.status, 2);
  assert.ok(res.stderr.includes('TTY'));
});

test('CLI: config list/set/get/reset work in isolated XDG directories with source precedence', () => {
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'ny-cli-test-'));
  try {
    const env = {
      ...process.env,
      HOME: tmpHome,
      XDG_CONFIG_HOME: path.join(tmpHome, '.config'),
      XDG_STATE_HOME: path.join(tmpHome, '.state'),
      XDG_DATA_HOME: path.join(tmpHome, '.data'),
      XDG_CACHE_HOME: path.join(tmpHome, '.cache'),
      NY_PLAYER: 'vlc',
    };
    const setRes = spawnSync(process.execPath, [BIN, 'config', 'set', 'skipMode', 'auto', '--json'], { env, encoding: 'utf8' });
    assert.equal(setRes.status, 0);
    assert.equal(JSON.parse(setRes.stdout).ok, true);

    const listRes = spawnSync(process.execPath, [BIN, 'config', 'list', '--show-sources', '--json'], { env, encoding: 'utf8' });
    assert.equal(listRes.status, 0);
    const parsed = JSON.parse(listRes.stdout);
    assert.equal(parsed.config.skipMode, 'auto');
    assert.equal(parsed.sources.skipMode, 'config.json');
    assert.equal(parsed.config.player, 'vlc');
    assert.equal(parsed.sources.player, 'env:NY_PLAYER');
  } finally {
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});

test('Subtitles: sorts English first and loads all subtitle tracks in mpv with English default (--sid=1)', async () => {
  const rawTracks = [
    { label: 'Spanish', src: 'https://cdn.test/es.vtt', default: true },
    { label: 'Arabic', src: 'https://cdn.test/ar.vtt', default: false },
    { label: 'English', src: 'https://cdn.test/en.vtt', default: false },
    { label: 'French', src: 'https://cdn.test/fr.vtt', default: false },
  ];

  const sortedCli = sortSubtitleTracks(rawTracks);
  assert.equal(sortedCli[0].label, 'English');
  assert.equal(sortedCli.length, 4);

  const cliArgs = buildPlayerCommandArgs('mpv', 'https://cdn.test/master.m3u8', {}, 'Frieren Ep 1', rawTracks, {
    audioType: 'sub',
  });
  const cliSubArgs = cliArgs.filter((a) => a.startsWith('--sub-file='));
  assert.equal(cliSubArgs.length, 4);
  assert.equal(cliSubArgs[0], '--sub-file=https://cdn.test/en.vtt');
  assert.ok(cliArgs.includes('--sid=1'));
  assert.ok(cliArgs.includes('--slang=eng,en,English'));

  const { mod, cleanup } = await importTsModule('src/services/player.ts');
  try {
    const normalized = mod.normalizeSubtitleTracks(rawTracks);
    assert.equal(normalized[0].label, 'English');
    assert.equal(normalized.length, 4);

    const tuiArgs = mod.buildPlayerArgs(
      'mpv',
      'https://cdn.test/master.m3u8',
      {},
      'Frieren Ep 1',
      rawTracks,
      {
        audioType: 'sub',
        skipArgs: [],
        anime4k: false,
        anime4kMode: 'A',
      }
    );
    const tuiSubArgs = tuiArgs.filter((a) => a.startsWith('--sub-file='));
    assert.equal(tuiSubArgs.length, 4);
    assert.equal(tuiSubArgs[0], '--sub-file=https://cdn.test/en.vtt');
    assert.ok(tuiArgs.includes('--sid=1'));
  } finally {
    cleanup();
  }
});

test('Mouse parser: strips SGR click/scroll sequences without leaking into keyboard text', async () => {
  const { mod, cleanup } = await importTsModule('src/tui/hooks/useTerminalMouse.ts');
  try {
    const res = mod.extractMouseEvents('abc\x1b[<0;24;12M\x1b[<0;24;12m\x1b[<64;10;5Mxyz');
    assert.equal(res.keyboardText, 'abcxyz');
    assert.equal(res.events.length, 3);
    assert.deepEqual(
      res.events.map((e) => ({ type: e.type, button: e.button, col: e.col, row: e.row })),
      [
        { type: 'press', button: 'left', col: 24, row: 12 },
        { type: 'release', button: 'left', col: 24, row: 12 },
        { type: 'scrollUp', button: 'wheel', col: 10, row: 5 },
      ]
    );
    assert.equal(res.nextPending, '');

    const split1 = mod.extractMouseEvents('a\x1b[<65;1');
    assert.equal(split1.keyboardText, 'a');
    assert.equal(split1.events.length, 0);
    assert.equal(split1.nextPending, '\x1b[<65;1');

    const split2 = mod.extractMouseEvents('2;9Mb', split1.nextPending);
    assert.equal(split2.keyboardText, 'b');
    assert.equal(split2.events.length, 1);
    assert.equal(split2.events[0].type, 'scrollDown');
    assert.equal(split2.events[0].col, 12);
    assert.equal(split2.events[0].row, 9);
  } finally {
    cleanup();
  }
});

test('TUI: cli-terminal-fallback searches mock backend, navigates back on Escape, ignores SGR mouse text leak, and exits cleanly across viewports', async () => {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const action = url.searchParams.get('action');
    res.setHeader('Content-Type', 'application/json');
    if (action === 'home') {
      res.end(JSON.stringify({
        success: true,
        data: {
          trendingAnimes: [
            { id: 'anilist::154587', name: 'Frieren: Beyond Journeys End', format: 'TV', averageScore: 91, genres: ['Adventure', 'Fantasy'] },
          ],
          spotlightAnimes: [],
          mostPopularAnimes: [],
        },
      }));
      return;
    }
    if (action === 'search') {
      const q = (url.searchParams.get('q') || '').toLowerCase();
      res.end(JSON.stringify({
        success: true,
        data: {
          animes: q.includes('naruto')
            ? [{ id: 'anilist::1735', name: 'Naruto: Shippuden', format: 'TV', year: 2007, averageScore: 82 }]
            : [],
          provider: 'mock',
        },
      }));
      return;
    }
    res.end(JSON.stringify({ success: true, data: {} }));
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const bundle = path.join(ROOT, 'cli-terminal-fallback.mjs');
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'ny-cli-tui-'));

  try {
    const pyScript = `
import os, pty, fcntl, termios, struct, select, time, sys, re

cols, rows = int(sys.argv[1]), int(sys.argv[2])
bundle = sys.argv[3]
do_search = sys.argv[4] == '1'
pid, fd = pty.fork()
if pid == 0:
    os.execvp('node', ['node', bundle])

fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack('HHHH', rows, cols, 0, 0))
out = bytearray()
start = time.time()
stage = 0
stage_time = start
out_len_at_type = 0
out_len_at_esc = 0
esc_retried = False
quit_retried = False

def strip_ansi(text):
    text = re.sub(r'\\x1b_[^\\x1b]*\\x1b\\\\', '', text)
    return re.sub(r'\\x1b\\[[0-9;?]*[A-Za-z]', '', text)

while time.time() - start < 14.0:
    r, _, _ = select.select([fd], [], [], 0.05)
    if fd in r:
        try:
            chunk = os.read(fd, 4096)
            if not chunk:
                break
            out.extend(chunk)
        except OSError:
            break
    if os.waitpid(pid, os.WNOHANG)[0] != 0:
        break
    decoded = out.decode('utf8', 'replace')
    plain = strip_ansi(decoded)
    now = time.time()
    if do_search:
        if stage == 0 and 'Anime Menu' in plain:
            os.write(fd, b'/')
            stage = 1
            stage_time = now
        elif stage == 1 and 'Search:' in plain and (now - stage_time) > 0.1:
            # Inject an SGR mouse scroll event + search text first, then Return separately
            out_len_at_type = len(out)
            os.write(fd, b'\\x1b[<65;15;10Mnaruto')
            stage = 2
            stage_time = now
        elif stage == 2 and ('naruto' in strip_ansi(out[out_len_at_type:].decode('utf8', 'replace')) or (now - stage_time) > 0.6):
            os.write(fd, b'\\r')
            stage = 3
            stage_time = now
        elif stage == 3 and 'Naruto: Shippuden' in plain and (now - stage_time) > 0.1:
            out_len_at_esc = len(out)
            os.write(fd, b'\\x1b')
            stage = 4
            stage_time = now
        elif stage == 4:
            after_esc = strip_ansi(out[out_len_at_esc:].decode('utf8', 'replace'))
            if ('Anime Menu' in after_esc or 'Spotlight' in after_esc or 'Trending' in after_esc) and (now - stage_time) > 0.15:
                os.write(fd, b'q')
                stage = 5
                stage_time = now
            elif not esc_retried and (now - stage_time) > 1.5:
                # Fallback if Ink readline delayed lone ESC on loaded runner
                esc_retried = True
                os.write(fd, b'b')
        elif stage == 5 and not quit_retried and (now - stage_time) > 1.5:
            quit_retried = True
            os.write(fd, b'q')
    else:
        if stage == 0 and 'Anime Menu' in plain:
            os.write(fd, b':')
            stage = 1
            stage_time = now
        elif stage == 1 and 'Command Palette' in plain:
            os.write(fd, b'\\x1b')
            stage = 2
            stage_time = now
        elif stage == 2 and (now - stage_time) > 0.6:
            os.write(fd, b'q')
            stage = 3
            stage_time = now
        elif stage == 3 and not quit_retried and (now - stage_time) > 1.5:
            quit_retried = True
            os.write(fd, b'q')

res = os.waitpid(pid, os.WNOHANG)
if res[0] == 0:
    sys.stderr.write(f"PTY timeout at stage={stage}, tail={strip_ansi(out.decode('utf8', 'replace'))[-400:]!r}\\n")
    os.kill(pid, 9)
    _, status = os.waitpid(pid, 0)
else:
    status = res[1]
sys.stdout.buffer.write(out)
sys.exit(os.waitstatus_to_exitcode(status))
`;

    const runPty = (args, env) =>
      new Promise((resolve, reject) => {
        const child = spawn('python3', args, { env });
        let stdout = '';
        let stderr = '';
        child.stdout.on('data', (d) => { stdout += d.toString('utf8'); });
        child.stderr.on('data', (d) => { stderr += d.toString('utf8'); });
        const timer = setTimeout(() => {
          child.kill('SIGKILL');
          reject(new Error('PTY runner timed out'));
        }, 18000);
        child.on('close', (code) => {
          clearTimeout(timer);
          resolve({ status: code, stdout, stderr });
        });
      });

    for (const [cols, rows, label, doSearch] of [
      [120, 34, 'wide', '1'],
      [88, 24, 'medium', '0'],
      [60, 20, 'compact', '0'],
    ]) {
      const env = {
        ...process.env,
        HOME: tmpHome,
        XDG_CONFIG_HOME: path.join(tmpHome, '.config'),
        XDG_STATE_HOME: path.join(tmpHome, '.state'),
        XDG_DATA_HOME: path.join(tmpHome, '.data'),
        XDG_CACHE_HOME: path.join(tmpHome, '.cache'),
        NY_PORT: String(port),
        TERM: 'xterm-256color',
        NO_COLOR: '1',
      };
      // Ink 5 uses `is-in-ci` and suppresses live frame renders whenever CI env vars are set
      delete env.CI;
      delete env.CONTINUOUS_INTEGRATION;
      delete env.GITHUB_ACTIONS;
      for (const k of Object.keys(env)) {
        if (k.startsWith('CI_')) delete env[k];
      }
      const res = await runPty(['-c', pyScript, String(cols), String(rows), bundle, doSearch], env);
      const plainOut = res.stdout.replace(/\x1b_[^\x1b]*\x1b\\/g, '').replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');
      assert.equal(res.status, 0, `${label} PTY exited with ${res.status}: ${res.stderr}`);
      assert.ok(plainOut.includes('NY-CLI') || plainOut.includes('███╗'), `${label} PTY missing NY-CLI header`);
      assert.ok(res.stdout.includes('\x1b[?1006h'), `${label} PTY did not enable SGR mouse mode`);
      assert.ok(res.stdout.includes('\x1b[?1006l'), `${label} PTY did not disable SGR mouse mode on exit`);
      assert.ok(res.stdout.includes('\x1b[?1049l'), `${label} PTY did not restore alt-screen on exit`);
      if (doSearch === '1') {
        assert.ok(plainOut.includes('Frieren: Beyond Journeys End'), 'wide PTY did not unwrap home feed anime');
        assert.ok(plainOut.includes('Naruto: Shippuden'), 'wide PTY did not return mocked search result');
        assert.equal(plainOut.includes('[<65;15;10M'), false, 'SGR mouse sequence leaked into Search input');
      } else {
        assert.ok(plainOut.includes('Command Palette'), `${label} PTY failed to open Command Palette`);
      }
      if (label === 'wide' || label === 'medium') {
        assert.ok(
          plainOut.includes('SPOTLIGHT') || plainOut.includes('Frieren'),
          `${label} PTY missing Spotlight anime card`
        );
      }
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});

test('Providers: orchestrator exposes all nyanimev2 Tier 1/2 providers and keeps torrent support intact', async () => {
  const { providers } = await import('../providers/index.mjs');
  const { decodeOtakuEmbedPayload, normalizeSubtitleTracksList } = await import('../providers/utils.mjs');
  const names = providers.map((p) => p.name);
  for (const expected of [
    'zokoanime',
    'miruro',
    'justanime',
    'megaplay',
    'anikoto',
    'shiro',
    'shonen',
    'hianime',
    'kickassanime',
    'animeheaven',
    'vidsrc',
  ]) {
    assert.ok(names.includes(expected), `Missing provider: ${expected}`);
  }
  assert.ok(!names.includes('allanime'), 'allanime should be removed');

  const key = 'otaku-embed-v1';
  const raw = JSON.stringify({ src: 'https://cdn.test/master.m3u8', subtitles: [{ src: 'https://cdn.test/en.vtt', label: 'English' }] });
  const rawBytes = Buffer.from(raw, 'utf8');
  const enc = Buffer.allocUnsafe(rawBytes.length);
  for (let i = 0; i < rawBytes.length; i++) enc[i] = rawBytes[i] ^ key.charCodeAt(i % key.length);
  const decoded = decodeOtakuEmbedPayload(enc.toString('base64'));
  assert.equal(decoded.src, 'https://cdn.test/master.m3u8');

  const subs = normalizeSubtitleTracksList(decoded.subtitles);
  assert.equal(subs.length, 1);
  assert.equal(subs[0].label, 'English');
  assert.equal(subs[0].src, 'https://cdn.test/en.vtt');

  const backendSrc = fs.readFileSync(path.join(ROOT, 'backend.mjs'), 'utf8');
  assert.ok(backendSrc.includes("app.get('/api/torrent'"), 'Torrent endpoint must remain present in backend.mjs');
});

test('Artwork: isValidImageBuffer accepts PNG/JPEG/WebP and rejects corrupt HTML payloads', async () => {
  const { mod, cleanup } = await importTsModule('src/tui/components/AnimeArtwork.tsx');
  try {
    assert.equal(mod.isValidImageBuffer(Buffer.from([0x89, 0x50, 0x4e, 0x47, ...new Array(20).fill(0)])), true);
    assert.equal(mod.isValidImageBuffer(Buffer.from([0xff, 0xd8, 0xff, 0xe0, ...new Array(20).fill(0)])), true);
    assert.equal(mod.isValidImageBuffer(Buffer.from('<html>403 Forbidden</html>')), false);
    assert.equal(mod.isValidImageBuffer(Buffer.alloc(0)), false);
  } finally {
    cleanup();
  }
});

test('Cloud Sync: normalizes website/API records, deduplicates AniList vs MAL IDs, and performs two-way sync with Firestore fallback', async () => {
  const {
    normalizeCloudHistoryRecord,
    reconcileHistoryLists,
    mergeCloudHistory,
    readHistoryFile,
    writeHistoryFile,
    getNyanimeApiBases,
  } = await import('../bin/lib/cloud-sync.mjs');

  assert.equal(getNyanimeApiBases()[0], 'https://www.nyanime.qd.je');

  // 1. Website Firestore schema (`timestamp` = seconds, `lastWatched` = ISO string)
  const webRec = normalizeCloudHistoryRecord({
    animeId: 154587,
    animeSlug: 'anilist::154587',
    animeTitle: "Frieren: Beyond Journey's End",
    episodeId: 12,
    timestamp: 425,
    progress: 30,
    lastWatched: '2026-12-17T10:00:00.000Z',
  });
  assert.equal(webRec.id, 'anilist::154587');
  assert.equal(webRec.episode, 12);
  assert.equal(webRec.watchTime, 425);
  assert.equal(webRec.timestamp, Date.parse('2026-12-17T10:00:00.000Z'));

  // 2. API `/api/cli/history` schema (`timestamp` = ms)
  const apiRec = normalizeCloudHistoryRecord({
    animeId: 52991,
    animeSlug: 'mal::52991',
    animeTitle: "Frieren: Beyond Journey's End",
    episodeNum: 8,
    watchTime: 900,
    duration: 1440,
    timestamp: 1700000000000,
  });
  assert.equal(apiRec.id, 'mal::52991');
  assert.equal(apiRec.malId, 52991);
  assert.equal(apiRec.timestamp, 1700000000000);

  // 3. Reconcile deduplicates same anime across `mal::` & `anilist::` IDs and identifies outbound pushes
  const localOnly = {
    id: 'anilist::21',
    title: 'One Piece',
    episode: 1100,
    timestamp: Date.parse('2026-12-17T11:00:00.000Z'),
    category: 'sub',
    watchTime: 100,
    duration: 1440,
    totalEpisodes: 1120,
  };
  const { merged, pulledFromCloud, toPushToCloud } = reconcileHistoryLists(
    [{ ...apiRec, malId: 52991 }, localOnly],
    [webRec],
  );
  assert.equal(merged.length, 2, 'Should deduplicate Frieren across mal::52991 and anilist::154587');
  assert.equal(merged[0].id, 'anilist::21');
  assert.equal(merged[1].id, 'anilist::154587');
  assert.equal(merged[1].episode, 12);
  assert.equal(pulledFromCloud, 1);
  assert.equal(toPushToCloud.length, 1);
  assert.equal(toPushToCloud[0].id, 'anilist::21');

  // 4. End-to-end two-way mergeCloudHistory with Firestore fallback when API returns 503
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ny-cli-sync-'));
  const histPath = path.join(tmpDir, 'history');
  const progPath = path.join(tmpDir, 'progress');
  writeHistoryFile([localOnly], histPath);

  let firestorePatched = null;
  const mockFetch = async (url, init = {}) => {
    const u = String(url);
    if (u.includes('/api/cli/')) {
      return new Response(JSON.stringify({ error: 'Firebase Admin unavailable' }), { status: 503 });
    }
    if (u.includes('firestore.googleapis.com') && (!init.method || init.method === 'GET')) {
      return new Response(
        JSON.stringify({
          fields: {
            history: {
              arrayValue: {
                values: [
                  {
                    mapValue: {
                      fields: {
                        animeId: { integerValue: '154587' },
                        animeSlug: { stringValue: 'anilist::154587' },
                        animeTitle: { stringValue: "Frieren: Beyond Journey's End" },
                        episodeId: { integerValue: '14' },
                        timestamp: { integerValue: '600' },
                        duration: { integerValue: '1440' },
                        lastWatched: { timestampValue: '2026-12-17T12:00:00.000Z' },
                      },
                    },
                  },
                ],
              },
            },
          },
        }),
        { status: 200 },
      );
    }
    if (u.includes('firestore.googleapis.com') && init.method === 'PATCH') {
      firestorePatched = JSON.parse(init.body);
      return new Response(JSON.stringify({ name: 'users/uid123' }), { status: 200 });
    }
    return new Response('', { status: 404 });
  };

  try {
    const syncRes = await mergeCloudHistory({
      auth: { uid: 'uid123', idToken: 'tok123', refreshToken: '', username: 'Tester' },
      fetchImpl: mockFetch,
      apiBases: ['https://www.nyanime.qd.je'],
      historyPath: histPath,
      progressPath: progPath,
      skipOnlineCheck: true,
    });
    assert.equal(syncRes.added, 1);
    assert.equal(syncRes.pushed, 1);
    assert.ok(firestorePatched?.fields?.history?.arrayValue?.values?.length >= 2, 'Should write merged items to Firestore');

    const persisted = readHistoryFile(histPath);
    assert.equal(persisted.length, 2);
    assert.equal(persisted[0].id, 'anilist::154587');
    assert.equal(persisted[0].episode, 14);
    assert.equal(persisted[1].id, 'anilist::21');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('MPV Tracker: formats timestamps, builds resume/IPC args, preserves non-zero progress on merge, and tracks real IPC + EOF', async () => {
  const net = await import('node:net');
  const { EventEmitter } = await import('node:events');
  const {
    attachMpvProgressTracker,
    computeWatchPercent,
    formatTimestamp,
    getMpvIpcSocketPath,
    shouldResumeAt,
  } = await import('../bin/lib/mpv-tracker.mjs');
  const { buildPlayerCommandArgs } = await import('../bin/lib/commands.mjs');
  const { reconcileHistoryLists } = await import('../bin/lib/cloud-sync.mjs');
  const { mod: playerMod, cleanup: cleanupPlayer } = await importTsModule('src/services/player.ts');

  try {
    assert.equal(formatTimestamp(0), '0:00');
    assert.equal(formatTimestamp(75), '1:15');
    assert.equal(formatTimestamp(3665), '1:01:05');
    assert.equal(computeWatchPercent(1300, 1440), 90);
    assert.equal(computeWatchPercent(100, 0), 0);
    assert.equal(shouldResumeAt(0, 1440), 0);
    assert.equal(shouldResumeAt(2, 1440), 0);
    assert.equal(shouldResumeAt(3, 1440), 3);
    assert.equal(shouldResumeAt(1440, 1440), 1435);

    const sockArg = '/tmp/ny-cli-test-ipc.sock';
    const cliMpvArgs = buildPlayerCommandArgs('mpv', 'https://cdn.test/a.m3u8', {}, 'Frieren Ep 1', [], {
      startTime: 125.9,
      ipcSocketPath: sockArg,
    });
    assert.ok(cliMpvArgs.includes('--start=125'));
    assert.ok(cliMpvArgs.includes(`--input-ipc-server=${sockArg}`));

    const cliMpvNoResume = buildPlayerCommandArgs('mpv', 'https://cdn.test/a.m3u8', {}, 'Frieren Ep 1', [], {
      startTime: 1.5,
    });
    assert.equal(cliMpvNoResume.some((a) => a.startsWith('--start=')), false);

    const cliVlcArgs = buildPlayerCommandArgs('vlc', 'https://cdn.test/a.m3u8', {}, 'Frieren Ep 1', [], {
      startTime: 90,
    });
    assert.ok(cliVlcArgs.includes('--start-time=90'));

    const tuiMpvArgs = playerMod.buildPlayerArgs('mpv', 'https://cdn.test/a.m3u8', {}, 'Frieren Ep 1', [], {
      startTime: 321,
      ipcSocketPath: sockArg,
    });
    assert.ok(tuiMpvArgs.includes('--start=321'));
    assert.ok(tuiMpvArgs.includes(`--input-ipc-server=${sockArg}`));

    // Merge guard: newer entry for same episode with watchTime=0 must not wipe saved timestamp
    const { merged } = reconcileHistoryLists(
      [{ id: 'anilist::154587', title: 'Frieren', episode: 3, timestamp: 1000, category: 'sub', watchTime: 742, duration: 1440 }],
      [{ id: 'anilist::154587', title: 'Frieren', episode: 3, timestamp: 5000, category: 'sub', watchTime: 0, duration: 0 }],
    );
    assert.equal(merged[0].watchTime, 742);
    assert.equal(merged[0].duration, 1440);

    // Mock IPC server test: poll time-pos/duration + natural EOF -> 100% + single onClose + socket cleanup
    if (process.platform !== 'win32') {
      const mockSock = getMpvIpcSocketPath();
      let serverSocket = null;
      const server = net.createServer((sock) => {
        serverSocket = sock;
        let buf = '';
        sock.on('data', (chunk) => {
          buf += chunk.toString('utf8');
          let nl;
          while ((nl = buf.indexOf('\n')) !== -1) {
            const line = buf.slice(0, nl).trim();
            buf = buf.slice(nl + 1);
            if (!line) continue;
            const msg = JSON.parse(line);
            if (msg.command?.[0] === 'get_property' && msg.command[1] === 'time-pos') {
              sock.write(`${JSON.stringify({ request_id: msg.request_id, error: 'success', data: 1296.4 })}\n`);
            } else if (msg.command?.[0] === 'get_property' && msg.command[1] === 'duration') {
              sock.write(`${JSON.stringify({ request_id: msg.request_id, error: 'success', data: 1440 })}\n`);
            }
          }
        });
      });
      await new Promise((resolve) => server.listen(mockSock, resolve));

      const fakeProc = Object.assign(new EventEmitter(), { pid: 999999, exitCode: null, signalCode: null });
      let closeCalls = 0;
      let closedState = null;
      const tracker = attachMpvProgressTracker({
        proc: fakeProc,
        socketPath: mockSock,
        pollMs: 100,
        onClose: (st) => {
          closeCalls++;
          closedState = st;
        },
      });

      await new Promise((r) => setTimeout(r, 220));
      const midState = tracker.getState();
      assert.equal(midState.watchTime, 1296);
      assert.equal(midState.duration, 1440);
      assert.equal(computeWatchPercent(midState.watchTime, midState.duration), 90);

      // Simulate natural EOF before exit
      serverSocket?.write(`${JSON.stringify({ event: 'end-file', reason: 'eof' })}\n`);
      await new Promise((r) => setTimeout(r, 60));
      fakeProc.exitCode = 0;
      fakeProc.emit('exit', 0);
      fakeProc.emit('close', 0);
      await new Promise((r) => setTimeout(r, 50));
      server.close();

      assert.equal(closeCalls, 1);
      assert.equal(closedState.eof, true);
      assert.equal(closedState.watchTime, 1440);
      assert.equal(closedState.duration, 1440);
      assert.equal(fs.existsSync(mockSock), false);
    }

    // Real mpv integration smoke test when mpv and ffmpeg are available locally
    const hasMpv = spawnSync('which', ['mpv'], { stdio: 'ignore' }).status === 0;
    const hasFfmpeg = spawnSync('which', ['ffmpeg'], { stdio: 'ignore' }).status === 0;
    if (hasMpv && hasFfmpeg && process.platform !== 'win32') {
      const tmpClip = path.join(os.tmpdir(), `ny-cli-mpv-test-${process.pid}.mp4`);
      const realSock = getMpvIpcSocketPath();
      try {
        const enc = spawnSync(
          'ffmpeg',
          ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=64x64:d=6', '-c:v', 'libx264', '-t', '6', tmpClip],
          { stdio: 'ignore' }
        );
        assert.equal(enc.status, 0, 'ffmpeg failed to create synthetic test clip');

        const realArgs = buildPlayerCommandArgs('mpv', tmpClip, {}, 'NY-CLI Test', [], {
          startTime: 3,
          ipcSocketPath: realSock,
        });
        realArgs.push('--no-config', '--vo=null', '--ao=null', '--hwdec=no', '--no-terminal', '--keep-open=no');
        const mpvProc = spawn('mpv', realArgs, { stdio: 'ignore' });
        let finalState = null;
        const tracker = attachMpvProgressTracker({
          proc: mpvProc,
          socketPath: realSock,
          pollMs: 120,
          onClose: (st) => {
            finalState = st;
          },
        });

        const deadline = Date.now() + 4000;
        while (Date.now() < deadline) {
          const st = tracker.getState();
          if (st.watchTime >= 3 && st.duration >= 5) break;
          await new Promise((r) => setTimeout(r, 100));
        }
        const stopped = await tracker.stopPlayerGracefully();
        const observed = finalState || stopped;
        assert.ok(observed.watchTime >= 3, `Expected real mpv watchTime >= 3, got ${observed.watchTime}`);
        assert.ok(observed.duration >= 5, `Expected real mpv duration >= 5, got ${observed.duration}`);
        assert.equal(fs.existsSync(realSock), false);
      } finally {
        try { fs.rmSync(tmpClip, { force: true }); } catch {}
        try { fs.rmSync(realSock, { force: true }); } catch {}
      }
    }
  } finally {
    cleanupPlayer();
  }
});

test('TUI: Kitty/Konsole native poster stays zero-flicker while borders, cursor, and banner animate', async () => {
  const { default: sharp } = await import('sharp');
  const pngBuf = await sharp({
    create: {
      width: 32,
      height: 32,
      channels: 4,
      background: { r: 244, g: 114, b: 182, alpha: 1 },
    },
  }).png().toBuffer();

  const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    if (url.pathname === '/poster.png') {
      res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': String(pngBuf.length) });
      res.end(pngBuf);
      return;
    }
    const action = url.searchParams.get('action');
    res.setHeader('Content-Type', 'application/json');
    if (action === 'home') {
      const port = server.address().port;
      res.end(JSON.stringify({
        success: true,
        data: {
          trendingAnimes: [
            {
              id: 'anilist::154587',
              name: 'Frieren: Beyond Journeys End',
              format: 'TV',
              averageScore: 91,
              genres: ['Adventure', 'Fantasy'],
              poster: `http://127.0.0.1:${port}/poster.png`,
            },
          ],
          spotlightAnimes: [],
          mostPopularAnimes: [],
        },
      }));
      return;
    }
    res.end(JSON.stringify({ success: true, data: {} }));
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const bundle = path.join(ROOT, 'cli-terminal-fallback.mjs');
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'ny-cli-kitty-'));

  try {
    const pyScript = `
import os, pty, fcntl, termios, struct, select, time, sys, json

cols, rows, bundle = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
pid, fd = pty.fork()
if pid == 0:
    os.execvp('node', ['node', bundle])

fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack('HHHH', rows, cols, 0, 0))
out = bytearray()
start = time.time()
placed_at = None
idle_start = None
idle_end = None
idle_buf = bytearray()
quit_sent = False

while time.time() - start < 12.0:
    r, _, _ = select.select([fd], [], [], 0.04)
    if fd in r:
        try:
            chunk = os.read(fd, 8192)
            if not chunk:
                break
            out.extend(chunk)
            if idle_start is not None and idle_end is None:
                idle_buf.extend(chunk)
            ctext = chunk.decode('utf8', 'replace')
            # Simulate real Kitty / Konsole capability query replies
            if '\\x1b[16t' in ctext:
                os.write(fd, b'\\x1b[6;18;9t')
            if '\\x1b_Gi=31,s=1,v=1,a=q' in ctext:
                os.write(fd, b'\\x1b_Gi=31;OK\\x1b\\\\\\x1b[?62;c')
            elif '\\x1b[c' in ctext and placed_at is None:
                os.write(fd, b'\\x1b[?62;c')
            if 'ReportCellSize' in ctext:
                os.write(fd, b'\\x1b]1337;ReportCellSize=18;9;1\\x1b\\\\')
        except OSError:
            break
    if os.waitpid(pid, os.WNOHANG)[0] != 0:
        break
    now = time.time()
    text = out.decode('utf8', 'replace')
    if placed_at is None and '\\x1b_Ga=p,' in text:
        placed_at = now
    elif placed_at is not None and idle_start is None and (now - placed_at) >= 0.35:
        idle_start = now
    elif idle_start is not None and idle_end is None and (now - idle_start) >= 2.2:
        idle_end = now
        os.write(fd, b'q')
        quit_sent = True
    elif quit_sent and (now - idle_end) >= 1.5:
        os.write(fd, b'q')

res = os.waitpid(pid, os.WNOHANG)
if res[0] == 0:
    os.kill(pid, 9)
    _, status = os.waitpid(pid, 0)
else:
    status = res[1]

full = out.decode('utf8', 'replace')
idle = idle_buf.decode('utf8', 'replace')
print(json.dumps({
    "exit": os.waitstatus_to_exitcode(status),
    "initial_upload": '\\x1b_Gf=100' in full,
    "initial_place": '\\x1b_Ga=p,' in full,
    "idle_uploads": idle.count('\\x1b_Gf=100'),
    "idle_places": idle.count('\\x1b_Ga=p,'),
    "idle_deletes": idle.count('\\x1b_Ga=d,'),
    "idle_2k": idle.count('\\x1b[2K'),
    "idle_direct_frames": idle.count('\\x1b[?2026h\\x1b7'),
    "idle_bytes": len(idle),
}))
`;

    const env = {
      ...process.env,
      NY_PORT: String(port),
      HOME: tmpHome,
      XDG_CONFIG_HOME: path.join(tmpHome, '.config'),
      XDG_STATE_HOME: path.join(tmpHome, '.state'),
      XDG_DATA_HOME: path.join(tmpHome, '.data'),
      XDG_CACHE_HOME: path.join(tmpHome, '.cache'),
      TERM: 'xterm-kitty',
      KONSOLE_VERSION: '240800',
      COLORTERM: 'truecolor',
      NO_COLOR: '',
    };
    delete env.CI;
    delete env.CONTINUOUS_INTEGRATION;
    delete env.GITHUB_ACTIONS;
    for (const k of Object.keys(env)) {
      if (k.startsWith('CI_')) delete env[k];
    }

    const res = await new Promise((resolve, reject) => {
      const child = spawn('python3', ['-c', pyScript, '120', '34', bundle], { env });
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', (d) => { stdout += d.toString('utf8'); });
      child.stderr.on('data', (d) => { stderr += d.toString('utf8'); });
      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        reject(new Error('Kitty PTY test timed out'));
      }, 16000);
      child.on('close', (code) => {
        clearTimeout(timer);
        resolve({ code, stdout, stderr });
      });
    });

    assert.equal(res.code, 0, `Kitty PTY exited with ${res.code}: ${res.stderr}`);
    const metrics = JSON.parse(res.stdout.trim().split('\n').pop());
    assert.equal(metrics.initial_upload, true, `Expected initial Kitty f=100 upload: ${JSON.stringify(metrics)}`);
    assert.equal(metrics.initial_place, true, `Expected initial Kitty a=p placement: ${JSON.stringify(metrics)}`);
    assert.equal(metrics.idle_uploads, 0, `Expected 0 idle Kitty re-uploads: ${JSON.stringify(metrics)}`);
    assert.equal(metrics.idle_deletes, 0, `Expected 0 idle Kitty deletes: ${JSON.stringify(metrics)}`);
    assert.ok(metrics.idle_places <= 1, `Expected <=1 idle Kitty re-place (no blink loop): ${JSON.stringify(metrics)}`);
    assert.ok(metrics.idle_2k < 8, `Expected incremental rendering without full-screen 2K sweeps: ${JSON.stringify(metrics)}`);
    assert.ok(metrics.idle_direct_frames >= 3, `Expected direct cell-only border/cursor animation frames during idle: ${JSON.stringify(metrics)}`);
  } finally {
    server.close();
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});

test('Syncplay & Install Detector: generates room codes, invite commands, mpv-wrapped args, and detects native upgrade commands', async () => {
  const {
    generateWatchPartyRoom,
    buildInviteCommand,
    buildSyncplayArgs,
    detectInstallMethod,
  } = await import('../bin/lib/syncplay.mjs');

  const room = generateWatchPartyRoom("Frieren: Beyond Journey's End", 1);
  assert.match(room, /^nyanime-frieren-beyond-jou-ep1-\d{4}$/);
  assert.ok(room.length <= 40);

  const invite = buildInviteCommand({
    title: 'Frieren',
    epNo: 3,
    mode: 'dub',
    room: 'nyanime-frieren-ep3-4821',
    host: 'syncplay.pl:8999',
  });
  assert.equal(invite, 'ny-cli watch "Frieren" -e 3 --dub --syncplay --room nyanime-frieren-ep3-4821 --host syncplay.pl:8999');

  const spArgs = buildSyncplayArgs({
    syncplayHost: 'syncplay.pl:8999',
    syncplayRoom: 'nyanime-frieren-ep3-4821',
    syncplayName: 'Anjishnu',
    mpvArgs: ['https://cdn.example/master.m3u8', '--sub-file=https://cdn.example/en.vtt', '--sid=1'],
  });
  assert.deepEqual(spArgs, [
    '--host', 'syncplay.pl:8999',
    '--room', 'nyanime-frieren-ep3-4821',
    '--name', 'Anjishnu',
    '--no-gui',
    '--',
    'https://cdn.example/master.m3u8',
    '--sub-file=https://cdn.example/en.vtt',
    '--sid=1',
  ]);

  const guiArgs = buildSyncplayArgs({
    syncplayRoom: 'nyanime-frieren-ep1-1234',
    mpvArgs: ['https://cdn.example/master.m3u8'],
  });
  assert.equal(guiArgs.includes('--no-gui'), false, 'Should keep GUI open when host is omitted');

  assert.equal(detectInstallMethod('/opt/homebrew/Cellar/ny-cli/8.3.2/libexec/bin/ny-cli').method, 'homebrew');
  assert.equal(detectInstallMethod('C:\\Users\\dev\\scoop\\apps\\ny-cli\\current\\bin\\ny-cli.mjs').method, 'scoop');
  assert.equal(detectInstallMethod('/nix/store/abc123-ny-cli/bin/ny-cli').method, 'nix');
  assert.equal(detectInstallMethod('/home/user/.npm-global/lib/node_modules/@anjishnusengupta/ny-cli/bin/ny-cli.mjs').method, 'npm');

  const parsed = parseArgv(['watch', 'frieren', '-e', '1', '--syncplay', '--room', 'room-1', '--host', 'syncplay.pl:8999', '--name', 'alice']);
  assert.equal(parsed.error, null);
  assert.equal(parsed.flags.syncplay, true);
  assert.equal(parsed.flags.room, 'room-1');
  assert.equal(parsed.flags.host, 'syncplay.pl:8999');
  assert.equal(parsed.flags.name, 'alice');
});

test('Miruro & Orchestrator: rejects clamped wrong episode numbers and interleaves distinct providers on switch', async () => {
  const { parseMiruroEpisodeTracks } = await import('../providers/miruro.mjs');
  const { dedupeAndSortCandidates } = await import('../providers/index.mjs');

  const sampleHtml = '<script>const data = [{episodeNumber:9,tracks:[{track:"sub",providers:[{provider:"sun",servers:[{server:"icarus-1",streams:[{url:"https://cdn.test/ep9.m3u8",format:"hls"}]}]}]}]}];</script>';
  const hit9 = parseMiruroEpisodeTracks(sampleHtml, 9);
  assert.equal(hit9.matchedEpisode, 9);
  assert.equal(hit9.tracks.length, 1);

  const miss10 = parseMiruroEpisodeTracks(sampleHtml, 10);
  assert.equal(miss10.matchedEpisode, null);
  assert.equal(miss10.tracks.length, 0);
  assert.deepEqual(miss10.returnedEpisodes, [9]);

  // Interleaving: even with multiple miruro mirrors, distinct providers appear first
  const interleaved = dedupeAndSortCandidates([
    { provider: 'miruro', server: 's1', tier: 1, type: 'hls', isM3U8: true, url: 'https://m1.test/a.m3u8', subtitleTracks: [{ src: 'a' }] },
    { provider: 'miruro', server: 's2', tier: 1, type: 'hls', isM3U8: true, url: 'https://m2.test/b.m3u8', subtitleTracks: [{ src: 'b' }] },
    { provider: 'zokoanime', tier: 1, type: 'hls', isM3U8: true, url: 'https://z.test/ep9.m3u8', subtitleTracks: [{ src: 'z' }] },
    { provider: 'anikoto', tier: 1, type: 'hls', isM3U8: true, url: 'https://a.test/ep9.m3u8', subtitleTracks: [{ src: 'a' }] },
    { provider: 'megaplay', tier: 1, type: 'hls', isM3U8: true, url: 'https://a.test/ep9.m3u8', subtitleTracks: [{ src: 'a' }] },
    { provider: 'miruro', server: 'vid', tier: 1, type: 'hls', isM3U8: true, url: 'https://a.test/ep9.m3u8', subtitleTracks: [{ src: 'a' }] },
  ]);

  assert.equal(interleaved[0].provider, 'zokoanime');
  assert.equal(interleaved[1].provider, 'anikoto');
  assert.equal(interleaved[2].provider, 'miruro');
  assert.equal(interleaved[3].provider, 'miruro');
  // anikoto won the shared URL over miruro's Vid mirror
  assert.equal(interleaved.filter((c) => c.url === 'https://a.test/ep9.m3u8').length, 1);
});

test('Cloud Sync Tombstones: removes deleted/cleared entries, handles ISO/ms/s deletedAt, filters stale cloud items, and clears tombstone on re-watch', async () => {
  const {
    reconcileHistoryLists,
    mergeCloudHistory,
    readHistoryFile,
    writeHistoryFile,
    getNyanimeApiBases,
  } = await import('../bin/lib/cloud-sync.mjs');

  assert.equal(getNyanimeApiBases().includes('https://nyanime.qzz.io'), false, 'Deprecated nyanime.qzz.io mirror must be removed');

  const now = Date.now();
  const oldTs = now - 60_000;
  const delTs = now - 30_000;
  const newTs = now - 5_000;

  const frierenOld = {
    id: 'mal::52991',
    malId: 52991,
    title: "Frieren: Beyond Journey's End",
    episode: 4,
    timestamp: oldTs,
    category: 'sub',
    watchTime: 200,
    duration: 1440,
    totalEpisodes: 28,
  };
  const narutoOld = {
    id: 'anilist::20',
    anilistId: 20,
    title: 'Naruto',
    episode: 10,
    timestamp: oldTs,
    category: 'sub',
    watchTime: 300,
    duration: 1440,
    totalEpisodes: 220,
  };

  // 1. Tombstone with ISO deletedAt string removes matching mal:: entry across anilist::/title AND filters stale cloud entry
  const r1 = reconcileHistoryLists(
    [frierenOld, narutoOld],
    [{ ...frierenOld, id: 'anilist::154587', anilistId: 154587 }],
    {
      tombstones: [
        {
          animeSlug: 'anilist::154587',
          anilistId: 154587,
          animeTitle: "Frieren: Beyond Journey's End",
          deletedAt: new Date(delTs).toISOString(),
        },
      ],
    },
  );
  assert.equal(r1.removedFromLocal, 1);
  assert.equal(r1.merged.length, 1);
  assert.equal(r1.merged[0].id, 'anilist::20');
  assert.equal(r1.toPushToCloud.some((e) => /frieren/i.test(e.title)), false);

  // 2. Numeric animeId-only tombstone with epoch-seconds deletedAt removes matching entry
  const r2 = reconcileHistoryLists(
    [narutoOld],
    [],
    { tombstones: [{ animeId: 20, deletedAt: Math.floor(delTs / 1000) }] },
  );
  assert.equal(r2.removedFromLocal, 1);
  assert.equal(r2.merged.length, 0);

  // 3. Re-watching after deletion (timestamp > deletedAt) survives and is pushed back up
  const r3 = reconcileHistoryLists(
    [{ ...narutoOld, episode: 11, timestamp: newTs }],
    [],
    { tombstones: [{ animeId: 20, deletedAt: delTs }] },
  );
  assert.equal(r3.removedFromLocal, 0);
  assert.equal(r3.merged.length, 1);
  assert.equal(r3.toPushToCloud.length, 1);

  // 4. End-to-end historyClearedAt (ISO timestampValue) removes all local items and persists empty file
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ny-cli-tomb-'));
  const histPath = path.join(tmpDir, 'history');
  const progPath = path.join(tmpDir, 'progress');
  writeHistoryFile([narutoOld], histPath);

  let patchedBody = null;
  const mockClearFetch = async (url, init = {}) => {
    const u = String(url);
    if (u.includes('/api/cli/')) return new Response('{}', { status: 503 });
    if (u.includes('firestore.googleapis.com') && (!init.method || init.method === 'GET')) {
      return new Response(
        JSON.stringify({
          fields: {
            history: { arrayValue: { values: [] } },
            historyClearedAt: { timestampValue: new Date(delTs).toISOString() },
            historyTombstones: { arrayValue: { values: [] } },
          },
        }),
        { status: 200 },
      );
    }
    if (u.includes('firestore.googleapis.com') && init.method === 'PATCH') {
      patchedBody = JSON.parse(init.body);
      return new Response('{}', { status: 200 });
    }
    return new Response('', { status: 404 });
  };

  try {
    const syncRes = await mergeCloudHistory({
      auth: { uid: 'uid-tomb', idToken: 'tok', refreshToken: '', username: 'Tester' },
      fetchImpl: mockClearFetch,
      apiBases: ['https://www.nyanime.qd.je'],
      historyPath: histPath,
      progressPath: progPath,
      skipOnlineCheck: true,
    });
    assert.equal(syncRes.removed, 1);
    assert.equal(syncRes.pushed, 0);
    assert.match(syncRes.message, /Removed 1 deleted/i);
    assert.equal(patchedBody, null, 'Cleared local item must never be pushed back to Firestore');
    assert.equal(readHistoryFile(histPath).length, 0, 'Empty history must be persisted locally');

    // 5. Re-watching a tombstoned anime removes its tombstone on Firestore PATCH
    writeHistoryFile([{ ...narutoOld, episode: 12, timestamp: newTs }], histPath);
    const mockRewatchFetch = async (url, init = {}) => {
      const u = String(url);
      if (u.includes('/api/cli/')) return new Response('{}', { status: 503 });
      if (u.includes('firestore.googleapis.com') && (!init.method || init.method === 'GET')) {
        return new Response(
          JSON.stringify({
            fields: {
              history: { arrayValue: { values: [] } },
              historyTombstones: {
                arrayValue: {
                  values: [
                    {
                      mapValue: {
                        fields: {
                          animeId: { integerValue: '20' },
                          animeSlug: { stringValue: 'anilist::20' },
                          animeTitle: { stringValue: 'Naruto' },
                          deletedAt: { integerValue: String(delTs) },
                        },
                      },
                    },
                  ],
                },
              },
            },
          }),
          { status: 200 },
        );
      }
      if (u.includes('firestore.googleapis.com') && init.method === 'PATCH') {
        patchedBody = JSON.parse(init.body);
        return new Response('{}', { status: 200 });
      }
      return new Response('', { status: 404 });
    };

    const reRes = await mergeCloudHistory({
      auth: { uid: 'uid-tomb', idToken: 'tok', refreshToken: '', username: 'Tester' },
      fetchImpl: mockRewatchFetch,
      apiBases: ['https://www.nyanime.qd.je'],
      historyPath: histPath,
      progressPath: progPath,
      skipOnlineCheck: true,
    });
    assert.equal(reRes.pushed, 1);
    assert.equal(patchedBody?.fields?.historyTombstones?.arrayValue?.values?.length ?? -1, 0, 'Tombstone must be cleared after newer rewatch');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Windows compatibility: no bare which calls and installers use npm.cmd with fallback chaining', () => {
  const playerSrc = fs.readFileSync(path.join(ROOT, 'src/services/player.ts'), 'utf8');
  const cmdSrc = fs.readFileSync(path.join(ROOT, 'bin/lib/commands.mjs'), 'utf8');
  const doctorSrc = fs.readFileSync(path.join(ROOT, 'doctor.mjs'), 'utf8');
  const ps1Src = fs.readFileSync(path.join(ROOT, 'install.ps1'), 'utf8');
  const chocoSrc = fs.readFileSync(path.join(ROOT, 'packaging/chocolatey/tools/chocolateyInstall.ps1'), 'utf8');
  const chocoUnSrc = fs.readFileSync(path.join(ROOT, 'packaging/chocolatey/tools/chocolateyUninstall.ps1'), 'utf8');
  const scoopSrc = fs.readFileSync(path.join(ROOT, 'bucket/ny-cli.json'), 'utf8');

  assert.equal(/spawnSync\('which'/.test(playerSrc), false, 'player.ts must use where on Windows');
  assert.equal(/spawnSync\('which'/.test(cmdSrc), false, 'commands.mjs must use where on Windows');
  assert.ok(doctorSrc.includes('webtorrent.cmd'), 'doctor.mjs must handle webtorrent.cmd on Windows');
  assert.ok(ps1Src.includes('npm.cmd'), 'install.ps1 must prefer npm.cmd');
  assert.ok(ps1Src.includes('Install-WithFallbacks'), 'install.ps1 must chain winget -> choco -> scoop');
  assert.ok(chocoSrc.includes('Update-SessionEnvironment'), 'chocolateyInstall.ps1 must refresh PATH');
  assert.ok(chocoSrc.includes('npm.cmd'), 'chocolateyInstall.ps1 must prefer npm.cmd');
  assert.ok(chocoUnSrc.includes('npm.cmd'), 'chocolateyUninstall.ps1 must prefer npm.cmd');
  assert.ok(scoopSrc.includes('npm.cmd'), 'bucket/ny-cli.json post_install must prefer npm.cmd');
});
