import { ArrowDown, TriangleAlert, type LucideIcon } from "lucide-react";
import type { BadgeTone } from "@/components/ui/badge";
import type { Claim, DamageSeverity, Priority } from "./types";

export const PRIORITY_META: Record<
  Priority,
  { label: string; tone: BadgeTone; icon: LucideIcon; rank: number }
> = {
  HIGH: { label: "High", tone: "danger", icon: TriangleAlert, rank: 2 },
  LOW: { label: "Low", tone: "neutral", icon: ArrowDown, rank: 1 },
};

export const DAMAGE_SEVERITY_LABELS: Record<DamageSeverity, string> = {
  MINOR: "Minor: scratches or small dents",
  MODERATE: "Moderate: a damaged part, like a light or a door",
  MAJOR: "Major: serious damage to several parts",
};

type PriorityAnswers = Pick<Claim, "anyoneInjured" | "carDrivable" | "damageSeverity">;

/**
 * HIGH if someone was hurt, the car can't be driven, or the damage is major. Otherwise LOW.
 * The same rule as the database's generated `priority` column (database/01-schema.sql);
 * the backend is the source of truth, the mock uses this copy.
 */
export function priorityFor(answers: PriorityAnswers): Priority {
  return answers.anyoneInjured || !answers.carDrivable || answers.damageSeverity === "MAJOR"
    ? "HIGH"
    : "LOW";
}

/** Why a claim is high priority, in plain words, for the officer. */
export function priorityReasons(answers: PriorityAnswers): string[] {
  const reasons: string[] = [];
  if (answers.anyoneInjured) reasons.push("Someone was hurt");
  if (!answers.carDrivable) reasons.push("The car can't be driven");
  if (answers.damageSeverity === "MAJOR") reasons.push("Major damage");
  return reasons;
}
