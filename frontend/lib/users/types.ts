import { z } from "zod";

/**
 * People in the system. The schemas mirror the backend's `toProfile` (backend/src/mappers.js),
 * so the HTTP client can check responses and the forms can reuse the same rules.
 */

export const roleSchema = z.enum(["CUSTOMER", "OFFICER"]);
export type Role = z.infer<typeof roleSchema>;

export const ROLE_LABELS: Record<Role, string> = {
  CUSTOMER: "Customer",
  OFFICER: "Claims officer",
};

export const preferredContactSchema = z.enum(["EMAIL", "PHONE", "SMS"]);
export type PreferredContact = z.infer<typeof preferredContactSchema>;

export const PREFERRED_CONTACT_LABELS: Record<PreferredContact, string> = {
  EMAIL: "Email",
  PHONE: "Phone call",
  SMS: "Text message",
};

export const profileSchema = z.object({
  id: z.string(),
  username: z.string(),
  role: roleSchema,
  fullName: z.string(),
  email: z.string(),
  phone: z.string().nullish(),
  address: z.string().nullish(),
  // Customers only
  policyNumber: z.string().nullish(),
  vehiclePlate: z.string().nullish(),
  vehicleModel: z.string().nullish(),
  // Not in the backend yet (mock only): see the README "Follow-ups"
  preferredContact: preferredContactSchema.nullish(),
  team: z.string().nullish(),
});

export type Profile = z.infer<typeof profileSchema>;

/** The fields a person may change on /profile. Everything else is read-only. */
export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name.").max(100),
  email: z.email("Please enter an email address like name@example.com.").max(200),
  phone: z
    .string()
    .trim()
    .max(30, "Please keep the phone number under 30 characters.")
    .refine(
      (phone) => phone === "" || /^\+?[\d\s()-]{7,}$/.test(phone),
      "Please enter a phone number with digits only, like +60 12-345 6789.",
    ),
  preferredContact: preferredContactSchema.optional(),
});

export type ProfileUpdate = z.infer<typeof profileUpdateSchema>;
