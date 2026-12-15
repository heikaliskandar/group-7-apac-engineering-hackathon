import { z } from "zod";
import { uploadedFileSchema } from "./documents";
import type { NewClaimValues } from "./new-claim-schema";
import { damageSeveritySchema } from "./types";

/**
 * Saves the "Report an incident" answers in the browser as the person goes,
 * so a refresh or a closed tab doesn't lose them. One draft per signed-in user.
 */

const KEY_PREFIX = "claims-express.claim-draft.";

const draftSchema = z.object({
  screen: z.number().int().min(0),
  values: z
    .object({
      incidentType: z.string(),
      incidentDate: z.string(),
      incidentTime: z.string(),
      location: z.string(),
      anyoneInjured: z.boolean(),
      carDrivable: z.boolean(),
      damageSeverity: damageSeveritySchema,
      description: z.string(),
      documents: z.array(uploadedFileSchema),
    })
    .partial(),
});

export interface ClaimDraft {
  screen: number;
  values: Partial<NewClaimValues>;
}

export function loadDraft(username: string): ClaimDraft | null {
  try {
    const raw = localStorage.getItem(KEY_PREFIX + username);
    if (!raw) return null;
    const parsed = draftSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveDraft(username: string, draft: ClaimDraft): void {
  try {
    localStorage.setItem(KEY_PREFIX + username, JSON.stringify(draft));
  } catch {
    // Storage full: the wizard still works, the draft just won't survive a refresh.
  }
}

export function clearDraft(username: string): void {
  localStorage.removeItem(KEY_PREFIX + username);
}
