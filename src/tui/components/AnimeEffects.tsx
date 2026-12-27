import { EventEmitter } from 'node:events';
import React, { useEffect, useRef, useState } from 'react';
import { Box, Text, useInput, useStdout, type DOMElement } from 'ink';
import {
  ASCII_BANNER,
  blendHex,
  GRADIENT,
  gradientColor,
  NEKO_ART,
  NEKO_MOODS,
  NO_COLOR_MODE,
  SAKURA_GRADIENT,
  theme,
} from '../theme.js';
import { getNodeBounds } from '../hooks/useTerminalMouse.js';

export type PixelPosterProtocol = 'kitty' | 'iterm2' | 'sixel';

export const artworkRedrawBus = new EventEmitter();
artworkRedrawBus.setMaxListeners(32);

export const pixelPosterBus = new EventEmitter();
pixelPosterBus.setMaxListeners(64);

const sharedAnimBus = new EventEmitter();
sharedAnimBus.setMaxListeners(64);
let sharedPhase = 0;
let sharedTimer: ReturnType<typeof setInterval> | null = null;
let sharedSubscribers = 0;

const activePosters = new Map<symbol, PixelPosterProtocol>();
let overlayOpen = false;

function currentPixelPosterProtocol(): PixelPosterProtocol | null {
  if (activePosters.size === 0) return null;
  for (const proto of activePosters.values()) {
    if (proto === 'sixel') return 'sixel';
  }
  for (const proto of activePosters.values()) {
    if (proto === 'iterm2') return 'iterm2';
  }
  return 'kitty';
}

export function registerPixelPoster(active: boolean, protocol: PixelPosterProtocol = 'kitty'): () => void {
  if (!active) return () => {};
  const token = Symbol('pixel-poster');
  const prev = currentPixelPosterProtocol();
  activePosters.set(token, protocol);
  const next = currentPixelPosterProtocol();
  if (next !== prev) pixelPosterBus.emit('change', next);
  return () => {
    const before = currentPixelPosterProtocol();
    activePosters.delete(token);
    const after = currentPixelPosterProtocol();
    if (after !== before) pixelPosterBus.emit('change', after);
  };
}

export function setOverlayOpen(open: boolean): void {
  overlayOpen = open;
}

export function isOverlayOpen(): boolean {
  return overlayOpen;
}

export function usePixelPosterProtocol(): PixelPosterProtocol | null {
  const [proto, setProto] = useState<PixelPosterProtocol | null>(() => currentPixelPosterProtocol());
  useEffect(() => {
    const onChange = (next: PixelPosterProtocol | null) => setProto(next);
    pixelPosterBus.on('change', onChange);
    setProto(currentPixelPosterProtocol());
    return () => {
      pixelPosterBus.off('change', onChange);
    };
  }, []);
  return proto;
}

export function useHasPixelPoster(): boolean {
  return Boolean(usePixelPosterProtocol());
}

export function hexToFgSgr(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return '';
  return `\x1b[38;2;${r};${g};${b}m`;
}

export function paintCellsDirect(
  stdout: NodeJS.WritableStream | undefined,
  writes: Array<{ row: number; col: number; text: string }>
): void {
  if (!stdout || !writes.length || NO_COLOR_MODE || overlayOpen) return;
  const termOut = stdout as unknown as NodeJS.WriteStream;
  if (!termOut.isTTY) return;
  const maxRows = termOut.rows || 24;
  const maxCols = termOut.columns || 80;
  let out = '\x1b[?2026h\x1b7';
  let wroteAny = false;
  for (const w of writes) {
    if (w.row < 1 || w.col < 1 || w.row > maxRows || w.col > maxCols) continue;
    out += `\x1b[${w.row};${w.col}H${w.text}`;
    wroteAny = true;
  }
  if (!wroteAny) return;
  out += '\x1b[0m\x1b8\x1b[?2026l';
  termOut.write(out);
}

