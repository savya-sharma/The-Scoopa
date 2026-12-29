"use client";

// ============================================================================
// CHAPTER 5 — OUR ROOTS: Jamshedpur, as a green topographic print.
//
// Half the section is the copy, half the map. The map is a vector print
// traced from REAL elevation and OpenStreetMap data (scripts/build-topo.mjs →
// public/map/jamshedpur-topo.svg): 10 m contours with index contours every
// 50 m, rivers, lakes and reservoirs, state and district boundaries and a
// graticule. Labels and the city marker are HTML over the print, positioned
// in % of the same frame (src/data/map/topo.js), so type stays crisp and
// readable at every size.
//
// The plant is PLANNED; the marker shows the CITY, not a site (stated on the
// page). Copy: data/content.js → location.
// ============================================================================
import Image from "next/image";
import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useGsap } from "@/hooks/useGsap";
import { prefersReducedMotion } from "@/lib/motion";
import Eyebrow from "@/components/ui/Eyebrow";
import { LabelPile } from "@/components/ui/ScoopLabels";
import { labelPiles, location } from "@/data/content";
import { TOPO } from "@/data/map/topo";

const at = ([x, y]) => ({ left: `${x}%`, top: `${y}%` });

export default function Location() {
  const root = useRef(null);

  // a quiet arrival, once: the print settles, the labels and marker follow
  useGsap(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap
        .timeline({ scrollTrigger: { trigger: q(".topo")[0], start: "top 78%", once: true } })
        .from(q(".topo__print"), { autoAlpha: 0, scale: 1.035, duration: 1.4, ease: "power2.out" })
        .from(q(".topo__label"), { autoAlpha: 0, duration: 0.6, stagger: 0.04, ease: "power1.out" }, 0.5)
        .from(q(".topo__ring"), { scale: 0.4, autoAlpha: 0, duration: 0.9, stagger: 0.12, ease: "back.out(1.6)", transformOrigin: "50% 50%" }, 0.7)
        .from(q(".topo__tag, .topo__word"), { autoAlpha: 0, y: 8, duration: 0.7, stagger: 0.1, ease: "power2.out" }, 1);
    },
    [],
    root,
  );

  return (
    <section ref={root} id="jamshedpur" className="roots" aria-labelledby="roots-title">
      <div className="roots__copy">
        <Eyebrow dot="#2f8a49">{location.label}</Eyebrow>
        <h2 id="roots-title" className="t-h2 roots__title">
          {location.heading}
        </h2>
        <p className="roots__text t-lead">{location.text}</p>
        <p className="roots__status">
          <span className="roots__status-dot" aria-hidden="true" />
          <span>{location.status}</span>
          <span className="roots__status-note">{location.statusNote}</span>
        </p>
        <p className="roots__note">{location.markerNote}</p>
        <LabelPile className="roots__labels" items={labelPiles.roots} />
      </div>

      <figure className="topo">
        <div className="topo__sheet" style={{ aspectRatio: `${TOPO.width} / ${TOPO.height}` }}>
          <Image
            src={TOPO.src}
            width={TOPO.width}
            height={TOPO.height}
            alt={location.mapLabel}
            className="topo__print"
            sizes="(min-width: 900px) 50vw, 100vw"
            unoptimized
          />
          <span className="topo__paper" aria-hidden="true" />

          <div className="topo__overlay" aria-hidden="true">
            {TOPO.labels.map((l) => (
              <span key={l.text} className={`topo__label topo__label--${l.kind}`} style={at(l.pos)}>
                <span style={l.rotate ? { rotate: `${l.rotate}deg` } : undefined}>
                  {l.text}
                  {l.note && <small>{l.note}</small>}
                </span>
              </span>
            ))}

            <span className="topo__word">{location.mapTag.city}</span>

            {/* the CITY of Jamshedpur (not the plant's site) */}
            <span className="topo__city" style={at(TOPO.city)}>
              <svg viewBox="-50 -50 100 100" className="topo__marker">
                <circle className="topo__ring" r="46" fill="rgb(255 248 233 / 0.6)" stroke="#2f8a49" strokeWidth="1.6" strokeDasharray="5 4" />
                <circle className="topo__ring" r="30" fill="none" stroke="#17702f" strokeWidth="4.5" />
                <circle className="topo__ring" r="7" fill="#17702f" />
              </svg>
              <span className="topo__tag">
                <span>{location.mapTag.note}</span>
                <small>{location.mapTag.sub}</small>
              </span>
            </span>
          </div>
        </div>
        <figcaption className="topo__credit">{location.mapCredit}</figcaption>
      </figure>
    </section>
  );
}
