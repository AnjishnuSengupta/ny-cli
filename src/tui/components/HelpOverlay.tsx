import React from 'react';
import { Box, Text, useInput } from 'ink';
import { GLYPHS, theme } from '../theme.js';
import { PillButton } from './Clickable.js';

interface HelpOverlayProps {
  width: number;
  onClose: () => void;
}

export function HelpOverlay({ width, onClose }: HelpOverlayProps) {
  useInput((input, key) => {
    if (key.escape || input === '?' || input === 'b' || key.return) {
      onClose();
    }
  });

  return (
    <Box
      width={Math.min(76, Math.max(40, width))}
      flexDirection="column"
      borderStyle="double"
      borderColor={theme.cyan}
      paddingX={2}
      paddingY={1}
    >
      <Box justifyContent="space-between">
        <Text color={theme.cyan} bold>{GLYPHS.brand} NY-CLI Controls & Shortcuts</Text>
        <PillButton label="✕ Close" color={theme.sakura} onClick={onClose} />
      </Box>
      <Text> </Text>
      <Text color={theme.sakura} bold>NAVIGATION & MOUSE</Text>
      <Text color={theme.silver}>  Click / Tap     Select items, buttons, toggle SUB/DUB, open [← Back]</Text>
      <Text color={theme.silver}>  Scroll Wheel    Move highlight up/down in any list or Settings</Text>
      <Text color={theme.silver}>  Esc  or  b      Go back to previous screen</Text>
      <Text color={theme.silver}>  /               Open Search or filter list</Text>
      <Text color={theme.silver}>  q               Quit NY-CLI</Text>
      <Text> </Text>
      <Text color={theme.sakura} bold>ANIME & EPISODES</Text>
      <Text color={theme.silver}>  j/k  or  ↑/↓    Move cursor (g/G top/bottom, PgUp/PgDn page)</Text>
      <Text color={theme.silver}>  Tab             Switch focus between Synopsis and Episodes</Text>
      <Text color={theme.silver}>  a               Toggle SUB / DUB inline</Text>
      <Text color={theme.silver}>  m               Add / Remove from My List</Text>
      <Text color={theme.silver}>  d  /  A         Download episode / Download all episodes</Text>
      <Text color={theme.silver}>  n  /  p  /  s   Next page / Prev page / Cycle sort (Browse)</Text>
      <Text> </Text>
      <Text color={theme.sakura} bold>CLI QUICK COMMANDS</Text>
      <Text color={theme.silver}>  ny-cli search "frieren" --json     ny-cli watch "frieren" -e 1</Text>
      <Text color={theme.silver}>  ny-cli browse trending --json      ny-cli doctor --json</Text>
    </Box>
  );
}
