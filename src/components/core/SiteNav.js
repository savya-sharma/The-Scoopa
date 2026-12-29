"use client";

// ============================================================================
// Site navigation — the site's real pages only (data/site.js → pages).
//   Every screen size: the logo and a Menu button opening a short dropdown
//   in the opening screen's look: a rounded royal-blue card (faint contour
//   swirls, a yellow hand-drawn coil) that unfolds from the button (the
//   button, now "Close", sits inside it), the pages stacked in big cream
//   Bagel type with yellow numbers, and a foot with the tagline and three
//   round flavour thumbnails.
// Over dark sections ([data-theme="dark"]) the header turns cream.
// The menu: Escape / Close / a click outside / choosing a link closes it;
// focus is trapped inside while open and returned to the Menu button after.
// ============================================================================
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { EASE, prefersReducedMotion } from "@/lib/motion";
import { getLenis, onAppReady } from "@/lib/appState";
import { brand, navigation, pages } from "@/data/site";
import TransitionLink from "@/components/core/TransitionLink";
import { splashHero } from "@/data/content";
import { productBySlug } from "@/data/products";

// the flavours shown in the card's foot (the opening screen's three)
const FLAVOURS = splashHero.flavours.map(productBySlug).filter(Boolean).slice(0, 3);

// the order the pages are listed in
const MENU_ORDER = ["/", "/about", "/products", "/enquiry"];

// the hand-drawn lines under a page name on hover (viewBox 200 × 40): each
// hover draws one at random, never the same one twice running
const SWOOSHES = [
  // a long easy line that steps down through an S and rises again
  "M 4 18 C 40 24 80 20 106 11 C 122 6 130 12 120 22 C 110 32 116 36 134 32 C 160 27 180 21 196 15",
  // an arc that ties a little loop, then sweeps on down
  "M 6 32 C 26 20 48 8 68 10 C 80 12 76 28 62 30 C 50 32 46 20 58 16 C 84 8 150 14 194 34",
  // two soft waves
  "M 4 26 C 28 6 50 6 70 22 S 110 38 132 22 S 172 6 196 18",
  // a flat arc curling up at the end
  "M 4 28 C 60 12 130 10 174 18 C 192 22 194 34 182 35 C 171 36 171 24 185 20",
  // a quick zigzag scribble
  "M 4 24 L 28 14 L 50 28 L 76 12 L 100 28 L 126 12 L 150 28 L 196 16",
  // a tick-like swoosh, dipping then flicking up
  "M 6 18 C 50 34 120 36 186 12 C 192 10 194 5 189 4",
  // two little loops along the way
  "M 4 28 C 28 28 38 10 52 11 C 64 12 61 30 49 28 C 39 26 45 12 70 14 C 98 16 104 9 118 10 C 130 12 127 30 115 28 C 105 26 110 12 136 14 C 162 16 180 22 196 21",
];
let lastSwoosh = -1;

// a SWOOSHES path (viewBox 200 × 40, absolute x y pairs) scaled to w × h px
function fitPath(d, sx, sy) {
  let k = 0;
  return d.replace(/-?\d*\.?\d+/g, (n) => ((k++ % 2 ? n * sy : n * sx)).toFixed(1));
}

// draw it in from the left; on leave it pulls back the way it came. A new
// shape is picked only once the last one has gone back completely.
function swoosh(link, on) {
  const path = link.querySelector(".menu__swoosh path");
  if (!path) return;
  if (on && !path.__drawn) {
    let i = Math.floor(Math.random() * (SWOOSHES.length - 1));
    if (i >= lastSwoosh) i++;
    lastSwoosh = i;
    // drawn at the link's real size (1 unit = 1 px), never stretched: a
    // stretched line measures differently from how it draws and stops short
    const svg = path.ownerSVGElement;
    const { width, height } = svg.getBoundingClientRect();
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    path.setAttribute("d", fitPath(SWOOSHES[i], w / 200, h / 40));
    gsap.set(path, { drawSVG: "0% 0%" });
  }
  path.__drawn = true;
  const gone = () => (path.__drawn = false);
  if (prefersReducedMotion()) {
    gsap.set(path, { drawSVG: on ? "0% 100%" : "0% 0%" });
    if (!on) gone();
    return;
  }
  gsap.to(path, on ? { drawSVG: "0% 100%", duration: 0.6, ease: "power2.out", overwrite: true } : { drawSVG: "0% 0%", duration: 0.42, ease: "power2.inOut", overwrite: true, onComplete: gone });
}

