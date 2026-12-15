// The claim status state machine from the README. The backend is the source of truth for it.
export const STATUS = {
  SUBMITTED: 'SUBMITTED',
  IN_REVIEW: 'IN_REVIEW',
  INFO_REQUESTED: 'INFO_REQUESTED',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
};

const ALLOWED = {
  SUBMITTED: ['IN_REVIEW'],
  IN_REVIEW: ['INFO_REQUESTED', 'APPROVED', 'REJECTED'],
  INFO_REQUESTED: ['IN_REVIEW'],
  APPROVED: [],
  REJECTED: [],
};

export function canTransition(from, to) {
  return (ALLOWED[from] ?? []).includes(to);
}
