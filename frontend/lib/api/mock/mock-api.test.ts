import { beforeEach, describe, expect, it } from "vitest";
import { endSession } from "@/lib/auth/session";
import type { CreateClaimInput } from "@/lib/claims/new-claim-schema";
import { signInAs } from "@/test/session";
import { ApiError } from "../api-error";
import { mockApi } from "./mock-api";
import { resetDb } from "./mock-db";

const INPUT: CreateClaimInput = {
  incidentType: "Car park collision",
  incidentDate: "2026-12-01T09:30:00.000Z",
  location: "Level 2 car park",
  description: "Someone reversed into my car while it was parked.",
  anyoneInjured: false,
  carDrivable: true,
  damageSeverity: "MINOR",
  photoUrls: ["/uploads/dent.jpg"],
};

async function newClaim(input: Partial<CreateClaimInput> = {}) {
  signInAs("sam");
  return mockApi.createClaim({ ...INPUT, ...input });
}

const status = (error: unknown) => (error as ApiError).status;

describe("mock API (mirrors backend/README.md)", () => {
  beforeEach(() => {
    resetDb();
    endSession();
  });

  it("serves the same seed data as the database", async () => {
    signInAs("sam");
    const mine = await mockApi.listMyClaims();
    expect(mine.map((claim) => claim.id)).toEqual(["1", "3", "4"]); // newest first
    expect(await mockApi.getProfile()).toMatchObject({
      id: "1",
      fullName: "Sam Tan",
      policyNumber: "POL-2026-00123",
    });
  });

  it("runs the whole flow and records every status change in history", async () => {
    const created = await newClaim();
    expect(created).toMatchObject({
      id: "7",
      status: "SUBMITTED",
      priority: "LOW",
      photoUrls: ["/uploads/dent.jpg"],
    });

    signInAs("officer1");
    await mockApi.performAction(created.id, { action: "TAKE_ON" });
    await mockApi.performAction(created.id, { action: "REQUEST_INFO", reason: "Any CCTV?" });

    signInAs("sam");
    await mockApi.replyToClaim(created.id, "Yes, security has it.");

    signInAs("officer1");
    const approved = await mockApi.performAction(created.id, {
      action: "APPROVE",
      reason: "Covered.",
    });

    expect(approved.status).toBe("APPROVED");
    expect(approved.assignedOfficerId).toBe("2");
    expect(approved.replies.map((reply) => reply.message)).toEqual(["Yes, security has it."]);
    expect(
      approved.history.map((entry) => [entry.fromStatus, entry.toStatus, entry.actor.name]),
    ).toEqual([
      [null, "SUBMITTED", "Sam Tan"],
      ["SUBMITTED", "IN_REVIEW", "Officer Lee"],
      ["IN_REVIEW", "INFO_REQUESTED", "Officer Lee"],
      ["INFO_REQUESTED", "IN_REVIEW", "Sam Tan"],
      ["IN_REVIEW", "APPROVED", "Officer Lee"],
    ]);
  });

  it("works out priority from the three questions, like the database", async () => {
    expect((await newClaim({ anyoneInjured: true })).priority).toBe("HIGH");
    expect((await newClaim({ carDrivable: false })).priority).toBe("HIGH");
    expect((await newClaim({ damageSeverity: "MAJOR" })).priority).toBe("HIGH");
    expect((await newClaim({ damageSeverity: "MODERATE" })).priority).toBe("LOW");
  });

  it("blocks impossible jumps with 409 (e.g. Submitted → Approved)", async () => {
    const created = await newClaim();
    signInAs("officer1");
    const error = await mockApi
      .performAction(created.id, { action: "APPROVE", reason: "Fine" })
      .catch((e: unknown) => e);
    expect(status(error)).toBe(409);
  });

  it("only lets a customer reply when information was requested (409)", async () => {
    const created = await newClaim();
    expect(status(await mockApi.replyToClaim(created.id, "Hello").catch((e: unknown) => e))).toBe(
      409,
    );
  });

  it("requires a reason for every decision (400)", async () => {
    signInAs("officer2");
    const error = await mockApi
      .performAction("6", { action: "REJECT", reason: "   " })
      .catch((e: unknown) => e);
    expect(status(error)).toBe(400);
  });

  it("only lets the assigned officer decide", async () => {
    signInAs("officer1"); // claim 6 belongs to officer2
    const error = await mockApi
      .performAction("6", { action: "APPROVE", reason: "OK" })
      .catch((e: unknown) => e);
    expect(status(error)).toBe(409);
  });

  it("hides other customers' claims (404) and officer endpoints from customers (403)", async () => {
    signInAs("sam");
    expect(status(await mockApi.getClaim("2").catch((e: unknown) => e))).toBe(404);
    expect(status(await mockApi.listClaims().catch((e: unknown) => e))).toBe(403);
  });

  it("rejects future incident dates (400)", async () => {
    const error = await newClaim({ incidentDate: "2999-01-01T00:00:00.000Z" }).catch(
      (e: unknown) => e,
    );
    expect(status(error)).toBe(400);
  });

  it("sorts the officer queue by urgency: open first, high priority, then oldest", async () => {
    signInAs("officer1");
    const queue = await mockApi.listClaims();
    expect(queue.map((claim) => claim.id)).toEqual(["2", "6", "3", "1", "4", "5"]);
  });

  it("saves profile changes and keeps policy details read-only", async () => {
    signInAs("sam");
    const saved = await mockApi.updateProfile({
      fullName: "Sam Tan Wei",
      email: "sam.tan@example.com",
      phone: "+60 12-000 0000",
      preferredContact: "SMS",
    });
    expect(saved).toMatchObject({
      fullName: "Sam Tan Wei",
      preferredContact: "SMS",
      policyNumber: "POL-2026-00123",
    });
  });

  it("refuses anyone who isn't signed in (401)", async () => {
    expect(status(await mockApi.listMyClaims().catch((e: unknown) => e))).toBe(401);
  });

  it("uploads a file and reports progress up to 100%", async () => {
    signInAs("sam");
    const progress: number[] = [];
    const file = new File(["%PDF"], "police report.pdf", { type: "application/pdf" });
    const uploaded = await mockApi.uploadFile(file, { onProgress: (p) => progress.push(p) });
    expect(uploaded).toMatchObject({
      url: "/uploads/police%20report.pdf",
      name: "police report.pdf",
    });
    expect(progress.at(-1)).toBe(100);
  });

  it("lets the customer withdraw a new claim, keeping it and its history", async () => {
    const created = await newClaim();
    const withdrawn = await mockApi.withdrawClaim(
      created.id,
      "Sorted it out with the other driver",
    );
    expect(withdrawn.status).toBe("WITHDRAWN");
    expect(withdrawn.history.at(-1)).toMatchObject({
      fromStatus: "SUBMITTED",
      toStatus: "WITHDRAWN",
      reason: "Sorted it out with the other driver",
    });
    expect(status(await mockApi.withdrawClaim(created.id).catch((e: unknown) => e))).toBe(409);
  });

  it("lets the customer withdraw while the claim is being reviewed, but not after the decision", async () => {
    signInAs("sam");
    expect((await mockApi.withdrawClaim("3")).status).toBe("WITHDRAWN"); // was INFO_REQUESTED
    expect(status(await mockApi.withdrawClaim("4").catch((e: unknown) => e))).toBe(409); // APPROVED
  });

  it("checks the demo password when signing in", async () => {
    expect(await mockApi.signIn("sam", "password")).toMatchObject({ identity: { id: "1" } });
    expect(await mockApi.signIn("sam", "wrong")).toBeNull();
  });

  it("lists the customer's officer updates and remembers what was read", async () => {
    signInAs("sam");
    const feed = await mockApi.getNotifications();
    expect(feed.unreadCount).toBeGreaterThan(0);
    expect(feed.items[0]).toMatchObject({
      claimId: "3",
      status: "INFO_REQUESTED",
      actionRequired: true,
    });

    const first = feed.items.find((item) => !item.read)!;
    expect(await mockApi.markNotificationRead(first.id)).toEqual({
      unreadCount: feed.unreadCount - 1,
    });
    const after = await mockApi.getNotifications();
    expect(after.items.find((item) => item.id === first.id)?.read).toBe(true);
    // Opening it twice doesn't count twice; an id that isn't one of mine is "not found".
    expect(await mockApi.markNotificationRead(first.id)).toEqual({
      unreadCount: feed.unreadCount - 1,
    });
    expect(status(await mockApi.markNotificationRead("999999").catch((e: unknown) => e))).toBe(404);

    expect(await mockApi.markNotificationsRead(feed.items[0]!.at)).toEqual({ unreadCount: 0 });
    expect((await mockApi.getNotifications()).items.every((item) => item.read)).toBe(true);

    // Officers get their own feed: customer actions, here Sam's new claim 1 (unassigned).
    signInAs("officer1");
    const officerFeed = await mockApi.getNotifications();
    expect(officerFeed.unreadCount).toBe(1);
    expect(officerFeed.items[0]).toMatchObject({ claimId: "1", title: "New claim" });
    // An officer can't mark a customer's notification read.
    expect(status(await mockApi.markNotificationRead(first.id).catch((e: unknown) => e))).toBe(404);
  });
});
