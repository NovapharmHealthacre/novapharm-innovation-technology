"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Static exports, readers without scripting and deep links start fully visible.
// Only animate below-the-fold blocks as they enter for the first time.
export function RevealObserver() {
  const route = usePathname();
  useEffect(() => {
    if (!route || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (!entry.target.matches(":focus-within, :target") && entry.boundingClientRect.top > 0) {
          entry.target.setAttribute("data-reveal", "entered");
        }
      }
    });
    for (const item of document.querySelectorAll('[data-reveal=""]')) {
      if (item.getBoundingClientRect().top >= window.innerHeight) observer.observe(item);
    }
    return () => observer.disconnect();
  }, [route]);
  return null;
}
