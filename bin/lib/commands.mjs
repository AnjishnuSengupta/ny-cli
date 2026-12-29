import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import {
  authFile,
  configDir,
  configFile,
  dataDir,
  historyFile,
  myListFile,
  progressFile,
  stateDir,
  cacheDir,
  ensureDirs,
  ensureSecureFiles,
} from '../../paths.mjs';
import {
  DEFAULT_CONFIG,
  getDefaultDownloadDir,
  loadConfigWithSources,
  redactUrl,
  resetConfig,
  setConfigKey,
} from '../../config.mjs';
import { getMpvSkipArgs } from '../../skip.mjs';
import {
  attachMpvProgressTracker,
  formatTimestamp,
  getMpvIpcSocketPath,
  shouldResumeAt,
} from './mpv-tracker.mjs';
import {
  createStyler,
  emitCliError,
  EXIT_CODES,
  isStdinTty,
  isStdoutTty,
  resolveColorEnabled,
  sanitizeTerminalText,
  suggestMatch,
  writeJsonStdout,
} from './term.mjs';
import {
  ensureBackendReady,
  fetchBackendJson,
  stopRunningBackend,
} from './backend-client.mjs';
import {
  mergeCloudHistory,
  readAuthState,
  syncToCloud,
  upsertLocalHistoryFile,
} from './cloud-sync.mjs';
import {
  buildInviteCommand,
  buildSyncplayArgs,
  findSyncplayCommand,
  generateWatchPartyRoom,
  getSyncplayInstallHint,
} from './syncplay.mjs';

export const SUBCOMMANDS = [
  'search',
  'info',
  'browse',
  'watch',
  'download',
  'continue',
  'history',
  'sync',
  'list',
  'config',
  'auth',
  'doctor',
  'update',
  'stop',
  'completion',
  'version',
  'help',
];

const COMMAND_HELP = {
  search: `Search anime across AniList, AniKoto, and Kitsu.

USAGE
  ny-cli search <query> [flags]

EXAMPLES
  ny-cli search "frieren"
  ny-cli search "doctor stone" --limit 5 --json
  ny-cli search "dandadan" --json --fields id,title,averageScore

FLAGS
  -l, --limit <n>     Max results to return (default: 15)
  -p, --page <n>      Page number (default: 1)
      --json          Emit JSON to stdout
      --fields <list> Comma-separated JSON fields to include`,

  info: `Fetch full metadata and episode counts for an anime ID or title.

USAGE
  ny-cli info <id-or-query> [flags]

EXAMPLES
  ny-cli info "frieren" --json
  ny-cli info anilist::154587 --json

FLAGS
      --json          Emit JSON to stdout
      --fields <list> Comma-separated JSON fields to include`,

  browse: `Browse curated anime feeds (trending, airing, top-rated, genre, season).

USAGE
  ny-cli browse [category] [flags]

CATEGORIES
  trending | popular-season | top-rated | airing | upcoming | movies | genre | season

EXAMPLES
  ny-cli browse trending --limit 10
  ny-cli browse genre --genre Action --sort score --json
  ny-cli browse season --season SPRING --year 2026

FLAGS
      --genre <name>  Genre name (when category is genre)
      --season <name> Season: WINTER|SPRING|SUMMER|FALL
      --year <yyyy>   Release year
      --sort <key>    popularity|score|trending|title
  -p, --page <n>      Page number (default: 1)
  -l, --limit <n>     Max results to display
      --json          Emit JSON to stdout`,

  watch: `Resolve and play an anime episode in mpv, vlc, or Syncplay (Watch With Friends).

USAGE
  ny-cli watch <query-or-id> [flags]

EXAMPLES
  ny-cli watch "frieren" -e 1
  ny-cli watch "cowboy bebop" -e 5 --dub --player mpv
  ny-cli watch "frieren" -e 1 --syncplay
  ny-cli watch "frieren" -e 1 --syncplay --room nyanime-frieren-ep1-4821 --host syncplay.pl:8999
  ny-cli watch "solo leveling" -e 1 --dry-run --json

FLAGS
  -e, --episode <n>   Episode number (default: 1 or resume)
      --sub           Prefer Japanese audio with subtitles
      --dub           Prefer English dub
      --player <name> auto|mpv|vlc|syncplay
      --syncplay      Launch in Syncplay to watch in sync with friends
      --room <name>   Syncplay room name (auto-generated if omitted)
      --host <server> Syncplay server host:port (optional; defaults to GUI picker)
      --name <user>   Syncplay display name (optional)
      --skip <mode>   AniSkip mode: off|chapters|auto
  -n, --dry-run       Resolve stream and print plan without launching player
      --json          Emit JSON to stdout`,

  download: `Download one or more anime episodes via FFmpeg, yt-dlp, or WebTorrent.

USAGE
  ny-cli download <query-or-id> [flags]

EXAMPLES
  ny-cli download "frieren" -e 1
  ny-cli download "dandadan" --episodes 1-3 --sub --dry-run
  ny-cli download "frieren" -e 1 --out ~/Anime --json

FLAGS
  -e, --episode <n>   Single episode number
      --episodes <s>  Range or list (e.g. 1-5, 1,3,5, all)
      --sub           Prefer subbed streams
      --dub           Prefer dubbed streams
  -o, --out <dir>     Output directory (default: ~/Downloads/ny-cli)
  -n, --dry-run       Resolve streams and print download plan without downloading
      --json          Emit JSON to stdout`,

  history: `List local watch history and playback progress.

USAGE
  ny-cli history [flags]

EXAMPLES
  ny-cli history
  ny-cli history --limit 10 --json`,

  continue: `Alias for 'ny-cli history' (interactive TUI opens Continue Watching).

USAGE
  ny-cli continue [flags]`,

  list: `Manage your local My List bookmarks.

USAGE
  ny-cli list [show|add|remove] [id-or-query] [flags]

EXAMPLES
  ny-cli list show --json
  ny-cli list add "frieren"
  ny-cli list remove anilist::154587`,

  config: `Inspect or update unified ny-cli configuration.

USAGE
  ny-cli config [list|get|set|reset|path] [key] [value] [flags]

EXAMPLES
  ny-cli config list --show-sources
  ny-cli config get player
  ny-cli config set skipMode auto
  ny-cli config set providers.vidsrc false
  ny-cli config path --json

FLAGS
      --show-sources  Show whether each value comes from flag, env, config.json, or default
      --json          Emit JSON to stdout`,

  auth: `Manage NyAnime cloud sync authentication.

USAGE
  ny-cli auth [status|login|logout] [flags]

EXAMPLES
  ny-cli auth status --json
  echo "$NY_UID" | ny-cli auth login --token-stdin --username "otaku"
  ny-cli auth logout

FLAGS
      --token-stdin   Read Firebase UID token from stdin (non-interactive)
      --username <n>  Display username when logging in via --token-stdin
      --json          Emit JSON to stdout`,

  sync: `Two-way sync local watch history with your NyAnime web & cloud account.

USAGE
  ny-cli sync [flags]

EXAMPLES
  ny-cli sync
  ny-cli sync --json

FLAGS
      --json          Emit sync result as JSON`,

  doctor: `Run environment, DNS, media tool, and backend diagnostics.

USAGE
  ny-cli doctor [flags]

FLAGS
      --json          Emit structured diagnostics JSON to stdout
      --color <mode>  auto|always|never`,

  update: `Check for or install ny-cli updates.

USAGE
  ny-cli update [flags]

FLAGS
  -c, --check         Check npm registry without installing
  -f, --force         Reinstall even if already on latest version
      --json          Emit JSON to stdout`,

  stop: `Stop the background ny-cli backend daemon if running.

USAGE
  ny-cli stop [--json]`,

  completion: `Generate shell completion script for bash, zsh, or fish.

USAGE
  ny-cli completion <bash|zsh|fish>

EXAMPLES
  ny-cli completion bash >> ~/.bashrc
  ny-cli completion zsh > ~/.zsh/completions/_ny-cli`,
};

