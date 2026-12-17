"use client";

// ============================================================================
// RadialBurst — a two-tone sunburst of gently curving rays (a "radial burst"
// background), drawn as one inline SVG.
//
// The rays are wedges whose edges bend as they leave the centre (each point's
// angle is pushed by `twist` × its distance), so the burst reads as a slow
// swirl rather than a ruler-straight star. Colours come from CSS:
//   --burst-a  the ground (every other ray)     --burst-b  the rays drawn over it
// Size and placement are up to the parent's CSS (.radial-burst): the SVG
// covers its box, centred, so put the box's centre where the burst should be.
//
// Every burst on the page turns on one shared clock (--burst-phase, a
// negative animation delay taken from the wall clock), so two bursts — the
// product flight's and the product page's — line up exactly when one fades
// into the other.
// ============================================================================
import { useLayoutEffect, useRef } from "react";

/** One turn of the slow spin, in ms (keep in step with the CSS animation). */
export const BURST_TURN_MS = 90000;

const R = 150; // ray length in viewBox units (the viewBox is ±100, so they reach every corner)
const STEPS = 18; // points along each curved edge

function edge(angle, twist, reverse = false) {
  const pts = [];
  for (let s = 0; s <= STEPS; s++) {
    const r = (s / STEPS) * R;
    const a = angle + twist * (r / R);
    pts.push(`${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`);
  }
  if (reverse) pts.reverse();
  return pts;
}

function burstPath(rays, twist) {
  const step = (Math.PI * 2) / rays;
  let d = "";
  for (let i = 0; i < rays; i += 2) {
    const a0 = i * step - Math.PI / 2;
    const a1 = a0 + step;
    const out = edge(a0, twist);
    const back = edge(a1, twist, true);
    // out along one edge, round the rim, back down the other
    d += `M${out.join("L")}A${R} ${R} 0 0 1 ${back[0]}L${back.slice(1).join("L")}Z`;
  }
  return d;
}

export default function RadialBurst({ rays = 20, twist = 0.55, className = "" }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    ref.current?.style.setProperty("--burst-phase", `-${Date.now() % BURST_TURN_MS}ms`);
  }, []);
  return (
    <div ref={ref} className={`radial-burst ${className}`.trim()} aria-hidden="true">
      <svg className="radial-burst__svg" viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice" focusable="false">
        <rect x="-100" y="-100" width="200" height="200" fill="var(--burst-a)" />
        <path d={burstPath(rays, twist)} fill="var(--burst-b)" />
      </svg>
    </div>
  );
}
