"use client";

// ============================================================================
// THE MAKING — a horizontal section, after the reference:
//   • on the left, a two-line headline and one small line beneath it
//   • four flat yellow lemons clustered over the bottom-left corner
//   • across the rest, four pairs of photos, each pair two slightly turned
//     pictures overlapping, with a short note under it
//   • hand-drawn orange arrows (the About section's strokes): a looping
//     arrow from the headline to the first pair, then one from each pair to
//     the next, arcing over and under the photos, a little arrow from each
//     note up to its pair, and a few sparks on the photos' corners
// The section holds the screen (pinned) while the page scrolls, and the strip
// slides sideways from the headline to the last pair; each drawing draws
// itself on (and its note rises) as it slides into view.
//
// Everything is placed on a 1060 × 295 frame, scaled to the
// screen's height (or less on narrow screens, so the headline always fits:
// making.css), so the strip runs wider than the screen. If it ever fits
// (a very wide screen), there is nothing to slide and no pin.
// Copy and photos: data/content.js → manufacturing
// ============================================================================
import Image from "next/image";
import { useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { useGsap } from "@/hooks/useGsap";
import { prefersReducedMotion } from "@/lib/motion";
import { manufacturing as copy } from "@/data/content";

// the lemons, in frame px (the image has a margin round the fruit; y 295 is
// the screen's bottom edge). Four, overlapping into one cluster that runs off
// the left and bottom edges so the corner is covered with no gaps: a big one
// on the corner, two stepping down to the right, a small one in front.
// Listed back to front.
const LEMONS = [
  { x: -53, y: 212, w: 150, rotate: -35 },
  { x: 33, y: 241, w: 118, rotate: 20 },
  { x: 102, y: 260, w: 92, rotate: -70 },
  { x: 9, y: 264, w: 86, rotate: 75 },
];

const pct = (v) => `${(v * 100).toFixed(3)}%`;

// the frame's width (frame px; it's 295 tall)
const FRAME_W = 1060;

// the hand-drawn strokes, in frame px, one group per beat along the strip
// (each group draws itself on as it slides into view). `arrow`: the last
// line ends in an arrowhead (worked out from its last curve's direction).
const DRAWINGS = [
  // from under the headline's line, a loop, into the first pair
  { arrow: true, lines: ["M176 150 C194 156 212 150 222 132 C232 116 216 104 206 116 C196 128 214 142 236 138 C246 136 254 132 262 126"] },
  // sparks on the first pair's corner; the first note's arrow
  { lines: ["M262 58 L254 50", "M270 54 L268 42", "M279 57 L286 47"] },
  { arrow: true, lines: ["M286 224 C272 218 272 204 290 198"] },
  // over the top, a loop, down into the second pair
  { arrow: true, lines: ["M394 58 C404 34 428 28 438 40 C446 50 434 58 428 50 C420 38 444 30 462 40 C470 45 474 54 476 64"] },
  { arrow: true, lines: ["M464 210 C452 204 452 192 466 186"] },
  // under the bottom, a loop, up into the third pair
  { arrow: true, lines: ["M590 186 C596 212 616 226 630 218 C642 210 636 196 626 204 C616 213 632 234 652 228 C660 226 664 222 666 218"] },
  { arrow: true, lines: ["M706 236 C694 230 694 218 706 212"] },
  // over the top again, into the last pair
  { arrow: true, lines: ["M784 58 C796 34 822 28 834 40 C844 50 832 60 824 52 C814 42 838 30 858 42 C866 45 870 52 872 60"] },
  { arrow: true, lines: ["M862 232 C848 226 848 214 862 208"] },
  // sparks on the last pair's corner
  { lines: ["M1004 96 L1014 90", "M1006 104 L1018 104", "M1004 112 L1013 119"] },
];

// an arrowhead at a line's end: two short strokes back from the tip, along
// the direction of its last curve (from its last control point)
function arrowhead(d, size = 7) {
  const n = d.match(/-?\d*\.?\d+/g).map(Number);
  const [x2, y2, x, y] = n.slice(-4);
  const a = Math.atan2(y - y2, x - x2);
  const wing = (t) => `${(x - size * Math.cos(a + t)).toFixed(1)} ${(y - size * Math.sin(a + t)).toFixed(1)}`;
  return `M${wing(0.55)} L${x} ${y} L${wing(-0.55)}`;
}

export default function Manufacturing() {
  const root = useRef(null);
  const track = useRef(null);

  // the pin: the strip slides left by however much wider than the screen it is
  useGsap(
    () => {
      const q = gsap.utils.selector(root);
      const groups = q(".making__drawing");
      const notes = q(".making__note");
      const still = prefersReducedMotion();
      // the drawings start undrawn, the notes hidden (until they slide in)
      if (!still) {
        gsap.set(q(".making__drawing path"), { drawSVG: "0%" });
        gsap.set(notes, { autoAlpha: 0, y: 8 });
      }
      const draw = (g) =>
        gsap.to(g.querySelectorAll("path"), { drawSVG: "100%", duration: 0.7, ease: "power2.inOut", stagger: 0.12 });
      const rise = (n) => gsap.to(n, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out" });

      const travel = () => Math.max(0, track.current.scrollWidth - root.current.clientWidth);
      if (travel() < 1) {
        // nothing to slide: everything draws once the section is in view
        if (!still)
          ScrollTrigger.create({
            trigger: root.current,
            start: "top 60%",
            once: true,
            onEnter: () => {
              groups.forEach((g, i) => gsap.delayedCall(i * 0.15, () => draw(g)));
              notes.forEach((n, i) => gsap.delayedCall(0.3 + i * 0.2, () => rise(n)));
            },
          });
        return;
      }
      const slide = gsap.to(track.current, {
        x: () => -travel(),
        ease: "none",
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: () => `+=${travel()}`,
          pin: true,
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
      // each drawing (and note) as it slides into view
      if (!still) {
        // already on screen before the strip moves: drawn as the section
        // arrives; the rest as they slide past 92% of the screen's width
        const x0 = track.current.getBoundingClientRect().left;
        const inView = (el, fn) =>
          el.getBoundingClientRect().left - x0 < window.innerWidth * 0.92
            ? ScrollTrigger.create({ trigger: root.current, start: "top 55%", once: true, onEnter: () => fn(el) })
            : ScrollTrigger.create({ trigger: el, containerAnimation: slide, start: "left 92%", once: true, onEnter: () => fn(el) });
        groups.forEach((g) => inView(g, draw));
        notes.forEach((n) => inView(n, rise));
      }
      ScrollTrigger.refresh();
    },
    [],
    root,
  );

  return (
    <section ref={root} id="making" className="making" aria-labelledby="making-title">
      <div ref={track} className="making__track">
        <div className="making__frame">
          <div className="making__copy">
            <h2 id="making-title" className="making__title">
              {copy.heading.map((line) => (
                <span key={line} className="making__line">
                  {line}
                </span>
              ))}
            </h2>
            <p className="making__text">{copy.text}</p>
          </div>

          {/* the hand-drawn arrows (frame px: the svg is the frame's shape) */}
          <svg className="making__drawings" viewBox={`0 0 ${FRAME_W} 295`} aria-hidden="true">
            {DRAWINGS.map((g, i) => (
              <g key={i} className="making__drawing">
                {g.lines.map((d) => (
                  <path key={d} d={d} />
                ))}
                {g.arrow && <path d={arrowhead(g.lines[g.lines.length - 1])} />}
              </g>
            ))}
          </svg>

          {copy.pairs.map((pair, k) => {
            const { box } = pair;
            return (
              <div key={k} className={`making__pair making__pair--${k + 1}`} style={{ "--x": box.x, "--y": box.y, "--w": box.w, "--h": box.h }}>
                {pair.photos.map((ph, i) => (
                  <figure
                    key={ph.src + i}
                    className="making__photo"
                    style={{
                      left: pct((ph.x - box.x) / box.w),
                      top: pct((ph.y - box.y) / box.h),
                      width: pct(ph.w / box.w),
                      height: pct(ph.h / box.h),
                      rotate: `${ph.rotate}deg`,
                      zIndex: i === pair.front ? 2 : 1,
                      "--zoom": ph.zoom ?? 1.45,
                    }}
                  >
                    <Image src={ph.src} width={ph.width} height={ph.height} alt={ph.alt} sizes="(max-width: 759px) 60vw, 30vw" />
                  </figure>
                ))}
              </div>
            );
          })}

          {/* a short note under each pair (frame px) */}
          {copy.pairs.map(
            (pair, k) =>
              pair.note && (
                <p key={k} className="making__note" style={{ "--x": pair.note.x, "--y": pair.note.y }}>
                  {pair.note.text}
                </p>
              ),
          )}
        </div>

        <div className="making__lemons" aria-hidden="true">
          {LEMONS.map((l, i) => (
            <Image
              key={i}
              className="making__lemon"
              src="/images/PNG%27s/yellow-lemon.webp"
              width={1536}
              height={1024}
              alt=""
              sizes="(max-width: 759px) 40vw, 25vw"
              style={{ "--x": l.x, "--y": l.y, "--w": l.w, rotate: `${l.rotate}deg` }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
