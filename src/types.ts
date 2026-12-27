export interface AnimeTitles {
  english?: string;
  romaji?: string;
  native?: string;
  userPreferred?: string;
}

export interface EpisodeEntry {
  id?: string;
  episodeId?: string;
  number: number;
  title?: string;
  isFiller?: boolean;
}

export interface AnimeSummary {
  id: string;
  name?: string;
  title?: string | AnimeTitles;
  jname?: string;
  poster?: string;
  artwork?: string;
  format?: string;
  year?: number | string;
  averageScore?: number | null;
  status?: string;
  genres?: string[];
  synopsis?: string;
  description?: string;
  studios?: string[];
  episodes?: {
    sub?: number | EpisodeEntry[];
    dub?: number | EpisodeEntry[];
  } | number;
  totalEpisodes?: number;
}

export interface AnimeInfo {
  id: string;
  anilistId?: string | number;
  malId?: number;
  name?: string;
  jname?: string;
  title?: string;
  titles?: AnimeTitles;
  poster?: string;
  format?: string;
  status?: string;
  season?: string;
  year?: number | string;
  studios?: string[];
  genres?: string[];
  averageScore?: number | null;
  synopsis?: string;
  description?: string;
  totalEpisodes?: number;
  nextAiringEpisode?: {
    episode: number;
    timeUntilAiring: number;
  } | null;
  stats?: {
    episodes?: {
      sub?: number;
      dub?: number;
    };
  };
  trailer?: {
    id?: string;
    site?: string;
    url?: string;
  } | null;
  episodes?: {
    sub?: EpisodeEntry[];
    dub?: EpisodeEntry[];
  };
}

export interface Settings {
  player: 'auto' | 'mpv' | 'vlc' | 'syncplay';
  syncplayHost?: string;
  syncplayName?: string;
  skipMode: 'off' | 'chapters' | 'auto';
  anime4k: boolean;
  anime4kMode: 'A' | 'B' | 'C' | 'A+A' | 'B+B' | 'C+A';
  animations: boolean;
  downloadDir: string;
  providers: Record<string, boolean>;
}

export interface HistoryEntry {
  id: string;
  title: string;
  episode: number;
  timestamp: number;
  category: 'sub' | 'dub';
  watchTime?: number;
  duration?: number;
  totalEpisodes?: number;
  anilistId?: number;
  malId?: number;
}

export interface MyListItem {
  id: string;
  title: string;
  poster?: string;
  format?: string;
  year?: number | string;
  addedAt: number;
}

export interface DownloadTask {
  id?: string;
  anilistId?: string;
  malId?: number;
  animeTitle: string;
  episodeNumber: number;
  audioMode?: 'sub' | 'dub';
  status: 'pending' | 'downloading' | 'completed' | 'error';
  progress: number;
  message?: string;
  titles?: AnimeTitles;
  year?: number | string;
}

export interface SubtitleTrack {
  src: string;
  label?: string;
  lang?: string;
  default?: boolean;
}

export interface ProviderCandidate {
  name: string;
  type: 'torrent' | 'direct' | 'embed' | 'hls' | 'mp4';
  url?: string;
  magnet?: string;
  headers?: Record<string, string>;
  subtitle?: string;
  subtitles?: SubtitleTrack[];
  candidate?: any;
}

export interface ListItem {
  id?: string;
  episodeId?: string;
  number?: number;
  label: string;
  badge?: string;
  rightMeta?: string;
  value?: string;
  icon?: string;
  imageUrl?: string;
  meta?: AnimeSummary;
}

export interface StatusState {
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  loading?: boolean;
}

export type WorkspaceTab =
  | 'home'
  | 'search'
  | 'browse'
  | 'continue'
  | 'mylist'
  | 'downloads'
  | 'profile'
  | 'settings';

export type ScreenId =
  | 'home'
  | 'search'
  | 'browse-category'
  | 'browse-genre'
  | 'browse-season'
  | 'browse-results'
  | 'anime-workspace'
  | 'continue'
  | 'mylist'
  | 'downloads'
  | 'profile'
  | 'login'
  | 'login-token'
  | 'login-waiting'
  | 'settings'
  | 'auto-advance'
  | 'playing';
