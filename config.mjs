import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { configFile, settingsFile, ensureDirs, ensureSecureFiles } from './paths.mjs';

export const VALID_DNS_MODES = ['system', 'cloudflare-udp', 'cloudflare-doh'];
export const VALID_PLAYERS = ['auto', 'mpv', 'vlc', 'syncplay'];
export const VALID_SKIP_MODES = ['off', 'chapters', 'auto'];
export const VALID_ANIME4K_MODES = ['A', 'B', 'C', 'A+A', 'B+B', 'C+A'];

export const DEFAULT_CONFIG = {
  relayUrl: '',
  proxyUrl: '',
  dns: 'cloudflare-doh',
  player: 'auto',
  syncplayHost: '',
  syncplayName: '',
  skipMode: 'off',
  anime4k: false,
  anime4kMode: 'A',
  animations: true,
  adultFilter: true,
  downloadDir: '',
  providers: {
    zokoanime: true,
    miruro: true,
    justanime: true,
    megaplay: true,
    anikoto: true,
    shiro: true,
    shonen: true,
    hianime: true,
    kickassanime: true,
    animeheaven: true,
    vidsrc: true,
  },
};

let cachedConfig = null;

export function redactUrl(str) {
  if (typeof str !== 'string') return '';
  const trimmed = str.trim();
  if (!trimmed) return '';
  try {
    const u = new URL(trimmed);
    if (u.username || u.password) {
      u.username = '***';
      u.password = '***';
    }
    return u.toString();
  } catch {
    return trimmed.replace(/:\/\/([^:@/]+):([^@/]+)@/g, '://***:***@');
  }
}

function sanitizeUrl(str) {
  if (typeof str !== 'string') return '';
  const trimmed = str.trim();
  if (!trimmed) return '';
  try {
    const u = new URL(trimmed);
    if (u.protocol === 'http:' || u.protocol === 'https:') {
      return trimmed;
    }
    console.warn(`[config] invalid protocol for URL: ${redactUrl(trimmed)}`);
    return '';
  } catch {
    console.warn(`[config] invalid URL format: ${redactUrl(trimmed)}`);
    return '';
  }
}

function parseBoolEnv(val) {
  const norm = String(val).trim().toLowerCase();
  return norm !== '0' && norm !== 'false' && norm !== 'no' && norm !== 'off';
}

function readJsonObject(filePath, label) {
  if (!fs.existsSync(filePath)) return {};
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      console.warn(`[config] warning: ${label} (${filePath}) must be a JSON object, ignoring`);
      return {};
    }
    return parsed;
  } catch (err) {
    console.warn(`[config] error reading ${filePath}: ${err.message}, ignoring`);
    return {};
  }
}

export function getDefaultDownloadDir() {
  return path.join(os.homedir(), 'Downloads', 'ny-cli');
}

/**
 * Resolves effective configuration with explicit source attribution.
 * Precedence: flags/overrides > environment variables > config.json (> legacy settings.json) > defaults
 */
