import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const pkgJson = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
const version = pkgJson.version;
const ghTarballUrl = `https://github.com/AnjishnuSengupta/ny-cli/releases/download/v${version}/anjishnusengupta-ny-cli-${version}.tgz`;
console.log(`[sync-version] Syncing to version: ${version}`);

// 1. Update PKGBUILD: only update pkgver
const pkgbuildPath = path.join(ROOT_DIR, 'PKGBUILD');
if (fs.existsSync(pkgbuildPath)) {
  let content = fs.readFileSync(pkgbuildPath, 'utf8');
  content = content.replace(/^pkgver=.*$/m, `pkgver=${version}`);
  fs.writeFileSync(pkgbuildPath, content, 'utf8');
  console.log(`[sync-version] Updated PKGBUILD pkgver=${version}`);
}

// 2. Update ny-cli.spec & packaging/copr/ny-cli.spec: only update Version
for (const rel of ['ny-cli.spec', path.join('packaging', 'copr', 'ny-cli.spec')]) {
  const specPath = path.join(ROOT_DIR, rel);
  if (fs.existsSync(specPath)) {
    let content = fs.readFileSync(specPath, 'utf8');
    content = content.replace(/^Version:\s+.*$/m, `Version:        ${version}`);
    fs.writeFileSync(specPath, content, 'utf8');
    console.log(`[sync-version] Updated ${rel} Version: ${version}`);
  }
}

// 3. Update debian/changelog: add one new entry at the top, never editing older entries
const changelogPath = path.join(ROOT_DIR, 'debian', 'changelog');
if (fs.existsSync(changelogPath)) {
  const current = fs.readFileSync(changelogPath, 'utf8');
  const targetHeader = `ny-cli (${version}-1)`;
  if (!current.startsWith(targetHeader)) {
    const dateStr = new Date().toUTCString().replace(/GMT$/, '+0000');
    const newEntry = `${targetHeader} unstable; urgency=medium\n\n  * Release ${version}\n\n -- Anjishnu Sengupta <itsaemail@duck.com>  ${dateStr}\n\n`;
    fs.writeFileSync(changelogPath, newEntry + current, 'utf8');
    console.log(`[sync-version] Added ${targetHeader} to debian/changelog`);
  }
}

// 4. Update npm-shrinkwrap.json if present
const shrinkwrapPath = path.join(ROOT_DIR, 'npm-shrinkwrap.json');
if (fs.existsSync(shrinkwrapPath)) {
  const sw = JSON.parse(fs.readFileSync(shrinkwrapPath, 'utf8'));
  sw.version = version;
  if (sw.packages && sw.packages['']) {
    sw.packages[''].version = version;
  }
  fs.writeFileSync(shrinkwrapPath, JSON.stringify(sw, null, 2) + '\n', 'utf8');
  console.log(`[sync-version] Updated npm-shrinkwrap.json version=${version}`);
}

// 5. Update flake.nix version
const flakePath = path.join(ROOT_DIR, 'flake.nix');
if (fs.existsSync(flakePath)) {
  let content = fs.readFileSync(flakePath, 'utf8');
  content = content.replace(/(\bversion\s*=\s*")[^"]+(";)/, `$1${version}$2`);
  fs.writeFileSync(flakePath, content, 'utf8');
  console.log(`[sync-version] Updated flake.nix version=${version}`);
}

// 6. Update Chocolatey package version
const nuspecPath = path.join(ROOT_DIR, 'packaging', 'chocolatey', 'ny-cli.nuspec');
if (fs.existsSync(nuspecPath)) {
  let content = fs.readFileSync(nuspecPath, 'utf8');
  content = content.replace(/<version>[^<]+<\/version>/, `<version>${version}</version>`);
  fs.writeFileSync(nuspecPath, content, 'utf8');
  console.log(`[sync-version] Updated packaging/chocolatey/ny-cli.nuspec version=${version}`);
}
const chocoInstallPath = path.join(ROOT_DIR, 'packaging', 'chocolatey', 'tools', 'chocolateyInstall.ps1');
if (fs.existsSync(chocoInstallPath)) {
  let content = fs.readFileSync(chocoInstallPath, 'utf8');
  content = content.replace(/@anjishnusengupta\/ny-cli@[^'"\s]+/, `@anjishnusengupta/ny-cli@${version}`);
  fs.writeFileSync(chocoInstallPath, content, 'utf8');
  console.log(`[sync-version] Updated chocolateyInstall.ps1 version=${version}`);
}

// 7. Update Homebrew formula version & release tarball URL
const brewFormulaPath = path.join(ROOT_DIR, 'packaging', 'homebrew', 'Formula', 'ny-cli.rb');
if (fs.existsSync(brewFormulaPath)) {
  let content = fs.readFileSync(brewFormulaPath, 'utf8');
  content = content.replace(/url\s+"[^"]+"/, `url "${ghTarballUrl}"`);
  content = content.replace(/assert_match\s+"[^"]+",\s*output/, `assert_match "${version}", output`);
  fs.writeFileSync(brewFormulaPath, content, 'utf8');
  console.log(`[sync-version] Updated packaging/homebrew/Formula/ny-cli.rb to ${version}`);
}

// 8. Update Scoop manifest version & GitHub release tarball URL (CI updates hash from release artifact)
const scoopPath = path.join(ROOT_DIR, 'bucket', 'ny-cli.json');
if (fs.existsSync(scoopPath)) {
  const m = JSON.parse(fs.readFileSync(scoopPath, 'utf8'));
  m.version = version;
  m.url = ghTarballUrl;
  fs.writeFileSync(scoopPath, JSON.stringify(m, null, 4) + '\n', 'utf8');
  console.log(`[sync-version] Updated bucket/ny-cli.json to ${version}`);
}

// 9. Update README.md release badge
const readmePath = path.join(ROOT_DIR, 'README.md');
if (fs.existsSync(readmePath)) {
  let content = fs.readFileSync(readmePath, 'utf8');
  content = content.replace(
    /https:\/\/img\.shields\.io\/badge\/v[0-9]+\.[0-9]+\.[0-9]+-/,
    `https://img.shields.io/badge/v${version}-`,
  );
  fs.writeFileSync(readmePath, content, 'utf8');
  console.log(`[sync-version] Updated README.md release badge to v${version}`);
}
