import React from 'react';
import { Box, Text } from 'ink';
import type { TerminalLayout } from '../hooks/useTerminalSize.js';
import { GLYPHS, NEKO_MOODS, theme } from '../theme.js';
import { AnimatedHeroBanner, ShimmerText, WaveText } from './AnimeEffects.js';
import { PillButton } from './Clickable.js';

interface CockpitHeaderProps {
  sectionTitle: string;
  layout: TerminalLayout;
  loggedIn: boolean;
  username: string;
  activeDownloads: number;
  version: string;
  animations: boolean;
  isHome: boolean;
  onBack?: () => void;
  onSearch?: () => void;
  onOpenHelp?: () => void;
}

export function CockpitHeader({
  sectionTitle,
  layout,
  loggedIn,
  username,
  activeDownloads,
  version,
  animations,
  isHome,
  onBack,
  onSearch,
  onOpenHelp,
}: CockpitHeaderProps) {
  if (layout.mode === 'compact' && !isHome) {
    return (
      <Box width={layout.contentWidth} justifyContent="space-between" marginBottom={0}>
        <Box>
          {onBack ? <PillButton label="←" color={theme.silver} onClick={onBack} /> : null}
          <Box marginLeft={onBack ? 1 : 0}>
            <Text>
              <Text color={theme.sakura} bold>{GLYPHS.brand} NY-CLI</Text>
              <Text color={theme.slate}> › </Text>
              <Text color={theme.cyan} bold>{sectionTitle}</Text>
            </Text>
          </Box>
        </Box>
        <Box>
          {onOpenHelp ? <PillButton label="?" color={theme.violet} onClick={onOpenHelp} /> : null}
        </Box>
      </Box>
    );
  }

  if (isHome && layout.showHeroBanner) {
    return (
      <Box width={layout.contentWidth} flexDirection="column" alignItems="center" flexShrink={0}>
        <AnimatedHeroBanner animations={animations} showParticles={layout.cols >= 72} />
        {layout.rows >= 27 ? (
          <>
            <Text color={theme.cyan}>
              ⟨ {NEKO_MOODS.idle} ネコアニメ • Anime Streaming Terminal ⟩
            </Text>
            <Box justifyContent="center">
              {loggedIn ? (
                <Text>
                  <Text color={theme.sakura}>{GLYPHS.bolt} </Text>
                  <Text color={theme.cyan}>Okaeri, </Text>
                  <ShimmerText text={username} animations={animations} />
                  <Text color={theme.cyan}>!</Text>
                  <Text color={theme.slate}> · v{version}</Text>
                </Text>
              ) : (
                <Text>
                  <Text color={theme.sakura}>{GLYPHS.bolt} </Text>
                  <WaveText text="Irasshaimase! Welcome to NyAnime!" animations={animations} />
                  <Text color={theme.slate}> · v{version}</Text>
                </Text>
              )}
            </Box>
          </>
        ) : (
          <Text>
            <Text color={theme.cyan}>{NEKO_MOODS.idle} ネコアニメ  </Text>
            <WaveText
              text={loggedIn ? `Okaeri, ${username}!` : 'Welcome to NyAnime!'}
              animations={animations}
            />
            <Text color={theme.slate}> · v{version}</Text>
          </Text>
        )}
      </Box>
    );
  }

  if (isHome) {
    return (
      <Box width={layout.contentWidth} flexDirection="column" flexShrink={0}>
        <Box justifyContent="space-between">
          <Text>
            <Text color={theme.sakura} bold>{GLYPHS.brand} NY-CLI</Text>
            <Text color={theme.cyan}> {NEKO_MOODS.idle} ネコアニメ</Text>
            <Text color={theme.slate}> · v{version}</Text>
          </Text>
          <Box>
            {activeDownloads > 0 ? (
              <Box marginRight={1}>
                <Text color={theme.amber} bold>{GLYPHS.download}{activeDownloads}</Text>
              </Box>
            ) : null}
            {onOpenHelp ? <PillButton label="? Help" color={theme.violet} onClick={onOpenHelp} /> : null}
          </Box>
        </Box>
        {layout.rows >= 22 ? (
          <Text>
            <Text color={theme.sakura}>{GLYPHS.bolt} </Text>
            <WaveText
              text={loggedIn ? `Okaeri, ${username}! Ready to stream` : 'Irasshaimase! Welcome to NyAnime!'}
              animations={animations}
            />
          </Text>
        ) : null}
      </Box>
    );
  }

  return (
    <Box
      width={layout.contentWidth}
      justifyContent="space-between"
      borderStyle="round"
      borderColor={theme.violet}
      paddingX={1}
      marginBottom={0}
    >
      <Box>
        {onBack ? (
          <Box marginRight={1}>
            <PillButton label="← Back" color={theme.silver} onClick={onBack} />
          </Box>
        ) : null}
        <Text>
          <Text color={theme.sakura} bold>{GLYPHS.brand} NY-CLI</Text>
          <Text color={theme.slate}> › </Text>
          <Text color={theme.cyan} bold>{sectionTitle}</Text>
        </Text>
      </Box>

      <Box>
        {activeDownloads > 0 ? (
          <Box marginRight={1}>
            <Text color={theme.amber} bold>{GLYPHS.download} {activeDownloads}</Text>
          </Box>
        ) : null}
        {onSearch ? (
          <Box marginRight={1}>
            <PillButton label="Search" color={theme.sakura} onClick={onSearch} />
          </Box>
        ) : null}
        {onOpenHelp ? (
          <Box marginRight={1}>
            <PillButton label="?" color={theme.cyan} onClick={onOpenHelp} />
          </Box>
        ) : null}
        <Text color={loggedIn ? theme.mint : theme.violet}>
          {loggedIn ? `${GLYPHS.dotOn} ${username}` : NEKO_MOODS.idle}
        </Text>
      </Box>
    </Box>
  );
}
