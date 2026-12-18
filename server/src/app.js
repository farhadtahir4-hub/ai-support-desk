import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { ticketsRouter } from './routes/tickets.js';
import { articlesRouter } from './routes/articles.js';
import { statsRouter } from './routes/stats.js';
import { HttpError } from './validate.js';

const asyncSafe = (router) => {
  for (const layer of router.stack) {
    for (const routeLayer of layer.route?.stack || []) {
      const handler = routeLayer.handle;
      routeLayer.handle = (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
    }
  }
  return router;
};

export function createApp({ store, ai, staticDir, logger = console }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok', ai: ai.info() }));
  app.use('/api/tickets', asyncSafe(ticketsRouter({ store, ai })));
  app.use('/api/articles', asyncSafe(articlesRouter({ store })));
  app.use('/api/stats', asyncSafe(statsRouter({ store, ai })));
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

  if (staticDir && fs.existsSync(staticDir)) {
    app.use(express.static(staticDir));
    app.get('*', (req, res) => res.sendFile(path.join(staticDir, 'index.html')));
  }

  app.use((err, req, res, next) => {
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: err.message, details: err.details });
    }
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON body' });
    }
    logger.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
