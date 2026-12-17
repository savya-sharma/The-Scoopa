"use client";

// ============================================================================
// CHAPTER 2 (home) — WHAT WE BELIEVE
//
// "A bit about us" with the Scoop. Smile. Repeat. sticker beside it, then
// one centred belief in big type on cream, three little orange labels
// pinned to its words, and the mascot peeking in from the bottom-right corner.
//
// The read: the section pins and, as you scroll, the letters are read in
// from the first to the last. Each starts orange at 60% opacity, swells a
// touch while turning fully opaque, then settles back into place and turns
// navy. The sticker rolls in as the read begins; the labels pop on as
// their word is read.
// Scrubbed both ways: scrolling back up un-reads it, letter by letter.
// Reduced motion: no pin, everything already navy and in place.
// Copy: data/content.js → joy
// ============================================================================
import Image from "next/image";
import { useRef } from "react";
import { gsap, ScrollTrigger, SplitText } from "@/lib/gsap";
import { useGsap } from "@/lib/useGsap";
import { prefersReducedMotion } from "@/lib/motion";
import { ScoopaMascot } from "@/components/scoopa-hero";
import { joy } from "@/data/content";

const STEP = 0.11; // time between one letter and the next
const RISE = 1; // swell + turn opaque
const SETTLE = 1.1; // sink back + turn navy

export default function Joy({ id = "story" }) {
  const root = useRef(null);

  useGsap(
    () => {
      const el = root.current;
      const q = gsap.utils.selector(el);
      const tags = q(".joy__tag");
      const seal = q(".joy__sticker");

      if (prefersReducedMotion()) return;

      // real colours (not var()) so GSAP blends them cleanly
      const css = getComputedStyle(el);
      const ORANGE = css.getPropertyValue("--orange").trim() || "#ff7138";
      const NAVY = css.getPropertyValue("--navy").trim() || "#102d70";
      const split = SplitText.create(q(".joy__seg"), { type: "words,chars", wordsClass: "joy__word", charsClass: "joy__char", aria: "none" });
      const chars = split.chars;
      gsap.set(chars, { color: ORANGE, opacity: 0.6, transformOrigin: "50% 75%" });
      gsap.set(tags, { scale: 0, autoAlpha: 0 });
      gsap.set(seal, { scale: 0, rotate: -50, autoAlpha: 0 });

      const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
      tl.to(seal, { scale: 1, rotate: 0, autoAlpha: 1, duration: 1.6, ease: "back.out(1.8)" }, 0);
      // while it swells each letter leans a little, alternating left and right
      // with a touch of randomness (like hand-set type), then straightens
      const tilt = (i) => (i % 2 ? 1 : -1) * gsap.utils.random(4, 10);
      tl.to(chars, { scale: 1.22, yPercent: -6, rotate: tilt, opacity: 1, duration: RISE, stagger: STEP, ease: "power2.out" }, 0).to(
        chars,
        { scale: 1, yPercent: 0, rotate: 0, duration: SETTLE, stagger: STEP, ease: "power2.inOut" },
        RISE,
      ).to(chars, { color: NAVY, duration: SETTLE * 0.4, stagger: STEP, ease: "power1.in" }, RISE + SETTLE * 0.45);

      // each label pops on once the last letter of its word has risen
      tags.forEach((tag) => {
        const last = tag.parentElement.querySelectorAll(".joy__char");
        const i = chars.indexOf(last[last.length - 1]);
        tl.to(tag, { scale: 1, autoAlpha: 1, duration: 1.4, ease: "back.out(2.4)" }, i * STEP + RISE * 0.6);
      });
      const end = (chars.length - 1) * STEP + RISE + SETTLE;
      tl.to({}, { duration: 1.2 }); // a beat to enjoy it before the pin lets go

      const st = ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: () => "+=" + Math.round(window.innerHeight * 1.4),
        pin: true,
        invalidateOnRefresh: true,
        // the read follows the scroll in both directions, with a short ease
        // so it glides rather than ticks
        onUpdate: (self) => {
          gsap.to(tl, { progress: self.progress, duration: 0.35, ease: "power1.out", overwrite: true });
        },
      });

      // the pin adds scroll length: re-measure everything after it
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
      return () => {
        st.kill();
        split.revert();
      };
    },
    [],
    root,
  );

  let tagN = 0;
  return (
    <section ref={root} id={id} className="joy" aria-labelledby={`${id}-title`}>
      <div className="joy__inner">
        <header className="joy__head">
          <Image className="joy__sticker" src={joy.sticker.src} width={joy.sticker.width} height={joy.sticker.height} alt="" sizes="(max-width: 699px) 72px, 120px" />
          <h2 id={`${id}-title`} className="joy__label">
            {joy.label}
          </h2>
        </header>
        <p className="joy__text">
          {joy.parts.map((p, i) => {
            if (typeof p === "string")
              return (
                <span key={i} className="joy__seg">
                  {p}
                </span>
              );
            if (p.break)
              return (
                <span key={i}>
                  {" "}
                  <br className="joy__br" />
                </span>
              );
            tagN += 1;
            return (
              <span key={i} className="joy__anchor">
                <span className="joy__seg">{p.text}</span>
                <span className={`joy__tag joy__tag--${tagN}`} aria-hidden="true">
                  {p.tag}
                </span>
              </span>
            );
          })}
        </p>
      </div>

      <div className="joy__mascot" aria-hidden="true">
        <ScoopaMascot quality="low" shadow={false} maxPixelRatio={1.5} flavour="mix" ariaLabel="" />
      </div>
    </section>
  );
}

