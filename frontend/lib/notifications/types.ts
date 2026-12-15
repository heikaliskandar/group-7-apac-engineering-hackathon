import type { Role } from "@/lib/auth/demo-accounts";

export type { Role };

/**
 * Claim statuses from the API contract in the root README.
 * TODO(api): import this from the shared API types once the API client lands.
 */
export type ClaimStatus = "SUBMITTED" | "IN_REVIEW" | "INFO_REQUESTED" | "APPROVED" | "REJECTED";

/** One status change on one claim: the raw event every notification starts from. */
export interface StatusChange {
  claimId: string;
  /** null when the claim was just created. */
  from: ClaimStatus | null;
  to: ClaimStatus;
  /** The officer's reason (info request, approval, rejection) or the customer's reply. */
  reason?: string;
  /** ISO 8601 time of the change. */
  at: string;
}

/** What the bell, the toast and the browser pop-up show. */
export interface AppNotification {
  id: string;
  claimId: string;
  title: string;
  body: string;
  at: string;
  /** True when the reader has to act (e.g. Sam must answer an info request). */
  actionNeeded: boolean;
  read: boolean;
}
