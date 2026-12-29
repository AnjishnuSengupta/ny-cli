#!/usr/bin/env bun

// cli-terminal.tsx
import path8 from "node:path";
import { fileURLToPath } from "node:url";
import React18 from "react";
import { render } from "ink";
import { TerminalInfoProvider } from "ink-picture";

// src/tui/App.tsx
import { EventEmitter as EventEmitter3 } from "node:events";
import React17, { useCallback, useEffect as useEffect9, useRef as useRef6, useState as useState13 } from "react";
import { Box as Box17, useApp, useInput as useInput10 } from "ink";

// src/tui/theme.ts
var NO_COLOR_MODE = Boolean(process.env.NO_COLOR && process.env.NO_COLOR !== "") || process.env.TERM === "dumb";
var theme = {
  sakura: NO_COLOR_MODE ? void 0 : "#F472B6",
  pink: NO_COLOR_MODE ? void 0 : "#EC4899",
  violet: NO_COLOR_MODE ? void 0 : "#8B5CF6",
  purple: NO_COLOR_MODE ? void 0 : "#A855F7",
  cyan: NO_COLOR_MODE ? void 0 : "#06B6D4",
  blue: NO_COLOR_MODE ? void 0 : "#0EA5E9",
  amber: NO_COLOR_MODE ? void 0 : "#F59E0B",
  yellow: NO_COLOR_MODE ? void 0 : "#FBBF24",
  mint: NO_COLOR_MODE ? void 0 : "#22C55E",
  crimson: NO_COLOR_MODE ? void 0 : "#EF4444",
  slate: NO_COLOR_MODE ? void 0 : "#6B7280",
  silver: NO_COLOR_MODE ? void 0 : "#CBD5E1",
  ink: NO_COLOR_MODE ? void 0 : "#F9FAFB"
};
var GRADIENT = ["#8B5CF6", "#0EA5E9", "#EC4899", "#F472B6"];
var SAKURA_GRADIENT = ["#F472B6", "#C084FC", "#38BDF8", "#F472B6"];
var ASCII_BANNER = [
  "\u2588\u2588\u2588\u2557   \u2588\u2588\u2557\u2588\u2588\u2557   \u2588\u2588\u2557       \u2588\u2588\u2588\u2588\u2588\u2588\u2557\u2588\u2588\u2557     \u2588\u2588\u2557",
  "\u2588\u2588\u2588\u2588\u2557  \u2588\u2588\u2551\u255A\u2588\u2588\u2557 \u2588\u2588\u2554\u255D      \u2588\u2588\u2554\u2550\u2550\u2550\u2550\u255D\u2588\u2588\u2551     \u2588\u2588\u2551",
  "\u2588\u2588\u2554\u2588\u2588\u2557 \u2588\u2588\u2551 \u255A\u2588\u2588\u2588\u2588\u2554\u255D \u2588\u2588\u2588\u2588\u2588\u2557\u2588\u2588\u2551     \u2588\u2588\u2551     \u2588\u2588\u2551",
  "\u2588\u2588\u2551\u255A\u2588\u2588\u2557\u2588\u2588\u2551  \u255A\u2588\u2588\u2554\u255D  \u255A\u2550\u2550\u2550\u2550\u255D\u2588\u2588\u2551     \u2588\u2588\u2551     \u2588\u2588\u2551",
  "\u2588\u2588\u2551 \u255A\u2588\u2588\u2588\u2588\u2551   \u2588\u2588\u2551         \u255A\u2588\u2588\u2588\u2588\u2588\u2588\u2557\u2588\u2588\u2588\u2588\u2588\u2588\u2588\u2557\u2588\u2588\u2551",
  "\u255A\u2550\u255D  \u255A\u2550\u2550\u2550\u255D   \u255A\u2550\u255D          \u255A\u2550\u2550\u2550\u2550\u2550\u255D\u255A\u2550\u2550\u2550\u2550\u2550\u2550\u255D\u255A\u2550\u255D"
];
var NEKO_ART = [
  "   /\\_/\\   ",
  "  ( o.o )  ",
  "   > ^ <   "
];
var NEKO_MOODS = {
  idle: "(=^\uFF65\u03C9\uFF65^=)",
  happy: "(\uFF89\u25D5\u30EE\u25D5)\uFF89*:\uFF65\uFF9F\u2727",
  loading: "(\u3064\u2727\u03C9\u2727)\u3064",
  playing: "\u266A(\u250C\u30FB\u3002\u30FB)\u250C",
  error: "(\uFF61\u2022\u0301\uFE3F\u2022\u0300\uFF61)",
  bye: "(\u273F\u25E0\u203F\u25E0)"
};
var GLYPHS = {
  brand: "\u2726",
  bolt: "\u2726",
  cursor: "\u25B8",
  bullet: "\u25C6",
  hollow: "\u25C7",
  starFull: "\u2605",
  starEmpty: "\u2606",
  play: "\u25B6",
  pause: "\u23F8",
  download: "\u2B07",
  check: "\u2713",
  cross: "\u2715",
  dotOn: "\u25CF",
  dotOff: "\u25CB"
};
function blendHex(a, b, t) {
  const clamp = Math.max(0, Math.min(1, t));
  const parse = (c) => [
    parseInt(c.slice(1, 3), 16),
    parseInt(c.slice(3, 5), 16),
    parseInt(c.slice(5, 7), 16)
  ];
  const [ar, ag, ab] = parse(a);
  const [br, bg, bb] = parse(b);
  const r = Math.round(ar + (br - ar) * clamp);
  const g = Math.round(ag + (bg - ag) * clamp);
  const blue = Math.round(ab + (bb - ab) * clamp);
  return `#${[r, g, blue].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}
function gradientColor(index, total, stops = GRADIENT) {
  if (NO_COLOR_MODE) return void 0;
  if (total <= 1) return stops[0];
  const t = Math.max(0, Math.min(1, index / (total - 1)));
  const scaled = t * (stops.length - 1);
  const idx = Math.min(Math.floor(scaled), stops.length - 2);
  const local = scaled - idx;
  return blendHex(stops[idx], stops[idx + 1], local);
}
function getAnimeDisplayTitle(a) {
  if (!a) return "Untitled";
  if (typeof a.name === "string" && a.name.trim()) return a.name.trim();
  if (typeof a.title === "string" && a.title.trim()) return a.title.trim();
  if (a.title && typeof a.title === "object") {
    return a.title.english || a.title.romaji || a.title.userPreferred || a.title.native || "Untitled";
  }
  if (a.titles && typeof a.titles === "object") {
    return a.titles.english || a.titles.romaji || a.titles.native || "Untitled";
  }
  if (typeof a.jname === "string" && a.jname.trim()) return a.jname.trim();
  return "Untitled";
}
function renderScore(score) {
  if (score === null || score === void 0 || isNaN(Number(score))) {
    return { glyphs: "\u25CB\u25CB\u25CB\u25CB\u25CB", bar: "\u2591\u2591\u2591\u2591\u2591\u2591\u2591\u2591\u2591\u2591", text: "N/A" };
  }
  const s = Math.max(0, Math.min(100, Number(score)));
  const outOf5 = s / 100 * 5;
  const full = Math.floor(outOf5);
  const half = outOf5 - full >= 0.4 ? 1 : 0;
  const empty = Math.max(0, 5 - full - half);
  const glyphs = "\u2605".repeat(full) + (half ? "\u25D0" : "") + "\u2606".repeat(empty);
  const barLen = 10;
  const filledBar = Math.round(s / 100 * barLen);
  const bar = "\u2588".repeat(filledBar) + "\u2591".repeat(barLen - filledBar);
  return { glyphs, bar, text: `${Math.round(s)}%` };
}
function formatTimeUntilAiring(seconds) {
  if (!seconds || seconds <= 0) return "airing soon";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor(seconds % 86400 / 3600);
  const m = Math.floor(seconds % 3600 / 60);
  if (d > 0) return `in ${d}d ${h}h`;
  if (h > 0) return `in ${h}h ${m}m`;
  return `in ${m}m`;
}
function wrapText(str, maxLen) {
  if (!str) return [];
  const clean = str.replace(/<[^>]+>/g, "").replace(/\r\n/g, "\n").replace(/\n+/g, " ").replace(/\s+/g, " ").trim();
  const words = clean.split(" ");
  const lines = [];
  let cur = "";
  for (const w of words) {
    if (!w) continue;
    if (cur.length + w.length + (cur ? 1 : 0) <= maxLen) {
      cur = cur ? `${cur} ${w}` : w;
    } else {
      if (cur) lines.push(cur);
      if (w.length > maxLen) {
        let rem = w;
        while (rem.length > maxLen) {
          lines.push(rem.slice(0, maxLen));
          rem = rem.slice(maxLen);
        }
        cur = rem;
      } else {
        cur = w;
      }
    }
  }
  if (cur) lines.push(cur);
  return lines;
}
function truncate(str, maxLen) {
  if (!str) return "";
  if (maxLen <= 3) return str.slice(0, maxLen);
  return str.length > maxLen ? `${str.slice(0, maxLen - 1)}\u2026` : str;
}

// src/tui/hooks/useTerminalSize.ts
import { useState as useState2, useEffect as useEffect3 } from "react";
import { useStdout as useStdout2 } from "ink";

// src/tui/components/AnimeEffects.tsx
import { EventEmitter as EventEmitter2 } from "node:events";
import React, { useEffect as useEffect2, useRef as useRef2, useState } from "react";
import { Box, Text, useInput, useStdout } from "ink";

// src/tui/hooks/useTerminalMouse.ts
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { StringDecoder } from "node:string_decoder";
import { useEffect, useRef } from "react";
var mouseBus = new EventEmitter();
mouseBus.setMaxListeners(64);
var SGR_MOUSE_RE = /\x1b\[<(\d+);(\d+);(\d+)([Mm])/g;
var X10_MOUSE_RE = /\x1b\[M([\s\S]{3})/g;
var TRAILING_SGR_PREFIX_RE = /\x1b(?:\[(?:<(?:[\d;]{0,20})?)?)?$/;
var TRAILING_X10_PREFIX_RE = /\x1b\[M[\s\S]{0,2}$/;
function decodeSgrEvent(code, col, row, terminator) {
  const shift = Boolean(code & 4);
  const meta = Boolean(code & 8);
  const ctrl = Boolean(code & 16);
  if (code & 64) {
    const dir = code & 3;
    const type = dir === 0 ? "scrollUp" : dir === 1 ? "scrollDown" : dir === 2 ? "scrollLeft" : "scrollRight";
    return { type, button: "wheel", col, row, shift, meta, ctrl };
  }
  if (code & 32) {
    return null;
  }
  const low = code & 3;
  const button = low === 0 ? "left" : low === 1 ? "middle" : low === 2 ? "right" : "none";
  if (button === "none") return null;
  return {
    type: terminator === "m" ? "release" : "press",
    button,
    col,
    row,
    shift,
    meta,
    ctrl
  };
}
function extractMouseEvents(chunkText, pending = "") {
  const combined = pending + chunkText;
  const events = [];
  let processable = combined;
  let nextPending = "";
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
    return "";
  });
  stripped = stripped.replace(X10_MOUSE_RE, (_full, payload) => {
    const cb = payload.charCodeAt(0) - 32;
    const cx = payload.charCodeAt(1) - 32;
    const cy = payload.charCodeAt(2) - 32;
    if (cb >= 0 && cx >= 1 && cy >= 1) {
      const low = cb & 3;
      if (cb & 64) {
        events.push({
          type: low === 0 ? "scrollUp" : "scrollDown",
          button: "wheel",
          col: cx,
          row: cy,
          shift: Boolean(cb & 4),
          meta: Boolean(cb & 8),
          ctrl: Boolean(cb & 16)
        });
      } else if (low === 3) {
        events.push({
          type: "release",
          button: "left",
          col: cx,
          row: cy,
          shift: Boolean(cb & 4),
          meta: Boolean(cb & 8),
          ctrl: Boolean(cb & 16)
        });
      } else {
        const button = low === 0 ? "left" : low === 1 ? "middle" : "right";
        events.push({
          type: "press",
          button,
          col: cx,
          row: cy,
          shift: Boolean(cb & 4),
          meta: Boolean(cb & 8),
          ctrl: Boolean(cb & 16)
        });
      }
    }
    return "";
  });
  return { keyboardText: stripped, events, nextPending };
}
function createMouseFilteredStdin(sourceStdin) {
  const pass = new PassThrough();
  const decoder = new StringDecoder("utf8");
  let pending = "";
  let flushTimer = null;
  let cleaned = false;
  pass.isTTY = Boolean(sourceStdin.isTTY);
  pass.setRawMode = (mode) => {
    try {
      sourceStdin.setRawMode?.(mode);
    } catch {
    }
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
      pending = "";
      pass.write(toFlush);
    }, 12);
    flushTimer.unref?.();
  };
  const onData = (chunk) => {
    if (cleaned) return;
    clearFlushTimer();
    const text = typeof chunk === "string" ? chunk : decoder.write(chunk);
    if (!text) return;
    const { keyboardText, events, nextPending } = extractMouseEvents(text, pending);
    pending = nextPending;
    if (keyboardText) {
      pass.write(keyboardText);
    }
    for (const ev of events) {
      mouseBus.emit("mouse", ev);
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
      pending = "";
    }
    pass.end();
  };
  sourceStdin.on("data", onData);
  sourceStdin.on("end", onEnd);
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    clearFlushTimer();
    sourceStdin.off("data", onData);
    sourceStdin.off("end", onEnd);
  };
  return {
    stdin: pass,
    cleanup
  };
}
function getNodeBounds(node) {
  if (!node?.yogaNode) return null;
  let left = 0;
  let top = 0;
  let cur = node;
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
    height
  };
}
function isPointInBounds(bounds, col, row) {
  if (!bounds) return false;
  return col >= bounds.left && col <= bounds.right && row >= bounds.top && row <= bounds.bottom;
}
function useMouse(handler, options = {}) {
  const isActive = options.isActive ?? true;
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  useEffect(() => {
    if (!isActive) return;
    const listener = (ev) => handlerRef.current(ev);
    mouseBus.on("mouse", listener);
    return () => {
      mouseBus.off("mouse", listener);
    };
  }, [isActive]);
}
function useBoxClick(ref, onClick, options = {}) {
  const isActive = options.isActive ?? true;
  const onClickRef = useRef(onClick);
  onClickRef.current = onClick;
  useMouse(
    (ev) => {
      if (ev.type !== "press" || ev.button !== "left") return;
      const bounds = getNodeBounds(ref.current);
      if (isPointInBounds(bounds, ev.col, ev.row)) {
        onClickRef.current(ev);
      }
    },
    { isActive }
  );
}

// src/tui/components/AnimeEffects.tsx
var artworkRedrawBus = new EventEmitter2();
artworkRedrawBus.setMaxListeners(32);
var pixelPosterBus = new EventEmitter2();
pixelPosterBus.setMaxListeners(64);
var sharedAnimBus = new EventEmitter2();
sharedAnimBus.setMaxListeners(64);
var sharedPhase = 0;
var sharedTimer = null;
var sharedSubscribers = 0;
var activePosters = /* @__PURE__ */ new Map();
var overlayOpen = false;
function currentPixelPosterProtocol() {
  if (activePosters.size === 0) return null;
  for (const proto of activePosters.values()) {
    if (proto === "sixel") return "sixel";
  }
  for (const proto of activePosters.values()) {
    if (proto === "iterm2") return "iterm2";
  }
  return "kitty";
}
function registerPixelPoster(active, protocol = "kitty") {
  if (!active) return () => {
  };
  const token = /* @__PURE__ */ Symbol("pixel-poster");
  const prev = currentPixelPosterProtocol();
  activePosters.set(token, protocol);
  const next = currentPixelPosterProtocol();
  if (next !== prev) pixelPosterBus.emit("change", next);
  return () => {
    const before = currentPixelPosterProtocol();
    activePosters.delete(token);
    const after = currentPixelPosterProtocol();
    if (after !== before) pixelPosterBus.emit("change", after);
  };
}
function setOverlayOpen(open) {
  overlayOpen = open;
}
function isOverlayOpen() {
  return overlayOpen;
}
function usePixelPosterProtocol() {
  const [proto, setProto] = useState(() => currentPixelPosterProtocol());
  useEffect2(() => {
    const onChange = (next) => setProto(next);
    pixelPosterBus.on("change", onChange);
    setProto(currentPixelPosterProtocol());
    return () => {
      pixelPosterBus.off("change", onChange);
    };
  }, []);
  return proto;
}
function hexToFgSgr(hex) {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return "";
  return `\x1B[38;2;${r};${g};${b}m`;
}
function paintCellsDirect(stdout, writes) {
  if (!stdout || !writes.length || NO_COLOR_MODE || overlayOpen) return;
  const termOut = stdout;
  if (!termOut.isTTY) return;
  const maxRows = termOut.rows || 24;
  const maxCols = termOut.columns || 80;
  let out = "\x1B[?2026h\x1B7";
  let wroteAny = false;
  for (const w of writes) {
    if (w.row < 1 || w.col < 1 || w.row > maxRows || w.col > maxCols) continue;
    out += `\x1B[${w.row};${w.col}H${w.text}`;
    wroteAny = true;
  }
  if (!wroteAny) return;
  out += "\x1B[0m\x1B8\x1B[?2026l";
  termOut.write(out);
}
function startSharedTimer() {
  if (sharedTimer) return;
  sharedTimer = setInterval(() => {
    sharedPhase = (sharedPhase + 1) % 1200;
    sharedAnimBus.emit("tick", sharedPhase);
  }, 180);
  sharedTimer.unref?.();
}
function subscribeSharedAnimation(onTick, active) {
  if (!active) return () => {
  };
  sharedSubscribers++;
  startSharedTimer();
  sharedAnimBus.on("tick", onTick);
  return () => {
    sharedAnimBus.off("tick", onTick);
    sharedSubscribers = Math.max(0, sharedSubscribers - 1);
    if (sharedSubscribers === 0 && sharedTimer) {
      clearInterval(sharedTimer);
      sharedTimer = null;
    }
  };
}
function useSharedAnimationPhase(active) {
  const [phase, setPhase] = useState(sharedPhase);
  useEffect2(() => {
    if (!active) return;
    return subscribeSharedAnimation((p) => setPhase(p), true);
  }, [active]);
  return phase;
}
var SAKURA_GLYPHS = ["\u2726", "\uFF61", "\u22C6", "\xB7", "\u2727", "\xB0"];
function AnimatedHeroBanner({
  animations,
  showParticles = true
}) {
  const phase = useSharedAnimationPhase(animations) % 60;
  return /* @__PURE__ */ React.createElement(Box, { flexDirection: "column", alignItems: "center" }, ASCII_BANNER.map((line, row) => {
    const leftIdx = (row + Math.floor(phase / 3)) % SAKURA_GLYPHS.length;
    const rightIdx = (row + 3 + Math.floor(phase / 4)) % SAKURA_GLYPHS.length;
    const posL = animations ? (row + Math.floor(phase / 4)) % 5 : row % 5;
    const posR = 4 - posL;
    const leftTrack = " ".repeat(posL) + SAKURA_GLYPHS[leftIdx] + " ".repeat(5 - posL);
    const rightTrack = " ".repeat(posR) + SAKURA_GLYPHS[rightIdx] + " ".repeat(5 - posR);
    const pColorL = gradientColor(row + phase, 60, SAKURA_GRADIENT);
    const pColorR = gradientColor(row + 20 + phase, 60, SAKURA_GRADIENT);
    const segSize = 4;
    const segments = [];
    for (let col = 0; col < line.length; col += segSize) {
      const idx = (row * 2 + Math.floor(col / segSize) + Math.floor(phase / 2)) % 24;
      segments.push({
        text: line.slice(col, col + segSize),
        color: gradientColor(idx, 24)
      });
    }
    return /* @__PURE__ */ React.createElement(Box, { key: row, justifyContent: "center" }, showParticles ? /* @__PURE__ */ React.createElement(Text, { color: pColorL, dimColor: row % 2 === 1 }, leftTrack) : null, /* @__PURE__ */ React.createElement(Text, { bold: true }, segments.map((seg, i) => /* @__PURE__ */ React.createElement(Text, { key: i, color: seg.color }, seg.text))), showParticles ? /* @__PURE__ */ React.createElement(Text, { color: pColorR, dimColor: row % 2 === 0 }, rightTrack) : null);
  }));
}
function ShimmerText({
  text,
  animations = true
}) {
  const rawPhase = useSharedAnimationPhase(animations && !NO_COLOR_MODE && text.length > 0);
  const offset = text.length > 0 ? rawPhase % text.length : 0;
  if (!animations || NO_COLOR_MODE) {
    return /* @__PURE__ */ React.createElement(Text, { color: theme.sakura, bold: true }, text);
  }
  return /* @__PURE__ */ React.createElement(Text, null, text.split("").map((ch, idx) => /* @__PURE__ */ React.createElement(
    Text,
    {
      key: idx,
      color: gradientColor((idx + offset) % Math.max(2, text.length), Math.max(2, text.length), SAKURA_GRADIENT),
      bold: true
    },
    ch
  )));
}
function WaveText({
  text,
  animations = true
}) {
  const phase = useSharedAnimationPhase(animations && !NO_COLOR_MODE) % 60;
  if (!animations || NO_COLOR_MODE) {
    return /* @__PURE__ */ React.createElement(Text, { color: theme.cyan, bold: true }, text);
  }
  return /* @__PURE__ */ React.createElement(Text, null, text.split("").map((ch, idx) => /* @__PURE__ */ React.createElement(Text, { key: idx, color: GRADIENT[(idx + phase) % GRADIENT.length], bold: true }, ch)));
}
function GlowBox({
  children,
  baseColor = "#8B5CF6",
  glowColor = "#F472B6",
  active = true,
  animations = true,
  width,
  height,
  paddingX = 1,
  paddingY = 0,
  marginRight,
  marginBottom,
  justifyContent,
  alignItems
}) {
  const { stdout } = useStdout();
  const boxRef = useRef2(null);
  const posterProto = usePixelPosterProtocol();
  const hasPixelPoster = Boolean(posterProto);
  const canDirectPaint = posterProto === "kitty" || posterProto === "iterm2";
  const shouldAnimate = Boolean(active && animations && !NO_COLOR_MODE);
  const phase = useSharedAnimationPhase(shouldAnimate && !hasPixelPoster) % 24;
  useEffect2(() => {
    if (!shouldAnimate || !canDirectPaint) return;
    return subscribeSharedAnimation((rawPhase) => {
      if (overlayOpen) return;
      const bounds = getNodeBounds(boxRef.current);
      if (!bounds || bounds.width < 2 || bounds.height < 2) return;
      const p = rawPhase % 24;
      const hex = blendHex(baseColor, glowColor, (Math.sin(p / 24 * Math.PI * 2) + 1) / 2);
      const fg = hexToFgSgr(hex);
      if (!fg) return;
      const horiz = "\u2500".repeat(Math.max(0, bounds.width - 2));
      const writes = [
        { row: bounds.top, col: bounds.left, text: `${fg}\u256D${horiz}\u256E` },
        { row: bounds.bottom, col: bounds.left, text: `${fg}\u2570${horiz}\u256F` }
      ];
      for (let r = bounds.top + 1; r < bounds.bottom; r++) {
        writes.push({ row: r, col: bounds.left, text: `${fg}\u2502` });
        writes.push({ row: r, col: bounds.right, text: `${fg}\u2502` });
      }
      paintCellsDirect(stdout, writes);
    }, true);
  }, [shouldAnimate, canDirectPaint, baseColor, glowColor, stdout]);
  const borderColor = NO_COLOR_MODE ? void 0 : !active ? theme.slate : !animations || hasPixelPoster ? baseColor : blendHex(baseColor, glowColor, (Math.sin(phase / 24 * Math.PI * 2) + 1) / 2);
  return /* @__PURE__ */ React.createElement(
    Box,
    {
      ref: boxRef,
      width,
      height,
      flexDirection: "column",
      borderStyle: "round",
      borderColor,
      paddingX,
      paddingY,
      marginRight,
      marginBottom,
      justifyContent,
      alignItems
    },
    children
  );
}
function NekoLoader({ text = "Loading...", animations = true }) {
  const [tick, setTick] = useState(0);
  const frames = ["\u280B", "\u2819", "\u2839", "\u2838", "\u283C", "\u2834", "\u2826", "\u2827", "\u2807", "\u280F"];
  useEffect2(() => {
    if (!animations) return;
    const t = setInterval(() => setTick((n) => (n + 1) % frames.length), 90);
    return () => clearInterval(t);
  }, [animations]);
  return /* @__PURE__ */ React.createElement(Box, { flexDirection: "column", alignItems: "center" }, NEKO_ART.map((line, i) => /* @__PURE__ */ React.createElement(Text, { key: i, color: gradientColor(i + tick, 12), bold: true }, line)), /* @__PURE__ */ React.createElement(Text, { color: theme.sakura, bold: true }, animations ? frames[tick] : "\u25C6", " ", text));
}
function EqualizerBars({
  paused = false,
  animations = true,
  bars = 14
}) {
  const [tick, setTick] = useState(0);
  const levels = ["\u2581", "\u2582", "\u2583", "\u2584", "\u2585", "\u2586", "\u2587", "\u2588"];
  useEffect2(() => {
    if (paused || !animations) return;
    const t = setInterval(() => setTick((n) => (n + 1) % 32), 110);
    return () => clearInterval(t);
  }, [paused, animations]);
  return /* @__PURE__ */ React.createElement(Text, null, Array.from({ length: bars }, (_, i) => {
    const idx = paused || !animations ? 1 : Math.floor((Math.sin((tick + i * 2) * 0.55) + 1) * 3.5);
    return /* @__PURE__ */ React.createElement(Text, { key: i, color: gradientColor(i, bars, SAKURA_GRADIENT), bold: true }, levels[Math.max(0, Math.min(levels.length - 1, idx))], " ");
  }));
}
function ExitSplash({ animations, onDone }) {
  const [step, setStep] = useState(0);
  const frames = ["(\u273F\u25E0\u203F\u25E0)\uFF89", "(\u273F\u25E0\u203F\u25E0)\uFF89\uFF9E", "(\uFF89\u25D5\u30EE\u25D5)\uFF89*:\uFF65\uFF9F\u2727"];
  const onDoneRef = React.useRef(onDone);
  onDoneRef.current = onDone;
  useInput(() => {
    onDoneRef.current();
  });
  useEffect2(() => {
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
  return /* @__PURE__ */ React.createElement(Box, { flexDirection: "column", alignItems: "center", justifyContent: "center", paddingY: 2 }, /* @__PURE__ */ React.createElement(AnimatedHeroBanner, { animations, showParticles: false }), /* @__PURE__ */ React.createElement(Box, { marginTop: 2, borderStyle: "round", borderColor: theme.sakura, paddingX: 3, paddingY: 1, flexDirection: "column", alignItems: "center" }, /* @__PURE__ */ React.createElement(Text, { color: theme.sakura, bold: true }, frames[step % frames.length], "  Mata ne! See you next episode!"), /* @__PURE__ */ React.createElement(Text, { color: theme.cyan, dimColor: true }, NEKO_MOODS.happy, "  Thanks for watching with NY-CLI")));
}

// src/tui/hooks/useTerminalSize.ts
function computeLayout(cols, rows) {
  const safeCols = Math.max(40, cols || 80);
  const safeRows = Math.max(16, rows || 24);
  const contentWidth = Math.max(38, safeCols - 2);
  let mode = "compact";
  if (safeCols >= 104 && safeRows >= 24) mode = "wide";
  else if (safeCols >= 76 && safeRows >= 20) mode = "medium";
  const showHeroBanner = safeCols >= 52 && safeRows >= 22;
  const showInspector = mode !== "compact";
  const gap = showInspector ? 2 : 0;
  const rightPaneWidth = mode === "wide" ? Math.min(52, Math.max(36, Math.floor(contentWidth * 0.44))) : mode === "medium" ? Math.min(38, Math.max(28, Math.floor(contentWidth * 0.4))) : contentWidth;
  const leftPaneWidth = showInspector ? Math.max(32, contentWidth - rightPaneWidth - gap) : contentWidth;
  const artworkWidth = mode === "wide" ? 28 : mode === "medium" ? 20 : Math.min(24, contentWidth - 4);
  const artworkHeight = mode === "wide" ? safeRows >= 32 ? 12 : 10 : mode === "medium" ? 8 : 7;
  const headerRows = showHeroBanner ? safeRows >= 27 ? 8 : 7 : 1;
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
    paneHeight
  };
}
function useTerminalSize() {
  const { stdout } = useStdout2();
  const termOut = stdout;
  const [size, setSize] = useState2(() => ({
    cols: termOut.columns || 80,
    rows: termOut.rows || 24
  }));
  useEffect3(() => {
    let timer = null;
    const onResize = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        setSize({
          cols: termOut.columns || 80,
          rows: termOut.rows || 24
        });
        setTimeout(() => artworkRedrawBus.emit("redraw"), 30).unref?.();
      }, 40);
    };
    stdout.on("resize", onResize);
    return () => {
      if (timer) clearTimeout(timer);
      stdout.off("resize", onResize);
    };
  }, [stdout, termOut]);
  return computeLayout(size.cols, size.rows);
}

// src/services/api.ts
var defaultPort = process.env.NY_PORT || "43201";
var API_BASE = process.env.NYCLI_API_BASE || `http://127.0.0.1:${defaultPort}`;
async function getJson(apiPath) {
  const res = await fetch(`${API_BASE}${apiPath}`, {
    signal: AbortSignal.timeout(25e3)
  });
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    const snippet = text.slice(0, 120).replace(/\s+/g, " ").trim();
    throw new Error(`Non-JSON response (HTTP ${res.status}): ${snippet || "(empty response)"}`);
  }
  if (!res.ok || body?.success === false) {
    const err = new Error(body?.error || body?.message || `HTTP ${res.status}`);
    err.attempts = body?.data?.attempts || body?.attempts || [];
    throw err;
  }
  return body?.data !== void 0 ? body.data : body;
}
async function fetchHomeFeed() {
  try {
    const data = await getJson("/api/aniwatch?action=home");
    return {
      trending: data?.trendingAnimes || data?.trending || [],
      popular: data?.mostPopularAnimes || data?.popular || [],
      spotlight: data?.spotlightAnimes || data?.spotlight || []
    };
  } catch {
    try {
      const b = await getJson("/api/aniwatch?action=browse&category=trending&page=1");
      return { trending: b?.animes || [], popular: [], spotlight: [] };
    } catch {
      return { trending: [], popular: [], spotlight: [] };
    }
  }
}
async function fetchAnimeInfo(id) {
  return await getJson(`/api/aniwatch?action=info&id=${encodeURIComponent(id)}`);
}
async function searchAnime(query, page = 1) {
  const data = await getJson(`/api/aniwatch?action=search&q=${encodeURIComponent(query)}&page=${page}`);
  return data?.animes || (Array.isArray(data) ? data : []);
}
var imageUrlCache = /* @__PURE__ */ new Map();
async function getAnimeImageUrl(title) {
  const cacheKey = title.toLowerCase().trim();
  if (!cacheKey) return null;
  if (imageUrlCache.has(cacheKey)) {
    return imageUrlCache.get(cacheKey) || null;
  }
  try {
    const backendResults = await searchAnime(title, 1);
    const hit = backendResults.find((a) => Boolean(a?.poster || a?.artwork));
    const poster = hit?.poster || hit?.artwork;
    if (poster) {
      imageUrlCache.set(cacheKey, poster);
      return poster;
    }
  } catch {
  }
  try {
    const searchQuery = encodeURIComponent(title.split(" ").slice(0, 3).join(" "));
    const response = await fetch(
      `https://api.jikan.moe/v4/anime?q=${searchQuery}&order_by=members&sort=desc&limit=1&sfw=true`,
      { signal: AbortSignal.timeout(4e3) }
    );
    if (response.ok) {
      const data = await response.json();
      const anime = data?.data?.[0];
      const imageUrl = anime?.images?.jpg?.large_image_url || anime?.images?.jpg?.image_url;
      if (imageUrl) {
        imageUrlCache.set(cacheKey, imageUrl);
        return imageUrl;
      }
    }
  } catch {
  }
  return null;
}

// src/services/storage.ts
import crypto from "node:crypto";
import fs3 from "node:fs";
import os3 from "node:os";
import path3 from "node:path";

// paths.mjs
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
var home = os.homedir();
function resolvePlatformDirs(platform = process.platform, env = process.env, customHome = os.homedir()) {
  let config, state, data, cache;
  if (platform === "win32") {
    const appData = (env.APPDATA || (customHome ? path.win32.join(customHome, "AppData", "Roaming") : "")).replace(/\//g, "\\");
    const localAppData = (env.LOCALAPPDATA || (customHome ? path.win32.join(customHome, "AppData", "Local") : "")).replace(/\//g, "\\");
    config = appData ? `${appData}\\ny-cli` : "ny-cli";
    state = localAppData ? `${localAppData}\\ny-cli` : "ny-cli";
    data = localAppData ? `${localAppData}\\ny-cli` : "ny-cli";
    cache = localAppData ? `${localAppData}\\ny-cli\\cache` : "ny-cli\\cache";
  } else if (platform === "darwin") {
    const appSupport = path.join(customHome, "Library", "Application Support", "ny-cli");
    config = appSupport;
    state = path.join(appSupport, "state");
    data = path.join(appSupport, "data");
    cache = path.join(customHome, "Library", "Caches", "ny-cli");
  } else {
    config = env.XDG_CONFIG_HOME ? path.join(env.XDG_CONFIG_HOME, "ny-cli") : path.join(customHome, ".config", "ny-cli");
    state = env.XDG_STATE_HOME ? path.join(env.XDG_STATE_HOME, "ny-cli") : path.join(customHome, ".local", "state", "ny-cli");
    data = env.XDG_DATA_HOME ? path.join(env.XDG_DATA_HOME, "ny-cli") : path.join(customHome, ".local", "share", "ny-cli");
    cache = env.XDG_CACHE_HOME ? path.join(env.XDG_CACHE_HOME, "ny-cli") : path.join(customHome, ".cache", "ny-cli");
  }
  return { configDir: config, stateDir: state, dataDir: data, cacheDir: cache };
}
var defaultDirs = resolvePlatformDirs();
var configDir = defaultDirs.configDir;
var stateDir = defaultDirs.stateDir;
var dataDir = defaultDirs.dataDir;
var cacheDir = defaultDirs.cacheDir;
var configFile = path.join(configDir, "config.json");
var settingsFile = path.join(configDir, "settings.json");
var authFile = path.join(configDir, "auth");
var pidFile = path.join(stateDir, "ny-cli.pid");
var logFile = path.join(stateDir, "backend.log");
var historyFile = path.join(dataDir, "history");
var myListFile = path.join(dataDir, "my-list.json");
var anime4kDir = path.join(dataDir, "anime4k");
var artworkCacheDir = path.join(cacheDir, "artwork");
var sessionsDir = path.join(stateDir, "sessions");
var progressFile = path.join(dataDir, "progress");
function getSudoTargetUser() {
  if (typeof process.getuid === "function" && process.getuid() === 0 && process.env.SUDO_USER && process.env.SUDO_USER !== "root") {
    const uid = parseInt(process.env.SUDO_UID, 10);
    const gid = parseInt(process.env.SUDO_GID, 10);
    if (!isNaN(uid) && uid > 0 && !isNaN(gid) && gid >= 0) {
      return { uid, gid };
    }
  }
  return null;
}
function migrateLegacyPaths(customHome = home, customTargetDirs = null) {
  const legacyConfig = path.join(customHome, ".config", "ny-cli");
  const targetConfig = customTargetDirs?.configDir || configDir;
  const targetState = customTargetDirs?.stateDir || stateDir;
  if (fs.existsSync(legacyConfig)) {
    if (legacyConfig !== targetConfig) {
      try {
        if (!fs.existsSync(targetConfig)) {
          fs.mkdirSync(targetConfig, { recursive: true, mode: process.platform === "win32" ? 511 : 448 });
        }
        for (const file of ["config.json", "settings.json", "auth"]) {
          const src = path.join(legacyConfig, file);
          const dst = path.join(targetConfig, file);
          if (fs.existsSync(src) && !fs.existsSync(dst)) {
            try {
              fs.copyFileSync(src, dst);
            } catch {
            }
          }
        }
      } catch {
      }
    }
    if (legacyConfig !== targetState) {
      try {
        if (!fs.existsSync(targetState)) {
          fs.mkdirSync(targetState, { recursive: true, mode: process.platform === "win32" ? 511 : 448 });
        }
        for (const file of ["history.json", "backend.log"]) {
          const src = path.join(legacyConfig, file);
          const dst = path.join(targetState, file);
          if (fs.existsSync(src) && !fs.existsSync(dst)) {
            try {
              fs.copyFileSync(src, dst);
            } catch {
            }
          }
        }
      } catch {
      }
    }
  }
}
function ensureDirs() {
  const targetUser = getSudoTargetUser();
  const dirMode = process.platform === "win32" ? 511 : 448;
  for (const dir of [configDir, stateDir, dataDir, cacheDir, artworkCacheDir, anime4kDir, sessionsDir]) {
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true, mode: dirMode });
      }
      if (process.platform !== "win32") {
        try {
          fs.chmodSync(dir, dirMode);
        } catch {
        }
        if (targetUser) {
          try {
            fs.chownSync(dir, targetUser.uid, targetUser.gid);
          } catch {
          }
        }
      }
    } catch {
    }
  }
  migrateLegacyPaths();
}
function ensureSecureAuthFile() {
  const targetUser = getSudoTargetUser();
  const legacyAuthLocations = [
    path.join(home, ".ny-cli-auth"),
    path.join(home, ".ny-cli", "auth")
  ];
  for (const leg of legacyAuthLocations) {
    if (fs.existsSync(leg) && !fs.existsSync(authFile)) {
      try {
        fs.copyFileSync(leg, authFile);
        fs.unlinkSync(leg);
      } catch {
      }
    }
  }
  if (fs.existsSync(authFile) && process.platform !== "win32") {
    try {
      if (targetUser) {
        try {
          fs.chownSync(authFile, targetUser.uid, targetUser.gid);
        } catch {
        }
      }
      const stat = fs.statSync(authFile);
      if ((stat.mode & 63) !== 0) {
        fs.chmodSync(authFile, 384);
      }
    } catch {
    }
  }
}
function ensureSecureFiles() {
  ensureSecureAuthFile();
  if (process.platform === "win32") return;
  const targetUser = getSudoTargetUser();
  const sensitiveFiles = [
    configFile,
    settingsFile,
    pidFile,
    historyFile,
    progressFile,
    logFile
  ];
  for (const file of sensitiveFiles) {
    if (fs.existsSync(file)) {
      try {
        if (targetUser) {
          try {
            fs.chownSync(file, targetUser.uid, targetUser.gid);
          } catch {
          }
        }
        const stat = fs.statSync(file);
        if ((stat.mode & 63) !== 0) {
          fs.chmodSync(file, 384);
        }
      } catch {
      }
    }
  }
}
ensureDirs();
ensureSecureAuthFile();

