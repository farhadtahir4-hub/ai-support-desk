async function request(path, { method = 'GET', body } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || `Request failed (${res.status})`);
    error.details = data.details;
    throw error;
  }
  return data;
}

const qs = (params) => {
  const entries = Object.entries(params).filter(([, v]) => v);
  return entries.length ? `?${new URLSearchParams(entries)}` : '';
};

export const api = {
  stats: () => request('/stats'),
  tickets: (filters = {}) => request(`/tickets${qs(filters)}`),
  ticket: (id) => request(`/tickets/${id}`),
  createTicket: (body) => request('/tickets', { method: 'POST', body }),
  updateTicket: (id, body) => request(`/tickets/${id}`, { method: 'PATCH', body }),
  retriage: (id) => request(`/tickets/${id}/retriage`, { method: 'POST' }),
  suggestReply: (id) => request(`/tickets/${id}/suggest-reply`, { method: 'POST' }),
  sendReply: (id, body) => request(`/tickets/${id}/messages`, { method: 'POST', body }),
  articles: (q) => request(`/articles${qs({ q })}`),
  createArticle: (body) => request('/articles', { method: 'POST', body }),
  updateArticle: (id, body) => request(`/articles/${id}`, { method: 'PUT', body }),
  deleteArticle: (id) => request(`/articles/${id}`, { method: 'DELETE' }),
};
