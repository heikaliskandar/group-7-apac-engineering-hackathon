import type { AppNotification, Role, StatusChange } from "./types";

/** The part of a notification that depends only on the status change. */
export type NotificationContent = Pick<AppNotification, "title" | "body" | "actionNeeded">;

/**
 * Decides who hears about a status change, and what they read.
 * Returns null when this role should not be notified (for example, Sam is not
 * told about his own reply, because he just sent it).
 *
 * Customer (Sam): officer picked up the claim, info requested, approved, rejected.
 * Officer: a new claim arrived, a customer answered an info request.
 */
export function toNotification(change: StatusChange, role: Role): NotificationContent | null {
  const { claimId, from, to, reason } = change;

  if (role === "CUSTOMER") {
    if (to === "IN_REVIEW" && from === "SUBMITTED") {
      return {
        title: "An officer is reviewing your claim",
        body: `Claim ${claimId} has been picked up.`,
        actionNeeded: false,
      };
    }
    if (to === "INFO_REQUESTED") {
      return {
        title: "We need more information",
        body: reason ?? `Please reply on claim ${claimId}.`,
        actionNeeded: true,
      };
    }
    if (to === "APPROVED") {
      return {
        title: "Your claim is approved",
        body: reason ?? `Claim ${claimId} was approved.`,
        actionNeeded: false,
      };
    }
    if (to === "REJECTED") {
      return {
        title: "Your claim was not approved",
        body: reason ?? `See claim ${claimId} for the reason.`,
        actionNeeded: false,
      };
    }
    return null;
  }

  // OFFICER
  if (to === "SUBMITTED" && from === null) {
    return {
      title: "New claim submitted",
      body: `Claim ${claimId} is waiting in the queue.`,
      actionNeeded: true,
    };
  }
  if (to === "IN_REVIEW" && from === "INFO_REQUESTED") {
    return {
      title: "Customer replied",
      body: reason ?? `Claim ${claimId} is back in review.`,
      actionNeeded: true,
    };
  }
  return null;
}
