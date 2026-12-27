import React, { useEffect, useRef, useState } from 'react';
import { Box, Text, useInput, useStdout, type DOMElement } from 'ink';
import type { ListItem } from '../../types.js';
import { GLYPHS, theme, truncate } from '../theme.js';
import { getNodeBounds, isPointInBounds, useMouse } from '../hooks/useTerminalMouse.js';
import {
  GlowBox,
  hexToFgSgr,
  isOverlayOpen,
  paintCellsDirect,
  subscribeSharedAnimation,
  usePixelPosterProtocol,
  useSharedAnimationPhase,
} from './AnimeEffects.js';
import { PillButton } from './Clickable.js';

interface SelectableListProps {
  items: ListItem[];
  onSelect: (item: ListItem, index: number) => void;
  onHighlight?: (item: ListItem | undefined, index: number) => void;
  onBack?: () => void;
  onAction?: (action: string, item: ListItem) => void;
  title?: string;
  subtitle?: string;
  accentColor?: string;
  width?: number;
  height?: number;
  maxRows?: number;
  focused?: boolean;
  showNumbers?: boolean;
  enableFilter?: boolean;
  filterPlaceholder?: string;
  emptyText?: string;
  footerLine?: string;
  animations?: boolean;
  onFilterFocusChange?: (filtering: boolean) => void;
}

const CURSOR_FRAMES = [GLYPHS.cursor, '✦', GLYPHS.cursor, '✧'];

