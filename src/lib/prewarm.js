"use client";

// Pre-draw heavy blocks before the visitor reaches them.
//
// The first time the GPU draws some content (the 3D product boxes in
// particular) it compiles shaders and rasterises fresh layers, which can
// stall a frame for 100ms+ — felt as the scroll "catching". Here, once the
// page is idle after the loader, each [data-prewarm] element is shifted into
// the viewport (a transform: layout and ScrollTrigger are untouched) at a
// near-invisible opacity for a few frames, so that first draw happens off
// the visitor's path. Then everything is put back exactly as it was.
const frames = (n) => new Promise((r) => { const step = () => (--n <= 0 ? r() : requestAnimationFrame(step)); requestAnimationFrame(step); });

export async function prewarm(root = document) {
  const els = [...root.querySelectorAll("[data-prewarm]")];
  for (const el of els) {
    if (!el.isConnected) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom > 0 && r.top < innerHeight) continue; // already on screen
    const prev = { transform: el.style.transform, opacity: el.style.opacity, pointerEvents: el.style.pointerEvents, visibility: el.style.visibility };
    el.style.transform = `translate3d(0, ${Math.round(-r.top)}px, 0)`;
    el.style.opacity = "0.01"; // low enough to go unseen, high enough to be drawn
    el.style.pointerEvents = "none";
    await frames(3);
    Object.assign(el.style, prev);
    await frames(2);
  }
}

// run once, when the browser has a quiet moment
export function prewarmWhenIdle(delay = 600) {
  let cancelled = false;
  const go = () => !cancelled && prewarm();
  const t = setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 2000 }) : go()), delay);
  return () => {
    cancelled = true;
    clearTimeout(t);
  };
}
