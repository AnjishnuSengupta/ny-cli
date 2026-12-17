import { httpFetch } from '../net.mjs';

export const DEFAULT_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36';

export function buildTimeoutSignal(parentSignal, timeoutMs = 7000) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  return parentSignal ? AbortSignal.any([parentSignal, timeoutSignal]) : timeoutSignal;
}

export async function providerFetch(url, options = {}) {
  const { timeoutMs = 7000, signal, headers = {}, ...rest } = options;
  const effectiveSignal = buildTimeoutSignal(signal, timeoutMs);
  const res = await httpFetch(url, {
    headers: { 'User-Agent': DEFAULT_UA, ...headers },
    signal: effectiveSignal,
    ...rest,
  });
  return res;
}

export function extractSetCookies(res) {
  try {
    if (typeof res?.headers?.getSetCookie === 'function') {
      return res.headers.getSetCookie();
    }
    const raw = res?.headers?.get?.('set-cookie');
    return raw ? [raw] : [];
  } catch {
    return [];
  }
}

export function decodeOtakuEmbedPayload(blob, key = 'otaku-embed-v1') {
  const bytes = Buffer.from(String(blob || '').replace(/\s/g, ''), 'base64');
  const decoded = Buffer.allocUnsafe(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    decoded[i] = bytes[i] ^ key.charCodeAt(i % key.length);
  }
  return JSON.parse(decoded.toString('utf8'));
}

export function normalizeSubtitleTracksList(rawTracks, baseUrl) {
  const seen = new Set();
  const tracks = [];
  for (const t of Array.isArray(rawTracks) ? rawTracks : []) {
    const rawUrl = (t?.src || t?.file || t?.url || '').trim();
    if (!rawUrl || t?.kind === 'thumbnails') continue;
    const label = (t?.label || t?.lang || t?.language || 'English').trim();
    if (label.toLowerCase() === 'thumbnails') continue;
    let src = rawUrl;
    if (baseUrl) {
      try {
        src = new URL(rawUrl, baseUrl).toString();
      } catch {
        continue;
      }
    }
    if (!/^https?:\/\//i.test(src) || seen.has(src)) continue;
    seen.add(src);
    tracks.push({
      label,
      lang: t?.lang || t?.language || label,
      src,
      default: Boolean(t?.default) || /\benglish\b|^en\b/i.test(label),
    });
  }
  return tracks;
}

export function parseSkipRange(raw) {
  if (!raw || typeof raw.start !== 'number' || typeof raw.end !== 'number') return null;
  if (!Number.isFinite(raw.start) || !Number.isFinite(raw.end) || raw.end <= raw.start + 5) return null;
  return { start: Math.max(0, raw.start), end: raw.end };
}
