const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

function isValidPastOrTodayDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  const today = new Date().toISOString().slice(0, 10);
  return dateStr <= today;
}

// GET /api/activity (F7: user's own posts and own claims with statuses)
router.get('/', async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [posts] = await pool.query(
      `
      SELECT
        i.id,
        i.type,
        i.title,
        i.description,
        i.category,
        i.location,
        DATE_FORMAT(i.item_date, '%Y-%m-%d') AS item_date,
        i.hidden_detail,
        i.status,
        i.posted_by,
        i.created_at,
        COUNT(c.id) AS total_claims,
        SUM(CASE WHEN c.status = 'pending' THEN 1 ELSE 0 END) AS pending_claims
      FROM items i
      LEFT JOIN claims c ON c.item_id = i.id
      WHERE i.posted_by = ?
      GROUP BY i.id
      ORDER BY i.created_at DESC, i.id DESC
      `,
      [userId]
    );

    const [claims] = await pool.query(
      `
      SELECT
        c.id,
        c.item_id,
        c.proof_text,
        c.status,
        c.created_at,
        i.title AS item_title,
        i.type AS item_type,
        i.category AS item_category,
        i.location AS item_location,
        DATE_FORMAT(i.item_date, '%Y-%m-%d') AS item_date,
        i.status AS item_status,
        u.name AS poster_name
      FROM claims c
      INNER JOIN items i ON i.id = c.item_id
      INNER JOIN users u ON u.id = i.posted_by
      WHERE c.claimant_id = ?
      ORDER BY c.created_at DESC, c.id DESC
      `,
      [userId]
    );

    res.json({
      posts: posts.map((post) => ({
        ...post,
        total_claims: Number(post.total_claims || 0),
        pending_claims: Number(post.pending_claims || 0),
      })),
      claims,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/activity/posts/:id (F2: user can edit only their own post)
router.patch('/posts/:id', async (req, res, next) => {
  try {
    const postId = Number(req.params.id);
    if (!Number.isInteger(postId) || postId <= 0) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }

    const [rows] = await pool.query(
      'SELECT id, type, status, posted_by FROM items WHERE id = ? LIMIT 1',
      [postId]
    );
    const existing = rows[0];
    if (!existing) {
      return res.status(404).json({ message: 'Post not found' });
    }
    if (existing.posted_by !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden: you can only edit your own posts' });
    }

    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
    const location = typeof req.body?.location === 'string' ? req.body.location.trim() : '';
    const itemDate = typeof req.body?.item_date === 'string' ? req.body.item_date.trim() : '';
    const hiddenDetail =
      typeof req.body?.hidden_detail === 'string' ? req.body.hidden_detail.trim() : null;

    if (!title || title.length > 150) {
      return res.status(400).json({ message: 'Title is required and must be under 150 characters' });
    }
    if (!description) {
      return res.status(400).json({ message: 'Description is required' });
    }
    if (!category || category.length > 80) {
      return res.status(400).json({ message: 'Category is required' });
    }
    if (!location || location.length > 150) {
      return res.status(400).json({ message: 'Location is required' });
    }
    if (!isValidPastOrTodayDate(itemDate)) {
      return res.status(400).json({ message: 'Item date must be valid and not in the future' });
    }
    if (existing.type === 'found' && !hiddenDetail) {
      return res.status(400).json({ message: 'Found posts must include a hidden verification detail' });
    }

    await pool.query(
      `
      UPDATE items
      SET title = ?, description = ?, category = ?, location = ?, item_date = ?, hidden_detail = ?
      WHERE id = ? AND posted_by = ?
      `,
      [
        title,
        description,
        category,
        location,
        itemDate,
        existing.type === 'found' ? hiddenDetail : null,
        postId,
        req.user.id,
      ]
    );

    const [updatedRows] = await pool.query(
      `
      SELECT
        id, type, title, description, category, location,
        DATE_FORMAT(item_date, '%Y-%m-%d') AS item_date,
        hidden_detail, status, posted_by, created_at
      FROM items
      WHERE id = ? LIMIT 1
      `,
      [postId]
    );

    return res.json({ post: updatedRows[0] });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/activity/posts/:id/resolve (F7: user can mark own Lost post as Resolved)
router.patch('/posts/:id/resolve', async (req, res, next) => {
  try {
    const postId = Number(req.params.id);
    if (!Number.isInteger(postId) || postId <= 0) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }

    const [rows] = await pool.query(
      'SELECT id, type, status, posted_by FROM items WHERE id = ? LIMIT 1',
      [postId]
    );
    const existing = rows[0];
    if (!existing) {
      return res.status(404).json({ message: 'Post not found' });
    }
    if (existing.posted_by !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden: you can only resolve your own posts' });
    }
    if (existing.type !== 'lost') {
      return res.status(400).json({ message: 'Only Lost posts can be marked as Resolved' });
    }
    if (existing.status !== 'open') {
      return res.status(400).json({ message: 'Only open Lost posts can be marked as Resolved' });
    }

    await pool.query(
      "UPDATE items SET status = 'resolved' WHERE id = ? AND posted_by = ?",
      [postId, req.user.id]
    );

    const [updatedRows] = await pool.query(
      `
      SELECT
        id, type, title, description, category, location,
        DATE_FORMAT(item_date, '%Y-%m-%d') AS item_date,
        hidden_detail, status, posted_by, created_at
      FROM items
      WHERE id = ? LIMIT 1
      `,
      [postId]
    );

    return res.json({ post: updatedRows[0] });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/activity/posts/:id (F2: user can delete only own post; admin can delete any)
router.delete('/posts/:id', async (req, res, next) => {
  try {
    const postId = Number(req.params.id);
    if (!Number.isInteger(postId) || postId <= 0) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }

    const [rows] = await pool.query(
      'SELECT id, posted_by FROM items WHERE id = ? LIMIT 1',
      [postId]
    );
    const existing = rows[0];
    if (!existing) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const isOwner = existing.posted_by === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Forbidden: you can only delete your own posts' });
    }

    await pool.query('DELETE FROM items WHERE id = ?', [postId]);
    return res.json({ message: 'Post deleted successfully', deletedId: postId });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