export function loadConfigWithSources(options = {}) {
  const overrides = options.overrides || {};
  ensureDirs();

  const fileContent = readJsonObject(configFile, 'config.json');
  const legacySettings = readJsonObject(settingsFile, 'settings.json');

  const result = {
    relayUrl: DEFAULT_CONFIG.relayUrl,
    proxyUrl: DEFAULT_CONFIG.proxyUrl,
    dns: DEFAULT_CONFIG.dns,
    player: DEFAULT_CONFIG.player,
    skipMode: DEFAULT_CONFIG.skipMode,
    anime4k: DEFAULT_CONFIG.anime4k,
    anime4kMode: DEFAULT_CONFIG.anime4kMode,
    animations: DEFAULT_CONFIG.animations,
    adultFilter: DEFAULT_CONFIG.adultFilter,
    downloadDir: DEFAULT_CONFIG.downloadDir,
    providers: { ...DEFAULT_CONFIG.providers },
  };

  const sources = {
    relayUrl: 'default',
    proxyUrl: 'default',
    dns: 'default',
    player: 'default',
    syncplayHost: 'default',
    syncplayName: 'default',
    skipMode: 'default',
    anime4k: 'default',
    anime4kMode: 'default',
    animations: 'default',
    adultFilter: 'default',
    downloadDir: 'default',
    providers: Object.fromEntries(Object.keys(DEFAULT_CONFIG.providers).map((k) => [k, 'default'])),
  };

  const pickFileVal = (key) => {
    if (fileContent[key] !== undefined) return { val: fileContent[key], src: 'config.json' };
    if (legacySettings[key] !== undefined) return { val: legacySettings[key], src: 'settings.json' };
    return null;
  };

  // 1. relayUrl
  const fileRelay = pickFileVal('relayUrl');
  if (fileRelay) {
    if (typeof fileRelay.val === 'string') {
      result.relayUrl = sanitizeUrl(fileRelay.val);
      sources.relayUrl = fileRelay.src;
    } else {
      console.warn(`[config] invalid relayUrl in config (expected string): ${fileRelay.val}`);
    }
  }
  if (process.env.NY_RELAY_URL !== undefined) {
    result.relayUrl = sanitizeUrl(process.env.NY_RELAY_URL);
    sources.relayUrl = 'env:NY_RELAY_URL';
  }

  // 2. proxyUrl
  const fileProxy = pickFileVal('proxyUrl');
  if (fileProxy) {
    if (typeof fileProxy.val === 'string') {
      result.proxyUrl = sanitizeUrl(fileProxy.val);
      sources.proxyUrl = fileProxy.src;
    } else {
      console.warn(`[config] invalid proxyUrl in config (expected string): ${fileProxy.val}`);
    }
  }
  const proxyEnvEntry = [
    ['NY_PROXY_URL', process.env.NY_PROXY_URL],
    ['NY_PROXY', process.env.NY_PROXY],
    ['HTTPS_PROXY', process.env.HTTPS_PROXY],
    ['HTTP_PROXY', process.env.HTTP_PROXY],
    ['https_proxy', process.env.https_proxy],
    ['http_proxy', process.env.http_proxy],
  ].find(([, v]) => Boolean(v));
  if (proxyEnvEntry) {
    result.proxyUrl = sanitizeUrl(proxyEnvEntry[1]);
    sources.proxyUrl = `env:${proxyEnvEntry[0]}`;
  }

  // 3. dns
  const fileDns = pickFileVal('dns');
  if (fileDns) {
    if (typeof fileDns.val === 'string' && VALID_DNS_MODES.includes(fileDns.val.toLowerCase())) {
      result.dns = fileDns.val.toLowerCase();
      sources.dns = fileDns.src;
    } else {
      console.warn(`[config] invalid dns mode '${fileDns.val}', valid options: ${VALID_DNS_MODES.join(', ')}`);
    }
  }
  if (process.env.NY_DNS) {
    const envDns = process.env.NY_DNS.trim().toLowerCase();
    if (VALID_DNS_MODES.includes(envDns)) {
      result.dns = envDns;
      sources.dns = 'env:NY_DNS';
    } else {
      console.warn(`[config] invalid NY_DNS env '${process.env.NY_DNS}', valid options: ${VALID_DNS_MODES.join(', ')}`);
    }
  }

  // 4. player
  const filePlayer = pickFileVal('player');
  if (filePlayer) {
    if (typeof filePlayer.val === 'string' && VALID_PLAYERS.includes(filePlayer.val.toLowerCase())) {
      result.player = filePlayer.val.toLowerCase();
      sources.player = filePlayer.src;
    } else {
      console.warn(`[config] invalid player '${filePlayer.val}', valid options: ${VALID_PLAYERS.join(', ')}`);
    }
  }
  if (process.env.NY_PLAYER) {
    const envPlayer = process.env.NY_PLAYER.trim().toLowerCase();
    if (VALID_PLAYERS.includes(envPlayer)) {
      result.player = envPlayer;
      sources.player = 'env:NY_PLAYER';
    }
  }
  if (overrides.player && VALID_PLAYERS.includes(String(overrides.player).toLowerCase())) {
    result.player = String(overrides.player).toLowerCase();
    sources.player = 'flag:--player';
  }

  // 5. skipMode
  const fileSkip = pickFileVal('skipMode');
  if (fileSkip) {
    if (typeof fileSkip.val === 'string' && VALID_SKIP_MODES.includes(fileSkip.val.toLowerCase())) {
      result.skipMode = fileSkip.val.toLowerCase();
      sources.skipMode = fileSkip.src;
    } else {
      console.warn(`[config] invalid skipMode '${fileSkip.val}', valid options: ${VALID_SKIP_MODES.join(', ')}`);
    }
  }
  if (process.env.NY_SKIP_MODE) {
    const envSkip = process.env.NY_SKIP_MODE.trim().toLowerCase();
    if (VALID_SKIP_MODES.includes(envSkip)) {
      result.skipMode = envSkip;
      sources.skipMode = 'env:NY_SKIP_MODE';
    }
  }
  if (overrides.skipMode && VALID_SKIP_MODES.includes(String(overrides.skipMode).toLowerCase())) {
    result.skipMode = String(overrides.skipMode).toLowerCase();
    sources.skipMode = 'flag:--skip';
  }

  // 6. anime4k & anime4kMode
  const fileA4k = pickFileVal('anime4k');
  if (fileA4k && typeof fileA4k.val === 'boolean') {
    result.anime4k = fileA4k.val;
    sources.anime4k = fileA4k.src;
  }
  if (process.env.NY_ANIME4K !== undefined) {
    result.anime4k = parseBoolEnv(process.env.NY_ANIME4K);
    sources.anime4k = 'env:NY_ANIME4K';
  }

  const fileA4kMode = pickFileVal('anime4kMode');
  if (fileA4kMode && typeof fileA4kMode.val === 'string' && VALID_ANIME4K_MODES.includes(fileA4kMode.val)) {
    result.anime4kMode = fileA4kMode.val;
    sources.anime4kMode = fileA4kMode.src;
  }
  if (process.env.NY_ANIME4K_MODE && VALID_ANIME4K_MODES.includes(process.env.NY_ANIME4K_MODE.trim())) {
    result.anime4kMode = process.env.NY_ANIME4K_MODE.trim();
    sources.anime4kMode = 'env:NY_ANIME4K_MODE';
  }

  // 7. animations
  const fileAnim = pickFileVal('animations');
  if (fileAnim && typeof fileAnim.val === 'boolean') {
    result.animations = fileAnim.val;
    sources.animations = fileAnim.src;
  }
  if (process.env.NY_NO_ANIMATIONS !== undefined && process.env.NY_NO_ANIMATIONS !== '') {
    result.animations = !parseBoolEnv(process.env.NY_NO_ANIMATIONS);
    sources.animations = 'env:NY_NO_ANIMATIONS';
  } else if (process.env.NO_COLOR !== undefined && process.env.NO_COLOR !== '') {
    result.animations = false;
    sources.animations = 'env:NO_COLOR';
  }

  // 8. adultFilter
  const fileAdult = pickFileVal('adultFilter');
  if (fileAdult) {
    if (typeof fileAdult.val === 'boolean') {
      result.adultFilter = fileAdult.val;
      sources.adultFilter = fileAdult.src;
    } else {
      console.warn(`[config] invalid adultFilter (expected boolean): ${fileAdult.val}`);
    }
  }
  if (process.env.NY_ADULT_FILTER !== undefined) {
    result.adultFilter = parseBoolEnv(process.env.NY_ADULT_FILTER);
    sources.adultFilter = 'env:NY_ADULT_FILTER';
  }

  // 9. downloadDir
  const fileDlDir = pickFileVal('downloadDir');
  if (fileDlDir && typeof fileDlDir.val === 'string' && fileDlDir.val.trim()) {
    result.downloadDir = fileDlDir.val.trim();
    sources.downloadDir = fileDlDir.src;
  }
  if (process.env.NY_DOWNLOAD_DIR) {
    result.downloadDir = process.env.NY_DOWNLOAD_DIR.trim();
    sources.downloadDir = 'env:NY_DOWNLOAD_DIR';
  }
  if (overrides.downloadDir) {
    result.downloadDir = String(overrides.downloadDir).trim();
    sources.downloadDir = 'flag:--out';
  }

  // 10. providers
  const rawProviders = fileContent.providers ?? legacySettings.providers;
  const provSource = fileContent.providers !== undefined ? 'config.json' : (legacySettings.providers !== undefined ? 'settings.json' : null);
  if (rawProviders !== undefined) {
    if (typeof rawProviders === 'object' && rawProviders !== null && !Array.isArray(rawProviders)) {
      for (const [key, val] of Object.entries(rawProviders)) {
        if (typeof val === 'boolean') {
          result.providers[key] = val;
          sources.providers[key] = provSource;
        } else {
          console.warn(`[config] invalid providers.${key} (expected boolean): ${val}`);
        }
      }
    } else {
      console.warn('[config] invalid providers in config (expected object)');
    }
  }

  cachedConfig = result;
  return { config: result, sources };
}

