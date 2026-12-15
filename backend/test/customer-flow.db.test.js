// Full claimant flow against the real Postgres. Runs with `npm run test:db`;
// skipped by plain `npm test` (and in CI) because DATABASE_URL isn't set there.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/app.js';
import { createPool } from '../src/db.js';

const url = process.env.DATABASE_URL;
const db = url ? createPool(url) : null;
const app = db ? buildApp({ allowUsernameHeader: true, db }) : null;
const asSam = { 'x-username': 'sam' };
const created = [];

const claim = (answers) => ({
  incidentType: 'Test collision',
  incidentDate: new Date(Date.now() - 3600_000).toISOString(),
  location: 'Test car park',
  description: 'Integration test claim, please ignore.',
  ...answers,
});

async function submit(answers) {
  const res = await app.inject({ method: 'POST', url: '/claims', headers: asSam, payload: claim(answers) });
  assert.equal(res.statusCode, 201, res.body);
  created.push(res.json().id);
  return res.json();
}

after(async () => {
  if (!db) return;
  if (created.length) await db.query('DELETE FROM claims WHERE id = ANY($1::int[])', [created]);
  await db.end();
});

test('submitted claim is pre-filled from the profile and logged as SUBMITTED', { skip: !db }, async () => {
  const c = await submit({ anyoneInjured: false, carDrivable: true, damageSeverity: 'MINOR' });
  assert.equal(c.status, 'SUBMITTED');
  assert.equal(c.contactName, 'Sam Tan');
  assert.equal(c.policyNumber, 'POL-2026-00123');
  assert.equal(c.history.length, 1);
  assert.equal(c.history[0].toStatus, 'SUBMITTED');
  assert.equal(c.history[0].actor.role, 'CUSTOMER');
});

test('priority is LOW only when nobody is hurt, the car drives and damage is not major', { skip: !db }, async () => {
  assert.equal((await submit({ anyoneInjured: false, carDrivable: true, damageSeverity: 'MODERATE' })).priority, 'LOW');
  assert.equal((await submit({ anyoneInjured: true, carDrivable: true, damageSeverity: 'MINOR' })).priority, 'HIGH');
  assert.equal((await submit({ anyoneInjured: false, carDrivable: false, damageSeverity: 'MINOR' })).priority, 'HIGH');
  assert.equal((await submit({ anyoneInjured: false, carDrivable: true, damageSeverity: 'MAJOR' })).priority, 'HIGH');
});

test('the new claim appears in /me/claims', { skip: !db }, async () => {
  const c = await submit({ anyoneInjured: false, carDrivable: true, damageSeverity: 'MINOR' });
  const res = await app.inject({ method: 'GET', url: '/me/claims', headers: asSam });
  assert.ok(res.json().some((x) => x.id === c.id));
});

test('replying to an info request moves the claim back to IN_REVIEW and logs it', { skip: !db }, async () => {
  const c = await submit({ anyoneInjured: false, carDrivable: true, damageSeverity: 'MINOR' });
  // Pretend an officer took it on and asked for info (the officer API is another teammate's task).
  await db.query(
    `UPDATE claims SET status = 'INFO_REQUESTED' WHERE id = $1`, [c.id]);

  const res = await app.inject({
    method: 'POST', url: `/claims/${c.id}/replies`, headers: asSam, payload: { message: 'Photo attached.' },
  });
  assert.equal(res.statusCode, 201, res.body);
  const updated = res.json();
  assert.equal(updated.status, 'IN_REVIEW');
  assert.equal(updated.replies[0].message, 'Photo attached.');
  assert.deepEqual(updated.history.at(-1).fromStatus, 'INFO_REQUESTED');
  assert.deepEqual(updated.history.at(-1).toStatus, 'IN_REVIEW');

  const again = await app.inject({
    method: 'POST', url: `/claims/${c.id}/replies`, headers: asSam, payload: { message: 'Again' },
  });
  assert.equal(again.statusCode, 409);
});

test('a customer can upload a photo and then download it', { skip: !db }, async () => {
  const c = await submit({ anyoneInjured: false, carDrivable: true, damageSeverity: 'MINOR' });
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  const fd = new FormData();
  fd.append('photos', new Blob([png]), 'bumper.png');

  const res = await app.inject({ method: 'POST', url: `/claims/${c.id}/photos`, headers: asSam, payload: fd });
  assert.equal(res.statusCode, 201, res.body);
  const [url] = res.json().photoUrls;
  assert.match(url, /^\/uploads\/.+\.png$/);

  const file = await app.inject({ method: 'GET', url });
  assert.equal(file.statusCode, 200);
  assert.deepEqual(file.rawPayload, png);

  // Clean up the test file
  const { unlink } = await import('node:fs/promises');
  const path = await import('node:path');
  await unlink(path.resolve(import.meta.dirname, '..', 'uploads', url.replace('/uploads/', '')));
});

