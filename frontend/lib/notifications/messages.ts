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

/**
 * What an officer reads about a customer's action. Same wording as the backend
 * (officerUpdate in backend/src/routes/notifications.js).
 */
export function customerUpdate(
  entry: HistoryEntry,
  claim: Pick<ClaimDetail, "status" | "contactName" | "location" | "priority" | "replies">,
): Pick<AppNotification, "title" | "message" | "actionRequired"> {
  const name = claim.contactName ?? "The customer";
  switch (entry.toStatus) {
    case "SUBMITTED":
      return {
        title: claim.priority === "HIGH" ? "New high-priority claim" : "New claim",
        message: `${name} reported this at ${claim.location}.`,
        // Still waiting for an officer to pick it up
        actionRequired: claim.status === "SUBMITTED",
      };
    case "IN_REVIEW": {
      // The answer that came with this "replied" change: the latest reply up to then.
      const reply = claim.replies
        .filter((item) => item.createdAt <= entry.createdAt)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      return {
        title: "Customer replied",
        message: reply?.message ?? `${name} sent the information you asked for.`,
        actionRequired: claim.status === "IN_REVIEW",
      };
    }
    case "WITHDRAWN":
      return {
        title: "Claim withdrawn",
        message: entry.reason
          ? `${name} withdrew this claim: ${entry.reason}`
          : `${name} withdrew this claim.`,
        actionRequired: false,
      };
    default:
      return { title: entry.toStatus, message: entry.reason ?? "", actionRequired: false };
  }
}

const OFFICER_EVENTS = new Set(["SUBMITTED", "IN_REVIEW", "WITHDRAWN"]);

/**
 * An officer's notifications: customer actions (new claim, reply, withdrawal) on claims
 * assigned to them, or not taken by anyone yet. Newest first. Used by the mock API.
 */
export function officerNotificationsFor(
  officerId: string,
  claims: ClaimDetail[],
  readAt: string | null,
  readIds: readonly string[] = [],
): AppNotification[] {
  return claims
    .filter((claim) => !claim.assignedOfficerId || claim.assignedOfficerId === officerId)
    .flatMap((claim) =>
      claim.history
        .filter((entry) => entry.actor.role === "CUSTOMER" && OFFICER_EVENTS.has(entry.toStatus))
        .map((entry) => ({
          id: entry.id,
          claimId: claim.id,
          claimTitle: claim.incidentType,
          // For officers: the claim's current status.
          status: claim.status,
          ...customerUpdate(entry, claim),
          at: entry.createdAt,
          read: readIds.includes(entry.id) || (readAt !== null && entry.createdAt <= readAt),
        })),
    )
    .sort((a, b) => b.at.localeCompare(a.at));
}
