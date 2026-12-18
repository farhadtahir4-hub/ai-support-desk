import { createOpenAIProvider } from './openai.js';
import { createAnthropicProvider } from './anthropic.js';
import { createDemoProvider } from './demo.js';

export function createAIService(config, { logger = console } = {}) {
  const demo = createDemoProvider();

  let primary = demo;
  const wanted = config.aiProvider ||
    (config.anthropic.apiKey ? 'anthropic' : config.openai.apiKey ? 'openai' : 'demo');

  if (wanted === 'openai' && config.openai.apiKey) primary = createOpenAIProvider(config.openai);
  else if (wanted === 'anthropic' && config.anthropic.apiKey) primary = createAnthropicProvider(config.anthropic);
  else if (wanted !== 'demo') logger.warn(`[ai] provider "${wanted}" has no API key, using demo mode`);

  async function withFallback(method, ...args) {
    try {
      return { result: await primary[method](...args), provider: primary.name };
    } catch (err) {
      if (primary === demo) throw err;
      logger.error(`[ai] ${primary.name}.${method} failed, falling back to demo: ${err.message}`);
      return { result: await demo[method](...args), provider: 'demo' };
    }
  }

  return {
    info: () => ({ provider: primary.name, model: primary.model }),
    triage: (ticket) => withFallback('triage', ticket),
    suggestReply: (ticket, articles) => withFallback('suggestReply', ticket, articles),
  };
}
