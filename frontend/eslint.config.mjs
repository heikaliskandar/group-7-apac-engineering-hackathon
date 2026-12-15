import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import checkFile from "eslint-plugin-check-file";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Naming: every file and folder is kebab-case (sign-in-form.tsx, use-typewriter.ts).
  {
    files: ["**/*.{ts,tsx,mts,js,jsx,mjs}"],
    plugins: { "check-file": checkFile },
    rules: {
      "check-file/filename-naming-convention": [
        "error",
        { "**/*.{ts,tsx,mts,js,jsx,mjs}": "KEBAB_CASE" },
        // Lets "sign-in.test.ts" and "vitest.config.mts" through: only "sign-in" / "vitest" is checked.
        { ignoreMiddleExtensions: true },
      ],
      "check-file/folder-naming-convention": [
        "error",
        {
          // App Router folders may also be [id], (group) or @slot.
          "app/**/": "NEXT_JS_APP_ROUTER_CASE",
          "{components,hooks,lib}/**/": "KEBAB_CASE",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
