const nodemailer = require('nodemailer');

let transport;
let lastMessage = null; // inspected by tests

// With SMTP_* variables set, real e-mail is sent. Without them, messages are only
// built (jsonTransport) and printed to the console, so development needs no mail account.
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

async function sendMail({ to, subject, text }) {
  try {
    await getTransport().sendMail({
      from: process.env.MAIL_FROM || 'SubTrack <no-reply@subtrack.local>',
      to,
      subject,
      text,
    });
    lastMessage = { to, subject, text };
    if (!process.env.SMTP_HOST && process.env.NODE_ENV !== 'test') {
      console.log(`[mail:dev] to=${to} subject="${subject}"\n${text}\n`);
    }
    return true;
  } catch (err) {
    console.error('Sending e-mail failed:', err.message);
    return false;
  }
}

module.exports = { sendMail, getLastMessage: () => lastMessage };
