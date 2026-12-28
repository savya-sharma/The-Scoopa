"use client";

// ============================================================================
// PathTransition — Scoopa's page transition: one looping line that swells
// until it covers the screen.
//
//   cover    a thin blue line draws itself across the screen along a big
//            looping path (DrawSVG 0% → 100%) while its stroke swells from
//            2 to 300 and the overlay fades in; at full width the loops
//            overlap and hide the page completely (checked at every screen
//            shape: the path is drawn with "slice" and 1.3× over-scale).
//   reveal   the line's tail chases its head off the end of the path
//            (DrawSVG → "100% 100%") as the stroke thins back to 2; the
//            overlay fades out over the last half second; then it resets.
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

// the line's path, in a 1316 × 664 box
const PATH =
  "M13.4746 291.27C13.4746 291.27 100.646 -18.6724 255.617 16.8418C410.588 52.356 61.0296 431.197 233.017 546.326C431.659 679.299 444.494 21.0125 652.73 100.784C860.967 180.556 468.663 430.709 617.216 546.326C765.769 661.944 819.097 48.2722 988.501 120.156C1174.21 198.957 809.424 543.841 988.501 636.726C1189.37 740.915 1301.67 149.213 1301.67 149.213";

const T = {
  thin: 2, // the line at rest (box units)
  thick: 300, // the line at full cover: wide enough that its loops hide the screen
  cover: 1.5, // s: draw + swell
  reveal: 1.5, // s: retract + thin
  fadeIn: 0.5, // s: the overlay fades in as the line starts
  fadeOutAt: 1, // s into the reveal, the overlay starts fading out…
  fadeOut: 0.5, // …over this long
  ease: "power2.inOut",
};

export default function PathTransition({ ref }) {
  const root = useRef(null);
  const path = useRef(null);
  const state = useRef("hidden");
  const tl = useRef(null);
  const settled = useRef(Promise.resolve());

  // the start: an undrawn thin line, the overlay hidden
  const reset = () => {
    gsap.set(path.current, { drawSVG: "0%", strokeWidth: T.thin });
    gsap.set(root.current, { opacity: 0 });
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
      gsap.set(root.current, { opacity: 1 });
      gsap.set(path.current, { drawSVG: "100%", strokeWidth: T.thick });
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
          .to(root.current, { opacity: 1, duration: T.fadeIn, ease: T.ease }, 0)
          // the line draws along its path as it swells to cover the screen
          .to(path.current, { drawSVG: "100%", strokeWidth: T.thick, duration: T.cover, ease: T.ease }, 0);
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
          // the tail chases the head off the end of the path, thinning as it goes
          .to(path.current, { drawSVG: "100% 100%", strokeWidth: T.thin, duration: T.reveal, ease: T.ease }, 0)
          .to(root.current, { opacity: 0, duration: T.fadeOut, ease: T.ease }, T.fadeOutAt);
      });
    },
  }));

  return (
    <div ref={root} className="path-transition" aria-hidden="true">
      <svg className="path-transition__svg" viewBox="0 0 1316 664" preserveAspectRatio="xMidYMid slice" focusable="false">
        <path ref={path} className="path-transition__path" d={PATH} />
      </svg>
    </div>
  );
}
