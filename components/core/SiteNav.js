"use client";

// ============================================================================
// Site navigation — the site's real pages only (data/site.js → pages).
//   Every screen size: the logo and a Menu button opening a short dropdown:
//   a rounded yellow card that unfolds from the button's corner (the button,
//   now "Close", sits inside it), the pages stacked in big navy type.
// Over dark sections ([data-theme="dark"]) the header turns cream.
// The menu: Escape / Close / a click outside / choosing a link closes it;
// focus is trapped inside while open and returned to the Menu button after.
// ============================================================================
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { EASE, prefersReducedMotion } from "@/lib/motion";
import { getLenis, onAppReady } from "@/lib/appState";
import TransitionLink from "@/components/core/TransitionLink";
import { brand, navigation, pages } from "@/data/site";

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
            onToggle: (self) => self.isActive && setDark(sec.dataset.theme === "dark"),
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
    const t = gsap.timeline({ paused: true });
    if (prefersReducedMotion()) {
      t.fromTo([panel, backdrop], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15 });
    } else {
      const b = toggle.current.getBoundingClientRect();
      const p = panel.getBoundingClientRect();
      const pill = `inset(${b.top - p.top}px ${p.right - b.right}px ${p.bottom - b.bottom}px ${b.left - p.left}px round ${b.height / 2}px)`;
      t.fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: "power1.out" }, 0)
        .fromTo(panel, { clipPath: pill }, { clipPath: "inset(0px 0px 0px 0px round 28px)", duration: 0.75, ease: "expo.inOut" }, 0)
        .fromTo(links, { yPercent: 115 }, { yPercent: 0, duration: 0.6, stagger: 0.06, ease: EASE.text }, 0.38);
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
        const items = [toggle.current, ...menu.current.querySelectorAll("a[href]")];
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
        <TransitionLink href="/" className="site-header__logo" aria-label={navigation.homeLabel}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={brand.wordmark.src} width={brand.wordmark.width} height={brand.wordmark.height} alt="" data-critical="" />
        </TransitionLink>

        <button ref={toggle} type="button" className="menu-toggle" aria-expanded={open} aria-controls="site-menu" onClick={() => (open ? close() : setOpen(true))}>
          {/* the label rolls over: Menu up and out, Close up and in */}
          <span className="sr-only">{open ? navigation.menuClose : navigation.menuOpen}</span>
          {/* on hover a bold marker line draws itself in from the left, in
              wavy up-and-down strokes, until it fills the button (nav.css) */}
          <svg className="menu-toggle__scribble" viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <rect className="menu-toggle__scribble-fill" x="-10" y="-10" width="140" height="60" />
            <path pathLength="1" d="M-14 50 L6 -10 L-2 50 L28 -10 L20 50 L50 -10 L42 50 L72 -10 L64 50 L94 -10 L86 50 L116 -10 L108 50 L138 -10" />
          </svg>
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
          <nav className="menu__nav" aria-label="Pages">
            <ul className="menu__list">
              {MENU_ORDER.map((href) => pages.find((p) => p.href === href))
                .filter(Boolean)
                .map((p) => (
                  <li key={p.href}>
                    <TransitionLink
                      href={p.href}
                      className="menu__link"
                      aria-current={isCurrent(p.href) ? "page" : undefined}
                      onClick={() => setTimeout(() => close(true), prefersReducedMotion() ? 0 : 600)}
                      onPointerEnter={(e) => e.pointerType === "mouse" && swoosh(e.currentTarget, true)}
                      onPointerLeave={(e) => e.pointerType === "mouse" && swoosh(e.currentTarget, false)}
                      onFocus={(e) => e.currentTarget.matches(":focus-visible") && swoosh(e.currentTarget, true)}
                      onBlur={(e) => swoosh(e.currentTarget, false)}
                    >
                      <span className="line-mask">
                        <span className="menu__link-in">{p.label}</span>
                      </span>
                      <svg className="menu__swoosh" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true">
                        <path d={SWOOSHES[0]} />
                      </svg>
                    </TransitionLink>
                  </li>
                ))}
            </ul>
          </nav>
        </div>
      </div>
    </>
  );
}
