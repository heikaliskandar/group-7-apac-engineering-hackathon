// Simple demo sign-in: username + password -> session token (expires after SESSION_HOURS).
import { randomBytes } from 'node:crypto';
import { hashToken, requireUser } from '../auth.js';
import { HttpError } from '../errors.js';

const loginSchema = {
  body: {
    type: 'object',
    required: ['username', 'password'],
    properties: {
      username: { type: 'string', minLength: 1, maxLength: 100 },
      password: { type: 'string', minLength: 1, maxLength: 200 },
    },
  },
};

const publicUser = (u) => ({ id: String(u.id), username: u.username, role: u.role, fullName: u.full_name });

export default async function authRoutes(app, { db, sessionHours }) {
  app.post('/auth/login', { schema: loginSchema }, async (request) => {
    const { username, password } = request.body;

    // The password check happens inside Postgres (pgcrypto bcrypt), so no hash is ever sent to Node.
    const { rows } = await db.query(
      `SELECT * FROM users
       WHERE username = $1 AND password_hash IS NOT NULL AND password_hash = crypt($2, password_hash)`,
      [username.trim().toLowerCase(), password],
    );
    // Same message whether the username or the password is wrong, so usernames can't be guessed.
    if (rows.length === 0) throw new HttpError(401, "That username and password don't match.");

    await db.query('DELETE FROM sessions WHERE expires_at < now()'); // tidy up old sessions

    const token = randomBytes(32).toString('base64url');
    const session = await db.query(
      `INSERT INTO sessions (token_hash, user_id, expires_at)
       VALUES ($1, $2, now() + make_interval(hours => $3))
       RETURNING expires_at`,
      [hashToken(token), rows[0].id, sessionHours],
    );

    return { token, expiresAt: session.rows[0].expires_at, user: publicUser(rows[0]) };
  });

  // Ends the session: the token stops working immediately. Always 204, even if it was already gone.
  app.post('/auth/logout', async (request, reply) => {
    const header = request.headers.authorization ?? '';
    if (header.startsWith('Bearer ')) {
      await db.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(header.slice(7).trim())]);
    }
    return reply.code(204).send();
  });

  // Who am I signed in as? (Any role.) Used by the frontend after a page reload.
  app.get('/auth/session', { preHandler: requireUser(db) }, async (request) => ({
    user: publicUser(request.user),
    expiresAt: request.user.session_expires_at ?? null,
  }));
}
