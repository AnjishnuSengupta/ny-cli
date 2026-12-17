import { findBestMatch } from './match.mjs';
import { extractMegaPlayFromEmbedUrl } from './megaplay.mjs';
import { DEFAULT_UA, providerFetch } from './utils.mjs';

export const name = 'anikoto';
export const tier = 1;

const ANIKOTO_WEB_BASE = 'https://anikototv.to';
const ANIKOTO_API_BASE = 'https://anikotoapi.site';
const ANIKOTO_PUBLIC_API_BASE = 'https://ani-koto-api-three.vercel.app/api';

function decodeHtmlEntities(input) {
  return String(input || '')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function parseAnikotoSearchHtml(html) {
  const results = [];
  const seen = new Set();
  const chunks = String(html || '').split('<div class="item');

  for (let i = 1; i < chunks.length; i++) {
    const chunk = chunks[i];
    const idMatch = chunk.match(/data-tip="(\d+)"/);
    if (!idMatch) continue;
    const id = idMatch[1];
    if (seen.has(id)) continue;

    const nameMatch =
      chunk.match(/class="name[^"]*"[^>]*>([^<]+)</) ||
      chunk.match(/<img[^>]+alt="([^"]+)"/);
    const title = nameMatch ? decodeHtmlEntities(nameMatch[1]) : '';
    if (!title) continue;

    const subMatch = chunk.match(/class="ep-status sub"[^>]*>\s*<span>\s*(\d+)/);
    const dubMatch = chunk.match(/class="ep-status dub"[^>]*>\s*<span>\s*(\d+)/);
    const hrefMatch = chunk.match(/href="https?:\/\/[^/]+\/watch\/([^"/]+)/);

    seen.add(id);
    results.push({
      id,
      title,
      subCount: subMatch ? parseInt(subMatch[1], 10) : null,
      dubCount: dubMatch ? parseInt(dubMatch[1], 10) : null,
      slug: hrefMatch?.[1],
    });
  }
  return results;
}

async function searchAnikoto(query, signal) {
  try {
    const res = await providerFetch(`${ANIKOTO_WEB_BASE}/filter?keyword=${encodeURIComponent(query)}`, {
      headers: { 'User-Agent': DEFAULT_UA, Referer: `${ANIKOTO_WEB_BASE}/` },
      timeoutMs: 5000,
      signal,
    });
    if (res.ok) {
      const parsed = parseAnikotoSearchHtml(await res.text());
      if (parsed.length > 0) return parsed;
    }
  } catch {}

  try {
    const res = await providerFetch(`${ANIKOTO_PUBLIC_API_BASE}/search?keyword=${encodeURIComponent(query)}`, {
      headers: { Accept: 'application/json', 'User-Agent': DEFAULT_UA },
      timeoutMs: 5000,
      signal,
    });
    if (!res.ok) return [];
    const json = await res.json();
    const list = json?.results?.data || [];
    return list
      .filter((item) => item?.animeId && item?.title)
      .map((item) => ({
        id: String(item.animeId),
        title: String(item.title),
        subCount: typeof item.sub === 'number' ? item.sub : null,
        dubCount: typeof item.dub === 'number' ? item.dub : null,
        slug: item.slug ? String(item.slug).replace(/\/ep-\d+$/, '') : undefined,
      }));
  } catch {
    return [];
  }
}

