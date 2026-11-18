const mongoose = require('mongoose');
const Subscription = require('../models/Subscription');
const User = require('../models/User');
const { HttpError } = require('../middleware/error');
const { monthlyEquivalent, monthlyTotal, round2 } = require('../utils/money');
const { budgetStatus } = require('../utils/budget');

const FIELDS = ['name', 'category', 'cost', 'billingCycle', 'nextRenewalDate', 'status', 'reminderLeadDays'];

function pick(body) {
  const out = {};
  FIELDS.forEach((f) => body[f] !== undefined && (out[f] = body[f]));
  return out;
}

function assertId(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid subscription id');
}

async function create(userId, body) {
  return Subscription.create({ ...pick(body), userId });
}

// FR-15: search by name, filter by category and status
async function list(userId, { search, category, status } = {}) {
  const filter = { userId };
  if (category) filter.category = category;
  if (status) filter.status = status;
  if (search) filter.name = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  return Subscription.find(filter).sort({ nextRenewalDate: 1 });
}

async function getOne(userId, id) {
  assertId(id);
  const sub = await Subscription.findOne({ _id: id, userId }); // users only see their own data
  if (!sub) throw new HttpError(404, 'Subscription not found');
  return sub;
}

async function update(userId, id, body) {
  assertId(id);
  const sub = await Subscription.findOneAndUpdate({ _id: id, userId }, pick(body), {
    new: true,
    runValidators: true,
  });
  if (!sub) throw new HttpError(404, 'Subscription not found');
  return sub;
}

async function remove(userId, id) {
  assertId(id);
  const sub = await Subscription.findOneAndDelete({ _id: id, userId });
  if (!sub) throw new HttpError(404, 'Subscription not found');
}

// Dashboard totals for active subscriptions (FR-08)
async function summary(userId, now = new Date()) {
  const [active, user] = await Promise.all([
    Subscription.find({ userId, status: 'Active' }),
    User.findById(userId),
  ]);
  const total = monthlyTotal(active);
  const horizon = new Date(now.getTime() + 30 * 24 * 3600 * 1000);
  const upcoming = active
    .filter((s) => s.nextRenewalDate >= now && s.nextRenewalDate <= horizon)
    .sort((a, b) => a.nextRenewalDate - b.nextRenewalDate);
  return {
    activeCount: active.length,
    monthlyTotal: total,
    yearlyTotal: round2(total * 12),
    byCategory: Object.fromEntries(Object.entries(groupByCategory(active))),
    upcomingRenewals: upcoming,
    budget: budgetStatus(total, user ? user.monthlyBudget : 0),
  };
}

function groupByCategory(subs) {
  const out = {};
  subs.forEach((s) => {
    out[s.category] = round2((out[s.category] || 0) + monthlyEquivalent(s));
  });
  return out;
}

// FR-14: data behind the charts — monthly cost per category and the most expensive subscriptions
async function analytics(userId) {
  const active = await Subscription.find({ userId, status: 'Active' });
  const byCategory = Object.entries(groupByCategory(active))
    .map(([category, monthly]) => ({ category, monthly }))
    .sort((a, b) => b.monthly - a.monthly);
  const topSubscriptions = active
    .map((s) => ({ name: s.name, monthly: round2(monthlyEquivalent(s)) }))
    .sort((a, b) => b.monthly - a.monthly)
    .slice(0, 5);
  return { monthlyTotal: monthlyTotal(active), byCategory, topSubscriptions };
}

module.exports = { create, list, getOne, update, remove, summary, analytics };
