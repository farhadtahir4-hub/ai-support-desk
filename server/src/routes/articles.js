import { Router } from 'express';
import { validate, HttpError } from '../validate.js';
import { createRetriever } from '../services/retrieval.js';

const RULES = {
  title: { required: true, min: 4, max: 120 },
  content: { required: true, min: 20, max: 10000 },
  tags: { type: 'array' },
};

export function articlesRouter({ store }) {
  const router = Router();

  router.get('/', (req, res) => {
    const q = String(req.query.q || '').trim();
    if (!q) return res.json(store.listArticles());
    const results = createRetriever(store.listArticles()).search(q, 10);
    res.json(results.map((r) => ({ ...r.article, score: Number(r.score.toFixed(3)) })));
  });

  router.get('/:id', (req, res) => {
    const article = store.getArticle(req.params.id);
    if (!article) throw new HttpError(404, 'Article not found');
    res.json(article);
  });

  router.post('/', (req, res) => {
    const input = validate(req.body, RULES);
    res.status(201).json(store.createArticle({ tags: [], ...input }));
  });

  router.put('/:id', (req, res) => {
    if (!store.getArticle(req.params.id)) throw new HttpError(404, 'Article not found');
    res.json(store.updateArticle(req.params.id, validate(req.body, RULES)));
  });

  router.delete('/:id', (req, res) => {
    if (!store.deleteArticle(req.params.id)) throw new HttpError(404, 'Article not found');
    res.status(204).end();
  });

  return router;
}
