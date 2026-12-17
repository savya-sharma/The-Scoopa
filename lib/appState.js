"use client";

// A tiny shared state for the experience, outside React so animation code
// can read it without re-rendering anything.
//   ready:    the initial loader has finished and revealed the page (true
//             forever after, so later route changes never replay the loader)
//   lenis:    the smooth-scroll instance (components/core/SmoothScroll.js)
//   navigate: the transition-aware navigator (components/core/TransitionProvider.js)
//   quiet:    the curtain-less navigator for the product flight (below)

const state = { ready: false, lenis: null, navigate: null };
const readyListeners = new Set();

export const isAppReady = () => state.ready;

// Calls fn once the loader has revealed the page (immediately if it already
// has). Returns an unsubscribe function.
export function onAppReady(fn) {
  if (state.ready) {
    fn();
    return () => {};
  }
  readyListeners.add(fn);
  return () => readyListeners.delete(fn);
}

export function markAppReady() {
  if (state.ready) return;
  state.ready = true;
  document.documentElement.classList.remove("is-loading");
  document.documentElement.classList.add("is-ready");
  readyListeners.forEach((fn) => fn());
  readyListeners.clear();
}

export const setLenis = (lenis) => (state.lenis = lenis);
export const getLenis = () => state.lenis;

// Jump to a scroll position (or element) at once. Lenis keeps its own cached
// page height, which lags behind a page that has only just mounted (its
// ResizeObserver hasn't run yet), and it clamps to that: measure first, or a
// restored position on a fresh page lands short.
export function scrollNow(target) {
  const lenis = state.lenis;
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(target, { immediate: true, force: true });
  } else if (typeof target === "number") window.scrollTo(0, target);
  else target?.scrollIntoView?.();
}
export const setNavigator = (fn) => (state.navigate = fn);
export const getNavigator = () => state.navigate;

// navigation without the curtain (the product flight covers the change
// itself): quiet(href, { scrollY }) → resolves once the new route has
// rendered and the page sits at scrollY. prefetch(href) warms a route.
let quietNav = null;
export const setQuietNavigator = (api) => (quietNav = api);
export const getQuietNavigator = () => quietNav;
