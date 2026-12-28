// ============================================================================
// Soft letters: a headline whose letters behave like little inflated
// balloons (used by the opening screen's SCOOP SMILE REPEAT).
//
//   Pointer  letters near the cursor are pushed away from it and squashed
//            against it (flatter where pressed, fuller across), tilting as
//            they go; a quick swipe flicks them. Each letter is tied to its
//            neighbours, so a push ripples along the word.
//   Press    a click or tap puffs the nearest letter up; it wobbles back
//            like jelly and its neighbours bounce.
//
// Every letter is a damped spring (offset, squash, puff, tilt) on GSAP's
// ticker, written through quickSetters (x, y, rotation, scaleX, scaleY).
// It sleeps once everything has settled and the pointer is away.
// No layout is read per letter per frame: letter positions are measured
// once (and on resize) relative to their word; per frame only the few word
// boxes are read.
// ============================================================================
import { gsap } from "@/lib/gsap";

const P = {
  reach: 0.95, // pointer influence radius, × the letter's height
  push: 0.34, // max offset, × the letter's width
  squash: 0.2, // max squash when pressed
  tilt: 9, // max tilt (degrees)
  flick: 0.22, // share of the pointer's speed handed to the letters
  stiff: 170, // offset spring
  damp: 13, // offset damping (lower = more wobble)
  link: 55, // pull towards the neighbours' offsets (the ripple)
  shapeStiff: 260, // squash / puff spring: quicker, wobblier
  shapeDamp: 11,
  pop: 7.5, // a press's puff impulse
  wake: 0.0015, // below this everything counts as settled
};

