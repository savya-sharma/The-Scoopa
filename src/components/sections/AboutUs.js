"use client";

// ============================================================================
// ABOUT US (home, right after the opening screen): the brand story, playful
// but clean, on a light ground (blue Bagel type, orange strokes, faint rings).
//
//   head      MORE THAN AN ICE CREAM / MORE THAN … A TREAT, big type; the
//             "power of scoop" sticker and a short intro on the second line,
//             the third line on the right; the sun and "embrace your
//             sweetness" stickers round it (a row under it, narrower)
//   chapters  the story, one chapter at a time, alternating sides: an
//             illustrated, animated scene in a ring (a Lottie, built by
//             scripts/build-lottie.mjs: the first churn, the recipe, the
//             first box, the party, today's smiles), a year tag, a title
//             and a few lines. Each scene plays its entrance as its chapter
//             is revealed, then loops; paused while off screen.
//   ribbon    ONE bold royal-blue brush stroke through the whole story, like
//             a thick line painted with a loaded brush (ragged, dry-brush
//             edges from an SVG filter, #about-brush): it sweeps in from the left edge
//             under the intro, sweeps out beside each chapter (level with its
//             heading), throws one wide loop in every gap, and ends
//             just above the outro, pointing down at it.
//
// The ribbon is built from the real layout as a few precise pieces, not a
// dense spline: "stations" (a point, a direction and a curvature) joined by
// single cubic Béziers whose handle lengths are solved for fairness (the
// curvature at each end matches the next piece: G1 + G2), and every loop is
// a true SVG arc (constant radius, so genuinely circular), entered and left
// with matching curvature. Wide screens: a broad wave whose turning points
// sit beside each chapter, a loop where it crosses the middle. Phones: their
// own path (below). It's built once per layout (mount, fonts, resize), never
// changed while drawing; drawn with stroke-dasharray / dashoffset (length
// from getTotalLength), scrubbed linearly by ScrollTrigger: the tip follows
// a reading line ~70% down the screen, mapped piece by piece (exact piece
// lengths) so loops draw over their own stretch of scroll. The chapters are
// revealed by that same progress, the outro as the ribbon arrives.
//
//   Phones    one column set left; the ribbon (thinner) runs straight down
//             the left edge beside each chapter and loops in each gap.
//   Reduced motion: everything in place, the ribbon drawn.
// Copy: data/content.js → aboutUs (placeholder story) · styles: about-us.css
// ============================================================================
import { useRef } from "react";
import { gsap, SplitText, ScrollTrigger } from "@/lib/gsap";
import { useGsap } from "@/hooks/useGsap";
import { prefersReducedMotion } from "@/lib/motion";
import { aboutUs as copy } from "@/data/content";
import { Sticker } from "@/components/sections/aboutStickers";
import LottiePlayer from "@/components/ui/LottiePlayer";

// the loose stickers round the head
const HEAD_STICKERS = ["sun", "embrace"];

const PHONE = "(max-width: 699px)";
const READ = 0.7; // the reading line the ribbon's tip follows (share of the screen)
const side = (i) => (i % 2 ? "right" : "left");
const f = (n) => n.toFixed(1);

// ---------------------------------------------------------------------------
// THE RIBBON'S GEOMETRY
// Built from a few stations, not traced through many points:
//   • a station: a point, the direction the ribbon travels there (unit t) and
//     its curvature there (k, signed: + turns clockwise on screen)
//   • between two stations: ONE cubic Bézier. Its handles keep the stations'
//     directions (G1) and their lengths are solved so the curvature at each
//     end matches the station's (G2), while the curvature in between changes
//     as gradually as possible (a "fair" curve: no flats, no sudden bends)
//   • the loops: true circles, as SVG arc commands (310° round, so the ribbon
//     crosses its own lead-in like a hand-written ℓ). The cubics either side
//     arrive and leave along the circle's tangent with its curvature 1/R
//   • stations beside the chapters are where an S-curve turns over (k = 0)
// ---------------------------------------------------------------------------
const deg = (a) => (a * Math.PI) / 180;
const dir = (a) => ({ x: Math.cos(a), y: Math.sin(a) });
const add = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k });
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const cross = (a, b) => a.x * b.y - a.y * b.x;
const P = (p) => `${f(p.x)} ${f(p.y)}`;

