import React from 'react';
import { money, shortDate, daysFromNow, inWords } from '../format.js';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

export default function Overview({ data, go }) {
  const { user, summary, notes } = data;
  const cur = user.currency;
  const eur = (n) => money(n, cur);
  const b = summary.budget;
  const pct = Math.min(b.percent || 0, 100);
  const upcoming = summary.upcomingRenewals.slice(0, 6);
  const recent = notes.slice(0, 3);

  return (
    <>
      <h1 className="page-title">{greeting()}, {user.name.split(' ')[0]}</h1>

      <section className="hero">
        <div>
          <p className="muted">Your subscriptions cost</p>
          <p className="hero-number">{eur(summary.monthlyTotal)}<span> a month</span></p>
          <p className="muted">{summary.activeCount} active · {eur(summary.yearlyTotal)} a year</p>
        </div>
        <div className="hero-budget">
          {b.limit > 0 ? (
            <>
              <p><strong>{b.percent}%</strong> of your {eur(b.limit)} budget</p>
              <div className="meter" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100">
                <div className={`fill ${b.level}`} style={{ width: `${pct}%` }} />
                <i style={{ left: '90%' }} title="Warning at 90%" />
              </div>
              <p className="muted small">
                {b.level === 'exceeded' ? `You are ${eur(b.spend - b.limit)} over budget.` : `${eur(b.limit - b.spend)} left this month.`}
              </p>
            </>
          ) : (
            <>
              <p>No monthly budget yet.</p>
              <button className="ghost" onClick={() => go('settings')}>Set a budget</button>
            </>
          )}
        </div>
      </section>

      <div className="two">
        <section>
          <div className="spread"><h3>Renewing in the next 30 days</h3><button className="link" onClick={() => go('subscriptions')}>All subscriptions</button></div>
          {upcoming.length === 0 && <p className="muted">Nothing renews in the next 30 days.</p>}
          <ul className="renewals">
            {upcoming.map((s) => (
              <li key={s._id}>
                <span className="datechip"><b>{new Date(s.nextRenewalDate).getDate()}</b>{new Date(s.nextRenewalDate).toLocaleDateString('en-GB', { month: 'short' })}</span>
                <span className="grow"><strong>{s.name}</strong><small className="muted">{inWords(daysFromNow(s.nextRenewalDate))} · {shortDate(s.nextRenewalDate)}</small></span>
                <strong>{eur(s.cost)}</strong>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <div className="spread"><h3>Latest notifications</h3><button className="link" onClick={() => go('notifications')}>See all</button></div>
          {recent.length === 0 && <p className="muted">You're all caught up.</p>}
          <ul className="plain">
            {recent.map((n) => (
              <li key={n._id} className={n.read ? 'read' : ''}><span className={`tag ${n.type}`}>{n.type.replace('-', ' ')}</span> {n.message}</li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
