import React, { useEffect, useState } from 'react';
import { Box, Text } from 'ink';
import type { StatusState } from '../../types.js';
import type { TerminalLayout } from '../hooks/useTerminalSize.js';
import { GLYPHS, NEKO_MOODS, theme, truncate } from '../theme.js';
import { PillButton } from './Clickable.js';

const SPINNER_FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

function MiniSpinner({ active }: { active: boolean }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setFrame((f) => (f + 1) % SPINNER_FRAMES.length), 80);
    return () => clearInterval(t);
  }, [active]);
  if (!active) return null;
  return <Text color={theme.sakura} bold>{SPINNER_FRAMES[frame]} </Text>;
}

interface KeybindFooterProps {
  status: StatusState;
  hints: string;
  layout: TerminalLayout;
  animations: boolean;
  onQuit?: () => void;
  onHelp?: () => void;
}

export function KeybindFooter({ status, hints, layout, animations, onQuit, onHelp }: KeybindFooterProps) {
  const statusColor =
    status.type === 'error'
      ? theme.crimson
      : status.type === 'warning'
        ? theme.amber
        : status.type === 'success'
          ? theme.mint
          : theme.cyan;

  const mood =
    status.loading
      ? NEKO_MOODS.loading
      : status.type === 'error'
        ? NEKO_MOODS.error
        : status.type === 'success'
          ? NEKO_MOODS.happy
          : NEKO_MOODS.idle;

  return (
    <Box width={layout.contentWidth} flexDirection="column" paddingX={1}>
      <Box justifyContent="space-between">
        <Text>
          {status.loading && animations ? (
            <MiniSpinner active={true} />
          ) : (
            <Text color={statusColor} bold>{GLYPHS.brand} </Text>
          )}
          <Text color={status.type === 'error' ? theme.crimson : theme.sakura} bold>
            {mood}{' '}
          </Text>
          <Text color={status.type === 'error' ? theme.crimson : theme.ink}>
            {truncate(status.message, Math.max(16, Math.floor(layout.contentWidth * 0.52)))}
          </Text>
        </Text>
        <Box>
          {onHelp ? (
            <Box marginRight={1}>
              <PillButton label="? Help" color={theme.violet} onClick={onHelp} />
            </Box>
          ) : null}
          {onQuit ? (
            <PillButton label="✕ Quit" color={theme.slate} onClick={onQuit} />
          ) : null}
        </Box>
      </Box>
      <Text color={theme.silver} dimColor>
        {truncate(hints, layout.contentWidth - 2)}
      </Text>
    </Box>
  );
}
