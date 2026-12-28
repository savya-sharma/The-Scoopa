// ============================================================================
// Builds the site's Lottie animations: npm run lottie
//
// Every illustration here is original vector art for Scoopa, drawn in code
// and animated with Lottie keyframes. The output is standard Lottie JSON
// (bodymovin v5 schema, shape layers only, no expressions, no images), so
// any Lottie player can render it, and After Effects / LottieFiles can open
// and keep editing it. The site plays them with lottie-web's light SVG player
// (components/ui/LottiePlayer.js).
//
// Each file has markers:
//   "loop"   the frame where the entrance ends and the seamless loop starts
//            (0 = the whole file loops)
//   "still"  a good resting frame, shown when motion is reduced
//
// Output: public/lottie/*.json
// ============================================================================
import { mkdirSync, writeFileSync } from "fs";

const OUT = "public/lottie";
const FPS = 30;

// ----- colour ---------------------------------------------------------------
const hex = (h, a = 1) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => +(v / 255).toFixed(3)).concat(a);
};
const C = {
  cream: "#FFF8E9",
  navy: "#102D70",
  orange: "#FF7138",
  yellow: "#FFC928",
  teal: "#16A995",
};

// ----- keyframes ------------------------------------------------------------
// kf([t, value, ease], …): the ease belongs to the segment that starts there
const EASES = {
  inOut: { o: { x: [0.45], y: [0] }, i: { x: [0.55], y: [1] } },
  out: { o: { x: [0.16], y: [0.84] }, i: { x: [0.3], y: [1] } },
  in: { o: { x: [0.55], y: [0] }, i: { x: [0.85], y: [0.4] } },
  linear: { o: { x: [0.5], y: [0.5] }, i: { x: [0.5], y: [0.5] } },
  hold: { h: 1 },
};
const kf = (...frames) => ({ kf: frames });
const round = (v) => (typeof v === "number" ? Math.round(v * 100) / 100 : Array.isArray(v) ? v.map(round) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, round(x)])) : v);
const asArr = (v) => (Array.isArray(v) ? v : [v]);
function prop(v, map = (x) => x) {
  if (v && v.kf) {
    const f = v.kf;
    return {
      a: 1,
      k: f.map(([t, val, e = "inOut"], i) => {
        const s = asArr(round(map(val)));
        return i === f.length - 1 ? { t, s } : { t, s, ...EASES[e] };
      }),
    };
  }
  return { a: 0, k: round(map(v)) };
}
const p3 = (v) => (Array.isArray(v) && v.length === 2 ? [...v, 0] : v);
const s3 = (v) => (Array.isArray(v) && v.length === 2 ? [...v, 100] : typeof v === "number" ? [v, v, 100] : v);
const s2 = (v) => (typeof v === "number" ? [v, v] : v);

// ----- paths ----------------------------------------------------------------
// smooth(points): a smooth closed (or open) path through the points
// (Catmull-Rom); a point written [x, y, "c"] is a sharp corner.
function smooth(points, closed = true, tension = 1) {
  const n = points.length;
  const v = [], i = [], o = [];
  points.forEach((p, k) => {
    const prev = points[(k - 1 + n) % n], next = points[(k + 1) % n];
    const corner = p[2] === "c" || (!closed && (k === 0 || k === n - 1));
    const dx = corner ? 0 : ((next[0] - prev[0]) / 6) * tension;
    const dy = corner ? 0 : ((next[1] - prev[1]) / 6) * tension;
    v.push([p[0], p[1]]);
    o.push([dx, dy]);
    i.push([-dx, -dy]);
  });
  return { c: closed, v, i, o };
}
const poly = (points, closed = true) => smooth(points.map((p) => [p[0], p[1], "c"]), closed);

// ----- shapes ---------------------------------------------------------------
const sh = (shape, nm = "path") => ({ ty: "sh", nm, ks: prop(shape) });
const el = (p, s, nm = "ellipse") => ({ ty: "el", nm, p: prop(p), s: prop(s, s2), d: 1 });
const rc = (p, s, r, nm = "rect") => ({ ty: "rc", nm, p: prop(p), s: prop(s), r: prop(r), d: 1 });
const fl = (c, o = 100) => ({ ty: "fl", nm: "fill", c: prop(c, (x) => (typeof x === "string" ? hex(x) : x)), o: prop(o), r: 1 });
const st = (c, w = 4, o = 100) => ({ ty: "st", nm: "stroke", c: prop(c, (x) => (typeof x === "string" ? hex(x) : x)), o: prop(o), w: prop(w), lc: 2, lj: 2, ml: 4 });
// gradient: stops [[offset, colour]…]; type 1 linear (s → e), 2 radial (centre s, radius to e)
const gf = (stops, s, e, type = 1) => ({
  ty: "gf",
  nm: "gradient",
  o: prop(100),
  r: 1,
  t: type,
  s: prop(s),
  e: prop(e),
  h: prop(0),
  a: prop(0),
  g: { p: stops.length, k: prop(stops.flatMap(([off, col]) => [off, ...hex(col).slice(0, 3)])) },
});
const tr = ({ p = [0, 0], a = [0, 0], s = [100, 100], r = 0, o = 100 } = {}) => ({ ty: "tr", nm: "transform", p: prop(p), a: prop(a), s: prop(s, s2), r: prop(r), o: prop(o), sk: prop(0), sa: prop(0) });
// a group; items are listed front first (Lottie's own order)
const gr = (nm, items, t) => ({ ty: "gr", nm, it: [...items, tr(t)] });
// the same, written back to front (easier to read when drawing). Groups are
// reversed; within a group, paths must come before the fills and strokes
// that paint them, and the paint listed first lands on top.
const PATHS = new Set(["sh", "el", "rc"]);
const art = (nm, backToFront, t) => {
  const paths = backToFront.filter((x) => PATHS.has(x.ty));
  const rest = backToFront.filter((x) => !PATHS.has(x.ty)).reverse();
  return gr(nm, [...paths, ...rest], t);
};

