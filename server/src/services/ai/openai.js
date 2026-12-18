import { TRIAGE_SYSTEM, REPLY_SYSTEM, buildReplyPrompt, extractJson, normalizeTriage } from './prompts.js';

export function createOpenAIProvider({ apiKey, model }) {
  async function chat(system, user, { json = false, maxTokens = 600 } = {}) {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        temperature: 0.3,
        ...(json ? { response_format: { type: 'json_object' } } : {}),
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI API error ${res.status}: ${await res.text()}`);
    const data = await res.json();
    return data.choices?.[0]?.message?.content ?? '';
  }

  return {
    name: 'openai',
    model,
    async triage(ticket) {
      const text = await chat(TRIAGE_SYSTEM, `Subject: ${ticket.subject}\n\n${ticket.body}`, { json: true, maxTokens: 300 });
      return normalizeTriage(extractJson(text));
    },
    async suggestReply(ticket, articles) {
      return (await chat(REPLY_SYSTEM, buildReplyPrompt(ticket, articles))).trim();
    },
  };
}
