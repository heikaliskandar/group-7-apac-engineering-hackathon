// Everything the CUSTOMER (claimant) does: see their details, submit a claim,
// list their claims, and reply when an officer asks for more information.
import { requireUser } from '../auth.js';
import { withTransaction } from '../db.js';
import { HttpError } from '../errors.js';
import { summarizeClaim } from '../ai-summary.js';
import { toClaim, toProfile } from '../mappers.js';
import { STATUS, canTransition } from '../status.js';
import { loadClaimDetail } from './claim-detail.js';

const text = (max) => ({ type: 'string', minLength: 1, maxLength: max, pattern: '\\S' });

const createClaimSchema = {
  body: {
    type: 'object',
    required: ['incidentType', 'incidentDate', 'location', 'description', 'anyoneInjured', 'carDrivable', 'damageSeverity'],
    properties: {
      // Personal details: the form pre-fills these from GET /me. If left out, we use the profile.
      contactName: text(100),
      contactEmail: { type: 'string', format: 'email', maxLength: 200 },
      contactPhone: text(30),
      policyNumber: text(50),
      vehiclePlate: text(20),

      // The incident: what, when, where
      incidentType: text(100),
      incidentDate: { type: 'string', format: 'date-time' },
      location: text(200),
      description: { type: 'string', minLength: 10, maxLength: 5000, pattern: '\\S' },

      // Priority questions (the database works out HIGH/LOW from these)
      anyoneInjured: { type: 'boolean' },
      carDrivable: { type: 'boolean' },
      damageSeverity: { type: 'string', enum: ['MINOR', 'MODERATE', 'MAJOR'] },
    },
  },
};

const replySchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: { id: { type: 'integer', minimum: 1 } },
  },
  body: {
    type: 'object',
    required: ['message'],
    properties: { message: { type: 'string', minLength: 1, maxLength: 5000, pattern: '\\S' } },
  },
};

export default async function customerRoutes(app, { db, summarize }) {
  const customerOnly = requireUser(db, 'CUSTOMER');

  // The signed-in customer's personal details, used to pre-fill the claim form.
  app.get('/me', { preHandler: customerOnly }, async (request) => toProfile(request.user));

  // The signed-in customer's own claims, newest first.
  app.get('/me/claims', { preHandler: customerOnly }, async (request) => {
    const { rows } = await db.query(
      'SELECT * FROM claims WHERE customer_id = $1 ORDER BY created_at DESC',
      [request.user.id],
    );
    return rows.map(toClaim);
  });

  // Submit a new claim.
  app.post('/claims', { schema: createClaimSchema, preHandler: customerOnly }, async (request, reply) => {
    const body = request.body;
    const user = request.user;

    if (new Date(body.incidentDate) > new Date()) {
      throw new HttpError(400, 'incidentDate cannot be in the future');
    }

    const claimId = await withTransaction(db, async (client) => {
      const { rows } = await client.query(
        `INSERT INTO claims (customer_id, contact_name, contact_email, contact_phone, policy_number, vehicle_plate,
                             incident_type, incident_date, location, description,
                             anyone_injured, car_drivable, damage_severity, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         RETURNING id`,
        [
          user.id,
          body.contactName?.trim() ?? user.full_name,
          body.contactEmail?.trim() ?? user.email,
          body.contactPhone?.trim() ?? user.phone,
          body.policyNumber?.trim() ?? user.policy_number,
          body.vehiclePlate?.trim() ?? user.vehicle_plate,
          body.incidentType.trim(),
          body.incidentDate,
          body.location.trim(),
          body.description.trim(),
          body.anyoneInjured,
          body.carDrivable,
          body.damageSeverity,
          STATUS.SUBMITTED,
        ],
      );
      await client.query(
        `INSERT INTO status_history (claim_id, from_status, to_status, actor_id, actor_role)
         VALUES ($1, NULL, $2, $3, 'CUSTOMER')`,
        [rows[0].id, STATUS.SUBMITTED, user.id],
      );
      return rows[0].id;
    });

    // Write the AI summary in the background: the customer doesn't wait for Claude,
    // and if it fails the claim is still saved (see ai-summary.js).
    if (summarize) summarizeClaim(db, summarize, claimId, request.log);

    return reply.code(201).send(await loadClaimDetail(db, claimId));
  });

  // Answer an officer's "Can you send us more information?" (INFO_REQUESTED -> IN_REVIEW).
  app.post('/claims/:id/replies', { schema: replySchema, preHandler: customerOnly }, async (request, reply) => {
    const { id } = request.params;
    const user = request.user;
    const message = request.body.message.trim();

    await withTransaction(db, async (client) => {
      const { rows } = await client.query('SELECT customer_id, status FROM claims WHERE id = $1 FOR UPDATE', [id]);
      if (rows.length === 0 || rows[0].customer_id !== user.id) throw new HttpError(404, `Claim ${id} not found`);

      const from = rows[0].status;
      if (!canTransition(from, STATUS.IN_REVIEW) || from !== STATUS.INFO_REQUESTED) {
        throw new HttpError(409, `You can only reply when more information is requested (claim is ${from})`);
      }

      await client.query('INSERT INTO claim_replies (claim_id, author_id, message) VALUES ($1, $2, $3)', [id, user.id, message]);
      await client.query('UPDATE claims SET status = $2, updated_at = now() WHERE id = $1', [id, STATUS.IN_REVIEW]);
      await client.query(
        `INSERT INTO status_history (claim_id, from_status, to_status, actor_id, actor_role, reason)
         VALUES ($1, $2, $3, $4, 'CUSTOMER', 'Customer replied with more information')`,
        [id, from, STATUS.IN_REVIEW, user.id],
      );
    });

    return reply.code(201).send(await loadClaimDetail(db, id));
  });
}
