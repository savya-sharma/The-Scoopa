"use client";

// ============================================================================
// ProductFlight — the box that travels between the product slider and a
// product's own page, so the clicked box and the page's box read as one
// physical object.
//
// A fixed layer (under the navigation) holds a backdrop — the product
// page's own radial burst, in the flavour's colours — and ONE box,
// drawn exactly like the slider's and the page's (ModelFallback → PackBox,
// same proportions and perspective, so only position, scale, rotation and
// turn need to match at either end).
//
//   enterProduct()     slider → product page
//     the box lifts out of its slot where it is, the other boxes and the
//     slider's graphics fade, the backdrop fills the screen with the burst, the route
//     changes underneath (no curtain), and the box glides onto the page's
//     own box while the flavour name rises behind it. Then the page's box
//     takes over.
//   returnToSlider()   product page → slider (the page's back button)
//   handlePopReturn()  the same for the browser's back button (called by
//                      TransitionProvider)
//     the box leaves the page from wherever scrolling had put it, the
//     origin page comes back at its old scroll position with the slider on
//     the same flavour, and the box glides back into its slot while the
//     other boxes fade back in.
//
// Reduced motion, or no slider to fly from: an ordinary navigation.
// State shared with the slider and the page: lib/productFlight.js
// ============================================================================
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";
import { getLenis, getNavigator, getQuietNavigator, isAppReady, scrollNow } from "@/lib/appState";
import { flight, nextFrame, productHref, waitFor } from "@/lib/productFlight";
import ModelFallback from "@/components/product/ModelFallback";
import RadialBurst from "@/components/ui/RadialBurst";
import { categoryById, productBySlug } from "@/data/products";

const lerp = (a, b, t) => a + (b - a) * t;
const KEYS = ["cx", "cy", "size", "r", "fy", "fr", "angle"];
const mix = (a, b, t) => Object.fromEntries(KEYS.map((k) => [k, lerp(a[k], b[k], t)]));

export default function ProductFlight() {
  const [product, setProduct] = useState(null);
  const layer = useRef(null);
  const backdrop = useRef(null);
  const box = useRef(null);
  const floatEl = useRef(null);
  const probe = useRef(null);
  const angleFn = useRef(null);
  const mounted = useRef([]);
  const current = useRef(null);
  current.current = product;

  // the box has rendered the requested product
  useLayoutEffect(() => {
    if (!product) return;
    mounted.current.forEach((r) => r());
    mounted.current = [];
  }, [product]);

  useEffect(() => {
    let cur = null; // the box's current visual state
    let base = 100; // the box's drawn size at scale 1 (px)
    let tween = null;
    let from = null;
    let to = null;
    const prog = { v: 0 };

    const apply = (st) => {
      cur = st;
      const s = st.size / base;
      gsap.set(box.current, { x: st.cx - base / 2, y: st.cy - base / 2, rotation: st.r, scale: s });
      gsap.set(floatEl.current, { y: s ? st.fy / s : 0, rotation: st.fr });
      angleFn.current?.(st.angle);
    };

    const api = {
      // draw `p` in the box (resolves once rendered)
      mount(p) {
        if (current.current?.slug === p.slug) return Promise.resolve();
        return new Promise((res) => {
          mounted.current.push(res);
          setProduct(p);
        });
      },
      // place the box at a visual state, at `size` drawn size
      start(st) {
        tween?.kill();
        base = Math.max(40, Math.round(st.size));
        box.current.style.width = `${base}px`;
        box.current.style.height = `${base}px`;
        layer.current.classList.add("is-active");
        box.current.style.visibility = "";
        apply(st);
      },
      get: () => cur,
      // glide to a visual state; retarget() changes the destination mid-way
      fly(target, { duration = 1.2, ease = "power3.inOut" } = {}) {
        tween?.kill();
        from = { ...cur };
        to = target;
        prog.v = 0;
        return new Promise((res) => {
          tween = gsap.to(prog, {
            v: 1,
            duration,
            ease,
            onUpdate: () => apply(mix(from, to, prog.v)),
            onComplete: res,
            onInterrupt: res,
          });
        });
      },
      // a new destination, without a jump: rebase the start so that the
      // current eased progress still lands exactly where the box is now
      retarget(target) {
        if (!tween?.isActive()) {
          to = target;
          apply(target);
          return;
        }
        const e = prog.v;
        if (e < 0.98) {
          from = Object.fromEntries(KEYS.map((k) => [k, (cur[k] - e * target[k]) / (1 - e)]));
        }
        to = target;
      },
      backdrop(opacity, duration = 0.5, delay = 0) {
        return new Promise((res) => gsap.to(backdrop.current, { opacity, duration, delay, ease: "power2.inOut", overwrite: true, onComplete: res }));
      },
      backdropNow(opacity) {
        layer.current.classList.add("is-active");
        gsap.set(backdrop.current, { opacity, overwrite: true });
      },
      // where the product page's box sits at the top of the page (a hidden
      // probe laid out with the page's own geometry variables)
      pageSlot() {
        const r = probe.current.getBoundingClientRect();
        return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, size: r.width, r: 0, fy: 0, fr: 0, angle: 0 };
      },
      clear() {
        tween?.kill();
        layer.current.classList.remove("is-active");
        box.current.style.visibility = "hidden";
        gsap.set(backdrop.current, { opacity: 0 });
      },
    };
    flight.overlay = api;
    return () => {
      tween?.kill();
      if (flight.overlay === api) flight.overlay = null;
    };
  }, []);

  return (
    <div
      ref={layer}
      className="flight"
      aria-hidden="true"
      style={product ? { "--accent": product.accent || categoryById(product.category).theme.accent } : undefined}
    >
      <div ref={backdrop} className="flight__backdrop">
        {product && <RadialBurst key={product.slug} className="flight__burst" />}
      </div>
      <div ref={box} className="flight__box" style={{ visibility: "hidden" }}>
        <div ref={floatEl} className="flight__float">
          {product && <ModelFallback product={product} angleRef={angleFn} />}
        </div>
      </div>
      <div ref={probe} className="flight__probe" />
    </div>
  );
}

