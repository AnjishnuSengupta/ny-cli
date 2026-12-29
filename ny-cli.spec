%global debug_package %{nil}

Name:           ny-cli
Version:        8.3.2
Release:        1%{?dist}
Summary:        Beautiful terminal anime streaming client with artwork display and cloud sync

License:        MIT
URL:            https://github.com/AnjishnuSengupta/ny-cli
Source0:        %{name}-%{version}.tar.gz

BuildRequires:  nodejs >= 22.0.0
BuildRequires:  npm
Requires:       nodejs >= 22.0.0
Recommends:     mpv chafa
Suggests:       vlc

%description
NY-CLI is a beautiful terminal anime streaming client with React/Ink UI.
Features anime artwork display via Jikan API, watch progress tracking with
mpv IPC, 97%% auto-advance, cloud sync to www.nyanime.qd.je, animated gradients,
ripple effects, and support for mpv and VLC players.

%prep
%autosetup

%build
export npm_config_cache="%{_builddir}/npm-cache"
[ -f anjishnusengupta-ny-cli-*.tgz ] || npm pack

%install
export npm_config_cache="%{_builddir}/npm-cache"
mkdir -p %{buildroot}%{_prefix}
tarball=$(ls -1 anjishnusengupta-ny-cli-*.tgz | head -n 1)
npm install -g --prefix %{buildroot}%{_prefix} --cache "%{_builddir}/npm-cache" --no-audit --no-fund "$tarball"
find %{buildroot}%{_prefix} -type d -exec chmod 755 {} +
find %{buildroot}%{_prefix} -type f -exec chmod u=rwX,go=rX {} +
chmod 755 %{buildroot}%{_bindir}/ny-cli 2>/dev/null || true

install -Dm644 LICENSE %{buildroot}%{_licensedir}/%{name}/LICENSE
install -Dm644 README.md %{buildroot}%{_docdir}/%{name}/README.md

%files
%license LICENSE
%doc README.md
%{_bindir}/ny-cli
%{_prefix}/lib/node_modules/@anjishnusengupta/ny-cli

%changelog
* Wed Dec 30 2026 Anjishnu Sengupta <itsaemail@duck.com> - 8.3.2-1
- Release v8.3.2
- Respect cloud deletion tombstones and historyClearedAt during Continue Watching sync
- Harden Windows install.ps1, Chocolatey, Scoop, and Windows command lookups (where/npm.cmd)
- Auto-update Scoop and Homebrew manifests directly from verified GitHub Release tarballs

* Sun Dec 27 2026 Anjishnu Sengupta <itsaemail@duck.com> - 8.2.0-1
- Release v8.2.0
- Fix native Kitty/iTerm2/Sixel poster vanish/reappear flicker via Ink 8 incrementalRendering and direct cell-only border/cursor animations
- Remove broken AllAnime provider (dropped upstream by ani-cli V5) and add Miruro (miruro.cx) Tier 1 HLS/multi-sub provider
- Upgrade runtime/UI stack to Ink 8, React 19, TypeScript 7 (Node.js >= 22.0.0) and dynamic provider config validation

* Sat Dec 26 2026 Anjishnu Sengupta <itsaemail@duck.com> - 8.1.0-1
- Release v8.1.0
- Add mpv JSON IPC timestamp tracking, Continue Watching auto-resume, and >= 90%% next-episode prompt
- Upgrade direct/HLS providers: multi-slot anikoto.tv extraction, kaa.al and hianime.fm domains, origin+pathname deduplication

* Tue Dec 22 2026 Anjishnu Sengupta <itsaemail@duck.com> - 8.0.2-1
- Release v8.0.2
- Backfill missing or placeholder Anime #<id> titles from AniList on Firestore fallback sync
- Add Private Network Access header and explicit AniList/MAL IDs (from v8.0.1)

* Thu Dec 17 2026 Anjishnu Sengupta <itsaemail@duck.com> - 8.0.0-1
- Release v8.0.0
- Responsive Ink TUI cockpit with animated sakura banner and Kitty/Sixel/HalfBlock artwork
- Terminal mouse/touch interaction, Escape back navigation, and English-default multi-track subtitles
- Full nyanimev2 Tier 1/2 streaming provider suite with preserved BitTorrent support
- Two-way watch history sync with www.nyanime.qd.je and direct Firestore REST fallback

* Sun Nov 08 2026 Anjishnu Sengupta <itsaemail@duck.com> - 7.1.0-1
- Initial Fedora COPR packaging for NY-CLI 7.1.0

* Sun Nov 08 2026 Anjishnu Sengupta <itsaemail@duck.com> - 7.1.0-1
- Release v7.1.0
- Add VidSrc streaming provider with multi-source fallback
- Multi-title search matching engine (English, romaji, native, synonyms)
- In-terminal provider configuration toggles
- Subtitle extraction and muxing during stream downloads
- Curated high-uptime torrent trackers and WebTorrent integration
- Platform-standard state/config directory migration and permission hardening
- Package manager update command detection and collision prevention

* Sun Apr 05 2026 Anjishnu Sengupta <itsaemail@duck.com> - 5.1.2-1
- React/Ink terminal UI with animated gradients and ripple effects
- Anime artwork display via Jikan API + chafa
- Watch progress tracking via mpv IPC
- 97%% auto-advance feature for completed episodes
- Enhanced cloud sync with watch time
- Production-ready universal installer

* Tue Feb 17 2026 Anjishnu Sengupta <itsaemail@duck.com> - 3.0.0-1
- Self-hosted scraping via AllAnime adapter backend
- Parallel server racing with Promise.any() for faster streaming
- Reduced timeouts for faster responsiveness
- Published as scoped npm package @anjishnusengupta/ny-cli

* Sat Jan 03 2026 Anjishnu Sengupta <itsaemail@duck.com> - 2.5.0-1
- Unified Continue Watching: CLI and website share the same history
- Cloud sync uses main Firestore history field for bidirectional sync
- Server fetches malId from API for proper website compatibility

* Sun Dec 28 2025 Anjishnu Sengupta <itsaemail@duck.com> - 2.0.0-1
- Cloud sync: Fetch watch history from www.nyanime.qd.je website
- Cloud sync: Push watch history from ny-cli to website
- Fixed duplicate entries in continue watching list
- Improved history deduplication

* Sat Dec 20 2025 Anjishnu Sengupta <itsaemail@duck.com> - 1.0.0-1
- Initial package release
- Terminal-based anime streaming client
- Search, trending, watch history features
- Support for mpv, vlc, iina players
- Cloud sync via www.nyanime.qd.je
