// Turns a claim's raw history into a parcel-tracker view for the customer:
// a 3-step progress bar, what's happening now, and a timeline of everything (newest first).
import { CLAIM_FIELD_LABELS } from './claim-fields.js';
import { STATUS } from './status.js';

const NOW_MESSAGES = {
  SUBMITTED: {
    title: 'Waiting for a claims officer',
    description: 'We received your claim. An officer will pick it up soon; high-priority claims are handled first.',
  },
  IN_REVIEW: {
    title: 'An officer is reviewing your claim',
    description: 'You don\'t need to do anything right now. We will update you here.',
  },
  INFO_REQUESTED: {
    title: 'We need more information from you',
    description: 'Please reply to the officer\'s question below so we can continue.',
  },
  APPROVED: {
    title: 'Your claim is approved',
    description: 'Your claim has been approved.',
  },
  REJECTED: {
    title: 'Your claim was not approved',
    description: 'Your claim was reviewed and not approved. See the reason below.',
  },
  WITHDRAWN: {
    title: 'You withdrew this claim',
    description: 'This claim is closed and will not be reviewed. You can submit a new claim at any time.',
  },
};

// The 3 progress steps and which statuses mean each one has been reached.
function buildSteps(status, history) {
  const firstTime = (statuses) =>
    history.find((h) => statuses.includes(h.to_status))?.created_at ?? null;

  const isWithdrawn = status === STATUS.WITHDRAWN;
  const isClosed = status === STATUS.APPROVED || status === STATUS.REJECTED || isWithdrawn;
  const inReview = status === STATUS.IN_REVIEW || status === STATUS.INFO_REQUESTED;

  return [
    {
      key: 'SUBMITTED',
      label: 'Submitted',
      state: status === STATUS.SUBMITTED ? 'current' : 'done',
      at: firstTime([STATUS.SUBMITTED]),
    },
    {
      key: 'IN_REVIEW',
      label: status === STATUS.INFO_REQUESTED ? 'Waiting for you' : 'Being reviewed',
      // A claim withdrawn before review never reached this step
      state: inReview ? 'current' : isWithdrawn && !firstTime([STATUS.IN_REVIEW]) ? 'skipped' : isClosed ? 'done' : 'upcoming',
      at: firstTime([STATUS.IN_REVIEW]),
    },
    {
      key: 'DECISION',
      label: { APPROVED: 'Approved', REJECTED: 'Not approved', WITHDRAWN: 'Withdrawn' }[status] ?? 'Decision',
      state: isClosed ? 'done' : 'upcoming',
      at: firstTime([STATUS.APPROVED, STATUS.REJECTED, STATUS.WITHDRAWN]),
    },
  ];
}

// Also used by notifications, so the wording is the same in both places.
export function statusEvent(h) {
  const base = { at: h.created_at, type: 'STATUS', status: h.to_status, actorName: h.actor_name };
  switch (h.to_status) {
    case STATUS.SUBMITTED:
      return { ...base, title: 'Claim submitted', description: 'We received your claim.' };
    case STATUS.IN_REVIEW:
      return h.from_status === STATUS.INFO_REQUESTED
        ? { ...base, title: 'Back under review', description: 'The officer is reviewing the information you sent.' }
        : { ...base, title: 'Officer assigned', description: `${h.actor_name} is now reviewing your claim.` };
    case STATUS.INFO_REQUESTED:
      return { ...base, title: 'More information requested', description: h.reason ?? 'The officer needs more information.' };
    case STATUS.APPROVED:
      return { ...base, title: 'Claim approved', description: h.reason ?? 'Your claim has been approved.' };
    case STATUS.REJECTED:
      return { ...base, title: 'Claim not approved', description: h.reason ?? 'Your claim was not approved.' };
    case STATUS.WITHDRAWN:
      return { ...base, title: 'Claim withdrawn', description: h.reason ?? 'You withdrew this claim.' };
    default:
      return { ...base, title: h.to_status, description: h.reason ?? '' };
  }
}

/**
 * @param claim    the claims row
 * @param history  status_history rows (with actor_name), any order
 * @param replies  claim_replies rows
 * @param photos   claim_photos rows
 * @param edits    claim_edits rows (customer edits while SUBMITTED)
 */
export function buildTracking({ claim, history, replies, photos, edits = [] }) {
  const byTime = (a, b) => new Date(a.created_at) - new Date(b.created_at) || a.id - b.id;
  const sortedHistory = [...history].sort(byTime);

  // Photos uploaded together have the same timestamp: show them as one event.
  const photoGroups = new Map();
  for (const p of photos) {
    const key = new Date(p.created_at).toISOString();
    photoGroups.set(key, (photoGroups.get(key) ?? 0) + 1);
  }

  // Order of events that happen at the same moment: what the customer did comes before
  // the status change it caused (e.g. "You replied" then "Back under review").
  const ORDER = { REPLY: 0, PHOTOS: 0, EDIT: 0, STATUS: 1 };
  const timeline = [
    ...sortedHistory.map(statusEvent),
    ...replies.map((r) => ({ at: r.created_at, type: 'REPLY', title: 'You replied', description: r.message })),
    ...[...photoGroups].map(([at, count]) => ({
      at,
      type: 'PHOTOS',
      title: count === 1 ? 'You added a photo' : `You added ${count} photos`,
      description: '',
    })),
    ...edits.map((e) => ({
      at: e.created_at,
      type: 'EDIT',
      title: 'You updated your claim',
      description: `Changed: ${e.changed_fields.map((c) => CLAIM_FIELD_LABELS[c] ?? c).join(', ')}`,
    })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at) || ORDER[b.type] - ORDER[a.type]);

  const lastInfoRequest = sortedHistory.findLast((h) => h.to_status === STATUS.INFO_REQUESTED);

  return {
    claimId: String(claim.id),
    status: claim.status,
    priority: claim.priority,
    actionRequired: claim.status === STATUS.INFO_REQUESTED,
    now: {
      ...NOW_MESSAGES[claim.status],
      // When we're waiting for the customer, show exactly what the officer asked.
      question: claim.status === STATUS.INFO_REQUESTED ? lastInfoRequest?.reason ?? null : undefined,
    },
    steps: buildSteps(claim.status, sortedHistory),
    timeline,
  };
}
