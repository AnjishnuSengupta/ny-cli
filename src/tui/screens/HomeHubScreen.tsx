import React, { useEffect, useState } from 'react';
import { Box, Text, useInput } from 'ink';
import type { AnimeSummary, HistoryEntry, ListItem, Settings } from '../../types.js';
import type { TerminalLayout } from '../hooks/useTerminalSize.js';
import { getAnimeDisplayTitle, GLYPHS, theme, truncate } from '../theme.js';
import { getWatchPercentage, getWatchProgress } from '../../services/storage.js';
import { formatTimestamp } from '../../../bin/lib/mpv-tracker.mjs';
import { InspectorPane } from '../components/InspectorPane.js';
import { SelectableList } from '../components/SelectableList.js';
import { GlowBox } from '../components/AnimeEffects.js';
import { ClickBox } from '../components/Clickable.js';

interface HomeHubScreenProps {
  layout: TerminalLayout;
  history: HistoryEntry[];
  trending: AnimeSummary[];
  loadingFeed: boolean;
  showInspectorDrawer: boolean;
  isFocused: boolean;
  settings: Settings;
  loggedIn: boolean;
  username: string;
  activeDownloads: number;
  isInMyListFn: (id: string) => boolean;
  onSelectAnime: (item: ListItem) => void;
  onResumeHistory: (entry: HistoryEntry) => void;
  onQuickAction: (action: 'search' | 'browse' | 'random' | 'continue' | 'mylist' | 'downloads' | 'profile' | 'settings' | 'help' | 'quit') => void;
  onToggleMyListItem: (item: ListItem) => void;
}

