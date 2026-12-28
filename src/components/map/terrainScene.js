// ============================================================================
// The Jamshedpur terrain (Three.js). Loaded lazily by Location.js.
//
// India, in 3D from the first frame. Two elevation layers share ONE
// coordinate system, ONE vertical scale and ONE shader (scripts/build-terrain.mjs):
//   • india  — the whole country, seen from high up
//   • region — Jharkhand in detail; it fades in as the camera descends, so
//              the close-up stays sharp without any change of look
// The shader: hillshade lit from the north-west on a warm elevation ramp
// (snow on the Himalaya), contours that appear as you get closer, India
// emphasised against its neighbours and the sea, Jharkhand highlighted, and an
// illustrative grid ring around Jamshedpur.
// Draped lines: India's outline, Jharkhand's border, rivers (OpenStreetMap),
// and a slow flow along the Subarnarekha. Labels and the marker are HTML,
// projected every frame.
//
// Everything is driven by setProgress(p) (0–1, from the scroll), so scrubbing
// is smooth and identical in both directions. It renders only when something
// changed (or while the river flow is visible).
// ============================================================================
import * as THREE from "three";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { TERRAIN, terrainBorder, terrainIndiaOutline, terrainPlaces, terrainRivers } from "@/data/map/terrain";

// world units: India's layer is 30 units wide; Mercator → world is uniform
const L_INDIA = TERRAIN.layers.india;
const L_REGION = TERRAIN.layers.region;
// A fixed reference (India's own extent, lon 67.6–97.8°, lat 6.4–37.4°, in
// Mercator) sets the world scale and origin, independent of how far the
// texture layers reach.
const REF = [176.0711, 99.2858, 197.5467, 123.4394];
const SCALE = 30 / (REF[2] - REF[0]);
const CX = (REF[0] + REF[2]) / 2;
const CY = (REF[1] + REF[3]) / 2;
const toWorldXZ = (mx, my) => [(mx - CX) * SCALE, (my - CY) * SCALE];
// vertical scale: elevation 1.0 (texture) → world units (≈ ×15 exaggeration)
const HEIGHT = 0.6;

