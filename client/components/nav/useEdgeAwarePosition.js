"use client";
import { useLayoutEffect, useRef, useState } from "react";

/**
 * Measures whether an absolutely-positioned panel would overflow past the
 * right edge of the viewport once it opens, so it can flip to the opposite
 * side instead of running off-screen. Needed for right-hand-side nav items
 * (like "Education Data", which sits near the end of the bar) and for
 * nested flyouts, which would otherwise clip on real laptop-width screens
 * (1024–1366px) even though they look fine on a wide monitor.
 */
export function useEdgeAwarePosition(isOpen) {
  const ref = useRef(null);
  const [flip, setFlip] = useState(false);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const measure = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setFlip(rect.right > window.innerWidth - 12);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [isOpen]);

  return [ref, flip];
}
