const subs = require('../services/subscriptionService');

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);

exports.create = wrap(async (req, res) => res.status(201).json(await subs.create(req.userId, req.body)));
exports.list = wrap(async (req, res) => res.json(await subs.list(req.userId, req.query)));
exports.summary = wrap(async (req, res) => res.json(await subs.summary(req.userId)));
exports.analytics = wrap(async (req, res) => res.json(await subs.analytics(req.userId)));
exports.getOne = wrap(async (req, res) => res.json(await subs.getOne(req.userId, req.params.id)));
exports.update = wrap(async (req, res) => res.json(await subs.update(req.userId, req.params.id, req.body)));
exports.remove = wrap(async (req, res) => {
  await subs.remove(req.userId, req.params.id);
  res.status(204).end();
});
