const notifications = require('../services/notificationService');
const User = require('../models/User');

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);

exports.list = wrap(async (req, res) => res.json(await notifications.list(req.userId)));
exports.markRead = wrap(async (req, res) => res.json(await notifications.markRead(req.userId, req.params.id)));
// Manual trigger of the reminder/budget checks for the logged-in user (also used for demos and tests)
exports.check = wrap(async (req, res) => {
  const user = await User.findById(req.userId);
  const created = await notifications.runChecksForUser(user);
  res.json({ created: created.length, notifications: created });
});
