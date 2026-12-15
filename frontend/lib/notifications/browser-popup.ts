import type { AppNotification } from "./types";

/** System pop-ups via the browser Notification API. No service worker, so they only fire while a tab is open. */

export function browserPopupsSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

/** Asks for permission. Browsers only allow this from a click, so call it from an event handler. */
export async function enableBrowserPopups(): Promise<NotificationPermission | "unsupported"> {
  if (!browserPopupsSupported()) return "unsupported";
  if (Notification.permission !== "default") return Notification.permission;
  return Notification.requestPermission();
}

/** Shows the pop-up if allowed. Fails silently otherwise: the in-app bell and toast still work. */
export function showBrowserPopup(notification: AppNotification): void {
  if (!browserPopupsSupported() || Notification.permission !== "granted") return;
  new Notification(notification.title, {
    body: notification.message || notification.claimTitle,
    tag: notification.id,
  });
}
