import fs from 'node:fs';
import os from 'node:os';
import { spawnSync } from 'node:child_process';

function commandExists(cmd) {
  try {
    const checker = os.platform() === 'win32' ? 'where' : 'which';
    const res = spawnSync(checker, [cmd], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    if (res.status === 0 && res.stdout.trim()) {
      return res.stdout.trim().split(/\r?\n/)[0].trim();
    }
  } catch {}
  return null;
}

/**
 * Finds the Syncplay executable across Linux, macOS, BSD, and Windows.
 */
export function findSyncplayCommand() {
  const plat = os.platform();
  if (plat === 'win32') {
    const onPath = commandExists('syncplay.exe') || commandExists('syncplay');
    if (onPath) return onPath;
    for (const candidate of [
      'C:\\Program Files (x86)\\Syncplay\\Syncplay.exe',
      'C:\\Program Files\\Syncplay\\Syncplay.exe',
    ]) {
      if (fs.existsSync(candidate)) return candidate;
    }
    return null;
  }

  if (plat === 'darwin') {
    const onPath = commandExists('syncplay');
    if (onPath) return onPath;
    const appBin = '/Applications/Syncplay.app/Contents/MacOS/syncplay';
    if (fs.existsSync(appBin)) return appBin;
    return null;
  }

  return commandExists('syncplay');
}

/**
 * Returns a concise OS-specific install hint for Syncplay.
 */
export function getSyncplayInstallHint() {
  const plat = os.platform();
  if (plat === 'darwin') return 'Install Syncplay with: brew install --cask syncplay';
  if (plat === 'win32') return 'Install Syncplay with: winget install Syncplay.Syncplay (or https://syncplay.pl/download/)';
  if (fs.existsSync('/etc/fedora-release')) return 'Install Syncplay with: sudo dnf install syncplay';
  if (fs.existsSync('/etc/arch-release')) return 'Install Syncplay with: sudo pacman -S syncplay';
  if (fs.existsSync('/etc/debian_version')) return 'Install Syncplay with: sudo apt install syncplay';
  return 'Install Syncplay from your package manager or https://syncplay.pl/download/';
}

/**
 * Generates a memorable anime-themed Syncplay room code.
 * Example: nyanime-frieren-ep1-4821
 */
export function generateWatchPartyRoom(title, epNo = 1) {
  const slug = String(title || 'anime')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 18) || 'anime';
  const ep = Math.max(1, parseInt(String(epNo), 10) || 1);
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `nyanime-${slug}-ep${ep}-${rand}`.slice(0, 40);
}

/**
 * Builds a copy-pasteable ny-cli command friends can run to join the same watch party.
 */
export function buildInviteCommand({ title, epNo = 1, mode = 'sub', room, host = '' }) {
  const safeTitle = String(title || 'anime').replace(/"/g, '\\"');
  const ep = Math.max(1, parseInt(String(epNo), 10) || 1);
  const parts = [`ny-cli watch "${safeTitle}" -e ${ep}`];
  if (mode === 'dub') parts.push('--dub');
  parts.push('--syncplay');
  if (room) parts.push(`--room ${room}`);
  if (host) parts.push(`--host ${host}`);
  return parts.join(' ');
}

/**
 * Builds Syncplay CLI arguments wrapping mpv media URL + flags after `--`.
 * Preserves multi-track English-default subtitles, headers, AniSkip chapters, and Anime4K.
 *
 * @param {{ syncplayHost?: string; syncplayRoom?: string; syncplayName?: string; mpvArgs?: string[]; mpvPath?: string; noGui?: boolean }} opts
 * @returns {string[]}
 */
export function buildSyncplayArgs({
  syncplayHost = '',
  syncplayRoom = '',
  syncplayName = '',
  mpvArgs = [],
  mpvPath = '',
  noGui = false,
}) {
  const args = [];
  if (syncplayHost) args.push('--host', String(syncplayHost).trim());
  if (syncplayRoom) args.push('--room', String(syncplayRoom).trim());
  if (syncplayName) args.push('--name', String(syncplayName).trim());
  if (mpvPath) args.push('--player-path', String(mpvPath).trim());
  if (noGui || (syncplayHost && syncplayRoom)) args.push('--no-gui');
  args.push('--', ...mpvArgs);
  return args;
}

/**
 * Detects how ny-cli was installed and returns the safest native upgrade command.
 */
export function detectInstallMethod(binPath = process.argv[1] || '') {
  const p = String(binPath || '').replace(/\\/g, '/').toLowerCase();
  if (p.includes('/cellar/ny-cli/') || p.includes('/homebrew/') || p.includes('/linuxbrew/')) {
    return { method: 'homebrew', command: 'brew upgrade ny-cli' };
  }
  if (p.includes('scoop/apps/ny-cli')) {
    return { method: 'scoop', command: 'scoop update ny-cli' };
  }
  if (p.startsWith('/usr/bin/') || p.startsWith('/usr/lib/node_modules/@anjishnusengupta/ny-cli')) {
    if (fs.existsSync('/etc/arch-release')) {
      return { method: 'aur', command: 'yay -Syu ny-cli' };
    }
    if (fs.existsSync('/etc/fedora-release') || fs.existsSync('/etc/redhat-release')) {
      return { method: 'rpm', command: 'sudo dnf upgrade ny-cli' };
    }
    if (fs.existsSync('/etc/debian_version')) {
      return { method: 'deb', command: 'sudo apt update && sudo apt upgrade ny-cli' };
    }
  }
  if (p.includes('/nix/store/')) {
    return { method: 'nix', command: 'nix profile upgrade ny-cli' };
  }
  return { method: 'npm', command: 'npm install -g @anjishnusengupta/ny-cli@latest' };
}