// ----- layers & files -------------------------------------------------------
function makeComp(nm, w, h, op, { loop = 0, still = 0 } = {}) {
  let ind = 0;
  const layers = []; // back to front while drawing; reversed on save
  const add = (lay) => (layers.push(lay), lay.ind);
  const ks = ({ o = 100, r = 0, p = [0, 0], a = [0, 0], s = [100, 100] } = {}) => ({ o: prop(o), r: prop(r), p: prop(p, p3), a: prop(a, p3), s: prop(s, s3) });
  return {
    shape(name, shapes, t = {}, extra = {}) {
      return add({ ddd: 0, ind: ++ind, ty: 4, nm: name, sr: 1, ks: ks(t), ao: 0, shapes, ip: 0, op, st: 0, bm: 0, ...extra });
    },
    nul(name, t = {}, extra = {}) {
      return add({ ddd: 0, ind: ++ind, ty: 3, nm: name, sr: 1, ks: ks(t), ao: 0, ip: 0, op, st: 0, bm: 0, ...extra });
    },
    save() {
      const json = {
        v: "5.9.0",
        fr: FPS,
        ip: 0,
        op,
        w,
        h,
        nm,
        ddd: 0,
        assets: [],
        layers: [...layers].reverse(),
        markers: [
          { tm: loop, cm: "loop", dr: 0 },
          { tm: still, cm: "still", dr: 0 },
        ],
      };
      const text = JSON.stringify(json);
      writeFileSync(`${OUT}/${nm}.json`, text);
      console.log(`${nm}.json  ${(text.length / 1024).toFixed(1)} KB  ${w}×${h}  ${op} frames`);
    },
  };
}

// a lighter navy, for the process lines
const T = { wing: "#28479A" };

// ============================================================================
// MANUFACTURING BADGES — six small round badges for the Manufacturing
// chapters. Each one plays an entrance (0–24) and then loops seamlessly
// (24–144, 4 s): restrained, continuous motion, no bouncing.
// ============================================================================
const IN = 24, LOOP = 120, OP = IN + LOOP;
const tm = (s, e) => ({ ty: "tm", nm: "trim", s: prop(s), e: prop(e), o: prop(0), m: 1 });
// a value sampled from a periodic fn(u), u in 0…1 across the loop (fn(0) must equal fn(1))
const loopKF = (fn, before = [], steps = 24) => kf(...before, ...Array.from({ length: steps + 1 }, (_, j) => [IN + (j * LOOP) / steps, fn(j / steps), "linear"]));
const badge = (c, colour) =>
  c.shape("badge", [art("badge", [el([100, 100], [168, 168]), fl(colour)])], {
    a: [100, 100],
    p: [100, 100],
    s: kf([0, [0, 0], "out"], [14, [104, 104]], [20, [100, 100]], [OP, [100, 100]]),
  });
const sparkle = (r) => poly([[0, -r], [r * 0.24, -r * 0.24], [r, 0], [r * 0.24, r * 0.24], [0, r], [-r * 0.24, r * 0.24], [-r, 0], [-r * 0.24, -r * 0.24]]);
const twinkle = (ph) =>
  loopKF((u) => {
    const v = Math.max(0, Math.sin((u + ph) * Math.PI * 2));
    return [v * v * 100, v * v * 100];
  }, [[0, [0, 0], "hold"]]);
function gear(R, depth, n, start = 0) {
  const pts = [], P = 360 / n;
  const at = (r, a) => [r * Math.cos((a * Math.PI) / 180), r * Math.sin((a * Math.PI) / 180), "c"];
  for (let i = 0; i < n; i++) {
    const m = start + i * P;
    pts.push(at(R - depth, m - 0.3 * P), at(R, m - 0.17 * P), at(R, m + 0.17 * P), at(R - depth, m + 0.3 * P));
  }
  return smooth(pts);
}

// ingredients: a sprout grows from a small mound, its leaves sway
function buildSprout() {
  const c = makeComp("mk-sprout", 200, 200, OP, { loop: IN, still: 84 });
  badge(c, C.yellow);
  c.shape("mound", [art("mound", [sh(smooth([[48, 150, "c"], [74, 128], [126, 128], [152, 150, "c"]])), fl(C.navy)])], { o: kf([0, 0], [8, 100], [OP, 100]) });
  c.shape("stem", [art("stem", [sh(smooth([[100, 136], [97, 116], [102, 98], [100, 82]], false)), tm(0, kf([0, 0, "hold"], [5, 0, "out"], [18, 100], [OP, 100])), st(T.wing, 6)])]);
  const leaf = smooth([[0, 0, "c"], [-16, -15], [-38, -14], [-48, -4, "c"], [-34, 6], [-14, 6]]);
  [[100, 104, 1, -5], [101, 92, -1, 5]].forEach(([x, y, side, sw], k) => {
    c.shape(`leaf ${k + 1}`, [art("leaf", [sh(leaf), fl(k ? "#12937F" : C.teal)])], {
      p: [x, y],
      s: kf([0, [0, 0], "hold"], [10 + k * 4, [0, 0], "out"], [IN, [100 * side, 100]], [OP, [100 * side, 100]]),
      r: kf([0, sw], [IN, sw], [IN + 60, -sw], [OP, sw]),
    });
  });
  c.shape("pollen", [art("dot", [el([0, 0], [6, 6]), fl(C.cream)])], {
    p: loopKF((u) => [128 + 6 * Math.sin(u * Math.PI * 4), 96 - 40 * u], [[0, [128, 96], "hold"]], 12),
    o: loopKF((u) => 100 * Math.sin(u * Math.PI), [[0, 0, "hold"]], 12),
  });
  c.save();
}

// ingredients: a milk drop falls into a bowl and a ripple spreads (twice a loop)
function buildDrop() {
  const c = makeComp("mk-drop", 200, 200, OP, { loop: IN, still: 60 });
  badge(c, C.teal);
  const rise = { p: kf([0, [0, 18], "out"], [20, [0, 0]], [OP, [0, 0]]), o: kf([0, 0], [10, 100], [OP, 100]) };
  c.shape("bowl", [art("bowl", [art("body", [sh(smooth([[52, 124, "c"], [148, 124, "c"], [136, 152], [100, 164], [64, 152]])), fl(C.cream)]), art("milk", [el([100, 124], [96, 18]), fl("#FFFDF6")])])], rise);
  c.shape("ripple", [art("ripple", [el([0, 0], [60, 11]), st(T.wing, 3)])], {
    p: [100, 124],
    s: kf([0, [30, 30], "hold"], [46, [30, 30], "out"], [76, [150, 150], "hold"], [106, [30, 30], "out"], [136, [150, 150], "hold"], [OP, [150, 150]]),
    o: kf([0, 0, "hold"], [46, 80], [76, 0, "hold"], [106, 80], [136, 0, "hold"], [OP, 0]),
  });
  const drop = smooth([[0, -16, "c"], [8, -3], [8, 7], [0, 12], [-8, 7], [-8, -3]]);
  c.shape("drop", [art("drop", [sh(drop), fl(C.cream)])], {
    p: kf([0, [100, 44], "hold"], [IN, [100, 44], "in"], [46, [100, 118], "hold"], [47, [100, 44], "hold"], [84, [100, 44], "in"], [106, [100, 118], "hold"], [107, [100, 44], "hold"], [OP, [100, 44]]),
    o: kf([0, 0, "hold"], [IN, 0], [30, 100, "hold"], [46, 100, "hold"], [47, 0, "hold"], [84, 0], [90, 100, "hold"], [106, 100, "hold"], [107, 0, "hold"], [OP, 0]),
  });
  c.save();
}

