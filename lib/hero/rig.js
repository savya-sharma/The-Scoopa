// ============================================================================
// A tiny 2D skeleton engine for the hero's SVG characters.
//
// Each joint of components/hero/rigs.js is a <g data-j="name"> in the SVG.
// Every frame the engine adds three layers to the rest pose:
//   pose[name]   offsets GSAP tweens (timelines, reactions): {x, y, r, sx, sy}
//   extra[name]  offsets the procedural layers add this frame (walk cycle,
//                breathing, gaze, secondary motion); cleared every frame
//   ik[upper]    a two-bone reach: the limb's wrist goes to a point (in the
//                scene, or in another joint's space so it follows it), blended
//                in by w; it can also aim the hand
// then writes each <g>'s transform attribute, only when it changed.
// Transforms only: no path data is ever rewritten.
// ============================================================================

const DEG = Math.PI / 180;
const ID = [1, 0, 0, 1, 0, 0];

// 2D affine matrices [a, b, c, d, e, f], like SVG's matrix()
export const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
export const inv = (m) => {
  const det = m[0] * m[3] - m[1] * m[2] || 1e-9;
  return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det, (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det];
};
export const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
// a direction (no translation)
const applyDir = (m, x, y) => [m[0] * x + m[2] * y, m[1] * x + m[3] * y];
const trs = (x, y, r, sx, sy) => {
  const c = Math.cos(r * DEG);
  const s = Math.sin(r * DEG);
  return [c * sx, s * sx, -s * sy, c * sy, x, y];
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const lerpAngle = (a, b, t) => a + ((((b - a) % 360) + 540) % 360 - 180) * t;
const fmt = (v) => Math.round(v * 100) / 100;

// the angle (deg) a bone needs to point along (dx, dy), 0 = straight down
const boneAngle = (dx, dy) => Math.atan2(-dx, dy) / DEG;

export function createRig(svg, skeletons) {
  const joints = new Map();
  const order = [];
  for (const sk of skeletons) {
    for (const [n, def] of Object.entries(sk.joints)) {
      const name = `${sk.id}.${n}`;
      const parentName = def.p ? (def.p.includes(".") ? def.p : `${sk.id}.${def.p}`) : null;
      const j = {
        name,
        parentName,
        parent: null,
        child: null,
        rest: { x: def.x || 0, y: def.y || 0, r: def.r || 0, sx: def.sx ?? 1, sy: def.sy ?? 1 },
        len: def.len || 0,
        els: [...svg.querySelectorAll(`[data-j="${name}"]`)],
        world: ID,
        last: "",
        // IK results handed down to the forearm and the hand this frame
        ikR: 0,
        ikW: 0,
        ikHand: null,
      };
      joints.set(name, j);
      order.push(j);
    }
  }
  for (const j of order) j.parent = j.parentName ? joints.get(j.parentName) : null;
  // a limb's next bone: its child with a length, or its hand / foot
  for (const j of order) j.child = order.find((c) => c.parent === j && (c.len || /(hand|foot)[NF]$/.test(c.name))) || null;

  const pose = {};
  const extra = {};
  for (const j of order) {
    pose[j.name] = { x: 0, y: 0, r: 0, sx: 1, sy: 1 };
    extra[j.name] = { x: 0, y: 0, r: 0, sx: 1, sy: 1 };
  }
  const ik = {};
  const ikFor = (name) => (ik[name] ||= { w: 0, x: 0, y: 0, space: null, bend: 1, hand: null });

  const clearExtra = () => {
    for (const name in extra) {
      const e = extra[name];
      e.x = 0;
      e.y = 0;
      e.r = 0;
      e.sx = 1;
      e.sy = 1;
    }
  };

  // world angle (deg) of a matrix's x axis
  const angleOf = (m) => Math.atan2(m[1], m[0]) / DEG;

  function solve(j, k, PW, lx, ly, lr) {
    const lower = j.child;
    const hand = lower?.child;
    if (!lower) return lr;
    const T = k.space ? apply(joints.get(k.space).world, k.x, k.y) : [k.x, k.y];
    const [tx, ty] = apply(inv(PW), T[0], T[1]);
    const vx = tx - lx;
    const vy = ty - ly;
    const L1 = j.len;
    const L2 = lower.len;
    const d = clamp(Math.hypot(vx, vy), Math.abs(L1 - L2) + 0.01, (L1 + L2) * 0.999);
    const base = Math.atan2(-vx, vy);
    const a1 = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const a2 = Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    const upper = (base + k.bend * a1) / DEG;
    lower.ikR = (-k.bend * (Math.PI - a2)) / DEG;
    lower.ikW = k.w;
    if (hand) {
      hand.ikW = k.hand == null ? 0 : k.w;
      // the hand's aim is in the scene, or turns with the space it reaches into
      hand.ikHand = k.hand == null ? null : k.hand + (k.space ? angleOf(joints.get(k.space).world) : 0);
    }
    return lerpAngle(lr, upper, k.w);
  }

  function compute() {
    for (const j of order) {
      const p = pose[j.name];
      const e = extra[j.name];
      const R = j.rest;
      const PW = j.parent ? j.parent.world : ID;
      const lx = R.x + p.x + e.x;
      const ly = R.y + p.y + e.y;
      let lr = R.r + p.r + e.r;
      const sx = R.sx * p.sx * e.sx;
      const sy = R.sy * p.sy * e.sy;

      // reached by the bone above (IK)
      if (j.ikW > 0) {
        if (j.ikHand != null) {
          // aim: a world direction into the parent's space
          const a = j.ikHand * DEG;
          const [dx, dy] = applyDir(inv(PW), -Math.sin(a), Math.cos(a));
          lr = lerpAngle(lr, boneAngle(dx, dy), j.ikW);
        } else if (j.len) lr = lerpAngle(lr, j.ikR, j.ikW);
      }
      j.ikW = 0;
      j.ikHand = null;

      const k = ik[j.name];
      if (k && k.w > 0) lr = solve(j, k, PW, lx, ly, lr);

      j.world = mul(PW, trs(lx, ly, lr, sx, sy));
      let t = `translate(${fmt(lx)} ${fmt(ly)})`;
      if (fmt(lr) !== 0) t += ` rotate(${fmt(lr)})`;
      if (fmt(sx) !== 1 || fmt(sy) !== 1) t += ` scale(${fmt(sx)} ${fmt(sy)})`;
      j.str = t;
    }
  }

  function render() {
    compute();
    for (const j of order) {
      if (j.str === j.last) continue;
      j.last = j.str;
      for (const el of j.els) el.setAttribute("transform", j.str);
    }
  }

  return {
    pose,
    extra,
    ik,
    ikFor,
    clearExtra,
    render,
    compute,
    joint: (name) => joints.get(name),
    world: (name) => joints.get(name).world,
    // a point in a joint's space → the scene, and back
    point: (name, x = 0, y = 0) => apply(joints.get(name).world, x, y),
    toLocal: (name, x, y) => apply(inv(joints.get(name).world), x, y),
    angle: (name) => angleOf(joints.get(name).world),
    mirrored: (name) => {
      const m = joints.get(name).world;
      return m[0] * m[3] - m[1] * m[2] < 0;
    },
  };
}
