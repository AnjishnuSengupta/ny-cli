import fs from 'node:fs';
import crypto from 'node:crypto';
import http from 'node:http';
import { spawn } from 'node:child_process';
import {
  authFile,
  historyFile,
  progressFile,
  ensureDirs,
  ensureSecureFiles,
} from '../../paths.mjs';

/**
 * Decode public Firebase client configuration (mirrors firebase-config.ts).
 */
export function getFirebaseClientConfig() {
  return {
    apiKey: Buffer.from('QUl6YVN5QWZ3T19jLV9CYmtpSTBOY2lwVHZHSXlhX1IxRVl5eVRJ', 'base64').toString('utf8'),
    authDomain: Buffer.from('bnlhbmltZS10ZWNoLmZpcmViYXNlYXBwLmNvbQ==', 'base64').toString('utf8'),
    projectId: Buffer.from('bnlhbmltZS10ZWNo', 'base64').toString('utf8'),
    storageBucket: Buffer.from('bnlhbmltZS10ZWNoLmZpcmViYXNlc3RvcmFnZS5hcHA=', 'base64').toString('utf8'),
    messagingSenderId: Buffer.from('Njc3NDA3MTg0OTU1', 'base64').toString('utf8'),
    appId: Buffer.from('MTo2Nzc0MDcxODQ5NTU6d2ViOmIzY2M1MDk1ZTgzOGM5MDE3ZTI0MWU=', 'base64').toString('utf8'),
  };
}

/**
 * Ordered list of NyAnime API base URLs (website + mirror + legacy backend).
 */
export function getNyanimeApiBases() {
  const envBase = process.env.NYANIME_API_URL ? String(process.env.NYANIME_API_URL).replace(/\/+$/, '') : '';
  return [...new Set([
    envBase,
    'https://www.nyanime.qd.je',
    'https://nyanime-5nwv.onrender.com',
  ].filter(Boolean))];
}

// ── File-backed auth & history helpers ───────────────────────────────────────

export function readAuthState(filePath = authFile) {
  try {
    if (!fs.existsSync(filePath)) return { username: '', uid: '', idToken: '', refreshToken: '' };
    const lines = fs.readFileSync(filePath, 'utf8').trim().split('\n');
    return {
      username: lines[0] || '',
      uid: lines[1] || '',
      idToken: lines[2] || '',
      refreshToken: lines[3] || '',
    };
  } catch {
    return { username: '', uid: '', idToken: '', refreshToken: '' };
  }
}

export function writeAuthState(username, uid, idToken = '', refreshToken = '', filePath = authFile) {
  ensureDirs();
  const content = `${username || 'User'}\n${uid || ''}\n${idToken || ''}\n${refreshToken || ''}\n`;
  fs.writeFileSync(filePath, content, { mode: 0o600 });
  ensureSecureFiles();
}

export function readHistoryFile(filePath = historyFile) {
  try {
    if (!fs.existsSync(filePath)) return [];
    const content = fs.readFileSync(filePath, 'utf8');
    return content
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const parts = line.split('|');
        return {
          id: parts[0],
          title: parts[1],
          episode: parseInt(parts[2], 10) || 1,
          timestamp: parseInt(parts[3], 10) || Date.now(),
          category: parts[4] === 'dub' ? 'dub' : 'sub',
          watchTime: parseFloat(parts[5]) || 0,
          duration: parseFloat(parts[6]) || 0,
          totalEpisodes: parseInt(parts[7], 10) || 0,
        };
      })
      .filter((h) => h.id && h.title && h.id !== 'undefined' && h.title !== 'undefined');
  } catch {
    return [];
  }
}

export function writeHistoryFile(entries, filePath = historyFile) {
  ensureDirs();
  const content = entries
    .slice(0, 50)
    .map((h) => `${h.id}|${h.title}|${h.episode}|${h.timestamp}|${h.category}|${h.watchTime || 0}|${h.duration || 0}|${h.totalEpisodes || 0}`)
    .join('\n');
  fs.writeFileSync(filePath, content, { mode: 0o600 });
  try { fs.chmodSync(filePath, 0o600); } catch {}
}

export function upsertLocalHistoryFile(entry, filePath = historyFile) {
  if (!entry?.id || !entry?.title) return [];
  const existing = readHistoryFile(filePath);
  const { merged } = reconcileHistoryLists(existing, [entry]);
  writeHistoryFile(merged, filePath);
  return merged;
}

export function syncProgressFileFromHistory(entries, filePath = progressFile) {
  try {
    ensureDirs();
    let progress = {};
    if (fs.existsSync(filePath)) {
      progress = JSON.parse(fs.readFileSync(filePath, 'utf8')) || {};
    }
    let dirty = false;
    for (const h of entries) {
      if (h.watchTime > 0 && h.duration > 0) {
        const key = `${h.id}:${h.episode}`;
        const prev = progress[key];
        if (!prev || (h.timestamp || 0) >= (prev.updated || 0)) {
          progress[key] = {
            watchTime: h.watchTime,
            duration: h.duration,
            updated: h.timestamp || Date.now(),
          };
          dirty = true;
        }
      }
    }
    if (dirty) {
      fs.writeFileSync(filePath, JSON.stringify(progress, null, 2), { mode: 0o600 });
      try { fs.chmodSync(filePath, 0o600); } catch {}
    }
  } catch {}
}

// ── ID parsing, Firestore serialization, and entry normalization ─────────────

export function extractIdsFromEntry(entry) {
  const rawId = String(entry?.id || entry?.animeSlug || '').trim();
  const anilistMatch = rawId.match(/^anilist::(\d+)$/i);
  const malMatch = rawId.match(/^mal::(\d+)$/i);
  const plainNum = /^\d+$/.test(rawId) ? parseInt(rawId, 10) : 0;

  let anilistId = Number(entry?.anilistId) || (anilistMatch ? parseInt(anilistMatch[1], 10) : 0);
  const malId = Number(entry?.malId) || (malMatch ? parseInt(malMatch[1], 10) : 0);
  if (!anilistId && plainNum > 0) {
    anilistId = plainNum;
  }

  return { rawId, anilistId, malId };
}

