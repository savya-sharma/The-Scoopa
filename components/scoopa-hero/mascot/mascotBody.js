import { MASCOT_SPEC, fromImage, lengthAt } from './mascotSpec.js';
import {
  smin, smax, smoothstep, mix, ellipsoid, roundCone, limb, bounded, rotationYXZ, monotoneCurve,
} from './sdf.js';

/**
 * Builds the mascot's single continuous surface as a signed distance field:
 * lofted head/torso (from the measured silhouette rows) + lower-lid cups +
 * raised waving arm & hand + relaxed hanging arm & hand + legs + feet.
 *
 * Returns { sdf, bounds, faceZ(x, y) } — faceZ lets the eyes sit on the
 * actual face surface.
 */
export function buildMascotField(spec = MASCOT_SPEC, part = 'full') {
  const torso = buildTorso(spec);
  const raised = buildRaisedArm(spec);

  // Rigged split (see raisedArmRig): the forearm + hand as its own closed
  // surface, hinged on the elbow sphere it shares with the upper arm.
  if (part === 'arm') {
    return { sdf: (x, y, z) => Math.max(raised.forearm(x, y, z), -y), faceZ: torso.faceZ, bounds: ARM_BOUNDS };
  }

  const lids = buildLids(spec, torso.faceZ);
  const relaxed = buildRelaxedArm(spec);
  const lower = buildLegsAndFeet(spec);
  // 'body' keeps only the upper arm, so the chest/head under the forearm is complete.
  const armTerm = part === 'body' ? raised.upper : raised.shape;

  const sdf = (x, y, z) => {
    let d = torso.sdf(x, y, z);
    d = smin(d, lids(x, y, z), spec.eyes.lid.blend);
    d = smin(d, lower(x, y, z), spec.legBlend);
    d = smin(d, armTerm(x, y, z), raised.blend(y));
    d = smin(d, relaxed.shape(x, y, z), relaxed.blend(y));
    return Math.max(d, -y); // nothing below the ground plane
  };

  return {
    sdf,
    faceZ: torso.faceZ,
    bounds: { min: [-0.72, -0.004, -0.5], max: [0.62, 1.76, 0.6] },
  };
}

const ARM_BOUNDS = { min: [-0.72, 0.62, -0.08], max: [-0.18, 1.6, 0.48] };

/**
 * Raised-arm rig: the forearm + hand rotate rigidly about the elbow (the
 * centre of the sphere shared by both arm segments), so the joint stays
 * closed at any angle. root = upper-arm start (buried in the body).
 */
export function raisedArmRig(spec = MASCOT_SPEC) {
  const [p0, p1] = spec.raisedArm.points.map(P);
  return { root: p0.slice(0, 3), pivot: p1.slice(0, 3) };
}

// Bounding boxes skip far-away limbs. The pad must exceed every blend radius used
// with the bounded shape, otherwise the box faces would show up as seams.
const BOUND_PAD = 0.13;

// ── Head + torso: lofted elliptical sections through the measured rows ──────

