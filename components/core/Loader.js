"use client";

// ============================================================================
// Loader — the first load only (route changes never replay it).
// The site opens under the curved wipe (TransitionLayer.js), already on
// screen from the first paint. The yellow layer shows the Scoopa logo (bobbing,
// a drop dripping from the yellow O) while the count and bar fill as fonts and
// the first screen's images arrive; at 100 they fade into the yellow and the
// layers lift off onto the page.
//
//   minTime: the bar never fills faster than this (seconds)
//   cap:     stops waiting after this, so a stuck image never holds the page
// Failed images count as arrived. Reduced motion: the layers fade instead.
// ============================================================================
import { useEffect } from "react";
import { gsap } from "@/lib/gsap";
import { isAppReady, markAppReady } from "@/lib/appState";
import { prefersReducedMotion } from "@/lib/motion";
import { getCurtain } from "@/components/core/TransitionProvider";

const PROGRESS = { minTime: 1.6, cap: 8 };

// the first screen's images (lazy ones excluded; the wipe's own never count)
function firstScreenImages() {
  return [...document.querySelectorAll("img")].filter((img) => {
    if (img.closest(".tlayer") || img.loading === "lazy") return false;
    const r = img.getBoundingClientRect();
    return r.top < window.innerHeight * 1.2 && r.bottom > -window.innerHeight * 0.2;
  });
}

export default function Loader() {
  useEffect(() => {
    if (isAppReady()) return;
    const curtain = getCurtain();
    if (!curtain) {
      markAppReady();
      return;
    }
    curtain.setCovered();
    const reduce = prefersReducedMotion();
    const imgs = firstScreenImages();
    let fontsIn = false;
    document.fonts?.ready.then(() => (fontsIn = true));
    if (!document.fonts) fontsIn = true;
    const total = imgs.length + 1;
    const started = performance.now();
    let value = 0;
    let done = false;
    let alive = true;

    const meter = (_, deltaMs) => {
      const elapsed = (performance.now() - started) / 1000;
      const loaded = elapsed > PROGRESS.cap ? 1 : (imgs.filter((img) => img.complete).length + (fontsIn ? 1 : 0)) / total;
      // the bar eases smoothly towards each new value, never ahead of minTime
      const goal = Math.min(loaded, elapsed / PROGRESS.minTime);
      value += (goal - value) * Math.min(1, (deltaMs / 1000) * (reduce ? 30 : 7));
      if (goal >= 1 && value > 0.995) value = 1;
      curtain.setProgress(value);
      if (value === 1 && !done) {
        done = true;
        gsap.ticker.remove(meter);
        curtain.endIntro().then(() => {
          if (!alive) return;
          markAppReady(); // the page's entrances play as the layers lift
          curtain.reveal({ prompt: false });
        });
      }
    };
    gsap.ticker.add(meter);
    return () => {
      alive = false;
      gsap.ticker.remove(meter);
    };
  }, []);

  return null;
}
