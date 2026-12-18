import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { createStore } from '../src/store.js';
import { createAIService } from '../src/services/ai/index.js';
import { buildSeedData } from '../src/seed.js';

let server;
let base;

before(async () => {
  const store = createStore({ initialData: await buildSeedData() });
  const ai = createAIService({ aiProvider: 'demo', openai: {}, anthropic: {} });
  const app = createApp({ store, ai, logger: { error() {} } });
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api`;
});

after(() => server.close());

const call = async (path, options = {}) => {
  const res = await fetch(base + path, {
    ...options,
    headers: { 'Content-Type': 'application/json' },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
};

test('GET /health reports the active AI provider', async () => {
  const { status, body } = await call('/health');
  assert.equal(status, 200);
  assert.equal(body.ai.provider, 'demo');
});

test('POST /tickets validates input', async () => {
  const { status, body } = await call('/tickets', { method: 'POST', body: { customerName: 'A', customerEmail: 'not-an-email' } });
  assert.equal(status, 400);
  assert.ok(body.details.customerEmail);
  assert.ok(body.details.subject);
});

test('POST /tickets creates and triages a ticket', async () => {
  const { status, body } = await call('/tickets', {
    method: 'POST',
    body: {
      customerName: 'Hannah Lee',
      customerEmail: 'hannah@example.com',
      subject: 'Package never arrived',
      body: 'My order delivery is late and tracking has not updated for a week.',
    },
  });
  assert.equal(status, 201);
  assert.match(body.number, /^TCK-\d+$/);
  assert.equal(body.category, 'Shipping');
  assert.equal(body.status, 'open');
  assert.equal(body.messages.length, 1);
});

test('GET /tickets supports filtering and search', async () => {
  const urgent = await call('/tickets?priority=urgent');
  assert.ok(urgent.body.length > 0);
  assert.ok(urgent.body.every((t) => t.priority === 'urgent'));

  const search = await call('/tickets?q=webhook');
  assert.equal(search.body.length, 1);
  assert.equal(search.body[0].category, 'Technical');
});

test('POST /tickets/:id/suggest-reply returns a draft grounded in the knowledge base', async () => {
  const [ticket] = (await call('/tickets?q=charged twice')).body;
  const { status, body } = await call(`/tickets/${ticket.id}/suggest-reply`, { method: 'POST' });
  assert.equal(status, 200);
  assert.equal(body.sources[0].title, 'How refunds work');
  assert.match(body.reply, /^Hi Sarah/);
});

test('replying moves the ticket to pending, or resolved when requested', async () => {
  const [ticket] = (await call('/tickets?q=2FA')).body;
  await call(`/tickets/${ticket.id}/messages`, { method: 'POST', body: { text: 'Here is how to enable 2FA.' } });
  assert.equal((await call(`/tickets/${ticket.id}`)).body.status, 'pending');

  await call(`/tickets/${ticket.id}/messages`, { method: 'POST', body: { text: 'Closing this now.', status: 'resolved' } });
  const updated = (await call(`/tickets/${ticket.id}`)).body;
  assert.equal(updated.status, 'resolved');
  assert.equal(updated.messages.at(-1).author, 'agent');
});

test('PATCH /tickets/:id rejects invalid values', async () => {
  const [ticket] = (await call('/tickets')).body;
  const { status } = await call(`/tickets/${ticket.id}`, { method: 'PATCH', body: { priority: 'super-high' } });
  assert.equal(status, 400);
});

test('knowledge-base CRUD and relevance search', async () => {
  const created = await call('/articles', {
    method: 'POST',
    body: { title: 'Gift card balance', content: 'Check your gift card balance under Account > Gift cards.', tags: ['billing'] },
  });
  assert.equal(created.status, 201);

  const found = await call('/articles?q=gift card balance');
  assert.equal(found.body[0].id, created.body.id);

  const removed = await call(`/articles/${created.body.id}`, { method: 'DELETE' });
  assert.equal(removed.status, 204);
  assert.equal((await call(`/articles/${created.body.id}`)).status, 404);
});

test('GET /stats summarises the queue', async () => {
  const { body } = await call('/stats');
  assert.ok(body.total >= 10);
  assert.equal(body.last7Days.length, 7);
  assert.ok(body.byCategory.Billing > 0);
});