// ---------------------------------------------------------------- choreography

const canFly = () => flight.overlay && getQuietNavigator() && !flight.busy && !prefersReducedMotion() && isAppReady();

function done() {
  flight.busy = false;
  flight.returning = null;
  getLenis()?.start();
}

// slider → product page
export async function enterProduct({ key, index, product }) {
  // a flight is already under way (double click, a second box tapped mid-flight): ignore it,
  // rather than overwrite where the running flight came from
  if (flight.busy) return;
  const href = productHref(product.slug);
  const car = flight.carousels.get(key);
  const ov = flight.overlay;
  if (!canFly() || !car) {
    flight.restore = { key, slug: product.slug };
    flight.origin = { path: window.location.pathname, scrollY: window.scrollY, key, index, pos: car?.pos() ?? index, slug: product.slug };
    getNavigator()?.(href);
    return;
  }
  flight.busy = true;
  getLenis()?.stop();
  flight.origin = { path: window.location.pathname, scrollY: window.scrollY, key, index, pos: car.pos(), slug: product.slug };
  flight.incoming = product.slug;

  // 1. the box lifts out of the slider, exactly where it is
  await ov.mount(product);
  ov.start(car.read(index));
  car.hideSlide(index);
  car.leave(index);

  // 2. it heads for the page's box while the flavour's burst fills the screen
  //    (quickly, so the page, and its name, can arrive early in the glide)
  const flying = ov.fly(ov.pageSlot(), { duration: 1.05, ease: "power3.inOut" });
  await ov.backdrop(1, 0.3, 0.08);

  // 3. the route changes underneath, at the top of the new page
  await getQuietNavigator().go(href, { scrollY: 0 });
  const page = await waitFor(() => (flight.page?.slug === product.slug ? flight.page : null), 6000);
  if (page) ov.retarget(page.read());

  // 4. the page appears around the box; the name rises behind it
  page?.intro();
  const fade = ov.backdrop(0, 0.45);
  await flying;
  page?.show();
  await fade;
  ov.clear();
  flight.incoming = null;
  done();
}

