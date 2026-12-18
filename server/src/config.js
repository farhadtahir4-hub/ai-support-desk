const env = process.env;

export const config = {
  port: Number(env.PORT) || 4000,
  dataFile: env.DATA_FILE || new URL('../data/db.json', import.meta.url).pathname,

  aiProvider: (env.AI_PROVIDER || '').toLowerCase(),

  openai: {
    apiKey: env.OPENAI_API_KEY || '',
    model: env.OPENAI_MODEL || 'gpt-4o-mini',
  },
  anthropic: {
    apiKey: env.ANTHROPIC_API_KEY || '',
    model: env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
  },
};