function startSharedTimer() {
  if (sharedTimer) return;
  sharedTimer = setInterval(() => {
    sharedPhase = (sharedPhase + 1) % 1200;
    sharedAnimBus.emit('tick', sharedPhase);
  }, 180);
  sharedTimer.unref?.();
}

export function subscribeSharedAnimation(onTick: (phase: number) => void, active: boolean): () => void {
  if (!active) return () => {};
  sharedSubscribers++;
  startSharedTimer();
  sharedAnimBus.on('tick', onTick);
  return () => {
    sharedAnimBus.off('tick', onTick);
    sharedSubscribers = Math.max(0, sharedSubscribers - 1);
    if (sharedSubscribers === 0 && sharedTimer) {
      clearInterval(sharedTimer);
      sharedTimer = null;
    }
  };
}

export function useSharedAnimationPhase(active: boolean): number {
  const [phase, setPhase] = useState(sharedPhase);

  useEffect(() => {
    if (!active) return;
    return subscribeSharedAnimation((p) => setPhase(p), true);
  }, [active]);

  return phase;
}

const SAKURA_GLYPHS = ['✦', '｡', '⋆', '·', '✧', '°'];

/**
 * Animated Neon Gradient Banner flanked by drifting sakura/star particles.
 * Self-contained timer so the rest of the app never re-renders on banner ticks.
 */
export function AnimatedHeroBanner({
  animations,
  showParticles = true,
}: {
  animations: boolean;
  showParticles?: boolean;
}) {
  const phase = useSharedAnimationPhase(animations) % 60;

  return (
    <Box flexDirection="column" alignItems="center">
      {ASCII_BANNER.map((line, row) => {
        const leftIdx = (row + Math.floor(phase / 3)) % SAKURA_GLYPHS.length;
        const rightIdx = (row + 3 + Math.floor(phase / 4)) % SAKURA_GLYPHS.length;
        // Fixed 6-column particle tracks on both sides so the NY-CLI text never jumps sideways
        const posL = animations ? (row + Math.floor(phase / 4)) % 5 : row % 5;
        const posR = 4 - posL;
        const leftTrack = ' '.repeat(posL) + SAKURA_GLYPHS[leftIdx] + ' '.repeat(5 - posL);
        const rightTrack = ' '.repeat(posR) + SAKURA_GLYPHS[rightIdx] + ' '.repeat(5 - posR);
        const pColorL = gradientColor(row + phase, 60, SAKURA_GRADIENT);
        const pColorR = gradientColor(row + 20 + phase, 60, SAKURA_GRADIENT);

        const segSize = 4;
        const segments: Array<{ text: string; color: string | undefined }> = [];
        for (let col = 0; col < line.length; col += segSize) {
          const idx = (row * 2 + Math.floor(col / segSize) + Math.floor(phase / 2)) % 24;
          segments.push({
            text: line.slice(col, col + segSize),
            color: gradientColor(idx, 24),
          });
        }

        return (
          <Box key={row} justifyContent="center">
            {showParticles ? (
              <Text color={pColorL} dimColor={row % 2 === 1}>
                {leftTrack}
              </Text>
            ) : null}
            <Text bold>
              {segments.map((seg, i) => (
                <Text key={i} color={seg.color}>
                  {seg.text}
                </Text>
              ))}
            </Text>
            {showParticles ? (
              <Text color={pColorR} dimColor={row % 2 === 0}>
                {rightTrack}
              </Text>
            ) : null}
          </Box>
        );
      })}
    </Box>
  );
}

/**
 * Flowing rainbow-sakura shimmer text.
 */
