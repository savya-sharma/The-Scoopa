"use client";

// ============================================================================
// CHAPTER 1 — HERO: "A little scoop of happiness."
//
// An illustrated story in the first viewport:
//   the headline (words rise, the accent word gets a hand-drawn underline)
//   the scene: two original characters, Tomi and Bea, bring in a giant
//     Scoopa tub and a scoop pops out (components/hero/HeroScene.js, brought
//     to life by lib/hero/heroScene.js; the story: lib/hero/heroTimeline.js)
//   oversized ribbons drawn in from both edges, drifting with the pointer
//   floating pill labels
//
// Nothing waits for the story: the headline is readable at once and the
// story plays alongside it. Leaving the hero, the copy drifts up and the
// characters look down towards what comes next.
// Reduced motion: the finished scene, standing still.
// ============================================================================
import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useGsap } from "@/lib/useGsap";
import { float, isTouch, pointerParallax, prefersReducedMotion, revealText } from "@/lib/motion";
import { getLenis, onAppReady } from "@/lib/appState";
import { createHeroScene } from "@/lib/hero/heroScene";
import { strokesDrift } from "@/lib/hero/interactionAnimations";
import HeroScene from "@/components/hero/HeroScene";
import DecorativeStrokes from "@/components/hero/DecorativeStrokes";
import FloatingLabels from "@/components/hero/FloatingLabels";
import { hero } from "@/data/content";

export default function Hero() {
  const root = useRef(null);
  const scene = useRef(null);

  useGsap(
    () => {
      const q = gsap.utils.selector(root);
      const reduce = prefersReducedMotion();
      const touch = isTouch();
      const phone = window.matchMedia("(max-width: 699px)").matches;
      const lite = touch && (navigator.hardwareConcurrency || 8) <= 4;
      const cleanups = [];

      const story = createHeroScene(scene.current, { reduce, touch, lite });
      cleanups.push(() => story.destroy());
      const done = () => cleanups.forEach((fn) => fn && fn());
      if (reduce) return done;

      const strokes = q(".hero-stroke").filter((p) => !(phone && p.hasAttribute("data-extra")));
      const labels = q(".hero-label");
      const support = q(".hero__byline, .hero__tagline, .hero__cue");

      // ---- before the loader lifts
      const title = revealText(q(".hero__title")[0], { type: "words", trigger: false, stagger: 0.08, yPercent: 115, rotate: 5, duration: 1 });
      gsap.set(support, { autoAlpha: 0, y: 14 });
      gsap.set(q(".hero__underline path"), { drawSVG: "0% 0%" });
      gsap.set(strokes, { drawSVG: "0% 0%" });
      gsap.set(labels, { autoAlpha: 0, scale: 0.3 });
      // the pills pop in as the story settles
      story.intro.to(labels, { autoAlpha: 1, scale: 1, duration: 0.6, ease: "back.out(2.4)", stagger: 0.14 }, 5.05);

      cleanups.push(
        onAppReady(() => {
          title.tl?.play();
          gsap.to(support, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.12, delay: 0.25 });
          gsap.to(q(".hero__underline path"), { drawSVG: "0% 100%", duration: 0.7, ease: "power2.inOut", delay: 0.95 });
          gsap.to(strokes, { drawSVG: "0% 100%", duration: 1.9, ease: "power2.inOut", stagger: 0.18, delay: 0.15 });
          story.play();
        }),
      );

      // ---- idle: pills bob, and drift with the pointer
      float(q(".hero-label__in"), { y: 7, rotate: 2, duration: 3 });
      cleanups.push(pointerParallax(root.current, labels, { strength: 16 }));
      if (!touch) {
        const drift = strokesDrift(...q(".hero-strokes__drift"));
        const onMove = (e) => drift(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
        window.addEventListener("pointermove", onMove, { passive: true });
        cleanups.push(() => window.removeEventListener("pointermove", onMove));
      }

      // ---- leaving the hero
      gsap.to(q(".hero__copy"), {
        yPercent: -22,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: 0.5, onUpdate: (self) => story.setScroll(self.progress) },
      });
      gsap.to(q(".hero-strokes__side--left"), { yPercent: -14, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: 0.8 } });
      gsap.to(q(".hero-strokes__side--right"), { yPercent: -6, rotation: 4, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: 1.2 } });

      return done;
    },
    [],
    root,
  );

  return (
    <section ref={root} id="hello" className="hero" aria-labelledby="hero-title">
      <DecorativeStrokes />

      <div className="hero__copy">
        <p className="hero__byline eyebrow">{hero.byline}</p>
        <h1 id="hero-title" className="hero__title">
          <span className="hero__line">
            {hero.title.before}{" "}
            <em className="hero__accent">
              {hero.title.accent}
              <svg className="hero__underline" viewBox="0 0 200 24" preserveAspectRatio="none" aria-hidden="true">
                <path d="M 4 15 C 40 7 90 6 130 10 C 160 13 180 12 196 6" />
              </svg>
            </em>
          </span>{" "}
          <span className="hero__line">{hero.title.after}</span>
        </h1>
        <p className="hero__tagline t-script">{hero.tagline}</p>
      </div>

      <div className="hero__stage">
        <div className="hero__scene">
          <HeroScene ref={scene} copy={hero} />
          <FloatingLabels labels={hero.labels} />
        </div>
      </div>

      <a
        className="hero__cue"
        href="#story"
        aria-label={hero.scrollLabel}
        onClick={(e) => {
          const lenis = getLenis();
          if (!lenis) return;
          e.preventDefault();
          lenis.scrollTo("#story", { duration: prefersReducedMotion() ? 0 : 1.4 });
        }}
      >
        <span className="hero__cue-line" aria-hidden="true" />
        <span className="hero__cue-text">Scroll</span>
      </a>
    </section>
  );
}
