import { z } from "zod";
import { api } from "@/lib/api";
import type { Role } from "@/lib/users/types";
import { DEMO_PASSWORD } from "./demo-accounts";
import { startSession } from "./session";

export const signInSchema = z.object({
  username: z.string().trim().min(1, "Please enter your username."),
  password: z.string().min(1, "Please enter your password."),
});

export type SignInValues = z.infer<typeof signInSchema>;

export type SignInResult = { ok: true; role: Role } | { ok: false; error: string };

export const INVALID_CREDENTIALS =
  "That username and password don't match. Check them and try again.";

/**
 * DEMO sign-in. The backend has no login: it trusts the X-Username header. So we check the
 * shared demo password here and ask the API who the username belongs to.
 * TODO(backend): call the auth endpoint once it exists. Keep the signature.
 */
export async function signIn({ username, password }: SignInValues): Promise<SignInResult> {
  const key = username.trim().toLowerCase();
  if (password !== DEMO_PASSWORD) return { ok: false, error: INVALID_CREDENTIALS };

  const identity = await api.identify(key);
  if (!identity) return { ok: false, error: INVALID_CREDENTIALS };

  startSession({ ...identity, username: key });
  return { ok: true, role: identity.role };
}