export function ShimmerText({
  text,
  animations = true,
}: {
  text: string;
  animations?: boolean;
  speed?: number;
}) {
  const rawPhase = useSharedAnimationPhase(animations && !NO_COLOR_MODE && text.length > 0);
  const offset = text.length > 0 ? rawPhase % text.length : 0;

  if (!animations || NO_COLOR_MODE) {
    return <Text color={theme.sakura} bold>{text}</Text>;
  }

  return (
    <Text>
      {text.split('').map((ch, idx) => (
        <Text
          key={idx}
          color={gradientColor((idx + offset) % Math.max(2, text.length), Math.max(2, text.length), SAKURA_GRADIENT)}
          bold
        >
          {ch}
        </Text>
      ))}
    </Text>
  );
}

/**
 * Smooth color-wave text animation.
 */
export function WaveText({
  text,
  animations = true,
}: {
  text: string;
  animations?: boolean;
  speed?: number;
}) {
  const phase = useSharedAnimationPhase(animations && !NO_COLOR_MODE) % 60;

  if (!animations || NO_COLOR_MODE) {
    return <Text color={theme.cyan} bold>{text}</Text>;
  }

  return (
    <Text>
      {text.split('').map((ch, idx) => (
        <Text key={idx} color={GRADIENT[(idx + phase) % GRADIENT.length]} bold>
          {ch}
        </Text>
      ))}
    </Text>
  );
}

/**
 * Subtle pulsing neon border box for focal cards.
 * When a native pixel poster (Kitty / iTerm2) is active, pins Ink's JSX borderColor
 * so Ink never emits eraseEndLine across poster rows, and repaints ONLY perimeter
 * border cells via synchronized direct ANSI cursor addressing.
 */
export function GlowBox({
  children,
  baseColor = '#8B5CF6',
  glowColor = '#F472B6',
  active = true,
  animations = true,
  width,
  height,
  paddingX = 1,
  paddingY = 0,
  marginRight,
  marginBottom,
  justifyContent,
  alignItems,
}: {
  children: React.ReactNode;
  baseColor?: string;
  glowColor?: string;
  active?: boolean;
  animations?: boolean;
  width?: number;
  height?: number;
  paddingX?: number;
  paddingY?: number;
  marginRight?: number;
  marginBottom?: number;
  justifyContent?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around';
  alignItems?: 'flex-start' | 'center' | 'flex-end' | 'stretch';
}) {
  const { stdout } = useStdout();
  const boxRef = useRef<DOMElement | null>(null);
  const posterProto = usePixelPosterProtocol();
  const hasPixelPoster = Boolean(posterProto);
  const canDirectPaint = posterProto === 'kitty' || posterProto === 'iterm2';
  const shouldAnimate = Boolean(active && animations && !NO_COLOR_MODE);

  const phase = useSharedAnimationPhase(shouldAnimate && !hasPixelPoster) % 24;

  useEffect(() => {
    if (!shouldAnimate || !canDirectPaint) return;
    return subscribeSharedAnimation((rawPhase) => {
      if (overlayOpen) return;
      const bounds = getNodeBounds(boxRef.current);
      if (!bounds || bounds.width < 2 || bounds.height < 2) return;
      const p = rawPhase % 24;
      const hex = blendHex(baseColor, glowColor, (Math.sin((p / 24) * Math.PI * 2) + 1) / 2);
      const fg = hexToFgSgr(hex);
      if (!fg) return;
      const horiz = '─'.repeat(Math.max(0, bounds.width - 2));
      const writes: Array<{ row: number; col: number; text: string }> = [
        { row: bounds.top, col: bounds.left, text: `${fg}╭${horiz}╮` },
        { row: bounds.bottom, col: bounds.left, text: `${fg}╰${horiz}╯` },
      ];
      for (let r = bounds.top + 1; r < bounds.bottom; r++) {
        writes.push({ row: r, col: bounds.left, text: `${fg}│` });
        writes.push({ row: r, col: bounds.right, text: `${fg}│` });
      }
      paintCellsDirect(stdout, writes);
    }, true);
  }, [shouldAnimate, canDirectPaint, baseColor, glowColor, stdout]);

  const borderColor = NO_COLOR_MODE
    ? undefined
    : !active
      ? theme.slate
      : !animations || hasPixelPoster
        ? baseColor
        : blendHex(baseColor, glowColor, (Math.sin((phase / 24) * Math.PI * 2) + 1) / 2);

  return (
    <Box
      ref={boxRef}
      width={width}
      height={height}
      flexDirection="column"
      borderStyle="round"
      borderColor={borderColor}
      paddingX={paddingX}
      paddingY={paddingY}
      marginRight={marginRight}
      marginBottom={marginBottom}
      justifyContent={justifyContent}
      alignItems={alignItems}
    >
      {children}
    </Box>
  );
}

