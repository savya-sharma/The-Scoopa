"use client";

// ============================================================================
// ProductCarousel — the product slider (all flavours, both families).
//
// • The active box is large near the centre; its neighbours sit close either
//   side at varied heights, tilts and sizes, entering and leaving through the
//   screen edges (no fading). It loops endlessly in both directions.
// • Drag or swipe the stage, or ←/→ when it has focus. While dragging, the
//   boxes trail the pointer through a frame-rate-independent lerp (a soft,
//   weighty follow, not glued to the cursor). A release carries the drag's
//   momentum: the pointer's recent speed (fading if it had paused) projects
//   where friction would carry it, and the glide leaves at the boxes' own
//   speed and decelerates softly onto the nearest product in that direction
//   (a fast flick travels several).
// • One physics loop (only while on screen) makes the boxes float gently.
// • The entrance (intro, once per visit): when the stage first scrolls into
//   view, the boxes rise one after another from below into their exact
//   carousel places (the centre first, then its neighbours outwards), each
//   turning in from a quarter-turn and settling with a slight overshoot.
//   Then the floating eases in, the flavour caption appears and the slider
//   unlocks. It only animates its own layer (.carousel__rise), between the
//   slide's place and its float, so nothing jumps when the slider takes
//   over. Skipped with reduced motion and when a box flies back in.
// • Under the slider: the active flavour's name and family (also announced
//   to screen readers).
// • onChange tells the section the active product. Only the active slide may
//   load a 3D model.
// • Clicking a box (or Enter on the stage) opens that flavour's page: the
//   box itself flies there (components/product/ProductFlight.js). The
//   slider gives the flight its API (flightKey → lib/productFlight.js):
//   where a box is, hiding/showing it, fading the rest of the section, and
//   reopening on the same flavour when the visitor comes back.
//
//   ref.current.show(i) — glide to product i (the shortest way round)
// ============================================================================
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { EASE, isTouch, prefersReducedMotion } from "@/lib/motion";
import ProductModelViewer from "@/components/product/ProductModelViewer";
import { productsSection } from "@/data/content";
import { categoryById } from "@/data/products";
import { flight, productHref, readBox } from "@/lib/productFlight";
import { getQuietNavigator, onAppReady } from "@/lib/appState";
import { enterProduct } from "@/components/product/ProductFlight";

// The arrangement (after the reference): the active box large and near the
// centre, its neighbours close by, at varied heights, tilts and sizes.
// Everything is a smooth function of a box's distance from the centre, so
// the scatter flows continuously as the carousel moves, in both directions.
const ARRANGE = {
  rise: 9, // % of the slide: boxes to the left sit higher, to the right lower
  tilt: 12, // degrees of lean either side of centre
  lean: 2, // a slight lean for every box
  shrink1: 0.24, // how much smaller the first neighbours are
  shrink2: 0.1, // and each slot further out
};

const wrap = (v, n) => ((v % n) + n) % n;

// The entrance, per screen size (gsap.matchMedia): the gap between boxes
// (s), how long each rise takes (s), the quarter-turn each box turns in
// from (deg), its lean (deg), how far out it starts (px per slot from the
// centre) and how much smaller (depth).
const INTRO = {
  start: "top 72%",
  wide: { stagger: 0.16, rise: 1.15, turn: 80, lean: 9, drift: 70, depth: 0.82 },
  tablet: { stagger: 0.14, rise: 1.05, turn: 70, lean: 7, drift: 44, depth: 0.85 },
  phone: { stagger: 0.12, rise: 0.95, turn: 60, lean: 5, drift: 22, depth: 0.88 },
};

