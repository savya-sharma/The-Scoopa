// ============================================================================
// THE FLAVOUR STICKERS — the Flavours section's (Products.js) flat stickers,
// drawn as SVG after the reference sheets, the words made
// Scoopa's (data/content.js → productsSection.stickers):
//
// Stickers (each with a cream die-cut edge, so the yellow ones still read
// on the section's yellow):
//   time     a wavy yellow tag: "it's SCOOP time"
//   sun      an orange disc: SCOOP round the top, a pink sun, "in the sun"
//   fun      a lilac scalloped cloud: "SCOOP & FUN"
//   mood     a wavy orange tag: "GOOD SCOOPS & GOOD MOOD"
//   love     a wavy green badge: "WE ♥ SCOOP"
//   happy    a lilac disc: "SCOOP OUT", a smiley, "be happy"
//   weekend  a yellow disc: "WEEKEND", a cup of ice cream, "scoops"
// ============================================================================
import { useId } from "react";

const YEL = "#f8e646";
const ORA = "#ff6a1f";
const LIL = "#f29cf2";
const GRN = "#1d7a46";
const CREAM = "#fff8e9";

const DISPLAY = { fontFamily: "var(--font-display)", fontWeight: 400 };
const BOLD = { fontFamily: "var(--font-body)", fontWeight: 800 };

const f1 = (v) => v.toFixed(1);
const closed = (pts) => `M${pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join("L")}Z`;

// a rounded rectangle whose edges ripple (amp, one wave every `wave` px)
function wavyRect(x, y, w, h, r, amp, wave) {
  const seg = [
    [w - 2 * r, (s) => [x + r + s, y], [0, -1]],
    [(Math.PI / 2) * r, (s) => { const a = -Math.PI / 2 + s / r; return [x + w - r + r * Math.cos(a), y + r + r * Math.sin(a)]; }, null],
    [h - 2 * r, (s) => [x + w, y + r + s], [1, 0]],
    [(Math.PI / 2) * r, (s) => { const a = s / r; return [x + w - r + r * Math.cos(a), y + h - r + r * Math.sin(a)]; }, null],
    [w - 2 * r, (s) => [x + w - r - s, y + h], [0, 1]],
    [(Math.PI / 2) * r, (s) => { const a = Math.PI / 2 + s / r; return [x + r + r * Math.cos(a), y + h - r + r * Math.sin(a)]; }, null],
    [h - 2 * r, (s) => [x, y + h - r - s], [-1, 0]],
    [(Math.PI / 2) * r, (s) => { const a = Math.PI + s / r; return [x + r + r * Math.cos(a), y + r + r * Math.sin(a)]; }, null],
  ];
  const total = seg.reduce((t, s) => t + s[0], 0);
  const n = Math.round(total / wave); // whole waves round the edge
  const k = (2 * Math.PI * n) / total;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const pts = [];
  let at = 0;
  for (const [len, pos, norm] of seg) {
    for (let s = 0; s < len; s += 2) {
      const [px, py] = pos(s);
      let [nx, ny] = norm || [px - cx, py - cy];
      const m = Math.hypot(nx, ny) || 1;
      const o = amp * Math.sin(k * (at + s));
      pts.push([px + (nx / m) * o, py + (ny / m) * o]);
    }
    at += len;
  }
  return closed(pts);
}

// a circle whose radius follows fn(θ)
const polar = (cx, cy, fn, steps = 240) =>
  closed(Array.from({ length: steps }, (_, i) => {
    const t = (i / steps) * Math.PI * 2;
    const r = fn(t);
    return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
  }));

// arcs for lettering: over the top (reads left to right, letters outside the
// line) and under the bottom (left to right, letters inside it)
const topArc = (cx, cy, r) => `M${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx + r} ${cy}`;
const bottomArc = (cx, cy, r) => `M${cx - r} ${cy}A${r} ${r} 0 0 0 ${cx + r} ${cy}`;

function ArcText({ id, d, size, fill, children, style = BOLD, spacing = 1.5 }) {
  return (
    <>
      <path id={id} d={d} fill="none" />
      <text fontSize={size} fill={fill} style={style} letterSpacing={spacing} textAnchor="middle">
        <textPath href={`#${id}`} startOffset="50%">
          {children}
        </textPath>
      </text>
    </>
  );
}

// the die-cut: the shape drawn fat in cream behind itself
const Cut = ({ d, fill }) => (
  <>
    <path d={d} fill={CREAM} stroke={CREAM} strokeWidth="14" strokeLinejoin="round" />
    <path d={d} fill={fill} />
  </>
);

const heart = (cx, cy, s) =>
  `M${cx} ${cy + 22 * s}C${cx - 34 * s} ${cy + 2 * s} ${cx - 30 * s} ${cy - 24 * s} ${cx - 13 * s} ${cy - 24 * s}C${cx - 5 * s} ${cy - 24 * s} ${cx - 1 * s} ${cy - 18 * s} ${cx} ${cy - 14 * s}C${cx + 1 * s} ${cy - 18 * s} ${cx + 5 * s} ${cy - 24 * s} ${cx + 13 * s} ${cy - 24 * s}C${cx + 30 * s} ${cy - 24 * s} ${cx + 34 * s} ${cy + 2 * s} ${cx} ${cy + 22 * s}Z`;