export function buildTorso(spec) {
  // Silhouette edges of a rounded body lie close to its mid plane (z = 0).
  const rows = [...spec.bodyRows]
    .sort((a, b) => b[0] - a[0]) // ascending world y
    .map(([py, l, r]) => {
      const [xl, yl] = fromImage(l, py, 0), [xr, yr] = fromImage(r, py, 0);
      return [(yl + yr) / 2, Math.max(0, -xl), Math.max(0, xr)];
    });
  const yBot = rows[0][0];
  const yTop = rows[rows.length - 1][0];
  // Interpolate SQUARED half-widths: smooth (parabolic) at the poles, so the
  // dome and the underside close roundly instead of as a cone.
  const L2 = monotoneCurve(rows.map(([y, l]) => [y, l * l]));
  const R2 = monotoneCurve(rows.map(([y, , r]) => [y, r * r]));
  const kF = monotoneCurve(spec.depthRatios.map(([y, f]) => [y, f]));
  const kB = monotoneCurve(spec.depthRatios.map(([y, , b]) => [y, b]));

  // Pre-tabulate profiles (and their y-derivatives) for O(1) lookups.
  const N = 2048;
  const dy = (yTop - yBot) / (N - 1);
  const T = { L: new Float32Array(N), R: new Float32Array(N), F: new Float32Array(N), B: new Float32Array(N) };
  for (let i = 0; i < N; i++) {
    const y = yBot + i * dy;
    const l = Math.sqrt(Math.max(L2(y), 0)), r = Math.sqrt(Math.max(R2(y), 0));
    const avg = (l + r) / 2;
    T.L[i] = l; T.R[i] = r; T.F[i] = kF(y) * avg; T.B[i] = kB(y) * avg;
  }
  const look = (arr, y) => {
    const f = (y - yBot) / dy;
    const i = Math.max(0, Math.min(N - 2, Math.floor(f)));
    const t = Math.max(0, Math.min(1, f - i));
    return arr[i] + (arr[i + 1] - arr[i]) * t;
  };
  // Smooth (linearly interpolated) y-derivatives: per-cell slopes would step at
  // every table row and show up as speckled normals on strongly curved areas.
  const deriv = (arr) => arr.map((_, i) => (arr[Math.min(N - 1, i + 1)] - arr[Math.max(0, i - 1)]) / (dy * (i > 0 && i < N - 1 ? 2 : 1)));
  const dT = { L: deriv(T.L), R: deriv(T.R), F: deriv(T.F), B: deriv(T.B) };
  const slope = (arr, y) => look(arr === T.L ? dT.L : arr === T.R ? dT.R : arr === T.F ? dT.F : dT.B, y);

  const EPS = 1e-4;

  // Near the two poles the first-order estimate below degenerates (the profile
  // slope becomes vertical), so there we measure the true 2D distance to the
  // section profile in the vertical half-plane through the point.
  const CAP_BOT = yBot + 0.11, CAP_TOP = yTop - 0.13, CAP_FADE = 0.035, WIN = 0.2, STRIDE = 16;
  // Inverse squared radii per table row (0 where the section has closed).
  const inv2 = (arr) => arr.map((v) => (v > 1e-6 ? 1 / (v * v) : 1e12));
  const I = { L: inv2(T.L), R: inv2(T.R), F: inv2(T.F), B: inv2(T.B) };
  const capDistance = (x, y, z) => {
    const rp = Math.sqrt(x * x + z * z);
    const cx = rp > 1e-7 ? x / rp : 1, cz = rp > 1e-7 ? z / rp : 0;
    const Wi = cx < 0 ? I.L : I.R, Di = cz > 0 ? I.F : I.B;
    const ax2 = cx * cx, az2 = cz * cz;
    const i0 = Math.max(0, Math.floor((y - WIN - yBot) / dy));
    const i1 = Math.min(N - 1, Math.ceil((y + WIN - yBot) / dy));
    if (i1 <= i0) { const v = y < yBot ? yBot - y : y - yTop; return Math.min(WIN, Math.sqrt(rp * rp + v * v)); }
    // Squared distance from (rp, y) to the profile polyline over rows a..b (ray radius per row).
    let bestAt = i0, best2 = Infinity;
    const scan = (a, b, stride) => {
      let pr = 1 / Math.sqrt(ax2 * Wi[a] + az2 * Di[a]), py = yBot + a * dy;
      for (let i = a; i < b; ) {
        const j = i + stride < b ? i + stride : b;
        const qr = 1 / Math.sqrt(ax2 * Wi[j] + az2 * Di[j]), qy = yBot + j * dy;
        const sx = qr - pr, sy = qy - py;
        let t = ((rp - pr) * sx + (y - py) * sy) / (sx * sx + sy * sy);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = rp - pr - sx * t, ey = y - py - sy * t;
        const d2 = ex * ex + ey * ey;
        if (d2 < best2) { best2 = d2; bestAt = i; }
        pr = qr; py = qy; i = j;
      }
    };
    // Coarse pass, then refine around the best coarse segment.
    scan(i0, i1, STRIDE);
    const c = bestAt;
    best2 = Infinity; // only the fine polyline counts (coarse chords cut inside convex areas)
    scan(Math.max(i0, c - STRIDE * 2), Math.min(i1, c + STRIDE * 3), 1); // full table resolution: smooth normals
    let best = Math.sqrt(best2);
    if (i0 > 0 || i1 < N - 1) best = Math.min(best, WIN); // window clipped: it is at least this far
    // Inside test against the profile interpolated at exactly this height (a
    // row-rounded test flips sign right at the surface and speckles the normals).
    let inside = false;
    if (y > yBot && y < yTop) {
      const fk = (y - yBot) / dy, k = Math.min(N - 2, Math.floor(fk)), t = fk - k;
      const r0 = 1 / Math.sqrt(ax2 * Wi[k] + az2 * Di[k]), r1 = 1 / Math.sqrt(ax2 * Wi[k + 1] + az2 * Di[k + 1]);
      inside = rp < r0 + (r1 - r0) * t;
    }
    return inside ? -best : best;
  };

  const sdf = (x, y, z) => {
    if (y <= CAP_BOT || y >= CAP_TOP) return capDistance(x, y, z);
    const d = loftDistance(x, y, z);
    const t = Math.min(y - CAP_BOT, CAP_TOP - y);
    return t >= CAP_FADE ? d : mix(capDistance(x, y, z), d, smoothstep(0, CAP_FADE, t));
  };

  const loftDistance = (x, y, z) => {
    const W = x < 0 ? look(T.L, y) : look(T.R, y);
    const D = z > 0 ? look(T.F, y) : look(T.B, y);
    const w = Math.max(W, EPS), dd = Math.max(D, EPS);
    const nx = x / w, nz = z / dd;
    const r = Math.sqrt(nx * nx + nz * nz);
    const f = r - 1;
    if (r < 1e-5) return -Math.min(w, dd, yTop - y, y - yBot);
    // Analytic gradient of f = |(x/W(y), z/D(y))| − 1 → first-order distance f/|∇f|.
    const dW = x < 0 ? slope(T.L, y) : slope(T.R, y);
    const dD = z > 0 ? slope(T.F, y) : slope(T.B, y);
    const gx = nx / (r * w);
    const gz = nz / (r * dd);
    const gy = -(nx * nx * dW / w + nz * nz * dD / dd) / r;
    const g = Math.sqrt(gx * gx + gy * gy + gz * gz);
    return f / g;
  };

  /** Front surface depth at (x, y). */
  const faceZ = (x, y) => {
    const W = x < 0 ? look(T.L, y) : look(T.R, y);
    const D = look(T.F, y);
    const t = Math.min(1, Math.abs(x) / W);
    return D * Math.sqrt(1 - t * t);
  };

  return { sdf, faceZ };
}

