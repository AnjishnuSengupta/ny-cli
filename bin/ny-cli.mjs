#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import {
  ensureBackendReady,
  stopRunningBackend,
  stopProcess,
  isProcessAlive,
  rotateLogFileIfNeeded,
  isBackendProcess,
} from './lib/backend-client.mjs';
import { parseArgv } from './lib/parser.mjs';
import {
  emitCliError,
  EXIT_CODES,
  isStdinTty,
  isStdoutTty,
  suggestMatch,
  writeJsonStdout,
} from './lib/term.mjs';
import {
  dispatchSubcommand,
  printCommandHelp,
  printRootHelp,
  SUBCOMMANDS,
} from './lib/commands.mjs';

export { rotateLogFileIfNeeded, isBackendProcess };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const packageRoot = path.resolve(__dirname, '..');

let pkgVersion = 'unknown';
try {
  const pkg = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8'));
  pkgVersion = pkg.version;
} catch {}

export function printHelp() {
  printRootHelp(pkgVersion);
}

export async function main(argv = process.argv.slice(2)) {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major < 20 || (major === 20 && minor < 18)) {
    process.stderr.write(`error: ny-cli requires Node.js >=20.18.0 (found ${process.version})\n`);
    process.exit(EXIT_CODES.ERROR);
  }

  const parsed = parseArgv(argv);
  if (parsed.error) {
    const hint = parsed.unknownFlag && !argv.includes('--json')
      ? (() => {
          const guess = suggestMatch(parsed.unknownFlag, parsed.knownFlags || [], 3);
          return guess ? `Did you mean '${guess}'? Run 'ny-cli --help' for usage.` : "Run 'ny-cli --help' for usage.";
        })()
      : "Run 'ny-cli --help' for usage.";
    const rc = emitCliError({
      code: 'USAGE_ERROR',
      message: parsed.error,
      remediation: hint,
      json: argv.includes('--json'),
      exitCode: EXIT_CODES.USAGE,
    });
    process.exit(rc);
  }

  const { positionals, flags } = parsed;

  // Legacy top-level flags
  if (flags.stop) {
    const code = await dispatchSubcommand({ cmd: 'stop', rest: [], flags, pkgVersion, packageRoot });
    process.exit(code);
  }
  if (flags.doctorFlag) {
    const code = await dispatchSubcommand({ cmd: 'doctor', rest: [], flags, pkgVersion, packageRoot });
    process.exit(code);
  }
  if (flags.updateFlag) {
    const code = await dispatchSubcommand({ cmd: 'update', rest: [], flags, pkgVersion, packageRoot });
    process.exit(code);
  }

  const first = positionals[0];

  if (flags.version && !first) {
    if (flags.json) writeJsonStdout({ name: 'ny-cli', version: pkgVersion }, flags.fields);
    else process.stdout.write(`ny-cli v${pkgVersion}\n`);
    process.exit(EXIT_CODES.OK);
  }

  if (flags.help) {
    if (first && SUBCOMMANDS.includes(first)) {
      printCommandHelp(first, pkgVersion, flags.color);
    } else {
      printRootHelp(pkgVersion, flags.color);
    }
    process.exit(EXIT_CODES.OK);
  }

  // Known subcommand dispatch
  if (first && SUBCOMMANDS.includes(first)) {
    const code = await dispatchSubcommand({
      cmd: first,
      rest: positionals.slice(1),
      flags,
      pkgVersion,
      packageRoot,
    });
    process.exit(code);
  }

  // Unknown subcommand handling (do not silently execute a typo)
  if (first && !flags.tui && !flags.query) {
    const guess = !flags.json ? suggestMatch(first, SUBCOMMANDS, 3) : null;
    const hint = guess
      ? `Did you mean '${guess}'? To search for an anime, run: ny-cli search "${positionals.join(' ')}"`
      : `To search for an anime, run: ny-cli search "${positionals.join(' ')}"`;
    const rc = emitCliError({
      code: 'UNKNOWN_COMMAND',
      message: `unknown command '${first}'`,
      remediation: hint,
      json: flags.json,
      exitCode: EXIT_CODES.USAGE,
      color: flags.color,
    });
    process.exit(rc);
  }

  // Non-TTY guard: never launch full-screen Ink TUI in a piped/headless non-TTY unless --tui is explicitly forced
  if (!flags.tui && (!isStdinTty() || !isStdoutTty())) {
    const rc = emitCliError({
      code: 'NON_TTY_TUI',
      message: 'Interactive TUI requires a TTY terminal',
      remediation: 'Run `ny-cli --help` for non-interactive commands (search, browse, watch, download, doctor --json), or pass --tui.',
      json: flags.json,
      exitCode: EXIT_CODES.USAGE,
      color: flags.color,
    });
    process.exit(rc);
  }

  // Launch interactive Ink TUI Cockpit
  let backend;
  try {
    backend = await ensureBackendReady({ packageRoot, pkgVersion, quiet: flags.quiet });
  } catch (err) {
    process.stderr.write(`error: ${err.message}\n`);
    if (err.logTail) {
      process.stderr.write(`\n--- Last 15 lines of backend.log ---\n${err.logTail}\n------------------------------------\n`);
    }
    process.exit(EXIT_CODES.ERROR);
  }

  const uiScript = path.join(packageRoot, 'cli-terminal-fallback.mjs');
  const uiArgs = [uiScript];
  if (flags.query) uiArgs.push('--query', flags.query);

  let uiChild = null;
  let cleanedUp = false;
  const fullCleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    if (uiChild && isProcessAlive(uiChild.pid)) {
      stopProcess(uiChild.pid, 1000);
    }
    backend.cleanup();
  };

  process.on('SIGINT', () => { fullCleanup(); process.exit(EXIT_CODES.SIGINT); });
  process.on('SIGTERM', () => { fullCleanup(); process.exit(143); });
  process.on('SIGHUP', () => { fullCleanup(); process.exit(129); });
  process.on('exit', fullCleanup);

  uiChild = spawn(process.execPath, uiArgs, {
    stdio: 'inherit',
    env: {
      ...process.env,
      NY_PORT: String(backend.port),
      PORT: String(backend.port),
    },
  });

  uiChild.on('exit', (code, signal) => {
    fullCleanup();
    if (signal) process.exit(128);
    process.exit(code ?? 0);
  });
}

function isMain() {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
  } catch {
    return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  }
}

if (isMain()) {
  main().catch((err) => {
    process.stderr.write(`[ny-cli] fatal error: ${err?.message || err}\n`);
    process.exit(EXIT_CODES.ERROR);
  });
}