// making: two meshing gears turn slowly
function buildGears() {
  const c = makeComp("mk-gears", 200, 200, OP, { loop: IN, still: 60 });
  badge(c, C.orange);
  // pitch radii 36 and 24 (12 and 8 teeth): the small gear turns 1.5× as fast
  const pop = (d) => kf([0, [0, 0], "hold"], [d, [0, 0], "out"], [IN, [100, 100]], [OP, [100, 100]]);
  c.shape("big gear", [art("gear", [art("teeth", [sh(gear(41, 9, 12, -45)), fl(C.navy)]), art("hole", [el([0, 0], [24, 24]), fl(C.orange)]), art("hub", [el([0, 0], [8, 8]), fl(C.navy)])])], {
    p: [78, 118],
    s: pop(4),
    r: kf([0, -12, "linear"], [IN, 0, "linear"], [OP, 60]),
  });
  c.shape("small gear", [art("gear", [art("teeth", [sh(gear(29, 9, 8, 157.5)), fl(C.cream)]), art("hole", [el([0, 0], [16, 16]), fl(C.orange)])])], {
    p: [120.4, 75.6],
    s: pop(9),
    r: kf([0, 18, "linear"], [IN, 0, "linear"], [OP, -90]),
  });
  c.save();
}

// making: a mixer paddle turns in a bowl and a swirl circles the surface
function buildMixer() {
  const c = makeComp("mk-mixer", 200, 200, OP, { loop: IN, still: 60 });
  badge(c, C.navy);
  const rise = { p: kf([0, [0, 16], "out"], [20, [0, 0]], [OP, [0, 0]]), o: kf([0, 0], [10, 100], [OP, 100]) };
  c.shape("bowl", [art("bowl", [art("body", [sh(smooth([[46, 108, "c"], [154, 108, "c"], [144, 142], [100, 160], [56, 142]])), fl(C.cream)]), art("top", [el([100, 108], [108, 20]), fl("#FBECD0")])])], rise);
  const spiral = [];
  for (let a = 0; a <= 600; a += 40) {
    const r = 4 + (a / 600) * 36;
    spiral.push([r * Math.cos((a * Math.PI) / 180), r * Math.sin((a * Math.PI) / 180)]);
  }
  c.shape("swirl", [art("squash", [art("spin", [sh(smooth(spiral, false)), st(C.yellow, 4)], { r: loopKF((u) => u * 360, [[0, 0]], 12) })], { p: [100, 108], s: [100, 20] })], rise);
  c.shape("arm", [art("arm", [art("head", [rc([100, 44], [64, 22], 11), fl(C.teal)]), art("rod", [sh(poly([[100, 54], [100, 112]], false)), st(C.cream, 5)])])], rise);
  c.shape("paddle", [art("paddle", [sh(smooth([[0, -12], [12, -4], [10, 10], [0, 14], [-10, 10], [-12, -4]])), fl(C.teal)])], {
    p: [100, 112],
    o: kf([0, 0], [12, 100], [OP, 100]),
    s: loopKF((u) => [100 * Math.cos(u * Math.PI * 8), 100], [[0, [100, 100], "linear"]], 32),
  });
  c.save();
}

// packing: a lid settles on a box, a strip of tape runs down it; sparkles twinkle
function buildBox() {
  const c = makeComp("mk-box", 200, 200, OP, { loop: IN, still: 70 });
  badge(c, C.teal);
  const box = c.nul("box", { p: loopKF((u) => [0, -2.5 * Math.sin(u * Math.PI * 2)], [[0, [0, 0], "linear"]], 16) });
  c.shape("body", [art("box", [art("body", [rc([100, 128], [84, 60], 6), fl(C.cream)]), art("side", [rc([132, 128], [20, 60], 4), fl("#F2E3C4")]), art("label", [el([88, 132], [22, 22]), fl(C.orange)])])], { o: kf([0, 0], [6, 100], [OP, 100]) }, { parent: box });
  c.shape("lid", [art("lid", [rc([100, 94], [94, 16], 6), fl(C.yellow)])], {
    a: [100, 94],
    p: kf([0, [100, 60], "in"], [14, [100, 94], "out"], [18, [100, 94]], [OP, [100, 94]]),
    r: kf([0, -14, "in"], [14, 0], [OP, 0]),
    o: kf([0, 0], [5, 100], [OP, 100]),
  }, { parent: box });
  c.shape("tape", [art("tape", [sh(poly([[108, 100], [108, 158]], false)), tm(0, kf([0, 0, "hold"], [14, 0, "out"], [IN, 100], [OP, 100])), st(T.wing, 5)])], {}, { parent: box });
  [[150, 70, 9, 0.1], [56, 84, 6, 0.55]].forEach(([x, y, r, ph], k) => c.shape(`sparkle ${k + 1}`, [art("sparkle", [sh(sparkle(r)), fl(C.cream)])], { p: [x, y], s: twinkle(ph) }));
  c.save();
}

// packing: a scalloped seal turns slowly and a tick draws itself; sparkles twinkle
function buildSeal() {
  const c = makeComp("mk-seal", 200, 200, OP, { loop: IN, still: 70 });
  badge(c, C.yellow);
  const pts = [];
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2, r = i % 2 ? 44 : 50;
    pts.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  c.shape("seal", [art("seal", [art("scallop", [sh(smooth(pts)), fl(C.navy)]), art("ring", [el([0, 0], [72, 72]), st(C.cream, 2, 45)])])], {
    p: [100, 100],
    s: kf([0, [0, 0], "hold"], [4, [0, 0], "out"], [20, [100, 100]], [OP, [100, 100]]),
    r: kf([0, -6, "linear"], [IN, 0, "linear"], [OP, 22.5]),
  });
  c.shape("tick", [art("tick", [sh(poly([[82, 101], [96, 115], [121, 87]], false)), tm(0, kf([0, 0, "hold"], [12, 0, "out"], [IN, 100], [OP, 100])), st(C.cream, 9)])]);
  [[158, 62, 8, 0], [44, 146, 6, 0.4], [150, 150, 5, 0.7]].forEach(([x, y, r, ph], k) => c.shape(`sparkle ${k + 1}`, [art("sparkle", [sh(sparkle(r)), fl(k === 1 ? C.orange : C.cream)])], { p: [x, y], s: twinkle(ph) }));
  c.save();
}

