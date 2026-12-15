import { describe, expect, it } from "vitest";
import type { ClaimDetail, ClaimStatus, HistoryEntry } from "@/lib/claims/types";
import { notificationsFor, officerNotificationsFor, officerUpdate } from "./messages";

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

describe("officerNotificationsFor", () => {
  const officerClaim = (
    id: string,
    status: ClaimStatus,
    assignedOfficerId: string | null,
    history: HistoryEntry[],
    extra: Partial<ClaimDetail> = {},
  ) =>
    ({
      id,
      incidentType: "Windscreen damage",
      contactName: "Sam Tan",
      location: "Mid Valley",
      priority: "LOW",
      status,
      assignedOfficerId,
      history: history.map((item) => ({ ...item, claimId: id })),
      replies: [],
      ...extra,
    }) as ClaimDetail;

  it("tells every officer about a claim nobody has taken, flagged until it is", () => {
    const fresh = officerClaim("1", "SUBMITTED", null, [
      entry("1", "SUBMITTED", "CUSTOMER", "2026-12-09T00:00:00Z"),
    ]);
    const [item] = officerNotificationsFor("2", [fresh], null);
    expect(item).toMatchObject({
      claimId: "1",
      title: "New claim",
      message: "Sam Tan reported this at Mid Valley.",
      actionRequired: true,
      read: false,
    });
    expect(officerNotificationsFor("3", [{ ...fresh, priority: "HIGH" }], null)[0]?.title).toBe(
      "New high-priority claim",
    );
  });

  it("only tells the assigned officer about replies and withdrawals, never officer actions", () => {
    const replied = officerClaim(
      "3",
      "IN_REVIEW",
      "2",
      [
        entry("1", "SUBMITTED", "CUSTOMER", "2026-12-09T00:00:00Z"),
        entry("2", "IN_REVIEW", "OFFICER", "2026-12-10T00:00:00Z"),
        entry("3", "INFO_REQUESTED", "OFFICER", "2026-12-11T00:00:00Z", "Send a photo."),
        entry("4", "IN_REVIEW", "CUSTOMER", "2026-12-12T00:00:00Z"),
      ],
      {
        replies: [
          {
            id: "r1",
            claimId: "3",
            authorId: "1",
            message: "Photo attached.",
            createdAt: "2026-12-12T00:00:00Z",
          },
        ],
      },
    );
    const items = officerNotificationsFor("2", [replied], "2026-12-10T00:00:00Z");
    expect(items.map((item) => [item.title, item.read])).toEqual([
      ["Customer replied", false],
      ["New claim", true],
    ]);
    expect(items[0]).toMatchObject({ message: "Photo attached.", actionRequired: true });
    expect(officerNotificationsFor("3", [replied], null)).toEqual([]);

    const withdrawn = officerClaim("5", "WITHDRAWN", "2", [
      entry("9", "WITHDRAWN", "CUSTOMER", "2026-12-13T00:00:00Z", "Settled privately."),
    ]);
    expect(officerNotificationsFor("2", [withdrawn], null)[0]).toMatchObject({
      title: "Claim withdrawn",
      message: "Sam Tan withdrew this claim: Settled privately.",
      status: "WITHDRAWN",
      actionRequired: false,
    });
  });
});
