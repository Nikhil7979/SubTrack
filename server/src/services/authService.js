const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Subscription = require('../models/Subscription');
const { sendMail } = require('./mailer');
const { getRates } = require('./exchangeService');
const { conversionFactor, round2 } = require('../utils/money');
const { HttpError } = require('../middleware/error');

const RESET_VALID_MS = 24 * 60 * 60 * 1000; // FR-04: link valid for 24 hours
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

function signToken(user) {
  // "v" ties the token to user.tokenVersion so logout can invalidate it (FR-03)
  return jwt.sign({ sub: String(user._id), v: user.tokenVersion || 0 }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '2h',
  });
}

async function register({ name, email, password }) {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new HttpError(409, 'Email is already registered');
  const passwordHash = await bcrypt.hash(password, 10); // NFR-03/NFR-08: never store plaintext
  let user;
  try {
    user = await User.create({ name, email, passwordHash });
  } catch (err) {
    if (err.code === 11000) throw new HttpError(409, 'Email is already registered'); // unique index = account ID
    throw err;
  }
  return { user: user.toSafeJSON(), token: signToken(user) };
}

async function login({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() });
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw new HttpError(401, 'Invalid email or password');
  return { user: user.toSafeJSON(), token: signToken(user) };
}

async function getProfile(userId) {
  const user = await User.findById(userId);
  if (!user) throw new HttpError(404, 'User not found');
  return user.toSafeJSON();
}

// FR-03: bumping tokenVersion makes every previously issued token invalid
async function logout(userId) {
  await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
}

// FR-04 step 1: e-mail a reset link. Always succeeds so that accounts cannot be probed.
async function forgotPassword(email) {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) return;
  const token = crypto.randomBytes(32).toString('hex');
  user.resetTokenHash = sha256(token); // only the hash is stored
  user.resetTokenExpires = new Date(Date.now() + RESET_VALID_MS);
  await user.save();
  const origin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  await sendMail({
    to: user.email,
    subject: 'SubTrack: reset your password',
    text: `Hi ${user.name},\n\nUse this link within 24 hours to choose a new password:\n${origin}/?reset=${token}\n\nIf you did not request this, ignore this e-mail.`,
  });
}

// FR-04 step 2
async function resetPassword({ token, password }) {
  const user = await User.findOne({ resetTokenHash: sha256(token), resetTokenExpires: { $gt: new Date() } });
  if (!user) throw new HttpError(400, 'Reset link is invalid or has expired');
  user.passwordHash = await bcrypt.hash(password, 10);
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  user.tokenVersion += 1; // sign out all existing sessions
  await user.save();
}

// Settings page: change display name and/or currency.
// Switching currency converts every subscription price and the budget at today's exchange rate.
async function updateProfile(userId, { name, currency }) {
  const user = await User.findById(userId);
  if (!user) throw new HttpError(404, 'User not found');
  const changes = {};
  let conversion = null;

  if (name !== undefined) changes.name = name;

  if (currency !== undefined && currency !== user.currency) {
    const { rates, asOf } = await getRates(); // fails with 503 before anything is changed
    const factor = conversionFactor(user.currency, currency, rates);
    if (!factor) throw new HttpError(400, `No exchange rate is available for ${user.currency} to ${currency}`);
    await Subscription.updateMany({ userId }, [{ $set: { cost: { $round: [{ $multiply: ['$cost', factor] }, 2] } } }], { updatePipeline: true });
    changes.currency = currency;
    changes.monthlyBudget = round2(user.monthlyBudget * factor);
    conversion = { from: user.currency, to: currency, rate: factor, asOf };
  }

  const updated = await User.findByIdAndUpdate(userId, changes, { new: true, runValidators: true });
  return { ...updated.toSafeJSON(), conversion };
}

// Settings page: change password. Other sessions are signed out; a fresh token keeps this one alive.
async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId);
  if (!user) throw new HttpError(404, 'User not found');
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new HttpError(400, 'Current password is incorrect');
  }
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  user.tokenVersion += 1;
  await user.save();
  return { token: signToken(user) };
}

module.exports = { register, login, getProfile, logout, forgotPassword, resetPassword, updateProfile, changePassword };
