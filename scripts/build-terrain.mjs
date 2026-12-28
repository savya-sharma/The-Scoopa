// Builds the data behind the Jamshedpur 3D terrain (src/components/map/terrainScene.js).
//
// Two elevation layers in ONE coordinate system (Web Mercator), shaded by the
// same shader with the same vertical scale, so the camera can fly from India
// down to Jamshedpur without any change of geometry, scale or lighting:
//
//   public/terrain/india.webp    all of India, coarser (seen from high up)
//   public/terrain/region.webp   Jharkhand and surroundings, detailed (fades in
//                                as the camera descends)
//   src/data/map/terrain.js          layer bounds, the vertical scale, and the
//                                India outline, Jharkhand's border, rivers and
//                                places, in Mercator units
//
// Texture channels:  R = √elevation high byte, B = low byte (12 bits used)
//                    G = masks: 0 outside India · 128 India · 255 Jharkhand
// Elevation is gently compressed above 1500 m so the Himalaya don't swamp the
// story's region; the compression is identical in both layers.
//
// Sources (credited on the page, src/data/content.js → location.mapCredit):
//   • elevation: AWS Terrain Tiles (Terrarium), open data — fetched here
//   • India outline: DataMeet india-composite.geojson (CC BY 4.0), as per the
//     Survey of India
//   • state outline: DataMeet states.geojson (CC BY 4.0)
//   • rivers: OpenStreetMap contributors (ODbL), an Overpass export
//
// Usage:
//   node scripts/build-terrain.mjs <india-composite.geojson> <states.geojson> <osm-rivers.json>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import sharp from "sharp";

const [indiaFile, statesFile, riversFile] = process.argv.slice(2);
if (!indiaFile || !statesFile || !riversFile) {
  console.error("usage: node scripts/build-terrain.mjs <india-composite.geojson> <states.geojson> <osm-rivers.json>");
  process.exit(1);
}

const LAYERS = {
  // well beyond India on every side: the camera must never see this layer's edge
  india: { z: 6, bounds: { west: 52, east: 114, south: -6, north: 45 }, outW: 1600, blur: 1.2 },
  region: { z: 9, bounds: { west: 83.1, east: 88.2, south: 21.6, north: 25.5 }, outW: 1536, blur: 1.8 },
};

// Mercator in "z0 pixels" (0–256 across the world): the shared coordinate system
const mx = (lon) => ((lon + 180) / 360) * 256;
const my = (lat) => {
  const s = Math.sin((lat * Math.PI) / 180);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 256;
};
const merc = ([lon, lat]) => [mx(lon), my(lat)];

// gentle compression of high ground (metres → metres)
const KNEE = 1500;
const compress = (m) => (m <= KNEE ? m : KNEE + (m - KNEE) * 0.35);
const C_MAX = compress(9000);

const r4 = (n) => Math.round(n * 10000) / 10000;
const flat = (pts) => pts.flatMap(([x, y]) => [r4(x), r4(y)]);

function simplifyOpen(pts, tol) {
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
    const len = Math.hypot(dx, dy) || 1e-12;
    let max = 0;
    let idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len;
      if (d > max) { max = d; idx = i; }
    }
    if (max > tol && idx > 0) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}
// a closed ring starts and ends on the same point: split it at the point
// farthest from its start, or it collapses
function simplifyRing(ring, tol) {
  const [fx, fy] = ring[0];
  let far = 0;
  let farD = -1;
  ring.forEach(([x, y], i) => {
    const d = Math.hypot(x - fx, y - fy);
    if (d > farD) { farD = d; far = i; }
  });
  if (far <= 0) return ring;
  return [...simplifyOpen(ring.slice(0, far + 1), tol).slice(0, -1), ...simplifyOpen(ring.slice(far), tol)];
}
const ringArea = (pts) => {
  let s = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) s += (pts[j][0] + pts[i][0]) * (pts[j][1] - pts[i][1]);
  return Math.abs(s / 2);
};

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

// ------------------------------------------------------------ vector data
const india = JSON.parse(readFileSync(indiaFile, "utf8"));
const indiaRings = india.features
  .flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates))
  .map((p) => p[0].map(merc));
