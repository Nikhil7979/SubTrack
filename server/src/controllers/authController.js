const auth = require('../services/authService');

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);

exports.register = wrap(async (req, res) => res.status(201).json(await auth.register(req.body)));
exports.login = wrap(async (req, res) => res.json(await auth.login(req.body)));
exports.me = wrap(async (req, res) => res.json(await auth.getProfile(req.userId)));
exports.logout = wrap(async (req, res) => {
  await auth.logout(req.userId);
  res.status(204).end();
});
exports.forgotPassword = wrap(async (req, res) => {
  await auth.forgotPassword(req.body.email);
  res.json({ message: 'If that e-mail is registered, a reset link has been sent.' });
});
exports.resetPassword = wrap(async (req, res) => {
  await auth.resetPassword(req.body);
  res.json({ message: 'Password updated. Please log in.' });
});
exports.updateProfile = wrap(async (req, res) => res.json(await auth.updateProfile(req.userId, req.body)));
exports.changePassword = wrap(async (req, res) => res.json(await auth.changePassword(req.userId, req.body)));
