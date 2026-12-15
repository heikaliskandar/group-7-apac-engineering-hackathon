"use client";

import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Menu, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-current-user";
import { HOME_FOR_ROLE } from "@/lib/auth/demo-accounts";
import { api } from "@/lib/api";
import { endSession, type Session } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { ROUTES } from "@/lib/site";
import { ROLE_LABELS, type Role } from "@/lib/users/types";
import { NAV_FOR_ROLE } from "./nav-items";
import { NavLinks, SidebarNav } from "./sidebar-nav";

/**
 * Signed-in layout: dark sidebar, top bar and page content.
 * Only users whose role is in `roles` may see it; anyone else is sent to their own home page,
 * or to sign-in if nobody is signed in.
 *
 * The session lives in the browser, so the server renders the layout and the page's loading
 * state without a user; the name and menu appear once the browser has read the session.
 */
export function AppShell({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const router = useRouter();
  const session = useCurrentUser();
  const allowed = session.status === "signed-in" && roles.includes(session.user.role);

  useEffect(() => {
    if (session.status === "signed-out") router.replace(ROUTES.home);
    if (session.status === "signed-in" && !roles.includes(session.user.role)) {
      router.replace(HOME_FOR_ROLE[session.user.role]);
    }
  }, [session, roles, router]);

  if (session.status === "loading") {
    // With one possible role we can already draw its menu; otherwise wait for the session.
    return <ShellLayout role={roles.length === 1 ? roles[0] : undefined}>{children}</ShellLayout>;
  }
  if (!allowed) return null;
  return (
    <ShellLayout role={session.user.role} user={session.user}>
      {children}
    </ShellLayout>
  );
}

function ShellLayout({
  role,
  user,
  children,
}: {
  role?: Role;
  user?: Session;
  children: ReactNode;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);
  const navGroups = role ? NAV_FOR_ROLE[role] : [];
  const closeMenu = () => setMenuOpen(false);

  function signOut() {
    void api.signOut(); // ends the session on the server; we don't wait for it
    endSession();
    queryClient.clear();
    router.replace(ROUTES.home);
  }

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="fixed top-3 left-3 z-30 -translate-y-24 rounded-control bg-ink px-4 py-3 font-semibold text-on-ink focus-visible:translate-y-0"
      >
        Skip to content
      </a>

      <aside
        aria-label="Main navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-20 flex w-[min(290px,85vw)] flex-col bg-sidebar px-3.5 pt-2 pb-3.5 text-sidebar-text transition-[transform,visibility] duration-250",
          "lg:inset-y-5 lg:left-5 lg:w-64 lg:translate-x-0 lg:rounded-card lg:pt-0 dark:lg:border dark:lg:border-sidebar-border",
          menuOpen ? "visible translate-x-0" : "invisible -translate-x-[105%] lg:visible",
        )}
      >
        <div className="mb-2 flex h-14 flex-none items-center justify-between px-2">
          <Link
            href={role ? HOME_FOR_ROLE[role] : ROUTES.home}
            className="text-[22px] text-white"
            onClick={closeMenu}
          >
            <Logo />
          </Link>
          <button
            type="button"
            aria-label="Close menu"
            onClick={closeMenu}
            className="grid size-11 cursor-pointer place-items-center rounded-control text-white hover:bg-white/8 lg:hidden"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <Suspense fallback={<NavLinks groups={navGroups} />}>
          <SidebarNav groups={navGroups} onNavigate={closeMenu} />
        </Suspense>

        {user && (
          <div className="flex items-center gap-3 border-t border-white/10 px-1 pt-3.5">
            <Avatar name={user.fullName} />
            <div className="flex min-w-0 flex-1 flex-col leading-tight">
              <strong className="truncate text-white">{user.fullName}</strong>
              <span className="truncate text-sm text-sidebar-muted">{ROLE_LABELS[user.role]}</span>
            </div>
            <button
              type="button"
              aria-label="Sign out"
              title="Sign out"
              onClick={signOut}
              className="grid size-11 flex-none cursor-pointer place-items-center rounded-control hover:bg-white/8 hover:text-white focus-visible:outline-white"
            >
              <LogOut className="size-5" aria-hidden="true" />
            </button>
          </div>
        )}
      </aside>

      {/* Dims the page behind the open menu on phones and tablets. */}
      {menuOpen && (
        <div
          aria-hidden="true"
          onClick={closeMenu}
          className="fixed inset-0 z-15 bg-overlay backdrop-blur-[2px] lg:hidden"
        />
      )}

      <div className="min-w-0 p-3 lg:ml-74 lg:py-5 lg:pr-5 lg:pl-0">
        {/* Sticky band in the page colour: covers the gap above the bar, so content never shows
            above or through it while scrolling. */}
        <div className="sticky top-0 z-10 -mt-3 bg-page pt-3 pb-4 lg:-mt-5 lg:pt-5 lg:pb-5">
          <header className="flex h-14 items-center gap-1 rounded-card bg-surface px-2 shadow-card">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              className="lg:hidden"
              onClick={() => setMenuOpen(true)}
            >
              <Menu className="size-5" aria-hidden="true" />
            </Button>
            <Logo variant="onLight" className="ml-1 text-lg text-heading lg:hidden" />
            <span className="flex-1" />
            <ThemeToggle />
            {/* Only customers get notifications from the backend so far. */}
            {user?.role === "CUSTOMER" && <NotificationBell />}
            {user && (
              <Link
                href={ROUTES.profile}
                aria-label={`Your profile: ${user.fullName}`}
                className="flex min-h-11 items-center gap-2.5 rounded-control py-1 pr-2 pl-1 hover:bg-surface-2"
              >
                <Avatar name={user.fullName} />
                <span className="hidden flex-col leading-tight sm:flex">
                  <strong className="text-sm">{user.fullName}</strong>
                  <span className="text-sm text-muted">{ROLE_LABELS[user.role]}</span>
                </span>
              </Link>
            )}
          </header>
        </div>

        <main id="main" tabIndex={-1} className="px-0 pb-10 lg:px-4">
          {children}
        </main>
      </div>
    </div>
  );
}