// ============================================================================
// INGREDIENT STICKERS — the footer's ingredients (chocolate chip, pistachio,
// jelly cube, waffle piece, sprinkles) as die-cut stickers for the cursor's
// sticker trail (components/core/StickerTrail.js). Natural ingredient
// colours, a navy outline, a cream highlight, on a white sticker border with
// a soft shadow; the border follows every moving part. Each loops a quiet
// idle motion over the whole file (0–72, 2.4 s). 100 × 100, around (50, 50).
// ============================================================================
const IOP = 72;
const ILINE = 3.4;
const PAPER = "#FFFFFF";
const iloop = (fn, steps = 12) => kf(...Array.from({ length: steps + 1 }, (_, j) => [(j * IOP) / steps, fn(j / steps), "linear"]));
const iwave = (amp, ph = 0) => iloop((u) => amp * Math.sin((u + ph) * Math.PI * 2));
const ibreathe = (amp, ph = 0) => iloop((u) => {
  const v = Math.sin((u + ph) * Math.PI * 2);
  return [100 + amp * v, 100 - amp * 0.8 * v];
});
const iInk = (nm, path, colour, w = ILINE) => art(nm, [path, st(C.navy, w), fl(colour)]);
const iShine = (nm, path, w = 3) => art(nm, [path, st(C.cream, w, 85)]);
// ingredient(name, draw): draw(part) adds the parts, back to front; each part
// is part(name, items, transform, silhouette) where the silhouette lists the
// paths the sticker border goes around. The borders (and their shadow) are
// all laid behind all the art, so the sticker reads as one piece.
function ingredient(name, draw) {
  const c = makeComp(`ing-${name}`, 100, 100, IOP);
  const parts = [];
  draw((nm, items, t = {}, sil = []) => parts.push({ nm, items, t, sil }));
  const shadowT = (t) => ({ ...t, p: t.p && t.p.kf ? kf(...t.p.kf.map(([tt, v, e]) => [tt, [v[0], v[1] + 3], e])) : [(t.p ?? [0, 0])[0], (t.p ?? [0, 0])[1] + 3] });
  for (const p of parts) if (p.sil.length) c.shape(`${p.nm} shadow`, [art("shadow", [...p.sil, st(C.navy, 13), fl(C.navy)])], { ...shadowT(p.t), o: 16 });
  for (const p of parts) if (p.sil.length) c.shape(`${p.nm} sticker`, [art("sticker", [...p.sil, st(PAPER, 12), fl(PAPER)])], p.t);
  for (const p of parts) c.shape(p.nm, [art(p.nm, p.items)], p.t);
  c.save();
}

function buildIngredients() {
  // a chocolate chip that rocks on its base, its highlight glinting
  ingredient("choc", (part) => {
    const chip = smooth([[50, 18, "c"], [56, 34], [70, 50], [76, 64], [68, 76], [50, 80], [32, 76], [24, 64], [30, 50], [44, 34]]);
    part("chip", [iInk("chip", sh(chip), "#5B2A1A"), iShine("shine", sh(smooth([[38, 62], [40, 52], [47, 42]], false)))], { a: [50, 80], p: [50, 80], r: iwave(7) }, [sh(chip)]);
    part("glint", [art("glint", [sh(smooth([[0, -5, "c"], [1.4, -1.4], [5, 0, "c"], [1.4, 1.4], [0, 5, "c"], [-1.4, 1.4], [-5, 0, "c"], [-1.4, -1.4]], true, 0.6)), fl(C.cream)])], {
      p: [62, 36],
      s: iloop((u) => { const v = Math.max(0, Math.sin(u * Math.PI * 2)); return [v * 100, v * 100]; }),
    });
  });

  // a pistachio: the kernel in its split shell, the halves easing open
  ingredient("pistachio", (part) => {
    const half = smooth([[0, -24], [16, -16], [20, 4], [10, 22], [0, 26, "c"]], false);
    const halfL = smooth([[0, -24], [-16, -16], [-20, 4], [-10, 22], [0, 26, "c"]], false);
    part("kernel", [iInk("kernel", el([50, 52], [26, 42]), "#8DBF4E"), art("skin", [sh(smooth([[44, 38], [50, 34], [57, 40]], false)), st("#7A4E8F", 3, 70)])], { a: [50, 52], p: [50, 52], s: ibreathe(3) }, [el([50, 52], [26, 42])]);
    part("shell right", [art("shell", [sh(half), st(C.navy, ILINE), fl("#E9D3A6")])], { p: [58, 77], a: [0, 26], r: iloop((u) => 20 + 6 * Math.sin((u + 0.25) * Math.PI * 2)) }, [sh(half)]);
    part("shell left", [art("shell", [sh(halfL), st(C.navy, ILINE), fl("#F2E2BE")])], { p: [42, 77], a: [0, 26], r: iloop((u) => -20 - 6 * Math.sin((u + 0.25) * Math.PI * 2)) }, [sh(halfL)]);
  });

  // a red jelly cube that wobbles like jelly
  ingredient("jelly", (part) => {
    const front = smooth([[26, 44, "c"], [64, 44, "c"], [64, 78, "c"], [26, 78, "c"]], true, 0);
    const top = smooth([[26, 44, "c"], [38, 32, "c"], [76, 32, "c"], [64, 44, "c"]], true, 0);
    const side = smooth([[64, 44, "c"], [76, 32, "c"], [76, 66, "c"], [64, 78, "c"]], true, 0);
    part("cube", [iInk("side", sh(side), "#B81E37"), iInk("front", sh(front), "#E8344E"), iInk("top", sh(top), "#FF6A7C"), iShine("shine", sh(smooth([[32, 70], [32, 54], [36, 50]], false)))], { a: [50, 78], p: [50, 78], s: ibreathe(5) }, [sh(front), sh(top), sh(side)]);
  });

  // a piece of waffle cone that rocks gently
  ingredient("waffle", (part) => {
    const piece = smooth([[22, 70, "c"], [44, 24, "c"], [80, 62, "c"], [56, 78]], true, 0.5);
    const grid = [[[34, 50], [64, 72]], [[40, 38], [74, 62]], [[30, 62], [52, 32]], [[46, 72], [64, 46]]].map(([a, b], k) => art(`grid ${k}`, [sh(poly([a, b], false)), st("#B9711F", 2.6)]));
    part("waffle", [iInk("piece", sh(piece), "#F0B04E"), ...grid, art("edge", [sh(piece), st(C.navy, ILINE)])], { a: [50, 58], p: [50, 58], r: iwave(6) }, [sh(piece)]);
  });

  // a little cluster of sprinkles, each turning and bobbing out of step
  ingredient("sprinkles", (part) => {
    [[34, 38, 30, "#F65A9A", 0], [64, 34, -40, C.teal, 0.25], [38, 66, -20, C.yellow, 0.5], [66, 64, 50, C.orange, 0.75]].forEach(([x, y, r, col, ph], k) => {
      part(`sprinkle ${k}`, [art("s", [rc([0, 0], [26, 9], 4.5), st(C.navy, 2.6), fl(col)])], {
        p: iloop((u) => [x, y + 3 * Math.sin((u + ph) * Math.PI * 2)]),
        r: iloop((u) => r + 14 * Math.sin((u + ph) * Math.PI * 2)),
      }, [rc([0, 0], [26, 9], 4.5)]);
    });
  });
}

