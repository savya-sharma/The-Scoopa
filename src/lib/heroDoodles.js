// ============================================================================
// HERO DOODLES — the opening screen's three yellow hand-drawn marks
// (Lottie: scripts/build-lottie.mjs → public/lottie/doodle-*.json):
//
//   zig    a zigzag spring at the end of the intro's first line
//   coil   a looping coil tucked against the side copy's ragged left edge
//   rays   three burst rays standing on the headline
//
// Placed from the real text (its line boxes), sized to the copy's line
// height, so they keep their spots in the design at any width.
//
//   draw()   each draws itself on, then loops a hand-drawn "boil"
//   show()   already drawn (no draw-on), looping: a screen seen before
//   point()  the cursor: a doodle leans towards it as it comes near, and
//            when it arrives the doodle springs (the zigzag stretches like a
//            spring, the coil boings, the rays burst) and draws itself again
//
// SplashHero.js owns the timing and the pointer; this owns the doodles.
// ============================================================================
import { gsap } from "@/lib/gsap";

const DRAWN = 24; // last frame of the draw-on (the loop starts here)
const END = 72;
const REDRAW_GAP = 1.4; // s: a doodle won't redraw again sooner than this

// the design's line height (px), and each doodle's size and offset in it
const REF_LH = 32;
const SIZE = { zig: [48, 80], coil: [93, 87], rays: [40, 34] };

// the cursor springs, per doodle
const SPRING = {
  zig: (a) =>
    gsap
      .timeline()
      .to(a, { scaleY: 1.32, scaleX: 0.9, duration: 0.18, ease: "power2.out", transformOrigin: "50% 0%" })
      .to(a, { scaleY: 1, scaleX: 1, duration: 1.1, ease: "elastic.out(1, 0.28)" }),
  coil: (a) =>
    gsap
      .timeline()
      .to(a, { scaleX: 1.22, scaleY: 0.86, rotation: -10, duration: 0.2, ease: "power2.out", transformOrigin: "50% 50%" })
      .to(a, { scaleX: 1, scaleY: 1, rotation: 0, duration: 1.2, ease: "elastic.out(1, 0.3)" }),
  rays: (a) =>
    gsap
      .timeline()
      .to(a, { scale: 1.4, duration: 0.16, ease: "power2.out", transformOrigin: "50% 100%" })
      .to(a, { scale: 1, duration: 1, ease: "elastic.out(1.1, 0.3)" }),
};

