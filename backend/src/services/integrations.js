// Provider integrations managed from the admin dashboard (ADR-0011).
// Key precedence: a key saved in the dashboard (encrypted at rest) > the environment variable.
// An administrator can also switch a service off without removing its key. Routes use stable
// provider handles whose implementation is swapped on every reload, so changes apply at once
// without a restart. Other server processes pick changes up on their next periodic reload.
import { badRequest, ApiError } from '../errors.js';
import { createKhaya, KHAYA_TRANSLATE_PATH } from '../providers/khaya.js';
import { createOpenAI } from '../providers/openai.js';
import { createYouTube } from '../providers/youtube.js';
import { RESULT, verifyKhaya, verifyOpenAI, verifyYouTube } from '../providers/verify.js';

export const PROVIDERS = ['openai', 'khaya', 'youtube'];

export const PROVIDER_INFO = Object.freeze({
  openai: {
    label: 'OpenAI',
    powers: 'AI tutor, topic quizzes, lab explanations and specimen identification',
    envVar: 'OPENAI_API_KEY',
    getKeyUrl: 'https://platform.openai.com/api-keys',
  },
  khaya: {
    label: 'Khaya (GhanaNLP)',
    powers: 'Translation into Twi, Fante, Ewe, Ga, Dagbani, Gurene and Kusaal',
    envVar: 'KHAYA_API_KEY',
    getKeyUrl: 'https://khaya.ai/pricing',
  },
  youtube: {
    label: 'YouTube Data API',
    powers: 'Video suggestions on topic pages',
    envVar: 'YOUTUBE_API_KEY',
    getKeyUrl: 'https://console.cloud.google.com/apis/library/youtube.googleapis.com',
  },
});

const MODEL_RE = /^[a-z0-9][a-z0-9.\-:]{1,63}$/;

/** API keys are printable ASCII without spaces; we never echo them back. */
function parseApiKey(value) {
  if (typeof value !== 'string') throw badRequest('API key must be text.');
  const key = value.trim();
  if (key.length < 8 || key.length > 512 || !/^[\x21-\x7e]+$/.test(key)) {
    throw badRequest('That does not look like an API key: paste the whole key, without spaces.');
  }
  return key;
}

function parseProvider(provider) {
  if (!PROVIDERS.includes(provider)) throw new ApiError(404, 'not_found', 'Unknown integration.');
  return provider;
}

