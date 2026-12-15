import { requireUser } from '../auth.js';
import { HttpError } from '../errors.js';
import { toClaim, toHistoryEntry, toReply } from '../mappers.js';

// Loads a claim with its photos, history and replies. Used by both customers and officers.
export async function loadClaimDetail(db, id) {
  const { rows } = await db.query('SELECT * FROM claims WHERE id = $1', [id]);
  if (rows.length === 0) return null;

  const [photos, history, replies] = await Promise.all([
    db.query('SELECT url FROM claim_photos WHERE claim_id = $1 ORDER BY id', [id]),
    db.query(
      `SELECT h.*, u.full_name AS actor_name
       FROM status_history h JOIN users u ON u.id = h.actor_id
       WHERE h.claim_id = $1 ORDER BY h.created_at, h.id`,
      [id],
    ),
    db.query('SELECT * FROM claim_replies WHERE claim_id = $1 ORDER BY created_at, id', [id]),
  ]);

  return {
    ...toClaim(rows[0]),
    photoUrls: photos.rows.map((p) => p.url),
    history: history.rows.map(toHistoryEntry),
    replies: replies.rows.map(toReply),
  };
}

const idParams = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'integer', minimum: 1 } },
};

// GET /claims/:id – shared by both roles.
// Customers can only see their own claims; officers can see any claim.
export default async function claimDetailRoutes(app, { db }) {
  app.get('/claims/:id', { schema: { params: idParams }, preHandler: requireUser(db) }, async (request) => {
    const { id } = request.params;
    const claim = await loadClaimDetail(db, id);

    // A customer gets 404 (not 403) for someone else's claim, so they can't tell which ids exist.
    const notAllowed = request.user.role === 'CUSTOMER' && claim?.customerId !== String(request.user.id);
    if (!claim || notAllowed) throw new HttpError(404, `Claim ${id} not found`);

    return claim;
  });
}
