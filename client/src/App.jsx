import React, { useCallback, useEffect, useState } from 'react';
import { api, getToken, setToken } from './api.js';
import AuthPage from './components/AuthPage.jsx';
import Logo from './components/Logo.jsx';
import Overview from './pages/Overview.jsx';
import Subscriptions from './pages/Subscriptions.jsx';
import Analytics from './pages/Analytics.jsx';
import Notifications from './pages/Notifications.jsx';
import Settings from './pages/Settings.jsx';

const NAV = [
  ['overview', 'Overview'],
  ['subscriptions', 'Subscriptions'],
  ['analytics', 'Analytics'],
  ['notifications', 'Notifications'],
  ['settings', 'Account settings'],
];

function Shell({ onLogout }) {
  const [page, setPage] = useState('overview');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      const [user, summary, analytics, notes] = await Promise.all([
        api('/auth/me'), api('/subscriptions/summary'), api('/subscriptions/analytics'), api('/notifications'),
      ]);
      setData({ user, summary, analytics, notes });
    } catch (err) {
      if (/token|Authentication|Session/.test(err.message)) onLogout();
      else setError(err.message);
    }
  }, [onLogout]);
  useEffect(() => { refresh(); }, [refresh]);

  const unread = data ? data.notes.filter((n) => !n.read).length : 0;
  const props = { data, refresh, go: setPage, onLogout };
  const pages = {
    overview: <Overview {...props} />, subscriptions: <Subscriptions {...props} />, analytics: <Analytics {...props} />,
    notifications: <Notifications {...props} />, settings: <Settings {...props} />,
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <Logo size={34} />
        <nav aria-label="Main">
          {NAV.map(([id, label]) => (
            <button key={id} className={page === id ? 'on' : ''} aria-current={page === id ? 'page' : undefined} onClick={() => setPage(id)}>
              {label}{id === 'notifications' && unread > 0 && <span className="badge">{unread}</span>}
            </button>
          ))}
        </nav>
        {data && (
          <div className="me">
            <span className="avatar">{data.user.name.charAt(0).toUpperCase()}</span>
            <span className="grow"><strong>{data.user.name}</strong><small className="muted">{data.user.email}</small></span>
          </div>
        )}
        <button className="link logout" onClick={onLogout}>Log out</button>
      </aside>
      <main className="content">
        {error && <p className="error" role="alert">{error}</p>}
        {data ? pages[page] : !error && <p className="muted">Loading…</p>}
      </main>
    </div>
  );
}

export default function App() {
  const [loggedIn, setLoggedIn] = useState(!!getToken());
  // FR-03: invalidate the token on the server, then forget it here
  const logout = useCallback(async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch (e) { /* already invalid */ }
    setToken(null);
    setLoggedIn(false);
  }, []);
  return loggedIn ? <Shell onLogout={logout} /> : <AuthPage onDone={() => setLoggedIn(true)} />;
}
