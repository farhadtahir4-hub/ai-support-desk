import fs from 'node:fs';
import { config } from './config.js';
import { createStore } from './store.js';
import { createAIService } from './services/ai/index.js';
import { createApp } from './app.js';
import { buildSeedData } from './seed.js';

const initialData = fs.existsSync(config.dataFile) ? undefined : await buildSeedData();
const store = createStore({ file: config.dataFile, initialData });
const ai = createAIService(config);
const staticDir = new URL('../../client/dist', import.meta.url).pathname;

const app = createApp({ store, ai, staticDir });

app.listen(config.port, () => {
  const { provider, model } = ai.info();
  console.log(`AI Support Desk API running on http://localhost:${config.port}`);
  console.log(`AI provider: ${provider} (${model})`);
});
