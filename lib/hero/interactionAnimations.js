// ============================================================================
// The hero scene's responses to the visitor (after the story has played):
//   scoopHover    the scoop wobbles; both characters light up
//   scoopPop      a tap: it hops, and the stars burst again
//   wave          tap a character: they wave hello (and grin)
//   strokesDrift  the edge ribbons drift against the pointer, each side
//                 differently (pointer devices only)
// Gaze following the pointer lives in heroScene.js (it is per frame).
// Every function returns its timeline so the caller can kill it.
// ============================================================================
import { gsap } from "@/lib/gsap";
import { setFace } from "@/lib/hero/characterAnimations";

export function scoopHover({ rig, svg }) {
  const P = (n) => rig.pose[n];
  const tl = gsap.timeline();
  tl.to(P("tub.scoop"), { sx: 1.1, sy: 0.9, y: 6, duration: 0.14, ease: "power2.out" })
    .to(P("tub.scoop"), { sx: 0.94, sy: 1.08, y: -10, r: 5, duration: 0.18, ease: "power2.out" })
    .to(P("tub.scoop"), { sx: 1, sy: 1, y: 0, r: 0, duration: 0.9, ease: "elastic.out(1, 0.35)" });
  setFace(svg, rig, "tomi", "grin");
  setFace(svg, rig, "bea", "grin");
  tl.to(P("tomi.brows"), { y: -5, duration: 0.2, yoyo: true, repeat: 1, repeatDelay: 0.5 }, 0);
  return tl;
}

export function scoopPop({ rig, fx }) {
  const P = (n) => rig.pose[n];
  const tl = gsap.timeline();
  tl.to(P("tub.scoop"), { sx: 1.14, sy: 0.86, y: 10, duration: 0.12, ease: "power2.in" })
    .to(P("tub.scoop"), { sx: 0.9, sy: 1.14, y: -46, r: -8, duration: 0.3, ease: "power2.out" })
    .to(P("tub.scoop"), { y: 0, r: 0, sx: 1, sy: 1, duration: 0.85, ease: "bounce.out" })
    .fromTo(fx.stars, { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.5, ease: "back.out(3)", stagger: 0.05 }, 0.15);
  return tl;
}

// a wave hello: the near arm leaves whatever it holds, waves, goes back
export function wave({ rig, svg }, id) {
  const P = (n) => rig.pose[n];
  const k = rig.ikFor(`${id}.armN`);
  const held = k.w;
  const tl = gsap.timeline();
  setFace(svg, rig, id, "grin");
  tl.to(k, { w: 0, duration: 0.2, ease: "power2.in" })
    // up and out in front of the face (never across it)
    .to(P(`${id}.armN`), { r: -128, duration: 0.3, ease: "back.out(2)" }, 0.05)
    .to(P(`${id}.elbowN`), { r: -38, duration: 0.3, ease: "back.out(2)" }, 0.05)
    .to(P(`${id}.head`), { r: -6, duration: 0.3 }, 0.05)
    .to(P(`${id}.elbowN`), { keyframes: { r: [-38, -8, -50, -10, -38], easeEach: "sine.inOut" }, duration: 0.9 }, 0.32)
    .to(P(`${id}.handN`), { keyframes: { r: [0, 18, -14, 16, 0], easeEach: "sine.inOut" }, duration: 0.9 }, 0.32)
    .to([P(`${id}.armN`), P(`${id}.elbowN`), P(`${id}.head`)], { r: 0, duration: 0.45, ease: "power2.inOut" }, 1.25)
    .to(k, { w: held, duration: 0.4, ease: "power2.inOut" }, 1.35);
  return tl;
}

// edge ribbons drifting against the pointer: the left one rolls and leans,
// the right one slides more slowly and swells a little
export function strokesDrift(left, right) {
  const L = { x: gsap.quickTo(left, "x", { duration: 1.2, ease: "power3.out" }), y: gsap.quickTo(left, "y", { duration: 1.2, ease: "power3.out" }), r: gsap.quickTo(left, "rotation", { duration: 1.6, ease: "power3.out" }) };
  const R = { x: gsap.quickTo(right, "x", { duration: 2, ease: "power2.out" }), y: gsap.quickTo(right, "y", { duration: 2, ease: "power2.out" }), s: gsap.quickTo(right, "scale", { duration: 2.2, ease: "power2.out" }) };
  gsap.set([left, right], { transformOrigin: "50% 50%" });
  return (nx, ny) => {
    // nx, ny: the pointer in the viewport, -0.5 … 0.5
    L.x(-nx * 34);
    L.y(-ny * 26);
    L.r(nx * 5);
    R.x(-nx * 18);
    R.y(ny * 30);
    R.s(1 + Math.abs(nx) * 0.05);
  };
}
