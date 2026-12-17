"use client";

// ============================================================================
// The Scoopa motion language: one set of eases and durations, and the
// reusable animations every section builds on. Change a value here and the
// whole site moves differently.
// ============================================================================
import { gsap, ScrollTrigger, SplitText } from "@/lib/gsap";

export const EASE = {
  text: "power3.out", // editorial text reveals
  section: "power3.inOut", // transitions, curtains, colour changes
  product: "expo.out", // dramatic product entrances
  pop: "back.out(1.4)", // stickers
  float: "sine.inOut", // idle floating
  scrub: "none", // scroll-linked drawing
  hover: "power2.out", // small hover responses
  cream: "cream", // a soft creamy settle (lib/gsap.js)
};

export const DUR = {
  xs: 0.25,
  sm: 0.45,
  md: 0.8,
  lg: 1.2,
  xl: 1.6,
};

export const STAGGER = { chars: 0.025, words: 0.05, lines: 0.09, items: 0.08 };

// Where scroll reveals start: the element's top reaching 85% of the viewport
export const REVEAL_START = "top 85%";

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const isTouch = () =>
  typeof window !== "undefined" && window.matchMedia("(hover: none), (pointer: coarse)").matches;

// ----------------------------------------------------------------------------
// Text reveal: lines (or words/chars) rise out of their own masks.
//   type: "lines" | "words" | "chars"
//   trigger: element whose scroll position starts it (default: el);
//            pass false to return a paused timeline (e.g. after the loader)
// Returns { tl, split } — both are reverted by the surrounding gsap.context.
// SplitText re-splits on resize (autoSplit) so line breaks stay correct.
// ----------------------------------------------------------------------------
export function revealText(el, { type = "lines", trigger, start = REVEAL_START, delay = 0, stagger, from = "start", duration = DUR.lg, yPercent = 160, rotate = 0 } = {}) {
  if (!el) return {};
  if (prefersReducedMotion()) {
    gsap.set(el, { autoAlpha: 1 });
    return {};
  }
  const types = type === "lines" ? "lines" : type === "words" ? "lines,words" : "lines,words,chars";
  let tl;
  let done = false; // once played, a responsive re-split must not hide the text again
  const split = SplitText.create(el, {
    type: types,
    mask: type === "lines" ? "lines" : type,
    linesClass: "split-line",
    wordsClass: "split-word",
    charsClass: "split-char",
    autoSplit: true,
    aria: "auto",
    onSplit(self) {
      const targets = self[type];
      gsap.set(el, { autoAlpha: 1 });
      if (done) return;
      const wasPlaying = tl && tl.progress() > 0;
      tl?.kill();
      tl = gsap.timeline({
        paused: trigger === false && !wasPlaying,
        delay,
        onComplete: () => (done = true),
        scrollTrigger:
          trigger === false
            ? undefined
            : { trigger: trigger || el, start, once: true },
      });
      tl.from(targets, {
        yPercent,
        rotate,
        duration,
        ease: EASE.text,
        stagger: { each: stagger ?? STAGGER[type], from },
      });
      return tl;
    },
  });
  return { get tl() { return tl; }, split };
}

// ----------------------------------------------------------------------------
// Image reveal: the frame opens from a soft inset while the image inside
// settles from a slight zoom.
// ----------------------------------------------------------------------------
export function revealImage(frame, { inner, trigger, start = REVEAL_START, direction = "up", duration = DUR.xl, delay = 0 } = {}) {
  if (!frame) return null;
  if (prefersReducedMotion()) return null;
  const clip = {
    up: "inset(100% 0% 0% 0% round var(--frame-radius, 0px))",
    down: "inset(0% 0% 100% 0% round var(--frame-radius, 0px))",
    left: "inset(0% 100% 0% 0% round var(--frame-radius, 0px))",
    right: "inset(0% 0% 0% 100% round var(--frame-radius, 0px))",
    center: "inset(18% 18% 18% 18% round var(--frame-radius, 0px))",
  }[direction];
  const tl = gsap.timeline({ delay, scrollTrigger: trigger === false ? undefined : { trigger: trigger || frame, start, once: true }, paused: trigger === false });
  tl.fromTo(frame, { clipPath: clip }, { clipPath: "inset(0% 0% 0% 0% round var(--frame-radius, 0px))", duration, ease: "expo.inOut" });
  const img = inner || frame.querySelector("img, svg");
  if (img) tl.from(img, { scale: 1.25, duration: duration + 0.3, ease: "expo.out" }, 0.1);
  return tl;
}

// ----------------------------------------------------------------------------
// Sticker pop: a springy entrance with a little overshoot and spin.
// ----------------------------------------------------------------------------
export function popIn(targets, { trigger, start = "top 80%", stagger = STAGGER.items, delay = 0, rotate = -14 } = {}) {
  if (!targets || (targets.length !== undefined && !targets.length)) return null;
  if (prefersReducedMotion()) return null;
  return gsap.from(targets, {
    scale: 0,
    rotate: `+=${rotate}`,
    autoAlpha: 0,
    duration: DUR.md,
    ease: EASE.pop,
    stagger,
    delay,
    scrollTrigger: trigger === false ? undefined : { trigger: trigger || (targets.length ? targets[0] : targets), start, once: true },
    paused: trigger === false,
  });
}

// ----------------------------------------------------------------------------
// Idle float: a gentle, endless bob. Each element gets its own rhythm.
// ----------------------------------------------------------------------------
export function float(targets, { y = 14, rotate = 4, duration = 3.2 } = {}) {
  if (prefersReducedMotion()) return [];
  return gsap.utils.toArray(targets).map((el, i) =>
    gsap.to(el, {
      y: `+=${y * (i % 2 ? -1 : 1)}`,
      rotate: `+=${rotate * (i % 3 === 0 ? -1 : 1)}`,
      duration: duration + (i % 4) * 0.45,
      ease: EASE.float,
      repeat: -1,
      yoyo: true,
      delay: i * 0.17,
    }),
  );
}

// ----------------------------------------------------------------------------
// Pointer parallax: elements with data-depth drift against the pointer.
// Hover devices only. Returns a cleanup function.
// ----------------------------------------------------------------------------
export function pointerParallax(area, targets, { strength = 28 } = {}) {
  if (!area || prefersReducedMotion() || isTouch()) return () => {};
  const items = gsap.utils.toArray(targets).map((el) => ({
    depth: parseFloat(el.dataset.depth || "0.5"),
    x: gsap.quickTo(el, "x", { duration: 1.1, ease: "power3.out" }),
    y: gsap.quickTo(el, "y", { duration: 1.1, ease: "power3.out" }),
  }));
  const onMove = (e) => {
    const r = area.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    items.forEach((it) => {
      it.x(-nx * strength * it.depth * 2);
      it.y(-ny * strength * it.depth * 2);
    });
  };
  const onLeave = () => items.forEach((it) => { it.x(0); it.y(0); });
  area.addEventListener("pointermove", onMove);
  area.addEventListener("pointerleave", onLeave);
  return () => {
    area.removeEventListener("pointermove", onMove);
    area.removeEventListener("pointerleave", onLeave);
  };
}

// Refresh every ScrollTrigger on the next frame (after layout changes)
export const refreshScroll = () => requestAnimationFrame(() => ScrollTrigger.refresh());
