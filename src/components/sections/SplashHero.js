"use client";

// ============================================================================
// THE OPENING SCREEN — a bold blue poster:
//
//   headline  SCOOP SMILE REPEAT, tall and condensed, edge to edge along the
//             bottom (fitted to the width in JS; on phones one word a line)
//   box       the Scoopa box in the middle, standing over the headline
//   left      a short intro
//   right     three round flavour thumbnails (a flat illustrated scoop in
//             each flavour's own colours, no photos) and a short line of copy. A
//             click swaps the box: the old one scales down to nothing as it
//             spins away, while the new one grows in from nothing, spinning
//             round to rest, the two overlapping (no fades)
//   doodles   three yellow hand-drawn Lottie marks (lib/heroDoodles.js): a
//             zigzag by the intro, a coil by the side copy, rays on the
//             headline
//   swirls    faint contour lines in the background
//
//   Entrance  on the first load only (once per visit), timed to the
//             loader's lift (its layers clear the screen bottom first): the
//             letters rise out of their masks as the headline is uncovered,
//             then the box drops in turning, the copy and thumbnails follow
//             and the doodles draw themselves, each as its area clears.
//             Arriving here later (a page change, back/forward) the screen is
//             simply there, at rest, the doodles already drawn.
//   Always    the box floats and slowly turns; the doodles "boil" like
//             hand-drawn animation.
//   Pointer   the layers shift by their depth; a doodle leans towards the
//             cursor and springs when it arrives (hover devices only).
//   Headline  soft, inflated letters (lib/softLetters.js): the cursor pushes
//             and squashes them, the push ripples along the word, a click
//             or tap puffs a letter up and it wobbles back.
//   Scroll    the box lifts away, the headline stays behind.
//
// Everything pauses while the screen is out of view. Reduced motion: the
// screen is shown at rest.
// Copy: data/content.js (splashHero) · styles: app/styles/sections/opening.css
// ============================================================================
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { useGsap } from "@/hooks/useGsap";
import { isTouch, prefersReducedMotion } from "@/lib/motion";
import { isAppReady, onAppReady } from "@/lib/appState";
import { createSoftLetters } from "@/lib/softLetters";
import { createDoodles } from "@/lib/heroDoodles";
import ModelFallback from "@/components/product/ModelFallback";
import { productBySlug } from "@/data/products";
import { splashHero as copy } from "@/data/content";

const DRIFT = { x: 40, y: 22 }; // px at the screen's edge, × each layer's depth
const DAMP = 0.07; // share of the remaining distance per 60 fps frame
const REST = 62; // degrees: the box's resting turn (front and left side show)
const PHONE = "(max-aspect-ratio: 85/100)"; // keep in step with opening.css
// the entrance: seconds after the loader starts lifting (measured: its layers
// uncover the headline at ~1.0–1.15 s, the box at ~1.25 s, the intro copy at
// ~1.35 s, at every screen size), then each piece's start within it; the
// letters' rise
const ENTER = {
  afterLoader: 0.95,
  at: { box: 0.3, copy: 0.45, thumbs: 0.6, doodles: 0.8 },
  rise: 1.2,
  stagger: 0.035,
  ease: "power4.out",
};
// the headline: share of the width it fills, its height (share of the screen,
// at most maxStretch × normal), the gap under it (share of the screen)
const TITLE = { width: 0.965, height: 0.36, maxStretch: 3, gap: 0.012 };
// a flavour swap: the old box leaves, the new one arrives, overlapping
const SWAP = {
  out: { duration: 0.7, spin: 300, ease: "power2.in" }, // scale down to 0, spinning
  in: { at: 0.3, duration: 1.1, spin: 360, ease: "back.out(1.5)" }, // grow from 0, spinning to rest
};

