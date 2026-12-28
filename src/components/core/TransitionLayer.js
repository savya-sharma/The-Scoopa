"use client";

// ============================================================================
// TransitionLayer — the curved wipe: Scoopa's page transition and its loader.
//
// Three full-screen layers, back to front: pink, teal, yellow. To cover, they
// sweep up from the bottom one after another, each leading with a rounded top
// edge whose curve swells with the layer's speed and flattens as it settles.
// To reveal, they lift off the top front first, each trailing a rounded
// bottom end, so the colours trail off and the page shows from the bottom up.
//
// On the first load only (Loader.js), the yellow layer carries the Scoopa
// logo (bobbing, with a drop falling from the yellow O on a loop), a count
// and a thick progress bar along the bottom. Page changes show the bare wipe.
//
//   ref.current.cover()           → Promise: resolves once the old page is
//                                   hidden (~78% through the sweep)
//   ref.current.reveal({ prompt }) → waits for the cover to settle, then lifts
//                                   off (prompt: the quicker page-change lift)
//   ref.current.setCovered()      → covered at once (back/forward, the intro)
//   ref.current.setProgress(v)    → the loader's count and bar (0–1)
//   ref.current.endIntro()        → Promise: the loader's logo, count and bar
//                                   fade into the yellow
// ============================================================================
import { useImperativeHandle, useLayoutEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";
import { brand } from "@/data/site";

// One timing for every layer move. power3.inOut eases away from rest, carries
// speed through the middle and settles gently. The reveal is a touch longer
// because it travels further (-125% against 101%).
const LAYER = { ease: "power3.inOut", cover: 1.6, reveal: 1.8, stagger: 0.11 };
const FADE = 0.9; // reduced motion: the layers fade instead
const COLORS = ["pink", "teal", "yellow"]; // back to front

export default function TransitionLayer({ ref }) {
  const root = useRef(null);
  const state = useRef("covered"); // the page opens covered (the intro)
  const tl = useRef(null);
  const settled = useRef(Promise.resolve());
  const introLoop = useRef(null);

  const q = (sel) => (root.current ? [...root.current.querySelectorAll(sel)] : []);

  // Start states. The CSS has the same for the first paint, so nothing flashes.
  const park = () => {
    gsap.set(q(".tlayer__layer"), { yPercent: 101, autoAlpha: 1 });
    gsap.set(q(".tlayer__cap, .tlayer__cap-top"), { scaleY: 0 });
    root.current.style.visibility = "hidden";
    delete root.current.dataset.active;
  };
  const coverNow = () => {
    tl.current?.kill();
    gsap.set(q(".tlayer__layer"), { yPercent: 0, autoAlpha: 1 });
    gsap.set(q(".tlayer__cap, .tlayer__cap-top"), { scaleY: 0 });
    root.current.style.visibility = "visible";
    root.current.dataset.active = "";
    state.current = "covered";
    settled.current = Promise.resolve();
  };

  // the intro's idle life: the logo bobs, a drop falls from the yellow O
  useLayoutEffect(() => {
    if (!root.current.hasAttribute("data-intro") || prefersReducedMotion()) return;
    const logo = q(".tlayer__logo")[0];
    const drop = q(".tlayer__drop")[0];
    const bob = gsap.to(logo, { y: -10, duration: 1.1, ease: "sine.inOut", yoyo: true, repeat: -1 });
    const drip = gsap
      .timeline({ repeat: -1, repeatDelay: 0.35 })
      .fromTo(drop, { y: 0, scaleY: 0.3, scaleX: 1, autoAlpha: 0 }, { scaleY: 1.3, autoAlpha: 1, duration: 0.45, ease: "power2.out" })
      .to(drop, { y: 70, scaleY: 1, duration: 0.42, ease: "power2.in" })
      .to(drop, { scaleX: 2.2, scaleY: 0.2, autoAlpha: 0, duration: 0.18, ease: "power2.out" });
    introLoop.current = [bob, drip];
    return () => introLoop.current?.forEach((t) => t.kill());
  }, []);

  useImperativeHandle(ref, () => ({
    get state() {
      return state.current;
    },

    setCovered: coverNow,

    cover() {
      return new Promise((resolve) => {
        tl.current?.kill();
        park();
        root.current.style.visibility = "visible";
        root.current.dataset.active = "";
        state.current = "covering";
        let done;
        settled.current = new Promise((r) => (done = r));
        const layers = q(".tlayer__layer");
        const tops = q(".tlayer__cap-top");
        tl.current = gsap.timeline({
          onComplete: () => {
            state.current = "covered";
            resolve();
            done();
          },
        });
        // the old page is fully hidden ~78% through the back layer's sweep:
        // the new page can start loading while the front layers settle
        tl.current.call(resolve, null, prefersReducedMotion() ? FADE : LAYER.cover * 0.78);
        if (prefersReducedMotion()) {
          tl.current.set(layers, { yPercent: 0, autoAlpha: 0 }).to(layers, { autoAlpha: 1, duration: FADE, ease: "sine.inOut" });
          return;
        }
        // each layer sweeps up leading with its rounded top edge: the curve
        // swells (sine) with the layer's speed, fullest halfway, and relaxes
        // to flat as it settles, so the screen ends fully covered
        const half = LAYER.cover / 2;
        layers.forEach((layer, i) => {
          const at = i * LAYER.stagger;
          tl.current.to(layer, { yPercent: 0, duration: LAYER.cover, ease: LAYER.ease }, at);
          tl.current.to(tops[i], { scaleY: 1, duration: half, ease: "sine.inOut" }, at);
          tl.current.to(tops[i], { scaleY: 0, duration: half, ease: "sine.inOut" }, at + half);
        });
      });
    },

    async reveal({ prompt = true } = {}) {
      await settled.current;
      return new Promise((resolve) => {
        tl.current?.kill();
        state.current = "revealing";
        const finish = () => {
          state.current = "hidden";
          root.current.removeAttribute("data-intro");
          park();
          resolve();
        };
        if (prefersReducedMotion()) {
          tl.current = gsap.timeline({ onComplete: finish }).to(q(".tlayer__layer"), { autoAlpha: 0, duration: FADE, ease: "sine.inOut" });
          return;
        }
        // lift off front first; each layer's bottom end bends with its speed.
        // -125%: far enough that the rounded end clears the top too.
        const lift = q(".tlayer__layer").reverse();
        const ends = q(".tlayer__cap").reverse();
        const half = LAYER.reveal / 2;
        const ease = prompt ? "power2.inOut" : LAYER.ease;
        tl.current = gsap.timeline({ onComplete: finish });
        lift.forEach((layer, i) => {
          const at = (prompt ? 0 : 0.05) + i * LAYER.stagger;
          tl.current.to(layer, { yPercent: -125, duration: LAYER.reveal, ease }, at);
          tl.current.to(ends[i], { scaleY: 1, duration: half, ease: "sine.inOut" }, at);
          tl.current.to(ends[i], { scaleY: 0.3, duration: half, ease: "sine.inOut" }, at + half);
        });
      });
    },

    setProgress(v) {
      const fill = q(".tlayer__bar-fill")[0];
      const count = q(".tlayer__count-value")[0];
      if (fill) gsap.set(fill, { scaleX: v });
      if (count) count.textContent = String(Math.round(v * 100));
    },

    endIntro() {
      return new Promise((resolve) => {
        gsap.to(q(".tlayer__intro"), {
          autoAlpha: 0,
          duration: 0.45,
          delay: 0.2,
          ease: "sine.inOut",
          onComplete: () => {
            introLoop.current?.forEach((t) => t.kill());
            resolve();
          },
        });
      });
    },
  }));

  return (
    // data-intro: on screen from the first paint (CSS), until the loader ends
    <div ref={root} className="tlayer" data-intro="" aria-hidden="true">
      {COLORS.map((c) => (
        <div key={c} className={`tlayer__layer tlayer__layer--${c}`}>
          <span className="tlayer__cap-top" />
          <span className="tlayer__cap" />
          {c === "yellow" && (
            // the visible screen on the yellow layer, riding with it
            <div className="tlayer__stage">
              <div className="tlayer__intro tlayer__mark">
                <div className="tlayer__logo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={brand.wordmark.src} width={brand.wordmark.width} height={brand.wordmark.height} alt="" fetchPriority="high" />
                  <span className="tlayer__drop" />
                </div>
              </div>
              <p className="tlayer__intro tlayer__count">
                <span className="tlayer__count-value">0</span>
                <span className="tlayer__count-unit">%</span>
              </p>
              <div className="tlayer__intro tlayer__bar">
                <div className="tlayer__bar-fill" />
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