export function createIntegrationsService({ config, repos, secretBox = null, fetchImpl = fetch, log = console }) {
  const envKeys = { openai: config.openaiApiKey, khaya: config.khayaApiKey, youtube: config.youtubeApiKey };
  const instances = {};
  const state = {};

  function build(provider, apiKey, options = {}) {
    if (provider === 'openai') return createOpenAI({ apiKey, model: options.model || config.openaiModel, fetchImpl });
    if (provider === 'khaya') return createKhaya({ apiKey, baseUrl: config.khayaBaseUrl, fetchImpl });
    return createYouTube({ apiKey, fetchImpl });
  }

  function apply(provider, row) {
    let dashboardKey = '';
    let decryptError = false;
    if (row?.secret_ciphertext) {
      if (secretBox) {
        try {
          dashboardKey = secretBox.decrypt(row.secret_ciphertext, provider);
        } catch {
          decryptError = true;
          log.error(JSON.stringify({ level: 'error', msg: 'could not decrypt stored API key (wrong SETTINGS_ENCRYPTION_KEY?)', provider }));
        }
      } else {
        decryptError = true;
      }
    }
    const key = dashboardKey || envKeys[provider] || '';
    const enabled = row ? row.enabled : true;
    const options = row?.options ?? {};
    instances[provider] = build(provider, enabled ? key : '', options);
    state[provider] = {
      key,
      enabled,
      options,
      keySource: dashboardKey ? 'dashboard' : envKeys[provider] ? 'environment' : 'none',
      dashboardKey: row?.secret_ciphertext ? { last4: row.secret_last4, updatedAt: new Date(row.updated_at).toISOString(), updatedBy: row.updated_by } : null,
      decryptError,
    };
  }

  for (const p of PROVIDERS) apply(p, null); // environment keys until the first reload

  async function reload() {
    const rows = await repos.integrations.all();
    for (const p of PROVIDERS) apply(p, rows[p]);
  }

  // Stable handles for routes: every property read goes to the current implementation.
  const providers = Object.fromEntries(PROVIDERS.map((p) => [p, new Proxy({}, { get: (_t, prop) => instances[p][prop] })]));

  function describe(provider) {
    const s = state[provider];
    return {
      provider,
      ...PROVIDER_INFO[provider],
      enabled: s.enabled,
      configured: Boolean(s.enabled && s.key),
      keySource: s.keySource,
      dashboardKey: s.dashboardKey,
      environmentKey: Boolean(envKeys[provider]),
      decryptError: s.decryptError,
      options: provider === 'openai' ? { model: s.options.model || config.openaiModel, defaultModel: config.openaiModel } : {},
    };
  }

  async function verify(provider, apiKey) {
    if (provider === 'openai') return verifyOpenAI({ apiKey, model: state.openai.options.model || config.openaiModel, fetchImpl });
    if (provider === 'khaya') return verifyKhaya({ apiKey, baseUrl: config.khayaBaseUrl, path: KHAYA_TRANSLATE_PATH, fetchImpl });
    return verifyYouTube({ apiKey, fetchImpl });
  }

  return {
    providers,
    reload,
    encryptionAvailable: Boolean(secretBox),

    list() {
      return { encryptionAvailable: Boolean(secretBox), integrations: PROVIDERS.map(describe) };
    },

    async update(actor, providerParam, input = {}) {
      const provider = parseProvider(providerParam);
      const change = { updatedBy: actor.username };
      const details = { provider };
      if (input.apiKey !== undefined) {
        if (!secretBox) {
          throw new ApiError(
            503,
            'encryption_not_configured',
            'This server cannot store API keys yet: the operator must set SETTINGS_ENCRYPTION_KEY. Until then keys can only be set as environment variables.',
          );
        }
        const key = parseApiKey(input.apiKey);
        change.secretCiphertext = secretBox.encrypt(key, provider);
        change.secretLast4 = key.slice(-4);
        details.keyChanged = true;
      }
      if (input.enabled !== undefined) {
        if (typeof input.enabled !== 'boolean') throw badRequest('enabled must be true or false.');
        change.enabled = input.enabled;
        details.enabled = input.enabled;
      }
      if (input.model !== undefined) {
        if (provider !== 'openai') throw badRequest('Only OpenAI has a model setting.');
        const model = String(input.model).trim();
        if (model && !MODEL_RE.test(model)) throw badRequest('Model names use lowercase letters, numbers, dots and dashes.');
        change.options = { ...state.openai.options, model: model || undefined };
        details.model = model || config.openaiModel;
      }
      if (Object.keys(details).length === 1) throw badRequest('Nothing to change.');
      await repos.integrations.upsert(provider, change);
      await repos.audit.record({ actor, action: 'admin.integration_updated', details });
      await reload();
      return describe(provider);
    },

    async removeKey(actor, providerParam) {
      const provider = parseProvider(providerParam);
      await repos.integrations.upsert(provider, { secretCiphertext: null, secretLast4: null, updatedBy: actor.username });
      await repos.audit.record({ actor, action: 'admin.integration_key_removed', details: { provider } });
      await reload();
      return describe(provider);
    },

    /** Tests the key that would be used (or a candidate key before saving it). */
    async test(actor, providerParam, input = {}) {
      const provider = parseProvider(providerParam);
      let result;
      if (input.apiKey !== undefined) {
        result = await verify(provider, parseApiKey(input.apiKey));
      } else if (!state[provider].enabled) {
        result = RESULT.disabled();
      } else if (!state[provider].key) {
        result = RESULT.notConfigured();
      } else {
        result = await verify(provider, state[provider].key);
      }
      await repos.audit.record({
        actor,
        action: 'admin.integration_tested',
        details: { provider, result: result.code, candidateKey: input.apiKey !== undefined },
      });
      return result;
    },
  };
}
