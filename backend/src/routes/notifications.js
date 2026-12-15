// Notifications for both roles, built from status_history (no separate notifications table),
// so they always match what really happened. The frontend polls GET /me/notifications,
// e.g. every 30 seconds.
//
// - Customers: what officers did on their claims.
// - Officers: what customers did (new claim, reply to a question, withdrawal) on the claims
//   assigned to them, or on claims nobody has taken yet (those go to every officer).
import { requireUser } from '../auth.js';
import { HttpError } from '../errors.js';
import { statusEvent } from '../tracking.js';

function isRead(row, readAt) {
  // Read if covered by "Mark all read", or opened on its own (notification_reads).
  return Boolean(row.read_one) || (readAt != null && new Date(row.created_at) <= new Date(readAt));
}

/** A customer's notification about an officer's action. */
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
    read: isRead(row, readAt),
  };
}

/** What an officer reads about a customer's action. */
export function officerUpdate(row) {
  const name = row.contact_name ?? 'The customer';
  switch (row.to_status) {
    case 'SUBMITTED':
      return {
        title: row.priority === 'HIGH' ? 'New high-priority claim' : 'New claim',
        message: `${name} reported this at ${row.location}.`,
        // Still waiting for an officer to pick it up
        actionRequired: row.claim_status === 'SUBMITTED',
      };
    case 'IN_REVIEW':
      return {
        title: 'Customer replied',
        message: row.reply_message ?? `${name} sent the information you asked for.`,
        // Waiting for the officer's next step
        actionRequired: row.claim_status === 'IN_REVIEW',
      };
    case 'WITHDRAWN':
      return {
        title: 'Claim withdrawn',
        message: row.reason ? `${name} withdrew this claim: ${row.reason}` : `${name} withdrew this claim.`,
        actionRequired: false,
      };
    default: {
      const event = statusEvent(row);
      return { title: event.title, message: event.description, actionRequired: false };
    }
  }
}

/** An officer's notification about a customer's action. */
export function toOfficerNotification(row, readAt) {
  return {
    id: String(row.id), // the status_history id
    claimId: String(row.claim_id),
    claimTitle: row.incident_type,
    status: row.claim_status,
    ...officerUpdate(row),
    at: row.created_at,
    read: isRead(row, readAt),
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

const readOneSchema = {
  params: { type: 'object', properties: { id: { type: 'integer', minimum: 1 } }, required: ['id'] },
};

// Which history rows each role is told about. $1 is always the signed-in user's id.
const EVENTS = {
  // Officer actions on this customer's claims.
  CUSTOMER: `
    FROM status_history h
    JOIN claims c ON c.id = h.claim_id
    JOIN users u ON u.id = h.actor_id
    WHERE c.customer_id = $1 AND h.actor_role = 'OFFICER'`,
  // Customer actions on claims assigned to this officer, or not assigned to anyone yet.
  OFFICER: `
    FROM status_history h
    JOIN claims c ON c.id = h.claim_id
    JOIN users u ON u.id = h.actor_id
    WHERE h.actor_role = 'CUSTOMER'
      AND h.to_status IN ('SUBMITTED', 'IN_REVIEW', 'WITHDRAWN')
      AND (c.assigned_officer_id = $1 OR c.assigned_officer_id IS NULL)`,
};

const READ_ONE = `EXISTS (SELECT 1 FROM notification_reads r WHERE r.user_id = $1 AND r.history_id = h.id)`;
// Postgres keeps microseconds but JSON times only have milliseconds, so compare at
// millisecond precision.
const IS_UNREAD = `($2::timestamptz IS NULL OR date_trunc('milliseconds', h.created_at) > $2) AND NOT ${READ_ONE}`;
// The customer's answer that came with a "replied" status change (same transaction).
const REPLY_MESSAGE = `(SELECT r.message FROM claim_replies r
                        WHERE r.claim_id = h.claim_id AND r.created_at <= h.created_at
                        ORDER BY r.created_at DESC, r.id DESC LIMIT 1)`;

export default async function notificationRoutes(app, { db }) {
  const signedIn = requireUser(db);

  async function unreadCount(user, readAt) {
    const { rows } = await db.query(`SELECT count(*)::int AS n ${EVENTS[user.role]} AND ${IS_UNREAD}`, [
      user.id,
      readAt,
    ]);
    return rows[0].n;
  }

  // Newest first, with an unread count for the bell badge.
  app.get('/me/notifications', { schema: listSchema, preHandler: signedIn }, async (request) => {
    const user = request.user;
    const readAt = user.notifications_read_at;
    const isOfficer = user.role === 'OFFICER';
    const { rows } = await db.query(
      `SELECT h.*, u.full_name AS actor_name, c.incident_type, c.status AS claim_status,
              c.contact_name, c.location, c.priority,
              ${isOfficer ? REPLY_MESSAGE : 'NULL'} AS reply_message,
              ${READ_ONE} AS read_one
       ${EVENTS[user.role]}
       ORDER BY h.created_at DESC, h.id DESC
       LIMIT $2`,
      [user.id, request.query.limit],
    );
    const toItem = isOfficer ? toOfficerNotification : toNotification;
    return {
      unreadCount: await unreadCount(user, readAt),
      items: rows.map((row) => toItem(row, readAt)),
    };
  });

  // Mark notifications as read ("Mark all read").
  app.post('/me/notifications/read', { schema: readSchema, preHandler: signedIn }, async (request) => {
    const upTo = request.body?.upTo ?? null;
    // Never move the "read" mark backwards, and never past now.
    const { rows } = await db.query(
      `UPDATE users
       SET notifications_read_at = GREATEST(COALESCE(notifications_read_at, '-infinity'), LEAST(COALESCE($2::timestamptz, now()), now()))
       WHERE id = $1
       RETURNING notifications_read_at`,
      [request.user.id, upTo],
    );
    return { unreadCount: await unreadCount(request.user, rows[0].notifications_read_at) };
  });

  // Mark one notification as read (when it is opened). Only the user's own notifications
  // count; anything else is "not found" so ids can't be probed.
  app.post('/me/notifications/:id/read', { schema: readOneSchema, preHandler: signedIn }, async (request) => {
    const user = request.user;
    const { rowCount } = await db.query(
      `INSERT INTO notification_reads (user_id, history_id)
       SELECT $1, h.id ${EVENTS[user.role]} AND h.id = $2
       ON CONFLICT DO NOTHING`,
      [user.id, request.params.id],
    );
    if (rowCount === 0) {
      const { rows } = await db.query(`SELECT 1 ${EVENTS[user.role]} AND h.id = $2`, [user.id, request.params.id]);
      if (rows.length === 0) throw new HttpError(404, `Notification ${request.params.id} not found`);
    }
    return { unreadCount: await unreadCount(user, user.notifications_read_at) };
  });
}