const VERT = /* glsl */ `
uniform sampler2D uMap;
uniform float uHeight;
uniform float uLift;
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec3 p = position;
  p.y += texture2D(uMap, uv).r * uHeight + uLift;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uTexel;     // one texel, in UV
uniform vec2 uTexelW;    // one texel, in world units
uniform float uHeight;
uniform float uMetres;   // elevation 1.0 in (compressed) metres
uniform float uHighlight;
uniform float uFocus;
uniform vec2 uCity;
uniform vec3 uFog;
uniform vec2 uFogRange;
uniform float uOpacity;
uniform float uEdge;     // how much of the layer's border fades out
uniform float uDetail;   // 1 = the detailed layer: blends over the India layer by alpha
varying vec2 vUv;
varying vec3 vWorld;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
// rotated, layered noise: no axis-aligned blocks at any zoom
float fbm(vec2 p) {
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  float a = 0.0, w = 0.5;
  for (int i = 0; i < 3; i++) { a += w * vnoise(p); p = r * p * 2.03 + 3.1; w *= 0.5; }
  return a / 0.875;
}
float H(vec2 uv) { return texture2D(uMap, uv).r; }
float lineAA(float x) {
  float w = fwidth(x);
  return (1.0 - clamp(abs(fract(x - 0.5) - 0.5) / w, 0.0, 1.0)) * (1.0 - smoothstep(0.25, 0.6, w));
}

void main() {
  vec4 t = texture2D(uMap, vUv);
  float e = t.r;
  float m = e * uMetres;
  float g = t.g;
  float india = clamp(g * 2.0, 0.0, 1.0);
  float jh = clamp((g - 0.5) * 2.0, 0.0, 1.0);

  // normal from the elevation, in world units (consistent across both layers)
  float hl = H(vUv - vec2(uTexel.x, 0.0));
  float hr = H(vUv + vec2(uTexel.x, 0.0));
  float hd = H(vUv - vec2(0.0, uTexel.y));
  float hu = H(vUv + vec2(0.0, uTexel.y));
  vec3 n = normalize(vec3((hl - hr) * uHeight / (2.0 * uTexelW.x), 1.0, (hu - hd) * uHeight / (2.0 * uTexelW.y)));
  float slope = 1.0 - n.y;

  // elevation ramp (metres): sand → apricot → terracotta → rock → snow
  vec3 col = mix(vec3(0.95, 0.87, 0.74), vec3(0.91, 0.66, 0.49), smoothstep(30.0, 450.0, m));
  col = mix(col, vec3(0.79, 0.45, 0.36), smoothstep(450.0, 1000.0, m));
  col = mix(col, vec3(0.62, 0.42, 0.38), smoothstep(1700.0, 2600.0, m));
  col = mix(col, vec3(0.99, 0.97, 0.94), smoothstep(2900.0, 3600.0, m));

  // texture in world space (identical on both layers)
  vec2 wp = vWorld.xz;
  float nz = fbm(wp * 70.0);
  float veg = smoothstep(0.42, 0.78, fbm(wp * 7.0 + 7.0)) * (1.0 - smoothstep(0.02, 0.12, slope)) * (1.0 - smoothstep(600.0, 1400.0, m));
  col = mix(col, vec3(0.62, 0.68, 0.52), veg * 0.26);
  col *= 0.94 + nz * 0.12;

  // light
  vec3 sun = normalize(vec3(-0.55, 0.62, -0.55));
  col *= 0.6 + 0.58 * clamp(dot(n, sun), 0.0, 1.0);
  col = mix(col, col * vec3(0.86, 0.84, 0.95), smoothstep(0.08, 0.35, slope) * 0.4);

  // contours, only once they're readable (they fade out from afar)
  // (India only: the neighbours stay quiet)
  col = mix(col, vec3(0.06, 0.18, 0.44), (lineAA(m / 60.0) * 0.09 + lineAA(m / 300.0) * 0.15) * india);

  // India against its neighbours and the sea
  vec3 sea = vec3(0.86, 0.91, 0.9) + (fbm(wp * 3.0) - 0.5) * 0.03;
  vec3 neighbour = mix(vec3(dot(col, vec3(0.333))), col, 0.25) * 0.55 + vec3(1.0, 0.97, 0.91) * 0.45;
  vec3 outside = mix(neighbour, sea, 1.0 - smoothstep(0.0, 4.0, m));
  col = mix(outside, col, india);

  // Jharkhand
  vec3 soft = mix(vec3(dot(col, vec3(0.333))), col, 0.35) * 0.9 + 0.12;
  col = mix(col, soft, india * (1.0 - jh) * uHighlight * 0.7);
  float rim = smoothstep(0.15, 0.5, jh) * (1.0 - smoothstep(0.5, 0.85, jh));
  col = mix(col, vec3(1.0, 0.97, 0.91), rim * uHighlight * 0.3);

  // the illustrative focus ring around Jamshedpur
  float d = distance(vWorld.xz, uCity);
  float R = 0.32 * uFocus;
  float inside = 1.0 - smoothstep(R * 0.82, R, d);
  float grid = max(lineAA(vWorld.x / 0.038), lineAA(vWorld.z / 0.038));
  col = mix(col, vec3(1.0, 0.97, 0.91), inside * (0.16 + grid * 0.5) * uFocus);
  float ring = 1.0 - clamp(abs(d - R) / fwidth(d) / 1.5, 0.0, 1.0);
  col = mix(col, vec3(0.09, 0.66, 0.58), ring * uFocus * 0.9);

  // haze: into the distance, and at the layer's edges
  float dist = length(vWorld - cameraPosition);
  // (light: depth, not a cream wash over the far half of the frame)
  col = mix(col, uFog, smoothstep(uFogRange.x, uFogRange.y, dist) * 0.45);
  float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  float edgeMix = smoothstep(0.0, uEdge, edge);

  gl_FragColor = uDetail > 0.5 ? vec4(col, uOpacity * edgeMix) : vec4(mix(uFog, col, edgeMix), 1.0);
}
`;

