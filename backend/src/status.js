// The claim status state machine from the README. The backend is the source of truth for it.
export const STATUS = {
  SUBMITTED: 'SUBMITTED',
  IN_REVIEW: 'IN_REVIEW',
  INFO_REQUESTED: 'INFO_REQUESTED',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  WITHDRAWN: 'WITHDRAWN', // the customer withdrew it before an officer picked it up
};

const ALLOWED = {
  SUBMITTED: ['IN_REVIEW', 'WITHDRAWN'],
  IN_REVIEW: ['INFO_REQUESTED', 'APPROVED', 'REJECTED'],
  INFO_REQUESTED: ['IN_REVIEW'],
  APPROVED: [],
  REJECTED: [],
  WITHDRAWN: [],
};

export function canTransition(from, to) {
  return (ALLOWED[from] ?? []).includes(to);
}

// Final statuses: nothing can change any more.
export function isFinal(status) {
  return (ALLOWED[status] ?? []).length === 0;
}
