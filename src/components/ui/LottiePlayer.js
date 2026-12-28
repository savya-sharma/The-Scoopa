"use client";

// ============================================================================
// LottiePlayer — plays one Lottie animation (public/lottie/*.json, built by
// scripts/build-lottie.mjs) with lottie-web's light SVG player.
//
// The player and the JSON load only on the client, after the page has
// painted, and only when the element is actually shown (a copy hidden by
// CSS on this screen size never loads).
//
// Each file says where its entrance ends with a "loop" marker: start() plays
// the entrance once, then loops the rest seamlessly. A file whose loop marker
// is 0 just loops from `offset`.
//
//   <LottiePlayer src="/lottie/mk-drop.json" onReady={(api) => …} />
//   api.start()   play the entrance, then the loop
//   api.pause()   / api.resume()  (e.g. while off screen)
//   api.still()   show the resting frame and stop (reduced motion)
//
// Without onReady it starts by itself (or rests, if motion is reduced).
// ============================================================================
import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";

let playerPromise = null;
const loadPlayer = () => (playerPromise ??= import("lottie-web/build/player/esm/lottie_light.min.js").then((m) => m.default));

// each file is fetched once; every player parses its own copy (lottie-web
// writes into the data it's given, so copies can't be shared)
const files = new Map();
const loadFile = (src) => {
  if (!files.has(src)) files.set(src, fetch(src).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`${src}: ${r.status}`)))));
  return files.get(src);
};

const marker = (data, name) => data.markers?.find((m) => m.cm === name)?.tm ?? 0;

export default function LottiePlayer({ src, className = "", onReady, offset = 0, label }) {
  const host = useRef(null);
  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  useEffect(() => {
    const el = host.current;
    if (!el || el.getClientRects().length === 0) return; // hidden on this screen
    let anim = null;
    let dead = false;
    Promise.all([loadPlayer(), loadFile(src)])
      .then(([lottie, text]) => {
        if (dead) return;
        const data = JSON.parse(text);
        const loopAt = marker(data, "loop");
        const stillAt = marker(data, "still");
        const end = data.op - data.ip;
        anim = lottie.loadAnimation({
          container: el,
          renderer: "svg",
          loop: false,
          autoplay: false,
          animationData: data,
          rendererSettings: { preserveAspectRatio: "xMidYMid meet", progressiveLoad: false, hideOnTransparent: true },
        });
        anim.setSubframe(false); // the files are drawn at 30 fps: no need to redraw at 60
        let started = false;
        let paused = false;
        const loop = () => {
          anim.loop = true;
          anim.playSegments([loopAt, end], true);
          if (paused) anim.pause();
        };
        const api = {
          start() {
            if (started) return;
            started = true;
            if (loopAt > 0) {
              anim.addEventListener("complete", function onDone() {
                anim.removeEventListener("complete", onDone);
                loop();
              });
              anim.playSegments([0, loopAt], true);
            } else {
              anim.loop = true;
              anim.goToAndPlay(offset % end, true);
            }
            if (paused) anim.pause();
          },
          pause() {
            paused = true;
            anim.pause();
          },
          resume() {
            paused = false;
            if (started) anim.play();
          },
          still() {
            started = true;
            anim.goToAndStop(stillAt, true);
          },
        };
        anim.goToAndStop(0, true); // the entrance's first frame: nothing on show yet
        el.classList.add("is-loaded");
        if (readyRef.current) readyRef.current(api);
        else if (prefersReducedMotion()) api.still();
        else api.start();
      })
      .catch(() => {}); // a missing animation leaves its space empty, never breaks the page
    return () => {
      dead = true;
      anim?.destroy();
    };
  }, [src, offset]);

  return <div ref={host} className={`lottie ${className}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}