const smooth = (t) => t * t * (3 - 2 * t);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const range = (p, a, b) => clamp01((p - a) / (b - a));

async function loadImage(src) {
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  await img.decode();
  return img;
}

// decode a layer image: 12-bit √elevation (R high, B low) + masks (G)
// → a half-float texture (smooth interpolation) and CPU heights for draping
function decodeLayer(img) {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const px = ctx.getImageData(0, 0, c.width, c.height).data;
  const w = c.width;
  const h = c.height;
  const elev = new Float32Array(w * h);
  const half = new Uint16Array(w * h * 2);
  for (let y = 0; y < h; y++) {
    const dst = (h - 1 - y) * w; // data textures aren't flipped: north → v = 1
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = (px[i] * 256 + px[i + 2]) / 65535;
      const e = r * r; // stored as √elevation (finer steps on low ground)
      elev[y * w + x] = e;
      half[(dst + x) * 2] = THREE.DataUtils.toHalfFloat(e);
      half[(dst + x) * 2 + 1] = THREE.DataUtils.toHalfFloat(px[i + 1] / 255);
    }
  }
  const tex = new THREE.DataTexture(half, w, h, THREE.RGFormat, THREE.HalfFloatType);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  const sample = (u, v) => {
    const fx = clamp01(u) * (w - 1);
    const fy = clamp01(v) * (h - 1);
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const ax = fx - ix;
    const ay = fy - iy;
    const at = (xx, yy) => elev[Math.min(h - 1, yy) * w + Math.min(w - 1, xx)];
    return (at(ix, iy) * (1 - ax) + at(ix + 1, iy) * ax) * (1 - ay) + (at(ix, iy + 1) * (1 - ax) + at(ix + 1, iy + 1) * ax) * ay;
  };
  return { tex, sample, w, h };
}

