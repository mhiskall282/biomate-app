import { fetchJson } from './http.js';
import { upstreamUnavailable } from '../errors.js';

// Khaya (GhanaNLP) translation, current API (verified against the official SDK source,
// Khaya-AI/khaya-sdk config.py + services/translation.py, 2026-12-13):
//   POST https://api.khaya.ai/translate/v1/translate
//   Authorization: Bearer <key>
//   body {"in": "<text>", "lang": "en-tw"}  →  response: a bare JSON string
// The old translation-api.ghananlp.org host and Ocp-Apim-Subscription-Key header are retired.
// HTTP 402 means the account is out of credit (mapped by fetchJson to translation_out_of_credit).
export const KHAYA_TRANSLATE_PATH = '/translate/v1/translate';

export function createKhaya({ apiKey, baseUrl, fetchImpl }) {
  return {
    configured: Boolean(apiKey),
    async translate(text, languageCode) {
      const res = await fetchJson(
        `${baseUrl}${KHAYA_TRANSLATE_PATH}`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ in: text, lang: `en-${languageCode}` }),
        },
        { label: 'khaya', feature: 'translation', fetchImpl },
      );
      // Bare string for {in, lang}; tolerate the newer {"text": ...} response shape too.
      const out = typeof res === 'string' ? res : res?.text ?? res?.out ?? res?.translation;
      if (typeof out !== 'string' || !out.trim()) throw upstreamUnavailable();
      return out.trim();
    },
  };
}
