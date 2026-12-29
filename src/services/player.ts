import fs from 'node:fs';
import os from 'node:os';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { getMpvSkipArgs } from '../../skip.mjs';
import {
  attachMpvProgressTracker,
  getMpvIpcSocketPath,
  type MpvPlaybackState,
  type MpvProgressTracker,
} from '../../bin/lib/mpv-tracker.mjs';
import {
  buildInviteCommand,
  buildSyncplayArgs,
  findSyncplayCommand,
  generateWatchPartyRoom,
  getSyncplayInstallHint,
} from '../../bin/lib/syncplay.mjs';
import type { AnimeInfo, ProviderCandidate, Settings, SubtitleTrack } from '../types.js';
import { getJson } from './api.js';
import { getAnime4kShaders, getLocalEpisodePath, isAnime4kInstalled } from './storage.js';
import { getAnimeDisplayTitle } from '../tui/theme.js';

function findCommandOnPath(cmd: string): string | null {
  const checker = os.platform() === 'win32' ? 'where' : 'which';
  try {
    const result = spawnSync(checker, [cmd], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    if (result.status === 0 && result.stdout.trim()) return cmd;
  } catch {}
  return null;
}

export function getPlayerCommand(): string | null {
  for (const cmd of ['mpv', 'vlc', 'iina']) {
    if (findCommandOnPath(cmd)) return cmd;
  }
  return null;
}

export function resolvePlayerCommand(settings: Settings): string {
  if (settings.player && settings.player !== 'auto') return settings.player;
  return getPlayerCommand() || 'mpv';
}

export function isWebTorrentAvailable(): boolean {
  try {
    const bin = os.platform() === 'win32' ? 'webtorrent.cmd' : 'webtorrent';
    const res = spawnSync(bin, ['--version'], { stdio: 'ignore' });
    return res.status === 0;
  } catch {
    return false;
  }
}

export function isEnglishSubtitle(track: SubtitleTrack): boolean {
  const label = String(track.label || '').trim();
  const lang = String(track.lang || '').trim();
  return /^en([_-]|$)/i.test(lang) || /^eng\b/i.test(lang) || /\benglish\b/i.test(label) || /^en\b/i.test(label);
}

/**
 * Deduplicate and sort subtitle tracks so English is first (default),
 * while preserving every other subtitle language so mpv lets the user switch tracks.
 */
export function normalizeSubtitleTracks(
  rawTracks?: any[],
  fallbackSubtitle?: string
): SubtitleTrack[] {
  const seen = new Set<string>();
  const list: SubtitleTrack[] = [];

  if (Array.isArray(rawTracks)) {
    for (const t of rawTracks) {
      const src = t?.src || t?.url || t?.file;
      if (!src || typeof src !== 'string' || seen.has(src)) continue;
      seen.add(src);
      list.push({
        src,
        label: t.label || t.lang || 'Subtitle',
        lang: t.lang || '',
        default: Boolean(t.default),
      });
    }
  }

  if (fallbackSubtitle && typeof fallbackSubtitle === 'string' && !seen.has(fallbackSubtitle)) {
    list.push({ src: fallbackSubtitle, label: 'Subtitle', lang: '', default: false });
  }

  list.sort((a, b) => {
    const aEng = isEnglishSubtitle(a) ? 1 : 0;
    const bEng = isEnglishSubtitle(b) ? 1 : 0;
    if (aEng !== bEng) return bEng - aEng;
    if (a.default !== b.default) return (b.default ? 1 : 0) - (a.default ? 1 : 0);
    return 0;
  });

  return list;
}

export function buildPlayerArgs(
  player: string,
  url: string,
  headers?: Record<string, string>,
  title?: string,
  subtitlesInput?: string | SubtitleTrack[],
  options?: {
    audioType?: 'sub' | 'dub';
    skipArgs?: string[];
    anime4k?: boolean;
    anime4kMode?: string;
    startTime?: number;
    ipcSocketPath?: string;
  }
): string[] {
  const tracks: SubtitleTrack[] = Array.isArray(subtitlesInput)
    ? normalizeSubtitleTracks(subtitlesInput)
    : subtitlesInput
      ? [{ src: subtitlesInput, label: 'English', lang: 'en', default: true }]
      : [];
  const startSec = options?.startTime && options.startTime > 2 ? Math.floor(options.startTime) : 0;

  if (player === 'vlc') {
    const args = [url];
    if (headers?.Referer) args.push(`--http-referrer=${headers.Referer}`);
    if (headers?.['User-Agent']) args.push(`--http-user-agent=${headers['User-Agent']}`);
    if (title) args.push(`--meta-title=${title}`);
    if (tracks[0]?.src) args.push(`--sub-file=${tracks[0].src}`);
    if (options?.audioType === 'sub') {
      args.push('--sub-language=en,eng', '--audio-language=ja,jpn');
    } else if (options?.audioType === 'dub') {
      args.push('--audio-language=en,eng');
    }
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

  // Load ALL subtitle tracks into mpv with English first so users can switch subtitles in mpv
  for (const t of tracks) {
    args.push(`--sub-file=${t.src}`);
  }

  if (options?.audioType === 'sub') {
    args.push('--alang=jpn,ja,Japanese', '--slang=eng,en,English');
    if (tracks.length > 0) {
      // External --sub-file tracks are 1-indexed in mpv with English sorted first
      args.push('--sid=1');
    }
  } else if (options?.audioType === 'dub') {
    args.push('--alang=eng,en,English');
    if (tracks.length > 0) {
      args.push('--slang=eng,en,English');
    }
  } else {
    args.push('--slang=eng,en,English');
    if (tracks.length > 0) args.push('--sid=1');
  }

  if (options?.anime4k && isAnime4kInstalled()) {
    const shaders = getAnime4kShaders(options.anime4kMode || 'A');
    if (shaders) args.push(`--glsl-shaders=${shaders}`);
  }
  if (startSec > 0) {
    args.push(`--start=${startSec}`);
  }
  if (options?.ipcSocketPath) {
    args.push(`--input-ipc-server=${options.ipcSocketPath}`);
  }
  if (options?.skipArgs?.length) {
    args.push(...options.skipArgs);
  }
  return args;
}

export async function stopActivePlayback(
  tracker: MpvProgressTracker | null,
  proc: ChildProcess | null
): Promise<MpvPlaybackState | null> {
  if (tracker) {
    try {
      return await tracker.stopPlayerGracefully();
    } catch {}
  }
  stopChildProcess(proc);
  return null;
}

export function stopChildProcess(proc: ChildProcess | null): void {
  if (!proc?.pid) return;
  try {
    if (os.platform() === 'win32') {
      spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      process.kill(proc.pid, 'SIGKILL');
    }
  } catch {}
}

export async function resolveEpisodeProviders(opts: {
  animeInfo: AnimeInfo | null;
  animeTitle: string;
  epNo: number;
  episodeId?: string;
  mode: 'sub' | 'dub';
  settings: Settings;
  onStatus?: (msg: string) => void;
}): Promise<{ providers: ProviderCandidate[]; attempts: any[]; malId?: number }> {
  const { animeInfo, animeTitle, epNo, episodeId, mode, settings, onStatus } = opts;
  const epIdParts = String(episodeId || '').split('::');
  const malId =
    epIdParts[0] === 'ep' && epIdParts[1] === 'jikan'
      ? Number(epIdParts[2])
      : epIdParts[0] === 'ep' && !isNaN(Number(epIdParts[1]))
        ? Number(epIdParts[1])
        : animeInfo?.malId || undefined;
  const anilistId =
    animeInfo?.anilistId ||
    (String(animeInfo?.id || '').startsWith('anilist::') ? String(animeInfo?.id).replace('anilist::', '') : '');
  const englishTitle = animeInfo?.titles?.english || '';
  const romajiTitle = animeInfo?.titles?.romaji || animeInfo?.jname || '';
  const nativeTitle = animeInfo?.titles?.native || '';
  const year = animeInfo?.year || '';

  const providers: ProviderCandidate[] = [];
  const localFile = getLocalEpisodePath(animeTitle, epNo, settings);
  if (fs.existsSync(localFile)) {
    const localVtt = localFile.replace(/\.mp4$/i, '.vtt');
    const localSubs = fs.existsSync(localVtt)
      ? [{ src: localVtt, label: 'English', lang: 'en', default: true }]
      : [];
    providers.push({
      name: 'Local File (Downloaded)',
      type: 'direct',
      url: localFile,
      subtitle: localSubs[0]?.src,
      subtitles: localSubs,
    });
  }

  onStatus?.(`Resolving stream for Episode ${epNo}...`);
  const queryParams = new URLSearchParams({ title: animeTitle, epNo: String(epNo), mode });
  if (malId) queryParams.set('malId', String(malId));
  if (anilistId) queryParams.set('anilistId', String(anilistId));
  if (englishTitle) queryParams.set('englishTitle', englishTitle);
  if (romajiTitle) queryParams.set('romajiTitle', romajiTitle);
  if (nativeTitle) queryParams.set('nativeTitle', nativeTitle);
  if (year) queryParams.set('year', String(year));

  let streamRes: any = null;
  try {
    streamRes = await getJson(`/api/resolve-stream?${queryParams.toString()}`);
  } catch (err: any) {
    streamRes = { candidates: [], attempts: err.attempts || [] };
  }

  const candidates: any[] = streamRes?.candidates || (streamRes?.url ? [streamRes] : []);
  const attempts: any[] = streamRes?.attempts || [];

  for (const c of candidates) {
    if (c.url) {
      let headers = c.headers;
      if (c.referer) {
        try {
          headers = { Referer: c.referer, Origin: new URL(c.referer).origin };
        } catch {
          headers = { Referer: c.referer };
        }
      }
      const subtitles = normalizeSubtitleTracks(c.subtitleTracks || streamRes?.subtitleTracks, c.subtitle || streamRes?.subtitle);
      const serverLabel = c.server ? ` / ${c.server}` : '';
      providers.push({
        name: `${c.provider || 'Provider'}${serverLabel} (${c.quality || c.type?.toUpperCase() || 'Stream'})`,
        type: c.type || 'direct',
        url: c.url,
        subtitle: subtitles[0]?.src,
        subtitles,
        headers,
        candidate: c,
      });
    }
  }

  if (providers.length === 0) {
    onStatus?.('No direct stream found, searching Nyaa torrents...');
    const torrentParams = new URLSearchParams({ title: animeTitle, ep: String(epNo) });
    if (romajiTitle) torrentParams.set('romajiTitle', romajiTitle);
    if (englishTitle) torrentParams.set('englishTitle', englishTitle);

    let torrentData: any = null;
    try {
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Torrent search timeout')), 12000));
      torrentData = await Promise.race([getJson(`/api/torrent?${torrentParams.toString()}`), timeoutPromise]);
    } catch {
      torrentData = null;
    }

    if (torrentData?.magnet || torrentData?.torrentUrl) {
      providers.push({
        name: `Nyaa (Torrent: ${torrentData.title ? torrentData.title.slice(0, 32) : '1080p'})`,
        type: 'torrent',
        magnet: torrentData.magnet,
        url: torrentData.torrentUrl,
        candidate: torrentData,
      });
    }
  }

  return { providers, attempts, malId };
}

export async function launchProviderPlayback(opts: {
  provider: ProviderCandidate;
  providerIndex: number;
  providerList: ProviderCandidate[];
  attempts: any[];
  settings: Settings;
  epNo: number;
  malId?: number;
  animeTitle: string;
  mode: 'sub' | 'dub';
  startTime?: number;
  initialWatchTime?: number;
  initialDuration?: number;
  watchParty?: boolean;
  onProcess: (proc: ChildProcess | null) => void;
  onTracker?: (tracker: MpvProgressTracker | null) => void;
  onProgress?: (state: MpvPlaybackState & { final: boolean }) => void;
  onPlaybackClose?: (state: MpvPlaybackState) => void;
  onProviderSwitch: (nextIndex: number) => void;
  onStatus: (msg: string, type: 'info' | 'success' | 'warning' | 'error', loading?: boolean) => void;
}): Promise<void> {
  const {
    provider,
    providerIndex,
    providerList,
    attempts,
    settings,
    epNo,
    malId,
    animeTitle,
    mode,
    startTime,
    initialWatchTime,
    initialDuration,
    watchParty,
    onProcess,
    onTracker,
    onProgress,
    onPlaybackClose,
    onProviderSwitch,
    onStatus,
  } = opts;
  const useSyncplay = Boolean(watchParty || settings.player === 'syncplay');
  const cmd = useSyncplay ? 'mpv' : resolvePlayerCommand(settings);

  const tryNext = (reason: string) => {
    const nextIdx = providerIndex + 1;
    if (nextIdx < providerList.length) {
      const next = providerList[nextIdx];
      onProviderSwitch(nextIdx);
      onStatus(`${provider.name} failed (${reason}). Trying ${next.name}...`, 'warning', true);
      void launchProviderPlayback({ ...opts, provider: next, providerIndex: nextIdx });
    } else {
      const summary = attempts.length
        ? attempts.map((a: any) => `${a.provider}: ${a.error || (a.success ? 'ok' : 'failed')}`).join('; ')
        : reason;
      onStatus(`All candidates failed: ${summary}`, 'error', false);
    }
  };

  if (provider.type === 'torrent') {
    if (!isWebTorrentAvailable()) {
      onStatus('WebTorrent CLI is not installed. Run "npm install -g webtorrent-cli".', 'error', false);
      return;
    }
    onStatus(`Starting ${provider.name}...`, 'success', false);
    const wtCmd = os.platform() === 'win32' ? 'webtorrent.cmd' : 'webtorrent';
    const playerFlag = cmd === 'vlc' ? '--vlc' : '--mpv';
    const proc = spawn(wtCmd, [provider.magnet || provider.url!, playerFlag], { stdio: 'ignore', detached: true, shell: false });
    onProcess(proc);
    proc.on('error', (err: any) => onStatus(`Failed to launch webtorrent: ${err.message}`, 'error', false));
    proc.unref();
    return;
  }

  if (provider.type === 'embed' && provider.url) {
    onStatus(`Opening ${provider.name} in browser...`, 'info', false);
    try {
      let bCmd = 'xdg-open';
      let bArgs = [provider.url];
      if (process.platform === 'darwin') bCmd = 'open';
      else if (process.platform === 'win32') {
        bCmd = 'cmd';
        bArgs = ['/c', 'start', '', provider.url];
      }
      const bChild = spawn(bCmd, bArgs, { stdio: 'ignore', detached: true });
      bChild.on('error', (err) => onStatus(`Failed to open browser: ${err.message}`, 'error', false));
      bChild.unref();
    } catch (err: any) {
      onStatus(`Failed to open browser: ${err.message}`, 'error', false);
    }
    return;
  }

  const syncplayBin = useSyncplay ? findSyncplayCommand() : null;
  if (useSyncplay && !syncplayBin) {
    onStatus(`Syncplay not installed. ${getSyncplayInstallHint()}`, 'error', false);
    return;
  }

  let skipArgs: string[] = [];
  if (cmd === 'mpv' && settings.skipMode && settings.skipMode !== 'off' && malId) {
    try {
      skipArgs = await getMpvSkipArgs(malId, epNo, settings.skipMode);
    } catch {}
  }

  const ipcSocketPath = !useSyncplay && cmd === 'mpv' ? getMpvIpcSocketPath() : undefined;
  const subInput = provider.subtitles?.length ? provider.subtitles : provider.subtitle;
  const mpvArgs = buildPlayerArgs(cmd, provider.url!, provider.headers, `${animeTitle}, Episode ${epNo}`, subInput, {
    audioType: mode,
    skipArgs,
    anime4k: settings.anime4k,
    anime4kMode: settings.anime4kMode,
    startTime,
    ipcSocketPath,
  });

  let execBin = cmd;
  let args = mpvArgs;
  if (useSyncplay && syncplayBin) {
    const room = generateWatchPartyRoom(animeTitle, epNo);
    const host = settings.syncplayHost || '';
    const invite = buildInviteCommand({ title: animeTitle, epNo, mode, room, host });
    execBin = syncplayBin;
    args = buildSyncplayArgs({
      syncplayHost: host,
      syncplayRoom: room,
      syncplayName: settings.syncplayName || '',
      mpvArgs,
    });
    onStatus(`Watch Party room ${room} | ${invite}`, 'success', false);
  } else {
    onStatus(`Starting ${provider.name} in ${cmd.toUpperCase()}...`, 'success', false);
  }

  const proc = spawn(execBin, args, { stdio: 'ignore' });
  onProcess(proc);

  let fiveSecPassed = false;
  let fallingBack = false;
  const timer = setTimeout(() => { fiveSecPassed = true; }, 5000);
  if (timer.unref) timer.unref();

  let tracker: MpvProgressTracker | null = null;
  if (cmd === 'mpv' && ipcSocketPath) {
    tracker = attachMpvProgressTracker({
      proc,
      socketPath: ipcSocketPath,
      initialWatchTime: initialWatchTime ?? (startTime && startTime > 2 ? startTime : 0),
      initialDuration: initialDuration ?? 0,
      onProgress: (state) => {
        if (!fallingBack) onProgress?.(state);
      },
      onClose: (state) => {
        onTracker?.(null);
        if (!fallingBack) {
          onPlaybackClose?.(state);
        }
      },
    });
    onTracker?.(tracker);
  } else {
    onTracker?.(null);
  }

  proc.on('error', (err: any) => {
    clearTimeout(timer);
    fallingBack = true;
    tracker?.cleanup();
    onTracker?.(null);
    tryNext(`Launch error: ${err.message}`);
  });
  proc.on('exit', (code) => {
    clearTimeout(timer);
    if (!fiveSecPassed && code !== 0 && code !== null) {
      fallingBack = true;
      tracker?.cleanup();
      onTracker?.(null);
      tryNext(`Player exited with code ${code}`);
    }
  });
  proc.unref();
}

export function launchTrailer(animeInfo: AnimeInfo | null, settings: Settings): { ok: boolean; message: string } {
  const trailer = animeInfo?.trailer;
  let trailerUrl = trailer?.url;
  if (!trailerUrl && trailer?.id) {
    trailerUrl = !trailer.site || trailer.site.toLowerCase() === 'youtube'
      ? `https://www.youtube.com/watch?v=${trailer.id}`
      : trailer.id;
  }
  if (!trailerUrl) return { ok: false, message: 'No trailer available' };

  const cmd = resolvePlayerCommand(settings);
  const title = `NY-CLI Trailer: ${getAnimeDisplayTitle(animeInfo)}`;
  const args = cmd === 'mpv' ? [`--title=${title}`, trailerUrl] : [trailerUrl];
  try {
    const proc = spawn(cmd, args, { stdio: 'ignore', detached: true });
    proc.unref();
    return { ok: true, message: `Playing trailer in ${cmd.toUpperCase()}` };
  } catch (err: any) {
    return { ok: false, message: `Failed to launch player: ${err.message}` };
  }
}
