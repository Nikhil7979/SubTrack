const mongoose = require('mongoose');
const User = require('../models/User');
const Subscription = require('../models/Subscription');
const Notification = require('../models/Notification');
const { sendMail } = require('./mailer');
const { HttpError } = require('../middleware/error');
const { monthlyTotal, formatMoney } = require('../utils/money');
const { budgetStatus } = require('../utils/budget');
const { isReminderDue, daysUntil, advanceRenewal } = require('../utils/renewal');

const iso = (d) => new Date(d).toISOString().slice(0, 10);

// Creates the notification once per dedupeKey, then e-mails it. Returns null if it already existed.
async function createOnce(user, { type, message, subscriptionId, dedupeKey, subject }) {
  let note;
  try {
    note = await Notification.create({ userId: user._id, type, message, subscriptionId, dedupeKey });
  } catch (err) {
    if (err.code === 11000) return null; // already notified
    throw err;
  }
  const sent = await sendMail({ to: user.email, subject, text: `Hi ${user.name},\n\n${message}\n\n— SubTrack` });
  if (sent) {
    note.emailSent = true;
    await note.save();
  }
  return note;
}

// Runs all checks for one user: renewal reminders, budget thresholds, rolling passed dates forward.
async function runChecksForUser(user, now = new Date()) {
  const created = [];
  const active = await Subscription.find({ userId: user._id, status: 'Active' });

  // 1) renewal reminders (FR-10, FR-11)
  for (const sub of active.filter((s) => isReminderDue(s, now))) {
    const days = daysUntil(sub.nextRenewalDate, now);
    const when = days === 0 ? 'today' : `in ${days} day${days === 1 ? '' : 's'}`;
    const note = await createOnce(user, {
      type: 'renewal',
      subscriptionId: sub._id,
      dedupeKey: `renewal:${sub._id}:${iso(sub.nextRenewalDate)}`,
      subject: `SubTrack: ${sub.name} renews ${when}`,
      message: `${sub.name} renews ${when} (${iso(sub.nextRenewalDate)}) for ${formatMoney(sub.cost, user.currency)}.`,
    });
    if (note) created.push(note);
  }

  // 2) budget thresholds (FR-13): one alert per level per calendar month
  const status = budgetStatus(monthlyTotal(active), user.monthlyBudget);
  if (status.level === 'warning' || status.level === 'exceeded') {
    const month = iso(now).slice(0, 7);
    const note = await createOnce(user, {
      type: status.level === 'exceeded' ? 'budget-exceeded' : 'budget-warning',
      dedupeKey: `budget-${status.level}:${month}`,
      subject: status.level === 'exceeded' ? 'SubTrack: monthly budget exceeded' : 'SubTrack: approaching your monthly budget',
      message:
        status.level === 'exceeded'
          ? `Your subscriptions cost ${formatMoney(status.spend, user.currency)} per month, which exceeds your budget of ${formatMoney(status.limit, user.currency)} (${status.percent}%).`
          : `Your subscriptions cost ${formatMoney(status.spend, user.currency)} per month, ${status.percent}% of your ${formatMoney(status.limit, user.currency)} budget.`,
    });
    if (note) created.push(note);
  }

  // 3) roll renewal dates that have passed into the next billing period
  for (const sub of active) {
    if (daysUntil(sub.nextRenewalDate, now) < 0) {
      sub.nextRenewalDate = advanceRenewal(sub.nextRenewalDate, sub.billingCycle, now);
      await sub.save();
    }
  }
  return created;
}

async function runChecksForAll(now = new Date()) {
  let count = 0;
  for await (const user of User.find({})) {
    count += (await runChecksForUser(user, now)).length;
  }
  return count;
}

async function list(userId) {
  return Notification.find({ userId }).sort({ createdAt: -1 }).limit(100);
}

async function markRead(userId, id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid notification id');
  const note = await Notification.findOneAndUpdate({ _id: id, userId }, { read: true }, { new: true });
  if (!note) throw new HttpError(404, 'Notification not found');
  return note;
}

// Simple in-process scheduler (no extra dependency). Interval is configurable for testing.
function startScheduler(minutes = Number(process.env.REMINDER_INTERVAL_MINUTES || 60)) {
  const run = () => runChecksForAll().catch((e) => console.error('Reminder check failed:', e.message));
  run();
  return setInterval(run, minutes * 60 * 1000);
}

module.exports = { runChecksForUser, runChecksForAll, list, markRead, startScheduler };
