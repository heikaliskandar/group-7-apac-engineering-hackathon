"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import type { NavGroup } from "./nav-items";

/**
 * Sidebar links, highlighting the current page.
 * Reads the URL, so the shell renders it inside <Suspense> (required by Cache Components).
 */
export function SidebarNav({
  groups,
  onNavigate,
}: {
  groups: NavGroup[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return <NavLinks groups={groups} activeHref={pathname} onNavigate={onNavigate} />;
}

/** The links themselves. With no activeHref (the Suspense fallback) nothing is highlighted. */
export function NavLinks({
  groups,
  activeHref,
  onNavigate,
}: {
  groups: NavGroup[];
  activeHref?: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex-1 overflow-y-auto">
      {groups.map((group) => (
        <div key={group.title}>
          <span className="block px-3 pt-4 pb-2 text-xs font-semibold tracking-widest text-sidebar-muted uppercase">
            {group.title}
          </span>
          {group.items.map(({ href, label, icon: Icon }) => {
            const active = activeHref === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "mb-0.5 flex min-h-11 items-center gap-3 rounded-control px-3 whitespace-nowrap transition-colors",
                  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white",
                  active
                    ? "bg-white/10 font-semibold text-white"
                    : "text-sidebar-text hover:text-white",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