export function createSoftLetters({ root, words, stretch = () => 1 }) {
  // letters grouped by word, each with its springs
  const groups = words.map((w) => [...w.children]);
  const letters = groups.flatMap((g, wi) =>
    g.map((el, i) => ({
      el,
      wi,
      i,
      cx: 0, // centre, relative to the word's box (measured)
      w: 1,
      x: 0, y: 0, vx: 0, vy: 0, // offset (px, screen)
      s: 0, vs: 0, // squash amount
      u: 0, vu: 0, // puff (uniform inflation)
      r: 0, vr: 0, // tilt
      nx: 0, ny: 0, // last push direction
      set: {
        x: gsap.quickSetter(el, "x", "px"),
        y: gsap.quickSetter(el, "y", "px"),
        r: gsap.quickSetter(el, "rotation", "deg"),
        sx: gsap.quickSetter(el, "scaleX"),
        sy: gsap.quickSetter(el, "scaleY"),
      },
    })),
  );
  const byWord = groups.map((_, wi) => letters.filter((l) => l.wi === wi));

  const measure = () => {
    for (const l of letters) {
      // offsetLeft is relative to the shared positioned ancestor: subtract the word's own
      l.cx = l.el.offsetLeft - words[l.wi].offsetLeft + l.el.offsetWidth / 2;
      l.w = l.el.offsetWidth;
    }
  };
  measure();

  const ptr = { x: -1e4, y: -1e4, vx: 0, vy: 0, t: 0, in: false };
  let running = false;
  let paused = false;

  const wake = () => {
    if (running || paused) return;
    running = true;
    gsap.ticker.add(tick);
  };

  function tick(_t, dtMs) {
    const dt = Math.min(dtMs, 34) / 1000;
    const k = stretch() || 1;
    const boxes = words.map((w) => w.getBoundingClientRect());
    let energy = 0;

    for (const l of letters) {
      const b = boxes[l.wi];
      // a letter may hang longer than its box (--k: the hero's bowl)
      const lk = parseFloat(l.el.style.getPropertyValue("--k")) || 1;
      const h = b.height;
      const cx = b.left + l.cx;
      const cy = b.top + (h * lk) / 2;
      const R = h * P.reach * Math.max(1, lk * 0.6);

      // where the pointer wants this letter
      let tx = 0, ty = 0, ts = 0, tr = 0;
      if (ptr.in) {
        const dx = cx - ptr.x;
        const dy = cy - ptr.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < R) {
          const f = (1 - d / R) ** 2;
          const nx = dx / d;
          const ny = dy / d;
          l.nx = nx;
          l.ny = ny;
          tx = nx * f * l.w * P.push;
          ty = ny * f * l.w * P.push;
          ts = f * P.squash;
          tr = -nx * f * P.tilt;
          // a swipe flicks it
          l.vx += ptr.vx * f * P.flick * dt * 60;
          l.vy += ptr.vy * f * P.flick * dt * 60;
        }
      }

      // tied to its neighbours: a push ripples along the word
      const row = byWord[l.wi];
      const a = row[l.i - 1];
      const c = row[l.i + 1];
      let lx = 0, ly = 0;
      if (a || c) {
        const n = (a ? 1 : 0) + (c ? 1 : 0);
        lx = ((a ? a.x : 0) + (c ? c.x : 0)) / n - l.x;
        ly = ((a ? a.y : 0) + (c ? c.y : 0)) / n - l.y;
      }

      l.vx += (P.stiff * (tx - l.x) + P.link * lx - P.damp * l.vx) * dt;
      l.vy += (P.stiff * (ty - l.y) + P.link * ly - P.damp * l.vy) * dt;
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.vs += (P.shapeStiff * (ts - l.s) - P.shapeDamp * l.vs) * dt;
      l.s += l.vs * dt;
      l.vu += (P.shapeStiff * -l.u - P.shapeDamp * l.vu) * dt;
      l.u += l.vu * dt;
      // tilt: away from the pointer, and leaning into its own motion
      l.vr += (P.stiff * (tr + l.vx * 0.012 - l.r) - P.damp * l.vr) * dt;
      l.r += l.vr * dt;

      // squash along the push, fuller across it; the puff inflates evenly
      const nx2 = l.nx * l.nx;
      const ny2 = l.ny * l.ny;
      const sx = 1 + l.s * (ny2 - nx2) + l.u;
      const sy = 1 + l.s * (nx2 - ny2) + l.u * 0.85;

      l.set.x(l.x);
      l.set.y(l.y / k); // the headline is stretched vertically: undo it
      l.set.r(l.r);
      l.set.sx(sx);
      l.set.sy(sy);

      energy += Math.abs(l.x) + Math.abs(l.y) + Math.abs(l.vx) + Math.abs(l.vy) + (Math.abs(l.s) + Math.abs(l.vs) + Math.abs(l.u) + Math.abs(l.vu)) * 40 + Math.abs(l.r);
    }

    // the pointer's speed fades between moves
    ptr.vx *= 0.8;
    ptr.vy *= 0.8;

    if (energy / letters.length < P.wake * 100 && !nearAny()) {
      for (const l of letters) {
        Object.assign(l, { x: 0, y: 0, vx: 0, vy: 0, s: 0, vs: 0, u: 0, vu: 0, r: 0, vr: 0 });
        l.set.x(0); l.set.y(0); l.set.r(0); l.set.sx(1); l.set.sy(1);
      }
      gsap.ticker.remove(tick);
      running = false;
    }
  }

  // is the pointer close enough to the headline to matter?
  function nearAny() {
    if (!ptr.in) return false;
    const r = root.getBoundingClientRect();
    const pad = r.height * 0.6;
    return ptr.x > r.left - pad && ptr.x < r.right + pad && ptr.y > r.top - pad && ptr.y < r.bottom + pad;
  }

  const onMove = (e) => {
    if (e.pointerType === "touch") return; // touch scrolls; it gets taps instead
    const now = performance.now();
    const dtp = Math.max(8, now - ptr.t);
    if (ptr.in && ptr.t) {
      ptr.vx = ((e.clientX - ptr.x) / dtp) * 16.67;
      ptr.vy = ((e.clientY - ptr.y) / dtp) * 16.67;
    }
    ptr.x = e.clientX;
    ptr.y = e.clientY;
    ptr.t = now;
    ptr.in = true;
    if (nearAny()) wake();
  };
  const onLeave = () => {
    ptr.in = false;
    ptr.t = 0;
  };
  // a press puffs the nearest letter (not when pressing a control)
  const onDown = (e) => {
    if (e.target.closest?.("a, button, input, textarea, select, label, [role='button']")) return;
    const boxes = words.map((w) => w.getBoundingClientRect());
    let best = null;
    for (const l of letters) {
      const b = boxes[l.wi];
      const d = Math.hypot(b.left + l.cx - e.clientX, b.top + b.height / 2 - e.clientY);
      if (d < b.height * 0.75 && (!best || d < best.d)) best = { d, l };
    }
    if (!best) return;
    const { l } = best;
    l.vu += P.pop;
    l.vy -= l.w * 4;
    // the neighbours bounce, less the further away
    for (const o of byWord[l.wi]) {
      const g = Math.abs(o.i - l.i);
      if (!g || g > 3) continue;
      o.vu += P.pop * 0.35 / g;
      o.vy -= (l.w * 2.2) / g;
      o.vx += Math.sign(o.i - l.i) * l.w * 1.6 / g;
    }
    wake();
  };

  const ro = new ResizeObserver(measure);
  ro.observe(root);
  window.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  window.addEventListener("blur", onLeave);
  window.addEventListener("pointerdown", onDown, { passive: true });

  return {
    pause(v) {
      paused = v;
      if (v && running) {
        gsap.ticker.remove(tick);
        running = false;
      } else if (!v) wake();
    },
    destroy() {
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      window.removeEventListener("pointerdown", onDown);
      gsap.ticker.remove(tick);
      for (const l of letters) gsap.set(l.el, { clearProps: "transform" });
    },
  };
}
