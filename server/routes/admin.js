const express = require('express');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

// Member 1 (F2): Admin statistics and post moderation endpoints go here.
router.get('/stats', requireRole('admin'), (req, res) => {
  res.status(501).json({ message: 'F2 Admin statistics not yet implemented (Member 1)' });
});

module.exports = router;
