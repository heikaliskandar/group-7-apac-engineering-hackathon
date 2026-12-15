import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/app.js';

// A tiny fake database, so these tests run without Postgres (also in CI).
const USERS = {
  sam: { id: 1, username: 'sam', role: 'CUSTOMER', full_name: 'Sam Tan', email: 'sam@example.com', phone: '+60 12-345 6789', policy_number: 'POL-1', vehicle_plate: 'WXY 1234' },
  officer1: { id: 2, username: 'officer1', role: 'OFFICER', full_name: 'Officer Lee', email: 'officer1@example.com' },
};

function fakeDb({ claim } = {}) {
  const query = async (sql, params = []) => {
    if (sql.includes('FROM users')) return { rows: USERS[params[0]] ? [USERS[params[0]]] : [] };
    if (sql.includes('FROM claims') && claim) return { rows: [claim] };
    return { rows: [] };
  };
  return { query, connect: async () => ({ query, release() {} }) };
}

const validClaim = {
  incidentType: 'Car park collision',
  incidentDate: '2026-12-01T10:00:00Z',
  location: 'Mid Valley car park',
  description: 'Another car reversed into my bumper.',
  anyoneInjured: false,
  carDrivable: true,
  damageSeverity: 'MINOR',
};

const asSam = { 'x-username': 'sam' };

test('requests without a user are rejected with 401', async () => {
  const res = await buildApp({ allowUsernameHeader: true, db: fakeDb() }).inject({ method: 'GET', url: '/me' });
  assert.equal(res.statusCode, 401);
});

test('an unknown user is rejected with 401', async () => {
  const res = await buildApp({ allowUsernameHeader: true, db: fakeDb() }).inject({ method: 'GET', url: '/me', headers: { 'x-username': 'nobody' } });
  assert.equal(res.statusCode, 401);
});

test('an officer cannot use customer endpoints (403)', async () => {
  const res = await buildApp({ allowUsernameHeader: true, db: fakeDb() }).inject({ method: 'GET', url: '/me/claims', headers: { 'x-username': 'officer1' } });
  assert.equal(res.statusCode, 403);
});

test('GET /me returns the personal details used to pre-fill the form', async () => {
  const res = await buildApp({ allowUsernameHeader: true, db: fakeDb() }).inject({ method: 'GET', url: '/me', headers: asSam });
  assert.equal(res.statusCode, 200);
  const me = res.json();
  assert.equal(me.fullName, 'Sam Tan');
  assert.equal(me.policyNumber, 'POL-1');
  assert.equal(me.vehiclePlate, 'WXY 1234');
});

test('submitting a claim without the priority answers returns 400', async () => {
  const { anyoneInjured, ...missingAnswer } = validClaim;
  const res = await buildApp({ allowUsernameHeader: true, db: fakeDb() }).inject({ method: 'POST', url: '/claims', headers: asSam, payload: missingAnswer });
  assert.equal(res.statusCode, 400);
});

test('an unknown damage level returns 400', async () => {
  const res = await buildApp({ allowUsernameHeader: true, db: fakeDb() }).inject({
    method: 'POST', url: '/claims', headers: asSam, payload: { ...validClaim, damageSeverity: 'TERRIBLE' },
  });
  assert.equal(res.statusCode, 400);
});

test('an incident date in the future returns 400', async () => {
  const res = await buildApp({ allowUsernameHeader: true, db: fakeDb() }).inject({
    method: 'POST', url: '/claims', headers: asSam, payload: { ...validClaim, incidentDate: '2099-01-01T00:00:00Z' },
  });
  assert.equal(res.statusCode, 400);
  assert.match(res.json().error, /future/);
});

test('replying to a claim that is not waiting for info returns 409', async () => {
  const db = fakeDb({ claim: { id: 1, customer_id: 1, status: 'SUBMITTED' } });
  const res = await buildApp({ allowUsernameHeader: true, db }).inject({ method: 'POST', url: '/claims/1/replies', headers: asSam, payload: { message: 'Here is the photo' } });
  assert.equal(res.statusCode, 409);
});

test("replying to someone else's claim returns 404", async () => {
  const db = fakeDb({ claim: { id: 1, customer_id: 99, status: 'INFO_REQUESTED' } });
  const res = await buildApp({ allowUsernameHeader: true, db }).inject({ method: 'POST', url: '/claims/1/replies', headers: asSam, payload: { message: 'Hi' } });
  assert.equal(res.statusCode, 404);
});

test("a customer cannot view someone else's claim (404)", async () => {
  const db = fakeDb({ claim: { id: 1, customer_id: 99, status: 'SUBMITTED' } });
  const res = await buildApp({ allowUsernameHeader: true, db }).inject({ method: 'GET', url: '/claims/1', headers: asSam });
  assert.equal(res.statusCode, 404);
});

test('editing a claim with an empty body returns 400', async () => {
  const res = await buildApp({ allowUsernameHeader: true, db: fakeDb() }).inject({ method: 'PATCH', url: '/claims/1', headers: asSam, payload: {} });
  assert.equal(res.statusCode, 400);
});

test('editing to a future incident date returns 400', async () => {
  const res = await buildApp({ allowUsernameHeader: true, db: fakeDb() }).inject({
    method: 'PATCH', url: '/claims/1', headers: asSam, payload: { incidentDate: '2099-01-01T00:00:00Z' },
  });
  assert.equal(res.statusCode, 400);
});

test("editing someone else's claim returns 404", async () => {
  const db = fakeDb({ claim: { id: 1, customer_id: 99, status: 'SUBMITTED' } });
  const res = await buildApp({ allowUsernameHeader: true, db }).inject({ method: 'PATCH', url: '/claims/1', headers: asSam, payload: { location: 'Somewhere else' } });
  assert.equal(res.statusCode, 404);
});

test('a claim an officer has picked up can no longer be edited (409)', async () => {
  const db = fakeDb({ claim: { id: 1, customer_id: 1, status: 'IN_REVIEW' } });
  const edit = await buildApp({ allowUsernameHeader: true, db }).inject({ method: 'PATCH', url: '/claims/1', headers: asSam, payload: { location: 'X' } });
  assert.equal(edit.statusCode, 409);
});

test('a decided claim cannot be withdrawn (409)', async () => {
  for (const status of ['APPROVED', 'REJECTED', 'WITHDRAWN']) {
    const db = fakeDb({ claim: { id: 1, customer_id: 1, status } });
    const res = await buildApp({ allowUsernameHeader: true, db }).inject({ method: 'DELETE', url: '/claims/1', headers: asSam });
    assert.equal(res.statusCode, 409, status);
  }
});
