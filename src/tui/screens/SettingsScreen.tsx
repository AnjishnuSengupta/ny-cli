import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import React, { useRef, useState } from 'react';
import { Box, Text, useInput, type DOMElement } from 'ink';
import { anime4kDir } from '../../../paths.mjs';
import type { Settings } from '../../types.js';
import type { TerminalLayout } from '../hooks/useTerminalSize.js';
import { getNodeBounds, isPointInBounds, useMouse } from '../hooks/useTerminalMouse.js';
import { isAnime4kInstalled } from '../../services/storage.js';
import { GLYPHS, theme } from '../theme.js';
import { GlowBox } from '../components/AnimeEffects.js';

interface SettingsScreenProps {
  layout: TerminalLayout;
  settings: Settings;
  isFocused: boolean;
  onUpdate: (settings: Settings) => void;
  onBack: () => void;
}

const PLAYERS: Settings['player'][] = ['auto', 'mpv', 'vlc', 'syncplay'];
const SKIP_MODES: Settings['skipMode'][] = ['off', 'chapters', 'auto'];
const A4K_MODES: Settings['anime4kMode'][] = ['A', 'B', 'C', 'A+A', 'B+B', 'C+A'];
const PROVIDER_ITEMS = [
  { key: 'zokoanime', label: 'ZokoAnime (Tier 1 - HLS)' },
  { key: 'miruro', label: 'Miruro (Tier 1 - HLS/Multi-Sub)' },
  { key: 'justanime', label: 'JustAnime (Tier 1 - HLS)' },
  { key: 'megaplay', label: 'MegaPlay (Tier 1 - HLS)' },
  { key: 'anikoto', label: 'AniKoto (Tier 1 - HLS)' },
  { key: 'shiro', label: 'Shiro (Tier 1 - HLS)' },
  { key: 'shonen', label: 'Shonen (Tier 1 - HLS/MP4)' },
  { key: 'hianime', label: 'HiAnime (Tier 1 - HLS)' },
  { key: 'kickassanime', label: 'KickAssAnime (Tier 1 - HLS)' },
  { key: 'animeheaven', label: 'AnimeHeaven (Tier 1 - MP4)' },
  { key: 'vidsrc', label: 'VidSrc (Tier 2 - Embed)' },
];

