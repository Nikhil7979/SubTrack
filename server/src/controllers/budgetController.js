const budget = require('../services/budgetService');

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);

exports.get = wrap(async (req, res) => res.json(await budget.getStatus(req.userId)));
exports.set = wrap(async (req, res) => res.json(await budget.setBudget(req.userId, Number(req.body.monthlyBudget))));
