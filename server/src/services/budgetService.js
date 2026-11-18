const User = require('../models/User');
const Subscription = require('../models/Subscription');
const { HttpError } = require('../middleware/error');
const { monthlyTotal } = require('../utils/money');
const { budgetStatus } = require('../utils/budget');
const notifications = require('./notificationService');

async function getStatus(userId) {
  const user = await User.findById(userId);
  if (!user) throw new HttpError(404, 'User not found');
  const active = await Subscription.find({ userId, status: 'Active' });
  return budgetStatus(monthlyTotal(active), user.monthlyBudget);
}

// FR-12: save the limit, then immediately re-check the thresholds (FR-13).
async function setBudget(userId, monthlyBudget) {
  const user = await User.findByIdAndUpdate(userId, { monthlyBudget }, { new: true, runValidators: true });
  if (!user) throw new HttpError(404, 'User not found');
  await notifications.runChecksForUser(user);
  return getStatus(userId);
}

module.exports = { getStatus, setBudget };
