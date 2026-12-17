import { EventEmitter } from 'node:events';
import React, { useEffect, useState } from 'react';
import { Box, Text, useInput } from 'ink';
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

export const artworkRedrawBus = new EventEmitter();
artworkRedrawBus.setMaxListeners(32);

const sharedAnimBus = new EventEmitter();
sharedAnimBus.setMaxListeners(64);
let sharedPhase = 0;
let sharedTimer: ReturnType<typeof setInterval> | null = null;
let sharedSubscribers = 0;
let pixelPosterCount = 0;

export function registerPixelPoster(active: boolean): () => void {
  if (!active) return () => {};
  pixelPosterCount++;
  restartSharedTimerIfRunning();
  return () => {
    pixelPosterCount = Math.max(0, pixelPosterCount - 1);
    restartSharedTimerIfRunning();
  };
}

function startSharedTimer() {
  if (sharedTimer) return;
  const intervalMs = pixelPosterCount > 0 ? 420 : 180;
  sharedTimer = setInterval(() => {
    sharedPhase = (sharedPhase + 1) % 1200;
    sharedAnimBus.emit('tick', sharedPhase);
    if (pixelPosterCount > 0) {
      setTimeout(() => artworkRedrawBus.emit('redraw'), 48).unref?.();
    }
  }, intervalMs);
  sharedTimer.unref?.();
}

function restartSharedTimerIfRunning() {
  if (!sharedTimer) return;
  clearInterval(sharedTimer);
  sharedTimer = null;
  startSharedTimer();
}

export function useSharedAnimationPhase(active: boolean): number {
  const [phase, setPhase] = useState(sharedPhase);

  useEffect(() => {
    if (!active) return;
    sharedSubscribers++;
    startSharedTimer();
    const onTick = (p: number) => setPhase(p);
    sharedAnimBus.on('tick', onTick);
    return () => {
      sharedAnimBus.off('tick', onTick);
      sharedSubscribers = Math.max(0, sharedSubscribers - 1);
      if (sharedSubscribers === 0 && sharedTimer) {
        clearInterval(sharedTimer);
        sharedTimer = null;
      }
    };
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
  const phase = useSharedAnimationPhase(Boolean(active && animations && !NO_COLOR_MODE)) % 24;

  const borderColor = NO_COLOR_MODE
    ? undefined
    : !active
      ? theme.slate
      : !animations
        ? baseColor
        : blendHex(baseColor, glowColor, (Math.sin((phase / 24) * Math.PI * 2) + 1) / 2);

  return (
    <Box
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
