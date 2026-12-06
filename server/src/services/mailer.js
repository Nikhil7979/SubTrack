const nodemailer = require('nodemailer');

let transport;
let lastMessage = null; // inspected by tests

// Three ways to send, chosen by environment variables:
//  1. BREVO_API_KEY  -> HTTPS call to the Brevo e-mail API (works on hosts that block SMTP ports)
//  2. SMTP_HOST      -> normal SMTP (for example Gmail with an app password)
//  3. neither        -> messages are only built (jsonTransport) and printed to the console,
//                       so development needs no mail account.
function getTransport() {
  if (transport) return transport;
  if (process.env.SMTP_HOST) {
    const port = Number(process.env.SMTP_PORT || 587);
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  } else {
    transport = nodemailer.createTransport({ jsonTransport: true });
  }
  return transport;
}

// "SubTrack <me@example.com>" -> { name: 'SubTrack', email: 'me@example.com' }
function parseFrom(value = 'SubTrack <no-reply@subtrack.local>') {
  const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(value);
  return m ? { name: m[1] || 'SubTrack', email: m[2] } : { name: 'SubTrack', email: value.trim() };
}

// Plain text -> simple HTML in which every web address is a clickable link.
function toHtml(text) {
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return escaped.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>').replace(/\n/g, '<br>');
}

async function sendViaBrevo({ to, subject, text }) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: parseFrom(process.env.MAIL_FROM),
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: toHtml(text),
    }),
  });
  if (!res.ok) throw new Error(`Brevo API answered ${res.status}: ${await res.text()}`);
}

async function sendMail({ to, subject, text }) {
  try {
    if (process.env.BREVO_API_KEY) {
      await sendViaBrevo({ to, subject, text });
    } else {
      await getTransport().sendMail({
        from: process.env.MAIL_FROM || 'SubTrack <no-reply@subtrack.local>',
        to,
        subject,
        text,
        html: toHtml(text),
      });
    }
    lastMessage = { to, subject, text };
    if (!process.env.SMTP_HOST && !process.env.BREVO_API_KEY && process.env.NODE_ENV !== 'test') {
      console.log(`[mail:dev] to=${to} subject="${subject}"\n${text}\n`);
    }
    return true;
  } catch (err) {
    console.error('Sending e-mail failed:', err.message);
    return false;
  }
}

module.exports = { sendMail, parseFrom, toHtml, getLastMessage: () => lastMessage };
