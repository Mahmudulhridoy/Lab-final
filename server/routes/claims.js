const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const MIN_PROOF_LENGTH = 20;

/**
 * Helper: Public items list for Member 3's standalone workflow (NEVER returns hidden_detail).
 */
router.get('/items', async (req, res, next) => {
  try {
    const currentUserId = req.user ? req.user.id : -1;
    const [items] = await pool.query(
      `
      SELECT
        i.id,
        i.type,
        i.title,
        i.description,
        i.category,
        i.location,
        DATE_FORMAT(i.item_date, '%Y-%m-%d') AS item_date,
        i.status,
        i.posted_by,
        i.created_at,
        u.name AS poster_name,
        (SELECT COUNT(*) FROM claims c WHERE c.item_id = i.id) AS claim_count,
        (
          SELECT c.status
          FROM claims c
          WHERE c.item_id = i.id AND c.claimant_id = ?
          ORDER BY c.id DESC
          LIMIT 1
        ) AS my_claim_status
      FROM items i
      JOIN users u ON u.id = i.posted_by
      ORDER BY i.id ASC
      `,
      [currentUserId]
    );
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

/**
 * Helper: Single public item detail (NEVER returns hidden_detail).
 */
router.get('/items/:itemId', async (req, res, next) => {
  try {
    const itemId = Number(req.params.itemId);
    if (!Number.isInteger(itemId) || itemId < 1) {
      return res.status(400).json({ message: 'Invalid item ID.' });
    }

    const currentUserId = req.user ? req.user.id : -1;
    const [rows] = await pool.query(
      `
      SELECT
        i.id,
        i.type,
        i.title,
        i.description,
        i.category,
        i.location,
        DATE_FORMAT(i.item_date, '%Y-%m-%d') AS item_date,
        i.status,
        i.posted_by,
        i.created_at,
        u.name AS poster_name,
        (SELECT COUNT(*) FROM claims c WHERE c.item_id = i.id) AS claim_count,
        (
          SELECT c.status
          FROM claims c
          WHERE c.item_id = i.id AND c.claimant_id = ?
          ORDER BY c.id DESC
          LIMIT 1
        ) AS my_claim_status
      FROM items i
      JOIN users u ON u.id = i.posted_by
      WHERE i.id = ?
      LIMIT 1
      `,
      [currentUserId, itemId]
    );

    if (!rows[0]) {
      return res.status(404).json({ message: 'Item not found.' });
    }

    res.json({ item: rows[0] });
  } catch (err) {
    next(err);
  }
});

/**
 * Current user's own submitted claims.
 */
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const [claims] = await pool.query(
      `
      SELECT
        c.id,
        c.item_id,
        c.proof_text,
        c.status,
        c.created_at,
        i.title AS item_title,
        i.status AS item_status,
        i.location AS item_location
      FROM claims c
      JOIN items i ON i.id = c.item_id
      WHERE c.claimant_id = ?
      ORDER BY c.id DESC
      `,
      [req.user.id]
    );
    res.json({ claims });
  } catch (err) {
    next(err);
  }
});

/**
 * F5: Claim a Found item.
 * Rules:
 * 1. User must be logged in.
 * 2. Item must exist and be a 'found' item.
 * 3. User cannot claim their own post.
 * 4. User cannot claim a closed item (status !== 'open').
 * 5. Proof text must be at least 20 characters.
 * 6. User can have only one active ('pending') claim per item.
 */
async function handleCreateClaim(req, res, next) {
  try {
    const rawItemId = req.params.itemId || (req.body && req.body.item_id);
    const itemId = Number(rawItemId);
    if (!Number.isInteger(itemId) || itemId < 1) {
      return res.status(400).json({ message: 'Valid item_id is required.' });
    }

    const [itemRows] = await pool.query(
      'SELECT id, type, title, status, posted_by FROM items WHERE id = ? LIMIT 1',
      [itemId]
    );
    const item = itemRows[0];

    if (!item) {
      return res.status(404).json({ message: 'Item not found.' });
    }

    if (item.type !== 'found') {
      return res.status(400).json({ message: 'Only Found items can be claimed.' });
    }

    if (item.posted_by === req.user.id) {
      return res.status(403).json({ message: 'You cannot claim your own post.' });
    }

    if (item.status !== 'open') {
      return res.status(409).json({
        message: 'Cannot claim a closed item (already returned or resolved).',
      });
    }

    const rawProof =
      req.body && typeof req.body.proof_text === 'string' ? req.body.proof_text : '';
    const proofText = rawProof.trim();
    if (proofText.length < MIN_PROOF_LENGTH) {
      return res.status(400).json({
        message: `Proof text must be at least ${MIN_PROOF_LENGTH} characters (currently ${proofText.length}).`,
      });
    }

    const [existingRows] = await pool.query(
      "SELECT id FROM claims WHERE item_id = ? AND claimant_id = ? AND status = 'pending' LIMIT 1",
      [itemId, req.user.id]
    );
    if (existingRows[0]) {
      return res.status(409).json({
        message: 'You already have an active pending claim on this item.',
      });
    }

    const [result] = await pool.query(
      "INSERT INTO claims (item_id, claimant_id, proof_text, status) VALUES (?, ?, ?, 'pending')",
      [itemId, req.user.id, proofText]
    );

    const [createdRows] = await pool.query(
      `
      SELECT c.id, c.item_id, c.claimant_id, c.proof_text, c.status, c.created_at, u.name AS claimant_name
      FROM claims c
      JOIN users u ON u.id = c.claimant_id
      WHERE c.id = ?
      LIMIT 1
      `,
      [result.insertId]
    );

    return res.status(201).json({
      message: 'Claim submitted successfully.',
      claim: createdRows[0],
    });
  } catch (err) {
    return next(err);
  }
}

