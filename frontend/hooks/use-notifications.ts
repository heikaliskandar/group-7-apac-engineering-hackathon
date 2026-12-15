"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { showBrowserPopup } from "@/lib/notifications/browser-popup";
import { toNotification } from "@/lib/notifications/messages";
import { notificationSource, type NotificationSource } from "@/lib/notifications/source";
import type { AppNotification, Role } from "@/lib/notifications/types";

/**
 * Listens to a notification source for one role and keeps the list (for the bell)
 * and the toasts currently on screen. Each new notification also tries a browser pop-up.
 */
export function useNotifications(role: Role, source: NotificationSource = notificationSource) {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [toasts, setToasts] = useState<AppNotification[]>([]);
  const counter = useRef(0);

  useEffect(
    () =>
      source.subscribe((change) => {
        const content = toNotification(change, role);
        if (!content) return;

        counter.current += 1;
        const notification: AppNotification = {
          ...content,
          id: `${change.claimId}-${counter.current}`,
          claimId: change.claimId,
          at: change.at,
          read: false,
        };
        setItems((prev) => [notification, ...prev]);
        setToasts((prev) => [...prev, notification]);
        showBrowserPopup(notification);
      }),
    [role, source],
  );

  const markAllRead = useCallback(
    () => setItems((prev) => prev.map((item) => ({ ...item, read: true }))),
    [],
  );
  const dismissToast = useCallback(
    (id: string) => setToasts((prev) => prev.filter((toast) => toast.id !== id)),
    [],
  );

  return {
    items,
    toasts,
    unreadCount: items.filter((item) => !item.read).length,
    markAllRead,
    dismissToast,
  };
}