export function normalizeTitleKey(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

export function buildHistoryMatchKeys(entry) {
  const keys = [];
  const { rawId, anilistId, malId } = extractIdsFromEntry(entry);
  if (rawId) keys.push(`id:${rawId.toLowerCase()}`);
  if (anilistId > 0) {
    keys.push(`anilist:${anilistId}`);
    keys.push(`num:${anilistId}`);
  }
  if (malId > 0) {
    keys.push(`mal:${malId}`);
    keys.push(`num:${malId}`);
  }
  const titleKey = normalizeTitleKey(entry?.title);
  if (titleKey.length >= 4) {
    keys.push(`title:${titleKey}`);
  }
  return [...new Set(keys)];
}

/**
 * Decode a single Firestore REST typed value into plain JS primitives.
 */
export function decodeFirestoreValue(val) {
  if (!val || typeof val !== 'object') return val;
  if ('nullValue' in val) return null;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('timestampValue' in val) return val.timestampValue;
  if ('arrayValue' in val) {
    return Array.isArray(val.arrayValue?.values)
      ? val.arrayValue.values.map(decodeFirestoreValue)
      : [];
  }
  if ('mapValue' in val) {
    const out = {};
    const fields = val.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return null;
}

/**
 * Encode a plain JS value into Firestore REST typed field representation.
 */
export function encodeFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (val instanceof Date) return { timestampValue: val.toISOString() };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return { integerValue: '0' };
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((v) => encodeFirestoreValue(v)) } };
  }
  if (typeof val === 'object') {
    if (typeof val.__timestampIso === 'string') {
      return { timestampValue: val.__timestampIso };
    }
    const fields = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) fields[k] = encodeFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function parseEpochMs(val) {
  if (!val) return 0;
  if (typeof val === 'number') {
    if (!Number.isFinite(val) || val <= 0) return 0;
    return val > 1e11 ? val : Math.round(val * 1000);
  }
  if (typeof val === 'string') {
    const n = Number(val);
    if (Number.isFinite(n) && n > 0) return n > 1e11 ? n : Math.round(n * 1000);
    const parsed = Date.parse(val);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }
  if (typeof val === 'object' && typeof val.toDate === 'function') {
    const ms = val.toDate().getTime();
    return Number.isFinite(ms) ? ms : 0;
  }
  return 0;
}

/**
 * Normalize either an API `/api/cli/history` record OR a raw Firestore `users/{uid}.history[]` record
 * into a canonical ny-cli HistoryEntry.
 *
 * Key distinction:
 * - nyanimev2 `firebase-auth.ts` stores `timestamp` = watch position in seconds (< 1e9) and `lastWatched` = Date.
 * - nyanimev2 `/api/cli/history` maps `timestamp` = lastWatchedMs (>= 1e12) and `watchTime` = seconds.
 */
export function normalizeCloudHistoryRecord(item) {
  if (!item || typeof item !== 'object') return null;

  const numericId = Number(item.animeId) || 0;
  const rawSlug = typeof item.animeSlug === 'string' ? item.animeSlug.trim() : '';
  const explicitId = typeof item.id === 'string' ? item.id.trim() : '';

  let id = '';
  if (rawSlug) {
    id = /^\d+$/.test(rawSlug) ? `anilist::${rawSlug}` : rawSlug;
  } else if (explicitId) {
    id = /^\d+$/.test(explicitId) ? `anilist::${explicitId}` : explicitId;
  } else if (numericId > 0) {
    // Website syncHistoryToFirebase sets animeSlug = `anilist::${animeId}`, whereas legacy CLI wrote malId in animeId.
    id = item.anilistId ? `anilist::${item.anilistId}` : `mal::${numericId}`;
  }

  const title =
    (typeof item.animeTitle === 'string' && item.animeTitle.trim()) ||
    (typeof item.title === 'string' && item.title.trim()) ||
    (numericId > 0 ? `Anime #${numericId}` : '');

  if (!id || !title) return null;

  const lastWatchedMs = parseEpochMs(item.lastWatched);
  const rawTsNum = Number(item.timestamp);
  let timestampMs = lastWatchedMs;
  if (!timestampMs) {
    timestampMs = Number.isFinite(rawTsNum) && rawTsNum >= 1e11 ? rawTsNum : Date.now();
  }

  let watchTime = Number(item.watchTime) || 0;
  if (!watchTime && Number.isFinite(rawTsNum) && rawTsNum > 0 && rawTsNum < 1e9) {
    watchTime = rawTsNum;
  }

  const parsedDuration = Number(item.duration) || 0;
  const progressPct = Number(item.progress) || 0;
  if (!watchTime && progressPct > 0 && parsedDuration > 0) {
    watchTime = Math.round((progressPct / 100) * parsedDuration);
  }

  const { anilistId, malId } = extractIdsFromEntry({
    id,
    anilistId: item.anilistId,
    malId: item.malId || (!rawSlug.startsWith('anilist::') && numericId > 0 ? numericId : 0),
  });

  return {
    id,
    title,
    episode: Math.max(1, Number(item.episodeNum || item.episodeId || item.episode) || 1),
    timestamp: timestampMs,
    category: item.category === 'dub' ? 'dub' : 'sub',
    watchTime,
    duration: parsedDuration,
    totalEpisodes: Number(item.totalEpisodes) || 0,
    ...(anilistId > 0 ? { anilistId } : {}),
    ...(malId > 0 ? { malId } : {}),
  };
}

function preferCanonicalId(idA, idB) {
  const a = String(idA || '');
  const b = String(idB || '');
  if (a.startsWith('anilist::') && !b.startsWith('anilist::')) return a;
  if (b.startsWith('anilist::') && !a.startsWith('anilist::')) return b;
  return a || b;
}

function isNewerOrFurther(candidate, current) {
  const cTs = Number(candidate?.timestamp) || 0;
  const curTs = Number(current?.timestamp) || 0;
  if (Math.abs(cTs - curTs) > 2000) {
    return cTs > curTs;
  }
  const cEp = Number(candidate?.episode) || 1;
  const curEp = Number(current?.episode) || 1;
  if (cEp !== curEp) return cEp > curEp;
  const cWt = Number(candidate?.watchTime) || 0;
  const curWt = Number(current?.watchTime) || 0;
  if (cWt !== curWt) return cWt > curWt;
  return cTs > curTs;
}