export async function createTerrainScene({ canvas, overlay }) {
  let alive = true;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const CREAM = new THREE.Color("#FFF8E9");
  renderer.setClearColor(CREAM, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.02, 200);
  const disposables = [];
  const fogSRGB = new THREE.Vector3(1.0, 248 / 255, 233 / 255); // raw sRGB (the shader is unmanaged)

  // ------------------------------------------------------------ layers
  const makeLayer = (layer, decoded, opts) => {
    const [x0, z0] = toWorldXZ(layer.merc[0], layer.merc[1]);
    const [x1, z1] = toWorldXZ(layer.merc[2], layer.merc[3]);
    const w = x1 - x0;
    const d = z1 - z0;
    const geo = new THREE.PlaneGeometry(w, d, opts.segX, Math.round((opts.segX * d) / w));
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: opts.transparent,
      depthWrite: !opts.transparent,
      polygonOffset: opts.transparent,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
      uniforms: {
        uMap: { value: decoded.tex },
        uTexel: { value: new THREE.Vector2(1 / decoded.w, 1 / decoded.h) },
        uTexelW: { value: new THREE.Vector2(w / decoded.w, d / decoded.h) },
        uHeight: { value: HEIGHT },
        uLift: { value: opts.lift || 0 },
        uMetres: { value: TERRAIN.maxElevation },
        uHighlight: { value: 0 },
        uFocus: { value: 0 },
        uCity: { value: new THREE.Vector2() },
        uFog: { value: fogSRGB },
        uFogRange: { value: new THREE.Vector2(30, 80) },
        uOpacity: { value: opts.transparent ? 0 : 1 },
        uEdge: { value: opts.edge },
        uDetail: { value: opts.transparent ? 1 : 0 },
      },
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
    mesh.renderOrder = opts.order;
    mesh.visible = !opts.transparent;
    scene.add(mesh);
    disposables.push(geo, mat, decoded.tex);
    return { mesh, mat, x0, z0, x1, z1, decoded };
  };

  const indiaImg = await loadImage(L_INDIA.texture);
  if (!alive) return null;
  const india = makeLayer(L_INDIA, decodeLayer(indiaImg), { segX: 512, transparent: false, order: 0, edge: 0.01 });
  let region = null;

  // heights for draping: the detailed layer where it exists
  const heightAt = (x, z) => {
    const L = region && x > region.x0 && x < region.x1 && z > region.z0 && z < region.z1 ? region : india;
    return L.decoded.sample((x - L.x0) / (L.x1 - L.x0), (z - L.z0) / (L.z1 - L.z0)) * HEIGHT;
  };
  const worldAt = (mx, my, lift = 0) => {
    const [x, z] = toWorldXZ(mx, my);
    return new THREE.Vector3(x, heightAt(x, z) + lift, z);
  };

  // ------------------------------------------------------------ lines
  const lineMats = [];
  const lines = { outline: [], border: [], rivers: [], flow: [] };
  const makeLine = (flatMerc, { color, width, lift = 0.006, opacity = 1, dashed = false, group }) => {
    const pts = [];
    for (let i = 0; i < flatMerc.length; i += 2) {
      const p = worldAt(flatMerc[i], flatMerc[i + 1], lift);
      pts.push(p.x, p.y, p.z);
    }
    if (pts.length < 6) return;
    const g = new LineGeometry();
    g.setPositions(pts);
    const m = new LineMaterial({ color, linewidth: width, transparent: true, opacity, worldUnits: false, depthTest: false, dashed, dashSize: 0.025, gapSize: 0.035 });
    const line = new Line2(g, m);
    if (dashed) line.computeLineDistances();
    line.renderOrder = 10;
    line.userData.total = pts.length / 3 - 1;
    g.instanceCount = 0;
    scene.add(line);
    lineMats.push(m);
    disposables.push(g, m);
    lines[group].push(line);
  };
  const buildLines = () => {
    Object.values(lines).forEach((arr) =>
      arr.forEach((l) => {
        scene.remove(l);
        l.geometry.dispose();
        l.material.dispose();
      }),
    );
    lineMats.length = 0;
    Object.keys(lines).forEach((k) => (lines[k] = []));
    terrainIndiaOutline.forEach((r) => {
      makeLine(r, { color: 0x102d70, width: 3, lift: 0.01, group: "outline" });
    });
    terrainBorder.forEach((r) => {
      makeLine(r, { color: 0x102d70, width: 5, group: "border" });
      makeLine(r, { color: 0xfff8e9, width: 2.2, lift: 0.008, group: "border" });
    });
    terrainRivers.forEach((r) =>
      r.lines.forEach((l) => {
        makeLine(l, { color: 0x1b4f9c, width: r.name === "Damodar" ? 2 : 2.8, opacity: 0.85, group: "rivers" });
        if (r.name === "Subarnarekha") makeLine(l, { color: 0xfff8e9, width: 2.4, lift: 0.009, dashed: true, opacity: 0.95, group: "flow" });
      }),
    );
    lineMats.forEach((m) => m.resolution.set(width, height));
  };

  // ------------------------------------------------------------ places + camera path
  const P = terrainPlaces;
  const city = worldAt(P.jamshedpur[0], P.jamshedpur[1]);
  const indiaCentre = worldAt(P.india[0], P.india[1]);
  const ring = terrainBorder[0];
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < ring.length; i += 2) {
    sx += ring[i];
    sy += ring[i + 1];
  }
  const jhCentre = worldAt(sx / (ring.length / 2), sy / (ring.length / 2));
  [india.mat].forEach((m) => m.uniforms.uCity.value.set(city.x, city.z));

  const anchors = {};
  const placeAnchors = () => {
    anchors.india = worldAt(P.india[0], P.india[1], 0.05);
    anchors.state = jhCentre.clone().setY(heightAt(jhCentre.x, jhCentre.z) + 0.04);
    anchors.capital = worldAt(P.ranchi[0], P.ranchi[1], 0.02);
    anchors.city = worldAt(P.jamshedpur[0], P.jamshedpur[1]);
    const s = terrainRivers.find((r) => r.name === "Subarnarekha");
    const l = s?.lines.reduce((a, b) => (b.length > a.length ? b : a), []);
    if (l?.length) {
      // a point downstream (east) of the city, clear of the marker's label
      const goal = P.jamshedpur[0] + 0.24;
      let best = 0;
      for (let i = 0; i < l.length; i += 2) if (Math.abs(l[i] - goal) < Math.abs(l[best] - goal)) best = i;
      anchors.river = worldAt(l[best], l[best + 1], 0.01);
    }
  };
  placeAnchors();
  const labelEls = [...overlay.querySelectorAll("[data-anchor]")];

  // keyframes: a target and the camera's offset from it
  const key = (target, offset) => ({ target, offset });
  const K = [
    key(new THREE.Vector3(indiaCentre.x - 0.4, 0, indiaCentre.z - 0.2), new THREE.Vector3(-2.5, 33, 19)), // India, aerial
    key(new THREE.Vector3(indiaCentre.x + 0.6, 0, indiaCentre.z + 0.1), new THREE.Vector3(2, 31.5, 18)), // a subtle drift
    key(new THREE.Vector3(jhCentre.x, jhCentre.y, jhCentre.z + 0.3), new THREE.Vector3(0.6, 6.2, 6.4)), // Jharkhand
    key(new THREE.Vector3(city.x, city.y, city.z), new THREE.Vector3(-0.55, 1.05, 1.5)), // Jamshedpur
    key(new THREE.Vector3(city.x + 0.17, city.y, city.z - 0.03), new THREE.Vector3(0.65, 0.82, 1.32)), // settle
  ];
  // between keys: the target glides, the offset turns, and the distance
  // changes geometrically (a natural zoom: equal steps feel equal)
  // (writes into reusable vectors: nothing is allocated per frame)
  const camTarget = new THREE.Vector3();
  const camOffset = new THREE.Vector3();
  const dirB = new THREE.Vector3();
  const blend = (a, b, t) => {
    camTarget.copy(a.target).lerp(b.target, t);
    const la = a.offset.length();
    const lb = b.offset.length();
    dirB.copy(b.offset).normalize();
    camOffset.copy(a.offset).normalize().lerp(dirB, t).normalize().multiplyScalar(la * Math.pow(lb / la, t));
  };

  let progress = 0;
  let width = 1;
  let height = 1;
  let dirty = true;
  let flowing = false;
  const tmp = new THREE.Vector3();
  const draw = (group, t) => lines[group].forEach((l) => (l.geometry.instanceCount = Math.floor(l.userData.total * t)));
  const setUniform = (name, v) => {
    india.mat.uniforms[name].value = v;
    if (region) region.mat.uniforms[name].value = v;
  };

  const apply = () => {
    const p = progress;
    // every value below derives from progress alone, so any progress (in
    // either direction, at any speed) always gives exactly the same view
    if (p < 0.2) blend(K[0], K[1], smooth(range(p, 0, 0.2)));
    else if (p < 0.46) blend(K[1], K[2], smooth(range(p, 0.2, 0.46)));
    else if (p < 0.72) blend(K[2], K[3], smooth(range(p, 0.46, 0.72)));
    else blend(K[3], K[4], smooth(range(p, 0.72, 0.9)));
    camera.position.copy(camTarget).add(camOffset);
    camera.lookAt(camTarget);

    // haze follows the camera's distance, so every view has the same depth
    const dist = camOffset.length();
    india.mat.uniforms.uFogRange.value.set(dist * 1.1, dist * 3);
    if (region) region.mat.uniforms.uFogRange.value.set(dist * 1.1, dist * 3);

    setUniform("uHighlight", smooth(range(p, 0.26, 0.44)));
    setUniform("uFocus", smooth(range(p, 0.62, 0.74)));
    // the detailed layer fades in as the camera comes down
    if (region) {
      const o = smooth(clamp01((7.5 - dist) / 3.5));
      region.mat.uniforms.uOpacity.value = o;
      region.mesh.visible = o > 0.001;
    }

    draw("outline", range(p, 0, 0.12));
    draw("border", range(p, 0.24, 0.42));
    draw("rivers", range(p, 0.5, 0.68));
    flowing = p > 0.66;
    draw("flow", flowing ? 1 : 0);

    const vis = {
      india: range(p, 0.02, 0.08) * (1 - range(p, 0.16, 0.24)),
      state: range(p, 0.36, 0.44) * (1 - range(p, 0.6, 0.66)),
      capital: range(p, 0.44, 0.5) * (1 - range(p, 0.62, 0.68)),
      river: range(p, 0.64, 0.72),
      city: range(p, 0.64, 0.7),
    };
    labelEls.forEach((el) => {
      const a = anchors[el.dataset.anchor];
      if (!a) return;
      tmp.copy(a).project(camera);
      const x = (tmp.x * 0.5 + 0.5) * width;
      const y = (-tmp.y * 0.5 + 0.5) * height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      el.style.opacity = tmp.z > 1 ? "0" : vis[el.dataset.anchor].toFixed(3);
    });
  };

  const render = (time) => {
    if (flowing) {
      // the river's slow flow: the dashes drift downstream
      lines.flow.forEach((l) => (l.material.dashOffset = -(time / 1000) * 0.05));
      dirty = true;
    }
    if (!dirty) return;
    dirty = false;
    apply();
    renderer.render(scene, camera);
  };

  const resize = () => {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // keep India framed on narrower screens
    camera.fov = camera.aspect < 1.25 ? 44 : camera.aspect < 1.6 ? 36 : 32;
    camera.updateProjectionMatrix();
    lineMats.forEach((m) => m.resolution.set(width, height));
    dirty = true;
  };
  resize();
  buildLines();
  renderer.setAnimationLoop(render);

  // the detailed layer arrives in the background; lines re-drape onto it
  loadImage(L_REGION.texture)
    .then((img) => {
      if (!alive) return;
      region = makeLayer(L_REGION, decodeLayer(img), { segX: 420, transparent: true, order: 1, edge: 0.08, lift: 0.001 });
      region.mat.uniforms.uCity.value.set(city.x, city.z);
      region.mat.uniforms.uHighlight.value = india.mat.uniforms.uHighlight.value;
      region.mat.uniforms.uFocus.value = india.mat.uniforms.uFocus.value;
      placeAnchors();
      buildLines();
      // draw once now, even while paused off screen: the new material's
      // shaders and texture reach the GPU here (the map is loaded early, in a
      // quiet moment), not on the first frame someone scrolls it into view
      apply();
      renderer.render(scene, camera);
      dirty = true;
    })
    .catch(() => {
      // the detail is optional: the India layer carries on alone
    });

  return {
    setProgress(p) {
      if (p === progress) return;
      progress = p;
      dirty = true;
    },
    resize,
    // only for when the map is OFF SCREEN: progress updates keep arriving
    // while paused and the latest one is drawn as soon as it resumes
    pause(paused) {
      renderer.setAnimationLoop(paused ? null : render);
      if (!paused) dirty = true;
    },
    destroy() {
      alive = false;
      renderer.setAnimationLoop(null);
      disposables.forEach((d) => d.dispose());
      // (no forceContextLoss: the canvas may be reused by a remount; the
      // browser frees the context when the canvas element goes away)
      renderer.dispose();
    },
  };
}
