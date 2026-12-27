import {
  DEFAULT_UA,
  normalizeSubtitleTracksList,
  providerFetch,
} from './utils.mjs';
import { findBestMatch } from './match.mjs';

export const name = 'miruro';
export const tier = 1;

const MIRURO_BASE = 'https://miruro.cx';
const MIRURO_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const showIdCache = new Map();
const CACHE_TTL_MS = 60 * 60 * 1000;

function readCachedId(key) {
  if (!key) return null;
  const hit = showIdCache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.ts > CACHE_TTL_MS) {
    showIdCache.delete(key);
    return null;
  }
  return hit.id;
}

function writeCachedId(keys, id) {
  if (!id) return;
  const entry = { id, ts: Date.now() };
  for (const key of keys) {
    if (key) showIdCache.set(key, entry);
  }
}

/**
 * Extracts a balanced bracketed literal (e.g. `[...]` or `{...}`) starting at `startIdx`,
 * respecting double/single-quoted strings and backslash escapes. Zero eval / code execution.
 */
function extractBalanced(src, startIdx, openCh, closeCh) {
  if (startIdx < 0 || src[startIdx] !== openCh) return null;
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let i = startIdx; i < src.length; i++) {
    const ch = src[i];
    if (quote) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === openCh) {
      depth++;
    } else if (ch === closeCh) {
      depth--;
      if (depth === 0) return src.slice(startIdx, i + 1);
    }
  }
  return null;
}

/**
 * Strict recursive-descent parser for SvelteKit SSR JS object/array literals
 * (strings, numbers, booleans, null, undefined, arrays, objects, and hoisted ref lookup).
 */
function parseSvelteLiteral(input, hoisted = {}) {
  let i = 0;
  const len = input.length;

  const skipWs = () => {
    while (i < len && /\s/.test(input[i])) i++;
  };

  const parseString = (quote) => {
    i++; // opening quote
    let out = '';
    while (i < len) {
      const ch = input[i++];
      if (ch === '\\' && i < len) {
        const next = input[i++];
        if (next === 'n') out += '\n';
        else if (next === 'r') out += '\r';
        else if (next === 't') out += '\t';
        else if (next === 'u' && i + 4 <= len) {
          const code = parseInt(input.slice(i, i + 4), 16);
          if (!Number.isNaN(code)) {
            out += String.fromCharCode(code);
            i += 4;
          } else {
            out += next;
          }
        } else {
          out += next;
        }
      } else if (ch === quote) {
        return out;
      } else {
        out += ch;
      }
    }
    return out;
  };

  const parseIdent = () => {
    const start = i;
    while (i < len && /[A-Za-z0-9_$]/.test(input[i])) i++;
    return input.slice(start, i);
  };

  const parseNumber = () => {
    const start = i;
    if (input[i] === '-') i++;
    while (i < len && /[0-9]/.test(input[i])) i++;
    if (input[i] === '.') {
      i++;
      while (i < len && /[0-9]/.test(input[i])) i++;
    }
    if (input[i] === 'e' || input[i] === 'E') {
      i++;
      if (input[i] === '+' || input[i] === '-') i++;
      while (i < len && /[0-9]/.test(input[i])) i++;
    }
    const raw = input.slice(start, i);
    const num = Number(raw);
    return Number.isFinite(num) ? num : null;
  };

  const parseValue = () => {
    skipWs();
    if (i >= len) return undefined;
    const ch = input[i];
    if (ch === '"' || ch === "'") return parseString(ch);
    if (ch === '{') return parseObject();
    if (ch === '[') return parseArray();
    if (ch === '-' || (ch >= '0' && ch <= '9')) return parseNumber();
    if (/[A-Za-z_$]/.test(ch)) {
      const id = parseIdent();
      if (id === 'true') return true;
      if (id === 'false') return false;
      if (id === 'null') return null;
      if (id === 'undefined') return undefined;
      if (id === 'void') {
        skipWs();
        parseValue();
        return undefined;
      }
      if (Object.prototype.hasOwnProperty.call(hoisted, id)) {
        return hoisted[id];
      }
      return undefined;
    }
    // Skip unexpected single character safely
    i++;
    return undefined;
  };

  const parseArray = () => {
    const arr = [];
    i++; // [
    skipWs();
    while (i < len && input[i] !== ']') {
      arr.push(parseValue());
      skipWs();
      if (input[i] === ',') {
        i++;
        skipWs();
      } else {
        break;
      }
    }
    if (input[i] === ']') i++;
    return arr;
  };

  const parseObject = () => {
    const obj = {};
    i++; // {
    skipWs();
    while (i < len && input[i] !== '}') {
      let key;
      if (input[i] === '"' || input[i] === "'") {
        key = parseString(input[i]);
      } else {
        key = parseIdent();
      }
      skipWs();
      if (!key && input[i] !== ':') {
        i++;
        continue;
      }
      if (input[i] === ':') {
        i++;
        obj[key] = parseValue();
      }
      skipWs();
      if (input[i] === ',') {
        i++;
        skipWs();
      } else {
        break;
      }
    }
    if (input[i] === '}') i++;
    return obj;
  };

  return parseValue();
}

