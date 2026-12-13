import { fetchJson } from './http.js';
import { upstreamUnavailable } from '../errors.js';

// GhanaNLP Khaya translation. Endpoint and language codes follow GhanaNLP's public
// documentation as understood on 2026-12-13; verify against your subscription (RISK R-11).
export function createKhaya({ apiKey, baseUrl, fetchImpl }) {
  return {
    configured: Boolean(apiKey),
    async translate(text, languageCode) {
      const res = await fetchJson(
        `${baseUrl}/v1/translate`,
        {
          method: 'POST',
          headers: { 'Ocp-Apim-Subscription-Key': apiKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ in: text, lang: `en-${languageCode}` }),
        },
        { label: 'khaya', fetchImpl },
      );
      const out = typeof res === 'string' ? res : res?.out ?? res?.translation;
      if (typeof out !== 'string' || !out.trim()) throw upstreamUnavailable();
      return out.trim();
    },
  };
}
