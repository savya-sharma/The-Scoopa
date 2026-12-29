"use client";

// ============================================================================
// PathTransition — Scoopa's page transition: two bold looping strokes.
//
//   cover    two bold strokes draw themselves across the screen together
//            along big looping paths (stroke-dashoffset length → 0) while
//            they swell from 200 to 700 (box units): fully drawn and
//            swollen, they hide the whole page (checked at phone, tablet,
//            desktop and ultra-wide shapes, with the SVG at 1.5×).
//   reveal   each stroke's tail chases its head off the end of its path
//            (dashoffset 0 → -length) as it thins back to 200; then it resets.
//
// The SVG is stretched to the screen (preserveAspectRatio "none"); colours
// come from CSS variables (path-transition.css): --transition-stroke-1 and
// --transition-stroke-2.
//
// Driven by TransitionProvider (which owns routing, #hash jumps, browser
// back/forward and reduced motion):
//   ref.current.cover()            → Promise: resolves once fully covered
//   ref.current.reveal({ prompt }) → waits for the cover to finish, then reveals
//   ref.current.setCovered()       → covered at once (browser back/forward)
//   ref.current.state              → "hidden" | "covering" | "covered" | "revealing"
// Styles: app/styles/core/path-transition.css
// ============================================================================
import { useEffect, useImperativeHandle, useRef } from "react";
import { gsap } from "@/lib/gsap";

// the two strokes, in a 2453 × 2535 box (drawn first to last)
const PATHS = [
  "M227.549 1818.76C227.549 1818.76 406.016 2207.75 569.049 2130.26C843.431 1998.85 -264.104 1002.3 227.549 876.26C552.918 792.849 773.647 2456.11 1342.05 2130.26C1885.43 1818.76 14.9644 455.772 760.548 137.262C1342.05 -111.152 1633.5 2266.35 2209.55 1972.7602C755.6 1679.18 1536.63 384.467 1826.55 137.262C2013.5 -22.1463 2209.55 381.262 2209.55 381.262",
  "M1661.28 2255.51C1661.28 2255.51 2311.09 1960.37 2111.78 1817.01C1944.47 1696.67 718.456 2870.17 499.781 2255.51C308.969 1719.17 2457.51 1613.83 2111.78 963.512C1766.05 313.198 427.949 2195.17 132.281 1455.51C-155.219 736.292 2014.78 891.514 1708.78 252.012C1437.81 -314.29 369.471 909.169 132.281 566.512C18.1772 401.672 244.781 193.012 244.781 193.012",
];

const T = {
  thin: 200, // the strokes as drawn (box units)
  thick: 700, // fully swollen: the two hide the whole screen
  cover: 1, // s: draw on + swell
  reveal: 1, // s: retract + thin
  ease: "power1.inOut",
};

export default function PathTransition({ ref }) {
  const root = useRef(null);
  const paths = useRef([]);
  const state = useRef("hidden");
  const tl = useRef(null);
  const settled = useRef(Promise.resolve());

  // each stroke's length (its dash: the whole path, offset by the same to hide it)
  const lengths = useRef([]);
  // the start: undrawn, thin strokes, idle
  const reset = () => {
    paths.current.forEach((path, i) => {
      const len = (lengths.current[i] ??= path.getTotalLength());
      gsap.set(path, { strokeDasharray: len, strokeDashoffset: len, attr: { "stroke-width": T.thin } });
    });
    delete root.current.dataset.active;
    state.current = "hidden";
  };

  useEffect(() => {
    reset();
    return () => tl.current?.kill();
  }, []);

  useImperativeHandle(ref, () => ({
    get state() {
      return state.current;
    },

    setCovered() {
      tl.current?.kill();
      root.current.dataset.active = "";
      gsap.set(paths.current, { strokeDashoffset: 0, attr: { "stroke-width": T.thick } });
      state.current = "covered";
      settled.current = Promise.resolve();
    },

    cover() {
      return new Promise((resolve) => {
        tl.current?.kill();
        reset();
        root.current.dataset.active = "";
        state.current = "covering";
        let done;
        settled.current = new Promise((r) => (done = r));
        tl.current = gsap
          .timeline({
            onComplete: () => {
              state.current = "covered";
              resolve();
              done();
            },
          })
          // the strokes draw across the screen together, swelling to cover it
          .to(paths.current, { strokeDashoffset: 0, attr: { "stroke-width": T.thick }, duration: T.cover, ease: T.ease }, 0);
      });
    },

    async reveal() {
      await settled.current;
      return new Promise((resolve) => {
        tl.current?.kill();
        state.current = "revealing";
        tl.current = gsap
          .timeline({
            onComplete: () => {
              reset();
              resolve();
            },
          })
          // each one's tail chases its head off the end, thinning as it goes
          .to(paths.current, { strokeDashoffset: (i) => -lengths.current[i], attr: { "stroke-width": T.thin }, duration: T.reveal, ease: T.ease }, 0);
      });
    },
  }));

  return (
    <div ref={root} className="path-transition" aria-hidden="true">
      <svg className="path-transition__svg" viewBox="0 0 2453 2535" fill="none" preserveAspectRatio="none" focusable="false">
        {PATHS.map((d, i) => (
          <path key={i} ref={(el) => (paths.current[i] = el)} className={`path-transition__path path-transition__path--${i + 1}`} d={d} strokeWidth="200" />
        ))}
      </svg>
    </div>
  );
}
