import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/app.js';

const NOW = new Date('2026-12-15T08:00:00Z');
const daysAgo = (n) => new Date(NOW.getTime() - n * 86400000);

function claimRow(id, status, priority, ageDays) {
  return {
    id, customer_id: 1, contact_name: 'Sam Tan', contact_email: 'sam@example.com', contact_phone: null,
    policy_number: 'POL-1', vehicle_plate: 'WXY 1234', incident_type: 'Car park collision',
    incident_date: daysAgo(ageDays + 1), location: 'KL', description: 'test claim',
    status, anyone_injured: priority === 'HIGH', car_drivable: true, damage_severity: 'MINOR',
    priority, ai_summary: null, assigned_officer_id: null,
    created_at: daysAgo(ageDays), updated_at: daysAgo(ageDays),
  };
}

// In-memory stand-in for Postgres. BEGIN/ROLLBACK really restore the state.
function makeFakeDb({ failHistoryInsert = false } = {}) {
  const state = {
    users: [
      { id: 1, username: 'sam', role: 'CUSTOMER', full_name: 'Sam Tan' },
      { id: 2, username: 'officer1', role: 'OFFICER', full_name: 'Officer Lee' },
    ],
    claims: [
      claimRow(1, 'SUBMITTED', 'LOW', 1),
      claimRow(2, 'SUBMITTED', 'HIGH', 4),
      claimRow(3, 'SUBMITTED', 'LOW', 3),
      claimRow(4, 'SUBMITTED', 'HIGH', 1),
    ],
    history: [],
  };
  let snapshot = null;

  async function query(sql, params = []) {
    const s = sql.replace(/\s+/g, ' ').trim();
    if (s === 'BEGIN') { snapshot = structuredClone(state); return { rows: [] }; }
    if (s === 'COMMIT') { snapshot = null; return { rows: [] }; }
    if (s === 'ROLLBACK') { if (snapshot) Object.assign(state, snapshot); snapshot = null; return { rows: [] }; }

    if (s.includes('FROM users WHERE username')) {
      return { rows: state.users.filter((u) => u.username === params[0]) };
    }
    if (s.includes('FOR UPDATE')) {
      return { rows: state.claims.filter((c) => c.id === params[0]).map((c) => ({ id: c.id, status: c.status, assigned_officer_id: c.assigned_officer_id })) };
    }
    if (s.startsWith('UPDATE claims SET')) {
      const claim = state.claims.find((c) => c.id === params[0]);
      claim.status = params[1];
      if (params[2] != null) claim.assigned_officer_id = params[2];
      claim.updated_at = NOW;
      return { rows: [] };
    }
    if (s.startsWith('INSERT INTO status_history')) {
      if (failHistoryInsert) throw new Error('simulated history failure');
      state.history.push({
        id: state.history.length + 1, claim_id: params[0], from_status: params[1], to_status: params[2],
        actor_id: params[3], actor_role: 'OFFICER', reason: params[4], created_at: NOW,
      });
      return { rows: [] };
    }
    if (s.includes("ORDER BY (priority = 'HIGH') DESC")) {
      const rows = state.claims
        .filter((c) => params[0] == null || c.status === params[0])
        .sort((a, b) => (b.priority === 'HIGH') - (a.priority === 'HIGH') || a.created_at - b.created_at);
      return { rows };
    }
    if (s === 'SELECT * FROM claims WHERE id = $1') {
      return { rows: state.claims.filter((c) => c.id === params[0]) };
    }
    if (s.includes('FROM claim_photos')) return { rows: [] };
    if (s.includes('claim_replies')) return { rows: [] };
    if (s.includes('status_history h')) {
      return {
        rows: state.history
          .filter((h) => h.claim_id === params[0])
          .map((h) => ({ ...h, actor_name: state.users.find((u) => u.id === h.actor_id).full_name })),
      };
    }
    throw new Error(`Fake db does not know this query: ${s}`);
  }

  return { state, query, async connect() { return { query, release() {} }; } };
}

const OFFICER = { 'x-username': 'officer1' };

async function setup(t, options) {
  const db = makeFakeDb(options);
  const app = buildApp({ db, allowUsernameHeader: true });
  t.after(() => app.close());
  const post = (url, payload, headers = OFFICER) => app.inject({ method: 'POST', url, headers, payload });
  return { db, app, post };
}

test('queue is most urgent first (HIGH, then oldest) and officer-only', async (t) => {
  const { app } = await setup(t);
  const res = await app.inject({ method: 'GET', url: '/claims?sort=urgency&status=', headers: OFFICER });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json().map((c) => Number(c.id ?? c.claimId)), [2, 4, 3, 1]);

  assert.equal((await app.inject({ method: 'GET', url: '/claims' })).statusCode, 401);
  const asCustomer = await app.inject({ method: 'GET', url: '/claims', headers: { 'x-username': 'sam' } });
  assert.equal(asCustomer.statusCode, 403);
});

