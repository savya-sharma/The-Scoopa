// ============================================================================
// BEA: small and quick, a yellow pinafore over a pink-striped tee, a rust bob
// with a swinging ponytail, striped socks and a teal crossbody bag. She
// helps set the tub straight, then reaches for the scoop.
//
// Drawn facing right and mirrored by her root joint (sx: -1), so her near
// arm is her right one. Two layers, as for Tomi (CharacterOne.js).
// ============================================================================
import { Hand, Joint, Mouths, PAL } from "./ink";
import { BEA } from "./rigs";

const J = (props) => <Joint sk={BEA} {...props} />;

const C = {
  skin: "#f3c3a0",
  skinShade: "#e2a985",
  hair: "#c2552c",
  hairShade: "#a9431f",
  dress: PAL.yellow,
  dressShade: PAL.yellowDeep,
  tee: PAL.cream,
  stripe: PAL.pink,
  shoe: PAL.navy,
};

const TEE = "M -28 -88 C -36 -78 -36 -56 -32 -36 L 32 -36 C 36 -58 34 -80 26 -90 C 14 -98 -14 -98 -28 -88 Z";

function Leg({ s }) {
  const far = s === "F";
  return (
    <J n={`leg${s}`} part={far ? "left-leg" : "right-leg"}>
      <J n={`knee${s}`}>
        <J n={`foot${s}`}>
          <path fill={far ? PAL.navyDeep : C.shoe} d="M -12 -6 C -15 2 -13 10 -8 10 L 30 10 C 38 10 40 2 34 -4 C 26 -9 14 -9 6 -10 C -2 -12 -8 -12 -12 -6 Z" />
          <path fill={PAL.cream} d="M -13.5 5 C -13.5 10 -10 11.5 -6 11.5 L 32 11.5 C 37 11.5 40 8 39 5 Z" />
          <path className="l" stroke={PAL.cream} d="M 3 -8.5 L 12 -3.5" />
        </J>
        <path className="n" fill={far ? C.skinShade : C.skin} d="M -10 -4 C -10 -12 10 -12 10 -4 C 11 20 10 44 9 62 L -9 62 C -10 44 -11 20 -10 -4 Z" />
        <path className="l" d="M -10 -4 C -11 20 -10 44 -9 62 M 10 -4 C 11 20 10 44 9 62" />
        <path fill={PAL.cream} d="M -10 42 L 10 42 L 10 69 L -10 69 Z" />
        <path className="l" stroke={C.stripe} d="M -8 48 L 8 48 M -8 54 L 8 54" />
      </J>
      <path className="n" fill={far ? C.skinShade : C.skin} d="M -11 -4 C -11 -12 11 -12 11 -4 C 12 24 11 50 10 76 C 4 80 -4 80 -10 76 C -11 50 -12 24 -11 -4 Z" />
      <path className="l" d="M -11 -4 C -12 24 -11 50 -10 74 M 11 -4 C 12 24 11 50 10 74" />
    </J>
  );
}

function Arm({ s }) {
  const far = s === "F";
  const skin = far ? C.skinShade : C.skin;
  return (
    <J n={`arm${s}`} part={far ? "left-arm" : "right-arm"}>
      <J n={`elbow${s}`}>
        <J n={`hand${s}`} part={far ? "left-hand" : "right-hand"}>
          <Hand skin={skin} />
        </J>
        <path className="n" fill={skin} d="M -8 -4 C -8 -11 8 -11 8 -4 C 8 20 7 40 6 56 L -6 56 C -7 40 -8 20 -8 -4 Z" />
        <path className="l" d="M -8 -2 C -8 20 -7 40 -6 55 M 8 -2 C 8 20 7 40 6 55" />
      </J>
      <path className="n" fill={skin} d="M -9 -4 C -9 -12 9 -12 9 -4 C 10 20 9 42 8 62 C 3 66 -3 66 -8 62 C -9 42 -10 20 -9 -4 Z" />
      <path className="l" d="M -9 -4 C -10 20 -9 42 -8 60 M 9 -4 C 10 20 9 42 8 60" />
      <path fill={far ? PAL.creamDeep : C.tee} d="M -12.5 -8 C -11 -19 11 -19 12.5 -8 L 13.5 19 C 4 24 -4 24 -13.5 19 Z" />
      <path className="l" stroke={C.stripe} d="M -12.5 2 C -4 4 4 4 12.8 2 M -13 11 C -4 13 4 13 13.2 11" />
    </J>
  );
}

