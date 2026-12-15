"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Button } from "./button";

/**
 * Dialog built on the native <dialog> element: showModal() makes the rest of the page inert
 * (focus stays inside), Escape closes it, and focus returns to the button that opened it.
 * Bottom sheet on phones, centred on larger screens.
 */
export function Modal({
  open,
  title,
  onClose,
  size = "md",
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  /** "lg" for image previews. */
  size?: "md" | "lg";
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      // A click on the backdrop lands on the <dialog> itself, not its content.
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className={cn(
        "mx-auto mt-auto mb-0 max-h-[calc(100dvh-48px)] w-full max-w-none rounded-t-card bg-surface p-0 text-text shadow-card backdrop:bg-overlay backdrop:backdrop-blur-[2px] sm:m-auto sm:rounded-card",
        size === "md" ? "sm:w-[min(520px,calc(100vw-32px))]" : "sm:w-[min(960px,calc(100vw-32px))]",
      )}
    >
      {open && (
        <div className="px-5 pt-4 pb-6 sm:px-6">
          <header className="mb-4 flex items-center justify-between gap-3">
            <h2 id={titleId} className="min-w-0 text-lg wrap-anywhere">
              {title}
            </h2>
            <Button variant="ghost" size="icon" aria-label="Close" onClick={onClose}>
              <X className="size-5" aria-hidden="true" />
            </Button>
          </header>
          {children}
        </div>
      )}
    </dialog>
  );
}
