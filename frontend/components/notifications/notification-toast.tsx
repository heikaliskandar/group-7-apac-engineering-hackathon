"use client";

import { X } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { AppNotification } from "@/lib/notifications/types";

const TOAST_MS = 6000;

/** Stack of short-lived toasts in the bottom-right corner. Screen readers announce each one. */
export function NotificationToasts({
  toasts,
  onDismiss,
}: {
  toasts: AppNotification[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
    >
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function Toast({ toast, onDismiss }: { toast: AppNotification; onDismiss: (id: string) => void }) {
  // Each toast removes itself after a few seconds.
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-card border border-border bg-surface p-4 shadow-card",
        toast.actionNeeded && "border-l-4 border-l-warning",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-heading">{toast.title}</p>
        <p className="mt-0.5 text-muted">{toast.body}</p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="size-7 shrink-0"
        aria-label="Dismiss"
        onClick={() => onDismiss(toast.id)}
      >
        <X className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}
