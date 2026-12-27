import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { type ChildProcess } from 'node:child_process';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Box, Spacer, useApp, useInput } from 'ink';
import type {
  AnimeInfo,
  AnimeSummary,
  DownloadTask,
  HistoryEntry,
  ListItem,
  MyListItem,
  ProviderCandidate,
  ScreenId,
  Settings,
  StatusState,
  WorkspaceTab,
} from '../types.js';
import { getAnimeDisplayTitle, GLYPHS, theme } from './theme.js';
import { useTerminalSize } from './hooks/useTerminalSize.js';
import { fetchAnimeInfo, fetchHomeFeed, getJson, searchAnime } from '../services/api.js';
import {
  addToMyList,
  getHistory,
  getMyList,
  getToken,
  getUsername,
  getWatchPercentage,
  getWatchProgress,
  isInMyList,
  isLoggedIn,
  loadAppSettings,
  logoutAuth,
  removeFromMyList,
  saveAppSettings,
  saveAuth,
  saveToHistory,
  saveWatchProgress,
} from '../services/storage.js';
import {
  formatTimestamp,
  shouldResumeAt,
  type MpvPlaybackState,
  type MpvProgressTracker,
} from '../../bin/lib/mpv-tracker.mjs';
import { mergeCloudHistory, startOAuthLoopbackServer, syncToCloud, verifyFirebaseUser } from '../services/cloud.js';
import {
  launchProviderPlayback,
  launchTrailer,
  resolveEpisodeProviders,
  stopActivePlayback,
} from '../services/player.js';
import { executeDownloadTask } from '../services/downloader.js';
import { CockpitHeader } from './components/CockpitHeader.js';
import { KeybindFooter } from './components/KeybindFooter.js';
import { CommandPalette } from './components/CommandPalette.js';
import { HelpOverlay } from './components/HelpOverlay.js';
import { SelectableList } from './components/SelectableList.js';
import { artworkRedrawBus, ExitSplash, setOverlayOpen } from './components/AnimeEffects.js';
import { HomeHubScreen } from './screens/HomeHubScreen.js';
import { SearchScreen } from './screens/SearchScreen.js';
import { BROWSE_CATEGORIES, BrowseResultsScreen, SEASON_OPTIONS } from './screens/BrowseScreen.js';
import { AnimeWorkspaceScreen } from './screens/AnimeWorkspaceScreen.js';
import { PlayingScreen } from './screens/PlayingScreen.js';
import { SettingsScreen } from './screens/SettingsScreen.js';
import {
  DownloadsScreen,
  LoginWaitingScreen,
  ManualLoginScreen,
  ProfileScreen,
  SplitListScreen,
} from './screens/LibraryScreens.js';

export const quitBus = new EventEmitter();

interface AppProps {
  version: string;
  initialQuery?: string;
}

function getSectionTitle(screen: ScreenId, animeInfo: AnimeInfo | null): string {
  switch (screen) {
    case 'home': return 'Home';
    case 'search': return 'Search Anime';
    case 'browse-category':
    case 'browse-genre':
    case 'browse-season':
    case 'browse-results': return 'Browse & Discover';
    case 'anime-workspace': return animeInfo ? getAnimeDisplayTitle(animeInfo) : 'Anime Details';
    case 'continue': return 'Continue Watching';
    case 'mylist': return 'My List';
    case 'downloads': return 'Downloads';
    case 'profile':
    case 'login':
    case 'login-token':
    case 'login-waiting': return 'Profile & Cloud Sync';
    case 'settings': return 'Settings';
    case 'playing': return 'Now Playing';
    case 'auto-advance': return 'Continue Watching?';
  }
}

function getFooterHints(screen: ScreenId, mode: 'wide' | 'medium' | 'compact'): string {
  const compactExtra = mode === 'compact' ? ' · i: art' : '';
  switch (screen) {
    case 'home':
      return mode === 'medium'
        ? `Click/Enter: open · Space: next spotlight · /: search · ? help · q quit`
        : `Click/↑↓: navigate · Space: spotlight · w: watch · /: search${compactExtra} · ? help · q quit`;
    case 'search':
      return `Click/Enter: search or open · /: edit · Esc/b: back · q quit`;
    case 'browse-results':
      return `Click/Enter: open · n/p: page · s: sort · m: save${compactExtra} · Esc/b: back`;
    case 'anime-workspace':
      return `Click/Enter: play · f: watch party · d: download · A: dl all · a: sub/dub · Esc/b: back`;
    case 'playing':
      return `Click/Enter: control · Esc/b: back to episodes · q quit`;
    case 'downloads':
      return `c: clear finished · Esc/b: back · q quit`;
    case 'settings':
      return `Click/◀▶: change · Esc/b: back · q quit`;
    default:
      return `Click/Enter: select · Esc/b: back · ? help · q quit`;
  }
}

