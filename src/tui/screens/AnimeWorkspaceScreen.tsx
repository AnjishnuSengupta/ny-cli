import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import type { AnimeInfo, EpisodeEntry, HistoryEntry, ListItem, Settings } from '../../types.js';
import type { TerminalLayout } from '../hooks/useTerminalSize.js';
import {
  formatTimeUntilAiring,
  getAnimeDisplayTitle,
  GLYPHS,
  renderScore,
  theme,
  truncate,
  wrapText,
} from '../theme.js';
import { getWatchPercentage, getWatchProgress, isEpisodeDownloaded } from '../../services/storage.js';
import { formatTimestamp } from '../../../bin/lib/mpv-tracker.mjs';
import { AnimeArtwork } from '../components/AnimeArtwork.js';
import { SelectableList } from '../components/SelectableList.js';
import { GlowBox } from '../components/AnimeEffects.js';
import { PillButton } from '../components/Clickable.js';

interface AnimeWorkspaceScreenProps {
  layout: TerminalLayout;
  animeInfo: AnimeInfo;
  audioType: 'sub' | 'dub';
  history: HistoryEntry[];
  settings: Settings;
  inMyList: boolean;
  isFocused: boolean;
  onToggleAudio: () => void;
  onPlayEpisode: (ep: { id?: string; episodeId?: string; number: number; label: string }) => void;
  onWatchParty?: (ep: { id?: string; episodeId?: string; number: number; label: string }) => void;
  onDownloadEpisode: (ep: { id?: string; episodeId?: string; number: number; label: string }) => void;
  onDownloadAll: (eps: Array<{ id?: string; episodeId?: string; number: number; label: string }>) => void;
  onToggleMyList: () => void;
  onPlayTrailer: () => void;
  onBack: () => void;
}