/**
 * Animated Neko kaomoji + braille spinner for loading states.
 */
export function NekoLoader({ text = 'Loading...', animations = true }: { text?: string; animations?: boolean }) {
  const [tick, setTick] = useState(0);
  const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

  useEffect(() => {
    if (!animations) return;
    const t = setInterval(() => setTick((n) => (n + 1) % frames.length), 90);
    return () => clearInterval(t);
  }, [animations]);

  return (
    <Box flexDirection="column" alignItems="center">
      {NEKO_ART.map((line, i) => (
        <Text key={i} color={gradientColor(i + tick, 12)} bold>
          {line}
        </Text>
      ))}
      <Text color={theme.sakura} bold>
        {animations ? frames[tick] : '◆'} {text}
      </Text>
    </Box>
  );
}

/**
 * Live Neon Audio Equalizer Visualizer for the Now Playing screen.
 */
export function EqualizerBars({
  paused = false,
  animations = true,
  bars = 14,
}: {
  paused?: boolean;
  animations?: boolean;
  bars?: number;
}) {
  const [tick, setTick] = useState(0);
  const levels = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];

  useEffect(() => {
    if (paused || !animations) return;
    const t = setInterval(() => setTick((n) => (n + 1) % 32), 110);
    return () => clearInterval(t);
  }, [paused, animations]);

  return (
    <Text>
      {Array.from({ length: bars }, (_, i) => {
        const idx = paused || !animations ? 1 : Math.floor((Math.sin((tick + i * 2) * 0.55) + 1) * 3.5);
        return (
          <Text key={i} color={gradientColor(i, bars, SAKURA_GRADIENT)} bold>
            {levels[Math.max(0, Math.min(levels.length - 1, idx))]}{' '}
          </Text>
        );
      })}
    </Text>
  );
}

/**
 * Animated farewell splash when quitting NY-CLI.
 */
export function ExitSplash({ animations, onDone }: { animations: boolean; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const frames = ['(✿◠‿◠)ﾉ', '(✿◠‿◠)ﾉﾞ', '(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧'];
  const onDoneRef = React.useRef(onDone);
  onDoneRef.current = onDone;

  useInput(() => {
    onDoneRef.current();
  });

  useEffect(() => {
    if (!animations) {
      const t = setTimeout(() => onDoneRef.current(), 120);
      return () => clearTimeout(t);
    }
    const interval = setInterval(() => {
      setStep((s) => {
        if (s >= 4) {
          clearInterval(interval);
          setTimeout(() => onDoneRef.current(), 120);
          return s;
        }
        return s + 1;
      });
    }, 110);
    return () => clearInterval(interval);
  }, [animations]);

  return (
    <Box flexDirection="column" alignItems="center" justifyContent="center" paddingY={2}>
      <AnimatedHeroBanner animations={animations} showParticles={false} />
      <Box marginTop={2} borderStyle="round" borderColor={theme.sakura} paddingX={3} paddingY={1} flexDirection="column" alignItems="center">
        <Text color={theme.sakura} bold>
          {frames[step % frames.length]}  Mata ne! See you next episode!
        </Text>
        <Text color={theme.cyan} dimColor>
          {NEKO_MOODS.happy}  Thanks for watching with NY-CLI
        </Text>
      </Box>
    </Box>
  );
}
