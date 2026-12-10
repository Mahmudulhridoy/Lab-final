const jwt = require('jsonwebtoken');
const pool = require('../config/db');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'diu_se331_team7_dev_secret_change_in_prod';
}

function signAuthToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

/**
 * Verifies the Bearer JWT (if provided) and attaches fresh user info to `req.user`.
 */
async function attachCurrentUser(req, res, next) {
  try {
    const authHeader = req.header('authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      req.user = null;
      return next();
    }

    let payload;
    try {
      payload = jwt.verify(token, getJwtSecret());
    } catch {
      req.user = null;
      return next();
    }

    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      req.user = null;
      return next();
    }

    const [rows] = await pool.query(
      'SELECT id, name, email, role FROM users WHERE id = ? LIMIT 1',
      [userId]
    );

    req.user = rows[0] || null;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Ensures `req.user` is present before accessing protected endpoints.
 */
function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  return next();
}

/**
 * Ensures the authenticated user holds one of the allowed roles.
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: insufficient permissions' });
    }
    return next();
  };
}

module.exports = {
  signAuthToken,
  attachCurrentUser,
  requireAuth,
  requireRole,
};