// curvature of a cubic at t
function cubicK(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const d1 = {
    x: 3 * (u * u * (p1.x - p0.x) + 2 * u * t * (p2.x - p1.x) + t * t * (p3.x - p2.x)),
    y: 3 * (u * u * (p1.y - p0.y) + 2 * u * t * (p2.y - p1.y) + t * t * (p3.y - p2.y)),
  };
  const d2 = {
    x: 6 * (u * (p2.x - 2 * p1.x + p0.x) + t * (p3.x - 2 * p2.x + p1.x)),
    y: 6 * (u * (p2.y - 2 * p1.y + p0.y) + t * (p3.y - 2 * p2.y + p1.y)),
  };
  const s = Math.hypot(d1.x, d1.y);
  return s < 1e-6 ? 0 : cross(d1, d2) / (s * s * s);
}

// the fairest cubic from station A to station B (see above)
function fairCubic(A, B) {
  const L = Math.hypot(B.p.x - A.p.x, B.p.y - A.p.y);
  const N = 18;
  const energy = (h1, h2) => {
    const p1 = add(A.p, A.t, h1);
    const p2 = add(B.p, B.t, -h2);
    // G2 at the ends: the end curvatures against the stations'
    const e0 = (cubicK(A.p, p1, p2, B.p, 0) - A.k) * L;
    const e1 = (cubicK(A.p, p1, p2, B.p, 1) - B.k) * L;
    // fairness: how much the curvature changes along the way
    let fair = 0, prev = null, peak = 0;
    for (let n = 0; n <= N; n++) {
      const k = cubicK(A.p, p1, p2, B.p, n / N) * L;
      if (prev !== null) fair += (k - prev) * (k - prev);
      peak = Math.max(peak, Math.abs(k));
      prev = k;
    }
    // never bend tighter than the tighter of its two ends
    // (a turn of radius ~L/2 is always allowed: some pieces must turn)
    const over = Math.max(0, peak - Math.max(Math.abs(A.k), Math.abs(B.k), 2.2 / L) * L * 1.05);
    return 30 * (e0 * e0 + e1 * e1) + fair + 0.02 * peak * peak + 4 * over * over;
  };
  let best = { e: Infinity, h1: 0.4 * L, h2: 0.4 * L };
  for (let a = 0.1; a <= 1.0001; a += 0.03)
    for (let b = 0.1; b <= 1.0001; b += 0.03) {
      const e = energy(a * L, b * L);
      if (e < best.e) best = { e, h1: a * L, h2: b * L };
    }
  // refine round the best
  for (let step = 0.01 * L; step > 0.0005 * L; step /= 2) {
    let moved = true;
    while (moved) {
      moved = false;
      for (const [da, db] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
        const h1 = best.h1 + da, h2 = best.h2 + db;
        if (h1 < 0.05 * L || h2 < 0.05 * L) continue;
        const e = energy(h1, h2);
        if (e < best.e) (best = { e, h1, h2 }), (moved = true);
      }
    }
  }
  const p1 = add(A.p, A.t, best.h1);
  const p2 = add(B.p, B.t, -best.h2);
  return ` C${P(p1)} ${P(p2)} ${P(B.p)}`;
}

// a loop centred on the point m of the ribbon's line (so the line runs
// through the loop's crossing), radius R, the mean direction of travel a (rad),
// turning `turn` (+1 clockwise on screen). It goes 360° − 2γ round, so it
// leaves at γ either side of the mean and crosses its own lead-in.
// Returns its entry and exit stations and the arc command between them.
function loopAt(m, R, a, turn) {
  const l0 = loopArc({ x: 0, y: 0 }, R, a, turn);
  const mid = { x: (l0.enter.p.x + l0.leave.p.x) / 2, y: (l0.enter.p.y + l0.leave.p.y) / 2 };
  const c = sub(m, mid);
  return { ...loopArc(c, R, a, turn), c };
}
// gamma: the lead-in and lead-out are tangents to the circle, which cross
// R·(1/cos γ − 1) outside it: at 58° that's ~0.9R, clear of the ribbon's
// own width, so the crossing reads (at small angles it hides in the stroke)
function loopArc(c, R, a, turn, gamma = deg(58)) {
  const tin = a + turn * gamma; // direction in
  const tout = a - turn * gamma; // direction out
  const pin = add(c, dir(tin - turn * deg(90)), R);
  const pout = add(c, dir(tout - turn * deg(90)), R);
  return {
    enter: { p: pin, t: dir(tin), k: turn / R },
    leave: { p: pout, t: dir(tout), k: turn / R },
    arc: ` A${f(R)} ${f(R)} 0 1 ${turn > 0 ? 1 : 0} ${P(pout)}`,
  };
}

