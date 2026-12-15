import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildApp } from '../src/app.js';
import { MAX_PHOTO_BYTES, detectImageType } from '../src/images.js';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
const WEBP = Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'ascii');

test('detectImageType recognises JPG, PNG and WebP by their bytes', () => {
  assert.equal(detectImageType(JPG), 'jpg');
  assert.equal(detectImageType(PNG), 'png');
  assert.equal(detectImageType(WEBP), 'webp');
});

test('detectImageType rejects other files, even if named .jpg', () => {
  assert.equal(detectImageType(Buffer.from('%PDF-1.7')), null);
  assert.equal(detectImageType(Buffer.from('<script>alert(1)</script>')), null);
  assert.equal(detectImageType(Buffer.alloc(0)), null);
});

// ---- API tests with a fake database ----
const uploadsDir = mkdtempSync(path.join(tmpdir(), 'claims-uploads-'));
after(() => rmSync(uploadsDir, { recursive: true, force: true }));

const SAM = { id: 1, username: 'sam', role: 'CUSTOMER', full_name: 'Sam Tan', email: 'sam@example.com' };
function fakeDb(claim) {
  const inserted = [];
  return {
    inserted,
    query: async (sql, params = []) => {
      if (sql.includes('FROM users')) return { rows: params[0] === 'sam' ? [SAM] : [] };
      if (sql.startsWith('INSERT INTO claim_photos')) { inserted.push(...params[1]); return { rows: [] }; }
      if (sql.includes('FROM claims') && claim) return { rows: [claim] };
      return { rows: [] };
    },
  };
}

function form(...files) {
  const fd = new FormData();
  for (const [name, bytes] of files) fd.append('photos', new Blob([bytes]), name);
  return fd;
}

const upload = (db, payload) =>
  buildApp({ allowUsernameHeader: true, db, uploadsDir }).inject({
    method: 'POST', url: '/claims/1/photos', headers: { 'x-username': 'sam' }, payload,
  });

test('a non-image file is rejected with 400 and nothing is saved', async () => {
  const db = fakeDb({ id: 1, customer_id: 1, status: 'SUBMITTED' });
  const before = readdirSync(uploadsDir).length;
  const res = await upload(db, form(['ok.png', PNG], ['evil.jpg', Buffer.from('not an image')]));
  assert.equal(res.statusCode, 400);
  assert.match(res.json().error, /evil\.jpg/);
  assert.equal(readdirSync(uploadsDir).length, before, 'the good file saved first must be removed again');
  assert.equal(db.inserted.length, 0);
});

test('a photo over 5 MB is rejected with 413', async () => {
  const db = fakeDb({ id: 1, customer_id: 1, status: 'SUBMITTED' });
  const big = Buffer.concat([PNG, Buffer.alloc(MAX_PHOTO_BYTES)]);
  const res = await upload(db, form(['big.png', big]));
  assert.equal(res.statusCode, 413);
});

test('photos cannot be added to a closed claim (409)', async () => {
  const db = fakeDb({ id: 1, customer_id: 1, status: 'APPROVED' });
  const res = await upload(db, form(['ok.png', PNG]));
  assert.equal(res.statusCode, 409);
});

test("photos cannot be added to someone else's claim (404)", async () => {
  const db = fakeDb({ id: 1, customer_id: 99, status: 'SUBMITTED' });
  const res = await upload(db, form(['ok.png', PNG]));
  assert.equal(res.statusCode, 404);
});

test('a valid photo is saved under a random name, not the uploaded file name', async () => {
  const db = fakeDb({ id: 1, customer_id: 1, status: 'SUBMITTED' });
  await upload(db, form(['../../my photo.png', PNG]));
  assert.equal(db.inserted.length, 1);
  assert.match(db.inserted[0], /^\/uploads\/[0-9a-f-]{36}\.png$/);
});
