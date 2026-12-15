import Image from "next/image";
import { Logo } from "@/components/brand/logo";
import { SITE } from "@/lib/site";
import heroImage from "@/public/images/hero.webp";
import { TypewriterGreeting } from "./typewriter-greeting";

/** Left half of the homepage: photo, logo bar and the animated greeting. */
export function HeroPanel() {
  return (
    <section className="relative isolate h-[clamp(88px,22dvh,220px)] overflow-hidden rounded-card bg-[#0b0b0d] text-white md:h-auto md:min-h-0">
      <Image
        src={heroImage}
        alt=""
        fill
        sizes="(min-width: 768px) 50vw, 100vw"
        loading="eager"
        fetchPriority="high"
        placeholder="blur"
        className="object-cover object-top-left"
      />

      {/* Darken the top and bottom so the logo and greeting stay readable. */}
      <div className="absolute inset-0 z-1 bg-linear-to-b from-black/30 to-transparent to-30%" />
      <div className="absolute inset-0 z-1 bg-linear-to-b from-transparent from-50% to-black/80" />

      <header className="absolute inset-x-0 top-0 z-2 flex h-13 items-center bg-[#0b0b0d]/92 px-4.5 backdrop-blur-sm md:h-16 md:px-6">
        <Logo className="text-xl md:text-2xl" />
      </header>

      {/* Decorative: screen readers get the page heading instead. Hidden on short phone
          screens, where the photo is too small to hold it under the logo bar. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-5 bottom-5 z-2 md:inset-x-6.5 md:bottom-12 max-md:[@media(max-height:640px)]:hidden"
      >
        <TypewriterGreeting />
        <p className="mt-1.5 text-[13px] text-white/88 md:mt-3 md:text-[15px]">{SITE.tagline}</p>
      </div>
    </section>
  );
}
