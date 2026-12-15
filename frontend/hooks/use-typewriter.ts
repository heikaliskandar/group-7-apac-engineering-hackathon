"use client";

import { useEffect, useState } from "react";

interface TypewriterOptions {
  typeMs?: number;
  eraseMs?: number;
  holdMs?: number;
}

/**
 * Types each phrase letter by letter, holds it, erases it, then moves to the next one.
 * People who prefer reduced motion just see the first phrase, with no animation.
 *
 * Returns the text to show right now.
 */
export function useTypewriter(
  phrases: readonly string[],
  { typeMs = 110, eraseMs = 55, holdMs = 2200 }: TypewriterOptions = {},
): string {
  const [text, setText] = useState(phrases[0] ?? "");

  useEffect(() => {
    if (phrases.length === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // The first phrase is already on screen (it is also what the server renders),
    // so start by holding it, then erase it.
    let phraseIndex = 0;
    let length = [...phrases[0]].length;
    let erasing = true;
    let timer: ReturnType<typeof setTimeout>;

    const step = () => {
      // Spread into code points so non-Latin greetings (e.g. Thai, Chinese) split correctly.
      const letters = [...phrases[phraseIndex]];
      length += erasing ? -1 : 1;
      setText(letters.slice(0, length).join(""));

      let delay = erasing ? eraseMs : typeMs;
      if (!erasing && length === letters.length) {
        erasing = true;
        delay = holdMs;
      } else if (erasing && length === 0) {
        erasing = false;
        phraseIndex = (phraseIndex + 1) % phrases.length;
        delay = typeMs * 3;
      }
      timer = setTimeout(step, delay);
    };

    timer = setTimeout(step, holdMs);
    return () => clearTimeout(timer);
  }, [phrases, typeMs, eraseMs, holdMs]);

  return text;
}
