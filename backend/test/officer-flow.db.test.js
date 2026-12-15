// Full customer + officer flow against the real Postgres. Runs with `npm run test:db`;
// skipped by plain `npm test` because DATABASE_URL isn't set there.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/app.js';
import { createPool } from '../src/db.js';

const url = process.env.DATABASE_URL;
const db = url ? createPool(url) : null;
const app = db ? buildApp({ allowUsernameHeader: true, db }) : null;
const asSam = { 'x-username': 'sam' };
const asOfficer = { 'x-username': 'officer1' };
const created = [];

async function submit(answers) {
  const res = await app.inject({
    method: 'POST', url: '/claims', headers: asSam,
    payload: {
      incidentType: 'Officer flow test',
      incidentDate: new Date(Date.now() - 3600_000).toISOString(),
      location: 'Test car park',
      description: 'Integration test claim, please ignore.',
      ...answers,
    },
  });
  assert.equal(res.statusCode, 201, res.body);
  created.push(res.json().id);
  return res.json();
}

const officerPost = (url, payload) => app.inject({ method: 'POST', url, headers: asOfficer, payload });

after(async () => {
  if (!db) return;
  if (created.length) await db.query('DELETE FROM claims WHERE id = ANY($1::int[])', [created]);
  await db.end();
});

test('full flow: submit, assign, request info, customer reply, approve, history is complete', { skip: !db }, async () => {
  const c = await submit({ anyoneInjured: false, carDrivable: true, damageSeverity: 'MINOR' });

  // Impossible jump is blocked and nothing is written.
  const jump = await officerPost(`/claims/${c.id}/transition`, { to: 'APPROVED', reason: 'skip ahead' });
  assert.equal(jump.statusCode, 409);

  assert.equal((await officerPost(`/claims/${c.id}/assign`)).statusCode, 200);
  assert.equal((await officerPost(`/claims/${c.id}/transition`, { to: 'INFO_REQUESTED', reason: 'Need a photo' })).statusCode, 200);

  const reply = await app.inject({
    method: 'POST', url: `/claims/${c.id}/replies`, headers: asSam, payload: { message: 'Photo attached.' },
  });
  assert.equal(reply.statusCode, 201, reply.body);
  assert.equal(reply.json().status, 'IN_REVIEW');

  assert.equal((await officerPost(`/claims/${c.id}/transition`, { to: 'REJECTED' })).statusCode, 400); // reason required
  const approved = await officerPost(`/claims/${c.id}/transition`, { to: 'APPROVED', reason: 'Covered by policy' });
  assert.equal(approved.statusCode, 200, approved.body);

  // Terminal: nothing moves it any more.
  assert.equal((await officerPost(`/claims/${c.id}/transition`, { to: 'REJECTED', reason: 'no' })).statusCode, 409);

  // Customer sees the whole trail on their own history page.
  const detail = await app.inject({ method: 'GET', url: `/claims/${c.id}`, headers: asSam });
  assert.equal(detail.statusCode, 200);
  assert.deepEqual(
    detail.json().history.map((h) => h.toStatus),
    ['SUBMITTED', 'IN_REVIEW', 'INFO_REQUESTED', 'IN_REVIEW', 'APPROVED'],
  );
  assert.equal(detail.json().history.at(-1).reason, 'Covered by policy');
});

test('officer queue lists HIGH priority before LOW', { skip: !db }, async () => {
  const low = await submit({ anyoneInjured: false, carDrivable: true, damageSeverity: 'MINOR' });
  const high = await submit({ anyoneInjured: true, carDrivable: true, damageSeverity: 'MINOR' });
  const res = await app.inject({ method: 'GET', url: '/claims?sort=urgency&status=SUBMITTED', headers: asOfficer });
  assert.equal(res.statusCode, 200);
  const ids = res.json().map((x) => String(x.id));
  assert.ok(ids.indexOf(String(high.id)) < ids.indexOf(String(low.id)));
});
test('officers cannot withdraw a claim (only the customer can) and withdrawn claims leave the queue', { skip: !db }, async () => {
  const c = await submit({ anyoneInjured: false, carDrivable: true, damageSeverity: 'MINOR' });
  assert.equal((await officerPost(`/claims/${c.id}/assign`)).statusCode, 200);

  const byOfficer = await officerPost(`/claims/${c.id}/transition`, { to: 'WITHDRAWN', reason: 'x' });
  assert.equal(byOfficer.statusCode, 400);

  const byCustomer = await app.inject({ method: 'DELETE', url: `/claims/${c.id}`, headers: asSam, payload: { reason: 'Settled.' } });
  assert.equal(byCustomer.statusCode, 200);

  const queue = (await app.inject({ method: 'GET', url: '/claims', headers: asOfficer })).json();
  assert.ok(!queue.some((x) => x.id === c.id), 'withdrawn claim is not in the default queue');
  const withdrawn = (await app.inject({ method: 'GET', url: '/claims?status=WITHDRAWN', headers: asOfficer })).json();
  assert.ok(withdrawn.some((x) => x.id === c.id), 'but can be found with ?status=WITHDRAWN');
});

