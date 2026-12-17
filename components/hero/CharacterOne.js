// ============================================================================
// TOMI: tall and lanky, an oversized orange jumper, wide navy trousers, big
// curly hair, round glasses and a pink bandana. He carries the tub in.
//
// Drawn facing right, in two layers so the tub can sit between them:
//   layer "body":  everything except the near (left) arm
//   layer "front": the near arm, on the same root → hip → torso chain, so
//                  it moves exactly with the body but draws over the tub
// Joints (components/hero/rigs.js → TOMI) are animated by lib/hero/rig.js.
// ============================================================================
import { Hand, Joint, Mouths, PAL } from "./ink";
import { TOMI } from "./rigs";

const J = (props) => <Joint sk={TOMI} {...props} />;

const C = {
  skin: "#9b5b3b",
  skinShade: "#83472b",
  hair: "#2b2420",
  curl: "#5b4b42",
  jumper: PAL.orange,
  jumperShade: PAL.orangeDeep,
  rib: "#ffa27a",
  trousers: PAL.navy,
  trousersShade: PAL.navyDeep,
  shoe: PAL.cream,
  shoeShade: PAL.creamDeep,
};

const JUMPER =
  "M -32 -110 C -44 -98 -48 -62 -46 -24 C -45 -6 -44 8 -40 18 C -12 25 16 25 42 18 C 46 -4 46 -44 40 -82 C 37 -100 30 -112 16 -118 C 4 -124 -18 -122 -32 -110 Z";

// a knitted zigzag across the chest band
const ZIGZAG = (() => {
  let d = "M -48 -63";
  for (let i = 0; i < 12; i++) d += ` L ${-44 + i * 8} ${i % 2 ? -63 : -57.5}`;
  return d;
})();

function Leg({ s }) {
  const far = s === "F";
  const cloth = far ? C.trousersShade : C.trousers;
  return (
    <J n={`leg${s}`} part={far ? "right-leg" : "left-leg"}>
      <J n={`knee${s}`}>
        <J n={`foot${s}`}>
          <path fill={PAL.yellow} d="M -10 -17 L 10 -17 L 11 -3 L -11 -3 Z" />
          <path fill={far ? C.shoeShade : C.shoe} d="M -14 -6 C -18 2 -16 10 -10 10 L 38 10 C 48 10 50 2 44 -4 C 36 -10 22 -10 12 -12 C 4 -14 -8 -14 -14 -6 Z" />
          <path fill={PAL.pink} d="M -16 4 C -16 10 -12 11 -8 11 L 40 11 C 47 11 50 7 49 4 Z" />
          <path className="l" d="M 12 -9.5 L 16 -4 M 20 -8.5 L 24 -3.5" />
        </J>
        <path fill={cloth} d="M -21 -4 C -20 -15 20 -15 21 -4 C 23 24 26 46 29 66 C 12 71 -14 71 -28 66 C -25 46 -22 24 -21 -4 Z" />
        <path className="l" d="M 5 12 C 7 34 9 50 10 61" />
      </J>
      <path fill={cloth} d="M -21 -6 C -22 -17 22 -17 21 -6 C 23 30 22 60 21 92 C 11 98 -11 98 -21 92 C -23 60 -23 30 -21 -6 Z" />
    </J>
  );
}

function Arm({ s }) {
  const far = s === "F";
  const cloth = far ? C.jumperShade : C.jumper;
  return (
    <J n={`arm${s}`} part={far ? "right-arm" : "left-arm"}>
      <J n={`elbow${s}`}>
        <J n={`hand${s}`} part={far ? "right-hand" : "left-hand"}>
          <Hand skin={far ? C.skinShade : C.skin} />
        </J>
        <path fill={cloth} d="M -13 -6 C -12 -16 12 -16 13 -6 C 13 20 12 38 11 50 L -11 50 C -12 38 -13 20 -13 -6 Z" />
        <path fill={far ? C.jumperShade : C.rib} d="M -11.5 48 L 11.5 48 L 10.5 62 L -10.5 62 Z" />
        <path className="l" d="M -5 51 L -5 59.5 M 0 51 L 0 59.5 M 5 51 L 5 59.5" />
      </J>
      <path fill={cloth} d="M -15 -6 C -14 -18 14 -18 15 -6 C 16 22 14 50 13 72 C 6 78 -6 78 -13 72 C -15 50 -16 22 -15 -6 Z" />
      <path className="l" d="M 6 22 C 8 36 7 46 5 56" />
    </J>
  );
}

