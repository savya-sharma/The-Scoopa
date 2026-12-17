// ============================================================================
// What the hero's characters do on their own, layered onto whatever the
// story timeline (heroTimeline.js) is doing. Each function adds to the rig's
// per-frame `extra` layer (lib/hero/rig.js), so they stack:
//   walk       a procedural walk cycle, phase-locked to the distance walked
//   idle       breathing, a slow sway, small head drifts
//   gaze       pupils and a little head tilt towards a point
//   secondary  hair, ponytail, scarf and bag trailing behind movement (springs)
//   blinker    blinks at varied intervals, sometimes twice
//   setFace    mouth shapes and eyebrows for an expression
// ============================================================================
import { gsap } from "@/lib/gsap";

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// gaits: thigh swing, knee bend, arm swing (deg), bounce (units), lean (deg)
export const GAITS = {
  // carrying something heavy: short steps, knees soft, leaning back
  carry: { thigh: 15, knee: 26, arm: 0, bob: 5, lean: 0, stride: 200 },
  // a light, bouncy walk
  skip: { thigh: 24, knee: 40, arm: 22, bob: 7, lean: 4, stride: 250 },
};

// phase: 0 → 1 is one full cycle (two steps); amt fades the cycle in and out
export function walk(E, id, phase, amt, g) {
  if (amt <= 0) return;
  const s = Math.sin(phase * TAU);
  const c = Math.cos(phase * TAU);
  const thighN = -g.thigh * s * amt;
  const thighF = g.thigh * s * amt;
  const kneeN = g.knee * Math.max(0, c) * amt;
  const kneeF = g.knee * Math.max(0, -c) * amt;
  E(`${id}.legN`).r += thighN;
  E(`${id}.legF`).r += thighF;
  E(`${id}.kneeN`).r += kneeN;
  E(`${id}.kneeF`).r += kneeF;
  // feet stay roughly level, toes lifting a little on the swing
  E(`${id}.footN`).r += -(thighN + kneeN) - 8 * Math.max(0, c) * amt;
  E(`${id}.footF`).r += -(thighF + kneeF) - 8 * Math.max(0, -c) * amt;
  // down on each contact, up as the legs pass
  E(`${id}.hip`).y += g.bob * (Math.abs(s) - 0.5) * amt;
  E(`${id}.torso`).r += (g.lean + Math.sin(phase * TAU * 2) * 1.2) * amt;
  E(`${id}.head`).r += -Math.sin(phase * TAU * 2 + 0.6) * 2 * amt;
  E(`${id}.armN`).r += g.arm * s * amt;
  E(`${id}.armF`).r += -g.arm * s * amt;
  E(`${id}.elbowN`).r += -Math.abs(s) * g.arm * 0.4 * amt;
  E(`${id}.elbowF`).r += -Math.abs(s) * g.arm * 0.4 * amt;
}

// breathing and gentle life; seed keeps two characters out of step
export function idle(E, id, t, w, seed = 0) {
  if (w <= 0) return;
  const b = Math.sin(t * 2.1 + seed);
  E(`${id}.torso`).sy *= 1 + 0.014 * b * w;
  E(`${id}.torso`).r += Math.sin(t * 0.55 + seed) * 1.4 * w;
  E(`${id}.hip`).y += b * 0.7 * w;
  E(`${id}.head`).r += (Math.sin(t * 0.8 + seed * 2) * 1.6 + Math.sin(t * 0.31 + seed) * 2) * w;
  E(`${id}.armF`).r += Math.sin(t * 1.3 + seed) * 1.5 * w;
  E(`${id}.elbowF`).r += Math.sin(t * 1.3 + seed + 0.5) * 2 * w;
}

// look at a point of the scene: the pupils move within the eyes and the head
// tilts a little (it can only nod in 2D: up and down)
export function gaze(rig, E, id, px, py, w) {
  if (w <= 0) return;
  const [ex, ey] = rig.toLocal(`${id}.eyes`, px, py);
  const d = Math.hypot(ex, ey) || 1;
  const near = clamp(d / 60, 0, 1);
  E(`${id}.pupils`).x += clamp((ex / d) * 3 * near, -2.8, 2.8) * w;
  E(`${id}.pupils`).y += clamp((ey / d) * 2.4 * near, -2, 2.3) * w;
  const [tx, ty] = rig.toLocal(`${id}.torso`, px, py);
  const head = rig.joint(`${id}.head`).rest;
  const ang = (Math.atan2(ty - (head.y - 38), Math.abs(tx - head.x) + 40) * 180) / Math.PI;
  E(`${id}.head`).r += clamp(ang * 0.32, -13, 9) * w;
}

