import React, { useState } from 'react';
import { api, setToken } from '../api.js';
import Logo from './Logo.jsx';
import PasswordInput from './PasswordInput.jsx';

// Example rows for the brand panel (decorative, not real data)
const SAMPLE = [
  ['Netflix', 'in 3 days', '€13.99'],
  ['Spotify Family', 'in 9 days', '€17.99'],
  ['Adobe Creative Cloud', 'in 21 days', '€59.99'],
];

// Log in, create account, forgot password, and set-new-password (from the e-mailed link ?reset=TOKEN)
export default function AuthPage({ onDone }) {
  const resetToken = new URLSearchParams(window.location.search).get('reset');
  const [mode, setMode] = useState(resetToken ? 'reset' : 'login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const go = (m) => { setMode(m); setError(''); setInfo(''); };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return; // ignore a second click or Enter while the first request is running
    setError(''); setInfo(''); setBusy(true);
    try {
      if (mode === 'forgot') {
        setInfo((await api('/auth/forgot-password', { method: 'POST', body: { email: form.email } })).message);
      } else if (mode === 'reset') {
        const r = await api('/auth/reset-password', { method: 'POST', body: { token: resetToken, password: form.password } });
        window.history.replaceState({}, '', '/');
        setMode('login'); setInfo(r.message);
      } else if (mode === 'register') {
        // The account is created, but the user logs in themselves afterwards
        await api('/auth/register', { method: 'POST', body: form });
        setForm({ name: '', email: form.email.trim(), password: '' });
        setMode('login');
        setInfo('Account created successfully. Please log in.');
      } else {
        const data = await api('/auth/login', { method: 'POST', body: form });
        setToken(data.token);
        onDone();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const heading = {
    login: ['Welcome back', 'Log in to see what renews next.'],
    register: ['Create your account', 'Free for you. Takes under a minute.'],
    forgot: ['Reset your password', "Enter your e-mail and we'll send you a link."],
    reset: ['Choose a new password', 'Use at least 8 characters.'],
  }[mode];
  const button = { login: 'Log in', register: 'Create account', forgot: 'Send reset link', reset: 'Save new password' }[mode];

  return (
    <div className="auth">
      <aside className="auth-brand">
        <Logo light size={40} />
        <div className="auth-pitch">
          <h1>Know what renews before it charges you.</h1>
          <p>Keep every subscription in one place, get a reminder before each renewal, and stay inside your monthly budget.</p>
        </div>
        <ul className="auth-sample" aria-label="Example of upcoming renewals">
          {SAMPLE.map(([name, when, price]) => (
            <li key={name}><span>{name}</span><span className="when">{when}</span><strong>{price}</strong></li>
          ))}
        </ul>
      </aside>

      <main className="auth-panel">
        <form className="auth-form" onSubmit={submit}>
          <div className="auth-mobile-logo"><Logo size={34} /></div>
          {(mode === 'login' || mode === 'register') && (
            <div className="segmented" role="tablist">
              <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => go('login')}>Log in</button>
              <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'on' : ''} onClick={() => go('register')}>Create account</button>
            </div>
          )}
          <h2>{heading[0]}</h2>
          <p className="muted">{heading[1]}</p>

          {mode === 'register' && (
            <label>Name<input autoComplete="name" value={form.name} onChange={set('name')} required /></label>
          )}
          {mode !== 'reset' && (
            <label>E-mail{mode === 'register' && <small className="muted hint">This is your account ID. You log in with it.</small>}<input type="email" autoComplete="email" value={form.email} onChange={set('email')} required /></label>
          )}
          {mode !== 'forgot' && (
            <label>Password
              <PasswordInput key={mode} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'login' ? undefined : 8} value={form.password} onChange={set('password')} />
            </label>
          )}

          {error && <p className="error" role="alert">{error}</p>}
          {info && <p className="info" role="status">{info}</p>}
          <button type="submit" className="primary wide" disabled={busy}>{busy ? 'Please wait…' : button}</button>

          {mode === 'login' && <button type="button" className="link" onClick={() => go('forgot')}>Forgot your password?</button>}
          {(mode === 'forgot' || mode === 'reset') && <button type="button" className="link" onClick={() => go('login')}>Back to log in</button>}
        </form>
      </main>
    </div>
  );
}