function mergeTwoEntries(base, winner, fallback) {
  const sameEp = (Number(winner.episode) || 1) === (Number(fallback.episode) || 1);
  const winnerWt = Number(winner.watchTime) || 0;
  const fallbackWt = Number(fallback.watchTime) || 0;
  const preserveFallbackProgress = sameEp && winnerWt === 0 && fallbackWt > 0;
  return {
    id: preferCanonicalId(winner.id, fallback.id),
    title: winner.title && !/^Anime #\d+$/.test(winner.title) ? winner.title : (fallback.title || winner.title),
    episode: winner.episode || fallback.episode || 1,
    timestamp: Math.max(Number(winner.timestamp) || 0, Number(fallback.timestamp) || 0) || Date.now(),
    category: winner.category || fallback.category || 'sub',
    watchTime: preserveFallbackProgress ? fallbackWt : (winner.watchTime ?? fallback.watchTime ?? 0),
    duration: preserveFallbackProgress
      ? (Number(fallback.duration) || Number(winner.duration) || 0)
      : (winner.duration || fallback.duration || 0),
    totalEpisodes: Math.max(Number(winner.totalEpisodes) || 0, Number(fallback.totalEpisodes) || 0),
    ...(winner.anilistId || fallback.anilistId ? { anilistId: winner.anilistId || fallback.anilistId } : {}),
    ...(winner.malId || fallback.malId ? { malId: winner.malId || fallback.malId } : {}),
  };
}

const TOMBSTONE_MAX = 100;
const TOMBSTONE_TTL_MS = 90 * 24 * 60 * 60 * 1000;