// config.mjs
import fs2 from "node:fs";
import os2 from "node:os";
import path2 from "node:path";
var VALID_DNS_MODES = ["system", "cloudflare-udp", "cloudflare-doh"];
var VALID_PLAYERS = ["auto", "mpv", "vlc", "syncplay"];
var VALID_SKIP_MODES = ["off", "chapters", "auto"];
var VALID_ANIME4K_MODES = ["A", "B", "C", "A+A", "B+B", "C+A"];
var DEFAULT_CONFIG = {
  relayUrl: "",
  proxyUrl: "",
  dns: "cloudflare-doh",
  player: "auto",
  syncplayHost: "",
  syncplayName: "",
  skipMode: "off",
  anime4k: false,
  anime4kMode: "A",
  animations: true,
  adultFilter: true,
  downloadDir: "",
  providers: {
    zokoanime: true,
    miruro: true,
    justanime: true,
    megaplay: true,
    anikoto: true,
    shiro: true,
    shonen: true,
    hianime: true,
    kickassanime: true,
    animeheaven: true,
    vidsrc: true
  }
};
var cachedConfig = null;
function redactUrl(str) {
  if (typeof str !== "string") return "";
  const trimmed = str.trim();
  if (!trimmed) return "";
  try {
    const u = new URL(trimmed);
    if (u.username || u.password) {
      u.username = "***";
      u.password = "***";
    }
    return u.toString();
  } catch {
    return trimmed.replace(/:\/\/([^:@/]+):([^@/]+)@/g, "://***:***@");
  }
}
function sanitizeUrl(str) {
  if (typeof str !== "string") return "";
  const trimmed = str.trim();
  if (!trimmed) return "";
  try {
    const u = new URL(trimmed);
    if (u.protocol === "http:" || u.protocol === "https:") {
      return trimmed;
    }
    console.warn(`[config] invalid protocol for URL: ${redactUrl(trimmed)}`);
    return "";
  } catch {
    console.warn(`[config] invalid URL format: ${redactUrl(trimmed)}`);
    return "";
  }
}
function parseBoolEnv(val) {
  const norm = String(val).trim().toLowerCase();
  return norm !== "0" && norm !== "false" && norm !== "no" && norm !== "off";
}
function readJsonObject(filePath, label) {
  if (!fs2.existsSync(filePath)) return {};
  try {
    const raw = fs2.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      console.warn(`[config] warning: ${label} (${filePath}) must be a JSON object, ignoring`);
      return {};
    }
    return parsed;
  } catch (err) {
    console.warn(`[config] error reading ${filePath}: ${err.message}, ignoring`);
    return {};
  }
}
function getDefaultDownloadDir() {
  return path2.join(os2.homedir(), "Downloads", "ny-cli");
}
function loadConfigWithSources(options = {}) {
  const overrides = options.overrides || {};
  ensureDirs();
  const fileContent = readJsonObject(configFile, "config.json");
  const legacySettings = readJsonObject(settingsFile, "settings.json");
  const result = {
    relayUrl: DEFAULT_CONFIG.relayUrl,
    proxyUrl: DEFAULT_CONFIG.proxyUrl,
    dns: DEFAULT_CONFIG.dns,
    player: DEFAULT_CONFIG.player,
    skipMode: DEFAULT_CONFIG.skipMode,
    anime4k: DEFAULT_CONFIG.anime4k,
    anime4kMode: DEFAULT_CONFIG.anime4kMode,
    animations: DEFAULT_CONFIG.animations,
    adultFilter: DEFAULT_CONFIG.adultFilter,
    downloadDir: DEFAULT_CONFIG.downloadDir,
    providers: { ...DEFAULT_CONFIG.providers }
  };
  const sources = {
    relayUrl: "default",
    proxyUrl: "default",
    dns: "default",
    player: "default",
    syncplayHost: "default",
    syncplayName: "default",
    skipMode: "default",
    anime4k: "default",
    anime4kMode: "default",
    animations: "default",
    adultFilter: "default",
    downloadDir: "default",
    providers: Object.fromEntries(Object.keys(DEFAULT_CONFIG.providers).map((k) => [k, "default"]))
  };
  const pickFileVal = (key) => {
    if (fileContent[key] !== void 0) return { val: fileContent[key], src: "config.json" };
    if (legacySettings[key] !== void 0) return { val: legacySettings[key], src: "settings.json" };
    return null;
  };
  const fileRelay = pickFileVal("relayUrl");
  if (fileRelay) {
    if (typeof fileRelay.val === "string") {
      result.relayUrl = sanitizeUrl(fileRelay.val);
      sources.relayUrl = fileRelay.src;
    } else {
      console.warn(`[config] invalid relayUrl in config (expected string): ${fileRelay.val}`);
    }
  }
  if (process.env.NY_RELAY_URL !== void 0) {
    result.relayUrl = sanitizeUrl(process.env.NY_RELAY_URL);
    sources.relayUrl = "env:NY_RELAY_URL";
  }
  const fileProxy = pickFileVal("proxyUrl");
  if (fileProxy) {
    if (typeof fileProxy.val === "string") {
      result.proxyUrl = sanitizeUrl(fileProxy.val);
      sources.proxyUrl = fileProxy.src;
    } else {
      console.warn(`[config] invalid proxyUrl in config (expected string): ${fileProxy.val}`);
    }
  }
  const proxyEnvEntry = [
    ["NY_PROXY_URL", process.env.NY_PROXY_URL],
    ["NY_PROXY", process.env.NY_PROXY],
    ["HTTPS_PROXY", process.env.HTTPS_PROXY],
    ["HTTP_PROXY", process.env.HTTP_PROXY],
    ["https_proxy", process.env.https_proxy],
    ["http_proxy", process.env.http_proxy]
  ].find(([, v]) => Boolean(v));
  if (proxyEnvEntry) {
    result.proxyUrl = sanitizeUrl(proxyEnvEntry[1]);
    sources.proxyUrl = `env:${proxyEnvEntry[0]}`;
  }
  const fileDns = pickFileVal("dns");
  if (fileDns) {
    if (typeof fileDns.val === "string" && VALID_DNS_MODES.includes(fileDns.val.toLowerCase())) {
      result.dns = fileDns.val.toLowerCase();
      sources.dns = fileDns.src;
    } else {
      console.warn(`[config] invalid dns mode '${fileDns.val}', valid options: ${VALID_DNS_MODES.join(", ")}`);
    }
  }
  if (process.env.NY_DNS) {
    const envDns = process.env.NY_DNS.trim().toLowerCase();
    if (VALID_DNS_MODES.includes(envDns)) {
      result.dns = envDns;
      sources.dns = "env:NY_DNS";
    } else {
      console.warn(`[config] invalid NY_DNS env '${process.env.NY_DNS}', valid options: ${VALID_DNS_MODES.join(", ")}`);
    }
  }
  const filePlayer = pickFileVal("player");
  if (filePlayer) {
    if (typeof filePlayer.val === "string" && VALID_PLAYERS.includes(filePlayer.val.toLowerCase())) {
      result.player = filePlayer.val.toLowerCase();
      sources.player = filePlayer.src;
    } else {
      console.warn(`[config] invalid player '${filePlayer.val}', valid options: ${VALID_PLAYERS.join(", ")}`);
    }
  }
  if (process.env.NY_PLAYER) {
    const envPlayer = process.env.NY_PLAYER.trim().toLowerCase();
    if (VALID_PLAYERS.includes(envPlayer)) {
      result.player = envPlayer;
      sources.player = "env:NY_PLAYER";
    }
  }
  if (overrides.player && VALID_PLAYERS.includes(String(overrides.player).toLowerCase())) {
    result.player = String(overrides.player).toLowerCase();
    sources.player = "flag:--player";
  }
  const fileSkip = pickFileVal("skipMode");
  if (fileSkip) {
    if (typeof fileSkip.val === "string" && VALID_SKIP_MODES.includes(fileSkip.val.toLowerCase())) {
      result.skipMode = fileSkip.val.toLowerCase();
      sources.skipMode = fileSkip.src;
    } else {
      console.warn(`[config] invalid skipMode '${fileSkip.val}', valid options: ${VALID_SKIP_MODES.join(", ")}`);
    }
  }
  if (process.env.NY_SKIP_MODE) {
    const envSkip = process.env.NY_SKIP_MODE.trim().toLowerCase();
    if (VALID_SKIP_MODES.includes(envSkip)) {
      result.skipMode = envSkip;
      sources.skipMode = "env:NY_SKIP_MODE";
    }
  }
  if (overrides.skipMode && VALID_SKIP_MODES.includes(String(overrides.skipMode).toLowerCase())) {
    result.skipMode = String(overrides.skipMode).toLowerCase();
    sources.skipMode = "flag:--skip";
  }
  const fileA4k = pickFileVal("anime4k");
  if (fileA4k && typeof fileA4k.val === "boolean") {
    result.anime4k = fileA4k.val;
    sources.anime4k = fileA4k.src;
  }
  if (process.env.NY_ANIME4K !== void 0) {
    result.anime4k = parseBoolEnv(process.env.NY_ANIME4K);
    sources.anime4k = "env:NY_ANIME4K";
  }
  const fileA4kMode = pickFileVal("anime4kMode");
  if (fileA4kMode && typeof fileA4kMode.val === "string" && VALID_ANIME4K_MODES.includes(fileA4kMode.val)) {
    result.anime4kMode = fileA4kMode.val;
    sources.anime4kMode = fileA4kMode.src;
  }
  if (process.env.NY_ANIME4K_MODE && VALID_ANIME4K_MODES.includes(process.env.NY_ANIME4K_MODE.trim())) {
    result.anime4kMode = process.env.NY_ANIME4K_MODE.trim();
    sources.anime4kMode = "env:NY_ANIME4K_MODE";
  }
  const fileAnim = pickFileVal("animations");
  if (fileAnim && typeof fileAnim.val === "boolean") {
    result.animations = fileAnim.val;
    sources.animations = fileAnim.src;
  }
  if (process.env.NY_NO_ANIMATIONS !== void 0 && process.env.NY_NO_ANIMATIONS !== "") {
    result.animations = !parseBoolEnv(process.env.NY_NO_ANIMATIONS);
    sources.animations = "env:NY_NO_ANIMATIONS";
  } else if (process.env.NO_COLOR !== void 0 && process.env.NO_COLOR !== "") {
    result.animations = false;
    sources.animations = "env:NO_COLOR";
  }
  const fileAdult = pickFileVal("adultFilter");
  if (fileAdult) {
    if (typeof fileAdult.val === "boolean") {
      result.adultFilter = fileAdult.val;
      sources.adultFilter = fileAdult.src;
    } else {
      console.warn(`[config] invalid adultFilter (expected boolean): ${fileAdult.val}`);
    }
  }
  if (process.env.NY_ADULT_FILTER !== void 0) {
    result.adultFilter = parseBoolEnv(process.env.NY_ADULT_FILTER);
    sources.adultFilter = "env:NY_ADULT_FILTER";
  }
  const fileDlDir = pickFileVal("downloadDir");
  if (fileDlDir && typeof fileDlDir.val === "string" && fileDlDir.val.trim()) {
    result.downloadDir = fileDlDir.val.trim();
    sources.downloadDir = fileDlDir.src;
  }
  if (process.env.NY_DOWNLOAD_DIR) {
    result.downloadDir = process.env.NY_DOWNLOAD_DIR.trim();
    sources.downloadDir = "env:NY_DOWNLOAD_DIR";
  }
  if (overrides.downloadDir) {
    result.downloadDir = String(overrides.downloadDir).trim();
    sources.downloadDir = "flag:--out";
  }
  const rawProviders = fileContent.providers ?? legacySettings.providers;
  const provSource = fileContent.providers !== void 0 ? "config.json" : legacySettings.providers !== void 0 ? "settings.json" : null;
  if (rawProviders !== void 0) {
    if (typeof rawProviders === "object" && rawProviders !== null && !Array.isArray(rawProviders)) {
      for (const [key, val] of Object.entries(rawProviders)) {
        if (typeof val === "boolean") {
          result.providers[key] = val;
          sources.providers[key] = provSource;
        } else {
          console.warn(`[config] invalid providers.${key} (expected boolean): ${val}`);
        }
      }
    } else {
      console.warn("[config] invalid providers in config (expected object)");
    }
  }
  cachedConfig = result;
  return { config: result, sources };
}
function loadConfig(options = { reload: false }) {
  if (cachedConfig && !options.reload && !options.overrides) {
    return cachedConfig;
  }
  return loadConfigWithSources(options).config;
}
function saveConfig(updates = {}) {
  const current = loadConfig({ reload: true });
  const merged = {
    ...current,
    ...updates,
    adultFilter: updates.adultFilter !== void 0 ? updates.adultFilter : current.adultFilter,
    providers: {
      ...current.providers,
      ...updates.providers || {}
    }
  };
  ensureDirs();
  fs2.writeFileSync(configFile, JSON.stringify(merged, null, 2), { encoding: "utf8", mode: 384 });
  try {
    fs2.chmodSync(configFile, 384);
  } catch {
  }
  ensureSecureFiles();
  cachedConfig = merged;
  return merged;
}

