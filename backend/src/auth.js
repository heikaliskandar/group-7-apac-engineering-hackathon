import { createHash } from 'node:crypto';
import { HttpError } from './errors.js';

// Sessions store only a hash of the token, so a leaked database can't be used to sign in.
export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function bearerToken(request) {
  const header = request.headers.authorization ?? '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : null;
}

async function findSignedInUser(db, request) {
  const token = bearerToken(request);
  if (token) {
    const tokenHash = hashToken(token);
    const { rows } = await db.query(
      `SELECT u.*, s.expires_at AS session_expires_at, s.expires_at > now() AS session_active
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1`,
      [tokenHash],
    );
    if (rows.length === 0) throw new HttpError(401, 'Your session is not valid. Please sign in again.');
    if (!rows[0].session_active) throw new HttpError(401, 'Your session has expired. Please sign in again.');
    return rows[0];
  }

  // Developer shortcut (off by default): X-Username header instead of signing in.
  const username = request.headers['x-username'];
  if (username && request.server.allowUsernameHeader) {
    const { rows } = await db.query('SELECT * FROM users WHERE username = $1', [String(username).toLowerCase()]);
    if (rows.length === 0) throw new HttpError(401, `Unknown user "${username}"`);
    return rows[0];
  }

  throw new HttpError(401, 'Please sign in first (send Authorization: Bearer <token> from POST /auth/login)');
}

// preHandler for routes that need a signed-in user, optionally with a specific role.
export function requireUser(db, role) {
  return async function (request) {
    const user = await findSignedInUser(db, request);
    if (role && user.role !== role) throw new HttpError(403, `Only ${role} users can do this`);
    request.user = user;
  };
}
