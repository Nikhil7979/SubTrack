const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/authController');
const { validate } = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { CURRENCIES } = require('../utils/money');

const passwordRule = body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters');

router.post(
  '/register',
  [body('name').trim().notEmpty().withMessage('Name is required'), body('email').trim().isEmail().withMessage('A valid email is required'), passwordRule],
  validate,
  c.register
);
router.post('/login', [body('email').trim().isEmail(), body('password').notEmpty()], validate, c.login);
router.get('/me', requireAuth, c.me);
router.put('/me', requireAuth, [
    body('name').optional().trim().notEmpty().withMessage('Name is required').isLength({ max: 80 }),
    body('currency').optional().isIn(CURRENCIES).withMessage('Unknown currency code'),
  ], validate, c.updateProfile);
router.post(
  '/change-password',
  requireAuth,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
  ],
  validate,
  c.changePassword
);
router.post('/logout', requireAuth, c.logout);
router.post('/forgot-password', [body('email').trim().isEmail()], validate, c.forgotPassword);
router.post('/reset-password', [body('token').notEmpty(), passwordRule], validate, c.resetPassword);

module.exports = router;