// the ribbon's path from the layout (px, relative to the story body):
// returns its pieces (each with the scroll "y" where it should be reached)
function ribbon(body) {
  const W = body.clientWidth;
  const phone = window.matchMedia(PHONE).matches;
  // offsets (not bounding boxes: those carry the reveal's transforms)
  const at = (el) => {
    let x = 0, y = 0, n = el;
    while (n && n !== body) {
      x += n.offsetLeft;
      y += n.offsetTop;
      n = n.offsetParent;
    }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  };
  // the head, its loose stickers (they hang below it) and the sticker row
  const hb = [...body.querySelectorAll(".about-us__head, .about-us__head > .about-sticker, .about-us__strip")]
    .filter((e) => e.offsetParent)
    .map(at);
  const ob = at(body.querySelector(".about-us__outro"));
  const chapters = [...body.querySelectorAll(".about-chapter")];
  const rings = chapters.map((c) => at(c.querySelector(".about-chapter__ring")));
  const boxes = chapters.map(at);
  const edge = (window.innerWidth - W) / 2 + 40; // from the body to off screen
  const top = Math.max(...hb.map((b) => b.y + b.h)); // the head's foot
  const first = rings[0].y; // the first ring's top
  const DOWN = { x: 0, y: 1 };
  const RIGHT = { x: 1, y: 0 };
  // pieces: [svg, scroll-y at its end]
  const pieces = [];
  let here; // the station the path has reached
  const to = (B, y) => {
    pieces.push([fairCubic(here, B), y ?? B.p.y]);
    here = B;
  };
  const loopTo = (lp, R) => {
    to(lp.enter, lp.c.y - R * 1.2);
    pieces.push([lp.arc, lp.c.y + R * 1.2]);
    here = lp.leave;
  };

  if (phone) {
    // straight down the left edge beside each chapter; a loop on the right
    // of the edge in each gap; in towards the middle above the outro
    const stroke = 16;
    const rail = stroke / 2 + 6;
    const R = 26; // inner radius 18px: over twice the ribbon's half-width
    here = { p: { x: -edge, y: top + (first - top) * 0.35 }, t: RIGHT, k: 0 };
    const start = here.p;
    rings.forEach((r, i) => {
      const b = boxes[i];
      to({ p: { x: rail, y: r.y + r.h * 0.3 }, t: DOWN, k: 0 });
      // a straight run beside the words (k = 0 at both ends: still G2),
      // stopping short so the way into the loop is long and gradual
      // (the last one runs on past its words: the sweep in to the outro
      // must pass below them, not across them)
      const isLast = i === rings.length - 1;
      const foot = { x: rail, y: isLast ? b.y + b.h + 4 : b.y + b.h * 0.72 };
      pieces.push([` L${P(foot)}`, foot.y]);
      here = { p: foot, t: DOWN, k: 0 };
      if (i < rings.length - 1) {
        // the loop on the line, half way to the next chapter, hanging right
        const next = rings[i + 1].y + rings[i + 1].h * 0.3;
        const gapMid = (b.y + b.h + rings[i + 1].y) / 2;
        const m = { x: rail, y: Math.min(gapMid + R * 0.4, (foot.y + next) / 2 + R) };
        loopTo(loopAt(m, R, deg(90), -1), R);
      }
    });
    const end = { x: W * 0.4, y: ob.y - stroke / 2 - 12 };
    to({ p: end, t: dir(deg(40)), k: 0 });
    return { start, pieces, stroke, W };
  }

  // wide: the ribbon weaves down the middle column between the two sides
  const stroke = Math.max(28, Math.min(68, W * 0.05)); // a broad, loaded brush
  const half = W * 0.5 - boxes[0].w; // free space either side of the middle
  // the loops: inner radius well over the ribbon's width, and clear of the words
  const R = Math.max(stroke * 1.6, Math.min(88, half - stroke / 2 - 22));
  const clear = stroke / 2 + 30;
  const inner = (i) => {
    const b = boxes[i];
    return side(i) === "left" ? b.x + b.w + clear : b.x - clear;
  };
  // the wave's turning points: beside each chapter, level with its ring,
  // heading straight down and turning back towards the middle (a broad
  // curve, radius Rv); the first is where the ribbon's entry turns over
  const Rv = Math.max(180, W * 0.24);
  const V = rings.map((r, i) => ({
    p: { x: inner(i), y: r.y + r.h * 0.5 },
    t: DOWN,
    k: i === 0 ? 0 : (side(i) === "left" ? -1 : 1) / Rv,
  }));
  here = { p: { x: -edge, y: top + (first - top) * 0.4 }, t: RIGHT, k: 0 };
  const start = here.p;
  V.forEach((v, i) => {
    to(v);
    if (i < V.length - 1) {
      // the loop half way across to the next turning point, on the line
      // between them (where the wave turns over), hanging on its upper side
      const n = V[i + 1].p;
      const m = { x: (v.p.x + n.x) / 2, y: (v.p.y + n.y) / 2 };
      const a = Math.atan2(n.y - v.p.y, n.x - v.p.x);
      const s = side(i) === "left" ? 1 : -1;
      loopTo(loopAt(m, R, a, -s), R);
    }
  });
  // a last sweep down in to the middle, ending just above the outro
  to({ p: { x: W / 2, y: ob.y - stroke / 2 - 18 }, t: DOWN, k: 0 });
  return { start, pieces, stroke, W };
}

