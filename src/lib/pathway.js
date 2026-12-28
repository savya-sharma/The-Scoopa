// ============================================================================
// pathway — builds a smooth, hand-drawn-looking SVG path through waypoints,
// in pixels, and the tables needed to draw it in step with the scroll.
//
//   const way = buildPathway(points, "x");
//   path.setAttribute("d", way.d);
//   path.setAttribute("pathLength", way.length);  // dash units = our lengths
//   const len = way.lengthAt(tip);                // how much is drawn when the
//                                                 // tip has reached `tip` (px
//                                                 // along the axis)
//   const { x, y } = way.pointAt(len);            // where the pen is
//
// points: [{ x, y, loop? }]. Waypoints must keep moving forward along `axis`
// ("x" for a horizontal journey, "y" for a vertical one). A waypoint with
// `loop: r` (px) gets a round curl of radius |r| just after it: positive
// curls to the left of the direction of travel, negative to the right.
// The curve is a Catmull-Rom spline, written as cubic Béziers.
// ============================================================================

const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const unit = (v) => {
  const l = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / l, y: v.y / l };
};

// six points round a circle that starts at p, heading along d, drifting
// forward a little so the curl opens like a written "ℓ"
function curl(p, d, r) {
  const R = Math.abs(r);
  const s = Math.sign(r);
  const n = { x: d.y * s, y: -d.x * s }; // the side the curl turns towards
  const c = { x: p.x + n.x * R, y: p.y + n.y * R };
  const v0 = { x: -n.x, y: -n.y };
  const dir = -v0.y * d.x + v0.x * d.y > 0 ? 1 : -1; // turn so we leave p along d
  const a0 = Math.atan2(v0.y, v0.x);
  const out = [];
  for (let k = 1; k <= 6; k++) {
    const a = a0 + dir * k * (Math.PI / 3);
    const drift = R * 0.55 * (k / 6);
    out.push({ x: c.x + R * Math.cos(a) + d.x * drift, y: c.y + R * Math.sin(a) + d.y * drift });
  }
  return out;
}

export function buildPathway(waypoints, axis = "x") {
  // 1 · expand the curls
  const pts = [];
  const wayIdx = [];
  waypoints.forEach((w, i) => {
    wayIdx.push(pts.length);
    pts.push({ x: w.x, y: w.y });
    if (w.loop && waypoints[i - 1] && waypoints[i + 1]) {
      const d = unit(sub(waypoints[i + 1], waypoints[i - 1]));
      pts.push(...curl(w, d, w.loop));
    }
  });

  // 2 · Catmull-Rom → cubic Béziers, sampling lengths as we go
  const n = pts.length;
  const at = (i) => pts[Math.max(0, Math.min(n - 1, i))];
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  const table = [{ l: 0, x: pts[0].x, y: pts[0].y }];
  const lenAtPoint = [0];
  let total = 0;
  for (let i = 0; i < n - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    let prev = p1;
    for (let k = 1; k <= 16; k++) {
      const t = k / 16, u = 1 - t;
      const q = {
        x: u * u * u * p1.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p2.x,
        y: u * u * u * p1.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p2.y,
      };
      total += Math.hypot(q.x - prev.x, q.y - prev.y);
      table.push({ l: total, x: q.x, y: q.y });
      prev = q;
    }
    lenAtPoint.push(total);
  }

  // 3 · the tip → drawn-length map: linear between waypoints along the axis,
  //     so a curl draws itself gradually while the tip crosses its span
  const marks = waypoints.map((w, i) => ({ a: w[axis], l: lenAtPoint[wayIdx[i]] }));
  const lengthAt = (tip) => {
    if (tip <= marks[0].a) return 0;
    for (let i = 1; i < marks.length; i++) {
      const m0 = marks[i - 1], m1 = marks[i];
      if (tip <= m1.a) return m0.l + ((tip - m0.a) / Math.max(1e-6, m1.a - m0.a)) * (m1.l - m0.l);
    }
    return total;
  };

  const pointAt = (l) => {
    let lo = 0, hi = table.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (table[mid].l < l) lo = mid;
      else hi = mid;
    }
    const a = table[lo], b = table[hi];
    const t = b.l > a.l ? (l - a.l) / (b.l - a.l) : 0;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  };

  return { d, length: total, lengthAt, pointAt };
}