export function AnimeWorkspaceScreen({
  layout,
  animeInfo,
  audioType,
  history,
  settings,
  inMyList,
  isFocused,
  onToggleAudio,
  onPlayEpisode,
  onWatchParty,
  onDownloadEpisode,
  onDownloadAll,
  onToggleMyList,
  onPlayTrailer,
  onBack,
}: AnimeWorkspaceScreenProps) {
  const [focusPane, setFocusPane] = useState<'episodes' | 'synopsis'>('episodes');
  const [synopsisOffset, setSynopsisOffset] = useState(0);

  const displayTitle = getAnimeDisplayTitle(animeInfo);
  const score = renderScore(animeInfo.averageScore);
  const subEps = animeInfo.episodes?.sub || [];
  const dubEps = animeInfo.episodes?.dub || [];
  const hasDub = dubEps.length > 0;
  const hasSub = subEps.length > 0;

  let rawEps: EpisodeEntry[] =
    audioType === 'dub' && hasDub
      ? dubEps
      : hasSub
        ? subEps
        : dubEps;

  if (!rawEps.length) {
    const count = animeInfo.totalEpisodes || animeInfo.stats?.episodes?.sub || 1;
    rawEps = Array.from({ length: Math.max(1, count) }, (_, idx) => ({
      id: `ep::fallback::${animeInfo.id || 'unknown'}::${idx + 1}`,
      number: idx + 1,
      title: count === 1 ? displayTitle : `Episode ${idx + 1}`,
    }));
  }

  // Deduplicate and sort ascending
  const seenNums = new Set<number>();
  const cleanEps = rawEps
    .map((e, idx) => ({
      id: e.id || e.episodeId,
      episodeId: e.episodeId || e.id,
      number: e.number || idx + 1,
      title: e.title,
    }))
    .filter((e) => {
      if (seenNums.has(e.number)) return false;
      seenNums.add(e.number);
      return true;
    })
    .sort((a, b) => a.number - b.number);

  const histEntry = history.find((h) => h.id === animeInfo.id);

  const episodeItems: ListItem[] = cleanEps.map((e) => {
    const prog = getWatchProgress(animeInfo.id, e.number);
    const pct = prog ? getWatchPercentage(prog.watchTime, prog.duration) : 0;
    const local = isEpisodeDownloaded(displayTitle, e.number, settings);
    const isLast = histEntry?.episode === e.number;

    const tags: string[] = [];
    if (local) tags.push('LOCAL');
    if (pct >= 95) tags.push(`${GLYPHS.check} Watched`);
    else if (pct > 0) tags.push(`${GLYPHS.play} ${prog && prog.watchTime > 2 ? `${formatTimestamp(prog.watchTime)} · ` : ''}${pct}%`);
    else if (prog && prog.watchTime > 2) tags.push(`${GLYPHS.play} ${formatTimestamp(prog.watchTime)}`);
    else if (isLast) tags.push('Last');

    return {
      id: e.id || `ep-${e.number}`,
      episodeId: e.episodeId,
      number: e.number,
      label: `Ep ${e.number}${e.title && !e.title.includes('Episode') ? `: ${e.title}` : ''}`,
      rightMeta: tags.join(' · '),
    };
  });

  const isSplit = layout.mode !== 'compact';
  const infoWidth = isSplit ? Math.max(32, Math.floor(layout.contentWidth * 0.46)) : layout.contentWidth;
  const epWidth = isSplit ? Math.max(30, layout.contentWidth - infoWidth - 2) : layout.contentWidth;
  const synopsisWidth = Math.max(20, infoWidth - 4);
  const synopsisLines = wrapText(animeInfo.synopsis || animeInfo.description || 'No synopsis available.', synopsisWidth);
  const maxSynRows = layout.mode === 'wide' ? 6 : 3;

  const isAiring = animeInfo.status === 'RELEASING' || Boolean(animeInfo.nextAiringEpisode);
  const facts = [
    animeInfo.format || 'TV',
    isAiring ? 'Airing' : animeInfo.status || 'Unknown',
    animeInfo.year ? String(animeInfo.year) : null,
    animeInfo.studios?.length ? animeInfo.studios.slice(0, 2).join(', ') : null,
  ].filter(Boolean);

  useInput(
    (input, key) => {
      if (!isFocused) return;
      if (key.tab) {
        setFocusPane((p) => (p === 'episodes' ? 'synopsis' : 'episodes'));
        return;
      }
      if (input === 'a' && hasDub) {
        onToggleAudio();
        return;
      }
      if (input === 'm') {
        onToggleMyList();
        return;
      }
      if (input === 't') {
        onPlayTrailer();
        return;
      }
      if (input === 'A') {
        onDownloadAll(cleanEps.map((e) => ({ ...e, label: `Episode ${e.number}` })));
        return;
      }
      if (focusPane === 'synopsis') {
        if (key.escape || input === 'b') {
          onBack();
        } else if (key.upArrow || input === 'k') {
          setSynopsisOffset((s) => Math.max(0, s - 1));
        } else if (key.downArrow || input === 'j') {
          setSynopsisOffset((s) => Math.min(Math.max(0, synopsisLines.length - maxSynRows), s + 1));
        }
      }
    },
    { isActive: isFocused }
  );

  const infoPanel = (
    <GlowBox
      width={infoWidth}
      baseColor={focusPane === 'synopsis' ? '#F59E0B' : '#F472B6'}
      glowColor="#8B5CF6"
      active={focusPane === 'synopsis'}
      animations={settings.animations}
      paddingX={1}
      marginRight={isSplit ? 2 : 0}
    >
      <Box flexDirection="column">
      <Box flexDirection="row">
        {layout.rows >= 22 ? (
          <Box marginRight={1} flexShrink={0}>
            <AnimeArtwork
              title={displayTitle}
              imageUrl={animeInfo.poster}
              width={layout.mode === 'wide' ? 20 : 16}
              height={layout.mode === 'wide' ? 10 : 8}
            />
          </Box>
        ) : null}
        <Box flexDirection="column" flexGrow={1}>
          <Text color={theme.sakura} bold wrap="wrap">{truncate(displayTitle, Math.max(16, infoWidth - 24))}</Text>
          {animeInfo.titles?.romaji && animeInfo.titles.romaji !== displayTitle ? (
            <Text color={theme.cyan} dimColor wrap="wrap">{truncate(animeInfo.titles.romaji, Math.max(16, infoWidth - 24))}</Text>
          ) : null}
          <Text color={theme.amber} wrap="wrap">{facts.join(' · ')}</Text>
          <Text>
            <Text color={theme.amber}>{score.glyphs} </Text>
            <Text color={theme.ink} bold>{score.text}</Text>
          </Text>
          {animeInfo.nextAiringEpisode ? (
            <Text color={theme.mint}>
              Ep {animeInfo.nextAiringEpisode.episode} {formatTimeUntilAiring(animeInfo.nextAiringEpisode.timeUntilAiring)}
            </Text>
          ) : null}
          {animeInfo.genres?.length ? (
            <Text color={theme.silver} wrap="wrap">{animeInfo.genres.slice(0, 4).join(' • ')}</Text>
          ) : null}
        </Box>
      </Box>

      {/* Synopsis */}
      <Box flexDirection="column" marginTop={0}>
        <Box justifyContent="space-between">
          <Text color={theme.violet} bold>Synopsis</Text>
          <Box>
            {synopsisLines.length > maxSynRows ? (
              <>
                <PillButton
                  label="▲"
                  color={theme.slate}
                  onClick={() => setSynopsisOffset((s) => Math.max(0, s - 1))}
                  active={isFocused}
                />
                <Box marginLeft={1}>
                  <PillButton
                    label="▼"
                    color={theme.slate}
                    onClick={() => setSynopsisOffset((s) => Math.min(Math.max(0, synopsisLines.length - maxSynRows), s + 1))}
                    active={isFocused}
                  />
                </Box>
              </>
            ) : (
              <Text color={theme.slate}>Tab: {focusPane === 'synopsis' ? 'episodes' : 'synopsis'}</Text>
            )}
          </Box>
        </Box>
        {synopsisLines.slice(synopsisOffset, synopsisOffset + maxSynRows).map((line, idx) => (
          <Text key={idx} color={theme.ink}>{line}</Text>
        ))}
      </Box>
      </Box>

      {/* Clickable Action Pills */}
      <Box marginTop={1} justifyContent="space-between">
        <Box>
          <PillButton
            label={hasDub ? `${audioType.toUpperCase()} ⇄` : audioType.toUpperCase()}
            color={audioType === 'dub' ? theme.sakura : theme.cyan}
            onClick={hasDub ? onToggleAudio : undefined}
            active={isFocused}
          />
          <Box marginLeft={1}>
            <PillButton
              label={inMyList ? `${GLYPHS.starFull} Saved` : `${GLYPHS.starEmpty} Save`}
              color={inMyList ? theme.amber : theme.silver}
              onClick={onToggleMyList}
              active={isFocused}
            />
          </Box>
        </Box>
        <Box>
          {(animeInfo.trailer?.id || animeInfo.trailer?.url) ? (
            <Box marginRight={1}>
              <PillButton label="▶ Trailer" color={theme.cyan} onClick={onPlayTrailer} active={isFocused} />
            </Box>
          ) : null}
          {onWatchParty && cleanEps[0] ? (
            <Box marginRight={1}>
              <PillButton
                label="Watch Party"
                color={theme.mint}
                onClick={() => onWatchParty({ ...cleanEps[0], label: `Episode ${cleanEps[0].number}` })}
                active={isFocused}
              />
            </Box>
          ) : null}
          <PillButton
            label="⬇ All"
            color={theme.violet}
            onClick={() => onDownloadAll(cleanEps.map((e) => ({ ...e, label: `Episode ${e.number}` })))}
            active={isFocused}
          />
        </Box>
      </Box>
    </GlowBox>
  );

  const epListPanel = (
    <SelectableList
      items={episodeItems}
      onSelect={(item) =>
        onPlayEpisode({
          id: item.id,
          episodeId: item.episodeId,
          number: item.number || 1,
          label: item.label,
        })
      }
      onAction={(act, item) => {
        if (act === 'd') {
          onDownloadEpisode({
            id: item.id,
            episodeId: item.episodeId,
            number: item.number || 1,
            label: item.label,
          });
        } else if (act === 'f' && onWatchParty) {
          onWatchParty({
            id: item.id,
            episodeId: item.episodeId,
            number: item.number || 1,
            label: item.label,
          });
        }
      }}
      onBack={onBack}
      title={`${GLYPHS.play} Episodes (${audioType.toUpperCase()} · ${episodeItems.length})`}
      subtitle="Click/Enter: play · f: watch party · d: download · /: jump"
      accentColor={theme.cyan}
      width={epWidth}
      maxRows={isSplit ? Math.min(14, layout.listRows) : Math.max(5, layout.listRows - 7)}
      focused={isFocused && focusPane === 'episodes'}
      showNumbers={false}
      enableFilter={true}
      filterPlaceholder="Press / to jump to episode number…"
      animations={settings.animations}
    />
  );

  return (
    <Box width={layout.contentWidth} flexDirection={isSplit ? 'row' : 'column'} alignItems={isSplit ? 'flex-start' : undefined}>
      {infoPanel}
      {epListPanel}
    </Box>
  );
}
