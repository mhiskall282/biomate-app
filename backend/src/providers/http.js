import { providerOutOfCredit, upstreamUnavailable } from '../errors.js';

export const DEFAULT_TIMEOUT_MS = 15_000;
// Retry only failures that happened quickly; a slow failure is not retried so the
// whole request stays inside the browser's 45 s timeout (see routes/v1/ai.js budget).
const RETRY_IF_FAILED_WITHIN_MS = 4_000;
const MAX_BACKOFF_MS = 2_000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function backoffMs(res) {
  const retryAfter = Number(res?.headers?.get?.('retry-after'));
  if (Number.isFinite(retryAfter) && retryAfter > 0) return Math.min(retryAfter * 1000, MAX_BACKOFF_MS);
  return 300;
}

function fail(label, detail) {
  console.error(JSON.stringify({ level: 'error', msg: 'upstream error', provider: label, ...detail }));
  return upstreamUnavailable();
}

const OUT_OF_CREDIT_CODES = new Set(['insufficient_quota', 'credit_balance_exhausted', 'billing_hard_limit_reached', 'insufficient_credits']);

/** Reads only the provider's error code (never request content) to recognise "out of credit". */
async function errorCode(res) {
  try {
    const body = await res.json();
    return body?.error?.code || body?.error?.type || body?.detail?.error || '';
  } catch {
    return '';
  }
}

// fetch with a per-attempt timeout and at most one quick retry on network errors / 5xx / 429.
// Upstream error bodies are never returned to clients.
export async function fetchJson(
  url,
  init,
  { label, feature = label, fetchImpl = fetch, retries = 1, timeoutMs = DEFAULT_TIMEOUT_MS } = {},
) {
  for (let attempt = 0; ; attempt++) {
    const started = Date.now();
    const canRetry = () => attempt < retries && Date.now() - started < RETRY_IF_FAILED_WITHIN_MS;
    let res;
    try {
      res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    } catch (err) {
      const timedOut = err?.name === 'TimeoutError' || err?.name === 'AbortError';
      if (!timedOut && canRetry()) {
        await sleep(300);
        continue;
      }
      throw fail(label, { error: err?.name ?? 'Error' });
    }
    if (res.ok) {
      let text;
      try {
        text = await res.text();
      } catch (err) {
        throw fail(label, { error: err?.name ?? 'BodyError' });
      }
      try {
        return JSON.parse(text);
      } catch {
        return text;
      }
    }
    if (res.status === 402 || res.status === 429) {
      const code = await errorCode(res);
      if (res.status === 402 || OUT_OF_CREDIT_CODES.has(code)) {
        console.error(JSON.stringify({ level: 'error', msg: 'provider out of credit', provider: label, status: res.status, code }));
        throw providerOutOfCredit(feature);
      }
    }
    if ((res.status >= 500 || res.status === 429) && canRetry()) {
      await sleep(backoffMs(res));
      continue;
    }
    throw fail(label, { status: res.status });
  }
}
