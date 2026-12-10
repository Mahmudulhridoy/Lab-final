const express = require('express');

const router = express.Router();

// Extra (F7): My activity (own posts, own claims, mark Lost post as Resolved) goes here.
router.get('/', (req, res) => {
  res.status(501).json({ message: 'F7 My activity not yet implemented (Extra)' });
});

module.exports = router;
