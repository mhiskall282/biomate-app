import { fetchJson } from './http.js';

export function createYouTube({ apiKey, fetchImpl }) {
  return {
    configured: Boolean(apiKey),
    async search(query) {
      const params = new URLSearchParams({
        part: 'snippet',
        type: 'video',
        safeSearch: 'strict',
        maxResults: '6',
        relevanceLanguage: 'en',
        q: query,
        key: apiKey,
      });
      const res = await fetchJson(`https://www.googleapis.com/youtube/v3/search?${params}`, { method: 'GET' }, {
        label: 'youtube',
        feature: 'videos',
        fetchImpl,
      });
      return (res?.items ?? [])
        .filter((i) => i?.id?.videoId)
        .map((i) => ({
          videoId: i.id.videoId,
          title: String(i.snippet?.title ?? ''),
          channel: String(i.snippet?.channelTitle ?? ''),
          thumbnail: String(i.snippet?.thumbnails?.medium?.url ?? i.snippet?.thumbnails?.default?.url ?? ''),
        }));
    },
  };
}