export function HomeHubScreen({
  layout,
  history,
  trending,
  loadingFeed,
  showInspectorDrawer,
  isFocused,
  settings,
  loggedIn,
  activeDownloads,
  isInMyListFn,
  onSelectAnime,
  onResumeHistory,
  onQuickAction,
  onToggleMyListItem,
}: HomeHubScreenProps) {
  const [spotlightIndex, setSpotlightIndex] = useState(0);

  const menuItems: ListItem[] = [
    ...(loggedIn ? [{ value: 'nav:profile', label: 'Profile & Cloud Sync', icon: '☾' }] : []),
    ...(history.length > 0 ? [{ value: 'nav:continue', label: 'Continue Watching', icon: '▶', badge: `${history.length}` }] : []),
    { value: 'nav:search', label: 'Search Anime', icon: '⌕', badge: '/' },
    { value: 'nav:browse', label: 'Browse & Discover', icon: '❖' },
    { value: 'nav:mylist', label: 'My List', icon: '★' },
    { value: 'nav:downloads', label: 'Downloads', icon: '⬇', badge: activeDownloads > 0 ? `${activeDownloads} active` : undefined },
    { value: 'nav:random', label: 'Random Anime', icon: '✦' },
    { value: 'nav:settings', label: 'Settings', icon: '⚙' },
    ...(!loggedIn ? [{ value: 'nav:profile', label: 'Login / Cloud Sync', icon: '☾' }] : []),
    { value: 'nav:help', label: 'Controls & Help', icon: '?' },
    { value: 'nav:quit', label: 'Exit', icon: '✕' },
  ];

  const trendingItems: ListItem[] = trending.slice(0, 10).map((a) => {
    const title = getAnimeDisplayTitle(a);
    return {
      id: a.id,
      label: title,
      badge: a.averageScore ? `★ ${a.averageScore}%` : a.format || undefined,
      imageUrl: a.poster || a.artwork,
      meta: a,
    };
  });

  useEffect(() => {
    if (!settings.animations || trendingItems.length <= 1) return;
    const t = setInterval(() => {
      setSpotlightIndex((i) => (i + 1) % trendingItems.length);
    }, 6000);
    return () => clearInterval(t);
  }, [settings.animations, trendingItems.length]);

  const spotlightItem = trendingItems.length > 0
    ? trendingItems[spotlightIndex % trendingItems.length]
    : undefined;

  const latest = history[0];
  const latestProg = latest ? getWatchProgress(latest.id, latest.episode) : null;
  const latestWatchTime = latestProg?.watchTime || latest?.watchTime || 0;
  const latestDuration = latestProg?.duration || latest?.duration || 0;
  const latestPct = getWatchPercentage(latestWatchTime, latestDuration);
  const latestTimeLabel = latestWatchTime > 2
    ? latestDuration > 0
      ? `${formatTimestamp(latestWatchTime)} / ${formatTimestamp(latestDuration)}`
      : formatTimestamp(latestWatchTime)
    : '';

  useInput(
    (input) => {
      if (!isFocused) return;
      if (input === 'r' && latest) {
        onResumeHistory(latest);
      } else if (input === 'x') {
        onQuickAction('random');
      } else if (input === 's' || input === '/') {
        onQuickAction('search');
      } else if (input === ' ' && trendingItems.length > 1) {
        setSpotlightIndex((i) => (i + 1) % trendingItems.length);
      } else if (input === 'w' && spotlightItem) {
        onSelectAnime(spotlightItem);
      } else if (input === 'm' && spotlightItem) {
        onToggleMyListItem(spotlightItem);
      }
    },
    { isActive: isFocused }
  );

  const leftWidth = layout.showInspector ? layout.leftPaneWidth : layout.contentWidth;
  const compactResume = layout.paneHeight < 18;
  const resumeRows = latest ? (compactResume ? 1 : (latestPct > 0 ? 4 : 3)) : 0;
  const bodyBudget = Math.max(8, layout.paneHeight - resumeRows);
  const listMaxRows = Math.max(5, Math.min(menuItems.length, bodyBudget - 3));

  if (layout.mode === 'compact' && showInspectorDrawer && spotlightItem) {
    return (
      <Box width={layout.contentWidth}>
        <InspectorPane
          item={spotlightItem}
          layout={layout}
          inMyList={Boolean(spotlightItem.id && isInMyListFn(spotlightItem.id))}
          animations={settings.animations}
          spotlightControls={{
            index: spotlightIndex % Math.max(1, trendingItems.length),
            total: trendingItems.length,
            loading: loadingFeed,
            onNext: () => setSpotlightIndex((i) => (i + 1) % Math.max(1, trendingItems.length)),
            onWatch: onSelectAnime,
            onToggleSave: onToggleMyListItem,
            onOpenSearch: () => onQuickAction('search'),
          }}
        />
      </Box>
    );
  }

  return (
    <Box width={layout.contentWidth} flexDirection="column">
      {latest ? (
        compactResume ? (
          <ClickBox onClick={() => onResumeHistory(latest)} active={isFocused} justifyContent="space-between" width={layout.contentWidth}>
            <Text>
              <Text color={theme.mint} bold>{GLYPHS.play} CONTINUE </Text>
              <Text color={theme.ink} bold>{truncate(latest.title, Math.max(12, layout.contentWidth - 36))}</Text>
              <Text color={theme.cyan}> · Ep {latest.episode}{latestPct > 0 ? ` (${latestPct}%)` : ''}</Text>
            </Text>
            <Text color={theme.amber} bold>[▶ Resume]</Text>
          </ClickBox>
        ) : (
          <ClickBox onClick={() => onResumeHistory(latest)} active={isFocused}>
            <GlowBox
              width={layout.contentWidth}
              baseColor="#22C55E"
              glowColor="#06B6D4"
              animations={settings.animations}
              paddingX={1}
              marginBottom={0}
            >
              <Box justifyContent="space-between">
                <Text>
                  <Text color={theme.mint} bold>{GLYPHS.play} CONTINUE  </Text>
                  <Text color={theme.ink} bold>{truncate(latest.title, Math.max(16, layout.contentWidth - 46))}</Text>
                  <Text color={theme.cyan}> · Ep {latest.episode} ({latest.category.toUpperCase()})</Text>
                </Text>
                <Text color={theme.amber} bold>[▶ Resume]</Text>
              </Box>
              {latestPct > 0 ? (
                <Text>
                  <Text color={theme.sakura}>
                    {'█'.repeat(Math.round(latestPct / 5)) + '░'.repeat(20 - Math.round(latestPct / 5))}
                  </Text>
                  <Text color={theme.silver}> {latestPct}%{latestTimeLabel ? ` · ${latestTimeLabel}` : ''}{latestPct >= 90 ? ' · Ready for next' : ''}</Text>
                </Text>
              ) : latestTimeLabel ? (
                <Text color={theme.silver}>Saved at {latestTimeLabel}</Text>
              ) : null}
            </GlowBox>
          </ClickBox>
        )
      ) : null}

      <Box width={layout.contentWidth} flexDirection="row" alignItems="flex-start">
        <Box width={leftWidth} marginRight={layout.showInspector ? 2 : 0} flexDirection="column">
          <SelectableList
            items={menuItems}
            onSelect={(item) => {
              if (item.value?.startsWith('nav:')) {
                onQuickAction(item.value.slice(4) as any);
              }
            }}
            title={`${GLYPHS.brand} Anime Menu`}
            accentColor={theme.cyan}
            width={leftWidth}
            maxRows={listMaxRows}
            focused={isFocused}
            enableFilter={false}
            animations={settings.animations}
          />
        </Box>

        {layout.showInspector ? (
          <InspectorPane
            item={spotlightItem}
            layout={layout}
            maxHeight={bodyBudget}
            inMyList={Boolean(spotlightItem?.id && isInMyListFn(spotlightItem.id))}
            animations={settings.animations}
            spotlightControls={{
              index: spotlightIndex % Math.max(1, trendingItems.length),
              total: trendingItems.length,
              loading: loadingFeed,
              onNext: () => setSpotlightIndex((i) => (i + 1) % Math.max(1, trendingItems.length)),
              onWatch: onSelectAnime,
              onToggleSave: onToggleMyListItem,
              onOpenSearch: () => onQuickAction('search'),
            }}
          />
        ) : null}
      </Box>
    </Box>
  );
}
