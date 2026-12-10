const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');

const pool = require('../config/db');
const {
  getLocalTodayString,
  validateCreateItemPayload,
} = require('../validators/itemValidator');

function addDays(dateStr, delta) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

test('F3 validator: accepts valid Lost item without hidden_detail', () => {
  const today = getLocalTodayString();
  const result = validateCreateItemPayload({
    type: 'Lost',
    title: 'Software Engineering Book',
    description: 'Left in library 2nd floor',
    category: 'Books & Notes',
    location: 'Central Library',
    item_date: today,
  });
  assert.equal(result.valid, true);
  assert.equal(result.data.type, 'lost');
  assert.equal(result.data.hidden_detail, null);
});

test('F3 validator: rejects Found item without hidden_detail', () => {
  const today = getLocalTodayString();
  const result = validateCreateItemPayload({
    type: 'found',
    title: 'Navy Backpack',
    description: 'Found near cafeteria',
    category: 'Bags & Wallets',
    location: 'Food Court',
    item_date: today,
    hidden_detail: '   ',
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.hidden_detail);
});

test('F3 validator: accepts Found item with hidden_detail', () => {
  const today = getLocalTodayString();
  const result = validateCreateItemPayload({
    type: 'found',
    title: 'Navy Backpack',
    description: 'Found near cafeteria',
    category: 'Bags & Wallets',
    location: 'Food Court',
    item_date: today,
    hidden_detail: 'Casio calculator inside front pocket',
  });
  assert.equal(result.valid, true);
  assert.equal(result.data.type, 'found');
  assert.equal(result.data.hidden_detail, 'Casio calculator inside front pocket');
});

test('F3 validator: rejects future item_date and invalid calendar dates', () => {
  const tomorrow = addDays(getLocalTodayString(), 1);
  const futureRes = validateCreateItemPayload({
    type: 'lost',
    title: 'Hostel Keys',
    description: 'Blue lanyard',
    category: 'Keys',
    location: 'AB-4',
    item_date: tomorrow,
  });
  assert.equal(futureRes.valid, false);
  assert.equal(futureRes.errors.item_date, 'Date cannot be in the future.');

  const invalidDateRes = validateCreateItemPayload({
    type: 'lost',
    title: 'Hostel Keys',
    description: 'Blue lanyard',
    category: 'Keys',
    location: 'AB-4',
    item_date: '2026-02-30',
  });
  assert.equal(invalidDateRes.valid, false);
  assert.ok(invalidDateRes.errors.item_date);
});

test('F3 & F4 routes: pagination (6/page), open-only feed, and hidden_detail privacy', async (t) => {
  const originalQuery = pool.query;
  const capturedQueries = [];

  const sampleRow = {
    id: 1,
    type: 'found',
    title: 'Black Leather Wallet',
    description: 'Found near elevator',
    category: 'Bags & Wallets',
    location: 'Knowledge Tower',
    item_date: '2026-12-08',
    hidden_detail: 'Metro pass ending 4821',
    status: 'open',
    posted_by: 2,
    poster_name: 'Mahmudul Hridoy',
    created_at: '2026-12-08T10:00:00.000Z',
    claim_count: 1,
    my_claim_status: null,
  };

  pool.query = async (sql, params = []) => {
    capturedQueries.push({ sql, params });

    if (sql.includes('SELECT COUNT(*) AS total')) {
      return [[{ total: 9 }]];
    }

    if (sql.includes('FROM items i') && sql.includes('LIMIT ? OFFSET ?')) {
      return [[{ ...sampleRow }]];
    }

    if (sql.includes('FROM items i') && sql.includes('WHERE i.id = ?')) {
      return [[{ ...sampleRow }]];
    }

    if (sql.startsWith('INSERT INTO items')) {
      return [{ insertId: 42 }];
    }

    return [[]];
  };

  const itemsRoutes = require('../routes/items');
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    const hdr = req.header('x-user-id');
    if (hdr && hdr !== 'guest') {
      req.user = { id: Number(hdr), name: 'Test User', role: 'user' };
    } else {
      req.user = null;
    }
    next();
  });
  app.use('/api/items', itemsRoutes);

  const server = await new Promise((resolve) => {
    const s = http.createServer(app);
    s.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  t.after(() => {
    pool.query = originalQuery;
    server.close();
  });

  await t.test('GET /api/items enforces open status, newest-first, 6/page, and omits hidden_detail', async () => {
    capturedQueries.length = 0;
    const res = await fetch(`${baseUrl}/api/items?page=2&type=found&category=Bags+%26+Wallets&q=wallet`);
    const data = await res.json();

    assert.equal(res.status, 200);
    assert.equal(data.pagination.limit, 6);
    assert.equal(data.pagination.page, 2);
    assert.equal(data.pagination.total, 9);
    assert.equal(data.pagination.totalPages, 2);
    assert.equal('hidden_detail' in data.items[0], false);

    const listQuery = capturedQueries.find((q) => q.sql.includes('LIMIT ? OFFSET ?'));
    assert.ok(listQuery.sql.includes("i.status = 'open'"));
    assert.ok(listQuery.sql.includes('ORDER BY i.created_at DESC, i.id DESC'));
    assert.equal(listQuery.sql.includes('hidden_detail'), false);
    assert.deepEqual(listQuery.params.slice(-2), [6, 6]);
  });

  await t.test('GET /api/items/:id omits hidden_detail for other users and guests, shows for poster', async () => {
    const guestRes = await fetch(`${baseUrl}/api/items/1`, {
      headers: { 'x-user-id': 'guest' },
    });
    const guestData = await guestRes.json();
    assert.equal(guestRes.status, 200);
    assert.equal('hidden_detail' in guestData.item, false);

    const otherRes = await fetch(`${baseUrl}/api/items/1`, {
      headers: { 'x-user-id': '3' },
    });
    const otherData = await otherRes.json();
    assert.equal(otherRes.status, 200);
    assert.equal('hidden_detail' in otherData.item, false);

    const ownerRes = await fetch(`${baseUrl}/api/items/1`, {
      headers: { 'x-user-id': '2' },
    });
    const ownerData = await ownerRes.json();
    assert.equal(ownerRes.status, 200);
    assert.equal(ownerData.item.hidden_detail, 'Metro pass ending 4821');
  });

  await t.test('POST /api/items requires auth and validates Found hidden_detail & future date', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': 'guest' },
      body: JSON.stringify({}),
    });
    assert.equal(unauthRes.status, 401);

    const missingHiddenRes = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': '2' },
      body: JSON.stringify({
        type: 'found',
        title: 'Water Bottle',
        description: 'Steel bottle',
        category: 'Accessories',
        location: 'Sports Complex',
        item_date: getLocalTodayString(),
      }),
    });
    assert.equal(missingHiddenRes.status, 400);

    const validRes = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': '2' },
      body: JSON.stringify({
        type: 'found',
        title: 'Water Bottle',
        description: 'Steel bottle',
        category: 'Accessories',
        location: 'Sports Complex',
        item_date: getLocalTodayString(),
        hidden_detail: 'Sticker under the cap',
      }),
    });
    assert.equal(validRes.status, 201);
  });
});