export function App({ version, initialQuery = '' }: AppProps) {
  const { exit } = useApp();
  const layout = useTerminalSize();

  const [navStack, setNavStack] = useState<ScreenId[]>(() => [initialQuery ? 'search' : 'home']);
  const screen = navStack[navStack.length - 1] || 'home';

  const navigate = useCallback((next: ScreenId) => {
    setNavStack((prev) => (prev[prev.length - 1] === next ? prev : [...prev, next]));
  }, []);

  const replaceTop = useCallback((next: ScreenId) => {
    setNavStack((prev) => [...prev.slice(0, -1), next]);
  }, []);

  const goBack = useCallback(() => {
    setNavStack((prev) => {
      if (prev.length > 1) return prev.slice(0, -1);
      return prev[0] === 'home' ? prev : ['home'];
    });
  }, []);

  const switchTab = useCallback((tab: WorkspaceTab) => {
    const map: Record<WorkspaceTab, ScreenId> = {
      home: 'home',
      search: 'search',
      browse: 'browse-category',
      continue: 'continue',
      mylist: 'mylist',
      downloads: 'downloads',
      profile: 'profile',
      settings: 'settings',
    };
    const next = map[tab];
    if (tab === 'home') {
      setNavStack(['home']);
    } else {
      setNavStack((prev) => (prev[prev.length - 1] === next ? prev : [...prev, next]));
    }
  }, []);

  const [settings, setSettings] = useState<Settings>(() => loadAppSettings());
  const [history, setHistory] = useState<HistoryEntry[]>(() => getHistory());
  const [myList, setMyList] = useState<MyListItem[]>(() => getMyList());
  const [downloadQueue, setDownloadQueue] = useState<DownloadTask[]>([]);
  const [status, setStatus] = useState<StatusState>({
    message: 'Youkoso! Ready to stream',
    type: 'info',
    loading: false,
  });

  // Home feed & search
  const [trendingFeed, setTrendingFeed] = useState<AnimeSummary[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [searchResults, setSearchResults] = useState<AnimeSummary[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  // Browse state
  const [browseCategory, setBrowseCategory] = useState('trending');
  const [browseCategoryTitle, setBrowseCategoryTitle] = useState('Trending Now');
  const [browseGenre, setBrowseGenre] = useState('Action');
  const [browseSeason, setBrowseSeason] = useState('SPRING');
  const [browseYear, setBrowseYear] = useState(2026);
  const [browseSort, setBrowseSort] = useState<'popularity' | 'score' | 'trending' | 'title'>('popularity');
  const [browsePage, setBrowsePage] = useState(1);
  const [browseSource, setBrowseSource] = useState('');
  const [browseAnimes, setBrowseAnimes] = useState<AnimeSummary[]>([]);
  const [genresList, setGenresList] = useState<string[]>([]);

  // Active anime workspace
  const [selectedAnime, setSelectedAnime] = useState<ListItem | null>(null);
  const [animeInfo, setAnimeInfo] = useState<AnimeInfo | null>(null);
  const [audioType, setAudioType] = useState<'sub' | 'dub'>('sub');
  const [autoAdvanceData, setAutoAdvanceData] = useState<{
    currentEp: number;
    nextEp: number | null;
    pct: number;
    watchTime: number;
    duration: number;
    mode: 'sub' | 'dub';
  } | null>(null);

  // Playback state
  const [playingEp, setPlayingEp] = useState<number>(1);
  const [playingPaused, setPlayingPaused] = useState(false);
  const [playingProviders, setPlayingProviders] = useState<ProviderCandidate[]>([]);
  const [playingProviderIndex, setPlayingProviderIndex] = useState(0);
  const [playingAttempts, setPlayingAttempts] = useState<any[]>([]);
  const playerProcRef = useRef<ChildProcess | null>(null);
  const playerTrackerRef = useRef<MpvProgressTracker | null>(null);
  const playingMetaRef = useRef<HistoryEntry | null>(null);
  const switchGenRef = useRef(0);

  // Auth state
  const [loggedIn, setLoggedIn] = useState(() => isLoggedIn());
  const [username, setUsername] = useState(() => getUsername());
  const [userPhotoUrl, setUserPhotoUrl] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState('');
  const [oauthPort, setOauthPort] = useState(8080);
  const stopLoginServerRef = useRef<(() => void) | null>(null);

  // Overlays & input guards
  const [showPalette, setShowPalette] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showInspectorDrawer, setShowInspectorDrawer] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  const persistPlaybackProgress = useCallback(
    (entryMeta: HistoryEntry, state: MpvPlaybackState, shouldCloudSync: boolean) => {
      const dur = Math.max(0, Math.floor(Number(state.duration) || 0));
      const rawPos = Math.max(0, Math.floor(Number(state.watchTime) || 0));
      const pos = dur > 0 ? Math.min(dur, rawPos) : rawPos;
      if (pos <= 0 && dur <= 0) return;

      saveWatchProgress(entryMeta.id, entryMeta.episode, pos, dur);
      const updatedEntry: HistoryEntry = {
        ...entryMeta,
        watchTime: pos,
        duration: dur,
        timestamp: Date.now(),
      };
      saveToHistory(updatedEntry);
      setHistory(getHistory());

      if (shouldCloudSync) {
        const pct = getWatchPercentage(pos, dur);
        setStatus({
          message: `Saved ${entryMeta.title} Ep ${entryMeta.episode} at ${formatTimestamp(pos)}${pct > 0 ? ` (${pct}%)` : ''}`,
          type: 'info',
          loading: false,
        });
        if (isLoggedIn()) {
          void syncToCloud(updatedEntry).then((ok) => {
            if (ok) setSyncMessage('Synced to cloud');
          });
        }
      }
    },
    []
  );

  const handleCleanExit = useCallback(() => {
    stopLoginServerRef.current?.();
    const tracker = playerTrackerRef.current;
    const proc = playerProcRef.current;
    playerTrackerRef.current = null;
    playerProcRef.current = null;
    if (tracker) {
      void stopActivePlayback(tracker, proc).finally(() => {
        setIsExiting(true);
      });
    } else {
      void stopActivePlayback(null, proc);
      setIsExiting(true);
    }
  }, []);

  useEffect(() => {
    if (process.stdout.isTTY && process.stdin.isTTY) {
      process.stdout.write('\x1b[?1000h\x1b[?1006h');
    }
  }, []);

  useEffect(() => {
    const onQuit = () => handleCleanExit();
    quitBus.on('quit', onQuit);
    return () => { quitBus.off('quit', onQuit); };
  }, [handleCleanExit]);

  // Load initial home feed
  useEffect(() => {
    let active = true;
    fetchHomeFeed()
      .then((feed) => {
        if (!active) return;
        const merged = [...feed.trending, ...feed.spotlight, ...feed.popular];
        const seen = new Set<string>();
        const unique = merged.filter((a) => {
          if (!a?.id || seen.has(a.id)) return false;
          seen.add(a.id);
          return true;
        });
        setTrendingFeed(unique);
        setLoadingFeed(false);
      })
      .catch(() => {
        if (active) setLoadingFeed(false);
      });
    return () => { active = false; };
  }, []);

  // Auto-sync cloud history on startup when logged in
  useEffect(() => {
    if (!loggedIn) return;
    let active = true;
    mergeCloudHistory()
      .then((res) => {
        if (!active) return;
        setSyncMessage(res.message);
        setHistory(getHistory());
      })
      .catch(() => {});
    return () => { active = false; };
  }, [loggedIn]);

  // Load avatar if logged in and visiting profile
  useEffect(() => {
    if (screen === 'profile' && loggedIn && !userPhotoUrl) {
      const token = getToken();
      if (token) {
        verifyFirebaseUser(token)
          .then((res) => { if (res.photoUrl) setUserPhotoUrl(res.photoUrl); })
          .catch(() => {});
      }
    }
  }, [screen, loggedIn, userPhotoUrl]);

  useEffect(() => {
    setIsTyping(false);
  }, [screen]);

  const handleSearch = useCallback(async (query: string) => {
    setSearching(true);
    setSearchError('');
    setSearchResults([]);
    setStatus({ message: `Searching "${query}"…`, type: 'info', loading: true });
    try {
      const results = await searchAnime(query, 1);
      setSearchResults(results.slice(0, 25));
      setSearching(false);
      if (results.length === 0) {
        setStatus({ message: `No anime found for "${query}"`, type: 'warning', loading: false });
      } else {
        setStatus({ message: `Found ${results.length} anime for "${query}"`, type: 'success', loading: false });
      }
    } catch (err: any) {
      setSearching(false);
      setSearchError(err?.message || 'Search request failed');
      setStatus({ message: `Search failed: ${err.message}`, type: 'error', loading: false });
    }
  }, []);

  useEffect(() => {
    if (initialQuery) handleSearch(initialQuery);
  }, [initialQuery, handleSearch]);

  const openAnimeWorkspace = useCallback(async (item: ListItem, preferredAudio?: 'sub' | 'dub') => {
    if (!item.id) return;
    setStatus({ message: `Loading "${item.label}"…`, type: 'info', loading: true });
    try {
      const data = await fetchAnimeInfo(item.id);
      const subEps = data?.episodes?.sub || [];
      const dubEps = data?.episodes?.dub || [];
      const hist = getHistory().find((h) => h.id === item.id);
      const mode: 'sub' | 'dub' =
        preferredAudio ||
        hist?.category ||
        (subEps.length > 0 ? 'sub' : dubEps.length > 0 ? 'dub' : 'sub');

      setSelectedAnime(item);
      setAnimeInfo(data);
      setAudioType(mode);
      setShowInspectorDrawer(false);
      navigate('anime-workspace');
      setStatus({ message: `${getAnimeDisplayTitle(data)} loaded`, type: 'success', loading: false });
    } catch (err: any) {
      setStatus({ message: `Failed to load anime: ${err.message}`, type: 'error', loading: false });
    }
  }, [navigate]);

  const playEpisode = useCallback(
    async (
      ep: { id?: string; episodeId?: string; number: number },
      overrideInfo?: AnimeInfo | null,
      overrideMode?: 'sub' | 'dub',
      playOpts?: { startTime?: number; forceRestart?: boolean; watchParty?: boolean }
    ) => {
      const info = overrideInfo ?? animeInfo;
      const mode = overrideMode ?? audioType;
      const title = getAnimeDisplayTitle(info) || selectedAnime?.label || 'Anime';
      setStatus({ message: `Resolving streams for ${title} Ep ${ep.number}…`, type: 'info', loading: true });

      try {
        const { providers, attempts, malId } = await resolveEpisodeProviders({
          animeInfo: info,
          animeTitle: title,
          epNo: ep.number,
          episodeId: ep.episodeId || ep.id,
          mode,
          settings,
          onStatus: (msg) => setStatus({ message: msg, type: 'info', loading: true }),
        });

        if (providers.length === 0) {
          const summary = attempts.length
            ? attempts.map((a: any) => `${a.provider}: ${a.error || 'failed'}`).join('; ')
            : 'no playable sources';
          setStatus({ message: `No stream found (${summary})`, type: 'error', loading: false });
          return;
        }

        const prevTracker = playerTrackerRef.current;
        const prevProc = playerProcRef.current;
        playerTrackerRef.current = null;
        playerProcRef.current = null;
        await stopActivePlayback(prevTracker, prevProc);

        const totalEps = info?.episodes?.[mode]?.length || info?.totalEpisodes || 0;
        const existingProg = info?.id ? getWatchProgress(info.id, ep.number) : null;
        const existingHist = info?.id ? getHistory().find((h) => h.id === info.id && h.episode === ep.number) : undefined;
        const baseWatchTime = playOpts?.forceRestart ? 0 : (existingProg?.watchTime || existingHist?.watchTime || 0);
        const baseDuration = playOpts?.forceRestart ? 0 : (existingProg?.duration || existingHist?.duration || 0);
        const startTime = playOpts?.forceRestart
          ? 0
          : playOpts?.startTime !== undefined
            ? playOpts.startTime
            : shouldResumeAt(baseWatchTime, baseDuration);

        const histEntry: HistoryEntry | null = info?.id
          ? {
              id: info.id,
              title,
              episode: ep.number,
              timestamp: Date.now(),
              category: mode,
              watchTime: startTime > 0 ? startTime : baseWatchTime,
              duration: baseDuration,
              totalEpisodes: totalEps,
              anilistId: info.anilistId ? Number(info.anilistId) || undefined : undefined,
              malId: info.malId || malId || undefined,
            }
          : null;
        playingMetaRef.current = histEntry;

        setPlayingProviders(providers);
        setPlayingProviderIndex(0);
        setPlayingAttempts(attempts);
        setPlayingEp(ep.number);
        setPlayingPaused(false);
        navigate('playing');

        await launchProviderPlayback({
          provider: providers[0],
          providerIndex: 0,
          providerList: providers,
          attempts,
          settings,
          epNo: ep.number,
          malId,
          animeTitle: title,
          mode,
          startTime,
          initialWatchTime: startTime > 0 ? startTime : baseWatchTime,
          initialDuration: baseDuration,
          watchParty: playOpts?.watchParty,
          onProcess: (p) => { playerProcRef.current = p; },
          onTracker: (t) => { playerTrackerRef.current = t; },
          onProgress: (st) => {
            if (histEntry) persistPlaybackProgress(histEntry, st, false);
          },
          onPlaybackClose: (st) => {
            if (histEntry) persistPlaybackProgress(histEntry, st, true);
          },
          onProviderSwitch: (idx) => setPlayingProviderIndex(idx),
          onStatus: (msg, type, loading = false) => setStatus({ message: msg, type, loading }),
        });

        if (histEntry) {
          saveToHistory(histEntry);
          setHistory(getHistory());
          if (isLoggedIn()) {
            void syncToCloud(histEntry).then((ok) => {
              if (ok) setSyncMessage('Synced to cloud');
            });
          }
        }
      } catch (err: any) {
        setStatus({ message: `Playback error: ${err.message}`, type: 'error', loading: false });
      }
    },
    [animeInfo, audioType, selectedAnime, settings, navigate, persistPlaybackProgress]
  );

  const handleResumeHistory = useCallback(async (entry: HistoryEntry) => {
    setStatus({ message: `Loading "${entry.title}"…`, type: 'info', loading: true });
    try {
      const info = await fetchAnimeInfo(entry.id);
      const mode: 'sub' | 'dub' = entry.category === 'dub' ? 'dub' : 'sub';
      setSelectedAnime({ id: entry.id, label: entry.title, imageUrl: info.poster });
      setAnimeInfo(info);
      setAudioType(mode);

      const eps = info.episodes?.[mode] || info.episodes?.sub || [];
      const prog = getWatchProgress(entry.id, entry.episode) ||
        (entry.watchTime || entry.duration
          ? { watchTime: entry.watchTime || 0, duration: entry.duration || 0 }
          : null);
      const watchTime = prog?.watchTime || 0;
      const duration = prog?.duration || 0;
      const pct = prog ? getWatchPercentage(watchTime, duration) : 0;
      const totalKnown = Math.max(eps.length, info.totalEpisodes || 0, entry.totalEpisodes || 0);
      const hasNext = entry.episode < eps.length || (totalKnown > 0 && entry.episode < totalKnown);

      if (pct >= 90) {
        setAutoAdvanceData({
          currentEp: entry.episode,
          nextEp: hasNext ? entry.episode + 1 : null,
          pct,
          watchTime,
          duration,
          mode,
        });
        navigate('auto-advance');
        setStatus({
          message: `Episode ${entry.episode} is ${pct}% watched (${formatTimestamp(watchTime)})`,
          type: 'info',
          loading: false,
        });
      } else {
        const resumeAt = shouldResumeAt(watchTime, duration);
        if (resumeAt > 0) {
          setStatus({
            message: `Resuming ${entry.title} Ep ${entry.episode} from ${formatTimestamp(resumeAt)}…`,
            type: 'success',
            loading: true,
          });
        }
        await playEpisode({ number: entry.episode }, info, mode, { startTime: resumeAt });
      }
    } catch (err: any) {
      setStatus({ message: `Failed to load history item: ${err.message}`, type: 'error', loading: false });
    }
  }, [navigate, playEpisode]);

  const handleRandomAnime = useCallback(async () => {
    setStatus({ message: 'Rolling random anime…', type: 'info', loading: true });
    try {
      const data = await getJson('/api/aniwatch?action=random');
      const pick = data?.randomAnime;
      if (!pick) {
        setStatus({ message: 'Could not find random anime', type: 'warning', loading: false });
        return;
      }
      await openAnimeWorkspace({ id: pick.id, label: pick.name, imageUrl: pick.poster });
    } catch (err: any) {
      setStatus({ message: `Random failed: ${err.message}`, type: 'error', loading: false });
    }
  }, [openAnimeWorkspace]);

  // Browse helpers
  const fetchBrowse = useCallback(
    async (cat: string, opts: { page?: number; genre?: string; season?: string; year?: number; sort?: string } = {}) => {
      const p = opts.page ?? 1;
      const g = opts.genre ?? browseGenre;
      const s = opts.season ?? browseSeason;
      const y = opts.year ?? browseYear;
      const srt = opts.sort ?? browseSort;
      setStatus({ message: `Loading ${cat} (page ${p})…`, type: 'info', loading: true });
      try {
        let url = `/api/aniwatch?action=browse&category=${encodeURIComponent(cat)}&page=${p}`;
        if (cat === 'genre') url += `&genre=${encodeURIComponent(g)}&sort=${encodeURIComponent(srt)}`;
        else if (cat === 'season') url += `&season=${encodeURIComponent(s)}&year=${encodeURIComponent(y)}`;
        const data = await getJson(url);
        const items = data?.animes || [];
        if (!items.length) {
          setStatus({ message: `No anime found for ${cat} (page ${p})`, type: 'warning', loading: false });
          return;
        }
        setBrowseAnimes(items);
        setBrowseCategory(cat);
        setBrowsePage(data?.currentPage || p);
        setBrowseSource(data?.provider || 'auto');
        navigate('browse-results');
        setStatus({ message: `Loaded ${items.length} titles (Page ${p})`, type: 'success', loading: false });
      } catch (err: any) {
        setStatus({ message: `Browse failed: ${err.message}`, type: 'error', loading: false });
      }
    },
    [browseGenre, browseSeason, browseYear, browseSort, navigate]
  );

  // Download Queue Worker
  useEffect(() => {
    if (downloadQueue.some((t) => t.status === 'downloading')) return;
    const nextIdx = downloadQueue.findIndex((t) => t.status === 'pending');
    if (nextIdx === -1) return;

    const task = downloadQueue[nextIdx];
    setDownloadQueue((prev) =>
      prev.map((t, idx) => (idx === nextIdx ? { ...t, status: 'downloading', message: 'Resolving stream…' } : t))
    );

    executeDownloadTask(task, settings, (patch) => {
      setDownloadQueue((prev) => prev.map((t, idx) => (idx === nextIdx ? { ...t, ...patch } : t)));
    });
  }, [downloadQueue, settings]);

  const enqueueDownloads = useCallback(
    (eps: Array<{ id?: string; episodeId?: string; number: number }>) => {
      const title = getAnimeDisplayTitle(animeInfo) || selectedAnime?.label || 'Anime';
      const anilistId =
        animeInfo?.anilistId ? String(animeInfo.anilistId) : String(animeInfo?.id || '').replace(/^anilist::/, '');
      const tasks: DownloadTask[] = eps.map((ep) => ({
        id: ep.episodeId || ep.id,
        anilistId,
        malId: animeInfo?.malId,
        animeTitle: title,
        episodeNumber: ep.number,
        audioMode: audioType,
        status: 'pending',
        progress: 0,
        message: 'Queued',
        titles: animeInfo?.titles || { english: title, romaji: animeInfo?.jname || title },
        year: animeInfo?.year,
      }));
      setDownloadQueue((prev) => [...prev, ...tasks]);
      setStatus({ message: `Queued ${tasks.length} download(s)`, type: 'success', loading: false });
      navigate('downloads');
    },
    [animeInfo, selectedAnime, audioType, navigate]
  );

  const toggleMyListItem = useCallback((item: ListItem) => {
    if (!item.id) return;
    if (isInMyList(item.id)) {
      setMyList(removeFromMyList(item.id));
      setStatus({ message: `Removed "${item.label}" from My List`, type: 'info', loading: false });
    } else {
      setMyList(
        addToMyList({
          id: item.id,
          title: item.label,
          poster: item.imageUrl,
          format: item.meta?.format,
          year: item.meta?.year,
          addedAt: Date.now(),
        })
      );
      setStatus({ message: `Saved "${item.label}" to My List`, type: 'success', loading: false });
    }
  }, []);

  // Auth handlers
  const handleManualLogin = useCallback(async (uid: string) => {
    setStatus({ message: 'Verifying account…', type: 'info', loading: true });
    try {
      const res = await verifyFirebaseUser(uid);
      const uname = res.username || 'AnimeFan';
      saveAuth(uname, uid);
      setLoggedIn(true);
      setUsername(uname);
      if (res.photoUrl) setUserPhotoUrl(res.photoUrl);
      replaceTop('profile');
      setStatus({ message: `Signed in as ${uname}`, type: 'success', loading: false });
      mergeCloudHistory().then(({ message }) => {
        setSyncMessage(message);
        setHistory(getHistory());
      });
    } catch {
      saveAuth('AnimeFan', uid);
      setLoggedIn(true);
      setUsername('AnimeFan');
      replaceTop('profile');
      setStatus({ message: 'Signed in (offline)', type: 'warning', loading: false });
    }
  }, [replaceTop]);

  const handleStartOAuth = useCallback(() => {
    setStatus({ message: 'Opening browser for NyAnime login…', type: 'info', loading: true });
    navigate('login-waiting');
    stopLoginServerRef.current?.();
    stopLoginServerRef.current = startOAuthLoopbackServer({
      onPortReady: (p) => setOauthPort(p),
      onStatus: (msg, loading) => setStatus({ message: msg, type: 'info', loading }),
      onSuccess: async (data) => {
        saveAuth(data.username, data.token, data.idToken, data.refreshToken);
        setLoggedIn(true);
        setUsername(data.username);
        replaceTop('profile');
        setStatus({ message: `Welcome, ${data.username}!`, type: 'success', loading: false });
        const syncRes = await mergeCloudHistory();
        setSyncMessage(syncRes.message);
        setHistory(getHistory());
      },
      onError: (msg) => setStatus({ message: msg, type: 'error', loading: false }),
      onTimeout: () => {
        setStatus({ message: 'Browser login timed out', type: 'warning', loading: false });
        goBack();
      },
    });
  }, [navigate, replaceTop, goBack]);

  const executePaletteCommand = useCallback(
    (cmdId: string) => {
      setShowPalette(false);
      switch (cmdId) {
        case 'home': switchTab('home'); break;
        case 'search': switchTab('search'); break;
        case 'trending': setBrowseCategoryTitle('Trending Now'); fetchBrowse('trending', { page: 1 }); break;
        case 'popular': setBrowseCategoryTitle('Popular This Season'); fetchBrowse('popular-season', { page: 1 }); break;
        case 'airing': setBrowseCategoryTitle('Currently Airing'); fetchBrowse('airing', { page: 1 }); break;
        case 'top-rated': setBrowseCategoryTitle('Top Rated'); fetchBrowse('top-rated', { page: 1 }); break;
        case 'genre':
          getJson('/api/aniwatch?action=genres')
            .then((d) => {
              setGenresList(d?.genres || []);
              setBrowseSource(d?.provider || 'auto');
              navigate('browse-genre');
            })
            .catch((e) => setStatus({ message: e.message, type: 'error', loading: false }));
          break;
        case 'season': navigate('browse-season'); break;
        case 'continue': switchTab('continue'); break;
        case 'mylist': switchTab('mylist'); break;
        case 'downloads': switchTab('downloads'); break;
        case 'random': handleRandomAnime(); break;
        case 'profile': switchTab('profile'); break;
        case 'settings': switchTab('settings'); break;
        case 'help': setShowHelp(true); break;
        case 'quit': handleCleanExit(); break;
      }
    },
    [switchTab, fetchBrowse, navigate, handleRandomAnime, handleCleanExit]
  );

  // Global Cockpit shortcuts
  useInput((input, key) => {
    if (showPalette || showHelp || isTyping) return;

    if (input === ':' || (key.ctrl && input === 'p')) {
      setShowPalette(true);
      return;
    }
    if (input === '?') {
      setShowHelp(true);
      return;
    }
    if (input === 'q') {
      handleCleanExit();
      return;
    }
    if (input === 'i' && layout.mode === 'compact') {
      setShowInspectorDrawer((v) => !v);
      return;
    }
  });

  const overlaysActive = showPalette || showHelp;
  const prevOverlaysRef = useRef(false);
  useEffect(() => {
    setOverlayOpen(overlaysActive);
    if (prevOverlaysRef.current && !overlaysActive) {
      setTimeout(() => artworkRedrawBus.emit('redraw'), 20).unref?.();
    }
    prevOverlaysRef.current = overlaysActive;
    return () => {
      setOverlayOpen(false);
    };
  }, [overlaysActive]);
  const activeDownloads = downloadQueue.filter((t) => t.status === 'pending' || t.status === 'downloading').length;

  const searchListItems: ListItem[] = searchResults.map((a) => ({
    id: a.id,
    label: getAnimeDisplayTitle(a),
    badge: a.averageScore ? `★ ${a.averageScore}%` : a.format || undefined,
    imageUrl: a.poster || a.artwork,
    meta: a,
  }));

  const browseListItems: ListItem[] = browseAnimes.map((a) => ({
    id: a.id,
    label: getAnimeDisplayTitle(a),
    badge: a.averageScore ? `★ ${a.averageScore}%` : a.format || undefined,
    imageUrl: a.poster || a.artwork,
    meta: a,
  }));

  const historyListItems: ListItem[] = history.map((h) => {
    const prog = getWatchProgress(h.id, h.episode);
    const watchTime = prog?.watchTime || h.watchTime || 0;
    const duration = prog?.duration || h.duration || 0;
    const pct = getWatchPercentage(watchTime, duration);
    const posLabel = watchTime > 2
      ? ` · ${formatTimestamp(watchTime)}${pct > 0 ? ` (${pct}%)` : ''}`
      : pct > 0
        ? ` · ${pct}%`
        : '';
    return {
      id: h.id,
      value: h.id,
      label: h.title,
      badge: `Ep ${h.episode} · ${h.category.toUpperCase()}${posLabel}`,
    };
  });

  const myListItems: ListItem[] = myList.map((m) => ({
    id: m.id,
    value: m.id,
    label: m.title,
    badge: [m.format, m.year].filter(Boolean).join(' · '),
    imageUrl: m.poster,
  }));

  if (isExiting) {
    return (
      <Box flexDirection="column" paddingX={1} height={layout.rows} justifyContent="center" alignItems="center">
        <ExitSplash animations={settings.animations} onDone={() => exit()} />
      </Box>
    );
  }

  return (
    <Box flexDirection="column" paddingX={1} height={Math.max(12, layout.rows - 1)}>
      <Box flexShrink={0}>
        <CockpitHeader
          sectionTitle={getSectionTitle(screen, animeInfo)}
          layout={layout}
          loggedIn={loggedIn}
          username={username}
          activeDownloads={activeDownloads}
          version={version}
          animations={settings.animations}
          isHome={screen === 'home'}
          onBack={screen !== 'home' ? goBack : undefined}
          onSearch={screen !== 'search' ? () => switchTab('search') : undefined}
          onOpenHelp={() => setShowHelp((v) => !v)}
        />
      </Box>

      {showPalette ? (
        <Box justifyContent="center" marginY={1}>
          <CommandPalette
            width={layout.contentWidth}
            onExecute={executePaletteCommand}
            onClose={() => setShowPalette(false)}
          />
        </Box>
      ) : null}

      {showHelp ? (
        <Box justifyContent="center" marginY={1}>
          <HelpOverlay width={layout.contentWidth} onClose={() => setShowHelp(false)} />
        </Box>
      ) : null}

      {!overlaysActive ? (
        <Box marginTop={0} flexGrow={1} flexShrink={1} flexDirection="column" overflow="hidden">
          {screen === 'home' && (
            <HomeHubScreen
              layout={layout}
              history={history}
              trending={trendingFeed}
              loadingFeed={loadingFeed}
              showInspectorDrawer={showInspectorDrawer}
              isFocused={!overlaysActive}
              settings={settings}
              loggedIn={loggedIn}
              username={username}
              activeDownloads={activeDownloads}
              isInMyListFn={isInMyList}
              onSelectAnime={(item) => openAnimeWorkspace(item)}
              onResumeHistory={handleResumeHistory}
              onQuickAction={(act) => {
                if (act === 'random') handleRandomAnime();
                else if (act === 'search') switchTab('search');
                else if (act === 'browse') switchTab('browse');
                else if (act === 'continue') switchTab('continue');
                else if (act === 'mylist') switchTab('mylist');
                else if (act === 'downloads') switchTab('downloads');
                else if (act === 'profile') switchTab('profile');
                else if (act === 'settings') switchTab('settings');
                else if (act === 'help') setShowHelp(true);
                else if (act === 'quit') handleCleanExit();
              }}
              onToggleMyListItem={toggleMyListItem}
            />
          )}

          {screen === 'search' && (
            <SearchScreen
              layout={layout}
              initialQuery={initialQuery}
              results={searchListItems}
              searching={searching}
              searchError={searchError}
              isFocused={!overlaysActive}
              showInspectorDrawer={showInspectorDrawer}
              isInMyListFn={isInMyList}
              onSearch={handleSearch}
              onSelectAnime={(item) => openAnimeWorkspace(item)}
              onToggleMyListItem={toggleMyListItem}
              onBack={goBack}
              onInputFocusChange={setIsTyping}
            />
          )}

          {screen === 'browse-category' && (
            <SelectableList
              items={BROWSE_CATEGORIES}
              onSelect={async (item) => {
                const cat = item.value || 'trending';
                setBrowseCategoryTitle(item.label);
                if (cat === 'surprise') {
                  handleRandomAnime();
                } else if (cat === 'genre') {
                  setStatus({ message: 'Loading genres…', type: 'info', loading: true });
                  try {
                    const data = await getJson('/api/aniwatch?action=genres');
                    setGenresList(data?.genres || []);
                    setBrowseSource(data?.provider || 'auto');
                    navigate('browse-genre');
                    setStatus({ message: 'Select a genre', type: 'info', loading: false });
                  } catch (e: any) {
                    setStatus({ message: e.message, type: 'error', loading: false });
                  }
                } else if (cat === 'season') {
                  navigate('browse-season');
                } else {
                  fetchBrowse(cat, { page: 1 });
                }
              }}
              onBack={goBack}
              title={`${GLYPHS.bullet} Browse Catalog`}
              subtitle="Select a feed, genre, or season"
              accentColor={theme.violet}
              width={layout.contentWidth}
              maxRows={layout.listRows}
              focused={!overlaysActive}
              enableFilter={false}
            />
          )}

          {screen === 'browse-genre' && (
            <SelectableList
              items={genresList.map((g) => ({ value: g, label: g, icon: GLYPHS.bullet }))}
              onSelect={(item) => {
                const g = item.value || item.label;
                setBrowseGenre(g);
                setBrowseCategoryTitle(`Genre: ${g}`);
                fetchBrowse('genre', { genre: g, sort: 'popularity', page: 1 });
              }}
              onBack={goBack}
              title={`Browse by Genre (${browseSource || 'auto'})`}
              accentColor={theme.sakura}
              width={layout.contentWidth}
              maxRows={layout.listRows}
              focused={!overlaysActive}
              onFilterFocusChange={setIsTyping}
            />
          )}

          {screen === 'browse-season' && (
            <SelectableList
              items={SEASON_OPTIONS}
              onSelect={(item) => {
                const [s, yStr] = (item.value || 'SPRING-2026').split('-');
                const y = parseInt(yStr, 10) || 2026;
                setBrowseSeason(s);
                setBrowseYear(y);
                setBrowseCategoryTitle(`${s} ${y}`);
                fetchBrowse('season', { season: s, year: y, page: 1 });
              }}
              onBack={goBack}
              title="Select Season & Year"
              accentColor={theme.amber}
              width={layout.contentWidth}
              maxRows={layout.listRows}
              focused={!overlaysActive}
              enableFilter={false}
            />
          )}

          {screen === 'browse-results' && (
            <BrowseResultsScreen
              layout={layout}
              title={browseCategoryTitle}
              items={browseListItems}
              page={browsePage}
              source={browseSource}
              canSort={browseCategory === 'genre'}
              isFocused={!overlaysActive}
              showInspectorDrawer={showInspectorDrawer}
              isInMyListFn={isInMyList}
              onSelectAnime={(item) => openAnimeWorkspace(item)}
              onNextPage={() => fetchBrowse(browseCategory, { page: browsePage + 1 })}
              onPrevPage={() => browsePage > 1 && fetchBrowse(browseCategory, { page: browsePage - 1 })}
              onSortToggle={() => {
                const sorts: Array<'popularity' | 'score' | 'trending' | 'title'> = ['popularity', 'score', 'trending', 'title'];
                const next = sorts[(sorts.indexOf(browseSort) + 1) % sorts.length];
                setBrowseSort(next);
                fetchBrowse('genre', { genre: browseGenre, sort: next, page: 1 });
              }}
              onToggleMyListItem={toggleMyListItem}
              onBack={goBack}
            />
          )}

          {screen === 'anime-workspace' && animeInfo && (
            <AnimeWorkspaceScreen
              layout={layout}
              animeInfo={animeInfo}
              audioType={audioType}
              history={history}
              settings={settings}
              inMyList={isInMyList(animeInfo.id)}
              isFocused={!overlaysActive}
              onToggleAudio={() => setAudioType((a) => (a === 'sub' ? 'dub' : 'sub'))}
              onPlayEpisode={(ep) => playEpisode(ep)}
              onWatchParty={(ep) => playEpisode(ep, animeInfo, audioType, { watchParty: true })}
              onDownloadEpisode={(ep) => enqueueDownloads([ep])}
              onDownloadAll={(eps) => enqueueDownloads(eps)}
              onToggleMyList={() => {
                toggleMyListItem({
                  id: animeInfo.id,
                  label: getAnimeDisplayTitle(animeInfo),
                  imageUrl: animeInfo.poster,
                  meta: animeInfo as any,
                });
              }}
              onPlayTrailer={() => {
                const res = launchTrailer(animeInfo, settings);
                setStatus({ message: res.message, type: res.ok ? 'success' : 'error', loading: false });
              }}
              onBack={goBack}
            />
          )}

          {screen === 'playing' && (
            <PlayingScreen
              layout={layout}
              animeTitle={getAnimeDisplayTitle(animeInfo) || selectedAnime?.label || 'Anime'}
              episodeNumber={playingEp}
              paused={playingPaused}
              providers={playingProviders}
              providerIndex={playingProviderIndex}
              isFocused={!overlaysActive}
              animations={settings.animations}
              onAction={(act) => {
                if (act === 'back') {
                  const t = playerTrackerRef.current;
                  const p = playerProcRef.current;
                  playerTrackerRef.current = null;
                  playerProcRef.current = null;
                  void stopActivePlayback(t, p);
                  goBack();
                } else if (act === 'pause') {
                  if (playerProcRef.current?.pid && process.platform !== 'win32') {
                    try {
                      process.kill(playerProcRef.current.pid, playingPaused ? 'SIGCONT' : 'SIGSTOP');
                      setPlayingPaused((p) => !p);
                    } catch {}
                  }
                } else if (act === 'next') {
                  void playEpisode({ number: playingEp + 1 });
                } else if (act === 'prev') {
                  if (playingEp > 1) {
                    void playEpisode({ number: playingEp - 1 });
                  }
                } else if (act === 'download') {
                  enqueueDownloads([{ number: playingEp }]);
                } else if (act === 'provider' && playingProviders.length > 1) {
                  const prevTracker = playerTrackerRef.current;
                  const prevProc = playerProcRef.current;
                  const prevState = prevTracker?.getState();
                  playerTrackerRef.current = null;
                  playerProcRef.current = null;
                  const gen = ++switchGenRef.current;
                  const nextIdx = (playingProviderIndex + 1) % playingProviders.length;
                  const nextProv = playingProviders[nextIdx];
                  setPlayingProviderIndex(nextIdx);
                  setStatus({
                    message: `Switching to ${nextProv?.name || 'next provider'} (${nextIdx + 1}/${playingProviders.length})...`,
                    type: 'info',
                    loading: true,
                  });
                  const meta = playingMetaRef.current;
                  void stopActivePlayback(prevTracker, prevProc).then((stoppedState) => {
                    if (switchGenRef.current !== gen) return;
                    const resumeState = stoppedState || prevState;
                    void launchProviderPlayback({
                      provider: nextProv,
                      providerIndex: nextIdx,
                      providerList: playingProviders,
                      attempts: playingAttempts,
                      settings,
                      epNo: playingEp,
                      malId: animeInfo?.malId,
                      animeTitle: getAnimeDisplayTitle(animeInfo) || 'Anime',
                      mode: audioType,
                      startTime: resumeState?.watchTime ? shouldResumeAt(resumeState.watchTime, resumeState.duration) : 0,
                      initialWatchTime: resumeState?.watchTime || 0,
                      initialDuration: resumeState?.duration || 0,
                      onProcess: (p) => { if (switchGenRef.current === gen) playerProcRef.current = p; },
                      onTracker: (t) => { if (switchGenRef.current === gen) playerTrackerRef.current = t; },
                      onProgress: (st) => {
                        if (switchGenRef.current === gen && meta) persistPlaybackProgress(meta, st, false);
                      },
                      onPlaybackClose: (st) => {
                        if (switchGenRef.current === gen && meta) persistPlaybackProgress(meta, st, true);
                      },
                      onProviderSwitch: (idx) => { if (switchGenRef.current === gen) setPlayingProviderIndex(idx); },
                      onStatus: (msg, type, loading = false) => {
                        if (switchGenRef.current === gen) setStatus({ message: msg, type, loading });
                      },
                    });
                  });
                }
              }}
            />
          )}

          {screen === 'continue' && (
            <SplitListScreen
              layout={layout}
              title={`${GLYPHS.play} Continue Watching`}
              subtitle="Enter: open workspace · /: filter"
              accentColor={theme.mint}
              items={historyListItems}
              isFocused={!overlaysActive}
              showInspectorDrawer={showInspectorDrawer}
              isInMyListFn={isInMyList}
              onSelect={(item) => {
                const entry = history.find((h) => h.id === item.id);
                if (entry) handleResumeHistory(entry);
              }}
              onBack={goBack}
              emptyText="No watch history yet."
            />
          )}

          {screen === 'mylist' && (
            <SplitListScreen
              layout={layout}
              title={`${GLYPHS.starFull} My List (${myList.length})`}
              subtitle="Enter: open workspace · m: remove"
              accentColor={theme.amber}
              items={myListItems}
              isFocused={!overlaysActive}
              showInspectorDrawer={showInspectorDrawer}
              isInMyListFn={isInMyList}
              onSelect={(item) => openAnimeWorkspace(item)}
              onAction={(act, item) => {
                if (act === 'm') toggleMyListItem(item);
              }}
              onBack={goBack}
              emptyText="My List is empty. Press 'm' on any anime to bookmark it."
            />
          )}

          {screen === 'downloads' && (
            <DownloadsScreen
              layout={layout}
              queue={downloadQueue}
              isFocused={!overlaysActive}
              onClearCompleted={() => setDownloadQueue((q) => q.filter((t) => t.status === 'pending' || t.status === 'downloading'))}
              onBack={goBack}
            />
          )}

          {screen === 'profile' && (
            <ProfileScreen
              layout={layout}
              loggedIn={loggedIn}
              username={username}
              userPhotoUrl={userPhotoUrl}
              syncMessage={syncMessage}
              isFocused={!overlaysActive}
              onAction={async (act) => {
                if (act === 'back') goBack();
                else if (act === 'login') handleStartOAuth();
                else if (act === 'manual') navigate('login-token');
                else if (act === 'logout') {
                  logoutAuth();
                  setLoggedIn(false);
                  setUsername('');
                  setUserPhotoUrl(null);
                  setStatus({ message: 'Logged out', type: 'info', loading: false });
                } else if (act === 'sync') {
                  setStatus({ message: 'Syncing with cloud…', type: 'info', loading: true });
                  const res = await mergeCloudHistory();
                  setHistory(getHistory());
                  setSyncMessage(res.message);
                  setStatus({ message: res.message, type: 'success', loading: false });
                }
              }}
            />
          )}

          {screen === 'login-waiting' && (
            <LoginWaitingScreen
              layout={layout}
              port={oauthPort}
              isFocused={!overlaysActive}
              onCancel={() => {
                stopLoginServerRef.current?.();
                goBack();
              }}
            />
          )}

          {screen === 'login-token' && (
            <ManualLoginScreen
              layout={layout}
              isFocused={!overlaysActive}
              onSubmit={handleManualLogin}
              onCancel={goBack}
            />
          )}

          {screen === 'settings' && (
            <SettingsScreen
              layout={layout}
              settings={settings}
              isFocused={!overlaysActive}
              onUpdate={(next) => {
                setSettings(next);
                saveAppSettings(next);
                setStatus({ message: 'Settings saved', type: 'success', loading: false });
              }}
              onBack={goBack}
            />
          )}

          {screen === 'auto-advance' && autoAdvanceData && (
            <SelectableList
              items={[
                {
                  value: 'resume',
                  label: `Resume Episode ${autoAdvanceData.currentEp} at ${formatTimestamp(autoAdvanceData.watchTime)} (${autoAdvanceData.pct}%)`,
                  icon: GLYPHS.play,
                },
                autoAdvanceData.nextEp !== null
                  ? { value: 'next', label: `Start Next Episode ${autoAdvanceData.nextEp}`, icon: GLYPHS.bolt }
                  : { value: 'restart', label: `Restart Episode ${autoAdvanceData.currentEp} from 0:00`, icon: GLYPHS.bolt },
                { value: 'workspace', label: 'Open Anime Workspace', icon: GLYPHS.bullet },
              ]}
              onSelect={(item) => {
                if (item.value === 'resume') {
                  void playEpisode(
                    { number: autoAdvanceData.currentEp },
                    animeInfo,
                    autoAdvanceData.mode,
                    { startTime: shouldResumeAt(autoAdvanceData.watchTime, autoAdvanceData.duration) }
                  );
                } else if (item.value === 'next' && autoAdvanceData.nextEp !== null) {
                  void playEpisode(
                    { number: autoAdvanceData.nextEp },
                    animeInfo,
                    autoAdvanceData.mode,
                    { forceRestart: true }
                  );
                } else if (item.value === 'restart') {
                  void playEpisode(
                    { number: autoAdvanceData.currentEp },
                    animeInfo,
                    autoAdvanceData.mode,
                    { forceRestart: true }
                  );
                } else {
                  replaceTop('anime-workspace');
                }
              }}
              onBack={goBack}
              title={`Episode ${autoAdvanceData.currentEp} is ${autoAdvanceData.pct}% watched — ${getAnimeDisplayTitle(animeInfo)}`}
              accentColor={theme.cyan}
              width={layout.contentWidth}
              maxRows={6}
              focused={!overlaysActive}
              enableFilter={false}
            />
          )}
        </Box>
      ) : null}

      <Box flexShrink={0}>
        <KeybindFooter
          status={status}
          hints={getFooterHints(screen, layout.mode)}
          layout={layout}
          animations={settings.animations}
          onHelp={() => setShowHelp((v) => !v)}
          onQuit={handleCleanExit}
        />
      </Box>
    </Box>
  );
}
