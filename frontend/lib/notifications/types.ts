import { z } from "zod";
import { claimStatusSchema } from "@/lib/claims/types";

/**
 * One officer action on one of the customer's claims, as GET /me/notifications returns it
 * (backend/src/routes/customer-notifications.js). The id is the status-history id.
 */
export const notificationSchema = z.object({
  id: z.string(),
  claimId: z.string(),
  /** The claim's incident type, e.g. "Windscreen damage". */
  claimTitle: z.string(),
  status: claimStatusSchema,
  title: z.string(),
  message: z.string(),
  /** True while the officer is still waiting for the customer's answer. */
  actionRequired: z.boolean(),
  /** ISO time of the officer's action. */
  at: z.string(),
  read: z.boolean(),
});
export type AppNotification = z.infer<typeof notificationSchema>;

/** Newest first, with the unread count for the bell's badge. */
export const notificationFeedSchema = z.object({
  unreadCount: z.number().int().nonnegative(),
  items: z.array(notificationSchema),
});
export type NotificationFeed = z.infer<typeof notificationFeedSchema>;
