"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface TabOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

/**
 * Underlined tabs that switch the TabPanel below them. Follows the ARIA tabs pattern:
 * Tab moves into the list, arrow keys (and Home/End) move between tabs.
 */
export function Tabs<T extends string>({
  id,
  options,
  value,
  onChange,
  label,
}: {
  /** Links the tabs to their TabPanel. */
  id: string;
  options: ReadonlyArray<TabOption<T>>;
  value: T;
  onChange: (value: T) => void;
  /** What the tabs choose between, for screen readers. */
  label: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  function onKeyDown(event: KeyboardEvent) {
    const index = options.findIndex((option) => option.value === value);
    const last = options.length - 1;
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % options.length
        : event.key === "ArrowLeft"
          ? (index - 1 + options.length) % options.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    onChange(options[next]!.value);
    listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="mb-5 flex [scrollbar-width:none] gap-1 overflow-x-auto border-b border-border"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            id={`${id}-tab-${option.value}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`${id}-panel`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex min-h-12 cursor-pointer items-center gap-2 border-b-2 px-4 font-semibold whitespace-nowrap",
              selected
                ? "border-ink text-heading"
                : "border-transparent text-muted hover:text-text",
            )}
          >
            {option.label}
            {option.count !== undefined && (
              <span className="rounded-full bg-surface-2 px-2 text-sm tabular-nums">
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** The content for the selected tab. */
export function TabPanel({
  id,
  value,
  children,
}: {
  id: string;
  value: string;
  children: ReactNode;
}) {
  return (
    <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${value}`}>
      {children}
    </div>
  );
}
