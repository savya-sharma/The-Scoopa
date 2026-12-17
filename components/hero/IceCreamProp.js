// ============================================================================
// The oversized Scoopa tub, the strawberry scoop hiding in it, and the
// little hand-drawn effects of its surprise (motion strokes, droplets,
// stars, dust).
//
// The tub's pivot is the middle of its base (it squashes and tilts from the
// floor). The scoop is drawn between the tub's opening and its front wall,
// so it can rise out of it. Joints: components/hero/rigs.js → TUB.
// ============================================================================
import { Joint, PAL } from "./ink";
import { TUB } from "./rigs";

const J = (props) => <Joint sk={TUB} {...props} />;

const WALL = "M -124 -164 C -116 -104 -106 -50 -100 -4 C -40 5 40 5 100 -4 C 106 -50 116 -104 124 -164 C 124 -145 -124 -145 -124 -164 Z";

// the cream band dripping down from the rim
const DRIPS =
  "M -124 -152 C -124 -133 124 -133 124 -152 L 121 -128 C 116 -118 108 -116 104 -124 C 98 -136 88 -132 84 -114 C 81 -100 70 -100 68 -114 C 66 -126 56 -128 50 -118 C 44 -108 34 -110 32 -120 C 30 -128 20 -128 16 -114 C 12 -98 0 -97 -2 -112 C -4 -124 -14 -126 -18 -118 C -22 -110 -32 -110 -34 -120 C -36 -128 -46 -128 -50 -116 C -54 -103 -66 -103 -68 -116 C -70 -128 -80 -130 -84 -122 C -88 -114 -98 -114 -102 -122 C -106 -128 -114 -128 -118 -124 Z";

// sprinkles on the scoop: x, y, angle, colour
const SPRINKLES = [
  [-40, -42, 30, PAL.yellow],
  [-12, -60, -20, PAL.teal],
  [20, -54, 50, PAL.navy],
  [46, -32, -30, PAL.cream],
  [-56, -12, 70, PAL.orange],
  [6, -30, 10, PAL.yellow],
  [34, -8, -60, PAL.teal],
  [-24, -20, 40, PAL.cream],
  [-30, -64, -64, PAL.orange],
  [52, -56, 20, PAL.yellow],
];

function Scoop() {
  return (
    <>
      <path
        fill={PAL.pinkSoft}
        d="M -74 18 C -84 -30 -46 -78 0 -78 C 46 -78 84 -30 74 18 C 72 30 64 34 60 26 C 56 20 50 24 48 34 C 46 50 34 54 32 40 C 30 28 22 30 18 36 C 12 44 2 44 -2 36 C -6 28 -14 30 -18 40 C -22 56 -38 56 -38 40 C -38 32 -44 26 -52 30 C -60 34 -70 30 -74 18 Z"
      />
      <path className="l" stroke={PAL.pinkDeep} d="M -62 10 C -40 20 -10 22 10 18 M 30 14 C 44 12 56 8 64 2" />
      <path className="hs-gloss" fill="none" stroke="#fff" strokeWidth="6" opacity="0.85" d="M -48 -40 C -40 -54 -26 -62 -14 -64" />
      {SPRINKLES.map(([x, y, r, c], i) => (
        <rect key={i} className="sprinkle" fill={c} x="-6.5" y="-2.4" width="13" height="4.8" rx="2.4" transform={`translate(${x} ${y}) rotate(${r})`} />
      ))}
    </>
  );
}

export function Tub({ scoopLabel }) {
  return (
    <J n="body" part="ice-cream-tub">
      <ellipse className="n hs-shadow" fill={PAL.shadow} cx="0" cy="2" rx="148" ry="13" />
      {/* the opening, then the scoop inside, then the front wall over it */}
      <ellipse fill="#b83a6f" cx="0" cy="-164" rx="124" ry="14" />
      <path className="n" fill="#9c2c5c" d="M -112 -158 C -60 -170 60 -170 112 -158 C 60 -155 -60 -155 -112 -158 Z" />
      <J n="scoop" part="ice-cream-scoop" className="hs-scoop" role="button" tabIndex={0} aria-label={scoopLabel}>
        <Scoop />
      </J>
      <clipPath id="tub-wall">
        <path d={WALL} />
      </clipPath>
      <path fill={PAL.teal} d={WALL} />
      <g clipPath="url(#tub-wall)">
        <path fill={PAL.cream} d={DRIPS} />
        <path fill={PAL.pink} d="M -110 -26 C -40 -18 40 -18 110 -26 L 110 10 L -110 10 Z" />
        <path className="l" d="M -20 -150 C -30 -110 -34 -70 -30 -30" opacity="0.4" />
      </g>
      <path fill="none" d={WALL} />
      {/* the label */}
      <g transform="rotate(-3 0 -62)">
        <path fill={PAL.navy} d="M -64 -66 C -68 -88 -34 -94 0 -92 C 34 -94 68 -88 64 -66 C 68 -44 54 -32 0 -32 C -54 -32 -68 -44 -64 -66 Z" />
        <text className="hs-brand" x="0" y="-50" textAnchor="middle" fill={PAL.cream}>
          SCOOPA
        </text>
        <path className="n" fill={PAL.yellow} d="M 50 -82 C 51 -77 52 -76 57 -75 C 52 -74 51 -73 50 -68 C 49 -73 48 -74 43 -75 C 48 -76 49 -77 50 -82 Z" />
      </g>
      {/* the rim */}
      <path fill={PAL.cream} d="M -127 -164 C -127 -144 127 -144 127 -164 L 125 -151 C 125 -131 -125 -131 -125 -151 Z" />
    </J>
  );
}

// four-pointed hand-drawn star
const STAR = "M 0 -14 C 2 -4 4 -2 14 0 C 4 2 2 4 0 14 C -2 4 -4 2 -14 0 C -4 -2 -2 -4 0 -14 Z";
const STARS = [
  { x: 498, y: 198, s: 1, c: PAL.yellow },
  { x: 716, y: 212, s: 0.8, c: PAL.teal },
  { x: 612, y: 128, s: 0.62, c: PAL.pink },
  { x: 522, y: 330, s: 0.55, c: PAL.orange },
  { x: 684, y: 150, s: 0.45, c: PAL.yellow },
];
const DROP = "M 0 -7 C 4 -2 6 2 6 5 C 6 9 3 11 0 11 C -3 11 -6 9 -6 5 C -6 2 -4 -2 0 -7 Z";

export function ScoopFx() {
  return (
    <g className="hs-fx" aria-hidden="true">
      {/* motion strokes either side of the scoop's flight */}
      <path className="l hs-trail" d="M 520 404 C 506 362 510 322 528 290" />
      <path className="l hs-trail" d="M 682 404 C 696 362 692 322 674 290" />
      <path className="l hs-trail" d="M 548 336 C 541 314 543 294 552 278" />
      <path className="l hs-trail" d="M 654 336 C 661 314 659 294 650 278" />
      <g transform="translate(600 430)">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} className="hs-drop" fill={i % 2 ? PAL.pink : PAL.pinkSoft} d={DROP} />
        ))}
      </g>
      {STARS.map((s, i) => (
        <g key={i} transform={`translate(${s.x} ${s.y}) scale(${s.s})`}>
          <path className="hs-star" fill={s.c} d={STAR} />
        </g>
      ))}
      {/* dust from the tub landing */}
      {[-150, -128, 128, 150].map((x, i) => (
        <circle key={i} className="hs-dust" fill={PAL.cream} cx={600 + x} cy={580 - (i % 2) * 8} r={i % 2 ? 7 : 10} />
      ))}
    </g>
  );
}
