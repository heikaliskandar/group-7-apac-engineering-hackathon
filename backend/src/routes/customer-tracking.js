// GET /claims/:id/tracking – the customer's parcel-tracker view of their own claim.
import { requireUser } from '../auth.js';
import { HttpError } from '../errors.js';
import { buildTracking } from '../tracking.js';

const idParams = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'integer', minimum: 1 } },
};

export default async function customerTrackingRoutes(app, { db }) {
  app.get(
    '/claims/:id/tracking',
    { schema: { params: idParams }, preHandler: requireUser(db, 'CUSTOMER') },
    async (request) => {
      const { id } = request.params;
      const { rows } = await db.query('SELECT * FROM claims WHERE id = $1', [id]);
      if (rows.length === 0 || rows[0].customer_id !== request.user.id) {
        throw new HttpError(404, `Claim ${id} not found`);
      }

      const [history, replies, photos, edits] = await Promise.all([
        db.query(
          `SELECT h.*, u.full_name AS actor_name
           FROM status_history h JOIN users u ON u.id = h.actor_id
           WHERE h.claim_id = $1`,
          [id],
        ),
        db.query('SELECT * FROM claim_replies WHERE claim_id = $1', [id]),
        db.query('SELECT * FROM claim_photos WHERE claim_id = $1', [id]),
        db.query('SELECT * FROM claim_edits WHERE claim_id = $1', [id]),
      ]);

      return buildTracking({
        claim: rows[0], history: history.rows, replies: replies.rows, photos: photos.rows, edits: edits.rows,
      });
    },
  );
}
