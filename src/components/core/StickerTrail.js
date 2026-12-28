"use client";

// ============================================================================
// STICKER TRAIL — the footer's ingredients, as die-cut Lottie stickers,
// laid along the cursor's path.
//
//   Moving   a sticker is stuck down every STEP px along the path, so they
//            sit edge to edge with no gap (slightly overlapping, the newest
//            on top), each popping on at a small random tilt. A moment
//            later each one drops: it falls away under gravity, turning and
//            fading. As they were laid one after another, they fall one
//            after another, so the tail keeps peeling off behind the cursor.
//   Resting  when the cursor stops, every sticker still stuck down
//            disappears together in a GSAP stagger, oldest first.
//
// Stickers: scripts/build-lottie.mjs → public/lottie/ing-*.json (chocolate
// chip, pistachio, jelly cube, waffle piece, sprinkles), in this order.
// A fixed pool of elements is reused (no DOM churn); each has its own
// Lottie, which only plays while its sticker is on screen.
//
// Desktop (fine pointer + hover) only; off for touch and reduced motion
// (re-checked if either changes). Starts after the loader. pointer-events:
// none throughout. Styles: app/styles/core/sticker-trail.css
// ============================================================================
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { onAppReady } from "@/lib/appState";

const KINDS = ["choc", "pistachio", "jelly", "waffle", "sprinkles"];
const T = {
  pool: 30, // stickers that can be on screen at once (a multiple of the 5 ingredients)
  step: 0.62, // distance between stickers along the path, × sticker size (< 1: no gap)
  maxPerMove: 6, // never lay more than this many for one pointer event (a flick)
  tilt: 22, // random tilt when stuck down, ± degrees
  pop: { duration: 0.8, ease: "back.out(2.2)" },
  hold: 0.32, // seconds a sticker stays before it drops
  fall: { distance: [90, 160], drift: 26, spin: 70, duration: 0.49, ease: "power2.in" },
  idleMs: 110, // no movement for this long: clear the rest
  clear: { duration: 0.32, stagger: 0.035, ease: "back.in(1.8)" },
};
const ENABLE = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