// hair, scarf, bag: damped springs that trail behind their parent's motion
// and swing gently on their own. Returns step(dt, t, E, on).
export function secondary(rig, specs) {
  const st = specs.map((s) => ({ ...s, r: 0, v: 0, px: null, py: 0, pa: 0 }));
  return (dt, t, E, on = 1) => {
    if (dt <= 0) return;
    for (const s of st) {
      const parent = rig.joint(s.name).parent;
      const m = parent.world;
      const x = m[4];
      const y = m[5];
      const a = Math.atan2(m[1], m[0]);
      const flip = m[0] * m[3] - m[1] * m[2] < 0 ? -1 : 1;
      if (s.px == null) {
        s.px = x;
        s.py = y;
        s.pa = a;
      }
      const vx = (x - s.px) / dt;
      const vy = (y - s.py) / dt;
      let va = (a - s.pa) / dt;
      if (Math.abs(va) > 50) va = 0;
      s.px = x;
      s.py = y;
      s.pa = a;
      // moving forward swings it back; bobbing up and down lifts it
      const target =
        clamp(vx * flip * s.gain - Math.abs(vy) * s.gain * 0.25 - (va * 180 * s.spin) / Math.PI, -s.max, s.max) +
        Math.sin(t * s.freq + s.phase) * s.sway * on;
      const acc = s.k * (target - s.r) - s.c * s.v;
      s.v += acc * dt;
      s.r += s.v * dt;
      E(s.name).r += s.r;
    }
  };
}

// blinks at varied intervals (sometimes a double blink). face.blink is the
// eyes' vertical scale. Returns stop().
export function blinker(face, { min = 1.8, max = 5.2 } = {}) {
  let call = null;
  let tl = null;
  const next = () => {
    call = gsap.delayedCall(gsap.utils.random(min, max), () => {
      const twice = Math.random() < 0.22;
      tl = gsap.timeline({ onComplete: next });
      tl.to(face, { blink: 0.08, duration: 0.06, ease: "power2.in" }).to(face, { blink: 1, duration: 0.11, ease: "power2.out" });
      if (twice) tl.to(face, { blink: 0.08, duration: 0.06, ease: "power2.in" }, "+=0.08").to(face, { blink: 1, duration: 0.12, ease: "power2.out" });
    });
  };
  next();
  return () => {
    call?.kill();
    tl?.kill();
    face.blink = 1;
  };
}

// expressions: the mouth shape plus the eyebrows (lift, and a tilt that
// knits them for effort)
export const FACES = {
  smile: { mouth: "smile", brows: 0, tilt: 0 },
  grin: { mouth: "grin", brows: -2.5, tilt: 0 },
  o: { mouth: "o", brows: -6, tilt: 0 },
  strain: { mouth: "strain", brows: 1.5, tilt: 7 },
};

// adds the change to a timeline at `at` (or applies it now without one)
export function setFace(svg, rig, id, name, { tl, at = 0, duration = 0.16 } = {}) {
  const f = FACES[name];
  const mouths = svg.querySelectorAll(`[data-j="${id}.mouth"] [data-mouth]`);
  const show = [...mouths].filter((m) => m.dataset.mouth === f.mouth);
  const hide = [...mouths].filter((m) => m.dataset.mouth !== f.mouth);
  const brows = rig.pose[`${id}.brows`];
  if (!tl) {
    gsap.to(hide, { opacity: 0, duration, overwrite: "auto" });
    gsap.to(show, { opacity: 1, duration, overwrite: "auto" });
    gsap.to(brows, { y: f.brows, r: f.tilt, duration: duration * 1.6, ease: "back.out(3)", overwrite: "auto" });
    return;
  }
  tl.to(hide, { opacity: 0, duration }, at).to(show, { opacity: 1, duration }, at).to(brows, { y: f.brows, r: f.tilt, duration: duration * 1.6, ease: "back.out(3)" }, at);
}
