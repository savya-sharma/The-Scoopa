// ============================================================================
// THE ABOUT STICKERS — a sheet of flat, die-cut-style stickers for the About
// section (AboutUs.js), drawn as SVG in Scoopa's colours and fonts:
//
//   sun       a round sun with eight pointed rays
//   squiggle  a wiggly navy line with an arrow at each end
//   smile     two dots and a turning arrow: a winking smile (teal)
//   smileDot  the same smile, yellow on a blue disc
//   power     "the power of" arched over a big SCOOP, on a yellow badge
//   swirl     an outlined teal arrow that loops back on itself
//   curl      a yellow arrow curling round in a loop
//   badge     a blue disc: words round the rim, "into joyful scoops" inside
//   arch      a blue arch: "rediscover the joy" / "in every single scoop"
//   gem       a teal diamond with two cream sparkles
//   embrace   "embrace your sweetness", slanting up
//   magic     "rediscover the magic in every scoop" on a teal tag
//   rainbow   three bands: blue, teal, yellow
//   ring      a yellow ring: "scoop • smile • repeat" round it
//
// Words: data/content.js → aboutUs.stickers. Each sticker scales to its
// box (width from CSS); the type is the site's two fonts.
// ============================================================================
import { useId } from "react";

const Y = "#ffc928"; // yellow
const B = "#1f4fd8"; // blue
const T = "#16a995"; // teal
const N = "#102d70"; // navy
const C = "#fff8e9"; // cream

const DISPLAY = { fontFamily: "var(--font-display)", fontWeight: 400 };
const BODY = { fontFamily: "var(--font-body)", fontWeight: 800 };