export default function StickerTrail() {
  const root = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia(ENABLE);
    let stop = null;
    let offReady = () => {};
    const decide = () => {
      if (mq.matches && !stop) {
        offReady();
        offReady = onAppReady(() => {
          if (mq.matches && !stop) stop = start(root.current);
        });
      } else if (!mq.matches && stop) {
        stop();
        stop = null;
      }
    };
    decide();
    mq.addEventListener("change", decide);
    return () => {
      mq.removeEventListener("change", decide);
      offReady();
      stop?.();
    };
  }, []);

  return (
    <div ref={root} className="sticker-trail" aria-hidden="true">
      {Array.from({ length: T.pool }, (_, i) => (
        <span key={i} className="sticker-trail__item">
          <span className="sticker-trail__art" />
        </span>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// the trail itself (plain DOM + GSAP); returns its cleanup
function start(root) {
  let alive = true;
  const items = [...root.querySelectorAll(".sticker-trail__item")].map((el, i) => ({
    el,
    art: el.firstElementChild,
    // slots are used in turn and the pool is a multiple of five, so each
    // slot always holds the same ingredient: they take turns along the trail
    kind: KINDS[i % KINDS.length],
    anim: null,
    tl: null,
    stuck: false, // on screen and not yet falling or clearing
    order: 0,
  }));
  gsap.set(items.map((it) => it.el), { xPercent: -50, yPercent: -50, scale: 0, autoAlpha: 0 });

  let next = 0; // the pool slot to use next (oldest first)
  let laid = 0; // stickers laid so far (stacking and clearing order)
  const last = { x: 0, y: 0, has: false };
  let idle = null;
  const size = () => items[0].el.offsetWidth || 48;

  // ---- the Lottie stickers: loaded on the first movement ----
  let loading = null;
  const loadArt = () =>
    (loading ??= Promise.all([
      import("lottie-web/build/player/esm/lottie_light.min.js").then((m) => m.default),
      ...KINDS.map((k) => fetch(`/lottie/ing-${k}.json`).then((r) => r.json())),
    ])
      .then(([lottie, ...files]) => {
        if (!alive) return;
        const data = Object.fromEntries(KINDS.map((k, i) => [k, files[i]]));
        for (const it of items) {
          it.anim = lottie.loadAnimation({
            container: it.art,
            renderer: "svg",
            loop: true,
            autoplay: false,
            // the player mutates its data: each sticker gets its own copy
            animationData: structuredClone(data[it.kind]),
          });
          // out of step with each other
          it.anim.goToAndStop(Math.floor(Math.random() * it.anim.totalFrames), true);
          if (it.stuck) show(it);
        }
      })
      .catch((err) => {
        if (process.env.NODE_ENV !== "production") console.warn("[Scoopa] trail stickers unavailable:", err);
      }));

  // a sticker's idle motion plays only while it's on screen
  const show = (it) => it.anim?.play();
  const rest = (it) => {
    it.stuck = false;
    it.anim?.pause();
  };

  // ---- stick one down at (x, y), then let it drop ----
  const lay = (x, y) => {
    const it = items[next];
    next = (next + 1) % items.length;
    it.tl?.kill();
    it.order = ++laid;
    it.stuck = true;
    show(it);
    const [d0, d1] = T.fall.distance;
    const tilt = gsap.utils.random(-T.tilt, T.tilt);
    gsap.set(it.el, { x, y, rotation: tilt, scale: 0.4, autoAlpha: 1, zIndex: laid });
    it.tl = gsap
      .timeline()
      .to(it.el, { scale: 1, duration: T.pop.duration, ease: T.pop.ease })
      .add(() => (it.stuck = false), T.hold)
      // gravity: slow to start, faster as it goes; a little drift and spin
      .to(
        it.el,
        {
          y: y + gsap.utils.random(d0, d1),
          x: x + gsap.utils.random(-T.fall.drift, T.fall.drift),
          rotation: tilt + gsap.utils.random(-T.fall.spin, T.fall.spin),
          scale: 0.8,
          autoAlpha: 0,
          duration: T.fall.duration,
          ease: T.fall.ease,
          onComplete: () => rest(it),
        },
        T.hold,
      );
  };

  // ---- the cursor stops: clear every sticker still stuck down ----
  const clear = () => {
    const left = items.filter((it) => it.stuck).sort((a, b) => a.order - b.order);
    if (!left.length) return;
    left.forEach((it, k) => {
      it.tl?.kill();
      it.stuck = false;
      it.tl = gsap.to(it.el, {
        scale: 0,
        autoAlpha: 0,
        rotation: `+=${gsap.utils.random(-30, 30)}`,
        duration: T.clear.duration,
        ease: T.clear.ease,
        delay: k * T.clear.stagger,
        onComplete: () => rest(it),
      });
    });
  };

  const onMove = (e) => {
    if (e.pointerType && e.pointerType !== "mouse") return;
    const x = e.clientX;
    const y = e.clientY;
    clearTimeout(idle);
    idle = setTimeout(clear, T.idleMs);
    if (!last.has) {
      last.has = true;
      last.x = x;
      last.y = y;
      loadArt();
      lay(x, y);
      return;
    }
    // lay stickers every STEP along the way from the last one, edge to edge
    const step = size() * T.step;
    const dx = x - last.x;
    const dy = y - last.y;
    const dist = Math.hypot(dx, dy);
    if (dist < step) return;
    const n = Math.min(Math.floor(dist / step), T.maxPerMove);
    // on a flick, space the few we lay over the whole way (keeps them touching the cursor)
    const gap = n === T.maxPerMove ? dist / n : step;
    for (let k = 1; k <= n; k++) lay(last.x + (dx / dist) * gap * k, last.y + (dy / dist) * gap * k);
    last.x += (dx / dist) * gap * n;
    last.y += (dy / dist) * gap * n;
  };
  const onLeave = () => {
    last.has = false;
    clearTimeout(idle);
    clear();
  };

  window.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  window.addEventListener("blur", onLeave);

  return () => {
    alive = false;
    clearTimeout(idle);
    window.removeEventListener("pointermove", onMove);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    window.removeEventListener("blur", onLeave);
    for (const it of items) {
      it.tl?.kill();
      it.anim?.destroy();
      gsap.set(it.el, { autoAlpha: 0, scale: 0 });
    }
  };
}