test('tracking follows the claim from submitted to replied', { skip: !db }, async () => {
  const c = await submit({ anyoneInjured: false, carDrivable: true, damageSeverity: 'MINOR' });
  const track = async () => (await app.inject({ method: 'GET', url: `/claims/${c.id}/tracking`, headers: asSam })).json();

  let tr = await track();
  assert.equal(tr.steps[0].state, 'current');
  assert.equal(tr.timeline[0].title, 'Claim submitted');

  // Pretend an officer took it on and asked for info (officer API is another teammate's task).
  await db.query(
    `INSERT INTO status_history (claim_id, from_status, to_status, actor_id, actor_role, reason, created_at) VALUES
     ($1, 'SUBMITTED', 'IN_REVIEW', 2, 'OFFICER', NULL, clock_timestamp()),
     ($1, 'IN_REVIEW', 'INFO_REQUESTED', 2, 'OFFICER', 'Which car park level?', clock_timestamp() + interval '1 millisecond')`,
    [c.id],
  );
  await db.query(`UPDATE claims SET status = 'INFO_REQUESTED' WHERE id = $1`, [c.id]);

  tr = await track();
  assert.equal(tr.actionRequired, true);
  assert.equal(tr.now.question, 'Which car park level?');
});

test("a customer cannot track someone else's claim (404), and officers can't use it (403)", { skip: !db }, async () => {
  const notMine = await app.inject({ method: 'GET', url: '/claims/2/tracking', headers: asSam });
  assert.equal(notMine.statusCode, 404);
  const officer = await app.inject({ method: 'GET', url: '/claims/1/tracking', headers: { 'x-username': 'officer1' } });
  assert.equal(officer.statusCode, 403);
});

test('a new claim gets its summary written in the background', { skip: !db }, async () => {
  const { buildApp: build } = await import('../src/app.js');
  const appWithAi = build({ allowUsernameHeader: true, db, summarize: async () => ({ summary: 'Test summary', source: 'AI' }) });
  const res = await appWithAi.inject({
    method: 'POST', url: '/claims', headers: asSam,
    payload: claim({ anyoneInjured: false, carDrivable: true, damageSeverity: 'MINOR' }),
  });
  assert.equal(res.statusCode, 201);
  const id = res.json().id;
  created.push(id);

  let saved;
  for (let i = 0; i < 20 && !saved?.ai_summary; i++) {
    await new Promise((r) => setTimeout(r, 50));
    saved = (await db.query('SELECT ai_summary, ai_summary_source FROM claims WHERE id = $1', [id])).rows[0];
  }
  assert.equal(saved.ai_summary, 'Test summary');
  assert.equal(saved.ai_summary_source, 'AI');
});