function Head() {
  return (
    <J n="head" part="head">
      <J n="pony" part="hair">
        <path fill={C.hairShade} d="M 2 2 C -10 -10 -30 -10 -38 4 C -44 18 -40 36 -32 48 C -30 34 -26 22 -18 14 C -12 9 -4 6 2 2 Z" />
        <path className="l" d="M -30 2 C -34 12 -34 24 -30 34" />
      </J>
      <path
        fill={C.skin}
        d="M -22 -32 C -24 -54 -8 -68 10 -68 C 28 -68 38 -54 38 -40 C 39 -35 42 -31 41.5 -27 C 41 -24 39 -23 37 -22 C 36 -8 26 2 12 2 C -2 2 -14 -6 -19 -16 C -21 -21 -22 -26 -22 -32 Z"
      />
      <g data-part="hair">
        <path
          fill={C.hair}
          d="M -30 -6 C -38 -24 -38 -52 -22 -66 C -6 -80 22 -80 36 -64 C 42 -58 44 -50 42 -44 C 34 -46 27 -52 22 -61 C 17 -55 8 -53 -2 -53 C -6 -44 -8 -30 -12 -22 C -12 -14 -16 -8 -22 -4 C -26 -2 -28 -3 -30 -6 Z"
        />
        <path className="l" stroke={C.hairShade} d="M -20 -58 C -26 -44 -28 -28 -26 -14 M 8 -70 C 16 -68 24 -64 30 -58" />
        <ellipse fill={PAL.pink} cx="-17" cy="-67" rx="6" ry="8" transform="rotate(-20 -17 -67)" />
      </g>
      <ellipse className="n" fill={PAL.pink} opacity="0.45" cx="8" cy="-22" rx="6" ry="3.6" />
      <ellipse className="n" fill={PAL.pink} opacity="0.45" cx="35" cy="-23" rx="3.4" ry="3" />
      <g className="n" fill={C.hairShade} data-part="freckles">
        <circle className="n" cx="5" cy="-26" r="1" />
        <circle className="n" cx="10" cy="-23.5" r="1" />
        <circle className="n" cx="14" cy="-26.5" r="1" />
        <circle className="n" cx="31" cy="-26" r="0.9" />
        <circle className="n" cx="34.5" cy="-23" r="0.9" />
      </g>
      <J n="eyes" part="eyes">
        <ellipse fill="#fff" cx="-9" cy="0" rx="6.2" ry="7.2" />
        <ellipse fill="#fff" cx="9" cy="0" rx="5" ry="6.8" />
        <J n="pupils" part="pupils">
          <circle className="n" fill={PAL.navyDeep} cx="-8.4" cy="0.6" r="3.4" />
          <circle className="n" fill={PAL.navyDeep} cx="9.6" cy="0.6" r="3.1" />
          <circle className="n" fill="#fff" cx="-9.6" cy="-0.8" r="1.1" />
          <circle className="n" fill="#fff" cx="8.6" cy="-0.8" r="1" />
        </J>
        <path className="l" d="M -14.5 -4.5 L -18 -7.5 M 13.5 -4.5 L 16 -7.5" />
      </J>
      <J n="brows" part="eyebrows">
        <path className="l b" stroke={C.hairShade} d="M -15 0 C -11 -3.5 -6 -3.5 -3 -1 M 4 -1 C 7.5 -3.5 11.5 -3.5 14 -0.5" />
      </J>
      <J n="mouth" part="mouth">
        <Mouths size={0.92} />
      </J>
    </J>
  );
}

export default function CharacterTwo({ layer = "body" }) {
  if (layer === "front") {
    return (
      <J n="root" data-char="bea">
        <J n="hip">
          <J n="torso">
            <Arm s="N" />
          </J>
        </J>
      </J>
    );
  }
  return (
    <J n="root" data-char="bea" part="character-bea">
      <ellipse className="n hs-shadow" fill={PAL.shadow} cx="6" cy="0" rx="56" ry="7.5" />
      <J n="hip">
        <J n="torso">
          <Arm s="F" />
        </J>
        <Leg s="F" />
        <Leg s="N" />
        <J n="torso" part="torso">
          <path fill={C.skin} data-part="neck" d="M -3 -86 L -2 -112 L 12 -112 L 13 -86 Z" />
          <clipPath id="bea-tee">
            <path d={TEE} />
          </clipPath>
          <path fill={C.tee} d={TEE} />
          <g clipPath="url(#bea-tee)">
            <path stroke={C.stripe} strokeWidth="4.5" fill="none" d="M -40 -82 L 40 -82 M -40 -72 L 40 -72 M -40 -62 L 40 -62 M -40 -52 L 40 -52" />
          </g>
          <path fill="none" d={TEE} />
          <path className="l" d="M -7 -93 C 1 -87 11 -87 18 -94" />
          {/* the pinafore */}
          <path fill={C.dress} d="M -32 -42 C -38 -14 -46 12 -52 34 C -18 44 20 44 52 34 C 46 12 38 -14 32 -42 C 10 -46 -10 -46 -32 -42 Z" />
          <path className="l" strokeDasharray="4 5" d="M -47 27 C -16 36 18 36 47 27" />
          <path fill={C.dress} d="M -16 -40 L -14 -76 C -4 -78 8 -78 16 -76 L 18 -40 Z" />
          <path fill={C.dress} d="M -13 -74 L -21 -90 L -15 -93 L -7 -76 Z M 12 -76 L 17 -93 L 23 -91 L 17 -74 Z" />
          <circle fill={PAL.navy} cx="-10" cy="-70" r="2.4" />
          <circle fill={PAL.navy} cx="11.5" cy="-70" r="2.4" />
          <path fill={C.dressShade} d="M 4 -10 L 24 -12 L 25 4 C 18 9 10 9 5 5 Z" />
          <path className="n" fill={PAL.pink} d="M 14.5 -1 C 11 -4 10 -7 12.5 -8 C 13.8 -8.5 14.5 -7.5 14.5 -6.5 C 14.5 -7.5 15.5 -8.5 16.8 -8 C 19 -7 18 -4 14.5 -1 Z" />
          {/* the bag: its strap crosses the chest, the bag swings */}
          <path className="l strap" stroke={PAL.tealDeep} d="M -21 -88 C -6 -64 8 -48 20 -30" />
          <J n="bag" part="accessories">
            <path fill={PAL.teal} d="M -12 2 C -14 12 -12 22 -2 24 L 14 24 C 22 22 24 12 22 2 Z" />
            <path fill={PAL.tealDeep} d="M -13 1 C -2 -3 12 -3 23 1 L 21 10 C 10 13 -2 13 -11 10 Z" />
            <circle fill={PAL.yellow} cx="5" cy="11" r="2.6" />
          </J>
          <Head />
        </J>
      </J>
    </J>
  );
}
