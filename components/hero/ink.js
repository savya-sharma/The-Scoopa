// ============================================================================
// The drawing kit of the hero scene: one charcoal line and flat Scoopa
// colours. Strokes come from CSS (app/styles/sections/hero.css): every shape
// in .hero-scene gets the ink outline; class "l" is an open detail line and
// class "n" a shape without outline.
// ============================================================================

export const INK = "#2b2420";

export const PAL = {
  cream: "#fff8e9",
  creamDeep: "#f6e6c6",
  navy: "#102d70",
  navyDeep: "#0b2156",
  pink: "#f65a9a",
  pinkDeep: "#d9417f",
  pinkSoft: "#ff94c2",
  teal: "#16a995",
  tealDeep: "#0f8a79",
  orange: "#ff7138",
  orangeDeep: "#e3561f",
  yellow: "#ffc928",
  yellowDeep: "#eaa90b",
  mouth: "#8e2148",
  shadow: "#f0dcb2",
};

// the transform a joint has at rest: the same form lib/hero/rig.js writes
export function restTransform(j) {
  let t = `translate(${j.x || 0} ${j.y || 0})`;
  if (j.r) t += ` rotate(${j.r})`;
  const sx = j.sx ?? 1;
  const sy = j.sy ?? 1;
  if (sx !== 1 || sy !== 1) t += ` scale(${sx} ${sy})`;
  return t;
}

// a pivot of a skeleton (components/hero/rigs.js): a <g> the engine moves.
// `part` names the body part (head, left-arm, pupils …) for anyone reading
// or extending the drawing.
export function Joint({ sk, n, part, children, ...rest }) {
  return (
    <g data-j={`${sk.id}.${n}`} data-part={part} transform={restTransform(sk.joints[n])} {...rest}>
      {children}
    </g>
  );
}

// a hand, hanging from its wrist (0, 0) along +y, thumb forward (+x)
export function Hand({ skin }) {
  return (
    <>
      <path fill={skin} d="M -8 -3 C -11 6 -10.5 17 -5 23 C -1 27 6 26.5 8.5 20 C 11 13 11 5 8 -3 Z" />
      <path fill={skin} d="M 7 4 C 13 2.5 17.5 9 13.5 14 C 11.5 16.5 8.5 15 6.5 12" />
      <path className="l" d="M -1.5 15 L -1 21.5 M 3 15.5 L 3.5 20.5" />
    </>
  );
}

// mouths, swapped by opacity (lib/hero/characterAnimations.js: setFace)
export function Mouths({ size = 1 }) {
  return (
    <g transform={size !== 1 ? `scale(${size})` : undefined}>
      <path data-mouth="smile" className="l" d="M -8 -2 C -4 4 4 4.5 8.5 -3" />
      <path data-mouth="grin" fill={PAL.mouth} opacity="0" d="M -9.5 -3.5 C -6 9 6 9 10 -4.5 C 3 -1.5 -3 -1.5 -9.5 -3.5 Z" />
      <ellipse data-mouth="o" fill={PAL.mouth} opacity="0" cx="1" cy="1.5" rx="4.2" ry="5.8" />
      <path data-mouth="strain" className="l" opacity="0" d="M -8.5 0 C -5.5 -3.5 -2 2.5 1 -0.5 C 4 -3.5 6.5 0.5 9 -1" />
    </g>
  );
}
