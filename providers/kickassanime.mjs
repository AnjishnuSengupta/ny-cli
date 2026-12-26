import { findBestMatch } from './match.mjs';
import { DEFAULT_UA, normalizeSubtitleTracksList, providerFetch } from './utils.mjs';

export const name = 'kickassanime';
export const tier = 1;

const KAA_BASE = 'https://kaa.al';

function fixUrl(raw, base) {
  const url = String(raw || '').trim().replace(/\\\//g, '/').replace(/^(https?:)\/\/+/, '$1//');
  if (url.startsWith('//')) return `https:${url}`;
  if (url.startsWith('/')) return `${base.origin}${url}`;
  if (!url.startsWith('http')) return `${base.origin}/${url}`;
  return url;
}

function parseKrussdomiEmbed(html, embedUrl) {
  const cleanHtml = String(html || '').replace(/&quot;/g, '"');
  const manifestMatch = /manifest":\[0,"(?:https?:)?(\/\/[^"]+)"]/.exec(cleanHtml);
  if (!manifestMatch?.[1]) return null;

  const playlistUrl = fixUrl(manifestMatch[1], embedUrl);
  const rawSubs = [];
  const trackRe = /"language":\[\d+,"([^"]+)"][^}]+?"name":\[\d+,"([^"]+)"][^}]+?"src":\[\d+,"([^"]+)"]/g;
  let m;
  while ((m = trackRe.exec(cleanHtml)) !== null) {
    const [, lang, label, src] = m;
    rawSubs.push({ lang, label: label || lang || 'English', src: fixUrl(src, embedUrl) });
  }
  return { playlistUrl, subtitles: normalizeSubtitleTracksList(rawSubs) };
}

async function fetchJson(url, signal) {
  const res = await providerFetch(url, {
    headers: { 'User-Agent': DEFAULT_UA, Referer: `${KAA_BASE}/`, Accept: 'application/json' },
    timeoutMs: 6500,
    signal,
  });
  if (!res.ok) throw new Error(`KAA HTTP ${res.status}`);
  return res.json();
}

export async function resolve(context) {
  const epNum = parseInt(String(context.episodeNumber ?? '1'), 10);
  if (!Number.isInteger(epNum) || epNum <= 0) throw new Error('Valid episode required for KAA');

  const audio = context.audioKind === 'dub' ? 'dub' : 'sub';
  const queryTitle =
    context.titles?.english ||
    context.titles?.romaji ||
    context.englishTitle ||
    context.romajiTitle ||
    context.title;
  if (!queryTitle) throw new Error('Title required for KAA');

  const searchRes = await providerFetch(`${KAA_BASE}/api/search`, {
    method: 'POST',
    headers: {
      'User-Agent': DEFAULT_UA,
      Referer: `${KAA_BASE}/`,
      Origin: KAA_BASE,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ query: queryTitle }),
    timeoutMs: 6500,
    signal: context.signal,
  });
  if (!searchRes.ok) throw new Error(`KAA search HTTP ${searchRes.status}`);
  const results = await searchRes.json();
  if (!Array.isArray(results) || results.length === 0) throw new Error('No search results on KAA');

  const matchRes = findBestMatch(results, context, {
    minScore: 55,
    extractors: {
      getTitle: (r) => r.title_en || r.title || r.slug || '',
      getYear: (r) => r.year ?? null,
      getFormat: (r) => r.type ?? null,
    },
  });
  const slug = matchRes.match?.slug;
  if (!slug) throw new Error(matchRes.reason || 'No confident KAA match');

  const chosenLang = audio === 'dub' ? 'en-US' : 'ja-JP';
  const guessedPage = Math.max(1, Math.ceil(epNum / 100));

  let firstPage = await fetchJson(
    `${KAA_BASE}/api/show/${slug}/episodes?lang=${encodeURIComponent(chosenLang)}&page=${guessedPage}`,
    context.signal
  );

  const matchEpisode = (eps) =>
    (eps || []).find((e) => Number(e.episode_number ?? e.episode_string) === epNum);

  let targetEp = matchEpisode(firstPage?.result);
  if (!targetEp && guessedPage !== 1) {
    firstPage = await fetchJson(
      `${KAA_BASE}/api/show/${slug}/episodes?lang=${encodeURIComponent(chosenLang)}&page=1`,
      context.signal
    );
    targetEp = matchEpisode(firstPage?.result);
  }
  if (!targetEp && Array.isArray(firstPage?.pages)) {
    const pageEntry = firstPage.pages.find((p) => {
      if (Array.isArray(p.eps) && p.eps.includes(epNum)) return true;
      const from = Number(p.from);
      const to = Number(p.to);
      return Number.isFinite(from) && Number.isFinite(to) && epNum >= from && epNum <= to;
    });
    if (pageEntry?.number && pageEntry.number !== guessedPage) {
      const targetPage = await fetchJson(
        `${KAA_BASE}/api/show/${slug}/episodes?lang=${encodeURIComponent(chosenLang)}&page=${pageEntry.number}`,
        context.signal
      );
      targetEp = matchEpisode(targetPage?.result);
    }
  }

  if (!targetEp?.slug || !targetEp.episode_string) {
    throw new Error(`Episode ${epNum} not found on KAA (${slug})`);
  }

  const epServers = await fetchJson(
    `${KAA_BASE}/api/show/${slug}/episode/ep-${targetEp.episode_string}-${targetEp.slug}`,
    context.signal
  );
  const servers = (epServers?.servers || []).filter((s) => Boolean(s?.src));
  if (servers.length === 0) throw new Error('No servers returned by KAA');

  servers.sort((a, b) => {
    const score = (s) => (/cat|vid/i.test(s || '') ? 1 : 0);
    return score(b.name) - score(a.name);
  });

  for (const srv of servers.slice(0, 2)) {
    try {
      const embedUrl = new URL(srv.src);
      const emRes = await providerFetch(embedUrl.href, {
        headers: { 'User-Agent': DEFAULT_UA, Referer: `${KAA_BASE}/` },
        timeoutMs: 6500,
        signal: context.signal,
      });
      if (!emRes.ok) continue;
      const parsed = parseKrussdomiEmbed(await emRes.text(), embedUrl);
      if (!parsed?.playlistUrl) continue;

      return [
        {
          url: parsed.playlistUrl,
          type: 'hls',
          isM3U8: true,
          headers: { 'User-Agent': DEFAULT_UA, Referer: `${embedUrl.origin}/` },
          subtitleTracks: parsed.subtitles,
          audioKind: audio,
          provider: name,
          tier,
        },
      ];
    } catch {
      continue;
    }
  }

  throw new Error('Failed to extract KAA Krussdomi stream');
}
