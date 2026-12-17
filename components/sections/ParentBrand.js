"use client";

// ============================================================================
// CHAPTER 6 — PART OF NAV: "PART OF SOMETHING BIGGER."
// Stays inside Scoopa's world (cream, pink, yellow, navy). The relationship
// is shown as containment:
//   1. the Scoopa card appears first, logo and all
//   2. a larger frame draws itself around it
//   3. the frame is labelled NAV, the parent organisation
// Nothing else is placed inside NAV: no other brands are implied.
// ⚠️ The NAV mark is a typographic placeholder (data/content.js).
// ============================================================================
import Image from "next/image";
import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useGsap } from "@/lib/useGsap";
import { EASE, prefersReducedMotion } from "@/lib/motion";
import Eyebrow from "@/components/ui/Eyebrow";
import IngredientArt from "@/components/ui/IngredientArt";
import { RevealText } from "@/components/ui/Reveal";
import { parentBrand } from "@/data/content";
import { brand } from "@/data/site";

export default function ParentBrand({ id = "nav" }) {
  const root = useRef(null);

  useGsap(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap
        .timeline({ scrollTrigger: { trigger: q(".relation")[0], start: "top 72%", once: true } })
        .from(q(".relation__scoopa"), { scale: 0.6, autoAlpha: 0, rotate: -6, duration: 0.9, ease: EASE.pop })
        .from(q(".relation__scoopa-role"), { autoAlpha: 0, y: 10, duration: 0.5 }, 0.5)
        .fromTo(q(".relation__frame rect"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.3, ease: "power2.inOut" }, 0.7)
        .from(q(".relation__frame-fill"), { autoAlpha: 0, duration: 0.8 }, 1.2)
        .from(q(".relation__nav"), { scale: 0.5, autoAlpha: 0, duration: 0.7, ease: EASE.pop }, 1.5)
        .from(q(".relation__sprinkle"), { scale: 0, duration: 0.6, ease: EASE.pop, stagger: 0.1 }, 1.8);
    },
    [],
    root,
  );

  return (
    <section ref={root} id={id} className="brand" aria-labelledby={`${id}-title`}>
      <div className="brand__inner container">
        <div className="brand__copy heading-block">
          <Eyebrow dot="var(--pink)">{parentBrand.label}</Eyebrow>
          <RevealText as="h2" id={`${id}-title`} className="t-display brand__title">
            {parentBrand.heading}
          </RevealText>
          <RevealText as="p" className="t-lead brand__text" delay={0.15}>
            {parentBrand.text}
          </RevealText>
        </div>

        <figure className="relation" aria-label={`${parentBrand.navWordmark}: ${parentBrand.parentRole}. ${brand.name}: ${parentBrand.childRole}.`}>
          <div className="relation__frame-fill" aria-hidden="true" />
          <svg className="relation__frame" viewBox="0 0 500 400" preserveAspectRatio="none" aria-hidden="true">
            <rect x="2" y="2" width="496" height="396" rx="34" />
          </svg>

          <div className="relation__nav" aria-hidden="true">
            {parentBrand.navLogo ? (
              <Image src={parentBrand.navLogo.src} width={parentBrand.navLogo.width} height={parentBrand.navLogo.height} alt="" />
            ) : (
              <span className="relation__nav-word">{parentBrand.navWordmark}</span>
            )}
            <span className="relation__nav-role">{parentBrand.parentRole}</span>
          </div>

          <div className="relation__scoopa" aria-hidden="true">
            <Image src={brand.wordmark.src} width={brand.wordmark.width} height={brand.wordmark.height} alt="" sizes="(max-width: 900px) 60vw, 24vw" />
            <span className="relation__scoopa-role">{parentBrand.childRole}</span>
          </div>

          <span className="relation__sprinkle relation__sprinkle--1" aria-hidden="true">
            <IngredientArt artKey="sprinklePink" />
          </span>
          <span className="relation__sprinkle relation__sprinkle--2" aria-hidden="true">
            <IngredientArt artKey="star" />
          </span>
        </figure>
      </div>
    </section>
  );
}
