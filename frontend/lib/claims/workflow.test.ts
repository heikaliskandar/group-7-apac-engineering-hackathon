import { describe, expect, it } from "vitest";
import type { ClaimStatus } from "./types";
import { availableActions, canTransition, isClosed } from "./workflow";

const ALL: ClaimStatus[] = [
  "SUBMITTED",
  "IN_REVIEW",
  "INFO_REQUESTED",
  "APPROVED",
  "REJECTED",
  "WITHDRAWN",
];

/** The allowed moves from the brief. Every other pair must be blocked. */
const ALLOWED = new Set([
  "SUBMITTED→IN_REVIEW",
  "SUBMITTED→WITHDRAWN",
  "IN_REVIEW→INFO_REQUESTED",
  "IN_REVIEW→APPROVED",
  "IN_REVIEW→REJECTED",
  "IN_REVIEW→WITHDRAWN",
  "INFO_REQUESTED→IN_REVIEW",
  "INFO_REQUESTED→WITHDRAWN",
]);

describe("status transitions", () => {
  for (const from of ALL) {
    for (const to of ALL) {
      const allowed = ALLOWED.has(`${from}→${to}`);
      it(`${allowed ? "allows" : "blocks"} ${from} → ${to}`, () => {
        expect(canTransition(from, to)).toBe(allowed);
      });
    }
  }

  it("treats Approved, Rejected and Withdrawn as closed", () => {
    expect(ALL.filter(isClosed)).toEqual(["APPROVED", "REJECTED", "WITHDRAWN"]);
  });
});

describe("availableActions", () => {
  const officer = { id: "o1", role: "OFFICER" as const };
  const otherOfficer = { id: "o2", role: "OFFICER" as const };
  const customer = { id: "c1", role: "CUSTOMER" as const };
  const claim = (status: ClaimStatus, assignedOfficerId?: string) => ({
    status,
    assignedOfficerId,
    customerId: "c1",
  });

  it("lets any officer take on a new claim", () => {
    expect(availableActions(claim("SUBMITTED"), officer)).toEqual(["TAKE_ON"]);
  });

  it("lets only the assigned officer request info or decide", () => {
    expect(availableActions(claim("IN_REVIEW", "o1"), officer)).toEqual([
      "REQUEST_INFO",
      "APPROVE",
      "REJECT",
    ]);
    expect(availableActions(claim("IN_REVIEW", "o1"), otherOfficer)).toEqual([]);
  });

  it("lets the owning customer reply only when info is requested", () => {
    expect(availableActions(claim("INFO_REQUESTED", "o1"), customer)).toEqual([
      "REPLY",
      "WITHDRAW",
    ]);
    expect(availableActions(claim("IN_REVIEW", "o1"), customer)).not.toContain("REPLY");
    expect(availableActions(claim("INFO_REQUESTED", "o1"), { id: "c2", role: "CUSTOMER" })).toEqual(
      [],
    );
  });

  it("lets the owning customer withdraw any time before the decision", () => {
    expect(availableActions(claim("SUBMITTED"), customer)).toEqual(["WITHDRAW"]);
    expect(availableActions(claim("IN_REVIEW", "o1"), customer)).toEqual(["WITHDRAW"]);
    expect(availableActions(claim("SUBMITTED"), { id: "c2", role: "CUSTOMER" })).toEqual([]);
  });

  it("never lets an officer withdraw a claim", () => {
    for (const status of ["SUBMITTED", "IN_REVIEW", "INFO_REQUESTED"] as const) {
      expect(availableActions(claim(status, "o1"), officer)).not.toContain("WITHDRAW");
    }
  });

  it("offers nothing on a closed claim", () => {
    for (const user of [officer, customer]) {
      expect(availableActions(claim("APPROVED", "o1"), user)).toEqual([]);
      expect(availableActions(claim("REJECTED", "o1"), user)).toEqual([]);
      expect(availableActions(claim("WITHDRAWN"), user)).toEqual([]);
    }
  });
});
