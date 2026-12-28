"use client";

// Lenis smooth scrolling, driven by GSAP's ticker so Lenis and ScrollTrigger
// update on the same frame. Paused until the loader has revealed the page.
// Reduced motion: native scrolling (Lenis not smoothing).
import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { onAppReady, setLenis } from "@/lib/appState";
import { prefersReducedMotion } from "@/lib/motion";
import { jumpTo } from "@/components/core/TransitionProvider";
import { prewarmWhenIdle } from "@/lib/prewarm";

export default function SmoothScroll() {
  useEffect(() => {
    const reduce = prefersReducedMotion();
    if (reduce) document.documentElement.classList.add("reduce-motion");

    // a reload always starts at the top, so the story begins at chapter one.
    // A /#section address was held back by the inline script in app/layout.js
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const initialHash = window.__scoopaHash || window.location.hash;
    window.scrollTo(0, 0);

    const lenis = new Lenis({
      // a touch softer than the default 0.1: a longer, silkier glide
      lerp: reduce ? 1 : 0.085,
      smoothWheel: !reduce,
      wheelMultiplier: 1,
      touchMultiplier: 1.4,
      autoRaf: false,
    });
    setLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    lenis.stop();

    let stopWarm = () => {};
    const off = onAppReady(() => {
      lenis.start();
      // draw the heavy blocks once, off screen, so they never stall the scroll
      if (!reduce) stopWarm = prewarmWhenIdle();
      // arriving on /#section: go straight there
      if (initialHash)
        requestAnimationFrame(() => {
          jumpTo(initialHash, { focus: false });
          history.replaceState(history.state, "", initialHash);
          window.__scoopaHash = null;
        });
    });

    // measure again once the real fonts have arrived
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      off();
      stopWarm();
      gsap.ticker.remove(raf);
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  return null;
}
