import { TRIAGE_SYSTEM, REPLY_SYSTEM, buildReplyPrompt, extractJson, normalizeTriage } from './prompts.js';

export function createAnthropicProvider({ apiKey, model }) {
  async function message(system, user, maxTokens = 600) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        system,
        messages: [{ role: 'user', content: user }],
      }),
    });
    if (!res.ok) throw new Error(`Anthropic API error ${res.status}: ${await res.text()}`);
    const data = await res.json();
    return (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  }

  return {
    name: 'anthropic',
    model,
    async triage(ticket) {
      const text = await message(TRIAGE_SYSTEM, `Subject: ${ticket.subject}\n\n${ticket.body}`, 300);
      return normalizeTriage(extractJson(text));
    },
    async suggestReply(ticket, articles) {
      return (await message(REPLY_SYSTEM, buildReplyPrompt(ticket, articles))).trim();
    },
  };
}
