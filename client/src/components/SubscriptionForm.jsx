import React, { useState } from 'react';

const blank = { name: '', category: 'Streaming', cost: '', billingCycle: 'Monthly', nextRenewalDate: '', status: 'Active', reminderLeadDays: 3 };
const CATEGORIES = ['Streaming', 'Music', 'Cloud Storage', 'Productivity', 'Education', 'Fitness', 'News', 'Shopping', 'Other'];

// Add (FR-05) and edit (FR-06) a subscription; the reminder lead time is FR-10.
export default function SubscriptionForm({ editing, currency = 'EUR', onSubmit, onCancel }) {
  const [form, setForm] = useState(editing ? { ...editing, nextRenewalDate: editing.nextRenewalDate.slice(0, 10) } : blank);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    onSubmit({
      name: form.name, category: form.category, cost: Number(form.cost), billingCycle: form.billingCycle,
      nextRenewalDate: form.nextRenewalDate, status: form.status, reminderLeadDays: Number(form.reminderLeadDays),
    });
  };
  return (
    <form className="formgrid" onSubmit={submit}>
      <label className="span2">Service name<input value={form.name} onChange={set('name')} placeholder="e.g. Netflix" required autoFocus /></label>
      <label>Category
        <select value={form.category} onChange={set('category')}>
          {[...new Set([form.category, ...CATEGORIES])].map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label>Price ({currency})<input type="number" step="0.01" min="0" value={form.cost} onChange={set('cost')} required /></label>
      <label>Billed
        <select value={form.billingCycle} onChange={set('billingCycle')}><option>Monthly</option><option>Quarterly</option><option>Yearly</option></select>
      </label>
      <label>Next renewal<input type="date" value={form.nextRenewalDate} onChange={set('nextRenewalDate')} required /></label>
      <label>Status
        <select value={form.status} onChange={set('status')}><option>Active</option><option>Paused</option><option>Cancelled</option></select>
      </label>
      <label>Remind me (days before)<input type="number" min="0" max="60" value={form.reminderLeadDays} onChange={set('reminderLeadDays')} /></label>
      <div className="actions span2">
        <button type="button" className="ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="primary">{editing ? 'Save changes' : 'Add subscription'}</button>
      </div>
    </form>
  );
}
