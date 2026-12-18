import { normalizeTriage } from './prompts.js';
import { tokenize } from '../retrieval.js';

const CATEGORY_KEYWORDS = {
  Billing: ['refund', 'charge', 'invoice', 'payment', 'bill', 'price', 'subscription', 'card', 'paid', 'money', 'plan'],
  Shipping: ['shipping', 'delivery', 'deliver', 'package', 'order', 'track', 'courier', 'arrive', 'parcel'],
  Account: ['login', 'password', 'account', 'sign', 'email', 'locked', 'reset', '2fa', 'verify', 'profile'],
  Technical: ['error', 'bug', 'crash', 'api', 'integration', 'slow', 'down', 'broken', 'webhook', 'sync', 'load', 'page'],
};

const URGENT = ['urgent', 'asap', 'immediately', 'down', 'outage', 'charged twice', 'double charged', 'fraud', 'hacked', 'lawyer', 'lost money'];
const HIGH = ['cannot', "can't", 'unable', 'not able', 'blocked', 'not working', 'stuck', 'failed', 'failing', 'broken', 'locked out', 'locked'];
const LOW = ['question', 'wondering', 'how do i', 'how can i', 'feature', 'suggestion', 'feedback', 'curious'];
const NEGATIVE = ['angry', 'frustrated', 'terrible', 'worst', 'unacceptable', 'disappointed', 'ridiculous', 'still', 'again', 'annoyed'];
const POSITIVE = ['love', 'great', 'thanks so much', 'awesome', 'appreciate', 'happy', 'excellent'];

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const includesAny = (text, words) => words.some((w) => new RegExp(`\\b${escape(w)}\\b`).test(text));

export function createDemoProvider() {
  return {
    name: 'demo',
    model: 'rule-based',

    async triage({ subject, body }) {
      const text = `${subject} ${body}`.toLowerCase();
      const tokens = new Set(tokenize(text));

      let category = 'General';
      let best = 0;
      for (const [cat, words] of Object.entries(CATEGORY_KEYWORDS)) {
        const hits = words.filter((w) => tokens.has(w) || text.includes(w)).length;
        if (hits > best) [best, category] = [hits, cat];
      }

      const priority = includesAny(text, URGENT) ? 'urgent'
        : includesAny(text, HIGH) ? 'high'
        : includesAny(text, LOW) ? 'low'
        : 'medium';

      const sentiment = includesAny(text, NEGATIVE) ? 'negative'
        : includesAny(text, POSITIVE) ? 'positive'
        : 'neutral';

      const firstSentence = String(body).split(/(?<=[.!?])\s+/)[0] || subject;
      const summary = firstSentence.length > 140 ? `${firstSentence.slice(0, 137)}...` : firstSentence;

      const tags = [...tokens].filter((t) => Object.values(CATEGORY_KEYWORDS).flat().includes(t)).slice(0, 4);

      return normalizeTriage({ category, priority, sentiment, summary, tags });
    },

    async suggestReply(ticket, articles) {
      const firstName = String(ticket.customerName || 'there').split(' ')[0];
      if (!articles.length) {
        return `Hi ${firstName},\n\nThank you for contacting us. I'm checking this with our team and will get back to you within 24 hours with an update.\n\nBest regards,\nShopNest Support`;
      }
      const main = articles[0];
      const steps = main.content
        .split(/\n+/)
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 5)
        .join('\n');
      return `Hi ${firstName},\n\nThank you for reaching out, and sorry for the trouble. Here is what our "${main.title}" guide says:\n\n${steps}\n\nIf this doesn't solve it, just reply to this message and we'll look into your case personally.\n\nBest regards,\nShopNest Support`;
    },
  };
}
