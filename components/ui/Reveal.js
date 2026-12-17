"use client";

// Reusable reveal components built on lib/motion.js.
//
//   <RevealText as="h2" type="lines">…</RevealText>   text rises out of masks
//   <RevealText … afterLoad>                           waits for the loader
//   <Reveal>…</Reveal>                                 a block fades and rises
//   <PopIn>…</PopIn>                                   a sticker-style pop
import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useGsap } from "@/lib/useGsap";
import { DUR, EASE, REVEAL_START, popIn, prefersReducedMotion, revealText } from "@/lib/motion";
import { onAppReady } from "@/lib/appState";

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
    if (prefersReducedMotion()) return;
    gsap.from(ref.current, { y, autoAlpha: 0, duration: DUR.lg, ease: EASE.text, delay, scrollTrigger: { trigger: ref.current, start, once: true } });
  }, []);
  return (
    <Tag ref={ref} className={className} {...rest}>
      {children}
    </Tag>
  );
}

export function PopIn({ as: Tag = "div", delay = 0, rotate = -14, start = "top 85%", className, children, ...rest }) {
  const ref = useRef(null);
  useGsap(() => {
    popIn(ref.current, { delay, rotate, start, trigger: ref.current });
  }, []);
  return (
    <Tag ref={ref} className={className} {...rest}>
      {children}
    </Tag>
  );
}
