import type { AnimeInfo, AnimeSummary } from '../types.js';

const defaultPort = process.env.NY_PORT || '43201';
export const API_BASE = process.env.NYCLI_API_BASE || `http://127.0.0.1:${defaultPort}`;

export async function getJson(apiPath: string): Promise<any> {
  const res = await fetch(`${API_BASE}${apiPath}`, {
    signal: AbortSignal.timeout(25000),
  });
  const text = await res.text();
  let body: any;
  try {
    body = JSON.parse(text);
  } catch {
    const snippet = text.slice(0, 120).replace(/\s+/g, ' ').trim();
    throw new Error(`Non-JSON response (HTTP ${res.status}): ${snippet || '(empty response)'}`);
  }
  if (!res.ok || body?.success === false) {
    const err: any = new Error(body?.error || body?.message || `HTTP ${res.status}`);
    err.attempts = body?.data?.attempts || body?.attempts || [];
    throw err;
  }
  return body?.data !== undefined ? body.data : body;
}

export async function fetchHomeFeed(): Promise<{
  trending: AnimeSummary[];
  popular: AnimeSummary[];
  spotlight: AnimeSummary[];
}> {
  try {
    const data = await getJson('/api/aniwatch?action=home');
    return {
      trending: data?.trendingAnimes || data?.trending || [],
      popular: data?.mostPopularAnimes || data?.popular || [],
      spotlight: data?.spotlightAnimes || data?.spotlight || [],
    };
  } catch {
    try {
      const b = await getJson('/api/aniwatch?action=browse&category=trending&page=1');
      return { trending: b?.animes || [], popular: [], spotlight: [] };
    } catch {
      return { trending: [], popular: [], spotlight: [] };
    }
  }
}

export async function fetchAnimeInfo(id: string): Promise<AnimeInfo> {
  return await getJson(`/api/aniwatch?action=info&id=${encodeURIComponent(id)}`);
}

export async function searchAnime(query: string, page = 1): Promise<AnimeSummary[]> {
  const data = await getJson(`/api/aniwatch?action=search&q=${encodeURIComponent(query)}&page=${page}`);
  return data?.animes || (Array.isArray(data) ? data : []);
}

const imageUrlCache = new Map<string, string>();

export async function getAnimeImageUrl(title: string): Promise<string | null> {
  const cacheKey = title.toLowerCase().trim();
  if (!cacheKey) return null;
  if (imageUrlCache.has(cacheKey)) {
    return imageUrlCache.get(cacheKey) || null;
  }

  // Try backend search first so DoH/Kitsu/Jikan/AniList poster resolution works cleanly
  try {
    const backendResults = await searchAnime(title, 1);
    const hit = backendResults.find((a) => Boolean(a?.poster || a?.artwork));
    const poster = hit?.poster || hit?.artwork;
    if (poster) {
      imageUrlCache.set(cacheKey, poster);
      return poster;
    }
  } catch {}

  try {
    const searchQuery = encodeURIComponent(title.split(' ').slice(0, 3).join(' '));
    const response = await fetch(
      `https://api.jikan.moe/v4/anime?q=${searchQuery}&order_by=members&sort=desc&limit=1&sfw=true`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (response.ok) {
      const data = await response.json();
      const anime = data?.data?.[0];
      const imageUrl = anime?.images?.jpg?.large_image_url || anime?.images?.jpg?.image_url;
      if (imageUrl) {
        imageUrlCache.set(cacheKey, imageUrl);
        return imageUrl;
      }
    }
  } catch {}
  return null;
}