// src/services/storage.ts
var DEFAULT_SETTINGS = {
  player: "auto",
  skipMode: "off",
  anime4k: false,
  anime4kMode: "A",
  animations: true,
  downloadDir: "",
  providers: {
    zokoanime: true,
    miruro: true,
    justanime: true,
    megaplay: true,
    anikoto: true,
    shiro: true,
    shonen: true,
    hianime: true,
    kickassanime: true,
    animeheaven: true,
    vidsrc: true
  }
};
function loadAppSettings() {
  try {
    const cfg = loadConfig({ reload: true });
    return {
      player: ["auto", "mpv", "vlc", "syncplay"].includes(cfg.player) ? cfg.player : "auto",
      syncplayHost: cfg.syncplayHost || "",
      syncplayName: cfg.syncplayName || "",
      skipMode: ["off", "chapters", "auto"].includes(cfg.skipMode) ? cfg.skipMode : "off",
      anime4k: Boolean(cfg.anime4k),
      anime4kMode: ["A", "B", "C", "A+A", "B+B", "C+A"].includes(cfg.anime4kMode) ? cfg.anime4kMode : "A",
      animations: cfg.animations !== void 0 ? Boolean(cfg.animations) : true,
      downloadDir: cfg.downloadDir || "",
      providers: {
        ...DEFAULT_SETTINGS.providers,
        ...cfg.providers || {}
      }
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}
function saveAppSettings(next) {
  try {
    saveConfig({
      player: next.player,
      syncplayHost: next.syncplayHost ?? "",
      syncplayName: next.syncplayName ?? "",
      skipMode: next.skipMode,
      anime4k: next.anime4k,
      anime4kMode: next.anime4kMode,
      animations: next.animations,
      downloadDir: next.downloadDir,
      providers: next.providers
    });
  } catch {
  }
}
function getEffectiveDownloadDir(settings) {
  return settings?.downloadDir?.trim() || getDefaultDownloadDir();
}
function getLocalEpisodePath(animeTitle, epNo, settings) {
  const safeTitle = (animeTitle || "Anime").replace(/[^a-zA-Z0-9_\-]/g, "_");
  return path3.join(getEffectiveDownloadDir(settings), safeTitle, `${safeTitle}_Ep${epNo}.mp4`);
}
function isEpisodeDownloaded(animeTitle, epNo, settings) {
  try {
    return fs3.existsSync(getLocalEpisodePath(animeTitle, epNo, settings));
  } catch {
    return false;
  }
}
function getArtworkCachePath(url) {
  ensureDirs();
  const hash = crypto.createHash("sha1").update(url).digest("hex");
  return path3.join(artworkCacheDir, `${hash}.jpg`);
}
function isAnime4kInstalled() {
  try {
    return fs3.existsSync(path3.join(anime4kDir, "Anime4K_Clamp_Highlights.glsl"));
  } catch {
    return false;
  }
}
function getAnime4kShaders(mode) {
  const sep = os3.platform() === "win32" ? ";" : ":";
  const s = (name) => path3.join(anime4kDir, name);
  const presets = {
    A: ["Anime4K_Clamp_Highlights.glsl", "Anime4K_Restore_CNN_M.glsl", "Anime4K_Upscale_CNN_x2_M.glsl", "Anime4K_AutoDownscalePre_x2.glsl", "Anime4K_AutoDownscalePre_x4.glsl", "Anime4K_Upscale_CNN_x2_S.glsl"],
    B: ["Anime4K_Clamp_Highlights.glsl", "Anime4K_Restore_CNN_Soft_M.glsl", "Anime4K_Upscale_CNN_x2_M.glsl", "Anime4K_AutoDownscalePre_x2.glsl", "Anime4K_AutoDownscalePre_x4.glsl", "Anime4K_Upscale_CNN_x2_S.glsl"],
    C: ["Anime4K_Clamp_Highlights.glsl", "Anime4K_Upscale_Denoise_CNN_x2_M.glsl", "Anime4K_AutoDownscalePre_x2.glsl", "Anime4K_AutoDownscalePre_x4.glsl", "Anime4K_Upscale_CNN_x2_S.glsl"],
    "A+A": ["Anime4K_Clamp_Highlights.glsl", "Anime4K_Restore_CNN_M.glsl", "Anime4K_Upscale_CNN_x2_M.glsl", "Anime4K_Restore_CNN_S.glsl", "Anime4K_AutoDownscalePre_x2.glsl", "Anime4K_AutoDownscalePre_x4.glsl", "Anime4K_Upscale_CNN_x2_S.glsl"],
    "B+B": ["Anime4K_Clamp_Highlights.glsl", "Anime4K_Restore_CNN_Soft_M.glsl", "Anime4K_Upscale_CNN_x2_M.glsl", "Anime4K_AutoDownscalePre_x2.glsl", "Anime4K_AutoDownscalePre_x4.glsl", "Anime4K_Restore_CNN_Soft_S.glsl", "Anime4K_Upscale_CNN_x2_S.glsl"],
    "C+A": ["Anime4K_Clamp_Highlights.glsl", "Anime4K_Upscale_Denoise_CNN_x2_M.glsl", "Anime4K_AutoDownscalePre_x2.glsl", "Anime4K_AutoDownscalePre_x4.glsl", "Anime4K_Restore_CNN_S.glsl", "Anime4K_Upscale_CNN_x2_S.glsl"]
  };
  return (presets[mode] || presets.A).map(s).join(sep);
}
function isLoggedIn() {
  try {
    if (!fs3.existsSync(authFile)) return false;
    const lines = fs3.readFileSync(authFile, "utf8").trim().split("\n");
    return lines.length >= 2 && Boolean(lines[0]) && Boolean(lines[1]);
  } catch {
    return false;
  }
}
function getUsername() {
  try {
    if (!fs3.existsSync(authFile)) return "";
    return fs3.readFileSync(authFile, "utf8").trim().split("\n")[0] || "";
  } catch {
    return "";
  }
}
function getToken() {
  try {
    if (!fs3.existsSync(authFile)) return "";
    return fs3.readFileSync(authFile, "utf8").trim().split("\n")[1] || "";
  } catch {
    return "";
  }
}
function saveAuth(username, token, idToken, refreshToken) {
  ensureDirs();
  const content = `${username}
${token}
${idToken || ""}
${refreshToken || ""}
`;
  fs3.writeFileSync(authFile, content, { mode: 384 });
  ensureSecureAuthFile();
}
function logoutAuth() {
  try {
    if (fs3.existsSync(authFile)) fs3.unlinkSync(authFile);
  } catch {
  }
}
function getHistory() {
  try {
    if (!fs3.existsSync(historyFile)) return [];
    const content = fs3.readFileSync(historyFile, "utf8");
    return content.trim().split("\n").filter(Boolean).map((line) => {
      const parts = line.split("|");
      return {
        id: parts[0],
        title: parts[1],
        episode: parseInt(parts[2], 10) || 1,
        timestamp: parseInt(parts[3], 10) || Date.now(),
        category: parts[4] === "dub" ? "dub" : "sub",
        watchTime: parseFloat(parts[5]) || 0,
        duration: parseFloat(parts[6]) || 0,
        totalEpisodes: parseInt(parts[7], 10) || 0
      };
    }).filter((h) => h.id && h.title && h.id !== "undefined" && h.title !== "undefined");
  } catch {
    return [];
  }
}
function writeHistoryList(entries) {
  ensureDirs();
  const content = entries.slice(0, 50).map((h) => `${h.id}|${h.title}|${h.episode}|${h.timestamp}|${h.category}|${h.watchTime || 0}|${h.duration || 0}|${h.totalEpisodes || 0}`).join("\n");
  fs3.writeFileSync(historyFile, content, { mode: 384 });
  try {
    fs3.chmodSync(historyFile, 384);
  } catch {
  }
}
function saveToHistory(entry) {
  try {
    const existing = getHistory().filter((h) => h.id !== entry.id);
    writeHistoryList([entry, ...existing]);
  } catch {
  }
}
function saveWatchProgress(animeId, episode, watchTime, duration) {
  try {
    ensureDirs();
    let progress = {};
    if (fs3.existsSync(progressFile)) {
      progress = JSON.parse(fs3.readFileSync(progressFile, "utf8")) || {};
    }
    progress[`${animeId}:${episode}`] = { watchTime, duration, updated: Date.now() };
    fs3.writeFileSync(progressFile, JSON.stringify(progress, null, 2), { mode: 384 });
    try {
      fs3.chmodSync(progressFile, 384);
    } catch {
    }
  } catch {
  }
}
function getWatchProgress(animeId, episode) {
  try {
    if (!fs3.existsSync(progressFile)) return null;
    const progress = JSON.parse(fs3.readFileSync(progressFile, "utf8"));
    return progress[`${animeId}:${episode}`] || null;
  } catch {
    return null;
  }
}
function getWatchPercentage(watchTime, duration) {
  if (!duration || duration <= 0) return 0;
  return Math.min(100, Math.round(watchTime / duration * 100));
}
function getMyList() {
  try {
    if (!fs3.existsSync(myListFile)) return [];
    const data = JSON.parse(fs3.readFileSync(myListFile, "utf8"));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}
function addToMyList(item) {
  const list = getMyList().filter((i) => i.id !== item.id);
  const next = [item, ...list];
  try {
    ensureDirs();
    fs3.writeFileSync(myListFile, JSON.stringify(next, null, 2), { mode: 384 });
    try {
      fs3.chmodSync(myListFile, 384);
    } catch {
    }
  } catch {
  }
  return next;
}
function removeFromMyList(id) {
  const next = getMyList().filter((i) => i.id !== id);
  try {
    fs3.writeFileSync(myListFile, JSON.stringify(next, null, 2), { mode: 384 });
    try {
      fs3.chmodSync(myListFile, 384);
    } catch {
    }
  } catch {
  }
  return next;
}
function isInMyList(id) {
  return getMyList().some((i) => i.id === id);
}

// bin/lib/mpv-tracker.mjs
import crypto2 from "node:crypto";
import fs4 from "node:fs";
import net from "node:net";
import os4 from "node:os";
import path4 from "node:path";
import { spawnSync } from "node:child_process";
function getMpvIpcSocketPath() {
  const id = `${process.pid}-${crypto2.randomBytes(4).toString("hex")}`;
  if (process.platform === "win32") {
    return `\\\\.\\pipe\\ny-cli-mpv-${id}`;
  }
  return path4.join(os4.tmpdir(), `ny-cli-mpv-${id}.sock`);
}
function formatTimestamp(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor(total % 3600 / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}
function shouldResumeAt(watchTime, duration = 0) {
  const pos = Math.floor(Number(watchTime) || 0);
  if (pos <= 2) return 0;
  const dur = Math.floor(Number(duration) || 0);
  if (dur > 0 && pos >= dur) return Math.max(0, dur - 5);
  return pos;
}
function forceKillProcess(proc) {
  if (!proc?.pid) return;
  try {
    if (os4.platform() === "win32") {
      spawnSync("taskkill", ["/PID", String(proc.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      process.kill(proc.pid, "SIGKILL");
    }
  } catch {
  }
}
function removeSocketFile(socketPath) {
  if (!socketPath || process.platform === "win32") return;
  try {
    if (fs4.existsSync(socketPath)) fs4.unlinkSync(socketPath);
  } catch {
  }
}
function attachMpvProgressTracker(opts) {
  const {
    proc,
    socketPath,
    initialWatchTime = 0,
    initialDuration = 0,
    pollMs = 2e3,
    flushIntervalMs = 15e3,
    onProgress,
    onClose
  } = opts;
  let watchTime = Math.max(0, Number(initialWatchTime) || 0);
  let duration = Math.max(0, Number(initialDuration) || 0);
  let eof = false;
  let socket = null;
  let connected = false;
  let recvBuffer = "";
  let reqId = 1;
  const pending = /* @__PURE__ */ new Map();
  let retryTimer = null;
  let pollTimer = null;
  let closed = false;
  let finalized = false;
  let connectAttempts = 0;
  const maxConnectAttempts = 400;
  let lastFlushTime = Date.now();
  let lastFlushPos = watchTime;
  const getState = () => {
    const dur = duration > 0 ? Math.floor(duration) : 0;
    const rawPos = Math.max(0, Math.floor(watchTime));
    const clampedPos = dur > 0 ? Math.min(dur, rawPos) : rawPos;
    return { watchTime: clampedPos, duration: dur, eof };
  };
  const maybeFlushProgress = () => {
    if (!onProgress || closed) return;
    const now = Date.now();
    const state = getState();
    if (state.watchTime <= 0 && state.duration <= 0) return;
    if (Math.abs(state.watchTime - lastFlushPos) >= 5 && now - lastFlushTime >= flushIntervalMs) {
      lastFlushTime = now;
      lastFlushPos = state.watchTime;
      try {
        onProgress({ ...state, final: false });
      } catch {
      }
    }
  };
  const resolveAllPending = () => {
    for (const [, entry] of pending) {
      clearTimeout(entry.timer);
      entry.resolve(void 0);
    }
    pending.clear();
  };
  const handleMessage = (msg) => {
    if (!msg || typeof msg !== "object") return;
    if (msg.event === "end-file") {
      if (msg.reason === "eof") {
        eof = true;
        if (duration > 0) {
          watchTime = duration;
        }
      }
      return;
    }
    if (typeof msg.request_id === "number" && pending.has(msg.request_id)) {
      const entry = pending.get(msg.request_id);
      pending.delete(msg.request_id);
      clearTimeout(entry.timer);
      if (msg.error === "success") {
        if (entry.prop === "time-pos" && typeof msg.data === "number" && Number.isFinite(msg.data) && msg.data >= 0) {
          watchTime = msg.data;
          maybeFlushProgress();
        } else if (entry.prop === "duration" && typeof msg.data === "number" && Number.isFinite(msg.data) && msg.data > 0) {
          duration = msg.data;
          if (eof) watchTime = duration;
          maybeFlushProgress();
        }
      }
      entry.resolve(msg.data);
    }
  };
  const sendGetProperty = (prop, timeoutMs = 400) => {
    return new Promise((resolve) => {
      if (!socket || !connected || socket.destroyed || !socket.writable) {
        resolve(void 0);
        return;
      }
      const id = reqId++;
      const timer = setTimeout(() => {
        if (pending.has(id)) {
          pending.delete(id);
          resolve(void 0);
        }
      }, timeoutMs);
      pending.set(id, { prop, resolve, timer });
      try {
        socket.write(`${JSON.stringify({ command: ["get_property", prop], request_id: id })}
`);
      } catch {
        clearTimeout(timer);
        pending.delete(id);
        resolve(void 0);
      }
    });
  };
  const queryNow = async (timeoutMs = 300) => {
    if (connected && socket && !socket.destroyed && socket.writable) {
      await Promise.allSettled([
        sendGetProperty("duration", timeoutMs),
        sendGetProperty("time-pos", timeoutMs)
      ]);
    }
    return getState();
  };
  const pollOnce = () => {
    if (closed || !connected) return;
    void sendGetProperty("duration", 500);
    void sendGetProperty("time-pos", 500);
  };
  const cleanup = () => {
    closed = true;
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    resolveAllPending();
    if (socket && !socket.destroyed) {
      try {
        socket.destroy();
      } catch {
      }
    }
    connected = false;
    removeSocketFile(socketPath);
  };
  const finalize = () => {
    if (finalized) return;
    finalized = true;
    const state = getState();
    cleanup();
    if (onClose) {
      try {
        onClose(state);
      } catch {
      }
    }
  };
  const scheduleReconnect = () => {
    if (closed || finalized) return;
    if (connectAttempts >= maxConnectAttempts) return;
    connectAttempts++;
    retryTimer = setTimeout(tryConnect, 150);
    if (retryTimer.unref) retryTimer.unref();
  };
  const tryConnect = () => {
    if (closed || finalized) return;
    if (process.platform !== "win32" && !fs4.existsSync(socketPath)) {
      scheduleReconnect();
      return;
    }
    const client = net.createConnection(socketPath);
    socket = client;
    recvBuffer = "";
    client.on("connect", () => {
      if (closed) {
        client.destroy();
        return;
      }
      connected = true;
      pollOnce();
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = setInterval(pollOnce, pollMs);
      if (pollTimer.unref) pollTimer.unref();
    });
    client.on("data", (chunk) => {
      recvBuffer += chunk.toString("utf8");
      let nlIdx;
      while ((nlIdx = recvBuffer.indexOf("\n")) !== -1) {
        const line = recvBuffer.slice(0, nlIdx).trim();
        recvBuffer = recvBuffer.slice(nlIdx + 1);
        if (!line) continue;
        try {
          handleMessage(JSON.parse(line));
        } catch {
        }
      }
    });
    client.on("error", () => {
      connected = false;
      resolveAllPending();
      if (!closed && !finalized) {
        if (pollTimer) {
          clearInterval(pollTimer);
          pollTimer = null;
        }
        scheduleReconnect();
      }
    });
    client.on("close", () => {
      connected = false;
      resolveAllPending();
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    });
  };
  proc.once("exit", () => {
    setTimeout(finalize, 20);
  });
  proc.once("close", finalize);
  tryConnect();
  const stopPlayerGracefully = async () => {
    if (finalized) return getState();
    const state = await queryNow(300);
    if (socket && connected && !socket.destroyed && socket.writable) {
      try {
        socket.write(`${JSON.stringify({ command: ["quit"] })}
`);
      } catch {
      }
    }
    const alreadyExited = proc.exitCode !== null || proc.signalCode !== null;
    if (!alreadyExited && proc.pid) {
      await new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(killTimer);
          resolve(void 0);
        };
        const killTimer = setTimeout(() => {
          forceKillProcess(proc);
          setTimeout(finish, 80);
        }, 500);
        if (killTimer.unref) killTimer.unref();
        proc.once("exit", finish);
      });
    }
    finalize();
    return getState().watchTime > 0 || getState().duration > 0 ? getState() : state;
  };
  return {
    getState,
    queryNow,
    stopPlayerGracefully,
    cleanup
  };
}

// bin/lib/cloud-sync.mjs
import fs5 from "node:fs";
import crypto3 from "node:crypto";
import http from "node:http";
import { spawn } from "node:child_process";
function getFirebaseClientConfig() {
  return {
    apiKey: Buffer.from("QUl6YVN5QWZ3T19jLV9CYmtpSTBOY2lwVHZHSXlhX1IxRVl5eVRJ", "base64").toString("utf8"),
    authDomain: Buffer.from("bnlhbmltZS10ZWNoLmZpcmViYXNlYXBwLmNvbQ==", "base64").toString("utf8"),
    projectId: Buffer.from("bnlhbmltZS10ZWNo", "base64").toString("utf8"),
    storageBucket: Buffer.from("bnlhbmltZS10ZWNoLmZpcmViYXNlc3RvcmFnZS5hcHA=", "base64").toString("utf8"),
    messagingSenderId: Buffer.from("Njc3NDA3MTg0OTU1", "base64").toString("utf8"),
    appId: Buffer.from("MTo2Nzc0MDcxODQ5NTU6d2ViOmIzY2M1MDk1ZTgzOGM5MDE3ZTI0MWU=", "base64").toString("utf8")
  };
}
function getNyanimeApiBases() {
  const envBase = process.env.NYANIME_API_URL ? String(process.env.NYANIME_API_URL).replace(/\/+$/, "") : "";
  return [...new Set([
    envBase,
    "https://www.nyanime.qd.je",
    "https://nyanime-5nwv.onrender.com"
  ].filter(Boolean))];
}
function readAuthState(filePath = authFile) {
  try {
    if (!fs5.existsSync(filePath)) return { username: "", uid: "", idToken: "", refreshToken: "" };
    const lines = fs5.readFileSync(filePath, "utf8").trim().split("\n");
    return {
      username: lines[0] || "",
      uid: lines[1] || "",
      idToken: lines[2] || "",
      refreshToken: lines[3] || ""
    };
  } catch {
    return { username: "", uid: "", idToken: "", refreshToken: "" };
  }
}
function writeAuthState(username, uid, idToken = "", refreshToken = "", filePath = authFile) {
  ensureDirs();
  const content = `${username || "User"}
${uid || ""}
${idToken || ""}
${refreshToken || ""}
`;
  fs5.writeFileSync(filePath, content, { mode: 384 });
  ensureSecureFiles();
}
function readHistoryFile(filePath = historyFile) {
  try {
    if (!fs5.existsSync(filePath)) return [];
    const content = fs5.readFileSync(filePath, "utf8");
    return content.trim().split("\n").filter(Boolean).map((line) => {
      const parts = line.split("|");
      return {
        id: parts[0],
        title: parts[1],
        episode: parseInt(parts[2], 10) || 1,
        timestamp: parseInt(parts[3], 10) || Date.now(),
        category: parts[4] === "dub" ? "dub" : "sub",
        watchTime: parseFloat(parts[5]) || 0,
        duration: parseFloat(parts[6]) || 0,
        totalEpisodes: parseInt(parts[7], 10) || 0
      };
    }).filter((h) => h.id && h.title && h.id !== "undefined" && h.title !== "undefined");
  } catch {
    return [];
  }
}
function writeHistoryFile(entries, filePath = historyFile) {
  ensureDirs();
  const content = entries.slice(0, 50).map((h) => `${h.id}|${h.title}|${h.episode}|${h.timestamp}|${h.category}|${h.watchTime || 0}|${h.duration || 0}|${h.totalEpisodes || 0}`).join("\n");
  fs5.writeFileSync(filePath, content, { mode: 384 });
  try {
    fs5.chmodSync(filePath, 384);
  } catch {
  }
}
function syncProgressFileFromHistory(entries, filePath = progressFile) {
  try {
    ensureDirs();
    let progress = {};
    if (fs5.existsSync(filePath)) {
      progress = JSON.parse(fs5.readFileSync(filePath, "utf8")) || {};
    }
    let dirty = false;
    for (const h of entries) {
      if (h.watchTime > 0 && h.duration > 0) {
        const key = `${h.id}:${h.episode}`;
        const prev = progress[key];
        if (!prev || (h.timestamp || 0) >= (prev.updated || 0)) {
          progress[key] = {
            watchTime: h.watchTime,
            duration: h.duration,
            updated: h.timestamp || Date.now()
          };
          dirty = true;
        }
      }
    }
    if (dirty) {
      fs5.writeFileSync(filePath, JSON.stringify(progress, null, 2), { mode: 384 });
      try {
        fs5.chmodSync(filePath, 384);
      } catch {
      }
    }
  } catch {
  }
}
function extractIdsFromEntry(entry) {
  const rawId = String(entry?.id || entry?.animeSlug || "").trim();
  const anilistMatch = rawId.match(/^anilist::(\d+)$/i);
  const malMatch = rawId.match(/^mal::(\d+)$/i);
  const plainNum = /^\d+$/.test(rawId) ? parseInt(rawId, 10) : 0;
  let anilistId = Number(entry?.anilistId) || (anilistMatch ? parseInt(anilistMatch[1], 10) : 0);
  const malId = Number(entry?.malId) || (malMatch ? parseInt(malMatch[1], 10) : 0);
  if (!anilistId && plainNum > 0) {
    anilistId = plainNum;
  }
  return { rawId, anilistId, malId };
}
function normalizeTitleKey(title) {
  return String(title || "").toLowerCase().replace(/[^a-z0-9]+/g, "").trim();
}
function buildHistoryMatchKeys(entry) {
  const keys = [];
  const { rawId, anilistId, malId } = extractIdsFromEntry(entry);
  if (rawId) keys.push(`id:${rawId.toLowerCase()}`);
  if (anilistId > 0) {
    keys.push(`anilist:${anilistId}`);
    keys.push(`num:${anilistId}`);
  }
  if (malId > 0) {
    keys.push(`mal:${malId}`);
    keys.push(`num:${malId}`);
  }
  const titleKey = normalizeTitleKey(entry?.title);
  if (titleKey.length >= 4) {
    keys.push(`title:${titleKey}`);
  }
  return [...new Set(keys)];
}
function decodeFirestoreValue(val) {
  if (!val || typeof val !== "object") return val;
  if ("nullValue" in val) return null;
  if ("stringValue" in val) return val.stringValue;
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("timestampValue" in val) return val.timestampValue;
  if ("arrayValue" in val) {
    return Array.isArray(val.arrayValue?.values) ? val.arrayValue.values.map(decodeFirestoreValue) : [];
  }
  if ("mapValue" in val) {
    const out = {};
    const fields = val.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return null;
}
function encodeFirestoreValue(val) {
  if (val === null || val === void 0) return { nullValue: null };
  if (val instanceof Date) return { timestampValue: val.toISOString() };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
    if (!Number.isFinite(val)) return { integerValue: "0" };
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === "string") return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((v) => encodeFirestoreValue(v)) } };
  }
  if (typeof val === "object") {
    if (typeof val.__timestampIso === "string") {
      return { timestampValue: val.__timestampIso };
    }
    const fields = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== void 0) fields[k] = encodeFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}
function parseEpochMs(val) {
  if (!val) return 0;
  if (typeof val === "number") {
    if (!Number.isFinite(val) || val <= 0) return 0;
    return val > 1e11 ? val : Math.round(val * 1e3);
  }
  if (typeof val === "string") {
    const n = Number(val);
    if (Number.isFinite(n) && n > 0) return n > 1e11 ? n : Math.round(n * 1e3);
    const parsed = Date.parse(val);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }
  if (typeof val === "object" && typeof val.toDate === "function") {
    const ms = val.toDate().getTime();
    return Number.isFinite(ms) ? ms : 0;
  }
  return 0;
}
function normalizeCloudHistoryRecord(item) {
  if (!item || typeof item !== "object") return null;
  const numericId = Number(item.animeId) || 0;
  const rawSlug = typeof item.animeSlug === "string" ? item.animeSlug.trim() : "";
  const explicitId = typeof item.id === "string" ? item.id.trim() : "";
  let id = "";
  if (rawSlug) {
    id = /^\d+$/.test(rawSlug) ? `anilist::${rawSlug}` : rawSlug;
  } else if (explicitId) {
    id = /^\d+$/.test(explicitId) ? `anilist::${explicitId}` : explicitId;
  } else if (numericId > 0) {
    id = item.anilistId ? `anilist::${item.anilistId}` : `mal::${numericId}`;
  }
  const title = typeof item.animeTitle === "string" && item.animeTitle.trim() || typeof item.title === "string" && item.title.trim() || (numericId > 0 ? `Anime #${numericId}` : "");
  if (!id || !title) return null;
  const lastWatchedMs = parseEpochMs(item.lastWatched);
  const rawTsNum = Number(item.timestamp);
  let timestampMs = lastWatchedMs;
  if (!timestampMs) {
    timestampMs = Number.isFinite(rawTsNum) && rawTsNum >= 1e11 ? rawTsNum : Date.now();
  }
  let watchTime = Number(item.watchTime) || 0;
  if (!watchTime && Number.isFinite(rawTsNum) && rawTsNum > 0 && rawTsNum < 1e9) {
    watchTime = rawTsNum;
  }
  const parsedDuration = Number(item.duration) || 0;
  const progressPct = Number(item.progress) || 0;
  if (!watchTime && progressPct > 0 && parsedDuration > 0) {
    watchTime = Math.round(progressPct / 100 * parsedDuration);
  }
  const { anilistId, malId } = extractIdsFromEntry({
    id,
    anilistId: item.anilistId,
    malId: item.malId || (!rawSlug.startsWith("anilist::") && numericId > 0 ? numericId : 0)
  });
  return {
    id,
    title,
    episode: Math.max(1, Number(item.episodeNum || item.episodeId || item.episode) || 1),
    timestamp: timestampMs,
    category: item.category === "dub" ? "dub" : "sub",
    watchTime,
    duration: parsedDuration,
    totalEpisodes: Number(item.totalEpisodes) || 0,
    ...anilistId > 0 ? { anilistId } : {},
    ...malId > 0 ? { malId } : {}
  };
}
function preferCanonicalId(idA, idB) {
  const a = String(idA || "");
  const b = String(idB || "");
  if (a.startsWith("anilist::") && !b.startsWith("anilist::")) return a;
  if (b.startsWith("anilist::") && !a.startsWith("anilist::")) return b;
  return a || b;
}
function isNewerOrFurther(candidate, current) {
  const cTs = Number(candidate?.timestamp) || 0;
  const curTs = Number(current?.timestamp) || 0;
  if (Math.abs(cTs - curTs) > 2e3) {
    return cTs > curTs;
  }
  const cEp = Number(candidate?.episode) || 1;
  const curEp = Number(current?.episode) || 1;
  if (cEp !== curEp) return cEp > curEp;
  const cWt = Number(candidate?.watchTime) || 0;
  const curWt = Number(current?.watchTime) || 0;
  if (cWt !== curWt) return cWt > curWt;
  return cTs > curTs;
}
function mergeTwoEntries(base, winner, fallback) {
  const sameEp = (Number(winner.episode) || 1) === (Number(fallback.episode) || 1);
  const winnerWt = Number(winner.watchTime) || 0;
  const fallbackWt = Number(fallback.watchTime) || 0;
  const preserveFallbackProgress = sameEp && winnerWt === 0 && fallbackWt > 0;
  return {
    id: preferCanonicalId(winner.id, fallback.id),
    title: winner.title && !/^Anime #\d+$/.test(winner.title) ? winner.title : fallback.title || winner.title,
    episode: winner.episode || fallback.episode || 1,
    timestamp: Math.max(Number(winner.timestamp) || 0, Number(fallback.timestamp) || 0) || Date.now(),
    category: winner.category || fallback.category || "sub",
    watchTime: preserveFallbackProgress ? fallbackWt : winner.watchTime ?? fallback.watchTime ?? 0,
    duration: preserveFallbackProgress ? Number(fallback.duration) || Number(winner.duration) || 0 : winner.duration || fallback.duration || 0,
    totalEpisodes: Math.max(Number(winner.totalEpisodes) || 0, Number(fallback.totalEpisodes) || 0),
    ...winner.anilistId || fallback.anilistId ? { anilistId: winner.anilistId || fallback.anilistId } : {},
    ...winner.malId || fallback.malId ? { malId: winner.malId || fallback.malId } : {}
  };
}
var TOMBSTONE_MAX = 100;
var TOMBSTONE_TTL_MS = 90 * 24 * 60 * 60 * 1e3;
function pruneTombstones(raw, now = Date.now()) {
  if (!Array.isArray(raw)) return [];
  const cutoff = now - TOMBSTONE_TTL_MS;
  return raw.map((t) => {
    if (!t || typeof t !== "object") return null;
    const deletedAt = parseEpochMs(t.deletedAt);
    if (!deletedAt || deletedAt < cutoff) return null;
    return {
      ...t,
      deletedAt
    };
  }).filter(Boolean).sort((a, b) => b.deletedAt - a.deletedAt).slice(0, TOMBSTONE_MAX);
}
function entryMatchesTombstone(entry, tombstone) {
  const entryKeys = new Set(buildHistoryMatchKeys(entry));
  const tombEntry = {
    id: tombstone.animeSlug || (tombstone.anilistId ? `anilist::${tombstone.anilistId}` : tombstone.malId ? `mal::${tombstone.malId}` : String(tombstone.animeId || "")),
    anilistId: tombstone.anilistId || 0,
    malId: tombstone.malId || 0,
    title: tombstone.animeTitle || ""
  };
  for (const k of buildHistoryMatchKeys(tombEntry)) {
    if (entryKeys.has(k)) return true;
  }
  return false;
}
function isEntryTombstoned(entry, tombstones = [], historyClearedAt = 0) {
  const ts = Number(entry?.timestamp) || 0;
  if (historyClearedAt > 0 && ts > 0 && ts <= historyClearedAt) return true;
  for (const t of tombstones) {
    if (entryMatchesTombstone(entry, t) && (!ts || ts <= Number(t.deletedAt || 0))) {
      return true;
    }
  }
  return false;
}
function reconcileHistoryLists(localEntries = [], cloudEntries = [], options = {}) {
  const tombstones = pruneTombstones(options?.tombstones);
  const historyClearedAt = parseEpochMs(options?.historyClearedAt);
  const entries = [];
  const keyToIdx = /* @__PURE__ */ new Map();
  const registerEntry = (entry) => {
    const idx = entries.length;
    entries.push({ ...entry });
    for (const key of buildHistoryMatchKeys(entry)) {
      if (!keyToIdx.has(key)) keyToIdx.set(key, idx);
    }
    return idx;
  };
  const findMatchIdx = (entry) => {
    for (const key of buildHistoryMatchKeys(entry)) {
      if (keyToIdx.has(key)) return keyToIdx.get(key);
    }
    return -1;
  };
  let removedFromLocal = 0;
  for (const local of localEntries) {
    if (!local?.id || !local?.title) continue;
    if (isEntryTombstoned(local, tombstones, historyClearedAt)) {
      removedFromLocal++;
      continue;
    }
    const matchIdx = findMatchIdx(local);
    if (matchIdx < 0) {
      registerEntry(local);
    } else {
      const existing = entries[matchIdx];
      const useLocal = isNewerOrFurther(local, existing);
      entries[matchIdx] = useLocal ? mergeTwoEntries(existing, local, existing) : mergeTwoEntries(local, existing, local);
      for (const key of buildHistoryMatchKeys(entries[matchIdx])) keyToIdx.set(key, matchIdx);
    }
  }
  let pulledFromCloud = 0;
  const matchedLocalIndices = /* @__PURE__ */ new Set();
  for (const cloud of cloudEntries) {
    if (!cloud?.id || !cloud?.title) continue;
    if (isEntryTombstoned(cloud, tombstones, historyClearedAt)) continue;
    const matchIdx = findMatchIdx(cloud);
    if (matchIdx < 0) {
      const newIdx = registerEntry(cloud);
      matchedLocalIndices.add(newIdx);
      pulledFromCloud++;
    } else {
      matchedLocalIndices.add(matchIdx);
      const local = entries[matchIdx];
      if (isNewerOrFurther(cloud, local)) {
        entries[matchIdx] = mergeTwoEntries(local, cloud, local);
        for (const key of buildHistoryMatchKeys(entries[matchIdx])) keyToIdx.set(key, matchIdx);
        pulledFromCloud++;
      } else {
        entries[matchIdx] = mergeTwoEntries(cloud, local, cloud);
        for (const key of buildHistoryMatchKeys(entries[matchIdx])) keyToIdx.set(key, matchIdx);
      }
    }
  }
  const cloudByMatchIdx = /* @__PURE__ */ new Map();
  for (const cloud of cloudEntries) {
    const idx = findMatchIdx(cloud);
    if (idx >= 0 && !cloudByMatchIdx.has(idx)) cloudByMatchIdx.set(idx, cloud);
  }
  const toPushToCloud = [];
  entries.forEach((entry, idx) => {
    if (isEntryTombstoned(entry, tombstones, historyClearedAt)) return;
    const cloudMatch = cloudByMatchIdx.get(idx);
    if (!cloudMatch) {
      toPushToCloud.push(entry);
    } else if (isNewerOrFurther(entry, cloudMatch)) {
      toPushToCloud.push(entry);
    }
  });
  const merged = entries.map((e) => ({
    id: e.id,
    title: e.title,
    episode: Number(e.episode) || 1,
    timestamp: Number(e.timestamp) || Date.now(),
    category: e.category === "dub" ? "dub" : "sub",
    watchTime: Number(e.watchTime) || 0,
    duration: Number(e.duration) || 0,
    totalEpisodes: Number(e.totalEpisodes) || 0,
    ...e.anilistId ? { anilistId: e.anilistId } : {},
    ...e.malId ? { malId: e.malId } : {}
  })).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  toPushToCloud.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  return { merged, pulledFromCloud, removedFromLocal, toPushToCloud };
}
function makeTimeoutSignal(ms) {
  return typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(ms) : void 0;
}
async function isOnline(fetchImpl = globalThis.fetch) {
  try {
    const response = await fetchImpl("https://www.google.com/generate_204", {
      method: "HEAD",
      signal: makeTimeoutSignal(3e3)
    });
    return Boolean(response?.ok);
  } catch {
    return false;
  }
}
async function refreshFirebaseIdToken(options = {}) {
  const { auth = readAuthState(), fetchImpl = globalThis.fetch, persist = true } = options;
  if (!auth.refreshToken || !auth.uid) return auth.idToken || "";
  const { apiKey } = getFirebaseClientConfig();
  try {
    const response = await fetchImpl(`https://securetoken.googleapis.com/v1/token?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(auth.refreshToken)}`,
      signal: makeTimeoutSignal(5e3)
    });
    if (!response.ok) return auth.idToken || "";
    const data = await response.json();
    if (data?.id_token) {
      if (persist) {
        writeAuthState(auth.username || "User", auth.uid, data.id_token, data.refresh_token || auth.refreshToken);
      }
      return data.id_token;
    }
  } catch {
  }
  return auth.idToken || "";
}
function buildCloudHeaders(uid, idToken) {
  const headers = {
    "Content-Type": "application/json",
    "X-Firebase-UID": uid
  };
  if (idToken) {
    headers["Authorization"] = `Bearer ${idToken}`;
  }
  return headers;
}
function getFirestoreUserUrl(uid) {
  const { projectId, apiKey } = getFirebaseClientConfig();
  return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${encodeURIComponent(uid)}?key=${apiKey}`;
}
async function fetchWithTokenRefresh({ url, method = "GET", body, uid, idToken, auth, fetchImpl = globalThis.fetch, timeoutMs = 6e3 }) {
  let tokenToUse = idToken || auth?.idToken || "";
  let response = await fetchImpl(url, {
    method,
    headers: buildCloudHeaders(uid, tokenToUse),
    ...body !== void 0 ? { body } : {},
    signal: makeTimeoutSignal(timeoutMs)
  });
  if (response.status === 401 && auth?.refreshToken) {
    const freshToken = await refreshFirebaseIdToken({ auth, fetchImpl });
    if (freshToken && freshToken !== tokenToUse) {
      tokenToUse = freshToken;
      response = await fetchImpl(url, {
        method,
        headers: buildCloudHeaders(uid, freshToken),
        ...body !== void 0 ? { body } : {},
        signal: makeTimeoutSignal(timeoutMs)
      });
    }
  }
  return { response, idToken: tokenToUse };
}
async function verifyFirebaseUser(firebaseUid, explicitIdToken, options = {}) {
  const { fetchImpl = globalThis.fetch, apiBases = getNyanimeApiBases() } = options;
  const auth = readAuthState();
  let idToken = explicitIdToken || auth.idToken || "";
  for (const base of apiBases) {
    try {
      const res = await fetchWithTokenRefresh({
        url: `${base}/api/cli/me`,
        method: "GET",
        uid: firebaseUid,
        idToken,
        auth,
        fetchImpl,
        timeoutMs: 5e3
      });
      idToken = res.idToken;
      if (res.response.ok) {
        const data = await res.response.json();
        if (data?.valid) {
          return {
            valid: true,
            username: data.username || "User",
            photoUrl: data.photoUrl || void 0
          };
        }
      }
    } catch {
    }
  }
  if (!idToken && auth.refreshToken) {
    idToken = await refreshFirebaseIdToken({ auth, fetchImpl });
  }
  if (!idToken) return { valid: false };
  try {
    const response = await fetchImpl(getFirestoreUserUrl(firebaseUid), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`
      },
      signal: makeTimeoutSignal(5e3)
    });
    if (!response.ok) return { valid: false };
    const data = await response.json();
    if (data?.fields) {
      const username = data.fields.username?.stringValue || data.fields.displayName?.stringValue || data.fields.email?.stringValue?.split("@")[0] || "User";
      const photoUrl = data.fields.avatar?.stringValue || data.fields.photoURL?.stringValue || data.fields.photoUrl?.stringValue || data.fields.avatarUrl?.stringValue || data.fields.profilePicture?.stringValue;
      return { valid: true, username, photoUrl };
    }
  } catch {
  }
  return { valid: false };
}
async function backfillPlaceholderTitles(entries, fetchImpl = globalThis.fetch) {
  const needsTitle = entries.filter((e) => !e.title || /^Anime #\d+$/i.test(e.title));
  if (!needsTitle.length) return entries;
  const anilistIds = [...new Set(needsTitle.filter((e) => e.anilistId > 0).map((e) => e.anilistId))].slice(0, 50);
  const malIds = [...new Set(needsTitle.filter((e) => !e.anilistId && e.malId > 0).map((e) => e.malId))].slice(0, 50);
  const parts = [];
  const defs = [];
  const variables = {};
  if (anilistIds.length) {
    defs.push("$aIds: [Int]");
    variables.aIds = anilistIds;
    parts.push("byId: Page(perPage: 50) { media(id_in: $aIds, type: ANIME) { id idMal title { english romaji native } } }");
  }
  if (malIds.length) {
    defs.push("$mIds: [Int]");
    variables.mIds = malIds;
    parts.push("byMal: Page(perPage: 50) { media(idMal_in: $mIds, type: ANIME) { id idMal title { english romaji native } } }");
  }
  if (!parts.length) return entries;
  try {
    const res = await fetchImpl("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query: `query (${defs.join(", ")}) { ${parts.join("\n")} }`, variables }),
      signal: makeTimeoutSignal(6e3)
    });
    if (!res.ok) return entries;
    const json = await res.json();
    const byAnilist = /* @__PURE__ */ new Map();
    const byMal = /* @__PURE__ */ new Map();
    for (const m of [...json?.data?.byId?.media || [], ...json?.data?.byMal?.media || []]) {
      const t = m?.title?.english || m?.title?.romaji || m?.title?.native || "";
      if (!t) continue;
      if (m.id) byAnilist.set(m.id, { title: t, anilistId: m.id, malId: m.idMal || 0 });
      if (m.idMal) byMal.set(m.idMal, { title: t, anilistId: m.id || 0, malId: m.idMal });
    }
    return entries.map((e) => {
      if (e.title && !/^Anime #\d+$/i.test(e.title)) return e;
      const hit = e.anilistId && byAnilist.get(e.anilistId) || e.malId && byMal.get(e.malId);
      if (!hit) return e;
      return {
        ...e,
        title: hit.title,
        id: hit.anilistId ? `anilist::${hit.anilistId}` : e.id,
        ...hit.anilistId ? { anilistId: hit.anilistId } : {},
        ...hit.malId && !e.malId ? { malId: hit.malId } : {}
      };
    });
  } catch {
    return entries;
  }
}
async function fetchCloudHistoryStateFromFirestore({ uid, auth, fetchImpl = globalThis.fetch }) {
  let idToken = auth.idToken || "";
  if (!idToken && auth.refreshToken) {
    idToken = await refreshFirebaseIdToken({ auth, fetchImpl });
  }
  if (!idToken) return null;
  const url = getFirestoreUserUrl(uid);
  let res = await fetchImpl(url, {
    method: "GET",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
    signal: makeTimeoutSignal(6e3)
  });
  if (res.status === 401 && auth.refreshToken) {
    const fresh = await refreshFirebaseIdToken({ auth, fetchImpl });
    if (fresh) {
      idToken = fresh;
      res = await fetchImpl(url, {
        method: "GET",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        signal: makeTimeoutSignal(6e3)
      });
    }
  }
  if (!res.ok) return null;
  const doc = await res.json();
  const rawList = decodeFirestoreValue(doc?.fields?.history) || [];
  const rawTombstones = decodeFirestoreValue(doc?.fields?.historyTombstones) || [];
  const historyClearedAt = parseEpochMs(decodeFirestoreValue(doc?.fields?.historyClearedAt));
  const normalized = Array.isArray(rawList) ? rawList.map(normalizeCloudHistoryRecord).filter(Boolean) : [];
  const history = await backfillPlaceholderTitles(normalized, fetchImpl);
  return {
    history,
    tombstones: pruneTombstones(rawTombstones),
    historyClearedAt
  };
}
async function fetchCloudHistoryState(options = {}) {
  const {
    auth = readAuthState(),
    fetchImpl = globalThis.fetch,
    apiBases = getNyanimeApiBases(),
    skipOnlineCheck = false
  } = options;
  const empty = { history: [], tombstones: [], historyClearedAt: 0 };
  const uid = auth?.uid;
  if (!uid) return empty;
  if (!skipOnlineCheck && !await isOnline(fetchImpl)) return empty;
  let currentAuth = { ...auth };
  for (const base of apiBases) {
    try {
      const { response, idToken } = await fetchWithTokenRefresh({
        url: `${base}/api/cli/history`,
        method: "GET",
        uid,
        idToken: currentAuth.idToken,
        auth: currentAuth,
        fetchImpl,
        timeoutMs: 6e3
      });
      if (idToken) currentAuth.idToken = idToken;
      if (!response.ok) continue;
      const data = await response.json();
      if (data?.success && Array.isArray(data.history)) {
        return {
          history: data.history.map(normalizeCloudHistoryRecord).filter(Boolean),
          tombstones: pruneTombstones(data.tombstones),
          historyClearedAt: parseEpochMs(data.historyClearedAt)
        };
      }
    } catch {
    }
  }
  try {
    const fsState = await fetchCloudHistoryStateFromFirestore({ uid, auth: currentAuth, fetchImpl });
    if (fsState) return fsState;
  } catch {
  }
  return empty;
}
function buildFirestoreHistoryObject(entry) {
  const { anilistId, malId } = extractIdsFromEntry(entry);
  const watchTime = Math.max(0, Math.floor(Number(entry.watchTime) || 0));
  const duration = Math.max(0, Math.floor(Number(entry.duration) || 0));
  const totalEpisodes = Math.max(0, Math.floor(Number(entry.totalEpisodes) || 0));
  const progress = duration > 0 ? Math.min(100, Math.round(watchTime / duration * 100)) : 0;
  const numericAnimeId = anilistId || malId || 0;
  const animeSlug = anilistId > 0 ? `anilist::${anilistId}` : String(entry.id || "");
  const isoDate = new Date(Number(entry.timestamp) || Date.now()).toISOString();
  return {
    animeId: numericAnimeId,
    ...anilistId > 0 ? { anilistId } : {},
    ...malId > 0 ? { malId } : {},
    episodeId: Math.max(1, parseInt(String(entry.episode ?? "1"), 10) || 1),
    progress,
    timestamp: watchTime,
    watchTime,
    duration,
    totalEpisodes,
    category: entry.category === "dub" ? "dub" : "sub",
    lastWatched: { __timestampIso: isoDate },
    animeSlug,
    animeTitle: entry.title
  };
}
async function syncEntriesToFirestore({ entries, uid, auth, fetchImpl = globalThis.fetch }) {
  let idToken = auth?.idToken || "";
  if (!idToken && auth?.refreshToken) {
    idToken = await refreshFirebaseIdToken({ auth, fetchImpl });
  }
  if (!idToken || !entries.length) return false;
  const docUrl = getFirestoreUserUrl(uid);
  const fetchDoc = async (tok) => fetchImpl(docUrl, {
    method: "GET",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${tok}` },
    signal: makeTimeoutSignal(6e3)
  });
  let getRes = await fetchDoc(idToken);
  if (getRes.status === 401 && auth?.refreshToken) {
    const fresh = await refreshFirebaseIdToken({ auth, fetchImpl });
    if (fresh) {
      idToken = fresh;
      getRes = await fetchDoc(idToken);
    }
  }
  let existingRaw = [];
  let existingTombstones = [];
  let docExists = false;
  if (getRes.ok) {
    docExists = true;
    const doc = await getRes.json();
    const decoded = decodeFirestoreValue(doc?.fields?.history);
    if (Array.isArray(decoded)) existingRaw = decoded;
    existingTombstones = pruneTombstones(decodeFirestoreValue(doc?.fields?.historyTombstones));
  } else if (getRes.status !== 404) {
    return false;
  }
  const nextHistory = [...existingRaw];
  let nextTombstones = [...existingTombstones];
  for (const entry of entries) {
    const nextItem = buildFirestoreHistoryObject(entry);
    const { anilistId, malId } = extractIdsFromEntry(entry);
    const titleKey = normalizeTitleKey(entry.title);
    const entryMs = Number(entry.timestamp) || Date.now();
    nextTombstones = nextTombstones.filter(
      (t) => !(entryMatchesTombstone(entry, t) && entryMs > Number(t.deletedAt || 0))
    );
    const existingIdx = nextHistory.findIndex((item) => {
      if (!item || typeof item !== "object") return false;
      const itemNum = Number(item.animeId) || 0;
      const itemSlug = String(item.animeSlug || "").trim();
      if (nextItem.animeSlug && itemSlug === nextItem.animeSlug) return true;
      if (anilistId > 0 && (itemNum === anilistId || itemSlug === `anilist::${anilistId}`)) return true;
      if (malId > 0 && (itemNum === malId || itemSlug === `mal::${malId}`)) return true;
      if (titleKey.length >= 4 && normalizeTitleKey(item.animeTitle) === titleKey) return true;
      return false;
    });
    if (existingIdx >= 0) {
      const mergedItem = { ...nextHistory[existingIdx], ...nextItem };
      nextHistory.splice(existingIdx, 1);
      nextHistory.unshift(mergedItem);
    } else {
      nextHistory.unshift(nextItem);
    }
  }
  const encodedHistory = {
    arrayValue: {
      values: nextHistory.slice(0, 100).map((item) => {
        const clone = { ...item };
        if (typeof clone.lastWatched === "string") {
          clone.lastWatched = { __timestampIso: clone.lastWatched };
        }
        return encodeFirestoreValue(clone);
      })
    }
  };
  const encodedTombstones = {
    arrayValue: {
      values: nextTombstones.slice(0, TOMBSTONE_MAX).map((t) => encodeFirestoreValue(t))
    }
  };
  const patchUrl = docExists ? `${docUrl}&updateMask.fieldPaths=history&updateMask.fieldPaths=historyTombstones` : docUrl;
  const fields = docExists ? { history: encodedHistory, historyTombstones: encodedTombstones } : {
    id: { stringValue: uid },
    username: { stringValue: auth?.username || "Animator" },
    email: { stringValue: "" },
    createdAt: { timestampValue: (/* @__PURE__ */ new Date()).toISOString() },
    watchlist: { arrayValue: { values: [] } },
    favorites: { arrayValue: { values: [] } },
    history: encodedHistory,
    historyTombstones: encodedTombstones
  };
  const patchRes = await fetchImpl(patchUrl, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ fields }),
    signal: makeTimeoutSignal(6e3)
  });
  return Boolean(patchRes?.ok);
}
async function syncToCloud(entry, options = {}) {
  const {
    auth = readAuthState(),
    fetchImpl = globalThis.fetch,
    apiBases = getNyanimeApiBases()
  } = options;
  const uid = auth?.uid;
  if (!uid || !entry?.id || !entry?.title) return false;
  const { anilistId, malId } = extractIdsFromEntry(entry);
  const watchTime = Math.max(0, Math.floor(Number(entry.watchTime) || 0));
  const duration = Math.max(0, Math.floor(Number(entry.duration) || 0));
  const totalEpisodes = Math.max(0, Math.floor(Number(entry.totalEpisodes) || 0));
  const progress = duration > 0 ? Math.min(100, Math.round(watchTime / duration * 100)) : 0;
  const payload = JSON.stringify({
    animeSlug: anilistId > 0 ? `anilist::${anilistId}` : entry.id,
    animeTitle: entry.title,
    episodeNum: Math.max(1, parseInt(String(entry.episode ?? "1"), 10) || 1),
    ...malId > 0 ? { malId } : {},
    ...anilistId > 0 ? { anilistId } : {},
    category: entry.category === "dub" ? "dub" : "sub",
    watchTime,
    duration,
    totalEpisodes,
    progress
  });
  let currentAuth = { ...auth };
  for (const base of apiBases) {
    try {
      const { response, idToken } = await fetchWithTokenRefresh({
        url: `${base}/api/cli/sync-watch`,
        method: "POST",
        body: payload,
        uid,
        idToken: currentAuth.idToken,
        auth: currentAuth,
        fetchImpl,
        timeoutMs: 6e3
      });
      if (idToken) currentAuth.idToken = idToken;
      if (response.ok) return true;
    } catch {
    }
  }
  try {
    return await syncEntriesToFirestore({ entries: [entry], uid, auth: currentAuth, fetchImpl });
  } catch {
    return false;
  }
}
async function mergeCloudHistory(options = {}) {
  const {
    auth = readAuthState(),
    fetchImpl = globalThis.fetch,
    apiBases = getNyanimeApiBases(),
    historyPath = historyFile,
    progressPath = progressFile,
    skipOnlineCheck = false
  } = options;
  const uid = auth?.uid;
  if (!uid) return { added: 0, pushed: 0, message: "Not logged in" };
  if (!skipOnlineCheck && !await isOnline(fetchImpl)) {
    return { added: 0, pushed: 0, message: "Offline - using local history" };
  }
  try {
    const localHistory = readHistoryFile(historyPath);
    const cloudState = await fetchCloudHistoryState({ auth, fetchImpl, apiBases, skipOnlineCheck: true });
    const { merged, pulledFromCloud, removedFromLocal, toPushToCloud } = reconcileHistoryLists(
      localHistory,
      cloudState.history,
      { tombstones: cloudState.tombstones, historyClearedAt: cloudState.historyClearedAt }
    );
    const localSnapshot = JSON.stringify(localHistory);
    const mergedSnapshot = JSON.stringify(merged.slice(0, localHistory.length));
    if (removedFromLocal > 0 || pulledFromCloud > 0 || localSnapshot !== mergedSnapshot) {
      writeHistoryFile(merged, historyPath);
      syncProgressFileFromHistory(merged, progressPath);
    }
    let pushedCount = 0;
    const batch = toPushToCloud.slice(0, 15);
    if (batch.length > 0) {
      const pushedIds = /* @__PURE__ */ new Set();
      let apiSucceeded = false;
      for (const entry of batch) {
        let uploaded = false;
        const { anilistId, malId } = extractIdsFromEntry(entry);
        const payload = JSON.stringify({
          animeSlug: anilistId > 0 ? `anilist::${anilistId}` : entry.id,
          animeTitle: entry.title,
          episodeNum: Math.max(1, parseInt(String(entry.episode ?? "1"), 10) || 1),
          ...malId > 0 ? { malId } : {},
          ...anilistId > 0 ? { anilistId } : {},
          category: entry.category === "dub" ? "dub" : "sub",
          watchTime: Math.max(0, Math.floor(Number(entry.watchTime) || 0)),
          duration: Math.max(0, Math.floor(Number(entry.duration) || 0)),
          totalEpisodes: Math.max(0, Math.floor(Number(entry.totalEpisodes) || 0))
        });
        for (const base of apiBases) {
          try {
            const { response } = await fetchWithTokenRefresh({
              url: `${base}/api/cli/sync-watch`,
              method: "POST",
              body: payload,
              uid,
              idToken: auth.idToken,
              auth,
              fetchImpl,
              timeoutMs: 6e3
            });
            if (response.ok) {
              uploaded = true;
              apiSucceeded = true;
              break;
            }
          } catch {
          }
        }
        if (uploaded) {
          pushedIds.add(entry);
          pushedCount++;
        } else if (!apiSucceeded) {
          break;
        }
      }
      const remaining = batch.filter((e) => !pushedIds.has(e));
      if (remaining.length > 0) {
        const fsOk = await syncEntriesToFirestore({ entries: remaining, uid, auth, fetchImpl }).catch(() => false);
        if (fsOk) pushedCount += remaining.length;
      }
    }
    let message = "Cloud sync up to date";
    const parts = [];
    if (pulledFromCloud > 0) parts.push(`pulled ${pulledFromCloud}`);
    if (removedFromLocal > 0) parts.push(`removed ${removedFromLocal}`);
    if (pushedCount > 0) parts.push(`uploaded ${pushedCount}`);
    if (parts.length > 0) {
      if (pulledFromCloud > 0 && pushedCount === 0 && removedFromLocal === 0) {
        message = `Synced ${pulledFromCloud} item(s) from cloud`;
      } else if (pushedCount > 0 && pulledFromCloud === 0 && removedFromLocal === 0) {
        message = `Uploaded ${pushedCount} local item(s) to cloud`;
      } else if (removedFromLocal > 0 && pulledFromCloud === 0 && pushedCount === 0) {
        message = `Removed ${removedFromLocal} deleted item(s) from local history`;
      } else {
        message = `Cloud sync complete (${parts.join(", ")})`;
      }
    }
    return { added: pulledFromCloud, removed: removedFromLocal, pushed: pushedCount, message };
  } catch {
    return { added: 0, removed: 0, pushed: 0, message: "Cloud sync failed" };
  }
}
function startOAuthLoopbackServer(callbacks) {
  const loginState = crypto3.randomBytes(16).toString("hex");
  const fb = getFirebaseClientConfig();
  let server = null;
  let timeoutId = null;
  const cleanup = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    if (server) {
      try {
        server.close();
      } catch {
      }
      server = null;
    }
  };
  const loginHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>NyAnime CLI Login</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <script src="https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.7.1/firebase-auth-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/ui/6.1.0/firebase-ui-auth.js"></script>
  <link rel="stylesheet" href="https://www.gstatic.com/firebasejs/ui/6.1.0/firebase-ui-auth.css"/>
  <style>
    body { background: #1a1b26; color: #a9b1d6; font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 1rem; }
    .box { background: #24283b; padding: 2.5rem 2rem; border-radius: 16px; max-width: 440px; width: 100%; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,0.5); border: 1px solid rgba(244,114,182,0.25); }
    h1 { color: #f472b6; margin: 0 0 0.5rem 0; font-size: 1.8rem; }
    p { color: #a9b1d6; margin-bottom: 1.5rem; font-size: 0.95rem; }
    .ok { display: none; color: #22c55e; font-weight: bold; margin-top: 1.5rem; }
    #loader { color: #38bdf8; margin-top: 1rem; }
  </style>
</head>
<body>
  <div class="box">
    <h1>NyAnime CLI</h1>
    <p>Sign in with your NyAnime account (www.nyanime.qd.je) to sync your watch history.</p>
    <div id="ui"></div>
    <div id="loader">Loading sign-in...</div>
    <div id="ok" class="ok">Successfully authorized. You may return to your terminal.</div>
  </div>
  <script>
    firebase.initializeApp({
      apiKey: ${JSON.stringify(fb.apiKey)},
      authDomain: "${fb.projectId}.firebaseapp.com",
      projectId: ${JSON.stringify(fb.projectId)},
      storageBucket: "${fb.projectId}.firebasestorage.app",
      messagingSenderId: ${JSON.stringify(fb.messagingSenderId)},
      appId: ${JSON.stringify(fb.appId)}
    });
    const auth = firebase.auth();
    let sent = false;
    function notify(u) {
      if (sent) return;
      sent = true;
      document.getElementById('ui').style.display = 'none';
      document.getElementById('loader').style.display = 'none';
      document.getElementById('ok').style.display = 'block';
      u.getIdToken().then(idToken => {
        const payload = JSON.stringify({
          token: u.uid,
          idToken: idToken,
          refreshToken: u.refreshToken,
          username: u.displayName || u.email || 'AnimeFan',
          state: ${JSON.stringify(loginState)}
        });
        fetch('/callback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload
        }).catch(console.error);
      });
    }
    auth.onAuthStateChanged(u => {
      if (u) {
        notify(u);
      } else {
        document.getElementById('loader').style.display = 'none';
        new firebaseui.auth.AuthUI(auth).start('#ui', {
          callbacks: {
            signInSuccessWithAuthResult: function(r) {
              notify(r.user);
              return false;
            }
          },
          signInFlow: 'popup',
          signInOptions: [
            firebase.auth.EmailAuthProvider.PROVIDER_ID,
            firebase.auth.GoogleAuthProvider.PROVIDER_ID
          ]
        });
      }
    });
  </script>
</body>
</html>`;
  const handler = (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS, POST");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Allow-Private-Network", "true");
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }
    const urlPath = (req.url || "/").split("?")[0];
    if (req.method === "GET" && (urlPath === "/" || urlPath === "/cli-login" || urlPath === "/api/auth/login")) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(loginHtml);
      return;
    }
    if (req.method === "POST" && (urlPath === "/callback" || urlPath === "/api/auth/callback")) {
      callbacks.onStatus?.("Received authorization callback...", true);
      let body = "";
      req.on("data", (chunk) => {
        body += chunk.toString();
      });
      req.on("end", () => {
        try {
          const data = JSON.parse(body);
          if (data.token && data.username && (!loginState || !data.state || data.state === loginState)) {
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: true }));
            cleanup();
            callbacks.onSuccess?.(data);
            return;
          }
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "invalid_token_or_state" }));
        } catch {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "invalid_json" }));
        }
      });
      return;
    }
    res.writeHead(404);
    res.end();
  };
  const openBrowser = (url) => {
    try {
      let cmd = "xdg-open";
      let args = [url];
      if (process.platform === "darwin") cmd = "open";
      else if (process.platform === "win32") {
        cmd = "cmd";
        args = ["/c", "start", "", url];
      }
      const child = spawn(cmd, args, { stdio: "ignore", detached: true });
      child.on("error", (err) => callbacks.onError?.(`Failed to open browser: ${err.message}`));
      child.unref();
    } catch (err) {
      callbacks.onError?.(`Failed to open browser: ${err?.message || String(err)}`);
    }
  };
  server = http.createServer(handler);
  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      const fallback = http.createServer(handler);
      try {
        server?.close();
      } catch {
      }
      server = fallback;
      fallback.on("error", (fbErr) => {
        callbacks.onError?.(`Login server error: ${fbErr.message}`);
        cleanup();
      });
      fallback.listen(4e3, () => {
        callbacks.onPortReady?.(4e3);
        openBrowser("http://localhost:4000/");
      });
    } else {
      callbacks.onError?.(`Login server error: ${err.message}`);
      cleanup();
    }
  });
  server.listen(8080, () => {
    callbacks.onPortReady?.(8080);
    openBrowser("http://localhost:8080/");
  });
  timeoutId = setTimeout(() => {
    cleanup();
    callbacks.onTimeout?.();
  }, 5 * 60 * 1e3);
  return cleanup;
}