router.post('/', requireAuth, handleCreateClaim);
router.post('/items/:itemId', requireAuth, handleCreateClaim);

/**
 * F6: Poster views claims on their Found item together with hidden_detail.
 * Only the item's poster can view this.
 */
router.get('/item/:itemId', requireAuth, async (req, res, next) => {
  try {
    const itemId = Number(req.params.itemId);
    if (!Number.isInteger(itemId) || itemId < 1) {
      return res.status(400).json({ message: 'Invalid item ID.' });
    }

    const [itemRows] = await pool.query(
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
        u.name AS poster_name
      FROM items i
      JOIN users u ON u.id = i.posted_by
      WHERE i.id = ?
      LIMIT 1
      `,
      [itemId]
    );

    const item = itemRows[0];
    if (!item) {
      return res.status(404).json({ message: 'Item not found.' });
    }

    if (item.posted_by !== req.user.id) {
      return res.status(403).json({
        message: "Only the item's poster can review claims and view hidden details.",
      });
    }

    const [claims] = await pool.query(
      `
      SELECT
        c.id,
        c.item_id,
        c.claimant_id,
        c.proof_text,
        c.status,
        c.created_at,
        u.name AS claimant_name,
        u.email AS claimant_email
      FROM claims c
      JOIN users u ON u.id = c.claimant_id
      WHERE c.item_id = ?
      ORDER BY c.id ASC
      `,
      [itemId]
    );

    return res.json({ item, claims });
  } catch (err) {
    return next(err);
  }
});

/**
 * F6: Poster approves one claim on their Found item.
 * Atomically:
 * - Marks chosen claim as 'approved'
 * - Rejects all other 'pending' claims on the same item automatically
 * - Marks the item as 'returned'
 * Only the item's poster can approve.
 */
router.post('/:claimId/approve', requireAuth, async (req, res, next) => {
  const claimId = Number(req.params.claimId);
  if (!Number.isInteger(claimId) || claimId < 1) {
    return res.status(400).json({ message: 'Invalid claim ID.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [claimRows] = await conn.query(
      'SELECT id, item_id, claimant_id, proof_text, status FROM claims WHERE id = ? FOR UPDATE',
      [claimId]
    );
    const claim = claimRows[0];
    if (!claim) {
      await conn.rollback();
      return res.status(404).json({ message: 'Claim not found.' });
    }

    const [itemRows] = await conn.query(
      'SELECT id, type, title, status, posted_by FROM items WHERE id = ? FOR UPDATE',
      [claim.item_id]
    );
    const item = itemRows[0];
    if (!item) {
      await conn.rollback();
      return res.status(404).json({ message: 'Associated item not found.' });
    }

    if (item.posted_by !== req.user.id) {
      await conn.rollback();
      return res.status(403).json({
        message: "Only the item's poster can approve a claim.",
      });
    }

    if (item.status !== 'open') {
      await conn.rollback();
      return res.status(409).json({
        message: 'This item is already closed and cannot be approved again.',
      });
    }

    if (claim.status !== 'pending') {
      await conn.rollback();
      return res.status(409).json({
        message: `Cannot approve claim with status '${claim.status}'.`,
      });
    }

    await conn.query("UPDATE claims SET status = 'approved' WHERE id = ?", [claimId]);
    await conn.query(
      "UPDATE claims SET status = 'rejected' WHERE item_id = ? AND id <> ? AND status = 'pending'",
      [item.id, claimId]
    );
    await conn.query("UPDATE items SET status = 'returned' WHERE id = ?", [item.id]);

    await conn.commit();

    const [updatedItems] = await pool.query(
      `
      SELECT id, type, title, description, category, location,
             DATE_FORMAT(item_date, '%Y-%m-%d') AS item_date,
             hidden_detail, status, posted_by
      FROM items WHERE id = ? LIMIT 1
      `,
      [item.id]
    );

    const [updatedClaims] = await pool.query(
      `
      SELECT c.id, c.item_id, c.claimant_id, c.proof_text, c.status, c.created_at, u.name AS claimant_name
      FROM claims c
      JOIN users u ON u.id = c.claimant_id
      WHERE c.item_id = ?
      ORDER BY c.id ASC
      `,
      [item.id]
    );

    const approvedClaim = updatedClaims.find((c) => c.id === claimId);

    return res.json({
      message: 'Claim approved. Item marked as returned and all other pending claims rejected.',
      item: updatedItems[0],
      approved_claim: approvedClaim,
      claims: updatedClaims,
    });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

module.exports = router;
