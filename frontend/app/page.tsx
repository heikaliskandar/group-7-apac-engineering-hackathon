import { HeroPanel } from "@/components/home/hero-panel";
import { SignInForm } from "@/components/home/sign-in-form";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { SITE } from "@/lib/site";

/**
 * Homepage: sign in as a customer or a claims officer.
 * Two columns on desktop (photo | form); photo on top on phones.
 */
export default function HomePage() {
  return (
    <main className="flex min-h-dvh sm:p-3 md:p-5">
      <div className="relative grid flex-1 grid-rows-[auto_1fr] gap-3 bg-surface p-2.5 sm:rounded-[22px] sm:p-3 sm:shadow-card md:grid-cols-2 md:grid-rows-1 md:gap-4 md:rounded-frame md:p-4">
        <HeroPanel />

        <section className="flex min-w-0 flex-col px-1.5 pb-2 sm:px-3 sm:pb-3 md:px-6 md:pt-3 md:pb-4">
          {/* On phones the toggle floats over the photo; on desktop it sits top-right of the form. */}
          <ThemeToggle className="absolute top-4 right-4.5 z-10 text-white hover:enabled:bg-white/15 hover:enabled:text-white sm:top-5 sm:right-5.5 md:static md:self-end md:text-muted md:hover:enabled:bg-surface-2 md:hover:enabled:text-text" />

          <div className="mx-auto w-full max-w-90 py-6 md:my-auto md:mr-auto md:ml-[max(0px,calc(50%-230px))] md:py-8">
            <SignInForm />
          </div>

          <footer className="mt-auto text-center text-xs text-muted md:text-left">
            © {SITE.copyrightYear} {SITE.name} · Hackathon demo with fictional data
          </footer>
        </section>
      </div>
    </main>
  );
}
