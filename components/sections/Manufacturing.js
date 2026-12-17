"use client";

// ============================================================================
// CHAPTER 4 — BEHIND THE PROCESS: "WHERE EVERY SCOOP TAKES SHAPE."
// A calmer, credible mood: deep navy, cream type.
//   • heading and intro, side by side
//   • one wide image that opens up as you scroll (photography to be supplied;
//     a schematic line drawing holds its place)
//   • four simple steps along a line that draws itself
// ⚠️ The steps describe an ILLUSTRATIVE process (data/content.js), not a
// running plant; the section says so.
// ============================================================================
import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useGsap } from "@/lib/useGsap";
import { EASE, prefersReducedMotion } from "@/lib/motion";
import Eyebrow from "@/components/ui/Eyebrow";
import Photo from "@/components/ui/Photo";
import ProcessArt from "@/components/ui/ProcessArt";
import { RevealText } from "@/components/ui/Reveal";
import { manufacturing } from "@/data/content";

export default function Manufacturing() {
  const root = useRef(null);

  useGsap(
    () => {
      const q = gsap.utils.selector(root);
      if (prefersReducedMotion()) return;
      // the wide image opens from a framed window to full width, scrubbed
      gsap.fromTo(
        q(".making__frame"),
        { clipPath: "inset(10% 12% 10% 12% round 28px)" },
        { clipPath: "inset(0% 0% 0% 0% round 28px)", ease: "none", scrollTrigger: { trigger: q(".making__frame")[0], start: "top 90%", end: "top 25%", scrub: 0.6 } },
      );
      gsap.fromTo(q(".making__frame .photo__art, .making__frame .photo__img"), { scale: 1.15 }, { scale: 1, ease: "none", scrollTrigger: { trigger: q(".making__frame")[0], start: "top 90%", end: "bottom top", scrub: 0.6 } });
      // the process line draws, the steps follow it
      gsap.fromTo(q(".making__line-fill"), { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: q(".making__steps")[0], start: "top 80%", end: "top 35%", scrub: 0.6 } });
      q(".making__step").forEach((s, i) =>
        gsap.from(s, { y: 30, autoAlpha: 0, duration: 0.9, ease: EASE.text, delay: i * 0.12, scrollTrigger: { trigger: q(".making__steps")[0], start: "top 75%", once: true } }),
      );
    },
    [],
    root,
  );

  return (
    <section ref={root} id="making" className="making" aria-labelledby="making-title">
      <div className="container">
        <header className="making__head">
          <div className="heading-block">
            <Eyebrow dot="var(--yellow)">{manufacturing.label}</Eyebrow>
            <RevealText as="h2" id="making-title" className="t-display making__title">
              {manufacturing.heading}
            </RevealText>
          </div>
          <div className="making__intro">
            <RevealText as="p" className="t-lead">
              {manufacturing.text}
            </RevealText>
            <p className="making__note">{manufacturing.disclaimer}</p>
          </div>
        </header>

        <div className="making__frame">
          <Photo photo={manufacturing.hero} ratio="21/9" tone="dark" sizes="100vw">
            <ProcessArt name="floor" />
          </Photo>
        </div>

        <ol className="making__steps">
          <span className="making__line" aria-hidden="true">
            <span className="making__line-fill" />
          </span>
          {manufacturing.steps.map((s) => (
            <li key={s.title} className="making__step">
              <span className="making__dot" aria-hidden="true" />
              <h3 className="making__step-title">{s.title}</h3>
              <p className="making__step-text">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
