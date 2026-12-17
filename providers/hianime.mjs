import { httpFetch } from '../net.mjs';
import { findBestMatch } from './match.mjs';
import { decodeOtakuEmbedPayload, normalizeSubtitleTracksList } from './utils.mjs';

export const name = 'hianime';
export const tier = 1;

const BASE_URL = 'https://hianime.at';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

async function fetchHtml(url, referer, signal) {
  const timeoutSignal = AbortSignal.timeout(6000);
  const effectiveSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;

  const res = await httpFetch(url, {
    headers: {
      'User-Agent': UA,
      'Referer': referer || BASE_URL,
      'X-Requested-With': 'XMLHttpRequest'
    },
    signal: effectiveSignal,
  });
  if (!res.ok) throw new Error(`HiAnime HTTP ${res.status}`);
  return res.text();
}

async function fetchJson(url, referer, signal) {
  const timeoutSignal = AbortSignal.timeout(6000);
  const effectiveSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;

  const res = await httpFetch(url, {
    headers: {
      'User-Agent': UA,
      'Referer': referer || BASE_URL,
      'X-Requested-With': 'XMLHttpRequest'
    },
    signal: effectiveSignal,
  });
  if (!res.ok) throw new Error(`HiAnime HTTP ${res.status}`);
  return res.json();
}

export async function hianimeSearch(query, signal) {
  const html = await fetchHtml(`${BASE_URL}/search?keyword=${encodeURIComponent(query)}`, BASE_URL, signal);

  // Strip out the main-sidebar so we don't match "Top Airing" anime by accident
  const mainContent = html.split('id="main-sidebar"')[0];

  const results = [];
  const regex = /<h3 class="film-name">\s*<a href="[^"]*\/([^"/]*)"[^>]*title="([^"]*)"/ig;
  let match;
  while ((match = regex.exec(mainContent)) !== null) {
    const slug = match[1]; // e.g. "naruto-1335"
    const title = match[2];
    const id = slug.split('-').pop(); // e.g. "1335"
    if (id) {
      results.push({ id, title, slug });
    }
  }
  return results;
}

/**
 * Parses HiAnime episode list HTML into an array of { number, id, title } entries.
 */
export function parseEpisodeEntries(html) {
  const episodes = [];
  const epItemRegex = /<a\s+[^>]*class="[^"]*ep-item[^"]*"([^>]*)>/gi;
  let match;
  while ((match = epItemRegex.exec(html)) !== null) {
    const attrStr = match[1];
    const numMatch = attrStr.match(/data-number=["']([^"']*)["']/i);
    const idMatch = attrStr.match(/data-id=["']([^"']*)["']/i);
    const titleMatch = attrStr.match(/title=["']([^"']*)["']/i);
    if (numMatch && idMatch) {
      episodes.push({
        number: parseInt(numMatch[1], 10),
        id: idMatch[1],
        title: titleMatch ? titleMatch[1] : '',
      });
    }
  }
  return episodes;
}

/**
 * Parses HiAnime episode server HTML into structured entries per-entry.
 */
export function parseServerEntries(html) {
  const entries = [];
  const itemRegex = /<div\s+class="[^"]*server-item[^"]*"([^>]*)>/gi;
  let match;
  while ((match = itemRegex.exec(html)) !== null) {
    const attrStr = match[1];
    const typeMatch = attrStr.match(/data-type=["']([^"']*)["']/i);
    const serverNameMatch = attrStr.match(/data-server-name=["']([^"']*)["']/i);
    const hashMatch = attrStr.match(/data-hash=["']([^"']*)["']/i);
    const idMatch = attrStr.match(/data-id=["']([^"']*)["']/i);

    if (hashMatch) {
      entries.push({
        type: typeMatch ? typeMatch[1].toLowerCase() : '',
        serverName: serverNameMatch ? serverNameMatch[1] : '',
        hash: hashMatch[1],
        id: idMatch ? idMatch[1] : '',
      });
    }
  }
  return entries;
}

export async function hianimeGetSource(title, epNo, mode = 'sub') {
  return resolve({
    titles: { english: title, romaji: title },
    episodeNumber: epNo,
    audioKind: mode,
  }).then(candidates => candidates[0]);
}

