"use client";

import { useEffect } from "react";

/** The scene covers the whole screen; stop the site underneath from scrolling. */
export function useLockBodyScroll() {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
}