// ── Lower-lid cups ───────────────────────────────────────────────────────────

function eyeFrame(spec, faceZ, i) {
  const e = spec.eyes;
  const [px, py] = e.centersPx[i];
  // The eye's depth depends on where it lands on the face, and its landing
  // point depends on its depth: two fixed-point steps settle it.
  let z = 0.3, x = 0, y = 0, r = 0, rz = 0;
  for (let k = 0; k < 3; k++) {
    [x, y] = fromImage(px, py, z);
    r = lengthAt(e.radiusPx, z);
    rz = r * e.depthScale;
    z = faceZ(x, y) - (rz - e.protrusion);
  }
  return { x, y, z, r, rz };
}

export function eyeFrames(spec, faceZ) {
  return spec.eyes.centersPx.map((_, i) => eyeFrame(spec, faceZ, i));
}

function buildLids(spec, faceZ) {
  const lid = spec.eyes.lid;
  const cups = eyeFrames(spec, faceZ).map(({ x, y, z, r, rz }) => {
    const shell = ellipsoid([x, y, z + lid.forward], [r * lid.scale, r * lid.scale, rz * lid.scale]);
    const zFront = z + rz * lid.scale;
    const rimY = fromImage(0, lid.rimPy, zFront)[1];
    // Keep the part below a rim plane that rises towards the front, so the rim
    // reads as an upward arc from the front (as in the reference).
    return (px, py, pz) => smax(shell(px, py, pz), py - (rimY + lid.rimTilt * (pz - zFront)), lid.edgeSoftness);
  });
  return (x, y, z) => Math.min(cups[0](x, y, z), cups[1](x, y, z));
}

// ── Raised waving arm + open hand ────────────────────────────────────────────

/** [px, py, z, radiusPx] measured point → [x, y, z, radius] in world units. */
const P = ([px, py, z, r]) => [...fromImage(px, py, z), z, lengthAt(r, z)];
const at = ([px, py], z) => [...fromImage(px, py, z), z];

