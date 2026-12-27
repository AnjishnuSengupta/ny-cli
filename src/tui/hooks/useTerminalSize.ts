import { useState, useEffect } from 'react';
import { useStdout } from 'ink';
import { artworkRedrawBus } from '../components/AnimeEffects.js';

export type LayoutMode = 'wide' | 'medium' | 'compact';

export interface TerminalLayout {
  cols: number;
  rows: number;
  mode: LayoutMode;
  showHeroBanner: boolean;
  showInspector: boolean;
  contentWidth: number;
  leftPaneWidth: number;
  rightPaneWidth: number;
  artworkWidth: number;
  artworkHeight: number;
  listRows: number;
  paneHeight: number;
}

export function computeLayout(cols: number, rows: number): TerminalLayout {
  const safeCols = Math.max(40, cols || 80);
  const safeRows = Math.max(16, rows || 24);
  const contentWidth = Math.max(38, safeCols - 2);

  let mode: LayoutMode = 'compact';
  if (safeCols >= 104 && safeRows >= 24) mode = 'wide';
  else if (safeCols >= 76 && safeRows >= 20) mode = 'medium';

  const showHeroBanner = safeCols >= 52 && safeRows >= 22;
  const showInspector = mode !== 'compact';
  const gap = showInspector ? 2 : 0;

  const rightPaneWidth = mode === 'wide'
    ? Math.min(52, Math.max(36, Math.floor(contentWidth * 0.44)))
    : mode === 'medium'
      ? Math.min(38, Math.max(28, Math.floor(contentWidth * 0.4)))
      : contentWidth;
  const leftPaneWidth = showInspector ? Math.max(32, contentWidth - rightPaneWidth - gap) : contentWidth;

  const artworkWidth = mode === 'wide' ? 28 : mode === 'medium' ? 20 : Math.min(24, contentWidth - 4);
  const artworkHeight = mode === 'wide' ? (safeRows >= 32 ? 12 : 10) : mode === 'medium' ? 8 : 7;

  const headerRows = showHeroBanner ? (safeRows >= 27 ? 8 : 7) : 1;
  const footerRows = 2;
  const usableRows = Math.max(12, safeRows - 1);
  const paneHeight = Math.max(8, usableRows - headerRows - footerRows);
  const listRows = Math.max(5, paneHeight - 4);

  return {
    cols: safeCols,
    rows: safeRows,
    mode,
    showHeroBanner,
    showInspector,
    contentWidth,
    leftPaneWidth,
    rightPaneWidth,
    artworkWidth,
    artworkHeight,
    listRows,
    paneHeight,
  };
}

export function useTerminalSize(): TerminalLayout {
  const { stdout } = useStdout();
  const termOut = stdout as unknown as NodeJS.WriteStream;
  const [size, setSize] = useState(() => ({
    cols: termOut.columns || 80,
    rows: termOut.rows || 24,
  }));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onResize = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        setSize({
          cols: termOut.columns || 80,
          rows: termOut.rows || 24,
        });
        setTimeout(() => artworkRedrawBus.emit('redraw'), 30).unref?.();
      }, 40);
    };
    stdout.on('resize', onResize);
    return () => {
      if (timer) clearTimeout(timer);
      stdout.off('resize', onResize);
    };
  }, [stdout, termOut]);

  return computeLayout(size.cols, size.rows);
}
