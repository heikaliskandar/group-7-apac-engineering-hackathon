import type { ClaimDetail, HistoryEntry } from "@/lib/claims/types";
import type { AppNotification } from "./types";

/**
 * What the customer reads about an officer's action. Same wording as the backend
 * (statusEvent in backend/src/tracking.js), so the mock and the real API read alike.
 */
export function officerUpdate(entry: HistoryEntry): Pick<AppNotification, "title" | "message"> {
  switch (entry.toStatus) {
    case "IN_REVIEW":
      return {
        title: "Officer assigned",
        message: `${entry.actor.name} is now reviewing your claim.`,
      };
    case "INFO_REQUESTED":
      return {
        title: "More information requested",
        message: entry.reason ?? "The officer needs more information.",
      };
    case "APPROVED":
      return {
        title: "Claim approved",
        message: entry.reason ?? "Your claim has been approved.",
      };
    case "REJECTED":
      return {
        title: "Claim not approved",
        message: entry.reason ?? "Your claim was not approved.",
      };
    default:
      return { title: entry.toStatus, message: entry.reason ?? "" };
  }
}

/**
 * The customer's notifications for their claims: every officer action, newest first.
 * `readAt` is when they last marked them all read (null if never); `readIds` are the ones
 * they opened one by one. Used by the mock API.
 */
export function notificationsFor(
  claims: ClaimDetail[],
  readAt: string | null,
  readIds: readonly string[] = [],
): AppNotification[] {
  return claims
    .flatMap((claim) =>
      claim.history
        .filter((entry) => entry.actor.role === "OFFICER")
        .map((entry) => ({
          id: entry.id,
          claimId: claim.id,
          claimTitle: claim.incidentType,
          status: entry.toStatus,
          ...officerUpdate(entry),
          actionRequired: entry.toStatus === "INFO_REQUESTED" && claim.status === "INFO_REQUESTED",
          at: entry.createdAt,
          read: readIds.includes(entry.id) || (readAt !== null && entry.createdAt <= readAt),
        })),
    )
    .sort((a, b) => b.at.localeCompare(a.at));
}
