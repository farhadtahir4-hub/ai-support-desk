import { Router } from 'express';
import { validate, HttpError } from '../validate.js';
import { CATEGORIES, PRIORITIES } from '../services/ai/prompts.js';
import { createRetriever } from '../services/retrieval.js';

const STATUSES = ['open', 'pending', 'resolved'];

export function ticketsRouter({ store, ai }) {
  const router = Router();

  const findOr404 = (id) => {
    const ticket = store.getTicket(id);
    if (!ticket) throw new HttpError(404, 'Ticket not found');
    return ticket;
  };

  router.get('/', (req, res) => {
    const { status, priority, category, q } = req.query;
    const term = String(q || '').toLowerCase();
    const tickets = store.listTickets().filter((t) =>
      (!status || t.status === status) &&
      (!priority || t.priority === priority) &&
      (!category || t.category === category) &&
      (!term || [t.subject, t.body, t.customerName, t.number].some((v) => v.toLowerCase().includes(term)))
    );
    res.json(tickets.map(({ messages, ...t }) => ({ ...t, messageCount: messages.length })));
  });

  router.get('/:id', (req, res) => {
    res.json(findOr404(req.params.id));
  });

  router.post('/', async (req, res) => {
    const input = validate(req.body, {
      customerName: { required: true, min: 2, max: 80 },
      customerEmail: { required: true, email: true, max: 120 },
      subject: { required: true, min: 4, max: 140 },
      body: { required: true, min: 10, max: 5000 },
    });
    const { result: triage, provider } = await ai.triage(input);
    const ticket = store.createTicket({ ...input, ...triage, aiProvider: provider });
    store.addMessage(ticket.id, { author: 'customer', text: input.body });
    res.status(201).json(store.getTicket(ticket.id));
  });

  router.patch('/:id', (req, res) => {
    findOr404(req.params.id);
    const changes = validate(req.body, {
      status: { oneOf: STATUSES },
      priority: { oneOf: PRIORITIES },
      category: { oneOf: CATEGORIES },
    });
    if (!Object.keys(changes).length) throw new HttpError(400, 'Nothing to update');
    res.json(store.updateTicket(req.params.id, changes));
  });

  router.post('/:id/retriage', async (req, res) => {
    const ticket = findOr404(req.params.id);
    const { result: triage, provider } = await ai.triage(ticket);
    res.json(store.updateTicket(ticket.id, { ...triage, aiProvider: provider }));
  });

  router.post('/:id/suggest-reply', async (req, res) => {
    const ticket = findOr404(req.params.id);
    const matches = createRetriever(store.listArticles()).search(`${ticket.subject} ${ticket.body}`, 3);
    const articles = matches.map((m) => m.article);
    const { result: reply, provider } = await ai.suggestReply(ticket, articles);
    res.json({
      reply,
      provider,
      sources: matches.map((m) => ({ id: m.article.id, title: m.article.title, score: Number(m.score.toFixed(3)) })),
    });
  });

  router.post('/:id/messages', (req, res) => {
    const ticket = findOr404(req.params.id);
    const { text, status } = validate(req.body, {
      text: { required: true, min: 2, max: 5000 },
      status: { oneOf: STATUSES },
    });
    const message = store.addMessage(ticket.id, { author: 'agent', text });
    store.updateTicket(ticket.id, { status: status || 'pending' });
    res.status(201).json(message);
  });

  return router;
}
