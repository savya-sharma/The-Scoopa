// Extracts the front-panel artwork from a photo of the packaging reference:
// the face's four corners (measured in the photo) are mapped back to a flat
// rectangle with a perspective (homography) transform and bicubic sampling.
//
//   node scripts/extract-wrapper.mjs <reference.png>
//   → public/images/packaging/scoopa-wrapper.webp   (front and back panel art)
//
// ⚠️ TEMPORARY ARTWORK: this is reconstructed from a small render of the
// approved packaging direction (≈212×400px of usable face), so it is soft
// when enlarged. Replace it with the production wrapper file when supplied:
// same file name, or set `pack.art` per product in src/data/products.js.
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const [src] = process.argv.slice(2);
if (!src) {
  console.error("usage: node scripts/extract-wrapper.mjs <reference.png>");
  process.exit(1);
}

// front-face corners in the 461×467 reference (px), inset ~1px from the edges
const TL = [167.6, 36.2];
const TR = [377.6, 51.8];
const BR = [376.6, 426.0];
const BL = [167.0, 440.0];

// output: the box's front proportions (W:H = 0.62, src/components/product/PackBox.js)
const OUT_W = 620;
const OUT_H = 1000;

// homography from the unit square to the quad (Heckbert)
function squareToQuad([x0, y0], [x1, y1], [x2, y2], [x3, y3]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den;
  const h = (dx1 * sy - sx * dy1) / den;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h];
}
const [a, b, c, d, e, f, g, h] = squareToQuad(TL, TR, BR, BL);
const map = (u, v) => {
  const w = g * u + h * v + 1;
  return [(a * u + b * v + c) / w, (d * u + e * v + f) / w];
};

const { data, info } = await sharp(src).flatten({ background: "#ffffff" }).raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;
const C = info.channels;
const px = (x, y, k) => data[(Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * C + k];
// Catmull-Rom bicubic sampling
const cub = (p0, p1, p2, p3, t) => p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
const sample = (x, y, k) => {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const row = (yy) => cub(px(ix - 1, yy, k), px(ix, yy, k), px(ix + 1, yy, k), px(ix + 2, yy, k), fx);
  return cub(row(iy - 1), row(iy), row(iy + 1), row(iy + 2), fy);
};

const out = Buffer.alloc(OUT_W * OUT_H * 3);
for (let y = 0; y < OUT_H; y++)
  for (let x = 0; x < OUT_W; x++) {
    const [sx, sy] = map((x + 0.5) / OUT_W, (y + 0.5) / OUT_H);
    for (let k = 0; k < 3; k++) out[(y * OUT_W + x) * 3 + k] = Math.max(0, Math.min(255, Math.round(sample(sx - 0.5, sy - 0.5, k))));
  }

mkdirSync("public/images/packaging", { recursive: true });
await sharp(out, { raw: { width: OUT_W, height: OUT_H, channels: 3 } })
  .sharpen({ sigma: 0.8 })
  .webp({ quality: 90 })
  .toFile("public/images/packaging/scoopa-wrapper.webp");
console.log(`wrote public/images/packaging/scoopa-wrapper.webp (${OUT_W}×${OUT_H})`);
