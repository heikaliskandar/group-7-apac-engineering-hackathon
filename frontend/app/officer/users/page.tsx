import type { Metadata } from "next";
import { UsersDirectory } from "@/components/users/users-directory";

export const metadata: Metadata = { title: "Users" };

export default function UsersPage() {
  return <UsersDirectory />;
}
