import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDemoProvider } from '../src/services/ai/demo.js';
import { createAIService } from '../src/services/ai/index.js';
import { normalizeTriage, extractJson } from '../src/services/ai/prompts.js';
import { createRetriever } from '../src/services/retrieval.js';

const demo = createDemoProvider();

test('demo triage flags a double charge as urgent billing with negative sentiment', async () => {
  const result = await demo.triage({
    subject: 'Charged twice!',
    body: 'My card was charged twice for one order. This is unacceptable, refund it now.',
  });
  assert.equal(result.category, 'Billing');
  assert.equal(result.priority, 'urgent');
  assert.equal(result.sentiment, 'negative');
});

test('demo triage treats a how-to question as low priority', async () => {
  const result = await demo.triage({ subject: 'Question', body: 'How do I enable two-factor authentication on my account?' });
  assert.equal(result.category, 'Account');
  assert.equal(result.priority, 'low');
});

test('keyword matching uses whole words ("download" is not "down")', async () => {
  const result = await demo.triage({ subject: 'Invoice', body: 'Where can I download my invoice?' });
  assert.notEqual(result.priority, 'urgent');
});

test('normalizeTriage clamps invalid model output to allowed values', () => {
  const result = normalizeTriage({ category: 'Pizza', priority: 'URGENT', sentiment: 'angry', tags: ['A', 'b', 'c', 'd', 'e'] });
  assert.deepEqual(
    { category: result.category, priority: result.priority, sentiment: result.sentiment, tags: result.tags.length },
    { category: 'General', priority: 'urgent', sentiment: 'neutral', tags: 4 }
  );
});

test('extractJson reads JSON wrapped in prose or code fences', () => {
  assert.deepEqual(extractJson('Sure!\n```json\n{"category":"Billing"}\n```'), { category: 'Billing' });
  assert.throws(() => extractJson('no json here'));
});

test('retriever ranks the most relevant article first', () => {
  const retriever = createRetriever([
    { id: '1', title: 'Resetting your password', content: 'Click forgot password on the login page.', tags: ['account'] },
    { id: '2', title: 'How refunds work', content: 'Refunds go back to the original payment method.', tags: ['billing'] },
    { id: '3', title: 'Tracking your order', content: 'Use the courier tracking number.', tags: ['shipping'] },
  ]);
  const [top] = retriever.search('I want a refund for my payment');
  assert.equal(top.article.id, '2');
  assert.equal(retriever.search('xyzzy plugh').length, 0);
});

test('AI service falls back to demo mode when the real provider fails', async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false, status: 401, text: async () => 'invalid key' });
  try {
    const ai = createAIService(
      { aiProvider: 'openai', openai: { apiKey: 'bad-key', model: 'x' }, anthropic: { apiKey: '', model: '' } },
      { logger: { warn() {}, error() {} } }
    );
    assert.equal(ai.info().provider, 'openai');
    const { result, provider } = await ai.triage({ subject: 'Login', body: 'I cannot log in to my account.' });
    assert.equal(provider, 'demo');
    assert.equal(result.category, 'Account');
  } finally {
    globalThis.fetch = realFetch;
  }
});