function pruneTombstones(raw, now = Date.now()) {
  if (!Array.isArray(raw)) return [];
  const cutoff = now - TOMBSTONE_TTL_MS;
  return raw
    .map((t) => {
      if (!t || typeof t !== 'object') return null;
      const deletedAt = parseEpochMs(t.deletedAt);
      if (!deletedAt || deletedAt < cutoff) return null;
      return {
        ...t,
        deletedAt,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.deletedAt - a.deletedAt)
    .slice(0, TOMBSTONE_MAX);
}

function entryMatchesTombstone(entry, tombstone) {
  const entryKeys = new Set(buildHistoryMatchKeys(entry));
  const tombEntry = {
    id: tombstone.animeSlug || (tombstone.anilistId ? `anilist::${tombstone.anilistId}` : tombstone.malId ? `mal::${tombstone.malId}` : String(tombstone.animeId || '')),
    anilistId: tombstone.anilistId || 0,
    malId: tombstone.malId || 0,
    title: tombstone.animeTitle || '',
  };
  for (const k of buildHistoryMatchKeys(tombEntry)) {
    if (entryKeys.has(k)) return true;
  }
  return false;
}

function isEntryTombstoned(entry, tombstones = [], historyClearedAt = 0) {
  const ts = Number(entry?.timestamp) || 0;
  if (historyClearedAt > 0 && ts > 0 && ts <= historyClearedAt) return true;
  for (const t of tombstones) {
    if (entryMatchesTombstone(entry, t) && (!ts || ts <= Number(t.deletedAt || 0))) {
      return true;
    }
  }
  return false;
}

/**
 * Pure two-way reconciliation between local history and cloud history.
 * Respects cloud deletion tombstones and historyClearedAt so deleted entries are
 * removed locally and never resurrected back to Firestore.
 */
export function reconcileHistoryLists(localEntries = [], cloudEntries = [], options = {}) {
  const tombstones = pruneTombstones(options?.tombstones);
  const historyClearedAt = parseEpochMs(options?.historyClearedAt);
  const entries = [];
  const keyToIdx = new Map();

  const registerEntry = (entry) => {
    const idx = entries.length;
    entries.push({ ...entry });
    for (const key of buildHistoryMatchKeys(entry)) {
      if (!keyToIdx.has(key)) keyToIdx.set(key, idx);
    }
    return idx;
  };

  const findMatchIdx = (entry) => {
    for (const key of buildHistoryMatchKeys(entry)) {
      if (keyToIdx.has(key)) return keyToIdx.get(key);
    }
    return -1;
  };

  let removedFromLocal = 0;

  // Seed with local entries first (skipping entries deleted on web/cloud via tombstones)
  for (const local of localEntries) {
    if (!local?.id || !local?.title) continue;
    if (isEntryTombstoned(local, tombstones, historyClearedAt)) {
      removedFromLocal++;
      continue;
    }
    const matchIdx = findMatchIdx(local);
    if (matchIdx < 0) {
      registerEntry(local);
    } else {
      const existing = entries[matchIdx];
      const useLocal = isNewerOrFurther(local, existing);
      entries[matchIdx] = useLocal ? mergeTwoEntries(existing, local, existing) : mergeTwoEntries(local, existing, local);
      for (const key of buildHistoryMatchKeys(entries[matchIdx])) keyToIdx.set(key, matchIdx);
    }
  }

  let pulledFromCloud = 0;
  const matchedLocalIndices = new Set();

  for (const cloud of cloudEntries) {
    if (!cloud?.id || !cloud?.title) continue;
    if (isEntryTombstoned(cloud, tombstones, historyClearedAt)) continue;
    const matchIdx = findMatchIdx(cloud);
    if (matchIdx < 0) {
      const newIdx = registerEntry(cloud);
      matchedLocalIndices.add(newIdx);
      pulledFromCloud++;
    } else {
      matchedLocalIndices.add(matchIdx);
      const local = entries[matchIdx];
      if (isNewerOrFurther(cloud, local)) {
        entries[matchIdx] = mergeTwoEntries(local, cloud, local);
        for (const key of buildHistoryMatchKeys(entries[matchIdx])) keyToIdx.set(key, matchIdx);
        pulledFromCloud++;
      } else {
        // Keep local progression, enrich missing IDs/metadata from cloud
        entries[matchIdx] = mergeTwoEntries(cloud, local, cloud);
        for (const key of buildHistoryMatchKeys(entries[matchIdx])) keyToIdx.set(key, matchIdx);
      }
    }
  }

  // Anything in local not present in cloud (and NOT tombstoned) OR strictly newer gets pushed up.
  const cloudByMatchIdx = new Map();
  for (const cloud of cloudEntries) {
    const idx = findMatchIdx(cloud);
    if (idx >= 0 && !cloudByMatchIdx.has(idx)) cloudByMatchIdx.set(idx, cloud);
  }

  const toPushToCloud = [];
  entries.forEach((entry, idx) => {
    if (isEntryTombstoned(entry, tombstones, historyClearedAt)) return;
    const cloudMatch = cloudByMatchIdx.get(idx);
    if (!cloudMatch) {
      toPushToCloud.push(entry);
    } else if (isNewerOrFurther(entry, cloudMatch)) {
      toPushToCloud.push(entry);
    }
  });

  const merged = entries
    .map((e) => ({
      id: e.id,
      title: e.title,
      episode: Number(e.episode) || 1,
      timestamp: Number(e.timestamp) || Date.now(),
      category: e.category === 'dub' ? 'dub' : 'sub',
      watchTime: Number(e.watchTime) || 0,
      duration: Number(e.duration) || 0,
      totalEpisodes: Number(e.totalEpisodes) || 0,
      ...(e.anilistId ? { anilistId: e.anilistId } : {}),
      ...(e.malId ? { malId: e.malId } : {}),
    }))
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  toPushToCloud.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  return { merged, pulledFromCloud, removedFromLocal, toPushToCloud };
}

// ── Network & Cloud Operations ───────────────────────────────────────────────

function makeTimeoutSignal(ms) {
  return typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;
}

export async function isOnline(fetchImpl = globalThis.fetch) {
  try {
    const response = await fetchImpl('https://www.google.com/generate_204', {
      method: 'HEAD',
      signal: makeTimeoutSignal(3000),
    });
    return Boolean(response?.ok);
  } catch {
    return false;
  }
}

export async function refreshFirebaseIdToken(options = {}) {
  const { auth = readAuthState(), fetchImpl = globalThis.fetch, persist = true } = options;
  if (!auth.refreshToken || !auth.uid) return auth.idToken || '';

  const { apiKey } = getFirebaseClientConfig();
  try {
    const response = await fetchImpl(`https://securetoken.googleapis.com/v1/token?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(auth.refreshToken)}`,
      signal: makeTimeoutSignal(5000),
    });
    if (!response.ok) return auth.idToken || '';
    const data = await response.json();
    if (data?.id_token) {
      if (persist) {
        writeAuthState(auth.username || 'User', auth.uid, data.id_token, data.refresh_token || auth.refreshToken);
      }
      return data.id_token;
    }
  } catch {}
  return auth.idToken || '';
}

function buildCloudHeaders(uid, idToken) {
  const headers = {
    'Content-Type': 'application/json',
    'X-Firebase-UID': uid,
  };
  if (idToken) {
    headers['Authorization'] = `Bearer ${idToken}`;
  }
  return headers;
}

function getFirestoreUserUrl(uid) {
  const { projectId, apiKey } = getFirebaseClientConfig();
  return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${encodeURIComponent(uid)}?key=${apiKey}`;
}

async function fetchWithTokenRefresh({ url, method = 'GET', body, uid, idToken, auth, fetchImpl = globalThis.fetch, timeoutMs = 6000 }) {
  let tokenToUse = idToken || auth?.idToken || '';
  let response = await fetchImpl(url, {
    method,
    headers: buildCloudHeaders(uid, tokenToUse),
    ...(body !== undefined ? { body } : {}),
    signal: makeTimeoutSignal(timeoutMs),
  });
  if (response.status === 401 && auth?.refreshToken) {
    const freshToken = await refreshFirebaseIdToken({ auth, fetchImpl });
    if (freshToken && freshToken !== tokenToUse) {
      tokenToUse = freshToken;
      response = await fetchImpl(url, {
        method,
        headers: buildCloudHeaders(uid, freshToken),
        ...(body !== undefined ? { body } : {}),
        signal: makeTimeoutSignal(timeoutMs),
      });
    }
  }
  return { response, idToken: tokenToUse };
}

export async function verifyFirebaseUser(firebaseUid, explicitIdToken, options = {}) {
  const { fetchImpl = globalThis.fetch, apiBases = getNyanimeApiBases() } = options;
  const auth = readAuthState();
  let idToken = explicitIdToken || auth.idToken || '';

  for (const base of apiBases) {
    try {
      const res = await fetchWithTokenRefresh({
        url: `${base}/api/cli/me`,
        method: 'GET',
        uid: firebaseUid,
        idToken,
        auth,
        fetchImpl,
        timeoutMs: 5000,
      });
      idToken = res.idToken;
      if (res.response.ok) {
        const data = await res.response.json();
        if (data?.valid) {
          return {
            valid: true,
            username: data.username || 'User',
            photoUrl: data.photoUrl || undefined,
          };
        }
      }
    } catch {}
  }

  if (!idToken && auth.refreshToken) {
    idToken = await refreshFirebaseIdToken({ auth, fetchImpl });
  }
  if (!idToken) return { valid: false };

  try {
    const response = await fetchImpl(getFirestoreUserUrl(firebaseUid), {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      signal: makeTimeoutSignal(5000),
    });
    if (!response.ok) return { valid: false };
    const data = await response.json();
    if (data?.fields) {
      const username =
        data.fields.username?.stringValue ||
        data.fields.displayName?.stringValue ||
        data.fields.email?.stringValue?.split('@')[0] ||
        'User';
      const photoUrl =
        data.fields.avatar?.stringValue ||
        data.fields.photoURL?.stringValue ||
        data.fields.photoUrl?.stringValue ||
        data.fields.avatarUrl?.stringValue ||
        data.fields.profilePicture?.stringValue;
      return { valid: true, username, photoUrl };
    }
  } catch {}

  return { valid: false };
}

async function backfillPlaceholderTitles(entries, fetchImpl = globalThis.fetch) {
  const needsTitle = entries.filter((e) => !e.title || /^Anime #\d+$/i.test(e.title));
  if (!needsTitle.length) return entries;

  const anilistIds = [...new Set(needsTitle.filter((e) => e.anilistId > 0).map((e) => e.anilistId))].slice(0, 50);
  const malIds = [...new Set(needsTitle.filter((e) => !e.anilistId && e.malId > 0).map((e) => e.malId))].slice(0, 50);
  const parts = [];
  const defs = [];
  const variables = {};
  if (anilistIds.length) {
    defs.push('$aIds: [Int]');
    variables.aIds = anilistIds;
    parts.push('byId: Page(perPage: 50) { media(id_in: $aIds, type: ANIME) { id idMal title { english romaji native } } }');
  }
  if (malIds.length) {
    defs.push('$mIds: [Int]');
    variables.mIds = malIds;
    parts.push('byMal: Page(perPage: 50) { media(idMal_in: $mIds, type: ANIME) { id idMal title { english romaji native } } }');
  }
  if (!parts.length) return entries;

  try {
    const res = await fetchImpl('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query: `query (${defs.join(', ')}) { ${parts.join('\n')} }`, variables }),
      signal: makeTimeoutSignal(6000),
    });
    if (!res.ok) return entries;
    const json = await res.json();
    const byAnilist = new Map();
    const byMal = new Map();
    for (const m of [...(json?.data?.byId?.media || []), ...(json?.data?.byMal?.media || [])]) {
      const t = m?.title?.english || m?.title?.romaji || m?.title?.native || '';
      if (!t) continue;
      if (m.id) byAnilist.set(m.id, { title: t, anilistId: m.id, malId: m.idMal || 0 });
      if (m.idMal) byMal.set(m.idMal, { title: t, anilistId: m.id || 0, malId: m.idMal });
    }
    return entries.map((e) => {
      if (e.title && !/^Anime #\d+$/i.test(e.title)) return e;
      const hit = (e.anilistId && byAnilist.get(e.anilistId)) || (e.malId && byMal.get(e.malId));
      if (!hit) return e;
      return {
        ...e,
        title: hit.title,
        id: hit.anilistId ? `anilist::${hit.anilistId}` : e.id,
        ...(hit.anilistId ? { anilistId: hit.anilistId } : {}),
        ...(hit.malId && !e.malId ? { malId: hit.malId } : {}),
      };
    });
  } catch {
    return entries;
  }
}

/**
 * Fetch watch history directly from Firestore `users/{uid}` REST document when `idToken` is available.
 */
async function fetchCloudHistoryStateFromFirestore({ uid, auth, fetchImpl = globalThis.fetch }) {
  let idToken = auth.idToken || '';
  if (!idToken && auth.refreshToken) {
    idToken = await refreshFirebaseIdToken({ auth, fetchImpl });
  }
  if (!idToken) return null;

  const url = getFirestoreUserUrl(uid);
  let res = await fetchImpl(url, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
    signal: makeTimeoutSignal(6000),
  });

  if (res.status === 401 && auth.refreshToken) {
    const fresh = await refreshFirebaseIdToken({ auth, fetchImpl });
    if (fresh) {
      idToken = fresh;
      res = await fetchImpl(url, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
        signal: makeTimeoutSignal(6000),
      });
    }
  }

  if (!res.ok) return null;
  const doc = await res.json();
  const rawList = decodeFirestoreValue(doc?.fields?.history) || [];
  const rawTombstones = decodeFirestoreValue(doc?.fields?.historyTombstones) || [];
  const historyClearedAt = parseEpochMs(decodeFirestoreValue(doc?.fields?.historyClearedAt));
  const normalized = Array.isArray(rawList)
    ? rawList.map(normalizeCloudHistoryRecord).filter(Boolean)
    : [];
  const history = await backfillPlaceholderTitles(normalized, fetchImpl);
  return {
    history,
    tombstones: pruneTombstones(rawTombstones),
    historyClearedAt,
  };
}

/**
 * Fetch cloud history plus deletion tombstones & historyClearedAt from NyAnime API or Firestore REST.
 */
export async function fetchCloudHistoryState(options = {}) {
  const {
    auth = readAuthState(),
    fetchImpl = globalThis.fetch,
    apiBases = getNyanimeApiBases(),
    skipOnlineCheck = false,
  } = options;

  const empty = { history: [], tombstones: [], historyClearedAt: 0 };
  const uid = auth?.uid;
  if (!uid) return empty;
  if (!skipOnlineCheck && !(await isOnline(fetchImpl))) return empty;

  let currentAuth = { ...auth };

  for (const base of apiBases) {
    try {
      const { response, idToken } = await fetchWithTokenRefresh({
        url: `${base}/api/cli/history`,
        method: 'GET',
        uid,
        idToken: currentAuth.idToken,
        auth: currentAuth,
        fetchImpl,
        timeoutMs: 6000,
      });
      if (idToken) currentAuth.idToken = idToken;
      if (!response.ok) continue;

      const data = await response.json();
      if (data?.success && Array.isArray(data.history)) {
        return {
          history: data.history.map(normalizeCloudHistoryRecord).filter(Boolean),
          tombstones: pruneTombstones(data.tombstones),
          historyClearedAt: parseEpochMs(data.historyClearedAt),
        };
      }
    } catch {}
  }

  // Fallback directly to Firestore `users/{uid}` if API endpoints returned 404/503 or are unreachable.
  try {
    const fsState = await fetchCloudHistoryStateFromFirestore({ uid, auth: currentAuth, fetchImpl });
    if (fsState) return fsState;
  } catch {}

  return empty;
}

/**
 * Fetch cloud watch history from NyAnime web API bases, falling back to direct Firestore REST API.
 */
export async function fetchCloudHistory(options = {}) {
  const state = await fetchCloudHistoryState(options);
  return state.history;
}

function buildFirestoreHistoryObject(entry) {
  const { anilistId, malId } = extractIdsFromEntry(entry);
  const watchTime = Math.max(0, Math.floor(Number(entry.watchTime) || 0));
  const duration = Math.max(0, Math.floor(Number(entry.duration) || 0));
  const totalEpisodes = Math.max(0, Math.floor(Number(entry.totalEpisodes) || 0));
  const progress =
    duration > 0 ? Math.min(100, Math.round((watchTime / duration) * 100)) : 0;
  const numericAnimeId = anilistId || malId || 0;
  const animeSlug = anilistId > 0 ? `anilist::${anilistId}` : String(entry.id || '');
  const isoDate = new Date(Number(entry.timestamp) || Date.now()).toISOString();

  return {
    animeId: numericAnimeId,
    ...(anilistId > 0 ? { anilistId } : {}),
    ...(malId > 0 ? { malId } : {}),
    episodeId: Math.max(1, parseInt(String(entry.episode ?? '1'), 10) || 1),
    progress,
    timestamp: watchTime,
    watchTime,
    duration,
    totalEpisodes,
    category: entry.category === 'dub' ? 'dub' : 'sub',
    lastWatched: { __timestampIso: isoDate },
    animeSlug,
    animeTitle: entry.title,
  };
}

/**
 * Push one or more HistoryEntries directly to Firestore `users/{uid}.history` via REST PATCH.
 */
async function syncEntriesToFirestore({ entries, uid, auth, fetchImpl = globalThis.fetch }) {
  let idToken = auth?.idToken || '';
  if (!idToken && auth?.refreshToken) {
    idToken = await refreshFirebaseIdToken({ auth, fetchImpl });
  }
  if (!idToken || !entries.length) return false;

  const docUrl = getFirestoreUserUrl(uid);
  const fetchDoc = async (tok) =>
    fetchImpl(docUrl, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
      signal: makeTimeoutSignal(6000),
    });

  let getRes = await fetchDoc(idToken);
  if (getRes.status === 401 && auth?.refreshToken) {
    const fresh = await refreshFirebaseIdToken({ auth, fetchImpl });
    if (fresh) {
      idToken = fresh;
      getRes = await fetchDoc(idToken);
    }
  }

  let existingRaw = [];
  let existingTombstones = [];
  let docExists = false;
  if (getRes.ok) {
    docExists = true;
    const doc = await getRes.json();
    const decoded = decodeFirestoreValue(doc?.fields?.history);
    if (Array.isArray(decoded)) existingRaw = decoded;
    existingTombstones = pruneTombstones(decodeFirestoreValue(doc?.fields?.historyTombstones));
  } else if (getRes.status !== 404) {
    return false;
  }

  const nextHistory = [...existingRaw];
  let nextTombstones = [...existingTombstones];
  for (const entry of entries) {
    const nextItem = buildFirestoreHistoryObject(entry);
    const { anilistId, malId } = extractIdsFromEntry(entry);
    const titleKey = normalizeTitleKey(entry.title);
    const entryMs = Number(entry.timestamp) || Date.now();
    nextTombstones = nextTombstones.filter(
      (t) => !(entryMatchesTombstone(entry, t) && entryMs > Number(t.deletedAt || 0)),
    );

    const existingIdx = nextHistory.findIndex((item) => {
      if (!item || typeof item !== 'object') return false;
      const itemNum = Number(item.animeId) || 0;
      const itemSlug = String(item.animeSlug || '').trim();
      if (nextItem.animeSlug && itemSlug === nextItem.animeSlug) return true;
      if (anilistId > 0 && (itemNum === anilistId || itemSlug === `anilist::${anilistId}`)) return true;
      if (malId > 0 && (itemNum === malId || itemSlug === `mal::${malId}`)) return true;
      if (titleKey.length >= 4 && normalizeTitleKey(item.animeTitle) === titleKey) return true;
      return false;
    });

    if (existingIdx >= 0) {
      const mergedItem = { ...nextHistory[existingIdx], ...nextItem };
      // Normalize existing lastWatched string if preserved vs new __timestampIso
      nextHistory.splice(existingIdx, 1);
      nextHistory.unshift(mergedItem);
    } else {
      nextHistory.unshift(nextItem);
    }
  }

  // Ensure any pre-existing ISO date strings stay serialized as Firestore timestamps where appropriate
  const encodedHistory = {
    arrayValue: {
      values: nextHistory.slice(0, 100).map((item) => {
        const clone = { ...item };
        if (typeof clone.lastWatched === 'string') {
          clone.lastWatched = { __timestampIso: clone.lastWatched };
        }
        return encodeFirestoreValue(clone);
      }),
    },
  };

  const encodedTombstones = {
    arrayValue: {
      values: nextTombstones.slice(0, TOMBSTONE_MAX).map((t) => encodeFirestoreValue(t)),
    },
  };

  const patchUrl = docExists
    ? `${docUrl}&updateMask.fieldPaths=history&updateMask.fieldPaths=historyTombstones`
    : docUrl;

  const fields = docExists
    ? { history: encodedHistory, historyTombstones: encodedTombstones }
    : {
        id: { stringValue: uid },
        username: { stringValue: auth?.username || 'Animator' },
        email: { stringValue: '' },
        createdAt: { timestampValue: new Date().toISOString() },
        watchlist: { arrayValue: { values: [] } },
        favorites: { arrayValue: { values: [] } },
        history: encodedHistory,
        historyTombstones: encodedTombstones,
      };

  const patchRes = await fetchImpl(patchUrl, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ fields }),
    signal: makeTimeoutSignal(6000),
  });

  return Boolean(patchRes?.ok);
}

/**
 * Sync a single watch event up to NyAnime API (or Firestore REST fallback).
 */
export async function syncToCloud(entry, options = {}) {
  const {
    auth = readAuthState(),
    fetchImpl = globalThis.fetch,
    apiBases = getNyanimeApiBases(),
  } = options;

  const uid = auth?.uid;
  if (!uid || !entry?.id || !entry?.title) return false;

  const { anilistId, malId } = extractIdsFromEntry(entry);
  const watchTime = Math.max(0, Math.floor(Number(entry.watchTime) || 0));
  const duration = Math.max(0, Math.floor(Number(entry.duration) || 0));
  const totalEpisodes = Math.max(0, Math.floor(Number(entry.totalEpisodes) || 0));
  const progress = duration > 0 ? Math.min(100, Math.round((watchTime / duration) * 100)) : 0;

  const payload = JSON.stringify({
    animeSlug: anilistId > 0 ? `anilist::${anilistId}` : entry.id,
    animeTitle: entry.title,
    episodeNum: Math.max(1, parseInt(String(entry.episode ?? '1'), 10) || 1),
    ...(malId > 0 ? { malId } : {}),
    ...(anilistId > 0 ? { anilistId } : {}),
    category: entry.category === 'dub' ? 'dub' : 'sub',
    watchTime,
    duration,
    totalEpisodes,
    progress,
  });

  let currentAuth = { ...auth };

  for (const base of apiBases) {
    try {
      const { response, idToken } = await fetchWithTokenRefresh({
        url: `${base}/api/cli/sync-watch`,
        method: 'POST',
        body: payload,
        uid,
        idToken: currentAuth.idToken,
        auth: currentAuth,
        fetchImpl,
        timeoutMs: 6000,
      });
      if (idToken) currentAuth.idToken = idToken;
      if (response.ok) return true;
    } catch {}
  }

  // Fallback directly to Firestore REST API
  try {
    return await syncEntriesToFirestore({ entries: [entry], uid, auth: currentAuth, fetchImpl });
  } catch {
    return false;
  }
}

/**
 * Two-way sync between local CLI watch history and NyAnime website / Firestore cloud history:
 * 1. Pulls cloud history (API bases + Firestore REST fallback).
 * 2. Reconciles by canonical ID (`anilist::`, `mal::`, numeric ID, or title), resolving timestamp/watchTime differences.
 * 3. Writes merged list & progress locally when cloud had newer entries or richer metadata.
 * 4. Uploads any local-only or newer local watch history items back up to cloud.
 */
export async function mergeCloudHistory(options = {}) {
  const {
    auth = readAuthState(),
    fetchImpl = globalThis.fetch,
    apiBases = getNyanimeApiBases(),
    historyPath = historyFile,
    progressPath = progressFile,
    skipOnlineCheck = false,
  } = options;

  const uid = auth?.uid;
  if (!uid) return { added: 0, pushed: 0, message: 'Not logged in' };
  if (!skipOnlineCheck && !(await isOnline(fetchImpl))) {
    return { added: 0, pushed: 0, message: 'Offline - using local history' };
  }

  try {
    const localHistory = readHistoryFile(historyPath);
    const cloudState = await fetchCloudHistoryState({ auth, fetchImpl, apiBases, skipOnlineCheck: true });

    const { merged, pulledFromCloud, removedFromLocal, toPushToCloud } = reconcileHistoryLists(
      localHistory,
      cloudState.history,
      { tombstones: cloudState.tombstones, historyClearedAt: cloudState.historyClearedAt },
    );

    const localSnapshot = JSON.stringify(localHistory);
    const mergedSnapshot = JSON.stringify(merged.slice(0, localHistory.length));
    if (removedFromLocal > 0 || pulledFromCloud > 0 || localSnapshot !== mergedSnapshot) {
      writeHistoryFile(merged, historyPath);
      syncProgressFileFromHistory(merged, progressPath);
    }

    let pushedCount = 0;
    const batch = toPushToCloud.slice(0, 15);
    if (batch.length > 0) {
      // Push through API endpoints sequentially/concurrently, with single Firestore batch fallback if API unavailable
      const pushedIds = new Set();
      let apiSucceeded = false;

      for (const entry of batch) {
        let uploaded = false;
        const { anilistId, malId } = extractIdsFromEntry(entry);
        const payload = JSON.stringify({
          animeSlug: anilistId > 0 ? `anilist::${anilistId}` : entry.id,
          animeTitle: entry.title,
          episodeNum: Math.max(1, parseInt(String(entry.episode ?? '1'), 10) || 1),
          ...(malId > 0 ? { malId } : {}),
          ...(anilistId > 0 ? { anilistId } : {}),
          category: entry.category === 'dub' ? 'dub' : 'sub',
          watchTime: Math.max(0, Math.floor(Number(entry.watchTime) || 0)),
          duration: Math.max(0, Math.floor(Number(entry.duration) || 0)),
          totalEpisodes: Math.max(0, Math.floor(Number(entry.totalEpisodes) || 0)),
        });

        for (const base of apiBases) {
          try {
            const { response } = await fetchWithTokenRefresh({
              url: `${base}/api/cli/sync-watch`,
              method: 'POST',
              body: payload,
              uid,
              idToken: auth.idToken,
              auth,
              fetchImpl,
              timeoutMs: 6000,
            });
            if (response.ok) {
              uploaded = true;
              apiSucceeded = true;
              break;
            }
          } catch {}
        }

        if (uploaded) {
          pushedIds.add(entry);
          pushedCount++;
        } else if (!apiSucceeded) {
          // Avoid repeating dead API calls across 15 entries if first entry failed on all API bases
          break;
        }
      }

      const remaining = batch.filter((e) => !pushedIds.has(e));
      if (remaining.length > 0) {
        const fsOk = await syncEntriesToFirestore({ entries: remaining, uid, auth, fetchImpl }).catch(() => false);
        if (fsOk) pushedCount += remaining.length;
      }
    }

    let message = 'Cloud sync up to date';
    const parts = [];
    if (pulledFromCloud > 0) parts.push(`pulled ${pulledFromCloud}`);
    if (removedFromLocal > 0) parts.push(`removed ${removedFromLocal}`);
    if (pushedCount > 0) parts.push(`uploaded ${pushedCount}`);
    if (parts.length > 0) {
      if (pulledFromCloud > 0 && pushedCount === 0 && removedFromLocal === 0) {
        message = `Synced ${pulledFromCloud} item(s) from cloud`;
      } else if (pushedCount > 0 && pulledFromCloud === 0 && removedFromLocal === 0) {
        message = `Uploaded ${pushedCount} local item(s) to cloud`;
      } else if (removedFromLocal > 0 && pulledFromCloud === 0 && pushedCount === 0) {
        message = `Removed ${removedFromLocal} deleted item(s) from local history`;
      } else {
        message = `Cloud sync complete (${parts.join(', ')})`;
      }
    }

    return { added: pulledFromCloud, removed: removedFromLocal, pushed: pushedCount, message };
  } catch {
    return { added: 0, removed: 0, pushed: 0, message: 'Cloud sync failed' };
  }
}

/**
 * Local OAuth loopback server supporting FirebaseUI + www.nyanime.qd.je/cli-login callback.
 */
export function startOAuthLoopbackServer(callbacks) {
  const loginState = crypto.randomBytes(16).toString('hex');
  const fb = getFirebaseClientConfig();
  let server = null;
  let timeoutId = null;

  const cleanup = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    if (server) {
      try { server.close(); } catch {}
      server = null;
    }
  };

  const loginHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>NyAnime CLI Login</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <script src="https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.7.1/firebase-auth-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/ui/6.1.0/firebase-ui-auth.js"></script>
  <link rel="stylesheet" href="https://www.gstatic.com/firebasejs/ui/6.1.0/firebase-ui-auth.css"/>
  <style>
    body { background: #1a1b26; color: #a9b1d6; font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 1rem; }
    .box { background: #24283b; padding: 2.5rem 2rem; border-radius: 16px; max-width: 440px; width: 100%; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,0.5); border: 1px solid rgba(244,114,182,0.25); }
    h1 { color: #f472b6; margin: 0 0 0.5rem 0; font-size: 1.8rem; }
    p { color: #a9b1d6; margin-bottom: 1.5rem; font-size: 0.95rem; }
    .ok { display: none; color: #22c55e; font-weight: bold; margin-top: 1.5rem; }
    #loader { color: #38bdf8; margin-top: 1rem; }
  </style>
</head>
<body>
  <div class="box">
    <h1>NyAnime CLI</h1>
    <p>Sign in with your NyAnime account (www.nyanime.qd.je) to sync your watch history.</p>
    <div id="ui"></div>
    <div id="loader">Loading sign-in...</div>
    <div id="ok" class="ok">Successfully authorized. You may return to your terminal.</div>
  </div>
  <script>
    firebase.initializeApp({
      apiKey: ${JSON.stringify(fb.apiKey)},
      authDomain: "${fb.projectId}.firebaseapp.com",
      projectId: ${JSON.stringify(fb.projectId)},
      storageBucket: "${fb.projectId}.firebasestorage.app",
      messagingSenderId: ${JSON.stringify(fb.messagingSenderId)},
      appId: ${JSON.stringify(fb.appId)}
    });
    const auth = firebase.auth();
    let sent = false;
    function notify(u) {
      if (sent) return;
      sent = true;
      document.getElementById('ui').style.display = 'none';
      document.getElementById('loader').style.display = 'none';
      document.getElementById('ok').style.display = 'block';
      u.getIdToken().then(idToken => {
        const payload = JSON.stringify({
          token: u.uid,
          idToken: idToken,
          refreshToken: u.refreshToken,
          username: u.displayName || u.email || 'AnimeFan',
          state: ${JSON.stringify(loginState)}
        });
        fetch('/callback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload
        }).catch(console.error);
      });
    }
    auth.onAuthStateChanged(u => {
      if (u) {
        notify(u);
      } else {
        document.getElementById('loader').style.display = 'none';
        new firebaseui.auth.AuthUI(auth).start('#ui', {
          callbacks: {
            signInSuccessWithAuthResult: function(r) {
              notify(r.user);
              return false;
            }
          },
          signInFlow: 'popup',
          signInOptions: [
            firebase.auth.EmailAuthProvider.PROVIDER_ID,
            firebase.auth.GoogleAuthProvider.PROVIDER_ID
          ]
        });
      }
    });
  </script>
</body>
</html>`;

  const handler = (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS, POST');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Private-Network', 'true');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const urlPath = (req.url || '/').split('?')[0];
    if (req.method === 'GET' && (urlPath === '/' || urlPath === '/cli-login' || urlPath === '/api/auth/login')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(loginHtml);
      return;
    }

    if (req.method === 'POST' && (urlPath === '/callback' || urlPath === '/api/auth/callback')) {
      callbacks.onStatus?.('Received authorization callback...', true);
      let body = '';
      req.on('data', (chunk) => { body += chunk.toString(); });
      req.on('end', () => {
        try {
          const data = JSON.parse(body);
          if (data.token && data.username && (!loginState || !data.state || data.state === loginState)) {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true }));
            cleanup();
            callbacks.onSuccess?.(data);
            return;
          }
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'invalid_token_or_state' }));
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'invalid_json' }));
        }
      });
      return;
    }

    res.writeHead(404);
    res.end();
  };

  const openBrowser = (url) => {
    try {
      let cmd = 'xdg-open';
      let args = [url];
      if (process.platform === 'darwin') cmd = 'open';
      else if (process.platform === 'win32') {
        cmd = 'cmd';
        args = ['/c', 'start', '', url];
      }
      const child = spawn(cmd, args, { stdio: 'ignore', detached: true });
      child.on('error', (err) => callbacks.onError?.(`Failed to open browser: ${err.message}`));
      child.unref();
    } catch (err) {
      callbacks.onError?.(`Failed to open browser: ${err?.message || String(err)}`);
    }
  };

  server = http.createServer(handler);
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      const fallback = http.createServer(handler);
      try { server?.close(); } catch {}
      server = fallback;
      fallback.on('error', (fbErr) => {
        callbacks.onError?.(`Login server error: ${fbErr.message}`);
        cleanup();
      });
      fallback.listen(4000, () => {
        callbacks.onPortReady?.(4000);
        openBrowser('http://localhost:4000/');
      });
    } else {
      callbacks.onError?.(`Login server error: ${err.message}`);
      cleanup();
    }
  });

  server.listen(8080, () => {
    callbacks.onPortReady?.(8080);
    openBrowser('http://localhost:8080/');
  });

  timeoutId = setTimeout(() => {
    cleanup();
    callbacks.onTimeout?.();
  }, 5 * 60 * 1000);

  return cleanup;
}
