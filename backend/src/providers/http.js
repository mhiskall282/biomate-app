import { upstreamUnavailable } from '../errors.js';

const TIMEOUT_MS = 20_000;

// fetch with a timeout and one retry on network errors / 5xx / 429.
// Upstream error bodies are logged without request content and never returned to clients.
export async function fetchJson(url, init, { label, fetchImpl = fetch, retries = 1 } = {}) {
  for (let attempt = 0; ; attempt++) {
    let res;
    try {
      res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (err) {
      if (attempt < retries) continue;
      console.error(JSON.stringify({ level: 'error', msg: 'upstream network error', provider: label, error: err.name }));
      throw upstreamUnavailable();
    }
    if (res.ok) {
      const text = await res.text();
      try {
        return JSON.parse(text);
      } catch {
        return text;
      }
    }
    if ((res.status >= 500 || res.status === 429) && attempt < retries) continue;
    console.error(JSON.stringify({ level: 'error', msg: 'upstream error', provider: label, status: res.status }));
    throw upstreamUnavailable();
  }
}
