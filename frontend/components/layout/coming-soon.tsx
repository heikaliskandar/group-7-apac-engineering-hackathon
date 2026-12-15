import Link from "next/link";
import { ROUTES } from "@/lib/site";

/** Temporary page body for routes that are planned but not built yet. */
export function ComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="w-full max-w-md rounded-card bg-surface p-7 text-center shadow-card">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-2 text-muted">{description}</p>
        <Link
          href={ROUTES.home}
          className="mt-5 inline-block font-semibold text-primary hover:underline"
        >
          ← Back to sign in
        </Link>
      </div>
    </main>
  );
}