// fly from the box's current state back into the slider (the origin page
// has been rendered at its old scroll position)
async function land(o) {
  const ov = flight.overlay;
  // The page has only just mounted: until it has fully laid out (sections
  // pinning, images settling) it can briefly be shorter than it will be, and
  // the browser clamps the scroll while Lenis still believes it is where we
  // put it. Hold the page at its old position for the whole landing, and
  // keep the box aimed at its slot if anything moved, so it never lands
  // off-target or snaps afterwards.
  let car = null;
  const hold = () => {
    if (Math.abs(window.scrollY - o.scrollY) < 1) return;
    scrollNow(o.scrollY);
    if (Math.abs(window.scrollY - o.scrollY) >= 1) window.scrollTo(0, o.scrollY);
    if (car) ov.retarget(car.read(o.index));
  };
  hold();
  gsap.ticker.add(hold);
  const finish = () => {
    gsap.ticker.remove(hold);
    ov.clear();
    done();
  };
  car = await waitFor(() => flight.carousels.get(o.key), 4000);
  if (!car) {
    await ov.backdrop(0, 0.5);
    finish();
    return;
  }
  car.prepareReturn(o.index, o.pos);
  await nextFrame();
  const flying = ov.fly(car.read(o.index), { duration: 0.85, ease: "power3.inOut" });
  // the slider's text and the other boxes come back with the page, not after it
  car.enterBack(o.index);
  await ov.backdrop(0, 0.4, 0.05);
  await flying;
  car.showSlide(o.index);
  finish();
}

// product page → slider (the page's own back button)
export async function returnToSlider() {
  if (flight.busy) return; // already on its way back (or still arriving)
  const o = flight.origin;
  const page = flight.page;
  // reduced motion: no flight, but still straight back to where the visitor
  // was (an instant page switch, the slider on this flavour)
  if (o && page?.slug === o.slug && prefersReducedMotion() && getQuietNavigator()) {
    flight.restore = { key: o.key, slug: o.slug };
    getQuietNavigator().go(o.path, { scrollY: o.scrollY });
    return;
  }
  if (!o || !page || page.slug !== o.slug || !canFly()) {
    // no slider to fly back to: an ordinary navigation, with the slider
    // opening on this flavour
    const slug = page?.slug;
    const key = o?.key || "products";
    flight.restore = slug ? { key, slug } : null;
    getNavigator()?.(o ? `${o.path}#${o.key}` : "/#products");
    return;
  }
  flight.busy = true;
  getLenis()?.stop();
  const ov = flight.overlay;
  await ov.mount(productBySlug(o.slug));
  ov.start(page.read());
  page.hide();
  // the page fades away around the box, which straightens up a little
  ov.fly({ ...ov.get(), r: ov.get().r * 0.5, fr: 0, fy: 0 }, { duration: 0.4, ease: "power2.out" });
  await ov.backdrop(1, 0.3);
  flight.returning = o;
  await getQuietNavigator().go(o.path, { scrollY: o.scrollY });
  await land(o);
}

// browser back from a product page to the page its flight started on.
// Called by TransitionProvider during the route change's layout phase,
// before the origin page paints. Returns true when it takes over.
export function handlePopReturn(pathname) {
  const o = flight.origin;
  const lb = flight.lastBox;
  if (!o || !lb || o.path !== pathname || lb.slug !== o.slug || !canFly()) return false;
  if (performance.now() - lb.t > 2000) return false;
  const car = flight.carousels.get(o.key);
  if (!car) return false;
  flight.busy = true;
  getLenis()?.stop();
  const ov = flight.overlay;
  // cover the origin page and hide its slide before it paints
  ov.backdropNow(1);
  car.prepareReturn(o.index, o.pos);
  (async () => {
    await ov.mount(productBySlug(o.slug));
    ov.start(lb.state);
    await nextFrame();
    ScrollTrigger.refresh();
    scrollNow(o.scrollY);
    ScrollTrigger.update();
    await nextFrame();
    await land(o);
  })();
  return true;
}
