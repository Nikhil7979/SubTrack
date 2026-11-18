import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { money, shortDate } from '../format.js';
import Modal from '../components/Modal.jsx';
import SubscriptionForm from '../components/SubscriptionForm.jsx';

export default function Subscriptions({ data, refresh }) {
  const cur = data.user.currency;
  const [subs, setSubs] = useState([]);
  const [filters, setFilters] = useState({ search: '', status: '', category: '' });
  const [categories, setCategories] = useState([]); // for the category filter (FR-09)
  const [dialog, setDialog] = useState(null); // null | 'new' | subscription being edited
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
    try {
      const list = await api(`/subscriptions${qs ? `?${qs}` : ''}`);
      setSubs(list);
      setCategories((prev) => [...new Set([...prev, ...list.map((x) => x.category)])].sort());
      setLoaded(true);
    } catch (err) { setError(err.message); }
  }, [filters]);
  useEffect(() => { load(); }, [load]);

  const save = async (body) => {
    setError('');
    try {
      if (dialog === 'new') await api('/subscriptions', { method: 'POST', body });
      else await api(`/subscriptions/${dialog._id}`, { method: 'PUT', body });
      setDialog(null);
      await Promise.all([load(), refresh()]);
    } catch (err) { setError(err.message); }
  };
  const remove = async (s) => {
    if (!window.confirm(`Delete ${s.name}?`)) return;
    await api(`/subscriptions/${s._id}`, { method: 'DELETE' });
    await Promise.all([load(), refresh()]);
  };

  return (
    <>
      <div className="spread">
        <h1 className="page-title">Subscriptions</h1>
        <button className="primary" onClick={() => setDialog('new')}>Add subscription</button>
      </div>
      <div className="toolbar">
        <input type="search" placeholder="Search by name" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })} aria-label="Filter by category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} aria-label="Filter by status">
          <option value="">All statuses</option><option>Active</option><option>Paused</option><option>Cancelled</option>
        </select>
      </div>
      {error && <p className="error" role="alert">{error}</p>}

      <div className="tablewrap">
        <table>
          <thead><tr><th>Service</th><th>Category</th><th className="num">Price</th><th>Billed</th><th>Next renewal</th><th>Status</th><th /></tr></thead>
          <tbody>
            {subs.map((s) => (
              <tr key={s._id}>
                <td><strong>{s.name}</strong></td><td>{s.category}</td><td className="num">{money(s.cost, cur)}</td><td>{s.billingCycle}</td>
                <td>{shortDate(s.nextRenewalDate)}</td><td><span className={`pill ${s.status}`}>{s.status}</span></td>
                <td className="rowactions"><button className="link" onClick={() => setDialog(s)}>Edit</button><button className="link danger" onClick={() => remove(s)}>Delete</button></td>
              </tr>
            ))}
            {loaded && subs.length === 0 && <tr><td colSpan="7" className="empty">No subscriptions match. Add one to start tracking.</td></tr>}
          </tbody>
        </table>
      </div>

      {dialog && (
        <Modal title={dialog === 'new' ? 'Add subscription' : `Edit ${dialog.name}`} onClose={() => setDialog(null)}>
          <SubscriptionForm currency={cur} editing={dialog === 'new' ? null : dialog} onSubmit={save} onCancel={() => setDialog(null)} />
          {error && <p className="error" role="alert">{error}</p>}
        </Modal>
      )}
    </>
  );
}
