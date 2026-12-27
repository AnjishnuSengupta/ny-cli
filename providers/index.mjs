import * as zokoanime from './zokoanime.mjs';
import * as miruro from './miruro.mjs';
import * as justanime from './justanime.mjs';
import * as megaplay from './megaplay.mjs';
import * as anikoto from './anikoto.mjs';
import * as shiro from './shiro.mjs';
import * as shonen from './shonen.mjs';
import * as hianime from './hianime.mjs';
import * as kickassanime from './kickassanime.mjs';
import * as animeheaven from './animeheaven.mjs';
import * as vidsrc from './vidsrc.mjs';
import { loadConfig } from '../config.mjs';

const FAST_TIER1_NAMES = new Set([
  'zokoanime',
  'miruro',
  'anikoto',
  'kickassanime',
  'shiro',
  'megaplay',
  'justanime',
  'shonen',
]);

export const providers = [
  zokoanime,
  miruro,
  anikoto,
  kickassanime,
  shiro,
  megaplay,
  justanime,
  shonen,
  hianime,
  animeheaven,
  vidsrc,
];

const PROVIDER_BONUSES = {
  zokoanime: 20,
  anikoto: 20,
  'anikoto-bcdn': 19,
  vidtube: 19,
  megaplay: 19,
  kickassanime: 19,
  shiro: 18,
  justanime: 17,
  miruro: 17,
  hianime: 16,
  shonen: 14,
  animeheaven: 10,
  'anikoto-embed': 8,
  vidsrc: 2,
};

function getCandidateScore(c) {
  let score = c.tier === 1 ? 100 : 10;
  if (c.type === 'hls' || c.isM3U8) score += 50;
  else if (c.type === 'mp4') score += 30;
  else score += 5;

  if (Array.isArray(c.subtitleTracks) && c.subtitleTracks.length > 0) score += 15;
  score += PROVIDER_BONUSES[c.provider] ?? 0;
  return score;
}

export function dedupeAndSortCandidates(list) {
  const scored = [...list].sort((a, b) => getCandidateScore(b) - getCandidateScore(a));
  const seenUrls = new Set();
  const deduped = [];
  for (const item of scored) {
    if (!item?.url) continue;
    let key = item.url;
    try {
      const parsed = new URL(item.url);
      key = `${parsed.origin}${parsed.pathname}`;
    } catch {
      // Keep raw url
    }
    if (seenUrls.has(key)) continue;
    seenUrls.add(key);
    deduped.push(item);
  }

  // Interleave round-robin by distinct provider so switching always visits a different provider first
  const byProvider = new Map();
  for (const item of deduped) {
    const prov = String(item.provider || 'unknown');
    if (!byProvider.has(prov)) byProvider.set(prov, []);
    byProvider.get(prov).push(item);
  }
  const queues = [...byProvider.values()];
  const interleaved = [];
  let added = true;
  while (added) {
    added = false;
    for (const q of queues) {
      if (q.length > 0) {
        interleaved.push(q.shift());
        added = true;
      }
    }
  }
  return interleaved;
}

/**
 * Runs a group of providers concurrently with an AbortController.
 * When the first provider succeeds, a 1.5s grace period collects any other
 * fast providers, then aborts stragglers.
 */
async function resolveTierGroup(tierProviders, context, attempts) {
  if (!tierProviders.length) return [];
  const controller = new AbortController();
  const parentSignal = context.signal;
  if (parentSignal) {
    if (parentSignal.aborted) {
      controller.abort();
    } else {
      parentSignal.addEventListener('abort', () => controller.abort(), { once: true });
    }
  }

  const collected = [];
  let firstResolved = false;
  let graceTimer = null;

  const promises = tierProviders.map(async (p) => {
    const start = Date.now();
    try {
      const results = await p.resolve({
        ...context,
        signal: controller.signal,
      });
      const timeMs = Date.now() - start;

      if (Array.isArray(results) && results.length > 0) {
        attempts.push({ provider: p.name, tier: p.tier, success: true, count: results.length, timeMs });
        collected.push(...results);

        if (!firstResolved) {
          firstResolved = true;
          graceTimer = setTimeout(() => {
            controller.abort();
          }, 2200);
        }
      } else {
        attempts.push({ provider: p.name, tier: p.tier, success: false, timeMs, error: 'no candidates returned' });
      }
    } catch (err) {
      const timeMs = Date.now() - start;
      const isAborted = controller.signal.aborted || err.name === 'AbortError' || err.message?.includes('aborted');
      attempts.push({
        provider: p.name,
        tier: p.tier,
        success: false,
        timeMs,
        error: isAborted ? 'cancelled after fast match' : (err.message || String(err)),
      });
    }
  });

  await Promise.allSettled(promises);
  if (graceTimer) clearTimeout(graceTimer);

  return dedupeAndSortCandidates(collected);
}

/**
 * Multi-tier stream orchestrator modeled on nyanimev2:
 * 1. Fast Tier 1 JSON/XOR/SSR APIs (zokoanime, miruro, justanime, megaplay, anikoto, shiro, shonen)
 * 2. HTML/scraper Tier 1 fallbacks (hianime, kickassanime, animeheaven) — if Stage 1 yields 0
 * 3. Tier 2 web embeds (vidsrc) — if Stage 1 & 2 yield 0
 */
export async function resolve(context) {
  const attempts = [];
  const cfg = context?.config || loadConfig();
  const providerFlags = cfg?.providers || {};

  const isEnabled = (p) => providerFlags[p.name] !== false;
  const recordDisabled = (list) => {
    for (const p of list) {
      attempts.push({
        provider: p.name,
        tier: p.tier,
        success: false,
        timeMs: 0,
        error: 'disabled in config',
      });
    }
  };

  const fastTier1 = providers.filter((p) => p.tier === 1 && FAST_TIER1_NAMES.has(p.name));
  const scraperTier1 = providers.filter((p) => p.tier === 1 && !FAST_TIER1_NAMES.has(p.name));
  const tier2 = providers.filter((p) => p.tier === 2);

  recordDisabled(fastTier1.filter((p) => !isEnabled(p)));
  const fastCandidates = await resolveTierGroup(fastTier1.filter(isEnabled), context, attempts);
  const directFast = fastCandidates.filter((c) => c.type !== 'embed');
  if (directFast.length > 0) {
    return { candidates: fastCandidates, attempts };
  }

  recordDisabled(scraperTier1.filter((p) => !isEnabled(p)));
  const scraperCandidates = await resolveTierGroup(scraperTier1.filter(isEnabled), context, attempts);
  const combinedTier1 = dedupeAndSortCandidates([...fastCandidates, ...scraperCandidates]);
  if (combinedTier1.length > 0) {
    return { candidates: combinedTier1, attempts };
  }

  recordDisabled(tier2.filter((p) => !isEnabled(p)));
  const tier2Candidates = await resolveTierGroup(tier2.filter(isEnabled), context, attempts);
  return { candidates: tier2Candidates, attempts };
}

export async function resolveStream(title, epNo, mode = 'sub', malId = null) {
  const context = {
    malId,
    titles: {
      english: title,
      romaji: title,
    },
    episodeNumber: Number(epNo) || 1,
    audioKind: mode === 'dub' ? 'dub' : 'sub',
  };

  const { candidates, attempts } = await resolve(context);
  if (!candidates || candidates.length === 0) {
    const err = new Error('No playable sources available');
    err.attempts = attempts;
    throw err;
  }

  return candidates[0];
}
