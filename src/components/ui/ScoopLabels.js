"use client";

// ============================================================================
// ScoopLabels — the Scoopa label stickers: tilted capsule labels in bright
// colours carrying a two-tone lowercase wordmark, the same wordmark without
// its capsule, and thin-line starbursts, piled loosely together.
//
//   <LabelPile items={PILES.roots} />
//
// An item is { kind: "pill" | "word" | "burst", x, y (% of the pile's box,
// top left), tilt (deg) } plus, for labels, `look` (a key of LOOKS: the
// capsule's colour and the two words' colours) and `words` [first, second];
// for bursts, `color` and `size` (em).
// The pile is a box in the flow (its height: --pile-h); everything in it is
// sized in em from its font size, so it scales as one. On scroll-in the
// labels slap on one after another and the bursts spin in; then everything
// floats gently. Reduced motion: shown at rest.
// Styles: app/styles/ui/scoop-labels.css · piles: data/content.js → labelPiles
// ============================================================================
import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useGsap } from "@/hooks/useGsap";
import { prefersReducedMotion } from "@/lib/motion";

// a capsule's colour and its two words' colours (the reference's pairings,
// in the Scoopa palette)
export const LOOKS = {
  pink: { bg: "var(--pink)", a: "#fff", b: "var(--yellow)" },
  yellow: { bg: "var(--yellow)", a: "#fff", b: "var(--orange)" },
  teal: { bg: "var(--teal)", a: "#fff", b: "var(--navy)" },
  orange: { bg: "var(--orange)", a: "#fff", b: "var(--yellow)" },
  blue: { bg: "var(--blue)", a: "#fff", b: "var(--pink)" },
  cream: { bg: "var(--cream)", a: "var(--blue)", b: "var(--pink)" },
  // no capsule: the wordmark alone
  ink: { a: "var(--navy)", b: "var(--orange)" },
  light: { a: "var(--cream)", b: "var(--yellow)" },
};

// a ring of thin rays round an empty middle
function Starburst({ color, rays = 22 }) {
  const lines = [];
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    lines.push(`M${(50 + c * 18).toFixed(2)} ${(50 + s * 18).toFixed(2)}L${(50 + c * 48).toFixed(2)} ${(50 + s * 48).toFixed(2)}`);
  }
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path d={lines.join("")} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function LabelPile({ items, className = "" }) {
  const root = useRef(null);

  useGsap(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      const labels = q(".scoop-label__in");
      const bursts = q(".scoop-burst__in");
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top 85%", once: true } });
      tl.from(labels, { scale: 0, rotate: "-=18", duration: 0.65, ease: "back.out(2.2)", stagger: 0.09 })
        .from(bursts, { scale: 0, rotate: -120, duration: 0.9, ease: "back.out(1.8)", stagger: 0.12 }, 0.15)
        .add(() => {
          // then everything floats, out of step
          gsap.to(labels, { y: -5, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: { each: 0.45, from: "random" } });
          gsap.to(bursts, { rotate: "+=360", duration: 26, ease: "none", repeat: -1 });
        });
    },
    [],
    root,
  );

  return (
    <div ref={root} className={`label-pile ${className}`.trim()} aria-hidden="true">
      {items.map((it, i) => {
        const pos = { left: `${it.x}%`, top: `${it.y}%`, rotate: `${it.tilt || 0}deg` };
        if (it.kind === "burst")
          return (
            <span key={i} className="scoop-burst" style={{ ...pos, width: `${it.size || 2.4}em` }}>
              <span className="scoop-burst__in">
                <Starburst color={it.color} />
              </span>
            </span>
          );
        const look = LOOKS[it.look] || LOOKS.ink;
        return (
          <span key={i} className={`scoop-label scoop-label--${it.kind}`} style={{ ...pos, "--bg": look.bg, "--a": look.a, "--b": look.b }}>
            <span className="scoop-label__in">
              <span className="scoop-label__a">{it.words[0]}</span>
              <span className="scoop-label__b">{it.words[1]}</span>
            </span>
          </span>
        );
      })}
    </div>
  );
}
