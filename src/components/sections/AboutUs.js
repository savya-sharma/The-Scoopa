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
//   ribbon    ONE bold orange ribbon (#FF7138, 120px wide on desktop)
//             travelling through the whole story like a hand-drawn line:
//             it enters from the left edge in the gap above the first
//             chapter, swings in broad, asymmetric S-sweeps out into the
//             empty half beside each chapter (a different reach, height and
//             lean each time, so it never reads as a mechanical wave),
//             crosses the middle in every gap, then hooks round the outro's
//             end and runs on beneath it as its underline, leaving through
//             the left edge (entry and exit bookend the story). No loops.
//
// The ribbon is built from the real layout (measured chapter, heading, text
// and outro boxes) as a few precise pieces: "stations" (a point, a direction
// and a curvature) joined by single cubic Béziers whose handle lengths are
// solved for fairness (the curvature at each end matches the next piece: G1
// + G2), so every bend is broad and its curvature changes smoothly. Every
// station keeps the ribbon's whole width (plus a margin) clear of the words
// and illustrations. It's rebuilt on every layout change (mount, fonts,
// resize: its length re-measured), never changed while drawing; drawn with
// stroke-dasharray / dashoffset (length from getTotalLength).
//
// Its drawing is its own progression, independent of the page's: one
// scrubbed tween (ease "none", scrub 0.5) with its own scroll range,
// measured from the layout on every refresh. Keyframes tie the tip's length
// to scroll positions (DRAW): it starts as its way in comes up the screen,
// reaches each chapter's station (the far point of its sweep) as that
// chapter sits a little above the middle, and completes as the outro comes
// up. The path between two stations is longer than the scroll between them,
// so the ribbon runs ahead of the page (fastest through the gaps), and it is
// finished while the rest of the story still scrolls on; no pin, no scroll
// hijacking, and scrolling back undraws it. Each chapter is revealed as the
// tip comes near it, the outro as the ribbon completes.
//
//   Tablets   the same composition, the stroke narrowed in proportion to the
//             width (never the desktop path stretched).
//   Phones    a separate, simpler path for the one stacked column: in from
//             the middle under the head onto a rail down the left edge
//             beside each chapter, a broad out-and-back sweep across each
//             gap, and a last sweep in towards the outro. 22px wide.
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
// the ribbon's drawing keyframes: where on the screen (share of its height,
// from the top) each point is when the tip reaches it. start: the ribbon's
// way in; station: each chapter's station (the far point of its sweep, or
// the rail beside its ring on phones); end: the outro's top (the drawing
// completes there, the page scrolls on)
const DRAW = {
  wide: { start: 0.85, station: 0.56, end: 0.74 },
  phone: { start: 0.88, station: 0.6, end: 0.82 },
};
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
//   • beside each chapter the ribbon reaches the far point of a sweep: it
//     heads (about) straight down there, turning back towards the middle
//     on a broad radius; the S between two sweeps turns over in the gap
// ---------------------------------------------------------------------------
const deg = (a) => (a * Math.PI) / 180;
const dir = (a) => ({ x: Math.cos(a), y: Math.sin(a) });
const add = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k });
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

