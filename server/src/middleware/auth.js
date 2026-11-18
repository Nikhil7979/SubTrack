const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protects routes: expects "Authorization: Bearer <token>".
// The token must also match the user's current tokenVersion, so a logged-out token stops working (FR-03).
async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).select('tokenVersion');
    if (!user || (user.tokenVersion || 0) !== (payload.v || 0)) {
      return res.status(401).json({ error: 'Session is no longer valid' });
    }
    req.userId = payload.sub;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

module.exports = { requireAuth };
