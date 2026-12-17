import { findBestMatch } from './match.mjs';
import { DEFAULT_UA, providerFetch } from './utils.mjs';

export const name = 'animeheaven';
export const tier = 1;

const BASE_URL = 'https://animeheaven.me';

export async function resolve(context) {
  const { titles = {}, episodeNumber = 1, audioKind = 'sub', signal } = context;
  if (audioKind === 'dub') throw new Error('AnimeHeaven only supports sub');

  const epNum = parseInt(String(episodeNumber), 10);
  if (!Number.isInteger(epNum) || epNum <= 0) throw new Error('Valid episode number required');

  const queries = [...new Set([titles.english, titles.romaji].filter(Boolean))];
  if (!queries.length) throw new Error('Title required for AnimeHeaven');

  let match = null;
  for (const q of queries) {
    try {
      const res = await providerFetch(`${BASE_URL}/search.php?s=${encodeURIComponent(q)}`, {
        headers: { 'User-Agent': DEFAULT_UA },
        timeoutMs: 7000,
        signal,
      });
      if (!res.ok) continue;
      const html = await res.text();
      const regex = /<div class='similarimg'>[\s\S]*?<a href='(anime\.php\?[^']*)'><img[\s\S]*?alt='([^']*)'/g;
      const results = [];
      let m;
      while ((m = regex.exec(html)) !== null) {
        results.push({ id: m[1].replace('anime.php?', ''), title: m[2].replace(/&#039;/g, "'") });
      }
      if (!results.length) continue;

      const best = findBestMatch(results, context);
      if (best.match) {
        match = best.match;
        break;
      }
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
    }
  }

  if (!match) throw new Error('No confident match on AnimeHeaven');

  const animeRes = await providerFetch(`${BASE_URL}/anime.php?${match.id}`, {
    headers: { 'User-Agent': DEFAULT_UA },
    timeoutMs: 7000,
    signal,
  });
  if (!animeRes.ok) throw new Error(`AnimeHeaven anime page HTTP ${animeRes.status}`);
  const animeHtml = await animeRes.text();

  const epRegex =
    /<a\b([^>]*\bid\s*=\s*["'][^"']+["'][^>]*)>[\s\S]*?<div[^>]*\bwatch2\b[^>]*>\s*(\d+(?:\.\d+)?)\s*<\/div>[\s\S]*?<\/a>/gi;
  let gateKey = null;
  let epMatch;
  while ((epMatch = epRegex.exec(animeHtml)) !== null) {
    const num = Number.parseFloat(epMatch[2]);
    if (num === epNum) {
      gateKey = epMatch[1].match(/\bid\s*=\s*["']([^"']+)["']/i)?.[1] || null;
      if (gateKey) break;
    }
  }
  if (!gateKey) throw new Error(`AnimeHeaven episode ${epNum} not found`);

  const gateRes = await providerFetch(`${BASE_URL}/gate.php`, {
    headers: {
      'User-Agent': DEFAULT_UA,
      Cookie: `key=${gateKey}`,
      Referer: `${BASE_URL}/anime.php`,
    },
    timeoutMs: 7000,
    signal,
  });
  if (!gateRes.ok) throw new Error(`AnimeHeaven gate HTTP ${gateRes.status}`);
  const gateHtml = await gateRes.text();

  let videoUrl = null;
  const playerMatch = gateHtml.match(
    /<video\b(?=[^>]*\bid\s*=\s*["']vid["'])[^>]*>([\s\S]*?)<\/video\s*>/i
  );
  if (playerMatch) {
    const srcRegex = /<source\b[^>]*\bsrc\s*=\s*(["'])(.*?)\1[^>]*>/gi;
    let sm;
    while ((sm = srcRegex.exec(playerMatch[1])) !== null) {
      if (/\.mp4(?:[?#]|$)/i.test(sm[2])) {
        videoUrl = sm[2].replace(/&amp;/gi, '&');
        break;
      }
    }
  }

  if (!videoUrl) {
    const tokenMatch = gateHtml.match(/video\.mp4\?([a-f0-9]+)&([a-f0-9]+)/i);
    if (tokenMatch) {
      videoUrl = `https://ax.animeheaven.me/video.mp4?${tokenMatch[1]}&${tokenMatch[2]}`;
    }
  }

  if (!videoUrl) throw new Error('AnimeHeaven video URL not found');

  return [
    {
      url: videoUrl,
      type: 'mp4',
      isM3U8: false,
      headers: { 'User-Agent': DEFAULT_UA, Referer: `${BASE_URL}/`, Origin: BASE_URL },
      subtitleTracks: [],
      audioKind: 'sub',
      provider: name,
      tier,
    },
  ];
}
