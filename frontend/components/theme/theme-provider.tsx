"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ReactNode } from "react";

/**
 * Light / dark theme. Adds the `dark` class to <html> (see globals.css) and remembers
 * the choice in localStorage, with no flash of the wrong theme on load.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      storageKey="claims-express.theme"
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
