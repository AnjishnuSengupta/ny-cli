<div align="center">

# NY-CLI

<samp>ネコアニメ CLI — Watch and Download Anime from Your Terminal</samp>

<br/>

[![Version](https://img.shields.io/badge/v8.1.0-a855f7?style=flat-square&label=release)](https://github.com/AnjishnuSengupta/ny-cli/releases)
[![npm](https://img.shields.io/npm/v/@anjishnusengupta/ny-cli?style=flat-square&color=22c55e&label=npm)](https://www.npmjs.com/package/@anjishnusengupta/ny-cli)
[![Node](https://img.shields.io/badge/node-%3E%3D20.18.0-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![License](https://img.shields.io/badge/MIT-3b82f6?style=flat-square&label=license)](LICENSE)
[![Stars](https://img.shields.io/github/stars/AnjishnuSengupta/ny-cli?style=flat-square&color=fbbf24)](https://github.com/AnjishnuSengupta/ny-cli/stargazers)
[![Instagram](https://img.shields.io/badge/anjishnu.prolly-E4405F?style=flat-square&logo=instagram&logoColor=white)](https://www.instagram.com/anjishnu.prolly)

<br/>

<kbd>[🌐 **NyAnime Website**](https://www.nyanime.qd.je)</kbd>&nbsp;&nbsp;
<kbd>[📦 **Releases**](https://github.com/AnjishnuSengupta/ny-cli/releases)</kbd>&nbsp;&nbsp;
<kbd>[🐛 **Report Bug**](https://github.com/AnjishnuSengupta/ny-cli/issues)</kbd>

<br/>

</div>

---

<br/>

## What's New in v8.1.0
- **MPV Timestamp Tracking & Resume**: Tracks live `time-pos` and `duration` via `mpv` JSON IPC (`--input-ipc-server`), saves on close/stop/EOF (plus periodic checkpoints) to local storage and cloud sync without overwriting existing progress on launch, and resumes playback with `--start=<seconds>` (`--start-time` for VLC).
- **Smart Continue Watching & ≥ 90% Prompt**: Clicking Continue Watching auto-resumes episodes below 90% right where you left off; episodes at or past 90% ask whether to resume from the saved timestamp or start the next episode (or restart from `0:00` if no next episode exists).
- **Upgraded Direct/HLS Providers (from `nyanime` `40d99fb`)**: Extracts all `anikoto.tv` HLS slots (`anikoto`, `anikoto-bcdn`, `vidtube`) with `skip_data`, updates `hianime.fm` and `kaa.al` domains, promotes KickAssAnime to fast Tier 1, validates MegaPlay `.m3u8` URLs and skip tuples, and deduplicates stream candidates by `origin + pathname`.

## What's New in v8.0.2
- **AniList Title Backfill**: Automatically resolves missing or placeholder `Anime #<id>` titles from AniList when reading watch history via direct Firestore fallback, keeping Continue Watching titles clean.
- **Cross-Origin Callback Compatibility (from v8.0.1)**: Sends `Access-Control-Allow-Private-Network: true` on local OAuth callback responses for HTTPS → `localhost` browser auth flows and includes explicit `anilistId`/`malId` fields in Firestore history records.

## What's New in v8.0.0
- **Complete TUI Cockpit Overhaul & Responsive Layouts**: Rebuilt the interactive terminal interface into a modular React 18 / Ink 5 application (`src/tui/`) with adaptive `wide`, `medium`, and `compact` viewports, persistent navigation history stack (`Esc` / `b`), Command Palette (`:`), Inspector Drawer, and a synchronized animated sakura `NY-CLI` hero banner.
- **Crisp Spotlight & Cover Artwork Rendering**: Upgraded `AnimeArtwork` (`ink-picture`) with Kitty/iTerm2/Sixel/HalfBlock support, `sharp` image transcoding fallback for incompatible image formats, magic-byte validation, and terminal redraw synchronization so posters render crisply without distorting the banner across fullscreen and resized windows.
- **Terminal Mouse & Touch Support**: Enabled SGR mouse click and scroll-wheel interaction (`useTerminalMouse`) across tabs, lists, spotlight cards, and pill buttons while filtering mouse escape sequences cleanly out of text inputs.
- **Full Tier 1/2 Provider Suite + Preserved Torrent Engine**: Integrated the complete tiered streaming stack (`ZokoAnime`, `JustAnime`, `MegaPlay`, `Anikoto`, `Shiro`, `Shonen`, `AllAnime`, `HiAnime`, `KickAssAnime`, `AnimeHeaven`, and `VidSrc`), resilient AniList/AniZip/Kitsu/Jikan metadata fallbacks, and kept Nyaa + WebTorrent P2P streaming intact.
- **English-Default Multi-Track Subtitles**: Automatically loads every available WebVTT subtitle track into `mpv` with English prioritized first (`--sid=1`) so subtitles start in English by default and can be switched live inside `mpv`'s subtitle menu.
- **Two-Way Website & Cloud Watch History Sync**: Rebuilt `cloud-sync` (`bin/lib/cloud-sync.mjs`) to connect directly to `https://www.nyanime.qd.je` (with mirror & direct Firebase Firestore REST fallbacks), perform two-way merge/push reconciliation that deduplicates `anilist::` and `mal::` IDs, auto-sync on TUI startup and playback, and expose `ny-cli sync`.
- **Modular Subcommands & Scriptable CLI**: Added direct CLI subcommands (`search`, `info`, `browse`, `watch`, `download`, `history`, `sync`, `list`, `config`, `auth`), `--json` / `--fields` structured output, `--dry-run` previews, XDG config management, and bash/zsh/fish shell completions.

<br/>

---

<br/>

## Features

<div align="center">

```
╭─────────────────────────────────────────────────────────────────╮
│                                                                 │
│   🎬  STREAMING          👤  EXPERIENCE        🔧  TECHNICAL    │
│   ───────────────        ───────────────       ───────────────  │
│                                                                 │
│   ▸ HLS & Embed Streams  ▸ User Accounts       ▸ React/Ink UI   │
│   ▸ Multi-Provider       ▸ Watch History       ▸ Node >=20.18   │
│   ▸ Episode Downloader   ▸ Cloud Sync          ▸ AniList GQL    │
│   ▸ Offline Playback     ▸ Continue Watching   ▸ Kitsu & AniKoto│
│   ▸ Artwork Display      ▸ 97% Auto-Advance    ▸ mpv IPC & VLC  │
│   ▸ Sub/Dub Selection    ▸ Profile System      ▸ Firebase Auth  │
│                                                                 │
╰─────────────────────────────────────────────────────────────────╯
```

</div>

<br/>

<details>
<summary><b>Streaming & Download Highlights</b></summary>

<br/>

| Feature | Description |
|:--------|:------------|
| **Subtitled Downloads** | Download episodes directly as MP4 with embedded soft subtitles (`mov_text`) and `.vtt` sidecars |
| **Instant Local Playback** | Plays downloaded episodes locally from disk with zero network latency |
| **BitTorrent Streaming** | Stream 1080p anime torrents directly via WebTorrent with curated high-uptime & `wss://` trackers |
| **English-Default Subtitles** | Multi-track subtitle loading in `mpv` with English selected automatically (`--sid=1`) |
| **Sub/Dub Selection** | Choose sub or dub per anime — preference saved and synced to cloud |
| **Anime Artwork** | Crisp terminal cover art via Kitty, iTerm2, Sixel, or HalfBlock (`ink-picture` + `sharp`) |
| **Watch Progress** | Tracks watch position and episode history across sessions |
| **97% Auto-Advance** | Episode 90%+ watched prompts seamless continuation to the next episode |
| **Multi-Provider Engine** | Resolves across ZokoAnime, JustAnime, MegaPlay, Anikoto, Shiro, Shonen, AllAnime, HiAnime, KickAssAnime, AnimeHeaven & VidSrc |
| **In-CLI Provider Controls** | Toggle streaming providers ON or OFF live from Settings (`config.json` persisted) |
| **Player Support** | MPV (recommended) or VLC — auto-detected |

</details>

<details>
<summary><b>User Features</b></summary>

<br/>

| Feature | Description |
|:--------|:------------|
| **Browser Auth** | Automated OAuth login via www.nyanime.qd.je with strict loopback state validation |
| **Watch History** | Track all watched episodes with timestamps and progress |
| **Cloud Sync** | Seamless sync with watch time to www.nyanime.qd.je |
| **Continue Watching** | Resume exactly where you left off |
| **Trending & Airing** | Browse trending, airing, and seasonal anime with distinct catalogs |
| **Fast Search** | Instant anime search with SWR caching and fallback to Kitsu / AniKoto |

</details>

<details>
<summary><b>UI Features</b></summary>

<br/>

| Feature | Description |
|:--------|:------------|
| **Animated Hero Banner** | Synchronized sakura & palette gradient animation on the `NY-CLI` banner |
| **Mouse & Touch Input** | Clickable tabs, lists, spotlight actions, and scroll-wheel navigation |
| **Command Palette** | Instant `:` command launcher for navigation, discovery, and settings |
| **Responsive Split Layout** | Adapts cleanly between wide cockpit, medium, and compact terminal sizes |
| **Progress Badges** | Visual watched badges and episode indicators in Continue Watching |
| **Reliable Navigation** | Persistent screen stack with `Esc` / `b` back navigation and overlay dismissal |

</details>

<br/>

---

<br/>

## Metadata & Streaming Architecture

| Component | Service | Role | Status |
|:----------|:--------|:-----|:------:|
| **Primary Metadata** | **AniList GraphQL** | Search, trending, spotlight, synopsis, genres, artwork | ✅ Active |
| **Secondary Metadata** | **AniZip / AniKoto** | Episode lists, MAL/AniList ID mapping, trending fallback | ✅ Active |
| **Tertiary Metadata** | **Kitsu API** | Fallback search, episode metadata, multi-season counts | ✅ Active |
| **Quaternary Metadata** | **Jikan API v4** | Fallback search, anime details | ⚠️ Secondary |
| **Tier 1 Streams** | **ZokoAnime · JustAnime · MegaPlay · Anikoto** | Encrypted/direct HLS streams + WebVTT subtitles | ✅ Active |
| **Tier 2 Streams** | **Shiro · Shonen · AllAnime · HiAnime · KickAssAnime · AnimeHeaven** | Multi-source HLS & MP4 fallback extraction | ✅ Active |
| **Embed Fallback** | **VidSrc** | Cinemeta / IMDb embed stream fallback | ✅ Active |
| **P2P: BitTorrent** | **Nyaa & WebTorrent** | Direct 1080p torrent streaming with curated trackers | ✅ Active |

<br/>

---

<br/>

## Installation & Quick Start

<div align="center">

[![Packaging status](https://repology.org/badge/vertical-allrepos/ny-cli.svg)](https://repology.org/project/ny-cli/versions)

</div>

<br/>

### Prerequisites

| Dependency | Required | Description |
|:-----------|:--------:|:------------|
| **Node.js** | ✅ | Version **>= 20.18.0** |
| **npm** | ✅ | Package manager |
| **mpv** | ✅ | Video player (recommended) or VLC |
| **ffmpeg** | ✅ | Stream downloader and muxer (recommended) |
| **yt-dlp** | ⬜ | Optional fallback downloader |

<br/>

### Linux Installation

#### Method 1: One-Line Direct Install (Recommended)

```bash
curl -fsSL https://raw.githubusercontent.com/AnjishnuSengupta/ny-cli/main/install.sh | sh
```
*The installer automatically detects your distribution (`apt`, `dnf`, `pacman`, `zypper`, `apk`), installs `mpv` and `ffmpeg`, installs `ny-cli` globally, ensures the binary is symlinked to your PATH, and runs a diagnostic health check.*

#### Method 2: Arch Linux / Manjaro (AUR)

Install via `yay`:
```bash
yay -S ny-cli
```
Or via `paru`:
```bash
paru -S ny-cli
```

#### Method 3: Via npm / npx

```bash
# Install globally
npm install -g @anjishnusengupta/ny-cli

# Or run directly without global install via npx
npx @anjishnusengupta/ny-cli
```

> **Note on `npx`:** Because unscoped `ny-cli` on npm belongs to a different unrelated package, use `npx @anjishnusengupta/ny-cli` when running without installing first (once installed globally, `ny-cli` and `npx ny-cli` use your local binary).

Install system media tools using your package manager:
```bash
# Ubuntu / Debian / Mint / Pop!_OS
sudo apt install mpv ffmpeg

# Fedora / RHEL
sudo dnf install mpv ffmpeg

# Arch Linux / Manjaro
sudo pacman -S mpv ffmpeg

# openSUSE
sudo zypper install mpv ffmpeg

# Alpine
sudo apk add mpv ffmpeg
```

<br/>

### macOS Installation

#### Method 1: One-Line Direct Install (Recommended)

```bash
curl -fsSL https://raw.githubusercontent.com/AnjishnuSengupta/ny-cli/main/install.sh | sh
```
*Installs `mpv` and `ffmpeg` via Homebrew, installs `ny-cli` globally via npm, and runs diagnostics.*

#### Method 2: Via npm & Homebrew

```bash
brew install mpv ffmpeg
npm install -g @anjishnusengupta/ny-cli
```

<br/>

### Windows Installation

#### Method 1: One-Line Direct Install via PowerShell (Recommended)

Open **PowerShell** as Administrator or standard user and run:

```powershell
irm https://raw.githubusercontent.com/AnjishnuSengupta/ny-cli/main/install.ps1 | iex
```

Or using `curl`:
```cmd
curl -fsSL https://raw.githubusercontent.com/AnjishnuSengupta/ny-cli/main/install.ps1 -o install.ps1 && powershell -ExecutionPolicy Bypass -File install.ps1
```
*The Windows installer checks Node.js, installs `mpv` and `ffmpeg` via `winget`, installs `ny-cli` globally, configures environment PATH, and runs the diagnostics check.*

#### Method 2: Via npm & winget

```cmd
# 1. Install media dependencies
winget install shinchiro.mpv Gyan.FFmpeg

# 2. Install ny-cli globally
npm install -g @anjishnusengupta/ny-cli
```

<br/>

---

<br/>

## Usage & CLI Commands

```bash
# Start interactive terminal UI cockpit
ny-cli

# Jump directly to search inside the TUI
ny-cli -q "frieren"

# Scriptable subcommands (with optional --json / --fields / --dry-run)
ny-cli search "frieren" --limit 5 --json
ny-cli browse trending --json
ny-cli info anilist::154587
ny-cli watch "frieren" -e 1
ny-cli download "frieren" -e 1-3
ny-cli history
ny-cli sync

# Manage cloud sync account & config
ny-cli auth status
ny-cli config list

# Update, diagnostics, completions & control
ny-cli update --check
ny-cli doctor
ny-cli completion zsh
ny-cli --help
ny-cli --version
ny-cli stop
```

<br/>

---

<br/>

## Controls & Shortcuts

### Menu & Search Navigation

| Key | Action |
|:---:|:-------|
| `↑` / `k` | Move up |
| `↓` / `j` | Move down |
| `Enter` | Select / Confirm |
| `b` / `←` / `Esc` | Go back |
| `1-9` | Quick select item number |
| `q` | Quit |

### Episode Selection & Downloading

| Key | Action |
|:---:|:-------|
| `Enter` | Stream selected episode (or download in download mode) |
| `d` | Download selected episode |
| `a` | Download **all** episodes in queue |
| `b` / `Esc` | Return to anime details |

### Download Queue Screen

| Key | Action |
|:---:|:-------|
| `b` / `Esc` | Return to previous screen (downloads continue in background) |
| `c` | Clear completed and failed downloads |

### During Playback (mpv)

| Key | Action |
|:---:|:-------|
| `Space` | Play / Pause |
| `←` / `→` | Seek ±5s |
| `↑` / `↓` | Seek ±60s |
| `f` | Fullscreen toggle |
| `v` | Toggle subtitles |
| `m` | Mute audio |
| `q` | Quit player and save watch progress |

<br/>

---

<br/>

## Configuration & Diagnostics

### Configuration File (`config.json`)

ny-cli stores user settings in standard XDG directories:
- **Linux**: `~/.config/ny-cli/config.json`
- **macOS**: `~/Library/Application Support/ny-cli/config.json`
- **Windows**: `%APPDATA%\ny-cli\config.json`

Example `config.json`:
```json
{
  "relayUrl": "https://ny-cli-relay.your-subdomain.workers.dev",
  "proxyUrl": "http://127.0.0.1:8080",
  "dnsMode": "cloudflare-doh",
  "port": 43201,
  "host": "127.0.0.1"
}
```

### Supported Settings & Environment Variables

| Config Field | Environment Variable | Default | Description |
|:-------------|:---------------------|:--------|:------------|
| `relayUrl` | `NY_RELAY_URL` | *(none)* | URL of self-hosted Cloudflare Worker relay for AniList/Jikan |
| `proxyUrl` | `NY_PROXY` / `HTTPS_PROXY` | *(none)* | HTTP/HTTPS proxy to route backend requests through |
| `dnsMode` | `NY_DNS` | `cloudflare-doh` | DNS resolution mode: `cloudflare-doh`, `cloudflare-udp`, or `system` |
| `port` | `PORT` / `NY_PORT` | `43201` | Backend port (auto-increments if port is occupied) |
| `host` | `HOST` | `127.0.0.1` | Backend bind address |

<br/>

### Diagnostics (`ny-cli --doctor`)

Run `ny-cli --doctor` anytime to verify your environment:
```
ny-cli doctor
=============
Package Version: 8.1.0
Node.js:         v22.23.1 (supported: >=20.18.0)
UI Runtime:      node (v22.23.1)
Config Dir:      ~/.config/ny-cli (writable)
State Dir:       ~/.local/state/ny-cli (writable)
DNS Mode:        cloudflare-doh

Checking DNS Layers:
  DoH (1.1.1.1):   PASS
  DoH (8.8.8.8):   PASS
  UDP (Cloudflare): PASS
  Active (cloudflare-doh): PASS via cloudflare-doh:1.1.1.1

Checking Backend:
  Backend:       PASS - started successfully on port 43299 (reported v8.1.0)

Checking Network Endpoints:
  AniList:       reachable (200 OK)
  AniKoto:       reachable (200 OK)
  Kitsu:         reachable (200 OK)
  Jikan:         reachable (200 OK)
  Relay:         not configured (optional)

Checking Media Tools:
  mpv:           installed (mpv v0.41.0)
  vlc:           installed (VLC v3.0.24)
  ffmpeg:        installed (ffmpeg v8.1.3)
  yt-dlp:        installed (2026.08.19) (optional)

-----------------------------
Doctor result: PASS (all required checks passed)
```

<br/>

---

<br/>

## Tech Stack

<div align="center">

| Layer | Technologies |
|:-----:|:-------------|
| **CLI & Terminal** | ![React](https://img.shields.io/badge/React_18-61dafb?style=flat-square&logo=react&logoColor=black) ![Ink](https://img.shields.io/badge/Ink_5-333333?style=flat-square) ![TypeScript](https://img.shields.io/badge/TSX-3178c6?style=flat-square&logo=typescript&logoColor=white) |
| **Backend & Runtime** | ![Node.js](https://img.shields.io/badge/Node.js_%3E%3D20.18.0-339933?style=flat-square&logo=nodedotjs&logoColor=white) ![Express](https://img.shields.io/badge/Express_5-000000?style=flat-square&logo=express&logoColor=white) ![Undici](https://img.shields.io/badge/Undici_6-gray?style=flat-square) |
| **Metadata APIs** | ![AniList](https://img.shields.io/badge/AniList_GraphQL-02A9FF?style=flat-square&logo=anilist&logoColor=white) ![Kitsu](https://img.shields.io/badge/Kitsu_API-FD755C?style=flat-square) ![AniKoto](https://img.shields.io/badge/AniKoto_API-6366f1?style=flat-square) |
| **Authentication & Sync** | ![Firebase](https://img.shields.io/badge/Firebase_Auth-FFCA28?style=flat-square&logo=firebase&logoColor=black) ![NyAnime](https://img.shields.io/badge/www.nyanime.qd.je-a855f7?style=flat-square) |
| **Playback & Media** | ![mpv](https://img.shields.io/badge/mpv-690D76?style=flat-square&logo=mpv&logoColor=white) ![ffmpeg](https://img.shields.io/badge/ffmpeg-007808?style=flat-square&logo=ffmpeg&logoColor=white) ![yt-dlp](https://img.shields.io/badge/yt--dlp-red?style=flat-square) |

</div>

<br/>

---

<br/>

## Project Structure

```
ny-cli/
├── bin/
│   ├── ny-cli.mjs              # Node launcher (CLI entrypoint)
│   └── lib/
│       ├── args.mjs            # CLI argument & option schema
│       ├── backend-client.mjs  # Daemon lifecycle & HTTP client
│       ├── cloud-sync.mjs      # Two-way www.nyanime.qd.je & Firestore sync
│       ├── commands.mjs        # Modular subcommand router & player args
│       ├── parser.mjs          # POSIX flag parser
│       └── term.mjs            # Structured JSON & ANSI-safe output
├── src/
│   ├── services/               # TUI API, player, cloud & storage services
│   └── tui/                    # Responsive Ink 5 components, hooks & screens
├── providers/
│   ├── index.mjs               # Tiered stream resolver aggregator
│   ├── zokoanime.mjs           # Tier 1 ZokoAnime HLS extractor
│   ├── justanime.mjs           # Tier 1 JustAnime HLS extractor
│   ├── megaplay.mjs            # Tier 1 MegaPlay AES-256-CBC extractor
│   ├── anikoto.mjs             # Tier 1 Anikoto extractor
│   ├── shiro.mjs               # Tier 2 Shiro extractor
│   ├── shonen.mjs              # Tier 2 Shonen extractor
│   ├── allanime.mjs            # Tier 2 AllAnime extractor
│   ├── hianime.mjs             # Tier 2 HiAnime HLS extractor
│   ├── kickassanime.mjs        # Tier 2 KickAssAnime extractor
│   ├── animeheaven.mjs         # Tier 2 AnimeHeaven extractor
│   ├── vidsrc.mjs              # VidSrc Cinemeta embed resolver
│   ├── match.mjs               # Multi-title scoring & tokenizer
│   └── utils.mjs               # Shared HTTP, crypto & subtitle helpers
├── relay/
│   ├── worker.mjs              # Cloudflare Worker relay script
│   └── wrangler.toml           # Worker deployment configuration
├── scripts/
│   ├── pre-commit.sh           # Local Git pre-commit hook (bundle & version checks)
│   ├── sync-version.js         # Single-source version synchronizer
│   ├── check-versions.mjs      # Repository-wide version assertion
│   ├── check-bundle.mjs        # Production bundle verifier
│   └── build-bundle.mjs        # Fallback UI bundler (esbuild)
├── backend.mjs                 # Express 5 API server + AniZip/Kitsu/Nyaa
├── cli-terminal.tsx            # React / Ink TUI entrypoint
├── cli-terminal-fallback.mjs   # Standalone bundled UI fallback
├── config.mjs                  # XDG configuration loader
├── dns.mjs                     # DNS-over-HTTPS (DoH) engine
├── doctor.mjs                  # System diagnostics & health check
├── net.mjs                     # Undici HTTP client wrapper
├── paths.mjs                   # Cross-platform XDG file paths
├── skip.mjs                    # AniSkip v2 chapter integration
├── swr-cache.mjs               # Stale-While-Revalidate memory cache
├── install.sh                  # Universal Linux & macOS installer
├── install.ps1                 # Universal Windows PowerShell installer
├── package.json                # npm manifest and dependencies
├── PKGBUILD                    # Arch Linux AUR package specification
├── ny-cli.spec                 # RPM package specification
├── debian/                     # Debian / Ubuntu deb package files
└── LICENSE                     # MIT License
```

<br/>

---

<br/>

## Contributing

Contributions are welcome! Please make sure that all changes adhere to:
1. Node.js >= 20.18.0 runtime compatibility
2. Bundle synchronization (`npm run check:bundle` or `node scripts/check-bundle.mjs`)
3. Version consistency across packaging manifests (`npm run check:versions`)

Before committing changes, install the git pre-commit hook from `scripts/pre-commit.sh`:
```bash
cp scripts/pre-commit.sh .git/hooks/pre-commit && chmod +x .git/hooks/pre-commit
```

If you modify `cli-terminal.tsx` or any module inlined into the fallback bundle (`config.mjs`, `paths.mjs`), rebuild the fallback bundle with:
```bash
npm run build:fallback
```

<br/>

---

<br/>

## Star History

<br/>

<div align="center">

<a href="https://www.star-history.com/?repos=AnjishnuSengupta%2Fny-cli&type=date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=AnjishnuSengupta/ny-cli&type=date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/chart?repos=AnjishnuSengupta/ny-cli&type=date&legend=top-left" />
   <img alt="Star History Chart" src="https://api.star-history.com/chart?repos=AnjishnuSengupta/ny-cli&type=date&legend=top-left" />
 </picture>
</a>

</div>

<br/>

---

<br/>

## License

This project is licensed under the **MIT License**.

<div align="center">

### Disclaimer

<samp>
This is an educational project. No video content is hosted on our servers.<br/>
All streams are fetched from third-party sources. Use responsibly.
</samp>

<br/>
<br/>

---

<br/>

<img src="https://capsule-render.vercel.app/api?type=waving&color=a855f7&height=100&section=footer" width="100%" />

<br/>

<samp>

*"In a world full of filler episodes, be the main arc."* ✦

</samp>

<br/>

**Made with 💜 by [Anjishnu](https://github.com/AnjishnuSengupta)**

[![Instagram](https://img.shields.io/badge/@anjishnu.prolly-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://www.instagram.com/anjishnu.prolly)

<br/>

⭐ Star this repo if you found it useful!

</div>