export default function ProductCarousel({ ref, products, label = productsSection.carouselLabel, onChange, flightKey = "products", intro = true }) {
  const n = products.length;
  const root = useRef(null);
  const stage = useRef(null);
  const viewers = useRef([]);
  const pos = useRef(0);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const settle = useRef(null);
  const spacing = useRef(300);
  const reduce = useRef(false);
  const clock = useRef(0); // the float loop's time
  const amp = useRef(products.map(() => 1)); // each box's float strength (0 while it is away)
  const moved = useRef(false); // the last press was a drag, not a click
  const hover = useRef(products.map(() => 0)); // each box's hover half-turn (0 → 180°)
  const hoverTo = useRef(null); // set by the pointer effect: hoverTo(i) turns box i, -1 releases all
  const hoverTick = useRef(null); // set by the pointer effect: re-checks the hover each frame
  const locked = useRef(intro); // no drag, hover, keys or clicks until the entrance has played
  const introTurn = useRef(products.map(() => 0)); // each box's extra turn while it rises
  const restored = useRef(false); // a box flew back in: no entrance
  const caption = useRef(null);
  const skipIntro = useRef(null); // set by the entrance: drops it, everything at rest

  const layout = useCallback(() => {
    const slides = stage.current?.querySelectorAll(".carousel__slide");
    if (!slides) return;
    const s = spacing.current;
    const half = stage.current.offsetWidth / 2;
    const slideHalf = stage.current.offsetHeight / 2;
    const blurMax = stage.current.offsetWidth < 700 ? 1.6 : 2.6; // px: lighter on phones
    slides.forEach((el, i) => {
      // distance from the active slot. The loop wraps at ±n/2 slots, which the
      // spacing keeps well beyond the screen edge, so the jump is never seen.
      const off = wrap(i - pos.current + n / 2, n) - n / 2;
      const a = Math.abs(off);
      const scale = 1 - ARRANGE.shrink1 * Math.min(a, 1) - ARRANGE.shrink2 * Math.max(0, a - 1);
      const x = off * s;
      // no fading: a box is only hidden once it is entirely off screen
      const offscreen = Math.abs(x) - slideHalf * scale > half + 40;
      // frosted glass away from the centre: none on the centre box, a soft
      // blur by the first neighbour (smoothstep, so it eases in as a box slides
      // away). Only written when it changes, so a still carousel never repaints.
      const k = Math.min(1, Math.max(0, (a - 0.05) / 0.95));
      const f = k * k * (3 - 2 * k);
      const frost = f < 0.01 || offscreen ? "" : `blur(${(f * blurMax).toFixed(2)}px) saturate(${(1 - 0.14 * f).toFixed(3)}) brightness(${(1 + 0.05 * f).toFixed(3)})`;
      if (el.dataset.frost !== frost) {
        el.style.filter = frost;
        el.dataset.frost = frost;
      }
      gsap.set(el, {
        x,
        yPercent: ARRANGE.rise * Math.sin(off * 0.85),
        rotate: ARRANGE.lean - ARRANGE.tilt * Math.sin(off * 0.9),
        scale,
        autoAlpha: offscreen ? 0 : 1,
        zIndex: 10 - Math.round(a * 2),
      });
      el.dataset.off = off;
    });
    const idx = wrap(Math.round(pos.current), n);
    if (idx !== activeRef.current) {
      activeRef.current = idx;
      setActive(idx);
    }
  }, [n]);

  // glide to a position. velocity (slides/s, optional): the drag's speed at
  // release — the settle starts at that speed and decelerates (power4.out
  // starts at 4 × distance / duration, so duration = 4 × distance / speed)
  const goTo = useCallback(
    (target, velocity = 0) => {
      settle.current?.kill();
      if (reduce.current) {
        pos.current = target;
        layout();
        return;
      }
      const dist = Math.abs(target - pos.current);
      let duration = 0.6 + Math.min(dist, 4) * 0.18;
      let ease = "power3.out";
      if (Math.abs(velocity) > 0.3 && Math.sign(velocity) === Math.sign(target - pos.current)) {
        duration = (4 * dist) / Math.abs(velocity); // leaves at the release speed
        ease = "power4.out"; // a long, soft coast to rest
      }
      duration = Math.min(2.2, Math.max(0.5, duration));
      settle.current = gsap.to(pos, { current: target, duration, ease, onUpdate: layout });
    },
    [layout],
  );
  const step = useCallback((dir) => goTo(Math.round(pos.current) + dir), [goTo]);
  const show = useCallback(
    (i) => {
      if (locked.current) return; // not while the entrance plays
      const cur = Math.round(pos.current);
      let d = wrap(i - cur, n);
      if (d > n / 2) d -= n;
      goTo(cur + d);
    },
    [goTo, n],
  );
  useImperativeHandle(ref, () => ({ show }), [show]);

  // a box's float and turn at time t (neighbours face the active one, which sways)
  const motionOf = useCallback((i, off, t) => {
    const a = reduce.current ? 0 : amp.current[i];
    return {
      angle: -off * 26 + Math.sin(t * 0.9) * 10 * Math.max(0, 1 - Math.abs(off)) * a,
      fy: Math.sin(t * 1.1 + i * 0.9) * 6 * a,
      fr: Math.sin(t * 0.7 + i * 1.7) * 1.1 * a,
    };
  }, []);

  // size (before the first paint, so a returning flight can measure it),
  // then the float loop
  useLayoutEffect(() => {
    reduce.current = prefersReducedMotion();
    // reopening on the flavour the visitor last looked at
    if (flight.restore?.key === flightKey) {
      const i = products.findIndex((p) => p.slug === flight.restore.slug);
      if (i >= 0) pos.current = i;
      flight.restore = null;
      restored.current = true;
    }
    const measure = () => {
      const w = stage.current.offsetWidth;
      // four slots across the stage: ±1.5 slots from the centre
      // close together, as in the reference: boxes nearly touch. (Always more
      // than ±n/2 slots to the edge, so the loop's wrap happens off screen.)
      spacing.current = w < 700 ? w * 0.46 : w < 1100 ? w * 0.36 : Math.min(w * 0.27, 560);
      layout();
    };
    measure();
    window.addEventListener("resize", measure);
    const turn = (_, dtMs) => {
      const dt = Math.min(0.05, dtMs / 1000) || 0.016;
      clock.current += dt;
      hoverTick.current?.(); // the carousel may have moved under a still mouse
      stage.current?.querySelectorAll(".carousel__slide").forEach((s, i) => {
        const m = motionOf(i, Number(s.dataset.off || 0), clock.current);
        viewers.current[i]?.setAngle(m.angle + hover.current[i] + introTurn.current[i]);
        if (reduce.current) return;
        // the box floats, each on its own rhythm
        const float = s.firstElementChild?.firstElementChild;
        if (float) float.style.transform = `translate3d(0, ${m.fy.toFixed(2)}px, 0) rotate(${m.fr.toFixed(2)}deg)`;
      });
    };
    turn(0, 0);
    let running = false;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) gsap.ticker.add(turn);
      else if (!e.isIntersecting && running) gsap.ticker.remove(turn);
      running = e.isIntersecting;
    });
    io.observe(stage.current);
    return () => {
      window.removeEventListener("resize", measure);
      io.disconnect();
      gsap.ticker.remove(turn);
    };
  }, [layout, motionOf, flightKey, products]);

  // open a flavour: its box flies to the product's page
  const enter = useCallback(
    (i) => {
      settle.current?.kill();
      enterProduct({ key: flightKey, index: i, product: products[i] });
    },
    [flightKey, products],
  );

  // the flight's handle on this slider (lib/productFlight.js)
  useLayoutEffect(() => {
    const slides = () => stage.current.querySelectorAll(".carousel__slide");
    const floats = () => stage.current.querySelectorAll(".carousel__float");
    const decor = () => root.current.closest("section")?.querySelectorAll("[data-flight-fade]") || [];
    const others = (i) => [...floats()].filter((_, k) => k !== i);
    const api = {
      pos: () => pos.current,
      // a box's visual state right now
      read(i) {
        const el = slides()[i];
        const m = motionOf(i, Number(el.dataset.off || 0), clock.current);
        // (with its hover half-turn, so the flight starts from what is seen)
        return readBox(el, { fy: m.fy, fr: m.fr, angle: m.angle + hover.current[i] });
      },
      hideSlide: (i) => (floats()[i].style.visibility = "hidden"),
      showSlide(i) {
        floats()[i].style.visibility = "";
        // its float eases back in, from rest
        gsap.to(amp.current, { [i]: 1, duration: 1.4, ease: "sine.inOut" });
      },
      // everything but the travelling box fades away
      leave(i) {
        gsap.to(others(i), { opacity: 0, duration: 0.35, ease: "power2.in", stagger: 0.02 });
        gsap.to(decor(), { autoAlpha: 0, y: -16, duration: 0.35, ease: "power2.in" });
      },
      // coming back: on the same flavour, the box away, the rest hidden
      prepareReturn(i, p) {
        skipIntro.current?.(); // a box flying back in: no entrance
        settle.current?.kill();
        hoverTo.current?.(-1, true);
        let target = Math.round(p);
        if (wrap(target, n) !== i) target = i;
        pos.current = target;
        layout();
        amp.current[i] = 0;
        gsap.set(others(i), { opacity: 0 });
        gsap.set(decor(), { autoAlpha: 0 });
        floats()[i].style.visibility = "hidden";
      },
      enterBack(i) {
        gsap.to(others(i), { opacity: 1, duration: 0.45, ease: "power2.out", stagger: 0.03 });
        gsap.fromTo(decor(), { y: -16 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: "power2.out" });
      },
    };
    flight.carousels.set(flightKey, api);
    // warm the product pages, so the flight never waits for one
    const t = setTimeout(() => products.forEach((p) => getQuietNavigator()?.prefetch(productHref(p.slug))), 2500);
    return () => {
      clearTimeout(t);
      if (flight.carousels.get(flightKey) === api) flight.carousels.delete(flightKey);
    };
  }, [flightKey, layout, motionOf, n, products]);

  // the entrance: once, when the stage first scrolls into view (after the loader)
  useLayoutEffect(() => {
    const el = root.current;
    const rises = () => [...stage.current.querySelectorAll(".carousel__rise")];
    const done = () => {
      locked.current = false;
      introTurn.current.fill(0);
      el.dataset.intro = "done";
      gsap.set(rises(), { clearProps: "transform,opacity,visibility" });
      gsap.set(caption.current, { clearProps: "opacity,visibility,transform" });
    };
    if (!intro || reduce.current || restored.current) {
      done();
      return;
    }
    // waiting below, out of sight (the CSS hides them from the first paint too)
    gsap.set(rises(), { autoAlpha: 0 });
    gsap.set(caption.current, { autoAlpha: 0 });

    let cfg = INTRO.wide;
    const mm = gsap.matchMedia();
    mm.add({ wide: "(min-width: 1100px)", tablet: "(min-width: 700px) and (max-width: 1099px)", phone: "(max-width: 699px)" }, (ctx) => {
      const c = ctx.conditions;
      cfg = c.wide ? INTRO.wide : c.tablet ? INTRO.tablet : INTRO.phone;
    });

    let played = false;
    let tl = null;
    let st = null;
    const play = () => {
      if (played) return;
      played = true;
      const slides = [...stage.current.querySelectorAll(".carousel__slide")];
      const stageBox = stage.current.getBoundingClientRect();
      // the boxes in view rise; those off screen (they enter later, through
      // the edges) are simply put in place. The centre box first, then its
      // neighbours outwards, the left one of each pair first.
      const shown = slides
        .map((s, i) => ({ s, i, off: Number(s.dataset.off || 0) }))
        .filter(({ s }) => s.style.visibility !== "hidden")
        .sort((a, b) => Math.abs(a.off) - Math.abs(b.off) || a.off - b.off);
      const shownSet = new Set(shown.map((x) => x.i));
      slides.forEach((s, i) => !shownSet.has(i) && gsap.set(s.querySelector(".carousel__rise"), { autoAlpha: 1 }));

      tl = gsap.timeline({ onComplete: done });
      shown.forEach(({ s, i, off }, k) => {
        const rise = s.querySelector(".carousel__rise");
        const scale = gsap.getProperty(s, "scale") || 1;
        // from just below the screen (or a stage-height down, if the stage's
        // foot is already off screen), in the slide's own (scaled) units
        const top = s.getBoundingClientRect().top;
        const dy = (Math.max(window.innerHeight - top, stageBox.height) + 60) / scale;
        const side = off < -0.01 ? -1 : off > 0.01 ? 1 : k % 2 ? 1 : -1;
        const at = k * cfg.stagger;
        tl.fromTo(
          rise,
          { y: dy, x: off * cfg.drift, autoAlpha: 1 },
          { y: 0, x: 0, duration: cfg.rise, ease: "back.out(1.15)" }, // a slight overshoot, then it settles
          at,
        )
          .fromTo(rise, { rotate: side * cfg.lean, scale: cfg.depth }, { rotate: 0, scale: 1, duration: cfg.rise * 1.1, ease: "power3.out" }, at)
          // the box turns in from a quarter-turn (the physics loop adds this)
          .fromTo(introTurn.current, { [i]: -side * cfg.turn }, { [i]: 0, duration: cfg.rise * 1.25, ease: "power3.out" }, at)
          // its float eases in once it has nearly landed
          .fromTo(amp.current, { [i]: 0 }, { [i]: 1, duration: 1.2, ease: "sine.inOut" }, at + cfg.rise * 0.7);
      });
      // as the last box lands: the flavour caption appears and the slider
      // unlocks (the last turns and floats finish under the visitor's hand)
      const landed = (shown.length - 1) * cfg.stagger + cfg.rise * 0.8;
      tl.fromTo(caption.current, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power2.out" }, landed - 0.15).call(
        () => (locked.current = false),
        null,
        landed,
      );
    };

    const atRest = () => {
      played = true;
      st?.kill();
      tl?.kill();
      amp.current.fill(1);
      done();
    };
    skipIntro.current = () => !played && atRest();
    const unready = onAppReady(() => {
      if (played) return;
      st = ScrollTrigger.create({ trigger: stage.current, start: INTRO.start, once: true, onEnter: play });
      if (played) return;
      // already scrolled past it (a deep link further down): just show it
      if (st.progress >= 1) atRest();
      // already on screen when the page opens (the /products page): play now
      else if (stage.current.getBoundingClientRect().top < window.innerHeight * 0.95) play();
    });
    return () => {
      skipIntro.current = null;
      unready();
      st?.kill();
      tl?.kill();
      mm.revert();
    };
  }, [intro]);

  // drag / swipe with momentum (+ the tiny cursor label)
  useEffect(() => {
    const el = stage.current;
    const label = root.current.querySelector(".carousel__cursor");
    const lx = gsap.quickTo(label, "x", { duration: 0.3, ease: "power3.out" });
    const ly = gsap.quickTo(label, "y", { duration: 0.3, ease: "power3.out" });
    let dragging = false;
    let decided = false;
    let startX = 0;
    let startY = 0;
    let startPos = 0;
    let samples = []; // recent [time, x], for the release velocity
    // the lerped follow: the pointer sets `aim`, the boxes ease toward it each
    // frame (exponential smoothing, the same feel at 60 or 120 Hz). `shown`
    // tracks the boxes' own speed (slides/s), handed to the glide on release.
    const FOLLOW = 14; // higher = tighter to the pointer
    let aim = 0;
    let shown = 0;
    const follow = (_, dtMs) => {
      const dt = Math.min(0.05, dtMs / 1000) || 0.016;
      const before = pos.current;
      pos.current += (aim - pos.current) * (1 - Math.exp(-FOLLOW * dt));
      if (Math.abs(aim - pos.current) < 1e-4) pos.current = aim;
      const v = (pos.current - before) / dt;
      shown += (v - shown) * Math.min(1, dt * 20);
      layout();
    };
    let following = false;
    const startFollow = () => {
      if (following || reduce.current) return;
      following = true;
      shown = 0;
      gsap.ticker.add(follow);
    };
    const stopFollow = () => {
      if (!following) return;
      following = false;
      gsap.ticker.remove(follow);
    };
    let pressed = -1; // the box pressed (a press without a drag opens it)
    const slideEls = () => [...el.querySelectorAll(".carousel__slide")];

    // ---- which box is under a point -------------------------------------
    // Not the browser's hit-test of the 3D faces: across nested 3D scenes
    // (and the frosted slides' filters) its order is unreliable, and the faces
    // change shape as a box turns, so a box half-way round "lost" the pointer
    // at its edges and flickered back. Instead each box has a fixed zone: its
    // widest outline at any turn (front width and depth: hypot(W, D)), in the
    // slide's own frame, so the slide's position, tilt, size and float carry
    // it along. The frontmost box whose zone holds the point wins.
    const sizes = []; // per slide: [half width, half height] of the zone, unscaled px
    const zoneSize = (s, i) => {
      if (!sizes[i]) {
        const front = s.querySelector(".pack__face--front");
        const side = s.querySelector(".pack__face--right");
        // no box (a 3D model or an image): the central part of the slide
        sizes[i] = front && side ? [Math.hypot(front.offsetWidth, side.offsetWidth) / 2, front.offsetHeight * 0.56] : [s.offsetWidth * 0.3, s.offsetHeight * 0.4];
      }
      return sizes[i];
    };
    const indexAt = (x, y) => {
      let best = -1;
      let bestZ = -Infinity;
      slideEls().forEach((s, i) => {
        if (s.style.visibility === "hidden" || s.querySelector(".carousel__float")?.style.visibility === "hidden") return;
        const pack = s.querySelector(".pack, .model-fallback, .product-viewer");
        if (!pack) return;
        const r = pack.getBoundingClientRect(); // its centre: the box's centre, wherever it has been moved
        const rot = (gsap.getProperty(s, "rotation") * Math.PI) / 180;
        const sc = gsap.getProperty(s, "scale") || 1;
        const dx = x - (r.left + r.width / 2);
        const dy = y - (r.top + r.height / 2);
        // into the slide's frame (undo its tilt and size)
        const lx = (dx * Math.cos(rot) + dy * Math.sin(rot)) / sc;
        const ly = (-dx * Math.sin(rot) + dy * Math.cos(rot)) / sc;
        const [hw, hh] = zoneSize(s, i);
        const z = Number(s.style.zIndex) || 0;
        if (Math.abs(lx) <= hw && Math.abs(ly) <= hh && z > bestZ) {
          best = i;
          bestZ = z;
        }
      });
      return best;
    };

    // ---- hover: the box under the mouse turns half round ---------------------
    // One tween per box, always heading for 0° or 180°: a new target kills the
    // old tween and starts from wherever the box is, at a duration in
    // proportion to the way left, so rapid enter/leave never strands a box
    // part-way. The angle is only an offset: the physics loop adds it to the
    // carousel's own turn and is the one writer of the box's transform, so
    // dragging, the float and the hover never overwrite each other.
    let current = -1; // the box turned (or turning) towards 180°
    const turns = [];
    const turnTo = (i, deg, instant) => {
      turns[i]?.kill();
      turns[i] = null;
      const left = Math.abs(deg - hover.current[i]);
      if (instant || reduce.current || left < 0.5) {
        hover.current[i] = deg;
        return;
      }
      turns[i] = gsap.to(hover.current, {
        [i]: deg,
        duration: 0.25 + 0.65 * (left / 180),
        ease: "power2.inOut",
        onComplete: () => (turns[i] = null),
      });
    };
    const setHover = (i, instant = false) => {
      if (i === current) return; // still on the same box: no retrigger
      if (current >= 0) turnTo(current, 0, instant);
      current = i;
      if (i >= 0) turnTo(i, 180, instant);
      el.classList.toggle("is-over-product", i >= 0);
    };
    // release everything (navigation, unmount): every box back to 0°
    const resetHover = (instant) => {
      setHover(-1, instant);
      hover.current.forEach((a, i) => a !== 0 && turnTo(i, 0, instant));
    };
    hoverTo.current = (i, instant) => (i < 0 ? resetHover(instant) : setHover(i, instant));

    let inside = false; // the mouse is over the stage
    let px = 0;
    let py = 0;
    const probe = (acquire) => {
      if (!inside || dragging) return; // a press or a drag: hover waits
      const i = indexAt(px, py);
      if (i === current) return;
      // while the carousel glides under a still mouse, a box may leave the
      // pointer, but none is picked up until the mouse moves or the glide ends
      setHover(acquire ? i : -1);
    };
    // every frame (the physics loop), for a carousel moving under a still mouse
    hoverTick.current = () => {
      if (!inside || dragging) return;
      probe(!settle.current?.isActive());
    };
    const hoverMove = (e) => {
      if (e.pointerType !== "mouse" || locked.current) return;
      inside = true;
      px = e.clientX;
      py = e.clientY;
      probe(true);
    };

    const down = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target.closest("a, button") || locked.current) return;
      dragging = true;
      decided = e.pointerType === "mouse";
      startX = e.clientX;
      startY = e.clientY;
      startPos = pos.current; // catch the carousel mid-glide, where it is
      aim = startPos;
      moved.current = false;
      pressed = indexAt(e.clientX, e.clientY); // the same zones as the hover
      samples = [[performance.now(), e.clientX]];
      settle.current?.kill();
      if (decided) {
        el.setPointerCapture?.(e.pointerId);
        el.classList.add("is-dragging");
      }
    };
    const track = (e) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      lx(e.clientX - r.left);
      ly(e.clientY - r.top);
    };
    const move = (e) => {
      if (!dragging) return;
      if (!decided) {
        const dx = Math.abs(e.clientX - startX);
        const dy = Math.abs(e.clientY - startY);
        if (dx + dy < 7) return;
        decided = true;
        if (dy > dx) {
          dragging = false; // a vertical swipe: let the page scroll
          return;
        }
        el.setPointerCapture?.(e.pointerId);
        el.classList.add("is-dragging");
      }
      if (!moved.current && Math.abs(e.clientX - startX) > 6) {
        moved.current = true;
        setHover(-1); // a drag: the hovered box turns back, none turns until it ends
      }
      const now = performance.now();
      samples.push([now, e.clientX]);
      while (samples.length > 2 && now - samples[0][0] > 120) samples.shift();
      aim = startPos - (e.clientX - startX) / spacing.current;
      if (reduce.current) {
        pos.current = aim;
        layout();
      } else startFollow();
    };
    const up = (e) => {
      if (!dragging) return;
      dragging = false;
      stopFollow();
      el.classList.remove("is-dragging");
      // a tap or click on a box, not a drag: open that flavour (handled here:
      // the stage captures the pointer, so the box never gets the click)
      if (e.type === "pointerup" && !moved.current && pressed >= 0) {
        enter(pressed);
        return;
      }
      // (the hover picks up again from the physics loop once the glide ends)
      // the pointer's release speed over its last ~120ms, fading the longer
      // it had paused before letting go (so a held stop still lands gently)
      const now = performance.now();
      const [t0, x0] = samples[0];
      const [t1, x1] = samples[samples.length - 1];
      const raw = t1 > t0 ? -((x1 - x0) / ((t1 - t0) / 1000)) / spacing.current : 0; // slides/s
      const v = raw * Math.exp(-Math.max(0, now - t1) / 90);
      // where friction would carry it (from where the pointer left it), then
      // the nearest product that way
      const projected = aim + Math.max(-4, Math.min(4, v * 0.45));
      const target = Math.abs(v) > 0.3 ? (v > 0 ? Math.ceil(projected - 0.15) : Math.floor(projected + 0.15)) : Math.round(projected);
      // the glide leaves at the boxes' own speed (they trail the pointer), or
      // the pointer's if that's faster in the same direction
      const speed = Math.sign(shown) === Math.sign(v) && Math.abs(v) > Math.abs(shown) ? v : shown || v;
      goTo(target, speed);
    };
    const noDrag = (e) => e.preventDefault();
    const showLabel = () => !isTouch() && gsap.to(label, { scale: 1, autoAlpha: 1, duration: 0.3, ease: EASE.pop });
    const leave = (e) => {
      gsap.to(label, { scale: 0.4, autoAlpha: 0, duration: 0.2 });
      if (e?.pointerType && e.pointerType !== "mouse") return;
      inside = false;
      setHover(-1);
    };
    el.addEventListener("dragstart", noDrag);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerenter", showLabel);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointermove", track, { passive: true });
    el.addEventListener("pointermove", hoverMove, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("blur", leave); // the window lost the mouse: no pointerleave comes
    return () => {
      stopFollow();
      window.removeEventListener("blur", leave);
      el.removeEventListener("dragstart", noDrag);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerenter", showLabel);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointermove", track);
      el.removeEventListener("pointermove", hoverMove);
      // no tween outlives the slider, and none is left part-way
      turns.forEach((t) => t?.kill());
      hover.current.fill(0);
      hoverTo.current = null;
      hoverTick.current = null;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [layout, goTo, enter]);

  const onKeyDown = (e) => {
    if (locked.current) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      step(1);
    } else if ((e.key === "Enter" || e.key === " ") && e.target === stage.current) {
      e.preventDefault();
      enter(wrap(Math.round(pos.current), n));
    }
  };

  useEffect(() => {
    onChange?.(products[active], active);
  }, [active, products, onChange]);

  const p = products[active];
  const cat = categoryById(p.category);

  return (
    <div ref={root} className="carousel" role="region" aria-roledescription="carousel" aria-label={label} onKeyDown={onKeyDown} data-intro={intro ? "pending" : "done"}>
      {/* focusable, so ←/→ move through the flavours from the keyboard */}
      <div ref={stage} className="carousel__stage" tabIndex={0} aria-label={productsSection.keyboardHint}>
        {products.map((pr, i) => (
          <div key={pr.slug} className="carousel__slide" role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${n}: ${pr.name}`} aria-hidden={i !== active}>
            {/* the entrance's layer (moved only while the boxes rise in) */}
            <div className="carousel__rise">
              {/* the box floats (moved by the physics loop) */}
              <div className="carousel__float">
                <ProductModelViewer
                  ref={(v) => {
                    viewers.current[i] = v;
                  }}
                  product={pr}
                  interactive={false}
                  allowModel={i === active}
                  label={`${pr.name}, ${categoryById(pr.category).name}: packaging concept (placeholder artwork)`}
                />
              </div>
            </div>
          </div>
        ))}
        <span className="carousel__cursor" aria-hidden="true">
          {productsSection.dragHint}
        </span>
      </div>

      {/* the flavour in front (fades with the header when a box flies off) */}
      <p ref={caption} className="carousel__caption" aria-hidden="true" data-flight-fade="">
        <span key={p.slug} className="carousel__caption-text">
          <span className="carousel__caption-name">{p.name}</span>
          <span className="carousel__caption-family">{cat.name}</span>
        </span>
      </p>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {productsSection.announce.replace("{name}", p.name).replace("{category}", cat.name).replace("{index}", active + 1).replace("{total}", n)}
      </p>
    </div>
  );
}
