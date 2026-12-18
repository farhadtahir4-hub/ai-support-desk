import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { Loading, PriorityBadge, StatusBadge, CategoryBadge, SentimentBadge, Avatar } from '../components/ui.jsx';
import { timeAgo } from '../utils/format.js';

const FILTERS = {
  status: ['open', 'pending', 'resolved'],
  priority: ['urgent', 'high', 'medium', 'low'],
  category: ['Billing', 'Technical', 'Account', 'Shipping', 'General'],
};

const ALL_LABELS = { status: 'All statuses', priority: 'All priorities', category: 'All categories' };

export default function Tickets() {
  const [params, setParams] = useSearchParams();
  const [tickets, setTickets] = useState(null);
  const [search, setSearch] = useState(params.get('q') || '');
  const navigate = useNavigate();

  const filters = Object.fromEntries(['status', 'priority', 'category', 'q'].map((k) => [k, params.get(k) || '']));

  useEffect(() => {
    api.tickets(filters).then(setTickets);
  }, [params]);

  useEffect(() => {
    const id = setTimeout(() => setFilter('q', search), 300);
    return () => clearTimeout(id);
  }, [search]);

  function setFilter(key, value) {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    if (next.toString() !== params.toString()) setParams(next, { replace: true });
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Tickets</h1>
          <p>Every ticket is categorised, prioritised and sentiment-scored by AI on arrival.</p>
        </div>
        <Link to="/tickets/new" className="btn btn-primary">+ New ticket</Link>
      </div>

      <div className="card">
        <div className="filters">
          <input className="input" placeholder="Search subject, customer, ticket #" value={search} onChange={(e) => setSearch(e.target.value)} />
          {Object.entries(FILTERS).map(([key, options]) => (
            <select key={key} className="select" value={filters[key]} onChange={(e) => setFilter(key, e.target.value)}>
              <option value="">{ALL_LABELS[key]}</option>
              {options.map((o) => <option key={o} value={o}>{o.charAt(0).toUpperCase() + o.slice(1)}</option>)}
            </select>
          ))}
        </div>

        {!tickets ? <Loading /> : tickets.length === 0 ? (
          <div className="empty">No tickets match these filters.</div>
        ) : (
          <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Customer</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Sentiment</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.id} onClick={() => navigate(`/tickets/${t.number}`)}>
                  <td>
                    <div className="mono">{t.number}</div>
                    <div className="ticket-subject">{t.subject}</div>
                    <div className="ticket-summary">{t.summary}</div>
                  </td>
                  <td>
                    <div className="customer">
                      <Avatar name={t.customerName} />
                      <div>{t.customerName}<small>{t.customerEmail}</small></div>
                    </div>
                  </td>
                  <td><CategoryBadge value={t.category} /></td>
                  <td><PriorityBadge value={t.priority} /></td>
                  <td><SentimentBadge value={t.sentiment} /></td>
                  <td><StatusBadge value={t.status} /></td>
                  <td className="mono">{timeAgo(t.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </>
  );
}
