import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createKhaya } from './providers/khaya.js';
import { createOpenAI } from './providers/openai.js';
import { createYouTube } from './providers/youtube.js';

const config = loadConfig();
if (!config.webDistDir) {
  config.webDistDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web/dist');
}

const providers = {
  openai: createOpenAI({ apiKey: config.openaiApiKey, model: config.openaiModel }),
  khaya: createKhaya({ apiKey: config.khayaApiKey, baseUrl: config.khayaBaseUrl }),
  youtube: createYouTube({ apiKey: config.youtubeApiKey }),
};

for (const [name, p] of Object.entries(providers)) {
  if (!p.configured) console.warn(JSON.stringify({ level: 'warn', msg: `${name} provider not configured; its features will return 503` }));
}

createApp({ config, providers }).listen(config.port, () => {
  console.log(JSON.stringify({ level: 'info', msg: 'BioMate server listening', port: config.port }));
});