async function resolveEpisodeEmbedUrl(candidate, episodeNumber, audioKind, signal) {
  try {
    const res = await providerFetch(`${ANIKOTO_API_BASE}/series/${encodeURIComponent(candidate.id)}`, {
      headers: {
        Accept: 'application/json',
        'User-Agent': DEFAULT_UA,
        Referer: `${ANIKOTO_WEB_BASE}/`,
      },
      timeoutMs: 5500,
      signal,
    });
    if (res.ok) {
      const data = await res.json();
      const episodes = data?.ok && Array.isArray(data?.data?.episodes) ? data.data.episodes : [];
      const ep = episodes.find((item) => Number(item.number) === episodeNumber);
      const directEmbed = audioKind === 'dub' ? ep?.embed_url?.dub : ep?.embed_url?.sub;
      if (directEmbed) return directEmbed;
      if (ep?.episode_embed_id) {
        return `https://megaplay.buzz/stream/s-2/${ep.episode_embed_id}/${audioKind}`;
      }
    }
  } catch {}

  if (!candidate.slug) return null;
  try {
    const epsRes = await providerFetch(
      `${ANIKOTO_PUBLIC_API_BASE}/episodes/${encodeURIComponent(candidate.slug)}`,
      { headers: { Accept: 'application/json', 'User-Agent': DEFAULT_UA }, timeoutMs: 5000, signal }
    );
    if (!epsRes.ok) return null;
    const epsJson = await epsRes.json();
    const ep = epsJson?.results?.episodes?.find((item) => Number(item.episode_no) === episodeNumber);
    if (!ep?.server_ids) return null;

    const srvRes = await providerFetch(
      `${ANIKOTO_PUBLIC_API_BASE}/servers?ids=${encodeURIComponent(ep.server_ids)}`,
      { headers: { Accept: 'application/json', 'User-Agent': DEFAULT_UA }, timeoutMs: 5000, signal }
    );
    if (!srvRes.ok) return null;
    const srvJson = await srvRes.json();
    const matchingSrv = (srvJson?.results || []).find(
      (s) => (s.type || '').toLowerCase() === audioKind && Boolean(s.link_id)
    );
    if (!matchingSrv?.link_id) return null;

    const streamRes = await providerFetch(
      `${ANIKOTO_PUBLIC_API_BASE}/stream?id=${encodeURIComponent(matchingSrv.link_id)}`,
      { headers: { Accept: 'application/json', 'User-Agent': DEFAULT_UA }, timeoutMs: 5000, signal }
    );
    if (!streamRes.ok) return null;
    const streamJson = await streamRes.json();
    return streamJson?.results?.url || null;
  } catch {
    return null;
  }
}

function buildAnikotoQueries(context) {
  const raw = [
    context.titles?.english,
    context.titles?.romaji,
    context.titleEn,
    context.titleRo,
    context.title,
    ...(context.titles?.synonyms ?? []),
  ];
  const out = [];
  const seen = new Set();
  for (const item of raw) {
    const clean = typeof item === 'string' ? item.trim() : '';
    const key = clean.toLowerCase();
    if (clean && !seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
    if (out.length >= 2) break;
  }
  return out;
}

export async function resolve(context) {
  const epNum = parseInt(String(context.episodeNumber ?? '1'), 10) || 1;
  const audio = context.audioKind === 'dub' ? 'dub' : 'sub';
  const queries = buildAnikotoQueries(context);
  if (queries.length === 0) throw new Error('Title required for Anikoto');

  let bestCandidate = null;
  for (const q of queries) {
    const candidates = await searchAnikoto(q, context.signal);
    if (!candidates.length) continue;
    const matched = findBestMatch(candidates, context, {
      extractors: {
        getTitle: (c) => c.title,
        getEpCount: (c) => (audio === 'dub' ? c.dubCount : c.subCount) ?? c.subCount,
      },
    });
    if (matched.match) {
      bestCandidate = matched.match;
      break;
    }
  }

  if (!bestCandidate) throw new Error('No confident match on Anikoto');

  const embedUrl = await resolveEpisodeEmbedUrl(bestCandidate, epNum, audio, context.signal);
  if (!embedUrl) throw new Error(`Episode ${epNum} (${audio}) unavailable on Anikoto`);

  const embedFallback = {
    url: embedUrl,
    embedUrl,
    type: 'embed',
    isM3U8: false,
    headers: { Referer: `${ANIKOTO_WEB_BASE}/` },
    subtitleTracks: [],
    audioKind: audio,
    provider: 'anikoto-embed',
    tier: 2,
  };

  let hlsSource = null;
  const baseEmbed = embedUrl.split('?')[0];
  for (const variantUrl of [embedUrl, `${baseEmbed}?s=bcdn`]) {
    hlsSource = await extractMegaPlayFromEmbedUrl({
      embedUrl: variantUrl,
      referer: `${ANIKOTO_WEB_BASE}/`,
      audioKind: audio,
      providerName: name,
      providerTier: tier,
      signal: context.signal,
    }).catch(() => null);
    if (hlsSource) break;
  }

  return hlsSource ? [hlsSource, embedFallback] : [embedFallback];
}
