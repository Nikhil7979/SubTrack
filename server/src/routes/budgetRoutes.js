const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/budgetController');
const { validate } = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);
router.get('/', c.get);
router.put('/', [body('monthlyBudget').isFloat({ min: 0 }).withMessage('Budget must be a number >= 0')], validate, c.set);

module.exports = router;
