import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export function createStore({ file, initialData } = {}) {
  let data = { tickets: [], articles: [], nextTicketNumber: 1001 };

  if (file && fs.existsSync(file)) {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } else if (initialData) {
    data = structuredClone(initialData);
  }

  function persist() {
    if (!file) return;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, file);
  }
  persist();

  const now = () => new Date().toISOString();

  return {
    listTickets() {
      return [...data.tickets].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    getTicket(id) {
      return data.tickets.find((t) => t.id === id || t.number === id) || null;
    },
    createTicket(fields) {
      const ticket = {
        id: crypto.randomUUID(),
        number: `TCK-${data.nextTicketNumber++}`,
        status: 'open',
        messages: [],
        createdAt: now(),
        updatedAt: now(),
        ...fields,
      };
      data.tickets.push(ticket);
      persist();
      return ticket;
    },
    updateTicket(id, changes) {
      const ticket = this.getTicket(id);
      if (!ticket) return null;
      Object.assign(ticket, changes, { updatedAt: now() });
      persist();
      return ticket;
    },
    addMessage(id, { author, text }) {
      const ticket = this.getTicket(id);
      if (!ticket) return null;
      const message = { id: crypto.randomUUID(), author, text, createdAt: now() };
      ticket.messages.push(message);
      ticket.updatedAt = now();
      persist();
      return message;
    },

    listArticles() {
      return [...data.articles].sort((a, b) => a.title.localeCompare(b.title));
    },
    getArticle(id) {
      return data.articles.find((a) => a.id === id) || null;
    },
    createArticle(fields) {
      const article = { id: crypto.randomUUID(), createdAt: now(), updatedAt: now(), ...fields };
      data.articles.push(article);
      persist();
      return article;
    },
    updateArticle(id, changes) {
      const article = this.getArticle(id);
      if (!article) return null;
      Object.assign(article, changes, { updatedAt: now() });
      persist();
      return article;
    },
    deleteArticle(id) {
      const before = data.articles.length;
      data.articles = data.articles.filter((a) => a.id !== id);
      persist();
      return data.articles.length < before;
    },
  };
}
