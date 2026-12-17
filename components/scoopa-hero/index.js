// Scoopa hero module — public API.
//
//   import { ScoopaHero } from './scoopa-hero';
//   <ScoopaHero />
//
// ScoopaHero is server-component friendly; ScoopaMascot is the client boundary.

export { default as ScoopaHero, SCOOPA_COLORS } from './ScoopaHero.jsx';
export { default as ScoopaMascot, MASCOT_QUALITY, MASCOT_LIGHTING } from './ScoopaMascot.jsx';
export { IDLE_CONFIG as MASCOT_ANIMATION_DEFAULTS } from './mascotAnimations.js';
export { default as ScoopaCrowd } from './ScoopaCrowd.jsx';
