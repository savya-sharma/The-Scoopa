/**
 * MASTER MASCOT SPECIFICATION — measured from the supplied reference image
 * (1200 × 1200 px front view, see docs/master-mascot-reference.md).
 *
 * Every silhouette value is recorded in REFERENCE PIXELS so it can be checked
 * directly against the image and refined without rewriting geometry:
 *
 *   world x = (px − ORIGIN_PX.x) / PX_PER_UNIT     (+x = viewer's right = character's left)
 *   world y = (ORIGIN_PX.y − py) / PX_PER_UNIT     (ground at y = 0)
 *
 * Depth (z, +z towards the viewer) is not visible in a front view; it is
 * expressed as ratios of the measured width and kept deliberately modest.
 *
 * The reference is treated as a long-lens product photo (REFERENCE_VIEW).
 * Parts that sit in front of or behind the body's mid plane are placed by
 * un-projecting their measured pixels at their own depth (fromImage), so the
 * spec stays a pure image measurement and the front view lines up whatever
 * depth a part is given.
 */

export const PX_PER_UNIT = 500;
export const ORIGIN_PX = { x: 580, y: 1015 }; // body centre line, ground line under the feet

/** Convert reference pixels to world units on the z = 0 plane (orthographic approximation). */
export const wx = (px) => (px - ORIGIN_PX.x) / PX_PER_UNIT;
export const wy = (py) => (ORIGIN_PX.y - py) / PX_PER_UNIT;
export const wl = (px) => px / PX_PER_UNIT; // a length

/** The camera assumed for the reference image (also used by the studio's front/compare view). */
export const REFERENCE_VIEW = (() => {
  const sizePx = 1200;
  const fov = 10; // degrees, vertical — long lens, very little perspective
  const eyeHeight = 0.3; // camera height: the soles read as a flat line in the image
  const target = [wx(sizePx / 2), wy(sizePx / 2), 0];
  const dist = sizePx / 2 / PX_PER_UNIT / Math.tan(((fov / 2) * Math.PI) / 180);
  const dy = target[1] - eyeHeight;
  const position = [target[0], eyeHeight, Math.sqrt(dist * dist - dy * dy)];
  return { sizePx, fov, target, position, heightUnits: sizePx / PX_PER_UNIT };
})();

/** Un-project a reference pixel onto the plane at depth z → [x, y] in world units. */
export function fromImage(px, py, z = 0) {
  const { position: C, target: T, fov, sizePx } = REFERENCE_VIEW;
  let fx = T[0] - C[0], fy = T[1] - C[1], fz = T[2] - C[2];
  const fl = Math.sqrt(fx * fx + fy * fy + fz * fz);
  fx /= fl; fy /= fl; fz /= fl;
  // right = normalize(f × up), up' = right × f   (up = +y)
  let rx = -fz, rz = fx;
  const rl = Math.sqrt(rx * rx + rz * rz);
  rx /= rl; rz /= rl;
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
  const tanH = Math.tan(((fov / 2) * Math.PI) / 180);
  const su = ((px - sizePx / 2) / (sizePx / 2)) * tanH;
  const sv = ((sizePx / 2 - py) / (sizePx / 2)) * tanH;
  const dx = fx + rx * su + ux * sv, dy = fy + uy * sv, dz = fz + rz * su + uz * sv;
  const t = (z - C[2]) / dz;
  return [C[0] + dx * t, C[1] + dy * t];
}

/** A measured pixel length at depth z → world units. */
export const lengthAt = (px, z = 0) => wl(px) * (REFERENCE_VIEW.position[2] - z) / REFERENCE_VIEW.position[2];

