// Builds the green topographic print of Jamshedpur (src/components/sections/Location.js).
//
//   public/map/jamshedpur-topo.svg   the print itself: graticule, contours,
//                                    water, rivers, boundaries (pure vector)
//   src/data/map/topo.js             its frame and the positions (in %) of the
//                                    labels and the city marker, for the HTML
//                                    overlay that sits on top of the print
//
// Contours are traced (marching squares) from REAL elevation — nothing is
// generated or invented:
//   • elevation: AWS Terrain Tiles (Terrarium, open data), fetched here at z12
//     (~35 m per pixel), lightly smoothed
//   • rivers, streams, canals, lakes and reservoirs, state and district
//     boundaries: © OpenStreetMap contributors (ODbL), an Overpass export
//
// Get the OSM export (same bbox as BOUNDS below) from https://overpass-api.de:
//   [out:json];(way["waterway"~"^(river|stream|canal)$"](S,W,N,E);
//   way["natural"="water"](S,W,N,E);relation["natural"="water"](S,W,N,E);
//   way["landuse"="reservoir"](S,W,N,E);)->.a;.a out geom;
//   relation["boundary"="administrative"]["admin_level"~"^(4|5)$"](S,W,N,E)->.r;
//   .r out tags;way(r.r)(S,W,N,E);out geom;
//
// Usage:  node scripts/build-topo.mjs <osm.json>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import sharp from "sharp";

const osmFile = process.argv[2];
if (!osmFile) {
  console.error("usage: node scripts/build-topo.mjs <osm.json>");
  process.exit(1);
}

// ------------------------------------------------------------ the frame
// ~78 × 78 km around Jamshedpur: Dalma hills, Chandil reservoir, the
// Subarnarekha–Kharkai confluence, out to Ghatshila and the state borders
const BOUNDS = { west: 85.8, east: 86.56, south: 22.45, north: 23.15 };
const Z = 12;
const VW = 1000; // viewBox width (height follows the projection)
const GRID = 1500; // contour grid width (samples)
const SMOOTH = 2.6; // gaussian σ in grid samples: removes SRTM speckle, keeps the hills
const STEP = 10; // contour interval (m)
const INDEX = 50; // every 5th contour is an index contour

const mx = (lon) => ((lon + 180) / 360) * 256;
const my = (lat) => {
  const s = Math.sin((lat * Math.PI) / 180);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 256;
};
const X0 = mx(BOUNDS.west);
const X1 = mx(BOUNDS.east);
const Y0 = my(BOUNDS.north);
const Y1 = my(BOUNDS.south);
const VH = Math.round((VW * (Y1 - Y0)) / (X1 - X0));
const px = (lon) => ((mx(lon) - X0) / (X1 - X0)) * VW;
const py = (lat) => ((my(lat) - Y0) / (Y1 - Y0)) * VH;
const at = ([lon, lat]) => [px(lon), py(lat)];

// ------------------------------------------------------------ helpers
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a];
    const [bx, by] = pts[b];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    let max = 0;
    let idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = len < 1e-9 ? Math.hypot(pts[i][0] - ax, pts[i][1] - ay) : Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len;
      if (d > max) {
        max = d;
        idx = i;
      }
    }
    if (max > tol && idx > 0) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}
const length = (pts) => {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return s;
};
const area = (pts) => {
  let s = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) s += (pts[j][0] + pts[i][0]) * (pts[j][1] - pts[i][1]);
  return Math.abs(s / 2);
};
// compact relative path data, one decimal
const r1 = (n) => {
  const v = Math.round(n * 10) / 10;
  return (Object.is(v, -0) ? 0 : v).toString().replace(/^(-?)0\./, "$1.");
};
function pathData(lines, close = false) {
  let d = "";
  for (const l of lines) {
    if (l.length < 2) continue;
    let [x, y] = [Math.round(l[0][0] * 10) / 10, Math.round(l[0][1] * 10) / 10];
    d += `M${r1(x)} ${r1(y)}l`;
    let first = true;
    for (let i = 1; i < l.length; i++) {
      const nx = Math.round(l[i][0] * 10) / 10;
      const ny = Math.round(l[i][1] * 10) / 10;
      const dx = nx - x;
      const dy = ny - y;
      if (!dx && !dy) continue;
      const sx = r1(dx);
      const sy = r1(dy);
      d += (first || sx.startsWith("-") ? "" : " ") + sx + (sy.startsWith("-") ? "" : " ") + sy;
      first = false;
      x = nx;
      y = ny;
    }
    if (close) d += "z";
  }
  return d;
}
function blur(src, w, h, sigma) {
  const r = Math.ceil(sigma * 3);
  const k = [];
  let sum = 0;
  for (let i = -r; i <= r; i++) {
    const v = Math.exp(-(i * i) / (2 * sigma * sigma));
    k.push(v);
    sum += v;
  }
  for (let i = 0; i < k.length; i++) k[i] /= sum;
  const tmp = new Float32Array(w * h);
  const dst = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let a = 0;
      for (let i = -r; i <= r; i++) a += src[y * w + Math.min(w - 1, Math.max(0, x + i))] * k[i + r];
      tmp[y * w + x] = a;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let a = 0;
      for (let i = -r; i <= r; i++) a += tmp[Math.min(h - 1, Math.max(0, y + i)) * w + x] * k[i + r];
      dst[y * w + x] = a;
    }
  return dst;
}

