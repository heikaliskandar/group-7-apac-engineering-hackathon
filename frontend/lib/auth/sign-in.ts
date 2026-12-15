import { z } from "zod";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, type Role } from "./demo-accounts";

export const signInSchema = z.object({
  username: z.string().trim().min(1, "Enter your username."),
  password: z.string().min(1, "Enter your password."),
});

export type SignInValues = z.infer<typeof signInSchema>;

export type SignInResult = { ok: true; role: Role } | { ok: false; error: string };

export const INVALID_CREDENTIALS =
  "That username and password don't match. Check them and try again.";

/**
 * Mock sign-in against the demo accounts.
 * TODO(backend): replace the body with a call to the auth endpoint once it exists.
 * Keep the signature, so the form does not need to change.
 */
export async function signIn({ username, password }: SignInValues): Promise<SignInResult> {
  const account = DEMO_ACCOUNTS.find((demo) => demo.username === username.trim().toLowerCase());

  if (!account || password !== DEMO_PASSWORD) {
    return { ok: false, error: INVALID_CREDENTIALS };
  }
  return { ok: true, role: account.role };
}