test('notifications: only officer actions on my claims, with unread count and mark-as-read', { skip: !db }, async () => {
  const before = (await db.query(`SELECT notifications_read_at FROM users WHERE username = 'sam'`)).rows[0].notifications_read_at;
  const get = async () => (await app.inject({ method: 'GET', url: '/me/notifications', headers: asSam })).json();
  try {
    let n = await get();
    // Never other customers' claims (seed: Alex's claims 2, 5, 6 have officer actions too), never Sam's own actions.
    assert.ok(n.items.length > 0);
    const owners = await db.query('SELECT DISTINCT customer_id FROM claims WHERE id = ANY($1::int[])', [n.items.map((i) => i.claimId)]);
    assert.deepEqual(owners.rows.map((r) => r.customer_id), [1], 'only my claims');
    assert.ok(!n.items.some((i) => i.status === 'SUBMITTED'), 'not my own submissions');
    assert.equal(n.unreadCount, n.items.filter((i) => !i.read).length);

    // Opening the bell marks everything seen up to the newest item
    let res = await app.inject({ method: 'POST', url: '/me/notifications/read', headers: asSam, payload: { upTo: n.items[0].at } });
    assert.equal(res.json().unreadCount, 0);

    // A new officer action shows up as 1 unread
    const c = await submit({ anyoneInjured: false, carDrivable: true, damageSeverity: 'MINOR' });
    await db.query(
      `INSERT INTO status_history (claim_id, from_status, to_status, actor_id, actor_role, created_at)
       VALUES ($1, 'SUBMITTED', 'IN_REVIEW', 2, 'OFFICER', clock_timestamp())`, [c.id]);
    n = await get();
    assert.equal(n.unreadCount, 1);
    assert.equal(n.items[0].claimId, c.id);
    assert.equal(n.items[0].title, 'Officer assigned');
    assert.equal(n.items[0].read, false);

    // Opening that one notification marks just it read (and twice is still once)
    for (let i = 0; i < 2; i++) {
      res = await app.inject({ method: 'POST', url: `/me/notifications/${n.items[0].id}/read`, headers: asSam });
      assert.equal(res.statusCode, 200, res.body);
      assert.equal(res.json().unreadCount, 0);
    }
    assert.equal((await get()).items[0].read, true);
    // Someone else's or an unknown notification is "not found"
    res = await app.inject({ method: 'POST', url: '/me/notifications/999999/read', headers: asSam });
    assert.equal(res.statusCode, 404);
    await db.query('DELETE FROM notification_reads WHERE history_id = $1', [Number(n.items[0].id)]);

    // Marking read with an older time never moves the mark backwards
    res = await app.inject({ method: 'POST', url: '/me/notifications/read', headers: asSam, payload: { upTo: '2020-01-01T00:00:00Z' } });
    assert.equal(res.json().unreadCount, 1);

    // Mark all read (no body)
    res = await app.inject({ method: 'POST', url: '/me/notifications/read', headers: asSam });
    assert.equal(res.statusCode, 200, res.body);
  } finally {
    await db.query(`UPDATE users SET notifications_read_at = $1 WHERE username = 'sam'`, [before]);
  }
});

// ---------------- Sessions (real login) ----------------
async function login(username, password = 'password') {
  return app.inject({ method: 'POST', url: '/auth/login', payload: { username, password } });
}

test('sign in, use the token, sign out: the token stops working', { skip: !db }, async () => {
  const res = await login('sam');
  assert.equal(res.statusCode, 200, res.body);
  const { token, user, expiresAt } = res.json();
  assert.equal(user.role, 'CUSTOMER');
  assert.ok(new Date(expiresAt) > new Date());
  const auth = { authorization: `Bearer ${token}` };

  assert.equal((await app.inject({ method: 'GET', url: '/me', headers: auth })).statusCode, 200);
  assert.equal((await app.inject({ method: 'GET', url: '/auth/session', headers: auth })).json().user.username, 'sam');

  // Only the hash is stored
  const stored = await db.query('SELECT token_hash FROM sessions WHERE token_hash = $1', [token]);
  assert.equal(stored.rows.length, 0, 'the raw token must never be stored');

  assert.equal((await app.inject({ method: 'POST', url: '/auth/logout', headers: auth })).statusCode, 204);
  assert.equal((await app.inject({ method: 'GET', url: '/me', headers: auth })).statusCode, 401);
});

test('wrong password and unknown user give the same 401 message', { skip: !db }, async () => {
  const wrong = await login('sam', 'nope');
  const unknown = await login('nobody');
  assert.equal(wrong.statusCode, 401);
  assert.equal(unknown.statusCode, 401);
  assert.equal(wrong.json().error, unknown.json().error);
});

test('an expired session is rejected', { skip: !db }, async () => {
  const { token } = (await login('sam')).json();
  const { hashToken } = await import('../src/auth.js');
  await db.query(`UPDATE sessions SET expires_at = now() - interval '1 minute' WHERE token_hash = $1`, [hashToken(token)]);
  const res = await app.inject({ method: 'GET', url: '/me', headers: { authorization: `Bearer ${token}` } });
  assert.equal(res.statusCode, 401);
  assert.match(res.json().error, /expired/);
});

test('an officer can sign in but cannot use customer endpoints', { skip: !db }, async () => {
  const { token, user } = (await login('officer1')).json();
  assert.equal(user.role, 'OFFICER');
  const res = await app.inject({ method: 'GET', url: '/me/claims', headers: { authorization: `Bearer ${token}` } });
  assert.equal(res.statusCode, 403);
  await app.inject({ method: 'POST', url: '/auth/logout', headers: { authorization: `Bearer ${token}` } });
});