export function printRootHelp(pkgVersion, color = 'auto') {
  const s = createStyler(resolveColorEnabled(color, process.stdout));
  const banner = `${s.sakura('◈')} ${s.bold('ny-cli')} ${s.dim(`v${pkgVersion}`)} — Anime streaming TUI & composable CLI`;
  process.stdout.write(`${banner}

${s.bold('USAGE')}
  ny-cli [flags]                    Launch responsive Anime Cockpit TUI
  ny-cli <command> [args] [flags]   Run a composable CLI command

${s.bold('DISCOVER & STREAM')}
  search <query>       Search anime across AniList, AniKoto, and Kitsu
  browse [category]    Browse trending, airing, top-rated, genre, or season
  info <id-or-query>   Show detailed metadata and episode counts
  watch <query>        Stream an episode directly in mpv or vlc
  download <query>     Download episode(s) with embedded subtitles

${s.bold('LIBRARY & SYSTEM')}
  continue, history    View watch history and episode progress
  sync                 Sync watch history between CLI and NyAnime website
  list [action]        Manage My List bookmarks (show, add, remove)
  config [action]      Inspect or modify config (list, get, set, reset, path)
  auth [action]        Manage NyAnime cloud sync auth (status, login, logout)
  doctor               Run environment, DNS, player & backend diagnostics
  update               Check or install ny-cli updates
  stop                 Stop the background backend daemon
  completion <shell>   Print bash, zsh, or fish shell completions

${s.bold('GLOBAL FLAGS')}
  -q, --query <text>   Launch TUI directly into Search with query
      --tui            Force interactive TUI cockpit
      --json           Emit machine-readable JSON on stdout
      --fields <list>  Select top-level fields in JSON output
      --color <mode>   Color policy: auto | always | never (also --no-color)
      --no-input       Never prompt on stdin; fail fast if input required
  -n, --dry-run        Preview mutating/playback plan without executing
  -V, --version        Show version
  -h, --help           Show help

${s.bold('EXAMPLES')}
  ny-cli                            Open responsive Anime Cockpit TUI
  ny-cli search "doctor stone"      Search without subcommand collisions
  ny-cli watch "frieren" -e 1       Play Episode 1 immediately in mpv
  ny-cli browse trending --json     Pipe trending anime JSON to jq
  ny-cli doctor --json              Check health programmatically

${s.bold('EXIT CODES')}
  0   Success
  1   Operational failure (network, player, backend, or check failed)
  2   Usage error (unknown flag/command or missing argument)
  130 Interrupted by SIGINT (Ctrl-C)

${s.dim('Docs: https://www.nyanime.qd.je · Help on a command: ny-cli help <command>')}
`);
}

export function printCommandHelp(cmd, pkgVersion, color = 'auto') {
  if (!cmd || !COMMAND_HELP[cmd]) {
    printRootHelp(pkgVersion, color);
    return;
  }
  process.stdout.write(`${COMMAND_HELP[cmd]}\n`);
}

function getAnimeTitle(a) {
  if (!a) return 'Untitled';
  if (typeof a.name === 'string' && a.name.trim()) return a.name.trim();
  if (typeof a.title === 'string' && a.title.trim()) return a.title.trim();
  if (a.title && typeof a.title === 'object') {
    return a.title.english || a.title.romaji || a.title.userPreferred || a.title.native || 'Untitled';
  }
  if (typeof a.jname === 'string' && a.jname.trim()) return a.jname.trim();
  return 'Untitled';
}

function readHistoryEntries() {
  try {
    if (!fs.existsSync(historyFile)) return [];
    const content = fs.readFileSync(historyFile, 'utf8');
    const progressMap = readProgressMap();
    return content
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const parts = line.split('|');
        const id = parts[0];
        const title = parts[1];
        const episode = parseInt(parts[2], 10) || 1;
        const timestamp = parseInt(parts[3], 10) || 0;
        const category = parts[4] === 'dub' ? 'dub' : 'sub';
        let watchTime = parseFloat(parts[5]) || 0;
        let duration = parseFloat(parts[6]) || 0;
        const totalEpisodes = parseInt(parts[7], 10) || 0;
        const prog = progressMap[`${id}:${episode}`];
        if (prog) {
          watchTime = prog.watchTime || watchTime;
          duration = prog.duration || duration;
        }
        const percent = duration > 0 ? Math.min(100, Math.round((watchTime / duration) * 100)) : 0;
        return { id, title, episode, timestamp, category, watchTime, duration, percent, totalEpisodes };
      })
      .filter((h) => h.id && h.title && h.id !== 'undefined' && h.title !== 'undefined');
  } catch {
    return [];
  }
}

function readProgressMap() {
  try {
    if (!fs.existsSync(progressFile)) return {};
    return JSON.parse(fs.readFileSync(progressFile, 'utf8')) || {};
  } catch {
    return {};
  }
}

function saveProgressEntry(animeId, episode, watchTime, duration) {
  try {
    ensureDirs();
    const progress = readProgressMap();
    progress[`${animeId}:${episode}`] = {
      watchTime: Math.max(0, Math.floor(Number(watchTime) || 0)),
      duration: Math.max(0, Math.floor(Number(duration) || 0)),
      updated: Date.now(),
    };
    fs.writeFileSync(progressFile, JSON.stringify(progress, null, 2), { mode: 0o600 });
    try { fs.chmodSync(progressFile, 0o600); } catch {}
  } catch {}
}

