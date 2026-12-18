import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { DashboardIcon, InboxIcon, BookIcon, PlusIcon } from './Icons.jsx';

const LINKS = [
  { to: '/', label: 'Dashboard', icon: DashboardIcon, end: true },
  { to: '/tickets', label: 'Tickets', icon: InboxIcon },
  { to: '/tickets/new', label: 'New Ticket', icon: PlusIcon },
  { to: '/knowledge-base', label: 'Knowledge Base', icon: BookIcon },
];

export default function Layout() {
  const [ai, setAi] = useState(null);
  const { pathname } = useLocation();

  useEffect(() => {
    fetch('/api/health').then((r) => r.json()).then((d) => setAi(d.ai)).catch(() => {});
  }, []);

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"><path d="M5 9h14M5 15h9" /></svg>
          </div>
          AI Support Desk
        </div>
        <nav className="nav">
          {LINKS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => {
                const ticketDetail = to === '/tickets' && /^\/tickets\/(?!new)/.test(pathname);
                const exactTickets = to === '/tickets' ? pathname === '/tickets' : isActive;
                return exactTickets || ticketDetail ? 'active' : '';
              }}
            >
              <Icon /> <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        {ai && (
          <div className="ai-status">
            <strong><span className={`dot ${ai.provider === 'demo' ? 'demo' : ''}`} />AI engine</strong>
            {ai.provider === 'demo' ? 'Demo mode (no API key)' : `${ai.provider} · ${ai.model}`}
          </div>
        )}
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