export function loadConfig(options = { reload: false }) {
  if (cachedConfig && !options.reload && !options.overrides) {
    return cachedConfig;
  }
  return loadConfigWithSources(options).config;
}

export function saveConfig(updates = {}) {
  const current = loadConfig({ reload: true });
  const merged = {
    ...current,
    ...updates,
    adultFilter: updates.adultFilter !== undefined ? updates.adultFilter : current.adultFilter,
    providers: {
      ...current.providers,
      ...(updates.providers || {}),
    },
  };

  ensureDirs();
  fs.writeFileSync(configFile, JSON.stringify(merged, null, 2), { encoding: 'utf8', mode: 0o600 });
  try { fs.chmodSync(configFile, 0o600); } catch {}
  ensureSecureFiles();
  cachedConfig = merged;
  return merged;
}

export function resetConfig() {
  ensureDirs();
  const fresh = {
    ...DEFAULT_CONFIG,
    providers: { ...DEFAULT_CONFIG.providers },
  };
  fs.writeFileSync(configFile, JSON.stringify(fresh, null, 2), { encoding: 'utf8', mode: 0o600 });
  try { fs.chmodSync(configFile, 0o600); } catch {}
  ensureSecureFiles();
  cachedConfig = fresh;
  return fresh;
}

export function setConfigKey(key, rawValue) {
  const valStr = String(rawValue).trim();
  const lower = valStr.toLowerCase();

  switch (key) {
    case 'player':
      if (!VALID_PLAYERS.includes(lower)) {
        throw new Error(`Invalid player '${rawValue}'. Valid values: ${VALID_PLAYERS.join(', ')}`);
      }
      return saveConfig({ player: lower });
    case 'dns':
      if (!VALID_DNS_MODES.includes(lower)) {
        throw new Error(`Invalid dns '${rawValue}'. Valid values: ${VALID_DNS_MODES.join(', ')}`);
      }
      return saveConfig({ dns: lower });
    case 'skipMode':
      if (!VALID_SKIP_MODES.includes(lower)) {
        throw new Error(`Invalid skipMode '${rawValue}'. Valid values: ${VALID_SKIP_MODES.join(', ')}`);
      }
      return saveConfig({ skipMode: lower });
    case 'anime4kMode':
      if (!VALID_ANIME4K_MODES.includes(valStr)) {
        throw new Error(`Invalid anime4kMode '${rawValue}'. Valid values: ${VALID_ANIME4K_MODES.join(', ')}`);
      }
      return saveConfig({ anime4kMode: valStr });
    case 'anime4k':
    case 'animations':
    case 'adultFilter': {
      if (!['true', 'false', '1', '0', 'yes', 'no', 'on', 'off'].includes(lower)) {
        throw new Error(`Invalid boolean for '${key}': '${rawValue}' (use true or false)`);
      }
      return saveConfig({ [key]: parseBoolEnv(lower) });
    }
    case 'relayUrl':
    case 'proxyUrl': {
      if (valStr && !sanitizeUrl(valStr)) {
        throw new Error(`Invalid URL for '${key}': '${rawValue}'`);
      }
      return saveConfig({ [key]: valStr });
    }
    case 'downloadDir':
    case 'syncplayHost':
    case 'syncplayName':
      return saveConfig({ [key]: valStr });
    default: {
      if (key.startsWith('providers.')) {
        const prov = key.slice('providers.'.length);
        const validProviders = Object.keys(DEFAULT_CONFIG.providers);
        if (!validProviders.includes(prov)) {
          throw new Error(`Unknown provider '${prov}'. Valid providers: ${validProviders.join(', ')}`);
        }
        if (!['true', 'false', '1', '0', 'yes', 'no', 'on', 'off'].includes(lower)) {
          throw new Error(`Invalid boolean for '${key}': '${rawValue}' (use true or false)`);
        }
        return saveConfig({ providers: { [prov]: parseBoolEnv(lower) } });
      }
      throw new Error(`Unknown config key '${key}'. Run 'ny-cli config list' to see supported keys.`);
    }
  }
}

export function getConfig() {
  return cachedConfig || loadConfig();
}

export default loadConfig;