// a flat, illustrated scoop of ice cream in a flavour's colours: a round
// dome with a drippy edge, a glossy highlight and a few darker flecks
function ScoopIcon({ color, light, ink }) {
  return (
    <svg className="splash-hero__scoop" viewBox="0 0 64 64" aria-hidden="true">
      <path
        d="M10 36c0-13 10-23 22-23s22 10 22 23c0 3-2 4-4 4-2 0-2 3-2 6 0 3-3 4-5 2-1-1-1-4-3-4-2 0-2 6-5 6s-3-5-5-5-2 3-4 3-3-2-3-4-2-4-4-4-4 0-5-1c-2-1-4-1-4-3z"
        fill={color}
      />
      <path d="M17 26c2-6 8-10 14-10" fill="none" stroke={light} strokeWidth="4" strokeLinecap="round" />
      <circle cx="19" cy="33" r="2.6" fill={light} />
      <g fill={ink} opacity="0.55">
        <circle cx="36" cy="24" r="1.6" />
        <circle cx="44" cy="31" r="1.4" />
        <circle cx="29" cy="32" r="1.3" />
        <circle cx="39" cy="36" r="1.5" />
      </g>
    </svg>
  );
}

export default function SplashHero() {
  const root = useRef(null);
  const turn = useRef(null); // ModelFallback hands back a setter for the box's turn
  const spinRef = useRef({ a: REST, off: 0 }); // the box's turn: a (idle sway) + off (a swap's spin)
  const outTurn = useRef(null); // the leaving box's turn setter
  const swapTl = useRef(null);
  const [outgoing, setOutgoing] = useState(null); // the flavour leaving, during a swap
  const doodlesRef = useRef(null);
  const [slug, setSlug] = useState(copy.flavours[0] || copy.product);
  const product = productBySlug(slug);
  const flavours = copy.flavours.map(productBySlug).filter(Boolean);

  // a freshly mounted box takes the current turn
  useEffect(() => {
    turn.current?.(spinRef.current.a + spinRef.current.off);
  }, [slug]);

  // a flavour swap (set up before the new box first paints)
  useLayoutEffect(() => {
    if (!outgoing) return;
    const el = root.current;
    const out = el.querySelector(".splash-hero__swap--out");
    const inn = el.querySelector(".splash-hero__swap--in");
    const spin = spinRef.current;
    const from = spin.a + spin.off;
    const leave = { a: from };
    spin.off = -SWAP.in.spin;
    turn.current?.(spin.a + spin.off);
    outTurn.current?.(from);
    gsap.set(inn, { scale: 0 });
    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(inn, { clearProps: "transform" });
        setOutgoing(null);
      },
    });
    // the old box: scales down to nothing as it spins away
    tl.to(out, { scale: 0, duration: SWAP.out.duration, ease: SWAP.out.ease }, 0)
      .to(leave, { a: from + SWAP.out.spin, duration: SWAP.out.duration, ease: SWAP.out.ease, onUpdate: () => outTurn.current?.(leave.a) }, 0)
      // the new box: grows in from nothing, spinning round to rest
      .to(inn, { scale: 1, duration: SWAP.in.duration, ease: SWAP.in.ease }, SWAP.in.at)
      .to(spin, { off: 0, duration: SWAP.in.duration, ease: "power3.out", onUpdate: () => turn.current?.(spin.a + spin.off) }, SWAP.in.at);
    swapTl.current = tl;
    return () => tl.kill();
  }, [outgoing, slug]);

  // fit the headline: one line along the bottom, fitted to the width and
  // stretched tall (each letter's --k, pivoting on its cap line), standing on
  // the screen's bottom edge. Phones: a word a line, unstretched.
  useGsap(() => {
    const el = root.current;
    const title = el.querySelector(".splash-hero__title");
    const inner = el.querySelector(".splash-hero__title-inner");
    const words = [...inner.querySelectorAll(".splash-hero__word")];
    const chars = [...inner.querySelectorAll(".splash-hero__ch")];
    const ctx = document.createElement("canvas").getContext("2d");
    const fit = () => {
      const W = el.clientWidth;
      const H = el.clientHeight;
      const phone = window.matchMedia(PHONE).matches;
      inner.style.fontSize = "100px";
      words.forEach((w) => (w.style.fontSize = ""));
      if (phone) {
        const sizes = words.map((w) => (100 * W * 0.94) / w.offsetWidth);
        words.forEach((w, i) => (w.style.fontSize = `${sizes[i]}px`));
        // no taller than ~40% of the screen
        const fitH = Math.min(1, (H * 0.4) / inner.offsetHeight);
        if (fitH < 1) words.forEach((w, i) => (w.style.fontSize = `${sizes[i] * fitH}px`));
      } else inner.style.fontSize = `${(100 * W * TITLE.width) / inner.scrollWidth}px`;
      // where the capitals' tops sit in each letter's box: the stretch's pivot
      const cs = getComputedStyle(words[0]);
      const fsz = parseFloat(cs.fontSize);
      ctx.font = `${cs.fontWeight} ${fsz}px ${cs.fontFamily}`;
      const m = ctx.measureText("H");
      const capH = m.actualBoundingBoxAscent;
      const capTop = (parseFloat(cs.lineHeight) - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + (m.fontBoundingBoxAscent - capH);
      inner.style.setProperty("--cap", `${capTop.toFixed(1)}px`);
      // stretched taller, up to ~36% of the screen's height (phones: not at all)
      const k = phone ? 1 : Math.max(1, Math.min(TITLE.maxStretch, (H * TITLE.height) / capH));
      chars.forEach((c) => c.style.setProperty("--k", k.toFixed(3)));
      // each word is the mask its letters rise out of: it reaches down to the
      // stretched letters' feet (--below), and they start just under it (--rise)
      const lh = parseFloat(cs.lineHeight) / fsz;
      for (const w of words) {
        const f = parseFloat(getComputedStyle(w).fontSize);
        const feet = ((capTop / fsz + (capH / fsz) * k) + 0.05) * f;
        w.style.setProperty("--below", `${(feet - lh * f).toFixed(1)}px`);
        w.style.setProperty("--rise", `${(feet + 0.05 * f).toFixed(1)}px`);
      }
      if (phone) {
        title.style.top = "";
        return;
      }
      // stood on the bottom edge (the stretch grows down from the cap line)
      title.style.top = `${H * (1 - TITLE.gap) - capH * k - capTop - inner.offsetTop}px`;
    };
    fit();
    document.fonts?.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // the doodles: loaded, and placed from the copy's lines (after the fit above)
  useGsap(() => {
    const el = root.current;
    const d = createDoodles(el, { still: prefersReducedMotion() });
    doodlesRef.current = d;
    d.place();
    document.fonts?.ready.then(() => d.place());
    const ro = new ResizeObserver(() => d.place());
    ro.observe(el);
    return () => {
      ro.disconnect();
      d.destroy();
      doodlesRef.current = null;
    };
  }, []);

  useGsap(
    () => {
      const el = root.current;
      const q = gsap.utils.selector(el);
      const one = (s) => q(s)[0];
      const spin = spinRef.current;
      const setTurn = () => turn.current?.(spin.a + spin.off);
      setTurn();
      if (prefersReducedMotion()) return;
      // the entrance plays once, with the first load's loader; mounted later
      // (a page change back here) the screen is already at rest
      const entrance = !isAppReady();

      const letters = q(".splash-hero__ch");
      const box = one(".splash-hero__box-rise");
      const doodles = doodlesRef.current;
      const copyBits = q(".splash-hero__intro, .splash-hero__side");
      const thumbs = q(".splash-hero__thumb");

      // ---- the entrance ----
      const rise = (_, c) => parseFloat(c.parentElement.style.getPropertyValue("--rise")) || c.offsetHeight * 1.1;
      if (entrance) {
        // the letters wait below their word masks, out of sight
        gsap.set(letters, { yPercent: 400 });
        gsap.set(box, { yPercent: -70, autoAlpha: 0 });
        gsap.set(copyBits, { y: 24, autoAlpha: 0 });
        gsap.set(thumbs, { scale: 0, autoAlpha: 0 });
        spin.a = REST - 140;
        setTurn();
      }

      const loops = [];
      let soft = null;
      const live = () => {
        // the letters leave their masks for good: free them to move
        const title = one(".splash-hero__title");
        title.classList.add("is-soft");
        soft = createSoftLetters({
          root: one(".splash-hero__title-inner"),
          words: q(".splash-hero__word"),
        });
        loops.push(gsap.to(one(".splash-hero__box-float"), { y: "-2.4cqh", duration: 2.8, ease: "sine.inOut", repeat: -1, yoyo: true }));
        loops.push(gsap.to(spin, { a: REST - 12, duration: 4.6, ease: "sine.inOut", repeat: -1, yoyo: true, onUpdate: setTurn }));
      };
      const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" }, onComplete: live });
      if (!entrance) tl.kill();
      // the letters rise out of their masks, one by one, left to right
      // (measured as they start, so a late font swap is allowed for)
      tl.fromTo(letters, { yPercent: 0, y: rise }, { y: 0, duration: ENTER.rise, ease: ENTER.ease, stagger: ENTER.stagger, immediateRender: false }, 0)
        .to(box, { yPercent: 0, autoAlpha: 1, duration: 1.5, ease: "cream" }, ENTER.at.box)
        .to(spin, { a: REST, duration: 1.9, ease: "power3.out", onUpdate: setTurn }, ENTER.at.box)
        .to(copyBits, { y: 0, autoAlpha: 1, duration: 1, ease: "power3.out", stagger: 0.07 }, ENTER.at.copy)
        .to(thumbs, { scale: 1, autoAlpha: 1, duration: 0.8, ease: "back.out(2)", stagger: 0.08 }, ENTER.at.thumbs)
        .add(() => doodles?.draw(), ENTER.at.doodles);
      let wait = null;
      let unReady = () => {};
      if (entrance) {
        // after the loader starts lifting: its layers clear the bottom of the
        // screen (the headline) first, the top last
        unReady = onAppReady(() => (wait = gsap.delayedCall(ENTER.afterLoader, () => tl.play())));
      } else {
        // already seen: everything in place, alive at once
        doodles?.show();
        live();
      }

      // ---- scroll: the box lifts away, the headline stays behind ----
      gsap
        .timeline({ scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: 0.6 } })
        .to(one(".splash-hero__title"), { yPercent: 18, ease: "none" }, 0)
        .to(one(".splash-hero__box-drift"), { yPercent: -26, scale: 1.06, ease: "none" }, 0)
        .to(q(".splash-hero__side-drift"), { yPercent: -60, ease: "none" }, 0);

      // ---- pause the loops while the screen is out of view ----
      const io = new IntersectionObserver(([e]) => {
        loops.forEach((t) => (e.isIntersecting ? t.resume() : t.pause()));
        soft?.pause(!e.isIntersecting);
        doodles?.pause(!e.isIntersecting);
      });
      io.observe(el);

      // ---- the pointer: one damped update on GSAP's ticker, asleep once settled ----
      let offPointer = () => {};
      if (!isTouch()) {
        const p = { tx: 0, ty: 0, x: 0, y: 0 };
        const layers = q("[data-depth]").map((n) => ({ d: +n.dataset.depth, x: gsap.quickSetter(n, "x", "px"), y: gsap.quickSetter(n, "y", "px") }));
        let running = false;
        const tick = (_t, dt) => {
          const k = 1 - Math.pow(1 - DAMP, dt / 16.67);
          p.x += (p.tx - p.x) * k;
          p.y += (p.ty - p.y) * k;
          for (const l of layers) {
            l.x(-p.x * DRIFT.x * l.d);
            l.y(-p.y * DRIFT.y * l.d);
          }
          if (Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) < 0.0005) {
            gsap.ticker.remove(tick);
            running = false;
          }
        };
        const move = (e) => {
          const r = el.getBoundingClientRect();
          if (e.clientY > r.bottom) return doodles?.release();
          doodles?.point(e.clientX, e.clientY);
          p.tx = (e.clientX / r.width) * 2 - 1;
          p.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
          if (!running) {
            running = true;
            gsap.ticker.add(tick);
          }
        };
        const leave = () => doodles?.release();
        window.addEventListener("pointermove", move, { passive: true });
        document.documentElement.addEventListener("pointerleave", leave);
        offPointer = () => {
          window.removeEventListener("pointermove", move);
          document.documentElement.removeEventListener("pointerleave", leave);
          gsap.ticker.remove(tick);
        };
      }

      return () => {
        unReady();
        wait?.kill();
        io.disconnect();
        offPointer();
        soft?.destroy();
        one(".splash-hero__title")?.classList.remove("is-soft");
      };
    },
    [],
    root,
  );

  // a new flavour: the old box leaves as the new one arrives (see SWAP)
  const pick = (s) => {
    if (s === slug) return;
    if (prefersReducedMotion()) {
      setSlug(s);
      return;
    }
    swapTl.current?.progress(1); // a swap still running ends at once
    setOutgoing(slug);
    setSlug(s);
  };

  return (
    <section ref={root} className="splash-hero" aria-label={copy.label}>
      <h1 className="sr-only">{copy.heading}</h1>

      <svg className="splash-hero__swirls" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M-60 210c180-120 380-150 520-40s90 260-90 300-420-30-430-140z" />
        <path d="M-20 250c140-80 300-100 400-20s60 190-70 220-320-20-330-110z" />
        <path d="M1080 120c160-90 400-70 500 60s30 300-160 330-430-60-440-200z" />
        <path d="M1130 170c120-60 300-50 370 45s20 220-120 240-320-45-325-150z" />
        <path d="M520 700c120-90 360-110 520-20s150 230-60 250-520 20-510-110z" />
      </svg>

      <div className="splash-hero__left splash-hero__side-drift">
        <div className="splash-hero__copy" data-depth="0.12">
          <p className="splash-hero__intro">{copy.intro}</p>
          <span className="splash-hero__doodle" data-doodle="zig" aria-hidden="true">
            <span className="splash-hero__doodle-art" />
          </span>
        </div>
      </div>

      <div className="splash-hero__right splash-hero__side-drift">
        <div className="splash-hero__copy" data-depth="0.12">
          <ul className="splash-hero__thumbs">
            {flavours.map((f) => (
              <li key={f.slug}>
                <button
                  type="button"
                  className={`splash-hero__thumb${f.slug === slug ? " is-on" : ""}`}
                  aria-pressed={f.slug === slug}
                  aria-label={copy.flavourPick.replace("{name}", f.name)}
                  onClick={() => pick(f.slug)}
                >
                  <ScoopIcon color={f.card.bg} light={f.card.glow} ink={f.card.ink} />
                </button>
              </li>
            ))}
          </ul>
          <p className="splash-hero__side">{copy.side}</p>
          <span className="splash-hero__doodle" data-doodle="coil" aria-hidden="true">
            <span className="splash-hero__doodle-art" />
          </span>
        </div>
      </div>

      <div className="splash-hero__title" aria-hidden="true">
        <span className="splash-hero__title-inner" data-depth="0.06">
          {copy.title.split(" ").map((word, w) => (
            <span key={w} className="splash-hero__word">
              {[...word].map((ch, i) => (
                <span key={i} className="splash-hero__ch">
                  <span className="splash-hero__glyph">{ch}</span>
                </span>
              ))}
            </span>
          ))}
        </span>
        <span className="splash-hero__doodle" data-doodle="rays" aria-hidden="true">
          <span className="splash-hero__doodle-art" />
        </span>
      </div>

      <div className="splash-hero__box" role="img" aria-label={copy.boxLabel.replace("{name}", product.name)}>
        <div className="splash-hero__box-drift">
          <div data-depth="0.32">
            <div className="splash-hero__box-rise">
              <div className="splash-hero__box-float">
                <div className="splash-hero__box-swap">
                  {outgoing && (
                    <div key={`out-${outgoing}`} className="splash-hero__swap splash-hero__swap--out">
                      <ModelFallback product={productBySlug(outgoing)} angleRef={outTurn} />
                    </div>
                  )}
                  <div key={`in-${product.slug}`} className="splash-hero__swap splash-hero__swap--in">
                    <ModelFallback product={product} angleRef={turn} priority />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
