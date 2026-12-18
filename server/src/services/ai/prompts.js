export const CATEGORIES = ['Billing', 'Technical', 'Account', 'Shipping', 'General'];
export const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
export const SENTIMENTS = ['positive', 'neutral', 'negative'];

export const TRIAGE_SYSTEM = `You are a support-ticket triage assistant for an e-commerce SaaS company.
Read the customer's ticket and respond with ONLY a JSON object, no markdown, in this exact shape:
{
  "category": one of ${JSON.stringify(CATEGORIES)},
  "priority": one of ${JSON.stringify(PRIORITIES)},
  "sentiment": one of ${JSON.stringify(SENTIMENTS)},
  "summary": "one sentence, max 25 words, describing the customer's problem",
  "tags": ["up to 4 short lowercase keywords"]
}
Priority guide: urgent = service down, payment taken wrongly, security issue or legal threat;
high = customer blocked from a core task; medium = problem with a workaround; low = question or feedback.`;

export const REPLY_SYSTEM = `You are a friendly, professional customer support agent.
Write a reply to the customer's ticket using ONLY the facts in the provided knowledge-base articles.
Rules:
- Greet the customer by first name.
- Be concise: 80-160 words, short paragraphs, numbered steps when giving instructions.
- If the articles do not cover the question, say you are checking with the team and will follow up. Never invent policies, prices or dates.
- End with "Best regards," and on the next line "ShopNest Support".
Respond with plain text only.`;

export function buildReplyPrompt(ticket, articles) {
  const kb = articles.length
    ? articles.map((a, i) => `[Article ${i + 1}] ${a.title}\n${a.content}`).join('\n\n')
    : '(no relevant articles found)';
  return `Knowledge-base articles:\n${kb}\n\nCustomer name: ${ticket.customerName}\nSubject: ${ticket.subject}\nMessage:\n${ticket.body}`;
}

export function extractJson(text) {
  const match = String(text).match(/\{[\s\S]*\}/);
  if (!match) throw new Error('AI response did not contain JSON');
  return JSON.parse(match[0]);
}

export function normalizeTriage(raw) {
  const pick = (value, allowed, fallback) => {
    const v = String(value || '').toLowerCase();
    return allowed.find((a) => a.toLowerCase() === v) || fallback;
  };
  return {
    category: pick(raw.category, CATEGORIES, 'General'),
    priority: pick(raw.priority, PRIORITIES, 'medium'),
    sentiment: pick(raw.sentiment, SENTIMENTS, 'neutral'),
    summary: String(raw.summary || '').trim().slice(0, 240),
    tags: Array.isArray(raw.tags)
      ? raw.tags.map((t) => String(t).toLowerCase().trim()).filter(Boolean).slice(0, 4)
      : [],
  };
}