// ============================================================================
// HERO DOODLES — three yellow hand-drawn marks for the opening screen
// (components/sections/SplashHero.js, lib/heroDoodles.js): a zigzag spring
// by the intro, a looping coil by the side copy, three burst rays over the
// headline. Traced from the design (its coordinates × 5, hence the numbers).
// Each draws itself on (0–24), then loops a hand-drawn "boil" (24–72): the
// line redrawn slightly differently every few frames, as in drawn animation.
// ============================================================================
const DOP = 72, DIN = 24;
let dseed = 11;
const drnd = () => ((dseed = (dseed * 16807) % 2147483647) / 2147483647) - 0.5;
function doodle(name, w, h, off, strokes, width = 15) {
  const c = makeComp(`doodle-${name}`, w, h, DOP, { loop: DIN, still: DIN });
  strokes.forEach((sk, k) => {
    const pts = sk.pts.map(([x, y, f]) => (f ? [x - off[0], y - off[1], f] : [x - off[0], y - off[1]]));
    const wob = () => pts.map(([x, y, f]) => { const p = [x + drnd() * 6, y + drnd() * 6]; if (f) p.push(f); return p; });
    const [v0, v1, v2] = [pts, wob(), wob()].map((p) => smooth(p, false));
    const path = kf([0, v0, "hold"], [DIN, v0, "hold"], [32, v1, "hold"], [40, v2, "hold"], [48, v0, "hold"], [56, v1, "hold"], [64, v2, "hold"], [DOP, v0]);
    const d = sk.delay ?? 0;
    const end = kf(...(d > 0 ? [[0, 0, "hold"]] : []), [d, 0, "out"], [d + sk.dur, 100, "hold"], [DOP, 100]);
    c.shape(`stroke ${k + 1}`, [art("line", [sh(path), tm(0, end), st(C.yellow, sk.width ?? width)])]);
  });
  c.save();
}

function buildDoodles() {
  // a zigzag spring with a little tick on top
  doodle("zig", 240, 400, [48, 25], [
    { pts: [[62, 42], [75, 70, "c"], [93, 48]], dur: 7 },
    { pts: [[80, 88], [95, 120], [130, 135], [165, 125], [198, 105, "c"], [172, 130], [165, 160], [185, 185], [248, 183, "c"], [215, 205], [200, 240], [215, 268], [265, 295, "c"], [220, 305], [192, 335], [200, 368], [232, 395], [275, 410]], delay: 4, dur: 18 },
  ]);
  // a loose looping coil, with a tick above and two below
  doodle("coil", 465, 435, [30, 25], [
    { pts: [[278, 42], [180, 48], [100, 75], [55, 115], [45, 160], [70, 185], [130, 190], [230, 180], [320, 150], [365, 110], [350, 90], [280, 85], [190, 105], [110, 150], [75, 200], [80, 250], [120, 285], [200, 300], [290, 300], [380, 280], [460, 250], [475, 232], [440, 220], [360, 230], [290, 260], [262, 300], [270, 340], [320, 375], [400, 392]], dur: 20 },
    { pts: [[435, 150], [418, 198]], delay: 15, dur: 5 },
    { pts: [[370, 410], [362, 445]], delay: 17, dur: 5 },
    { pts: [[398, 410], [408, 448]], delay: 18, dur: 5 },
  ]);
  // three burst rays, drawn outwards
  doodle("rays", 200, 170, [45, 25], [
    { pts: [[122, 180], [60, 75]], dur: 8 },
    { pts: [[158, 155], [150, 65]], delay: 3, dur: 8 },
    { pts: [[207, 148], [228, 42]], delay: 6, dur: 8 },
  ], 14);
}

// ============================================================================
// STORY SCENES — one small illustrated scene per About chapter
// (components/sections/AboutUs.js, data/content.js → aboutUs.chapters),
// shown in the chapter's round frame. Flat colour, navy outlines, simple
// people (never mascots). Each plays an entrance (0–24), then loops
// seamlessly (24–144, 4 s). 240 × 240, composed for a circle.
//   story-churn    2016  two friends, a tiny kitchen, a hand-cranked churn
//   story-recipe   2018  grandma's chocolate + a cousin's fruit = one recipe
//   story-box      2020  the first Scoopa box, scoops popping out
//   story-party    2023  a little factory, bunting and balloons
//   story-smiles   today two generations with cones, dreaming the next flavour
// ============================================================================
const SL = 2.8; // outline width
const S = { pink: "#F65A9A", blush: "#FF8FB1", red: "#F2465F", leaf: "#16A995", hairBrown: "#5B3A29", hairDark: "#2B1B12", grey: "#D9DCE5", wood: "#E8954A", metal: "#C9CCD6", white: "#FFFFFF", blue: "#1F4FD8", waffle: "#F0B04E", choc: "#6B3A26" };
const SKIN = { light: "#F6CFAE", tan: "#D9A27A", brown: "#9A6141" };
const sInk = (nm, path, colour, w = SL) => art(nm, [path, st(C.navy, w), fl(colour)]);
const sLine = (nm, path, colour = C.navy, w = SL, o = 100) => art(nm, [path, st(colour, w, o)]);
const TAU = Math.PI * 2;
// a pop (scale from nothing, a touch past, settle) starting at frame d
const sPop = (d, to = 100) => kf([0, [0, 0], "hold"], [d, [0, 0], "out"], [d + 10, [to * 1.08, to * 1.08]], [d + 15, [to, to]], [OP, [to, to]]);
// a gentle bob round `base`; rises into place from `from` during the entrance
const sBob = (base, amp, ph = 0, from = base, d = 0) =>
  loopKF((u) => [base[0], base[1] + amp * (Math.sin((u + ph) * TAU) - Math.sin(ph * TAU))], d > 0 ? [[0, from, "hold"], [d, from, "out"]] : [[0, from, "out"]], 16);
