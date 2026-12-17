// ============================================================================
// Brings the hero's illustrated scene (components/hero/HeroScene.js) to life.
//
//   createHeroScene(svg, options) → { intro, play, destroy, setScroll }
//
// One frame loop (GSAP's ticker, only while the hero is on screen) layers,
// in order: the story timeline's pose → walk cycles → idle breathing →
// gaze → secondary motion → blinks, then writes the transforms (rig.js).
// No React state is touched.
//
// options:
//   reduce   prefers-reduced-motion: the scene is shown as the story ends,
//            standing still (no loop, no reactions)
//   touch    no pointer: eyes keep to the scoop, taps still work
//   lite     a low-powered phone: no secondary motion, fewer glances
// ============================================================================
import { gsap } from "@/lib/gsap";
import { createRig } from "@/lib/hero/rig";
import { blinker, gaze, idle, secondary, walk } from "@/lib/hero/characterAnimations";
import { buildIntro, setStart } from "@/lib/hero/heroTimeline";
import { scoopHover, scoopPop, wave } from "@/lib/hero/interactionAnimations";
import { MARKS, SKELETONS } from "@/components/hero/rigs";

const IDS = ["tomi", "bea"];
const smooth = (v) => v * v * (3 - 2 * v);

export function createHeroScene(svg, { reduce = false, touch = false, lite = false } = {}) {
  const rig = createRig(svg, SKELETONS);
  const q = (s) => [...svg.querySelectorAll(s)];
  const fx = { trails: q(".hs-trail"), drops: q(".hs-drop"), stars: q(".hs-star"), dust: q(".hs-dust") };
  const E = (n) => rig.extra[n];
  const P = rig.pose;

  const state = {
    carry: 0,
    lift: 0,
    idle: 1,
    walk: { tomi: { on: 0 }, bea: { on: 0 } },
    look: { tomi: "scoop", bea: "scoop" },
    pointer: null,
    pointerAt: -1e9,
    scrolled: 0,
    glance: { tomi: 0, bea: 0 },
    ready: false,
  };
  const face = { tomi: { blink: 1 }, bea: { blink: 1 } };
  const ctx = { rig, svg, state, fx };

  // the eyes' target, smoothed (quickTo): they glide, never jump
  const gz = {};
  const gq = {};
  for (const id of IDS) {
    gz[id] = { x: 600, y: 250 };
    gq[id] = {
      x: gsap.quickTo(gz[id], "x", { duration: 0.45, ease: "power3.out" }),
      y: gsap.quickTo(gz[id], "y", { duration: 0.45, ease: "power3.out" }),
    };
  }

  const springs = lite
    ? null
    : secondary(rig, [
        { name: "tomi.hair", gain: 0.008, spin: 0.25, k: 140, c: 10, max: 4, sway: 0.6, freq: 1.7, phase: 0 },
        { name: "tomi.scarf", gain: 0.05, spin: 0.6, k: 60, c: 5, max: 28, sway: 4, freq: 2.2, phase: 1 },
        { name: "bea.pony", gain: 0.06, spin: 0.8, k: 55, c: 4.5, max: 32, sway: 3.5, freq: 1.9, phase: 2 },
        { name: "bea.bag", gain: 0.04, spin: 0.6, k: 50, c: 4, max: 24, sway: 1.6, freq: 1.4, phase: 0.4 },
      ]);

  // ---- where each character looks
  const other = { tomi: "bea", bea: "tomi" };
  function lookTarget(id, now) {
    let mode = state.look[id];
    if (state.ready) {
      if (state.scrolled > 0.25) mode = "down";
      else if (state.glance[id] > now) mode = other[id];
      else if (!touch && state.pointer && now - state.pointerAt < 3500) mode = "pointer";
      else mode = "scoop";
    }
    switch (mode) {
      case "pointer":
        return state.pointer;
      case "scoop":
        return rig.point("tub.scoop", 0, -10);
      case "tub":
        return rig.point("tub.body", 0, -175);
      case "tomi":
      case "bea":
        return rig.point(`${mode}.head`, 20, -40);
      case "down":
        return rig.point(`${id}.torso`, 140, 520);
      default:
        // straight ahead, at eye level
        return rig.point(`${id}.torso`, 400, -150);
    }
  }

  // ---- the frame
  let t = 0;
  let glanceAt = 6;
  function step(dt) {
    t += dt;
    const now = performance.now();
    rig.clearExtra();

    for (const [i, id] of IDS.entries()) {
      const w = state.walk[id];
      if (w.on) {
        const x = MARKS[id] + P[`${id}.root`].x;
        const left = Math.abs(w.to - x);
        const amt = smooth(Math.min(1, left / 90));
        walk(E, id, Math.abs(x - w.from) / w.gait.stride, amt, w.gait);
        if (left < 0.5) w.on = 0;
      }
      idle(E, id, t, state.idle, i * 2.3);
    }

    // the tub is carried: it follows Tomi and bobs with his steps
    if (state.carry > 0) P["tub.body"].x = P["tomi.root"].x;
    P["tub.body"].y = -state.lift + (state.carry > 0 ? E("tomi.hip").y : 0);

    // the scoop floats
    E("tub.scoop").y += Math.sin(t * 1.5) * 6 * state.idle;
    E("tub.scoop").r += Math.sin(t * 1.1 + 0.4) * 2.5 * state.idle;

    // now and then, they glance at each other
    if (state.ready && !lite && t > glanceAt) {
      const id = IDS[Math.random() < 0.5 ? 0 : 1];
      state.glance[id] = now + 1100;
      glanceAt = t + gsap.utils.random(5, 9);
    }

    for (const id of IDS) {
      const [x, y] = lookTarget(id, now);
      gq[id].x(x);
      gq[id].y(y);
      gaze(rig, E, id, gz[id].x, gz[id].y, 1);
      E(`${id}.eyes`).sy *= face[id].blink;
    }
    springs?.(dt, t, E, state.idle);
    rig.render();
  }

  let last = 0;
  const tick = () => {
    const now = performance.now();
    step(Math.min(0.05, (now - (last || now)) / 1000));
    last = now;
  };

  // ---- the story
  setStart(ctx);
  const intro = buildIntro(ctx);
  intro.eventCallback("onComplete", () => (state.ready = true));

  const stops = [];
  const live = [];
  let running = false;
  const start = () => {
    if (running || reduce) return;
    running = true;
    last = 0;
    gsap.ticker.add(tick);
  };
  const stop = () => {
    running = false;
    gsap.ticker.remove(tick);
  };

  if (reduce) {
    // the end of the story, still: settle the pose, then aim the eyes
    intro.progress(1, false);
    state.idle = 0;
    rig.clearExtra();
    rig.render();
    for (const id of IDS) [gz[id].x, gz[id].y] = lookTarget(id, 0);
    for (let i = 0; i < 2; i++) {
      rig.clearExtra();
      for (const id of IDS) gaze(rig, E, id, gz[id].x, gz[id].y, 1);
      rig.render();
    }
  } else {
    rig.render();
    // only animated while on screen
    const io = new IntersectionObserver(([en]) => (en.isIntersecting ? start() : stop()));
    io.observe(svg);
    stops.push(() => io.disconnect());
    for (const id of IDS) stops.push(blinker(face[id]));

    // ---- reactions (once the story has played)
    const busy = new Set();
    const once = (key, make) => {
      if (!state.ready || busy.has(key)) return;
      busy.add(key);
      const tl = make();
      live.push(tl);
      tl.eventCallback("onComplete", () => busy.delete(key));
    };
    const scoop = svg.querySelector(".hs-scoop");
    const onScoopEnter = () => !touch && once("hover", () => scoopHover(ctx));
    const onScoop = () => once("pop", () => scoopPop(ctx));
    const onHit = (e) => {
      const id = e.currentTarget.dataset.hit;
      once(`wave-${id}`, () => wave(ctx, id));
    };
    const onKey = (fn) => (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      fn(e);
    };
    const keyScoop = onKey(onScoop);
    const keyHit = onKey(onHit);
    scoop.addEventListener("pointerenter", onScoopEnter);
    scoop.addEventListener("click", onScoop);
    scoop.addEventListener("keydown", keyScoop);
    const hits = q("[data-hit]");
    hits.forEach((h) => {
      h.addEventListener("click", onHit);
      h.addEventListener("keydown", keyHit);
    });
    stops.push(() => {
      scoop.removeEventListener("pointerenter", onScoopEnter);
      scoop.removeEventListener("click", onScoop);
      scoop.removeEventListener("keydown", keyScoop);
      hits.forEach((h) => {
        h.removeEventListener("click", onHit);
        h.removeEventListener("keydown", keyHit);
      });
    });

    // ---- the pointer, in scene units
    if (!touch) {
      const onMove = (e) => {
        const m = svg.getScreenCTM();
        if (!m) return;
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
        state.pointer = [p.x, p.y];
        state.pointerAt = performance.now();
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      stops.push(() => window.removeEventListener("pointermove", onMove));
    }
  }

  return {
    intro,
    play: () => intro.play(0),
    setScroll: (p) => (state.scrolled = p),
    destroy() {
      stop();
      stops.forEach((fn) => fn());
      live.forEach((tl) => tl.kill());
      intro.kill();
      gsap.killTweensOf([...Object.values(rig.pose), ...Object.values(rig.ik), state, ...Object.values(gz), ...Object.values(face)]);
    },
  };
}
