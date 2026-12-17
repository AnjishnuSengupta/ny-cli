import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import { GLYPHS, theme } from '../theme.js';

export interface PaletteCommand {
  id: string;
  label: string;
  hint: string;
}

export const PALETTE_COMMANDS: PaletteCommand[] = [
  { id: 'home', label: 'Go to Home Hub', hint: 'Dashboard & Spotlight' },
  { id: 'search', label: 'Search Anime', hint: 'Find anime by title' },
  { id: 'trending', label: 'Browse: Trending Now', hint: 'Hot right now' },
  { id: 'popular', label: 'Browse: Popular This Season', hint: 'Seasonal hits' },
  { id: 'airing', label: 'Browse: Currently Airing', hint: 'Weekly releases' },
  { id: 'top-rated', label: 'Browse: Top Rated', hint: 'All-time classics' },
  { id: 'genre', label: 'Browse: By Genre', hint: 'Filter by tag' },
  { id: 'season', label: 'Browse: By Season & Year', hint: 'Seasonal archive' },
  { id: 'continue', label: 'Continue Watching', hint: 'Resume watch history' },
  { id: 'mylist', label: 'Open My List', hint: 'Bookmarked anime' },
  { id: 'downloads', label: 'Downloads Queue', hint: 'Active & finished jobs' },
  { id: 'random', label: 'Random Anime', hint: 'Play a random show' },
  { id: 'profile', label: 'Profile & Cloud Sync', hint: 'Account & sync history' },
  { id: 'settings', label: 'Settings', hint: 'Player, AniSkip, Anime4K, Providers' },
  { id: 'help', label: 'Keybindings & Help', hint: 'Shortcuts & CLI guide' },
  { id: 'quit', label: 'Quit NY-CLI', hint: 'Exit cleanly' },
];

interface CommandPaletteProps {
  width: number;
  onExecute: (commandId: string) => void;
  onClose: () => void;
}

export function CommandPalette({ width, onExecute, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);

  const matches = PALETTE_COMMANDS.filter((c) => {
    if (!query) return true;
    const q = query.toLowerCase();
    return c.label.toLowerCase().includes(q) || c.id.includes(q) || c.hint.toLowerCase().includes(q);
  });

  useInput((input, key) => {
    if (key.escape) {
      onClose();
      return;
    }
    if (key.return) {
      const target = matches[selected];
      if (target) onExecute(target.id);
      return;
    }
    if (key.upArrow) {
      setSelected((i) => Math.max(0, i - 1));
      return;
    }
    if (key.downArrow) {
      setSelected((i) => Math.min(Math.max(0, matches.length - 1), i + 1));
      return;
    }
    if (key.backspace || key.delete) {
      setQuery((q) => q.slice(0, -1));
      setSelected(0);
      return;
    }
    if (input && input.length === 1 && !key.ctrl && !key.meta) {
      setQuery((q) => q + input);
      setSelected(0);
    }
  });

  const boxWidth = Math.min(68, Math.max(38, width));
  const visible = matches.slice(0, 8);

  return (
    <Box
      width={boxWidth}
      flexDirection="column"
      borderStyle="double"
      borderColor={theme.sakura}
      paddingX={1}
    >
      <Box justifyContent="space-between">
        <Text color={theme.sakura} bold>{GLYPHS.brand} Command Palette</Text>
        <Text color={theme.slate}>Esc to close</Text>
      </Box>
      <Box marginTop={0}>
        <Text color={theme.cyan} bold>: </Text>
        <Text color={theme.ink}>{query}</Text>
        <Text color={theme.sakura}>_</Text>
      </Box>
      <Box flexDirection="column" marginTop={1}>
        {visible.length === 0 ? (
          <Text color={theme.slate}>No matching commands</Text>
        ) : (
          visible.map((cmd, idx) => {
            const active = idx === selected;
            return (
              <Box key={cmd.id} justifyContent="space-between">
                <Text color={active ? theme.ink : theme.silver} bold={active}>
                  <Text color={active ? theme.sakura : theme.slate}>{active ? `${GLYPHS.cursor} ` : '  '}</Text>
                  {cmd.label}
                </Text>
                <Text color={theme.slate}>{cmd.hint}</Text>
              </Box>
            );
          })
        )}
      </Box>
    </Box>
  );
}
