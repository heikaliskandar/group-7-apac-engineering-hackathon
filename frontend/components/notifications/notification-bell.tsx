"use client";

import { Bell } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useNotifications } from "@/hooks/use-notifications";
import { cn } from "@/lib/cn";
import { browserPopupsSupported, enableBrowserPopups } from "@/lib/notifications/browser-popup";
import { notificationSource, type NotificationSource } from "@/lib/notifications/source";
import type { AppNotification, Role } from "@/lib/notifications/types";
import { NotificationToasts } from "./notification-toast";

const TIME_FORMAT = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

/**
 * Self-contained notification bell: drop `<NotificationBell role="CUSTOMER" />`
 * into any page. It owns its dropdown, its toasts and the browser pop-up permission.
 * `role` is passed in because sign-in does not store the signed-in user yet.
 */
export function NotificationBell({
  role,
  source = notificationSource,
  className,
}: {
  role: Role;
  source?: NotificationSource;
  className?: string;
}) {
  const { items, toasts, unreadCount, markAllRead, dismissToast } = useNotifications(role, source);
  const [open, setOpen] = useState(false);
  // Only shown inside the dropdown, which never renders on the server, so reading
  // the browser permission here cannot cause a hydration mismatch.
  const [popupsOn, setPopupsOn] = useState(
    () => browserPopupsSupported() && Notification.permission === "granted",
  );
  const wrapper = useRef<HTMLDivElement>(null);

  // Close the dropdown on Escape or on a click outside it.
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    function onClick(event: MouseEvent) {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  async function turnOnPopups() {
    setPopupsOn((await enableBrowserPopups()) === "granted");
  }

  return (
    <div ref={wrapper} className={cn("relative inline-block", className)}>
      <Button
        variant="ghost"
        size="icon"
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
        className="relative"
      >
        <Bell className="size-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 grid min-w-4.5 place-items-center rounded-full bg-danger px-1 text-[11px] leading-4.5 font-bold text-white"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </Button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-card border border-border bg-surface shadow-card">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-base font-semibold">Notifications</h2>
            {unreadCount > 0 && (
              <Button variant="ghost" className="h-8 px-2" onClick={markAllRead}>
                Mark all read
              </Button>
            )}
          </div>

          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-muted">You&apos;re all caught up.</p>
          ) : (
            <ul className="max-h-96 divide-y divide-border overflow-y-auto">
              {items.map((item) => (
                <NotificationItem key={item.id} item={item} />
              ))}
            </ul>
          )}

          <div className="flex gap-2 border-t border-border p-3">
            {!popupsOn && browserPopupsSupported() && (
              <Button variant="outline" className="h-8 flex-1 px-2" onClick={turnOnPopups}>
                Turn on pop-ups
              </Button>
            )}
            {source.simulateNext && (
              <Button
                variant="outline"
                className="h-8 flex-1 px-2"
                onClick={() => source.simulateNext?.(role)}
              >
                Simulate update
              </Button>
            )}
          </div>
        </div>
      )}

      <NotificationToasts toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

function NotificationItem({ item }: { item: AppNotification }) {
  return (
    <li className={cn("flex gap-3 px-4 py-3", !item.read && "bg-primary-soft")}>
      {/* Warning dot for items that need the reader to act. */}
      <span
        aria-hidden="true"
        className={cn(
          "mt-1.5 size-2 shrink-0 rounded-full",
          item.actionNeeded ? "bg-warning" : "bg-transparent",
        )}
      />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-heading">{item.title}</p>
        <p className="mt-0.5 text-muted">{item.body}</p>
        <p className="mt-1 text-xs text-muted">
          {item.claimId} · <time dateTime={item.at}>{TIME_FORMAT.format(new Date(item.at))}</time>
        </p>
      </div>
    </li>
  );
}