/**
 * Extracts hoisted SvelteKit array/object variables like:
 *   c[0]={language:"en",label:"English",file:"https://...",format:"vtt",default:true};
 *   a={intro:{start:...,end:...},outro:{...}};
 */
function parseHoistedVars(scriptText) {
  const hoisted = {};
  // Hoisted array element assignments: var[idx]={...}
  const elemRe = /\b([A-Za-z_$][A-Za-z0-9_$]*)\[(\d+)\]\s*=/g;
  let m;
  while ((m = elemRe.exec(scriptText)) !== null) {
    const varName = m[1];
    const idx = parseInt(m[2], 10);
    let valStart = elemRe.lastIndex;
    while (valStart < scriptText.length && /\s/.test(scriptText[valStart])) valStart++;
    const lit = extractBalanced(scriptText, valStart, '{', '}');
    if (!lit) continue;
    if (!Array.isArray(hoisted[varName])) hoisted[varName] = [];
    const parsed = parseSvelteLiteral(lit, hoisted);
    if (parsed && typeof parsed === 'object') {
      hoisted[varName][idx] = parsed;
    }
  }
  // Hoisted object assignments: var.prop=... or simple skipTimes
  const objPropRe = /\b([A-Za-z_$][A-Za-z0-9_$]*)\.(intro|outro)\s*=/g;
  while ((m = objPropRe.exec(scriptText)) !== null) {
    const varName = m[1];
    const prop = m[2];
    let valStart = objPropRe.lastIndex;
    while (valStart < scriptText.length && /\s/.test(scriptText[valStart])) valStart++;
    const lit = extractBalanced(scriptText, valStart, '{', '}');
    if (!lit) continue;
    if (!hoisted[varName] || typeof hoisted[varName] !== 'object') hoisted[varName] = {};
    hoisted[varName][prop] = parseSvelteLiteral(lit, hoisted);
  }
  return hoisted;
}

function getScriptContaining(html, marker) {
  const idx = html.indexOf(marker);
  if (idx === -1) return null;
  const start = html.lastIndexOf('<script', idx);
  const end = html.indexOf('</script>', idx);
  if (start === -1 || end === -1) return html;
  const openEnd = html.indexOf('>', start);
  return html.slice(openEnd !== -1 ? openEnd + 1 : start, end);
}

function normalizeSkipRange(skipTimes) {
  if (!skipTimes || typeof skipTimes !== 'object') return { intro: null, outro: null };
  const norm = (r) => {
    if (!r || typeof r !== 'object') return null;
    const start = Number(r.start ?? r.startTime ?? r.interval?.startTime);
    const end = Number(r.end ?? r.endTime ?? r.interval?.endTime);
    if (Number.isFinite(start) && Number.isFinite(end) && end > start) {
      return { start, end };
    }
    return null;
  };
  return {
    intro: norm(skipTimes.intro || skipTimes.op),
    outro: norm(skipTimes.outro || skipTimes.ed),
  };
}

function parseMiruroSearchItems(html) {
  const script = getScriptContaining(html, 'items:[');
  if (!script) return [];
  const markerIdx = script.indexOf('items:[');
  if (markerIdx === -1) return [];
  const arrLit = extractBalanced(script, markerIdx + 6, '[', ']');
  if (!arrLit) return [];
  const parsed = parseSvelteLiteral(arrLit);
  return Array.isArray(parsed) ? parsed : [];
}

