import React from 'react';
import { Box, Text } from 'ink';
import type { ListItem, ProviderCandidate } from '../../types.js';
import type { TerminalLayout } from '../hooks/useTerminalSize.js';
import { GLYPHS, NEKO_MOODS, theme } from '../theme.js';
import { SelectableList } from '../components/SelectableList.js';
import { EqualizerBars, GlowBox } from '../components/AnimeEffects.js';

interface PlayingScreenProps {
  layout: TerminalLayout;
  animeTitle: string;
  episodeNumber: number;
  paused: boolean;
  providers: ProviderCandidate[];
  providerIndex: number;
  isFocused: boolean;
  animations?: boolean;
  onAction: (action: 'pause' | 'next' | 'prev' | 'download' | 'provider' | 'back') => void;
}

export function PlayingScreen({
  layout,
  animeTitle,
  episodeNumber,
  paused,
  providers,
  providerIndex,
  isFocused,
  animations = true,
  onAction,
}: PlayingScreenProps) {
  const activeProvider = providers[providerIndex];
  const nextProvider = providers.length > 1 ? providers[(providerIndex + 1) % providers.length] : null;
  const items: ListItem[] = [
    { value: 'pause', label: paused ? 'Resume Player' : 'Pause Player', icon: paused ? GLYPHS.play : GLYPHS.pause },
    { value: 'next', label: 'Next Episode', icon: GLYPHS.play },
    { value: 'prev', label: 'Previous Episode', icon: GLYPHS.hollow },
    { value: 'download', label: 'Download This Episode', icon: GLYPHS.download },
    {
      value: 'provider',
      label: nextProvider
        ? `Switch Provider -> ${nextProvider.name} (${providerIndex + 1}/${providers.length})`
        : `Single Provider (${providerIndex + 1}/${Math.max(1, providers.length)})`,
      icon: GLYPHS.brand,
    },
    { value: 'back', label: 'Back to Episodes', icon: GLYPHS.cross },
  ];

  const cardWidth = Math.min(72, layout.contentWidth);

  return (
    <Box width={layout.contentWidth} flexDirection="column" alignItems="center">
      <GlowBox
        width={cardWidth}
        baseColor="#06B6D4"
        glowColor="#F472B6"
        animations={animations}
        paddingX={2}
        paddingY={1}
        marginBottom={1}
        alignItems="center"
      >
        <Text color={theme.yellow} bold>
          {NEKO_MOODS.playing}  NOW PLAYING  {paused ? '· PAUSED' : '· LIVE'}
        </Text>
        <Text color={theme.sakura} bold>{animeTitle}</Text>
        <Text color={theme.ink}>Episode {episodeNumber}</Text>
        <Text color={theme.silver}>Source: {activeProvider?.name || 'Unknown'}</Text>
        <Box marginTop={1}>
          <EqualizerBars paused={paused} animations={animations} bars={Math.min(18, Math.floor((cardWidth - 8) / 2))} />
        </Box>
      </GlowBox>

      <SelectableList
        items={items}
        onSelect={(item) => onAction(item.value as any)}
        onBack={() => onAction('back')}
        title="Playback Controls"
        accentColor={theme.sakura}
        width={cardWidth}
        maxRows={8}
        focused={isFocused}
        enableFilter={false}
        animations={animations}
      />
    </Box>
  );
}
