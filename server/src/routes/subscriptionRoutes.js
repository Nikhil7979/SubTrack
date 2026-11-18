const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/subscriptionController');
const { validate } = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { CYCLES, STATUSES } = require('../models/Subscription');

const rules = (optional) => {
  const o = (chain) => (optional ? chain.optional() : chain);
  return [
    o(body('name').trim().notEmpty()).withMessage('Name is required'),
    o(body('cost').isFloat({ min: 0 })).withMessage('Cost must be a number >= 0'),
    o(body('nextRenewalDate').isISO8601()).withMessage('Renewal date must be a valid date'),
    body('billingCycle').optional().isIn(CYCLES).withMessage(`Cycle must be one of ${CYCLES.join(', ')}`),
    body('status').optional().isIn(STATUSES).withMessage(`Status must be one of ${STATUSES.join(', ')}`),
    body('reminderLeadDays').optional().isInt({ min: 0, max: 60 }),
  ];
};

router.use(requireAuth);
router.get('/summary', c.summary); // must be before '/:id'
router.get('/analytics', c.analytics);
router.get('/', c.list);
router.post('/', rules(false), validate, c.create);
router.get('/:id', c.getOne);
router.put('/:id', rules(true), validate, c.update);
router.delete('/:id', c.remove);

module.exports = router;