// src/services/cloud.ts
async function verifyFirebaseUser2(firebaseUid, explicitIdToken) {
  return verifyFirebaseUser(firebaseUid, explicitIdToken);
}
async function syncToCloud2(entry) {
  return syncToCloud(entry);
}
async function mergeCloudHistory2() {
  return mergeCloudHistory();
}
function startOAuthLoopbackServer2(callbacks) {
  return startOAuthLoopbackServer(callbacks);
}

// src/services/player.ts
import fs8 from "node:fs";
import os6 from "node:os";
import { spawn as spawn2, spawnSync as spawnSync3 } from "node:child_process";

// skip.mjs
import fs6 from "node:fs";
import path5 from "node:path";
var ANISKIP_BASE = "https://api.aniskip.com/v2/skip-times";
var TIMEOUT_MS = 3e3;
async function fetchSkipTimes(malId, episodeNumber, episodeLength = 0, parentSignal) {
  if (!malId || !episodeNumber) return null;
  const mId = parseInt(String(malId).replace(/^mal::/, ""), 10);
  const epNo = parseInt(String(episodeNumber), 10);
  if (isNaN(mId) || isNaN(epNo) || mId <= 0 || epNo <= 0) return null;
  const timeoutSignal = AbortSignal.timeout(TIMEOUT_MS);
  const effectiveSignal = parentSignal ? AbortSignal.any([parentSignal, timeoutSignal]) : timeoutSignal;
  const types = ["op", "ed", "mixed-op", "mixed-ed", "recap"];
  const typeParams = types.map((t) => `types=${encodeURIComponent(t)}`).join("&");
  const url = `${ANISKIP_BASE}/${mId}/${epNo}?${typeParams}&episodeLength=${episodeLength || 0}`;
  try {
    const res = await fetch(url, { signal: effectiveSignal });
    if (!res.ok) return null;
    const body = await res.json();
    if (!body?.found || !Array.isArray(body?.results) || body.results.length === 0) {
      return null;
    }
    return body.results;
  } catch {
    return null;
  }
}
function formatFfmetadata(results, fallbackDuration = 1440) {
  if (!Array.isArray(results) || results.length === 0) return "";
  const totalDuration = results[0]?.episodeLength && results[0].episodeLength > 0 ? results[0].episodeLength : fallbackDuration;
  const validIntervals = results.filter((r) => r?.interval && typeof r.interval.startTime === "number" && typeof r.interval.endTime === "number").sort((a, b) => a.interval.startTime - b.interval.startTime);
  if (validIntervals.length === 0) return "";
  const typeTitles = {
    "op": "Opening",
    "ed": "Ending",
    "mixed-op": "Mixed Opening",
    "mixed-ed": "Mixed Ending",
    "recap": "Recap"
  };
  const chapters = [];
  let t = 0;
  for (const item of validIntervals) {
    const start = Math.max(0, item.interval.startTime);
    const end = Math.min(totalDuration, item.interval.endTime);
    if (start > t) {
      chapters.push({ start: t, end: start, title: "Episode" });
    }
    const title = typeTitles[item.skipType] || (item.skipType ? item.skipType.toUpperCase() : "Skip");
    chapters.push({ start, end, title });
    t = end;
  }
  if (t < totalDuration) {
    const lastSkip = validIntervals[validIntervals.length - 1];
    const isAfterEnding = lastSkip?.skipType === "ed" || lastSkip?.skipType === "mixed-ed";
    chapters.push({
      start: t,
      end: totalDuration,
      title: isAfterEnding ? "Preview" : "Episode"
    });
  }
  let out = ";FFMETADATA1\n";
  for (const ch of chapters) {
    const startMs = Math.round(ch.start * 1e3);
    const endMs = Math.round(ch.end * 1e3);
    out += `[CHAPTER]
TIMEBASE=1/1000
START=${startMs}
END=${endMs}
title=${ch.title}

`;
  }
  return out;
}
function getChapterFilePath(malId, episodeNumber) {
  const mId = String(malId).replace(/^mal::/, "");
  return path5.join(stateDir, `chapters_${mId}_${episodeNumber}.ffmetadata`);
}
function getAutoSkipScriptPath() {
  ensureDirs();
  const scriptPath = path5.join(stateDir, "aniskip.lua");
  const luaScript = `
-- NY-CLI AniSkip Auto-Skip Script
mp.observe_property("chapter-metadata/by-key/title", "string", function(name, title)
    if not title then return end
    local lower = string.lower(title)
    if lower:find("opening") or lower:find("ending") or lower:find("recap") then
        local next_ch = mp.get_property_number("chapter") + 1
        local total_ch = mp.get_property_number("chapters")
        if next_ch and total_ch and next_ch < total_ch then
            mp.osd_message("Auto-skipping " .. title .. "...")
            mp.set_property_number("chapter", next_ch)
        end
    end
end)
`.trim() + "\n";
  try {
    fs6.writeFileSync(scriptPath, luaScript, "utf8");
  } catch {
  }
  return scriptPath;
}
async function getMpvSkipArgs(malId, episodeNumber, skipMode, options = {}) {
  const mode = skipMode || loadConfig().skipMode || "off";
  if (mode === "off" || !malId) {
    return [];
  }
  try {
    const results = await fetchSkipTimes(malId, episodeNumber, options.episodeLength || 0, options.signal);
    if (!results || results.length === 0) {
      return [];
    }
    const metadataContent = formatFfmetadata(results, options.episodeLength || 1440);
    if (!metadataContent) return [];
    ensureDirs();
    const chapterFilePath = getChapterFilePath(malId, episodeNumber);
    fs6.writeFileSync(chapterFilePath, metadataContent, "utf8");
    const args = [`--chapters-file=${chapterFilePath}`];
    if (mode === "auto") {
      const scriptPath = getAutoSkipScriptPath();
      args.push(`--scripts=${scriptPath}`);
    }
    return args;
  } catch {
    return [];
  }
}

