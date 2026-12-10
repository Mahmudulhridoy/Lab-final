const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Shared skeleton endpoints for the stub login switcher.
// Member 1 will add real POST /register, POST /login, POST /logout here.

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.get('/stub-users', async (req, res, next) => {
  try {
    const [users] = await pool.query(
      'SELECT id, name, email, role FROM users ORDER BY id ASC'
    );
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