export function createDoodles(root, { still = false } = {}) {
  let alive = true;
  let drawn = false;
  let instant = false; // shown already drawn (no draw-on): show()
  const items = [...root.querySelectorAll("[data-doodle]")].map((el) => {
    const art = el.querySelector(".splash-hero__doodle-art");
    return {
      el,
      art,
      kind: el.dataset.doodle,
      anim: null,
      hot: false,
      last: -10,
      mx: gsap.quickTo(art, "x", { duration: 0.7, ease: "power3.out" }),
      my: gsap.quickTo(art, "y", { duration: 0.7, ease: "power3.out" }),
    };
  });

  const play = (it) => it.anim?.playSegments([[0, DRAWN], [DRAWN, END]], true);
  const boil = (it) => it.anim?.playSegments([DRAWN, END], true); // drawn, just the hand-drawn loop

  Promise.all([
    import("lottie-web/build/player/esm/lottie_light.min.js").then((m) => m.default),
    ...items.map((it) => fetch(`/lottie/doodle-${it.kind}.json`).then((r) => r.json())),
  ])
    .then(([lottie, ...data]) => {
      if (!alive) return;
      items.forEach((it, i) => {
        it.anim = lottie.loadAnimation({ container: it.art, renderer: "svg", loop: true, autoplay: false, animationData: data[i] });
        if (still) it.anim.goToAndStop(DRAWN, true);
        else if (drawn) (instant ? boil : play)(it);
        else it.anim.goToAndStop(0, true); // nothing drawn yet
      });
    })
    .catch((err) => {
      if (process.env.NODE_ENV !== "production") console.warn("[Scoopa] hero doodles unavailable:", err);
    });

  // ---- placement: from the copy's line boxes ----
  const lines = (p) => {
    const r = document.createRange();
    r.selectNodeContents(p);
    return [...r.getClientRects()].filter((b) => b.width > 1);
  };
  const size = (it, k) => {
    const [w, h] = SIZE[it.kind];
    it.el.style.width = `${w * k}px`;
    it.el.style.height = `${h * k}px`;
    return [w * k, h * k];
  };
  const place = () => {
    for (const it of items) {
      if (!it.el.offsetParent) continue; // hidden (phones)
      if (it.kind === "rays") {
        // standing on the headline, above its first word, a little in from the left
        const title = it.el.parentElement;
        const inner = title.querySelector(".splash-hero__title-inner");
        const W = title.clientWidth;
        const w = W * 0.0422;
        const h = (w * SIZE.rays[1]) / SIZE.rays[0];
        const capLine = inner.offsetTop + (parseFloat(inner.style.getPropertyValue("--cap")) || 0);
        it.el.style.width = `${w}px`;
        it.el.style.height = `${h}px`;
        it.el.style.left = `${W * 0.115}px`;
        it.el.style.top = `${capLine - h - W * 0.004}px`;
        it.el.style.rotate = "";
        continue;
      }
      const p = it.el.parentElement.querySelector("p");
      const ls = lines(p);
      if (!ls.length) continue;
      const pr = p.getBoundingClientRect();
      const k = parseFloat(getComputedStyle(p).lineHeight) / REF_LH;
      const [w, h] = size(it, k);
      const first = ls[0];
      const cy = first.top + first.height / 2 - pr.top;
      if (it.kind === "zig") {
        // starts just above the first line, its top overlapping the line's end
        it.el.style.left = `${p.offsetLeft + first.right - pr.left - 12 * k}px`;
        it.el.style.top = `${p.offsetTop + cy - 37 * k}px`;
      } else {
        // level with the first line, just left of the lines beside it
        const top = cy;
        const beside = ls.filter((b) => b.bottom - pr.top > top && b.top - pr.top < top + h);
        const left = Math.min(...beside.map((b) => b.left)) - pr.left;
        it.el.style.left = `${p.offsetLeft + left - w - 7 * k}px`;
        it.el.style.top = `${p.offsetTop + top}px`;
      }
    }
  };

  // ---- the cursor ----
  const point = (x, y) => {
    if (!drawn || still) return;
    const now = performance.now() / 1000;
    for (const it of items) {
      const r = it.el.getBoundingClientRect();
      if (!r.width) continue;
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      const reach = Math.max(r.width, r.height) * 0.8 + 70; // starts to lean
      const hit = Math.max(r.width, r.height) * 0.55 + 10; // arrives
      // lean towards the cursor, more the closer it is
      const pull = Math.max(0, 1 - d / reach) * 0.3;
      it.mx(dx * pull);
      it.my(dy * pull);
      if (!it.hot && d < hit) {
        it.hot = true;
        SPRING[it.kind](it.art);
        if (now - it.last > REDRAW_GAP) {
          it.last = now;
          play(it);
        }
      } else if (it.hot && d > hit * 1.4) it.hot = false;
    }
  };
  const release = () => {
    for (const it of items) {
      it.mx(0);
      it.my(0);
      it.hot = false;
    }
  };

  return {
    place,
    point,
    release,
    // already drawn (no draw-on), looping: for a screen seen before
    show() {
      drawn = true;
      instant = true;
      items.forEach((it) => alive && boil(it));
    },
    draw() {
      drawn = true;
      items.forEach((it, i) => gsap.delayedCall(i * 0.22, () => alive && play(it)));
    },
    pause(on) {
      if (!drawn) return;
      for (const it of items) on ? it.anim?.pause() : it.anim?.play();
    },
    destroy() {
      alive = false;
      for (const it of items) {
        gsap.killTweensOf(it.art);
        it.anim?.destroy();
      }
    },
  };
}
