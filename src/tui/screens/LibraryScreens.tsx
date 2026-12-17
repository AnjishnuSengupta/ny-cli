import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import type { DownloadTask, ListItem } from '../../types.js';
import type { TerminalLayout } from '../hooks/useTerminalSize.js';
import { GLYPHS, theme } from '../theme.js';
import { getToken } from '../../services/storage.js';
import { AnimeArtwork } from '../components/AnimeArtwork.js';
import { InspectorPane } from '../components/InspectorPane.js';
import { SelectableList } from '../components/SelectableList.js';
import { PillButton } from '../components/Clickable.js';

interface SplitListScreenProps {
  layout: TerminalLayout;
  title: string;
  subtitle: string;
  accentColor?: string;
  items: ListItem[];
  isFocused: boolean;
  showInspectorDrawer: boolean;
  isInMyListFn: (id: string) => boolean;
  onSelect: (item: ListItem) => void;
  onAction?: (action: string, item: ListItem) => void;
  onBack: () => void;
  emptyText: string;
}

export function SplitListScreen({
  layout,
  title,
  subtitle,
  accentColor = theme.mint,
  items,
  isFocused,
  showInspectorDrawer,
  isInMyListFn,
  onSelect,
  onAction,
  onBack,
  emptyText,
}: SplitListScreenProps) {
  const [highlighted, setHighlighted] = useState<ListItem | undefined>(items[0]);
  const leftWidth = layout.showInspector ? layout.leftPaneWidth : layout.contentWidth;

  if (layout.mode === 'compact' && showInspectorDrawer && highlighted) {
    return (
      <Box width={layout.contentWidth}>
        <InspectorPane
          item={highlighted}
          layout={layout}
          inMyList={Boolean(highlighted.id && isInMyListFn(highlighted.id))}
          onWatchItem={onSelect}
          onToggleSave={onAction ? (it) => onAction('m', it) : undefined}
        />
      </Box>
    );
  }

  return (
    <Box width={layout.contentWidth} flexDirection="row" alignItems="flex-start">
      <Box width={leftWidth} marginRight={layout.showInspector ? 2 : 0}>
        <SelectableList
          items={items}
          onSelect={onSelect}
          onHighlight={(item) => setHighlighted(item)}
          onAction={onAction}
          onBack={onBack}
          title={title}
          subtitle={subtitle}
          accentColor={accentColor}
          width={leftWidth}
          maxRows={Math.min(14, layout.listRows)}
          focused={isFocused}
          emptyText={emptyText}
        />
      </Box>
      {layout.showInspector ? (
        <InspectorPane
          item={highlighted}
          layout={layout}
          inMyList={Boolean(highlighted?.id && isInMyListFn(highlighted.id))}
          historyBadge={highlighted?.badge}
          onWatchItem={onSelect}
          onToggleSave={onAction ? (it) => onAction('m', it) : undefined}
        />
      ) : null}
    </Box>
  );
}

interface DownloadsScreenProps {
  layout: TerminalLayout;
  queue: DownloadTask[];
  isFocused: boolean;
  onClearCompleted: () => void;
  onBack: () => void;
}

export function DownloadsScreen({ layout, queue, isFocused, onClearCompleted, onBack }: DownloadsScreenProps) {
  useInput(
    (input, key) => {
      if (!isFocused) return;
      if (key.escape || input === 'b' || key.leftArrow) onBack();
      else if (input === 'c') onClearCompleted();
    },
    { isActive: isFocused }
  );

  const width = Math.min(82, layout.contentWidth);

  return (
    <Box width={layout.contentWidth} justifyContent="center">
      <Box width={width} flexDirection="column" borderStyle="round" borderColor={theme.cyan} paddingX={2} paddingY={1}>
        <Box justifyContent="space-between">
          <Text color={theme.sakura} bold>{GLYPHS.download} Downloads Queue ({queue.length})</Text>
          <Box>
            {queue.length > 0 ? (
              <Box marginRight={1}>
                <PillButton label="Clear" color={theme.amber} onClick={onClearCompleted} active={isFocused} />
              </Box>
            ) : null}
            <PillButton label="← Back" color={theme.silver} onClick={onBack} active={isFocused} />
          </Box>
        </Box>
        <Text color={theme.slate}>{'─'.repeat(Math.max(20, width - 6))}</Text>

        {queue.length === 0 ? (
          <Text color={theme.silver}>Queue is empty. Press 'd' on any episode to download.</Text>
        ) : (
          queue.map((t, idx) => {
            const pBar = '█'.repeat(Math.floor(t.progress / 5)) + '░'.repeat(20 - Math.floor(t.progress / 5));
            const color =
              t.status === 'downloading'
                ? theme.cyan
                : t.status === 'completed'
                  ? theme.mint
                  : t.status === 'error'
                    ? theme.crimson
                    : theme.silver;
            const badge =
              t.status === 'downloading'
                ? GLYPHS.download
                : t.status === 'completed'
                  ? GLYPHS.check
                  : t.status === 'error'
                    ? GLYPHS.cross
                    : GLYPHS.hollow;
            return (
              <Box key={`${t.id}-${idx}`} flexDirection="column" marginBottom={1}>
                <Text color={color} bold>
                  {badge} {t.animeTitle} · Ep {t.episodeNumber} ({t.progress}%)
                </Text>
                <Text color={theme.violet}>
                  {pBar} <Text color={theme.silver}>{t.message || ''}</Text>
                </Text>
              </Box>
            );
          })
        )}
      </Box>
    </Box>
  );
}

