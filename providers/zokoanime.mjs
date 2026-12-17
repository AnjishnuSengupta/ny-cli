import {
  DEFAULT_UA,
  decodeOtakuEmbedPayload,
  normalizeSubtitleTracksList,
  providerFetch,
} from './utils.mjs';

export const name = 'zokoanime';
export const tier = 1;

const BASE_URL = 'https://zokoanime.video/';

export async function resolve(context) {
  const { malId, episodeNumber = 1, audioKind = 'sub', signal } = context;
  const numericMalId = parseInt(String(malId ?? ''), 10);
  const epNum = parseInt(String(episodeNumber), 10);
  if (!Number.isInteger(numericMalId) || numericMalId <= 0) {
    throw new Error('MAL ID required for ZokoAnime');
  }
  if (!Number.isInteger(epNum) || epNum <= 0) {
    throw new Error('Valid episode number required for ZokoAnime');
  }

  const audio = audioKind === 'dub' ? 'dub' : 'sub';
  const streamUrl = `${BASE_URL}stream/mal/${numericMalId}/${epNum}/${audio}`;

  const res = await providerFetch(streamUrl, {
    headers: { 'User-Agent': DEFAULT_UA, Referer: BASE_URL },
    timeoutMs: 7000,
    signal,
  });
  if (!res.ok) throw new Error(`ZokoAnime HTTP ${res.status}`);

  const html = await res.text();
  const payloadMatch = html.match(/window\.__P\s*=\s*["']([^"']+)["']/);
  if (!payloadMatch) throw new Error('ZokoAnime player payload not found');

  const playerData = decodeOtakuEmbedPayload(payloadMatch[1]);
  if (!playerData?.src) throw new Error('ZokoAnime stream URL missing');

  const subtitleTracks = normalizeSubtitleTracksList(playerData.subtitles);

  return [
    {
      url: playerData.src,
      type: 'hls',
      isM3U8: true,
      headers: { 'User-Agent': DEFAULT_UA, Referer: BASE_URL },
      subtitleTracks,
      intro: playerData.intro ?? null,
      outro: playerData.outro ?? null,
      audioKind: audio,
      provider: name,
      tier,
    },
  ];
}