test('assign moves SUBMITTED to IN_REVIEW and writes a history row', async (t) => {
  const { db, post } = await setup(t);
  const res = await post('/claims/1/assign');
  assert.equal(res.statusCode, 200);
  assert.equal(db.state.claims[0].status, 'IN_REVIEW');
  assert.equal(db.state.claims[0].assigned_officer_id, 2);
  assert.equal(db.state.history.length, 1);
  assert.equal(db.state.history[0].from_status, 'SUBMITTED');
  assert.equal(db.state.history[0].to_status, 'IN_REVIEW');
  assert.equal((await post('/claims/1/assign')).statusCode, 409); // cannot assign twice
});

test('impossible jump SUBMITTED -> APPROVED is 409 and writes nothing', async (t) => {
  const { db, post } = await setup(t);
  const res = await post('/claims/1/transition', { to: 'APPROVED', reason: 'looks fine' });
  assert.equal(res.statusCode, 409);
  assert.equal(db.state.claims[0].status, 'SUBMITTED');
  assert.equal(db.state.history.length, 0);
});

test('request info flow: every change is in history, officer cannot skip the customer reply', async (t) => {
  const { db, app, post } = await setup(t);
  await post('/claims/1/assign');
  const info = await post('/claims/1/transition', { to: 'INFO_REQUESTED', reason: 'Send a photo of the damage' });
  assert.equal(info.statusCode, 200);
  assert.equal(db.state.claims[0].status, 'INFO_REQUESTED');

  assert.equal((await post('/claims/1/transition', { to: 'APPROVED', reason: 'ok' })).statusCode, 409);
  // IN_REVIEW isn't a status an officer can pick (assign or the customer's reply sets it).
  assert.equal((await post('/claims/1/transition', { to: 'IN_REVIEW', reason: 'ok' })).statusCode, 400);

  assert.equal(db.state.history.length, 2);
  assert.equal(db.state.history[1].reason, 'Send a photo of the damage');

  const detail = await app.inject({ method: 'GET', url: '/claims/1', headers: OFFICER });
  assert.equal(detail.statusCode, 200);
  assert.equal(detail.json().history.length, 2);
});

test('APPROVED is terminal', async (t) => {
  const { db, post } = await setup(t);
  await post('/claims/2/assign');
  assert.equal((await post('/claims/2/transition', { to: 'APPROVED', reason: 'Covered by policy' })).statusCode, 200);
  assert.equal((await post('/claims/2/transition', { to: 'REJECTED', reason: 'changed my mind' })).statusCode, 409);
  assert.equal((await post('/claims/2/transition', { to: 'INFO_REQUESTED', reason: 'more' })).statusCode, 409);
  assert.equal((await post('/claims/2/assign')).statusCode, 409);
  assert.equal(db.state.claims[1].status, 'APPROVED');
  assert.equal(db.state.history.length, 2);
});

test('REJECTED needs a reason; blank or missing reason is 400 and changes nothing', async (t) => {
  const { db, post } = await setup(t);
  await post('/claims/3/assign');
  assert.equal((await post('/claims/3/transition', { to: 'REJECTED', reason: '   ' })).statusCode, 400);
  assert.equal((await post('/claims/3/transition', { to: 'REJECTED' })).statusCode, 400);
  assert.equal(db.state.claims[2].status, 'IN_REVIEW');
  assert.equal(db.state.history.length, 1);
  assert.equal((await post('/claims/3/transition', { to: 'REJECTED', reason: 'Not covered' })).statusCode, 200);
  assert.equal(db.state.claims[2].status, 'REJECTED');
});

test('unknown claim is 404 and unknown status is 400', async (t) => {
  const { post } = await setup(t);
  assert.equal((await post('/claims/999/assign')).statusCode, 404);
  assert.equal((await post('/claims/1/transition', { to: 'FLYING', reason: 'x' })).statusCode, 400);
});

test('status change and history succeed or fail together (rollback)', async (t) => {
  const { db, post } = await setup(t, { failHistoryInsert: true });
  const res = await post('/claims/1/assign');
  assert.equal(res.statusCode, 500);
  assert.equal(db.state.claims[0].status, 'SUBMITTED');
  assert.equal(db.state.claims[0].assigned_officer_id, null);
  assert.equal(db.state.history.length, 0);
});
test('an officer can never withdraw a claim (only the customer can)', async (t) => {
  const { db, post } = await setup(t);
  await post('/claims/1/assign');
  const res = await post('/claims/1/transition', { to: 'WITHDRAWN', reason: 'no' });
  assert.equal(res.statusCode, 400);
  assert.equal(db.state.claims[0].status, 'IN_REVIEW');
});

test('only the assigned officer can decide a claim', async (t) => {
  const { db, app, post } = await setup(t);
  db.state.users.push({ id: 3, username: 'officer2', role: 'OFFICER', full_name: 'Officer Wong' });
  await post('/claims/1/assign'); // officer1 takes it on
  const res = await app.inject({
    method: 'POST',
    url: '/claims/1/transition',
    headers: { 'x-username': 'officer2' },
    payload: { to: 'APPROVED', reason: 'looks fine' },
  });
  assert.equal(res.statusCode, 403);
  assert.equal(db.state.claims[0].status, 'IN_REVIEW');
  assert.equal(db.state.history.length, 1);
});
