import type { AnimeSummary } from '../types.js';

export const NO_COLOR_MODE =
  Boolean(process.env.NO_COLOR && process.env.NO_COLOR !== '') || process.env.TERM === 'dumb';

export const theme = {
  sakura: NO_COLOR_MODE ? undefined : '#F472B6',
  pink: NO_COLOR_MODE ? undefined : '#EC4899',
  violet: NO_COLOR_MODE ? undefined : '#8B5CF6',
  purple: NO_COLOR_MODE ? undefined : '#A855F7',
  cyan: NO_COLOR_MODE ? undefined : '#06B6D4',
  blue: NO_COLOR_MODE ? undefined : '#0EA5E9',
  amber: NO_COLOR_MODE ? undefined : '#F59E0B',
  yellow: NO_COLOR_MODE ? undefined : '#FBBF24',
  mint: NO_COLOR_MODE ? undefined : '#22C55E',
  crimson: NO_COLOR_MODE ? undefined : '#EF4444',
  slate: NO_COLOR_MODE ? undefined : '#6B7280',
  silver: NO_COLOR_MODE ? undefined : '#CBD5E1',
  ink: NO_COLOR_MODE ? undefined : '#F9FAFB',
};

export const GRADIENT = ['#8B5CF6', '#0EA5E9', '#EC4899', '#F472B6'];
export const SAKURA_GRADIENT = ['#F472B6', '#C084FC', '#38BDF8', '#F472B6'];

export const ASCII_BANNER = [
  '███╗   ██╗██╗   ██╗       ██████╗██╗     ██╗',
  '████╗  ██║╚██╗ ██╔╝      ██╔════╝██║     ██║',
  '██╔██╗ ██║ ╚████╔╝ █████╗██║     ██║     ██║',
  '██║╚██╗██║  ╚██╔╝  ╚════╝██║     ██║     ██║',
  '██║ ╚████║   ██║         ╚██████╗███████╗██║',
  '╚═╝  ╚═══╝   ╚═╝          ╚═════╝╚══════╝╚═╝',
];

export const NEKO_ART = [
  '   /\\_/\\   ',
  '  ( o.o )  ',
  '   > ^ <   ',
];

export const NEKO_MOODS = {
  idle: '(=^･ω･^=)',
  happy: '(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧',
  loading: '(つ✧ω✧)つ',
  playing: '♪(┌・。・)┌',
  error: '(｡•́︿•̀｡)',
  bye: '(✿◠‿◠)',
};

export const GLYPHS = {
  brand: '✦',
  bolt: '✦',
  cursor: '▸',
  bullet: '◆',
  hollow: '◇',
  starFull: '★',
  starEmpty: '☆',
  play: '▶',
  pause: '⏸',
  download: '⬇',
  check: '✓',
  cross: '✕',
  dotOn: '●',
  dotOff: '○',
};

export function blendHex(a: string, b: string, t: number): string {
  const clamp = Math.max(0, Math.min(1, t));
  const parse = (c: string) => [
    parseInt(c.slice(1, 3), 16),
    parseInt(c.slice(3, 5), 16),
    parseInt(c.slice(5, 7), 16),
  ];
  const [ar, ag, ab] = parse(a);
  const [br, bg, bb] = parse(b);
  const r = Math.round(ar + (br - ar) * clamp);
  const g = Math.round(ag + (bg - ag) * clamp);
  const blue = Math.round(ab + (bb - ab) * clamp);
  return `#${[r, g, blue].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
}

export function gradientColor(index: number, total: number, stops: string[] = GRADIENT): string | undefined {
  if (NO_COLOR_MODE) return undefined;
  if (total <= 1) return stops[0];
  const t = Math.max(0, Math.min(1, index / (total - 1)));
  const scaled = t * (stops.length - 1);
  const idx = Math.min(Math.floor(scaled), stops.length - 2);
  const local = scaled - idx;
  return blendHex(stops[idx], stops[idx + 1], local);
}

export function getAnimeDisplayTitle(a: Partial<AnimeSummary> | any): string {
  if (!a) return 'Untitled';
  if (typeof a.name === 'string' && a.name.trim()) return a.name.trim();
  if (typeof a.title === 'string' && a.title.trim()) return a.title.trim();
  if (a.title && typeof a.title === 'object') {
    return a.title.english || a.title.romaji || a.title.userPreferred || a.title.native || 'Untitled';
  }
  if (a.titles && typeof a.titles === 'object') {
    return a.titles.english || a.titles.romaji || a.titles.native || 'Untitled';
  }
  if (typeof a.jname === 'string' && a.jname.trim()) return a.jname.trim();
  return 'Untitled';
}

export function renderScore(score: number | null | undefined): { glyphs: string; bar: string; text: string } {
  if (score === null || score === undefined || isNaN(Number(score))) {
    return { glyphs: '○○○○○', bar: '░░░░░░░░░░', text: 'N/A' };
  }
  const s = Math.max(0, Math.min(100, Number(score)));
  const outOf5 = (s / 100) * 5;
  const full = Math.floor(outOf5);
  const half = outOf5 - full >= 0.4 ? 1 : 0;
  const empty = Math.max(0, 5 - full - half);
  const glyphs = '★'.repeat(full) + (half ? '◐' : '') + '☆'.repeat(empty);
  const barLen = 10;
  const filledBar = Math.round((s / 100) * barLen);
  const bar = '█'.repeat(filledBar) + '░'.repeat(barLen - filledBar);
  return { glyphs, bar, text: `${Math.round(s)}%` };
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatTimeUntilAiring(seconds: number): string {
  if (!seconds || seconds <= 0) return 'airing soon';
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `in ${d}d ${h}h`;
  if (h > 0) return `in ${h}h ${m}m`;
  return `in ${m}m`;
}

export function wrapText(str: string, maxLen: number): string[] {
  if (!str) return [];
  const clean = str.replace(/<[^>]+>/g, '').replace(/\r\n/g, '\n').replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();
  const words = clean.split(' ');
  const lines: string[] = [];
  let cur = '';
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

export function truncate(str: string, maxLen: number): string {
  if (!str) return '';
  if (maxLen <= 3) return str.slice(0, maxLen);
  return str.length > maxLen ? `${str.slice(0, maxLen - 1)}…` : str;
}
