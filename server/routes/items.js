const express = require('express');

const router = express.Router();

// Member 2 (F3 & F4): Browse, search, post, edit, delete items endpoints go here.
router.get('/', (req, res) => {
  res.status(501).json({ message: 'F4 Browse items not yet implemented (Member 2)' });
});

module.exports = router;
