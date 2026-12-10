const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const express = require('express');
const pool = require('../config/db');
const { attachCurrentUser } = require('../middleware/auth');
const claimsRoutes = require('../routes/claims');

function createTestServer() {
  const app = express();
  app.use(express.json());
  app.use(attachCurrentUser);
  app.use('/api/claims', claimsRoutes);

  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function api(baseUrl, urlPath, { method = 'GET', userId = 2, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (userId !== undefined) {
    headers['x-user-id'] = String(userId);
  }
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('Member 3 (F5 & F6) against seeded MySQL database', async (t) => {
  const { server, baseUrl } = await createTestServer();
  t.after(async () => {
    server.close();
    await pool.end();
  });

  await t.test('Public /api/claims/items NEVER exposes hidden_detail', async () => {
    const { status, data } = await api(baseUrl, '/api/claims/items', { userId: 3 });
    assert.equal(status, 200);
    assert.ok(data.items.length >= 6);
    for (const item of data.items) {
      assert.equal('hidden_detail' in item, false);
    }
  });

  await t.test('F5: Unauthenticated user (x-user-id: -1) cannot claim', async () => {
    const { status } = await api(baseUrl, '/api/claims', {
      method: 'POST',
      userId: -1,
      body: { item_id: 1, proof_text: 'Metro pass ending in 4821 inside the wallet.' },
    });
    assert.equal(status, 401);
  });

  await t.test('F5: Proof text under 20 characters is rejected', async () => {
    const { status, data } = await api(baseUrl, '/api/claims', {
      method: 'POST',
      userId: 4, // Tanvir claiming Item 1 (posted by Mahmudul id 2)
      body: { item_id: 1, proof_text: 'Too short' },
    });
    assert.equal(status, 400);
    assert.match(data.message, /20 characters/i);
  });

  await t.test('F5: User cannot claim their own post', async () => {
    const { status, data } = await api(baseUrl, '/api/claims', {
      method: 'POST',
      userId: 2, // Mahmudul owns Item 1
      body: { item_id: 1, proof_text: 'Trying to claim my own black leather wallet post.' },
    });
    assert.equal(status, 403);
    assert.match(data.message, /own post/i);
  });

  await t.test('F5: User cannot claim a closed (returned) item', async () => {
    const { status, data } = await api(baseUrl, '/api/claims', {
      method: 'POST',
      userId: 3, // Item 5 is already returned
      body: { item_id: 5, proof_text: 'Navy backpack with silver Casio calculator inside.' },
    });
    assert.equal(status, 409);
    assert.match(data.message, /closed/i);
  });

  await t.test('F5: User cannot claim a Lost item', async () => {
    const { status, data } = await api(baseUrl, '/api/claims', {
      method: 'POST',
      userId: 2, // Item 2 is type='lost'
      body: { item_id: 2, proof_text: 'Software engineering textbook with sticky notes.' },
    });
    assert.equal(status, 400);
    assert.match(data.message, /Found items/i);
  });

  await t.test('F5: Valid claim succeeds and duplicate active claim is rejected', async () => {
    // Item 1 (posted by 2) currently has 1 pending claim from user 3 (Ayesha).
    // User 4 (Tanvir) submits a second pending claim on Item 1:
    const first = await api(baseUrl, '/api/claims', {
      method: 'POST',
      userId: 4,
      body: {
        item_id: 1,
        proof_text: 'My black leather wallet has a student metro pass inside.',
      },
    });
    assert.equal(first.status, 201);
    assert.equal(first.data.claim.status, 'pending');

    // Tanvir tries submitting a duplicate active claim on Item 1:
    const dup = await api(baseUrl, '/api/claims', {
      method: 'POST',
      userId: 4,
      body: {
        item_id: 1,
        proof_text: 'Submitting another duplicate claim on the same wallet.',
      },
    });
    assert.equal(dup.status, 409);
    assert.match(dup.data.message, /active pending claim/i);
  });

  await t.test('F6: Non-poster cannot view claims + hidden_detail or approve', async () => {
    const viewRes = await api(baseUrl, '/api/claims/item/1', { userId: 3 });
    assert.equal(viewRes.status, 403);

    const approveRes = await api(baseUrl, '/api/claims/1/approve', {
      method: 'POST',
      userId: 3,
    });
    assert.equal(approveRes.status, 403);
  });

  await t.test('F6: Poster views claims + hidden_detail and approves one -> item Returned & others Rejected', async () => {
    // Mahmudul (id 2) reviews Item 1 (now has Ayesha's claim id 1 + Tanvir's new pending claim)
    const viewRes = await api(baseUrl, '/api/claims/item/1', { userId: 2 });
    assert.equal(viewRes.status, 200);
    assert.ok(viewRes.data.item.hidden_detail.includes('4821'));
    assert.equal(viewRes.data.claims.length, 2);

    // Approve claim 1 (Ayesha's)
    const approveRes = await api(baseUrl, '/api/claims/1/approve', {
      method: 'POST',
      userId: 2,
    });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.data.item.status, 'returned');

    const approved = approveRes.data.claims.find((c) => c.id === 1);
    const others = approveRes.data.claims.filter((c) => c.id !== 1);
    assert.equal(approved.status, 'approved');
    assert.ok(others.length >= 1);
    for (const c of others) {
      assert.equal(c.status, 'rejected');
    }
  });
});