// bin/lib/syncplay.mjs
import fs7 from "node:fs";
import os5 from "node:os";
import { spawnSync as spawnSync2 } from "node:child_process";
function commandExists(cmd) {
  try {
    const checker = os5.platform() === "win32" ? "where" : "which";
    const res = spawnSync2(checker, [cmd], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    if (res.status === 0 && res.stdout.trim()) {
      return res.stdout.trim().split(/\r?\n/)[0].trim();
    }
  } catch {
  }
  return null;
}
function findSyncplayCommand() {
  const plat = os5.platform();
  if (plat === "win32") {
    const onPath = commandExists("syncplay.exe") || commandExists("syncplay");
    if (onPath) return onPath;
    for (const candidate of [
      "C:\\Program Files (x86)\\Syncplay\\Syncplay.exe",
      "C:\\Program Files\\Syncplay\\Syncplay.exe"
    ]) {
      if (fs7.existsSync(candidate)) return candidate;
    }
    return null;
  }
  if (plat === "darwin") {
    const onPath = commandExists("syncplay");
    if (onPath) return onPath;
    const appBin = "/Applications/Syncplay.app/Contents/MacOS/syncplay";
    if (fs7.existsSync(appBin)) return appBin;
    return null;
  }
  return commandExists("syncplay");
}
function getSyncplayInstallHint() {
  const plat = os5.platform();
  if (plat === "darwin") return "Install Syncplay with: brew install --cask syncplay";
  if (plat === "win32") return "Install Syncplay with: winget install Syncplay.Syncplay (or https://syncplay.pl/download/)";
  if (fs7.existsSync("/etc/fedora-release")) return "Install Syncplay with: sudo dnf install syncplay";
  if (fs7.existsSync("/etc/arch-release")) return "Install Syncplay with: sudo pacman -S syncplay";
  if (fs7.existsSync("/etc/debian_version")) return "Install Syncplay with: sudo apt install syncplay";
  return "Install Syncplay from your package manager or https://syncplay.pl/download/";
}
function generateWatchPartyRoom(title, epNo = 1) {
  const slug = String(title || "anime").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 18) || "anime";
  const ep = Math.max(1, parseInt(String(epNo), 10) || 1);
  const rand = String(Math.floor(1e3 + Math.random() * 9e3));
  return `nyanime-${slug}-ep${ep}-${rand}`.slice(0, 40);
}
function buildInviteCommand({ title, epNo = 1, mode = "sub", room, host = "" }) {
  const safeTitle = String(title || "anime").replace(/"/g, '\\"');
  const ep = Math.max(1, parseInt(String(epNo), 10) || 1);
  const parts = [`ny-cli watch "${safeTitle}" -e ${ep}`];
  if (mode === "dub") parts.push("--dub");
  parts.push("--syncplay");
  if (room) parts.push(`--room ${room}`);
  if (host) parts.push(`--host ${host}`);
  return parts.join(" ");
}
function buildSyncplayArgs({
  syncplayHost = "",
  syncplayRoom = "",
  syncplayName = "",
  mpvArgs = [],
  mpvPath = "",
  noGui = false
}) {
  const args = [];
  if (syncplayHost) args.push("--host", String(syncplayHost).trim());
  if (syncplayRoom) args.push("--room", String(syncplayRoom).trim());
  if (syncplayName) args.push("--name", String(syncplayName).trim());
  if (mpvPath) args.push("--player-path", String(mpvPath).trim());
  if (noGui || syncplayHost && syncplayRoom) args.push("--no-gui");
  args.push("--", ...mpvArgs);
  return args;
}

// src/services/player.ts
function findCommandOnPath(cmd) {
  const checker = os6.platform() === "win32" ? "where" : "which";
  try {
    const result = spawnSync3(checker, [cmd], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    if (result.status === 0 && result.stdout.trim()) return cmd;
  } catch {
  }
  return null;
}
function getPlayerCommand() {
  for (const cmd of ["mpv", "vlc", "iina"]) {
    if (findCommandOnPath(cmd)) return cmd;
  }
  return null;
}
function resolvePlayerCommand(settings) {
  if (settings.player && settings.player !== "auto") return settings.player;
  return getPlayerCommand() || "mpv";
}
function isWebTorrentAvailable() {
  try {
    const bin = os6.platform() === "win32" ? "webtorrent.cmd" : "webtorrent";
    const res = spawnSync3(bin, ["--version"], { stdio: "ignore" });
    return res.status === 0;
  } catch {
    return false;
  }
}
function isEnglishSubtitle(track) {
  const label = String(track.label || "").trim();
  const lang = String(track.lang || "").trim();
  return /^en([_-]|$)/i.test(lang) || /^eng\b/i.test(lang) || /\benglish\b/i.test(label) || /^en\b/i.test(label);
}
function normalizeSubtitleTracks(rawTracks, fallbackSubtitle) {
  const seen = /* @__PURE__ */ new Set();
  const list = [];
  if (Array.isArray(rawTracks)) {
    for (const t of rawTracks) {
      const src = t?.src || t?.url || t?.file;
      if (!src || typeof src !== "string" || seen.has(src)) continue;
      seen.add(src);
      list.push({
        src,
        label: t.label || t.lang || "Subtitle",
        lang: t.lang || "",
        default: Boolean(t.default)
      });
    }
  }
  if (fallbackSubtitle && typeof fallbackSubtitle === "string" && !seen.has(fallbackSubtitle)) {
    list.push({ src: fallbackSubtitle, label: "Subtitle", lang: "", default: false });
  }
  list.sort((a, b) => {
    const aEng = isEnglishSubtitle(a) ? 1 : 0;
    const bEng = isEnglishSubtitle(b) ? 1 : 0;
    if (aEng !== bEng) return bEng - aEng;
    if (a.default !== b.default) return (b.default ? 1 : 0) - (a.default ? 1 : 0);
    return 0;
  });
  return list;
}
function buildPlayerArgs(player, url, headers, title, subtitlesInput, options) {
  const tracks = Array.isArray(subtitlesInput) ? normalizeSubtitleTracks(subtitlesInput) : subtitlesInput ? [{ src: subtitlesInput, label: "English", lang: "en", default: true }] : [];
  const startSec = options?.startTime && options.startTime > 2 ? Math.floor(options.startTime) : 0;
  if (player === "vlc") {
    const args2 = [url];
    if (headers?.Referer) args2.push(`--http-referrer=${headers.Referer}`);
    if (headers?.["User-Agent"]) args2.push(`--http-user-agent=${headers["User-Agent"]}`);
    if (title) args2.push(`--meta-title=${title}`);
    if (tracks[0]?.src) args2.push(`--sub-file=${tracks[0].src}`);
    if (options?.audioType === "sub") {
      args2.push("--sub-language=en,eng", "--audio-language=ja,jpn");
    } else if (options?.audioType === "dub") {
      args2.push("--audio-language=en,eng");
    }
    if (startSec > 0) args2.push(`--start-time=${startSec}`);
    args2.push("--play-and-exit");
    return args2;
  }
  const args = [url];
  if (headers) {
    for (const [k, v] of Object.entries(headers)) {
      args.push(`--http-header-fields-append=${k}: ${v}`);
    }
  }
  if (title) {
    args.push(`--title=${title}`, `--force-media-title=${title}`);
  }
  for (const t of tracks) {
    args.push(`--sub-file=${t.src}`);
  }
  if (options?.audioType === "sub") {
    args.push("--alang=jpn,ja,Japanese", "--slang=eng,en,English");
    if (tracks.length > 0) {
      args.push("--sid=1");
    }
  } else if (options?.audioType === "dub") {
    args.push("--alang=eng,en,English");
    if (tracks.length > 0) {
      args.push("--slang=eng,en,English");
    }
  } else {
    args.push("--slang=eng,en,English");
    if (tracks.length > 0) args.push("--sid=1");
  }
  if (options?.anime4k && isAnime4kInstalled()) {
    const shaders = getAnime4kShaders(options.anime4kMode || "A");
    if (shaders) args.push(`--glsl-shaders=${shaders}`);
  }
  if (startSec > 0) {
    args.push(`--start=${startSec}`);
  }
  if (options?.ipcSocketPath) {
    args.push(`--input-ipc-server=${options.ipcSocketPath}`);
  }
  if (options?.skipArgs?.length) {
    args.push(...options.skipArgs);
  }
  return args;
}
async function stopActivePlayback(tracker, proc) {
  if (tracker) {
    try {
      return await tracker.stopPlayerGracefully();
    } catch {
    }
  }
  stopChildProcess(proc);
  return null;
}
function stopChildProcess(proc) {
  if (!proc?.pid) return;
  try {
    if (os6.platform() === "win32") {
      spawnSync3("taskkill", ["/PID", String(proc.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      process.kill(proc.pid, "SIGKILL");
    }
  } catch {
  }
}
async function resolveEpisodeProviders(opts) {
  const { animeInfo, animeTitle, epNo, episodeId, mode, settings, onStatus } = opts;
  const epIdParts = String(episodeId || "").split("::");
  const malId = epIdParts[0] === "ep" && epIdParts[1] === "jikan" ? Number(epIdParts[2]) : epIdParts[0] === "ep" && !isNaN(Number(epIdParts[1])) ? Number(epIdParts[1]) : animeInfo?.malId || void 0;
  const anilistId = animeInfo?.anilistId || (String(animeInfo?.id || "").startsWith("anilist::") ? String(animeInfo?.id).replace("anilist::", "") : "");
  const englishTitle = animeInfo?.titles?.english || "";
  const romajiTitle = animeInfo?.titles?.romaji || animeInfo?.jname || "";
  const nativeTitle = animeInfo?.titles?.native || "";
  const year = animeInfo?.year || "";
  const providers = [];
  const localFile = getLocalEpisodePath(animeTitle, epNo, settings);
  if (fs8.existsSync(localFile)) {
    const localVtt = localFile.replace(/\.mp4$/i, ".vtt");
    const localSubs = fs8.existsSync(localVtt) ? [{ src: localVtt, label: "English", lang: "en", default: true }] : [];
    providers.push({
      name: "Local File (Downloaded)",
      type: "direct",
      url: localFile,
      subtitle: localSubs[0]?.src,
      subtitles: localSubs
    });
  }
  onStatus?.(`Resolving stream for Episode ${epNo}...`);
  const queryParams = new URLSearchParams({ title: animeTitle, epNo: String(epNo), mode });
  if (malId) queryParams.set("malId", String(malId));
  if (anilistId) queryParams.set("anilistId", String(anilistId));
  if (englishTitle) queryParams.set("englishTitle", englishTitle);
  if (romajiTitle) queryParams.set("romajiTitle", romajiTitle);
  if (nativeTitle) queryParams.set("nativeTitle", nativeTitle);
  if (year) queryParams.set("year", String(year));
  let streamRes = null;
  try {
    streamRes = await getJson(`/api/resolve-stream?${queryParams.toString()}`);
  } catch (err) {
    streamRes = { candidates: [], attempts: err.attempts || [] };
  }
  const candidates = streamRes?.candidates || (streamRes?.url ? [streamRes] : []);
  const attempts = streamRes?.attempts || [];
  for (const c of candidates) {
    if (c.url) {
      let headers = c.headers;
      if (c.referer) {
        try {
          headers = { Referer: c.referer, Origin: new URL(c.referer).origin };
        } catch {
          headers = { Referer: c.referer };
        }
      }
      const subtitles = normalizeSubtitleTracks(c.subtitleTracks || streamRes?.subtitleTracks, c.subtitle || streamRes?.subtitle);
      const serverLabel = c.server ? ` / ${c.server}` : "";
      providers.push({
        name: `${c.provider || "Provider"}${serverLabel} (${c.quality || c.type?.toUpperCase() || "Stream"})`,
        type: c.type || "direct",
        url: c.url,
        subtitle: subtitles[0]?.src,
        subtitles,
        headers,
        candidate: c
      });
    }
  }
  if (providers.length === 0) {
    onStatus?.("No direct stream found, searching Nyaa torrents...");
    const torrentParams = new URLSearchParams({ title: animeTitle, ep: String(epNo) });
    if (romajiTitle) torrentParams.set("romajiTitle", romajiTitle);
    if (englishTitle) torrentParams.set("englishTitle", englishTitle);
    let torrentData = null;
    try {
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Torrent search timeout")), 12e3));
      torrentData = await Promise.race([getJson(`/api/torrent?${torrentParams.toString()}`), timeoutPromise]);
    } catch {
      torrentData = null;
    }
    if (torrentData?.magnet || torrentData?.torrentUrl) {
      providers.push({
        name: `Nyaa (Torrent: ${torrentData.title ? torrentData.title.slice(0, 32) : "1080p"})`,
        type: "torrent",
        magnet: torrentData.magnet,
        url: torrentData.torrentUrl,
        candidate: torrentData
      });
    }
  }
  return { providers, attempts, malId };
}
async function launchProviderPlayback(opts) {
  const {
    provider,
    providerIndex,
    providerList,
    attempts,
    settings,
    epNo,
    malId,
    animeTitle,
    mode,
    startTime,
    initialWatchTime,
    initialDuration,
    watchParty,
    onProcess,
    onTracker,
    onProgress,
    onPlaybackClose,
    onProviderSwitch,
    onStatus
  } = opts;
  const useSyncplay = Boolean(watchParty || settings.player === "syncplay");
  const cmd = useSyncplay ? "mpv" : resolvePlayerCommand(settings);
  const tryNext = (reason) => {
    const nextIdx = providerIndex + 1;
    if (nextIdx < providerList.length) {
      const next = providerList[nextIdx];
      onProviderSwitch(nextIdx);
      onStatus(`${provider.name} failed (${reason}). Trying ${next.name}...`, "warning", true);
      void launchProviderPlayback({ ...opts, provider: next, providerIndex: nextIdx });
    } else {
      const summary = attempts.length ? attempts.map((a) => `${a.provider}: ${a.error || (a.success ? "ok" : "failed")}`).join("; ") : reason;
      onStatus(`All candidates failed: ${summary}`, "error", false);
    }
  };
  if (provider.type === "torrent") {
    if (!isWebTorrentAvailable()) {
      onStatus('WebTorrent CLI is not installed. Run "npm install -g webtorrent-cli".', "error", false);
      return;
    }
    onStatus(`Starting ${provider.name}...`, "success", false);
    const wtCmd = os6.platform() === "win32" ? "webtorrent.cmd" : "webtorrent";
    const playerFlag = cmd === "vlc" ? "--vlc" : "--mpv";
    const proc2 = spawn2(wtCmd, [provider.magnet || provider.url, playerFlag], { stdio: "ignore", detached: true, shell: false });
    onProcess(proc2);
    proc2.on("error", (err) => onStatus(`Failed to launch webtorrent: ${err.message}`, "error", false));
    proc2.unref();
    return;
  }
  if (provider.type === "embed" && provider.url) {
    onStatus(`Opening ${provider.name} in browser...`, "info", false);
    try {
      let bCmd = "xdg-open";
      let bArgs = [provider.url];
      if (process.platform === "darwin") bCmd = "open";
      else if (process.platform === "win32") {
        bCmd = "cmd";
        bArgs = ["/c", "start", "", provider.url];
      }
      const bChild = spawn2(bCmd, bArgs, { stdio: "ignore", detached: true });
      bChild.on("error", (err) => onStatus(`Failed to open browser: ${err.message}`, "error", false));
      bChild.unref();
    } catch (err) {
      onStatus(`Failed to open browser: ${err.message}`, "error", false);
    }
    return;
  }
  const syncplayBin = useSyncplay ? findSyncplayCommand() : null;
  if (useSyncplay && !syncplayBin) {
    onStatus(`Syncplay not installed. ${getSyncplayInstallHint()}`, "error", false);
    return;
  }
  let skipArgs = [];
  if (cmd === "mpv" && settings.skipMode && settings.skipMode !== "off" && malId) {
    try {
      skipArgs = await getMpvSkipArgs(malId, epNo, settings.skipMode);
    } catch {
    }
  }
  const ipcSocketPath = !useSyncplay && cmd === "mpv" ? getMpvIpcSocketPath() : void 0;
  const subInput = provider.subtitles?.length ? provider.subtitles : provider.subtitle;
  const mpvArgs = buildPlayerArgs(cmd, provider.url, provider.headers, `${animeTitle}, Episode ${epNo}`, subInput, {
    audioType: mode,
    skipArgs,
    anime4k: settings.anime4k,
    anime4kMode: settings.anime4kMode,
    startTime,
    ipcSocketPath
  });
  let execBin = cmd;
  let args = mpvArgs;
  if (useSyncplay && syncplayBin) {
    const room = generateWatchPartyRoom(animeTitle, epNo);
    const host = settings.syncplayHost || "";
    const invite = buildInviteCommand({ title: animeTitle, epNo, mode, room, host });
    execBin = syncplayBin;
    args = buildSyncplayArgs({
      syncplayHost: host,
      syncplayRoom: room,
      syncplayName: settings.syncplayName || "",
      mpvArgs
    });
    onStatus(`Watch Party room ${room} | ${invite}`, "success", false);
  } else {
    onStatus(`Starting ${provider.name} in ${cmd.toUpperCase()}...`, "success", false);
  }
  const proc = spawn2(execBin, args, { stdio: "ignore" });
  onProcess(proc);
  let fiveSecPassed = false;
  let fallingBack = false;
  const timer = setTimeout(() => {
    fiveSecPassed = true;
  }, 5e3);
  if (timer.unref) timer.unref();
  let tracker = null;
  if (cmd === "mpv" && ipcSocketPath) {
    tracker = attachMpvProgressTracker({
      proc,
      socketPath: ipcSocketPath,
      initialWatchTime: initialWatchTime ?? (startTime && startTime > 2 ? startTime : 0),
      initialDuration: initialDuration ?? 0,
      onProgress: (state) => {
        if (!fallingBack) onProgress?.(state);
      },
      onClose: (state) => {
        onTracker?.(null);
        if (!fallingBack) {
          onPlaybackClose?.(state);
        }
      }
    });
    onTracker?.(tracker);
  } else {
    onTracker?.(null);
  }
  proc.on("error", (err) => {
    clearTimeout(timer);
    fallingBack = true;
    tracker?.cleanup();
    onTracker?.(null);
    tryNext(`Launch error: ${err.message}`);
  });
  proc.on("exit", (code) => {
    clearTimeout(timer);
    if (!fiveSecPassed && code !== 0 && code !== null) {
      fallingBack = true;
      tracker?.cleanup();
      onTracker?.(null);
      tryNext(`Player exited with code ${code}`);
    }
  });
  proc.unref();
}
function launchTrailer(animeInfo, settings) {
  const trailer = animeInfo?.trailer;
  let trailerUrl = trailer?.url;
  if (!trailerUrl && trailer?.id) {
    trailerUrl = !trailer.site || trailer.site.toLowerCase() === "youtube" ? `https://www.youtube.com/watch?v=${trailer.id}` : trailer.id;
  }
  if (!trailerUrl) return { ok: false, message: "No trailer available" };
  const cmd = resolvePlayerCommand(settings);
  const title = `NY-CLI Trailer: ${getAnimeDisplayTitle(animeInfo)}`;
  const args = cmd === "mpv" ? [`--title=${title}`, trailerUrl] : [trailerUrl];
  try {
    const proc = spawn2(cmd, args, { stdio: "ignore", detached: true });
    proc.unref();
    return { ok: true, message: `Playing trailer in ${cmd.toUpperCase()}` };
  } catch (err) {
    return { ok: false, message: `Failed to launch player: ${err.message}` };
  }
}

// src/services/downloader.ts
import fs9 from "node:fs";
import os7 from "node:os";
import path6 from "node:path";
import { spawn as spawn3, spawnSync as spawnSync4 } from "node:child_process";
function hasTool(cmd, flag = "--version") {
  try {
    return spawnSync4(cmd, [flag], { stdio: "pipe" }).status === 0;
  } catch {
    return false;
  }
}
async function executeDownloadTask(task, settings, onPatch) {
  try {
    const epIdParts = String(task.id || "").split("::");
    const malId = task.malId || (epIdParts[0] === "ep" && epIdParts[1] === "jikan" ? Number(epIdParts[2]) : epIdParts[0] === "ep" && !isNaN(Number(epIdParts[1])) ? Number(epIdParts[1]) : void 0);
    const safeTitle = (task.animeTitle || "Anime").replace(/[^a-zA-Z0-9_\-]/g, "_");
    const outDir = path6.join(getEffectiveDownloadDir(settings), safeTitle);
    const qParams = new URLSearchParams({
      title: task.animeTitle,
      epNo: String(task.episodeNumber),
      mode: task.audioMode || "sub"
    });
    if (malId) qParams.set("malId", String(malId));
    if (task.anilistId) qParams.set("anilistId", String(task.anilistId));
    if (task.titles?.english) qParams.set("englishTitle", task.titles.english);
    if (task.titles?.romaji) qParams.set("romajiTitle", task.titles.romaji);
    if (task.titles?.native) qParams.set("nativeTitle", task.titles.native);
    if (task.year) qParams.set("year", String(task.year));
    let backendStreamRes = null;
    try {
      backendStreamRes = await getJson(`/api/resolve-stream?${qParams.toString()}`);
    } catch {
      backendStreamRes = null;
    }
    const candidates = backendStreamRes?.candidates || (backendStreamRes?.url ? [backendStreamRes] : []);
    const backendStream = candidates.find((c) => c.type === "hls" || c.type === "mp4") || candidates[0];
    const candidateTracks = backendStream?.subtitleTracks || backendStreamRes?.subtitleTracks || [];
    const subTrack = candidateTracks.find((t) => t.default || /eng|english/i.test(t.label || t.lang || "")) || candidateTracks[0];
    const subUrl = subTrack?.src || backendStream?.subtitle || backendStreamRes?.subtitle;
    let streamUrl = "";
    let streamHeaders = {};
    let isTorrent = false;
    let magnetLink = "";
    if (backendStream?.url) {
      streamUrl = backendStream.url;
      if (backendStream.referer) {
        try {
          streamHeaders = { Referer: backendStream.referer, Origin: new URL(backendStream.referer).origin };
        } catch {
          streamHeaders = { Referer: backendStream.referer };
        }
      } else if (backendStream.headers) {
        streamHeaders = backendStream.headers;
      }
    } else {
      onPatch({ message: "No direct stream \u2014 searching torrent..." });
      const tParams = new URLSearchParams({ title: task.animeTitle, ep: String(task.episodeNumber) });
      if (task.titles?.romaji) tParams.set("romajiTitle", task.titles.romaji);
      if (task.titles?.english) tParams.set("englishTitle", task.titles.english);
      const torrentData = await getJson(`/api/torrent?${tParams.toString()}`).catch(() => null);
      if (torrentData?.magnet || torrentData?.torrentUrl) {
        magnetLink = torrentData.magnet || torrentData.torrentUrl;
        isTorrent = true;
      }
    }
    if (isTorrent && magnetLink) {
      if (!isWebTorrentAvailable()) {
        onPatch({ status: "error", message: "WebTorrent CLI not installed (npm install -g webtorrent-cli)." });
        return;
      }
      if (!fs9.existsSync(outDir)) fs9.mkdirSync(outDir, { recursive: true });
      onPatch({ message: "Downloading Torrent..." });
      const wtCmd = os7.platform() === "win32" ? "webtorrent.cmd" : "webtorrent";
      const wtProcess = spawn3(wtCmd, ["download", magnetLink, "-o", outDir], { shell: false });
      let lastProgress = -1;
      let finished = false;
      const stallTimer = setInterval(() => {
        if (finished) {
          clearInterval(stallTimer);
          return;
        }
        if (lastProgress === -2) return;
      }, 75e3);
      await new Promise((resolve) => {
        let currentProgress = 0;
        const watchdog = setInterval(() => {
          if (finished) {
            clearInterval(watchdog);
            return;
          }
          if (currentProgress === lastProgress) {
            finished = true;
            clearInterval(watchdog);
            try {
              wtProcess.kill();
            } catch {
            }
            onPatch({ status: "error", message: "No seeders found \u2014 stalled" });
            resolve();
          } else {
            lastProgress = currentProgress;
          }
        }, 75e3);
        wtProcess.stdout.on("data", (data) => {
          const output = data.toString();
          const progressMatch = output.match(/(\d+(?:\.\d+)?)%/);
          if (progressMatch) {
            currentProgress = Math.min(100, Math.floor(parseFloat(progressMatch[1])));
            const speedMatch = output.match(/([0-9.]+ [KMG]B\/s)/);
            onPatch({ progress: currentProgress, message: speedMatch ? `Speed: ${speedMatch[1]}` : "Downloading Torrent..." });
          }
        });
        wtProcess.on("close", (code) => {
          clearInterval(stallTimer);
          clearInterval(watchdog);
          if (finished) return;
          finished = true;
          onPatch({
            status: code === 0 ? "completed" : "error",
            message: code === 0 ? "Completed" : "WebTorrent Error",
            progress: code === 0 ? 100 : currentProgress
          });
          resolve();
        });
        wtProcess.on("error", (err) => {
          clearInterval(stallTimer);
          clearInterval(watchdog);
          if (finished) return;
          finished = true;
          onPatch({ status: "error", message: `WebTorrent error: ${err.message}` });
          resolve();
        });
      });
      return;
    }
    if (!streamUrl) {
      onPatch({ status: "error", message: "No stream or torrent found" });
      return;
    }
    const hasFfmpeg = hasTool("ffmpeg", "-version");
    const hasYtDlp = hasTool("yt-dlp", "--version");
    if (!hasFfmpeg && !hasYtDlp) {
      onPatch({ status: "error", message: "Install ffmpeg or yt-dlp to download streams." });
      return;
    }
    if (!fs9.existsSync(outDir)) fs9.mkdirSync(outDir, { recursive: true });
    const filename = path6.join(outDir, `${safeTitle}_Ep${task.episodeNumber}.mp4`);
    let subFilename = "";
    if (subUrl) {
      try {
        onPatch({ message: "Downloading subtitles..." });
        const subHeaders = {};
        if (streamHeaders?.Referer) subHeaders.Referer = streamHeaders.Referer;
        if (streamHeaders?.["User-Agent"]) subHeaders["User-Agent"] = streamHeaders["User-Agent"];
        const subRes = await fetch(subUrl, { headers: subHeaders, signal: AbortSignal.timeout(1e4) });
        if (subRes.ok) {
          const vttContent = await subRes.text();
          if (vttContent && (vttContent.includes("WEBVTT") || vttContent.includes("-->"))) {
            subFilename = path6.join(outDir, `${safeTitle}_Ep${task.episodeNumber}.vtt`);
            fs9.writeFileSync(subFilename, vttContent, "utf8");
          }
        }
      } catch {
      }
    }
    if (hasFfmpeg) {
      onPatch({ message: "Downloading via FFmpeg..." });
      const ffmpegArgs = [
        "-y",
        "-allowed_extensions",
        "ALL",
        "-allowed_segment_extensions",
        "ALL",
        "-extension_picky",
        "0"
      ];
      let customHeaders = "";
      if (streamHeaders?.Referer) customHeaders += `Referer: ${streamHeaders.Referer}\r
`;
      if (streamHeaders?.["User-Agent"] || streamHeaders?.["user-agent"]) {
        customHeaders += `User-Agent: ${streamHeaders["User-Agent"] || streamHeaders["user-agent"]}\r
`;
      } else {
        customHeaders += "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36\r\n";
      }
      ffmpegArgs.push("-headers", customHeaders);
      if (subFilename && fs9.existsSync(subFilename)) {
        ffmpegArgs.push(
          "-i",
          streamUrl,
          "-i",
          subFilename,
          "-c:v",
          "copy",
          "-c:a",
          "copy",
          "-c:s",
          "mov_text",
          "-metadata:s:s:0",
          "language=eng",
          "-bsf:a",
          "aac_adtstoasc",
          "-progress",
          "pipe:1",
          "-nostats",
          filename
        );
      } else {
        ffmpegArgs.push("-i", streamUrl, "-c", "copy", "-bsf:a", "aac_adtstoasc", "-progress", "pipe:1", "-nostats", filename);
      }
      await new Promise((resolve) => {
        const ffmpegProc = spawn3("ffmpeg", ffmpegArgs);
        let durationUs = 0;
        ffmpegProc.stderr.on("data", (data) => {
          const out = data.toString();
          if (!durationUs) {
            const m = out.match(/Duration: (\d{2}):(\d{2}):(\d{2})\.(\d{2})/);
            if (m) durationUs = (parseInt(m[1], 10) * 3600 + parseInt(m[2], 10) * 60 + parseInt(m[3], 10)) * 1e6;
          }
        });
        ffmpegProc.stdout.on("data", (data) => {
          const out = data.toString();
          const timeMatch = out.match(/out_time_us=(\d+)/);
          const speedMatch = out.match(/speed=\s*([0-9.]+x)/);
          const speed = speedMatch ? speedMatch[1] : "";
          if (timeMatch) {
            const timeUs = parseInt(timeMatch[1], 10);
            if (durationUs > 0) {
              const progress = Math.min(100, Math.max(0, Math.floor(timeUs / durationUs * 100)));
              onPatch({ progress, message: speed ? `Downloading (${speed})...` : "Downloading..." });
            } else {
              const sec = Math.floor(timeUs / 1e6);
              onPatch({ message: `Downloaded ${Math.floor(sec / 60)}m${sec % 60}s${speed ? ` (${speed})` : ""}...` });
            }
          }
        });
        ffmpegProc.on("close", (code) => {
          onPatch({
            status: code === 0 ? "completed" : "error",
            message: code === 0 ? "Completed" : `FFmpeg error (exit ${code})`,
            progress: code === 0 ? 100 : task.progress
          });
          resolve();
        });
        ffmpegProc.on("error", (err) => {
          onPatch({ status: "error", message: `Failed to launch ffmpeg: ${err.message}` });
          resolve();
        });
      });
    } else {
      onPatch({ message: "Downloading via yt-dlp..." });
      const ytdlpArgs = [
        "--no-playlist",
        "--downloader-args",
        "ffmpeg_i:-extension_picky 0 -allowed_extensions ALL -allowed_segment_extensions ALL",
        streamUrl,
        "-o",
        filename
      ];
      if (streamHeaders?.Referer) ytdlpArgs.push("--referer", streamHeaders.Referer);
      ytdlpArgs.push("--add-header", "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36");
      await new Promise((resolve) => {
        const proc = spawn3("yt-dlp", ytdlpArgs);
        proc.stdout.on("data", (data) => {
          const out = data.toString();
          const pct = out.match(/(\d+(?:\.\d+)?)%/);
          const spd = out.match(/at\s+([0-9.]+[KMG]i?B\/s)/);
          if (pct) {
            onPatch({
              progress: Math.min(100, Math.floor(parseFloat(pct[1]))),
              message: spd ? `Downloading (${spd[1]})...` : "Downloading..."
            });
          }
        });
        proc.on("close", (code) => {
          onPatch({
            status: code === 0 ? "completed" : "error",
            message: code === 0 ? "Completed" : `yt-dlp error (exit ${code})`,
            progress: code === 0 ? 100 : task.progress
          });
          resolve();
        });
        proc.on("error", (err) => {
          onPatch({ status: "error", message: `Failed to launch yt-dlp: ${err.message}` });
          resolve();
        });
      });
    }
  } catch (err) {
    onPatch({ status: "error", message: err?.message || "Download error" });
  }
}

// src/tui/components/CockpitHeader.tsx
import React3 from "react";
import { Box as Box3, Text as Text3 } from "ink";

// src/tui/components/Clickable.tsx
import React2, { useRef as useRef3 } from "react";
import { Box as Box2, Text as Text2 } from "ink";
function ClickBox({ onClick, active = true, children, ...boxProps }) {
  const ref = useRef3(null);
  useBoxClick(ref, (ev) => onClick?.(ev), { isActive: Boolean(onClick) && active });
  return /* @__PURE__ */ React2.createElement(Box2, { ref, ...boxProps }, children);
}
function PillButton({
  label,
  onClick,
  color = theme.cyan,
  active = true,
  dimmed = false,
  bordered = false
}) {
  const ref = useRef3(null);
  useBoxClick(ref, () => onClick?.(), { isActive: Boolean(onClick) && active });
  if (bordered) {
    return /* @__PURE__ */ React2.createElement(Box2, { ref, borderStyle: "round", borderColor: color, paddingX: 1 }, /* @__PURE__ */ React2.createElement(Text2, { color, bold: !dimmed, dimColor: dimmed }, label));
  }
  return /* @__PURE__ */ React2.createElement(Box2, { ref }, /* @__PURE__ */ React2.createElement(Text2, { color, bold: !dimmed, dimColor: dimmed }, "[", label, "]"));
}

// src/tui/components/CockpitHeader.tsx
function CockpitHeader({
  sectionTitle,
  layout,
  loggedIn,
  username,
  activeDownloads,
  version,
  animations,
  isHome,
  onBack,
  onSearch,
  onOpenHelp
}) {
  if (layout.mode === "compact" && !isHome) {
    return /* @__PURE__ */ React3.createElement(Box3, { width: layout.contentWidth, justifyContent: "space-between", marginBottom: 0 }, /* @__PURE__ */ React3.createElement(Box3, null, onBack ? /* @__PURE__ */ React3.createElement(PillButton, { label: "\u2190", color: theme.silver, onClick: onBack }) : null, /* @__PURE__ */ React3.createElement(Box3, { marginLeft: onBack ? 1 : 0 }, /* @__PURE__ */ React3.createElement(Text3, null, /* @__PURE__ */ React3.createElement(Text3, { color: theme.sakura, bold: true }, GLYPHS.brand, " NY-CLI"), /* @__PURE__ */ React3.createElement(Text3, { color: theme.slate }, " \u203A "), /* @__PURE__ */ React3.createElement(Text3, { color: theme.cyan, bold: true }, sectionTitle)))), /* @__PURE__ */ React3.createElement(Box3, null, onOpenHelp ? /* @__PURE__ */ React3.createElement(PillButton, { label: "?", color: theme.violet, onClick: onOpenHelp }) : null));
  }
  if (isHome && layout.showHeroBanner) {
    return /* @__PURE__ */ React3.createElement(Box3, { width: layout.contentWidth, flexDirection: "column", alignItems: "center", flexShrink: 0 }, /* @__PURE__ */ React3.createElement(AnimatedHeroBanner, { animations, showParticles: layout.cols >= 72 }), layout.rows >= 27 ? /* @__PURE__ */ React3.createElement(React3.Fragment, null, /* @__PURE__ */ React3.createElement(Text3, { color: theme.cyan }, "\u27E8 ", NEKO_MOODS.idle, " \u30CD\u30B3\u30A2\u30CB\u30E1 \u2022 Anime Streaming Terminal \u27E9"), /* @__PURE__ */ React3.createElement(Box3, { justifyContent: "center" }, loggedIn ? /* @__PURE__ */ React3.createElement(Text3, null, /* @__PURE__ */ React3.createElement(Text3, { color: theme.sakura }, GLYPHS.bolt, " "), /* @__PURE__ */ React3.createElement(Text3, { color: theme.cyan }, "Okaeri, "), /* @__PURE__ */ React3.createElement(ShimmerText, { text: username, animations }), /* @__PURE__ */ React3.createElement(Text3, { color: theme.cyan }, "!"), /* @__PURE__ */ React3.createElement(Text3, { color: theme.slate }, " \xB7 v", version)) : /* @__PURE__ */ React3.createElement(Text3, null, /* @__PURE__ */ React3.createElement(Text3, { color: theme.sakura }, GLYPHS.bolt, " "), /* @__PURE__ */ React3.createElement(WaveText, { text: "Irasshaimase! Welcome to NyAnime!", animations }), /* @__PURE__ */ React3.createElement(Text3, { color: theme.slate }, " \xB7 v", version)))) : /* @__PURE__ */ React3.createElement(Text3, null, /* @__PURE__ */ React3.createElement(Text3, { color: theme.cyan }, NEKO_MOODS.idle, " \u30CD\u30B3\u30A2\u30CB\u30E1  "), /* @__PURE__ */ React3.createElement(
      WaveText,
      {
        text: loggedIn ? `Okaeri, ${username}!` : "Welcome to NyAnime!",
        animations
      }
    ), /* @__PURE__ */ React3.createElement(Text3, { color: theme.slate }, " \xB7 v", version)));
  }
  if (isHome) {
    return /* @__PURE__ */ React3.createElement(Box3, { width: layout.contentWidth, flexDirection: "column", flexShrink: 0 }, /* @__PURE__ */ React3.createElement(Box3, { justifyContent: "space-between" }, /* @__PURE__ */ React3.createElement(Text3, null, /* @__PURE__ */ React3.createElement(Text3, { color: theme.sakura, bold: true }, GLYPHS.brand, " NY-CLI"), /* @__PURE__ */ React3.createElement(Text3, { color: theme.cyan }, " ", NEKO_MOODS.idle, " \u30CD\u30B3\u30A2\u30CB\u30E1"), /* @__PURE__ */ React3.createElement(Text3, { color: theme.slate }, " \xB7 v", version)), /* @__PURE__ */ React3.createElement(Box3, null, activeDownloads > 0 ? /* @__PURE__ */ React3.createElement(Box3, { marginRight: 1 }, /* @__PURE__ */ React3.createElement(Text3, { color: theme.amber, bold: true }, GLYPHS.download, activeDownloads)) : null, onOpenHelp ? /* @__PURE__ */ React3.createElement(PillButton, { label: "? Help", color: theme.violet, onClick: onOpenHelp }) : null)), layout.rows >= 22 ? /* @__PURE__ */ React3.createElement(Text3, null, /* @__PURE__ */ React3.createElement(Text3, { color: theme.sakura }, GLYPHS.bolt, " "), /* @__PURE__ */ React3.createElement(
      WaveText,
      {
        text: loggedIn ? `Okaeri, ${username}! Ready to stream` : "Irasshaimase! Welcome to NyAnime!",
        animations
      }
    )) : null);
  }
  return /* @__PURE__ */ React3.createElement(
    Box3,
    {
      width: layout.contentWidth,
      justifyContent: "space-between",
      borderStyle: "round",
      borderColor: theme.violet,
      paddingX: 1,
      marginBottom: 0
    },
    /* @__PURE__ */ React3.createElement(Box3, null, onBack ? /* @__PURE__ */ React3.createElement(Box3, { marginRight: 1 }, /* @__PURE__ */ React3.createElement(PillButton, { label: "\u2190 Back", color: theme.silver, onClick: onBack })) : null, /* @__PURE__ */ React3.createElement(Text3, null, /* @__PURE__ */ React3.createElement(Text3, { color: theme.sakura, bold: true }, GLYPHS.brand, " NY-CLI"), /* @__PURE__ */ React3.createElement(Text3, { color: theme.slate }, " \u203A "), /* @__PURE__ */ React3.createElement(Text3, { color: theme.cyan, bold: true }, sectionTitle))),
    /* @__PURE__ */ React3.createElement(Box3, null, activeDownloads > 0 ? /* @__PURE__ */ React3.createElement(Box3, { marginRight: 1 }, /* @__PURE__ */ React3.createElement(Text3, { color: theme.amber, bold: true }, GLYPHS.download, " ", activeDownloads)) : null, onSearch ? /* @__PURE__ */ React3.createElement(Box3, { marginRight: 1 }, /* @__PURE__ */ React3.createElement(PillButton, { label: "Search", color: theme.sakura, onClick: onSearch })) : null, onOpenHelp ? /* @__PURE__ */ React3.createElement(Box3, { marginRight: 1 }, /* @__PURE__ */ React3.createElement(PillButton, { label: "?", color: theme.cyan, onClick: onOpenHelp })) : null, /* @__PURE__ */ React3.createElement(Text3, { color: loggedIn ? theme.mint : theme.violet }, loggedIn ? `${GLYPHS.dotOn} ${username}` : NEKO_MOODS.idle))
  );
}

// src/tui/components/KeybindFooter.tsx
import React4, { useEffect as useEffect4, useState as useState3 } from "react";
import { Box as Box4, Text as Text4 } from "ink";
var SPINNER_FRAMES = ["\u280B", "\u2819", "\u2839", "\u2838", "\u283C", "\u2834", "\u2826", "\u2827", "\u2807", "\u280F"];
function MiniSpinner({ active }) {
  const [frame, setFrame] = useState3(0);
  useEffect4(() => {
    if (!active) return;
    const t = setInterval(() => setFrame((f) => (f + 1) % SPINNER_FRAMES.length), 80);
    return () => clearInterval(t);
  }, [active]);
  if (!active) return null;
  return /* @__PURE__ */ React4.createElement(Text4, { color: theme.sakura, bold: true }, SPINNER_FRAMES[frame], " ");
}
function KeybindFooter({ status, hints, layout, animations, onQuit, onHelp }) {
  const statusColor = status.type === "error" ? theme.crimson : status.type === "warning" ? theme.amber : status.type === "success" ? theme.mint : theme.cyan;
  const mood = status.loading ? NEKO_MOODS.loading : status.type === "error" ? NEKO_MOODS.error : status.type === "success" ? NEKO_MOODS.happy : NEKO_MOODS.idle;
  return /* @__PURE__ */ React4.createElement(Box4, { width: layout.contentWidth, flexDirection: "column", paddingX: 1 }, /* @__PURE__ */ React4.createElement(Box4, { justifyContent: "space-between" }, /* @__PURE__ */ React4.createElement(Text4, null, status.loading && animations ? /* @__PURE__ */ React4.createElement(MiniSpinner, { active: true }) : /* @__PURE__ */ React4.createElement(Text4, { color: statusColor, bold: true }, GLYPHS.brand, " "), /* @__PURE__ */ React4.createElement(Text4, { color: status.type === "error" ? theme.crimson : theme.sakura, bold: true }, mood, " "), /* @__PURE__ */ React4.createElement(Text4, { color: status.type === "error" ? theme.crimson : theme.ink }, truncate(status.message, Math.max(16, Math.floor(layout.contentWidth * 0.52))))), /* @__PURE__ */ React4.createElement(Box4, null, onHelp ? /* @__PURE__ */ React4.createElement(Box4, { marginRight: 1 }, /* @__PURE__ */ React4.createElement(PillButton, { label: "? Help", color: theme.violet, onClick: onHelp })) : null, onQuit ? /* @__PURE__ */ React4.createElement(PillButton, { label: "\u2715 Quit", color: theme.slate, onClick: onQuit }) : null)), /* @__PURE__ */ React4.createElement(Text4, { color: theme.silver, dimColor: true }, truncate(hints, layout.contentWidth - 2)));
}

// src/tui/components/CommandPalette.tsx
import React5, { useState as useState4 } from "react";
import { Box as Box5, Text as Text5, useInput as useInput2 } from "ink";
var PALETTE_COMMANDS = [
  { id: "home", label: "Go to Home Hub", hint: "Dashboard & Spotlight" },
  { id: "search", label: "Search Anime", hint: "Find anime by title" },
  { id: "trending", label: "Browse: Trending Now", hint: "Hot right now" },
  { id: "popular", label: "Browse: Popular This Season", hint: "Seasonal hits" },
  { id: "airing", label: "Browse: Currently Airing", hint: "Weekly releases" },
  { id: "top-rated", label: "Browse: Top Rated", hint: "All-time classics" },
  { id: "genre", label: "Browse: By Genre", hint: "Filter by tag" },
  { id: "season", label: "Browse: By Season & Year", hint: "Seasonal archive" },
  { id: "continue", label: "Continue Watching", hint: "Resume watch history" },
  { id: "mylist", label: "Open My List", hint: "Bookmarked anime" },
  { id: "downloads", label: "Downloads Queue", hint: "Active & finished jobs" },
  { id: "random", label: "Random Anime", hint: "Play a random show" },
  { id: "profile", label: "Profile & Cloud Sync", hint: "Account & sync history" },
  { id: "settings", label: "Settings", hint: "Player, AniSkip, Anime4K, Providers" },
  { id: "help", label: "Keybindings & Help", hint: "Shortcuts & CLI guide" },
  { id: "quit", label: "Quit NY-CLI", hint: "Exit cleanly" }
];
function CommandPalette({ width, onExecute, onClose }) {
  const [query, setQuery] = useState4("");
  const [selected, setSelected] = useState4(0);
  const matches = PALETTE_COMMANDS.filter((c) => {
    if (!query) return true;
    const q = query.toLowerCase();
    return c.label.toLowerCase().includes(q) || c.id.includes(q) || c.hint.toLowerCase().includes(q);
  });
  useInput2((input, key) => {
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
  return /* @__PURE__ */ React5.createElement(
    Box5,
    {
      width: boxWidth,
      flexDirection: "column",
      borderStyle: "double",
      borderColor: theme.sakura,
      paddingX: 1
    },
    /* @__PURE__ */ React5.createElement(Box5, { justifyContent: "space-between" }, /* @__PURE__ */ React5.createElement(Text5, { color: theme.sakura, bold: true }, GLYPHS.brand, " Command Palette"), /* @__PURE__ */ React5.createElement(Text5, { color: theme.slate }, "Esc to close")),
    /* @__PURE__ */ React5.createElement(Box5, { marginTop: 0 }, /* @__PURE__ */ React5.createElement(Text5, { color: theme.cyan, bold: true }, ": "), /* @__PURE__ */ React5.createElement(Text5, { color: theme.ink }, query), /* @__PURE__ */ React5.createElement(Text5, { color: theme.sakura }, "_")),
    /* @__PURE__ */ React5.createElement(Box5, { flexDirection: "column", marginTop: 1 }, visible.length === 0 ? /* @__PURE__ */ React5.createElement(Text5, { color: theme.slate }, "No matching commands") : visible.map((cmd, idx) => {
      const active = idx === selected;
      return /* @__PURE__ */ React5.createElement(Box5, { key: cmd.id, justifyContent: "space-between" }, /* @__PURE__ */ React5.createElement(Text5, { color: active ? theme.ink : theme.silver, bold: active }, /* @__PURE__ */ React5.createElement(Text5, { color: active ? theme.sakura : theme.slate }, active ? `${GLYPHS.cursor} ` : "  "), cmd.label), /* @__PURE__ */ React5.createElement(Text5, { color: theme.slate }, cmd.hint));
    }))
  );
}

// src/tui/components/HelpOverlay.tsx
import React6 from "react";
import { Box as Box6, Text as Text6, useInput as useInput3 } from "ink";
function HelpOverlay({ width, onClose }) {
  useInput3((input, key) => {
    if (key.escape || input === "?" || input === "b" || key.return) {
      onClose();
    }
  });
  return /* @__PURE__ */ React6.createElement(
    Box6,
    {
      width: Math.min(76, Math.max(40, width)),
      flexDirection: "column",
      borderStyle: "double",
      borderColor: theme.cyan,
      paddingX: 2,
      paddingY: 1
    },
    /* @__PURE__ */ React6.createElement(Box6, { justifyContent: "space-between" }, /* @__PURE__ */ React6.createElement(Text6, { color: theme.cyan, bold: true }, GLYPHS.brand, " NY-CLI Controls & Shortcuts"), /* @__PURE__ */ React6.createElement(PillButton, { label: "\u2715 Close", color: theme.sakura, onClick: onClose })),
    /* @__PURE__ */ React6.createElement(Text6, null, " "),
    /* @__PURE__ */ React6.createElement(Text6, { color: theme.sakura, bold: true }, "NAVIGATION & MOUSE"),
    /* @__PURE__ */ React6.createElement(Text6, { color: theme.silver }, "  Click / Tap     Select items, buttons, toggle SUB/DUB, open [\u2190 Back]"),
    /* @__PURE__ */ React6.createElement(Text6, { color: theme.silver }, "  Scroll Wheel    Move highlight up/down in any list or Settings"),
    /* @__PURE__ */ React6.createElement(Text6, { color: theme.silver }, "  Esc  or  b      Go back to previous screen"),
    /* @__PURE__ */ React6.createElement(Text6, { color: theme.silver }, "  /               Open Search or filter list"),
    /* @__PURE__ */ React6.createElement(Text6, { color: theme.silver }, "  q               Quit NY-CLI"),
    /* @__PURE__ */ React6.createElement(Text6, null, " "),
    /* @__PURE__ */ React6.createElement(Text6, { color: theme.sakura, bold: true }, "ANIME & EPISODES"),
    /* @__PURE__ */ React6.createElement(Text6, { color: theme.silver }, "  j/k  or  \u2191/\u2193    Move cursor (g/G top/bottom, PgUp/PgDn page)"),
    /* @__PURE__ */ React6.createElement(Text6, { color: theme.silver }, "  Tab             Switch focus between Synopsis and Episodes"),
    /* @__PURE__ */ React6.createElement(Text6, { color: theme.silver }, "  a               Toggle SUB / DUB inline"),
    /* @__PURE__ */ React6.createElement(Text6, { color: theme.silver }, "  m               Add / Remove from My List"),
    /* @__PURE__ */ React6.createElement(Text6, { color: theme.silver }, "  d  /  A         Download episode / Download all episodes"),
    /* @__PURE__ */ React6.createElement(Text6, { color: theme.silver }, "  n  /  p  /  s   Next page / Prev page / Cycle sort (Browse)"),
    /* @__PURE__ */ React6.createElement(Text6, null, " "),
    /* @__PURE__ */ React6.createElement(Text6, { color: theme.sakura, bold: true }, "CLI QUICK COMMANDS"),
    /* @__PURE__ */ React6.createElement(Text6, { color: theme.silver }, '  ny-cli search "frieren" --json     ny-cli watch "frieren" -e 1'),
    /* @__PURE__ */ React6.createElement(Text6, { color: theme.silver }, "  ny-cli browse trending --json      ny-cli doctor --json")
  );
}

// src/tui/components/SelectableList.tsx
import React7, { useEffect as useEffect5, useRef as useRef4, useState as useState5 } from "react";
import { Box as Box7, Text as Text7, useInput as useInput4, useStdout as useStdout3 } from "ink";
var CURSOR_FRAMES = [GLYPHS.cursor, "\u2726", GLYPHS.cursor, "\u2727"];
function SelectableList({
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
  filterPlaceholder = "Press / to filter\u2026",
  emptyText = "No items found.",
  footerLine,
  animations = true,
  onFilterFocusChange
}) {
  const { stdout } = useStdout3();
  const posterProto = usePixelPosterProtocol();
  const hasPixelPoster = Boolean(posterProto);
  const canDirectPaint = posterProto === "kitty" || posterProto === "iterm2";
  const [selectedIndex, setSelectedIndex] = useState5(0);
  const [filterQuery, setFilterQuery] = useState5("");
  const [isFiltering, setIsFiltering] = useState5(false);
  const pulseTick = useSharedAnimationPhase(animations && focused && !hasPixelPoster) % CURSOR_FRAMES.length;
  const rowRefs = useRef4([]);
  const containerRef = useRef4(null);
  const relSelectedRef = useRef4(0);
  useEffect5(() => {
    onFilterFocusChange?.(isFiltering && focused);
  }, [isFiltering, focused, onFilterFocusChange]);
  useEffect5(() => {
    return () => {
      onFilterFocusChange?.(false);
    };
  }, [onFilterFocusChange]);
  const filteredItems = enableFilter && filterQuery ? items.filter((item) => {
    const q = filterQuery.toLowerCase();
    const num = item.number !== void 0 ? String(item.number) : "";
    return num.startsWith(q) || item.label.toLowerCase().includes(q) || (item.badge || "").toLowerCase().includes(q);
  }) : items;
  useEffect5(() => {
    setSelectedIndex((prev) => {
      if (filteredItems.length === 0) return 0;
      return Math.min(prev, filteredItems.length - 1);
    });
  }, [filteredItems.length]);
  useEffect5(() => {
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
      if (ev.type === "scrollUp") {
        setSelectedIndex((i) => Math.max(0, i - 1));
        return;
      }
      if (ev.type === "scrollDown") {
        setSelectedIndex((i) => Math.min(Math.max(0, filteredItems.length - 1), i + 1));
        return;
      }
      if (ev.type === "press" && ev.button === "left") {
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
  useInput4(
    (input, key) => {
      if (!focused) return;
      if (isFiltering) {
        if (key.escape) {
          setIsFiltering(false);
          setFilterQuery("");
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
      if (enableFilter && input === "/") {
        setIsFiltering(true);
        return;
      }
      if (key.upArrow || input === "k") {
        setSelectedIndex((i) => Math.max(0, i - 1));
      } else if (key.downArrow || input === "j") {
        setSelectedIndex((i) => Math.min(Math.max(0, filteredItems.length - 1), i + 1));
      } else if (key.pageUp) {
        setSelectedIndex((i) => Math.max(0, i - Math.max(1, maxRows - 1)));
      } else if (key.pageDown) {
        setSelectedIndex((i) => Math.min(Math.max(0, filteredItems.length - 1), i + Math.max(1, maxRows - 1)));
      } else if (input === "g") {
        setSelectedIndex(0);
      } else if (input === "G") {
        setSelectedIndex(Math.max(0, filteredItems.length - 1));
      } else if (key.return) {
        const current = filteredItems[selectedIndex];
        if (current) onSelect(current, selectedIndex);
      } else if (key.escape || input === "b" || key.leftArrow) {
        if (filterQuery) setFilterQuery("");
        else onBack?.();
      } else if (onAction && ["d", "f", "a", "A", "m", "n", "p", "s", "r", "t", "w", " "].includes(input)) {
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
  useEffect5(() => {
    if (!animations || !focused || !canDirectPaint) return;
    const fg = theme.sakura ? `\x1B[1m${hexToFgSgr(theme.sakura)}` : "\x1B[1m";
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
  return /* @__PURE__ */ React7.createElement(Box7, { ref: containerRef, width }, /* @__PURE__ */ React7.createElement(
    GlowBox,
    {
      width,
      height,
      baseColor: accentColor || "#06B6D4",
      glowColor: "#F472B6",
      active: focused,
      animations,
      paddingX: 1,
      justifyContent: footerLine ? "space-between" : void 0
    },
    /* @__PURE__ */ React7.createElement(Box7, { flexDirection: "column" }, title ? /* @__PURE__ */ React7.createElement(Box7, { justifyContent: "space-between" }, /* @__PURE__ */ React7.createElement(Text7, { color: accentColor, bold: true }, title), /* @__PURE__ */ React7.createElement(Box7, null, filteredItems.length > 0 ? /* @__PURE__ */ React7.createElement(Text7, { color: theme.slate }, selectedIndex + 1, "/", filteredItems.length) : null, onBack ? /* @__PURE__ */ React7.createElement(Box7, { marginLeft: 1 }, /* @__PURE__ */ React7.createElement(PillButton, { label: "\u2190 Back", color: theme.silver, onClick: onBack, active: focused })) : null)) : null, subtitle ? /* @__PURE__ */ React7.createElement(Text7, { color: theme.silver, dimColor: true }, truncate(subtitle, innerWidth)) : null, enableFilter && (isFiltering || filterQuery) ? /* @__PURE__ */ React7.createElement(Box7, null, /* @__PURE__ */ React7.createElement(Text7, { color: theme.sakura }, "/ "), /* @__PURE__ */ React7.createElement(Text7, { color: theme.ink }, filterQuery || ""), isFiltering ? /* @__PURE__ */ React7.createElement(Text7, { color: theme.cyan }, "\u258A") : null, filterQuery ? /* @__PURE__ */ React7.createElement(Text7, { color: theme.slate }, " (", filteredItems.length, ")") : null) : enableFilter && items.length > 8 ? /* @__PURE__ */ React7.createElement(Text7, { color: theme.slate, dimColor: true }, filterPlaceholder) : null, /* @__PURE__ */ React7.createElement(Box7, { flexDirection: "column", marginTop: 0 }, visible.length === 0 ? /* @__PURE__ */ React7.createElement(Text7, { color: theme.slate }, emptyText) : visible.map((item, idx) => {
      const actualIdx = startIdx + idx;
      const isSelected = actualIdx === selectedIndex;
      const numPrefix = showNumbers ? `${String(idx + 1).padStart(2, "0")} ` : "";
      const iconPrefix = item.icon ? `${item.icon} ` : "";
      const rightStr = item.rightMeta || (item.badge ? ` ${item.badge}` : "");
      const labelBudget = Math.max(10, innerWidth - numPrefix.length - iconPrefix.length - rightStr.length - 3);
      const labelText = truncate(item.label, labelBudget);
      return /* @__PURE__ */ React7.createElement(
        Box7,
        {
          key: item.id || item.value || actualIdx,
          ref: (el) => {
            rowRefs.current[idx] = el;
          },
          justifyContent: "space-between"
        },
        /* @__PURE__ */ React7.createElement(Text7, null, /* @__PURE__ */ React7.createElement(Text7, { color: isSelected ? theme.sakura : theme.slate, bold: isSelected }, isSelected ? `${activeCursor} ` : "  "), showNumbers ? /* @__PURE__ */ React7.createElement(Text7, { color: isSelected ? theme.cyan : theme.slate }, numPrefix) : null, item.icon ? /* @__PURE__ */ React7.createElement(Text7, { color: isSelected ? theme.yellow : theme.violet }, iconPrefix) : null, /* @__PURE__ */ React7.createElement(Text7, { color: isSelected ? theme.ink : theme.silver, bold: isSelected }, labelText)),
        item.rightMeta ? /* @__PURE__ */ React7.createElement(Text7, { color: theme.mint, bold: isSelected }, item.rightMeta) : item.badge ? /* @__PURE__ */ React7.createElement(Text7, { color: isSelected ? theme.yellow : theme.slate }, item.badge) : null
      );
    }))),
    footerLine ? /* @__PURE__ */ React7.createElement(Text7, { color: theme.slate, dimColor: true }, truncate(footerLine, innerWidth)) : null
  ));
}

// src/tui/screens/HomeHubScreen.tsx
import React10, { useEffect as useEffect7, useState as useState7 } from "react";
import { Box as Box10, Text as Text10, useInput as useInput5 } from "ink";

// src/tui/components/InspectorPane.tsx
import React9 from "react";
import { Box as Box9, Text as Text9 } from "ink";

// src/tui/components/AnimeArtwork.tsx
import fs10 from "node:fs";
import { createRequire } from "node:module";
import React8, { useContext, useEffect as useEffect6, useState as useState6 } from "react";
import { Box as Box8, Text as Text8 } from "ink";
import Picture, { TerminalInfoContext } from "ink-picture";
var IMAGE_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36",
  Accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8,*/*;q=0.5",
  Referer: "https://anilist.co/"
};
var sharpLoader = null;
function getSharp() {
  if (sharpLoader !== null) return sharpLoader || null;
  try {
    const req = createRequire(import.meta.url);
    try {
      sharpLoader = req("sharp");
    } catch {
      const picEntry = req.resolve("ink-picture");
      sharpLoader = createRequire(picEntry)("sharp");
    }
  } catch {
    sharpLoader = false;
  }
  return sharpLoader || null;
}
function isValidImageBuffer(buf) {
  if (!buf || buf.length < 16) return false;
  if (buf[0] === 255 && buf[1] === 216 && buf[2] === 255) return true;
  if (buf[0] === 137 && buf[1] === 80 && buf[2] === 78 && buf[3] === 71) return true;
  if (buf[0] === 71 && buf[1] === 73 && buf[2] === 70 && buf[3] === 56) return true;
  if (buf[0] === 82 && buf[1] === 73 && buf[2] === 70 && buf[3] === 70 && buf[8] === 87 && buf[9] === 69 && buf[10] === 66 && buf[11] === 80) {
    return true;
  }
  return false;
}
async function fetchImageBuffer(url) {
  const candidates = [url, `${API_BASE}/api/image?url=${encodeURIComponent(url)}`];
  for (const target of candidates) {
    try {
      const res = await fetch(target, {
        headers: target === url ? IMAGE_HEADERS : void 0,
        signal: AbortSignal.timeout(7e3)
      });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (isValidImageBuffer(buf)) return buf;
    } catch {
    }
  }
  return null;
}
var ASCII_RAMP = " .:-=+*#%@";
async function renderPosterLines(filePath, maxCols, maxRows) {
  const sharp = getSharp();
  if (!sharp) return null;
  try {
    const img = sharp(filePath, { failOn: "none" });
    const targetW = Math.max(8, maxCols);
    const targetH = Math.max(6, maxRows * 2);
    const { data, info } = await img.resize(targetW, targetH, {
      fit: "cover",
      position: "attention",
      kernel: "lanczos3"
    }).sharpen({ sigma: 0.9, m1: 1, m2: 1.8 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const lines = [];
    for (let y = 0; y < info.height - 1; y += 2) {
      let line = "";
      for (let x = 0; x < info.width; x++) {
        const topIdx = (y * info.width + x) * 4;
        const botIdx = ((y + 1) * info.width + x) * 4;
        const tr = data[topIdx];
        const tg = data[topIdx + 1];
        const tb = data[topIdx + 2];
        const ta = data[topIdx + 3];
        const br = data[botIdx];
        const bg = data[botIdx + 1];
        const bb = data[botIdx + 2];
        const ba = data[botIdx + 3];
        if (NO_COLOR_MODE) {
          const lum = (tr * 0.299 + tg * 0.587 + tb * 0.114 + br * 0.299 + bg * 0.587 + bb * 0.114) / 2;
          const idx = Math.min(ASCII_RAMP.length - 1, Math.floor(lum / 255 * ASCII_RAMP.length));
          line += ta < 40 && ba < 40 ? " " : ASCII_RAMP[idx];
          continue;
        }
        if (ta < 40 && ba < 40) {
          line += " ";
        } else if (ta < 40) {
          line += `\x1B[38;2;${br};${bg};${bb}m\u2584\x1B[0m`;
        } else if (ba < 40) {
          line += `\x1B[38;2;${tr};${tg};${tb}m\u2580\x1B[0m`;
        } else {
          line += `\x1B[48;2;${tr};${tg};${tb}m\x1B[38;2;${br};${bg};${bb}m\u2584\x1B[0m`;
        }
      }
      lines.push(line);
    }
    return lines;
  } catch {
    return null;
  }
}
var ArtworkErrorBoundary = class extends React8.Component {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidUpdate(prevProps) {
    if (prevProps.children !== this.props.children && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
};
function getHardwareProtocol(caps) {
  if (NO_COLOR_MODE || !caps) return null;
  if (process.env.KONSOLE_VERSION && caps.supportsKittyGraphics) return "kitty";
  if (caps.supportsKittyGraphics) return "kitty";
  if (caps.supportsITerm2Graphics) return "iterm2";
  if (caps.supportsSixelGraphics) return "sixel";
  return null;
}
function AnimeArtwork({ title, imageUrl, width = 24, height = 11 }) {
  const [imgPath, setImgPath] = useState6(null);
  const [posterLines, setPosterLines] = useState6(null);
  const [loading, setLoading] = useState6(false);
  const [failed, setFailed] = useState6(false);
  const [, setRedrawTick] = useState6(0);
  const terminalInfo = useContext(TerminalInfoContext);
  const hwProtocol = getHardwareProtocol(terminalInfo?.capabilities);
  const innerW = Math.max(4, width - 2);
  const innerH = Math.max(3, height - 2);
  useEffect6(() => {
    if (!hwProtocol || !imgPath) return;
    const unreg = registerPixelPoster(true, hwProtocol);
    const onRedraw = () => setRedrawTick((n) => (n + 1) % 1e4);
    artworkRedrawBus.on("redraw", onRedraw);
    return () => {
      unreg();
      artworkRedrawBus.off("redraw", onRedraw);
    };
  }, [hwProtocol, imgPath]);
  useEffect6(() => {
    let active = true;
    async function loadFromUrl(url) {
      const cached = getArtworkCachePath(url);
      let buf = null;
      if (fs10.existsSync(cached)) {
        try {
          const existing = fs10.readFileSync(cached);
          if (isValidImageBuffer(existing)) buf = existing;
          else fs10.unlinkSync(cached);
        } catch {
        }
      }
      if (!buf) {
        buf = await fetchImageBuffer(url);
        if (!buf) return false;
        try {
          fs10.writeFileSync(cached, buf);
        } catch {
        }
      }
      if (active) {
        setImgPath(cached);
        setFailed(false);
        setLoading(false);
      }
      return true;
    }
    async function run() {
      setLoading(true);
      setFailed(false);
      setImgPath(null);
      setPosterLines(null);
      if (imageUrl) {
        const ok = await loadFromUrl(imageUrl);
        if (ok || !active) return;
      }
      if (!title) {
        if (active) {
          setLoading(false);
          setFailed(true);
        }
        return;
      }
      const resolved = await getAnimeImageUrl(title).catch(() => null);
      if (!active) return;
      if (resolved) {
        const ok = await loadFromUrl(resolved);
        if (ok || !active) return;
      }
      if (active) {
        setLoading(false);
        setFailed(true);
      }
    }
    const timer = setTimeout(() => {
      void run();
    }, imageUrl ? 0 : 120);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [title, imageUrl]);
  useEffect6(() => {
    if (!imgPath || hwProtocol) {
      setPosterLines(null);
      return;
    }
    let active = true;
    renderPosterLines(imgPath, innerW, innerH).then((lines) => {
      if (active) setPosterLines(lines);
    });
    return () => {
      active = false;
    };
  }, [imgPath, hwProtocol, innerW, innerH]);
  if (!title && !imageUrl && !imgPath) {
    return /* @__PURE__ */ React8.createElement(Box8, { width, height, flexShrink: 0, borderStyle: "round", borderColor: theme.slate, justifyContent: "center", alignItems: "center" }, /* @__PURE__ */ React8.createElement(Text8, { color: theme.slate }, GLYPHS.hollow, " No Art"));
  }
  if (loading && !imgPath) {
    return /* @__PURE__ */ React8.createElement(Box8, { width, height, flexShrink: 0, borderStyle: "round", borderColor: theme.violet, justifyContent: "center", alignItems: "center" }, /* @__PURE__ */ React8.createElement(Text8, { color: theme.silver }, "Loading art\u2026"));
  }
  if (failed || !imgPath) {
    return /* @__PURE__ */ React8.createElement(Box8, { width, height, flexShrink: 0, borderStyle: "round", borderColor: theme.slate, justifyContent: "center", alignItems: "center" }, /* @__PURE__ */ React8.createElement(Text8, { color: theme.slate }, "No Preview"));
  }
  if (hwProtocol) {
    return /* @__PURE__ */ React8.createElement(Box8, { width, height, flexShrink: 0, borderStyle: "round", borderColor: theme.violet }, /* @__PURE__ */ React8.createElement(Box8, { width: innerW, height: innerH, overflow: "hidden" }, /* @__PURE__ */ React8.createElement(
      ArtworkErrorBoundary,
      {
        fallback: /* @__PURE__ */ React8.createElement(Box8, { width: innerW, height: innerH, flexDirection: "column", alignItems: "center", justifyContent: "center" }, (posterLines || []).map((line, idx) => /* @__PURE__ */ React8.createElement(Text8, { key: idx }, line)))
      },
      /* @__PURE__ */ React8.createElement(
        Picture,
        {
          key: `${imgPath}:${hwProtocol}:${innerW}x${innerH}`,
          protocol: hwProtocol,
          src: imgPath,
          height: innerH,
          alt: " "
        }
      )
    )));
  }
  if (posterLines && posterLines.length > 0) {
    return /* @__PURE__ */ React8.createElement(Box8, { width, height, flexShrink: 0, borderStyle: "round", borderColor: theme.violet, flexDirection: "column", alignItems: "center", justifyContent: "center" }, posterLines.map((line, idx) => /* @__PURE__ */ React8.createElement(Text8, { key: idx }, line)));
  }
  return /* @__PURE__ */ React8.createElement(Box8, { width, height, flexShrink: 0, borderStyle: "round", borderColor: theme.violet, justifyContent: "center", alignItems: "center" }, /* @__PURE__ */ React8.createElement(Text8, { color: theme.silver }, "Loading art\u2026"));
}

// src/tui/components/InspectorPane.tsx
function InspectorPane({
  item,
  layout,
  inMyList,
  historyBadge,
  maxHeight,
  animations = true,
  spotlightControls,
  onWatchItem,
  onToggleSave
}) {
  const width = layout.rightPaneWidth;
  const innerWidth = Math.max(20, width - 4);
  if (!item || !item.id) {
    return /* @__PURE__ */ React9.createElement(
      GlowBox,
      {
        width,
        baseColor: "#8B5CF6",
        glowColor: "#F472B6",
        animations,
        paddingX: 1,
        paddingY: 1,
        alignItems: "center"
      },
      /* @__PURE__ */ React9.createElement(
        NekoLoader,
        {
          text: spotlightControls?.loading ? "Summoning spotlight feed\u2026" : "Nyaa~ Pick or search an anime!",
          animations
        }
      ),
      /* @__PURE__ */ React9.createElement(Box9, { marginTop: 1 }, /* @__PURE__ */ React9.createElement(Text9, { color: theme.slate, dimColor: true }, NEKO_MOODS.happy, " Ready when you are")),
      spotlightControls?.onOpenSearch ? /* @__PURE__ */ React9.createElement(Box9, { marginTop: 1 }, /* @__PURE__ */ React9.createElement(PillButton, { label: "Search Anime", color: theme.sakura, onClick: spotlightControls.onOpenSearch })) : null
    );
  }
  const meta = item.meta;
  const score = renderScore(meta?.averageScore);
  const subCount = typeof meta?.episodes === "object" ? Array.isArray(meta.episodes.sub) ? meta.episodes.sub.length : meta.episodes.sub : void 0;
  const dubCount = typeof meta?.episodes === "object" ? Array.isArray(meta.episodes.dub) ? meta.episodes.dub.length : meta.episodes.dub : void 0;
  const facts = [
    meta?.format,
    meta?.year ? String(meta.year) : void 0,
    meta?.status,
    subCount !== void 0 ? `SUB ${subCount}` : void 0,
    dubCount ? `DUB ${dubCount}` : void 0
  ].filter(Boolean);
  const budget = maxHeight ?? layout.paneHeight;
  const showArt = layout.rows >= 20 && budget >= 12;
  const showFullDetails = budget >= 16;
  const fixedRowsUsed = 2 + // card border
  1 + // header
  1 + // title
  1 + // facts or score
  (showFullDetails ? (meta?.averageScore !== void 0 ? 1 : 0) + (meta?.genres?.length ? 1 : 0) + (historyBadge ? 1 : 0) : 0) + 1;
  const artHeight = showArt ? Math.min(layout.artworkHeight, Math.max(5, budget - fixedRowsUsed)) : 0;
  const synopsisBudget = showFullDetails ? Math.max(0, Math.min(layout.mode === "wide" ? 3 : 2, budget - fixedRowsUsed - artHeight)) : 0;
  const synopsisLines = synopsisBudget > 0 && (meta?.synopsis || meta?.description) ? wrapText(meta.synopsis || meta.description || "", innerWidth).slice(0, synopsisBudget) : [];
  const watchHandler = spotlightControls?.onWatch || onWatchItem;
  const saveHandler = spotlightControls?.onToggleSave || onToggleSave;
  return /* @__PURE__ */ React9.createElement(
    GlowBox,
    {
      width,
      baseColor: "#EC4899",
      glowColor: "#8B5CF6",
      animations,
      paddingX: 1
    },
    /* @__PURE__ */ React9.createElement(Box9, { justifyContent: "space-between" }, /* @__PURE__ */ React9.createElement(Text9, { color: theme.sakura, bold: true }, spotlightControls ? `${GLYPHS.starFull} SPOTLIGHT (${spotlightControls.index + 1}/${spotlightControls.total})` : `${GLYPHS.brand} ANIME CARD`), /* @__PURE__ */ React9.createElement(Text9, { color: inMyList ? theme.amber : theme.slate }, inMyList ? `${GLYPHS.starFull} Saved` : `${GLYPHS.starEmpty}`)),
    showArt ? /* @__PURE__ */ React9.createElement(Box9, { justifyContent: "center", marginTop: 0 }, /* @__PURE__ */ React9.createElement(
      AnimeArtwork,
      {
        title: item.label,
        imageUrl: item.imageUrl,
        width: Math.min(innerWidth, layout.artworkWidth),
        height: artHeight
      }
    )) : null,
    /* @__PURE__ */ React9.createElement(Box9, { marginTop: 0, flexDirection: "column" }, /* @__PURE__ */ React9.createElement(Text9, { color: theme.ink, bold: true }, truncate(item.label, innerWidth)), showFullDetails ? /* @__PURE__ */ React9.createElement(React9.Fragment, null, facts.length > 0 ? /* @__PURE__ */ React9.createElement(Text9, { color: theme.cyan }, truncate(facts.join(" \xB7 "), innerWidth)) : item.badge ? /* @__PURE__ */ React9.createElement(Text9, { color: theme.cyan }, truncate(item.badge, innerWidth)) : null, meta?.averageScore !== void 0 ? /* @__PURE__ */ React9.createElement(Text9, null, /* @__PURE__ */ React9.createElement(Text9, { color: theme.yellow }, score.glyphs, " "), /* @__PURE__ */ React9.createElement(Text9, { color: theme.violet }, score.bar, " "), /* @__PURE__ */ React9.createElement(Text9, { color: theme.ink, bold: true }, score.text)) : null, meta?.genres?.length ? /* @__PURE__ */ React9.createElement(Text9, { color: theme.silver }, truncate(meta.genres.slice(0, 4).join(" \u2022 "), innerWidth)) : null, historyBadge ? /* @__PURE__ */ React9.createElement(Text9, { color: theme.mint, bold: true }, GLYPHS.play, " ", truncate(historyBadge, innerWidth - 2)) : null) : /* @__PURE__ */ React9.createElement(Text9, { color: theme.cyan }, truncate([facts[0], facts[1], meta?.averageScore !== void 0 ? `\u2605 ${meta.averageScore}%` : item.badge].filter(Boolean).join(" \xB7 "), innerWidth)), synopsisLines.length > 0 ? /* @__PURE__ */ React9.createElement(Box9, { flexDirection: "column", marginTop: 0 }, synopsisLines.map((line, i) => /* @__PURE__ */ React9.createElement(Text9, { key: i, color: theme.silver, dimColor: true }, line))) : null),
    /* @__PURE__ */ React9.createElement(Box9, { marginTop: 0, justifyContent: "space-between" }, /* @__PURE__ */ React9.createElement(Box9, null, watchHandler ? /* @__PURE__ */ React9.createElement(Box9, { marginRight: 1 }, /* @__PURE__ */ React9.createElement(PillButton, { label: `${GLYPHS.play} Watch`, color: theme.mint, onClick: () => watchHandler(item) })) : null, saveHandler ? /* @__PURE__ */ React9.createElement(Box9, { marginRight: 1 }, /* @__PURE__ */ React9.createElement(
      PillButton,
      {
        label: inMyList ? `${GLYPHS.starFull} Saved` : `${GLYPHS.starEmpty} Save`,
        color: theme.amber,
        onClick: () => saveHandler(item)
      }
    )) : null), spotlightControls?.onNext && spotlightControls.total > 1 ? /* @__PURE__ */ React9.createElement(PillButton, { label: "\u21BB Next", color: theme.cyan, onClick: spotlightControls.onNext }) : null)
  );
}

// src/tui/screens/HomeHubScreen.tsx
function HomeHubScreen({
  layout,
  history,
  trending,
  loadingFeed,
  showInspectorDrawer,
  isFocused,
  settings,
  loggedIn,
  activeDownloads,
  isInMyListFn,
  onSelectAnime,
  onResumeHistory,
  onQuickAction,
  onToggleMyListItem
}) {
  const [spotlightIndex, setSpotlightIndex] = useState7(0);
  const menuItems = [
    ...loggedIn ? [{ value: "nav:profile", label: "Profile & Cloud Sync", icon: "\u263E" }] : [],
    ...history.length > 0 ? [{ value: "nav:continue", label: "Continue Watching", icon: "\u25B6", badge: `${history.length}` }] : [],
    { value: "nav:search", label: "Search Anime", icon: "\u2315", badge: "/" },
    { value: "nav:browse", label: "Browse & Discover", icon: "\u2756" },
    { value: "nav:mylist", label: "My List", icon: "\u2605" },
    { value: "nav:downloads", label: "Downloads", icon: "\u2B07", badge: activeDownloads > 0 ? `${activeDownloads} active` : void 0 },
    { value: "nav:random", label: "Random Anime", icon: "\u2726" },
    { value: "nav:settings", label: "Settings", icon: "\u2699" },
    ...!loggedIn ? [{ value: "nav:profile", label: "Login / Cloud Sync", icon: "\u263E" }] : [],
    { value: "nav:help", label: "Controls & Help", icon: "?" },
    { value: "nav:quit", label: "Exit", icon: "\u2715" }
  ];
  const trendingItems = trending.slice(0, 10).map((a) => {
    const title = getAnimeDisplayTitle(a);
    return {
      id: a.id,
      label: title,
      badge: a.averageScore ? `\u2605 ${a.averageScore}%` : a.format || void 0,
      imageUrl: a.poster || a.artwork,
      meta: a
    };
  });
  useEffect7(() => {
    if (!settings.animations || trendingItems.length <= 1) return;
    const t = setInterval(() => {
      setSpotlightIndex((i) => (i + 1) % trendingItems.length);
    }, 6e3);
    return () => clearInterval(t);
  }, [settings.animations, trendingItems.length]);
  const spotlightItem = trendingItems.length > 0 ? trendingItems[spotlightIndex % trendingItems.length] : void 0;
  const latest = history[0];
  const latestProg = latest ? getWatchProgress(latest.id, latest.episode) : null;
  const latestWatchTime = latestProg?.watchTime || latest?.watchTime || 0;
  const latestDuration = latestProg?.duration || latest?.duration || 0;
  const latestPct = getWatchPercentage(latestWatchTime, latestDuration);
  const latestTimeLabel = latestWatchTime > 2 ? latestDuration > 0 ? `${formatTimestamp(latestWatchTime)} / ${formatTimestamp(latestDuration)}` : formatTimestamp(latestWatchTime) : "";
  useInput5(
    (input) => {
      if (!isFocused) return;
      if (input === "r" && latest) {
        onResumeHistory(latest);
      } else if (input === "x") {
        onQuickAction("random");
      } else if (input === "s" || input === "/") {
        onQuickAction("search");
      } else if (input === " " && trendingItems.length > 1) {
        setSpotlightIndex((i) => (i + 1) % trendingItems.length);
      } else if (input === "w" && spotlightItem) {
        onSelectAnime(spotlightItem);
      } else if (input === "m" && spotlightItem) {
        onToggleMyListItem(spotlightItem);
      }
    },
    { isActive: isFocused }
  );
  const leftWidth = layout.showInspector ? layout.leftPaneWidth : layout.contentWidth;
  const compactResume = layout.paneHeight < 18;
  const resumeRows = latest ? compactResume ? 1 : latestPct > 0 ? 4 : 3 : 0;
  const bodyBudget = Math.max(8, layout.paneHeight - resumeRows);
  const listMaxRows = Math.max(5, Math.min(menuItems.length, bodyBudget - 3));
  if (layout.mode === "compact" && showInspectorDrawer && spotlightItem) {
    return /* @__PURE__ */ React10.createElement(Box10, { width: layout.contentWidth }, /* @__PURE__ */ React10.createElement(
      InspectorPane,
      {
        item: spotlightItem,
        layout,
        inMyList: Boolean(spotlightItem.id && isInMyListFn(spotlightItem.id)),
        animations: settings.animations,
        spotlightControls: {
          index: spotlightIndex % Math.max(1, trendingItems.length),
          total: trendingItems.length,
          loading: loadingFeed,
          onNext: () => setSpotlightIndex((i) => (i + 1) % Math.max(1, trendingItems.length)),
          onWatch: onSelectAnime,
          onToggleSave: onToggleMyListItem,
          onOpenSearch: () => onQuickAction("search")
        }
      }
    ));
  }
  return /* @__PURE__ */ React10.createElement(Box10, { width: layout.contentWidth, flexDirection: "column" }, latest ? compactResume ? /* @__PURE__ */ React10.createElement(ClickBox, { onClick: () => onResumeHistory(latest), active: isFocused, justifyContent: "space-between", width: layout.contentWidth }, /* @__PURE__ */ React10.createElement(Text10, null, /* @__PURE__ */ React10.createElement(Text10, { color: theme.mint, bold: true }, GLYPHS.play, " CONTINUE "), /* @__PURE__ */ React10.createElement(Text10, { color: theme.ink, bold: true }, truncate(latest.title, Math.max(12, layout.contentWidth - 36))), /* @__PURE__ */ React10.createElement(Text10, { color: theme.cyan }, " \xB7 Ep ", latest.episode, latestPct > 0 ? ` (${latestPct}%)` : "")), /* @__PURE__ */ React10.createElement(Text10, { color: theme.amber, bold: true }, "[\u25B6 Resume]")) : /* @__PURE__ */ React10.createElement(ClickBox, { onClick: () => onResumeHistory(latest), active: isFocused }, /* @__PURE__ */ React10.createElement(
    GlowBox,
    {
      width: layout.contentWidth,
      baseColor: "#22C55E",
      glowColor: "#06B6D4",
      animations: settings.animations,
      paddingX: 1,
      marginBottom: 0
    },
    /* @__PURE__ */ React10.createElement(Box10, { justifyContent: "space-between" }, /* @__PURE__ */ React10.createElement(Text10, null, /* @__PURE__ */ React10.createElement(Text10, { color: theme.mint, bold: true }, GLYPHS.play, " CONTINUE  "), /* @__PURE__ */ React10.createElement(Text10, { color: theme.ink, bold: true }, truncate(latest.title, Math.max(16, layout.contentWidth - 46))), /* @__PURE__ */ React10.createElement(Text10, { color: theme.cyan }, " \xB7 Ep ", latest.episode, " (", latest.category.toUpperCase(), ")")), /* @__PURE__ */ React10.createElement(Text10, { color: theme.amber, bold: true }, "[\u25B6 Resume]")),
    latestPct > 0 ? /* @__PURE__ */ React10.createElement(Text10, null, /* @__PURE__ */ React10.createElement(Text10, { color: theme.sakura }, "\u2588".repeat(Math.round(latestPct / 5)) + "\u2591".repeat(20 - Math.round(latestPct / 5))), /* @__PURE__ */ React10.createElement(Text10, { color: theme.silver }, " ", latestPct, "%", latestTimeLabel ? ` \xB7 ${latestTimeLabel}` : "", latestPct >= 90 ? " \xB7 Ready for next" : "")) : latestTimeLabel ? /* @__PURE__ */ React10.createElement(Text10, { color: theme.silver }, "Saved at ", latestTimeLabel) : null
  )) : null, /* @__PURE__ */ React10.createElement(Box10, { width: layout.contentWidth, flexDirection: "row", alignItems: "flex-start" }, /* @__PURE__ */ React10.createElement(Box10, { width: leftWidth, marginRight: layout.showInspector ? 2 : 0, flexDirection: "column" }, /* @__PURE__ */ React10.createElement(
    SelectableList,
    {
      items: menuItems,
      onSelect: (item) => {
        if (item.value?.startsWith("nav:")) {
          onQuickAction(item.value.slice(4));
        }
      },
      title: `${GLYPHS.brand} Anime Menu`,
      accentColor: theme.cyan,
      width: leftWidth,
      maxRows: listMaxRows,
      focused: isFocused,
      enableFilter: false,
      animations: settings.animations
    }
  )), layout.showInspector ? /* @__PURE__ */ React10.createElement(
    InspectorPane,
    {
      item: spotlightItem,
      layout,
      maxHeight: bodyBudget,
      inMyList: Boolean(spotlightItem?.id && isInMyListFn(spotlightItem.id)),
      animations: settings.animations,
      spotlightControls: {
        index: spotlightIndex % Math.max(1, trendingItems.length),
        total: trendingItems.length,
        loading: loadingFeed,
        onNext: () => setSpotlightIndex((i) => (i + 1) % Math.max(1, trendingItems.length)),
        onWatch: onSelectAnime,
        onToggleSave: onToggleMyListItem,
        onOpenSearch: () => onQuickAction("search")
      }
    }
  ) : null));
}

// src/tui/screens/SearchScreen.tsx
import React11, { useEffect as useEffect8, useState as useState8 } from "react";
import { Box as Box11, Text as Text11, useInput as useInput6 } from "ink";
import TextInput from "ink-text-input";
function SearchScreen({
  layout,
  initialQuery,
  results,
  searching,
  searchError,
  isFocused,
  showInspectorDrawer,
  isInMyListFn,
  onSearch,
  onSelectAnime,
  onToggleMyListItem,
  onBack,
  onInputFocusChange
}) {
  const [query, setQuery] = useState8(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState8(initialQuery);
  const [hasSearched, setHasSearched] = useState8(Boolean(initialQuery));
  const [inputFocused, setInputFocused] = useState8(results.length === 0 && !initialQuery);
  const [highlighted, setHighlighted] = useState8(results[0]);
  useEffect8(() => {
    onInputFocusChange?.(inputFocused && isFocused);
  }, [inputFocused, isFocused, onInputFocusChange]);
  useEffect8(() => {
    return () => {
      onInputFocusChange?.(false);
    };
  }, [onInputFocusChange]);
  useEffect8(() => {
    if (results.length > 0) {
      setHighlighted(results[0]);
    }
  }, [results]);
  const submitQuery = (val) => {
    const trimmed = val.replace(/[\r\n]+/g, "").trim();
    if (!trimmed) return;
    setSubmittedQuery(trimmed);
    setHasSearched(true);
    setInputFocused(false);
    onSearch(trimmed);
  };
  useInput6(
    (input, key) => {
      if (!isFocused) return;
      if (key.escape) {
        onBack();
        return;
      }
      if (inputFocused) {
        if (key.downArrow && results.length > 0) {
          setInputFocused(false);
        }
        return;
      }
      if (input === "/" || input === "s") {
        setInputFocused(true);
      } else if (input === "b" || key.leftArrow) {
        onBack();
      }
    },
    { isActive: isFocused }
  );
  const leftWidth = layout.showInspector ? layout.leftPaneWidth : layout.contentWidth;
  if (layout.mode === "compact" && showInspectorDrawer && highlighted) {
    return /* @__PURE__ */ React11.createElement(Box11, { width: layout.contentWidth }, /* @__PURE__ */ React11.createElement(
      InspectorPane,
      {
        item: highlighted,
        layout,
        inMyList: Boolean(highlighted.id && isInMyListFn(highlighted.id)),
        onWatchItem: onSelectAnime,
        onToggleSave: onToggleMyListItem
      }
    ));
  }
  return /* @__PURE__ */ React11.createElement(Box11, { width: layout.contentWidth, flexDirection: "row", alignItems: "flex-start" }, /* @__PURE__ */ React11.createElement(Box11, { width: leftWidth, flexDirection: "column", marginRight: layout.showInspector ? 2 : 0 }, /* @__PURE__ */ React11.createElement(ClickBox, { onClick: () => setInputFocused(true), active: isFocused }, /* @__PURE__ */ React11.createElement(
    GlowBox,
    {
      width: leftWidth,
      baseColor: inputFocused ? "#F472B6" : "#8B5CF6",
      glowColor: "#06B6D4",
      active: inputFocused && isFocused,
      animations: true,
      paddingX: 1
    },
    /* @__PURE__ */ React11.createElement(Box11, { justifyContent: "space-between" }, /* @__PURE__ */ React11.createElement(Box11, null, /* @__PURE__ */ React11.createElement(Text11, { color: theme.sakura, bold: true }, GLYPHS.brand, " Search: "), inputFocused && isFocused ? /* @__PURE__ */ React11.createElement(
      TextInput,
      {
        value: query,
        onChange: (v) => setQuery(v.replace(/[\r\n]/g, "")),
        onSubmit: submitQuery,
        placeholder: "Title + Enter\u2026"
      }
    ) : /* @__PURE__ */ React11.createElement(Text11, { color: query ? theme.ink : theme.slate }, query || "Click or / to search\u2026")), /* @__PURE__ */ React11.createElement(Box11, null, /* @__PURE__ */ React11.createElement(Box11, { marginRight: 1 }, /* @__PURE__ */ React11.createElement(PillButton, { label: "Go", color: theme.mint, onClick: () => submitQuery(query), active: isFocused })), /* @__PURE__ */ React11.createElement(PillButton, { label: "\u2190 Back", color: theme.silver, onClick: onBack, active: isFocused })))
  )), searching ? /* @__PURE__ */ React11.createElement(GlowBox, { width: leftWidth, baseColor: "#06B6D4", glowColor: "#F472B6", paddingX: 1, paddingY: 1 }, /* @__PURE__ */ React11.createElement(NekoLoader, { text: `Searching for "${submittedQuery || query}"\u2026`, animations: true })) : searchError ? /* @__PURE__ */ React11.createElement(GlowBox, { width: leftWidth, baseColor: "#EF4444", glowColor: "#F59E0B", paddingX: 1 }, /* @__PURE__ */ React11.createElement(Text11, { color: theme.crimson, bold: true }, GLYPHS.cross, " ", searchError), /* @__PURE__ */ React11.createElement(Text11, { color: theme.silver }, "Tip: Check your connection or try another title.")) : /* @__PURE__ */ React11.createElement(
    SelectableList,
    {
      items: results,
      onSelect: onSelectAnime,
      onHighlight: (item) => setHighlighted(item),
      onAction: (act, item) => {
        if (act === "m") onToggleMyListItem(item);
      },
      title: `Search Results${results.length ? ` (${results.length})` : ""}`,
      subtitle: results.length > 0 ? "Click or Enter: episodes \xB7 m: save \xB7 /: new search" : void 0,
      accentColor: theme.violet,
      width: leftWidth,
      maxRows: Math.max(5, Math.min(14, layout.listRows - 2)),
      focused: isFocused && !inputFocused,
      enableFilter: false,
      emptyText: hasSearched ? `No anime found for "${submittedQuery}". Try another title.` : "Type an anime title above and press Enter."
    }
  )), layout.showInspector ? /* @__PURE__ */ React11.createElement(
    InspectorPane,
    {
      item: highlighted,
      layout,
      inMyList: Boolean(highlighted?.id && isInMyListFn(highlighted.id)),
      onWatchItem: onSelectAnime,
      onToggleSave: onToggleMyListItem,
      spotlightControls: highlighted ? void 0 : { index: 0, total: 0, loading: searching }
    }
  ) : null);
}

// src/tui/screens/BrowseScreen.tsx
import React12, { useState as useState9 } from "react";
import { Box as Box12 } from "ink";
var BROWSE_CATEGORIES = [
  { value: "trending", label: "Trending Now", icon: GLYPHS.bolt, badge: "Hot" },
  { value: "popular-season", label: "Popular This Season", icon: GLYPHS.starFull, badge: "Season" },
  { value: "top-rated", label: "Top Rated", icon: GLYPHS.starFull, badge: "Classics" },
  { value: "airing", label: "Currently Airing", icon: GLYPHS.play, badge: "Weekly" },
  { value: "upcoming", label: "Upcoming", icon: GLYPHS.hollow, badge: "Soon" },
  { value: "movies", label: "Anime Movies", icon: GLYPHS.bullet, badge: "Film" },
  { value: "genre", label: "By Genre", icon: GLYPHS.bullet, badge: "Tags" },
  { value: "season", label: "By Season & Year", icon: GLYPHS.bullet, badge: "Archive" },
  { value: "surprise", label: "Surprise Me", icon: GLYPHS.brand, badge: "Lucky" }
];
var SEASON_OPTIONS = [
  { value: "SPRING-2026", label: "Spring 2026 (Current)", icon: GLYPHS.starFull },
  { value: "WINTER-2026", label: "Winter 2026", icon: GLYPHS.bullet },
  { value: "FALL-2025", label: "Fall 2025", icon: GLYPHS.bullet },
  { value: "SUMMER-2025", label: "Summer 2025", icon: GLYPHS.bullet },
  { value: "SPRING-2025", label: "Spring 2025", icon: GLYPHS.bullet },
  { value: "WINTER-2025", label: "Winter 2025", icon: GLYPHS.bullet },
  { value: "FALL-2024", label: "Fall 2024", icon: GLYPHS.bullet },
  { value: "SUMMER-2024", label: "Summer 2024", icon: GLYPHS.bullet },
  { value: "SPRING-2024", label: "Spring 2024", icon: GLYPHS.bullet },
  { value: "WINTER-2024", label: "Winter 2024", icon: GLYPHS.bullet }
];
function BrowseResultsScreen({
  layout,
  title,
  items,
  page,
  source,
  canSort,
  isFocused,
  showInspectorDrawer,
  isInMyListFn,
  onSelectAnime,
  onNextPage,
  onPrevPage,
  onSortToggle,
  onToggleMyListItem,
  onBack
}) {
  const [highlighted, setHighlighted] = useState9(items[0]);
  const leftWidth = layout.showInspector ? layout.leftPaneWidth : layout.contentWidth;
  if (layout.mode === "compact" && showInspectorDrawer && highlighted) {
    return /* @__PURE__ */ React12.createElement(Box12, { width: layout.contentWidth }, /* @__PURE__ */ React12.createElement(
      InspectorPane,
      {
        item: highlighted,
        layout,
        inMyList: Boolean(highlighted.id && isInMyListFn(highlighted.id))
      }
    ));
  }
  return /* @__PURE__ */ React12.createElement(Box12, { width: layout.contentWidth, flexDirection: "row", alignItems: "flex-start" }, /* @__PURE__ */ React12.createElement(Box12, { width: leftWidth, marginRight: layout.showInspector ? 2 : 0 }, /* @__PURE__ */ React12.createElement(
    SelectableList,
    {
      items,
      onSelect: onSelectAnime,
      onHighlight: (item) => setHighlighted(item),
      onBack,
      onAction: (act, item) => {
        if (act === "n") onNextPage();
        else if (act === "p") onPrevPage();
        else if (act === "s" && canSort) onSortToggle();
        else if (act === "m") onToggleMyListItem(item);
      },
      title: `${title} \xB7 Page ${page}`,
      subtitle: `Source: ${source || "auto"} \xB7 n/p: page${canSort ? " \xB7 s: sort" : ""} \xB7 m: bookmark`,
      accentColor: theme.violet,
      width: leftWidth,
      maxRows: Math.min(14, layout.listRows),
      focused: isFocused
    }
  )), layout.showInspector ? /* @__PURE__ */ React12.createElement(
    InspectorPane,
    {
      item: highlighted,
      layout,
      inMyList: Boolean(highlighted?.id && isInMyListFn(highlighted.id)),
      onWatchItem: onSelectAnime,
      onToggleSave: onToggleMyListItem
    }
  ) : null);
}

// src/tui/screens/AnimeWorkspaceScreen.tsx
import React13, { useState as useState10 } from "react";
import { Box as Box13, Text as Text12, useInput as useInput7 } from "ink";
function AnimeWorkspaceScreen({
  layout,
  animeInfo,
  audioType,
  history,
  settings,
  inMyList,
  isFocused,
  onToggleAudio,
  onPlayEpisode,
  onWatchParty,
  onDownloadEpisode,
  onDownloadAll,
  onToggleMyList,
  onPlayTrailer,
  onBack
}) {
  const [focusPane, setFocusPane] = useState10("episodes");
  const [synopsisOffset, setSynopsisOffset] = useState10(0);
  const displayTitle = getAnimeDisplayTitle(animeInfo);
  const score = renderScore(animeInfo.averageScore);
  const subEps = animeInfo.episodes?.sub || [];
  const dubEps = animeInfo.episodes?.dub || [];
  const hasDub = dubEps.length > 0;
  const hasSub = subEps.length > 0;
  let rawEps = audioType === "dub" && hasDub ? dubEps : hasSub ? subEps : dubEps;
  if (!rawEps.length) {
    const count = animeInfo.totalEpisodes || animeInfo.stats?.episodes?.sub || 1;
    rawEps = Array.from({ length: Math.max(1, count) }, (_, idx) => ({
      id: `ep::fallback::${animeInfo.id || "unknown"}::${idx + 1}`,
      number: idx + 1,
      title: count === 1 ? displayTitle : `Episode ${idx + 1}`
    }));
  }
  const seenNums = /* @__PURE__ */ new Set();
  const cleanEps = rawEps.map((e, idx) => ({
    id: e.id || e.episodeId,
    episodeId: e.episodeId || e.id,
    number: e.number || idx + 1,
    title: e.title
  })).filter((e) => {
    if (seenNums.has(e.number)) return false;
    seenNums.add(e.number);
    return true;
  }).sort((a, b) => a.number - b.number);
  const histEntry = history.find((h) => h.id === animeInfo.id);
  const episodeItems = cleanEps.map((e) => {
    const prog = getWatchProgress(animeInfo.id, e.number);
    const pct = prog ? getWatchPercentage(prog.watchTime, prog.duration) : 0;
    const local = isEpisodeDownloaded(displayTitle, e.number, settings);
    const isLast = histEntry?.episode === e.number;
    const tags = [];
    if (local) tags.push("LOCAL");
    if (pct >= 95) tags.push(`${GLYPHS.check} Watched`);
    else if (pct > 0) tags.push(`${GLYPHS.play} ${prog && prog.watchTime > 2 ? `${formatTimestamp(prog.watchTime)} \xB7 ` : ""}${pct}%`);
    else if (prog && prog.watchTime > 2) tags.push(`${GLYPHS.play} ${formatTimestamp(prog.watchTime)}`);
    else if (isLast) tags.push("Last");
    return {
      id: e.id || `ep-${e.number}`,
      episodeId: e.episodeId,
      number: e.number,
      label: `Ep ${e.number}${e.title && !e.title.includes("Episode") ? `: ${e.title}` : ""}`,
      rightMeta: tags.join(" \xB7 ")
    };
  });
  const isSplit = layout.mode !== "compact";
  const infoWidth = isSplit ? Math.max(32, Math.floor(layout.contentWidth * 0.46)) : layout.contentWidth;
  const epWidth = isSplit ? Math.max(30, layout.contentWidth - infoWidth - 2) : layout.contentWidth;
  const synopsisWidth = Math.max(20, infoWidth - 4);
  const synopsisLines = wrapText(animeInfo.synopsis || animeInfo.description || "No synopsis available.", synopsisWidth);
  const maxSynRows = layout.mode === "wide" ? 6 : 3;
  const isAiring = animeInfo.status === "RELEASING" || Boolean(animeInfo.nextAiringEpisode);
  const facts = [
    animeInfo.format || "TV",
    isAiring ? "Airing" : animeInfo.status || "Unknown",
    animeInfo.year ? String(animeInfo.year) : null,
    animeInfo.studios?.length ? animeInfo.studios.slice(0, 2).join(", ") : null
  ].filter(Boolean);
  useInput7(
    (input, key) => {
      if (!isFocused) return;
      if (key.tab) {
        setFocusPane((p) => p === "episodes" ? "synopsis" : "episodes");
        return;
      }
      if (input === "a" && hasDub) {
        onToggleAudio();
        return;
      }
      if (input === "m") {
        onToggleMyList();
        return;
      }
      if (input === "t") {
        onPlayTrailer();
        return;
      }
      if (input === "A") {
        onDownloadAll(cleanEps.map((e) => ({ ...e, label: `Episode ${e.number}` })));
        return;
      }
      if (focusPane === "synopsis") {
        if (key.escape || input === "b") {
          onBack();
        } else if (key.upArrow || input === "k") {
          setSynopsisOffset((s) => Math.max(0, s - 1));
        } else if (key.downArrow || input === "j") {
          setSynopsisOffset((s) => Math.min(Math.max(0, synopsisLines.length - maxSynRows), s + 1));
        }
      }
    },
    { isActive: isFocused }
  );
  const infoPanel = /* @__PURE__ */ React13.createElement(
    GlowBox,
    {
      width: infoWidth,
      baseColor: focusPane === "synopsis" ? "#F59E0B" : "#F472B6",
      glowColor: "#8B5CF6",
      active: focusPane === "synopsis",
      animations: settings.animations,
      paddingX: 1,
      marginRight: isSplit ? 2 : 0
    },
    /* @__PURE__ */ React13.createElement(Box13, { flexDirection: "column" }, /* @__PURE__ */ React13.createElement(Box13, { flexDirection: "row" }, layout.rows >= 22 ? /* @__PURE__ */ React13.createElement(Box13, { marginRight: 1, flexShrink: 0 }, /* @__PURE__ */ React13.createElement(
      AnimeArtwork,
      {
        title: displayTitle,
        imageUrl: animeInfo.poster,
        width: layout.mode === "wide" ? 20 : 16,
        height: layout.mode === "wide" ? 10 : 8
      }
    )) : null, /* @__PURE__ */ React13.createElement(Box13, { flexDirection: "column", flexGrow: 1 }, /* @__PURE__ */ React13.createElement(Text12, { color: theme.sakura, bold: true, wrap: "wrap" }, truncate(displayTitle, Math.max(16, infoWidth - 24))), animeInfo.titles?.romaji && animeInfo.titles.romaji !== displayTitle ? /* @__PURE__ */ React13.createElement(Text12, { color: theme.cyan, dimColor: true, wrap: "wrap" }, truncate(animeInfo.titles.romaji, Math.max(16, infoWidth - 24))) : null, /* @__PURE__ */ React13.createElement(Text12, { color: theme.amber, wrap: "wrap" }, facts.join(" \xB7 ")), /* @__PURE__ */ React13.createElement(Text12, null, /* @__PURE__ */ React13.createElement(Text12, { color: theme.amber }, score.glyphs, " "), /* @__PURE__ */ React13.createElement(Text12, { color: theme.ink, bold: true }, score.text)), animeInfo.nextAiringEpisode ? /* @__PURE__ */ React13.createElement(Text12, { color: theme.mint }, "Ep ", animeInfo.nextAiringEpisode.episode, " ", formatTimeUntilAiring(animeInfo.nextAiringEpisode.timeUntilAiring)) : null, animeInfo.genres?.length ? /* @__PURE__ */ React13.createElement(Text12, { color: theme.silver, wrap: "wrap" }, animeInfo.genres.slice(0, 4).join(" \u2022 ")) : null)), /* @__PURE__ */ React13.createElement(Box13, { flexDirection: "column", marginTop: 0 }, /* @__PURE__ */ React13.createElement(Box13, { justifyContent: "space-between" }, /* @__PURE__ */ React13.createElement(Text12, { color: theme.violet, bold: true }, "Synopsis"), /* @__PURE__ */ React13.createElement(Box13, null, synopsisLines.length > maxSynRows ? /* @__PURE__ */ React13.createElement(React13.Fragment, null, /* @__PURE__ */ React13.createElement(
      PillButton,
      {
        label: "\u25B2",
        color: theme.slate,
        onClick: () => setSynopsisOffset((s) => Math.max(0, s - 1)),
        active: isFocused
      }
    ), /* @__PURE__ */ React13.createElement(Box13, { marginLeft: 1 }, /* @__PURE__ */ React13.createElement(
      PillButton,
      {
        label: "\u25BC",
        color: theme.slate,
        onClick: () => setSynopsisOffset((s) => Math.min(Math.max(0, synopsisLines.length - maxSynRows), s + 1)),
        active: isFocused
      }
    ))) : /* @__PURE__ */ React13.createElement(Text12, { color: theme.slate }, "Tab: ", focusPane === "synopsis" ? "episodes" : "synopsis"))), synopsisLines.slice(synopsisOffset, synopsisOffset + maxSynRows).map((line, idx) => /* @__PURE__ */ React13.createElement(Text12, { key: idx, color: theme.ink }, line)))),
    /* @__PURE__ */ React13.createElement(Box13, { marginTop: 1, justifyContent: "space-between" }, /* @__PURE__ */ React13.createElement(Box13, null, /* @__PURE__ */ React13.createElement(
      PillButton,
      {
        label: hasDub ? `${audioType.toUpperCase()} \u21C4` : audioType.toUpperCase(),
        color: audioType === "dub" ? theme.sakura : theme.cyan,
        onClick: hasDub ? onToggleAudio : void 0,
        active: isFocused
      }
    ), /* @__PURE__ */ React13.createElement(Box13, { marginLeft: 1 }, /* @__PURE__ */ React13.createElement(
      PillButton,
      {
        label: inMyList ? `${GLYPHS.starFull} Saved` : `${GLYPHS.starEmpty} Save`,
        color: inMyList ? theme.amber : theme.silver,
        onClick: onToggleMyList,
        active: isFocused
      }
    ))), /* @__PURE__ */ React13.createElement(Box13, null, animeInfo.trailer?.id || animeInfo.trailer?.url ? /* @__PURE__ */ React13.createElement(Box13, { marginRight: 1 }, /* @__PURE__ */ React13.createElement(PillButton, { label: "\u25B6 Trailer", color: theme.cyan, onClick: onPlayTrailer, active: isFocused })) : null, onWatchParty && cleanEps[0] ? /* @__PURE__ */ React13.createElement(Box13, { marginRight: 1 }, /* @__PURE__ */ React13.createElement(
      PillButton,
      {
        label: "Watch Party",
        color: theme.mint,
        onClick: () => onWatchParty({ ...cleanEps[0], label: `Episode ${cleanEps[0].number}` }),
        active: isFocused
      }
    )) : null, /* @__PURE__ */ React13.createElement(
      PillButton,
      {
        label: "\u2B07 All",
        color: theme.violet,
        onClick: () => onDownloadAll(cleanEps.map((e) => ({ ...e, label: `Episode ${e.number}` }))),
        active: isFocused
      }
    )))
  );
  const epListPanel = /* @__PURE__ */ React13.createElement(
    SelectableList,
    {
      items: episodeItems,
      onSelect: (item) => onPlayEpisode({
        id: item.id,
        episodeId: item.episodeId,
        number: item.number || 1,
        label: item.label
      }),
      onAction: (act, item) => {
        if (act === "d") {
          onDownloadEpisode({
            id: item.id,
            episodeId: item.episodeId,
            number: item.number || 1,
            label: item.label
          });
        } else if (act === "f" && onWatchParty) {
          onWatchParty({
            id: item.id,
            episodeId: item.episodeId,
            number: item.number || 1,
            label: item.label
          });
        }
      },
      onBack,
      title: `${GLYPHS.play} Episodes (${audioType.toUpperCase()} \xB7 ${episodeItems.length})`,
      subtitle: "Click/Enter: play \xB7 f: watch party \xB7 d: download \xB7 /: jump",
      accentColor: theme.cyan,
      width: epWidth,
      maxRows: isSplit ? Math.min(14, layout.listRows) : Math.max(5, layout.listRows - 7),
      focused: isFocused && focusPane === "episodes",
      showNumbers: false,
      enableFilter: true,
      filterPlaceholder: "Press / to jump to episode number\u2026",
      animations: settings.animations
    }
  );
  return /* @__PURE__ */ React13.createElement(Box13, { width: layout.contentWidth, flexDirection: isSplit ? "row" : "column", alignItems: isSplit ? "flex-start" : void 0 }, infoPanel, epListPanel);
}

// src/tui/screens/PlayingScreen.tsx
import React14 from "react";
import { Box as Box14, Text as Text13 } from "ink";
function PlayingScreen({
  layout,
  animeTitle,
  episodeNumber,
  paused,
  providers,
  providerIndex,
  isFocused,
  animations = true,
  onAction
}) {
  const activeProvider = providers[providerIndex];
  const nextProvider = providers.length > 1 ? providers[(providerIndex + 1) % providers.length] : null;
  const items = [
    { value: "pause", label: paused ? "Resume Player" : "Pause Player", icon: paused ? GLYPHS.play : GLYPHS.pause },
    { value: "next", label: "Next Episode", icon: GLYPHS.play },
    { value: "prev", label: "Previous Episode", icon: GLYPHS.hollow },
    { value: "download", label: "Download This Episode", icon: GLYPHS.download },
    {
      value: "provider",
      label: nextProvider ? `Switch Provider -> ${nextProvider.name} (${providerIndex + 1}/${providers.length})` : `Single Provider (${providerIndex + 1}/${Math.max(1, providers.length)})`,
      icon: GLYPHS.brand
    },
    { value: "back", label: "Back to Episodes", icon: GLYPHS.cross }
  ];
  const cardWidth = Math.min(72, layout.contentWidth);
  return /* @__PURE__ */ React14.createElement(Box14, { width: layout.contentWidth, flexDirection: "column", alignItems: "center" }, /* @__PURE__ */ React14.createElement(
    GlowBox,
    {
      width: cardWidth,
      baseColor: "#06B6D4",
      glowColor: "#F472B6",
      animations,
      paddingX: 2,
      paddingY: 1,
      marginBottom: 1,
      alignItems: "center"
    },
    /* @__PURE__ */ React14.createElement(Text13, { color: theme.yellow, bold: true }, NEKO_MOODS.playing, "  NOW PLAYING  ", paused ? "\xB7 PAUSED" : "\xB7 LIVE"),
    /* @__PURE__ */ React14.createElement(Text13, { color: theme.sakura, bold: true }, animeTitle),
    /* @__PURE__ */ React14.createElement(Text13, { color: theme.ink }, "Episode ", episodeNumber),
    /* @__PURE__ */ React14.createElement(Text13, { color: theme.silver }, "Source: ", activeProvider?.name || "Unknown"),
    /* @__PURE__ */ React14.createElement(Box14, { marginTop: 1 }, /* @__PURE__ */ React14.createElement(EqualizerBars, { paused, animations, bars: Math.min(18, Math.floor((cardWidth - 8) / 2)) }))
  ), /* @__PURE__ */ React14.createElement(
    SelectableList,
    {
      items,
      onSelect: (item) => onAction(item.value),
      onBack: () => onAction("back"),
      title: "Playback Controls",
      accentColor: theme.sakura,
      width: cardWidth,
      maxRows: 8,
      focused: isFocused,
      enableFilter: false,
      animations
    }
  ));
}

// src/tui/screens/SettingsScreen.tsx
import fs11 from "node:fs";
import path7 from "node:path";
import { execSync } from "node:child_process";
import React15, { useRef as useRef5, useState as useState11 } from "react";
import { Box as Box15, Text as Text14, useInput as useInput8 } from "ink";
var PLAYERS = ["auto", "mpv", "vlc", "syncplay"];
var SKIP_MODES = ["off", "chapters", "auto"];
var A4K_MODES = ["A", "B", "C", "A+A", "B+B", "C+A"];
var PROVIDER_ITEMS = [
  { key: "zokoanime", label: "ZokoAnime (Tier 1 - HLS)" },
  { key: "miruro", label: "Miruro (Tier 1 - HLS/Multi-Sub)" },
  { key: "justanime", label: "JustAnime (Tier 1 - HLS)" },
  { key: "megaplay", label: "MegaPlay (Tier 1 - HLS)" },
  { key: "anikoto", label: "AniKoto (Tier 1 - HLS)" },
  { key: "shiro", label: "Shiro (Tier 1 - HLS)" },
  { key: "shonen", label: "Shonen (Tier 1 - HLS/MP4)" },
  { key: "hianime", label: "HiAnime (Tier 1 - HLS)" },
  { key: "kickassanime", label: "KickAssAnime (Tier 1 - HLS)" },
  { key: "animeheaven", label: "AnimeHeaven (Tier 1 - MP4)" },
  { key: "vidsrc", label: "VidSrc (Tier 2 - Embed)" }
];
function SettingsScreen({ layout, settings, isFocused, onUpdate, onBack }) {
  const [selectedIndex, setSelectedIndex] = useState11(0);
  const [downloading, setDownloading] = useState11(false);
  const [downloadStatus, setDownloadStatus] = useState11("");
  const rowRefs = useRef5([]);
  const anime4kInstalled = isAnime4kInstalled();
  const menuItems = [
    { key: "player", label: "Video Player" },
    { key: "skipMode", label: "AniSkip Mode" },
    { key: "anime4k", label: "Anime4K Upscaling" },
    { key: "anime4kMode", label: "Anime4K Mode" },
    { key: "animations", label: "UI Animations" },
    { key: "download", label: anime4kInstalled ? "Re-download Anime4K Shaders" : "Download Anime4K Shaders" },
    ...PROVIDER_ITEMS.map((p) => ({ key: `prov_${p.key}`, provKey: p.key, label: p.label })),
    { key: "back", label: "\u2190 Back" }
  ];
  const downloadAnime4k = async () => {
    setDownloading(true);
    setDownloadStatus("Downloading Anime4K v4.0.1 shaders\u2026");
    try {
      const url = "https://github.com/bloc97/Anime4K/releases/download/v4.0.1/Anime4K_v4.0.zip";
      const zipPath = path7.join(anime4kDir, "Anime4K.zip");
      execSync(`curl -sL "${url}" -o "${zipPath}"`, { stdio: "pipe" });
      execSync(`cd "${anime4kDir}" && unzip -o Anime4K.zip && mv Anime4K_v4.0/* . 2>/dev/null || true`, { stdio: "pipe" });
      if (fs11.existsSync(zipPath)) fs11.unlinkSync(zipPath);
      setDownloadStatus("\u2713 Anime4K shaders installed!");
      setTimeout(() => setDownloadStatus(""), 3e3);
    } catch (err) {
      setDownloadStatus(`\u2717 Download failed: ${err.message}`);
    } finally {
      setDownloading(false);
    }
  };
  const cycle = (arr, current, dir = 1) => {
    const idx = arr.indexOf(current);
    const next = (idx + dir + arr.length) % arr.length;
    return arr[next];
  };
  const activateItem = (idx, dir = 1, allowAction = true) => {
    const item = menuItems[idx];
    if (!item) return;
    if (item.key === "player") {
      onUpdate({ ...settings, player: cycle(PLAYERS, settings.player, dir) });
    } else if (item.key === "skipMode") {
      onUpdate({ ...settings, skipMode: cycle(SKIP_MODES, settings.skipMode, dir) });
    } else if (item.key === "anime4k" && anime4kInstalled) {
      onUpdate({ ...settings, anime4k: !settings.anime4k });
    } else if (item.key === "anime4kMode") {
      onUpdate({ ...settings, anime4kMode: cycle(A4K_MODES, settings.anime4kMode, dir) });
    } else if (item.key === "animations") {
      onUpdate({ ...settings, animations: !settings.animations });
    } else if (item.key === "download" && allowAction && !downloading) {
      downloadAnime4k();
    } else if ("provKey" in item && item.provKey) {
      const pk = item.provKey;
      const cur = settings.providers?.[pk] ?? true;
      onUpdate({ ...settings, providers: { ...settings.providers, [pk]: !cur } });
    } else if (item.key === "back" && allowAction) {
      onBack();
    }
  };
  const width = Math.min(76, layout.contentWidth);
  const maxVisible = Math.max(8, Math.min(menuItems.length, layout.paneHeight - 5));
  const startIdx = Math.max(
    0,
    Math.min(selectedIndex - Math.floor(maxVisible / 2), Math.max(0, menuItems.length - maxVisible))
  );
  const visibleItems = menuItems.slice(startIdx, startIdx + maxVisible);
  useMouse(
    (ev) => {
      if (!isFocused) return;
      if (ev.type === "scrollUp") {
        setSelectedIndex((i) => Math.max(0, i - 1));
        return;
      }
      if (ev.type === "scrollDown") {
        setSelectedIndex((i) => Math.min(menuItems.length - 1, i + 1));
        return;
      }
      if (ev.type === "press" && ev.button === "left") {
        for (let vIdx = 0; vIdx < visibleItems.length; vIdx++) {
          if (isPointInBounds(getNodeBounds(rowRefs.current[vIdx]), ev.col, ev.row)) {
            const actualIdx = startIdx + vIdx;
            setSelectedIndex(actualIdx);
            activateItem(actualIdx, 1, true);
            return;
          }
        }
      }
    },
    { isActive: isFocused }
  );
  useInput8(
    (input, key) => {
      if (!isFocused) return;
      if (key.escape || input === "b") {
        onBack();
        return;
      }
      if (key.upArrow || input === "k") {
        setSelectedIndex((i) => Math.max(0, i - 1));
      } else if (key.downArrow || input === "j") {
        setSelectedIndex((i) => Math.min(menuItems.length - 1, i + 1));
      } else if (key.return || input === " " || key.leftArrow || key.rightArrow) {
        activateItem(selectedIndex, key.leftArrow ? -1 : 1, key.return || input === " ");
      }
    },
    { isActive: isFocused }
  );
  const getSettingValue = (item) => {
    if (item.key === "player") return /* @__PURE__ */ React15.createElement(Text14, { color: theme.sakura }, "\u25C0 ", settings.player.toUpperCase(), " \u25B6");
    if (item.key === "skipMode") return /* @__PURE__ */ React15.createElement(Text14, { color: theme.sakura }, "\u25C0 ", settings.skipMode.toUpperCase(), " \u25B6");
    if (item.key === "anime4k") {
      return anime4kInstalled ? /* @__PURE__ */ React15.createElement(Text14, { color: settings.anime4k ? theme.mint : theme.crimson }, settings.anime4k ? "[ON]" : "[OFF]") : /* @__PURE__ */ React15.createElement(Text14, { color: theme.slate }, "[Not Installed]");
    }
    if (item.key === "anime4kMode") return /* @__PURE__ */ React15.createElement(Text14, { color: theme.sakura }, "\u25C0 ", settings.anime4kMode, " \u25B6");
    if (item.key === "animations") {
      return /* @__PURE__ */ React15.createElement(Text14, { color: settings.animations ? theme.mint : theme.crimson }, settings.animations ? "[ON]" : "[OFF]");
    }
    if (item.key === "download") return /* @__PURE__ */ React15.createElement(Text14, { color: theme.amber }, "[Click/Enter]");
    if ("provKey" in item && item.provKey) {
      const enabled = settings.providers?.[item.provKey] ?? true;
      return /* @__PURE__ */ React15.createElement(Text14, { color: enabled ? theme.mint : theme.crimson }, enabled ? "[ON]" : "[OFF]");
    }
    return /* @__PURE__ */ React15.createElement(Text14, { color: theme.slate }, "[Esc]");
  };
  return /* @__PURE__ */ React15.createElement(Box15, { width: layout.contentWidth, flexDirection: "column", alignItems: "center" }, /* @__PURE__ */ React15.createElement(
    GlowBox,
    {
      width,
      baseColor: "#06B6D4",
      glowColor: "#F472B6",
      animations: settings.animations,
      paddingX: 2,
      paddingY: 0
    },
    /* @__PURE__ */ React15.createElement(Box15, { justifyContent: "space-between" }, /* @__PURE__ */ React15.createElement(Text14, { color: theme.cyan, bold: true }, GLYPHS.brand, " Settings (Click or \u25C0\u25B6 \xB7 auto-saved)"), /* @__PURE__ */ React15.createElement(Text14, { color: theme.slate }, selectedIndex + 1, "/", menuItems.length)),
    /* @__PURE__ */ React15.createElement(Text14, { color: theme.slate }, "\u2500".repeat(Math.max(20, width - 6))),
    visibleItems.map((item, vIdx) => {
      const idx = startIdx + vIdx;
      const active = idx === selectedIndex;
      return /* @__PURE__ */ React15.createElement(
        Box15,
        {
          key: item.key,
          ref: (el) => {
            rowRefs.current[vIdx] = el;
          },
          justifyContent: "space-between"
        },
        /* @__PURE__ */ React15.createElement(Text14, { color: active ? theme.cyan : theme.silver, bold: active }, active ? `${GLYPHS.cursor} ` : "  ", item.label),
        /* @__PURE__ */ React15.createElement(Text14, null, getSettingValue(item))
      );
    }),
    downloadStatus ? /* @__PURE__ */ React15.createElement(Box15, { marginTop: 1 }, /* @__PURE__ */ React15.createElement(Text14, { color: downloadStatus.startsWith("\u2713") ? theme.mint : downloadStatus.startsWith("\u2717") ? theme.crimson : theme.cyan }, downloadStatus)) : null
  ));
}

// src/tui/screens/LibraryScreens.tsx
import React16, { useState as useState12 } from "react";
import { Box as Box16, Text as Text15, useInput as useInput9 } from "ink";
import TextInput2 from "ink-text-input";
function SplitListScreen({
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
  emptyText
}) {
  const [highlighted, setHighlighted] = useState12(items[0]);
  const leftWidth = layout.showInspector ? layout.leftPaneWidth : layout.contentWidth;
  if (layout.mode === "compact" && showInspectorDrawer && highlighted) {
    return /* @__PURE__ */ React16.createElement(Box16, { width: layout.contentWidth }, /* @__PURE__ */ React16.createElement(
      InspectorPane,
      {
        item: highlighted,
        layout,
        inMyList: Boolean(highlighted.id && isInMyListFn(highlighted.id)),
        onWatchItem: onSelect,
        onToggleSave: onAction ? (it) => onAction("m", it) : void 0
      }
    ));
  }
  return /* @__PURE__ */ React16.createElement(Box16, { width: layout.contentWidth, flexDirection: "row", alignItems: "flex-start" }, /* @__PURE__ */ React16.createElement(Box16, { width: leftWidth, marginRight: layout.showInspector ? 2 : 0 }, /* @__PURE__ */ React16.createElement(
    SelectableList,
    {
      items,
      onSelect,
      onHighlight: (item) => setHighlighted(item),
      onAction,
      onBack,
      title,
      subtitle,
      accentColor,
      width: leftWidth,
      maxRows: Math.min(14, layout.listRows),
      focused: isFocused,
      emptyText
    }
  )), layout.showInspector ? /* @__PURE__ */ React16.createElement(
    InspectorPane,
    {
      item: highlighted,
      layout,
      inMyList: Boolean(highlighted?.id && isInMyListFn(highlighted.id)),
      historyBadge: highlighted?.badge,
      onWatchItem: onSelect,
      onToggleSave: onAction ? (it) => onAction("m", it) : void 0
    }
  ) : null);
}
function DownloadsScreen({ layout, queue, isFocused, onClearCompleted, onBack }) {
  useInput9(
    (input, key) => {
      if (!isFocused) return;
      if (key.escape || input === "b" || key.leftArrow) onBack();
      else if (input === "c") onClearCompleted();
    },
    { isActive: isFocused }
  );
  const width = Math.min(82, layout.contentWidth);
  return /* @__PURE__ */ React16.createElement(Box16, { width: layout.contentWidth, justifyContent: "center" }, /* @__PURE__ */ React16.createElement(Box16, { width, flexDirection: "column", borderStyle: "round", borderColor: theme.cyan, paddingX: 2, paddingY: 1 }, /* @__PURE__ */ React16.createElement(Box16, { justifyContent: "space-between" }, /* @__PURE__ */ React16.createElement(Text15, { color: theme.sakura, bold: true }, GLYPHS.download, " Downloads Queue (", queue.length, ")"), /* @__PURE__ */ React16.createElement(Box16, null, queue.length > 0 ? /* @__PURE__ */ React16.createElement(Box16, { marginRight: 1 }, /* @__PURE__ */ React16.createElement(PillButton, { label: "Clear", color: theme.amber, onClick: onClearCompleted, active: isFocused })) : null, /* @__PURE__ */ React16.createElement(PillButton, { label: "\u2190 Back", color: theme.silver, onClick: onBack, active: isFocused }))), /* @__PURE__ */ React16.createElement(Text15, { color: theme.slate }, "\u2500".repeat(Math.max(20, width - 6))), queue.length === 0 ? /* @__PURE__ */ React16.createElement(Text15, { color: theme.silver }, "Queue is empty. Press 'd' on any episode to download.") : queue.map((t, idx) => {
    const pBar = "\u2588".repeat(Math.floor(t.progress / 5)) + "\u2591".repeat(20 - Math.floor(t.progress / 5));
    const color = t.status === "downloading" ? theme.cyan : t.status === "completed" ? theme.mint : t.status === "error" ? theme.crimson : theme.silver;
    const badge = t.status === "downloading" ? GLYPHS.download : t.status === "completed" ? GLYPHS.check : t.status === "error" ? GLYPHS.cross : GLYPHS.hollow;
    return /* @__PURE__ */ React16.createElement(Box16, { key: `${t.id}-${idx}`, flexDirection: "column", marginBottom: 1 }, /* @__PURE__ */ React16.createElement(Text15, { color, bold: true }, badge, " ", t.animeTitle, " \xB7 Ep ", t.episodeNumber, " (", t.progress, "%)"), /* @__PURE__ */ React16.createElement(Text15, { color: theme.violet }, pBar, " ", /* @__PURE__ */ React16.createElement(Text15, { color: theme.silver }, t.message || "")));
  })));
}
function ProfileScreen({
  layout,
  loggedIn,
  username,
  userPhotoUrl,
  syncMessage,
  isFocused,
  onAction
}) {
  const items = loggedIn ? [
    { value: "sync", label: "Sync Watch History with Cloud", icon: GLYPHS.bolt },
    { value: "logout", label: "Logout", icon: GLYPHS.cross },
    { value: "back", label: "Back", icon: GLYPHS.hollow }
  ] : [
    { value: "login", label: "Sign in with Browser (NyAnime OAuth)", icon: GLYPHS.bolt },
    { value: "manual", label: "Sign in with Firebase UID Token", icon: GLYPHS.bullet },
    { value: "back", label: "Back", icon: GLYPHS.hollow }
  ];
  return /* @__PURE__ */ React16.createElement(Box16, { width: layout.contentWidth, flexDirection: layout.mode === "compact" ? "column" : "row", justifyContent: "center" }, loggedIn ? /* @__PURE__ */ React16.createElement(Box16, { marginRight: layout.mode === "compact" ? 0 : 2, marginBottom: layout.mode === "compact" ? 1 : 0 }, userPhotoUrl ? /* @__PURE__ */ React16.createElement(AnimeArtwork, { title: "", imageUrl: userPhotoUrl, width: 18, height: 10 }) : /* @__PURE__ */ React16.createElement(Box16, { borderStyle: "round", borderColor: theme.violet, width: 18, height: 10, justifyContent: "center", alignItems: "center" }, /* @__PURE__ */ React16.createElement(Text15, { color: theme.violet, bold: true }, username.slice(0, 2).toUpperCase() || "NY"))) : null, /* @__PURE__ */ React16.createElement(Box16, { flexDirection: "column", width: Math.min(58, layout.contentWidth) }, /* @__PURE__ */ React16.createElement(Box16, { borderStyle: "round", borderColor: theme.violet, paddingX: 2, paddingY: 1, flexDirection: "column", marginBottom: 1 }, /* @__PURE__ */ React16.createElement(Text15, { color: theme.sakura, bold: true }, GLYPHS.brand, " ", loggedIn ? username : "Guest Session"), /* @__PURE__ */ React16.createElement(Text15, { color: theme.silver }, loggedIn ? `UID: ${getToken().slice(0, 12)}\u2026` : "Sign in to sync watch history with www.nyanime.qd.je"), syncMessage ? /* @__PURE__ */ React16.createElement(Text15, { color: theme.cyan }, syncMessage) : null), /* @__PURE__ */ React16.createElement(
    SelectableList,
    {
      items,
      onSelect: (item) => onAction(item.value),
      onBack: () => onAction("back"),
      title: "Account Actions",
      accentColor: theme.violet,
      width: Math.min(58, layout.contentWidth),
      maxRows: 6,
      focused: isFocused,
      enableFilter: false
    }
  )));
}
function LoginWaitingScreen({ layout, port, isFocused, onCancel }) {
  useInput9(
    (input, key) => {
      if (isFocused && (key.escape || input === "b")) onCancel();
    },
    { isActive: isFocused }
  );
  return /* @__PURE__ */ React16.createElement(Box16, { width: layout.contentWidth, justifyContent: "center" }, /* @__PURE__ */ React16.createElement(Box16, { width: Math.min(60, layout.contentWidth), borderStyle: "round", borderColor: theme.violet, paddingX: 2, paddingY: 1, flexDirection: "column" }, /* @__PURE__ */ React16.createElement(Text15, { color: theme.sakura, bold: true }, GLYPHS.brand, " Browser Authorization"), /* @__PURE__ */ React16.createElement(Text15, { color: theme.silver }, "1. Open http://localhost:", port, "/ in your browser"), /* @__PURE__ */ React16.createElement(Text15, { color: theme.silver }, "2. Sign in to authorize ny-cli"), /* @__PURE__ */ React16.createElement(Text15, { color: theme.silver }, "3. Return here \u2014 history sync starts automatically"), /* @__PURE__ */ React16.createElement(Text15, null, " "), /* @__PURE__ */ React16.createElement(Box16, { justifyContent: "space-between" }, /* @__PURE__ */ React16.createElement(Text15, { color: theme.cyan }, "Waiting for callback\u2026"), /* @__PURE__ */ React16.createElement(PillButton, { label: "\u2715 Cancel", color: theme.silver, onClick: onCancel, active: isFocused }))));
}
function ManualLoginScreen({ layout, isFocused, onSubmit, onCancel }) {
  const [val, setVal] = useState12("");
  useInput9(
    (_input, key) => {
      if (isFocused && key.escape) onCancel();
    },
    { isActive: isFocused }
  );
  return /* @__PURE__ */ React16.createElement(Box16, { width: layout.contentWidth, justifyContent: "center" }, /* @__PURE__ */ React16.createElement(Box16, { width: Math.min(60, layout.contentWidth), borderStyle: "round", borderColor: theme.violet, paddingX: 2, paddingY: 1, flexDirection: "column" }, /* @__PURE__ */ React16.createElement(Text15, { color: theme.sakura, bold: true }, GLYPHS.brand, " Enter Firebase UID"), /* @__PURE__ */ React16.createElement(Box16, { marginTop: 1 }, /* @__PURE__ */ React16.createElement(Text15, { color: theme.cyan }, "UID: "), /* @__PURE__ */ React16.createElement(
    TextInput2,
    {
      value: val,
      onChange: setVal,
      onSubmit: (s) => {
        if (s.trim()) onSubmit(s.trim());
      },
      placeholder: "Paste UID and press Enter\u2026"
    }
  )), /* @__PURE__ */ React16.createElement(Box16, { marginTop: 1, justifyContent: "flex-end" }, /* @__PURE__ */ React16.createElement(PillButton, { label: "\u2715 Cancel", color: theme.silver, onClick: onCancel, active: isFocused }))));
}

// src/tui/App.tsx
var quitBus = new EventEmitter3();
function getSectionTitle(screen, animeInfo) {
  switch (screen) {
    case "home":
      return "Home";
    case "search":
      return "Search Anime";
    case "browse-category":
    case "browse-genre":
    case "browse-season":
    case "browse-results":
      return "Browse & Discover";
    case "anime-workspace":
      return animeInfo ? getAnimeDisplayTitle(animeInfo) : "Anime Details";
    case "continue":
      return "Continue Watching";
    case "mylist":
      return "My List";
    case "downloads":
      return "Downloads";
    case "profile":
    case "login":
    case "login-token":
    case "login-waiting":
      return "Profile & Cloud Sync";
    case "settings":
      return "Settings";
    case "playing":
      return "Now Playing";
    case "auto-advance":
      return "Continue Watching?";
  }
}
function getFooterHints(screen, mode) {
  const compactExtra = mode === "compact" ? " \xB7 i: art" : "";
  switch (screen) {
    case "home":
      return mode === "medium" ? `Click/Enter: open \xB7 Space: next spotlight \xB7 /: search \xB7 ? help \xB7 q quit` : `Click/\u2191\u2193: navigate \xB7 Space: spotlight \xB7 w: watch \xB7 /: search${compactExtra} \xB7 ? help \xB7 q quit`;
    case "search":
      return `Click/Enter: search or open \xB7 /: edit \xB7 Esc/b: back \xB7 q quit`;
    case "browse-results":
      return `Click/Enter: open \xB7 n/p: page \xB7 s: sort \xB7 m: save${compactExtra} \xB7 Esc/b: back`;
    case "anime-workspace":
      return `Click/Enter: play \xB7 f: watch party \xB7 d: download \xB7 A: dl all \xB7 a: sub/dub \xB7 Esc/b: back`;
    case "playing":
      return `Click/Enter: control \xB7 Esc/b: back to episodes \xB7 q quit`;
    case "downloads":
      return `c: clear finished \xB7 Esc/b: back \xB7 q quit`;
    case "settings":
      return `Click/\u25C0\u25B6: change \xB7 Esc/b: back \xB7 q quit`;
    default:
      return `Click/Enter: select \xB7 Esc/b: back \xB7 ? help \xB7 q quit`;
  }
}
function App({ version, initialQuery = "" }) {
  const { exit } = useApp();
  const layout = useTerminalSize();
  const [navStack, setNavStack] = useState13(() => [initialQuery ? "search" : "home"]);
  const screen = navStack[navStack.length - 1] || "home";
  const navigate = useCallback((next) => {
    setNavStack((prev) => prev[prev.length - 1] === next ? prev : [...prev, next]);
  }, []);
  const replaceTop = useCallback((next) => {
    setNavStack((prev) => [...prev.slice(0, -1), next]);
  }, []);
  const goBack = useCallback(() => {
    setNavStack((prev) => {
      if (prev.length > 1) return prev.slice(0, -1);
      return prev[0] === "home" ? prev : ["home"];
    });
  }, []);
  const switchTab = useCallback((tab) => {
    const map = {
      home: "home",
      search: "search",
      browse: "browse-category",
      continue: "continue",
      mylist: "mylist",
      downloads: "downloads",
      profile: "profile",
      settings: "settings"
    };
    const next = map[tab];
    if (tab === "home") {
      setNavStack(["home"]);
    } else {
      setNavStack((prev) => prev[prev.length - 1] === next ? prev : [...prev, next]);
    }
  }, []);
  const [settings, setSettings] = useState13(() => loadAppSettings());
  const [history, setHistory] = useState13(() => getHistory());
  const [myList, setMyList] = useState13(() => getMyList());
  const [downloadQueue, setDownloadQueue] = useState13([]);
  const [status, setStatus] = useState13({
    message: "Youkoso! Ready to stream",
    type: "info",
    loading: false
  });
  const [trendingFeed, setTrendingFeed] = useState13([]);
  const [loadingFeed, setLoadingFeed] = useState13(true);
  const [searchResults, setSearchResults] = useState13([]);
  const [searching, setSearching] = useState13(false);
  const [searchError, setSearchError] = useState13("");
  const [browseCategory, setBrowseCategory] = useState13("trending");
  const [browseCategoryTitle, setBrowseCategoryTitle] = useState13("Trending Now");
  const [browseGenre, setBrowseGenre] = useState13("Action");
  const [browseSeason, setBrowseSeason] = useState13("SPRING");
  const [browseYear, setBrowseYear] = useState13(2026);
  const [browseSort, setBrowseSort] = useState13("popularity");
  const [browsePage, setBrowsePage] = useState13(1);
  const [browseSource, setBrowseSource] = useState13("");
  const [browseAnimes, setBrowseAnimes] = useState13([]);
  const [genresList, setGenresList] = useState13([]);
  const [selectedAnime, setSelectedAnime] = useState13(null);
  const [animeInfo, setAnimeInfo] = useState13(null);
  const [audioType, setAudioType] = useState13("sub");
  const [autoAdvanceData, setAutoAdvanceData] = useState13(null);
  const [playingEp, setPlayingEp] = useState13(1);
  const [playingPaused, setPlayingPaused] = useState13(false);
  const [playingProviders, setPlayingProviders] = useState13([]);
  const [playingProviderIndex, setPlayingProviderIndex] = useState13(0);
  const [playingAttempts, setPlayingAttempts] = useState13([]);
  const playerProcRef = useRef6(null);
  const playerTrackerRef = useRef6(null);
  const playingMetaRef = useRef6(null);
  const switchGenRef = useRef6(0);
  const [loggedIn, setLoggedIn] = useState13(() => isLoggedIn());
  const [username, setUsername] = useState13(() => getUsername());
  const [userPhotoUrl, setUserPhotoUrl] = useState13(null);
  const [syncMessage, setSyncMessage] = useState13("");
  const [oauthPort, setOauthPort] = useState13(8080);
  const stopLoginServerRef = useRef6(null);
  const [showPalette, setShowPalette] = useState13(false);
  const [showHelp, setShowHelp] = useState13(false);
  const [showInspectorDrawer, setShowInspectorDrawer] = useState13(false);
  const [isTyping, setIsTyping] = useState13(false);
  const [isExiting, setIsExiting] = useState13(false);
  const persistPlaybackProgress = useCallback(
    (entryMeta, state, shouldCloudSync) => {
      const dur = Math.max(0, Math.floor(Number(state.duration) || 0));
      const rawPos = Math.max(0, Math.floor(Number(state.watchTime) || 0));
      const pos = dur > 0 ? Math.min(dur, rawPos) : rawPos;
      if (pos <= 0 && dur <= 0) return;
      saveWatchProgress(entryMeta.id, entryMeta.episode, pos, dur);
      const updatedEntry = {
        ...entryMeta,
        watchTime: pos,
        duration: dur,
        timestamp: Date.now()
      };
      saveToHistory(updatedEntry);
      setHistory(getHistory());
      if (shouldCloudSync) {
        const pct = getWatchPercentage(pos, dur);
        setStatus({
          message: `Saved ${entryMeta.title} Ep ${entryMeta.episode} at ${formatTimestamp(pos)}${pct > 0 ? ` (${pct}%)` : ""}`,
          type: "info",
          loading: false
        });
        if (isLoggedIn()) {
          void syncToCloud2(updatedEntry).then((ok) => {
            if (ok) setSyncMessage("Synced to cloud");
          });
        }
      }
    },
    []
  );
  const handleCleanExit = useCallback(() => {
    stopLoginServerRef.current?.();
    const tracker = playerTrackerRef.current;
    const proc = playerProcRef.current;
    playerTrackerRef.current = null;
    playerProcRef.current = null;
    if (tracker) {
      void stopActivePlayback(tracker, proc).finally(() => {
        setIsExiting(true);
      });
    } else {
      void stopActivePlayback(null, proc);
      setIsExiting(true);
    }
  }, []);
  useEffect9(() => {
    if (process.stdout.isTTY && process.stdin.isTTY) {
      process.stdout.write("\x1B[?1000h\x1B[?1006h");
    }
  }, []);
  useEffect9(() => {
    const onQuit = () => handleCleanExit();
    quitBus.on("quit", onQuit);
    return () => {
      quitBus.off("quit", onQuit);
    };
  }, [handleCleanExit]);
  useEffect9(() => {
    let active = true;
    fetchHomeFeed().then((feed) => {
      if (!active) return;
      const merged = [...feed.trending, ...feed.spotlight, ...feed.popular];
      const seen = /* @__PURE__ */ new Set();
      const unique = merged.filter((a) => {
        if (!a?.id || seen.has(a.id)) return false;
        seen.add(a.id);
        return true;
      });
      setTrendingFeed(unique);
      setLoadingFeed(false);
    }).catch(() => {
      if (active) setLoadingFeed(false);
    });
    return () => {
      active = false;
    };
  }, []);
  useEffect9(() => {
    if (!loggedIn) return;
    let active = true;
    mergeCloudHistory2().then((res) => {
      if (!active) return;
      setSyncMessage(res.message);
      setHistory(getHistory());
    }).catch(() => {
    });
    return () => {
      active = false;
    };
  }, [loggedIn]);
  useEffect9(() => {
    if (screen === "profile" && loggedIn && !userPhotoUrl) {
      const token = getToken();
      if (token) {
        verifyFirebaseUser2(token).then((res) => {
          if (res.photoUrl) setUserPhotoUrl(res.photoUrl);
        }).catch(() => {
        });
      }
    }
  }, [screen, loggedIn, userPhotoUrl]);
  useEffect9(() => {
    setIsTyping(false);
  }, [screen]);
  const handleSearch = useCallback(async (query) => {
    setSearching(true);
    setSearchError("");
    setSearchResults([]);
    setStatus({ message: `Searching "${query}"\u2026`, type: "info", loading: true });
    try {
      const results = await searchAnime(query, 1);
      setSearchResults(results.slice(0, 25));
      setSearching(false);
      if (results.length === 0) {
        setStatus({ message: `No anime found for "${query}"`, type: "warning", loading: false });
      } else {
        setStatus({ message: `Found ${results.length} anime for "${query}"`, type: "success", loading: false });
      }
    } catch (err) {
      setSearching(false);
      setSearchError(err?.message || "Search request failed");
      setStatus({ message: `Search failed: ${err.message}`, type: "error", loading: false });
    }
  }, []);
  useEffect9(() => {
    if (initialQuery) handleSearch(initialQuery);
  }, [initialQuery, handleSearch]);
  const openAnimeWorkspace = useCallback(async (item, preferredAudio) => {
    if (!item.id) return;
    setStatus({ message: `Loading "${item.label}"\u2026`, type: "info", loading: true });
    try {
      const data = await fetchAnimeInfo(item.id);
      const subEps = data?.episodes?.sub || [];
      const dubEps = data?.episodes?.dub || [];
      const hist = getHistory().find((h) => h.id === item.id);
      const mode = preferredAudio || hist?.category || (subEps.length > 0 ? "sub" : dubEps.length > 0 ? "dub" : "sub");
      setSelectedAnime(item);
      setAnimeInfo(data);
      setAudioType(mode);
      setShowInspectorDrawer(false);
      navigate("anime-workspace");
      setStatus({ message: `${getAnimeDisplayTitle(data)} loaded`, type: "success", loading: false });
    } catch (err) {
      setStatus({ message: `Failed to load anime: ${err.message}`, type: "error", loading: false });
    }
  }, [navigate]);
  const playEpisode = useCallback(
    async (ep, overrideInfo, overrideMode, playOpts) => {
      const info = overrideInfo ?? animeInfo;
      const mode = overrideMode ?? audioType;
      const title = getAnimeDisplayTitle(info) || selectedAnime?.label || "Anime";
      setStatus({ message: `Resolving streams for ${title} Ep ${ep.number}\u2026`, type: "info", loading: true });
      try {
        const { providers, attempts, malId } = await resolveEpisodeProviders({
          animeInfo: info,
          animeTitle: title,
          epNo: ep.number,
          episodeId: ep.episodeId || ep.id,
          mode,
          settings,
          onStatus: (msg) => setStatus({ message: msg, type: "info", loading: true })
        });
        if (providers.length === 0) {
          const summary = attempts.length ? attempts.map((a) => `${a.provider}: ${a.error || "failed"}`).join("; ") : "no playable sources";
          setStatus({ message: `No stream found (${summary})`, type: "error", loading: false });
          return;
        }
        const prevTracker = playerTrackerRef.current;
        const prevProc = playerProcRef.current;
        playerTrackerRef.current = null;
        playerProcRef.current = null;
        await stopActivePlayback(prevTracker, prevProc);
        const totalEps = info?.episodes?.[mode]?.length || info?.totalEpisodes || 0;
        const existingProg = info?.id ? getWatchProgress(info.id, ep.number) : null;
        const existingHist = info?.id ? getHistory().find((h) => h.id === info.id && h.episode === ep.number) : void 0;
        const baseWatchTime = playOpts?.forceRestart ? 0 : existingProg?.watchTime || existingHist?.watchTime || 0;
        const baseDuration = playOpts?.forceRestart ? 0 : existingProg?.duration || existingHist?.duration || 0;
        const startTime = playOpts?.forceRestart ? 0 : playOpts?.startTime !== void 0 ? playOpts.startTime : shouldResumeAt(baseWatchTime, baseDuration);
        const histEntry = info?.id ? {
          id: info.id,
          title,
          episode: ep.number,
          timestamp: Date.now(),
          category: mode,
          watchTime: startTime > 0 ? startTime : baseWatchTime,
          duration: baseDuration,
          totalEpisodes: totalEps,
          anilistId: info.anilistId ? Number(info.anilistId) || void 0 : void 0,
          malId: info.malId || malId || void 0
        } : null;
        playingMetaRef.current = histEntry;
        setPlayingProviders(providers);
        setPlayingProviderIndex(0);
        setPlayingAttempts(attempts);
        setPlayingEp(ep.number);
        setPlayingPaused(false);
        navigate("playing");
        await launchProviderPlayback({
          provider: providers[0],
          providerIndex: 0,
          providerList: providers,
          attempts,
          settings,
          epNo: ep.number,
          malId,
          animeTitle: title,
          mode,
          startTime,
          initialWatchTime: startTime > 0 ? startTime : baseWatchTime,
          initialDuration: baseDuration,
          watchParty: playOpts?.watchParty,
          onProcess: (p) => {
            playerProcRef.current = p;
          },
          onTracker: (t) => {
            playerTrackerRef.current = t;
          },
          onProgress: (st) => {
            if (histEntry) persistPlaybackProgress(histEntry, st, false);
          },
          onPlaybackClose: (st) => {
            if (histEntry) persistPlaybackProgress(histEntry, st, true);
          },
          onProviderSwitch: (idx) => setPlayingProviderIndex(idx),
          onStatus: (msg, type, loading = false) => setStatus({ message: msg, type, loading })
        });
        if (histEntry) {
          saveToHistory(histEntry);
          setHistory(getHistory());
          if (isLoggedIn()) {
            void syncToCloud2(histEntry).then((ok) => {
              if (ok) setSyncMessage("Synced to cloud");
            });
          }
        }
      } catch (err) {
        setStatus({ message: `Playback error: ${err.message}`, type: "error", loading: false });
      }
    },
    [animeInfo, audioType, selectedAnime, settings, navigate, persistPlaybackProgress]
  );
  const handleResumeHistory = useCallback(async (entry) => {
    setStatus({ message: `Loading "${entry.title}"\u2026`, type: "info", loading: true });
    try {
      const info = await fetchAnimeInfo(entry.id);
      const mode = entry.category === "dub" ? "dub" : "sub";
      setSelectedAnime({ id: entry.id, label: entry.title, imageUrl: info.poster });
      setAnimeInfo(info);
      setAudioType(mode);
      const eps = info.episodes?.[mode] || info.episodes?.sub || [];
      const prog = getWatchProgress(entry.id, entry.episode) || (entry.watchTime || entry.duration ? { watchTime: entry.watchTime || 0, duration: entry.duration || 0 } : null);
      const watchTime = prog?.watchTime || 0;
      const duration = prog?.duration || 0;
      const pct = prog ? getWatchPercentage(watchTime, duration) : 0;
      const totalKnown = Math.max(eps.length, info.totalEpisodes || 0, entry.totalEpisodes || 0);
      const hasNext = entry.episode < eps.length || totalKnown > 0 && entry.episode < totalKnown;
      if (pct >= 90) {
        setAutoAdvanceData({
          currentEp: entry.episode,
          nextEp: hasNext ? entry.episode + 1 : null,
          pct,
          watchTime,
          duration,
          mode
        });
        navigate("auto-advance");
        setStatus({
          message: `Episode ${entry.episode} is ${pct}% watched (${formatTimestamp(watchTime)})`,
          type: "info",
          loading: false
        });
      } else {
        const resumeAt = shouldResumeAt(watchTime, duration);
        if (resumeAt > 0) {
          setStatus({
            message: `Resuming ${entry.title} Ep ${entry.episode} from ${formatTimestamp(resumeAt)}\u2026`,
            type: "success",
            loading: true
          });
        }
        await playEpisode({ number: entry.episode }, info, mode, { startTime: resumeAt });
      }
    } catch (err) {
      setStatus({ message: `Failed to load history item: ${err.message}`, type: "error", loading: false });
    }
  }, [navigate, playEpisode]);
  const handleRandomAnime = useCallback(async () => {
    setStatus({ message: "Rolling random anime\u2026", type: "info", loading: true });
    try {
      const data = await getJson("/api/aniwatch?action=random");
      const pick = data?.randomAnime;
      if (!pick) {
        setStatus({ message: "Could not find random anime", type: "warning", loading: false });
        return;
      }
      await openAnimeWorkspace({ id: pick.id, label: pick.name, imageUrl: pick.poster });
    } catch (err) {
      setStatus({ message: `Random failed: ${err.message}`, type: "error", loading: false });
    }
  }, [openAnimeWorkspace]);
  const fetchBrowse = useCallback(
    async (cat, opts = {}) => {
      const p = opts.page ?? 1;
      const g = opts.genre ?? browseGenre;
      const s = opts.season ?? browseSeason;
      const y = opts.year ?? browseYear;
      const srt = opts.sort ?? browseSort;
      setStatus({ message: `Loading ${cat} (page ${p})\u2026`, type: "info", loading: true });
      try {
        let url = `/api/aniwatch?action=browse&category=${encodeURIComponent(cat)}&page=${p}`;
        if (cat === "genre") url += `&genre=${encodeURIComponent(g)}&sort=${encodeURIComponent(srt)}`;
        else if (cat === "season") url += `&season=${encodeURIComponent(s)}&year=${encodeURIComponent(y)}`;
        const data = await getJson(url);
        const items = data?.animes || [];
        if (!items.length) {
          setStatus({ message: `No anime found for ${cat} (page ${p})`, type: "warning", loading: false });
          return;
        }
        setBrowseAnimes(items);
        setBrowseCategory(cat);
        setBrowsePage(data?.currentPage || p);
        setBrowseSource(data?.provider || "auto");
        navigate("browse-results");
        setStatus({ message: `Loaded ${items.length} titles (Page ${p})`, type: "success", loading: false });
      } catch (err) {
        setStatus({ message: `Browse failed: ${err.message}`, type: "error", loading: false });
      }
    },
    [browseGenre, browseSeason, browseYear, browseSort, navigate]
  );
  useEffect9(() => {
    if (downloadQueue.some((t) => t.status === "downloading")) return;
    const nextIdx = downloadQueue.findIndex((t) => t.status === "pending");
    if (nextIdx === -1) return;
    const task = downloadQueue[nextIdx];
    setDownloadQueue(
      (prev) => prev.map((t, idx) => idx === nextIdx ? { ...t, status: "downloading", message: "Resolving stream\u2026" } : t)
    );
    executeDownloadTask(task, settings, (patch) => {
      setDownloadQueue((prev) => prev.map((t, idx) => idx === nextIdx ? { ...t, ...patch } : t));
    });
  }, [downloadQueue, settings]);
  const enqueueDownloads = useCallback(
    (eps) => {
      const title = getAnimeDisplayTitle(animeInfo) || selectedAnime?.label || "Anime";
      const anilistId = animeInfo?.anilistId ? String(animeInfo.anilistId) : String(animeInfo?.id || "").replace(/^anilist::/, "");
      const tasks = eps.map((ep) => ({
        id: ep.episodeId || ep.id,
        anilistId,
        malId: animeInfo?.malId,
        animeTitle: title,
        episodeNumber: ep.number,
        audioMode: audioType,
        status: "pending",
        progress: 0,
        message: "Queued",
        titles: animeInfo?.titles || { english: title, romaji: animeInfo?.jname || title },
        year: animeInfo?.year
      }));
      setDownloadQueue((prev) => [...prev, ...tasks]);
      setStatus({ message: `Queued ${tasks.length} download(s)`, type: "success", loading: false });
      navigate("downloads");
    },
    [animeInfo, selectedAnime, audioType, navigate]
  );
  const toggleMyListItem = useCallback((item) => {
    if (!item.id) return;
    if (isInMyList(item.id)) {
      setMyList(removeFromMyList(item.id));
      setStatus({ message: `Removed "${item.label}" from My List`, type: "info", loading: false });
    } else {
      setMyList(
        addToMyList({
          id: item.id,
          title: item.label,
          poster: item.imageUrl,
          format: item.meta?.format,
          year: item.meta?.year,
          addedAt: Date.now()
        })
      );
      setStatus({ message: `Saved "${item.label}" to My List`, type: "success", loading: false });
    }
  }, []);
  const handleManualLogin = useCallback(async (uid) => {
    setStatus({ message: "Verifying account\u2026", type: "info", loading: true });
    try {
      const res = await verifyFirebaseUser2(uid);
      const uname = res.username || "AnimeFan";
      saveAuth(uname, uid);
      setLoggedIn(true);
      setUsername(uname);
      if (res.photoUrl) setUserPhotoUrl(res.photoUrl);
      replaceTop("profile");
      setStatus({ message: `Signed in as ${uname}`, type: "success", loading: false });
      mergeCloudHistory2().then(({ message }) => {
        setSyncMessage(message);
        setHistory(getHistory());
      });
    } catch {
      saveAuth("AnimeFan", uid);
      setLoggedIn(true);
      setUsername("AnimeFan");
      replaceTop("profile");
      setStatus({ message: "Signed in (offline)", type: "warning", loading: false });
    }
  }, [replaceTop]);
  const handleStartOAuth = useCallback(() => {
    setStatus({ message: "Opening browser for NyAnime login\u2026", type: "info", loading: true });
    navigate("login-waiting");
    stopLoginServerRef.current?.();
    stopLoginServerRef.current = startOAuthLoopbackServer2({
      onPortReady: (p) => setOauthPort(p),
      onStatus: (msg, loading) => setStatus({ message: msg, type: "info", loading }),
      onSuccess: async (data) => {
        saveAuth(data.username, data.token, data.idToken, data.refreshToken);
        setLoggedIn(true);
        setUsername(data.username);
        replaceTop("profile");
        setStatus({ message: `Welcome, ${data.username}!`, type: "success", loading: false });
        const syncRes = await mergeCloudHistory2();
        setSyncMessage(syncRes.message);
        setHistory(getHistory());
      },
      onError: (msg) => setStatus({ message: msg, type: "error", loading: false }),
      onTimeout: () => {
        setStatus({ message: "Browser login timed out", type: "warning", loading: false });
        goBack();
      }
    });
  }, [navigate, replaceTop, goBack]);
  const executePaletteCommand = useCallback(
    (cmdId) => {
      setShowPalette(false);
      switch (cmdId) {
        case "home":
          switchTab("home");
          break;
        case "search":
          switchTab("search");
          break;
        case "trending":
          setBrowseCategoryTitle("Trending Now");
          fetchBrowse("trending", { page: 1 });
          break;
        case "popular":
          setBrowseCategoryTitle("Popular This Season");
          fetchBrowse("popular-season", { page: 1 });
          break;
        case "airing":
          setBrowseCategoryTitle("Currently Airing");
          fetchBrowse("airing", { page: 1 });
          break;
        case "top-rated":
          setBrowseCategoryTitle("Top Rated");
          fetchBrowse("top-rated", { page: 1 });
          break;
        case "genre":
          getJson("/api/aniwatch?action=genres").then((d) => {
            setGenresList(d?.genres || []);
            setBrowseSource(d?.provider || "auto");
            navigate("browse-genre");
          }).catch((e) => setStatus({ message: e.message, type: "error", loading: false }));
          break;
        case "season":
          navigate("browse-season");
          break;
        case "continue":
          switchTab("continue");
          break;
        case "mylist":
          switchTab("mylist");
          break;
        case "downloads":
          switchTab("downloads");
          break;
        case "random":
          handleRandomAnime();
          break;
        case "profile":
          switchTab("profile");
          break;
        case "settings":
          switchTab("settings");
          break;
        case "help":
          setShowHelp(true);
          break;
        case "quit":
          handleCleanExit();
          break;
      }
    },
    [switchTab, fetchBrowse, navigate, handleRandomAnime, handleCleanExit]
  );
  useInput10((input, key) => {
    if (showPalette || showHelp || isTyping) return;
    if (input === ":" || key.ctrl && input === "p") {
      setShowPalette(true);
      return;
    }
    if (input === "?") {
      setShowHelp(true);
      return;
    }
    if (input === "q") {
      handleCleanExit();
      return;
    }
    if (input === "i" && layout.mode === "compact") {
      setShowInspectorDrawer((v) => !v);
      return;
    }
  });
  const overlaysActive = showPalette || showHelp;
  const prevOverlaysRef = useRef6(false);
  useEffect9(() => {
    setOverlayOpen(overlaysActive);
    if (prevOverlaysRef.current && !overlaysActive) {
      setTimeout(() => artworkRedrawBus.emit("redraw"), 20).unref?.();
    }
    prevOverlaysRef.current = overlaysActive;
    return () => {
      setOverlayOpen(false);
    };
  }, [overlaysActive]);
  const activeDownloads = downloadQueue.filter((t) => t.status === "pending" || t.status === "downloading").length;
  const searchListItems = searchResults.map((a) => ({
    id: a.id,
    label: getAnimeDisplayTitle(a),
    badge: a.averageScore ? `\u2605 ${a.averageScore}%` : a.format || void 0,
    imageUrl: a.poster || a.artwork,
    meta: a
  }));
  const browseListItems = browseAnimes.map((a) => ({
    id: a.id,
    label: getAnimeDisplayTitle(a),
    badge: a.averageScore ? `\u2605 ${a.averageScore}%` : a.format || void 0,
    imageUrl: a.poster || a.artwork,
    meta: a
  }));
  const historyListItems = history.map((h) => {
    const prog = getWatchProgress(h.id, h.episode);
    const watchTime = prog?.watchTime || h.watchTime || 0;
    const duration = prog?.duration || h.duration || 0;
    const pct = getWatchPercentage(watchTime, duration);
    const posLabel = watchTime > 2 ? ` \xB7 ${formatTimestamp(watchTime)}${pct > 0 ? ` (${pct}%)` : ""}` : pct > 0 ? ` \xB7 ${pct}%` : "";
    return {
      id: h.id,
      value: h.id,
      label: h.title,
      badge: `Ep ${h.episode} \xB7 ${h.category.toUpperCase()}${posLabel}`
    };
  });
  const myListItems = myList.map((m) => ({
    id: m.id,
    value: m.id,
    label: m.title,
    badge: [m.format, m.year].filter(Boolean).join(" \xB7 "),
    imageUrl: m.poster
  }));
  if (isExiting) {
    return /* @__PURE__ */ React17.createElement(Box17, { flexDirection: "column", paddingX: 1, height: layout.rows, justifyContent: "center", alignItems: "center" }, /* @__PURE__ */ React17.createElement(ExitSplash, { animations: settings.animations, onDone: () => exit() }));
  }
  return /* @__PURE__ */ React17.createElement(Box17, { flexDirection: "column", paddingX: 1, height: Math.max(12, layout.rows - 1) }, /* @__PURE__ */ React17.createElement(Box17, { flexShrink: 0 }, /* @__PURE__ */ React17.createElement(
    CockpitHeader,
    {
      sectionTitle: getSectionTitle(screen, animeInfo),
      layout,
      loggedIn,
      username,
      activeDownloads,
      version,
      animations: settings.animations,
      isHome: screen === "home",
      onBack: screen !== "home" ? goBack : void 0,
      onSearch: screen !== "search" ? () => switchTab("search") : void 0,
      onOpenHelp: () => setShowHelp((v) => !v)
    }
  )), showPalette ? /* @__PURE__ */ React17.createElement(Box17, { justifyContent: "center", marginY: 1 }, /* @__PURE__ */ React17.createElement(
    CommandPalette,
    {
      width: layout.contentWidth,
      onExecute: executePaletteCommand,
      onClose: () => setShowPalette(false)
    }
  )) : null, showHelp ? /* @__PURE__ */ React17.createElement(Box17, { justifyContent: "center", marginY: 1 }, /* @__PURE__ */ React17.createElement(HelpOverlay, { width: layout.contentWidth, onClose: () => setShowHelp(false) })) : null, !overlaysActive ? /* @__PURE__ */ React17.createElement(Box17, { marginTop: 0, flexGrow: 1, flexShrink: 1, flexDirection: "column", overflow: "hidden" }, screen === "home" && /* @__PURE__ */ React17.createElement(
    HomeHubScreen,
    {
      layout,
      history,
      trending: trendingFeed,
      loadingFeed,
      showInspectorDrawer,
      isFocused: !overlaysActive,
      settings,
      loggedIn,
      username,
      activeDownloads,
      isInMyListFn: isInMyList,
      onSelectAnime: (item) => openAnimeWorkspace(item),
      onResumeHistory: handleResumeHistory,
      onQuickAction: (act) => {
        if (act === "random") handleRandomAnime();
        else if (act === "search") switchTab("search");
        else if (act === "browse") switchTab("browse");
        else if (act === "continue") switchTab("continue");
        else if (act === "mylist") switchTab("mylist");
        else if (act === "downloads") switchTab("downloads");
        else if (act === "profile") switchTab("profile");
        else if (act === "settings") switchTab("settings");
        else if (act === "help") setShowHelp(true);
        else if (act === "quit") handleCleanExit();
      },
      onToggleMyListItem: toggleMyListItem
    }
  ), screen === "search" && /* @__PURE__ */ React17.createElement(
    SearchScreen,
    {
      layout,
      initialQuery,
      results: searchListItems,
      searching,
      searchError,
      isFocused: !overlaysActive,
      showInspectorDrawer,
      isInMyListFn: isInMyList,
      onSearch: handleSearch,
      onSelectAnime: (item) => openAnimeWorkspace(item),
      onToggleMyListItem: toggleMyListItem,
      onBack: goBack,
      onInputFocusChange: setIsTyping
    }
  ), screen === "browse-category" && /* @__PURE__ */ React17.createElement(
    SelectableList,
    {
      items: BROWSE_CATEGORIES,
      onSelect: async (item) => {
        const cat = item.value || "trending";
        setBrowseCategoryTitle(item.label);
        if (cat === "surprise") {
          handleRandomAnime();
        } else if (cat === "genre") {
          setStatus({ message: "Loading genres\u2026", type: "info", loading: true });
          try {
            const data = await getJson("/api/aniwatch?action=genres");
            setGenresList(data?.genres || []);
            setBrowseSource(data?.provider || "auto");
            navigate("browse-genre");
            setStatus({ message: "Select a genre", type: "info", loading: false });
          } catch (e) {
            setStatus({ message: e.message, type: "error", loading: false });
          }
        } else if (cat === "season") {
          navigate("browse-season");
        } else {
          fetchBrowse(cat, { page: 1 });
        }
      },
      onBack: goBack,
      title: `${GLYPHS.bullet} Browse Catalog`,
      subtitle: "Select a feed, genre, or season",
      accentColor: theme.violet,
      width: layout.contentWidth,
      maxRows: layout.listRows,
      focused: !overlaysActive,
      enableFilter: false
    }
  ), screen === "browse-genre" && /* @__PURE__ */ React17.createElement(
    SelectableList,
    {
      items: genresList.map((g) => ({ value: g, label: g, icon: GLYPHS.bullet })),
      onSelect: (item) => {
        const g = item.value || item.label;
        setBrowseGenre(g);
        setBrowseCategoryTitle(`Genre: ${g}`);
        fetchBrowse("genre", { genre: g, sort: "popularity", page: 1 });
      },
      onBack: goBack,
      title: `Browse by Genre (${browseSource || "auto"})`,
      accentColor: theme.sakura,
      width: layout.contentWidth,
      maxRows: layout.listRows,
      focused: !overlaysActive,
      onFilterFocusChange: setIsTyping
    }
  ), screen === "browse-season" && /* @__PURE__ */ React17.createElement(
    SelectableList,
    {
      items: SEASON_OPTIONS,
      onSelect: (item) => {
        const [s, yStr] = (item.value || "SPRING-2026").split("-");
        const y = parseInt(yStr, 10) || 2026;
        setBrowseSeason(s);
        setBrowseYear(y);
        setBrowseCategoryTitle(`${s} ${y}`);
        fetchBrowse("season", { season: s, year: y, page: 1 });
      },
      onBack: goBack,
      title: "Select Season & Year",
      accentColor: theme.amber,
      width: layout.contentWidth,
      maxRows: layout.listRows,
      focused: !overlaysActive,
      enableFilter: false
    }
  ), screen === "browse-results" && /* @__PURE__ */ React17.createElement(
    BrowseResultsScreen,
    {
      layout,
      title: browseCategoryTitle,
      items: browseListItems,
      page: browsePage,
      source: browseSource,
      canSort: browseCategory === "genre",
      isFocused: !overlaysActive,
      showInspectorDrawer,
      isInMyListFn: isInMyList,
      onSelectAnime: (item) => openAnimeWorkspace(item),
      onNextPage: () => fetchBrowse(browseCategory, { page: browsePage + 1 }),
      onPrevPage: () => browsePage > 1 && fetchBrowse(browseCategory, { page: browsePage - 1 }),
      onSortToggle: () => {
        const sorts = ["popularity", "score", "trending", "title"];
        const next = sorts[(sorts.indexOf(browseSort) + 1) % sorts.length];
        setBrowseSort(next);
        fetchBrowse("genre", { genre: browseGenre, sort: next, page: 1 });
      },
      onToggleMyListItem: toggleMyListItem,
      onBack: goBack
    }
  ), screen === "anime-workspace" && animeInfo && /* @__PURE__ */ React17.createElement(
    AnimeWorkspaceScreen,
    {
      layout,
      animeInfo,
      audioType,
      history,
      settings,
      inMyList: isInMyList(animeInfo.id),
      isFocused: !overlaysActive,
      onToggleAudio: () => setAudioType((a) => a === "sub" ? "dub" : "sub"),
      onPlayEpisode: (ep) => playEpisode(ep),
      onWatchParty: (ep) => playEpisode(ep, animeInfo, audioType, { watchParty: true }),
      onDownloadEpisode: (ep) => enqueueDownloads([ep]),
      onDownloadAll: (eps) => enqueueDownloads(eps),
      onToggleMyList: () => {
        toggleMyListItem({
          id: animeInfo.id,
          label: getAnimeDisplayTitle(animeInfo),
          imageUrl: animeInfo.poster,
          meta: animeInfo
        });
      },
      onPlayTrailer: () => {
        const res = launchTrailer(animeInfo, settings);
        setStatus({ message: res.message, type: res.ok ? "success" : "error", loading: false });
      },
      onBack: goBack
    }
  ), screen === "playing" && /* @__PURE__ */ React17.createElement(
    PlayingScreen,
    {
      layout,
      animeTitle: getAnimeDisplayTitle(animeInfo) || selectedAnime?.label || "Anime",
      episodeNumber: playingEp,
      paused: playingPaused,
      providers: playingProviders,
      providerIndex: playingProviderIndex,
      isFocused: !overlaysActive,
      animations: settings.animations,
      onAction: (act) => {
        if (act === "back") {
          const t = playerTrackerRef.current;
          const p = playerProcRef.current;
          playerTrackerRef.current = null;
          playerProcRef.current = null;
          void stopActivePlayback(t, p);
          goBack();
        } else if (act === "pause") {
          if (playerProcRef.current?.pid && process.platform !== "win32") {
            try {
              process.kill(playerProcRef.current.pid, playingPaused ? "SIGCONT" : "SIGSTOP");
              setPlayingPaused((p) => !p);
            } catch {
            }
          }
        } else if (act === "next") {
          void playEpisode({ number: playingEp + 1 });
        } else if (act === "prev") {
          if (playingEp > 1) {
            void playEpisode({ number: playingEp - 1 });
          }
        } else if (act === "download") {
          enqueueDownloads([{ number: playingEp }]);
        } else if (act === "provider" && playingProviders.length > 1) {
          const prevTracker = playerTrackerRef.current;
          const prevProc = playerProcRef.current;
          const prevState = prevTracker?.getState();
          playerTrackerRef.current = null;
          playerProcRef.current = null;
          const gen = ++switchGenRef.current;
          const nextIdx = (playingProviderIndex + 1) % playingProviders.length;
          const nextProv = playingProviders[nextIdx];
          setPlayingProviderIndex(nextIdx);
          setStatus({
            message: `Switching to ${nextProv?.name || "next provider"} (${nextIdx + 1}/${playingProviders.length})...`,
            type: "info",
            loading: true
          });
          const meta = playingMetaRef.current;
          void stopActivePlayback(prevTracker, prevProc).then((stoppedState) => {
            if (switchGenRef.current !== gen) return;
            const resumeState = stoppedState || prevState;
            void launchProviderPlayback({
              provider: nextProv,
              providerIndex: nextIdx,
              providerList: playingProviders,
              attempts: playingAttempts,
              settings,
              epNo: playingEp,
              malId: animeInfo?.malId,
              animeTitle: getAnimeDisplayTitle(animeInfo) || "Anime",
              mode: audioType,
              startTime: resumeState?.watchTime ? shouldResumeAt(resumeState.watchTime, resumeState.duration) : 0,
              initialWatchTime: resumeState?.watchTime || 0,
              initialDuration: resumeState?.duration || 0,
              onProcess: (p) => {
                if (switchGenRef.current === gen) playerProcRef.current = p;
              },
              onTracker: (t) => {
                if (switchGenRef.current === gen) playerTrackerRef.current = t;
              },
              onProgress: (st) => {
                if (switchGenRef.current === gen && meta) persistPlaybackProgress(meta, st, false);
              },
              onPlaybackClose: (st) => {
                if (switchGenRef.current === gen && meta) persistPlaybackProgress(meta, st, true);
              },
              onProviderSwitch: (idx) => {
                if (switchGenRef.current === gen) setPlayingProviderIndex(idx);
              },
              onStatus: (msg, type, loading = false) => {
                if (switchGenRef.current === gen) setStatus({ message: msg, type, loading });
              }
            });
          });
        }
      }
    }
  ), screen === "continue" && /* @__PURE__ */ React17.createElement(
    SplitListScreen,
    {
      layout,
      title: `${GLYPHS.play} Continue Watching`,
      subtitle: "Enter: open workspace \xB7 /: filter",
      accentColor: theme.mint,
      items: historyListItems,
      isFocused: !overlaysActive,
      showInspectorDrawer,
      isInMyListFn: isInMyList,
      onSelect: (item) => {
        const entry = history.find((h) => h.id === item.id);
        if (entry) handleResumeHistory(entry);
      },
      onBack: goBack,
      emptyText: "No watch history yet."
    }
  ), screen === "mylist" && /* @__PURE__ */ React17.createElement(
    SplitListScreen,
    {
      layout,
      title: `${GLYPHS.starFull} My List (${myList.length})`,
      subtitle: "Enter: open workspace \xB7 m: remove",
      accentColor: theme.amber,
      items: myListItems,
      isFocused: !overlaysActive,
      showInspectorDrawer,
      isInMyListFn: isInMyList,
      onSelect: (item) => openAnimeWorkspace(item),
      onAction: (act, item) => {
        if (act === "m") toggleMyListItem(item);
      },
      onBack: goBack,
      emptyText: "My List is empty. Press 'm' on any anime to bookmark it."
    }
  ), screen === "downloads" && /* @__PURE__ */ React17.createElement(
    DownloadsScreen,
    {
      layout,
      queue: downloadQueue,
      isFocused: !overlaysActive,
      onClearCompleted: () => setDownloadQueue((q) => q.filter((t) => t.status === "pending" || t.status === "downloading")),
      onBack: goBack
    }
  ), screen === "profile" && /* @__PURE__ */ React17.createElement(
    ProfileScreen,
    {
      layout,
      loggedIn,
      username,
      userPhotoUrl,
      syncMessage,
      isFocused: !overlaysActive,
      onAction: async (act) => {
        if (act === "back") goBack();
        else if (act === "login") handleStartOAuth();
        else if (act === "manual") navigate("login-token");
        else if (act === "logout") {
          logoutAuth();
          setLoggedIn(false);
          setUsername("");
          setUserPhotoUrl(null);
          setStatus({ message: "Logged out", type: "info", loading: false });
        } else if (act === "sync") {
          setStatus({ message: "Syncing with cloud\u2026", type: "info", loading: true });
          const res = await mergeCloudHistory2();
          setHistory(getHistory());
          setSyncMessage(res.message);
          setStatus({ message: res.message, type: "success", loading: false });
        }
      }
    }
  ), screen === "login-waiting" && /* @__PURE__ */ React17.createElement(
    LoginWaitingScreen,
    {
      layout,
      port: oauthPort,
      isFocused: !overlaysActive,
      onCancel: () => {
        stopLoginServerRef.current?.();
        goBack();
      }
    }
  ), screen === "login-token" && /* @__PURE__ */ React17.createElement(
    ManualLoginScreen,
    {
      layout,
      isFocused: !overlaysActive,
      onSubmit: handleManualLogin,
      onCancel: goBack
    }
  ), screen === "settings" && /* @__PURE__ */ React17.createElement(
    SettingsScreen,
    {
      layout,
      settings,
      isFocused: !overlaysActive,
      onUpdate: (next) => {
        setSettings(next);
        saveAppSettings(next);
        setStatus({ message: "Settings saved", type: "success", loading: false });
      },
      onBack: goBack
    }
  ), screen === "auto-advance" && autoAdvanceData && /* @__PURE__ */ React17.createElement(
    SelectableList,
    {
      items: [
        {
          value: "resume",
          label: `Resume Episode ${autoAdvanceData.currentEp} at ${formatTimestamp(autoAdvanceData.watchTime)} (${autoAdvanceData.pct}%)`,
          icon: GLYPHS.play
        },
        autoAdvanceData.nextEp !== null ? { value: "next", label: `Start Next Episode ${autoAdvanceData.nextEp}`, icon: GLYPHS.bolt } : { value: "restart", label: `Restart Episode ${autoAdvanceData.currentEp} from 0:00`, icon: GLYPHS.bolt },
        { value: "workspace", label: "Open Anime Workspace", icon: GLYPHS.bullet }
      ],
      onSelect: (item) => {
        if (item.value === "resume") {
          void playEpisode(
            { number: autoAdvanceData.currentEp },
            animeInfo,
            autoAdvanceData.mode,
            { startTime: shouldResumeAt(autoAdvanceData.watchTime, autoAdvanceData.duration) }
          );
        } else if (item.value === "next" && autoAdvanceData.nextEp !== null) {
          void playEpisode(
            { number: autoAdvanceData.nextEp },
            animeInfo,
            autoAdvanceData.mode,
            { forceRestart: true }
          );
        } else if (item.value === "restart") {
          void playEpisode(
            { number: autoAdvanceData.currentEp },
            animeInfo,
            autoAdvanceData.mode,
            { forceRestart: true }
          );
        } else {
          replaceTop("anime-workspace");
        }
      },
      onBack: goBack,
      title: `Episode ${autoAdvanceData.currentEp} is ${autoAdvanceData.pct}% watched \u2014 ${getAnimeDisplayTitle(animeInfo)}`,
      accentColor: theme.cyan,
      width: layout.contentWidth,
      maxRows: 6,
      focused: !overlaysActive,
      enableFilter: false
    }
  )) : null, /* @__PURE__ */ React17.createElement(Box17, { flexShrink: 0 }, /* @__PURE__ */ React17.createElement(
    KeybindFooter,
    {
      status,
      hints: getFooterHints(screen, layout.mode),
      layout,
      animations: settings.animations,
      onHelp: () => setShowHelp((v) => !v),
      onQuit: handleCleanExit
    }
  )));
}

// cli-terminal.tsx
var VERSION = "unknown";
try {
  if (true) {
    VERSION = "8.3.2";
  } else {
    const pkgPath = path8.join(path8.dirname(fileURLToPath(import.meta.url)), "package.json");
    if (fs.existsSync(pkgPath)) {
      VERSION = JSON.parse(fs.readFileSync(pkgPath, "utf8")).version;
    }
  }
} catch {
}
function parseInitialQuery(argv) {
  const qIdx = argv.indexOf("--query");
  if (qIdx !== -1 && argv[qIdx + 1]) {
    return argv[qIdx + 1].trim();
  }
  const filtered = argv.filter((a) => !a.startsWith("-"));
  return filtered.join(" ").trim();
}
var isMain = Boolean(process.argv[1]) && (path8.resolve(process.argv[1]) === fileURLToPath(import.meta.url) || process.argv[1].endsWith("cli-terminal-fallback.mjs") || process.argv[1].endsWith("cli-terminal.tsx"));
if (isMain) {
  const initialQuery = parseInitialQuery(process.argv.slice(2));
  const useAltScreen = Boolean(process.stdout.isTTY);
  const enableMouse = Boolean(process.stdout.isTTY && process.stdin.isTTY);
  const { stdin: filteredStdin, cleanup: cleanupMouseStdin } = createMouseFilteredStdin(process.stdin);
  if (useAltScreen) {
    process.stdout.write("\x1B[?1049h\x1B[2J\x1B[H");
  }
  let restored = false;
  const restoreTerminal = () => {
    if (restored) return;
    restored = true;
    cleanupMouseStdin();
    if (enableMouse) {
      process.stdout.write("\x1B[?1006l\x1B[?1000l");
    }
    if (useAltScreen) {
      process.stdout.write("\x1B[?1049l");
    }
  };
  const instance = render(
    /* @__PURE__ */ React18.createElement(TerminalInfoProvider, null, /* @__PURE__ */ React18.createElement(App, { version: VERSION, initialQuery })),
    { stdin: filteredStdin, incrementalRendering: true }
  );
  instance.waitUntilExit().then(() => {
    try {
      instance.clear();
    } catch {
    }
    restoreTerminal();
    process.exit(0);
  });
  process.on("exit", () => {
    try {
      instance.clear();
    } catch {
    }
    restoreTerminal();
  });
  process.on("SIGINT", () => {
    quitBus.emit("quit");
    setTimeout(() => {
      try {
        instance.clear();
      } catch {
      }
      restoreTerminal();
      process.exit(130);
    }, 300).unref();
  });
  process.on("SIGTERM", () => {
    quitBus.emit("quit");
    setTimeout(() => {
      try {
        instance.clear();
      } catch {
      }
      restoreTerminal();
      process.exit(143);
    }, 300).unref();
  });
}
export {
  quitBus
};