export async function resolve(context) {
  const { titles = {}, signal } = context;
  const episodeNumber = context.episodeNumber ?? context.epNo ?? 1;
  const audioKind = context.audioKind || context.mode || 'sub';
  const englishTitle = titles.english || context.englishTitle || context.title || '';
  const romajiTitle = titles.romaji || context.romajiTitle || '';
  const nativeTitle = titles.native || context.nativeTitle || '';
  const synonyms = Array.isArray(context.synonyms) ? context.synonyms : [];
  const title = englishTitle || romajiTitle || context.title || 'Anime';

  const titlesToTry = [englishTitle, romajiTitle, nativeTitle, ...synonyms].filter(Boolean);
  if (!titlesToTry.length) {
    throw new Error('Title is required for HiAnime search');
  }

  let match = null;
  let lastError = null;

  for (const t of titlesToTry) {
    try {
      const results = await hianimeSearch(t, signal);
      if (!results.length) continue;

      const matchResult = findBestMatch(results, context, {
        extractors: {
          getTitle: (r) => r.title || r.slug,
        },
      });

      if (matchResult.match) {
        match = matchResult.match;
        break;
      } else if (matchResult.reason) {
        lastError = matchResult.reason;
      }
    } catch (err) {
      lastError = err.message;
    }
  }

  if (!match) {
    throw new Error(lastError || `no confident match on HiAnime for ${englishTitle || romajiTitle}`);
  }

  const animeId = match.id;

  // 2. Fetch episodes list
  const epApi = `${BASE_URL}/api/theme/episode/list/${animeId}`;
  let epListHtml;
  try {
    const epJson = await fetchJson(epApi, `${BASE_URL}/watch/${match.slug}`, signal);
    epListHtml = epJson.html;
  } catch (e) {
    epListHtml = await fetchHtml(epApi, `${BASE_URL}/watch/${match.slug}`, signal);
  }

  // Parse episode entries per-entry
  const episodeEntries = parseEpisodeEntries(epListHtml);
  let epEntry = episodeEntries.find(e => e.number === Number(episodeNumber));

  if (!epEntry) {
    const epRegex = new RegExp(`data-number="${episodeNumber}"\\s+data-id="(\\d+)"`, 'i');
    const epMatch = epListHtml.match(epRegex);
    if (epMatch) {
      epEntry = { id: epMatch[1], number: Number(episodeNumber) };
    }
  }

  if (!epEntry || !epEntry.id) {
    throw new Error(`HiAnime episode ${episodeNumber} not found for title: ${title}`);
  }
  const epId = epEntry.id;

  // 3. Fetch servers
  const serversApi = `${BASE_URL}/api/theme/episode/servers?episodeId=${epId}`;
  const serversJson = await fetchJson(serversApi, `${BASE_URL}/watch/${match.slug}?ep=${epId}`, signal);
  const serversHtml = serversJson.html || '';

  // Parse servers per-entry and try up to 2 matching servers (preferring zokoanime)
  const serverEntries = parseServerEntries(serversHtml);
  const targetType = audioKind.toLowerCase();
  const matchingServers = serverEntries.filter((e) => e.type === targetType && e.hash);
  if (!matchingServers.length) {
    throw new Error(`HiAnime server not found for ${title} (mode: ${audioKind})`);
  }

  matchingServers.sort((a, b) => {
    const aPref = a.serverName.toLowerCase() === 'zokoanime' ? 0 : 1;
    const bPref = b.serverName.toLowerCase() === 'zokoanime' ? 0 : 1;
    return aPref - bPref;
  });

  const candidates = [];
  let lastErr = null;
  for (const serverEntry of matchingServers.slice(0, 2)) {
    try {
      const embedUrl = Buffer.from(serverEntry.hash, 'base64').toString('ascii');
      if (!/^https?:\/\//i.test(embedUrl)) continue;

      const embedHtml = await fetchHtml(embedUrl, `${BASE_URL}/`, signal);
      const pMatch = embedHtml.match(/window\.__P\s*=\s*["']([^"']*)["']/);
      if (!pMatch) continue;

      const payload = decodeOtakuEmbedPayload(pMatch[1]);
      if (!payload?.src) continue;

      candidates.push({
        url: payload.src,
        type: 'hls',
        isM3U8: true,
        referer: embedUrl,
        headers: {
          'User-Agent': UA,
          Referer: embedUrl,
        },
        subtitleTracks: normalizeSubtitleTracksList(payload.subtitles),
        intro: payload.intro || null,
        outro: payload.outro || null,
        audioKind: targetType === 'dub' ? 'dub' : 'sub',
        quality: 'HiAnime (HLS)',
        provider: name,
        tier,
      });
    } catch (e) {
      lastErr = e;
    }
  }

  if (!candidates.length) {
    throw lastErr || new Error(`HiAnime failed to extract playable stream for ${title}`);
  }
  return candidates;
}