function readMyListEntries() {
  try {
    if (!fs.existsSync(myListFile)) return [];
    const data = JSON.parse(fs.readFileSync(myListFile, 'utf8'));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function writeMyListEntries(items) {
  ensureDirs();
  fs.writeFileSync(myListFile, JSON.stringify(items, null, 2), { mode: 0o600 });
  try { fs.chmodSync(myListFile, 0o600); } catch {}
}

function detectInstallChannel(packageRoot) {
  const marker = path.join(packageRoot, '.install-channel');
  if (fs.existsSync(marker)) {
    try {
      const ch = fs.readFileSync(marker, 'utf8').trim().toLowerCase();
      if (['rpm', 'aur', 'deb', 'homebrew', 'scoop', 'npm'].includes(ch)) return ch;
    } catch {}
  }
  const rootNormalized = packageRoot.replace(/\\/g, '/');
  if (rootNormalized.includes('scoop/apps/ny-cli')) return 'scoop';
  if (rootNormalized.includes('/Cellar/ny-cli') || rootNormalized.includes('/opt/homebrew') || rootNormalized.includes('/usr/local/Cellar')) {
    return 'homebrew';
  }
  if (process.platform === 'linux') {
    try {
      if (fs.existsSync('/etc/arch-release')) {
        const pac = spawnSync('pacman', ['-Qo', packageRoot], { stdio: 'pipe' });
        if (pac.status === 0) return 'aur';
      }
    } catch {}
    try {
      const rpm = spawnSync('rpm', ['-qf', packageRoot], { stdio: 'pipe' });
      if (rpm.status === 0) return 'rpm';
    } catch {}
    try {
      const dpkg = spawnSync('dpkg', ['-S', packageRoot], { stdio: 'pipe' });
      if (dpkg.status === 0) return 'deb';
    } catch {}
  }
  return 'npm';
}

function compareSemver(a, b) {
  const pa = String(a || '').replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '').replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const na = pa[i] ?? 0;
    const nb = pb[i] ?? 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

export async function handleUpdate({ flags, pkgVersion, packageRoot }) {
  const channel = detectInstallChannel(packageRoot);
  const s = createStyler(resolveColorEnabled(flags.color, process.stdout));

  if (!flags.json) {
    process.stderr.write(`Checking npm registry for @anjishnusengupta/ny-cli updates...\n`);
  }

  let latestVersion = null;
  try {
    const res = await fetch('https://registry.npmjs.org/@anjishnusengupta/ny-cli/latest', {
      signal: AbortSignal.timeout(6000),
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      latestVersion = data.version;
    }
  } catch {}

  if (!latestVersion) {
    try {
      const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
      const out = spawnSync(npmCmd, ['view', '@anjishnusengupta/ny-cli', 'version'], {
        encoding: 'utf8',
        timeout: 6000,
        shell: process.platform === 'win32',
      });
      if (out.status === 0 && out.stdout.trim()) latestVersion = out.stdout.trim();
    } catch {}
  }

  if (!latestVersion) {
    return emitCliError({
      code: 'UPDATE_CHECK_FAILED',
      message: 'Could not fetch latest version from npm registry',
      remediation: 'Check your network connection or run: npm install -g @anjishnusengupta/ny-cli@latest',
      json: flags.json,
      color: flags.color,
    });
  }

  const updateAvailable = compareSemver(latestVersion, pkgVersion) > 0;
  if (flags.check || (!updateAvailable && !flags.force)) {
    if (flags.json) {
      writeJsonStdout({
        currentVersion: pkgVersion,
        latestVersion,
        updateAvailable,
        channel,
        installed: false,
      }, flags.fields);
    } else {
      process.stdout.write(`Current: v${pkgVersion} (${channel})\nLatest:  v${latestVersion}\n`);
      if (updateAvailable) {
        process.stdout.write(`${s.yellow(`Update available: v${pkgVersion} -> v${latestVersion}`)}\nRun: ny-cli update\n`);
      } else {
        process.stdout.write(`${s.green(`ny-cli is up to date (v${pkgVersion}).`)}\n`);
      }
    }
    return EXIT_CODES.OK;
  }

  if (channel !== 'npm') {
    const cmds = {
      rpm: 'sudo dnf upgrade ny-cli',
      aur: 'yay -S ny-cli',
      deb: 'sudo apt update && sudo apt install --only-upgrade ny-cli',
      homebrew: 'brew upgrade ny-cli',
      scoop: 'scoop update ny-cli',
      nix: 'nix profile upgrade ny-cli',
    };
    const hint = cmds[channel] || 'Use your system package manager to upgrade ny-cli';
    if (flags.json) {
      writeJsonStdout({
        currentVersion: pkgVersion,
        latestVersion,
        updateAvailable,
        channel,
        installed: false,
        remediation: hint,
      }, flags.fields);
    } else {
      process.stdout.write(`Installed via ${channel.toUpperCase()}. Update using:\n  ${hint}\n`);
    }
    return EXIT_CODES.OK;
  }

  if (flags.dryRun) {
    const cmd = `npm install -g @anjishnusengupta/ny-cli@${latestVersion}`;
    if (flags.json) {
      writeJsonStdout({ dryRun: true, command: cmd, currentVersion: pkgVersion, latestVersion }, flags.fields);
    } else {
      process.stdout.write(`[dry-run] Would stop backend and run: ${cmd}\n`);
    }
    return EXIT_CODES.OK;
  }

  stopRunningBackend({ packageRoot, quiet: flags.quiet || flags.json });
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const pkgSpec = `@anjishnusengupta/ny-cli@${latestVersion}`;
  const res = spawnSync(npmCmd, ['install', '-g', pkgSpec], {
    stdio: flags.json ? 'pipe' : 'inherit',
    shell: process.platform === 'win32',
  });

  if (res.status !== 0) {
    return emitCliError({
      code: 'UPDATE_INSTALL_FAILED',
      message: `npm install -g ${pkgSpec} exited with status ${res.status ?? 'unknown'}`,
      remediation: process.platform === 'win32' ? `npm install -g ${pkgSpec}` : `sudo npm install -g ${pkgSpec}`,
      json: flags.json,
      color: flags.color,
    });
  }

  if (flags.json) {
    writeJsonStdout({ currentVersion: pkgVersion, latestVersion, installed: true, channel }, flags.fields);
  } else {
    process.stdout.write(`${s.green(`✓ Updated ny-cli to v${latestVersion}`)}\n`);
  }
  return EXIT_CODES.OK;
}

function resolvePlayerBin(preferred) {
  if (preferred && preferred !== 'auto') return preferred;
  const checker = os.platform() === 'win32' ? 'where' : 'which';
  for (const cand of ['mpv', 'vlc', 'iina']) {
    try {
      const r = spawnSync(checker, [cand], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      if (r.status === 0 && r.stdout.trim()) return cand;
    } catch {}
  }
  return 'mpv';
}

export function sortSubtitleTracks(rawTracks, fallbackSub) {
  const seen = new Set();
  const list = [];
  if (Array.isArray(rawTracks)) {
    for (const t of rawTracks) {
      const src = t?.src || t?.url || t?.file;
      if (!src || typeof src !== 'string' || seen.has(src)) continue;
      seen.add(src);
      list.push({ src, label: t.label || t.lang || 'Subtitle', lang: t.lang || '', default: Boolean(t.default) });
    }
  }
  if (fallbackSub && typeof fallbackSub === 'string' && !seen.has(fallbackSub)) {
    list.push({ src: fallbackSub, label: 'Subtitle', lang: '', default: false });
  }
  const isEng = (t) => /^en([_-]|$)|^eng\b/i.test(t.lang || '') || /\benglish\b|^en\b/i.test(t.label || '');
  list.sort((a, b) => {
    const ae = isEng(a) ? 1 : 0;
    const be = isEng(b) ? 1 : 0;
    if (ae !== be) return be - ae;
    return (b.default ? 1 : 0) - (a.default ? 1 : 0);
  });
  return list;
}

export function buildPlayerCommandArgs(
  player,
  url,
  headers,
  title,
  subtitlesInput,
  { audioType = 'sub', skipArgs = [], startTime = 0, ipcSocketPath = '' } = {}
) {
  const tracks = Array.isArray(subtitlesInput)
    ? sortSubtitleTracks(subtitlesInput)
    : subtitlesInput
      ? [{ src: subtitlesInput, label: 'English', lang: 'en', default: true }]
      : [];
  const startSec = startTime && startTime > 2 ? Math.floor(startTime) : 0;

  if (player === 'vlc') {
    const args = [url];
    if (headers?.Referer) args.push(`--http-referrer=${headers.Referer}`);
    if (headers?.['User-Agent']) args.push(`--http-user-agent=${headers['User-Agent']}`);
    if (title) args.push(`--meta-title=${title}`);
    if (tracks[0]?.src) args.push(`--sub-file=${tracks[0].src}`);
    if (audioType === 'sub') args.push('--sub-language=en,eng', '--audio-language=ja,jpn');
    else args.push('--audio-language=en,eng');
    if (startSec > 0) args.push(`--start-time=${startSec}`);
    args.push('--play-and-exit');
    return args;
  }
  const args = [url];
  if (headers) {
    for (const [k, v] of Object.entries(headers)) {
      args.push(`--http-header-fields-append=${k}: ${v}`);
    }
  }
  if (title) {
    args.push(`--title=${title}`, `--force-media-title=${title}`);
  }
  for (const t of tracks) {
    args.push(`--sub-file=${t.src}`);
  }
  if (audioType === 'sub') {
    args.push('--alang=jpn,ja,Japanese', '--slang=eng,en,English');
    if (tracks.length > 0) args.push('--sid=1');
  } else {
    args.push('--alang=eng,en,English', '--slang=eng,en,English');
  }
  if (startSec > 0) args.push(`--start=${startSec}`);
  if (ipcSocketPath) args.push(`--input-ipc-server=${ipcSocketPath}`);
  if (skipArgs.length) args.push(...skipArgs);
  return args;
}

function parseEpisodeRange(spec, maxEp) {
  if (!spec) return [1];
  const s = String(spec).trim().toLowerCase();
  if (s === 'all') {
    return Array.from({ length: Math.max(1, maxEp) }, (_, i) => i + 1);
  }
  const nums = new Set();
  for (const part of s.split(',')) {
    const trimmed = part.trim();
    const rangeMatch = trimmed.match(/^(\d+)-(\d+)$/);
    if (rangeMatch) {
      const a = parseInt(rangeMatch[1], 10);
      const b = parseInt(rangeMatch[2], 10);
      for (let n = Math.min(a, b); n <= Math.max(a, b); n++) {
        if (n >= 1) nums.add(n);
      }
    } else if (/^\d+$/.test(trimmed)) {
      const n = parseInt(trimmed, 10);
      if (n >= 1) nums.add(n);
    } else {
      throw new Error(`Invalid episode specification '${spec}'. Use e.g. 1, 1-5, 1,3,5, or all.`);
    }
  }
  return Array.from(nums).sort((a, b) => a - b);
}

async function resolveAnimeTarget(port, queryOrId) {
  if (/^(anilist::|mal::|kitsu::|anikoto::)/i.test(queryOrId) || /^[a-z0-9-]+-\d+$/i.test(queryOrId)) {
    const info = await fetchBackendJson(port, `/api/aniwatch?action=info&id=${encodeURIComponent(queryOrId)}`);
    return info;
  }
  const searchData = await fetchBackendJson(port, `/api/aniwatch?action=search&q=${encodeURIComponent(queryOrId)}&page=1`);
  const first = searchData?.animes?.[0];
  if (!first) return null;
  const info = await fetchBackendJson(port, `/api/aniwatch?action=info&id=${encodeURIComponent(first.id)}`);
  return info;
}

export function generateCompletionScript(shell) {
  const cmds = SUBCOMMANDS.join(' ');
  if (shell === 'bash') {
    return `_ny_cli_completions() {
  local cur prev
  COMPREPLY=()
  cur="\${COMP_WORDS[COMP_CWORD]}"
  prev="\${COMP_WORDS[COMP_CWORD-1]}"
  if [[ \${COMP_CWORD} -eq 1 ]]; then
    COMPREPLY=( $(compgen -W "${cmds}" -- "\${cur}") )
    return 0
  fi
  case "\${COMP_WORDS[1]}" in
    browse)
      COMPREPLY=( $(compgen -W "trending popular-season top-rated airing upcoming movies genre season" -- "\${cur}") )
      ;;
    config)
      COMPREPLY=( $(compgen -W "list get set reset path" -- "\${cur}") )
      ;;
    auth)
      COMPREPLY=( $(compgen -W "status login logout" -- "\${cur}") )
      ;;
    list)
      COMPREPLY=( $(compgen -W "show add remove" -- "\${cur}") )
      ;;
    completion)
      COMPREPLY=( $(compgen -W "bash zsh fish" -- "\${cur}") )
      ;;
  esac
}
complete -F _ny_cli_completions ny-cli
`;
  }
  if (shell === 'zsh') {
    return `#compdef ny-cli
_ny_cli() {
  local -a commands
  commands=(
    'search:Search anime across providers'
    'info:Show anime metadata and episode counts'
    'browse:Browse trending, airing, genre, or season'
    'watch:Stream an episode directly'
    'download:Download episode(s)'
    'continue:Resume watch history'
    'history:List watch history'
    'sync:Sync watch history with cloud'
    'list:Manage My List bookmarks'
    'config:Inspect or update configuration'
    'auth:Manage cloud sync auth'
    'doctor:Run diagnostics'
    'update:Check or install updates'
    'stop:Stop background backend daemon'
    'completion:Generate shell completions'
    'version:Show version'
    'help:Show help'
  )
  _describe 'command' commands
}
compdef _ny_cli ny-cli
`;
  }
  if (shell === 'fish') {
    return SUBCOMMANDS.map((c) => `complete -c ny-cli -n "__fish_use_subcommand" -a "${c}"`).join('\n') + '\n';
  }
  return null;
}

export async function dispatchSubcommand({ cmd, rest, flags, pkgVersion, packageRoot }) {
  const s = createStyler(resolveColorEnabled(flags.color, process.stdout));

  if (cmd === 'version') {
    if (flags.json) writeJsonStdout({ name: 'ny-cli', version: pkgVersion }, flags.fields);
    else process.stdout.write(`ny-cli v${pkgVersion}\n`);
    return EXIT_CODES.OK;
  }

  if (cmd === 'help') {
    printCommandHelp(rest[0], pkgVersion, flags.color);
    return EXIT_CODES.OK;
  }

  if (cmd === 'completion') {
    const shell = rest[0];
    if (!shell || !['bash', 'zsh', 'fish'].includes(shell)) {
      return emitCliError({
        code: 'USAGE_ERROR',
        message: `Expected shell name: bash, zsh, or fish (got '${shell || ''}')`,
        remediation: 'Run: ny-cli completion bash',
        json: flags.json,
        exitCode: EXIT_CODES.USAGE,
        color: flags.color,
      });
    }
    process.stdout.write(generateCompletionScript(shell));
    return EXIT_CODES.OK;
  }

  if (cmd === 'stop') {
    const stoppedPid = stopRunningBackend({ packageRoot, quiet: flags.quiet || flags.json });
    if (flags.json) {
      writeJsonStdout({ stopped: Boolean(stoppedPid), pid: stoppedPid }, flags.fields);
    } else if (stoppedPid) {
      process.stdout.write(`${s.green('✓')} Stopped backend (PID ${stoppedPid})\n`);
    } else {
      process.stdout.write(`No running ny-cli backend found.\n`);
    }
    return EXIT_CODES.OK;
  }

  if (cmd === 'doctor') {
    const { runDoctor } = await import('../../doctor.mjs');
    return await runDoctor({ json: flags.json, color: flags.color });
  }

  if (cmd === 'update') {
    return await handleUpdate({ flags, pkgVersion, packageRoot });
  }

  if (cmd === 'config') {
    const action = rest[0] || 'list';
    if (action === 'path') {
      const pathsObj = { configFile, configDir, stateDir, dataDir, cacheDir };
      if (flags.json) writeJsonStdout(pathsObj, flags.fields);
      else {
        for (const [k, v] of Object.entries(pathsObj)) {
          process.stdout.write(`${k.padEnd(12)} ${v}\n`);
        }
      }
      return EXIT_CODES.OK;
    }
    if (action === 'list') {
      const { config, sources } = loadConfigWithSources({ reload: true });
      const safeConfig = {
        ...config,
        relayUrl: redactUrl(config.relayUrl),
        proxyUrl: redactUrl(config.proxyUrl),
        effectiveDownloadDir: config.downloadDir || getDefaultDownloadDir(),
      };
      if (flags.json) {
        writeJsonStdout(flags.showSources ? { config: safeConfig, sources } : safeConfig, flags.fields);
      } else {
        for (const [k, v] of Object.entries(safeConfig)) {
          if (k === 'providers') {
            for (const [pk, pv] of Object.entries(v)) {
              const srcStr = flags.showSources ? s.dim(` (${sources.providers?.[pk] || 'default'})`) : '';
              process.stdout.write(`${`providers.${pk}`.padEnd(22)} ${String(pv)}${srcStr}\n`);
            }
          } else {
            const srcStr = flags.showSources ? s.dim(` (${sources[k] || 'derived'})`) : '';
            process.stdout.write(`${k.padEnd(22)} ${String(v || '(unset)')}${srcStr}\n`);
          }
        }
      }
      return EXIT_CODES.OK;
    }
    if (action === 'get') {
      const key = rest[1];
      if (!key) {
        return emitCliError({
          code: 'USAGE_ERROR',
          message: 'Missing config key',
          remediation: 'Run: ny-cli config get player',
          json: flags.json,
          exitCode: EXIT_CODES.USAGE,
          color: flags.color,
        });
      }
      const { config, sources } = loadConfigWithSources({ reload: true });
      let val;
      let src;
      if (key.startsWith('providers.')) {
        const pk = key.slice('providers.'.length);
        val = config.providers?.[pk];
        src = sources.providers?.[pk];
      } else {
        val = config[key];
        src = sources[key];
      }
      if (val === undefined) {
        return emitCliError({
          code: 'CONFIG_KEY_NOT_FOUND',
          message: `Unknown config key '${key}'`,
          remediation: 'Run: ny-cli config list',
          json: flags.json,
          color: flags.color,
        });
      }
      const safeVal = (key === 'relayUrl' || key === 'proxyUrl') ? redactUrl(val) : val;
      if (flags.json) writeJsonStdout({ key, value: safeVal, source: src || 'default' }, flags.fields);
      else process.stdout.write(`${safeVal}\n`);
      return EXIT_CODES.OK;
    }
    if (action === 'set') {
      const [key, val] = rest.slice(1);
      if (!key || val === undefined) {
        return emitCliError({
          code: 'USAGE_ERROR',
          message: 'Usage: ny-cli config set <key> <value>',
          remediation: 'Example: ny-cli config set player mpv',
          json: flags.json,
          exitCode: EXIT_CODES.USAGE,
          color: flags.color,
        });
      }
      if (flags.dryRun) {
        if (flags.json) writeJsonStdout({ dryRun: true, action: 'set', key, value: val }, flags.fields);
        else process.stdout.write(`[dry-run] Would set ${key}=${val} in ${configFile}\n`);
        return EXIT_CODES.OK;
      }
      try {
        const updated = setConfigKey(key, val);
        if (flags.json) writeJsonStdout({ ok: true, key, value: val, configFile, config: updated }, flags.fields);
        else process.stdout.write(`${s.green('✓')} Set ${key}=${val}\n`);
        return EXIT_CODES.OK;
      } catch (err) {
        return emitCliError({
          code: 'INVALID_CONFIG_VALUE',
          message: err.message,
          remediation: 'Run: ny-cli config list',
          json: flags.json,
          exitCode: EXIT_CODES.USAGE,
          color: flags.color,
        });
      }
    }
    if (action === 'reset') {
      if (flags.dryRun) {
        if (flags.json) writeJsonStdout({ dryRun: true, action: 'reset', defaults: DEFAULT_CONFIG }, flags.fields);
        else process.stdout.write(`[dry-run] Would reset ${configFile} to defaults\n`);
        return EXIT_CODES.OK;
      }
      const fresh = resetConfig();
      if (flags.json) writeJsonStdout({ ok: true, configFile, config: fresh }, flags.fields);
      else process.stdout.write(`${s.green('✓')} Reset config to defaults (${configFile})\n`);
      return EXIT_CODES.OK;
    }
    return emitCliError({
      code: 'USAGE_ERROR',
      message: `Unknown config subcommand '${action}'`,
      remediation: 'Valid actions: list, get, set, reset, path',
      json: flags.json,
      exitCode: EXIT_CODES.USAGE,
      color: flags.color,
    });
  }

  if (cmd === 'sync') {
    const auth = readAuthState();
    if (!auth.uid) {
      return emitCliError({
        code: 'NOT_LOGGED_IN',
        message: 'Not signed in to NyAnime cloud sync',
        remediation: 'Run `ny-cli` -> Profile to sign in, or `echo "<uid>" | ny-cli auth login --token-stdin`',
        json: flags.json,
        color: flags.color,
      });
    }
    const res = await mergeCloudHistory();
    if (flags.json) {
      writeJsonStdout({ ok: true, ...res }, flags.fields);
    } else {
      process.stdout.write(`${s.green('✓')} ${res.message}\n`);
    }
    return EXIT_CODES.OK;
  }

  if (cmd === 'history' || cmd === 'continue') {
    const auth = readAuthState();
    if (auth.uid) {
      await mergeCloudHistory().catch(() => null);
    }
    const entries = readHistoryEntries();
    const limited = flags.limit ? entries.slice(0, flags.limit) : entries;
    if (flags.json) {
      writeJsonStdout(limited, flags.fields);
    } else if (limited.length === 0) {
      process.stdout.write('No watch history yet.\n');
    } else {
      for (const h of limited) {
        const title = sanitizeTerminalText(h.title);
        const posText = h.watchTime > 2 ? formatTimestamp(h.watchTime) : '';
        const prog = posText
          ? ` (${posText}${h.percent > 0 ? ` · ${h.percent}%` : ''})`
          : h.percent > 0
            ? ` (${h.percent}%)`
            : '';
        process.stdout.write(`${title}  Ep ${h.episode} [${h.category.toUpperCase()}]${prog}  ${s.dim(h.id)}\n`);
      }
    }
    return EXIT_CODES.OK;
  }

  if (cmd === 'auth') {
    const action = rest[0] || 'status';
    if (action === 'status') {
      let loggedIn = false;
      let username = '';
      let uidPreview = '';
      if (fs.existsSync(authFile)) {
        const lines = fs.readFileSync(authFile, 'utf8').trim().split('\n');
        if (lines.length >= 2 && lines[1]) {
          loggedIn = true;
          username = lines[0];
          uidPreview = `${lines[1].slice(0, 8)}...`;
        }
      }
      if (flags.json) {
        writeJsonStdout({ loggedIn, username: username || null, uidPreview: uidPreview || null, authFile }, flags.fields);
      } else if (loggedIn) {
        process.stdout.write(`${s.green('●')} Signed in as ${s.bold(sanitizeTerminalText(username))} (${uidPreview})\n`);
      } else {
        process.stdout.write(`${s.dim('○')} Not signed in (guest mode)\n`);
      }
      return EXIT_CODES.OK;
    }
    if (action === 'logout') {
      if (flags.dryRun) {
        if (flags.json) writeJsonStdout({ dryRun: true, action: 'logout', authFile }, flags.fields);
        else process.stdout.write(`[dry-run] Would remove ${authFile}\n`);
        return EXIT_CODES.OK;
      }
      if (fs.existsSync(authFile)) fs.unlinkSync(authFile);
      if (flags.json) writeJsonStdout({ ok: true, loggedOut: true }, flags.fields);
      else process.stdout.write(`${s.green('✓')} Logged out.\n`);
      return EXIT_CODES.OK;
    }
    if (action === 'login') {
      if (flags.tokenStdin || !isStdinTty()) {
        if (isStdinTty() && !flags.tokenStdin) {
          return emitCliError({
            code: 'USAGE_ERROR',
            message: 'Interactive browser login is available inside the TUI (ny-cli), or pass --token-stdin',
            remediation: 'echo "<firebase-uid>" | ny-cli auth login --token-stdin --username "yourname"',
            json: flags.json,
            exitCode: EXIT_CODES.USAGE,
            color: flags.color,
          });
        }
        const raw = fs.readFileSync(0, 'utf8').trim();
        if (!raw) {
          return emitCliError({
            code: 'MISSING_TOKEN',
            message: 'No token received on stdin',
            remediation: 'Pipe your Firebase UID via stdin: echo "<uid>" | ny-cli auth login --token-stdin',
            json: flags.json,
            exitCode: EXIT_CODES.USAGE,
            color: flags.color,
          });
        }
        const uname = flags.username || 'AnimeFan';
        ensureDirs();
        fs.writeFileSync(authFile, `${uname}\n${raw}\n`, { mode: 0o600 });
        ensureSecureFiles();
        const syncRes = await mergeCloudHistory().catch(() => null);
        if (flags.json) writeJsonStdout({ ok: true, loggedIn: true, username: uname, sync: syncRes }, flags.fields);
        else {
          process.stdout.write(`${s.green('✓')} Saved credentials for ${sanitizeTerminalText(uname)}\n`);
          if (syncRes?.message) process.stdout.write(`  ${s.cyan('↻')} ${syncRes.message}\n`);
        }
        return EXIT_CODES.OK;
      }
      return emitCliError({
        code: 'TTY_LOGIN_IN_TUI',
        message: 'Browser OAuth login runs inside the interactive TUI or via --token-stdin',
        remediation: 'Run `ny-cli` and open Profile [7], or pipe UID with `ny-cli auth login --token-stdin`',
        json: flags.json,
        exitCode: EXIT_CODES.USAGE,
        color: flags.color,
      });
    }
    return emitCliError({
      code: 'USAGE_ERROR',
      message: `Unknown auth action '${action}'`,
      remediation: 'Valid actions: status, login, logout',
      json: flags.json,
      exitCode: EXIT_CODES.USAGE,
      color: flags.color,
    });
  }

  // Commands below may need backend
  if (cmd === 'list') {
    const action = rest[0] || 'show';
    if (action === 'show') {
      const items = readMyListEntries();
      if (flags.json) writeJsonStdout(items, flags.fields);
      else if (items.length === 0) process.stdout.write('My List is empty.\n');
      else {
        for (const item of items) {
          process.stdout.write(`${sanitizeTerminalText(item.title)}  ${s.dim(item.id)}${item.year ? ` (${item.year})` : ''}\n`);
        }
      }
      return EXIT_CODES.OK;
    }
    if (action === 'remove') {
      const target = rest[1];
      if (!target) {
        return emitCliError({
          code: 'USAGE_ERROR',
          message: 'Missing anime ID to remove',
          remediation: 'Run: ny-cli list remove <id>',
          json: flags.json,
          exitCode: EXIT_CODES.USAGE,
          color: flags.color,
        });
      }
      const items = readMyListEntries();
      const filtered = items.filter((i) => i.id !== target && i.title.toLowerCase() !== target.toLowerCase());
      if (flags.dryRun) {
        if (flags.json) writeJsonStdout({ dryRun: true, wouldRemove: items.length - filtered.length }, flags.fields);
        else process.stdout.write(`[dry-run] Would remove ${items.length - filtered.length} item(s) from My List\n`);
        return EXIT_CODES.OK;
      }
      writeMyListEntries(filtered);
      if (flags.json) writeJsonStdout({ ok: true, removed: items.length - filtered.length, total: filtered.length }, flags.fields);
      else process.stdout.write(`${s.green('✓')} Removed ${items.length - filtered.length} item(s)\n`);
      return EXIT_CODES.OK;
    }
  }

  // Backend-backed commands: search, info, browse, watch, download, list add
  const backend = await ensureBackendReady({
    packageRoot,
    pkgVersion,
    quiet: flags.quiet || flags.json,
  });

  try {
    if (cmd === 'list' && rest[0] === 'add') {
      const target = rest.slice(1).join(' ').trim();
      if (!target) {
        return emitCliError({
          code: 'USAGE_ERROR',
          message: 'Missing anime query or ID',
          remediation: 'Run: ny-cli list add "frieren"',
          json: flags.json,
          exitCode: EXIT_CODES.USAGE,
          color: flags.color,
        });
      }
      const info = await resolveAnimeTarget(backend.port, target);
      if (!info) {
        return emitCliError({
          code: 'NOT_FOUND',
          message: `No anime found matching '${target}'`,
          json: flags.json,
          color: flags.color,
        });
      }
      const title = getAnimeTitle(info);
      const items = readMyListEntries().filter((i) => i.id !== info.id);
      const newItem = {
        id: info.id,
        title,
        poster: info.poster,
        format: info.format,
        year: info.year,
        addedAt: Date.now(),
      };
      if (flags.dryRun) {
        if (flags.json) writeJsonStdout({ dryRun: true, item: newItem }, flags.fields);
        else process.stdout.write(`[dry-run] Would add ${sanitizeTerminalText(title)} (${info.id}) to My List\n`);
        return EXIT_CODES.OK;
      }
      items.unshift(newItem);
      writeMyListEntries(items);
      if (flags.json) writeJsonStdout({ ok: true, item: newItem }, flags.fields);
      else process.stdout.write(`${s.green('✓')} Added ${sanitizeTerminalText(title)} to My List\n`);
      return EXIT_CODES.OK;
    }

    if (cmd === 'search') {
      const query = rest.join(' ').trim() || flags.query;
      if (!query) {
        return emitCliError({
          code: 'USAGE_ERROR',
          message: 'Missing required argument <query>',
          remediation: 'Usage: ny-cli search "<query>"',
          json: flags.json,
          exitCode: EXIT_CODES.USAGE,
          color: flags.color,
        });
      }
      const page = flags.page || 1;
      const limit = flags.limit || 15;
      const data = await fetchBackendJson(backend.port, `/api/aniwatch?action=search&q=${encodeURIComponent(query)}&page=${page}`);
      const results = (data?.animes || []).slice(0, limit).map((a) => ({
        id: a.id,
        title: getAnimeTitle(a),
        format: a.format || null,
        year: a.year || null,
        averageScore: a.averageScore ?? null,
        episodes: a.episodes || null,
        poster: a.poster || a.artwork || null,
      }));
      if (flags.json) {
        writeJsonStdout(results, flags.fields);
      } else if (results.length === 0) {
        process.stdout.write(`No results for "${sanitizeTerminalText(query)}".\n`);
      } else {
        for (const r of results) {
          const score = r.averageScore ? s.yellow(`★${r.averageScore}%`) : '';
          const eps = r.episodes?.sub ? s.cyan(`sub:${r.episodes.sub}`) : '';
          process.stdout.write(`${s.bold(sanitizeTerminalText(r.title))}  ${score} ${eps}  ${s.dim(r.id)}\n`);
        }
      }
      return EXIT_CODES.OK;
    }

    if (cmd === 'info') {
      const target = rest.join(' ').trim();
      if (!target) {
        return emitCliError({
          code: 'USAGE_ERROR',
          message: 'Missing required argument <id-or-query>',
          remediation: 'Usage: ny-cli info "<title-or-id>"',
          json: flags.json,
          exitCode: EXIT_CODES.USAGE,
          color: flags.color,
        });
      }
      const info = await resolveAnimeTarget(backend.port, target);
      if (!info) {
        return emitCliError({
          code: 'NOT_FOUND',
          message: `No anime found matching '${target}'`,
          json: flags.json,
          color: flags.color,
        });
      }
      if (flags.json) {
        writeJsonStdout(info, flags.fields);
      } else {
        process.stdout.write(`${s.sakura(s.bold(sanitizeTerminalText(getAnimeTitle(info))))}  ${s.dim(info.id)}\n`);
        const meta = [info.format, info.status, info.year, info.averageScore ? `Score ${info.averageScore}%` : null].filter(Boolean);
        if (meta.length) process.stdout.write(`${meta.join(' • ')}\n`);
        if (info.genres?.length) process.stdout.write(`Genres: ${sanitizeTerminalText(info.genres.join(', '))}\n`);
        const subCount = info.episodes?.sub?.length || info.totalEpisodes || '?';
        const dubCount = info.episodes?.dub?.length || 0;
        process.stdout.write(`Episodes: sub ${subCount} / dub ${dubCount}\n`);
        if (info.synopsis || info.description) {
          process.stdout.write(`\n${sanitizeTerminalText(info.synopsis || info.description)}\n`);
        }
      }
      return EXIT_CODES.OK;
    }

    if (cmd === 'browse') {
      const category = rest[0] || 'trending';
      const page = flags.page || 1;
      const limit = flags.limit || 15;
      let apiPath = `/api/aniwatch?action=browse&category=${encodeURIComponent(category)}&page=${page}`;
      if (category === 'genre') {
        apiPath += `&genre=${encodeURIComponent(flags.genre || 'Action')}&sort=${encodeURIComponent(flags.sort || 'popularity')}`;
      } else if (category === 'season') {
        apiPath += `&season=${encodeURIComponent((flags.season || 'SPRING').toUpperCase())}&year=${encodeURIComponent(flags.year || 2026)}`;
      }
      const data = await fetchBackendJson(backend.port, apiPath);
      const items = (data?.animes || []).slice(0, limit).map((a) => ({
        id: a.id,
        title: getAnimeTitle(a),
        format: a.format || null,
        year: a.year || null,
        averageScore: a.averageScore ?? null,
        episodes: a.episodes || null,
        poster: a.poster || a.artwork || null,
      }));
      if (flags.json) {
        writeJsonStdout(items, flags.fields);
      } else {
        for (const r of items) {
          const score = r.averageScore ? s.yellow(`★${r.averageScore}%`) : '';
          process.stdout.write(`${s.bold(sanitizeTerminalText(r.title))}  ${score}  ${s.dim(r.id)}\n`);
        }
      }
      return EXIT_CODES.OK;
    }

    if (cmd === 'watch') {
      const target = rest.join(' ').trim();
      if (!target) {
        return emitCliError({
          code: 'USAGE_ERROR',
          message: 'Missing required argument <query-or-id>',
          remediation: 'Usage: ny-cli watch "frieren" -e 1',
          json: flags.json,
          exitCode: EXIT_CODES.USAGE,
          color: flags.color,
        });
      }
      const { config } = loadConfigWithSources({
        reload: true,
        overrides: { player: flags.player, skipMode: flags.skip },
      });
      const info = await resolveAnimeTarget(backend.port, target);
      if (!info) {
        return emitCliError({ code: 'NOT_FOUND', message: `No anime found matching '${target}'`, json: flags.json, color: flags.color });
      }
      const title = getAnimeTitle(info);
      const epNo = flags.episode ? Math.max(1, parseInt(flags.episode, 10) || 1) : 1;
      const mode = flags.audioMode || 'sub';
      const params = new URLSearchParams({ title, epNo: String(epNo), mode });
      if (info.malId) params.set('malId', String(info.malId));
      if (info.anilistId) params.set('anilistId', String(info.anilistId));
      if (info.titles?.english) params.set('englishTitle', info.titles.english);
      if (info.titles?.romaji) params.set('romajiTitle', info.titles.romaji);
      if (info.titles?.native) params.set('nativeTitle', info.titles.native);
      if (info.year) params.set('year', String(info.year));

      const streamRes = await fetchBackendJson(backend.port, `/api/resolve-stream?${params.toString()}`, 30000);
      const candidates = streamRes?.candidates || (streamRes?.url ? [streamRes] : []);
      const best = candidates.find((c) => c.type !== 'embed' && c.url) || candidates[0];
      if (!best?.url) {
        return emitCliError({
          code: 'NO_STREAM_FOUND',
          message: `No playable stream found for ${title} Episode ${epNo}`,
          json: flags.json,
          color: flags.color,
        });
      }

      const useSyncplay = Boolean(flags.syncplay || config.player === 'syncplay');
      const player = useSyncplay ? 'syncplay' : resolvePlayerBin(config.player);
      const syncplayBin = useSyncplay ? (findSyncplayCommand() || (flags.dryRun ? 'syncplay' : null)) : null;
      if (useSyncplay && !syncplayBin) {
        return emitCliError({
          code: 'MISSING_SYNCPLAY',
          message: 'Syncplay is not installed.',
          remediation: getSyncplayInstallHint(),
          json: flags.json,
          color: flags.color,
        });
      }

      const headers = best.referer ? { Referer: best.referer, Origin: new URL(best.referer).origin } : best.headers;
      const subtitles = sortSubtitleTracks(best.subtitleTracks || streamRes?.subtitleTracks, best.subtitle || streamRes?.subtitle);
      const existingProg = readProgressMap()[`${info.id}:${epNo}`];
      const existingHist = readHistoryEntries().find((h) => h.id === info.id && h.episode === epNo);
      const baseWatchTime = existingProg?.watchTime || existingHist?.watchTime || 0;
      const baseDuration = existingProg?.duration || existingHist?.duration || 0;
      const startTime = shouldResumeAt(baseWatchTime, baseDuration);
      const trackMpv = !useSyncplay && player === 'mpv' && !flags.json && !flags.dryRun;
      const ipcSocketPath = trackMpv ? getMpvIpcSocketPath() : '';

      let skipArgs = [];
      if ((useSyncplay || player === 'mpv') && config.skipMode && config.skipMode !== 'off' && info.malId) {
        try { skipArgs = await getMpvSkipArgs(info.malId, epNo, config.skipMode); } catch {}
      }
      const basePlayerArgs = buildPlayerCommandArgs(useSyncplay ? 'mpv' : player, best.url, headers, `${title}, Episode ${epNo}`, subtitles, {
        audioType: mode,
        skipArgs,
        startTime,
        ipcSocketPath,
      });

      const syncplayRoom = useSyncplay ? (flags.room || generateWatchPartyRoom(title, epNo)) : '';
      const syncplayHost = useSyncplay ? (flags.host || config.syncplayHost || '') : '';
      const syncplayName = useSyncplay ? (flags.name || config.syncplayName || '') : '';
      const inviteCommand = useSyncplay
        ? buildInviteCommand({ title, epNo, mode, room: syncplayRoom, host: syncplayHost })
        : '';
      const execBin = useSyncplay ? syncplayBin : player;
      const playerArgs = useSyncplay
        ? buildSyncplayArgs({ syncplayHost, syncplayRoom, syncplayName, mpvArgs: basePlayerArgs })
        : basePlayerArgs;

      if (flags.dryRun) {
        const plan = {
          dryRun: true,
          anime: title,
          id: info.id,
          episode: epNo,
          mode,
          player,
          binary: execBin,
          provider: best.provider,
          startTime,
          url: best.url,
          args: playerArgs,
          ...(useSyncplay ? { room: syncplayRoom, host: syncplayHost || null, inviteCommand } : {}),
        };
        if (flags.json) writeJsonStdout(plan, flags.fields);
        else {
          process.stdout.write(`[dry-run] Would launch ${player} for ${sanitizeTerminalText(title)} Ep ${epNo} (${best.provider})${startTime > 0 ? ` at ${formatTimestamp(startTime)}` : ''}\n  ${best.url}\n`);
          if (useSyncplay) {
            process.stdout.write(`  Room:   ${syncplayRoom}\n  Invite: ${inviteCommand}\n`);
          }
        }
        return EXIT_CODES.OK;
      }

      const totalEpisodes = info.episodes?.[mode]?.length || info.totalEpisodes || 0;
      const histEntry = {
        id: info.id,
        title,
        episode: epNo,
        timestamp: Date.now(),
        category: mode,
        watchTime: baseWatchTime,
        duration: baseDuration,
        totalEpisodes,
        anilistId: info.anilistId ? Number(info.anilistId) || undefined : undefined,
        malId: info.malId || undefined,
      };
      upsertLocalHistoryFile(histEntry);

      if (flags.json) {
        writeJsonStdout({
          ok: true,
          anime: title,
          id: info.id,
          episode: epNo,
          mode,
          player,
          provider: best.provider,
          startTime,
          url: best.url,
          ...(useSyncplay ? { room: syncplayRoom, host: syncplayHost || null, inviteCommand } : {}),
        }, flags.fields);
        const child = spawn(execBin, playerArgs, { stdio: 'ignore', detached: true });
        child.unref();
        if (readAuthState().uid) {
          await syncToCloud(histEntry).catch(() => false);
        }
        return EXIT_CODES.OK;
      }

      process.stderr.write(
        `Playing ${sanitizeTerminalText(title)} Episode ${epNo} via ${best.provider || 'stream'} in ${player}` +
        `${startTime > 0 ? ` (resuming at ${formatTimestamp(startTime)})` : ''}...\n`
      );
      if (useSyncplay) {
        process.stderr.write(`Watch Party Room: ${syncplayRoom}\nShare with friends: ${inviteCommand}\n`);
      }

      if (!trackMpv) {
        const child = spawn(execBin, playerArgs, { stdio: 'ignore', detached: true });
        child.unref();
        if (readAuthState().uid) {
          await syncToCloud(histEntry).catch(() => false);
        }
        return EXIT_CODES.OK;
      }

      if (readAuthState().uid) {
        void syncToCloud(histEntry).catch(() => false);
      }

      const child = spawn(player, playerArgs, { stdio: 'ignore' });
      const finalState = await new Promise((resolve) => {
        let tracker = null;
        let resolved = false;
        const finish = (st) => {
          if (resolved) return;
          resolved = true;
          process.removeListener('SIGINT', onSignal);
          process.removeListener('SIGTERM', onSignal);
          resolve(st);
        };
        const onSignal = () => {
          if (tracker) {
            void tracker.stopPlayerGracefully().then(finish);
          } else {
            finish({ watchTime: baseWatchTime, duration: baseDuration, eof: false });
          }
        };
        process.once('SIGINT', onSignal);
        process.once('SIGTERM', onSignal);

        tracker = attachMpvProgressTracker({
          proc: child,
          socketPath: ipcSocketPath,
          initialWatchTime: startTime > 0 ? startTime : baseWatchTime,
          initialDuration: baseDuration,
          onProgress: (st) => {
            if (st.watchTime > 0 || st.duration > 0) {
              saveProgressEntry(info.id, epNo, st.watchTime, st.duration);
              upsertLocalHistoryFile({ ...histEntry, watchTime: st.watchTime, duration: st.duration, timestamp: Date.now() });
            }
          },
          onClose: finish,
        });
        child.once('error', () => {
          tracker?.cleanup();
          finish({ watchTime: baseWatchTime, duration: baseDuration, eof: false });
        });
      });

      if (finalState && (finalState.watchTime > 0 || finalState.duration > 0)) {
        const finalEntry = {
          ...histEntry,
          watchTime: finalState.watchTime,
          duration: finalState.duration,
          timestamp: Date.now(),
        };
        saveProgressEntry(info.id, epNo, finalEntry.watchTime, finalEntry.duration);
        upsertLocalHistoryFile(finalEntry);
        const pct = finalEntry.duration > 0 ? Math.min(100, Math.round((finalEntry.watchTime / finalEntry.duration) * 100)) : 0;
        process.stderr.write(`Saved progress: ${formatTimestamp(finalEntry.watchTime)}${pct > 0 ? ` (${pct}%)` : ''}\n`);
        if (readAuthState().uid) {
          await syncToCloud(finalEntry).catch(() => false);
        }
      }
      return EXIT_CODES.OK;
    }

    if (cmd === 'download') {
      const target = rest.join(' ').trim();
      if (!target) {
        return emitCliError({
          code: 'USAGE_ERROR',
          message: 'Missing required argument <query-or-id>',
          remediation: 'Usage: ny-cli download "frieren" -e 1',
          json: flags.json,
          exitCode: EXIT_CODES.USAGE,
          color: flags.color,
        });
      }
      const { config } = loadConfigWithSources({ reload: true, overrides: { downloadDir: flags.out } });
      const info = await resolveAnimeTarget(backend.port, target);
      if (!info) {
        return emitCliError({ code: 'NOT_FOUND', message: `No anime found matching '${target}'`, json: flags.json, color: flags.color });
      }
      const title = getAnimeTitle(info);
      const mode = flags.audioMode || 'sub';
      const maxEp = info.episodes?.[mode]?.length || info.episodes?.sub?.length || info.totalEpisodes || 1;
      let epNums;
      try {
        epNums = parseEpisodeRange(flags.episodes || flags.episode || '1', maxEp);
      } catch (err) {
        return emitCliError({ code: 'USAGE_ERROR', message: err.message, json: flags.json, exitCode: EXIT_CODES.USAGE, color: flags.color });
      }
      const safeTitle = title.replace(/[^a-zA-Z0-9_\-]/g, '_');
      const baseDir = config.downloadDir || getDefaultDownloadDir();
      const outDir = path.join(baseDir, safeTitle);

      if (flags.dryRun) {
        const plan = epNums.map((ep) => ({
          episode: ep,
          mode,
          outFile: path.join(outDir, `${safeTitle}_Ep${ep}.mp4`),
        }));
        if (flags.json) writeJsonStdout({ dryRun: true, anime: title, id: info.id, outDir, episodes: plan }, flags.fields);
        else {
          process.stdout.write(`[dry-run] Would download ${epNums.length} episode(s) of ${sanitizeTerminalText(title)} to ${outDir}\n`);
          for (const p of plan) process.stdout.write(`  Ep ${p.episode} -> ${p.outFile}\n`);
        }
        return EXIT_CODES.OK;
      }

      const hasFfmpeg = spawnSync('ffmpeg', ['-version'], { stdio: 'pipe' }).status === 0;
      if (!hasFfmpeg) {
        return emitCliError({
          code: 'MISSING_FFMPEG',
          message: 'ffmpeg is required for CLI stream downloads',
          remediation: 'Install ffmpeg or run `ny-cli doctor`',
          json: flags.json,
          color: flags.color,
        });
      }

      if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
      const results = [];
      for (const epNo of epNums) {
        const params = new URLSearchParams({ title, epNo: String(epNo), mode });
        if (info.malId) params.set('malId', String(info.malId));
        if (info.anilistId) params.set('anilistId', String(info.anilistId));
        if (info.titles?.english) params.set('englishTitle', info.titles.english);
        if (info.titles?.romaji) params.set('romajiTitle', info.titles.romaji);
        if (info.titles?.native) params.set('nativeTitle', info.titles.native);
        if (info.year) params.set('year', String(info.year));

        const streamRes = await fetchBackendJson(backend.port, `/api/resolve-stream?${params.toString()}`, 30000);
        const cands = streamRes?.candidates || (streamRes?.url ? [streamRes] : []);
        const best = cands.find((c) => c.type === 'hls' || c.type === 'mp4') || cands[0];
        if (!best?.url) {
          results.push({ episode: epNo, ok: false, error: 'No direct stream found' });
          continue;
        }
        const outFile = path.join(outDir, `${safeTitle}_Ep${epNo}.mp4`);
        const headers = best.referer ? { Referer: best.referer } : (best.headers || {});
        const hdrStr = `${headers.Referer ? `Referer: ${headers.Referer}\r\n` : ''}User-Agent: Mozilla/5.0\r\n`;
        if (!flags.json && !flags.quiet) {
          process.stderr.write(`Downloading ${sanitizeTerminalText(title)} Ep ${epNo} -> ${outFile}...\n`);
        }
        const ffArgs = [
          '-y',
          '-allowed_extensions', 'ALL',
          '-allowed_segment_extensions', 'ALL',
          '-extension_picky', '0',
          '-headers', hdrStr,
          '-i', best.url,
          '-c', 'copy',
          '-bsf:a', 'aac_adtstoasc',
          outFile,
        ];
        const r = spawnSync('ffmpeg', ffArgs, { stdio: flags.json || flags.quiet ? 'pipe' : 'inherit' });
        results.push({ episode: epNo, ok: r.status === 0, file: outFile });
      }
      const allOk = results.every((r) => r.ok);
      if (flags.json) writeJsonStdout({ ok: allOk, anime: title, results }, flags.fields);
      else if (!allOk) process.stderr.write('One or more episodes failed to download.\n');
      return allOk ? EXIT_CODES.OK : EXIT_CODES.ERROR;
    }

    return emitCliError({
      code: 'USAGE_ERROR',
      message: `Unknown command '${cmd}'`,
      remediation: 'Run: ny-cli --help',
      json: flags.json,
      exitCode: EXIT_CODES.USAGE,
      color: flags.color,
    });
  } finally {
    backend.cleanup();
  }
}
