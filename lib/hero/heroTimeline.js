// ============================================================================
// "A little scoop of happiness": the hero's story, one GSAP timeline (~5.4s).
//
//   01  Tomi walks in from the left, struggling with the giant tub; Bea
//       skips in from the right
//   02  he sets it down (crooked, with a thud) and wipes his brow; she
//       pushes it straight
//   03  the tub shudders… and a scoop pops out, arcs up and bounces
//   04  both look up: Tomi jumps back, amazed; Bea reaches for it
//   05  they settle; idle life takes over (lib/hero/heroScene.js)
//
// setStart() puts everyone at the beginning; buildIntro() returns the paused
// timeline that plays from there. With reduced motion the timeline is simply
// jumped to its end: the same scene, standing still.
// ============================================================================
import { gsap } from "@/lib/gsap";
import { GAITS, setFace } from "@/lib/hero/characterAnimations";
import { MARKS } from "@/components/hero/rigs";

export const START = { tomi: -640, bea: 1640 };
const TUB_AHEAD = MARKS.tub - MARKS.tomi; // the tub is carried this far in front of Tomi
const LIFT = 30;

// where the hands hold the tub (tub space: origin = middle of its base)
const GRIP = {
  tomiNear: { x: -124, y: -150, hand: -68 },
  tomiFar: { x: -112, y: -146, hand: -60 },
  bea: { x: 122, y: -146, hand: 62 },
};

export function setStart({ rig, state, fx }) {
  const P = (n) => rig.pose[n];
  gsap.set(P("tomi.root"), { x: START.tomi - MARKS.tomi });
  gsap.set(P("bea.root"), { x: START.bea - MARKS.bea });
  gsap.set(P("tomi.torso"), { r: -6 });
  gsap.set(P("tub.scoop"), { y: 280, sx: 0.8, sy: 0.8 });
  Object.assign(rig.ikFor("tomi.armN"), { w: 1, space: "tub.body", bend: 1, ...GRIP.tomiNear });
  Object.assign(rig.ikFor("tomi.armF"), { w: 1, space: "tub.body", bend: 1, ...GRIP.tomiFar });
  Object.assign(rig.ikFor("bea.armN"), { w: 0, space: "tub.body", bend: 1, ...GRIP.bea });
  state.carry = 1;
  state.lift = LIFT;
  state.idle = 0;
  state.walk.tomi = { on: 1, from: START.tomi, to: MARKS.tomi, gait: GAITS.carry };
  state.walk.bea = { on: 1, from: START.bea, to: MARKS.bea, gait: GAITS.skip };
  state.look.tomi = "ahead";
  state.look.bea = "ahead";
  gsap.set(fx.trails, { drawSVG: "0% 0%" });
  gsap.set(fx.drops, { autoAlpha: 0, scale: 0.3, transformOrigin: "50% 50%" });
  gsap.set(fx.stars, { scale: 0, rotation: -90, transformOrigin: "50% 50%" });
  gsap.set(fx.dust, { autoAlpha: 0, scale: 0.2, transformOrigin: "50% 50%" });
}

