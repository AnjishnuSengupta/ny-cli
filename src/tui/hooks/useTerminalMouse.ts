import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { StringDecoder } from 'node:string_decoder';
import { useEffect, useRef } from 'react';
import type { DOMElement } from 'ink';

export type MouseEventType = 'press' | 'release' | 'scrollUp' | 'scrollDown' | 'scrollLeft' | 'scrollRight';
export type MouseButton = 'left' | 'middle' | 'right' | 'wheel' | 'none';

export interface TerminalMouseEvent {
  type: MouseEventType;
  button: MouseButton;
  col: number; // 1-based terminal column
  row: number; // 1-based terminal row
  shift: boolean;
  meta: boolean;
  ctrl: boolean;
}

export interface ElementBounds {
  left: number;   // 1-based inclusive
  top: number;    // 1-based inclusive
  right: number;  // 1-based inclusive
  bottom: number; // 1-based inclusive
  width: number;
  height: number;
}

export const mouseBus = new EventEmitter();
mouseBus.setMaxListeners(64);

const SGR_MOUSE_RE = /\x1b\[<(\d+);(\d+);(\d+)([Mm])/g;
const X10_MOUSE_RE = /\x1b\[M([\s\S]{3})/g;
const TRAILING_SGR_PREFIX_RE = /\x1b(?:\[(?:<(?:[\d;]{0,20})?)?)?$/;
const TRAILING_X10_PREFIX_RE = /\x1b\[M[\s\S]{0,2}$/;

function decodeSgrEvent(code: number, col: number, row: number, terminator: string): TerminalMouseEvent | null {
  const shift = Boolean(code & 4);
  const meta = Boolean(code & 8);
  const ctrl = Boolean(code & 16);

  // Wheel events (bit 64)
  if (code & 64) {
    const dir = code & 3;
    const type: MouseEventType =
      dir === 0 ? 'scrollUp' : dir === 1 ? 'scrollDown' : dir === 2 ? 'scrollLeft' : 'scrollRight';
    return { type, button: 'wheel', col, row, shift, meta, ctrl };
  }

  // Motion-only events (bit 32) without click transition: ignore unless we want hover later
  if (code & 32) {
    return null;
  }

  const low = code & 3;
  const button: MouseButton = low === 0 ? 'left' : low === 1 ? 'middle' : low === 2 ? 'right' : 'none';
  if (button === 'none') return null;

  return {
    type: terminator === 'm' ? 'release' : 'press',
    button,
    col,
    row,
    shift,
    meta,
    ctrl,
  };
}

export function extractMouseEvents(
  chunkText: string,
  pending = ''
): { keyboardText: string; events: TerminalMouseEvent[]; nextPending: string } {
  const combined = pending + chunkText;
  const events: TerminalMouseEvent[] = [];

  // Hold back an incomplete SGR or X10 prefix at the end of the chunk
  let processable = combined;
  let nextPending = '';

  const sgrPrefixMatch = combined.match(TRAILING_SGR_PREFIX_RE);
  const x10PrefixMatch = combined.match(TRAILING_X10_PREFIX_RE);
  if (sgrPrefixMatch && sgrPrefixMatch[0].length <= 24) {
    nextPending = sgrPrefixMatch[0];
    processable = combined.slice(0, -nextPending.length);
  } else if (x10PrefixMatch) {
    nextPending = x10PrefixMatch[0];
    processable = combined.slice(0, -nextPending.length);
  }

  let stripped = processable.replace(SGR_MOUSE_RE, (_full, codeStr, colStr, rowStr, term) => {
    const ev = decodeSgrEvent(Number(codeStr), Number(colStr), Number(rowStr), term);
    if (ev) events.push(ev);
    return '';
  });

  stripped = stripped.replace(X10_MOUSE_RE, (_full, payload: string) => {
    const cb = payload.charCodeAt(0) - 32;
    const cx = payload.charCodeAt(1) - 32;
    const cy = payload.charCodeAt(2) - 32;
    if (cb >= 0 && cx >= 1 && cy >= 1) {
      const low = cb & 3;
      if (cb & 64) {
        events.push({
          type: low === 0 ? 'scrollUp' : 'scrollDown',
          button: 'wheel',
          col: cx,
          row: cy,
          shift: Boolean(cb & 4),
          meta: Boolean(cb & 8),
          ctrl: Boolean(cb & 16),
        });
      } else if (low === 3) {
        events.push({
          type: 'release',
          button: 'left',
          col: cx,
          row: cy,
          shift: Boolean(cb & 4),
          meta: Boolean(cb & 8),
          ctrl: Boolean(cb & 16),
        });
      } else {
        const button: MouseButton = low === 0 ? 'left' : low === 1 ? 'middle' : 'right';
        events.push({
          type: 'press',
          button,
          col: cx,
          row: cy,
          shift: Boolean(cb & 4),
          meta: Boolean(cb & 8),
          ctrl: Boolean(cb & 16),
        });
      }
    }
    return '';
  });

  return { keyboardText: stripped, events, nextPending };
}

export function createMouseFilteredStdin(sourceStdin: NodeJS.ReadStream): {
  stdin: NodeJS.ReadStream;
  cleanup: () => void;
} {
  const pass = new PassThrough() as unknown as PassThrough & {
    isTTY?: boolean;
    setRawMode?: (mode: boolean) => unknown;
    ref?: () => unknown;
    unref?: () => unknown;
  };
  const decoder = new StringDecoder('utf8');
  let pending = '';
  let flushTimer: NodeJS.Timeout | null = null;
  let cleaned = false;

  pass.isTTY = Boolean(sourceStdin.isTTY);
  pass.setRawMode = (mode: boolean) => {
    try {
      sourceStdin.setRawMode?.(mode);
    } catch {}
    return pass;
  };
  pass.ref = () => {
    sourceStdin.ref?.();
    return pass;
  };
  pass.unref = () => {
    sourceStdin.unref?.();
    return pass;
  };

  const clearFlushTimer = () => {
    if (flushTimer) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
  };

  const schedulePendingFlush = () => {
    clearFlushTimer();
    if (!pending) return;
    flushTimer = setTimeout(() => {
      flushTimer = null;
      if (!pending || cleaned) return;
      const toFlush = pending;
      pending = '';
      pass.write(toFlush);
    }, 12);
    flushTimer.unref?.();
  };

  const onData = (chunk: Buffer | string) => {
    if (cleaned) return;
    clearFlushTimer();
    const text = typeof chunk === 'string' ? chunk : decoder.write(chunk);
    if (!text) return;
    const { keyboardText, events, nextPending } = extractMouseEvents(text, pending);
    pending = nextPending;

    if (keyboardText) {
      pass.write(keyboardText);
    }
    for (const ev of events) {
      mouseBus.emit('mouse', ev);
    }
    if (pending) {
      schedulePendingFlush();
    }
  };

  const onEnd = () => {
    clearFlushTimer();
    const tail = decoder.end();
    if (pending || tail) {
      pass.write(pending + tail);
      pending = '';
    }
    pass.end();
  };

  sourceStdin.on('data', onData);
  sourceStdin.on('end', onEnd);

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    clearFlushTimer();
    sourceStdin.off('data', onData);
    sourceStdin.off('end', onEnd);
  };

  return {
    stdin: pass as unknown as NodeJS.ReadStream,
    cleanup,
  };
}

export function getNodeBounds(node: DOMElement | null | undefined): ElementBounds | null {
  if (!node?.yogaNode) return null;
  let left = 0;
  let top = 0;
  let cur: DOMElement | undefined = node;
  while (cur) {
    if (cur.yogaNode) {
      left += cur.yogaNode.getComputedLeft() || 0;
      top += cur.yogaNode.getComputedTop() || 0;
    }
    cur = cur.parentNode;
  }
  const width = Math.max(0, Math.round(node.yogaNode.getComputedWidth() || 0));
  const height = Math.max(0, Math.round(node.yogaNode.getComputedHeight() || 0));
  if (width === 0 || height === 0) return null;
  const col1 = Math.round(left) + 1;
  const row1 = Math.round(top) + 1;
  return {
    left: col1,
    top: row1,
    right: col1 + width - 1,
    bottom: row1 + height - 1,
    width,
    height,
  };
}

export function isPointInBounds(bounds: ElementBounds | null, col: number, row: number): boolean {
  if (!bounds) return false;
  return col >= bounds.left && col <= bounds.right && row >= bounds.top && row <= bounds.bottom;
}

export function useMouse(
  handler: (event: TerminalMouseEvent) => void,
  options: { isActive?: boolean } = {}
): void {
  const isActive = options.isActive ?? true;
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!isActive) return;
    const listener = (ev: TerminalMouseEvent) => handlerRef.current(ev);
    mouseBus.on('mouse', listener);
    return () => {
      mouseBus.off('mouse', listener);
    };
  }, [isActive]);
}

export function useBoxClick(
  ref: React.RefObject<DOMElement | null>,
  onClick: (event: TerminalMouseEvent) => void,
  options: { isActive?: boolean } = {}
): void {
  const isActive = options.isActive ?? true;
  const onClickRef = useRef(onClick);
  onClickRef.current = onClick;

  useMouse(
    (ev) => {
      if (ev.type !== 'press' || ev.button !== 'left') return;
      const bounds = getNodeBounds(ref.current);
      if (isPointInBounds(bounds, ev.col, ev.row)) {
        onClickRef.current(ev);
      }
    },
    { isActive }
  );
}
