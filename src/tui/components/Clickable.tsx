import React, { useRef } from 'react';
import { Box, Text, type DOMElement } from 'ink';
import { useBoxClick, type TerminalMouseEvent } from '../hooks/useTerminalMouse.js';
import { theme } from '../theme.js';

interface ClickBoxProps {
  onClick?: (event: TerminalMouseEvent) => void;
  active?: boolean;
  children: React.ReactNode;
  [key: string]: any;
}

export function ClickBox({ onClick, active = true, children, ...boxProps }: ClickBoxProps) {
  const ref = useRef<DOMElement | null>(null);
  useBoxClick(ref, (ev) => onClick?.(ev), { isActive: Boolean(onClick) && active });

  return (
    <Box ref={ref} {...boxProps}>
      {children}
    </Box>
  );
}

interface PillButtonProps {
  label: string;
  onClick?: () => void;
  color?: string;
  active?: boolean;
  dimmed?: boolean;
  bordered?: boolean;
}

export function PillButton({
  label,
  onClick,
  color = theme.cyan,
  active = true,
  dimmed = false,
  bordered = false,
}: PillButtonProps) {
  const ref = useRef<DOMElement | null>(null);
  useBoxClick(ref, () => onClick?.(), { isActive: Boolean(onClick) && active });

  if (bordered) {
    return (
      <Box ref={ref} borderStyle="round" borderColor={color} paddingX={1}>
        <Text color={color} bold={!dimmed} dimColor={dimmed}>
          {label}
        </Text>
      </Box>
    );
  }

  return (
    <Box ref={ref}>
      <Text color={color} bold={!dimmed} dimColor={dimmed}>
        [{label}]
      </Text>
    </Box>
  );
}
