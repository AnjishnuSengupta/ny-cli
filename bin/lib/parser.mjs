/**
 * POSIX/GNU-compliant CLI argument parser for ny-cli.
 * Supports:
 * - --flag=value and --flag value
 * - -- end-of-flags separator
 * - bundled short flags (-qf, -V)
 * - repeatable -v verbosity
 */

const VALUE_FLAGS = new Set([
  '--query', '-q-query', // internal only; -q is --quiet
  '--limit', '-l',
  '--page', '-p',
  '--fields',
  '--color',
  '--episode', '-e',
  '--episodes',
  '--player',
  '--room',
  '--host',
  '--name',
  '--skip',
  '--genre',
  '--season',
  '--year',
  '--sort',
  '--out', '-o',
  '--username',
  '--query',
]);

const SHORT_MAP = {
  h: '--help',
  V: '--version',
  q: '--quiet',
  v: '--verbose',
  j: '--json',
  e: '--episode',
  l: '--limit',
  p: '--page',
  f: '--force',
  c: '--check',
  y: '--yes',
  o: '--out',
  n: '--dry-run',
  U: '--update',
};

const KNOWN_FLAGS = new Set([
  '--help',
  '--version',
  '--quiet',
  '--verbose',
  '--debug',
  '--json',
  '--plain',
  '--fields',
  '--color',
  '--no-color',
  '--no-input',
  '--yes',
  '--dry-run',
  '--force',
  '--check',
  '--tui',
  '--stop',
  '--doctor',
  '--update',
  '--query',
  '--limit',
  '--page',
  '--episode',
  '--episodes',
  '--sub',
  '--dub',
  '--player',
  '--syncplay',
  '--room',
  '--host',
  '--name',
  '--skip',
  '--genre',
  '--season',
  '--year',
  '--sort',
  '--out',
  '--show-sources',
  '--token-stdin',
  '--username',
]);

export function parseArgv(argv = []) {
  const positionals = [];
  const flags = {
    help: false,
    version: false,
    quiet: false,
    verbose: 0,
    debug: false,
    json: false,
    plain: false,
    fields: [],
    color: 'auto',
    noInput: false,
    yes: false,
    dryRun: false,
    force: false,
    check: false,
    tui: false,
    stop: false,
    doctorFlag: false,
    updateFlag: false,
    query: '',
    limit: undefined,
    page: undefined,
    episode: undefined,
    episodes: undefined,
    audioMode: undefined, // 'sub' | 'dub'
    player: undefined,
    syncplay: false,
    room: undefined,
    host: undefined,
    name: undefined,
    skip: undefined,
    genre: undefined,
    season: undefined,
    year: undefined,
    sort: undefined,
    out: undefined,
    showSources: false,
    tokenStdin: false,
    username: undefined,
  };

  let stopFlagParsing = false;

  const applyFlag = (name, val) => {
    switch (name) {
      case '--help': flags.help = true; break;
      case '--version': flags.version = true; break;
      case '--quiet': flags.quiet = true; break;
      case '--verbose': flags.verbose += 1; break;
      case '--debug': flags.debug = true; flags.verbose = Math.max(flags.verbose, 3); break;
      case '--json': flags.json = true; break;
      case '--plain': flags.plain = true; break;
      case '--no-color': flags.color = 'never'; break;
      case '--no-input': flags.noInput = true; break;
      case '--yes': flags.yes = true; break;
      case '--dry-run': flags.dryRun = true; break;
      case '--force': flags.force = true; break;
      case '--check': flags.check = true; break;
      case '--tui': flags.tui = true; break;
      case '--stop': flags.stop = true; break;
      case '--doctor': flags.doctorFlag = true; break;
      case '--update': flags.updateFlag = true; break;
      case '--sub': flags.audioMode = 'sub'; break;
      case '--dub': flags.audioMode = 'dub'; break;
      case '--show-sources': flags.showSources = true; break;
      case '--token-stdin': flags.tokenStdin = true; break;
      case '--color':
        if (!['auto', 'always', 'never'].includes(val)) {
          return `Invalid --color value '${val}' (use auto, always, or never)`;
        }
        flags.color = val;
        break;
      case '--fields':
        flags.fields = String(val)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        break;
      case '--query': flags.query = String(val); break;
      case '--limit': flags.limit = Number(val); break;
      case '--page': flags.page = Number(val); break;
      case '--episode': flags.episode = String(val); break;
      case '--episodes': flags.episodes = String(val); break;
      case '--player': flags.player = String(val); break;
      case '--syncplay': flags.syncplay = true; break;
      case '--room': flags.room = String(val); break;
      case '--host': flags.host = String(val); break;
      case '--name': flags.name = String(val); break;
      case '--skip': flags.skip = String(val); break;
      case '--genre': flags.genre = String(val); break;
      case '--season': flags.season = String(val); break;
      case '--year': flags.year = Number(val); break;
      case '--sort': flags.sort = String(val); break;
      case '--out': flags.out = String(val); break;
      case '--username': flags.username = String(val); break;
      default: break;
    }
    return null;
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (stopFlagParsing) {
      positionals.push(arg);
      continue;
    }
    if (arg === '--') {
      stopFlagParsing = true;
      continue;
    }
    if (arg.startsWith('--')) {
      const eqIdx = arg.indexOf('=');
      const name = eqIdx !== -1 ? arg.slice(0, eqIdx) : arg;
      if (!KNOWN_FLAGS.has(name)) {
        return { error: `unknown option '${name}'`, unknownFlag: name, knownFlags: Array.from(KNOWN_FLAGS) };
      }
      if (VALUE_FLAGS.has(name)) {
        const val = eqIdx !== -1 ? arg.slice(eqIdx + 1) : argv[++i];
        if (val === undefined) {
          return { error: `option '${name}' requires a value` };
        }
        const err = applyFlag(name, val);
        if (err) return { error: err };
      } else {
        if (eqIdx !== -1) {
          return { error: `option '${name}' does not take a value` };
        }
        applyFlag(name);
      }
      continue;
    }

    if (arg.startsWith('-') && arg.length > 1) {
      // Backwards-compat: -u alias for update
      if (arg === '-u') {
        flags.updateFlag = true;
        continue;
      }
      // Backwards-compat: standalone `-v` when no subcommand/args means version if user passes `ny-cli -v`
      if (arg === '-v' && argv.length === 1) {
        flags.version = true;
        continue;
      }
      const chars = arg.slice(1).split('');
      for (let cIdx = 0; cIdx < chars.length; cIdx++) {
        const ch = chars[cIdx];
        const longName = SHORT_MAP[ch];
        if (!longName) {
          return { error: `unknown option '-${ch}'`, unknownFlag: `-${ch}`, knownFlags: Array.from(KNOWN_FLAGS) };
        }
        if (VALUE_FLAGS.has(longName)) {
          const rest = chars.slice(cIdx + 1).join('');
          const val = rest || argv[++i];
          if (val === undefined) {
            return { error: `option '-${ch}' (${longName}) requires a value` };
          }
          const err = applyFlag(longName, val);
          if (err) return { error: err };
          break;
        } else {
          applyFlag(longName);
        }
      }
      continue;
    }

    positionals.push(arg);
  }

  return { positionals, flags, error: null };
}
