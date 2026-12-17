// ============================================================================
// "A little scoop of happiness": the illustrated scene of the hero, one SVG.
//
// Layers, back to front:
//   ground line · Tomi's body · Bea's body · the tub (with the scoop inside)
//   · Tomi's near arm · Bea's near arm (so hands can hold the tub) · effects
//
// The markup is the scene at rest, as it looks when the story is over.
// lib/hero/heroScene.js brings it to life.
// ============================================================================
import { forwardRef } from "react";
import CharacterOne from "./CharacterOne";
import CharacterTwo from "./CharacterTwo";
import { ScoopFx, Tub } from "./IceCreamProp";
import { SCENE } from "./rigs";

const HeroScene = forwardRef(function HeroScene({ copy }, ref) {
  return (
    <svg ref={ref} className="hero-scene" viewBox={`0 0 ${SCENE.w} ${SCENE.h}`} role="group" aria-label={copy.sceneLabel}>
      <path className="l hs-ground" d="M 150 592 C 300 588 420 594 560 590.5 M 590 591 C 760 588 900 594 1050 590" />
      <CharacterOne />
      <CharacterTwo />
      <Tub scoopLabel={copy.scoopLabel} />
      <CharacterOne layer="front" />
      <CharacterTwo layer="front" />
      <ScoopFx />
      {/* the characters, as buttons: tap one to say hello */}
      <g className="hs-hit" data-hit="tomi" role="button" tabIndex={0} aria-label={copy.tomiLabel}>
        <rect x="372" y="176" width="130" height="414" rx="40" />
      </g>
      <g className="hs-hit" data-hit="bea" role="button" tabIndex={0} aria-label={copy.beaLabel}>
        <rect x="744" y="236" width="118" height="354" rx="40" />
      </g>
    </svg>
  );
});

export default HeroScene;