export function parseMiruroEpisodeTracks(html, expectedEpNum) {
  const script = getScriptContaining(html, 'tracks:[');
  if (!script) return { tracks: [], matchedEpisode: null, returnedEpisodes: [] };
  const hoisted = parseHoistedVars(script);

  // Locate every `{episodeNumber: N, tracks: [...]}` entry so we never accept a clamped wrong episode
  const entries = [];
  const epRe = /\{episodeNumber\s*:\s*(\d+(?:\.\d+)?)\s*,\s*tracks\s*:\s*\[/g;
  let m;
  while ((m = epRe.exec(script)) !== null) {
    const objLit = extractBalanced(script, m.index, '{', '}');
    if (!objLit) continue;
    const parsed = parseSvelteLiteral(objLit, hoisted);
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.tracks)) {
      entries.push({
        episodeNumber: Number(parsed.episodeNumber),
        tracks: parsed.tracks,
      });
    }
  }

  if (entries.length > 0) {
    const returnedEpisodes = [...new Set(entries.map((e) => e.episodeNumber))];
    const exact = entries.find((e) => e.episodeNumber === Number(expectedEpNum));
    if (exact) {
      return { tracks: exact.tracks, matchedEpisode: exact.episodeNumber, returnedEpisodes };
    }
    return { tracks: [], matchedEpisode: null, returnedEpisodes };
  }

  // Fallback only if script has no episodeNumber wrapper at all
  const markerIdx = script.indexOf('tracks:[');
  if (markerIdx === -1) return { tracks: [], matchedEpisode: null, returnedEpisodes: [] };
  const arrLit = extractBalanced(script, markerIdx + 7, '[', ']');
  if (!arrLit) return { tracks: [], matchedEpisode: null, returnedEpisodes: [] };
  const parsed = parseSvelteLiteral(arrLit, hoisted);
  return { tracks: Array.isArray(parsed) ? parsed : [], matchedEpisode: null, returnedEpisodes: [] };
}

async function searchMiruroShowId(context) {
  const { anilistId, malId, titles, signal } = context;
  const alStr = anilistId ? String(anilistId) : '';
  const malStr = malId ? String(malId) : '';

  const cached = readCachedId(alStr ? `al:${alStr}` : null) || readCachedId(malStr ? `mal:${malStr}` : null);
  if (cached) return cached;

  const queries = [];
  if (titles?.english) queries.push(titles.english);
  if (titles?.romaji && titles.romaji !== titles.english) queries.push(titles.romaji);
  if (!queries.length) return null;

  for (const q of queries) {
    const titleKey = `q:${q.toLowerCase().trim()}`;
    const qCached = readCachedId(titleKey);
    if (qCached) return qCached;

    const searchUrl = `${MIRURO_BASE}/search?q=${encodeURIComponent(q)}`;
    const res = await providerFetch(searchUrl, {
      headers: { 'User-Agent': MIRURO_UA, Referer: `${MIRURO_BASE}/` },
      timeoutMs: 8000,
      signal,
    });
    if (!res.ok) continue;
    const html = await res.text();
    if (/Just a moment/i.test(html)) {
      throw new Error('Miruro blocked by Cloudflare challenge');
    }

    const items = parseMiruroSearchItems(html);
    if (!items.length) continue;

    // 1. Exact AniList ID match
    if (alStr) {
      const hit = items.find((it) => Array.isArray(it?.external_ids?.anilist) && it.external_ids.anilist.map(String).includes(alStr));
      if (hit?.id) {
        writeCachedId([`al:${alStr}`, malStr ? `mal:${malStr}` : null, titleKey], hit.id);
        return hit.id;
      }
    }
    // 2. Exact MAL ID match
    if (malStr) {
      const hit = items.find((it) => Array.isArray(it?.external_ids?.mal) && it.external_ids.mal.map(String).includes(malStr));
      if (hit?.id) {
        writeCachedId([alStr ? `al:${alStr}` : null, `mal:${malStr}`, titleKey], hit.id);
        return hit.id;
      }
    }
    // 3. Fuzzy title match fallback
    const candidates = items
      .filter((it) => it?.id)
      .map((it) => ({
        id: it.id,
        title: it.title?.english || it.title?.romaji || '',
        romaji: it.title?.romaji || '',
        english: it.title?.english || '',
      }));
    const best = findBestMatch(candidates, q);
    if (best?.id) {
      writeCachedId([alStr ? `al:${alStr}` : null, malStr ? `mal:${malStr}` : null, titleKey], best.id);
      return best.id;
    }
  }

  return null;
}

