import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const expected = pkg.version;
let ok = true;

function assertMatch(rel, regex, label = rel) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) return;
  const content = fs.readFileSync(full, 'utf8');
  const match = content.match(regex);
  if (!match || match[1] !== expected) {
    console.error(`Version mismatch in ${label}: found '${match?.[1]}', expected '${expected}'`);
    ok = false;
  }
}

assertMatch('PKGBUILD', /^pkgver=(.*)$/m);
assertMatch('ny-cli.spec', /^Version:\s+(.*)$/m);
assertMatch(path.join('packaging', 'copr', 'ny-cli.spec'), /^Version:\s+(.*)$/m);
assertMatch(path.join('debian', 'changelog'), /^ny-cli \((.*?)-1\)/m);
assertMatch('flake.nix', /\bversion\s*=\s*"([^"]+)";/);
assertMatch(path.join('packaging', 'chocolatey', 'ny-cli.nuspec'), /<version>([^<]+)<\/version>/);
assertMatch(path.join('packaging', 'chocolatey', 'tools', 'chocolateyInstall.ps1'), /@anjishnusengupta\/ny-cli@([^'"\s]+)/);
assertMatch(path.join('packaging', 'homebrew', 'Formula', 'ny-cli.rb'), /assert_match\s+"([^"]+)",\s*output/, 'packaging/homebrew/Formula/ny-cli.rb');
assertMatch('README.md', /img\.shields\.io\/badge\/v([0-9]+\.[0-9]+\.[0-9]+)-/, 'README.md badge');

const scoopPath = path.join(ROOT, 'bucket', 'ny-cli.json');
if (fs.existsSync(scoopPath)) {
  const scoop = JSON.parse(fs.readFileSync(scoopPath, 'utf8'));
  if (scoop.version !== expected) {
    console.error(`Version mismatch in bucket/ny-cli.json: found '${scoop.version}', expected '${expected}'`);
    ok = false;
  }
}

if (!ok) {
  console.error('check:versions FAILED');
  process.exit(1);
} else {
  console.log(`check:versions PASSED: all package versions match ${expected}`);
}
