// ============================================================================
// The skeletons of the hero scene. The SVG markup (CharacterOne/Two,
// IceCreamProp) and the animation engine (lib/hero/rig.js) both read these,
// so the server-rendered pose and the animated one always agree.
//
// Everything is in the scene's own units: viewBox 1200 × 620, ground y = 590.
// A joint is a pivot: { p: parent, x, y: offset in the parent, r: rest
// rotation (deg), sx/sy: rest scale, len: bone length (arms and legs) }.
// Bones hang along +y from their pivot, so rotation 0 points down.
// Characters are drawn facing right; Bea is mirrored (root sx: -1).
// N = the near limb (in front of the body), F = the far one (behind it).
// ============================================================================

export const SCENE = { w: 1200, h: 620, ground: 590 };

// where the story ends (the intro walks everyone here)
export const MARKS = {
  tomi: 430,
  bea: 800,
  tub: 600,
};

export const TOMI = {
  id: "tomi",
  joints: {
    root: { x: MARKS.tomi, y: SCENE.ground },
    hip: { p: "root", y: -178 },
    legF: { p: "hip", x: -8, y: -2, len: 88 },
    kneeF: { p: "legF", y: 88, len: 80 },
    footF: { p: "kneeF", y: 80 },
    legN: { p: "hip", x: 6, len: 88 },
    kneeN: { p: "legN", y: 88, len: 80 },
    footN: { p: "kneeN", y: 80 },
    torso: { p: "hip" },
    armF: { p: "torso", x: -20, y: -106, len: 70, r: 6 },
    elbowF: { p: "armF", y: 70, len: 62, r: -14 },
    handF: { p: "elbowF", y: 62 },
    scarf: { p: "torso", x: -10, y: -116 },
    head: { p: "torso", x: 8, y: -128 },
    hair: { p: "head", y: -60 },
    eyes: { p: "head", x: 24, y: -42 },
    pupils: { p: "eyes" },
    brows: { p: "head", x: 24, y: -55 },
    mouth: { p: "head", x: 25, y: -12 },
    armN: { p: "torso", x: 16, y: -104, len: 70, r: 4 },
    elbowN: { p: "armN", y: 70, len: 62, r: -12 },
    handN: { p: "elbowN", y: 62 },
  },
};

export const BEA = {
  id: "bea",
  joints: {
    root: { x: MARKS.bea, y: SCENE.ground, sx: -1 },
    hip: { p: "root", y: -150 },
    legF: { p: "hip", x: -7, y: -2, len: 72 },
    kneeF: { p: "legF", y: 72, len: 68 },
    footF: { p: "kneeF", y: 68 },
    legN: { p: "hip", x: 5, len: 72 },
    kneeN: { p: "legN", y: 72, len: 68 },
    footN: { p: "kneeN", y: 68 },
    torso: { p: "hip" },
    armF: { p: "torso", x: -18, y: -88, len: 60, r: 8 },
    elbowF: { p: "armF", y: 60, len: 54, r: -12 },
    handF: { p: "elbowF", y: 54 },
    bag: { p: "torso", x: 20, y: -30 },
    head: { p: "torso", x: 6, y: -102 },
    pony: { p: "head", x: -18, y: -68 },
    eyes: { p: "head", x: 22, y: -36 },
    pupils: { p: "eyes" },
    brows: { p: "head", x: 22, y: -48 },
    mouth: { p: "head", x: 25, y: -12 },
    armN: { p: "torso", x: 14, y: -86, len: 60, r: 4 },
    elbowN: { p: "armN", y: 60, len: 54, r: -10 },
    handN: { p: "elbowN", y: 54 },
  },
};

// the oversized tub and the scoop inside it (the scoop rests where it
// floats at the end of the story)
export const TUB = {
  id: "tub",
  joints: {
    body: { x: MARKS.tub, y: SCENE.ground - 2 },
    scoop: { p: "body", y: -338 },
  },
};

// the order the engine solves them in (the tub first: hands reach for it)
export const SKELETONS = [TUB, TOMI, BEA];
