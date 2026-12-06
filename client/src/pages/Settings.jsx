import React, { useEffect, useState } from 'react';
import { api, setToken } from '../api.js';
import { money } from '../format.js';
import PasswordInput from '../components/PasswordInput.jsx';

function Msg({ ok, text }) {
  return text ? <p className={ok ? 'info' : 'error'} role={ok ? 'status' : 'alert'}>{text}</p> : null;
}

export default function Settings({ data, refresh, onLogout }) {
  const { user, summary } = data;
  const eur = (n) => money(n, user.currency);
  const [name, setName] = useState(user.name);
  const [budget, setBudget] = useState(user.monthlyBudget || '');
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState({});
  const [currencies, setCurrencies] = useState([{ code: user.currency, name: user.currency }]);
  useEffect(() => { api('/currencies').then(setCurrencies).catch(() => {}); }, []);
  const say = (k, ok, text) => setMsg((m) => ({ ...m, [k]: { ok, text } }));

  const saveName = async (e) => {
    e.preventDefault();
    try { await api('/auth/me', { method: 'PUT', body: { name } }); say('name', true, 'Name saved.'); refresh(); }
    catch (err) { say('name', false, err.message); }
  };
  const saveBudget = async (e) => {
    e.preventDefault();
    try { await api('/budget', { method: 'PUT', body: { monthlyBudget: Number(budget) } }); say('budget', true, 'Budget saved.'); refresh(); }
    catch (err) { say('budget', false, err.message); }
  };
  const saveCurrency = async (e) => {
    const currency = e.target.value;
    if (currency === user.currency) return;
    if (!window.confirm(`Convert all your prices and your budget from ${user.currency} to ${currency} at today's exchange rate?`)) return;
    setMsg((m) => ({ ...m, cur: undefined }));
    try {
      const r = await api('/auth/me', { method: 'PUT', body: { currency } });
      const c = r.conversion;
      say('cur', true, `Converted from ${c.from} to ${c.to} at 1 ${c.from} = ${c.rate.toLocaleString('en-IE', { maximumSignificantDigits: 6 })} ${c.to} (rates of ${new Date(c.asOf).toLocaleDateString('en-GB')}).`);
      refresh();
    } catch (err) { say('cur', false, err.message); }
  };
  const savePw = async (e) => {
    e.preventDefault();
    try {
      const r = await api('/auth/change-password', { method: 'POST', body: pw });
      setToken(r.token);
      setPw({ currentPassword: '', newPassword: '' });
      say('pw', true, 'Password changed. Other devices were signed out.');
    } catch (err) { say('pw', false, err.message); }
  };

  return (
    <>
      <h1 className="page-title">Account settings</h1>

      <section className="setting">
        <div><h3>Profile</h3><p className="muted">Your e-mail address is your account ID. You use it to log in and receive reminders, so it can't be changed here.</p></div>
        <form onSubmit={saveName}>
          <label>Account ID (e-mail)<input value={user.email} readOnly disabled /></label>
          <label>Name<input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} /></label>
          <button className="primary" type="submit">Save name</button>
          <Msg {...(msg.name || {})} />
        </form>
      </section>

      <section className="setting">
        <div><h3>Currency</h3><p className="muted">Choose the currency you want to use. When you switch, all your subscription prices and your budget are converted at today's exchange rate. Because rates change and amounts are rounded to cents, switching back and forth can shift prices by a few cents.</p></div>
        <div>
          <label>Display currency
            <select value={user.currency} onChange={saveCurrency}>
              {currencies.map((c) => <option key={c.code} value={c.code}>{c.code} – {c.name}</option>)}
            </select>
          </label>
          <Msg {...(msg.cur || {})} />
          <p className="muted small"><a href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">Rates by Exchange Rate API</a></p>
        </div>
      </section>

      <section className="setting">
        <div><h3>Monthly budget</h3><p className="muted">You get a notification at 90% and at 100%. Currently {eur(summary.monthlyTotal)} a month.</p></div>
        <form onSubmit={saveBudget}>
          <label>Limit ({user.currency} per month)<input type="number" min="0" step="1" value={budget} onChange={(e) => setBudget(e.target.value)} required /></label>
          <button className="primary" type="submit">Save budget</button>
          <Msg {...(msg.budget || {})} />
        </form>
      </section>

      <section className="setting">
        <div><h3>Password</h3><p className="muted">Changing it signs you out on all other devices.</p></div>
        <form onSubmit={savePw}>
          <label>Current password<PasswordInput autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></label>
          <label>New password<PasswordInput autoComplete="new-password" minLength={8} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></label>
          <button className="primary" type="submit">Change password</button>
          <Msg {...(msg.pw || {})} />
        </form>
      </section>

      <section className="setting">
        <div><h3>Session</h3><p className="muted">Logging out ends this session on the server.</p></div>
        <div><button className="ghost" onClick={onLogout}>Log out</button></div>
      </section>
    </>
  );
}
