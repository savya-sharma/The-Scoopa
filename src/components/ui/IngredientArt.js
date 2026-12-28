// Draws one ingredient from data/ingredients.js: a cut-out photo, or an SVG
// illustration in the Scoopa sticker style (flat colour, navy outline, a
// glossy highlight). Decorative: always aria-hidden.
//
//   <IngredientArt art={ingredientArt.mango} />            (HTML)
//   <IngredientArt art={…} svg x={…} y={…} size={…} />     (inside an <svg>)
import { ingredientArt } from "@/data/ingredients";

const NAVY = "#102D70";
const S = { stroke: NAVY, strokeWidth: 5, strokeLinejoin: "round", strokeLinecap: "round" };
const GLOSS = { fill: "#fff", opacity: 0.55 };

function Shape({ shape, color }) {
  switch (shape) {
    case "mango":
      return (
        <>
          <path d="M50 10 88 30 88 70 50 90 12 70 12 30Z" fill={color} {...S} />
          <path d="M12 30 50 50 88 30M50 50v40" fill="none" {...S} strokeWidth={4} />
          <path d="M50 14 82 31 50 47 18 31Z" fill="#fff" opacity="0.35" />
        </>
      );
    case "berry":
      return (
        <>
          {[
            [36, 40], [56, 36], [46, 56], [28, 60], [64, 56], [40, 74], [58, 74],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="13" fill={color} {...S} strokeWidth={4} />
          ))}
          <path d="M40 22c4-10 16-10 20 0-6 4-14 4-20 0Z" fill="#16A995" {...S} strokeWidth={4} />
          <circle cx="32" cy="36" r="4" {...GLOSS} />
          <circle cx="52" cy="32" r="3.5" {...GLOSS} />
        </>
      );
    case "strawberry":
      return (
        <>
          <path d="M50 92C26 76 12 56 16 40c4-14 20-18 34-12 14-6 30-2 34 12 4 16-10 36-34 52Z" fill={color} {...S} />
          <path d="M32 24c6-12 30-12 36 0-6 6-12 2-18 8-6-6-12-2-18-8Z" fill="#16A995" {...S} strokeWidth={4} />
          {[[34, 46], [50, 42], [66, 46], [40, 60], [58, 60], [50, 74]].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx="2.6" ry="4" fill="#FFC928" />
          ))}
          <path d="M26 42c2-6 8-9 14-9" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.55" />
        </>
      );
    case "vanilla":
      return (
        <>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="50" cy="28" rx="15" ry="22" fill={color} {...S} strokeWidth={4} transform={`rotate(${a} 50 50)`} />
          ))}
          <circle cx="50" cy="50" r="11" fill="#FFC928" {...S} strokeWidth={4} />
          <circle cx="46" cy="46" r="3" {...GLOSS} />
        </>
      );
    case "choco":
      return (
        <>
          <rect x="14" y="20" width="72" height="60" rx="8" fill={color} {...S} transform="rotate(-8 50 50)" />
          <path d="M38 22 36 80M62 20 64 78M14 50h72" fill="none" stroke="#3A160B" strokeWidth="4" transform="rotate(-8 50 50)" />
          <path d="M22 30h12" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.4" transform="rotate(-8 50 50)" />
        </>
      );
    case "drop":
      return (
        <>
          <path d="M50 8C62 30 78 46 78 64a28 28 0 0 1-56 0c0-18 16-34 28-56Z" fill={color} {...S} />
          <path d="M36 60c0-8 4-14 8-18" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.6" />
        </>
      );
    case "sprinkle":
      return <rect x="12" y="38" width="76" height="24" rx="12" fill={color} {...S} />;
    case "star":
      return (
        <>
          <path d="M50 8 61 36 92 38 68 58 76 90 50 72 24 90 32 58 8 38 39 36Z" fill={color} {...S} />
          <path d="M44 30 50 18" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.6" />
        </>
      );
    case "heart":
      return (
        <>
          <path d="M50 88C20 66 10 50 10 34 10 20 21 12 32 12c8 0 14 4 18 12 4-8 10-12 18-12 11 0 22 8 22 22 0 16-10 32-40 54Z" fill={color} {...S} />
          <path d="M22 32c1-6 5-9 10-9" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.6" />
        </>
      );
    default:
      return null;
  }
}

export default function IngredientArt({ art, artKey, svg = false, x = 0, y = 0, size = 100, className, style }) {
  const a = art || ingredientArt[artKey];
  if (!a) return null;
  if (svg) {
    // inside an <svg>: a nested, positioned drawing
    if (a.kind === "image") {
      const ratio = a.height / a.width;
      return <image href={a.src} x={x - size / 2} y={y - (size * ratio) / 2} width={size} height={size * ratio} aria-hidden="true" />;
    }
    return (
      <svg x={x - size / 2} y={y - size / 2} width={size} height={size} viewBox="0 0 100 100" overflow="visible" aria-hidden="true">
        <Shape shape={a.shape} color={a.color} />
      </svg>
    );
  }
  if (a.kind === "image") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img className={className} style={style} src={a.src} width={a.width} height={a.height} alt="" aria-hidden="true" loading="lazy" decoding="async" draggable="false" />
    );
  }
  return (
    <svg className={className} style={style} viewBox="0 0 100 100" overflow="visible" aria-hidden="true" focusable="false">
      <Shape shape={a.shape} color={a.color} />
    </svg>
  );
}
