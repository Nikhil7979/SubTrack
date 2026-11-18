import React from 'react';
import { api } from '../api.js';

export default function Notifications({ data, refresh }) {
  const read = async (id) => { await api(`/notifications/${id}/read`, { method: 'PUT' }); refresh(); };
  const check = async () => { await api('/notifications/check', { method: 'POST' }); refresh(); };
  return (
    <>
      <div className="spread">
        <h1 className="page-title">Notifications</h1>
        <button className="ghost" onClick={check}>Check for reminders now</button>
      </div>
      {data.notes.length === 0 && <p className="muted">No notifications yet. Reminders appear here and are e-mailed before each renewal.</p>}
      <ul className="plain big">
        {data.notes.map((n) => (
          <li key={n._id} className={n.read ? 'read' : ''}>
            <span className={`tag ${n.type}`}>{n.type.replace('-', ' ')}</span>
            <span className="grow">{n.message}<small className="muted">{new Date(n.createdAt).toLocaleString('en-GB')}{n.emailSent ? ' · e-mailed' : ''}</small></span>
            {!n.read && <button className="link" onClick={() => read(n._id)}>Mark as read</button>}
          </li>
        ))}
      </ul>
    </>
  );
}
