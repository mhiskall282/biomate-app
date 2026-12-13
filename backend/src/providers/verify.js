// "Test connection" checks used by the admin Integrations page. Each makes one small, real call
// and translates the provider's answer into a plain result. Error bodies are read only for their
// error code; nothing from the request or response is logged or returned verbatim.

const TIMEOUT_MS = 15_000;

export const RESULT = {
  ok: (message) => ({ ok: true, code: 'ok', message }),
  notConfigured: () => ({ ok: false, code: 'not_configured', message: 'No API key is set for this service.' }),
  disabled: () => ({ ok: false, code: 'disabled', message: 'This service is switched off. Switch it on to test it.' }),
  invalidKey: () => ({ ok: false, code: 'invalid_key', message: 'The service rejected this API key. Check that it was copied completely and is still active.' }),
  outOfCredit: (what = 'This account has no credit or quota left') => ({ ok: false, code: 'out_of_credit', message: `${what}. Add credit or wait for the quota to reset, then test again.` }),
  unreachable: () => ({ ok: false, code: 'unreachable', message: "Couldn't reach the service. Check the server's internet connection and try again." }),
  unexpected: (status) => ({ ok: false, code: 'unexpected', message: `The service answered with an unexpected status (${status}).` }),
};

async function call(fetchImpl, url, init) {
  try {
    const res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    let body = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    return { status: res.status, body };
  } catch {
    return { status: 0, body: null };
  }
}

const OUT_OF_CREDIT = new Set(['insufficient_quota', 'credit_balance_exhausted', 'billing_hard_limit_reached', 'insufficient_credits']);

export async function verifyOpenAI({ apiKey, model, fetchImpl = fetch }) {
  // A tiny chat completion: the only reliable way to confirm both the key and that the account has credit.
  const { status, body } = await call(fetchImpl, 'https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, max_completion_tokens: 16, messages: [{ role: 'user', content: 'Reply with the word OK.' }] }),
  });
  const code = body?.error?.code ?? body?.error?.type ?? '';
  if (status === 200) return RESULT.ok(`Connected. The key works and the model "${model}" answered.`);
  if (status === 0) return RESULT.unreachable();
  if (status === 401) return RESULT.invalidKey();
  if (status === 429 && OUT_OF_CREDIT.has(code)) return RESULT.outOfCredit('The OpenAI account has no credit left');
  if (status === 429) return { ok: false, code: 'rate_limited', message: 'OpenAI is rate limiting this key right now. Wait a minute and test again.' };
  if (status === 404 || code === 'model_not_found') {
    return { ok: false, code: 'model_unavailable', message: `The key works, but this account can't use the model "${model}". Choose another model.` };
  }
  if (status === 403) return { ok: false, code: 'forbidden', message: 'OpenAI refused this request (the key may lack permission for chat completions).' };
  return RESULT.unexpected(status);
}

export async function verifyKhaya({ apiKey, baseUrl, path, fetchImpl = fetch }) {
  const { status, body } = await call(fetchImpl, `${baseUrl}${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ in: 'Hello', lang: 'en-tw' }),
  });
  if (status === 200) {
    const text = typeof body === 'string' ? body : body?.text;
    return RESULT.ok(typeof text === 'string' && text ? `Connected. "Hello" in Twi: ${text.slice(0, 60)}` : 'Connected.');
  }
  if (status === 0) return RESULT.unreachable();
  if (status === 401 || status === 403) return RESULT.invalidKey();
  if (status === 402) return RESULT.outOfCredit('The Khaya account has no credit left');
  if (status === 429) return { ok: false, code: 'rate_limited', message: 'Khaya is rate limiting this key right now. Wait a minute and test again.' };
  return RESULT.unexpected(status);
}

export async function verifyYouTube({ apiKey, fetchImpl = fetch }) {
  // i18nLanguages.list costs 1 quota unit (a search costs 100).
  const params = new URLSearchParams({ part: 'snippet', hl: 'en', key: apiKey });
  const { status, body } = await call(fetchImpl, `https://www.googleapis.com/youtube/v3/i18nLanguages?${params}`, { method: 'GET' });
  const reason = body?.error?.errors?.[0]?.reason ?? body?.error?.status ?? '';
  if (status === 200) return RESULT.ok('Connected. The YouTube Data API accepted the key.');
  if (status === 0) return RESULT.unreachable();
  if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded') return RESULT.outOfCredit("Today's YouTube API quota is used up");
  if (reason === 'accessNotConfigured' || reason === 'SERVICE_DISABLED') {
    return { ok: false, code: 'api_not_enabled', message: 'The key is valid, but "YouTube Data API v3" is not enabled for its Google Cloud project. Enable it and test again.' };
  }
  if (status === 400 || status === 403) return RESULT.invalidKey();
  return RESULT.unexpected(status);
}
