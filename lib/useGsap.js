"use client";

// useGsap: run GSAP setup code scoped to a component, and revert every tween,
// timeline, ScrollTrigger and SplitText it created when the component
// unmounts or its dependencies change (no leaks, no duplicate timelines in
// React's double-mounting dev mode).
//
//   const root = useRef(null);
//   useGsap((ctx) => { gsap.to(".thing", { … }); return () => extraCleanup(); }, [dep], root);
//
// Selector text inside the callback is scoped to `root`.
import { useEffect, useLayoutEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function useGsap(setup, deps = [], scope) {
  const setupRef = useRef(setup);
  setupRef.current = setup;
  useIsoLayoutEffect(() => {
    let extra;
    const ctx = gsap.context((self) => {
      extra = setupRef.current(self);
    }, scope?.current || undefined);
    return () => {
      if (typeof extra === "function") extra();
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
