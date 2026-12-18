import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { Loading, Spinner, Avatar, Badge, PriorityBadge, StatusBadge, CategoryBadge, SentimentBadge } from '../components/ui.jsx';
import { SparkIcon, SendIcon, RefreshIcon } from '../components/Icons.jsx';
import { formatDate } from '../utils/format.js';

export default function TicketDetail() {
  const { id } = useParams();
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [sources, setSources] = useState([]);
  const [suggesting, setSuggesting] = useState(false);
  const [sending, setSending] = useState(false);
  const [retriaging, setRetriaging] = useState(false);
  const [notice, setNotice] = useState('');

  const load = () => api.ticket(id).then(setTicket).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [id]);

  async function suggest() {
    setSuggesting(true);
    setError('');
    try {
      const res = await api.suggestReply(ticket.id);
      setDraft(res.reply);
      setSources(res.sources);
    } catch (e) {
      setError(e.message);
    } finally {
      setSuggesting(false);
    }
  }

  async function send(status) {
    setSending(true);
    setError('');
    try {
      await api.sendReply(ticket.id, { text: draft, status });
      setDraft('');
      setSources([]);
      setNotice(status === 'resolved' ? 'Reply sent and ticket resolved.' : 'Reply sent to customer.');
      await load();
    } catch (e) {
      setError(e.details?.text ? `Reply ${e.details.text}` : e.message);
    } finally {
      setSending(false);
    }
  }

  async function retriage() {
    setRetriaging(true);
    try {
      setTicket({ ...(await api.retriage(ticket.id)), messages: ticket.messages });
    } finally {
      setRetriaging(false);
    }
  }

  async function update(field, value) {
    setTicket({ ...(await api.updateTicket(ticket.id, { [field]: value })) });
  }

  if (error && !ticket) return <div className="alert alert-error">{error}</div>;
  if (!ticket) return <Loading />;

  return (
    <>
      <Link to="/tickets" className="back">← Back to tickets</Link>
      <div className="page-header">
        <div>
          <div className="mono">{ticket.number}</div>
          <h1>{ticket.subject}</h1>
          <p>Opened by {ticket.customerName} on {formatDate(ticket.createdAt)}</p>
        </div>
        <div className="row">
          <StatusBadge value={ticket.status} />
          <PriorityBadge value={ticket.priority} />
        </div>
      </div>

      <div className="detail">
        <div className="stack">
          <div className="card">
            <div className="card-header"><h3>Conversation</h3><span className="mono">{ticket.messages.length} {ticket.messages.length === 1 ? 'message' : 'messages'}</span></div>
            <div className="card-body thread">
              {ticket.messages.map((m) => (
                <div key={m.id} className={`message ${m.author}`}>
                  <Avatar name={ticket.customerName} agent={m.author === 'agent'} />
                  <div className="message-bubble">
                    <div className="message-meta">
                      <strong>{m.author === 'agent' ? 'Support team' : ticket.customerName}</strong>
                      <span>{formatDate(m.createdAt)}</span>
                    </div>
                    <div className="message-text">{m.text}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {ticket.status !== 'resolved' && (
            <div className="card">
              <div className="card-header">
                <h3>Reply</h3>
                <button className="btn btn-ai" onClick={suggest} disabled={suggesting}>
                  {suggesting ? <Spinner /> : <SparkIcon />} {draft ? 'Regenerate with AI' : 'Draft reply with AI'}
                </button>
              </div>
              <div className="card-body composer">
                {notice && <div className="alert alert-success">{notice}</div>}
                {error && <div className="alert alert-error">{error}</div>}
                <textarea
                  className="textarea"
                  rows={13}
                  placeholder="Write a reply, or let AI draft one from your knowledge base..."
                  value={draft}
                  onChange={(e) => { setDraft(e.target.value); setNotice(''); }}
                />
                <div className="composer-actions">
                  <div className="sources">
                    {sources.length > 0 && <>Based on: {sources.map((s) => <span key={s.id} className="source-chip">{s.title}</span>)}</>}
                  </div>
                  <div className="row">
                    <button className="btn" disabled={!draft.trim() || sending} onClick={() => send('resolved')}>Send & resolve</button>
                    <button className="btn btn-primary" disabled={!draft.trim() || sending} onClick={() => send('pending')}>
                      {sending ? <Spinner /> : <SendIcon />} Send reply
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="stack">
          <div className="card ai-panel">
            <div className="card-header">
              <div className="ai-title"><SparkIcon /><h3>AI insights</h3></div>
              <button className="btn" onClick={retriage} disabled={retriaging} title="Run AI triage again">
                {retriaging ? <Spinner dark /> : <RefreshIcon />}
              </button>
            </div>
            <div className="card-body">
              <div className="summary-box"><span>Summary</span>{ticket.summary}</div>
              <dl className="kv">
                <dt>Category</dt><dd><CategoryBadge value={ticket.category} /></dd>
                <dt>Priority</dt><dd><PriorityBadge value={ticket.priority} /></dd>
                <dt>Sentiment</dt><dd><SentimentBadge value={ticket.sentiment} /></dd>
                <dt>Tags</dt><dd className="tags">{ticket.tags?.length ? ticket.tags.map((t) => <Badge key={t} kind="tag">{t}</Badge>) : '—'}</dd>
                <dt>Engine</dt><dd><Badge kind="ai">{ticket.aiProvider === 'demo' ? 'Demo mode' : ticket.aiProvider}</Badge></dd>
              </dl>
            </div>
          </div>

          <div className="card">
            <div className="card-header"><h3>Details</h3></div>
            <div className="card-body stack" style={{ gap: 14 }}>
              <div className="customer">
                <Avatar name={ticket.customerName} />
                <div>{ticket.customerName}<small>{ticket.customerEmail}</small></div>
              </div>
              <label className="field"><span>Status</span>
                <select className="select" value={ticket.status} onChange={(e) => update('status', e.target.value)}>
                  {['open', 'pending', 'resolved'].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
                </select>
              </label>
              <label className="field"><span>Priority</span>
                <select className="select" value={ticket.priority} onChange={(e) => update('priority', e.target.value)}>
                  {['urgent', 'high', 'medium', 'low'].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
                </select>
              </label>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