function Head() {
  return (
    <J n="head" part="head">
      <path
        fill={C.skin}
        d="M -22 -34 C -24 -58 -6 -74 12 -73 C 30 -72 40 -58 40 -44 C 40 -38 42 -34 46 -28 C 48 -25 46 -22 41 -21 C 40 -10 33 0 18 2 C 4 4 -10 -4 -17 -14 C -21 -20 -22 -27 -22 -34 Z"
      />
      <J n="hair" part="hair">
        <g transform="translate(0 60)">
          <path
            fill={C.hair}
            d="M -30 -20 C -42 -24 -44 -44 -34 -52 C -46 -64 -36 -86 -20 -84 C -18 -102 4 -108 14 -96 C 24 -108 48 -100 46 -84 C 58 -80 58 -62 46 -58 C 44 -54 40 -52 37 -55 C 32 -62 26 -66 18 -62 C 12 -68 0 -68 -4 -62 C -12 -64 -18 -56 -15 -48 C -20 -44 -22 -36 -18 -30 C -20 -25 -25 -21 -30 -20 Z"
          />
          <path
            className="l"
            stroke={C.curl}
            d="M -30 -68 C -26 -72 -20 -70 -20 -64 M -8 -90 C -4 -94 2 -92 2 -86 M 22 -90 C 26 -94 32 -92 32 -86 M 38 -74 C 42 -76 47 -74 47 -69 M -36 -42 C -32 -46 -27 -44 -27 -40 M 8 -76 C 12 -79 17 -77 17 -72"
          />
        </g>
      </J>
      {/* ear */}
      <path fill={C.skin} d="M -9 -41 C -20 -45 -25 -28 -12 -26 C -10 -26 -9 -27 -9 -28" />
      <path className="l" d="M -12.5 -37 C -16 -35.5 -16 -32 -13 -31" />
      {/* cheeks */}
      <ellipse className="n" fill={PAL.pink} opacity="0.4" cx="7" cy="-24" rx="6" ry="3.6" />
      <ellipse className="n" fill={PAL.pink} opacity="0.4" cx="37" cy="-26" rx="3.4" ry="3" />
      <J n="eyes" part="eyes">
        <ellipse fill="#fff" cx="-10" cy="0" rx="6.4" ry="7.4" />
        <ellipse fill="#fff" cx="10" cy="0" rx="5.2" ry="7" />
        <J n="pupils" part="pupils">
          <circle className="n" fill={PAL.navyDeep} cx="-9.4" cy="0.6" r="3.4" />
          <circle className="n" fill={PAL.navyDeep} cx="10.6" cy="0.6" r="3.1" />
          <circle className="n" fill="#fff" cx="-10.6" cy="-0.8" r="1.1" />
          <circle className="n" fill="#fff" cx="9.6" cy="-0.8" r="1" />
        </J>
      </J>
      <g data-part="accessories">
        <circle className="l" cx="14" cy="-42" r="10.5" />
        <ellipse className="l" cx="34" cy="-42" rx="8" ry="9.8" />
        <path className="l" d="M 24.5 -43 Q 25.3 -46.5 26 -43 M 3.5 -44 C -2 -44.5 -7 -42.5 -10 -40" />
      </g>
      <J n="brows" part="eyebrows">
        <path className="l b" d="M -16 0 C -12 -4 -6 -4 -3 -1 M 4 -1 C 8 -4 12 -4 15 0" />
      </J>
      <J n="mouth" part="mouth">
        <Mouths />
      </J>
    </J>
  );
}

export default function CharacterOne({ layer = "body" }) {
  if (layer === "front") {
    return (
      <J n="root" data-char="tomi">
        <J n="hip">
          <J n="torso">
            <Arm s="N" />
          </J>
        </J>
      </J>
    );
  }
  return (
    <J n="root" data-char="tomi" part="character-tomi">
      <ellipse className="n hs-shadow" fill={PAL.shadow} cx="8" cy="0" rx="64" ry="8" />
      <J n="hip">
        {/* the far arm swings behind the legs and the jumper */}
        <J n="torso">
          <Arm s="F" />
        </J>
        <Leg s="F" />
        <Leg s="N" />
        <J n="torso" part="torso">
          <J n="scarf" part="accessories">
            <path fill={PAL.pink} d="M 0 -2 C -10 -4 -22 2 -30 12 C -24 17 -16 17 -10 13 C -5 9 -2 5 0 -2 Z" />
            <path fill={PAL.pinkDeep} d="M 2 0 C -4 8 -10 18 -11 30 C -5 30 1 23 4 14 C 5 8 4 4 2 0 Z" />
          </J>
          <clipPath id="tomi-jumper">
            <path d={JUMPER} />
          </clipPath>
          <path fill={C.jumper} d={JUMPER} />
          <g clipPath="url(#tomi-jumper)">
            <path className="n" fill={PAL.cream} d="M -60 -72 C -20 -64 20 -64 60 -72 L 60 -50 C 20 -42 -20 -42 -60 -50 Z" />
            <path className="l" stroke={PAL.pink} d={ZIGZAG} />
            <path className="l" d="M -60 -72 C -20 -64 20 -64 60 -72 M 60 -50 C 20 -42 -20 -42 -60 -50" />
            <path className="l" d="M -60 9 C -14 17 16 17 60 9" />
            <path className="l" d="M -30 11 L -30 20 M -18 13 L -18 22 M -6 14 L -6 23 M 6 14 L 6 23 M 18 13 L 18 22 M 30 11 L 30 20" />
          </g>
          <path className="l" d="M -32 -30 C -35 -16 -35 -4 -32 6" />
          <path fill={C.skin} data-part="neck" d="M -1 -110 L 0 -142 L 16 -142 L 17 -110 Z" />
          <g data-part="accessories">
            <path fill={PAL.pink} d="M -6 -126 C 6 -118 20 -118 26 -126 C 30 -120 30 -112 26 -108 C 12 -100 -2 -102 -10 -112 C -10 -118 -9 -122 -6 -126 Z" />
            <circle className="n" fill={PAL.cream} cx="1" cy="-113" r="1.7" />
            <circle className="n" fill={PAL.cream} cx="11" cy="-109" r="1.7" />
            <circle className="n" fill={PAL.cream} cx="20" cy="-115" r="1.7" />
            <circle className="n" fill={PAL.cream} cx="9" cy="-118.5" r="1.4" />
          </g>
          <Head />
        </J>
      </J>
    </J>
  );
}
