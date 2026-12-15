// The customer changes their own claim:
//   PATCH  /claims/:id  edit details, only while SUBMITTED (before an officer picks it up),
//                       so the officer never reviews something that keeps changing
//   DELETE /claims/:id  withdraw it, any time BEFORE the decision (SUBMITTED, IN_REVIEW,
//                       INFO_REQUESTED). The claim is KEPT with status WITHDRAWN (audit trail).
// Otherwise both return 409.
import { summarizeClaim } from '../ai-summary.js';
import { requireUser } from '../auth.js';
import { CLAIM_FIELD_COLUMNS, CLAIM_FIELD_SCHEMAS, assertNotFuture, clean } from '../claim-fields.js';
import { withTransaction } from '../db.js';
import { HttpError } from '../errors.js';
import { STATUS, canTransition } from '../status.js';
import { loadClaimDetail } from './claim-detail.js';

const idParams = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'integer', minimum: 1 } },
};

const editSchema = {
  params: idParams,
  body: {
    type: 'object',
    minProperties: 1,
    additionalProperties: false,
    properties: CLAIM_FIELD_SCHEMAS,
  },
};

const withdrawSchema = {
  params: idParams,
  body: {
    type: ['object', 'null'],
    properties: { reason: { type: 'string', maxLength: 1000 } },
  },
};

// Locks the claim row and checks it belongs to this customer.
async function lockOwnClaim(client, id, user) {
  const { rows } = await client.query('SELECT customer_id, status FROM claims WHERE id = $1 FOR UPDATE', [id]);
  if (rows.length === 0 || rows[0].customer_id !== user.id) throw new HttpError(404, `Claim ${id} not found`);
  return rows[0];
}

export default async function customerClaimChangeRoutes(app, { db, summarize }) {
  const customerOnly = requireUser(db, 'CUSTOMER');

  app.patch('/claims/:id', { schema: editSchema, preHandler: customerOnly }, async (request) => {
    const { id } = request.params;
    const body = request.body;
    assertNotFuture(body.incidentDate, HttpError);

    // Only known fields reach the SQL (Fastify already removed anything else).
    const columns = Object.keys(body).map((field) => CLAIM_FIELD_COLUMNS[field]);
    const values = Object.values(body).map(clean);

    await withTransaction(db, async (client) => {
      const claim = await lockOwnClaim(client, id, request.user);
      if (claim.status !== STATUS.SUBMITTED) {
        throw new HttpError(409, `Claim ${id} is ${claim.status} and can no longer be changed`);
      }
      const set = columns.map((column, i) => `${column} = $${i + 2}`).join(', ');
      await client.query(`UPDATE claims SET ${set}, updated_at = now() WHERE id = $1`, [id, ...values]);
      await client.query(
        'INSERT INTO claim_edits (claim_id, author_id, changed_fields) VALUES ($1, $2, $3)',
        [id, request.user.id, columns],
      );
    });

    // The description or answers may have changed: rewrite the AI summary in the background.
    if (summarize) summarizeClaim(db, summarize, id, request.log);
    return loadClaimDetail(db, id);
  });

  app.delete('/claims/:id', { schema: withdrawSchema, preHandler: customerOnly }, async (request) => {
    const { id } = request.params;
    const reason = request.body?.reason?.trim() || null;

    await withTransaction(db, async (client) => {
      const claim = await lockOwnClaim(client, id, request.user);
      if (!canTransition(claim.status, STATUS.WITHDRAWN)) {
        throw new HttpError(409, `Claim ${id} is ${claim.status} and can no longer be withdrawn`);
      }
      await client.query('UPDATE claims SET status = $2, updated_at = now() WHERE id = $1', [id, STATUS.WITHDRAWN]);
      await client.query(
        `INSERT INTO status_history (claim_id, from_status, to_status, actor_id, actor_role, reason)
         VALUES ($1, $2, $3, $4, 'CUSTOMER', $5)`,
        [id, claim.status, STATUS.WITHDRAWN, request.user.id, reason],
      );
    });

    // 200 with the claim (not 204): it still exists, now WITHDRAWN.
    return loadClaimDetail(db, id);
  });
}
