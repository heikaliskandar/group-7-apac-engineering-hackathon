import { requireUser } from '../auth.js';
import { withTransaction } from '../db.js';
import { HttpError } from '../errors.js';
import { STATUS, canTransition } from '../status.js';
import { toClaim, toProfile } from '../mappers.js';
import { loadClaimDetail } from './claim-detail.js';

const idParams = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'integer', minimum: 1 } },
};

const queueQuery = {
  type: 'object',
  properties: {
    sort: { type: 'string', enum: ['urgency'] },
    status: { type: 'string', enum: ['', ...Object.values(STATUS)] },
  },
};

const transitionBody = {
  type: 'object',
  required: ['to'],
  properties: {
    // WITHDRAWN is left out on purpose: only the customer can withdraw (DELETE /claims/:id).
    // IN_REVIEW is listed so moveClaim can explain (409) that it comes from assign or the reply.
    to: { type: 'string', enum: [STATUS.IN_REVIEW, STATUS.INFO_REQUESTED, STATUS.APPROVED, STATUS.REJECTED] },
    reason: { type: 'string', maxLength: 5000 },
  },
};

// Locks the claim, checks the state machine, updates the claim and appends the history row.
// All three happen in ONE transaction: if any step throws, nothing is saved.
async function moveClaim(db, { id, to, officer, reason, assign = false }) {
  await withTransaction(db, async (client) => {
    const { rows } = await client.query(
      'SELECT id, status, assigned_officer_id FROM claims WHERE id = $1 FOR UPDATE',
      [id],
    );
    if (rows.length === 0) throw new HttpError(404, `Claim ${id} not found`);
    const from = rows[0].status;

    if (assign) {
      if (from !== STATUS.SUBMITTED) throw new HttpError(409, `Cannot assign a claim that is ${from}`);
    } else {
      if (!canTransition(from, to)) throw new HttpError(409, `Cannot move claim from ${from} to ${to}`);
      if (to === STATUS.IN_REVIEW) {
        throw new HttpError(409, 'IN_REVIEW is set by assigning the claim or by the customer replying');
      }
      if (!reason) throw new HttpError(400, 'A reason is required');
      // Only the officer who took the claim on decides it.
      if (rows[0].assigned_officer_id !== officer.id) {
        throw new HttpError(403, 'Only the officer assigned to this claim can do this');
      }
    }

    await client.query(
      `UPDATE claims
       SET status = $2, assigned_officer_id = COALESCE($3, assigned_officer_id), updated_at = now()
       WHERE id = $1`,
      [id, to, assign ? officer.id : null],
    );
    await client.query(
      `INSERT INTO status_history (claim_id, from_status, to_status, actor_id, actor_role, reason)
       VALUES ($1, $2, $3, $4, 'OFFICER', $5)`,
      [id, from, to, officer.id, reason || null],
    );
  });
}

export default async function officerRoutes(app, { db }) {
  const officerOnly = requireUser(db, 'OFFICER');

  // GET /claims?sort=urgency&status= : HIGH priority first, then oldest first.
  app.get('/claims', { schema: { querystring: queueQuery }, preHandler: officerOnly }, async (request) => {
    const status = request.query.status || null;
    const { rows } = await db.query(
      `SELECT * FROM claims
       -- Withdrawn claims are closed by the customer: hidden unless asked for explicitly
       WHERE ($1::text IS NULL AND status <> 'WITHDRAWN') OR status = $1
       ORDER BY (priority = 'HIGH') DESC, created_at ASC, id ASC`,
      [status],
    );
    return rows.map(toClaim);
  });

  // GET /users : everyone in the system, for the officers' users page.
  app.get('/users', { preHandler: officerOnly }, async () => {
    const { rows } = await db.query('SELECT * FROM users ORDER BY role, full_name');
    return rows.map(toProfile);
  });

  // POST /claims/:id/assign : SUBMITTED -> IN_REVIEW, officer takes ownership.
  app.post('/claims/:id/assign', { schema: { params: idParams }, preHandler: officerOnly }, async (request) => {
    const { id } = request.params;
    await moveClaim(db, { id, to: STATUS.IN_REVIEW, officer: request.user, assign: true });
    return loadClaimDetail(db, id);
  });

  // POST /claims/:id/transition { to, reason } : INFO_REQUESTED / APPROVED / REJECTED.
  app.post(
    '/claims/:id/transition',
    { schema: { params: idParams, body: transitionBody }, preHandler: officerOnly },
    async (request) => {
      const { id } = request.params;
      const { to } = request.body;
      const reason = (request.body.reason ?? '').trim();
      await moveClaim(db, { id, to, officer: request.user, reason });
      return loadClaimDetail(db, id);
    },
  );
}