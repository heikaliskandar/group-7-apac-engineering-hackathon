import { HeroPanel } from "@/components/home/hero-panel";
import { SignInForm } from "@/components/home/sign-in-form";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { SITE } from "@/lib/site";

/**
 * Homepage: sign in as a customer or a claims officer.
 * Two columns on desktop (photo | form); photo on top on phones.
 * Fixed to the screen: the page itself never scrolls. On a very short screen only the form
 * column scrolls inside itself, so nothing is ever cut off.
 */
export default function HomePage() {
  return (
    <main className="flex h-dvh overflow-hidden sm:p-3 md:p-5">
      <div className="relative grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] gap-3 bg-surface p-2.5 sm:rounded-[22px] sm:p-3 sm:shadow-card md:grid-cols-2 md:grid-rows-1 md:gap-4 md:rounded-frame md:p-4">
        <HeroPanel />

        <section className="flex min-h-0 min-w-0 [scrollbar-width:thin] [scrollbar-color:var(--color-line)_transparent] flex-col overflow-y-auto overscroll-contain px-1.5 pb-2 sm:px-3 sm:pb-3 md:px-6 md:pt-4 md:pb-4">
          {/* On phones the toggle floats over the photo; on desktop it floats top-right of the
              form column, so it never pushes the form down. */}
          <ThemeToggle className="absolute top-4 right-4.5 z-10 text-white hover:enabled:bg-white/15 hover:enabled:text-white sm:top-5 sm:right-5.5 md:top-7 md:right-7 md:text-muted md:hover:enabled:bg-surface-2 md:hover:enabled:text-text" />

          <div className="mx-auto my-auto w-full max-w-90 py-4 md:my-auto md:mr-auto md:ml-[max(0px,calc(50%-230px))] md:py-6 md:[@media(max-height:720px)]:py-0">
            <SignInForm />
          </div>

          <footer className="mt-auto shrink-0 pt-2 text-center text-xs text-muted md:text-left">
            © {SITE.copyrightYear} {SITE.name} · Hackathon demo with fictional data
          </footer>
        </section>
      </div>
    </main>
  );
}
