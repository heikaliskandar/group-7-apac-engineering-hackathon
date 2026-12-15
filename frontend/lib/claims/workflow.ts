import type { Role } from "@/lib/users/types";
import type { Claim, ClaimStatus } from "./types";

/**
 * The claim status flow, in one place.
 *
 *   Submitted → In Review ⇄ Info Requested
 *                   ↓
 *          Approved / Rejected
 *
 * The customer can also withdraw at any point before the decision (→ Withdrawn).
 *
 * The backend is the source of truth; this copy decides which buttons the UI shows
 * and lets the mock API reject impossible jumps (e.g. Submitted → Approved).
 */
export const TRANSITIONS: Record<ClaimStatus, readonly ClaimStatus[]> = {
  SUBMITTED: ["IN_REVIEW", "WITHDRAWN"],
  IN_REVIEW: ["INFO_REQUESTED", "APPROVED", "REJECTED", "WITHDRAWN"],
  INFO_REQUESTED: ["IN_REVIEW", "WITHDRAWN"],
  APPROVED: [],
  REJECTED: [],
  WITHDRAWN: [],
};

export function canTransition(from: ClaimStatus, to: ClaimStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Approved, Rejected and Withdrawn are final. */
export function isClosed(status: ClaimStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

/** Everything a user can do to a claim. Each action causes exactly one status change. */
export type ClaimAction = "TAKE_ON" | "REQUEST_INFO" | "APPROVE" | "REJECT" | "REPLY" | "WITHDRAW";

export const ACTION_TARGET: Record<ClaimAction, ClaimStatus> = {
  TAKE_ON: "IN_REVIEW",
  REQUEST_INFO: "INFO_REQUESTED",
  APPROVE: "APPROVED",
  REJECT: "REJECTED",
  REPLY: "IN_REVIEW",
  WITHDRAW: "WITHDRAWN",
};

/**
 * The actions a user may take on a claim right now.
 * - Officers take on new claims, then only the assigned officer can request info or decide.
 * - The customer who owns the claim replies when info is requested, and can withdraw it
 *   any time before the decision. Only the customer can withdraw, never an officer.
 */
export function availableActions(
  claim: Pick<Claim, "status" | "assignedOfficerId" | "customerId">,
  user: { id: string; role: Role },
): ClaimAction[] {
  if (user.role === "CUSTOMER") {
    const isOwner = claim.customerId === user.id;
    if (!isOwner || isClosed(claim.status)) return [];
    return claim.status === "INFO_REQUESTED" ? ["REPLY", "WITHDRAW"] : ["WITHDRAW"];
  }

  if (claim.status === "SUBMITTED") return ["TAKE_ON"];

  const isAssignedToMe = claim.assignedOfficerId === user.id;
  if (claim.status === "IN_REVIEW" && isAssignedToMe) {
    return ["REQUEST_INFO", "APPROVE", "REJECT"];
  }
  return [];
}
