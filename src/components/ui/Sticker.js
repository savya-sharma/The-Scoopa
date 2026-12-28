// Die-cut text stickers, drawn as SVG so the copy stays editable.
// A cream die-cut border, a navy outline, a flat colour face and chunky
// display type (or a ring of text round the edge).
//
//   <Sticker text="GOOD MOOD ONLY" shape="burst" color="var(--yellow)" />
//   shapes: burst · scallop · circle · pill · blob · ring (text runs round the rim)
//   text: a string; words are balanced onto 1–3 lines automatically
//   ink:  text colour (navy by default)
import { useId } from "react";

const f = (n) => Math.round(n * 100) / 100;

function starburst(cx, cy, rOut, rIn, points) {
  let d = "";
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? rIn : rOut;
    const a = (Math.PI * i) / points - Math.PI / 2;
    d += `${i ? "L" : "M"}${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`;
  }
  return d + "Z";
}

function scallop(cx, cy, r, bumps) {
  let d = "";
  const step = (Math.PI * 2) / bumps;
  for (let i = 0; i < bumps; i++) {
    const a0 = i * step - Math.PI / 2;
    const a1 = a0 + step;
    const x0 = cx + r * Math.cos(a0);
    const y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy + r * Math.sin(a1);
    const bump = r * Math.sin(step / 2) * 1.05;
    d += `${i ? "" : `M${f(x0)} ${f(y0)}`}A${f(bump)} ${f(bump)} 0 0 1 ${f(x1)} ${f(y1)}`;
  }
  return d + "Z";
}

const BLOB = "M104 12c34 0 62 18 76 46 14 30 6 66-14 92-20 28-54 42-86 36-34-6-62-30-70-62-8-30 4-64 28-88 18-16 40-24 66-24Z";

function shapePath(shape) {
  switch (shape) {
    case "burst":
      return starburst(100, 100, 96, 80, 16);
    case "scallop":
      return scallop(100, 100, 86, 14);
    case "circle":
    case "ring":
      return "M100 6a94 94 0 1 1 0 188a94 94 0 1 1 0-188Z";
    case "pill":
      return "M48 60h104a40 40 0 0 1 0 80H48a40 40 0 0 1 0-80Z";
    case "blob":
    default:
      return BLOB;
  }
}

function toLines(text, maxLines = 3) {
  const words = text.split(/\s+/);
  if (words.length <= 1) return words;
  const n = Math.min(maxLines, words.length, Math.ceil(text.length / 9));
  const target = text.length / n;
  const lines = [];
  let cur = "";
  for (const w of words) {
    if (cur && (cur + " " + w).length > target + 3 && lines.length < n - 1) {
      lines.push(cur);
      cur = w;
    } else cur = cur ? cur + " " + w : w;
  }
  lines.push(cur);
  return lines;
}

export default function Sticker({ text, shape = "burst", color = "var(--yellow)", ink = "var(--navy)", className = "", style, ringText }) {
  const id = useId().replace(/:/g, "");
  const isPill = shape === "pill";
  const lines = isPill ? [text] : toLines(text);
  const longest = Math.max(...lines.map((l) => l.length));
  const fontSize = isPill ? Math.min(30, 176 / (longest * 0.56)) : Math.min(44, (shape === "ring" ? 92 : 128) / (longest * 0.52), 118 / (lines.length * 1.02));
  const lh = fontSize * 0.98;
  const startY = 100 - ((lines.length - 1) * lh) / 2 + fontSize * 0.36;

  return (
    <svg className={`sticker sticker--${shape} ${className}`} style={style} viewBox={isPill ? "0 52 200 96" : "0 0 200 200"} aria-hidden="true" focusable="false" overflow="visible">
      {/* die-cut border, outline, face */}
      <path d={shapePath(shape)} fill="var(--cream)" stroke="var(--navy)" strokeWidth="4" strokeLinejoin="round" />
      <path d={shapePath(shape)} fill={color} transform="translate(100 100) scale(0.9) translate(-100 -100)" />
      {shape === "ring" ? (
        <>
          <defs>
            <path id={`ring-${id}`} d="M100 100m-70 0a70 70 0 1 1 140 0a70 70 0 1 1-140 0" />
          </defs>
          <text className="sticker__ring" fill={ink} fontSize="17" letterSpacing="2.5">
            <textPath href={`#ring-${id}`} startOffset="0" textLength="430">
              {ringText || text}
            </textPath>
          </text>
          <path d={starburst(100, 100, 30, 14, 5)} fill="var(--cream)" stroke="var(--navy)" strokeWidth="3.5" strokeLinejoin="round" />
        </>
      ) : (
        <text className="sticker__text" fill={ink} fontSize={f(fontSize)} textAnchor="middle">
          {lines.map((l, i) => (
            <tspan key={i} x="100" y={f(startY + i * lh)}>
              {l}
            </tspan>
          ))}
        </text>
      )}
    </svg>
  );
}
