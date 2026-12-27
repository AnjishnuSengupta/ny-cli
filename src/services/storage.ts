import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  anime4kDir,
  artworkCacheDir,
  authFile,
  dataDir,
  ensureDirs,
  ensureSecureAuthFile,
  historyFile,
  myListFile,
  progressFile,
} from '../../paths.mjs';
import { getDefaultDownloadDir, loadConfig, saveConfig } from '../../config.mjs';
import type { HistoryEntry, MyListItem, Settings } from '../types.js';

export const DEFAULT_SETTINGS: Settings = {
  player: 'auto',
  skipMode: 'off',
  anime4k: false,
  anime4kMode: 'A',
  animations: true,
  downloadDir: '',
  providers: {
    zokoanime: true,
    miruro: true,
    justanime: true,
    megaplay: true,
    anikoto: true,
    shiro: true,
    shonen: true,
    hianime: true,
    kickassanime: true,
    animeheaven: true,
    vidsrc: true,
  },
};

export function loadAppSettings(): Settings {
  try {
    const cfg = loadConfig({ reload: true });
    return {
      player: (['auto', 'mpv', 'vlc', 'syncplay'].includes(cfg.player) ? cfg.player : 'auto') as Settings['player'],
      syncplayHost: cfg.syncplayHost || '',
      syncplayName: cfg.syncplayName || '',
      skipMode: (['off', 'chapters', 'auto'].includes(cfg.skipMode) ? cfg.skipMode : 'off') as Settings['skipMode'],
      anime4k: Boolean(cfg.anime4k),
      anime4kMode: (['A', 'B', 'C', 'A+A', 'B+B', 'C+A'].includes(cfg.anime4kMode) ? cfg.anime4kMode : 'A') as Settings['anime4kMode'],
      animations: cfg.animations !== undefined ? Boolean(cfg.animations) : true,
      downloadDir: cfg.downloadDir || '',
      providers: {
        ...DEFAULT_SETTINGS.providers,
        ...(cfg.providers || {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveAppSettings(next: Settings): void {
  try {
    saveConfig({
      player: next.player,
      syncplayHost: next.syncplayHost ?? '',
      syncplayName: next.syncplayName ?? '',
      skipMode: next.skipMode,
      anime4k: next.anime4k,
      anime4kMode: next.anime4kMode,
      animations: next.animations,
      downloadDir: next.downloadDir,
      providers: next.providers,
    });
  } catch {}
}

export function getEffectiveDownloadDir(settings?: Settings): string {
  return settings?.downloadDir?.trim() || getDefaultDownloadDir();
}

export function getLocalEpisodePath(animeTitle: string, epNo: number, settings?: Settings): string {
  const safeTitle = (animeTitle || 'Anime').replace(/[^a-zA-Z0-9_\-]/g, '_');
  return path.join(getEffectiveDownloadDir(settings), safeTitle, `${safeTitle}_Ep${epNo}.mp4`);
}

export function isEpisodeDownloaded(animeTitle: string, epNo: number, settings?: Settings): boolean {
  try {
    return fs.existsSync(getLocalEpisodePath(animeTitle, epNo, settings));
  } catch {
    return false;
  }
}

export function getArtworkCachePath(url: string): string {
  ensureDirs();
  const hash = crypto.createHash('sha1').update(url).digest('hex');
  return path.join(artworkCacheDir, `${hash}.jpg`);
}

// ── Anime4K Shaders ──────────────────────────────────────────────────────────

export function isAnime4kInstalled(): boolean {
  try {
    return fs.existsSync(path.join(anime4kDir, 'Anime4K_Clamp_Highlights.glsl'));
  } catch {
    return false;
  }
}

export function getAnime4kShaders(mode: string): string {
  const sep = os.platform() === 'win32' ? ';' : ':';
  const s = (name: string) => path.join(anime4kDir, name);

  const presets: Record<string, string[]> = {
    A: ['Anime4K_Clamp_Highlights.glsl', 'Anime4K_Restore_CNN_M.glsl', 'Anime4K_Upscale_CNN_x2_M.glsl', 'Anime4K_AutoDownscalePre_x2.glsl', 'Anime4K_AutoDownscalePre_x4.glsl', 'Anime4K_Upscale_CNN_x2_S.glsl'],
    B: ['Anime4K_Clamp_Highlights.glsl', 'Anime4K_Restore_CNN_Soft_M.glsl', 'Anime4K_Upscale_CNN_x2_M.glsl', 'Anime4K_AutoDownscalePre_x2.glsl', 'Anime4K_AutoDownscalePre_x4.glsl', 'Anime4K_Upscale_CNN_x2_S.glsl'],
    C: ['Anime4K_Clamp_Highlights.glsl', 'Anime4K_Upscale_Denoise_CNN_x2_M.glsl', 'Anime4K_AutoDownscalePre_x2.glsl', 'Anime4K_AutoDownscalePre_x4.glsl', 'Anime4K_Upscale_CNN_x2_S.glsl'],
    'A+A': ['Anime4K_Clamp_Highlights.glsl', 'Anime4K_Restore_CNN_M.glsl', 'Anime4K_Upscale_CNN_x2_M.glsl', 'Anime4K_Restore_CNN_S.glsl', 'Anime4K_AutoDownscalePre_x2.glsl', 'Anime4K_AutoDownscalePre_x4.glsl', 'Anime4K_Upscale_CNN_x2_S.glsl'],
    'B+B': ['Anime4K_Clamp_Highlights.glsl', 'Anime4K_Restore_CNN_Soft_M.glsl', 'Anime4K_Upscale_CNN_x2_M.glsl', 'Anime4K_AutoDownscalePre_x2.glsl', 'Anime4K_AutoDownscalePre_x4.glsl', 'Anime4K_Restore_CNN_Soft_S.glsl', 'Anime4K_Upscale_CNN_x2_S.glsl'],
    'C+A': ['Anime4K_Clamp_Highlights.glsl', 'Anime4K_Upscale_Denoise_CNN_x2_M.glsl', 'Anime4K_AutoDownscalePre_x2.glsl', 'Anime4K_AutoDownscalePre_x4.glsl', 'Anime4K_Restore_CNN_S.glsl', 'Anime4K_Upscale_CNN_x2_S.glsl'],
  };
  return (presets[mode] || presets.A).map(s).join(sep);
}

// ── Auth Local File ──────────────────────────────────────────────────────────

export function isLoggedIn(): boolean {
  try {
    if (!fs.existsSync(authFile)) return false;
    const lines = fs.readFileSync(authFile, 'utf8').trim().split('\n');
    return lines.length >= 2 && Boolean(lines[0]) && Boolean(lines[1]);
  } catch {
    return false;
  }
}

export function getUsername(): string {
  try {
    if (!fs.existsSync(authFile)) return '';
    return fs.readFileSync(authFile, 'utf8').trim().split('\n')[0] || '';
  } catch {
    return '';
  }
}

export function getToken(): string {
  try {
    if (!fs.existsSync(authFile)) return '';
    return fs.readFileSync(authFile, 'utf8').trim().split('\n')[1] || '';
  } catch {
    return '';
  }
}

export function getIdToken(): string {
  try {
    if (!fs.existsSync(authFile)) return '';
    return fs.readFileSync(authFile, 'utf8').trim().split('\n')[2] || '';
  } catch {
    return '';
  }
}

export function getRefreshToken(): string {
  try {
    if (!fs.existsSync(authFile)) return '';
    return fs.readFileSync(authFile, 'utf8').trim().split('\n')[3] || '';
  } catch {
    return '';
  }
}

export function saveAuth(username: string, token: string, idToken?: string, refreshToken?: string): void {
  ensureDirs();
  const content = `${username}\n${token}\n${idToken || ''}\n${refreshToken || ''}\n`;
  fs.writeFileSync(authFile, content, { mode: 0o600 });
  ensureSecureAuthFile();
}

export function logoutAuth(): void {
  try {
    if (fs.existsSync(authFile)) fs.unlinkSync(authFile);
  } catch {}
}

// ── History & Watch Progress ─────────────────────────────────────────────────

export function getHistory(): HistoryEntry[] {
  try {
    if (!fs.existsSync(historyFile)) return [];
    const content = fs.readFileSync(historyFile, 'utf8');
    return content
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line): HistoryEntry => {
        const parts = line.split('|');
        return {
          id: parts[0],
          title: parts[1],
          episode: parseInt(parts[2], 10) || 1,
          timestamp: parseInt(parts[3], 10) || Date.now(),
          category: parts[4] === 'dub' ? 'dub' : 'sub',
          watchTime: parseFloat(parts[5]) || 0,
          duration: parseFloat(parts[6]) || 0,
          totalEpisodes: parseInt(parts[7], 10) || 0,
        };
      })
      .filter((h) => h.id && h.title && h.id !== 'undefined' && h.title !== 'undefined');
  } catch {
    return [];
  }
}

export function writeHistoryList(entries: HistoryEntry[]): void {
  ensureDirs();
  const content = entries
    .slice(0, 50)
    .map((h) => `${h.id}|${h.title}|${h.episode}|${h.timestamp}|${h.category}|${h.watchTime || 0}|${h.duration || 0}|${h.totalEpisodes || 0}`)
    .join('\n');
  fs.writeFileSync(historyFile, content, { mode: 0o600 });
  try { fs.chmodSync(historyFile, 0o600); } catch {}
}

export function saveToHistory(entry: HistoryEntry): void {
  try {
    const existing = getHistory().filter((h) => h.id !== entry.id);
    writeHistoryList([entry, ...existing]);
  } catch {}
}

export function saveWatchProgress(animeId: string, episode: number, watchTime: number, duration: number): void {
  try {
    ensureDirs();
    let progress: Record<string, { watchTime: number; duration: number; updated: number }> = {};
    if (fs.existsSync(progressFile)) {
      progress = JSON.parse(fs.readFileSync(progressFile, 'utf8')) || {};
    }
    progress[`${animeId}:${episode}`] = { watchTime, duration, updated: Date.now() };
    fs.writeFileSync(progressFile, JSON.stringify(progress, null, 2), { mode: 0o600 });
    try { fs.chmodSync(progressFile, 0o600); } catch {}
  } catch {}
}

export function getWatchProgress(animeId: string, episode: number): { watchTime: number; duration: number } | null {
  try {
    if (!fs.existsSync(progressFile)) return null;
    const progress = JSON.parse(fs.readFileSync(progressFile, 'utf8'));
    return progress[`${animeId}:${episode}`] || null;
  } catch {
    return null;
  }
}

export function getWatchPercentage(watchTime: number, duration: number): number {
  if (!duration || duration <= 0) return 0;
  return Math.min(100, Math.round((watchTime / duration) * 100));
}

// ── My List ──────────────────────────────────────────────────────────────────

export function getMyList(): MyListItem[] {
  try {
    if (!fs.existsSync(myListFile)) return [];
    const data = JSON.parse(fs.readFileSync(myListFile, 'utf8'));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function addToMyList(item: MyListItem): MyListItem[] {
  const list = getMyList().filter((i) => i.id !== item.id);
  const next = [item, ...list];
  try {
    ensureDirs();
    fs.writeFileSync(myListFile, JSON.stringify(next, null, 2), { mode: 0o600 });
    try { fs.chmodSync(myListFile, 0o600); } catch {}
  } catch {}
  return next;
}

export function removeFromMyList(id: string): MyListItem[] {
  const next = getMyList().filter((i) => i.id !== id);
  try {
    fs.writeFileSync(myListFile, JSON.stringify(next, null, 2), { mode: 0o600 });
    try { fs.chmodSync(myListFile, 0o600); } catch {}
  } catch {}
  return next;
}

export function isInMyList(id: string): boolean {
  return getMyList().some((i) => i.id === id);
}

export { dataDir };
