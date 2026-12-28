"use client";

// ============================================================================
// CHAPTER 2 — OUR STORY: "MORE THAN ICE CREAM. A LITTLE WORLD OF JOY."
//
// A 12-column editorial composition:
//   left (5 cols): label, heading + handwritten accent, paragraph, link —
//                  one connected block
//   right (6 cols): the primary photo, a secondary photo overlapping its
//                  lower-left corner, two stickers on the photo's edges and
//                  one character stepping out from behind it
// Copy and images: data/content.js → story
// ============================================================================
import Image from "next/image";
import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useGsap } from "@/hooks/useGsap";
import { EASE, float, popIn, prefersReducedMotion } from "@/lib/motion";
import { RevealText, Reveal } from "@/components/ui/Reveal";
import Eyebrow from "@/components/ui/Eyebrow";
import Photo from "@/components/ui/Photo";
import Sticker from "@/components/ui/Sticker";
import TransitionLink from "@/components/core/TransitionLink";
import { ArrowRight } from "@/components/ui/Icons";
import { story } from "@/data/content";

// priority: load the main photo eagerly (when the section opens a page)
export default function Story({ id = "story", showCta = true, priority = false }) {
  const root = useRef(null);

  useGsap(
    () => {
      const q = gsap.utils.selector(root);
      q(".story__sticker").forEach((s, i) => popIn(s, { trigger: q(".story__visual")[0], start: "top 55%", delay: 0.9 + i * 0.15, rotate: i ? 16 : -16 }));
      float(q(".story__sticker-inner"), { y: 6, rotate: 2, duration: 3.8 });
      if (prefersReducedMotion()) return;
      gsap.from(q(".story__character"), { xPercent: 40, yPercent: 10, rotate: 8, autoAlpha: 0, duration: 1.4, ease: EASE.product, delay: 0.6, scrollTrigger: { trigger: q(".story__visual")[0], start: "top 60%", once: true } });
      // gentle depth while scrolling
      gsap.to(q(".story__secondary"), { yPercent: -12, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } });
    },
    [],
    root,
  );

  return (
    <section ref={root} id={id} className="story" aria-labelledby={`${id}-title`}>
      <div className="story__inner container">
        <div className="story__copy">
          <Eyebrow>{story.label}</Eyebrow>
          <h2 id={`${id}-title`} className="story__title">
            <RevealText as="span" className="t-display story__heading">
              {story.heading}
            </RevealText>
            <RevealText as="span" className="t-script story__accent" delay={0.25}>
              {story.accent}
            </RevealText>
          </h2>
          <RevealText as="p" className="story__text t-lead" delay={0.15}>
            {story.text}
          </RevealText>
          {showCta && (
            <Reveal delay={0.3}>
              <TransitionLink href={story.cta.href} className="arrow-link">
                {story.cta.label} <ArrowRight />
              </TransitionLink>
            </Reveal>
          )}
        </div>

        <div className="story__visual">
          <Photo photo={story.photos.primary} ratio="4/5" reveal priority={priority} sizes="(max-width: 900px) 80vw, 36vw" className="story__primary" />
          <Photo photo={story.photos.secondary} ratio="5/4" reveal direction="left" sizes="(max-width: 900px) 50vw, 20vw" className="story__secondary" />
          <div className="story__character" aria-hidden="true">
            <Image src={story.character.src} width={story.character.width} height={story.character.height} alt="" sizes="(max-width: 900px) 30vw, 14vw" />
          </div>
          {story.stickers.map((t, i) => (
            <div key={t} className={`story__sticker story__sticker--${i + 1}`} aria-hidden="true">
              <div className="story__sticker-inner">
                <Sticker text={t} shape={i ? "ring" : "scallop"} color={i ? "var(--yellow)" : "var(--pink)"} ink={i ? "var(--navy)" : "var(--cream)"} ringText={i ? `${t} ${t}` : undefined} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
