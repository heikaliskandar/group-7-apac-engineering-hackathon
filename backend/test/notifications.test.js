import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/app.js';
import { toNotification, toOfficerNotification } from '../src/routes/notifications.js';

const row = (extra) => ({
  id: 9, claim_id: 3, incident_type: 'Windscreen damage', claim_status: 'INFO_REQUESTED',
  from_status: 'IN_REVIEW', to_status: 'INFO_REQUESTED', actor_name: 'Officer Lee',
  reason: 'Please send a photo.', created_at: '2026-12-12T02:00:00.000Z', ...extra,
});

test('an info request becomes a notification with the officer\'s question, needing action', () => {
  const n = toNotification(row(), null);
  assert.equal(n.title, 'More information requested');
  assert.equal(n.message, 'Please send a photo.');
  assert.equal(n.claimTitle, 'Windscreen damage');
  assert.equal(n.actionRequired, true);
  assert.equal(n.read, false);
});

test('an old info request that was already answered no longer needs action', () => {
  assert.equal(toNotification(row({ claim_status: 'IN_REVIEW' }), null).actionRequired, false);
});

test('read is true for notifications at or before the read mark', () => {
  assert.equal(toNotification(row(), '2026-12-12T02:00:00.000Z').read, true);
  assert.equal(toNotification(row(), '2026-12-12T01:59:59.999Z').read, false);
});

test('a notification opened on its own is read even after the read mark', () => {
  assert.equal(toNotification(row({ read_one: true }), '2026-12-11T00:00:00.000Z').read, true);
  assert.equal(toNotification(row({ read_one: true }), null).read, true);
});

test('approval and rejection notifications show the reason', () => {
  assert.equal(toNotification(row({ to_status: 'APPROVED', reason: 'Covered.' }), null).message, 'Covered.');
  assert.equal(toNotification(row({ to_status: 'REJECTED', reason: 'Not covered.' }), null).title, 'Claim not approved');
});

// ---- API checks that need no database ----
const USERS = {
  sam: { id: 1, username: 'sam', role: 'CUSTOMER' },
  officer1: { id: 2, username: 'officer1', role: 'OFFICER' },
};
const db = { query: async (sql, p) => (sql.includes('FROM users') ? { rows: USERS[p[0]] ? [USERS[p[0]]] : [] } : { rows: [] }) };

test('a limit over 50 returns 400', async () => {
  const res = await buildApp({ allowUsernameHeader: true, db }).inject({ method: 'GET', url: '/me/notifications?limit=500', headers: { 'x-username': 'sam' } });
  assert.equal(res.statusCode, 400);
});

test('marking one notification read with a bad id returns 400', async () => {
  const res = await buildApp({ allowUsernameHeader: true, db }).inject({
    method: 'POST', url: '/me/notifications/abc/read', headers: { 'x-username': 'sam' },
  });
  assert.equal(res.statusCode, 400);
});

test('marking read with a bad date returns 400', async () => {
  const res = await buildApp({ allowUsernameHeader: true, db }).inject({
    method: 'POST', url: '/me/notifications/read', headers: { 'x-username': 'sam' }, payload: { upTo: 'yesterday' },
  });
  assert.equal(res.statusCode, 400);
});

// ---- Officer notifications: what customers did ----
const customerRow = (extra) => ({
  id: 12, claim_id: 1, incident_type: 'Car park collision', claim_status: 'SUBMITTED',
  from_status: null, to_status: 'SUBMITTED', actor_name: 'Sam Tan', contact_name: 'Sam Tan',
  location: 'Mid Valley', priority: 'LOW', reason: null, reply_message: null,
  created_at: '2026-12-12T02:00:00.000Z', ...extra,
});

test('a new claim tells officers who reported it and where, needing action until taken', () => {
  const n = toOfficerNotification(customerRow(), null);
  assert.equal(n.title, 'New claim');
  assert.equal(n.message, 'Sam Tan reported this at Mid Valley.');
  assert.equal(n.actionRequired, true);
  assert.equal(n.read, false);
  assert.equal(toOfficerNotification(customerRow({ priority: 'HIGH' }), null).title, 'New high-priority claim');
  assert.equal(toOfficerNotification(customerRow({ claim_status: 'IN_REVIEW' }), null).actionRequired, false);
});

test('a customer reply shows their answer to the officer', () => {
  const n = toOfficerNotification(
    customerRow({ from_status: 'INFO_REQUESTED', to_status: 'IN_REVIEW', claim_status: 'IN_REVIEW', reply_message: 'Photo attached.' }),
    null,
  );
  assert.equal(n.title, 'Customer replied');
  assert.equal(n.message, 'Photo attached.');
  assert.equal(n.actionRequired, true);
});

test('a withdrawal tells the officer, with the customer\'s reason', () => {
  const n = toOfficerNotification(customerRow({ to_status: 'WITHDRAWN', claim_status: 'WITHDRAWN', reason: 'Settled privately.' }), null);
  assert.equal(n.title, 'Claim withdrawn');
  assert.equal(n.message, 'Sam Tan withdrew this claim: Settled privately.');
  assert.equal(n.status, 'WITHDRAWN');
  assert.equal(n.actionRequired, false);
});