export const MASCOT_SPEC = {
  /**
   * Head + torso silhouette: [py, leftEdgePx, rightEdgePx].
   * Rows 158–598 are measured directly. Under the raised arm (left, rows
   * 318–598) the hidden edge mirrors the visible right edge; behind the hanging
   * arm (right, rows 648–848) the body edge is inferred just inside the arm.
   */
  bodyRows: [
    [156, 579, 581],
    [160, 548, 612],
    [168, 516, 645],
    [178, 494, 667],
    [188, 478, 683],
    [198, 465, 695],
    [208, 456, 704],
    [218, 448, 712],
    [228, 442, 718],
    [238, 436, 723],
    [248, 432, 727],
    [258, 428, 730],
    [268, 425, 733],
    [288, 421, 737],
    [318, 417, 742],
    [348, 413, 747],
    [398, 405, 755],
    [448, 395, 765],
    [498, 386, 774],
    [548, 376, 784],
    [598, 365, 796],
    [648, 355, 800],
    [698, 350, 801],
    [748, 355, 798],
    [798, 374, 786],
    [828, 396, 770],
    [848, 418, 752],
    [868, 448, 724],
    [884, 492, 676],
    [893, 540, 624],
    [896, 579, 581],
  ],

  /**
   * Depth profile as a multiple of the local half-width: [heightY, front, back].
   * The head is close to round in section; the belly projects forward.
   */
  depthRatios: [
    [0.0, 1.0, 0.9],
    [0.3, 1.04, 0.88],
    [0.5, 1.12, 0.86],
    [0.65, 1.12, 0.86],
    [0.85, 1.04, 0.88],
    [1.05, 0.97, 0.9],
    [1.3, 0.93, 0.92],
    [1.8, 0.93, 0.92],
  ],

  /** Eyes: measured white discs, centres (527, 324) and (633, 324), radius 53 px. */
  eyes: {
    centersPx: [[528, 324], [632, 324]],
    radiusPx: 54,
    depthScale: 0.9, // eyeball slightly flattened front-to-back (oval)
    protrusion: 0.098, // eyeball front ahead of the face surface (world units)
    pupil: { centerOffsetPx: [0, 0], radiusPx: 26 },
    // Yellow lower-lid cup: rim measured at py 333 (centre) dropping to py 343 (sides);
    // rimPy is the cutting plane, set a little lower because the rounded lip rises above it.
    lid: { scale: 1.09, rimPy: 328, rimTilt: 0.34, forward: 0.0, edgeSoftness: 0.02, blend: 0.026 },
  },

  /**
   * Raised (waving) arm on the character's right / viewer's left.
   * Limb points: [px, py, z, radiusPx]. The first point is buried in the body.
   */
  raisedArm: {
    points: [
      [446, 664, 0.08, 50],
      [397, 600, 0.16, 46],
      [350, 455, 0.26, 50],
    ],
    segmentBlend: 0.06,
    // Blend into the body only at the root; stays separate from head & chest above.
    blendLow: 0.045, blendHigh: 0.004, blendFromPy: 640, blendToPy: 560,
    palm: { centerPx: [340, 383], radiiPx: [60, 66], thickness: 0.055, z: 0.29, roll: -0.05, blend: 0.08 },
    // Three fingers + thumb: [basePx, baseY, tipPx, tipY, baseR, tipR] (px) at depth z.
    fingers: [
      { base: [291, 345], tip: [287, 293], r: [19, 18], z: 0.292 },
      { base: [326, 335], tip: [324, 269], r: [21, 19.5], z: 0.298 },
      { base: [365, 335], tip: [366, 274], r: [21, 19.5], z: 0.298 },
    ],
    fingerBlend: 0.007,
    thumb: { points: [[382, 425, 0.28, 24], [399, 371, 0.305, 22], [412, 329, 0.318, 20]], blend: 0.03 },
  },

  /**
   * Relaxed arm on the character's left / viewer's right, hanging along the body
   * into a mitten-like hand: a stubby thumb points down in front (px 733–770,
   * py 845–895) and the curled fingertips show as stacked ridges on the inner
   * side near the bottom (px 775–800, py 895–935).
   */
  relaxedArm: {
    points: [
      [690, 548, -0.02, 50],
      [730, 600, -0.01, 46],
      [769, 660, 0.015, 40],
      [785, 700, 0.022, 42],
      [797, 742, 0.03, 44],
      [813, 838, 0.04, 40],
    ],
    depthScale: 1.3, // flattened, flipper-like section hugging the body side
    blendHigh: 0.1, blendLow: 0.012, blendFromPy: 640, blendToPy: 715,
    hand: { centerPx: [817, 890], radiiPx: [34, 50], depth: 0.095, z: 0.04, blend: 0.045 },
    thumb: { points: [[776, 846, 0.06, 19], [755, 860, 0.074, 18.5], [751, 877, 0.078, 17]], blend: 0.018 },
    // Curled fingertip ridges: [px, py] centres of short front-to-back rolls.
    ridges: { centersPx: [[789, 908], [785, 921], [788, 933]], radiusPx: 12, z: [-0.02, 0.07], blend: 0.004 },
  },

  /** Short thick legs: [topPx, topPy, bottomPx, bottomPy, radiusPx]. */
  legs: [
    { top: [503, 840], bottom: [503, 950], r: 74, z: 0.0 },
    { top: [653, 840], bottom: [654, 950], r: 70, z: 0.0 },
  ],
  legBlend: 0.045,

  /** Broad rounded feet with flat soles. yaw > 0 turns the toe towards +x. */
  feet: [
    { centerPx: [468, 1005], radii: [0.2, 0.175, 0.255], z: 0.05, yaw: -0.6 },
    { centerPx: [690, 1005], radii: [0.19, 0.17, 0.25], z: 0.05, yaw: 0.3 },
  ],
  footBlend: 0.07,
  soleSoftness: 0.012,

  /** Mesh resolution (world units per voxel). */
  quality: { step: 0.0065, coarse: 4 },
};
