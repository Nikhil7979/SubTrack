const router = require('express').Router();
const c = require('../controllers/notificationController');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);
router.get('/', c.list);
router.post('/check', c.check); // before '/:id/read' for clarity
router.put('/:id/read', c.markRead);

module.exports = router;
