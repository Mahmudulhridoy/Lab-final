const express = require('express');
const pool = require('../config/db');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

// F2: Only admin can open admin statistics or delete any post
router.use(requireRole('admin'));

// GET /api/admin/stats
router.get('/stats', async (req, res, next) => {
  try {
    const [[userStats]] = await pool.query(`
      SELECT
        COUNT(*) AS totalUsers,
        SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) AS totalAdmins,
        SUM(CASE WHEN role = 'user' THEN 1 ELSE 0 END) AS standardUsers
      FROM users
    `);

    const [[itemStats]] = await pool.query(`
      SELECT
        COUNT(*) AS totalItems,
        SUM(CASE WHEN type = 'lost' THEN 1 ELSE 0 END) AS lostItems,
        SUM(CASE WHEN type = 'found' THEN 1 ELSE 0 END) AS foundItems,
        SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS openItems,
        SUM(CASE WHEN status = 'returned' THEN 1 ELSE 0 END) AS returnedItems,
        SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) AS resolvedItems
      FROM items
    `);

    const [[claimStats]] = await pool.query(`
      SELECT
        COUNT(*) AS totalClaims,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pendingClaims,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approvedClaims,
        SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejectedClaims
      FROM claims
    `);

    const [categories] = await pool.query(`
      SELECT category, COUNT(*) AS count
      FROM items
      GROUP BY category
      ORDER BY count DESC, category ASC
    `);

    res.json({
      users: {
        total: Number(userStats.totalUsers || 0),
        admins: Number(userStats.totalAdmins || 0),
        standard: Number(userStats.standardUsers || 0),
      },
      items: {
        total: Number(itemStats.totalItems || 0),
        lost: Number(itemStats.lostItems || 0),
        found: Number(itemStats.foundItems || 0),
        open: Number(itemStats.openItems || 0),
        returned: Number(itemStats.returnedItems || 0),
        resolved: Number(itemStats.resolvedItems || 0),
      },
      claims: {
        total: Number(claimStats.totalClaims || 0),
        pending: Number(claimStats.pendingClaims || 0),
        approved: Number(claimStats.approvedClaims || 0),
        rejected: Number(claimStats.rejectedClaims || 0),
      },
      categories: categories.map((row) => ({
        category: row.category,
        count: Number(row.count),
      })),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/posts
router.get('/posts', async (req, res, next) => {
  try {
    const [posts] = await pool.query(`
      SELECT
        i.id,
        i.type,
        i.title,
        i.category,
        i.location,
        DATE_FORMAT(i.item_date, '%Y-%m-%d') AS item_date,
        i.status,
        i.posted_by,
        i.created_at,
        u.name AS poster_name,
        u.email AS poster_email,
        COUNT(c.id) AS claim_count
      FROM items i
      INNER JOIN users u ON u.id = i.posted_by
      LEFT JOIN claims c ON c.item_id = i.id
      GROUP BY i.id, u.name, u.email
      ORDER BY i.created_at DESC, i.id DESC
    `);

    res.json({ posts });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/posts/:id
router.delete('/posts/:id', async (req, res, next) => {
  try {
    const postId = Number(req.params.id);
    if (!Number.isInteger(postId) || postId <= 0) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }

    const [result] = await pool.query('DELETE FROM items WHERE id = ?', [postId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Post not found' });
    }

    return res.json({ message: 'Post deleted successfully', deletedId: postId });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