const states = JSON.parse(readFileSync(statesFile, "utf8"));
const jhGeom = states.features.find((f) => f.properties.ST_NM === "Jharkhand").geometry;
const jhRings = (jhGeom.type === "Polygon" ? [jhGeom.coordinates] : jhGeom.coordinates).map((p) => p[0].map(merc));

// ------------------------------------------------------------ one layer
async function buildLayer(name, { z, bounds, outW, blur: sigma }) {
  const scale = 2 ** z; // z0 px → zN px
  const X0 = mx(bounds.west);
  const X1 = mx(bounds.east);
  const Y0 = my(bounds.north);
  const Y1 = my(bounds.south);
  const tx0 = Math.floor((X0 * scale) / 256);
  const tx1 = Math.floor((X1 * scale) / 256);
  const ty0 = Math.floor((Y0 * scale) / 256);
  const ty1 = Math.floor((Y1 * scale) / 256);
  const cols = tx1 - tx0 + 1;
  const rows = ty1 - ty0 + 1;
  const W = cols * 256;
  const elev = new Float32Array(W * rows * 256);
  console.log(`${name}: fetching ${cols * rows} tiles at z${z}…`);
  for (let ty = ty0; ty <= ty1; ty++)
    for (let tx = tx0; tx <= tx1; tx++) {
      const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${tx}/${ty}.png`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${url}: ${res.status}`);
      const { data } = await sharp(Buffer.from(await res.arrayBuffer())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      for (let y = 0; y < 256; y++)
        for (let x = 0; x < 256; x++) {
          const i = (y * 256 + x) * 3;
          const h = data[i] * 256 + data[i + 1] + data[i + 2] / 256 - 32768;
          elev[((ty - ty0) * 256 + y) * W + (tx - tx0) * 256 + x] = Math.max(0, h);
        }
    }
  const H = rows * 256;
  const outH = Math.round((outW * (Y1 - Y0)) / (X1 - X0));
  const sample = (fx, fy) => {
    const x = Math.min(W - 2, Math.max(0, fx));
    const y = Math.min(H - 2, Math.max(0, fy));
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const ax = x - ix;
    const ay = y - iy;
    const a = elev[iy * W + ix];
    const b = elev[iy * W + ix + 1];
    const c = elev[(iy + 1) * W + ix];
    const d = elev[(iy + 1) * W + ix + 1];
    return (a * (1 - ax) + b * ax) * (1 - ay) + (c * (1 - ax) + d * ax) * ay;
  };
  const out = new Float32Array(outW * outH);
  let maxM = 0;
  for (let y = 0; y < outH; y++)
    for (let x = 0; x < outW; x++) {
      const m = sample(X0 * scale - tx0 * 256 + (x / outW) * (X1 - X0) * scale, Y0 * scale - ty0 * 256 + (y / outH) * (Y1 - Y0) * scale);
      out[y * outW + x] = compress(m);
      maxM = Math.max(maxM, m);
    }
  const smooth = blur(out, outW, outH, sigma);

  // masks: India (128) and Jharkhand (255), softened at the edges
  const toPx = ([x, y]) => `${(((x - X0) / (X1 - X0)) * outW).toFixed(1)} ${(((y - Y0) / (Y1 - Y0)) * outH).toFixed(1)}`;
  const tol = (X1 - X0) / outW / 2; // half a texel, in Mercator units
  const ringsToPath = (rings) =>
    rings
      .filter((r) => ringArea(r) > tol * tol * 4)
      .map((r) => "M" + simplifyRing(r, tol).map(toPx).join("L") + "Z")
      .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${outW}" height="${outH}"><rect width="100%" height="100%" fill="black"/><path d="${ringsToPath(indiaRings)}" fill="rgb(128,128,128)"/><path d="${ringsToPath(jhRings)}" fill="white"/></svg>`;
  const mask = await sharp(Buffer.from(svg)).blur(name === "india" ? 1 : 2).greyscale().raw().toBuffer();
  const mstride = mask.length / (outW * outH);

  const rgb = Buffer.alloc(outW * outH * 3);
  for (let i = 0; i < outW * outH; i++) {
    // square-root encoding: low ground (the plains) gets ~5× finer steps, so
    // near-flat land doesn't show quantisation blocks in the shading
    const v = Math.round(Math.sqrt(Math.min(1, Math.max(0, smooth[i] / C_MAX))) * 65535);
    rgb[i * 3] = v >> 8;
    rgb[i * 3 + 1] = mask[i * mstride];
    rgb[i * 3 + 2] = v & 0xf0; // 12 bits are plenty and compress far better
  }
  mkdirSync("public/terrain", { recursive: true });
  await sharp(rgb, { raw: { width: outW, height: outH, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(`public/terrain/${name}.webp`);
  console.log(`${name}: ${outW}×${outH}, max ${Math.round(maxM)} m`);
  return { texture: `/terrain/${name}.webp`, size: [outW, outH], merc: [r4(X0), r4(Y0), r4(X1), r4(Y1)] };
}

const indiaLayer = await buildLayer("india", LAYERS.india);
const regionLayer = await buildLayer("region", LAYERS.region);

// ------------------------------------------------------------ lines
// India's outline (major rings only) and Jharkhand's border, in Mercator units
const indiaOutline = indiaRings.filter((r) => ringArea(r) > 0.002).map((r) => flat(simplifyRing(r, 0.016)));
const jhBorder = jhRings.filter((r) => r.length > 40).map((r) => flat(simplifyRing(r, 0.0015)));

const osm = JSON.parse(readFileSync(riversFile, "utf8"));
const groups = {};
for (const w of osm.elements) {
  const raw = (w.tags["name:en"] || w.tags.name || "").toLowerCase();
  const name = raw.includes("subarn") ? "Subarnarekha" : raw.includes("kharkai") ? "Kharkai" : raw.includes("damodar") ? "Damodar" : null;
  if (!name) continue;
  (groups[name] ||= []).push(w.geometry.map((g) => [g.lon, g.lat]));
}
const key = ([a, b]) => `${a.toFixed(5)},${b.toFixed(5)}`;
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
        else continue;
        chains.splice(j, 1);
        merged = true;
        break outer;
      }
  }
  return chains;
}
const rivers = Object.entries(groups).map(([name, ways]) => ({
  name,
  lines: chain(ways)
    .filter((c) => c.length > 20)
    .map((c) => flat(simplifyOpen(c.map(merc), 0.0006))),
}));

