import React, { useEffect, useState } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import type { ListItem } from '../../types.js';
import type { TerminalLayout } from '../hooks/useTerminalSize.js';
import { GLYPHS, theme } from '../theme.js';
import { InspectorPane } from '../components/InspectorPane.js';
import { SelectableList } from '../components/SelectableList.js';
import { GlowBox, NekoLoader } from '../components/AnimeEffects.js';
import { ClickBox, PillButton } from '../components/Clickable.js';

interface SearchScreenProps {
  layout: TerminalLayout;
  initialQuery: string;
  results: ListItem[];
  searching: boolean;
  searchError?: string;
  isFocused: boolean;
  showInspectorDrawer: boolean;
  isInMyListFn: (id: string) => boolean;
  onSearch: (query: string) => void;
  onSelectAnime: (item: ListItem) => void;
  onToggleMyListItem: (item: ListItem) => void;
  onBack: () => void;
  onInputFocusChange?: (typing: boolean) => void;
}

export function SearchScreen({
  layout,
  initialQuery,
  results,
  searching,
  searchError,
  isFocused,
  showInspectorDrawer,
  isInMyListFn,
  onSearch,
  onSelectAnime,
  onToggleMyListItem,
  onBack,
  onInputFocusChange,
}: SearchScreenProps) {
  const [query, setQuery] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery);
  const [hasSearched, setHasSearched] = useState(Boolean(initialQuery));
  const [inputFocused, setInputFocused] = useState(results.length === 0 && !initialQuery);
  const [highlighted, setHighlighted] = useState<ListItem | undefined>(results[0]);

  useEffect(() => {
    onInputFocusChange?.(inputFocused && isFocused);
  }, [inputFocused, isFocused, onInputFocusChange]);

  useEffect(() => {
    return () => {
      onInputFocusChange?.(false);
    };
  }, [onInputFocusChange]);

  useEffect(() => {
    if (results.length > 0) {
      setHighlighted(results[0]);
    }
  }, [results]);

  const submitQuery = (val: string) => {
    const trimmed = val.replace(/[\r\n]+/g, '').trim();
    if (!trimmed) return;
    setSubmittedQuery(trimmed);
    setHasSearched(true);
    setInputFocused(false);
    onSearch(trimmed);
  };

  useInput(
    (input, key) => {
      if (!isFocused) return;
      if (key.escape) {
        onBack();
        return;
      }
      if (inputFocused) {
        if (key.downArrow && results.length > 0) {
          setInputFocused(false);
        }
        return;
      }
      if (input === '/' || input === 's') {
        setInputFocused(true);
      } else if (input === 'b' || key.leftArrow) {
        onBack();
      }
    },
    { isActive: isFocused }
  );

  const leftWidth = layout.showInspector ? layout.leftPaneWidth : layout.contentWidth;

  if (layout.mode === 'compact' && showInspectorDrawer && highlighted) {
    return (
      <Box width={layout.contentWidth}>
        <InspectorPane
          item={highlighted}
          layout={layout}
          inMyList={Boolean(highlighted.id && isInMyListFn(highlighted.id))}
          onWatchItem={onSelectAnime}
          onToggleSave={onToggleMyListItem}
        />
      </Box>
    );
  }

  return (
    <Box width={layout.contentWidth} flexDirection="row" alignItems="flex-start">
      <Box width={leftWidth} flexDirection="column" marginRight={layout.showInspector ? 2 : 0}>
        {/* Search Input Bar */}
        <ClickBox onClick={() => setInputFocused(true)} active={isFocused}>
          <GlowBox
            width={leftWidth}
            baseColor={inputFocused ? '#F472B6' : '#8B5CF6'}
            glowColor="#06B6D4"
            active={inputFocused && isFocused}
            animations={true}
            paddingX={1}
          >
            <Box justifyContent="space-between">
              <Box>
                <Text color={theme.sakura} bold>{GLYPHS.brand} Search: </Text>
                {inputFocused && isFocused ? (
                  <TextInput
                    value={query}
                    onChange={(v) => setQuery(v.replace(/[\r\n]/g, ''))}
                    onSubmit={submitQuery}
                    placeholder="Title + Enter…"
                  />
                ) : (
                  <Text color={query ? theme.ink : theme.slate}>
                    {query || 'Click or / to search…'}
                  </Text>
                )}
              </Box>
              <Box>
                <Box marginRight={1}>
                  <PillButton label="Go" color={theme.mint} onClick={() => submitQuery(query)} active={isFocused} />
                </Box>
                <PillButton label="← Back" color={theme.silver} onClick={onBack} active={isFocused} />
              </Box>
            </Box>
          </GlowBox>
        </ClickBox>

        {searching ? (
          <GlowBox width={leftWidth} baseColor="#06B6D4" glowColor="#F472B6" paddingX={1} paddingY={1}>
            <NekoLoader text={`Searching for "${submittedQuery || query}"…`} animations={true} />
          </GlowBox>
        ) : searchError ? (
          <GlowBox width={leftWidth} baseColor="#EF4444" glowColor="#F59E0B" paddingX={1}>
            <Text color={theme.crimson} bold>{GLYPHS.cross} {searchError}</Text>
            <Text color={theme.silver}>Tip: Check your connection or try another title.</Text>
          </GlowBox>
        ) : (
          <SelectableList
            items={results}
            onSelect={onSelectAnime}
            onHighlight={(item) => setHighlighted(item)}
            onAction={(act, item) => {
              if (act === 'm') onToggleMyListItem(item);
            }}
            title={`Search Results${results.length ? ` (${results.length})` : ''}`}
            subtitle={results.length > 0 ? 'Click or Enter: episodes · m: save · /: new search' : undefined}
            accentColor={theme.violet}
            width={leftWidth}
            maxRows={Math.max(5, Math.min(14, layout.listRows - 2))}
            focused={isFocused && !inputFocused}
            enableFilter={false}
            emptyText={
              hasSearched
                ? `No anime found for "${submittedQuery}". Try another title.`
                : 'Type an anime title above and press Enter.'
            }
          />
        )}
      </Box>

      {layout.showInspector ? (
        <InspectorPane
          item={highlighted}
          layout={layout}
          inMyList={Boolean(highlighted?.id && isInMyListFn(highlighted.id))}
          onWatchItem={onSelectAnime}
          onToggleSave={onToggleMyListItem}
          spotlightControls={highlighted ? undefined : { index: 0, total: 0, loading: searching }}
        />
      ) : null}
    </Box>
  );
}
