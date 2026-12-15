import { z } from "zod";
import { roleSchema } from "@/lib/users/types";

/**
 * Claim data shapes, as zod schemas. They mirror the backend's mappers
 * (backend/src/mappers.js: toClaim, toHistoryEntry, toReply) field for field.
 * The HTTP client parses responses with them, and the mock API builds the same shapes,
 * so the pages never know which one they are talking to.
 */

export const claimStatusSchema = z.enum([
  "SUBMITTED",
  "IN_REVIEW",
  "INFO_REQUESTED",
  "APPROVED",
  "REJECTED",
  /** The customer withdrew it before a decision was made. Final, kept for the audit trail. */
  "WITHDRAWN",
]);
export type ClaimStatus = z.infer<typeof claimStatusSchema>;

/** Worked out by the database from the three safety questions (see lib/claims/priority.ts). */
export const prioritySchema = z.enum(["HIGH", "LOW"]);
export type Priority = z.infer<typeof prioritySchema>;

export const damageSeveritySchema = z.enum(["MINOR", "MODERATE", "MAJOR"]);
export type DamageSeverity = z.infer<typeof damageSeveritySchema>;

export const claimSchema = z.object({
  id: z.string(),
  customerId: z.string(),
  contactName: z.string().nullish(),
  contactEmail: z.string().nullish(),
  contactPhone: z.string().nullish(),
  policyNumber: z.string().nullish(),
  vehiclePlate: z.string().nullish(),
  /** Plain-language label, e.g. "Car park collision" (see lib/claims/incident-types.ts). */
  incidentType: z.string(),
  /** ISO date-time. */
  incidentDate: z.string(),
  location: z.string(),
  description: z.string(),
  anyoneInjured: z.boolean(),
  carDrivable: z.boolean(),
  damageSeverity: damageSeveritySchema,
  priority: prioritySchema,
  status: claimStatusSchema,
  aiSummary: z.string().nullish(),
  assignedOfficerId: z.string().nullish(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Claim = z.infer<typeof claimSchema>;

/** One status change. History is append-only: entries are never edited or removed. */
export const historyEntrySchema = z.object({
  id: z.string(),
  claimId: z.string(),
  fromStatus: claimStatusSchema.nullable(),
  toStatus: claimStatusSchema,
  actor: z.object({ id: z.string(), role: roleSchema, name: z.string() }),
  reason: z.string().nullish(),
  createdAt: z.string(),
});
export type HistoryEntry = z.infer<typeof historyEntrySchema>;

/** A customer's answer to an officer's request for more information. */
export const replySchema = z.object({
  id: z.string(),
  claimId: z.string(),
  authorId: z.string(),
  message: z.string(),
  createdAt: z.string(),
});
export type ClaimReply = z.infer<typeof replySchema>;

/** GET /claims/:id: the claim with its photos, history (oldest first) and replies. */
export const claimDetailSchema = claimSchema.extend({
  photoUrls: z.array(z.string()),
  history: z.array(historyEntrySchema),
  replies: z.array(replySchema),
});
export type ClaimDetail = z.infer<typeof claimDetailSchema>;
