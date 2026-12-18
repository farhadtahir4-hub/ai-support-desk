import { Router } from 'express';

const countBy = (items, key) =>
  items.reduce((acc, item) => ({ ...acc, [item[key]]: (acc[item[key]] || 0) + 1 }), {});

export function statsRouter({ store, ai }) {
  const router = Router();

  router.get('/', (req, res) => {
    const tickets = store.listTickets();
    const open = tickets.filter((t) => t.status !== 'resolved');

    const responseHours = tickets
      .map((t) => {
        const firstReply = t.messages.find((m) => m.author === 'agent');
        return firstReply ? (new Date(firstReply.createdAt) - new Date(t.createdAt)) / 36e5 : null;
      })
      .filter((h) => h !== null);

    const dayKey = (iso) => iso.slice(0, 10);
    const last7 = [...Array(7)].map((_, i) => {
      const d = new Date(Date.now() - (6 - i) * 864e5);
      const key = dayKey(d.toISOString());
      return { date: key, count: tickets.filter((t) => dayKey(t.createdAt) === key).length };
    });

    res.json({
      total: tickets.length,
      open: open.length,
      urgentOpen: open.filter((t) => t.priority === 'urgent').length,
      negativeOpen: open.filter((t) => t.sentiment === 'negative').length,
      avgFirstResponseHours: responseHours.length
        ? Number((responseHours.reduce((a, b) => a + b, 0) / responseHours.length).toFixed(1))
        : null,
      byStatus: countBy(tickets, 'status'),
      byCategory: countBy(tickets, 'category'),
      byPriority: countBy(open, 'priority'),
      bySentiment: countBy(tickets, 'sentiment'),
      last7Days: last7,
      ai: ai.info(),
    });
  });

  return router;
}
