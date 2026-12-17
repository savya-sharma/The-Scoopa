"use client";

// ============================================================================
// Ingredient Bounce Loop — chocolate chips, sprinkles, fruit and friends pop
// up from the footer's bottom edge, arc under gravity and drop back out of
// sight, forever. Each piece gets its own height, speed, spin and timing.
//
// Lightweight: one GSAP ticker callback moving ~16 elements with transforms
// only; it pauses whenever the footer is off screen. Pieces never rise above
// the band they live in, so they can't cover the footer's text or links.
// Reduced motion: the pieces rest along the bottom edge, still.
// ============================================================================
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";
import IngredientArt from "@/components/ui/IngredientArt";
import { footerBounce, ingredientArt } from "@/data/ingredients";

const GRAVITY = 2100; // px/s²

export default function FooterBounce() {
  const root = useRef(null);

  useEffect(() => {
    const el = root.current;
    const items = [...el.querySelectorAll(".bounce__item")];
    const reduce = prefersReducedMotion();
    let W = el.offsetWidth;
    let H = el.offsetHeight;
    const lanes = items.length;

    const state = items.map((node, i) => ({
      node,
      size: node.offsetWidth || 60,
      x: 0,
      y: -200,
      vy: 0,
      rot: Math.random() * 360,
      vr: 0,
      wait: Math.random() * 2.2, // staggered start
      lane: i,
    }));

    const launch = (s) => {
      // a fresh lane near its own, so pieces spread across the width
      const lane = (s.lane + Math.floor(Math.random() * 3) - 1 + lanes) % lanes;
      s.lane = lane;
      s.x = ((lane + 0.15 + Math.random() * 0.7) / lanes) * W - s.size / 2;
      // a low arc: pieces stay well inside the band, under the wordmark's top
      const apex = H * (0.22 + Math.random() * 0.4) - s.size;
      s.y = -s.size * 1.1;
      s.vy = Math.sqrt(2 * GRAVITY * Math.max(40, apex + s.size));
      s.vr = (Math.random() - 0.5) * 520;
    };

    const render = (s) => {
      s.node.style.transform = `translate3d(${s.x.toFixed(1)}px, ${(-s.y).toFixed(1)}px, 0) rotate(${s.rot.toFixed(1)}deg)`;
    };

    if (reduce) {
      state.forEach((s, i) => {
        s.x = ((i + 0.5) / lanes) * W - s.size / 2;
        s.y = -s.size * 0.45;
        render(s);
      });
      return;
    }

    const tick = (_, dtMs) => {
      const dt = Math.min(0.05, dtMs / 1000);
      for (const s of state) {
        if (s.wait > 0) {
          s.wait -= dt;
          if (s.wait <= 0) launch(s);
          else continue;
        }
        s.vy -= GRAVITY * dt;
        s.y += s.vy * dt;
        s.rot += s.vr * dt;
        if (s.vy < 0 && s.y < -s.size * 1.2) {
          s.wait = 0.8 + Math.random() * 2.4;
          s.y = -s.size * 2;
        }
        render(s);
      }
    };

    let running = false;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        gsap.ticker.add(tick);
        running = true;
      } else if (!entry.isIntersecting && running) {
        gsap.ticker.remove(tick);
        running = false;
      }
    });
    io.observe(el);
    const onResize = () => {
      W = el.offsetWidth;
      H = el.offsetHeight;
    };
    window.addEventListener("resize", onResize);
    state.forEach(render);

    return () => {
      io.disconnect();
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div ref={root} className="bounce" aria-hidden="true">
      {footerBounce.map((key, i) => {
        const art = ingredientArt[key];
        return (
          <span key={i} className="bounce__item" style={{ "--s": art.scale }}>
            <IngredientArt art={art} />
          </span>
        );
      })}
    </div>
  );
}