test('officers can read their own details and the users list; customers cannot list users', { skip: !db }, async () => {
  const me = await app.inject({ method: 'GET', url: '/me', headers: asOfficer });
  assert.equal(me.statusCode, 200);
  assert.equal(me.json().role, 'OFFICER');

  const users = await app.inject({ method: 'GET', url: '/users', headers: asOfficer });
  assert.equal(users.statusCode, 200);
  assert.ok(users.json().some((u) => u.username === 'sam'));
  assert.ok(users.json().every((u) => !('password_hash' in u) && !('passwordHash' in u)));

  assert.equal((await app.inject({ method: 'GET', url: '/users', headers: asSam })).statusCode, 403);
});

test('officer notifications: new claims go to every officer, then only to the one who took it', { skip: !db }, async () => {
  const feed = async (who) =>
    (await app.inject({ method: 'GET', url: '/me/notifications?limit=50', headers: { 'x-username': who } })).json();
  const c = await submit({ anyoneInjured: true, carDrivable: true, damageSeverity: 'MINOR' });

  // Not taken yet: both officers hear about it, flagged as needing action.
  for (const who of ['officer1', 'officer2']) {
    const item = (await feed(who)).items.find((i) => i.claimId === String(c.id));
    assert.ok(item, `${who} sees the new claim`);
    assert.equal(item.title, 'New high-priority claim');
    assert.equal(item.actionRequired, true);
    assert.equal(item.read, false);
  }
  // Customers never see their own actions; officers never see officer actions.
  assert.ok(!(await feed('sam')).items.some((i) => i.claimId === String(c.id) && i.title.startsWith('New')));

  // Officer Lee takes it: Officer Wong stops hearing about it.
  await officerPost(`/claims/${c.id}/assign`);
  assert.ok(!(await feed('officer2')).items.some((i) => i.claimId === String(c.id)));

  // Lee asks a question and Sam answers: Lee is told, with Sam's answer.
  await officerPost(`/claims/${c.id}/transition`, { to: 'INFO_REQUESTED', reason: 'Need a photo' });
  await app.inject({ method: 'POST', url: `/claims/${c.id}/replies`, headers: asSam, payload: { message: 'Photo attached.' } });
  let lee = await feed('officer1');
  const replied = lee.items[0];
  assert.equal(replied.claimId, String(c.id));
  assert.equal(replied.title, 'Customer replied');
  assert.equal(replied.message, 'Photo attached.');
  assert.equal(replied.actionRequired, true);

  // Opening it marks just that one read.
  const res = await app.inject({ method: 'POST', url: `/me/notifications/${replied.id}/read`, headers: asOfficer });
  assert.equal(res.statusCode, 200, res.body);
  assert.equal(res.json().unreadCount, lee.unreadCount - 1);
  lee = await feed('officer1');
  assert.equal(lee.items.find((i) => i.id === replied.id).read, true);

  // Officer Wong can't mark Lee's notification read.
  const other = await app.inject({ method: 'POST', url: `/me/notifications/${replied.id}/read`, headers: { 'x-username': 'officer2' } });
  assert.equal(other.statusCode, 404);

  // Sam withdraws: Lee is told why.
  await app.inject({ method: 'DELETE', url: `/claims/${c.id}`, headers: asSam, payload: { reason: 'Settled privately' } });
  const withdrawn = (await feed('officer1')).items[0];
  assert.equal(withdrawn.title, 'Claim withdrawn');
  assert.equal(withdrawn.message, 'Sam Tan withdrew this claim: Settled privately');
  assert.equal(withdrawn.status, 'WITHDRAWN');
});
