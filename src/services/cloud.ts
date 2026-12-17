import type { HistoryEntry } from '../types.js';
import {
  fetchCloudHistory as _fetchCloudHistory,
  isOnline as _isOnline,
  mergeCloudHistory as _mergeCloudHistory,
  refreshFirebaseIdToken as _refreshFirebaseIdToken,
  startOAuthLoopbackServer as _startOAuthLoopbackServer,
  syncToCloud as _syncToCloud,
  verifyFirebaseUser as _verifyFirebaseUser,
} from '../../bin/lib/cloud-sync.mjs';

export interface LoopbackLoginCallbacks {
  onStatus: (msg: string, loading?: boolean) => void;
  onSuccess: (data: { token: string; username: string; idToken?: string; refreshToken?: string }) => void;
  onError: (msg: string) => void;
  onTimeout: () => void;
  onPortReady?: (port: number) => void;
}

export async function isOnline(): Promise<boolean> {
  return _isOnline();
}

export async function refreshFirebaseIdToken(): Promise<string> {
  return _refreshFirebaseIdToken();
}

export async function verifyFirebaseUser(
  firebaseUid: string,
  explicitIdToken?: string
): Promise<{ valid: boolean; username?: string; photoUrl?: string }> {
  return _verifyFirebaseUser(firebaseUid, explicitIdToken);
}

export async function fetchCloudHistory(): Promise<HistoryEntry[]> {
  return _fetchCloudHistory() as Promise<HistoryEntry[]>;
}

export async function syncToCloud(entry: HistoryEntry): Promise<boolean> {
  return _syncToCloud(entry);
}

export async function mergeCloudHistory(): Promise<{ added: number; pushed?: number; message: string }> {
  return _mergeCloudHistory();
}

export function startOAuthLoopbackServer(callbacks: LoopbackLoginCallbacks): () => void {
  return _startOAuthLoopbackServer(callbacks);
}
