import { describe, expect, it } from "vitest";
import { priorityFor, priorityReasons } from "./priority";
import type { Claim } from "./types";
import { compareByUrgency, daysWaiting, isStuck, summarise } from "./urgency";

const NOW = new Date("2026-12-15T12:00:00Z");

describe("priorityFor (same rule as the database)", () => {
  const calm = { anyoneInjured: false, carDrivable: true, damageSeverity: "MINOR" } as const;

  it("is LOW when nobody is hurt, the car drives and damage isn't major", () => {
    expect(priorityFor(calm)).toBe("LOW");
    expect(priorityFor({ ...calm, damageSeverity: "MODERATE" })).toBe("LOW");
    expect(priorityReasons(calm)).toEqual([]);
  });

  it("is HIGH for an injury, an undrivable car or major damage", () => {
    expect(priorityFor({ ...calm, anyoneInjured: true })).toBe("HIGH");
    expect(priorityFor({ ...calm, carDrivable: false })).toBe("HIGH");
    expect(priorityFor({ ...calm, damageSeverity: "MAJOR" })).toBe("HIGH");
    expect(
      priorityReasons({ anyoneInjured: true, carDrivable: false, damageSeverity: "MAJOR" }),
    ).toHaveLength(3);
  });
});

const claim = (overrides: Partial<Claim>): Claim => ({
  id: "1",
  customerId: "1",
  incidentType: "Road accident",
  incidentDate: "2026-12-01T00:00:00Z",
  location: "KL",
  description: "x",
  anyoneInjured: false,
  carDrivable: true,
  damageSeverity: "MINOR",
  priority: "LOW",
  status: "SUBMITTED",
  createdAt: "2026-12-10T00:00:00Z",
  updatedAt: "2026-12-10T00:00:00Z",
  ...overrides,
});

describe("urgency", () => {
  it("counts whole days since the last change and flags open claims stuck over 3 days", () => {
    expect(daysWaiting(claim({ updatedAt: "2026-12-11T11:00:00Z" }), NOW)).toBe(4);
    expect(isStuck(claim({ updatedAt: "2026-12-11T11:00:00Z" }), NOW)).toBe(true);
    expect(isStuck(claim({ updatedAt: "2026-12-11T11:00:00Z", status: "APPROVED" }), NOW)).toBe(
      false,
    );
    expect(isStuck(claim({ updatedAt: "2026-12-13T12:00:00Z" }), NOW)).toBe(false);
  });

  it("puts open before closed, HIGH before LOW, then the oldest first", () => {
    const claims = [
      claim({ id: "closed", status: "REJECTED", priority: "HIGH" }),
      claim({ id: "low-old", createdAt: "2026-12-01T00:00:00Z" }),
      claim({ id: "high-new", priority: "HIGH", createdAt: "2026-12-14T00:00:00Z" }),
      claim({ id: "high-old", priority: "HIGH", createdAt: "2026-12-02T00:00:00Z" }),
    ];
    expect(claims.sort(compareByUrgency).map((c) => c.id)).toEqual([
      "high-old",
      "high-new",
      "low-old",
      "closed",
    ]);
  });

  it("summarises to the first sentence", () => {
    expect(summarise("Rear bumper dented. No note left.")).toBe("Rear bumper dented.");
  });
});