export function SelectableList({
  items,
  onSelect,
  onHighlight,
  onBack,
  onAction,
  title,
  subtitle,
  accentColor = theme.cyan,
  width = 60,
  height,
  maxRows = 12,
  focused = true,
  showNumbers = true,
  enableFilter = true,
  filterPlaceholder = 'Press / to filter…',
  emptyText = 'No items found.',
  footerLine,
  animations = true,
  onFilterFocusChange,
}: SelectableListProps) {
  const { stdout } = useStdout();
  const posterProto = usePixelPosterProtocol();
  const hasPixelPoster = Boolean(posterProto);
  const canDirectPaint = posterProto === 'kitty' || posterProto === 'iterm2';
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [filterQuery, setFilterQuery] = useState('');
  const [isFiltering, setIsFiltering] = useState(false);
  const pulseTick = useSharedAnimationPhase(animations && focused && !hasPixelPoster) % CURSOR_FRAMES.length;
  const rowRefs = useRef<Array<DOMElement | null>>([]);
  const containerRef = useRef<DOMElement | null>(null);
  const relSelectedRef = useRef<number>(0);

  useEffect(() => {
    onFilterFocusChange?.(isFiltering && focused);
  }, [isFiltering, focused, onFilterFocusChange]);

  useEffect(() => {
    return () => {
      onFilterFocusChange?.(false);
    };
  }, [onFilterFocusChange]);

  const filteredItems = enableFilter && filterQuery
    ? items.filter((item) => {
        const q = filterQuery.toLowerCase();
        const num = item.number !== undefined ? String(item.number) : '';
        return num.startsWith(q) || item.label.toLowerCase().includes(q) || (item.badge || '').toLowerCase().includes(q);
      })
    : items;

  useEffect(() => {
    setSelectedIndex((prev) => {
      if (filteredItems.length === 0) return 0;
      return Math.min(prev, filteredItems.length - 1);
    });
  }, [filteredItems.length]);

  useEffect(() => {
    onHighlight?.(filteredItems[selectedIndex], selectedIndex);
  }, [selectedIndex, filteredItems]);

  const visibleCount = Math.min(maxRows, filteredItems.length);
  const startIdx = Math.max(
    0,
    Math.min(selectedIndex - Math.floor(visibleCount / 2), Math.max(0, filteredItems.length - visibleCount))
  );
  const visible = filteredItems.slice(startIdx, startIdx + visibleCount);

  useMouse(
    (ev) => {
      if (!focused) return;
      if (ev.type === 'scrollUp') {
        setSelectedIndex((i) => Math.max(0, i - 1));
        return;
      }
      if (ev.type === 'scrollDown') {
        setSelectedIndex((i) => Math.min(Math.max(0, filteredItems.length - 1), i + 1));
        return;
      }
      if (ev.type === 'press' && ev.button === 'left') {
        for (let i = 0; i < visible.length; i++) {
          const bounds = getNodeBounds(rowRefs.current[i]);
          if (isPointInBounds(bounds, ev.col, ev.row)) {
            const actualIdx = startIdx + i;
            const target = filteredItems[actualIdx];
            if (target) {
              setSelectedIndex(actualIdx);
              onSelect(target, actualIdx);
            }
            return;
          }
        }
      }
    },
    { isActive: focused }
  );

  useInput(
    (input, key) => {
      if (!focused) return;

      if (isFiltering) {
        if (key.escape) {
          setIsFiltering(false);
          setFilterQuery('');
        } else if (key.return) {
          setIsFiltering(false);
        } else if (key.backspace || key.delete) {
          setFilterQuery((q) => q.slice(0, -1));
        } else if (input && input.length === 1 && !key.ctrl && !key.meta) {
          setFilterQuery((q) => q + input);
          setSelectedIndex(0);
        }
        return;
      }

      if (enableFilter && input === '/') {
        setIsFiltering(true);
        return;
      }

      if (key.upArrow || input === 'k') {
        setSelectedIndex((i) => Math.max(0, i - 1));
      } else if (key.downArrow || input === 'j') {
        setSelectedIndex((i) => Math.min(Math.max(0, filteredItems.length - 1), i + 1));
      } else if (key.pageUp) {
        setSelectedIndex((i) => Math.max(0, i - Math.max(1, maxRows - 1)));
      } else if (key.pageDown) {
        setSelectedIndex((i) => Math.min(Math.max(0, filteredItems.length - 1), i + Math.max(1, maxRows - 1)));
      } else if (input === 'g') {
        setSelectedIndex(0);
      } else if (input === 'G') {
        setSelectedIndex(Math.max(0, filteredItems.length - 1));
      } else if (key.return) {
        const current = filteredItems[selectedIndex];
        if (current) onSelect(current, selectedIndex);
      } else if (key.escape || input === 'b' || key.leftArrow) {
        if (filterQuery) setFilterQuery('');
        else onBack?.();
      } else if (onAction && ['d', 'f', 'a', 'A', 'm', 'n', 'p', 's', 'r', 't', 'w', ' '].includes(input)) {
        const current = filteredItems[selectedIndex];
        if (current) onAction(input, current);
      } else if (showNumbers && /^[1-9]$/.test(input)) {
        const idx = startIdx + parseInt(input, 10) - 1;
        if (idx < filteredItems.length) {
          setSelectedIndex(idx);
          onSelect(filteredItems[idx], idx);
        }
      }
    },
    { isActive: focused }
  );

  const innerWidth = Math.max(20, width - 4);
  relSelectedRef.current = selectedIndex - startIdx;

  useEffect(() => {
    if (!animations || !focused || !canDirectPaint) return;
    const fg = theme.sakura ? `\x1b[1m${hexToFgSgr(theme.sakura)}` : '\x1b[1m';
    return subscribeSharedAnimation((rawPhase) => {
      if (isOverlayOpen()) return;
      const rowNode = rowRefs.current[relSelectedRef.current];
      const bounds = getNodeBounds(rowNode);
      if (!bounds) return;
      const glyph = CURSOR_FRAMES[rawPhase % CURSOR_FRAMES.length];
      paintCellsDirect(stdout, [{ row: bounds.top, col: bounds.left, text: `${fg}${glyph}` }]);
    }, true);
  }, [animations, focused, canDirectPaint, stdout]);

  const activeCursor = animations && focused && !hasPixelPoster ? CURSOR_FRAMES[pulseTick] : GLYPHS.cursor;

  return (
    <Box ref={containerRef} width={width}>
      <GlowBox
        width={width}
        height={height}
        baseColor={accentColor || '#06B6D4'}
        glowColor="#F472B6"
        active={focused}
        animations={animations}
        paddingX={1}
        justifyContent={footerLine ? 'space-between' : undefined}
      >
        <Box flexDirection="column">
          {title ? (
            <Box justifyContent="space-between">
              <Text color={accentColor} bold>{title}</Text>
              <Box>
                {filteredItems.length > 0 ? (
                  <Text color={theme.slate}>{selectedIndex + 1}/{filteredItems.length}</Text>
                ) : null}
                {onBack ? (
                  <Box marginLeft={1}>
                    <PillButton label="← Back" color={theme.silver} onClick={onBack} active={focused} />
                  </Box>
                ) : null}
              </Box>
            </Box>
          ) : null}

          {subtitle ? <Text color={theme.silver} dimColor>{truncate(subtitle, innerWidth)}</Text> : null}

          {enableFilter && (isFiltering || filterQuery) ? (
            <Box>
              <Text color={theme.sakura}>/ </Text>
              <Text color={theme.ink}>{filterQuery || ''}</Text>
              {isFiltering ? <Text color={theme.cyan}>▊</Text> : null}
              {filterQuery ? <Text color={theme.slate}> ({filteredItems.length})</Text> : null}
            </Box>
          ) : enableFilter && items.length > 8 ? (
            <Text color={theme.slate} dimColor>{filterPlaceholder}</Text>
          ) : null}

          <Box flexDirection="column" marginTop={0}>
            {visible.length === 0 ? (
              <Text color={theme.slate}>{emptyText}</Text>
            ) : (
              visible.map((item, idx) => {
                const actualIdx = startIdx + idx;
                const isSelected = actualIdx === selectedIndex;
                const numPrefix = showNumbers ? `${String(idx + 1).padStart(2, '0')} ` : '';
                const iconPrefix = item.icon ? `${item.icon} ` : '';
                const rightStr = item.rightMeta || (item.badge ? ` ${item.badge}` : '');
                const labelBudget = Math.max(10, innerWidth - numPrefix.length - iconPrefix.length - rightStr.length - 3);
                const labelText = truncate(item.label, labelBudget);

                return (
                  <Box
                    key={item.id || item.value || actualIdx}
                    ref={(el) => {
                      rowRefs.current[idx] = el;
                    }}
                    justifyContent="space-between"
                  >
                    <Text>
                      <Text color={isSelected ? theme.sakura : theme.slate} bold={isSelected}>
                        {isSelected ? `${activeCursor} ` : '  '}
                      </Text>
                      {showNumbers ? (
                        <Text color={isSelected ? theme.cyan : theme.slate}>{numPrefix}</Text>
                      ) : null}
                      {item.icon ? (
                        <Text color={isSelected ? theme.yellow : theme.violet}>{iconPrefix}</Text>
                      ) : null}
                      <Text color={isSelected ? theme.ink : theme.silver} bold={isSelected}>
                        {labelText}
                      </Text>
                    </Text>
                    {item.rightMeta ? (
                      <Text color={theme.mint} bold={isSelected}>{item.rightMeta}</Text>
                    ) : item.badge ? (
                      <Text color={isSelected ? theme.yellow : theme.slate}>{item.badge}</Text>
                    ) : null}
                  </Box>
                );
              })
            )}
          </Box>
        </Box>

        {footerLine ? (
          <Text color={theme.slate} dimColor>{truncate(footerLine, innerWidth)}</Text>
        ) : null}
      </GlowBox>
    </Box>
  );
}
