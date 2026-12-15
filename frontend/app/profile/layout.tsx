import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";

/** /profile is for everyone who is signed in, customers and officers alike. */
export default function ProfileLayout({ children }: { children: ReactNode }) {
  return <AppShell roles={["CUSTOMER", "OFFICER"]}>{children}</AppShell>;
}