// ---------------- Edit and withdraw ----------------
test('editing a submitted claim updates it, recalculates priority, and shows in the tracker', { skip: !db }, async () => {
  const c = await submit({ anyoneInjured: false, carDrivable: true, damageSeverity: 'MINOR' });
  assert.equal(c.priority, 'LOW');

  const res = await app.inject({
    method: 'PATCH', url: `/claims/${c.id}`, headers: asSam,
    payload: { carDrivable: false, location: '  Level 3, Mid Valley  ' },
  });
  assert.equal(res.statusCode, 200, res.body);
  assert.equal(res.json().priority, 'HIGH', 'car cannot be driven -> HIGH');
  assert.equal(res.json().location, 'Level 3, Mid Valley', 'text is trimmed');

  const tr = (await app.inject({ method: 'GET', url: `/claims/${c.id}/tracking`, headers: asSam })).json();
  assert.equal(tr.timeline[0].title, 'You updated your claim');
  assert.match(tr.timeline[0].description, /location/);
});

test('withdrawing keeps the claim as WITHDRAWN with history; then nothing else can change', { skip: !db }, async () => {
  const c = await submit({ anyoneInjured: false, carDrivable: true, damageSeverity: 'MINOR' });

  const res = await app.inject({ method: 'DELETE', url: `/claims/${c.id}`, headers: asSam, payload: { reason: 'Sorted it out with the other driver.' } });
  assert.equal(res.statusCode, 200, res.body);
  const w = res.json();
  assert.equal(w.status, 'WITHDRAWN');
  assert.equal(w.history.at(-1).toStatus, 'WITHDRAWN');
  assert.equal(w.history.at(-1).reason, 'Sorted it out with the other driver.');

  // Still exists
  assert.equal((await app.inject({ method: 'GET', url: `/claims/${c.id}`, headers: asSam })).statusCode, 200);

  // Final: no edit, no second withdraw, no photos
  assert.equal((await app.inject({ method: 'PATCH', url: `/claims/${c.id}`, headers: asSam, payload: { location: 'X' } })).statusCode, 409);
  assert.equal((await app.inject({ method: 'DELETE', url: `/claims/${c.id}`, headers: asSam })).statusCode, 409);
  const fd = new FormData();
  fd.append('photos', new Blob([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])]), 'a.png');
  assert.equal((await app.inject({ method: 'POST', url: `/claims/${c.id}/photos`, headers: asSam, payload: fd })).statusCode, 409);

  const tr = (await app.inject({ method: 'GET', url: `/claims/${c.id}/tracking`, headers: asSam })).json();
  assert.equal(tr.steps[2].label, 'Withdrawn');
  assert.equal(tr.now.title, 'You withdrew this claim');
});

test('a claim can be withdrawn while an officer is reviewing it or waiting for info, but not after the decision', { skip: !db }, async () => {
  for (const status of ['IN_REVIEW', 'INFO_REQUESTED']) {
    const c = await submit({ anyoneInjured: false, carDrivable: true, damageSeverity: 'MINOR' });
    // Pretend an officer took it on (officer API is another teammate's task)
    await db.query(
      `INSERT INTO status_history (claim_id, from_status, to_status, actor_id, actor_role, created_at)
       VALUES ($1, 'SUBMITTED', 'IN_REVIEW', 2, 'OFFICER', clock_timestamp())`, [c.id]);
    await db.query('UPDATE claims SET status = $2, assigned_officer_id = 2 WHERE id = $1', [c.id, status]);

    const res = await app.inject({ method: 'DELETE', url: `/claims/${c.id}`, headers: asSam, payload: { reason: 'Settled with the other driver.' } });
    assert.equal(res.statusCode, 200, `${status}: ${res.body}`);
    assert.equal(res.json().status, 'WITHDRAWN');
    assert.deepEqual(
      res.json().history.at(-1),
      { ...res.json().history.at(-1), fromStatus: status, toStatus: 'WITHDRAWN', reason: 'Settled with the other driver.' },
    );

    // The review did happen, so the tracker shows it as done (not skipped)
    const tr = (await app.inject({ method: 'GET', url: `/claims/${c.id}/tracking`, headers: asSam })).json();
    assert.deepEqual(tr.steps.map((s) => s.state), ['done', 'done', 'done']);
    assert.equal(tr.steps[2].label, 'Withdrawn');
  }

  // Seed claim 4 is APPROVED: the decision is final
  const approved = await app.inject({ method: 'DELETE', url: '/claims/4', headers: asSam });
  assert.equal(approved.statusCode, 409);
});