const STICKERS = {
  time: ({ w }) => (
    <svg viewBox="0 0 300 170">
      <Cut d={wavyRect(16, 18, 268, 134, 16, 4.5, 22)} fill={YEL} />
      <g fill={ORA}>
        <text x="52" y="62" fontSize="26" style={BOLD}>{w.top}</text>
        <text x="146" y="104" fontSize="58" style={DISPLAY} textAnchor="middle">{w.word}</text>
        <text x="252" y="138" fontSize="26" style={BOLD} textAnchor="end">{w.bottom}</text>
      </g>
    </svg>
  ),
  sun: ({ id, w }) => (
    <svg viewBox="0 0 220 220">
      <Cut d={polar(110, 110, () => 96)} fill={ORA} />
      <ArcText id={`${id}t`} d={topArc(110, 110, 62)} size={31} fill={LIL}>{w.top}</ArcText>
      <g fill={LIL} stroke={LIL}>
        <circle cx="110" cy="110" r="15" stroke="none" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return <line key={i} x1={110 + 21 * Math.cos(a)} y1={110 + 21 * Math.sin(a)} x2={110 + 32 * Math.cos(a)} y2={110 + 32 * Math.sin(a)} strokeWidth="5.5" strokeLinecap="round" />;
        })}
      </g>
      <ArcText id={`${id}b`} d={bottomArc(110, 110, 66)} size={27} fill={LIL}>{w.bottom}</ArcText>
    </svg>
  ),
  fun: ({ w }) => (
    <svg viewBox="0 0 230 230">
      <Cut d={polar(115, 115, (t) => 84 + 13 * Math.abs(Math.sin((9 * t) / 2)))} fill={LIL} />
      <text x="115" y="94" fontSize="36" fill={GRN} style={BOLD} textAnchor="middle" letterSpacing="1">{w.top}</text>
      <text x="78" y="166" fontSize="70" fill={LIL} stroke={GRN} strokeWidth="3.5" paintOrder="stroke" style={DISPLAY} textAnchor="middle">&amp;</text>
      <text x="150" y="150" fontSize="40" fill={GRN} style={BOLD} textAnchor="middle">{w.word}</text>
    </svg>
  ),
  mood: ({ w }) => (
    <svg viewBox="0 0 320 170">
      <Cut d={wavyRect(16, 20, 288, 130, 12, 5, 18)} fill={ORA} />
      <g fill={YEL} style={BOLD} fontSize="30" textAnchor="middle" letterSpacing="0.5">
        <text x="160" y="68">{w.top}</text>
        <text x="160" y="130">{w.bottom}</text>
      </g>
      {/* the ampersand between the lines */}
      <text x="160" y="105" fontSize="36" fill={LIL} style={DISPLAY} textAnchor="middle">&amp;</text>
    </svg>
  ),
  love: ({ w }) => (
    <svg viewBox="0 0 220 220">
      <Cut d={polar(110, 110, (t) => 90 + 6 * Math.cos(13 * t))} fill={GRN} />
      <g fill={YEL} style={BOLD} textAnchor="middle" letterSpacing="1">
        <text x="110" y="74" fontSize="32">{w.top}</text>
        <path d={heart(110, 110, 1.05)} />
        <text x="110" y="166" fontSize="31">{w.word}</text>
      </g>
    </svg>
  ),
  happy: ({ id, w }) => (
    <svg viewBox="0 0 220 220">
      <Cut d={polar(110, 110, () => 96)} fill={LIL} />
      <ArcText id={`${id}t`} d={topArc(110, 110, 63)} size={26} fill={ORA}>{w.top}</ArcText>
      <circle cx="110" cy="110" r="30" fill={ORA} />
      <circle cx="99" cy="102" r="4.5" fill={LIL} />
      <circle cx="121" cy="102" r="4.5" fill={LIL} />
      <path d="M95 115Q110 131 125 115" fill="none" stroke={LIL} strokeWidth="5" strokeLinecap="round" />
      <ArcText id={`${id}b`} d={bottomArc(110, 110, 67)} size={29} fill={ORA} spacing={0.5}>{w.bottom}</ArcText>
    </svg>
  ),
  weekend: ({ id, w }) => (
    <svg viewBox="0 0 220 220">
      <Cut d={polar(110, 110, () => 96)} fill={YEL} />
      <ArcText id={`${id}t`} d={topArc(110, 110, 62)} size={28} fill={GRN}>{w.top}</ArcText>
      <g fill={GRN}>
        <path d={heart(110, 84, 0.42)} />
        {/* a cup of ice cream: a scoop in a bowl */}
        <path d="M89 112a21 19 0 0 1 42 0z" />
        <path d="M82 114h56l-9 27h-38z" />
      </g>
      <ArcText id={`${id}b`} d={bottomArc(110, 110, 68)} size={30} fill={GRN} spacing={0.5}>{w.bottom}</ArcText>
    </svg>
  ),
};

export function FlavourSticker({ name, words, className = "" }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const draw = STICKERS[name];
  if (!draw) return null;
  return (
    <span className={`flavour-sticker flavour-sticker--${name} ${className}`} aria-hidden="true">
      <span className="flavour-sticker__in">{draw({ id: `fs${id}`, w: words?.[name] || {} })}</span>
    </span>
  );
}