function buildRaisedArm(spec) {
  const a = spec.raisedArm;
  const pts = a.points.map(P);
  const arm = limb(pts, a.segmentBlend);
  const upperLimb = limb(pts.slice(0, 2), a.segmentBlend);
  const foreLimb = limb(pts.slice(1), a.segmentBlend);

  const pm = a.palm;
  const palm = ellipsoid(
    at(pm.centerPx, pm.z),
    [lengthAt(pm.radiiPx[0], pm.z), lengthAt(pm.radiiPx[1], pm.z), pm.thickness],
    rotationYXZ(0, 0, pm.roll),
  );
  const fingers = a.fingers.map((f) =>
    roundCone(at(f.base, f.z), at(f.tip, f.z + 0.004), lengthAt(f.r[0], f.z), lengthAt(f.r[1], f.z)),
  );
  const thumb = limb(a.thumb.points.map(P), 0.03);

  const hand = (x, y, z) => {
    let fd = fingers[0](x, y, z);
    for (let i = 1; i < fingers.length; i++) fd = smin(fd, fingers[i](x, y, z), a.fingerBlend);
    let d = smin(palm(x, y, z), fd, 0.035);
    d = smin(d, thumb(x, y, z), a.thumb.blend);
    return d;
  };
  const handB = bounded(hand, [-0.66, 1.1, 0.16], [-0.26, 1.53, 0.4], 0.08);
  const shape = (x, y, z) => smin(arm(x, y, z), handB(x, y, z), pm.blend);

  const yLow = fromImage(0, a.blendFromPy)[1], yHigh = fromImage(0, a.blendToPy)[1];
  const blend = (y) => mix(a.blendLow, a.blendHigh, smoothstep(yLow, yHigh, y));
  const forearm = (x, y, z) => smin(foreLimb(x, y, z), handB(x, y, z), pm.blend);
  return {
    shape: bounded(shape, [-0.7, 0.62, -0.05], [-0.22, 1.56, 0.42], BOUND_PAD),
    upper: bounded(upperLimb, [-0.62, 0.56, -0.05], [-0.22, 0.95, 0.3], BOUND_PAD),
    forearm,
    blend,
  };
}

// ── Relaxed hanging arm + curled hand ────────────────────────────────────────

function buildRelaxedArm(spec) {
  const a = spec.relaxedArm;
  const arm = limb(a.points.map(P), 0.05, a.depthScale);
  const h = a.hand;
  const mitten = ellipsoid(at(h.centerPx, h.z), [lengthAt(h.radiiPx[0], h.z), lengthAt(h.radiiPx[1], h.z), h.depth]);
  const thumb = limb(a.thumb.points.map(P), 0.02);
  const r = a.ridges;
  const ridges = r.centersPx.map((c) => roundCone(at(c, r.z[0]), at(c, r.z[1]), lengthAt(r.radiusPx), lengthAt(r.radiusPx)));

  const hand = (x, y, z) => {
    let d = mitten(x, y, z);
    for (const rd of ridges) d = smin(d, rd(x, y, z), r.blend);
    return smin(d, thumb(x, y, z), a.thumb.blend);
  };
  const handB = bounded(hand, [0.29, 0.14, -0.06], [0.55, 0.36, 0.14], 0.09);
  const shape = (x, y, z) => smin(arm(x, y, z), handB(x, y, z), h.blend);

  const yHigh = fromImage(0, a.blendFromPy)[1], yLow = fromImage(0, a.blendToPy)[1];
  const blend = (y) => mix(a.blendLow, a.blendHigh, smoothstep(yLow, yHigh, y));
  return { shape: bounded(shape, [0.24, 0.12, -0.1], [0.56, 0.98, 0.18], BOUND_PAD), blend };
}

// ── Legs + feet ──────────────────────────────────────────────────────────────

function buildLegsAndFeet(spec) {
  const parts = spec.legs.map((leg, i) => {
    const cone = roundCone(at(leg.top, leg.z), at(leg.bottom, leg.z), lengthAt(leg.r, leg.z), lengthAt(leg.r, leg.z) * 1.02);
    const f = spec.feet[i];
    const foot = ellipsoid(at(f.centerPx, f.z), f.radii, rotationYXZ(f.yaw, 0, 0));
    const sole = (x, y, z) => smax(foot(x, y, z), -y, spec.soleSoftness);
    return (x, y, z) => smin(cone(x, y, z), sole(x, y, z), spec.footBlend);
  });
  const shape = (x, y, z) => Math.min(parts[0](x, y, z), parts[1](x, y, z));
  return bounded(shape, [-0.48, -0.01, -0.2], [0.44, 0.38, 0.4], BOUND_PAD);
}
