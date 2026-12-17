// ============================================================================
// Oversized hand-drawn ribbons reaching in from both edges of the hero,
// cropped by the viewport. They frame the scene; they are drawn on with
// stroke-dashoffset (GSAP DrawSVG) and drift against the pointer
// (lib/hero/interactionAnimations.js). Stroke only: round caps and joins.
// Paths marked data-extra are left out on phones.
// ============================================================================
import { PAL } from "./ink";

export default function DecorativeStrokes() {
  return (
    <div className="hero-strokes" aria-hidden="true">
      <svg className="hero-strokes__side hero-strokes__side--left" viewBox="0 0 400 1000" preserveAspectRatio="xMinYMid meet">
        <g className="hero-strokes__drift">
          <path
            className="hero-stroke"
            stroke={PAL.pink}
            strokeWidth="26"
            d="M -90 130 C 90 112 236 214 204 338 C 174 452 38 452 54 360 C 70 266 254 300 264 452 C 276 604 120 664 62 762 C 12 848 64 940 186 1012"
          />
          <path className="hero-stroke" data-extra="" stroke={PAL.teal} strokeWidth="9" d="M -40 566 C 60 524 150 562 140 642 C 130 722 38 702 60 640 C 82 578 192 600 222 704" />
        </g>
      </svg>
      <svg className="hero-strokes__side hero-strokes__side--right" viewBox="0 0 400 1000" preserveAspectRatio="xMaxYMid meet">
        <g className="hero-strokes__drift">
          <path
            className="hero-stroke"
            stroke={PAL.yellow}
            strokeWidth="30"
            d="M 492 84 C 300 60 196 172 248 272 C 300 372 424 330 382 248 C 340 168 178 228 170 382 C 162 524 302 566 446 622"
          />
          <path className="hero-stroke" data-extra="" stroke={PAL.navy} strokeWidth="7" d="M 470 534 C 358 494 258 552 290 632 C 322 712 404 672 372 620 C 340 568 238 630 252 734" />
        </g>
      </svg>
    </div>
  );
}
