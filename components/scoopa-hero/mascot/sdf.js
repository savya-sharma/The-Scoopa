/**
 * Signed-distance-field toolkit for sculpting the mascot as ONE continuous
 * organic surface. Shapes are plain functions (x, y, z) -> distance
 * (negative inside). Limbs are joined with smooth unions whose blend radius
 * can vary in space, so an arm can fuse into the body at the shoulder while
 * staying cleanly separated along its length.
 */

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Polynomial smooth minimum (blend radius k). k <= 0 gives a hard union. */
export function smin(a, b, k) {
  if (k <= 1e-6) return a < b ? a : b;
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/** Smooth maximum (rounded intersection). */
export const smax = (a, b, k) => -smin(-a, -b, k);

// ── Primitives ─────────────────────────────────────────────────────────────

export function sphere(c, r) {
  const [cx, cy, cz] = c;
  return (x, y, z) => {
    const dx = x - cx, dy = y - cy, dz = z - cz;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - r;
  };
}

/**
 * Ellipsoid with radii r, optional rotation (3x3 row-major matrix mapping world
 * offsets into the ellipsoid's local frame). Uses the well-behaved
 * k0*(k0-1)/k1 distance bound.
 */
export function ellipsoid(c, r, rot = null) {
  const [cx, cy, cz] = c;
  const [rx, ry, rz] = r;
  const irx = 1 / rx, iry = 1 / ry, irz = 1 / rz;
  return (x, y, z) => {
    let px = x - cx, py = y - cy, pz = z - cz;
    if (rot) {
      const lx = rot[0] * px + rot[1] * py + rot[2] * pz;
      const ly = rot[3] * px + rot[4] * py + rot[5] * pz;
      const lz = rot[6] * px + rot[7] * py + rot[8] * pz;
      px = lx; py = ly; pz = lz;
    }
    const ax = px * irx, ay = py * iry, az = pz * irz;
    const k0 = Math.sqrt(ax * ax + ay * ay + az * az);
    const bx = ax * irx, by = ay * iry, bz = az * irz;
    const k1 = Math.sqrt(bx * bx + by * by + bz * bz);
    return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
  };
}

/** Exact round cone (tapered capsule) between a (radius ra) and b (radius rb). */
export function roundCone(a, b, ra, rb) {
  const [ax, ay, az] = a;
  const bax = b[0] - ax, bay = b[1] - ay, baz = b[2] - az;
  const l2 = bax * bax + bay * bay + baz * baz;
  const rr = ra - rb;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  return (x, y, z) => {
    const pax = x - ax, pay = y - ay, paz = z - az;
    const yy = pax * bax + pay * bay + paz * baz;
    const zz = yy - l2;
    const qx = pax * l2 - bax * yy, qy = pay * l2 - bay * yy, qz = paz * l2 - baz * yy;
    const x2 = qx * qx + qy * qy + qz * qz;
    const y2 = yy * yy * l2;
    const z2 = zz * zz * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - rb;
    if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - ra;
    return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - ra;
  };
}

/**
 * A smooth tapered limb through a list of points [x, y, z, radius]:
 * consecutive round cones blended with a small radius so joints read as one
 * continuous tube (no elbows or primitive seams).
 */
export function limb(points, k = 0.03, depthScale = 1) {
  // depthScale > 1 gives an oval (flipper-like) cross-section, deeper front-to-back.
  const zm = points.reduce((s, p) => s + p[2], 0) / points.length;
  const sz = (z) => zm + (z - zm) / depthScale;
  const segs = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p = points[i], q = points[i + 1];
    segs.push(roundCone([p[0], p[1], sz(p[2])], [q[0], q[1], sz(q[2])], p[3], q[3]));
  }
  const scale = Math.min(1, depthScale);
  return (x, y, z) => {
    const zz = sz(z);
    let d = segs[0](x, y, zz);
    for (let i = 1; i < segs.length; i++) d = smin(d, segs[i](x, y, zz), k);
    return d * scale;
  };
}

/** Rotation matrix (row-major, world -> local) from Euler angles in radians (Y then X then Z). */
export function rotationYXZ(yaw = 0, pitch = 0, roll = 0) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cx = Math.cos(pitch), sx = Math.sin(pitch);
  const cz = Math.cos(roll), sz = Math.sin(roll);
  // local = Rz^T * Rx^T * Ry^T * world
  const ry = [cy, 0, -sy, 0, 1, 0, sy, 0, cy];
  const rx = [1, 0, 0, 0, cx, sx, 0, -sx, cx];
  const rz = [cz, sz, 0, -sz, cz, 0, 0, 0, 1];
  return mul3(rz, mul3(rx, ry));
}

function mul3(a, b) {
  const o = new Array(9);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
  return o;
}

/**
 * Wrap a shape with an axis-aligned bound: outside the (padded) box the
 * cheap box distance is returned instead of evaluating the shape. Keeps the
 * many-primitive hands from slowing down sampling of the whole volume.
 */
export function bounded(shape, min, max, pad = 0.05) {
  const x0 = min[0] - pad, y0 = min[1] - pad, z0 = min[2] - pad;
  const x1 = max[0] + pad, y1 = max[1] + pad, z1 = max[2] + pad;
  return (x, y, z) => {
    const dx = Math.max(x0 - x, 0, x - x1);
    const dy = Math.max(y0 - y, 0, y - y1);
    const dz = Math.max(z0 - z, 0, z - z1);
    // Outside the padded box the shape is at least ~pad further away: a safe lower bound.
    if (dx > 0 || dy > 0 || dz > 0) return Math.sqrt(dx * dx + dy * dy + dz * dz) + pad;
    return shape(x, y, z);
  };
}

/**
 * Monotone cubic (Fritsch–Carlson) interpolation over a table of [t, v] pairs.
 * Used for the measured body profiles so the silhouette passes exactly through
 * the measured points without overshoot wobble.
 */
export function monotoneCurve(table) {
  const n = table.length;
  const xs = table.map((p) => p[0]);
  const ys = table.map((p) => p[1]);
  const d = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  const m = new Array(n);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (xs[mid] > x) hi = mid; else lo = mid;
    }
    const h = xs[hi] - xs[lo];
    const t = (x - xs[lo]) / h;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[lo] + (t3 - 2 * t2 + t) * h * m[lo] + (-2 * t3 + 3 * t2) * ys[hi] + (t3 - t2) * h * m[hi];
  };
}