// a sway (rotation) round 0
const sSway = (amp, ph = 0) => loopKF((u) => amp * (Math.sin((u + ph) * TAU) - Math.sin(ph * TAU)), [[0, 0, "hold"]], 16);
const blink = (at) => kf([0, [100, 100], "hold"], [at, [100, 100]], [at + 3, [100, 10]], [at + 6, [100, 100], "hold"], [OP, [100, 100]]);
const sceneBg = (c, colour, floor, floorY = 186) => {
  c.shape("ground", [art("ground", [rc([120, 120], [240, 240], 0), fl(colour)])]);
  if (floor) c.shape("floor", [art("floor", [rc([120, floorY + 40], [280, 80], 0), st(C.navy, SL), fl(floor)])]);
};
const starPath = (r) => poly([[0, -r], [r * 0.3, -r * 0.3], [r, 0], [r * 0.3, r * 0.3], [0, r], [-r * 0.3, r * 0.3], [-r, 0], [-r * 0.3, -r * 0.3]]);
const sparkles = (c, list) =>
  list.forEach(([x, y, r, ph, col = C.cream], k) => c.shape(`sparkle ${k + 1}`, [sInk("sparkle", sh(starPath(r)), col, 2)], { p: [x, y], s: twinkle(ph) }));

// a person, drawn round their neck (0, 0): body below, head above (centre
// (0, −26)). Returns the layer index (parent props to it) and their arms'.
const HAIR = {
  short: { front: smooth([[-24, -20, "c"], [-24, -40], [-12, -52], [6, -53], [20, -46], [25, -30], [24, -20, "c"], [16, -35], [2, -39], [-12, -37]]) },
  bun: { back: el([0, -55], [24, 20]), front: smooth([[-24, -18, "c"], [-23, -40], [-10, -51], [10, -51], [23, -40], [24, -18, "c"], [15, -37], [0, -41], [-15, -37]]) },
  pony: { back: smooth([[14, -46], [34, -42], [42, -22], [36, -2], [26, -10], [22, -32]]), front: smooth([[-24, -20, "c"], [-25, -38], [-14, -51], [4, -53], [20, -47], [25, -32], [24, -22, "c"], [12, -38], [-6, -40], [-16, -34]]) },
  curly: { front: [[-19, -38, 11], [-9, -48, 11], [4, -51, 11], [16, -46, 11], [22, -34, 10], [-23, -26, 8], [24, -22, 8]] },
};
function person(c, nm, o) {
  const { x, y, skin, hair, hairColour, shirt, glasses = false, hat = false, delay = 0, ph = 0, scale = 100, arms = [] } = o;
  const n = c.nul(nm, { a: [0, 60], p: sBob([x, y + 60 * (scale / 100)], 1.8, ph, [x, y + 60 * (scale / 100)], 0), s: sPop(delay, scale) });
  const kid = { parent: n };
  const H = HAIR[hair];
  if (H.back) c.shape(`${nm} hair back`, [sInk("hair", H.back.ty ? H.back : sh(H.back), hairColour)], {}, kid);
  c.shape(`${nm} body`, [sInk("body", sh(smooth([[-31, 74, "c"], [-29, 20], [-17, 4], [17, 4], [29, 20], [31, 74, "c"]])), shirt)], {}, kid);
  c.shape(`${nm} head`, [sInk("head", el([0, -26], [46, 50]), skin)], {}, kid);
  if (hair === "curly") c.shape(`${nm} hair`, [art("curls", [...H.front.map(([cx, cy, r]) => el([cx, cy], [r * 2, r * 2])), st(C.navy, SL), fl(hairColour)])], {}, kid);
  else c.shape(`${nm} hair`, [sInk("hair", sh(H.front), hairColour)], {}, kid);
  c.shape(`${nm} cheeks`, [art("cheeks", [el([-13, -16], [9, 5.5]), el([13, -16], [9, 5.5]), fl(S.blush, 75)])], {}, kid);
  c.shape(`${nm} smile`, [sLine("smile", sh(smooth([[-7, -15], [0, -10], [7, -15]], false)), C.navy, 2.6)], {}, kid);
  c.shape(`${nm} eyes`, [art("eyes", [el([-8, -25], [5, 6.5]), el([8, -25], [5, 6.5]), fl(C.navy)])], { a: [0, -25], p: [0, -25], s: blink(56 + Math.round(ph * 60)) }, kid);
  if (glasses) c.shape(`${nm} glasses`, [art("glasses", [el([-8, -25], [14, 14]), el([8, -25], [14, 14]), sh(poly([[-1, -25], [1, -25]], false)), st(C.navy, 2.2)])], {}, kid);
  if (hat) c.shape(`${nm} hat`, [art("hat", [sInk("puff", sh(smooth([[-17, -44, "c"], [-27, -58], [-17, -75], [0, -81], [17, -75], [27, -58], [17, -44, "c"]])), S.white), sInk("band", rc([0, -45], [38, 11], 3), S.white)])], {}, kid);
  const armIds = arms.map((a, k) => {
    const [f, t] = [a.from, a.to];
    return c.shape(`${nm} arm ${k + 1}`, [art("arm", [art("sleeve", [sh(poly([f, t], false)), st(shirt, 10), st(C.navy, 15.6)]), sInk("hand", el(t, [14, 14]), skin)])], { a: f, p: f, r: a.wave ? sSway(a.wave, a.ph ?? ph) : 0 }, kid);
  });
  return { n, arms: armIds };
}

// 2016 — two friends, a tiny kitchen and a hand-cranked churn
function buildStoryChurn() {
  const c = makeComp("story-churn", 240, 240, OP, { loop: IN, still: 70 });
  sceneBg(c, "#FFE9A8", "#F4B860", 184);
  c.shape("window", [art("window", [sInk("frame", rc([120, 50], [80, 50], 8), "#CFE6FF"), art("bars", [sh(poly([[120, 25], [120, 75]], false)), sh(poly([[80, 50], [160, 50]], false)), st(C.navy, 2.4)])])], { o: kf([0, 0], [8, 100], [OP, 100]) });
  const churn = c.nul("churn", { a: [120, 184], p: [120, 184], s: sPop(2) });
  c.shape("bucket", [art("bucket", [sInk("wood", sh(poly([[98, 128], [142, 128], [138, 184], [102, 184]])), S.wood), art("bands", [sh(poly([[99, 141], [141, 141]], false)), sh(poly([[101, 171], [139, 171]], false)), st(C.navy, 2.4)]), sInk("lid", el([120, 128], [52, 13]), S.metal), sLine("post", sh(poly([[120, 124], [120, 100]], false)), C.navy, 4)])], {}, { parent: churn });
  c.shape("crank", [art("crank", [sLine("arm", sh(poly([[0, 0], [20, 0]], false)), C.navy, 4.5), sInk("knob", el([20, 0], [10, 10]), C.orange, 2.2)])], { p: [120, 100], r: kf([0, 0, "hold"], [IN, 0, "linear"], [OP, 720]) }, { parent: churn });
  person(c, "friend one", { x: 56, y: 150, skin: SKIN.light, hair: "short", hairColour: S.hairBrown, shirt: C.teal, delay: 6, ph: 0, arms: [{ from: [-20, 14], to: [-34, -24], wave: 12 }, { from: [20, 14], to: [30, 40] }] });
  const two = person(c, "friend two", { x: 184, y: 152, skin: SKIN.brown, hair: "curly", hairColour: S.hairDark, shirt: C.orange, delay: 10, ph: 0.4, arms: [{ from: [-20, 14], to: [-30, -12], wave: 5, ph: 0.2 }, { from: [20, 14], to: [28, 40] }] });
  c.shape("spoon", [art("spoon", [sLine("handle", sh(poly([[-30, -12], [-35, -42]], false)), "#8E98B0", 5), sInk("scoop", el([-36, -48], [18, 14]), C.cream, 2.4)])], {}, { parent: two.arms[0] });
  sparkles(c, [[150, 98, 7, 0.1, C.orange], [86, 104, 5, 0.55, C.orange]]);
  c.save();
}

