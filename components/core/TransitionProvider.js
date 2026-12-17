"use client";

// ============================================================================
// TransitionProvider — every navigation goes through one transition layer
// (TransitionLayer.js):
//   1. the layer rises and covers the screen
//   2. the destination is prepared (route pushed, or scroll jumped)
//   3. the layer lifts away to reveal it
//
// Handles: links to another route, links to a section (/#flavours) on the same
// page or from another route, and browser back/forward (covered before the
// new page paints, then revealed). Navigation requests during a transition
// are ignored, so animations never double up. Reduced motion: no curtain.
//
// The product flight (components/product/ProductFlight.js) changes route
// without the curtain (quiet navigation: it covers the change itself), and
// takes over browser back from a product page to the slider it came from.
//
// Use <TransitionLink href="…"> (components/core/TransitionLink.js) or
// useNavigate()(href) to navigate.
// ============================================================================
import { createContext, useCallback, useContext, useLayoutEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ScrollTrigger } from "@/lib/gsap";
import { isAppReady, scrollNow, setNavigator, setQuietNavigator } from "@/lib/appState";
import { flight } from "@/lib/productFlight";
import { handlePopReturn } from "@/components/product/ProductFlight";
import { prefersReducedMotion } from "@/lib/motion";
import TransitionLayer from "@/components/core/TransitionLayer";

const NavigateContext = createContext(() => {});
export const useNavigate = () => useContext(NavigateContext);

// the curtain is shared with the loader (it reveals the site after loading)
let curtainInstance = null;
export const getCurtain = () => curtainInstance;

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Jump (no smoothing) to a #hash target, or the top. Moves focus there too,
// so keyboard and screen-reader users land where they asked to go.
export function jumpTo(hash, { focus = true } = {}) {
  const target = hash && hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
  if (target) {
    scrollNow(target);
    if (focus) {
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    }
  } else {
    scrollNow(0);
  }
}

export default function TransitionProvider({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const curtain = useRef(null);
  const busy = useRef(false);
  const pendingRoute = useRef(null); // { hash } when we pushed the route ourselves
  const firstPath = useRef(true);
  const safety = useRef(null);

  const finish = useCallback(async (hash) => {
    await nextFrame();
    ScrollTrigger.refresh();
    jumpTo(hash);
    await wait(60);
    await curtain.current?.reveal();
    clearTimeout(safety.current);
    busy.current = false;
  }, []);

  const navigate = useCallback(
    async (href) => {
      if (busy.current || flight.busy) return;
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) {
        window.location.href = url.href;
        return;
      }
      const samePage = url.pathname === window.location.pathname;
      const reduce = prefersReducedMotion() || !isAppReady();

      if (samePage) {
        if (reduce) {
          jumpTo(url.hash);
        } else {
          busy.current = true;
          await curtain.current.cover();
          jumpTo(url.hash);
          await wait(80);
          await curtain.current.reveal();
          busy.current = false;
        }
        if (url.hash !== window.location.hash) window.history.pushState(window.history.state, "", url.hash || url.pathname);
        return;
      }

      if (reduce) {
        pendingRoute.current = { hash: url.hash, instant: true };
        router.push(url.pathname + url.search + url.hash, { scroll: false });
        return;
      }
      busy.current = true;
      await curtain.current.cover();
      pendingRoute.current = { hash: url.hash };
      router.push(url.pathname + url.search + url.hash, { scroll: false });
      // never leave the curtain down if the route somehow doesn't change
      clearTimeout(safety.current);
      safety.current = setTimeout(() => {
        if (busy.current) {
          pendingRoute.current = null;
          finish(url.hash);
        }
      }, 6000);
    },
    [router, finish],
  );

  useLayoutEffect(() => {
    setNavigator(navigate);
  }, [navigate]);

  // quiet navigation: no curtain; resolves once the new route has rendered
  // and the page sits at scrollY
  useLayoutEffect(() => {
    setQuietNavigator({
      go: (href, { scrollY = 0 } = {}) =>
        new Promise((resolve) => {
          const url = new URL(href, window.location.href);
          if (url.pathname === window.location.pathname) {
            resolve();
            return;
          }
          pendingRoute.current = { quiet: true, scrollY, resolve };
          router.push(url.pathname + url.search, { scroll: false });
          // never hang if the route somehow doesn't change
          setTimeout(() => {
            if (pendingRoute.current?.resolve === resolve) {
              pendingRoute.current = null;
              resolve();
            }
          }, 10000);
        }),
      prefetch: (href) => router.prefetch(href),
    });
  }, [router]);

  // the route changed: finish our own transition, or cover a back/forward
  // navigation before the new page paints (layout effect), then reveal it
  useLayoutEffect(() => {
    if (firstPath.current) {
      firstPath.current = false;
      return;
    }
    const pending = pendingRoute.current;
    pendingRoute.current = null;
    if (pending) {
      if (pending.quiet) {
        // measure the new page, then put it at the requested scroll position
        const place = () => {
          scrollNow(pending.scrollY);
          ScrollTrigger.update();
        };
        place();
        requestAnimationFrame(() => {
          ScrollTrigger.refresh();
          place();
          requestAnimationFrame(pending.resolve);
        });
        return;
      }
      if (pending.instant) {
        requestAnimationFrame(() => {
          ScrollTrigger.refresh();
          jumpTo(pending.hash);
        });
      } else finish(pending.hash);
      return;
    }
    if (!isAppReady()) return;
    // browser back from a product page: the box flies back into its slider
    if (handlePopReturn(pathname)) return;
    if (prefersReducedMotion()) {
      requestAnimationFrame(() => jumpTo(window.location.hash, { focus: false }));
      return;
    }
    busy.current = true;
    curtain.current?.setCovered();
    finish(window.location.hash);
  }, [pathname, finish]);

  return (
    <NavigateContext.Provider value={navigate}>
      {children}
      <TransitionLayer
        ref={(inst) => {
          curtain.current = inst;
          curtainInstance = inst;
        }}
      />
    </NavigateContext.Provider>
  );
}