// an arrowhead: a rounded triangle at (x, y) pointing along (dx, dy)
function head(x, y, dx, dy, len, half) {
  const m = Math.hypot(dx, dy) || 1;
  const ux = dx / m;
  const uy = dy / m;
  const tip = [x + ux * len, y + uy * len];
  const a = [x - uy * half, y + ux * half];
  const b = [x + uy * half, y - ux * half];
  return `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${tip[0].toFixed(1)} ${tip[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}Z`;
}
// a circle as a path, starting at angle a0 (degrees, 0 = right, clockwise)
const circlePath = (cx, cy, r, a0 = -90) => {
  const t = (a0 * Math.PI) / 180;
  const x = cx + r * Math.cos(t);
  const y = cy + r * Math.sin(t);
  const xo = cx - r * Math.cos(t);
  const yo = cy - r * Math.sin(t);
  return `M${x.toFixed(2)} ${y.toFixed(2)}A${r} ${r} 0 1 1 ${xo.toFixed(2)} ${yo.toFixed(2)}A${r} ${r} 0 1 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
};
// a band between two radii over the top half (a rainbow stripe)
const band = (cx, cy, r1, r0) => `M${cx - r1} ${cy}A${r1} ${r1} 0 0 1 ${cx + r1} ${cy}L${cx + r0} ${cy}A${r0} ${r0} 0 0 0 ${cx - r0} ${cy}Z`;

// the turning-arrow smile (sticker "smile" and "smileDot")
function SmileGlyph({ fill, x = 0, y = 0, s = 1 }) {
  const cx = 56;
  const cy = 54;
  const r = 30;
  const at = (deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
  const a0 = -95;
  const a1 = 150;
  const p0 = at(a0);
  const p1 = at(a1);
  const t0 = (a0 * Math.PI) / 180;
  const t1 = (a1 * Math.PI) / 180;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
      <circle cx="17" cy="47" r="9" />
      <circle cx="31" cy="27" r="9" />
      <path d={`M${p0[0].toFixed(1)} ${p0[1].toFixed(1)}A${r} ${r} 0 1 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`} fill="none" stroke={fill} strokeWidth="15" />
      {/* the arrow at the top points back (anticlockwise); at the bottom, on round */}
      <path d={head(p0[0], p0[1], Math.sin(t0), -Math.cos(t0), 13, 13)} stroke={fill} strokeWidth="3" strokeLinejoin="round" />
      <path d={head(p1[0], p1[1], -Math.sin(t1), Math.cos(t1), 13, 13)} stroke={fill} strokeWidth="3" strokeLinejoin="round" />
    </g>
  );
}

// a four-point sparkle at (x, y), radius r
const sparkle = (x, y, r) => {
  const k = r * 0.22;
  return `M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z`;
};

const DRAW = {
  sun: () => (
    <svg viewBox="0 0 100 100">
      <g fill={Y} stroke={Y} strokeWidth="3" strokeLinejoin="round">
        <circle cx="50" cy="50" r="29" />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4 - Math.PI / 2;
          const p = (r, da) => `${(50 + r * Math.cos(a + da)).toFixed(1)} ${(50 + r * Math.sin(a + da)).toFixed(1)}`;
          return <path key={i} d={`M${p(33, -0.22)}L${p(46, 0)}L${p(33, 0.22)}Z`} />;
        })}
      </g>
    </svg>
  ),

  squiggle: () => (
    <svg viewBox="0 0 110 62">
      <g fill="none" stroke={N} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 45C21 37 30 40 27 47C24 53 16 50 20 42C26 30 30 10 41 10C52 10 51 31 53 41C55 51 61 55 65 46C69 37 75 32 85 33L95 33" />
        <path d="M88 26L96 33L89 40" />
        <path d="M9 39L14 46L22 44" />
      </g>
    </svg>
  ),

  smile: () => (
    <svg viewBox="0 0 100 100">
      <SmileGlyph fill={T} x="2" y="2" s="0.96" />
    </svg>
  ),

  smileDot: () => (
    <svg viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="48" fill={B} />
      <SmileGlyph fill={Y} x="19" y="19" s="0.62" />
    </svg>
  ),

  power: ({ id, w }) => (
    <svg viewBox="0 0 160 104">
      <defs>
        <path id={`${id}-arc`} d="M34 52A36 36 0 0 1 106 52" />
      </defs>
      <circle cx="70" cy="52" r="48" fill={Y} />
      <rect x="4" y="46" width="152" height="52" rx="22" fill={Y} />
      <text style={BODY} fontSize="13.5" fill={C} letterSpacing="0.3" textAnchor="middle">
        <textPath href={`#${id}-arc`} startOffset="50%">
          {w.top}
        </textPath>
      </text>
      <text x="80" y="86" textAnchor="middle" style={DISPLAY} fontSize="48" fill={B} stroke={Y} strokeWidth="10" strokeLinejoin="round" paintOrder="stroke" textLength="138" lengthAdjust="spacingAndGlyphs">
        {w.word}
      </text>
    </svg>
  ),

  swirl: () => {
    // one looping arrow, drawn as an outline (a teal line with a cream core)
    const d = "M14 16C24 6 52 4 62 14C70 22 66 34 56 34C48 34 46 26 52 23C58 20 62 28 56 34C46 42 14 34 8 42C4 48 20 52 42 53";
    const ends = ["M21 10L13 16L22 21", "M36 46L44 53L35 59"];
    return (
      <svg viewBox="-2 -2 80 66">
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {[d, ...ends].map((p) => <path key={p} d={p} stroke={T} strokeWidth="7.5" />)}
          {[d, ...ends].map((p) => <path key={"c" + p} d={p} stroke={C} strokeWidth="3.2" />)}
        </g>
      </svg>
    );
  },

  curl: () => (
    <svg viewBox="-2 -2 68 64">
      <g fill="none" stroke={Y} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 14C15 4 34 0 40 10C46 20 42 32 36 30C30 28 32 18 40 20C52 22 62 30 61 40C60 52 46 58 34 56C24 54 18 48 15 42" />
        <path d="M14 7L7 14L15 18" />
        <path d="M8 43L15 41L17 49" />
      </g>
    </svg>
  ),

  badge: ({ id, w }) => (
    <svg viewBox="0 0 100 100">
      <defs>
        <path id={`${id}-rim`} d={circlePath(50, 50, 38, -150)} />
      </defs>
      <circle cx="50" cy="50" r="48" fill={B} />
      <text style={BODY} fontSize="11" fill={C}>
        <textPath href={`#${id}-rim`} textLength="214" lengthAdjust="spacing">
          {`•  ${w.ring}`}
        </textPath>
      </text>
      <g transform="rotate(-10 50 50)" fill={Y} textAnchor="middle">
        <text x="47" y="40" style={BODY} fontSize="9.5">
          {w.top}
        </text>
        <text x="50" y="58" style={DISPLAY} fontSize="19">
          {w.word}
        </text>
        <text x="51" y="70" style={BODY} fontSize="10">
          {w.bottom}
        </text>
      </g>
    </svg>
  ),

  arch: ({ id, w }) => (
    <svg viewBox="0 0 124 66">
      <defs>
        <path id={`${id}-out`} d="M15 64A47 47 0 0 1 109 64" />
        <path id={`${id}-in`} d="M33 64A29 29 0 0 1 91 64" />
      </defs>
      <path d={band(62, 64, 60, 20)} fill={B} />
      <text style={BODY} fontSize="12.5" fill={C} textAnchor="middle">
        <textPath href={`#${id}-out`} startOffset="50%">
          {w.outer} <tspan fill={Y}>{w.accent}</tspan>
        </textPath>
      </text>
      <text style={BODY} fontSize="7.4" fill={C} letterSpacing="0.2" textAnchor="middle">
        <textPath href={`#${id}-in`} startOffset="50%">
          {w.inner}
        </textPath>
      </text>
    </svg>
  ),

  gem: () => (
    <svg viewBox="0 0 92 106">
      <path d="M46 6L87 54L46 100L5 54Z" fill={T} stroke={T} strokeWidth="9" strokeLinejoin="round" />
      <path d={sparkle(32, 50, 16)} fill={C} />
      <path d={sparkle(58, 70, 8.5)} fill={C} />
    </svg>
  ),

  embrace: ({ w }) => (
    <svg viewBox="0 0 170 84">
      <g transform="rotate(-9 85 42) skewX(-4)">
        <text x="12" y="28" style={BODY} fontSize="17" fill={Y}>
          {w.top}
        </text>
        <text x="12" y="43" style={BODY} fontSize="17" fill={Y}>
          {w.mid}
        </text>
        <text x="10" y="74" style={DISPLAY} fontSize="34" fill={T} textLength="150" lengthAdjust="spacingAndGlyphs">
          {w.word}
        </text>
      </g>
    </svg>
  ),

  magic: ({ w }) => (
    <svg viewBox="0 0 164 82">
      <g fill={T}>
        <rect x="12" y="2" width="112" height="26" rx="13" />
        <rect x="4" y="18" width="156" height="42" rx="16" />
        <rect x="0" y="52" width="164" height="28" rx="14" />
      </g>
      <text x="22" y="20" style={BODY} fontSize="12" fill={C}>
        {w.top}
      </text>
      <circle cx="115" cy="15.5" r="4" fill={Y} />
      <text x="82" y="61" textAnchor="middle" style={DISPLAY} fontSize="44" fill={Y} textLength="112" lengthAdjust="spacingAndGlyphs">
        {w.word}
      </text>
      <text x="8" y="72" style={BODY} fontSize="10.5" fill={C}>
        {w.left}
      </text>
      <text x="156" y="72" textAnchor="end" style={BODY} fontSize="10.5" fill={C}>
        {w.right}
      </text>
    </svg>
  ),

  rainbow: () => (
    <svg viewBox="0 0 124 64">
      <path d={band(62, 63, 60, 47)} fill={B} />
      <path d={band(62, 63, 43, 30)} fill={T} />
      <path d={band(62, 63, 26, 13)} fill={Y} />
    </svg>
  ),

  ring: ({ id, w }) => (
    <svg viewBox="0 0 100 100">
      <defs>
        <path id={`${id}-rim`} d={circlePath(50, 50, 37.5, -130)} />
      </defs>
      <path d={`${circlePath(50, 50, 48)}${circlePath(50, 50, 27)}`} fill={Y} fillRule="evenodd" />
      <text style={BODY} fontSize="12" fill={B}>
        <textPath href={`#${id}-rim`} textLength="226" lengthAdjust="spacing">
          {w.map((x) => `•  ${x}  `).join("")}
        </textPath>
      </text>
    </svg>
  ),
};

export function Sticker({ name, words, className = "" }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const draw = DRAW[name];
  if (!draw) return null;
  return (
    <span className={`about-sticker about-sticker--${name} ${className}`} aria-hidden="true">
      <span className="about-sticker__in">{draw({ id: `st${id}`, w: words?.[name] })}</span>
    </span>
  );
}