// a box relative to the story body (offsets, not bounding boxes: those carry
// the reveals' transforms)
function boxIn(body, el) {
  let x = 0, y = 0, n = el;
  while (n && n !== body) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

// the outro's words (the paragraph spans the width; its text is centred)
function textBox(body, el) {
  const b = boxIn(body, el);
  const range = document.createRange();
  range.selectNodeContents(el);
  const r = range.getBoundingClientRect();
  const e = el.getBoundingClientRect();
  return { x: b.x + (r.left - e.left), y: b.y, w: r.width, h: b.h };
}

// the desktop composition's character, chapter by chapter: how far out into
// the free half each sweep reaches (share of the free width), how far down
// the chapter it turns (share of its height), its lean (deg) and how broad
// its turn is (radius, share of the width). Varied, so no two sweeps match.
const SWEEPS = [
  { reach: 0.74, at: 0.36, lean: 12, broad: 0.2 },
  { reach: 0.42, at: 0.64, lean: -10, broad: 0.3 },
  { reach: 0.68, at: 0.42, lean: 14, broad: 0.22 },
  { reach: 0.5, at: 0.6, lean: -12, broad: 0.28 },
  { reach: 0.62, at: 0.46, lean: 8, broad: 0.24 },
];
const DESKTOP_W = 1312; // the body's width at 1440px: the ribbon is 120px there
const DESKTOP_STROKE = 120;

// the ribbon's path from the layout (px, relative to the story body):
// its start, its pieces (each with the reading-line y where it should be
// reached) and its width
function ribbon(body) {
  const W = body.clientWidth;
  const phone = window.matchMedia(PHONE).matches;
  const at = (el) => boxIn(body, el);
  // the head, its loose stickers (they hang below it) and the sticker row
  const hb = [...body.querySelectorAll(".about-us__head, .about-us__head > .about-sticker, .about-us__strip")]
    .filter((e) => e.offsetParent)
    .map(at);
  const ob = textBox(body, body.querySelector(".about-us__outro"));
  const chapters = [...body.querySelectorAll(".about-chapter")];
  const rings = chapters.map((c) => at(c.querySelector(".about-chapter__ring")));
  const boxes = chapters.map(at);
  const edge = (window.innerWidth - W) / 2; // from the body to the screen's edge
  const top = Math.max(...hb.map((b) => b.y + b.h)); // the head's foot
  const DOWN = { x: 0, y: 1 };
  const pieces = [];
  const marks = []; // per chapter: the piece that ends at its station, and the station's y
  let here; // the station the path has reached
  const to = (B, y) => {
    pieces.push([fairCubic(here, B), y ?? B.p.y]);
    here = B;
  };

  if (phone) {
    // a rail down the left edge (in the column's left padding), a broad
    // sweep out across each gap and back
    const stroke = 22;
    const rail = 20;
    // each gap's sweep: how far out it reaches (share of the width) and
    // where along the gap it turns (share of its height): varied, asymmetric
    const SW = [
      { amp: 0.44, at: 0.42 },
      { amp: 0.32, at: 0.58 },
      { amp: 0.48, at: 0.46 },
      { amp: 0.36, at: 0.55 },
    ];
    here = { p: { x: W * 0.58, y: top + (rings[0].y - top) * 0.22 }, t: dir(deg(172)), k: 0 };
    const start = here.p;
    rings.forEach((r, i) => {
      const b = boxes[i];
      // onto the rail beside the ring, then straight down beside the words
      to({ p: { x: rail, y: r.y + r.h * 0.45 }, t: DOWN, k: 0 });
      marks.push({ piece: pieces.length - 1, y: here.p.y });
      const foot = { x: rail, y: b.y + b.h - 6 };
      pieces.push([` L${P(foot)}`, foot.y]);
      here = { p: foot, t: DOWN, k: 0 };
      if (i < rings.length - 1) {
        // out across the gap in one broad, leaning sweep, and back
        const next = rings[i + 1];
        const sw = SW[i % SW.length];
        const gap = next.y - (b.y + b.h);
        const far = { x: W * sw.amp, y: b.y + b.h + gap * sw.at };
        to({ p: far, t: dir(deg(90 + (sw.at - 0.5) * 60)), k: 1 / Math.max(90, gap * 0.8) });
        to({ p: { x: rail, y: next.y + next.h * 0.3 }, t: DOWN, k: 0 });
      }
    });
    // a last sweep in towards the outro, ending just above it
    to({ p: { x: W * 0.46, y: ob.y - stroke / 2 - 20 }, t: dir(deg(28)), k: 0 });
    return { start, pieces, marks, outro: ob.y, stroke, W };
  }

  // wide screens: 120px at the desktop width, narrower in proportion below it
  const stroke = Math.round(Math.min(DESKTOP_STROKE, (DESKTOP_STROKE * W) / DESKTOP_W));
  const clear = stroke / 2 + Math.max(22, stroke * 0.3); // the ribbon's half width + a margin
  // in from the left edge across the gap above the first chapter, nearly level
  const first = rings[0].y;
  here = { p: { x: -edge - stroke, y: top + (first - top) * 0.5 }, t: dir(deg(3)), k: 0 };
  const start = here.p;
  boxes.forEach((b, i) => {
    const sw = SWEEPS[i % SWEEPS.length];
    const left = side(i) === "left"; // the chapter's side: the ribbon sweeps out on the other
    // the free half beside the chapter, kept clear of it and of the screen's edge
    const near = left ? b.x + b.w + clear : b.x - clear;
    // (to the container's edge, a little past it: the composition stays the
    // same on very wide screens)
    const far = left ? W + Math.min(edge, stroke * 0.5) - stroke * 0.6 : -Math.min(edge, stroke * 0.5) + stroke * 0.6;
    const x = near + (far - near) * sw.reach;
    to({
      p: { x, y: b.y + b.h * sw.at },
      // about straight down, leaning a little; turning back towards the middle
      t: dir(deg(90 + sw.lean)),
      k: (left ? 1 : -1) / (W * sw.broad),
    });
    marks.push({ piece: pieces.length - 1, y: here.p.y });
  });
  // the end. Room beside the outro's words: round their right end (the last
  // sweep is out on the right) and back beneath them as their underline,
  // out through the left edge. No room (narrower screens): in towards the
  // middle, the ribbon's tip coming to rest just above the outro.
  const gapRight = W + edge - (ob.x + ob.w);
  if (gapRight >= stroke + 2 * (clear - stroke / 2) + 8) {
    const under = ob.y + ob.h + stroke / 2 + Math.max(30, stroke * 0.35);
    const hook = Math.max(stroke * 1.4, (under - (ob.y + ob.h / 2)) * 1.1);
    to({ p: { x: ob.x + ob.w + clear, y: ob.y + ob.h * 0.3 }, t: dir(deg(96)), k: 1 / hook });
    to({ p: { x: ob.x + ob.w * 0.55, y: under }, t: dir(deg(182)), k: 0 }, under + 60);
    to({ p: { x: -edge - stroke, y: under - stroke * 0.5 }, t: dir(deg(188)), k: 0 }, under + 260);
  } else {
    to({ p: { x: W * 0.5, y: ob.y - stroke / 2 - 26 }, t: dir(deg(112)), k: 0 });
  }
  return { start, pieces, marks, outro: ob.y, stroke, W };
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
        beats.push({ el: q(".about-us__outro")[0], tl: outro, at: 0, done: false, outro: true });
      }

      // ---- the ribbon: its own drawing progression ----
      // The path is static (rebuilt only when the layout changes); the scroll
      // only moves its dash offset. The drawing has its own scroll range,
      // measured from the layout, and its own pace: keyframes pin the tip's
      // length to scroll positions (see DRAW), so it runs ahead of the page
      // through the gaps and completes as the outro arrives, while the page
      // scrolls on naturally (no pin). One scrubbed tween (ease "none")
      // drives it; Lenis already feeds ScrollTrigger (SmoothScroll.js).
      let len = 1;
      let shown = -1;
      let geo = null; // the layout's ribbon: marks (station y + its length), outro y
      let keys = []; // [scroll px, length px] pairs, increasing
      const draw = (px) => {
        px = Math.max(0, Math.min(len, px));
        if (Math.abs(px - shown) < 0.3) return;
        shown = px;
        ribbon_.style.strokeDashoffset = `${len - px}`;
        ribbon_.style.visibility = px > 0.5 ? "visible" : "hidden"; // no dot from the round cap
      };
      // scroll position → length drawn (piecewise linear between the keyframes)
      const lengthAt = (sc) => {
        if (!keys.length || sc <= keys[0][0]) return 0;
        for (let i = 1; i < keys.length; i++) {
          if (sc <= keys[i][0]) {
            const [s0, l0] = keys[i - 1];
            const [s1, l1] = keys[i];
            return l0 + ((l1 - l0) * (sc - s0)) / (s1 - s0);
          }
        }
        return len;
      };
      // the keyframes, from the layout and the screen (on every refresh):
      // the ribbon starts as its way in comes up the screen, reaches each
      // chapter's station as that chapter sits a little above the middle,
      // and completes as the outro comes up
      const measureKeys = () => {
        if (!geo) return;
        const phone = window.matchMedia(PHONE).matches;
        const at = DRAW[phone ? "phone" : "wide"];
        const vh = window.innerHeight;
        const top = body.getBoundingClientRect().top + window.scrollY; // the body on the page
        const sc = (y, share) => top + y - vh * share;
        const raw = [[sc(geo.start, at.start), 0], ...geo.marks.map((m) => [sc(m.y, at.station), m.len]), [sc(geo.outro, at.end), len]];
        // strictly increasing in both
        keys = [];
        for (const [s0, l0] of raw) {
          const prev = keys[keys.length - 1];
          keys.push(prev ? [Math.max(s0, prev[0] + 1), Math.max(l0, prev[1])] : [s0, l0]);
        }
      };

      // a chapter is revealed as the tip reaches its top (its length there,
      // found once per layout); the outro as the ribbon completes
      const progress = { p: 0 }; // the drawing's scroll progress, 0..1 (scrubbed)
      let range = [0, 1];
      const render = () => {
        const px = still ? len : lengthAt(range[0] + progress.p * (range[1] - range[0]));
        draw(px);
        for (const b of beats) if (!b.done && px >= b.at) (b.done = true), b.tl.play();
      };

      // a scratch path, for each piece's length along the whole
      const probe = document.createElementNS("http://www.w3.org/2000/svg", "path");
      svg.appendChild(probe);
      probe.style.display = "none";
      const build = () => {
        const { start, pieces, marks, outro, stroke, W } = ribbon(body);
        const H = body.clientHeight;
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        let d = `M${P(start)}`;
        const ends = []; // the length at each piece's end
        for (const [seg] of pieces) {
          d += seg;
          probe.setAttribute("d", d);
          ends.push(probe.getTotalLength());
        }
        ribbon_.setAttribute("d", d);
        ribbon_.style.strokeWidth = `${stroke}px`;
        len = ribbon_.getTotalLength();
        ribbon_.style.strokeDasharray = `${len} ${len + 2}`;
        geo = { start: start.y, outro, marks: marks.map((m) => ({ y: m.y, len: ends[m.piece] })) };
        // each chapter: the length where the tip first comes within a
        // quarter screen of its top (so it pops in as the ribbon approaches)
        const lead = window.innerHeight * 0.25;
        const tops = beats.map((b) => (b.outro ? null : b.el.offsetTop - lead)); // they sit straight in the body
        const found = tops.map(() => null);
        for (let l = 0; l <= len && found.some((v, i) => v === null && tops[i] !== null); l += 12) {
          const y = ribbon_.getPointAtLength(l).y;
          tops.forEach((t, i) => t !== null && found[i] === null && y >= t && (found[i] = l));
        }
        beats.forEach((b, i) => (b.at = b.outro ? len * 0.985 : found[i] ?? len));
        shown = -1;
      };

      build();
      // the scrubbed tween: its own start and end, measured from the layout
      const tween = still
        ? null
        : gsap.to(progress, {
            p: 1,
            ease: "none",
            onUpdate: render,
            scrollTrigger: {
              trigger: body,
              start: () => {
                measureKeys();
                range = [keys[0][0], keys[keys.length - 1][0]];
                return range[0];
              },
              end: () => range[1],
              scrub: 0.5,
              invalidateOnRefresh: true,
            },
          });
      if (still) render();
      // a layout change (fonts, resize): rebuild the path once, re-measure the ranges
      let queued = 0;
      const relayout = () => {
        cancelAnimationFrame(queued);
        queued = requestAnimationFrame(() => {
          build();
          if (tween) ScrollTrigger.refresh();
          else render();
        });
      };
      document.fonts?.ready.then(relayout);
      let lastW = body.clientWidth, lastH = body.clientHeight;
      const ro = new ResizeObserver(() => {
        if (body.clientWidth === lastW && body.clientHeight === lastH) return;
        lastW = body.clientWidth;
        lastH = body.clientHeight;
        relayout();
      });
      ro.observe(body);

      return () => {
        cancelAnimationFrame(queued);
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
            <path className="about-us__path-line" />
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
