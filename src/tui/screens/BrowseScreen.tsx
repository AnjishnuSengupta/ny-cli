import React, { useState } from 'react';
import { Box } from 'ink';
import type { ListItem } from '../../types.js';
import type { TerminalLayout } from '../hooks/useTerminalSize.js';
import { GLYPHS, theme } from '../theme.js';
import { InspectorPane } from '../components/InspectorPane.js';
import { SelectableList } from '../components/SelectableList.js';

export const BROWSE_CATEGORIES: ListItem[] = [
  { value: 'trending', label: 'Trending Now', icon: GLYPHS.bolt, badge: 'Hot' },
  { value: 'popular-season', label: 'Popular This Season', icon: GLYPHS.starFull, badge: 'Season' },
  { value: 'top-rated', label: 'Top Rated', icon: GLYPHS.starFull, badge: 'Classics' },
  { value: 'airing', label: 'Currently Airing', icon: GLYPHS.play, badge: 'Weekly' },
  { value: 'upcoming', label: 'Upcoming', icon: GLYPHS.hollow, badge: 'Soon' },
  { value: 'movies', label: 'Anime Movies', icon: GLYPHS.bullet, badge: 'Film' },
  { value: 'genre', label: 'By Genre', icon: GLYPHS.bullet, badge: 'Tags' },
  { value: 'season', label: 'By Season & Year', icon: GLYPHS.bullet, badge: 'Archive' },
  { value: 'surprise', label: 'Surprise Me', icon: GLYPHS.brand, badge: 'Lucky' },
];

export const SEASON_OPTIONS: ListItem[] = [
  { value: 'SPRING-2026', label: 'Spring 2026 (Current)', icon: GLYPHS.starFull },
  { value: 'WINTER-2026', label: 'Winter 2026', icon: GLYPHS.bullet },
  { value: 'FALL-2025', label: 'Fall 2025', icon: GLYPHS.bullet },
  { value: 'SUMMER-2025', label: 'Summer 2025', icon: GLYPHS.bullet },
  { value: 'SPRING-2025', label: 'Spring 2025', icon: GLYPHS.bullet },
  { value: 'WINTER-2025', label: 'Winter 2025', icon: GLYPHS.bullet },
  { value: 'FALL-2024', label: 'Fall 2024', icon: GLYPHS.bullet },
  { value: 'SUMMER-2024', label: 'Summer 2024', icon: GLYPHS.bullet },
  { value: 'SPRING-2024', label: 'Spring 2024', icon: GLYPHS.bullet },
  { value: 'WINTER-2024', label: 'Winter 2024', icon: GLYPHS.bullet },
];

interface BrowseResultsProps {
  layout: TerminalLayout;
  title: string;
  items: ListItem[];
  page: number;
  source: string;
  canSort: boolean;
  isFocused: boolean;
  showInspectorDrawer: boolean;
  isInMyListFn: (id: string) => boolean;
  onSelectAnime: (item: ListItem) => void;
  onNextPage: () => void;
  onPrevPage: () => void;
  onSortToggle: () => void;
  onToggleMyListItem: (item: ListItem) => void;
  onBack: () => void;
}

export function BrowseResultsScreen({
  layout,
  title,
  items,
  page,
  source,
  canSort,
  isFocused,
  showInspectorDrawer,
  isInMyListFn,
  onSelectAnime,
  onNextPage,
  onPrevPage,
  onSortToggle,
  onToggleMyListItem,
  onBack,
}: BrowseResultsProps) {
  const [highlighted, setHighlighted] = useState<ListItem | undefined>(items[0]);
  const leftWidth = layout.showInspector ? layout.leftPaneWidth : layout.contentWidth;

  if (layout.mode === 'compact' && showInspectorDrawer && highlighted) {
    return (
      <Box width={layout.contentWidth}>
        <InspectorPane
          item={highlighted}
          layout={layout}
          inMyList={Boolean(highlighted.id && isInMyListFn(highlighted.id))}
        />
      </Box>
    );
  }

  return (
    <Box width={layout.contentWidth} flexDirection="row" alignItems="flex-start">
      <Box width={leftWidth} marginRight={layout.showInspector ? 2 : 0}>
        <SelectableList
          items={items}
          onSelect={onSelectAnime}
          onHighlight={(item) => setHighlighted(item)}
          onBack={onBack}
          onAction={(act, item) => {
            if (act === 'n') onNextPage();
            else if (act === 'p') onPrevPage();
            else if (act === 's' && canSort) onSortToggle();
            else if (act === 'm') onToggleMyListItem(item);
          }}
          title={`${title} · Page ${page}`}
          subtitle={`Source: ${source || 'auto'} · n/p: page${canSort ? ' · s: sort' : ''} · m: bookmark`}
          accentColor={theme.violet}
          width={leftWidth}
          maxRows={Math.min(14, layout.listRows)}
          focused={isFocused}
        />
      </Box>

      {layout.showInspector ? (
        <InspectorPane
          item={highlighted}
          layout={layout}
          inMyList={Boolean(highlighted?.id && isInMyListFn(highlighted.id))}
          onWatchItem={onSelectAnime}
          onToggleSave={onToggleMyListItem}
        />
      ) : null}
    </Box>
  );
}
