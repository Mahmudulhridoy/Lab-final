const pool = require('../config/db');

// Hard-coded fallback user ID for the shared skeleton stub login.
// Member 1 replaces this middleware in one place with real JWT/session verification.
const DEFAULT_STUB_USER_ID = 2;

/**
 * Stub authentication middleware.
 * Reads `x-user-id` header or falls back to DEFAULT_STUB_USER_ID and attaches `req.user`.
 */
async function attachCurrentUser(req, res, next) {
  try {
    const rawId = req.header('x-user-id');
    const userId = rawId ? Number(rawId) : DEFAULT_STUB_USER_ID;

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
  DEFAULT_STUB_USER_ID,
  attachCurrentUser,
  requireAuth,
  requireRole,
};
