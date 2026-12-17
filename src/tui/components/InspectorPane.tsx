import React from 'react';
import { Box, Text } from 'ink';
import type { ListItem, Settings } from '../../types.js';
import type { TerminalLayout } from '../hooks/useTerminalSize.js';
import { GLYPHS, NEKO_MOODS, renderScore, theme, truncate, wrapText } from '../theme.js';
import { AnimeArtwork } from './AnimeArtwork.js';
import { GlowBox, NekoLoader } from './AnimeEffects.js';
import { PillButton } from './Clickable.js';

interface InspectorPaneProps {
  item: ListItem | undefined;
  layout: TerminalLayout;
  inMyList?: boolean;
  historyBadge?: string;
  height?: number;
  maxHeight?: number;
  settings?: Settings;
  loggedIn?: boolean;
  username?: string;
  animations?: boolean;
  spotlightControls?: {
    index: number;
    total: number;
    loading?: boolean;
    onNext?: () => void;
    onWatch?: (item: ListItem) => void;
    onToggleSave?: (item: ListItem) => void;
    onOpenSearch?: () => void;
  };
  onWatchItem?: (item: ListItem) => void;
  onToggleSave?: (item: ListItem) => void;
}

export function InspectorPane({
  item,
  layout,
  inMyList,
  historyBadge,
  maxHeight,
  animations = true,
  spotlightControls,
  onWatchItem,
  onToggleSave,
}: InspectorPaneProps) {
  const width = layout.rightPaneWidth;
  const innerWidth = Math.max(20, width - 4);

  if (!item || !item.id) {
    return (
      <GlowBox
        width={width}
        baseColor="#8B5CF6"
        glowColor="#F472B6"
        animations={animations}
        paddingX={1}
        paddingY={1}
        alignItems="center"
      >
        <NekoLoader
          text={spotlightControls?.loading ? 'Summoning spotlight feed…' : 'Nyaa~ Pick or search an anime!'}
          animations={animations}
        />
        <Box marginTop={1}>
          <Text color={theme.slate} dimColor>
            {NEKO_MOODS.happy} Ready when you are
          </Text>
        </Box>
        {spotlightControls?.onOpenSearch ? (
          <Box marginTop={1}>
            <PillButton label="Search Anime" color={theme.sakura} onClick={spotlightControls.onOpenSearch} />
          </Box>
        ) : null}
      </GlowBox>
    );
  }

  const meta = item.meta;
  const score = renderScore(meta?.averageScore);
  const subCount = typeof meta?.episodes === 'object'
    ? (Array.isArray(meta.episodes.sub) ? meta.episodes.sub.length : meta.episodes.sub)
    : undefined;
  const dubCount = typeof meta?.episodes === 'object'
    ? (Array.isArray(meta.episodes.dub) ? meta.episodes.dub.length : meta.episodes.dub)
    : undefined;

  const facts = [
    meta?.format,
    meta?.year ? String(meta.year) : undefined,
    meta?.status,
    subCount !== undefined ? `SUB ${subCount}` : undefined,
    dubCount ? `DUB ${dubCount}` : undefined,
  ].filter(Boolean);

  const budget = maxHeight ?? layout.paneHeight;
  const showArt = layout.rows >= 20 && budget >= 12;
  const showFullDetails = budget >= 16;
  const fixedRowsUsed =
    2 + // card border
    1 + // header
    1 + // title
    1 + // facts or score
    (showFullDetails ? (meta?.averageScore !== undefined ? 1 : 0) + (meta?.genres?.length ? 1 : 0) + (historyBadge ? 1 : 0) : 0) +
    1;  // action buttons
  const artHeight = showArt ? Math.min(layout.artworkHeight, Math.max(5, budget - fixedRowsUsed)) : 0;
  const synopsisBudget = showFullDetails ? Math.max(0, Math.min(layout.mode === 'wide' ? 3 : 2, budget - fixedRowsUsed - artHeight)) : 0;
  const synopsisLines = (synopsisBudget > 0 && (meta?.synopsis || meta?.description))
    ? wrapText(meta.synopsis || meta.description || '', innerWidth).slice(0, synopsisBudget)
    : [];

  const watchHandler = spotlightControls?.onWatch || onWatchItem;
  const saveHandler = spotlightControls?.onToggleSave || onToggleSave;

  return (
    <GlowBox
      width={width}
      baseColor="#EC4899"
      glowColor="#8B5CF6"
      animations={animations}
      paddingX={1}
    >
      <Box justifyContent="space-between">
        <Text color={theme.sakura} bold>
          {spotlightControls
            ? `${GLYPHS.starFull} SPOTLIGHT (${spotlightControls.index + 1}/${spotlightControls.total})`
            : `${GLYPHS.brand} ANIME CARD`}
        </Text>
        <Text color={inMyList ? theme.amber : theme.slate}>
          {inMyList ? `${GLYPHS.starFull} Saved` : `${GLYPHS.starEmpty}`}
        </Text>
      </Box>

      {showArt ? (
        <Box justifyContent="center" marginTop={0}>
          <AnimeArtwork
            title={item.label}
            imageUrl={item.imageUrl}
            width={Math.min(innerWidth, layout.artworkWidth)}
            height={artHeight}
          />
        </Box>
      ) : null}

      <Box marginTop={0} flexDirection="column">
        <Text color={theme.ink} bold>
          {truncate(item.label, innerWidth)}
        </Text>

        {showFullDetails ? (
          <>
            {facts.length > 0 ? (
              <Text color={theme.cyan}>{truncate(facts.join(' · '), innerWidth)}</Text>
            ) : item.badge ? (
              <Text color={theme.cyan}>{truncate(item.badge, innerWidth)}</Text>
            ) : null}

            {meta?.averageScore !== undefined ? (
              <Text>
                <Text color={theme.yellow}>{score.glyphs} </Text>
                <Text color={theme.violet}>{score.bar} </Text>
                <Text color={theme.ink} bold>{score.text}</Text>
              </Text>
            ) : null}

            {meta?.genres?.length ? (
              <Text color={theme.silver}>{truncate(meta.genres.slice(0, 4).join(' • '), innerWidth)}</Text>
            ) : null}

            {historyBadge ? (
              <Text color={theme.mint} bold>{GLYPHS.play} {truncate(historyBadge, innerWidth - 2)}</Text>
            ) : null}
          </>
        ) : (
          <Text color={theme.cyan}>
            {truncate([facts[0], facts[1], meta?.averageScore !== undefined ? `★ ${meta.averageScore}%` : item.badge].filter(Boolean).join(' · '), innerWidth)}
          </Text>
        )}

        {synopsisLines.length > 0 ? (
          <Box flexDirection="column" marginTop={0}>
            {synopsisLines.map((line, i) => (
              <Text key={i} color={theme.silver} dimColor>{line}</Text>
            ))}
          </Box>
        ) : null}
      </Box>

      <Box marginTop={0} justifyContent="space-between">
        <Box>
          {watchHandler ? (
            <Box marginRight={1}>
              <PillButton label={`${GLYPHS.play} Watch`} color={theme.mint} onClick={() => watchHandler(item)} />
            </Box>
          ) : null}
          {saveHandler ? (
            <Box marginRight={1}>
              <PillButton
                label={inMyList ? `${GLYPHS.starFull} Saved` : `${GLYPHS.starEmpty} Save`}
                color={theme.amber}
                onClick={() => saveHandler(item)}
              />
            </Box>
          ) : null}
        </Box>
        {spotlightControls?.onNext && spotlightControls.total > 1 ? (
          <PillButton label="↻ Next" color={theme.cyan} onClick={spotlightControls.onNext} />
        ) : null}
      </Box>
    </GlowBox>
  );
}
