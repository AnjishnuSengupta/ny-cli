import { createDecipheriv } from 'node:crypto';
import {
  DEFAULT_UA,
  normalizeSubtitleTracksList,
  parseSkipRange,
  providerFetch,
} from './utils.mjs';

export const name = 'megaplay';
export const tier = 1;

const MEGAPLAY_BASE = 'https://megaplay.buzz';
const ENC_KEY_STR = 'i?LMTAx0Q6,:}50U';
const ENC_IV_STR = "W0;27ToaUpl_P%'c";

export async function decryptMegaplayEnc(enc) {
  try {
    let b64 = String(enc || '').replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const cipherBytes = Buffer.from(b64, 'base64');
    const keyBytes = Buffer.alloc(32);
    Buffer.from(ENC_KEY_STR, 'utf8').copy(keyBytes);
    const ivBytes = Buffer.from(ENC_IV_STR, 'utf8').subarray(0, 16);

    const decipher = createDecipheriv('aes-256-cbc', keyBytes, ivBytes);
    const plain = Buffer.concat([decipher.update(cipherBytes), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(plain);
    return Array.isArray(parsed) ? parsed[0]?.file ?? null : parsed?.file ?? null;
  } catch {
    return null;
  }
}

function toSkipTuple(raw) {
  if (Array.isArray(raw) && raw.length >= 2) {
    return parseSkipRange({ start: Number(raw[0]), end: Number(raw[1]) });
  }
  if (raw && !Array.isArray(raw)) return parseSkipRange(raw);
  return null;
}

export async function extractMegaPlayFromEmbedUrl({
  embedUrl,
  referer,
  audioKind,
  providerName,
  providerTier,
  signal,
  timeoutMs = 5000,
  skipData = null,
}) {
  const parsedUrl = new URL(embedUrl);
  const host = parsedUrl.host;

  const htmlRes = await providerFetch(embedUrl, {
    headers: {
      'User-Agent': DEFAULT_UA,
      Referer: referer,
    },
    timeoutMs,
    signal,
  });
  if (!htmlRes.ok) return null;
  const html = await htmlRes.text();

  const fileMatch = html.match(/File\s+(\d+)/);
  if (!fileMatch) return null;
  const fileId = fileMatch[1];

  const htmlTypeMatch =
    html.match(/type:\s*['"]([a-zA-Z0-9_-]+)['"]/i) ||
    html.match(/data-type=['"]([a-zA-Z0-9_-]+)['"]/i);
  const urlTypeMatch = embedUrl.match(/\/(sub|dub|hsub|raw)(?:[?#]|$)/i);
  const resolvedType = htmlTypeMatch?.[1] || audioKind || urlTypeMatch?.[1];
  const sParam = parsedUrl.searchParams.get('s');

  const qs = `id=${encodeURIComponent(fileId)}${sParam ? `&s=${encodeURIComponent(sParam)}` : ''}${resolvedType ? `&type=${encodeURIComponent(resolvedType)}` : ''}`;
  const sourcesRes = await providerFetch(`https://${host}/stream/getSources?${qs}`, {
    headers: {
      'User-Agent': DEFAULT_UA,
      Accept: 'application/json',
      Referer: embedUrl,
      'X-Requested-With': 'XMLHttpRequest',
    },
    timeoutMs,
    signal,
  });
  if (!sourcesRes.ok) return null;

  const data = await sourcesRes.json();
  let m3u8Url = Array.isArray(data.sources) ? data.sources[0]?.file : data.sources?.file;
  if (!m3u8Url && data.enc) {
    m3u8Url = await decryptMegaplayEnc(data.enc);
  }
  if (!m3u8Url || !/^https?:\/\//i.test(m3u8Url)) return null;

  const subtitleTracks = normalizeSubtitleTracksList(data.tracks);

  return {
    url: m3u8Url,
    type: m3u8Url.includes('.mp4') && !m3u8Url.includes('.m3u8') ? 'mp4' : 'hls',
    isM3U8: !m3u8Url.includes('.mp4') || m3u8Url.includes('.m3u8'),
    headers: {
      'User-Agent': DEFAULT_UA,
      Referer: `https://${host}/`,
    },
    subtitleTracks,
    intro: toSkipTuple(data.intro) ?? toSkipTuple(skipData?.intro),
    outro: toSkipTuple(data.outro) ?? toSkipTuple(skipData?.outro),
    audioKind,
    provider: providerName,
    tier: providerTier,
  };
}

export async function resolve(context) {
  const anilistId = parseInt(String(context.anilistId ?? ''), 10);
  const epNum = parseInt(String(context.episodeNumber ?? '1'), 10);
  if (!Number.isInteger(anilistId) || anilistId <= 0) {
    throw new Error('AniList ID required for MegaPlay');
  }
  if (!Number.isInteger(epNum) || epNum <= 0) {
    throw new Error('Valid episode number required for MegaPlay');
  }

  const audio = context.audioKind === 'dub' ? 'dub' : 'sub';
  const embedUrl = `${MEGAPLAY_BASE}/stream/ani/${anilistId}/${epNum}/${audio}`;
  const extracted = await extractMegaPlayFromEmbedUrl({
    embedUrl,
    referer: `${MEGAPLAY_BASE}/`,
    audioKind: audio,
    providerName: name,
    providerTier: tier,
    signal: context.signal,
  });
  if (!extracted) {
    throw new Error(`No ${audio} stream on MegaPlay for AniList ${anilistId} ep ${epNum}`);
  }

  return [extracted];
}