export function SettingsScreen({ layout, settings, isFocused, onUpdate, onBack }: SettingsScreenProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState('');
  const rowRefs = useRef<Array<DOMElement | null>>([]);

  const anime4kInstalled = isAnime4kInstalled();

  const menuItems = [
    { key: 'player', label: 'Video Player' },
    { key: 'skipMode', label: 'AniSkip Mode' },
    { key: 'anime4k', label: 'Anime4K Upscaling' },
    { key: 'anime4kMode', label: 'Anime4K Mode' },
    { key: 'animations', label: 'UI Animations' },
    { key: 'download', label: anime4kInstalled ? 'Re-download Anime4K Shaders' : 'Download Anime4K Shaders' },
    ...PROVIDER_ITEMS.map((p) => ({ key: `prov_${p.key}`, provKey: p.key, label: p.label })),
    { key: 'back', label: '← Back' },
  ];

  const downloadAnime4k = async () => {
    setDownloading(true);
    setDownloadStatus('Downloading Anime4K v4.0.1 shaders…');
    try {
      const url = 'https://github.com/bloc97/Anime4K/releases/download/v4.0.1/Anime4K_v4.0.zip';
      const zipPath = path.join(anime4kDir, 'Anime4K.zip');
      execSync(`curl -sL "${url}" -o "${zipPath}"`, { stdio: 'pipe' });
      execSync(`cd "${anime4kDir}" && unzip -o Anime4K.zip && mv Anime4K_v4.0/* . 2>/dev/null || true`, { stdio: 'pipe' });
      if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
      setDownloadStatus('✓ Anime4K shaders installed!');
      setTimeout(() => setDownloadStatus(''), 3000);
    } catch (err: any) {
      setDownloadStatus(`✗ Download failed: ${err.message}`);
    } finally {
      setDownloading(false);
    }
  };

  const cycle = <T,>(arr: readonly T[], current: T, dir = 1): T => {
    const idx = arr.indexOf(current);
    const next = (idx + dir + arr.length) % arr.length;
    return arr[next];
  };

  const activateItem = (idx: number, dir = 1, allowAction = true) => {
    const item = menuItems[idx];
    if (!item) return;
    if (item.key === 'player') {
      onUpdate({ ...settings, player: cycle(PLAYERS, settings.player, dir) });
    } else if (item.key === 'skipMode') {
      onUpdate({ ...settings, skipMode: cycle(SKIP_MODES, settings.skipMode, dir) });
    } else if (item.key === 'anime4k' && anime4kInstalled) {
      onUpdate({ ...settings, anime4k: !settings.anime4k });
    } else if (item.key === 'anime4kMode') {
      onUpdate({ ...settings, anime4kMode: cycle(A4K_MODES, settings.anime4kMode, dir) });
    } else if (item.key === 'animations') {
      onUpdate({ ...settings, animations: !settings.animations });
    } else if (item.key === 'download' && allowAction && !downloading) {
      downloadAnime4k();
    } else if ('provKey' in item && item.provKey) {
      const pk = item.provKey;
      const cur = settings.providers?.[pk] ?? true;
      onUpdate({ ...settings, providers: { ...settings.providers, [pk]: !cur } });
    } else if (item.key === 'back' && allowAction) {
      onBack();
    }
  };

  const width = Math.min(76, layout.contentWidth);
  const maxVisible = Math.max(8, Math.min(menuItems.length, layout.paneHeight - 5));
  const startIdx = Math.max(
    0,
    Math.min(selectedIndex - Math.floor(maxVisible / 2), Math.max(0, menuItems.length - maxVisible))
  );
  const visibleItems = menuItems.slice(startIdx, startIdx + maxVisible);

  useMouse(
    (ev) => {
      if (!isFocused) return;
      if (ev.type === 'scrollUp') {
        setSelectedIndex((i) => Math.max(0, i - 1));
        return;
      }
      if (ev.type === 'scrollDown') {
        setSelectedIndex((i) => Math.min(menuItems.length - 1, i + 1));
        return;
      }
      if (ev.type === 'press' && ev.button === 'left') {
        for (let vIdx = 0; vIdx < visibleItems.length; vIdx++) {
          if (isPointInBounds(getNodeBounds(rowRefs.current[vIdx]), ev.col, ev.row)) {
            const actualIdx = startIdx + vIdx;
            setSelectedIndex(actualIdx);
            activateItem(actualIdx, 1, true);
            return;
          }
        }
      }
    },
    { isActive: isFocused }
  );

  useInput(
    (input, key) => {
      if (!isFocused) return;
      if (key.escape || input === 'b') {
        onBack();
        return;
      }
      if (key.upArrow || input === 'k') {
        setSelectedIndex((i) => Math.max(0, i - 1));
      } else if (key.downArrow || input === 'j') {
        setSelectedIndex((i) => Math.min(menuItems.length - 1, i + 1));
      } else if (key.return || input === ' ' || key.leftArrow || key.rightArrow) {
        activateItem(selectedIndex, key.leftArrow ? -1 : 1, key.return || input === ' ');
      }
    },
    { isActive: isFocused }
  );

  const getSettingValue = (item: (typeof menuItems)[number]) => {
    if (item.key === 'player') return <Text color={theme.sakura}>◀ {settings.player.toUpperCase()} ▶</Text>;
    if (item.key === 'skipMode') return <Text color={theme.sakura}>◀ {settings.skipMode.toUpperCase()} ▶</Text>;
    if (item.key === 'anime4k') {
      return anime4kInstalled ? (
        <Text color={settings.anime4k ? theme.mint : theme.crimson}>{settings.anime4k ? '[ON]' : '[OFF]'}</Text>
      ) : (
        <Text color={theme.slate}>[Not Installed]</Text>
      );
    }
    if (item.key === 'anime4kMode') return <Text color={theme.sakura}>◀ {settings.anime4kMode} ▶</Text>;
    if (item.key === 'animations') {
      return <Text color={settings.animations ? theme.mint : theme.crimson}>{settings.animations ? '[ON]' : '[OFF]'}</Text>;
    }
    if (item.key === 'download') return <Text color={theme.amber}>[Click/Enter]</Text>;
    if ('provKey' in item && item.provKey) {
      const enabled = settings.providers?.[item.provKey] ?? true;
      return <Text color={enabled ? theme.mint : theme.crimson}>{enabled ? '[ON]' : '[OFF]'}</Text>;
    }
    return <Text color={theme.slate}>[Esc]</Text>;
  };

  return (
    <Box width={layout.contentWidth} flexDirection="column" alignItems="center">
      <GlowBox
        width={width}
        baseColor="#06B6D4"
        glowColor="#F472B6"
        animations={settings.animations}
        paddingX={2}
        paddingY={0}
      >
        <Box justifyContent="space-between">
          <Text color={theme.cyan} bold>{GLYPHS.brand} Settings (Click or ◀▶ · auto-saved)</Text>
          <Text color={theme.slate}>{selectedIndex + 1}/{menuItems.length}</Text>
        </Box>
        <Text color={theme.slate}>{'─'.repeat(Math.max(20, width - 6))}</Text>

        {visibleItems.map((item, vIdx) => {
          const idx = startIdx + vIdx;
          const active = idx === selectedIndex;
          return (
            <Box
              key={item.key}
              ref={(el) => {
                rowRefs.current[vIdx] = el;
              }}
              justifyContent="space-between"
            >
              <Text color={active ? theme.cyan : theme.silver} bold={active}>
                {active ? `${GLYPHS.cursor} ` : '  '}
                {item.label}
              </Text>
              <Text>{getSettingValue(item)}</Text>
            </Box>
          );
        })}

        {downloadStatus ? (
          <Box marginTop={1}>
            <Text color={downloadStatus.startsWith('✓') ? theme.mint : downloadStatus.startsWith('✗') ? theme.crimson : theme.cyan}>
              {downloadStatus}
            </Text>
          </Box>
        ) : null}
      </GlowBox>
    </Box>
  );
}
