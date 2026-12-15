import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";

/** Every /claims page is for signed-in customers. */
export default function CustomerLayout({ children }: { children: ReactNode }) {
  return <AppShell roles={["CUSTOMER"]}>{children}</AppShell>;
}
