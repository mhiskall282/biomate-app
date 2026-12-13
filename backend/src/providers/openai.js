import { fetchJson } from './http.js';
import { upstreamUnavailable } from '../errors.js';

const BASE = 'https://api.openai.com/v1';

export function createOpenAI({ apiKey, model, fetchImpl }) {
  const headers = { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' };
  // Per-call timeouts keep the slowest route (/v1/tutor: input moderation + chat +
  // output moderation) under the browser's 45 s timeout even with one quick retry.
  const TIMEOUTS = { moderation: 6_000, chat: 22_000 };
  const post = (path, body, timeoutMs) =>
    fetchJson(`${BASE}${path}`, { method: 'POST', headers, body: JSON.stringify(body) }, { label: 'openai', fetchImpl, timeoutMs });

  function firstContent(res) {
    const content = res?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) throw upstreamUnavailable();
    return content;
  }

  function parseJson(content) {
    try {
      return JSON.parse(content);
    } catch {
      throw upstreamUnavailable();
    }
  }

  return {
    configured: Boolean(apiKey),

    /** Returns true when OpenAI's moderation model flags the text. */
    async isFlagged(text) {
      const res = await post('/moderations', { model: 'omni-moderation-latest', input: text }, TIMEOUTS.moderation);
      return Boolean(res?.results?.[0]?.flagged);
    },

    async chat({ system, user, maxTokens, temperature = 0.4 }) {
      const res = await post('/chat/completions', {
        model,
        temperature,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }, TIMEOUTS.chat);
      return firstContent(res).trim();
    },

    async chatJson({ system, user, maxTokens, schemaName, schema }) {
      const res = await post('/chat/completions', {
        model,
        temperature: 0.3,
        max_tokens: maxTokens,
        response_format: { type: 'json_schema', json_schema: { name: schemaName, schema, strict: true } },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }, TIMEOUTS.chat);
      return parseJson(firstContent(res));
    },

    async visionJson({ system, imageDataUrl, maxTokens, schemaName, schema }) {
      const res = await post('/chat/completions', {
        model,
        temperature: 0.2,
        max_tokens: maxTokens,
        response_format: { type: 'json_schema', json_schema: { name: schemaName, schema, strict: true } },
        messages: [
          { role: 'system', content: system },
          {
            role: 'user',
            content: [
              { type: 'text', text: 'Identify this specimen.' },
              { type: 'image_url', image_url: { url: imageDataUrl, detail: 'low' } },
            ],
          },
        ],
      }, TIMEOUTS.chat);
      return parseJson(firstContent(res));
    },
  };
}
