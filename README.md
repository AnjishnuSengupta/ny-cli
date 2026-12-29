<div align="center">

# NY-CLI

<samp>ネコアニメ CLI — Watch and Download Anime from Your Terminal</samp>

<br/>

[![Version](https://img.shields.io/badge/v8.3.2-a855f7?style=flat-square&label=release)](https://github.com/AnjishnuSengupta/ny-cli/releases)
[![npm](https://img.shields.io/npm/v/@anjishnusengupta/ny-cli?style=flat-square&color=22c55e&label=npm)](https://www.npmjs.com/package/@anjishnusengupta/ny-cli)
[![Node](https://img.shields.io/badge/node-%3E%3D22.0.0-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![License](https://img.shields.io/badge/MIT-3b82f6?style=flat-square&label=license)](LICENSE)
[![Stars](https://img.shields.io/github/stars/AnjishnuSengupta/ny-cli?style=flat-square&color=fbbf24)](https://github.com/AnjishnuSengupta/ny-cli/stargazers)
[![Instagram](https://img.shields.io/badge/anjishnu.prolly-E4405F?style=flat-square&logo=instagram&logoColor=white)](https://www.instagram.com/anjishnu.prolly)

<br/>

<kbd>[🌐 **NyAnime Website**](https://www.nyanime.qd.je)</kbd>&nbsp;&nbsp;
<kbd>[📦 **npm Package**](https://www.npmjs.com/package/@anjishnusengupta/ny-cli)</kbd>&nbsp;&nbsp;
<kbd>[🏷️ **Releases**](https://github.com/AnjishnuSengupta/ny-cli/releases)</kbd>&nbsp;&nbsp;
<kbd>[🐛 **Report Bug**](https://github.com/AnjishnuSengupta/ny-cli/issues)</kbd>

<br/>

</div>

---

## Screenshots

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="assets/screenshots/home-cockpit.png" alt="NY-CLI Home Cockpit with Spotlight and Continue Watching" width="100%" />
      <br/>
      <sub><b>Home Cockpit</b> — Animated <code>NY-CLI</code> hero banner, Continue Watching progress bar, quick Anime Menu, and live Spotlight poster preview.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="assets/screenshots/search-workspace.png" alt="NY-CLI Search Results and Anime Inspector Card" width="100%" />
      <br/>
      <sub><b>Search &amp; Inspector</b> — Multi-source anime search with split-pane scores, genres, synopsis preview, and instant watch/save pills.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="assets/screenshots/anime-workspace.png" alt="NY-CLI Episode Workspace with Resume Progress Badge" width="100%" />
      <br/>
      <sub><b>Episode Workspace</b> — Sub/Dub toggle, bulk downloads, synopsis view, and live <code>mpv</code> resume timestamp badges per episode.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="assets/screenshots/cli-doctor.png" alt="NY-CLI Doctor Diagnostics Output" width="100%" />
      <br/>
      <sub><b>Diagnostics (<code>ny-cli --doctor</code>)</b> — Verifies Node runtime, DNS-over-HTTPS layers, backend health, API reachability, and media tools.</sub>
    </td>
  </tr>
</table>

---

## What's New in v8.3.2

- **Continue Watching Deletion Sync (`historyTombstones` & `historyClearedAt`)**: `bin/lib/cloud-sync.mjs` now fetches and respects cloud deletion tombstones (90-day TTL, max 100 entries) and `historyClearedAt` across both API and Firestore REST fallback—handling epoch ms, epoch seconds, and ISO `timestampValue` strings—so items deleted or cleared on the website are removed locally, filtered out of stale API responses, and never resurrected. Re-watching a deleted title with a newer timestamp clears its tombstone on sync. Removed the deprecated `nyanime.qzz.io` mirror.
- **Windows Installer & Runtime Fixes**: Hardened `install.ps1` with full `winget -> choco -> scoop` fallbacks for Node.js, `mpv`, and `ffmpeg`, explicit `npm.cmd` invocation (avoiding PowerShell `ExecutionPolicy` blocks on `npm.ps1`), safe semver comparison, null-safe `npm prefix -g` handling, accurate local `package.json` detection, and UTF-8 console setup with clean ASCII status tags. Fixed Windows command lookup (`where` instead of `which`) in `src/services/player.ts` and `bin/lib/commands.mjs`, and `.cmd` lookup in `doctor.mjs`. Hardened Chocolatey scripts (`Update-SessionEnvironment`, `npm.cmd`, NuGet `[22.0.0,)` range) and Scoop `post_install`.
- **Reliable Packaging Auto-Updates**: Updated `.github/workflows/release.yml` so both Scoop (`bucket/ny-cli.json`) and Homebrew (`AnjishnuSengupta/homebrew-tap`) update directly from the verified GitHub Release tarball built on every `v*` tag push (eliminating lag behind manual `npm publish`), plus optional `workflow_dispatch` version override. Extended `scripts/sync-version.js` and `scripts/check-versions.mjs` to lock all packaging manifests and badges together.

<details>
<summary><b>Previous Releases (v8.3.1 · v8.3.0 · v8.2.0 · v8.1.0 · v8.0.2 · v8.0.1 · v8.0.0)</b></summary>

<br/>

### v8.3.1
- **Fixed Wrong-Episode Playback on Unreleased/Clamped Episodes (`PSYREN`)**: `providers/miruro.mjs` now verifies `episodeNumber === requestedEp` instead of accepting Miruro's silent fallback to the latest aired episode, and caps Miruro to the top 2 distinct servers.
- **Fixed Provider Switching & Display Names**: `providers/index.mjs` now interleaves candidates round-robin by distinct `provider` (with dedicated direct providers prioritized over aggregator mirrors so `anikoto`/`megaplay` are not swallowed during deduplication), `src/services/player.ts` includes server names, and `PlayingScreen.tsx` displays the exact next provider name on the switch control with stale-callback protection (`switchGenRef`).

<br/>

### v8.3.0
- **Watch With Friends (`Syncplay` Watch Party)**: Added cross-OS Syncplay support (`--syncplay`, `--room`, `--host`, `--name` in CLI, `f` / **Watch Party** pill in the TUI, and `player = syncplay` in Settings). Auto-generates shareable room codes (`nyanime-<slug>-ep<N>-<4digits>`), prints a one-line join command for friends, supports optional saved `syncplayHost` / `syncplayName` config defaults, reports `syncplay` in `ny-cli doctor`, and preserves English-default multi-track subtitles (`--sid=1`), AniSkip chapters, and Anime4K shaders.
- **Universal Auto-Updating OS Coverage**: Added live **Fedora COPR** (`onepunchman/ny-cli`, 14 chroots across `x86_64` and `aarch64`), **Debian/Ubuntu/Mint APT** (`gh-pages`), **public Homebrew tap** (`AnjishnuSengupta/homebrew-tap`), **Windows Scoop** (`bucket/ny-cli.json` on `main` with CI auto-updates), **Nix flake** (`flake.nix` + `.github/workflows/nix-check.yml`), **Chocolatey scaffold**, and install-method-aware `ny-cli update`.

### v8.2.0
- **Zero-Flicker Native Posters + Animated Borders & Cursor**: Enables Ink 8 `incrementalRendering: true`, eliminates the `420ms` / `48ms` blank-gap poster redraw loop, and paints pulsing neon pane borders and the selected-row cursor directly cell-by-cell (`\x1b[?2026h`…`\x1b[?2026l`, never emitting `\x1b[K` on poster rows). Native Kitty/iTerm2 posters stay rock-solid while the banner, `CONTINUE` bar, borders, and cursor all animate smoothly (and pause direct painting automatically when modal overlays open).
- **Removed AllAnime & Added Miruro (`miruro.cx`) Tier 1 Provider**: Drops the broken `mkissa.to` AllAnime extractor (matching upstream `pystardust/ani-cli` V5) and introduces a zero-`eval` SvelteKit SSR parser for **Miruro** (`providers/miruro.mjs`) delivering fast `ssub`/`sub`/`dub` HLS streams and up to 30 WebVTT subtitle tracks.
- **UI & Runtime Upgrades (`Ink 8` · `React 19` · `TypeScript 7`)**: Upgraded to `ink@8.0.0`, `react@19.3.1`, and `typescript@7.1.2` (`Node.js >= 22.0.0`), with automated GitHub Packages publishing on release tags.
- **Dynamic Provider Config Validation**: `ny-cli config set providers.<name>` now validates directly against all active providers in `DEFAULT_CONFIG.providers` instead of a stale hardcoded list.

### v8.1.0
- **MPV Timestamp Tracking & Smart Resume (`bin/lib/mpv-tracker.mjs`)**: Tracks live `time-pos` and `duration` via `mpv` JSON IPC (`--input-ipc-server`), saves checkpoints periodically and on close/stop/EOF to local storage and cloud sync without overwriting existing progress on launch, and resumes with `--start=<seconds>` (`--start-time` for VLC).
- **Continue Watching & ≥ 90% Resume Prompt**: Selecting Continue Watching auto-resumes episodes below 90% right where you left off; episodes at or past 90% ask whether to resume from the saved timestamp or start the next episode (or restart from `0:00` if no next episode exists).
- **Upgraded Direct/HLS Providers**: Extracts all `anikoto.tv` HLS slots (`anikoto`, `anikoto-bcdn`, `vidtube`) with `skip_data`, updates `hianime.fm` and `kaa.al` domains, promotes **KickAssAnime** to fast **Tier 1**, validates MegaPlay `.m3u8` URLs and skip tuples, and deduplicates stream candidates by `origin + pathname`.

### v8.0.2 / v8.0.1
- **AniList Title Backfill**: Automatically resolves missing or placeholder `Anime #<id>` titles from AniList when reading watch history via direct Firestore fallback.
- **Cross-Origin Callback Compatibility**: Sends `Access-Control-Allow-Private-Network: true` on local OAuth callback responses for HTTPS → `localhost` browser auth flows and includes explicit `anilistId`/`malId` fields in Firestore history records.

### v8.0.0
- **Complete TUI Cockpit Overhaul & Responsive Layouts**: Modular Ink TUI (`src/tui/`) with adaptive `wide`, `medium`, and `compact` viewports, persistent navigation history stack (`Esc` / `b`), Command Palette (`:`), Inspector Drawer, and synchronized animated sakura `NY-CLI` banner.
- **Crisp Spotlight & Cover Artwork Rendering**: `AnimeArtwork` (`ink-picture`) supporting Kitty, iTerm2, Sixel, and HalfBlock with `sharp` transcoding fallback and magic-byte validation.
- **Terminal Mouse & Touch Support**: SGR mouse click and scroll-wheel interaction (`useTerminalMouse`) across tabs, lists, spotlight cards, and pill buttons without leaking escape sequences into text inputs.
- **English-Default Multi-Track Subtitles**: Loads all available WebVTT tracks into `mpv` with English prioritized first (`--sid=1`) and switchable live inside `mpv`.
- **Two-Way Website & Cloud Sync**: Unified `bin/lib/cloud-sync.mjs` syncing with `https://www.nyanime.qd.je` (plus mirror & direct Firebase Firestore REST fallback), deduplicating `anilist::` and `mal::` IDs, auto-syncing on TUI startup/playback, and adding `ny-cli sync`.
- **Modular Subcommands & Scriptable CLI**: Added `search`, `info`, `browse`, `watch`, `download`, `history`, `sync`, `list`, `config`, `auth`, `--json` / `--fields`, `--dry-run`, and bash/zsh/fish completions.

</details>

---

## Features

```
╭──────────────────────────────────────────────────────────────────╮
│                                                                  │
│   STREAMING               EXPERIENCE             TECHNICAL       │
│   ─────────               ──────────             ─────────       │
│   ▸ Tiered HLS & MP4      ▸ Cloud Sync           ▸ React 19/Ink 8│
│   ▸ 11 Providers + P2P    ▸ Watch History        ▸ Node >= 22    │
│   ▸ Subtitled Downloads   ▸ Live Resume Prompt   ▸ AniList GQL   │
│   ▸ Offline Playback      ▸ My List & Bookmarks  ▸ AniZip/Kitsu  │
│   ▸ Kitty/Sixel/HalfBlock ▸ Mouse & Touch Input  ▸ mpv IPC & VLC │
│   ▸ Sub/Dub + Multi-Sub   ▸ Command Palette (:)  ▸ Firebase Auth │
│                                                                  │
╰──────────────────────────────────────────────────────────────────╯
```

<details>
<summary><b>Streaming & Playback Highlights</b></summary>

<br/>

| Feature | Description |
|:--------|:------------|
| **Subtitled Downloads** | Downloads episodes as MP4 with embedded soft subtitles (`mov_text`) and `.vtt` sidecars |
| **Instant Local Playback** | Plays downloaded episodes directly from disk with zero network latency |
| **BitTorrent Streaming** | Streams 1080p anime torrents via WebTorrent with curated high-uptime & `wss://` trackers |
| **English-Default Subtitles** | Multi-track WebVTT loading in `mpv` with English selected automatically (`--sid=1`) |
| **MPV Timestamp Tracking** | Live `time-pos` & `duration` saved via JSON IPC and resumed with `--start` / `--start-time` |
| **≥ 90% Resume Prompt** | Auto-resumes below 90%; asks to resume or advance to the next episode at/past 90% |
| **Sub/Dub Selection** | Per-anime audio preference persisted locally and synced to cloud |
| **Terminal Artwork** | Crisp cover art via Kitty, iTerm2, Sixel, or HalfBlock (`ink-picture` + `sharp`) |
| **In-CLI Provider Toggles** | Enable or disable individual providers live in Settings (`config.json` persisted) |

</details>

<details>
<summary><b>User & Interface Highlights</b></summary>

<br/>

| Feature | Description |
|:--------|:------------|
| **Browser OAuth Sync** | Loopback login with `www.nyanime.qd.je` + Private Network Access support |
| **Two-Way Cloud History** | Merges & deduplicates `anilist::` / `mal::` IDs across CLI, web API, and Firestore |
| **Animated Hero Banner** | Synchronized sakura & gradient animation on the `NY-CLI` logo |
| **Mouse & Touch Input** | Clickable tabs, lists, spotlight actions, and scroll-wheel navigation |
| **Command Palette** | Press `:` (or `Ctrl+P`) to jump anywhere in the cockpit |
| **Responsive Split Layout** | Adapts cleanly across `wide`, `medium`, and `compact` terminal dimensions |

</details>

---

## Metadata & Streaming Architecture

| Component | Service | Role | Status |
|:----------|:--------|:-----|:------:|
| **Primary Metadata** | **AniList GraphQL** | Search, trending, spotlight, synopsis, genres, artwork | ✅ Active |
| **Secondary Metadata** | **AniZip / AniKoto** | Episode lists, MAL/AniList ID mapping, trending fallback | ✅ Active |
| **Tertiary Metadata** | **Kitsu API** | Fallback search, episode metadata, multi-season counts | ✅ Active |
| **Quaternary Metadata** | **Jikan API v4** | Fallback search, anime details | ⚠️ Secondary |
| **Tier 1 Streams** | **ZokoAnime · Miruro (`miruro.cx`) · Anikoto (`anikoto`, `anikoto-bcdn`, `vidtube`) · KickAssAnime (`kaa.al`) · Shiro · MegaPlay · JustAnime · Shonen** | Fast direct/decrypted HLS streams, `skip_data`, and multi-language WebVTT subtitles | ✅ Active |
| **Tier 2 Streams** | **HiAnime (`hianime.fm`) · AnimeHeaven** | Secondary HLS & MP4 fallback extraction | ✅ Active |
| **Embed Fallback** | **VidSrc** | Cinemeta / IMDb embed stream fallback | ✅ Active |
| **P2P: BitTorrent** | **Nyaa & WebTorrent** | Direct 1080p torrent streaming with curated trackers | ✅ Active |

*All stream candidates are deduplicated by `origin + pathname` and ranked by provider bonus + match quality.*

---

## Installation & Quick Start

<div align="center">

[![Packaging status](https://repology.org/badge/vertical-allrepos/ny-cli.svg)](https://repology.org/project/ny-cli/versions)

</div>

### Prerequisites

| Dependency | Required | Description |
|:-----------|:--------:|:------------|
| **Node.js** | ✅ | Version **>= 22.0.0** |
| **npm** | ✅ | Package manager |
| **mpv** | ✅ | Recommended player (supports live IPC timestamp tracking & multi-sub) or VLC |
| **ffmpeg** | ✅ | Stream downloader and subtitle muxer (recommended) |
| **yt-dlp** | ⬜ | Optional fallback downloader |
| **webtorrent-cli** | ⬜ | Optional P2P BitTorrent streaming |

### Linux, macOS, BSD & Termux

#### Method 1: One-Line Universal Installer (Recommended)

```bash
curl -fsSL https://raw.githubusercontent.com/AnjishnuSengupta/ny-cli/main/install.sh | sh
```

`install.sh` bootstraps Homebrew/version-manager `PATH`s (`nvm`, `fnm`, `volta`, `mise`, `asdf`), detects your package manager (`apt`, `dnf`, `yum`, `pacman`, `zypper`, `apk`, `xbps`, `eopkg`, Termux `pkg`, FreeBSD `pkg`, `brew`), installs `mpv` and `ffmpeg`, resolves the newest GitHub Release tarball automatically if npm lags behind, falls back to `~/.local` on immutable/rootless systems (e.g., NixOS, Fedora Atomic/Bazzite), and runs `ny-cli --doctor`.

#### Method 2: Homebrew (macOS & Linux)

```bash
brew tap AnjishnuSengupta/tap
brew install ny-cli
```

#### Method 3: Arch Linux / Manjaro (AUR)

```bash
yay -S ny-cli
# or
paru -S ny-cli
```

#### Method 4: Debian / Ubuntu / Linux Mint / Pop!\_OS (APT)

```bash
echo "deb [trusted=yes] https://anjishnusengupta.github.io/ny-cli/apt stable main" | sudo tee /etc/apt/sources.list.d/ny-cli.list
sudo apt update && sudo apt install ny-cli
```

*(Or download the `.deb` directly from [GitHub Releases](https://github.com/AnjishnuSengupta/ny-cli/releases) and run `sudo apt install ./ny-cli_*.deb`.)*

#### Method 5: Fedora / RHEL / CentOS Stream / AlmaLinux / Rocky / Nobara / Amazon Linux (COPR / RPM)

```bash
sudo dnf copr enable onepunchman/ny-cli
sudo dnf install ny-cli
```

*(Auto-rebuilds across `x86_64` and `aarch64` for Fedora 43/44/45/Rawhide, EPEL 9/10, and Amazon Linux 2023. You can also download `ny-cli-*.rpm` directly from [GitHub Releases](https://github.com/AnjishnuSengupta/ny-cli/releases) and run `sudo dnf install ./ny-cli-*.rpm`.)*

#### Method 6: Nix / NixOS (Flake)

```bash
nix run github:AnjishnuSengupta/ny-cli
```

*(Note: if building from source with Nix after dependency updates, refresh `npmDepsHash` in [`flake.nix`](flake.nix).)*

#### Method 7: npm / npx

```bash
# Install globally
npm install -g @anjishnusengupta/ny-cli

# Run without installing globally
npx @anjishnusengupta/ny-cli
```

> **Note on `npx`:** Unscoped `ny-cli` on `registry.npmjs.org` belongs to a different unrelated package. Use `npx @anjishnusengupta/ny-cli` when running without installing first; once installed globally, `ny-cli` and `npx ny-cli` use your local binary.

### Windows (PowerShell)

> **Important:** Do **not** paste the Linux `curl ... | sh` command into PowerShell or Command Prompt. Also, `ny-cli` is not yet published on the upstream Microsoft `winget-pkgs` or `community.chocolatey.org` repositories, so direct `winget install ny-cli` and `choco install ny-cli` are not available yet. Use one of the verified methods below:

| Method | Status | Command |
| :--- | :--- | :--- |
| **Scoop** (in-repo bucket) | Available now | `scoop bucket add nyanime https://github.com/AnjishnuSengupta/ny-cli` then `scoop install nyanime/ny-cli` |
| **PowerShell installer** (`winget -> choco -> scoop` deps) | Available now | `irm https://raw.githubusercontent.com/AnjishnuSengupta/ny-cli/main/install.ps1 \| iex` |
| **Manual (`winget` deps + `npm`)** | Available now | `winget install OpenJS.NodeJS.LTS shinchiro.mpv Gyan.FFmpeg` then `npm install -g @anjishnusengupta/ny-cli` |
| **Chocolatey** (`packaging/chocolatey/`) | Scaffold only | Not yet published to `community.chocolatey.org` |
| **WinGet** (`ny-cli` manifest) | Not yet submitted | Requires a PR to `microsoft/winget-pkgs` |

#### Scoop (Recommended on Windows)

```powershell
scoop bucket add nyanime https://github.com/AnjishnuSengupta/ny-cli
scoop install nyanime/ny-cli
```

#### Universal PowerShell Installer

```powershell
irm https://raw.githubusercontent.com/AnjishnuSengupta/ny-cli/main/install.ps1 | iex
```

#### Manual Install with `winget` Dependencies + `npm`

```cmd
winget install OpenJS.NodeJS.LTS shinchiro.mpv Gyan.FFmpeg
npm install -g @anjishnusengupta/ny-cli
```

*`install.ps1`, Scoop `post_install`, and Chocolatey scripts all invoke `npm.cmd` and `ny-cli.cmd` so Windows PowerShell `ExecutionPolicy` never blocks `.ps1` shims.*

### Watch With Friends (Syncplay)

Stream in sync with friends using [Syncplay](https://syncplay.pl/) while keeping English-default multi-track subtitles, AniSkip chapters, and Anime4K shaders:

```bash
# Auto-generate a shareable watch-party room code and join command
ny-cli watch "frieren" -e 1 --syncplay

# Join a friend's room directly (headless --no-gui when both --room and --host are set)
ny-cli watch "frieren" -e 1 --syncplay --room nyanime-frieren-ep1-4821 --host syncplay.pl:8999

# Optional saved defaults
ny-cli config set syncplayHost syncplay.pl:8999
ny-cli config set syncplayName yourname
```

Install Syncplay if not present:
- **macOS:** `brew install --cask syncplay`
- **Fedora:** `sudo dnf install syncplay`
- **Debian / Ubuntu:** `sudo apt install syncplay`
- **Arch Linux:** `sudo pacman -S syncplay`
- **Windows:** `winget install Syncplay.Syncplay`

### Auto-Updates by OS

| OS / Platform | Channel | Update Behavior |
| :--- | :--- | :--- |
| **Arch / Manjaro / EndeavourOS** | AUR (`yay` / `paru`) | Auto-updated via `aur-publish.yml` (tracked by Repology) |
| **Fedora / Nobara / RHEL / Alma / Rocky / CentOS / AL2023** | COPR (`onepunchman/ny-cli`) | Auto-rebuilt via GitHub webhook (14 chroots, `x86_64` + `aarch64`) |
| **Debian / Ubuntu / Mint / Pop!\_OS** | APT (`gh-pages`) | Auto-updated via `publish-apt-repo` on every `v*` tag |
| **macOS & Linuxbrew** | `AnjishnuSengupta/homebrew-tap` | Auto-updated from verified GitHub Release tarball on every `v*` tag |
| **Windows (Scoop)** | `bucket/ny-cli.json` on `main` | Auto-updated from verified GitHub Release tarball on every `v*` tag |
| **Nix / NixOS** | `flake.nix` on `main` | Version synced; hash checked via `nix-check.yml` |
| **npm / npx** | `@anjishnusengupta/ny-cli` | Run `ny-cli update` or `npm install -g @anjishnusengupta/ny-cli@latest` |

---

## Usage & CLI Commands

```bash
# Interactive TUI cockpit
ny-cli
ny-cli -q "frieren"                   # Jump straight to Search

# Discover & stream (supports --json, --fields, --dry-run)
ny-cli search "frieren" --limit 5 --json
ny-cli browse trending --json
ny-cli info anilist::154587
ny-cli watch "frieren" -e 1           # Auto-resumes from saved mpv timestamp
ny-cli download "frieren" -e 1-3

# Library, sync & config
ny-cli history
ny-cli sync                           # Two-way sync with www.nyanime.qd.je
ny-cli auth status
ny-cli config list

# Maintenance & diagnostics
ny-cli update --check
ny-cli doctor
ny-cli completion zsh
ny-cli stop
ny-cli --version
```

---

## Controls & Shortcuts

### Global & Home Cockpit

| Key / Input | Action |
|:---:|:-------|
| `↑` / `↓` or `k` / `j` | Navigate lists & menus |
| `Mouse click / scroll` | Click tabs, buttons, list items; scroll wheels supported |
| `Enter` | Select / Confirm |
| `Space` | Cycle Spotlight anime |
| `w` | Quick-open highlighted Spotlight anime |
| `/` | Open Search or filter active list |
| `:` / `Ctrl+P` | Open Command Palette |
| `?` | Toggle Help overlay |
| `i` | Toggle artwork inspector drawer *(compact terminals)* |
| `Esc` / `b` / `←` | Go back / close overlay |
| `1-9` | Quick select numbered menu item |
| `q` | Quit cleanly |

### Browse, Workspace & Downloads

| Key | Action |
|:---:|:-------|
| `n` / `p` | Next / previous page in Browse |
| `s` | Cycle Browse sort order |
| `a` | Toggle `SUB` / `DUB` in Anime Workspace |
| `m` | Add / remove anime from My List |
| `Enter` | Stream selected episode *(auto-resumes saved progress)* |
| `d` | Download selected episode |
| `A` | Download **all** episodes |
| `c` | Clear finished/failed items in Download Queue |

### During Playback (`mpv`)

| Key | Action |
|:---:|:-------|
| `Space` | Play / Pause |
| `←` / `→` | Seek ±5s |
| `↑` / `↓` | Seek ±60s |
| `v` / `j` | Toggle / cycle subtitle tracks *(English starts selected)* |
| `f` | Fullscreen toggle |
| `m` | Mute audio |
| `q` | Quit player and save exact watch timestamp |

---

## Configuration & Diagnostics

`ny-cli` stores configuration and state in standard platform directories:
- **Linux**: `~/.config/ny-cli/config.json`
- **macOS**: `~/Library/Application Support/ny-cli/config.json`
- **Windows**: `%APPDATA%\ny-cli\config.json`

```json
{
  "relayUrl": "https://ny-cli-relay.your-subdomain.workers.dev",
  "proxyUrl": "http://127.0.0.1:8080",
  "dnsMode": "cloudflare-doh",
  "port": 43201,
  "host": "127.0.0.1"
}
```

| Config Field | Environment Variable | Default | Description |
|:-------------|:---------------------|:--------|:------------|
| `relayUrl` | `NY_RELAY_URL` | *(none)* | Self-hosted Cloudflare Worker relay for AniList/Jikan |
| `proxyUrl` | `NY_PROXY` / `HTTPS_PROXY` | *(none)* | HTTP/HTTPS proxy for backend requests |
| `dnsMode` | `NY_DNS` | `cloudflare-doh` | `cloudflare-doh`, `cloudflare-udp`, or `system` |
| `port` | `PORT` / `NY_PORT` | `43201` | Backend port (auto-increments if busy) |
| `host` | `HOST` | `127.0.0.1` | Backend bind address |

---

## Tech Stack

<div align="center">

| Layer | Technologies |
|:-----:|:-------------|
| **CLI & Terminal** | ![React](https://img.shields.io/badge/React_19-61dafb?style=flat-square&logo=react&logoColor=black) ![Ink](https://img.shields.io/badge/Ink_8-333333?style=flat-square) ![TypeScript](https://img.shields.io/badge/TS_7-3178c6?style=flat-square&logo=typescript&logoColor=white) |
| **Backend & Runtime** | ![Node.js](https://img.shields.io/badge/Node.js_%3E%3D22.0.0-339933?style=flat-square&logo=nodedotjs&logoColor=white) ![Express](https://img.shields.io/badge/Express_5-000000?style=flat-square&logo=express&logoColor=white) ![Undici](https://img.shields.io/badge/Undici_6-gray?style=flat-square) |
| **Metadata APIs** | ![AniList](https://img.shields.io/badge/AniList_GraphQL-02A9FF?style=flat-square&logo=anilist&logoColor=white) ![Kitsu](https://img.shields.io/badge/Kitsu_API-FD755C?style=flat-square) ![AniKoto](https://img.shields.io/badge/AniKoto_API-6366f1?style=flat-square) |
| **Authentication & Sync** | ![Firebase](https://img.shields.io/badge/Firebase_Auth-FFCA28?style=flat-square&logo=firebase&logoColor=black) ![NyAnime](https://img.shields.io/badge/www.nyanime.qd.je-a855f7?style=flat-square) |
| **Playback & Media** | ![mpv](https://img.shields.io/badge/mpv-690D76?style=flat-square&logo=mpv&logoColor=white) ![ffmpeg](https://img.shields.io/badge/ffmpeg-007808?style=flat-square&logo=ffmpeg&logoColor=white) ![yt-dlp](https://img.shields.io/badge/yt--dlp-red?style=flat-square) |

</div>

---

## Project Structure

```
ny-cli/
├── assets/
│   └── screenshots/            # README TUI & diagnostics screenshots (excluded from npm tarball)
├── bin/
│   ├── ny-cli.mjs              # Node launcher (CLI entrypoint)
│   └── lib/
│       ├── backend-client.mjs  # Daemon lifecycle & HTTP client
│       ├── cloud-sync.mjs      # Two-way www.nyanime.qd.je & Firestore sync
│       ├── commands.mjs        # Modular subcommand router & player args
│       ├── mpv-tracker.mjs     # mpv JSON IPC timestamp tracking & resume helpers
│       ├── parser.mjs          # POSIX flag parser
│       └── term.mjs            # Structured JSON & ANSI-safe output
├── src/
│   ├── services/               # TUI API, player, cloud, downloader & storage services
│   └── tui/                    # Responsive Ink 8 components, hooks & screens
├── providers/
│   ├── index.mjs               # Tiered stream resolver aggregator & deduping
│   ├── zokoanime.mjs           # Tier 1 ZokoAnime HLS extractor
│   ├── miruro.mjs              # Tier 1 Miruro (miruro.cx) SSR HLS & multi-sub extractor
│   ├── anikoto.mjs             # Tier 1 Anikoto (anikoto, anikoto-bcdn, vidtube) extractor
│   ├── kickassanime.mjs        # Tier 1 KickAssAnime (kaa.al) extractor
│   ├── shiro.mjs               # Tier 1 Shiro extractor
│   ├── megaplay.mjs            # Tier 1 MegaPlay AES-256-CBC extractor
│   ├── justanime.mjs           # Tier 1 JustAnime HLS extractor
│   ├── shonen.mjs              # Tier 1 Shonen extractor
│   ├── hianime.mjs             # Tier 2 HiAnime (hianime.fm) HLS extractor
│   ├── animeheaven.mjs         # Tier 2 AnimeHeaven extractor
│   ├── vidsrc.mjs              # VidSrc Cinemeta embed resolver
│   ├── match.mjs               # Multi-title scoring & tokenizer
│   └── utils.mjs               # Shared HTTP, crypto & subtitle helpers
├── relay/                      # Optional Cloudflare Worker relay
├── scripts/                    # Version sync, bundle check, esbuild bundler, pre-commit hook
├── tests/                      # Automated CLI, PTY TUI, sync, provider & MPV IPC tests
├── backend.mjs                 # Express 5 API server + AniZip/Kitsu/Nyaa
├── cli-terminal.tsx            # React 19 / Ink 8 TUI entrypoint
├── cli-terminal-fallback.mjs   # Standalone bundled UI fallback
├── config.mjs · dns.mjs · doctor.mjs · net.mjs · paths.mjs · skip.mjs · swr-cache.mjs
├── install.sh · install.ps1    # Universal Linux/macOS/BSD/Termux & Windows installers
├── PKGBUILD · ny-cli.spec · debian/ · packaging/
└── package.json                # npm manifest (@anjishnusengupta/ny-cli)
```

---

## Contributing

1. Require Node.js `>= 22.0.0`.
2. Keep bundle synchronized (`npm run build:fallback && npm run check:bundle`).
3. Keep package versions aligned (`npm run check:versions`).
4. Run full verification (`npm test`).

Install the pre-commit hook:
```bash
cp scripts/pre-commit.sh .git/hooks/pre-commit && chmod +x .git/hooks/pre-commit
```

---

## Star History

<div align="center">

<a href="https://www.star-history.com/?repos=AnjishnuSengupta%2Fny-cli&type=date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=AnjishnuSengupta/ny-cli&type=date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/chart?repos=AnjishnuSengupta/ny-cli&type=date&legend=top-left" />
   <img alt="Star History Chart" src="https://api.star-history.com/chart?repos=AnjishnuSengupta/ny-cli&type=date&legend=top-left" />
 </picture>
</a>

</div>

---

## License

This project is licensed under the **MIT License**.

<div align="center">

<samp>
Educational project — no video content is hosted on our servers.<br/>
All streams are fetched from third-party sources. Use responsibly.
</samp>

<br/>

<img src="https://capsule-render.vercel.app/api?type=waving&color=a855f7&height=100&section=footer" width="100%" />

*"In a world full of filler episodes, be the main arc."* ✦

**Made with 💜 by [Anjishnu](https://github.com/AnjishnuSengupta)**

[![Instagram](https://img.shields.io/badge/@anjishnu.prolly-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://www.instagram.com/anjishnu.prolly)

</div>
