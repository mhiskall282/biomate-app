// Reads configuration from the environment once. Secrets are never logged.
import path from 'node:path';

function int(value, fallback) {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function loadConfig(env = process.env) {
  const production = env.NODE_ENV === 'production';
  return {
    production,
    port: int(env.PORT, 3000),
    trustProxy: env.TRUST_PROXY === '1' ? 1 : false,
    // Optional explicit public origin (e.g. https://biomate.example.org) for the CSRF origin check.
    publicOrigin: env.PUBLIC_ORIGIN?.trim().replace(/\/+$/, '') || '',

    // Database (ADR-0008): DATABASE_URL → PostgreSQL; otherwise PGlite stored in DATA_DIR ('' = in memory).
    databaseUrl: env.DATABASE_URL?.trim() || '',
    dataDir: env.DATA_DIR === undefined ? path.resolve('data') : env.DATA_DIR.trim() ? path.resolve(env.DATA_DIR.trim()) : '',

    // Sessions (ADR-0007). Secure cookies are mandatory in production.
    cookieSecure: production || env.COOKIE_SECURE === '1',
    sessions: {
      learner: {
        idleMs: int(env.LEARNER_SESSION_IDLE_DAYS, 7) * 86_400_000,
        maxMs: int(env.LEARNER_SESSION_MAX_DAYS, 30) * 86_400_000,
      },
      admin: {
        idleMs: int(env.ADMIN_SESSION_IDLE_MINUTES, 30) * 60_000,
        maxMs: int(env.ADMIN_SESSION_MAX_HOURS, 8) * 3_600_000,
      },
    },
    authRequestsPer15MinPerIp: int(env.AUTH_REQUESTS_PER_15_MIN_PER_IP, 30),
    // k-anonymity check against Have I Been Pwned (only 5 hex chars of a SHA-1 leave the server).
    pwnedPasswordCheck: env.PWNED_PASSWORD_CHECK !== '0',

    // 32-byte key (base64 or hex) that encrypts API keys saved in the admin dashboard (ADR-0011).
    settingsEncryptionKeyText: env.SETTINGS_ENCRYPTION_KEY?.trim() || '',

    openaiApiKey: env.OPENAI_API_KEY?.trim() || '',
    openaiModel: env.OPENAI_MODEL?.trim() || 'gpt-6-luna',
    khayaApiKey: env.KHAYA_API_KEY?.trim() || '',
    khayaBaseUrl: (env.KHAYA_BASE_URL?.trim() || 'https://api.khaya.ai').replace(/\/+$/, ''),
    youtubeApiKey: env.YOUTUBE_API_KEY?.trim() || '',

    aiRequestsPer15MinPerIp: int(env.AI_REQUESTS_PER_15_MIN_PER_IP, 30),
    // Global ceiling across all users per UTC day (persisted in the database).
    dailyAiRequestLimit: int(env.DAILY_AI_REQUEST_LIMIT, 2000),
    videoRequestsPer15MinPerIp: int(env.VIDEO_REQUESTS_PER_15_MIN_PER_IP, 60),
    // Resolved to an absolute path: res.sendFile rejects relative paths.
    webDistDir: env.WEB_DIST_DIR?.trim() ? path.resolve(env.WEB_DIST_DIR.trim()) : '',
  };
}
