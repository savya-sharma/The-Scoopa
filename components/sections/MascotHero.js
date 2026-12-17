"use client";

// ============================================================================
// CHAPTER 1 — HERO: the big Scoopa wordmark in the middle, a crowd of 3D
// Scoopa mascots waving from all around it (components/scoopa-hero/
// ScoopaCrowd.jsx). Both pop in as the loader lifts. Pass a pointer over a
// mascot and it hops and waves back.
// Styles: app/styles/sections/mascot-hero.css.
// The previous illustrated tub hero is still in components/sections/Hero.js.
// ============================================================================
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";
import { onAppReady } from "@/lib/appState";
import { ScoopaCrowd } from "@/components/scoopa-hero";
import { brand } from "@/data/site";

export default function MascotHero() {
  const logo = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    gsap.set(logo.current, { scale: 0.7, autoAlpha: 0 });
    return onAppReady(() => gsap.to(logo.current, { scale: 1, autoAlpha: 1, duration: 1, ease: "back.out(1.6)", delay: 0.15 }));
  }, []);

  return (
    <section className="mascot-hero" aria-label={`${brand.name} — ${brand.tagline}`}>
      <ScoopaCrowd className="mascot-hero__crowd" start={onAppReady} />
      <h1 className="mascot-hero__title">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={logo} className="mascot-hero__logo" src={brand.wordmark.src} width={brand.wordmark.width} height={brand.wordmark.height} alt={brand.name} fetchPriority="high" />
        <span className="sr-only">{brand.tagline}</span>
      </h1>
    </section>
  );
}
