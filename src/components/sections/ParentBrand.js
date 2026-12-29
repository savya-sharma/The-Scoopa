"use client";

// ============================================================================
// CHAPTER 6 — PART OF NAV: "PART OF SOMETHING BIGGER."
// In the opening screen's look: royal blue, faint contour swirls, cream Bagel
// type, yellow hand-drawn doodles. The relationship is shown as containment,
// in rings (like the opening screen's round flavour thumbnails):
//   • NAV is the big outer ring, its name running round it ("NAV · parent
//     organisation"), turning slowly
//   • Scoopa sits inside it on a yellow disc, logo and all
//   • a hand-drawn arrow and a little note, "That's us!", point at Scoopa
// Nothing else is placed inside NAV: no other brands are implied.
// Reveal: the ring draws itself round, the disc pops in, the doodles draw.
// ⚠️ The NAV mark is a typographic placeholder (data/content.js).
// ============================================================================
import Image from "next/image";
import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useGsap } from "@/hooks/useGsap";
import { EASE, prefersReducedMotion } from "@/lib/motion";
import Eyebrow from "@/components/ui/Eyebrow";
import { RevealText } from "@/components/ui/Reveal";
import { LabelPile } from "@/components/ui/ScoopLabels";
import { labelPiles, parentBrand as copy } from "@/data/content";
import { brand } from "@/data/site";

export default function ParentBrand({ id = "nav" }) {
  const root = useRef(null);

  useGsap(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      // the headline's doodles, with the headline
      gsap.fromTo(
        q(".brand__doodle path"),
        { drawSVG: "0%" },
        { drawSVG: "100%", duration: 0.5, ease: "power2.out", stagger: 0.08, delay: 0.6, scrollTrigger: { trigger: q(".brand__copy")[0], start: "top 75%", once: true } },
      );
      // the emblem: the ring draws round, its name and the disc arrive, the
      // arrow draws and the note pops
      gsap
        .timeline({ scrollTrigger: { trigger: q(".emblem")[0], start: "top 72%", once: true } })
        .fromTo(q(".emblem__ring"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.3, ease: "power2.inOut" }, 0)
        .from(q(".emblem__inner-ring"), { scale: 0.6, autoAlpha: 0, duration: 0.8, ease: "power3.out" }, 0.3)
        .from(q(".emblem__name"), { autoAlpha: 0, rotate: -40, duration: 1.1, ease: "power3.out" }, 0.5)
        .from(q(".emblem__disc"), { scale: 0, rotate: -20, duration: 0.9, ease: EASE.pop }, 0.6)
        .fromTo(q(".emblem__rays path, .emblem__arrow path"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.5, ease: "power2.out", stagger: 0.08 }, 1.1)
        .from(q(".emblem__note"), { scale: 0, rotate: -12, duration: 0.6, ease: "back.out(2.4)" }, 1.4);
      // then the disc floats gently
      gsap.to(q(".emblem__disc"), { y: -8, rotate: 2, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1 });
    },
    [],
    root,
  );

  // NAV's name round the ring, twice
  const ringText = `${copy.navWordmark} • ${copy.parentRole} • `.repeat(2);

  return (
    <section ref={root} id={id} className="brand" aria-labelledby={`${id}-title`}>
      {/* faint contour swirls, as on the opening screen */}
      <svg className="brand__swirls" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M-80 160c200-130 420-150 560-30s80 280-120 310-440-40-440-160z" />
        <path d="M-40 210c150-90 320-100 420-10s50 200-90 225-330-30-330-125z" />
        <path d="M1040 520c170-100 420-80 520 60s20 310-180 330-440-70-440-210z" />
        <path d="M1090 570c130-70 310-55 385 45s10 230-135 245-330-50-330-160z" />
      </svg>

      <div className="brand__inner container">
        <div className="brand__copy">
          <Eyebrow dot="var(--yellow)" className="brand__label">
            {copy.label}
          </Eyebrow>
          <div className="brand__title-wrap">
            <RevealText as="h2" id={`${id}-title`} className="brand__title">
              {copy.heading}
            </RevealText>
            {/* yellow doodles, as on the opening screen: rays on the start, a coil after the end */}
            <svg className="brand__doodle brand__doodle--rays" viewBox="0 0 60 60" aria-hidden="true">
              <path d="M10 50 L4 30" />
              <path d="M26 46 L26 22" />
              <path d="M42 50 L52 30" />
            </svg>
            <svg className="brand__doodle brand__doodle--coil" viewBox="0 0 120 70" aria-hidden="true">
              <path d="M6 52 C20 20 40 14 46 30 C52 48 30 52 34 34 C38 16 62 10 70 28 C78 46 56 50 60 32 C64 14 90 8 100 26 C108 40 104 56 114 60" />
            </svg>
          </div>
          <RevealText as="p" className="brand__text" delay={0.15}>
            {copy.text}
          </RevealText>
          <LabelPile className="brand__labels" items={labelPiles.brand} />
        </div>

        <figure className="emblem" aria-label={`${copy.navWordmark}: ${copy.parentRole}. ${brand.name}: ${copy.childRole}.`}>
          <svg className="emblem__rings" viewBox="0 0 400 400" aria-hidden="true">
            <defs>
              <path id={`${id}-rim`} d="M200 200 m-170 0 a170 170 0 1 1 340 0 a170 170 0 1 1 -340 0" />
            </defs>
            {/* NAV: the outer ring (starts at the top, drawn clockwise) */}
            <circle className="emblem__ring" cx="200" cy="200" r="194" transform="rotate(-90 200 200)" />
            <g className="emblem__name">
              <text>
                <textPath href={`#${id}-rim`} textLength="1060" lengthAdjust="spacing">
                  {ringText}
                </textPath>
              </text>
            </g>
            <circle className="emblem__inner-ring" cx="200" cy="200" r="146" />
          </svg>

          {/* Scoopa, inside NAV */}
          <div className="emblem__disc" aria-hidden="true">
            <Image src={brand.wordmark.src} width={brand.wordmark.width} height={brand.wordmark.height} alt="" sizes="(max-width: 900px) 50vw, 22vw" />
            <span className="emblem__role">{copy.childRole}</span>
          </div>

          {/* NAV's own mark, once supplied: a cream badge on the ring */}
          {copy.navLogo && (
            <span className="emblem__badge" aria-hidden="true">
              <Image src={copy.navLogo.src} width={copy.navLogo.width} height={copy.navLogo.height} alt="" />
            </span>
          )}

          {/* the doodles, in the ring's coordinates (and only in the gap
              between the disc and the inner ring, clear of NAV's name):
              rays on the disc's upper right, and a little arrow from the
              note (a sticker slapped over the ring) in to the disc */}
          <svg className="emblem__doodles" viewBox="0 0 400 400" aria-hidden="true">
            <g className="emblem__rays">
              <path d="M276 122 L268 106" />
              <path d="M288 116 L292 98" />
              <path d="M300 126 L313 115" />
            </g>
            <g className="emblem__arrow">
              <path d="M122 300 C112 290 116 280 134 276" />
              <path d="M124 268 L135 276 L126 286" />
            </g>
          </svg>
          <span className="emblem__note" aria-hidden="true">
            {copy.note}
          </span>
        </figure>
      </div>
    </section>
  );
}
