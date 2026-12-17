"use client";

// ============================================================================
// CHAPTER 5 — OUR ROOTS: Jamshedpur, told as an aerial journey.
//
// Pinned while you scroll (larger screens, WebGL2). 3D from the first frame
// (components/map/terrainScene.js, loaded as you approach):
//   1. India as terrain, from an elevated aerial camera that drifts gently;
//      its outline draws on
//   2. the camera glides east; Jharkhand is outlined and highlighted
//   3. it descends towards Jamshedpur; rivers draw in and the Subarnarekha
//      starts to flow; the marker and an illustrative focus ring appear
//   4. the story card and photo settle in
// Phones, no WebGL2 or reduced motion: a still of the finished view
// (public/terrain/jamshedpur-still.webp) with the same copy, no pinning.
//
// The plant is PLANNED; the marker shows the CITY, not a site (both stated
// on the page). Copy: data/content.js → location.
// ============================================================================
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { useGsap } from "@/lib/useGsap";
import { prefersReducedMotion } from "@/lib/motion";
import { onAppReady } from "@/lib/appState";
import Eyebrow from "@/components/ui/Eyebrow";
import Photo from "@/components/ui/Photo";
import { location } from "@/data/content";

const STILL = { src: "/terrain/jamshedpur-still.webp", width: 1600, height: 1000 };

const stepAt = (p) => (p < 0.2 ? 0 : p < 0.44 ? 1 : p < 0.62 ? 2 : 3);