export default function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [hidden, setHidden] = useState(false);
  const header = useRef(null);
  const menu = useRef(null);
  const toggle = useRef(null);
  const tl = useRef(null);
  const hiddenRef = useRef(false);

  // entrance, once the loader lifts
  useEffect(() => {
    if (prefersReducedMotion()) return;
    gsap.set(header.current, { yPercent: -120 });
    return onAppReady(() => gsap.to(header.current, { yPercent: 0, duration: 0.9, ease: EASE.text, delay: 0.5 }));
  }, []);

  // contrast over dark sections; tuck away while scrolling down
  useEffect(() => {
    const triggers = [];
    const raf = requestAnimationFrame(() => {
      document.querySelectorAll("[data-theme]").forEach((sec) =>
        triggers.push(
          ScrollTrigger.create({
            trigger: sec,
            start: "top 40px",
            end: "bottom 40px",
            // cream while any dark section is under the header (and back
            // to navy as it leaves the last one, either direction)
            onToggle: () => setDark(triggers.some((t) => t.isActive && t.trigger?.dataset.theme === "dark")),
          }),
        ),
      );
      triggers.push(
        ScrollTrigger.create({
          start: 0,
          end: "max",
          onUpdate: (self) => {
            const h = self.direction === 1 && self.scroll() > window.innerHeight * 0.6;
            if (h !== hiddenRef.current) {
              hiddenRef.current = h;
              setHidden(h);
            }
          },
        }),
      );
      setDark(false);
    });
    return () => {
      cancelAnimationFrame(raf);
      triggers.forEach((t) => t.kill());
    };
  }, [pathname]);

  // the menu: the Menu pill itself grows into the card. The card starts as
  // exactly the button's shape (clipped to its box, pill-round) and grows
  // out from its bottom left, softening into a rounded square, while the
  // label rolls over to "Close"; then the page names rise out of their lines.
  // Built on each open, from where the button is now.
  const buildTimeline = useCallback(() => {
    tl.current?.kill();
    const m = menu.current;
    const panel = m.querySelector(".menu__panel");
    const links = m.querySelectorAll(".menu__link-in");
    const backdrop = m.querySelector(".menu__backdrop");
    const foot = m.querySelector(".menu__foot");
    const thumbs = m.querySelectorAll(".menu__thumb");
    const coil = m.querySelector(".menu__coil path");
    const t = gsap.timeline({ paused: true });
    if (prefersReducedMotion()) {
      t.fromTo([panel, backdrop], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15 });
      gsap.set(coil, { drawSVG: "0% 100%" });
    } else {
      const b = toggle.current.getBoundingClientRect();
      const p = panel.getBoundingClientRect();
      const pill = `inset(${b.top - p.top}px ${p.right - b.right}px ${p.bottom - b.bottom}px ${b.left - p.left}px round ${b.height / 2}px)`;
      t.fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: "power1.out" }, 0)
        .fromTo(panel, { clipPath: pill }, { clipPath: "inset(0px -10px -12px 0px round 24px)", duration: 0.75, ease: "expo.inOut" }, 0)
        .fromTo(links, { yPercent: 115 }, { yPercent: 0, duration: 0.6, stagger: 0.06, ease: EASE.text }, 0.38)
        .fromTo(coil, { drawSVG: "0% 0%" }, { drawSVG: "0% 100%", duration: 0.7, ease: "power2.out" }, 0.6)
        .fromTo(foot, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: "power3.out" }, 0.62)
        .fromTo(thumbs, { scale: 0 }, { scale: 1, duration: 0.55, stagger: 0.07, ease: "back.out(2)" }, 0.68);
    }
    tl.current = t;
    return t;
  }, []);
  useEffect(() => {
    // the hover lines start undrawn
    gsap.set(menu.current.querySelectorAll(".menu__swoosh path"), { drawSVG: "0% 0%" });
    return () => tl.current?.kill();
  }, []);

  const close = useCallback((instant = false) => {
    setOpen(false);
    const t = tl.current;
    const reset = () => {
      t?.progress(0).pause();
      menu.current.querySelectorAll(".menu__swoosh path").forEach((p) => (p.__drawn = false));
      gsap.set(menu.current.querySelectorAll(".menu__swoosh path"), { drawSVG: "0% 0%", overwrite: true });
      gsap.set(menu.current, { visibility: "hidden" });
    };
    if (instant || !t || t.progress() === 0) reset();
    else {
      // shrinks back into the button, a little quicker than it grew
      t.eventCallback("onReverseComplete", reset);
      t.timeScale(1.5).reverse();
    }
    getLenis()?.start();
  }, []);

  useEffect(() => {
    const m = menu.current;
    if (open) {
      m.removeAttribute("inert");
      gsap.set(m, { visibility: "visible" });
      // reopened while still closing: carry on from where it is
      const t = tl.current && tl.current.reversed() && tl.current.progress() > 0 ? tl.current : buildTimeline();
      t.eventCallback("onReverseComplete", null);
      t.timeScale(1).play();
      getLenis()?.stop();
      const f = setTimeout(() => m.querySelector(".menu__link")?.focus({ preventScroll: true }), 150);
      return () => clearTimeout(f);
    }
    m.setAttribute("inert", "");
  }, [open, buildTimeline]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        toggle.current?.focus();
      }
      if (e.key === "Tab") {
        const items = [toggle.current, ...menu.current.querySelectorAll("a[href], button")];
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  useEffect(() => close(true), [pathname, close]);

  const isCurrent = (href) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      <a className="skip-link" href="#main">
        {navigation.skipLink}
      </a>
      <header ref={header} className={`site-header${dark && !open ? " is-dark" : ""}${open ? " is-open" : ""}${hidden && !open ? " is-tucked" : ""}`}>
        {/* the logo, not a link */}
        <span className="site-header__logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={brand.wordmark.src} width={brand.wordmark.width} height={brand.wordmark.height} alt={brand.name} data-critical="" />
        </span>

        <button ref={toggle} type="button" className="menu-toggle" aria-expanded={open} aria-controls="site-menu" onClick={() => (open ? close() : setOpen(true))}>
          {/* the label rolls over: Menu up and out, Close up and in */}
          <span className="sr-only">{open ? navigation.menuClose : navigation.menuOpen}</span>
          <span className="menu-toggle__roll" aria-hidden="true">
            <span>{navigation.menuOpen}</span>
            <span>{navigation.menuClose}</span>
          </span>
        </button>
      </header>

      <div ref={menu} id="site-menu" className="menu" role="dialog" aria-modal="true" aria-label={navigation.menuTitle} inert>
        {/* a click anywhere outside the card closes it */}
        <div className="menu__backdrop" onClick={() => close()} aria-hidden="true" />
        <div className="menu__panel" data-lenis-prevent>
          {/* faint contour swirls, as on the opening screen */}
          <svg className="menu__swirls" viewBox="0 0 600 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <path d="M380 40c120-70 260-40 300 70s-40 220-180 220-260-80-240-170 40-90 120-120z" />
            <path d="M420 90c80-40 180-20 205 55s-30 150-125 150-175-55-160-115 25-60 80-90z" />
            <path d="M-80 480c110-90 290-100 360-10s0 200-150 210-270-60-280-130 20-40 70-70z" />
          </svg>
          {/* a yellow hand-drawn coil, drawn on as the card opens */}
          <svg className="menu__coil" viewBox="0 0 120 70" aria-hidden="true">
            <path d="M6 52 C20 20 40 14 46 30 C52 48 30 52 34 34 C38 16 62 10 70 28 C78 46 56 50 60 32 C64 14 90 8 100 26 C108 40 104 56 114 60" />
          </svg>
          <nav className="menu__nav" aria-label="Pages">
            <ul className="menu__list">
              {MENU_ORDER.map((href) => pages.find((p) => p.href === href))
                .filter(Boolean)
                .map((p, i) => (
                  <li key={p.href}>
                    {/* the page, through the page transition; the menu closes as it starts */}
                    <TransitionLink
                      href={p.href}
                      className="menu__link"
                      aria-current={isCurrent(p.href) ? "page" : undefined}
                      onClick={() => close()}
                      onPointerEnter={(e) => e.pointerType === "mouse" && swoosh(e.currentTarget, true)}
                      onPointerLeave={(e) => e.pointerType === "mouse" && swoosh(e.currentTarget, false)}
                      onFocus={(e) => e.currentTarget.matches(":focus-visible") && swoosh(e.currentTarget, true)}
                      onBlur={(e) => swoosh(e.currentTarget, false)}
                    >
                      <span className="line-mask">
                        <span className="menu__link-in">
                          <span className="menu__num" aria-hidden="true">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          {p.label}
                        </span>
                      </span>
                      <svg className="menu__swoosh" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true">
                        <path d={SWOOSHES[0]} />
                      </svg>
                    </TransitionLink>
                  </li>
                ))}
            </ul>
          </nav>
          <div className="menu__foot">
            <p className="menu__tagline">{brand.tagline}</p>
            <ul className="menu__thumbs" aria-hidden="true">
              {FLAVOURS.map((f) => (
                <li key={f.slug} className="menu__thumb">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.photo.src} alt="" width="64" height="64" draggable="false" decoding="async" loading="lazy" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
