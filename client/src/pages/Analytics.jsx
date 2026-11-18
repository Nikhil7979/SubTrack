import React from 'react';
import Charts from '../components/Charts.jsx';
import { money } from '../format.js';

export default function Analytics({ data }) {
  const a = data.analytics;
  return (
    <>
      <h1 className="page-title">Analytics</h1>
      {a.byCategory.length === 0 ? (
        <p className="muted">Add an active subscription to see where your money goes.</p>
      ) : (
        <>
          <p className="muted">Costs are shown per month. Yearly and quarterly plans are converted. Total: <strong>{money(a.monthlyTotal, data.user.currency)}</strong></p>
          <Charts analytics={a} currency={data.user.currency} />
        </>
      )}
    </>
  );
}