// 2018 — grandma's chocolate and a cousin's fruit meet in one recipe
function buildStoryRecipe() {
  const c = makeComp("story-recipe", 240, 240, OP, { loop: IN, still: 80 });
  sceneBg(c, "#CDEFE6", "#9ADCCB", 186);
  const card = c.nul("card", { p: [120, 96], r: -6, s: sPop(2) });
  c.shape("card", [sInk("card", rc([0, 0], [62, 72], 8), C.cream)], {}, { parent: card });
  [[-20, -22, 14, C.orange, 4, 8], [-20, -8, 20, C.navy, 2.4, 12], [-20, 4, 20, C.navy, 2.4, 15], [-20, 16, 8, C.navy, 2.4, 18]].forEach(([x0, y0, x1, col, w, d], k) =>
    c.shape(`line ${k + 1}`, [art("line", [sh(poly([[x0, y0], [x1, y0]], false)), tm(0, kf([0, 0, "hold"], [d, 0, "out"], [d + 10, 100], [OP, 100])), st(col, w, k ? 55 : 100)])], {}, { parent: card }),
  );
  const heart = smooth([[0, 11, "c"], [-15, -1], [-15, -11], [-8, -17], [0, -11, "c"], [8, -17], [15, -11], [15, -1]]);
  c.shape("heart", [sInk("heart", sh(heart), S.pink)], { p: [120, 40], s: kf([0, [0, 0], "hold"], [14, [0, 0], "out"], [IN, [100, 100], "linear"], ...[0.25, 0.5, 0.75, 1].map((u, k) => [IN + u * LOOP, k % 2 ? [100, 100] : [116, 116], "inOut"]).slice(0, -1), [OP, [100, 100]]) });
  const gran = person(c, "grandma", { x: 54, y: 156, skin: SKIN.tan, hair: "bun", hairColour: S.grey, shirt: S.pink, glasses: true, delay: 6, ph: 0, arms: [{ from: [20, 14], to: [36, -4], wave: 4 }] });
  c.shape("chocolate", [art("bar", [sInk("bar", rc([42, -14], [22, 30], 4), S.choc, 2.4), art("grid", [sh(poly([[42, -29], [42, 1]], false)), sh(poly([[31, -14], [53, -14]], false)), st("#8E5640", 2)])])], {}, { parent: gran.arms[0] });
  const cousin = person(c, "cousin", { x: 186, y: 156, skin: SKIN.brown, hair: "pony", hairColour: S.hairDark, shirt: C.yellow, delay: 10, ph: 0.45, arms: [{ from: [-20, 14], to: [-36, -4], wave: 4, ph: 0.6 }] });
  c.shape("strawberry", [art("berry", [sInk("berry", sh(smooth([[-42, 2], [-54, -10], [-53, -20], [-42, -24], [-31, -20], [-30, -10]])), S.red, 2.4), sInk("top", sh(smooth([[-50, -24], [-42, -30], [-34, -24], [-42, -21]])), S.leaf, 2), art("seeds", [el([-46, -14], [3, 3]), el([-38, -13], [3, 3]), el([-42, -6], [3, 3]), fl(C.cream)])])], {}, { parent: cousin.arms[0] });
  c.save();
}

// 2020 — the first Scoopa box, its lid off and three scoops popping out
function buildStoryBox() {
  const c = makeComp("story-box", 240, 240, OP, { loop: IN, still: 80 });
  sceneBg(c, "#FFD3E4", "#FFB3CF", 196);
  // the scoops sit behind the box's front, rising out of it
  [[96, 122, "#FF94BD", 6, 0], [144, 122, "#FFD27A", 9, 0.33], [120, 96, "#C27A52", 12, 0.66]].forEach(([x, y, col, d, ph], k) =>
    c.shape(`scoop ${k + 1}`, [art("scoop", [sInk("ball", el([0, 0], [52, 46]), col), sLine("shine", sh(smooth([[-14, -6], [-10, -13], [-3, -16]], false)), C.cream, 3.2, 85)])], { p: sBob([x, y], 2.5, ph, [x, 166], d) }),
  );
  const box = c.nul("box", { a: [120, 198], p: [120, 198], s: sPop(0) });
  c.shape("box", [art("box", [sInk("body", rc([120, 166], [100, 64], 6), C.cream), sInk("band", rc([120, 188], [100, 12], 0), C.yellow, 2.4), sInk("label", el([120, 160], [32, 32]), C.orange, 2.4), sLine("smile", sh(smooth([[112, 160], [120, 166], [128, 160]], false)), C.cream, 3)])], {}, { parent: box });
  c.shape("lid", [sInk("lid", rc([0, 0], [104, 18], 6), C.yellow)], { p: sBob([180, 72], 3, 0.2, [120, 132], 4), r: kf([0, 0, "hold"], [4, 0, "out"], [IN, 24, "linear"], [IN + LOOP / 2, 18, "inOut"], [OP, 24]) });
  [[40, 70, "#1F4FD8", 30, 0], [204, 132, C.teal, -20, 0.3], [56, 150, C.orange, 50, 0.6], [196, 30, S.pink, -40, 0.8]].forEach(([x, y, col, r, ph], k) =>
    c.shape(`confetti ${k + 1}`, [sInk("bit", rc([0, 0], [16, 7], 3), col, 2)], { p: sBob([x, y], 5, ph, [x, y], 0), r: loopKF((u) => r + 30 * Math.sin((u + ph) * TAU), [[0, r, "hold"]], 16), s: sPop(8 + k * 3) }),
  );
  sparkles(c, [[44, 112, 7, 0.2], [200, 168, 6, 0.7]]);
  c.save();
}

