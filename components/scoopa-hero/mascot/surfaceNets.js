/**
 * Narrow-band Surface Nets mesher for signed distance fields.
 *
 * 1. Sample the field on a coarse grid.
 * 2. Refine only the coarse cells near the surface onto the fine grid
 *    (most of the volume is never evaluated at full resolution).
 * 3. Place one vertex per sign-changing fine cell (mean of edge crossings),
 *    then project it onto the true surface with Newton steps along the
 *    field gradient, which also gives smooth per-vertex normals.
 * 4. Stitch quads across every sign-changing grid edge.
 *
 * Pure JS (no three.js) so it can also run in Node or a worker.
 */

export function meshSDF(sdf, { min, max, step = 0.008, coarse = 4, band = 1.25, project = 2 } = {}) {
  const nx = Math.ceil((max[0] - min[0]) / step / coarse) * coarse + 1;
  const ny = Math.ceil((max[1] - min[1]) / step / coarse) * coarse + 1;
  const nz = Math.ceil((max[2] - min[2]) / step / coarse) * coarse + 1;
  const sxy = nx * ny;
  const total = sxy * nz;
  const field = new Float32Array(total).fill(NaN);
  const [ox, oy, oz] = min;
  const at = (i, j, k) => i + j * nx + k * sxy;
  let evals = 0;
  const sample = (i, j, k) => {
    const id = at(i, j, k);
    let v = field[id];
    if (v !== v) {
      v = field[id] = sdf(ox + i * step, oy + j * step, oz + k * step);
      evals++;
    }
    return v;
  };

  // ── 1+2: coarse pass and narrow-band refinement ──
  const cx = (nx - 1) / coarse, cy = (ny - 1) / coarse, cz = (nz - 1) / coarse;
  const threshold = coarse * step * Math.sqrt(3) * band;
  const refined = [];
  for (let K = 0; K < cz; K++)
    for (let J = 0; J < cy; J++)
      for (let I = 0; I < cx; I++) {
        let near = false;
        let lo = Infinity, hi = -Infinity;
        for (let c = 0; c < 8; c++) {
          const v = sample((I + (c & 1)) * coarse, (J + ((c >> 1) & 1)) * coarse, (K + ((c >> 2) & 1)) * coarse);
          if (Math.abs(v) < threshold) near = true;
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
        if (near || (lo < 0 && hi > 0)) refined.push(I, J, K);
      }

  for (let r = 0; r < refined.length; r += 3) {
    const i0 = refined[r] * coarse, j0 = refined[r + 1] * coarse, k0 = refined[r + 2] * coarse;
    for (let k = 0; k <= coarse; k++)
      for (let j = 0; j <= coarse; j++)
        for (let i = 0; i <= coarse; i++) sample(i0 + i, j0 + j, k0 + k);
  }

  // ── 3: one vertex per sign-changing cell ──
  const cellVertex = new Int32Array(total).fill(-1);
  const pos = [];
  const cellsWithVerts = [];
  const corner = new Float64Array(8);
  const EDGES = [
    [0, 1], [2, 3], [4, 5], [6, 7], // x
    [0, 2], [1, 3], [4, 6], [5, 7], // y
    [0, 4], [1, 5], [2, 6], [3, 7], // z
  ];
  for (let r = 0; r < refined.length; r += 3) {
    const i0 = refined[r] * coarse, j0 = refined[r + 1] * coarse, k0 = refined[r + 2] * coarse;
    for (let k = k0; k < k0 + coarse; k++)
      for (let j = j0; j < j0 + coarse; j++)
        for (let i = i0; i < i0 + coarse; i++) {
          let mask = 0, bad = false;
          for (let c = 0; c < 8; c++) {
            const v = field[at(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))];
            if (v !== v) { bad = true; break; }
            corner[c] = v;
            if (v < 0) mask |= 1 << c;
          }
          if (bad || mask === 0 || mask === 255) continue;
          let sx = 0, sy = 0, sz = 0, n = 0;
          for (const [a, b] of EDGES) {
            const va = corner[a], vb = corner[b];
            if ((va < 0) === (vb < 0)) continue;
            const t = va / (va - vb);
            sx += (a & 1) + ((b & 1) - (a & 1)) * t;
            sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
            sz += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t;
            n++;
          }
          const id = at(i, j, k);
          cellVertex[id] = pos.length / 3;
          cellsWithVerts.push(id);
          pos.push(ox + (i + sx / n) * step, oy + (j + sy / n) * step, oz + (k + sz / n) * step);
        }
  }

  // Project onto the surface + gradient normals.
  const vcount = pos.length / 3;
  const positions = new Float32Array(pos);
  const normals = new Float32Array(vcount * 3);
  // Tetrahedral samples give the value (their mean) and gradient from 4 evaluations.
  const e = step * 0.3;
  for (let v = 0; v < vcount; v++) {
    let x = positions[v * 3], y = positions[v * 3 + 1], z = positions[v * 3 + 2];
    let gx = 0, gy = 0, gz = 1;
    for (let it = 0; it <= project; it++) {
      const a = sdf(x + e, y - e, z - e), b = sdf(x - e, y - e, z + e);
      const c = sdf(x - e, y + e, z - e), d = sdf(x + e, y + e, z + e);
      gx = a - b - c + d; gy = -a - b + c + d; gz = -a + b - c + d;
      const gl = Math.hypot(gx, gy, gz) || 1;
      gx /= gl; gy /= gl; gz /= gl;
      if (it === project) break;
      // Clamp the move to half a cell so projection never jumps to another sheet.
      const m = Math.max(-step * 0.5, Math.min(step * 0.5, (a + b + c + d) / 4));
      x -= gx * m; y -= gy * m; z -= gz * m;
    }
    positions[v * 3] = x; positions[v * 3 + 1] = y; positions[v * 3 + 2] = z;
    normals[v * 3] = gx; normals[v * 3 + 1] = gy; normals[v * 3 + 2] = gz;
  }
  evals += vcount * (project + 1) * 4;

  // ── 4: quads across sign-changing edges ──
  const index = [];
  const strides = [1, nx, sxy];
  for (const id of cellsWithVerts) {
    const i = id % nx, j = ((id / nx) | 0) % ny, k = (id / sxy) | 0;
    const ijk = [i, j, k];
    const v0 = field[id];
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3, w = (axis + 2) % 3;
      if (ijk[u] === 0 || ijk[w] === 0) continue;
      const v1 = field[id + strides[axis]];
      if ((v0 < 0) === (v1 < 0)) continue;
      const a = cellVertex[id];
      const b = cellVertex[id - strides[u]];
      const c = cellVertex[id - strides[u] - strides[w]];
      const d = cellVertex[id - strides[w]];
      if (b < 0 || c < 0 || d < 0) continue;
      if (v0 < 0) index.push(a, b, c, a, c, d);
      else index.push(a, d, c, a, c, b);
    }
  }

  return {
    positions,
    normals,
    indices: vcount > 65535 ? new Uint32Array(index) : new Uint16Array(index),
    stats: { vertices: vcount, triangles: index.length / 3, evals, grid: [nx, ny, nz], refinedCells: refined.length / 3 },
  };
}
