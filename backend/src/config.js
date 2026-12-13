// Reads configuration from the environment once. Secrets are never logged.
function int(value, fallback) {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function loadConfig(env = process.env) {
  return {
    port: int(env.PORT, 3000),
    trustProxy: env.TRUST_PROXY === '1' ? 1 : false,
    openaiApiKey: env.OPENAI_API_KEY?.trim() || '',
    openaiModel: env.OPENAI_MODEL?.trim() || 'gpt-4o-mini',
    khayaApiKey: env.KHAYA_API_KEY?.trim() || '',
    khayaBaseUrl: (env.KHAYA_BASE_URL?.trim() || 'https://translation-api.ghananlp.org').replace(/\/+$/, ''),
    youtubeApiKey: env.YOUTUBE_API_KEY?.trim() || '',
    aiRequestsPer15MinPerIp: int(env.AI_REQUESTS_PER_15_MIN_PER_IP, 30),
    dailyAiRequestLimit: int(env.DAILY_AI_REQUEST_LIMIT, 2000),
    webDistDir: env.WEB_DIST_DIR?.trim() || '',
  };
}
