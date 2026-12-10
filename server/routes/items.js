const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const {
  ITEM_CATEGORIES,
  validateCreateItemPayload,
} = require('../validators/itemValidator');

const router = express.Router();
const PAGE_SIZE = 6;

function formatPublicItem(row, currentUserId) {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    description: row.description,
    category: row.category,
    location: row.location,
    item_date: row.item_date,
    status: row.status,
    posted_by: row.posted_by,
    poster_name: row.poster_name,
    created_at: row.created_at,
    claim_count: row.claim_count !== undefined ? Number(row.claim_count) : 0,
    my_claim_status: row.my_claim_status || null,
    is_owner: Boolean(currentUserId && currentUserId === row.posted_by),
  };
}

/**
 * F4: Public feed — open items only, newest first, keyword search + type & category filters,
 * 6 items per page. NEVER selects or returns hidden_detail.
 */
router.get('/', async (req, res, next) => {
  try {
    const keyword =
      typeof req.query.q === 'string'
        ? req.query.q.trim()
        : typeof req.query.search === 'string'
          ? req.query.search.trim()
          : '';
    const typeFilter =
      typeof req.query.type === 'string' ? req.query.type.trim().toLowerCase() : '';
    const categoryFilter =
      typeof req.query.category === 'string' ? req.query.category.trim() : '';

    const rawPage = Number.parseInt(String(req.query.page || '1'), 10);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

    const conditions = ["i.status = 'open'"];
    const params = [];

    if (typeFilter === 'lost' || typeFilter === 'found') {
      conditions.push('i.type = ?');
      params.push(typeFilter);
    }

    if (categoryFilter && categoryFilter.toLowerCase() !== 'all') {
      conditions.push('i.category = ?');
      params.push(categoryFilter);
    }

    if (keyword) {
      // Search public fields only — never search hidden_detail
      conditions.push(
        '(i.title LIKE ? OR i.description LIKE ? OR i.location LIKE ? OR i.category LIKE ?)'
      );
      const pattern = `%${keyword}%`;
      params.push(pattern, pattern, pattern, pattern);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM items i ${whereClause}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);
    const offset = (currentPage - 1) * PAGE_SIZE;

    const currentUserId = req.user ? req.user.id : -1;

    // Never select hidden_detail in the public list query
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
      INNER JOIN users u ON u.id = i.posted_by
      ${whereClause}
      ORDER BY i.created_at DESC, i.id DESC
      LIMIT ? OFFSET ?
      `,
      [currentUserId, ...params, PAGE_SIZE, offset]
    );

    return res.json({
      items: rows.map((row) => formatPublicItem(row, req.user?.id || null)),
      pagination: {
        page: currentPage,
        limit: PAGE_SIZE,
        total,
        totalPages,
      },
      categories: ITEM_CATEGORIES,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * F4: Item detail — hidden_detail MUST NOT appear in detail response for other users.
 * Only included when req.user.id === row.posted_by.
 */
router.get('/:id', async (req, res, next) => {
  try {
    const itemId = Number.parseInt(req.params.id, 10);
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
        i.hidden_detail,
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
      INNER JOIN users u ON u.id = i.posted_by
      WHERE i.id = ?
      LIMIT 1
      `,
      [currentUserId, itemId]
    );

    const row = rows[0];
    if (!row) {
      return res.status(404).json({ message: 'Item not found.' });
    }

    const item = formatPublicItem(row, req.user?.id || null);
    if (item.is_owner && row.hidden_detail) {
      item.hidden_detail = row.hidden_detail;
    }

    return res.json({ item });
  } catch (err) {
    return next(err);
  }
});

/**
 * F3: Post a Lost or Found item.
 * Validates date not in future and requires hidden_detail for Found items.
 */
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { valid, errors, data } = validateCreateItemPayload(req.body);
    if (!valid) {
      const firstMessage = Object.values(errors)[0] || 'Validation failed.';
      return res.status(400).json({ message: firstMessage, errors });
    }

    const [result] = await pool.query(
      `INSERT INTO items
         (type, title, description, category, location, item_date, hidden_detail, status, posted_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?)`,
      [
        data.type,
        data.title,
        data.description,
        data.category,
        data.location,
        data.item_date,
        data.hidden_detail,
        req.user.id,
      ]
    );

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
        i.hidden_detail,
        i.status,
        i.posted_by,
        i.created_at,
        u.name AS poster_name
      FROM items i
      INNER JOIN users u ON u.id = i.posted_by
      WHERE i.id = ?
      LIMIT 1
      `,
      [result.insertId]
    );

    const created = formatPublicItem(rows[0], req.user.id);
    if (rows[0].hidden_detail) {
      created.hidden_detail = rows[0].hidden_detail;
    }

    return res.status(201).json({
      message: 'Item posted successfully.',
      item: created,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
