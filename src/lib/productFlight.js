"use client";

// ============================================================================
// Product flight — shared state between the product slider, the flying box
// (components/product/ProductFlight.js), the single-product page
// (components/product/ProductExperience.js) and the TransitionProvider.
// Plain module state (no React), so animation code reads it directly.
//
//   origin     where the visitor came from: { path, scrollY, key, index, pos, slug }
//   incoming   the slug flying in: its page keeps its own box hidden until
//              the flying box lands on it
//   lastBox    the product page box's last state, kept when the page unmounts
//              (browser back flies the box from there)
//   restore    { key, slug }: a slider opens on this flavour when it mounts
//   returning  the origin, while the visitor is on the way back to it (back
//              button or browser back): what was already revealed there
//              shows at once instead of revealing again (seenBefore)
//   carousels  key → the slider's flight API (ProductCarousel.js)
//   page       the product page's flight API (ProductExperience.js)
//   overlay    the flying box layer's API (ProductFlight.js)
//
// A box's on-screen state is described the same way everywhere ("visual
// state"): centre { cx, cy } in viewport px, its drawn size in px (slot size
// × scale), rotation r (deg), its float offset fy (px, along its own axis)
// and fr (deg), and the pack's turn, angle (deg).
// ============================================================================
import { gsap } from "@/lib/gsap";

export const flight = {
  busy: false,
  origin: null,
  incoming: null,
  lastBox: null,
  restore: null,
  returning: null,
  carousels: new Map(),
  page: null,
  overlay: null,
};

export const productHref = (slug) => `/products/${slug}`;

// Coming back to the page a flight left from, that page is rebuilt from
// scratch: anything that was on or above the screen there had already been
// revealed, so it should simply be there (text reveals and pop-ins skip their
// entrance). Below the old screen, entrances play as usual.
export function seenBefore(el) {
  const o = flight.returning;
  if (!o || !el || window.location.pathname !== o.path) return false;
  return el.getBoundingClientRect().top + window.scrollY < o.scrollY + window.innerHeight;
}

// a browser back/forward is under way (the product page uses it to tell a
// return to the origin from any other way of leaving)
let popAt = -1e9;
if (typeof window !== "undefined") window.addEventListener("popstate", () => (popAt = performance.now()));
export const justPopped = () => performance.now() - popAt < 1500;

// The visual state of a box: `mover` carries the GSAP transform (x, y,
// xPercent, yPercent, rotation, scale) inside an untransformed parent;
// `float` (optional) is its float inside the mover.
export function readBox(mover, { float, angle = 0, fy, fr } = {}) {
  const parent = mover.offsetParent || mover.parentElement;
  const pr = parent.getBoundingClientRect();
  const w = mover.offsetWidth;
  const h = mover.offsetHeight;
  const g = gsap.getProperty(mover);
  const s = Number(g("scaleX")) || 1;
  const floatY = fy ?? (float ? Number(gsap.getProperty(float, "y")) || 0 : 0);
  const floatR = fr ?? (float ? Number(gsap.getProperty(float, "rotation")) || 0 : 0);
  return {
    cx: pr.left + mover.offsetLeft + w / 2 + Number(g("x")) + (Number(g("xPercent")) / 100) * w,
    cy: pr.top + mover.offsetTop + h / 2 + Number(g("y")) + (Number(g("yPercent")) / 100) * h,
    size: w * s,
    r: Number(g("rotation")) || 0,
    fy: floatY * s,
    fr: floatR,
    angle,
  };
}

export const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

// resolves with fn()'s first truthy value, checked every frame (or null)
export function waitFor(fn, timeout = 4000) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const tick = () => {
      const v = fn();
      if (v) resolve(v);
      else if (performance.now() - t0 > timeout) resolve(null);
      else requestAnimationFrame(tick);
    };
    tick();
  });
}
