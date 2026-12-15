import { z } from "zod";
import { uploadedFileSchema } from "./documents";
import { damageSeveritySchema } from "./types";

export const DESCRIPTION_MIN = 20;
export const DESCRIPTION_MAX = 2000;

/** Today as yyyy-mm-dd in the user's time zone, for the date input's max. */
export function todayIso(now = new Date()): string {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

/** The date (and optional time) the person entered, as an ISO date-time for the API. */
export function toIncidentDateTime(date: string, time = ""): string {
  return new Date(`${date}T${time || "00:00"}`).toISOString();
}

/**
 * Everything the "Report an incident" wizard collects. Each step validates only its own
 * fields (see WIZARD_FIELDS), and the whole schema is checked again before submitting.
 * Error messages say what to do, not what went wrong.
 */
export const newClaimSchema = z.object({
  incidentType: z.string().min(1, "Please choose what happened."),
  incidentDate: z
    .string()
    .min(1, "Please add the date of the incident.")
    .refine((date) => date <= todayIso(), "The date can't be in the future. Please check it."),
  incidentTime: z.string(),
  location: z
    .string()
    .trim()
    .min(3, "Please tell us where it happened, like a street or car park name.")
    .max(200, "Please keep the location under 200 characters."),
  anyoneInjured: z.boolean({ error: "Please tell us if anyone was hurt." }),
  carDrivable: z.boolean({ error: "Please tell us if the car can still be driven." }),
  damageSeverity: z.enum(damageSeveritySchema.options, {
    error: "Please choose how bad the damage looks.",
  }),
  description: z
    .string()
    .trim()
    .min(
      DESCRIPTION_MIN,
      `Please describe what happened in a sentence or two (at least ${DESCRIPTION_MIN} characters).`,
    )
    .max(DESCRIPTION_MAX, `Please keep the description under ${DESCRIPTION_MAX} characters.`),
  documents: z.array(uploadedFileSchema),
});

/** The date and time together can't be in the future (checked when leaving the "When" step). */
export function isFutureIncident(date: string, time: string, now = new Date()): boolean {
  return Boolean(date) && new Date(toIncidentDateTime(date, time)) > now;
}

export type NewClaimValues = z.input<typeof newClaimSchema>;

/** A fresh wizard. The yes/no and severity answers start unanswered (undefined). */
export const EMPTY_NEW_CLAIM: Partial<NewClaimValues> = {
  incidentType: "",
  incidentDate: "",
  incidentTime: "",
  location: "",
  description: "",
  documents: [],
};

/** The body of POST /claims, as the backend expects it (backend/README.md). */
export const createClaimInputSchema = z.object({
  incidentType: z.string().min(1).max(100),
  incidentDate: z.string(),
  location: z.string().min(1).max(200),
  description: z.string().min(10).max(5000),
  anyoneInjured: z.boolean(),
  carDrivable: z.boolean(),
  damageSeverity: damageSeveritySchema,
  /** Photos to attach. Not part of POST /claims: the HTTP client sends them to POST /claims/:id/photos. */
  photoUrls: z.array(z.string()).optional(),
});
export type CreateClaimInput = z.infer<typeof createClaimInputSchema>;

/** Turns checked wizard answers into the API body. */
export function toCreateClaimInput(values: NewClaimValues): CreateClaimInput {
  return createClaimInputSchema.parse({
    incidentType: values.incidentType,
    incidentDate: toIncidentDateTime(values.incidentDate, values.incidentTime),
    location: values.location.trim(),
    description: values.description.trim(),
    anyoneInjured: values.anyoneInjured,
    carDrivable: values.carDrivable,
    damageSeverity: values.damageSeverity,
    photoUrls: values.documents.map((file) => file.url),
  });
}
