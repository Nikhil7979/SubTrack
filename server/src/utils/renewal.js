const { CYCLE_MONTHS } = require('./money');

const DAY_MS = 24 * 60 * 60 * 1000;

// Whole days from `now` until `date` (0 = today, negative = already passed).
function daysUntil(date, now = new Date()) {
  const startOf = (d) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.round((startOf(new Date(date)) - startOf(now)) / DAY_MS);
}

// FR-10 / FR-11: a reminder is due when the renewal is today or within `reminderLeadDays`.
function isReminderDue(sub, now = new Date()) {
  if (sub.status !== 'Active') return false;
  const d = daysUntil(sub.nextRenewalDate, now);
  return d >= 0 && d <= sub.reminderLeadDays;
}

// Adds `months` to a date, clamping to the last day of the month (31 Jan + 1 month -> 28/29 Feb).
function addMonths(date, months) {
  const d = new Date(date);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d;
}

// Moves a passed renewal date forward by whole billing cycles until it is in the future.
function advanceRenewal(date, cycle, now = new Date()) {
  const step = CYCLE_MONTHS[cycle] || 1;
  const original = new Date(date);
  let next = new Date(date);
  let i = 0;
  while (daysUntil(next, now) < 0 && i < 600) {
    i += 1;
    next = addMonths(original, step * i); // always from the original day to avoid month-end drift
  }
  return next;
}

module.exports = { daysUntil, isReminderDue, addMonths, advanceRenewal };
