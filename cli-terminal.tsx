#!/usr/bin/env bun
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { render } from 'ink';
import { TerminalInfoProvider } from 'ink-picture';
import { App, quitBus } from './src/tui/App.js';
import { createMouseFilteredStdin } from './src/tui/hooks/useTerminalMouse.js';

export { quitBus };

declare const __CLI_VERSION__: string | undefined;

let VERSION = 'unknown';
try {
  if (typeof __CLI_VERSION__ !== 'undefined') {
    VERSION = __CLI_VERSION__;
  } else {
    const pkgPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'package.json');
    if (fs.existsSync(pkgPath)) {
      VERSION = JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version;
    }
  }
} catch {}

function parseInitialQuery(argv: string[]): string {
  const qIdx = argv.indexOf('--query');
  if (qIdx !== -1 && argv[qIdx + 1]) {
    return argv[qIdx + 1].trim();
  }
  const filtered = argv.filter((a) => !a.startsWith('-'));
  return filtered.join(' ').trim();
}

const isMain =
  Boolean(process.argv[1]) &&
  (path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) ||
    process.argv[1].endsWith('cli-terminal-fallback.mjs') ||
    process.argv[1].endsWith('cli-terminal.tsx'));

if (isMain) {
  const initialQuery = parseInitialQuery(process.argv.slice(2));
  const useAltScreen = Boolean(process.stdout.isTTY);
  const enableMouse = Boolean(process.stdout.isTTY && process.stdin.isTTY);
  const { stdin: filteredStdin, cleanup: cleanupMouseStdin } = createMouseFilteredStdin(process.stdin);

  if (useAltScreen) {
    process.stdout.write('\x1b[?1049h\x1b[2J\x1b[H');
  }

  let restored = false;
  const restoreTerminal = () => {
    if (restored) return;
    restored = true;
    cleanupMouseStdin();
    if (enableMouse) {
      process.stdout.write('\x1b[?1006l\x1b[?1000l');
    }
    if (useAltScreen) {
      process.stdout.write('\x1b[?1049l');
    }
  };

  const instance = render(
    <TerminalInfoProvider>
      <App version={VERSION} initialQuery={initialQuery} />
    </TerminalInfoProvider>,
    { stdin: filteredStdin, incrementalRendering: true }
  );

  instance.waitUntilExit().then(() => {
    try { instance.clear(); } catch {}
    restoreTerminal();
    process.exit(0);
  });

  process.on('exit', () => {
    try { instance.clear(); } catch {}
    restoreTerminal();
  });

  process.on('SIGINT', () => {
    quitBus.emit('quit');
    setTimeout(() => {
      try { instance.clear(); } catch {}
      restoreTerminal();
      process.exit(130);
    }, 300).unref();
  });

  process.on('SIGTERM', () => {
    quitBus.emit('quit');
    setTimeout(() => {
      try { instance.clear(); } catch {}
      restoreTerminal();
      process.exit(143);
    }, 300).unref();
  });
}
