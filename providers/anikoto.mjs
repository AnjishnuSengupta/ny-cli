import { findBestMatch } from './match.mjs';
import { extractMegaPlayFromEmbedUrl } from './megaplay.mjs';
import { DEFAULT_UA, providerFetch } from './utils.mjs';

export const name = 'anikoto';
export const tier = 1;

const ANIKOTO_WEB_BASE = 'https://anikoto.tv';
const ANIKOTO_ALT_WEB_BASE = 'https://anikototv.bz';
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

async function fetchWebAnikotoSearch(query, signal) {
  for (const base of [ANIKOTO_WEB_BASE, ANIKOTO_ALT_WEB_BASE]) {
    try {
      const res = await providerFetch(`${base}/filter?keyword=${encodeURIComponent(query)}`, {
        headers: {
          'User-Agent': DEFAULT_UA,
          Referer: `${base}/`,
        },
        timeoutMs: 3200,
        signal,
      });
      if (!res.ok) continue;
      const parsed = parseAnikotoSearchHtml(await res.text());
      if (parsed.length > 0) return parsed;
    } catch {
      // Try alternate base
    }
  }
  return [];
}

async function fetchPublicAnikotoSearch(query, signal) {
  const res = await providerFetch(`${ANIKOTO_PUBLIC_API_BASE}/search?keyword=${encodeURIComponent(query)}`, {
    headers: { Accept: 'application/json', 'User-Agent': DEFAULT_UA },
    timeoutMs: 4200,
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
}

async function searchAnikoto(query, signal) {
  // Query the fast JSON mirror in parallel with web HTML so Cloudflare/WAF timeouts never stall resolution
  const [apiRes, webRes] = await Promise.allSettled([
    fetchPublicAnikotoSearch(query, signal),
    fetchWebAnikotoSearch(query, signal),
  ]);
  if (apiRes.status === 'fulfilled' && apiRes.value.length > 0) return apiRes.value;
  if (webRes.status === 'fulfilled' && webRes.value.length > 0) return webRes.value;
  return [];
}

async function resolveAnikotoTvSlots(candidate, episodeNumber, audioKind, signal) {
  const watchRef = candidate.slug
    ? `${ANIKOTO_WEB_BASE}/watch/${candidate.slug}/ep-${episodeNumber}`
    : `${ANIKOTO_WEB_BASE}/`;
  try {
    const epListRes = await providerFetch(
      `${ANIKOTO_WEB_BASE}/ajax/episode/list/${encodeURIComponent(candidate.id)}`,
      {
        headers: {
          'User-Agent': DEFAULT_UA,
          Accept: 'application/json',
          Referer: watchRef,
          'X-Requested-With': 'XMLHttpRequest',
        },
        timeoutMs: 4000,
        signal,
      }
    );
    if (!epListRes.ok) return [];
    const epJson = await epListRes.json();
    const html = epJson?.result || '';
    if (!html) return [];

    const epRegex = /<a\b([^>]*\bdata-ids="([^"]+)"[^>]*)>/gi;
    let dataIds = '';
    let match;
    while ((match = epRegex.exec(html)) !== null) {
      const attrs = match[1];
      const numMatch = attrs.match(/\bdata-num="(\d+)"/);
      if (numMatch && parseInt(numMatch[1], 10) === episodeNumber) {
        dataIds = match[2];
        break;
      }
    }
    if (!dataIds) return [];

    const srvListRes = await providerFetch(
      `${ANIKOTO_WEB_BASE}/ajax/server/list?servers=${encodeURIComponent(dataIds)}`,
      {
        headers: {
          'User-Agent': DEFAULT_UA,
          Accept: 'application/json',
          Referer: watchRef,
          'X-Requested-With': 'XMLHttpRequest',
        },
        timeoutMs: 4000,
        signal,
      }
    );
    if (!srvListRes.ok) return [];
    const srvListJson = await srvListRes.json();
    const srvHtml = srvListJson?.result || '';
    if (!srvHtml) return [];

    // Split sub/dub blocks cleanly when data-type sections exist; otherwise infer duplicate svId as dub
    const allItems = [];
    const sectionRe = /<div\b[^>]*class="[^"]*servers?[^"]*"[^>]*data-type="(sub|dub)"[^>]*>([\s\S]*?)<\/div>/gi;
    let secMatch;
    while ((secMatch = sectionRe.exec(srvHtml)) !== null) {
      const secType = secMatch[1].toLowerCase();
      const liRe = /<li\b([^>]*)>/gi;
      let li;
      while ((li = liRe.exec(secMatch[2])) !== null) {
        const lid = li[1].match(/data-link-id="([^"]+)"/)?.[1];
        const svId = li[1].match(/data-sv-id="([^"]+)"/)?.[1] || '';
        if (lid) allItems.push({ linkId: lid, svId, type: secType });
      }
    }

    if (allItems.length === 0) {
      const liRe = /<li\b([^>]*)>/gi;
      const raw = [];
      let li;
      while ((li = liRe.exec(srvHtml)) !== null) {
        const lid = li[1].match(/data-link-id="([^"]+)"/)?.[1];
        const svId = li[1].match(/data-sv-id="([^"]+)"/)?.[1] || '';
        if (lid) raw.push({ linkId: lid, svId });
      }
      const seenSv = new Set();
      for (const item of raw) {
        const isSecond = seenSv.has(item.svId);
        seenSv.add(item.svId);
        allItems.push({ ...item, type: isSecond ? 'dub' : 'sub' });
      }
    }

    const targets = allItems.filter((item) => item.type === audioKind);
    const settled = await Promise.allSettled(
      targets.map(async (item) => {
        const r = await providerFetch(
          `${ANIKOTO_WEB_BASE}/ajax/server?get=${encodeURIComponent(item.linkId)}`,
          {
            headers: {
              'User-Agent': DEFAULT_UA,
              Accept: 'application/json',
              Referer: watchRef,
              'X-Requested-With': 'XMLHttpRequest',
            },
            timeoutMs: 3500,
            signal,
          }
        );
        if (!r.ok) return null;
        const j = await r.json();
        const url = j?.result?.url;
        if (!url || !/^https?:\/\//i.test(url)) return null;
        return {
          url,
          svId: item.svId,
          skipData: j?.result?.skip_data ?? null,
        };
      })
    );

    const out = [];
    const seenUrls = new Set();
    for (const s of settled) {
      if (s.status === 'fulfilled' && s.value && !seenUrls.has(s.value.url)) {
        seenUrls.add(s.value.url);
        out.push(s.value);
      }
    }
    return out;
  } catch {
    return [];
  }
}

