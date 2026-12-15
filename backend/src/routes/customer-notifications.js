// Customer notifications: what officers did on the customer's claims.
// Built from status_history (no separate notifications table), so they always match
// what really happened. The frontend polls GET /me/notifications, e.g. every 30 seconds.
import { requireUser } from '../auth.js';
import { HttpError } from '../errors.js';
import { statusEvent } from '../tracking.js';

export function toNotification(row, readAt) {
  const event = statusEvent(row);
  return {
    id: String(row.id), // the status_history id
    claimId: String(row.claim_id),
    claimTitle: row.incident_type,
    status: row.to_status,
    title: event.title,
    message: event.description,
    actionRequired: row.to_status === 'INFO_REQUESTED' && row.claim_status === 'INFO_REQUESTED',
    at: row.created_at,
    // Read if covered by "Mark all read", or opened on its own (notification_reads).
    read: Boolean(row.read_one) || (readAt != null && new Date(row.created_at) <= new Date(readAt)),
  };
}

const listSchema = {
  querystring: {
    type: 'object',
    properties: { limit: { type: 'integer', minimum: 1, maximum: 50, default: 20 } },
  },
};

const readSchema = {
  body: {
    type: ['object', 'null'],
    properties: {
      // Optional: mark as read only up to the newest notification the user actually saw
      // (the `at` of the first item). Without it, everything up to now is marked read.
      upTo: { type: 'string', format: 'date-time' },
    },
  },
};

// Officer actions on this customer's claims. Postgres keeps microseconds but JSON times
// only have milliseconds, so compare at millisecond precision.
const OFFICER_EVENTS = `
  FROM status_history h
  JOIN claims c ON c.id = h.claim_id
  JOIN users u ON u.id = h.actor_id
  WHERE c.customer_id = $1 AND h.actor_role = 'OFFICER'`;
const READ_ONE = `EXISTS (SELECT 1 FROM notification_reads r WHERE r.user_id = $1 AND r.history_id = h.id)`;
const IS_UNREAD = `($2::timestamptz IS NULL OR date_trunc('milliseconds', h.created_at) > $2) AND NOT ${READ_ONE}`;

const readOneSchema = {
  params: { type: 'object', properties: { id: { type: 'integer', minimum: 1 } }, required: ['id'] },
};

export default async function customerNotificationRoutes(app, { db }) {
  const customerOnly = requireUser(db, 'CUSTOMER');

  async function unreadCount(userId, readAt) {
    const { rows } = await db.query(`SELECT count(*)::int AS n ${OFFICER_EVENTS} AND ${IS_UNREAD}`, [userId, readAt]);
    return rows[0].n;
  }

  // Newest first, with an unread count for the bell badge.
  app.get('/me/notifications', { schema: listSchema, preHandler: customerOnly }, async (request) => {
    const user = request.user;
    const readAt = user.notifications_read_at;
    const { rows } = await db.query(
      `SELECT h.*, u.full_name AS actor_name, c.incident_type, c.status AS claim_status,
              ${READ_ONE} AS read_one
       ${OFFICER_EVENTS}
       ORDER BY h.created_at DESC, h.id DESC
       LIMIT $2`,
      [user.id, request.query.limit],
    );
    return {
      unreadCount: await unreadCount(user.id, readAt),
      items: rows.map((row) => toNotification(row, readAt)),
    };
  });

  // Mark notifications as read (when the user opens the bell).
  app.post('/me/notifications/read', { schema: readSchema, preHandler: customerOnly }, async (request) => {
    const upTo = request.body?.upTo ?? null;
    // Never move the "read" mark backwards, and never past now.
    const { rows } = await db.query(
      `UPDATE users
       SET notifications_read_at = GREATEST(COALESCE(notifications_read_at, '-infinity'), LEAST(COALESCE($2::timestamptz, now()), now()))
       WHERE id = $1
       RETURNING notifications_read_at`,
      [request.user.id, upTo],
    );
    return { unreadCount: await unreadCount(request.user.id, rows[0].notifications_read_at) };
  });

  // Mark one notification as read (when the customer opens it). Only officer actions on
  // their own claims count; anything else is "not found" so ids can't be probed.
  app.post('/me/notifications/:id/read', { schema: readOneSchema, preHandler: customerOnly }, async (request) => {
    const user = request.user;
    const { rowCount } = await db.query(
      `INSERT INTO notification_reads (user_id, history_id)
       SELECT $1, h.id ${OFFICER_EVENTS} AND h.id = $2
       ON CONFLICT DO NOTHING`,
      [user.id, request.params.id],
    );
    if (rowCount === 0) {
      const { rows } = await db.query(`SELECT 1 ${OFFICER_EVENTS} AND h.id = $2`, [user.id, request.params.id]);
      if (rows.length === 0) throw new HttpError(404, `Notification ${request.params.id} not found`);
    }
    return { unreadCount: await unreadCount(user.id, user.notifications_read_at) };
  });
}
