import { describe, expect, it } from "vitest";
import type { ClaimDetail, ClaimStatus, HistoryEntry } from "@/lib/claims/types";
import { notificationsFor, officerUpdate } from "./messages";

const entry = (
  id: string,
  toStatus: ClaimStatus,
  role: "CUSTOMER" | "OFFICER",
  createdAt: string,
  reason?: string,
): HistoryEntry => ({
  id,
  claimId: "3",
  fromStatus: null,
  toStatus,
  actor: {
    id: role === "OFFICER" ? "2" : "1",
    role,
    name: role === "OFFICER" ? "Officer Lee" : "Sam Tan",
  },
  reason,
  createdAt,
});

const claim = (status: ClaimStatus, history: HistoryEntry[]) =>
  ({ id: "3", incidentType: "Windscreen damage", status, history }) as ClaimDetail;

describe("officerUpdate (same wording as the backend)", () => {
  it("names the officer who picked the claim up", () => {
    expect(officerUpdate(entry("1", "IN_REVIEW", "OFFICER", "2026-12-10T00:00:00Z"))).toEqual({
      title: "Officer assigned",
      message: "Officer Lee is now reviewing your claim.",
    });
  });

  it("shows the officer's exact question or reason", () => {
    const asked = entry("2", "INFO_REQUESTED", "OFFICER", "2026-12-11T00:00:00Z", "Send a photo.");
    expect(officerUpdate(asked).message).toBe("Send a photo.");
  });
});

describe("notificationsFor", () => {
  const history = [
    entry("1", "SUBMITTED", "CUSTOMER", "2026-12-09T00:00:00Z"),
    entry("2", "IN_REVIEW", "OFFICER", "2026-12-10T00:00:00Z"),
    entry("3", "INFO_REQUESTED", "OFFICER", "2026-12-11T00:00:00Z", "Send a photo."),
  ];

  it("lists only officer actions, newest first, and flags an open question", () => {
    const items = notificationsFor([claim("INFO_REQUESTED", history)], null);
    expect(items.map((item) => item.title)).toEqual([
      "More information requested",
      "Officer assigned",
    ]);
    expect(items[0]).toMatchObject({
      claimTitle: "Windscreen damage",
      actionRequired: true,
      read: false,
    });
  });

  it("no longer asks for action once the customer has answered", () => {
    const answered = [...history, entry("4", "IN_REVIEW", "CUSTOMER", "2026-12-12T00:00:00Z")];
    expect(notificationsFor([claim("IN_REVIEW", answered)], null)[0]?.actionRequired).toBe(false);
  });

  it("marks items up to the read time as read", () => {
    const items = notificationsFor([claim("INFO_REQUESTED", history)], "2026-12-10T00:00:00Z");
    expect(items.map((item) => item.read)).toEqual([false, true]);
  });
});
