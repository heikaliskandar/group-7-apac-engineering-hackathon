import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/app.js';
import { hashToken } from '../src/auth.js';

const SAM = { id: 1, username: 'sam', role: 'CUSTOMER', full_name: 'Sam Tan', email: 'sam@example.com' };

// Fake DB: one valid session token "good", one expired token "old".
function fakeDb() {
  return {
    query: async (sql, params = []) => {
      if (sql.includes('FROM sessions s')) {
        if (params[0] === hashToken('good')) return { rows: [{ ...SAM, session_active: true }] };
        if (params[0] === hashToken('old')) return { rows: [{ ...SAM, session_active: false }] };
        return { rows: [] };
      }
      if (sql.includes('FROM users')) return { rows: params[0] === 'sam' ? [SAM] : [] };
      return { rows: [] };
    },
  };
}

test('tokens are stored hashed: the hash is not the token', () => {
  assert.notEqual(hashToken('abc'), 'abc');
  assert.equal(hashToken('abc'), hashToken('abc'));
  assert.equal(hashToken('abc').length, 64);
});

test('a valid session token signs the user in', async () => {
  const res = await buildApp({ db: fakeDb() }).inject({ method: 'GET', url: '/me', headers: { authorization: 'Bearer good' } });
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().username, 'sam');
});

test('an unknown token is rejected with 401', async () => {
  const res = await buildApp({ db: fakeDb() }).inject({ method: 'GET', url: '/me', headers: { authorization: 'Bearer nope' } });
  assert.equal(res.statusCode, 401);
});

test('an expired session is rejected with 401 and a clear message', async () => {
  const res = await buildApp({ db: fakeDb() }).inject({ method: 'GET', url: '/me', headers: { authorization: 'Bearer old' } });
  assert.equal(res.statusCode, 401);
  assert.match(res.json().error, /expired/);
});

test('the X-Username shortcut is OFF unless explicitly enabled', async () => {
  const off = await buildApp({ db: fakeDb() }).inject({ method: 'GET', url: '/me', headers: { 'x-username': 'sam' } });
  assert.equal(off.statusCode, 401);
  const on = await buildApp({ db: fakeDb(), allowUsernameHeader: true }).inject({ method: 'GET', url: '/me', headers: { 'x-username': 'sam' } });
  assert.equal(on.statusCode, 200);
});

test('login without a password returns 400', async () => {
  const res = await buildApp({ db: fakeDb() }).inject({ method: 'POST', url: '/auth/login', payload: { username: 'sam' } });
  assert.equal(res.statusCode, 400);
});

test('logout always returns 204, even without a token', async () => {
  const res = await buildApp({ db: fakeDb() }).inject({ method: 'POST', url: '/auth/logout' });
  assert.equal(res.statusCode, 204);
});

test('the browser is allowed to send PATCH and DELETE (CORS)', async () => {
  const res = await buildApp({ db: fakeDb() }).inject({
    method: 'OPTIONS', url: '/claims/1',
    headers: { origin: 'http://localhost:3000', 'access-control-request-method': 'DELETE' },
  });
  assert.match(res.headers['access-control-allow-methods'], /PATCH/);
  assert.match(res.headers['access-control-allow-methods'], /DELETE/);
});
