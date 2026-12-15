import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTracking } from '../src/tracking.js';

const t = (min) => new Date(Date.UTC(2026, 11, 15, 9, min)).toISOString();
let nextId = 1;
const h = (from, to, min, extra = {}) => ({
  id: nextId++, from_status: from, to_status: to, created_at: t(min),
  actor_name: to === 'SUBMITTED' || from === 'INFO_REQUESTED' ? 'Sam Tan' : 'Officer Lee', reason: null, ...extra,
});
const states = (tracking) => tracking.steps.map((s) => s.state);

test('a new claim: Submitted is current, nothing else has started', () => {
  const tr = buildTracking({ claim: { id: 1, status: 'SUBMITTED', priority: 'LOW' }, history: [h(null, 'SUBMITTED', 0)], replies: [], photos: [] });
  assert.deepEqual(states(tr), ['current', 'upcoming', 'upcoming']);
  assert.equal(tr.actionRequired, false);
  assert.equal(tr.now.title, 'Waiting for a claims officer');
  assert.equal(tr.timeline.length, 1);
});

test('info requested: customer must act, and sees the officer\'s exact question', () => {
  const tr = buildTracking({
    claim: { id: 1, status: 'INFO_REQUESTED', priority: 'LOW' },
    history: [h(null, 'SUBMITTED', 0), h('SUBMITTED', 'IN_REVIEW', 5), h('IN_REVIEW', 'INFO_REQUESTED', 10, { reason: 'Please send a photo of the crack.' })],
    replies: [], photos: [],
  });
  assert.equal(tr.actionRequired, true);
  assert.equal(tr.now.question, 'Please send a photo of the crack.');
  assert.deepEqual(states(tr), ['done', 'current', 'upcoming']);
  assert.equal(tr.steps[1].label, 'Waiting for you');
});

test('approved: every step is done and the decision says Approved', () => {
  const tr = buildTracking({
    claim: { id: 1, status: 'APPROVED', priority: 'HIGH' },
    history: [h(null, 'SUBMITTED', 0), h('SUBMITTED', 'IN_REVIEW', 5), h('IN_REVIEW', 'APPROVED', 9, { reason: 'Covered by your policy.' })],
    replies: [], photos: [],
  });
  assert.deepEqual(states(tr), ['done', 'done', 'done']);
  assert.equal(tr.steps[2].label, 'Approved');
  assert.equal(tr.timeline[0].description, 'Covered by your policy.');
});

test('rejected: decision says Not approved and shows the reason', () => {
  const tr = buildTracking({
    claim: { id: 1, status: 'REJECTED', priority: 'LOW' },
    history: [h(null, 'SUBMITTED', 0), h('SUBMITTED', 'IN_REVIEW', 5), h('IN_REVIEW', 'REJECTED', 9, { reason: 'Not covered.' })],
    replies: [], photos: [],
  });
  assert.equal(tr.steps[2].label, 'Not approved');
  assert.equal(tr.timeline[0].title, 'Claim not approved');
  assert.equal(tr.timeline[0].description, 'Not covered.');
});

test('full story: timeline is newest first, includes replies and photos, the status change shows above the reply that caused it', () => {
  const tr = buildTracking({
    claim: { id: 1, status: 'IN_REVIEW', priority: 'LOW' },
    history: [
      h('INFO_REQUESTED', 'IN_REVIEW', 20), // given out of order on purpose
      h(null, 'SUBMITTED', 0),
      h('SUBMITTED', 'IN_REVIEW', 5),
      h('IN_REVIEW', 'INFO_REQUESTED', 10, { reason: 'Send a photo.' }),
    ],
    replies: [{ id: 1, created_at: t(20), message: 'Photo attached.' }],
    photos: [{ id: 1, created_at: t(1) }, { id: 2, created_at: t(1) }, { id: 3, created_at: t(19) }],
  });

  assert.deepEqual(tr.timeline.map((e) => e.title), [
    'Back under review',
    'You replied',
    'You added a photo',
    'More information requested',
    'Officer assigned',
    'You added 2 photos',
    'Claim submitted',
  ]);
  assert.equal(tr.timeline[4].description, 'Officer Lee is now reviewing your claim.');
  assert.equal(tr.actionRequired, false);
  assert.equal(tr.now.question, undefined);
  assert.equal(tr.steps[1].at, t(5), 'step time is the FIRST time it was reached');
});

test('withdrawn before review: review step is skipped, decision says Withdrawn', () => {
  const tr = buildTracking({
    claim: { id: 1, status: 'WITHDRAWN', priority: 'LOW' },
    history: [h(null, 'SUBMITTED', 0), h('SUBMITTED', 'WITHDRAWN', 5, { reason: 'Settled privately.' })],
    replies: [], photos: [],
  });
  assert.deepEqual(states(tr), ['done', 'skipped', 'done']);
  assert.equal(tr.steps[2].label, 'Withdrawn');
  assert.equal(tr.timeline[0].title, 'Claim withdrawn');
  assert.equal(tr.timeline[0].description, 'Settled privately.');
});

test('edits show in the timeline with friendly field names', () => {
  const tr = buildTracking({
    claim: { id: 1, status: 'SUBMITTED', priority: 'HIGH' },
    history: [h(null, 'SUBMITTED', 0)],
    replies: [], photos: [],
    edits: [{ id: 1, created_at: t(3), changed_fields: ['description', 'car_drivable'] }],
  });
  assert.equal(tr.timeline[0].title, 'You updated your claim');
  assert.equal(tr.timeline[0].description, 'Changed: description, car can be driven');
});
