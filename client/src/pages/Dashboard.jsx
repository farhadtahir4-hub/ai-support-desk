import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { Loading, PriorityBadge, CategoryBadge, SentimentBadge } from '../components/ui.jsx';
import { InboxIcon, AlertIcon, ClockIcon, FrownIcon } from '../components/Icons.jsx';
import { timeAgo } from '../utils/format.js';

const CATEGORY_COLORS = { Billing: '#6366f1', Technical: '#0ea5e9', Account: '#8b5cf6', Shipping: '#14b8a6', General: '#94a3b8' };
const PRIORITY_COLORS = { urgent: '#ef4444', high: '#f97316', medium: '#eab308', low: '#22c55e' };

function StatCard({ label, value, hint, icon: Icon, color }) {
  return (
    <div className="card stat">
      <div className="stat-icon" style={{ background: `${color}1a`, color }}><Icon /></div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-hint">{hint}</div>
    </div>
  );
}

function BarList({ data, colors, order }) {
  const entries = (order || Object.keys(data)).map((k) => [k, data[k] || 0]);
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return entries.map(([key, value]) => (
    <div className="bar-row" key={key}>
      <span style={{ textTransform: 'capitalize' }}>{key}</span>
      <div className="bar-track"><div className="bar-fill" style={{ width: `${(value / max) * 100}%`, background: colors[key] }} /></div>
      <span className="bar-count">{value}</span>
    </div>
  ));
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    api.stats().then(setStats);
    api.tickets({ status: 'open' }).then((t) => setRecent(t.slice(0, 5)));
  }, []);

  if (!stats) return <Loading />;
  const maxDay = Math.max(1, ...stats.last7Days.map((d) => d.count));

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>Overview of your support queue, triaged automatically by AI.</p>
        </div>
        <Link to="/tickets/new" className="btn btn-primary">+ New ticket</Link>
      </div>

      <div className="grid-4" style={{ marginBottom: 16 }}>
        <StatCard label="Open tickets" value={stats.open} hint={`${stats.total} total tickets`} icon={InboxIcon} color="#4f46e5" />
        <StatCard label="Urgent & open" value={stats.urgentOpen} hint="Flagged urgent by AI" icon={AlertIcon} color="#ef4444" />
        <StatCard label="Unhappy customers" value={stats.negativeOpen} hint="Negative sentiment, still open" icon={FrownIcon} color="#f59e0b" />
        <StatCard label="Avg. first response" value={stats.avgFirstResponseHours != null ? `${stats.avgFirstResponseHours}h` : '—'} hint="Time to first agent reply" icon={ClockIcon} color="#10b981" />
      </div>

      <div className="grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-header"><h3>New tickets · last 7 days</h3></div>
          <div className="card-body">
            <div className="chart">
              {stats.last7Days.map((d) => (
                <div className="chart-col" key={d.date}>
                  <span className="chart-value">{d.count}</span>
                  <div className="chart-bar" style={{ height: `${(d.count / maxDay) * 110}px` }} />
                  <span className="chart-label">{new Date(d.date).toLocaleDateString('en-US', { weekday: 'short' })}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="grid-2" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-header"><h3>By category</h3></div>
            <div className="card-body"><BarList data={stats.byCategory} colors={CATEGORY_COLORS} order={Object.keys(CATEGORY_COLORS)} /></div>
          </div>
          <div className="card">
            <div className="card-header"><h3>Open by priority</h3></div>
            <div className="card-body"><BarList data={stats.byPriority} colors={PRIORITY_COLORS} order={Object.keys(PRIORITY_COLORS)} /></div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Latest open tickets</h3>
          <Link to="/tickets" className="btn">View all</Link>
        </div>
        <table>
          <tbody>
            {recent.map((t) => (
              <tr key={t.id} onClick={() => navigate(`/tickets/${t.number}`)}>
                <td>
                  <div className="ticket-subject">{t.subject}</div>
                  <div className="ticket-summary">{t.customerName} · {timeAgo(t.createdAt)}</div>
                </td>
                <td><CategoryBadge value={t.category} /></td>
                <td><SentimentBadge value={t.sentiment} /></td>
                <td style={{ textAlign: 'right' }}><PriorityBadge value={t.priority} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
