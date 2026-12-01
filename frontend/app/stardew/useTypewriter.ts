"use client";

import { useEffect, useState } from "react";

/** Reveals `text` one letter at a time, like a dialogue box. */
export function useTypewriter(text: string, speed = 45) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    // With reduced motion the whole sentence appears on the first tick
    const step = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? text.length : 1;
    const id = window.setInterval(() => {
      setCount((c) => {
        if (c >= text.length) {
          window.clearInterval(id);
          return c;
        }
        return Math.min(text.length, c + step);
      });
    }, speed);
    return () => window.clearInterval(id);
  }, [text, speed]);
  return { shown: text.slice(0, count), done: count >= text.length };
}