export default function AboutUs({ id = "about" }) {
  const root = useRef(null);
  // each chapter's scene: its player (once loaded), whether it's due to play
  const scenes = useRef([]);
  const scene = (i) => (scenes.current[i] ??= { api: null, due: false, seen: true });
  const startScene = (i) => {
    const s = scene(i);
    s.due = true;
    if (!s.api) return;
    if (!s.seen) s.api.pause(); // off screen: it starts when it comes back
    s.api.start();
  };
  const onSceneReady = (i, api) => {
    const s = scene(i);
    s.api = api;
    if (prefersReducedMotion()) api.still();
    else if (s.due) startScene(i);
  };

  useGsap(
    () => {
      const el = root.current;
      const q = gsap.utils.selector(el);
      const body = q(".about-us__body")[0];
      const svg = q(".about-us__path")[0];
      const ribbon_ = q(".about-us__path-line")[0];
      const still = prefersReducedMotion();

      // ---- the head: on its own, as it scrolls in ----
      if (!still) {
        // the headline rises out of letter masks, its stickers slap on
        const chars = q(".about-us__line").map((l) => SplitText.create(l, { type: "words,chars", mask: "chars" }).chars);
        const head = gsap.timeline({ scrollTrigger: { trigger: q(".about-us__head")[0], start: "top 78%", once: true } });
        chars.forEach((c, i) => head.from(c, { yPercent: 110, duration: 0.9, ease: "power4.out", stagger: 0.022 }, i * 0.14));
        head
          .from(q(".about-us__label"), { autoAlpha: 0, y: 12, duration: 0.6, ease: "power3.out" }, 0)
          .from(q(".about-us__head .about-sticker__in, .about-us__strip .about-sticker__in"), { scale: 0, rotate: -40, duration: 0.7, ease: "back.out(2.2)", stagger: 0.12 }, 0.55)
          .from(q(".about-us__intro"), { autoAlpha: 0, y: 18, duration: 0.8, ease: "power3.out" }, 0.7);
      }

      // ---- the chapters' reveals: paused, played as the ribbon reaches them ----
      const beats = still
        ? []
        : q(".about-chapter").map((c, i) => {
            const title = SplitText.create(c.querySelector(".about-chapter__title"), { type: "words", mask: "words" }).words;
            const tl = gsap
              .timeline({ paused: true })
              .from(c.querySelector(".about-chapter__ring"), { scale: 0.3, rotate: -25, autoAlpha: 0, duration: 1, ease: "back.out(1.7)" }, 0)
              .from(c.querySelector(".about-chapter__year"), { scale: 0, rotate: -12, duration: 0.6, ease: "back.out(2.6)" }, 0.2)
              .from(title, { yPercent: 110, duration: 0.8, ease: "power4.out", stagger: 0.05 }, 0.25)
              .from(c.querySelector(".about-chapter__text"), { autoAlpha: 0, y: 16, duration: 0.7, ease: "power3.out" }, 0.45);
            // the scene starts as the ring pops in
            tl.call(() => startScene(i), null, 0.15);
            return { el: c, tl, at: 0, done: false };
          });
      // the scenes rest while off screen
      const io = new IntersectionObserver((entries) => {
        for (const e of entries) {
          const s = scene(+e.target.dataset.scene);
          s.seen = e.isIntersecting;
          if (!s.api || !s.due) continue;
          if (s.seen) s.api.resume();
          else s.api.pause();
        }
      });
      q(".about-chapter__media").forEach((m) => io.observe(m));

      if (!still) {
        const outro = gsap.timeline({ paused: true }).from(q(".about-us__outro"), { autoAlpha: 0, y: 20, duration: 0.8, ease: "power3.out" });
        beats.push({ el: q(".about-us__outro")[0], tl: outro, at: 0, done: false });
      }

      // ---- the ribbon ----
      let len = 1;
      let map = []; // [y, length] pairs: where the tip should be for each reading-line y
      let shown = -1;
      const draw = (px) => {
        px = Math.max(0, Math.min(len, px));
        if (Math.abs(px - shown) < 0.3) return;
        shown = px;
        ribbon_.style.strokeDashoffset = `${len - px}`;
        ribbon_.style.visibility = px > 0.5 ? "visible" : "hidden"; // no dot from the round cap
      };
      const lengthFor = (y) => {
        if (!map.length) return 0;
        if (y <= map[0][0]) return 0;
        for (let i = 1; i < map.length; i++) {
          if (y <= map[i][0]) {
            const [y0, l0] = map[i - 1];
            const [y1, l1] = map[i];
            return l0 + ((l1 - l0) * (y - y0)) / Math.max(1, y1 - y0);
          }
        }
        return len;
      };
      const prog = { y: -1e4 }; // the reading line, in body px (scrubbed)
      const render = () => {
        draw(still ? len : lengthFor(prog.y));
        for (const b of beats) if (!b.done && prog.y >= b.at) (b.done = true), b.tl.play();
      };

      // a scratch path, for each piece's length along the whole
      const probe = document.createElementNS("http://www.w3.org/2000/svg", "path");
      svg.appendChild(probe);
      probe.style.display = "none";
      const build = () => {
        const { start, pieces, stroke, W } = ribbon(body);
        const H = body.clientHeight;
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        // the scroll map: at each piece's end, the reading line's y → the
        // length drawn so far (so the tip moves evenly along each piece)
        let d = `M${P(start)}`;
        map = [[start.y, 0]];
        let lastY = start.y;
        for (const [seg, y] of pieces) {
          d += seg;
          probe.setAttribute("d", d);
          lastY = Math.max(y, lastY + 1); // never backwards
          map.push([lastY, probe.getTotalLength()]);
        }
        ribbon_.setAttribute("d", d);
        ribbon_.style.strokeWidth = `${stroke}px`;
        len = ribbon_.getTotalLength();
        ribbon_.style.strokeDasharray = `${len} ${len + 2}`;
        map[map.length - 1][1] = len;
        // the chapters land as the tip comes up to their ring; the outro as it arrives
        beats.forEach((b) => (b.at = b.el.offsetTop - 40)); // both sit straight in the body
        shown = -1;
        render();
      };

      build();
      document.fonts?.ready.then(build);
      const ro = new ResizeObserver(build);
      ro.observe(body);

      // scrubbed: the reading line travels down the body as the page scrolls
      const tween = still
        ? null
        : gsap.fromTo(
            prog,
            // body top at the screen's foot → its bottom past the top
            { y: () => -window.innerHeight * (1 - READ) },
            {
              y: () => body.clientHeight + window.innerHeight * READ,
              ease: "none",
              onUpdate: render,
              scrollTrigger: { trigger: body, start: "top bottom", end: "bottom top", scrub: 0.6, invalidateOnRefresh: true },
            },
          );
      if (still) render();
      return () => {
        ro.disconnect();
        io.disconnect();
        probe.remove();
        tween?.scrollTrigger?.kill();
        tween?.kill();
      };
    },
    [],
    root,
  );

  return (
    <section ref={root} id={id} className="about-us" aria-labelledby={`${id}-title`}>
      {/* faint rings in the ground, as on the opening screen */}
      <span className="about-us__ring about-us__ring--a" aria-hidden="true" />
      <span className="about-us__ring about-us__ring--b" aria-hidden="true" />

      <div className="container">
        <div className="about-us__body">
          {/* the ribbon through the story (its path is built in JS) */}
          <svg className="about-us__path" aria-hidden="true" preserveAspectRatio="none">
            <defs>
              {/* the brush: ragged, streaky edges (the stroke's rim broken up
                  by fine noise, its core kept solid) and a slight wobble. Its
                  area is the whole drawing (plus the entry from off screen):
                  a box round the line's centre would clip its width */}
              <filter id={`${id}-brush`} filterUnits="userSpaceOnUse" x="-20%" y="-2%" width="140%" height="104%" colorInterpolationFilters="sRGB">
                <feMorphology in="SourceGraphic" operator="erode" radius="2.5" result="core" />
                <feTurbulence type="fractalNoise" baseFrequency="0.09 0.011" numOctaves="3" seed="4" result="grain" />
                <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  14 0 0 0 -4.6" result="bristles" />
                <feComposite in="SourceGraphic" in2="bristles" operator="in" result="rim" />
                <feMerge result="brush">
                  <feMergeNode in="rim" />
                  <feMergeNode in="core" />
                </feMerge>
                <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="9" result="wave" />
                <feDisplacementMap in="brush" in2="wave" scale="5" xChannelSelector="R" yChannelSelector="G" />
              </filter>
            </defs>
            <path className="about-us__path-line" filter={`url(#${id}-brush)`} />
          </svg>

          <header className="about-us__head">
            <p className="about-us__label">{copy.label}</p>
            <h2 id={`${id}-title`} className="about-us__headline" aria-label={copy.headlineText}>
              {copy.headline.map((line, i) => (
                <span key={i} className={`about-us__line about-us__line--${i + 1}`} aria-hidden="true">
                  {line}
                </span>
              ))}
            </h2>
            <Sticker name="power" words={copy.stickers} />
            <p className="about-us__intro">{copy.intro}</p>
            {HEAD_STICKERS.map((n) => (
              <Sticker key={n} name={n} words={copy.stickers} className="about-sticker--loose" />
            ))}
          </header>

          {/* narrower screens: the loose stickers in a row */}
          <div className="about-us__strip" aria-hidden="true">
            {HEAD_STICKERS.map((n) => (
              <Sticker key={n} name={n} words={copy.stickers} />
            ))}
          </div>

          <ol className="about-us__story">
            {copy.chapters.map((c, i) => (
              <li key={c.year} className="about-us__step">
                <article className={`about-chapter about-chapter--${side(i)}`}>
                  <div className="about-chapter__ring">
                    <div className="about-chapter__media" data-scene={i}>
                      <LottiePlayer src={c.scene.src} label={c.scene.alt} className="about-chapter__scene" onReady={(api) => onSceneReady(i, api)} />
                    </div>
                  </div>
                  <div className="about-chapter__body">
                    <p className="about-chapter__year">{c.year}</p>
                    <h3 className="about-chapter__title">{c.title}</h3>
                    <p className="about-chapter__text">{c.text}</p>
                  </div>
                </article>
              </li>
            ))}
          </ol>

          <p className="about-us__outro">{copy.outro}</p>
        </div>
      </div>
    </section>
  );
}
