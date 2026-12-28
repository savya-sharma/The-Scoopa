"use client";

// ============================================================================
// THE RIBBON — between the hero and the story.
//
// A giant orange ribbon arcs across a blush band, low on the left and
// rising to the right, cut off by both edges of the screen, with Scoopa's
// lines running along its curve, endlessly.
//
//   the marquee  one <textPath> on the ribbon's centre line holding the
//                phrases twice; it slides back by its offset modulo the
//                length of one set (measured once the font is in), so the
//                loop never shows a seam. Scrolling hurries it along.
//   the reveal   a few percent into the band, the ribbon (and its type,
//                through a mask drawn the same way) draws itself in from the
//                right edge to the left, once, with a rounded leading end.
//
// Transforms/attributes only, one ticker callback, paused off screen.
// Reduced motion: the ribbon is all there and the type stands still.
// ============================================================================
import { useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { useGsap } from "@/hooks/useGsap";
import { prefersReducedMotion } from "@/lib/motion";
import { ribbonMarquee } from "@/data/content";

// the ribbon's centre line (viewBox 1920 × 600), running well past both
// edges so it is always cut by the screen
const PATH = "M -240 560 C 220 360 660 200 1120 160 C 1500 128 1840 132 2200 168";
const WIDTH = 190;
const TYPE = 112;
const SPEED = 95; // units per second

function Phrases({ phrases }) {
  return phrases.map((p, i) => (
    <tspan key={i}>
      {p.toUpperCase()}
      <tspan className="ribbon-band__dot">{"  ●  "}</tspan>
    </tspan>
  ));
}

export default function RibbonMarquee() {
  const root = useRef(null);

  useGsap(
    () => {
      const el = root.current;
      const svg = el.querySelector("svg");
      const textPath = el.querySelector("textPath");
      const measure = el.querySelector(".ribbon-band__measure");
      const reveal = el.querySelectorAll(".ribbon-band__ribbon, .ribbon-band__mask-line");
      const reduce = prefersReducedMotion();
      if (reduce) return;

      // ---- the marquee
      const m = { period: 0, pos: 0, boost: 0, last: "" };
      const measureNow = () => (m.period = measure.getComputedTextLength());
      measureNow();
      let alive = true;
      document.fonts?.ready.then(() => alive && measureNow());
      let last = 0;
      const tick = () => {
        const now = performance.now();
        const dt = Math.min(0.05, (now - (last || now)) / 1000);
        last = now;
        if (!m.period) return;
        m.pos += SPEED * (1 + m.boost) * dt;
        const v = (-(m.pos % m.period)).toFixed(1);
        if (v !== m.last) textPath.setAttribute("startOffset", (m.last = v));
      };
      let running = false;
      const io = new IntersectionObserver(([en]) => {
        if (en.isIntersecting && !running) {
          running = true;
          last = 0;
          gsap.ticker.add(tick);
        } else if (!en.isIntersecting && running) {
          running = false;
          gsap.ticker.remove(tick);
        }
      });
      io.observe(svg);

      // ---- the reveal: drawn in from the right edge to the left, once, as
      // the band comes a little way into view (the path runs left to right,
      // so it grows from 100%)
      gsap.set(reveal, { drawSVG: "100% 100%" });
      gsap.to(reveal, {
        drawSVG: "0% 100%",
        duration: 1.6,
        ease: "power3.inOut",
        scrollTrigger: { trigger: el, start: "top 85%", once: true },
      });

      // scrolling hurries the type along
      const st = ScrollTrigger.create({
        trigger: el,
        start: "top bottom",
        end: "bottom top",
        onUpdate: (self) => {
          gsap.to(m, {
            boost: Math.min(5, Math.abs(self.getVelocity()) / 350),
            duration: 0.25,
            overwrite: true,
            onComplete: () => gsap.to(m, { boost: 0, duration: 1.2, ease: "power2.out" }),
          });
        },
      });

      return () => {
        alive = false;
        io.disconnect();
        gsap.ticker.remove(tick);
        st.kill();
        gsap.killTweensOf(m);
      };
    },
    [],
    root,
  );

  return (
    <div ref={root} className="ribbon-band" role="marquee" aria-label={ribbonMarquee.join(" · ")}>
      <svg className="ribbon-band__svg" viewBox="0 0 1920 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <path id="ribbon-band-line" d={PATH} />
          {/* the type shows only where the ribbon has been drawn */}
          <mask id="ribbon-band-mask" maskUnits="userSpaceOnUse" x="-400" y="-200" width="2800" height="1000">
            <path className="ribbon-band__mask-line" d={PATH} fill="none" stroke="#fff" strokeWidth={WIDTH - 30} strokeLinecap="round" />
          </mask>
        </defs>
        <path className="ribbon-band__ribbon" d={PATH} strokeWidth={WIDTH} />
        <g mask="url(#ribbon-band-mask)">
          <text className="ribbon-band__type" fontSize={TYPE}>
            <textPath href="#ribbon-band-line" startOffset="0" dominantBaseline="central">
              <Phrases phrases={ribbonMarquee} />
              <Phrases phrases={ribbonMarquee} />
            </textPath>
          </text>
        </g>
        {/* the same phrases, unbent and invisible: measures one set */}
        <text className="ribbon-band__type ribbon-band__measure" fontSize={TYPE} x="0" y="0" visibility="hidden">
          <Phrases phrases={ribbonMarquee} />
        </text>
      </svg>
    </div>
  );
}
