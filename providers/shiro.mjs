import { DEFAULT_UA, extractSetCookies, normalizeSubtitleTracksList, providerFetch } from './utils.mjs';

export const name = 'shiro';
export const tier = 1;

const SHIRO_BASE = 'https://anv.to';

function slugify(value) {
  return (
    String(value || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'anime'
  );
}

function extractShiroCookie(setCookies) {
  for (const entry of setCookies || []) {
    const pair = String(entry).split(';', 1)[0].trim();
    if (pair.startsWith('shiro_watch=') || pair.startsWith('shiro-watch=')) {
      return pair;
    }
  }
  return '';
}

export async function resolve(context) {
  const { anilistId, titles = {}, episodeNumber = 1, audioKind = 'sub', signal } = context;
  const mediaId = parseInt(String(anilistId ?? ''), 10);
  const epNum = parseInt(String(episodeNumber), 10);
  if (!Number.isInteger(mediaId) || mediaId <= 0) {
    throw new Error('AniList ID required for Shiro');
  }
  if (!Number.isInteger(epNum) || epNum <= 0) {
    throw new Error('Valid episode number required for Shiro');
  }

  const title = titles.english || titles.romaji || String(mediaId);
  const watchUrl = `${SHIRO_BASE}/anime/${mediaId}-${slugify(title)}/${epNum}`;

  const pageRes = await providerFetch(watchUrl, {
    method: 'HEAD',
    headers: { 'User-Agent': DEFAULT_UA },
    timeoutMs: 6000,
    signal,
  });
  const cookie = extractShiroCookie(extractSetCookies(pageRes));
  if (!cookie) throw new Error('Shiro watch cookie unavailable');

  const epRes = await providerFetch(`${SHIRO_BASE}/api/episode`, {
    method: 'POST',
    headers: {
      'User-Agent': DEFAULT_UA,
      Accept: '*/*',
      'Content-Type': 'application/json',
      Cookie: cookie,
      Origin: SHIRO_BASE,
      Referer: watchUrl,
    },
    body: JSON.stringify({ anilistId: mediaId, episode: epNum }),
    timeoutMs: 7000,
    signal,
  });

  if (!epRes.ok) throw new Error(`Shiro API HTTP ${epRes.status}`);
  const data = await epRes.json();
  if (data?.status !== 'ready' || !Array.isArray(data?.variants)) {
    throw new Error(`Shiro episode not ready (${data?.status || 'unknown'})`);
  }

  const targetLang = audioKind === 'dub' ? 'dub' : 'sub';
  const variant = data.variants.find(
    (v) => String(v?.id || v?.label || '').trim().toLowerCase() === targetLang
  );
  const validSource = Array.isArray(variant?.sources) ? variant.sources.find((s) => s?.url) : undefined;
  if (!validSource?.url) throw new Error(`No Shiro ${targetLang} source available`);

  const mediaUrl = new URL(validSource.url, SHIRO_BASE).toString();
  const isM3U8 =
    validSource.type === 'application/vnd.apple.mpegurl' || /\.m3u8(?:\?|$)/i.test(mediaUrl);

  const subtitleTracks = normalizeSubtitleTracksList(validSource.tracks, SHIRO_BASE);

  return [
    {
      url: mediaUrl,
      type: isM3U8 ? 'hls' : 'mp4',
      isM3U8,
      headers: {
        'User-Agent': DEFAULT_UA,
        Referer: watchUrl,
        Cookie: cookie,
      },
      subtitleTracks,
      audioKind: targetLang,
      provider: name,
      tier,
    },
  ];
}