// 2023 — a little factory puffing away, bunting and balloons
function buildStoryParty() {
  const c = makeComp("story-party", 240, 240, OP, { loop: IN, still: 80 });
  sceneBg(c, "#D6E4FF", "#B7CCF5", 200);
  // puffs from the chimney: rise, grow and fade, three out of step
  [0, 1 / 3, 2 / 3].forEach((ph, k) => {
    const v = (u) => (u + ph) % 1;
    c.shape(`puff ${k + 1}`, [sInk("puff", el([0, 0], [22, 20]), C.cream, 2.2)], {
      // (they fade out below the bunting)
      p: loopKF((u) => [150 + 14 * v(u), 92 - 30 * v(u)], [[0, [150, 92], "hold"]], 24),
      s: loopKF((u) => [55 + 55 * v(u), 55 + 55 * v(u)], [[0, [0, 0], "hold"]], 24),
      o: loopKF((u) => 100 * Math.sin(Math.PI * v(u)), [[0, 0, "hold"]], 24),
    });
  });
  const fac = c.nul("factory", { a: [120, 200], p: [120, 200], s: sPop(0) });
  c.shape("factory", [art("factory", [
    sInk("chimney", rc([150, 116], [18, 48], 2), C.orange),
    sInk("roof", sh(poly([[58, 142], [58, 116], [86, 142], [86, 116], [114, 142], [114, 116], [142, 142], [142, 116], [170, 142]])), S.blue),
    sInk("hall", rc([114, 171], [112, 58], 4), C.cream),
    sInk("door", rc([114, 186], [22, 28], 4), C.yellow, 2.4),
    sInk("window one", rc([80, 164], [20, 16], 3), C.teal, 2.4),
    sInk("window two", rc([148, 164], [20, 16], 3), C.teal, 2.4),
  ])], {}, { parent: fac });
  // bunting across the top, each flag swaying out of step
  c.shape("string", [art("string", [sh(smooth([[8, 30], [120, 56], [232, 30]], false)), tm(0, kf([0, 0, "hold"], [4, 0, "out"], [16, 100], [OP, 100])), st(C.navy, 2)])]);
  const cols = [S.pink, C.yellow, C.teal, C.orange, S.blue, S.pink, C.yellow];
  cols.forEach((col, k) => {
    const t = (k + 1) / (cols.length + 1);
    const x = 8 + 224 * t, y = 30 + 26 * (1 - (2 * t - 1) ** 2);
    c.shape(`flag ${k + 1}`, [sInk("flag", sh(poly([[-9, 0], [9, 0], [0, 19]])), col, 2)], { p: [x, y], s: sPop(6 + k * 2), r: sSway(9, k / cols.length) });
  });
  // balloons
  [[42, 104, S.pink, 0], [200, 98, C.yellow, 0.5]].forEach(([x, y, col, ph], k) =>
    c.shape(`balloon ${k + 1}`, [art("balloon", [sLine("tie", sh(smooth([[0, 20], [4, 34], [-3, 48], [2, 66]], false)), C.navy, 2), sInk("knot", sh(poly([[-4, 24], [4, 24], [0, 18]])), col, 2), sInk("balloon", el([0, 0], [32, 40]), col), sLine("shine", sh(smooth([[-9, -6], [-6, -13], [0, -15]], false)), C.cream, 3, 85)])], { p: sBob([x, y], 5, ph, [x, y + 40], 8), r: sSway(5, ph) }),
  );
  c.save();
}

// today — two generations with cones, dreaming up the next flavour
function buildStorySmiles() {
  const c = makeComp("story-smiles", 240, 240, OP, { loop: IN, still: 80 });
  sceneBg(c, "#FFDCC8", "#FFC2A1", 192);
  const cone = (scoop) => [sInk("cone", sh(poly([[-10, -2], [10, -2], [0, 24]])), S.waffle, 2.4), sInk("scoop", el([0, -10], [24, 22]), scoop, 2.4)];
  const chef = person(c, "chef", { x: 82, y: 152, skin: SKIN.light, hair: "short", hairColour: S.hairBrown, shirt: S.blue, hat: true, delay: 4, ph: 0.1, arms: [{ from: [20, 14], to: [34, -8], wave: 5 }] });
  c.shape("chef cone", [art("cone", cone("#FF94BD"))], { p: [36, -20] }, { parent: chef.arms[0] });
  const kid = person(c, "kid", { x: 164, y: 168, scale: 78, skin: SKIN.brown, hair: "curly", hairColour: S.hairDark, shirt: C.yellow, delay: 9, ph: 0.55, arms: [{ from: [-20, 14], to: [-34, -8], wave: 6, ph: 0.3 }] });
  c.shape("kid cone", [art("cone", cone("#A3D9B5"))], { p: [-36, -20] }, { parent: kid.arms[0] });
  // the thought bubble: a new flavour, swirled
  const bubble = c.nul("bubble", { p: sBob([186, 58], 3, 0.15, [186, 58], 0), s: sPop(16) });
  c.shape("cloud", [art("cloud", [...[[-18, 2, 26], [0, -8, 32], [18, 2, 26], [0, 10, 30]].map(([x, y, d]) => el([x, y], [d * 1.25, d])), st(C.navy, SL), fl(C.cream)])], {}, { parent: bubble });
  c.shape("new flavour", [art("new", [sInk("scoop", el([0, 0], [26, 22]), "#C9A7F2", 2.2), sLine("swirl", sh(smooth([[-8, 2], [-2, -6], [6, -2], [2, 5]], false)), S.pink, 2.6), sLine("swirl two", sh(smooth([[-4, 6], [4, 4], [8, -3]], false)), C.yellow, 2.4)])], { p: [0, 0], r: sSway(8) }, { parent: bubble });
  [[160, 102, 7, 20], [170, 88, 10, 18]].forEach(([x, y, d, del], k) => c.shape(`dot ${k + 1}`, [sInk("dot", el([0, 0], [d, d]), C.cream, 2)], { p: [x, y], s: sPop(del) }));
  sparkles(c, [[34, 60, 7, 0.2, C.orange], [120, 40, 5, 0.65, C.orange]]);
  c.save();
}

mkdirSync(OUT, { recursive: true });
buildDoodles();
buildIngredients();
buildSprout();
buildDrop();
buildGears();
buildMixer();
buildBox();
buildSeal();
buildStoryChurn();
buildStoryRecipe();
buildStoryBox();
buildStoryParty();
buildStorySmiles();
