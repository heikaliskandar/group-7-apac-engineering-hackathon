import { describe, expect, it } from "vitest";
import { toNotification } from "./messages";
import type { ClaimStatus, StatusChange } from "./types";

const change = (from: ClaimStatus | null, to: ClaimStatus, reason?: string): StatusChange => ({
  claimId: "CLM-1001",
  from,
  to,
  reason,
  at: "2026-12-15T03:00:00Z",
});

describe("toNotification", () => {
  it("tells the customer when an officer picks up the claim", () => {
    expect(toNotification(change("SUBMITTED", "IN_REVIEW"), "CUSTOMER")?.title).toBe(
      "An officer is reviewing your claim",
    );
  });

  it("flags an info request as action needed and shows the officer's question", () => {
    expect(
      toNotification(change("IN_REVIEW", "INFO_REQUESTED", "Send a photo."), "CUSTOMER"),
    ).toEqual({
      title: "We need more information",
      body: "Send a photo.",
      actionNeeded: true,
    });
  });

  it("shows the reason for a rejection", () => {
    expect(toNotification(change("IN_REVIEW", "REJECTED", "Not covered."), "CUSTOMER")?.body).toBe(
      "Not covered.",
    );
  });

  it("does not tell the customer about their own reply", () => {
    expect(toNotification(change("INFO_REQUESTED", "IN_REVIEW"), "CUSTOMER")).toBeNull();
  });

  it("tells the officer about new claims and customer replies only", () => {
    expect(toNotification(change(null, "SUBMITTED"), "OFFICER")?.title).toBe("New claim submitted");
    expect(toNotification(change("INFO_REQUESTED", "IN_REVIEW"), "OFFICER")?.title).toBe(
      "Customer replied",
    );
    expect(toNotification(change("SUBMITTED", "IN_REVIEW"), "OFFICER")).toBeNull();
    expect(toNotification(change("IN_REVIEW", "APPROVED"), "OFFICER")).toBeNull();
  });
});