interface ProfileScreenProps {
  layout: TerminalLayout;
  loggedIn: boolean;
  username: string;
  userPhotoUrl: string | null;
  syncMessage: string;
  isFocused: boolean;
  onAction: (action: 'sync' | 'login' | 'manual' | 'logout' | 'back') => void;
}

export function ProfileScreen({
  layout,
  loggedIn,
  username,
  userPhotoUrl,
  syncMessage,
  isFocused,
  onAction,
}: ProfileScreenProps) {
  const items: ListItem[] = loggedIn
    ? [
        { value: 'sync', label: 'Sync Watch History with Cloud', icon: GLYPHS.bolt },
        { value: 'logout', label: 'Logout', icon: GLYPHS.cross },
        { value: 'back', label: 'Back', icon: GLYPHS.hollow },
      ]
    : [
        { value: 'login', label: 'Sign in with Browser (NyAnime OAuth)', icon: GLYPHS.bolt },
        { value: 'manual', label: 'Sign in with Firebase UID Token', icon: GLYPHS.bullet },
        { value: 'back', label: 'Back', icon: GLYPHS.hollow },
      ];

  return (
    <Box width={layout.contentWidth} flexDirection={layout.mode === 'compact' ? 'column' : 'row'} justifyContent="center">
      {loggedIn ? (
        <Box marginRight={layout.mode === 'compact' ? 0 : 2} marginBottom={layout.mode === 'compact' ? 1 : 0}>
          {userPhotoUrl ? (
            <AnimeArtwork title="" imageUrl={userPhotoUrl} width={18} height={10} />
          ) : (
            <Box borderStyle="round" borderColor={theme.violet} width={18} height={10} justifyContent="center" alignItems="center">
              <Text color={theme.violet} bold>{username.slice(0, 2).toUpperCase() || 'NY'}</Text>
            </Box>
          )}
        </Box>
      ) : null}

      <Box flexDirection="column" width={Math.min(58, layout.contentWidth)}>
        <Box borderStyle="round" borderColor={theme.violet} paddingX={2} paddingY={1} flexDirection="column" marginBottom={1}>
          <Text color={theme.sakura} bold>
            {GLYPHS.brand} {loggedIn ? username : 'Guest Session'}
          </Text>
          <Text color={theme.silver}>
            {loggedIn ? `UID: ${getToken().slice(0, 12)}…` : 'Sign in to sync watch history with www.nyanime.qd.je'}
          </Text>
          {syncMessage ? <Text color={theme.cyan}>{syncMessage}</Text> : null}
        </Box>

        <SelectableList
          items={items}
          onSelect={(item) => onAction(item.value as any)}
          onBack={() => onAction('back')}
          title="Account Actions"
          accentColor={theme.violet}
          width={Math.min(58, layout.contentWidth)}
          maxRows={6}
          focused={isFocused}
          enableFilter={false}
        />
      </Box>
    </Box>
  );
}

interface LoginWaitingScreenProps {
  layout: TerminalLayout;
  port: number;
  isFocused: boolean;
  onCancel: () => void;
}

export function LoginWaitingScreen({ layout, port, isFocused, onCancel }: LoginWaitingScreenProps) {
  useInput(
    (input, key) => {
      if (isFocused && (key.escape || input === 'b')) onCancel();
    },
    { isActive: isFocused }
  );

  return (
    <Box width={layout.contentWidth} justifyContent="center">
      <Box width={Math.min(60, layout.contentWidth)} borderStyle="round" borderColor={theme.violet} paddingX={2} paddingY={1} flexDirection="column">
        <Text color={theme.sakura} bold>{GLYPHS.brand} Browser Authorization</Text>
        <Text color={theme.silver}>1. Open http://localhost:{port}/ in your browser</Text>
        <Text color={theme.silver}>2. Sign in to authorize ny-cli</Text>
        <Text color={theme.silver}>3. Return here — history sync starts automatically</Text>
        <Text> </Text>
        <Box justifyContent="space-between">
          <Text color={theme.cyan}>Waiting for callback…</Text>
          <PillButton label="✕ Cancel" color={theme.silver} onClick={onCancel} active={isFocused} />
        </Box>
      </Box>
    </Box>
  );
}

interface ManualLoginScreenProps {
  layout: TerminalLayout;
  isFocused: boolean;
  onSubmit: (uid: string) => void;
  onCancel: () => void;
}

export function ManualLoginScreen({ layout, isFocused, onSubmit, onCancel }: ManualLoginScreenProps) {
  const [val, setVal] = useState('');
  useInput(
    (_input, key) => {
      if (isFocused && key.escape) onCancel();
    },
    { isActive: isFocused }
  );

  return (
    <Box width={layout.contentWidth} justifyContent="center">
      <Box width={Math.min(60, layout.contentWidth)} borderStyle="round" borderColor={theme.violet} paddingX={2} paddingY={1} flexDirection="column">
        <Text color={theme.sakura} bold>{GLYPHS.brand} Enter Firebase UID</Text>
        <Box marginTop={1}>
          <Text color={theme.cyan}>UID: </Text>
          <TextInput
            value={val}
            onChange={setVal}
            onSubmit={(s) => {
              if (s.trim()) onSubmit(s.trim());
            }}
            placeholder="Paste UID and press Enter…"
          />
        </Box>
        <Box marginTop={1} justifyContent="flex-end">
          <PillButton label="✕ Cancel" color={theme.silver} onClick={onCancel} active={isFocused} />
        </Box>
      </Box>
    </Box>
  );
}
