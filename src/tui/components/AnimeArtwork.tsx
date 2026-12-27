import fs from 'node:fs';
import { createRequire } from 'node:module';
import React, { useContext, useEffect, useState } from 'react';
import { Box, Text } from 'ink';
import Picture, { TerminalInfoContext } from 'ink-picture';
import { API_BASE, getAnimeImageUrl } from '../../services/api.js';
import { getArtworkCachePath } from '../../services/storage.js';
import { GLYPHS, NO_COLOR_MODE, theme } from '../theme.js';
import { artworkRedrawBus, registerPixelPoster } from './AnimeEffects.js';

interface AnimeArtworkProps {
  title: string;
  imageUrl?: string;
  width?: number;
  height?: number;
}

const IMAGE_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36',
  Accept: 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8,*/*;q=0.5',
  Referer: 'https://anilist.co/',
};

let sharpLoader: any = null;
function getSharp(): any {
  if (sharpLoader !== null) return sharpLoader || null;
  try {
    const req = createRequire(import.meta.url);
    try {
      sharpLoader = req('sharp');
    } catch {
      const picEntry = req.resolve('ink-picture');
      sharpLoader = createRequire(picEntry)('sharp');
    }
  } catch {
    sharpLoader = false;
  }
  return sharpLoader || null;
}

export function isValidImageBuffer(buf: Buffer): boolean {
  if (!buf || buf.length < 16) return false;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return true;
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) {
    return true;
  }
  return false;
}

async function fetchImageBuffer(url: string): Promise<Buffer | null> {
  const candidates = [url, `${API_BASE}/api/image?url=${encodeURIComponent(url)}`];
  for (const target of candidates) {
    try {
      const res = await fetch(target, {
        headers: target === url ? IMAGE_HEADERS : undefined,
        signal: AbortSignal.timeout(7000),
      });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (isValidImageBuffer(buf)) return buf;
    } catch {}
  }
  return null;
}

const ASCII_RAMP = ' .:-=+*#%@';

async function renderPosterLines(filePath: string, maxCols: number, maxRows: number): Promise<string[] | null> {
  const sharp = getSharp();
  if (!sharp) return null;
  try {
    const img = sharp(filePath, { failOn: 'none' });
    const targetW = Math.max(8, maxCols);
    const targetH = Math.max(6, maxRows * 2);

    const { data, info } = await img
      .resize(targetW, targetH, {
        fit: 'cover',
        position: 'attention',
        kernel: 'lanczos3',
      })
      .sharpen({ sigma: 0.9, m1: 1.0, m2: 1.8 })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const lines: string[] = [];
    for (let y = 0; y < info.height - 1; y += 2) {
      let line = '';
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
          const idx = Math.min(ASCII_RAMP.length - 1, Math.floor((lum / 255) * ASCII_RAMP.length));
          line += ta < 40 && ba < 40 ? ' ' : ASCII_RAMP[idx];
          continue;
        }

        if (ta < 40 && ba < 40) {
          line += ' ';
        } else if (ta < 40) {
          line += `\x1b[38;2;${br};${bg};${bb}m▄\x1b[0m`;
        } else if (ba < 40) {
          line += `\x1b[38;2;${tr};${tg};${tb}m▀\x1b[0m`;
        } else {
          line += `\x1b[48;2;${tr};${tg};${tb}m\x1b[38;2;${br};${bg};${bb}m▄\x1b[0m`;
        }
      }
      lines.push(line);
    }
    return lines;
  } catch {
    return null;
  }
}

class ArtworkErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidUpdate(prevProps: { children: React.ReactNode }) {
    if (prevProps.children !== this.props.children && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function getHardwareProtocol(caps: any): 'kitty' | 'iterm2' | 'sixel' | null {
  if (NO_COLOR_MODE || !caps) return null;
  if (process.env.KONSOLE_VERSION && caps.supportsKittyGraphics) return 'kitty';
  if (caps.supportsKittyGraphics) return 'kitty';
  if (caps.supportsITerm2Graphics) return 'iterm2';
  if (caps.supportsSixelGraphics) return 'sixel';
  return null;
}

export function AnimeArtwork({ title, imageUrl, width = 24, height = 11 }: AnimeArtworkProps) {
  const [imgPath, setImgPath] = useState<string | null>(null);
  const [posterLines, setPosterLines] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [, setRedrawTick] = useState(0);

  // Read TerminalInfoContext safely without throwing when rendered standalone in unit tests
  const terminalInfo = useContext(TerminalInfoContext) as any;
  const hwProtocol = getHardwareProtocol(terminalInfo?.capabilities);

  const innerW = Math.max(4, width - 2);
  const innerH = Math.max(3, height - 2);

  // Keep native Kitty / iTerm2 / Sixel posters steady and redraw only on real layout/visibility events
  useEffect(() => {
    if (!hwProtocol || !imgPath) return;
    const unreg = registerPixelPoster(true, hwProtocol);
    const onRedraw = () => setRedrawTick((n) => (n + 1) % 10000);
    artworkRedrawBus.on('redraw', onRedraw);
    return () => {
      unreg();
      artworkRedrawBus.off('redraw', onRedraw);
    };
  }, [hwProtocol, imgPath]);

  useEffect(() => {
    let active = true;

    async function loadFromUrl(url: string): Promise<boolean> {
      const cached = getArtworkCachePath(url);
      let buf: Buffer | null = null;

      if (fs.existsSync(cached)) {
        try {
          const existing = fs.readFileSync(cached);
          if (isValidImageBuffer(existing)) buf = existing;
          else fs.unlinkSync(cached);
        } catch {}
      }

      if (!buf) {
        buf = await fetchImageBuffer(url);
        if (!buf) return false;
        try {
          fs.writeFileSync(cached, buf);
        } catch {}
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

  useEffect(() => {
    if (!imgPath || hwProtocol) {
      setPosterLines(null);
      return;
    }
    let active = true;
    renderPosterLines(imgPath, innerW, innerH).then((lines) => {
      if (active) setPosterLines(lines);
    });
    return () => { active = false; };
  }, [imgPath, hwProtocol, innerW, innerH]);

  if (!title && !imageUrl && !imgPath) {
    return (
      <Box width={width} height={height} flexShrink={0} borderStyle="round" borderColor={theme.slate} justifyContent="center" alignItems="center">
        <Text color={theme.slate}>{GLYPHS.hollow} No Art</Text>
      </Box>
    );
  }

  if (loading && !imgPath) {
    return (
      <Box width={width} height={height} flexShrink={0} borderStyle="round" borderColor={theme.violet} justifyContent="center" alignItems="center">
        <Text color={theme.silver}>Loading art…</Text>
      </Box>
    );
  }

  if (failed || !imgPath) {
    return (
      <Box width={width} height={height} flexShrink={0} borderStyle="round" borderColor={theme.slate} justifyContent="center" alignItems="center">
        <Text color={theme.slate}>No Preview</Text>
      </Box>
    );
  }

  if (hwProtocol) {
    return (
      <Box width={width} height={height} flexShrink={0} borderStyle="round" borderColor={theme.violet}>
        <Box width={innerW} height={innerH} overflow="hidden">
          <ArtworkErrorBoundary
            fallback={
              <Box width={innerW} height={innerH} flexDirection="column" alignItems="center" justifyContent="center">
                {(posterLines || []).map((line, idx) => <Text key={idx}>{line}</Text>)}
              </Box>
            }
          >
            <Picture
              key={`${imgPath}:${hwProtocol}:${innerW}x${innerH}`}
              protocol={hwProtocol}
              src={imgPath}
              height={innerH}
              alt=" "
            />
          </ArtworkErrorBoundary>
        </Box>
      </Box>
    );
  }

  if (posterLines && posterLines.length > 0) {
    return (
      <Box width={width} height={height} flexShrink={0} borderStyle="round" borderColor={theme.violet} flexDirection="column" alignItems="center" justifyContent="center">
        {posterLines.map((line, idx) => (
          <Text key={idx}>{line}</Text>
        ))}
      </Box>
    );
  }

  return (
    <Box width={width} height={height} flexShrink={0} borderStyle="round" borderColor={theme.violet} justifyContent="center" alignItems="center">
      <Text color={theme.silver}>Loading art…</Text>
    </Box>
  );
}
