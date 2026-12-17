import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import type { DownloadTask, Settings } from '../types.js';
import { getJson } from './api.js';
import { isWebTorrentAvailable } from './player.js';
import { getEffectiveDownloadDir } from './storage.js';

function hasTool(cmd: string, flag = '--version'): boolean {
  try {
    return spawnSync(cmd, [flag], { stdio: 'pipe' }).status === 0;
  } catch {
    return false;
  }
}

export async function executeDownloadTask(
  task: DownloadTask,
  settings: Settings,
  onPatch: (patch: Partial<DownloadTask>) => void
): Promise<void> {
  try {
    const epIdParts = String(task.id || '').split('::');
    const malId =
      task.malId ||
      (epIdParts[0] === 'ep' && epIdParts[1] === 'jikan'
        ? Number(epIdParts[2])
        : epIdParts[0] === 'ep' && !isNaN(Number(epIdParts[1]))
          ? Number(epIdParts[1])
          : undefined);

    const safeTitle = (task.animeTitle || 'Anime').replace(/[^a-zA-Z0-9_\-]/g, '_');
    const outDir = path.join(getEffectiveDownloadDir(settings), safeTitle);

    const qParams = new URLSearchParams({
      title: task.animeTitle,
      epNo: String(task.episodeNumber),
      mode: task.audioMode || 'sub',
    });
    if (malId) qParams.set('malId', String(malId));
    if (task.anilistId) qParams.set('anilistId', String(task.anilistId));
    if (task.titles?.english) qParams.set('englishTitle', task.titles.english);
    if (task.titles?.romaji) qParams.set('romajiTitle', task.titles.romaji);
    if (task.titles?.native) qParams.set('nativeTitle', task.titles.native);
    if (task.year) qParams.set('year', String(task.year));

    let backendStreamRes: any = null;
    try {
      backendStreamRes = await getJson(`/api/resolve-stream?${qParams.toString()}`);
    } catch {
      backendStreamRes = null;
    }

    const candidates = backendStreamRes?.candidates || (backendStreamRes?.url ? [backendStreamRes] : []);
    const backendStream = candidates.find((c: any) => c.type === 'hls' || c.type === 'mp4') || candidates[0];

    const candidateTracks = backendStream?.subtitleTracks || backendStreamRes?.subtitleTracks || [];
    const subTrack = candidateTracks.find((t: any) => t.default || /eng|english/i.test(t.label || t.lang || '')) || candidateTracks[0];
    const subUrl = subTrack?.src || backendStream?.subtitle || backendStreamRes?.subtitle;

    let streamUrl = '';
    let streamHeaders: Record<string, string> = {};
    let isTorrent = false;
    let magnetLink = '';

    if (backendStream?.url) {
      streamUrl = backendStream.url;
      if (backendStream.referer) {
        try {
          streamHeaders = { Referer: backendStream.referer, Origin: new URL(backendStream.referer).origin };
        } catch {
          streamHeaders = { Referer: backendStream.referer };
        }
      } else if (backendStream.headers) {
        streamHeaders = backendStream.headers;
      }
    } else {
      onPatch({ message: 'No direct stream — searching torrent...' });
      const tParams = new URLSearchParams({ title: task.animeTitle, ep: String(task.episodeNumber) });
      if (task.titles?.romaji) tParams.set('romajiTitle', task.titles.romaji);
      if (task.titles?.english) tParams.set('englishTitle', task.titles.english);

      const torrentData = await getJson(`/api/torrent?${tParams.toString()}`).catch(() => null);
      if (torrentData?.magnet || torrentData?.torrentUrl) {
        magnetLink = torrentData.magnet || torrentData.torrentUrl;
        isTorrent = true;
      }
    }

    if (isTorrent && magnetLink) {
      if (!isWebTorrentAvailable()) {
        onPatch({ status: 'error', message: 'WebTorrent CLI not installed (npm install -g webtorrent-cli).' });
        return;
      }
      if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
      onPatch({ message: 'Downloading Torrent...' });

      const wtCmd = os.platform() === 'win32' ? 'webtorrent.cmd' : 'webtorrent';
      const wtProcess = spawn(wtCmd, ['download', magnetLink, '-o', outDir], { shell: false });

      let lastProgress = -1;
      let finished = false;
      const stallTimer = setInterval(() => {
        if (finished) {
          clearInterval(stallTimer);
          return;
        }
        // If no progress has been made in 75s, abort
        if (lastProgress === -2) return;
      }, 75000);

      await new Promise<void>((resolve) => {
        let currentProgress = 0;
        const watchdog = setInterval(() => {
          if (finished) {
            clearInterval(watchdog);
            return;
          }
          if (currentProgress === lastProgress) {
            finished = true;
            clearInterval(watchdog);
            try { wtProcess.kill(); } catch {}
            onPatch({ status: 'error', message: 'No seeders found — stalled' });
            resolve();
          } else {
            lastProgress = currentProgress;
          }
        }, 75000);

        wtProcess.stdout.on('data', (data: Buffer) => {
          const output = data.toString();
          const progressMatch = output.match(/(\d+(?:\.\d+)?)%/);
          if (progressMatch) {
            currentProgress = Math.min(100, Math.floor(parseFloat(progressMatch[1])));
            const speedMatch = output.match(/([0-9.]+ [KMG]B\/s)/);
            onPatch({ progress: currentProgress, message: speedMatch ? `Speed: ${speedMatch[1]}` : 'Downloading Torrent...' });
          }
        });
        wtProcess.on('close', (code) => {
          clearInterval(stallTimer);
          clearInterval(watchdog);
          if (finished) return;
          finished = true;
          onPatch({
            status: code === 0 ? 'completed' : 'error',
            message: code === 0 ? 'Completed' : 'WebTorrent Error',
            progress: code === 0 ? 100 : currentProgress,
          });
          resolve();
        });
        wtProcess.on('error', (err: any) => {
          clearInterval(stallTimer);
          clearInterval(watchdog);
          if (finished) return;
          finished = true;
          onPatch({ status: 'error', message: `WebTorrent error: ${err.message}` });
          resolve();
        });
      });
      return;
    }

    if (!streamUrl) {
      onPatch({ status: 'error', message: 'No stream or torrent found' });
      return;
    }

    const hasFfmpeg = hasTool('ffmpeg', '-version');
    const hasYtDlp = hasTool('yt-dlp', '--version');
    if (!hasFfmpeg && !hasYtDlp) {
      onPatch({ status: 'error', message: 'Install ffmpeg or yt-dlp to download streams.' });
      return;
    }

    if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
    const filename = path.join(outDir, `${safeTitle}_Ep${task.episodeNumber}.mp4`);

    let subFilename = '';
    if (subUrl) {
      try {
        onPatch({ message: 'Downloading subtitles...' });
        const subHeaders: Record<string, string> = {};
        if (streamHeaders?.Referer) subHeaders.Referer = streamHeaders.Referer;
        if (streamHeaders?.['User-Agent']) subHeaders['User-Agent'] = streamHeaders['User-Agent'];
        const subRes = await fetch(subUrl, { headers: subHeaders, signal: AbortSignal.timeout(10000) });
        if (subRes.ok) {
          const vttContent = await subRes.text();
          if (vttContent && (vttContent.includes('WEBVTT') || vttContent.includes('-->'))) {
            subFilename = path.join(outDir, `${safeTitle}_Ep${task.episodeNumber}.vtt`);
            fs.writeFileSync(subFilename, vttContent, 'utf8');
          }
        }
      } catch {}
    }

    if (hasFfmpeg) {
      onPatch({ message: 'Downloading via FFmpeg...' });
      const ffmpegArgs = [
        '-y',
        '-allowed_extensions', 'ALL',
        '-allowed_segment_extensions', 'ALL',
        '-extension_picky', '0',
      ];
      let customHeaders = '';
      if (streamHeaders?.Referer) customHeaders += `Referer: ${streamHeaders.Referer}\r\n`;
      if (streamHeaders?.['User-Agent'] || streamHeaders?.['user-agent']) {
        customHeaders += `User-Agent: ${streamHeaders['User-Agent'] || streamHeaders['user-agent']}\r\n`;
      } else {
        customHeaders += 'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36\r\n';
      }
      ffmpegArgs.push('-headers', customHeaders);

      if (subFilename && fs.existsSync(subFilename)) {
        ffmpegArgs.push(
          '-i', streamUrl, '-i', subFilename,
          '-c:v', 'copy', '-c:a', 'copy', '-c:s', 'mov_text',
          '-metadata:s:s:0', 'language=eng',
          '-bsf:a', 'aac_adtstoasc', '-progress', 'pipe:1', '-nostats', filename
        );
      } else {
        ffmpegArgs.push('-i', streamUrl, '-c', 'copy', '-bsf:a', 'aac_adtstoasc', '-progress', 'pipe:1', '-nostats', filename);
      }

      await new Promise<void>((resolve) => {
        const ffmpegProc = spawn('ffmpeg', ffmpegArgs);
        let durationUs = 0;

        ffmpegProc.stderr.on('data', (data: Buffer) => {
          const out = data.toString();
          if (!durationUs) {
            const m = out.match(/Duration: (\d{2}):(\d{2}):(\d{2})\.(\d{2})/);
            if (m) durationUs = (parseInt(m[1], 10) * 3600 + parseInt(m[2], 10) * 60 + parseInt(m[3], 10)) * 1000000;
          }
        });

        ffmpegProc.stdout.on('data', (data: Buffer) => {
          const out = data.toString();
          const timeMatch = out.match(/out_time_us=(\d+)/);
          const speedMatch = out.match(/speed=\s*([0-9.]+x)/);
          const speed = speedMatch ? speedMatch[1] : '';
          if (timeMatch) {
            const timeUs = parseInt(timeMatch[1], 10);
            if (durationUs > 0) {
              const progress = Math.min(100, Math.max(0, Math.floor((timeUs / durationUs) * 100)));
              onPatch({ progress, message: speed ? `Downloading (${speed})...` : 'Downloading...' });
            } else {
              const sec = Math.floor(timeUs / 1000000);
              onPatch({ message: `Downloaded ${Math.floor(sec / 60)}m${sec % 60}s${speed ? ` (${speed})` : ''}...` });
            }
          }
        });

        ffmpegProc.on('close', (code) => {
          onPatch({
            status: code === 0 ? 'completed' : 'error',
            message: code === 0 ? 'Completed' : `FFmpeg error (exit ${code})`,
            progress: code === 0 ? 100 : task.progress,
          });
          resolve();
        });

        ffmpegProc.on('error', (err: any) => {
          onPatch({ status: 'error', message: `Failed to launch ffmpeg: ${err.message}` });
          resolve();
        });
      });
    } else {
      onPatch({ message: 'Downloading via yt-dlp...' });
      const ytdlpArgs = [
        '--no-playlist',
        '--downloader-args', 'ffmpeg_i:-extension_picky 0 -allowed_extensions ALL -allowed_segment_extensions ALL',
        streamUrl, '-o', filename,
      ];
      if (streamHeaders?.Referer) ytdlpArgs.push('--referer', streamHeaders.Referer);
      ytdlpArgs.push('--add-header', 'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');

      await new Promise<void>((resolve) => {
        const proc = spawn('yt-dlp', ytdlpArgs);
        proc.stdout.on('data', (data: Buffer) => {
          const out = data.toString();
          const pct = out.match(/(\d+(?:\.\d+)?)%/);
          const spd = out.match(/at\s+([0-9.]+[KMG]i?B\/s)/);
          if (pct) {
            onPatch({
              progress: Math.min(100, Math.floor(parseFloat(pct[1]))),
              message: spd ? `Downloading (${spd[1]})...` : 'Downloading...',
            });
          }
        });
        proc.on('close', (code) => {
          onPatch({
            status: code === 0 ? 'completed' : 'error',
            message: code === 0 ? 'Completed' : `yt-dlp error (exit ${code})`,
            progress: code === 0 ? 100 : task.progress,
          });
          resolve();
        });
        proc.on('error', (err: any) => {
          onPatch({ status: 'error', message: `Failed to launch yt-dlp: ${err.message}` });
          resolve();
        });
      });
    }
  } catch (err: any) {
    onPatch({ status: 'error', message: err?.message || 'Download error' });
  }
}
