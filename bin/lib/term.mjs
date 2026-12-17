/**
 * Terminal stream, color, sanitization, and structured output helpers.
 * Follows SOTA CLI UX rules: data on stdout, chatter/errors on stderr.
 */

export const EXIT_CODES = {
  OK: 0,
  ERROR: 1,
  USAGE: 2,
  SIGINT: 130,
};

export function isStdoutTty() {
  return Boolean(process.stdout.isTTY);
}

export function isStderrTty() {
  return Boolean(process.stderr.isTTY);
}

export function isStdinTty() {
  return Boolean(process.stdin.isTTY);
}

export function resolveColorEnabled(colorFlag = 'auto', stream = process.stdout) {
  if (colorFlag === 'always') return true;
  if (colorFlag === 'never') return false;
  if (process.env.NO_COLOR && process.env.NO_COLOR !== '') return false;
  if (process.env.FORCE_COLOR && process.env.FORCE_COLOR !== '0') return true;
  if (process.env.TERM === 'dumb') return false;
  return Boolean(stream?.isTTY);
}

export function createStyler(enabled) {
  const wrap = (code) => (text) => (enabled ? `\x1b[${code}m${text}\x1b[0m` : String(text));
  return {
    enabled,
    bold: wrap('1'),
    dim: wrap('2'),
    red: wrap('31'),
    green: wrap('32'),
    yellow: wrap('33'),
    blue: wrap('34'),
    magenta: wrap('35'),
    cyan: wrap('36'),
    sakura: (text) => (enabled ? `\x1b[38;2;244;114;182m${text}\x1b[0m` : String(text)),
    violet: (text) => (enabled ? `\x1b[38;2;139;92;246m${text}\x1b[0m` : String(text)),
  };
}

/**
 * Neutralize untrusted remote text before printing to a TTY (CWE-150).
 * Strips/escapes ESC, C0 (except \n and \t), DEL, C1, and bidi overrides.
 */
export function sanitizeTerminalText(input) {
  if (input === null || input === undefined) return '';
  return String(input)
    .replace(/\x1b/g, '\\x1b')
    .replace(/[\x00-\x08\x0b-\x1a\x1c-\x1f\x7f]/g, '')
    .replace(/[\u0080-\u009f]/g, '')
    .replace(/[\u202a-\u202e\u2066-\u2069]/g, '');
}

export function pickFields(obj, fields) {
  if (!fields || !fields.length || obj === null || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map((item) => pickFields(item, fields));
  }
  const out = {};
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(obj, field)) {
      out[field] = obj[field];
    }
  }
  return out;
}

export function writeJsonStdout(payload, fields = null) {
  const filtered = fields && fields.length ? pickFields(payload, fields) : payload;
  process.stdout.write(`${JSON.stringify(filtered, null, 2)}\n`);
}

export function emitCliError({
  code = 'ERROR',
  message,
  cause = '',
  remediation = '',
  json = false,
  exitCode = EXIT_CODES.ERROR,
  color = 'auto',
}) {
  if (json) {
    process.stderr.write(
      `${JSON.stringify({
        ok: false,
        error: {
          code,
          message,
          ...(cause ? { cause } : {}),
          ...(remediation ? { remediation } : {}),
        },
      })}\n`
    );
  } else {
    const s = createStyler(resolveColorEnabled(color, process.stderr));
    process.stderr.write(`${s.red('error:')} ${message}\n`);
    if (cause) process.stderr.write(`${s.dim('cause:')} ${cause}\n`);
    if (remediation) process.stderr.write(`${s.cyan('hint:')} ${remediation}\n`);
  }
  return exitCode;
}

export function levenshtein(a, b) {
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  const dp = Array.from({ length: s.length + 1 }, () => new Array(t.length + 1).fill(0));
  for (let i = 0; i <= s.length; i++) dp[i][0] = i;
  for (let j = 0; j <= t.length; j++) dp[0][j] = j;
  for (let i = 1; i <= s.length; i++) {
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[s.length][t.length];
}

export function suggestMatch(input, candidates, maxDistance = 3) {
  let best = null;
  let bestDist = maxDistance + 1;
  for (const cand of candidates) {
    const d = levenshtein(input, cand);
    if (d < bestDist) {
      bestDist = d;
      best = cand;
    }
  }
  return best;
}