// places: city centres for orientation only (not sites)
const places = {
  jamshedpur: merc([86.18, 22.8]), // the CITY of Jamshedpur, not the plant
  ranchi: merc([85.33, 23.34]),
  india: merc([78.8, 22.2]), // where the "India" label sits
};

const js = `// GENERATED by scripts/build-terrain.mjs. Do not edit by hand.
// All positions are Web Mercator "z0 pixels" (0–256 across the world).
// Textures: R/B = 12-bit √elevation (compressed above ${KNEE} m; square it to decode), G = masks
// (0 outside India · 128 India · 255 Jharkhand).
export const TERRAIN = {
  // elevation 1.0 in a texture = ${Math.round(C_MAX)} m after compression
  maxElevation: ${Math.round(C_MAX)},
  layers: {
    india: ${JSON.stringify(indiaLayer)},
    region: ${JSON.stringify(regionLayer)},
  },
};
export const terrainIndiaOutline = ${JSON.stringify(indiaOutline)};
export const terrainBorder = ${JSON.stringify(jhBorder)};
export const terrainRivers = ${JSON.stringify(rivers)};
export const terrainPlaces = ${JSON.stringify(Object.fromEntries(Object.entries(places).map(([k, v]) => [k, v.map(r4)])))};
`;
writeFileSync("src/data/map/terrain.js", js);
console.log("wrote src/data/map/terrain.js", (js.length / 1024).toFixed(1) + " KB", {
  outline: indiaOutline.map((r) => r.length / 2),
  border: jhBorder.map((r) => r.length / 2),
  rivers: rivers.map((r) => [r.name, r.lines.map((l) => l.length / 2)]),
});
