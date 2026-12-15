"use client";

import { useTypewriter } from "@/hooks/use-typewriter";

/** "Welcome" in languages spoken across the APAC markets we serve. */
const GREETINGS = ["Welcome", "Selamat datang", "Maligayang pagdating", "ยินดีต้อนรับ", "歡迎"];

export function TypewriterGreeting() {
  const text = useTypewriter(GREETINGS);

  return (
    <p className="min-h-[1.2em] text-[clamp(26px,2.6vw,34px)] font-bold text-shadow-lg">
      {text}
      <span className="ml-1 inline-block h-[0.9em] w-[3px] animate-caret bg-current align-[-0.08em]" />
    </p>
  );
}