// ------------------------------------------------------------ elevation
const scale = 2 ** Z;
const tx0 = Math.floor((X0 * scale) / 256);
const tx1 = Math.floor((X1 * scale) / 256);
const ty0 = Math.floor((Y0 * scale) / 256);
const ty1 = Math.floor((Y1 * scale) / 256);
const TW = (tx1 - tx0 + 1) * 256;
const TH = (ty1 - ty0 + 1) * 256;
const tiles = new Float32Array(TW * TH);
console.log(`fetching ${(tx1 - tx0 + 1) * (ty1 - ty0 + 1)} elevation tiles at z${Z}…`);
for (let ty = ty0; ty <= ty1; ty++)
  for (let tx = tx0; tx <= tx1; tx++) {
    const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${tx}/${ty}.png`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    const { data } = await sharp(Buffer.from(await res.arrayBuffer())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const i = (y * 256 + x) * 3;
        tiles[((ty - ty0) * 256 + y) * TW + (tx - tx0) * 256 + x] = data[i] * 256 + data[i + 1] + data[i + 2] / 256 - 32768;
      }
  }
const GW = GRID;
const GH = Math.round((GRID * VH) / VW);
const raw = new Float32Array(GW * GH);
for (let y = 0; y < GH; y++)
  for (let x = 0; x < GW; x++) {
    const fx = Math.min(TW - 2, Math.max(0, X0 * scale - tx0 * 256 + (x / (GW - 1)) * (X1 - X0) * scale));
    const fy = Math.min(TH - 2, Math.max(0, Y0 * scale - ty0 * 256 + (y / (GH - 1)) * (Y1 - Y0) * scale));
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const ax = fx - ix;
    const ay = fy - iy;
    const a = tiles[iy * TW + ix];
    const b = tiles[iy * TW + ix + 1];
    const c = tiles[(iy + 1) * TW + ix];
    const d = tiles[(iy + 1) * TW + ix + 1];
    raw[y * GW + x] = (a * (1 - ax) + b * ax) * (1 - ay) + (c * (1 - ax) + d * ax) * ay;
  }
const elev = blur(raw, GW, GH, SMOOTH);
let lo = Infinity;
let hi = -Infinity;
for (const v of elev) {
  lo = Math.min(lo, v);
  hi = Math.max(hi, v);
}
console.log(`elevation ${Math.round(lo)}–${Math.round(hi)} m`);

// ------------------------------------------------------------ contours
// marching squares; points are keyed by the grid edge they sit on, so the
// segments of one level link up exactly into polylines
const toView = (gx, gy) => [(gx / (GW - 1)) * VW, (gy / (GH - 1)) * VH];
function contour(level) {
  const pt = new Map(); // edge id → [x, y]
  const link = new Map(); // edge id → [edge ids]
  const edgePt = (id) => {
    let p = pt.get(id);
    if (p) return p;
    const cell = id >> 1;
    const gx = cell % GW;
    const gy = (cell / GW) | 0;
    if (id & 1) {
      // vertical edge: (gx, gy) → (gx, gy+1)
      const a = elev[gy * GW + gx];
      const b = elev[(gy + 1) * GW + gx];
      p = toView(gx, gy + (level - a) / (b - a));
    } else {
      const a = elev[gy * GW + gx];
      const b = elev[gy * GW + gx + 1];
      p = toView(gx + (level - a) / (b - a), gy);
    }
    pt.set(id, p);
    return p;
  };
  const join = (e1, e2) => {
    (link.get(e1) || link.set(e1, []).get(e1)).push(e2);
    (link.get(e2) || link.set(e2, []).get(e2)).push(e1);
  };
  for (let y = 0; y < GH - 1; y++)
    for (let x = 0; x < GW - 1; x++) {
      const i = y * GW + x;
      const a = elev[i] > level;
      const b = elev[i + 1] > level;
      const c = elev[i + GW + 1] > level;
      const d = elev[i + GW] > level;
      const k = (a ? 8 : 0) | (b ? 4 : 0) | (c ? 2 : 0) | (d ? 1 : 0);
      if (k === 0 || k === 15) continue;
      const T = i * 2; // top edge
      const B = (i + GW) * 2; // bottom edge
      const L = i * 2 + 1; // left edge
      const R = (i + 1) * 2 + 1; // right edge
      switch (k) {
        case 1: case 14: join(L, B); break;
        case 2: case 13: join(B, R); break;
        case 3: case 12: join(L, R); break;
        case 4: case 11: join(T, R); break;
        case 6: case 9: join(T, B); break;
        case 7: case 8: join(L, T); break;
        case 5: case 10: {
          const centre = (elev[i] + elev[i + 1] + elev[i + GW + 1] + elev[i + GW]) / 4 > level;
          if ((k === 5) === centre) { join(L, T); join(B, R); }
          else { join(L, B); join(T, R); }
          break;
        }
      }
    }
  // walk the links into polylines
  const seen = new Set();
  const lines = [];
  const walk = (start) => {
    const line = [start];
    seen.add(start);
    let cur = start;
    for (;;) {
      const next = (link.get(cur) || []).find((e) => !seen.has(e));
      if (next === undefined) break;
      seen.add(next);
      line.push(next);
      cur = next;
    }
    return line;
  };
  // open lines start at an end (an edge with one link), then the loops
  for (const [e, l] of link) if (l.length === 1 && !seen.has(e)) lines.push(walk(e));
  for (const e of link.keys())
    if (!seen.has(e)) {
      const l = walk(e);
      l.push(l[0]);
      lines.push(l);
    }
  return lines.map((l) => l.map(edgePt));
}

const minor = [];
const index = [];
let count = 0;
for (let level = Math.ceil(lo / STEP) * STEP; level <= hi; level += STEP) {
  for (const line of contour(level + 0.01)) {
    // drop specks: tiny closed loops are noise at this scale
    if (length(line) < 7) continue;
    const s = simplify(line, 0.3);
    (level % INDEX === 0 ? index : minor).push(s);
    count++;
  }
}
console.log(`${count} contour lines`);

// ------------------------------------------------------------ OSM vectors
const osm = JSON.parse(readFileSync(osmFile, "utf8"));
const wayPts = (geom) => geom.map((g) => at([g.lon, g.lat]));
const key = ([a, b]) => `${a.toFixed(2)},${b.toFixed(2)}`;
function chain(ways) {
  const chains = ways.map((w) => [...w]);
  let merged = true;
  while (merged) {
    merged = false;
    outer: for (let i = 0; i < chains.length; i++)
      for (let j = 0; j < chains.length; j++) {
        if (i === j) continue;
        const a = chains[i];
        const b = chains[j];
        if (key(a[a.length - 1]) === key(b[0])) a.push(...b.slice(1));
        else if (key(a[a.length - 1]) === key(b[b.length - 1])) a.push(...b.slice(0, -1).reverse());
        else if (key(a[0]) === key(b[b.length - 1])) a.unshift(...b.slice(0, -1));
        else if (key(a[0]) === key(b[0])) a.unshift(...b.slice(1).reverse());
        else continue;
        chains.splice(j, 1);
        merged = true;
        break outer;
      }
  }
  return chains;
}
// keep only what can be seen (with a margin), so far-off geometry costs nothing
const M = 30;
const inside = ([x, y]) => x > -M && x < VW + M && y > -M && y < VH + M;
function clipLine(pts) {
  const out = [];
  let cur = [];
  for (let i = 0; i < pts.length; i++) {
    const keepPt = inside(pts[i]) || (i > 0 && inside(pts[i - 1])) || (i < pts.length - 1 && inside(pts[i + 1]));
    if (keepPt) cur.push(pts[i]);
    else if (cur.length) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  return out.filter((l) => l.length > 1);
}

const water = []; // closed rings (evenodd)
const rivers = [];
const streams = [];
const canals = [];
const states = [];
const districts = [];
const named = {}; // river name → lines, for placing river labels on the river
for (const e of osm.elements) {
  const t = e.tags || {};
  if (e.type === "way" && t.waterway) {
    const lines = clipLine(wayPts(e.geometry)).map((l) => simplify(l, 0.25));
    (t.waterway === "river" ? rivers : t.waterway === "canal" ? canals : streams).push(...lines);
    const name = (t["name:en"] || t.name || "").toLowerCase();
    if (t.waterway === "river" && name) (named[name.includes("subarn") ? "Subarnarekha" : name.includes("kharkai") ? "Kharkai" : name] ||= []).push(...lines);
  } else if (e.type === "way" && (t.natural === "water" || t.landuse === "reservoir")) {
    const ring = simplify(wayPts(e.geometry), 0.2);
    if (area(ring) > 0.6 && ring.some(inside)) water.push(ring);
  } else if (e.type === "relation" && t.natural === "water" && e.members) {
    const outer = chain(e.members.filter((m) => m.type === "way" && m.geometry).map((m) => wayPts(m.geometry)));
    for (const ring of outer) {
      const s = simplify(ring, 0.2);
      if (area(s) > 0.6 && s.some(inside)) water.push(s);
    }
  } else if (e.type === "way" && t.boundary === "administrative" && e.geometry) {
    const lines = clipLine(wayPts(e.geometry)).map((l) => simplify(l, 0.3));
    (t.admin_level === "4" ? states : districts).push(...lines);
  }
}
// a state border is also a district border: draw it once, as a state border
const stateKeys = new Set(states.flatMap((l) => l.map(key)));
const districtsOnly = districts.filter((l) => l.filter((p) => stateKeys.has(key(p))).length < l.length * 0.5);

// ------------------------------------------------------------ graticule
const GRAT = 0.05; // degrees
const grat = [];
for (let lon = Math.ceil(BOUNDS.west / GRAT) * GRAT; lon < BOUNDS.east; lon += GRAT) grat.push([[px(lon), 0], [px(lon), VH]]);
for (let lat = Math.ceil(BOUNDS.south / GRAT) * GRAT; lat < BOUNDS.north; lat += GRAT) grat.push([[0, py(lat)], [VW, py(lat)]]);

// ------------------------------------------------------------ the SVG
// colours: the print's greens on mint paper (the paper itself is CSS)
const C = {
  grat: "#9fcaa5",
  minor: "#5aa86a",
  index: "#2f8a49",
  water: "#e4f1e2",
  shore: "#1f8a3c",
  river: "#2c9a4a",
  stream: "#6fb67c",
  state: "#17702f",
  district: "#3f9455",
};
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" width="${VW}" height="${VH}" fill="none" stroke-linecap="round" stroke-linejoin="round">
<path stroke="${C.grat}" stroke-width=".5" d="${pathData(grat)}"/>
<path stroke="${C.minor}" stroke-width=".42" stroke-opacity=".62" d="${pathData(minor)}"/>
<path stroke="${C.index}" stroke-width=".85" stroke-opacity=".85" d="${pathData(index)}"/>
<path stroke="${C.stream}" stroke-width=".45" stroke-opacity=".6" d="${pathData(streams)}"/>
<path stroke="${C.stream}" stroke-width=".4" stroke-opacity=".5" stroke-dasharray="3 2" d="${pathData(canals)}"/>
<path stroke="${C.river}" stroke-width="1.3" d="${pathData(rivers)}"/>
<path fill="${C.water}" fill-rule="evenodd" stroke="${C.shore}" stroke-width="1.6" d="${pathData(water, true)}"/>
<path stroke="${C.district}" stroke-width=".8" stroke-dasharray="5 3" stroke-opacity=".8" d="${pathData(districtsOnly)}"/>
<path stroke="${C.state}" stroke-width="1.7" stroke-dasharray="10 3 2 3" d="${pathData(states)}"/>
</svg>`;
mkdirSync("public/map", { recursive: true });
writeFileSync("public/map/jamshedpur-topo.svg", svg);
console.log(`public/map/jamshedpur-topo.svg ${(svg.length / 1024).toFixed(0)} KB`);
// a quick raster preview for checking the build (not used by the site)
if (process.env.PREVIEW) await sharp(Buffer.from(svg), { density: 144 }).flatten({ background: "#eef6ec" }).png().toFile(process.env.PREVIEW);

// ------------------------------------------------------------ labels
// curated: real names at real coordinates; positions as % of the frame
const pct = ([lon, lat]) => [+((px(lon) / VW) * 100).toFixed(2), +((py(lat) / VH) * 100).toFixed(2)];
const pctXY = ([x, y]) => [+((x / VW) * 100).toFixed(2), +((y / VH) * 100).toFixed(2)];
// nearest point of a named river, and its direction there (over ~±12 units)
function onRiver(name, [lon, lat]) {
  const [tx, ty] = at([lon, lat]);
  let best = null;
  for (const l of named[name] || [])
    for (let i = 0; i < l.length; i++) {
      const d = Math.hypot(l[i][0] - tx, l[i][1] - ty);
      if (!best || d < best.d) best = { d, l, i };
    }
  if (!best) throw new Error(`no river ${name}`);
  const { l, i } = best;
  const back = (k) => { let j = i; while (j > 0 && Math.hypot(l[j][0] - l[i][0], l[j][1] - l[i][1]) < k) j--; return l[j]; };
  const fwd = (k) => { let j = i; while (j < l.length - 1 && Math.hypot(l[j][0] - l[i][0], l[j][1] - l[i][1]) < k) j++; return l[j]; };
  const a = back(12);
  const b = fwd(12);
  let deg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  if (deg > 90) deg -= 180;
  if (deg < -90) deg += 180;
  return { pos: pctXY(l[i]), rotate: Math.round(deg) };
}
const LABELS = [
  { text: "Dalma Pahar", kind: "peak", at: [86.2192, 22.8902], note: "925 m" },
  // river labels snap onto the river itself and follow its direction
  { text: "Subarnarekha", kind: "river", near: [86.08, 22.862], river: "Subarnarekha" },
  { text: "Kharkai", kind: "river", near: [85.875, 22.66], river: "Kharkai" },
  { text: "Chandil Reservoir", kind: "water", at: [86.0, 22.995] },
  { text: "Jharkhand", kind: "region", at: [85.99, 22.62] },
  { text: "West Bengal", kind: "region", at: [86.39, 22.99] },
  { text: "Odisha", kind: "region", at: [86.27, 22.535] },
  { text: "Ghatshila", kind: "town", at: [86.4768, 22.5853] },
  { text: "Saraikela", kind: "town", at: [85.9313, 22.6996] },
  { text: "Jaduguda", kind: "town", at: [86.35, 22.6556] },
  { text: "Chandil", kind: "town", at: [86.05, 22.958] },
];
const graticuleLabels = {
  lon: [85.9, 86.1, 86.3, 86.5].map((lon) => ({ text: `${Math.floor(lon)}°${String(Math.round((lon % 1) * 60)).padStart(2, "0")}′E`, x: pct([lon, 0])[0] })),
  lat: [22.5, 22.7, 22.9, 23.1].map((lat) => ({ text: `${Math.floor(lat)}°${String(Math.round((lat % 1) * 60)).padStart(2, "0")}′N`, y: pct([0, lat])[1] })),
};
// the CITY of Jamshedpur (OSM place=city node), not the plant
const CITY = pct([86.203, 22.8015]);

const js = `// GENERATED by scripts/build-topo.mjs. Do not edit by hand.
// The print (public/map/jamshedpur-topo.svg) and its overlay share one frame;
// overlay positions are % of that frame.
export const TOPO = {
  src: "/map/jamshedpur-topo.svg",
  width: ${VW},
  height: ${VH},
  bounds: ${JSON.stringify(BOUNDS)},
  interval: ${STEP},
  indexInterval: ${INDEX},
  elevation: [${Math.round(lo)}, ${Math.round(hi)}],
  city: ${JSON.stringify(CITY)},
  labels: ${JSON.stringify(LABELS.map(({ at: a, near, river, ...l }) => (river ? { ...l, ...onRiver(river, near) } : { ...l, pos: pct(a) })))},
  graticule: ${JSON.stringify(graticuleLabels)},
};
`;
writeFileSync("src/data/map/topo.js", js);
console.log("wrote src/data/map/topo.js");
