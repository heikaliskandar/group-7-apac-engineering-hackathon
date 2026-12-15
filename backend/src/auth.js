import { HttpError } from './errors.js';

// Demo sign-in only (real passwords are out of scope): the frontend sends the signed-in
// username in the X-Username header, and we load that user from the database.
export function requireUser(db, role) {
  return async function (request) {
    const username = request.headers['x-username'];
    if (!username) throw new HttpError(401, 'Missing X-Username header');

    const { rows } = await db.query('SELECT * FROM users WHERE username = $1', [String(username).toLowerCase()]);
    if (rows.length === 0) throw new HttpError(401, `Unknown user "${username}"`);
    if (role && rows[0].role !== role) throw new HttpError(403, `Only ${role} users can do this`);

    request.user = rows[0];
  };
}
