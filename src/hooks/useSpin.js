"use client";

// useSpin — drag (mouse, pen or touch) to spin a product, with inertia.
// Horizontal drags spin; vertical swipes still scroll the page on touch
// (touch-action: pan-y). Arrow keys spin it too when it has focus.
//
//   const spin = useSpin(areaRef, { onAngle(angle, velocity) {…}, onFling(v) {…}, idle: 8 })
//   spin.kick(360) — a programmatic spin (e.g. on entrance)
//
// idle: degrees per second of gentle auto-rotation (0 = none; off with
// reduced motion). Angle is unbounded (renderers wrap it themselves).
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";

export function useSpin(areaRef, { onAngle, onFling, idle = 0, enabled = true, sensitivity = 0.55 } = {}) {
  const api = useRef({ kick: () => {}, angle: 0 });
  const cb = useRef({ onAngle, onFling });
  cb.current = { onAngle, onFling };

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const reduce = prefersReducedMotion();
    let angle = 0;
    let vel = 0; // deg/s
    let dragging = false;
    let lastX = 0;
    let lastT = 0;
    let startX = 0;
    let startY = 0;
    let decided = false;
    let horizontal = false;
    let hovering = false;
    let flung = false;
    const idleSpeed = reduce ? 0 : idle;

    const emit = () => cb.current.onAngle?.(angle, vel);
    emit();

    const tick = (_, dtMs) => {
      const dt = Math.min(0.05, dtMs / 1000);
      if (!dragging) {
        // inertia decays towards the idle drift
        const target = hovering ? 0 : idleSpeed;
        vel += (target - vel) * Math.min(1, dt * 2.2);
        if (Math.abs(vel) > 0.01) {
          angle += vel * dt;
          emit();
        }
      }
    };
    gsap.ticker.add(tick);

    if (!enabled) {
      return () => gsap.ticker.remove(tick);
    }

    const down = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true;
      decided = e.pointerType === "mouse";
      horizontal = e.pointerType === "mouse";
      startX = lastX = e.clientX;
      startY = e.clientY;
      lastT = performance.now();
      vel = 0;
      flung = false;
      if (e.pointerType === "mouse") area.setPointerCapture?.(e.pointerId);
      area.classList.add("is-dragging");
    };
    const move = (e) => {
      if (!dragging) return;
      if (!decided) {
        const dx = Math.abs(e.clientX - startX);
        const dy = Math.abs(e.clientY - startY);
        if (dx + dy < 6) return;
        decided = true;
        horizontal = dx > dy;
        if (!horizontal) {
          dragging = false;
          area.classList.remove("is-dragging");
          return;
        }
        area.setPointerCapture?.(e.pointerId);
      }
      const now = performance.now();
      const dx = e.clientX - lastX;
      const dt = Math.max(1, now - lastT) / 1000;
      angle += dx * sensitivity;
      vel = vel * 0.6 + ((dx * sensitivity) / dt) * 0.4;
      lastX = e.clientX;
      lastT = now;
      emit();
    };
    const up = () => {
      if (!dragging) return;
      dragging = false;
      area.classList.remove("is-dragging");
      vel = Math.max(-1800, Math.min(1800, vel));
      if (!flung && Math.abs(vel) > 500) {
        flung = true;
        cb.current.onFling?.(vel);
      }
    };
    const key = (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        vel += e.key === "ArrowRight" ? 420 : -420;
      }
    };
    const enter = () => (hovering = true);
    const leave = () => (hovering = false);

    area.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    area.addEventListener("keydown", key);
    area.addEventListener("pointerenter", enter);
    area.addEventListener("pointerleave", leave);

    api.current.kick = (deg = 360) => {
      if (reduce) return;
      vel += deg * 2.2;
    };

    return () => {
      gsap.ticker.remove(tick);
      area.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      area.removeEventListener("keydown", key);
      area.removeEventListener("pointerenter", enter);
      area.removeEventListener("pointerleave", leave);
    };
  }, [areaRef, idle, enabled, sensitivity]);

  return api.current;
}