function canRun3D() {
  if (prefersReducedMotion()) return false;
  if (!window.matchMedia("(min-width: 900px) and (min-height: 560px)").matches) return false;
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

export default function Location() {
  const root = useRef(null);
  const canvas = useRef(null);
  const overlay = useRef(null);
  const scene = useRef(null);
  const progress = useRef(0);
  const [mode, setMode] = useState("pending"); // pending | 3d | still
  const [step, setStep] = useState(0);
  const [loaded, setLoaded] = useState(false);

  // 3D or the still, re-decided when the window crosses the breakpoint
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 900px) and (min-height: 560px)");
    const decide = () => setMode(canRun3D() ? "3d" : "still");
    decide();
    mq.addEventListener("change", decide);
    return () => mq.removeEventListener("change", decide);
  }, []);

  // load the 3D terrain in a quiet moment after the loader (or as soon as
  // the chapter is near, if that comes first): building it — WebGL setup,
  // textures, first draw — takes a few hundred ms, which must not land in
  // the middle of someone scrolling towards it
  useEffect(() => {
    if (mode !== "3d") return;
    let alive = true;
    let instance = null;
    let started = false;
    let idleTimer;
    let onScreen = false;
    const start = async () => {
      if (started || !alive) return;
      started = true;
      io.disconnect();
      clearTimeout(idleTimer);
      try {
        const { createTerrainScene } = await import("@/components/map/terrainScene");
        if (!alive) return;
        instance = await createTerrainScene({ canvas: canvas.current, overlay: overlay.current });
        if (!alive) return instance.destroy();
        scene.current = instance;
        instance.setProgress(progress.current);
        // it drew its first frame while building (shaders compiled); now
        // it rests until the chapter is actually on screen
        requestAnimationFrame(() => requestAnimationFrame(() => alive && !onScreen && instance.pause(true)));
        setLoaded(true);
      } catch (err) {
        if (process.env.NODE_ENV !== "production") console.warn("[Scoopa] terrain failed, using the still:", err);
        if (alive) setMode("still");
      }
    };
    const io = new IntersectionObserver(([e]) => e.isIntersecting && start(), { rootMargin: "150% 0px" });
    io.observe(root.current);
    const offReady = onAppReady(() => {
      idleTimer = setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 3000 }) : start()), 2500);
    });
    // render only while the map is on screen (not tied to the pin: the
    // scrub keeps easing after the pin ends, and those last frames must draw)
    const seen = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      scene.current?.pause(!onScreen);
    });
    seen.observe(root.current);
    const onResize = () => scene.current?.resize();
    window.addEventListener("resize", onResize);
    return () => {
      alive = false;
      clearTimeout(idleTimer);
      offReady();
      io.disconnect();
      seen.disconnect();
      window.removeEventListener("resize", onResize);
      scene.current?.destroy();
      scene.current = null;
    };
  }, [mode]);

  // the pinned, scrubbed story
  useGsap(
    () => {
      if (mode !== "3d") return;
      const q = gsap.utils.selector(root);
      const master = gsap.timeline({
        paused: true,
        defaults: { ease: "none" },
        onUpdate() {
          const p = this.progress();
          progress.current = p;
          scene.current?.setProgress(p);
          const s = stepAt(p);
          setStep((cur) => (cur === s ? cur : s));
        },
      });
      // the camera path lives in the scene (driven by progress); here: the
      // story card near the end (positions are fractions of the story)
      master
        .fromTo(q(".roots__card"), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.08, ease: "power2.out" }, 0.76)
        .to({}, { duration: 0.16 }, 0.84);

      const st = ScrollTrigger.create({
        trigger: q(".roots__stage")[0],
        start: "top top",
        // ~4 screens: room for each stage (India, Jharkhand, Jamshedpur, the
        // story) without a needlessly long pin. A short scrub smooths fast
        // scrolling while keeping the camera tied to the scroll.
        end: "+=400%",
        pin: true,
        scrub: 0.8,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        animation: master,
      });
      // a pin adds scroll length: every trigger created before it (further
      // down the page too) must be re-measured, in page order
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
      return () => st.kill();
    },
    [mode],
    root,
  );

  const is3D = mode === "3d";

  return (
    <section ref={root} id="jamshedpur" className={`roots roots--${mode}`} aria-labelledby="roots-title">
      <div className="roots__stage">
        {is3D && (
          <>
            <canvas ref={canvas} className="roots__canvas" role="img" aria-label={location.mapLabel} />
            {!loaded && <p className="roots__loading eyebrow">Loading terrain…</p>}
            <div ref={overlay} className="roots__labels" aria-hidden="true">
              <span className="tlabel tlabel--country" data-anchor="india">
                <span>India</span>
              </span>
              <span className="tlabel tlabel--state" data-anchor="state">
                <span>{location.placeLabels.state}</span>
              </span>
              <span className="tlabel tlabel--small" data-anchor="capital">
                <span>{location.placeLabels.capital}</span>
              </span>
              <span className="tlabel tlabel--river" data-anchor="river">
                <span>{location.placeLabels.river}</span>
              </span>
              <span className="tmarker" data-anchor="city">
                <span className="tmarker__pin">
                  <svg viewBox="0 0 40 40" aria-hidden="true">
                    <path d="M20 33 12 17h16Z" fill="#FFC928" stroke="#102D70" strokeWidth="2.5" strokeLinejoin="round" />
                    <circle cx="20" cy="13.5" r="7.5" fill="#F65A9A" stroke="#102D70" strokeWidth="2.5" />
                  </svg>
                </span>
                <span className="tmarker__label">
                  {location.placeLabels.city}
                  <small>Illustrative marker</small>
                </span>
              </span>
            </div>
          </>
        )}

        {mode === "still" && (
          <div className="roots__still">
            <Image src={STILL.src} width={STILL.width} height={STILL.height} alt={location.mapLabel} sizes="100vw" />
          </div>
        )}

        <div className="roots__copy">
          <Eyebrow dot="var(--teal)">{location.label}</Eyebrow>
          <h2 id="roots-title" className="t-h2 roots__title">
            {location.heading}
          </h2>
          {is3D && (
            <>
              <p className="roots__caption t-lead" aria-live="polite">
                {location.steps[step].caption}
              </p>
              <ol className="roots__steps" aria-hidden="true">
                {location.steps.map((s, i) => (
                  <li key={s.key} className={i <= step ? "is-on" : ""}>
                    {s.label}
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>

        <aside className="roots__card" aria-label="About the planned plant">
          <Photo photo={location.photo} ratio="16/10" className="roots__photo" sizes="(max-width: 900px) 90vw, 26vw">
            <svg viewBox="0 0 400 250" className="roots__photo-art" aria-hidden="true">
              <path d="M0 190h400" stroke="currentColor" strokeWidth="3" fill="none" opacity="0.5" />
              <path d="M30 190v-60h40v60M90 190v-95h50v95M160 190v-50h30v50M210 190v-115h60v115M290 190v-70h40v70M345 190v-45h30v45" stroke="currentColor" strokeWidth="3" fill="none" strokeLinejoin="round" />
              <circle cx="320" cy="60" r="24" fill="none" stroke="var(--orange)" strokeWidth="3" />
            </svg>
          </Photo>
          <p className="roots__text">{location.text}</p>
          <p className="roots__status">
            <span className="roots__status-dot" aria-hidden="true" />
            <span>{location.status}</span>
            <span className="roots__status-note">{location.statusNote}</span>
          </p>
          <p className="roots__note">{location.markerNote}</p>
        </aside>

        <p className="roots__credit">{location.mapCredit}</p>
      </div>
    </section>
  );
}
