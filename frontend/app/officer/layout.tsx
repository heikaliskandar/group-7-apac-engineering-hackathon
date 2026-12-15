import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";

/** Every /officer page is for signed-in claims officers. */
export default function OfficerLayout({ children }: { children: ReactNode }) {
  return <AppShell roles={["OFFICER"]}>{children}</AppShell>;
}