async function resolveEpisodeEmbedUrl(candidate, episodeNumber, audioKind, signal) {
  // Primary: anikoto.tv AJAX chain exposes all 4 slots (Vidstream-2, HD-2/bcdn, Vidstream-1, VidTube) + skip_data
  const ajaxSlots = await resolveAnikotoTvSlots(candidate, episodeNumber, audioKind, signal);
  if (ajaxSlots.length > 0) return ajaxSlots;

  const fallbackSlots = [];
  try {
    const res = await providerFetch(`${ANIKOTO_API_BASE}/series/${encodeURIComponent(candidate.id)}`, {
      headers: {
        Accept: 'application/json',
        'User-Agent': DEFAULT_UA,
        Referer: `${ANIKOTO_WEB_BASE}/`,
      },
      timeoutMs: 4500,
      signal,
    });
    if (res.ok) {
      const data = await res.json();
      const episodes = data?.ok && Array.isArray(data?.data?.episodes) ? data.data.episodes : [];
      const ep = episodes.find((item) => Number(item.number) === episodeNumber);
      const directEmbed = audioKind === 'dub' ? ep?.embed_url?.dub : ep?.embed_url?.sub;
      if (directEmbed) {
        fallbackSlots.push({ url: directEmbed, svId: 'e54' });
        const base = directEmbed.split('?')[0];
        if (!directEmbed.includes('s=bcdn')) {
          fallbackSlots.push({ url: `${base}?s=bcdn`, svId: '323' });
        }
      } else if (ep?.episode_embed_id) {
        fallbackSlots.push(
          { url: `https://megaplay.buzz/stream/s-2/${ep.episode_embed_id}/${audioKind}`, svId: 'e54' },
          { url: `https://vidtube.site/stream/s-2/${ep.episode_embed_id}/${audioKind}`, svId: '8e4' }
        );
      }
      if (fallbackSlots.length > 0) return fallbackSlots;
    }
  } catch {
    // Fall back to public Anikoto episodes + servers chain when slug is known
  }

  if (!candidate.slug) return [];
  try {
    const epsRes = await providerFetch(
      `${ANIKOTO_PUBLIC_API_BASE}/episodes/${encodeURIComponent(candidate.slug)}`,
      { headers: { Accept: 'application/json', 'User-Agent': DEFAULT_UA }, timeoutMs: 4000, signal }
    );
    if (!epsRes.ok) return [];
    const epsJson = await epsRes.json();
    const ep = epsJson?.results?.episodes?.find((item) => Number(item.episode_no) === episodeNumber);
    if (!ep?.server_ids) return [];

    const srvRes = await providerFetch(
      `${ANIKOTO_PUBLIC_API_BASE}/servers?ids=${encodeURIComponent(ep.server_ids)}`,
      { headers: { Accept: 'application/json', 'User-Agent': DEFAULT_UA }, timeoutMs: 4000, signal }
    );
    if (!srvRes.ok) return [];
    const srvJson = await srvRes.json();
    const matching = (srvJson?.results || []).filter(
      (s) => (s.type || '').toLowerCase() === audioKind && Boolean(s.link_id)
    );
    const settled = await Promise.allSettled(
      matching.slice(0, 4).map(async (srv) => {
        const streamRes = await providerFetch(
          `${ANIKOTO_PUBLIC_API_BASE}/stream?id=${encodeURIComponent(srv.link_id)}`,
          { headers: { Accept: 'application/json', 'User-Agent': DEFAULT_UA }, timeoutMs: 3500, signal }
        );
        if (!streamRes.ok) return null;
        const streamJson = await streamRes.json();
        const url = streamJson?.results?.url;
        return url ? { url, svId: srv.sv_id || '' } : null;
      })
    );
    for (const s of settled) {
      if (s.status === 'fulfilled' && s.value) fallbackSlots.push(s.value);
    }
    return fallbackSlots;
  } catch {
    return [];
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
  const pushUnique = (val) => {
    const clean = val.trim();
    const key = clean.toLowerCase();
    if (clean.length >= 3 && !seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  };
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const clean = item.trim();
    if (!clean) continue;
    pushUnique(clean);
    // Add short prefix before subtitle punctuation or long light-novel tails
    const stripped = clean.split(/[:\-–—~]/)[0]?.trim();
    if (stripped && stripped.length >= 6) pushUnique(stripped);
    const words = clean.split(/\s+/);
    if (words.length > 5) pushUnique(words.slice(0, 4).join(' '));
    if (out.length >= 4) break;
  }
  return out.slice(0, 4);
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

  const slots = await resolveEpisodeEmbedUrl(bestCandidate, epNum, audio, context.signal);
  if (slots.length === 0) throw new Error(`Episode ${epNum} (${audio}) unavailable on Anikoto`);

  // Extract direct ad-free HLS in parallel across VidTube + bcdn + primary MegaPlay slots
  const extractedSettled = await Promise.allSettled(
    slots.map(async (slot) => {
      const isVidTube = slot.url.includes('vidtube.site');
      return extractMegaPlayFromEmbedUrl({
        embedUrl: slot.url,
        referer: `${ANIKOTO_WEB_BASE}/`,
        audioKind: audio,
        providerName: isVidTube ? 'vidtube' : slot.url.includes('s=bcdn') ? 'anikoto-bcdn' : name,
        providerTier: tier,
        signal: context.signal,
        timeoutMs: 4200,
        skipData: slot.skipData ?? null,
      });
    })
  );

  const hlsSources = [];
  const seenUrls = new Set();
  for (const res of extractedSettled) {
    if (res.status === 'fulfilled' && res.value?.url && !seenUrls.has(res.value.url)) {
      seenUrls.add(res.value.url);
      hlsSources.push(res.value);
    }
  }

  // Only fall back to iframe embed when zero direct HLS streams could be extracted
  if (hlsSources.length > 0) return hlsSources;

  const primaryEmbed = slots[0].url;
  return [
    {
      url: primaryEmbed,
      embedUrl: primaryEmbed,
      type: 'embed',
      isM3U8: false,
      headers: { Referer: `${ANIKOTO_WEB_BASE}/` },
      subtitleTracks: [],
      audioKind: audio,
      provider: 'anikoto-embed',
      tier: 2,
    },
  ];
}