export async function resolve(context) {
  const { episodeNumber = 1, audioKind = 'sub', signal } = context || {};
  const epNum = parseInt(String(episodeNumber), 10);
  if (!Number.isInteger(epNum) || epNum <= 0) {
    throw new Error('Valid episode number required for Miruro');
  }

  const showId = await searchMiruroShowId(context);
  if (!showId) {
    throw new Error('Could not find matching show on Miruro');
  }

  const watchUrl = `${MIRURO_BASE}/watch/${encodeURIComponent(showId)}/x?ep=${epNum}`;
  const res = await providerFetch(watchUrl, {
    headers: { 'User-Agent': MIRURO_UA, Referer: `${MIRURO_BASE}/` },
    timeoutMs: 8000,
    signal,
  });
  if (!res.ok) throw new Error(`Miruro watch HTTP ${res.status}`);

  const html = await res.text();
  if (/Just a moment/i.test(html)) {
    throw new Error('Miruro blocked by Cloudflare challenge');
  }

  const { tracks, matchedEpisode, returnedEpisodes } = parseMiruroEpisodeTracks(html, epNum);
  if (!tracks.length) {
    if (returnedEpisodes.length > 0 && matchedEpisode === null) {
      throw new Error(`Episode ${epNum} unavailable on Miruro (returned episode ${returnedEpisodes.join(', ')})`);
    }
    throw new Error('Miruro tracks payload not found');
  }

  const wantedKinds = audioKind === 'dub' ? ['dub'] : ['ssub', 'sub'];
  const candidates = [];

  for (const kind of wantedKinds) {
    const track = tracks.find((t) => t?.track === kind);
    if (!track || !Array.isArray(track.providers)) continue;

    for (const prov of track.providers) {
      const { intro, outro } = normalizeSkipRange(prov?.skipTimes);
      const rawSubs = Array.isArray(prov?.subtitles)
        ? prov.subtitles
            .filter((s) => s && typeof s === 'object' && s.file)
            .map((s) => ({
              src: s.file,
              url: s.file,
              label: s.label || s.language || 'Subtitle',
              language: s.language || '',
              default: Boolean(s.default),
            }))
        : [];
      const subtitleTracks = normalizeSubtitleTracksList(rawSubs);

      if (!Array.isArray(prov?.servers)) continue;
      for (const srv of prov.servers) {
        const hdrs = srv?.headers && typeof srv.headers === 'object' ? srv.headers : {};
        const referer = hdrs.Referer || hdrs.referer || `${MIRURO_BASE}/`;
        const origin = hdrs.Origin || hdrs.origin || '';
        const reqHeaders = {
          'User-Agent': DEFAULT_UA,
          Referer: referer,
          ...(origin ? { Origin: origin } : {}),
        };

        if (!Array.isArray(srv?.streams)) continue;
        for (const stream of srv.streams) {
          if (!stream?.url || typeof stream.url !== 'string') continue;
          const isHls = stream.format === 'hls' || /\.m3u8(\?|$)/i.test(stream.url);
          candidates.push({
            url: stream.url,
            type: isHls ? 'hls' : 'mp4',
            isM3U8: isHls,
            headers: reqHeaders,
            referer,
            subtitleTracks,
            intro,
            outro,
            quality: stream.quality || (isHls ? 'Auto (HLS)' : 'MP4'),
            audioKind: audioKind === 'dub' ? 'dub' : 'sub',
            provider: name,
            server: srv.server || prov.provider || 'miruro',
            tier,
          });
        }
      }
    }

    if (candidates.length > 0) break;
  }

  // Sort by HLS first then subtitle richness, and keep at most 2 distinct servers so one aggregator never floods switches
  candidates.sort((a, b) => {
    const hlsDiff = (b.isM3U8 ? 1 : 0) - (a.isM3U8 ? 1 : 0);
    if (hlsDiff !== 0) return hlsDiff;
    return (b.subtitleTracks?.length || 0) - (a.subtitleTracks?.length || 0);
  });

  const seenServers = new Set();
  const capped = [];
  for (const c of candidates) {
    const srvKey = String(c.server || c.url);
    if (seenServers.has(srvKey)) continue;
    seenServers.add(srvKey);
    capped.push(c);
    if (capped.length >= 2) break;
  }

  return capped;
}
