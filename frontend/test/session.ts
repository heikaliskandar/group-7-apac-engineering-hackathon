import { MOCK_USERS } from "@/lib/api/mock/mock-users";
import { startSession } from "@/lib/auth/session";

/** Signs a seed user in for a test, e.g. signInAs("sam"), optionally with a backend token. */
export function signInAs(username: string, token?: string): void {
  const user = MOCK_USERS.find((candidate) => candidate.username === username);
  if (!user) throw new Error(`No seed user called ${username}`);
  startSession({ id: user.id, username, role: user.role, fullName: user.fullName, token });
}