export function buildIntro({ rig, svg, state, fx }) {
  const P = (n) => rig.pose[n];
  const K = (n) => rig.ikFor(n);
  const face = (id, name, at) => setFace(svg, rig, id, name, { tl, at });
  const tl = gsap.timeline({ paused: true });

  face("tomi", "strain", 0);

  // ---- 01 · the entrance ---------------------------------------------------
  tl.to(P("tomi.root"), { x: 0, duration: 2.15, ease: "power1.out" }, 0)
    // the weight: the tub sways with his steps
    .to(P("tub.body"), { keyframes: { r: [0, -2.5, 2, -2, 1.5, 0], easeEach: "sine.inOut" }, duration: 2 }, 0)
    .to(P("bea.root"), { x: 0, duration: 1.85, ease: "power1.out" }, 0.4)
    .set(state.look, { bea: "tub" }, 1.3);

  // ---- 02 · setting it down, and setting it straight -------------------------
  tl.to(P("tomi.torso"), { r: 11, duration: 0.42, ease: "power2.inOut" }, 2.0)
    .to(state, { lift: 0, duration: 0.38, ease: "power2.in" }, 2.08)
    .to(P("tub.body"), { r: 4.5, duration: 0.38, ease: "power1.in" }, 2.08)
    // the thud
    .to(P("tub.body"), { sx: 1.05, sy: 0.92, duration: 0.07, ease: "power2.out" }, 2.46)
    .to(P("tub.body"), { sx: 1, sy: 1, duration: 0.65, ease: "elastic.out(1, 0.4)" }, 2.53)
    .to(fx.dust, { autoAlpha: 1, scale: 1, x: (i) => (i < 2 ? -18 : 18), y: -6, duration: 0.3, ease: "power2.out", stagger: 0.03 }, 2.46)
    .to(fx.dust, { autoAlpha: 0, scale: 1.4, y: -16, duration: 0.45, ease: "power1.in" }, 2.74)
    .set(state, { carry: 0, walkDone: 1 }, 2.5)
    .set(state.look, { tomi: "tub" }, 2.3)
    // phew
    .to(P("tomi.torso"), { r: -4, duration: 0.5, ease: "back.out(2)" }, 2.55)
    .to(K("tomi.armF"), { w: 0, duration: 0.35, ease: "power2.out" }, 2.55)
    .to(K("tomi.armN"), { w: 0, duration: 0.25, ease: "power2.in" }, 2.62)
    .set(K("tomi.armN"), { space: "tomi.head", x: 40, y: -58, hand: -95 }, 2.87)
    .to(K("tomi.armN"), { w: 1, duration: 0.24, ease: "power2.out" }, 2.88)
    .to(K("tomi.armN"), { x: 14, y: -62, duration: 0.26, ease: "sine.inOut" }, 3.1)
    .to(K("tomi.armN"), { w: 0, duration: 0.32, ease: "power2.inOut" }, 3.36)
    .set(state.look, { tomi: "bea" }, 2.9);
  face("tomi", "smile", 2.65);

  // Bea: a hand on the tub, a push, a nod
  tl.to(K("bea.armN"), { w: 1, duration: 0.34, ease: "power2.out" }, 2.28)
    .to(P("bea.torso"), { r: 9, duration: 0.3, ease: "power2.inOut" }, 2.45)
    .to(P("tub.body"), { r: 0, duration: 0.5, ease: "back.out(2.6)" }, 2.78)
    .to(P("bea.torso"), { r: 0, duration: 0.45, ease: "power2.out" }, 3.05)
    .to(K("bea.armN"), { w: 0, duration: 0.36, ease: "power2.inOut" }, 3.12)
    .to(P("bea.head"), { keyframes: { r: [0, 9, 0], easeEach: "sine.inOut" }, duration: 0.4 }, 3.15)
    .set(state.look, { bea: "tomi" }, 3.0);
  face("bea", "grin", 2.95);

  // ---- 03 · the surprise -----------------------------------------------------
  tl.set(state.look, { tomi: "tub", bea: "tub" }, 3.32)
    .to(P("tub.body"), { keyframes: { r: [0, -2.6, 2.6, -2.2, 2.2, -1.4, 0], easeEach: "sine.inOut" }, duration: 0.42 }, 3.34)
    .to(P("tub.body"), { sx: 1.05, sy: 0.93, duration: 0.16, ease: "power2.in" }, 3.58)
    .to(P("tub.body"), { sx: 0.97, sy: 1.06, duration: 0.1, ease: "power2.out" }, 3.74)
    .to(P("tub.body"), { sx: 1, sy: 1, duration: 0.7, ease: "elastic.out(1, 0.35)" }, 3.84);
  face("tomi", "o", 3.42);
  face("bea", "smile", 3.42);

  // the scoop: stretches as it shoots up on a curve, squashes at the top,
  // bounces and settles
  tl.to(P("tub.scoop"), { y: 0, duration: 0.76, ease: "power3.out" }, 3.74)
    .to(P("tub.scoop"), { keyframes: { x: [0, 44, 16, 0], easeEach: "sine.inOut" }, duration: 0.95 }, 3.74)
    .to(P("tub.scoop"), { keyframes: { r: [0, -12, 8, -3, 0], easeEach: "sine.inOut" }, duration: 1.05 }, 3.74)
    .to(P("tub.scoop"), { sx: 0.86, sy: 1.22, duration: 0.2, ease: "power2.out" }, 3.74)
    .to(P("tub.scoop"), { sx: 1, sy: 1, duration: 0.3, ease: "power2.inOut" }, 3.94)
    .to(P("tub.scoop"), { y: 16, sx: 1.08, sy: 0.92, duration: 0.24, ease: "power2.in" }, 4.5)
    .to(P("tub.scoop"), { y: 0, sx: 1, sy: 1, duration: 0.7, ease: "elastic.out(1, 0.45)" }, 4.74)
    .set(state.look, { tomi: "scoop", bea: "scoop" }, 3.76)
    // motion strokes draw on and off
    .to(fx.trails, { drawSVG: "0% 100%", duration: 0.34, ease: "power2.out", stagger: 0.05 }, 3.8)
    .to(fx.trails, { drawSVG: "100% 100%", duration: 0.4, ease: "power2.in", stagger: 0.05 }, 4.22);
  // droplets fly off in arcs
  fx.drops.forEach((d, i) => {
    const side = i % 2 ? 1 : -1;
    const dx = side * (60 + i * 22);
    tl.set(d, { autoAlpha: 1 }, 3.8)
      .to(d, { x: dx, duration: 0.85, ease: "power1.out" }, 3.8)
      .to(d, { keyframes: { y: [0, -90 - (i % 3) * 30, 40 + i * 6], easeEach: "power2.out" }, duration: 0.85 }, 3.8)
      .to(d, { scale: 1, rotation: side * 40, duration: 0.3 }, 3.8)
      .to(d, { autoAlpha: 0, duration: 0.25 }, 4.45);
  });
  // stars pop
  tl.to(fx.stars, { scale: 1, rotation: 0, duration: 0.55, ease: "back.out(3)", stagger: 0.07 }, 4.12);

  // ---- 04 · reactions ----------------------------------------------------------
  // Tomi: amazed, jumps back, hands up
  tl.to(P("tomi.brows"), { y: -7, duration: 0.2, ease: "back.out(3)" }, 3.98)
    .to(P("tomi.eyes"), { sx: 1.14, sy: 1.14, duration: 0.2, ease: "back.out(3)" }, 3.98)
    .to(P("tomi.torso"), { r: -10, duration: 0.36, ease: "back.out(2)" }, 3.98)
    .to(P("tomi.hip"), { keyframes: { y: [0, -18, 0], easeEach: "power2.out" }, duration: 0.46 }, 3.98)
    .to(P("tomi.root"), { x: -10, duration: 0.46, ease: "power2.out" }, 3.98)
    .to(P("tomi.armN"), { r: -62, duration: 0.34, ease: "back.out(2.4)" }, 3.98)
    .to(P("tomi.elbowN"), { r: -112, duration: 0.34, ease: "back.out(2.4)" }, 3.98)
    .to(P("tomi.handN"), { r: -10, duration: 0.34, ease: "back.out(2.4)" }, 3.98)
    .to(P("tomi.armF"), { r: 118, duration: 0.4, ease: "back.out(2)" }, 4.02)
    .to(P("tomi.elbowF"), { r: 46, duration: 0.4, ease: "back.out(2)" }, 4.02)
    .to([P("tomi.handN"), P("tomi.handF")], { sx: 1.15, sy: 1.15, duration: 0.3 }, 4.0);

  // Bea: on her toes, reaching for it
  tl.set(K("bea.armN"), { space: "", x: 694, y: 296, hand: 132 }, 4.06)
    .to(K("bea.armN"), { w: 1, duration: 0.55, ease: "power3.out" }, 4.08)
    .to(P("bea.torso"), { r: 7, duration: 0.5, ease: "power2.out" }, 4.08)
    .to(P("bea.hip"), { y: -5, duration: 0.4, ease: "power2.out" }, 4.08)
    .to([P("bea.footN"), P("bea.footF")], { r: 12, duration: 0.4, ease: "power2.out" }, 4.08)
    .to(P("bea.armF"), { r: 38, duration: 0.5, ease: "power2.out" }, 4.1)
    .to(P("bea.elbowF"), { r: -30, duration: 0.5, ease: "power2.out" }, 4.1)
    .to(P("bea.brows"), { y: -4, duration: 0.2 }, 4.1);
  face("bea", "grin", 4.1);

  // ---- 05 · settling -------------------------------------------------------------
  tl.to([P("tomi.armN"), P("tomi.elbowN"), P("tomi.handN")], { r: 0, duration: 0.5, ease: "power2.inOut" }, 4.85)
    .to(P("tomi.armF"), { r: 16, duration: 0.6, ease: "power2.inOut" }, 4.9)
    .to(P("tomi.elbowF"), { r: -60, duration: 0.6, ease: "power2.inOut" }, 4.9)
    .to([P("tomi.handN"), P("tomi.handF")], { sx: 1, sy: 1, duration: 0.4 }, 4.9)
    .set(K("tomi.armN"), { space: "tub.body", ...GRIP.tomiNear }, 4.85)
    .to(K("tomi.armN"), { w: 1, duration: 0.55, ease: "power2.inOut" }, 4.9)
    .to(P("tomi.torso"), { r: 5, duration: 0.6, ease: "power2.inOut" }, 4.9)
    .to(P("tomi.root"), { x: 0, duration: 0.6, ease: "power2.inOut" }, 4.9)
    .to(P("tomi.eyes"), { sx: 1, sy: 1, duration: 0.4 }, 5.0)
    .to(P("bea.hip"), { y: 0, duration: 0.5, ease: "power2.inOut" }, 5.0)
    .to([P("bea.footN"), P("bea.footF")], { r: 0, duration: 0.5, ease: "power2.inOut" }, 5.0)
    .to(K("bea.armN"), { w: 0.88, duration: 0.6 }, 5.0)
    .to(state, { idle: 1, duration: 1, ease: "power1.inOut" }, 5.0);
  face("tomi", "grin", 5.0);

  return tl;
}
