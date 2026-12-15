import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STATUS, canTransition } from '../src/status.js';

// Every cell of the transition table in the README: ✅ allowed, everything else blocked.
const ALLOWED = new Set([
  'SUBMITTED>IN_REVIEW',
  'SUBMITTED>WITHDRAWN',
  'IN_REVIEW>INFO_REQUESTED',
  'IN_REVIEW>APPROVED',
  'IN_REVIEW>REJECTED',
  'IN_REVIEW>WITHDRAWN',
  'INFO_REQUESTED>IN_REVIEW',
  'INFO_REQUESTED>WITHDRAWN',
]);

for (const from of Object.values(STATUS)) {
  for (const to of Object.values(STATUS)) {
    if (from === to) continue;
    const expected = ALLOWED.has(`${from}>${to}`);
    test(`${from} -> ${to} is ${expected ? 'allowed' : 'blocked'}`, () => {
      assert.equal(canTransition(from, to), expected);
    });
  }
}
