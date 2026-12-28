"use client";

// Magnetic: the child leans towards the pointer while it's near, and its
// label (.btn__label / [data-magnet-label]) leans a little further.
// Hover devices only; does nothing on touch or with reduced motion.
//
//   <Magnetic><button className="btn">…</button></Magnetic>
import { cloneElement, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useGsap } from "@/hooks/useGsap";
import { isTouch, prefersReducedMotion } from "@/lib/motion";

export default function Magnetic({ children, strength = 0.32 }) {
  const ref = useRef(null);
  useGsap(() => {
    const el = ref.current;
    if (!el || isTouch() || prefersReducedMotion()) return;
    const label = el.querySelector(".btn__label, [data-magnet-label]");
    const x = gsap.quickTo(el, "x", { duration: 0.6, ease: "elastic.out(1, 0.45)" });
    const y = gsap.quickTo(el, "y", { duration: 0.6, ease: "elastic.out(1, 0.45)" });
    const lx = label && gsap.quickTo(label, "x", { duration: 0.6, ease: "elastic.out(1, 0.45)" });
    const ly = label && gsap.quickTo(label, "y", { duration: 0.6, ease: "elastic.out(1, 0.45)" });
    const move = (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      x(dx * strength);
      y(dy * strength);
      lx?.(dx * strength * 0.45);
      ly?.(dy * strength * 0.45);
    };
    const leave = () => {
      x(0);
      y(0);
      lx?.(0);
      ly?.(0);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);
  return cloneElement(children, { ref });
}
