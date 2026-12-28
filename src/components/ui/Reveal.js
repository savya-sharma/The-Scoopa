"use client";

// Reusable reveal components built on lib/motion.js.
//
//   <RevealText as="h2" type="lines">…</RevealText>   text rises out of masks
//   <RevealText … afterLoad>                           waits for the loader
//   <Reveal>…</Reveal>                                 a block fades and rises
import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useGsap } from "@/hooks/useGsap";
import { DUR, EASE, REVEAL_START, prefersReducedMotion, revealText } from "@/lib/motion";
import { onAppReady } from "@/lib/appState";
import { seenBefore } from "@/lib/productFlight";

export function RevealText({ as: Tag = "p", type = "lines", delay = 0, start, stagger, from, afterLoad = false, className, children, ...rest }) {
  const ref = useRef(null);
  useGsap(() => {
    const r = revealText(ref.current, { type, delay, start, stagger, from, trigger: afterLoad ? false : undefined });
    if (afterLoad) return onAppReady(() => r.tl?.play());
  }, []);
  return (
    <Tag ref={ref} data-reveal="" className={className} {...rest}>
      {children}
    </Tag>
  );
}

export function Reveal({ as: Tag = "div", delay = 0, y = 40, start = REVEAL_START, className, children, ...rest }) {
  const ref = useRef(null);
  useGsap(() => {
    if (prefersReducedMotion() || seenBefore(ref.current)) return;
    gsap.from(ref.current, { y, autoAlpha: 0, duration: DUR.lg, ease: EASE.text, delay, scrollTrigger: { trigger: ref.current, start, once: true } });
  }, []);
  return (
    <Tag ref={ref} className={className} {...rest}>
      {children}
    </Tag>
  );
}
