import * as THREE from 'three';
import { PHOTO_FLAVOURS, loadPhoto } from './photoFlavour.js';

/**
 * "All flavours" skin: the six photo flavours (see photoFlavour.js) swirled
 * together on one mascot like a scoop of every tub folded into the next.
 *
 * Which flavour shows where comes from a fluid field in the model's own space:
 *   - sin/cos waves bend the space (a cheap, flowing domain warp),
 *   - 3D simplex (Perlin-style) noise, itself warped by more noise, folds it
 *     into marbled ribbons, and slowly drifts with time so the swirl flows,
 *   - the field is cut into flavour bands, and smoothstep melts each band
 *     into the next, so flavours meet in soft creamy seams, never hard edges.
 * Each flavour keeps its own photo, colour treatment, relief and gloss, and a
 * slight raised fold runs along every seam where one flavour meets another.
 *
 *   const skin = await loadFlavourMix();
 *   wearFlavourMix(root, skin);                    // body + arm, and keeps the flow ticking
 *   new MascotIdle(root, { material: skin.lid })   // blinking lids
 *   skin.dispose();
 */

/** Ring order: neighbours here are the flavours that meet at a seam. */
export const MIX_ORDER = ['vanilla', 'strawberryVanilla', 'chocolate', 'butterscotch', 'alphonsoMango', 'kesarPista'];

export const MIX_DEFAULTS = {
  scale: 0.7, // field frequency per model unit (the mascot is 1.72 tall): bigger = smaller flavour patches
  bands: 0.33, // trips round the six-flavour ring per unit of noise: bigger = more, thinner ribbons
  warp: 0.4, // sin/cos bend of the space
  fold: 1.25, // how hard the noise folds into itself (marbling swirls)
  soft: 0.3, // smoothstep half-width of each seam, in band units (0…0.5): bigger = creamier blends
  lip: 0.004, // height of the folded ridge along each seam (model units)
  flow: 0.11, // how fast the swirl drifts (0 = still)
  photoDrift: 0.05, // how far the field bends each photo's own swirls along with it
  lidColour: '#f3e2c2',
};

const N = MIX_ORDER.length;

const NOISE = /* glsl */ `
vec3 mx_mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mx_mod289(vec4 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mx_perm(vec4 x){ return mx_mod289(((x * 34.0) + 10.0) * x); }
float mx_snoise(vec3 v){
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - 0.5;
  i = mx_mod289(i);
  vec4 p = mx_perm(mx_perm(mx_perm(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  vec4 j = p - 49.0 * floor(p * (1.0 / 49.0));
  vec4 x_ = floor(j * (1.0 / 7.0));
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = (x_ * 2.0 + 0.5) / 7.0 - 1.0;
  vec4 y = (y_ * 2.0 + 0.5) / 7.0 - 1.0;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 nr = inversesqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= nr.x; p1 *= nr.y; p2 *= nr.z; p3 *= nr.w;
  vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

const COMMON = /* glsl */ `
${Array.from({ length: N }, (_, i) => `uniform sampler2D uMx${i};`).join('\n')}
uniform vec4 uMxA[${N}];   // repeat.xy, contrast, saturation
uniform vec4 uMxB[${N}];   // cream lift, colour blur, bump, bump blur
uniform vec4 uMxC[${N}];   // roughness, gloss, gloss-on-sauce, clearcoat
uniform vec4 uMxD[${N}];   // clearcoat roughness, sheen
uniform vec3 uMxMean[${N}];
uniform vec3 uMxCream[${N}];
uniform vec3 uMxSheen[${N}];
uniform vec3 uMxCentre;
uniform vec4 uMxField;     // scale, bands, warp, fold
uniform vec4 uMxSeam;      // soft, lip, time, photo drift
varying vec3 vPhPos;
varying vec3 vPhNrm;
varying float vPhScale;
${NOISE}
float mx_luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float mx_sat(vec3 c){ return max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); }

vec3 mx_tri(sampler2D tex, vec3 q, vec3 w, vec2 rep, float bias){
  vec3 cz = texture2D(tex, q.xy * rep + 0.5, bias).rgb;
  vec3 cx = texture2D(tex, vec2(-q.z, q.y) * rep + vec2(0.36, 0.5), bias).rgb;
  vec3 cy = texture2D(tex, q.xz * rep.xx + vec2(0.62, 0.3), bias).rgb;
  return cx * w.x + cy * w.y + cz * w.z;
}

// The fluid flavour field: sin/cos warp, then noise folded by noise, slowly drifting.
float mx_field(vec3 p0, float t, out vec3 q){
  vec3 p = p0 * uMxField.x;
  p += uMxField.z * vec3(sin(p.y * 2.1 + t * 1.3), cos(p.z * 1.7 - t * 0.9), sin(p.x * 1.9 + t * 0.7));
  q = vec3(
    mx_snoise(p + vec3(0.0, 0.0, t * 0.4)),
    mx_snoise(p + vec3(5.2, 1.3, -t * 0.35)),
    mx_snoise(p + vec3(-3.1, 7.7, t * 0.3)));
  float n = mx_snoise(p * 0.85 + q * uMxField.w + vec3(0.0, t * 0.25, 0.0));
  n += 0.14 * mx_snoise(p * 2.2 + q * 1.4 - t * 0.2);      // finer ribbons inside the big folds
  n += 0.6 * mx_snoise(p0 * 0.55 + vec3(11.0, 3.0, 7.0));  // a large, slow drift so every flavour gets its turn
  n += 0.25 * cos(p.y * 1.3 + q.x * 2.2 + t * 0.6);        // long lazy waves
  return n;
}

vec3 mx_bump(vec3 surfPos, vec3 surfNorm, float h, float faceDir){
  vec3 sx = dFdx(surfPos);
  vec3 sy = dFdy(surfPos);
  vec3 r1 = cross(sy, surfNorm);
  vec3 r2 = cross(surfNorm, sx);
  float det = dot(sx, r1) * faceDir;
  vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * surfNorm - grad);
}
`;

// One flavour's contribution (generated per flavour so every sampler index is a literal).
const layer = (i) => /* glsl */ `
  if (mxW[${i}] > 0.003) {
    vec4 A = uMxA[${i}]; vec4 B = uMxB[${i}]; vec4 Cc = uMxC[${i}]; vec4 D = uMxD[${i}];
    vec3 col = mx_tri(uMx${i}, mxQ, mxTw, A.xy, B.y);
    float sat = mx_sat(col);
    vec3 a = uMxCream[${i}] + (col - uMxMean[${i}]) * A.z;
    a = mix(a, vec3(0.97, 0.955, 0.93), (1.0 - smoothstep(0.06, 0.24, sat)) * B.x);
    a = mix(vec3(mx_luma(a)), a, A.w);
    float meanL = mx_luma(uMxMean[${i}]);
    float L = B.w > 0.0 ? mx_luma(mx_tri(uMx${i}, mxQ, mxTw, A.xy, B.w)) : mx_luma(col);
    float g = mix(smoothstep(meanL, meanL + 0.2, L), smoothstep(0.12, 0.4, sat), Cc.z);
    float w = mxW[${i}];
    mxAlb += w * clamp(a, 0.0, 1.0);
    mxRough += w * clamp(Cc.x - Cc.y * g, 0.12, 1.0);
    mxH += w * (L - meanL) * B.z;
    mxCC += w * Cc.w;
    mxCCR += w * D.x;
    mxSheen += w * D.y * uMxSheen[${i}];
  }`;

const FRAGMENT_COLOUR = /* glsl */ `
  vec3 mxN = normalize(vPhNrm);
  vec3 mxTw = pow(abs(mxN), vec3(4.0));
  mxTw /= (mxTw.x + mxTw.y + mxTw.z);

  vec3 mxWarp;
  float mxS = mx_field(vPhPos, uMxSeam.z, mxWarp) * uMxField.y * ${N}.0;
  // a slow, body-sized turn of the ring, so each region of the body leads with a different flavour
  mxS += ${N}.0 * 0.9 * mx_snoise(vPhPos * 0.45 + vec3(2.0, 9.0, 4.0) + uMxSeam.z * 0.05);
  float mxF = mod(mxS, ${N}.0);
  float mxSoft = clamp(uMxSeam.x + fwidth(mxS), 0.001, 0.5);  // never sharper than a pixel
  float mxW[${N}];
  float mxSum = 0.0;
  for (int i = 0; i < ${N}; i++) {
    float d = abs(mxF - (float(i) + 0.5));
    d = min(d, ${N}.0 - d);                       // the bands form a ring: the last melts into the first
    mxW[i] = 1.0 - smoothstep(0.5 - mxSoft, 0.5 + mxSoft, d);
    mxSum += mxW[i];
  }
  float mxSeam = 0.0;
  for (int i = 0; i < ${N}; i++) { mxW[i] /= mxSum; mxSeam += mxW[i] * mxW[i]; }
  mxSeam = 1.0 - mxSeam;                          // 0 inside a flavour, 0.5 on a 50/50 seam

  // the photos' own swirls bend a little with the flow
  vec3 mxQ = vPhPos + mxWarp * uMxSeam.w - uMxCentre;
  vec3 mxAlb = vec3(0.0); vec3 mxSheen = vec3(0.0);
  float mxRough = 0.0, mxH = 0.0, mxCC = 0.0, mxCCR = 0.0;
${Array.from({ length: N }, (_, i) => layer(i)).join('\n')}
  mxH += uMxSeam.y * smoothstep(0.05, 0.45, mxSeam);   // a soft folded ridge where flavours meet
  diffuseColor.rgb *= mxAlb;
`;

function lookUniforms(photos, looks) {
  const v4 = (f) => looks.map(f);
  return {
    uMxA: { value: v4((l) => new THREE.Vector4(1 / l.size[0], 1 / l.size[1], l.contrast, l.saturation ?? 1)) },
    uMxB: { value: v4((l) => new THREE.Vector4(l.creamLift ?? 0, l.colourBlur ?? 0, l.bump, l.bumpBlur ?? 0)) },
    uMxC: { value: v4((l) => new THREE.Vector4(l.roughness, l.gloss, l.glossOn === 'caramel' ? 1 : 0, l.clearcoat)) },
    uMxD: { value: v4((l) => new THREE.Vector4(l.clearcoatRoughness, l.sheen, 0, 0)) },
    uMxMean: { value: photos.map((p) => p.mean.clone()) },
    uMxCream: { value: looks.map((l, i) => (l.cream ? new THREE.Color(l.cream) : photos[i].mean.clone())) },
    uMxSheen: { value: looks.map((l) => new THREE.Color(l.sheenColor)) },
    ...Object.fromEntries(photos.map((p, i) => [`uMx${i}`, { value: p.texture }])),
  };
}

function createMixMaterial(photos, looks, opts) {
  const material = new THREE.MeshPhysicalMaterial({
    name: 'Mascot_Body_FlavourMix',
    color: '#ffffff',
    metalness: 0,
    roughness: 0.4,
    clearcoat: 0.3, // > 0 so the clearcoat path is compiled; the real amount comes per flavour below
    clearcoatRoughness: 0.3,
    sheen: 1, // ditto: sheen colour comes per flavour
    sheenColor: new THREE.Color('#ffffff'),
    sheenRoughness: 0.5,
    specularIntensity: 0.45,
    envMapIntensity: 0.55,
  });
  const uniforms = {
    ...lookUniforms(photos, looks),
    uMxCentre: { value: new THREE.Vector3(...looks[0].centre) },
    uMxField: { value: new THREE.Vector4(opts.scale, opts.bands, opts.warp, opts.fold) },
    uMxSeam: { value: new THREE.Vector4(opts.soft, opts.lip, 0, opts.photoDrift) },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPhPos;\nvarying vec3 vPhNrm;\nvarying float vPhScale;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPhPos = position;\nvPhNrm = normal;\nvPhScale = length(modelMatrix[0].xyz);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${COMMON}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAGMENT_COLOUR}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mxRough;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = mx_bump(-vViewPosition, normal, mxH * vPhScale, faceDirection);')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
  #ifdef USE_CLEARCOAT
    material.clearcoat = mxCC;
    material.clearcoatRoughness = clamp(mxCCR, 0.0001, 1.0);
  #endif
  #ifdef USE_SHEEN
    material.sheenColor = mxSheen;
  #endif`);
  };
  material.customProgramCacheKey = () => 'scoopa-flavour-mix';
  material.userData.mixUniforms = uniforms;
  return material;
}

/**
 * Load the all-flavours skin → { body, lid, dispose, setTime(seconds) }.
 * Rejects if any photo can't be loaded.
 */
export async function loadFlavourMix(options = {}) {
  const opts = { ...MIX_DEFAULTS, ...options };
  const looks = MIX_ORDER.map((id) => PHOTO_FLAVOURS[id]);
  const photos = await Promise.all(looks.map((l) => loadPhoto(l.url)));
  const body = createMixMaterial(photos, looks, opts);
  const lid = new THREE.MeshPhysicalMaterial({
    name: 'Mascot_Lid_FlavourMix',
    color: new THREE.Color(opts.lidColour),
    metalness: 0,
    roughness: 0.42,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
    sheen: 0.3,
    sheenColor: new THREE.Color('#fff6ea'),
  });
  const time = body.userData.mixUniforms.uMxSeam.value;
  return {
    body,
    lid,
    flow: opts.flow,
    setTime(seconds) { time.z = seconds * opts.flow; },
    dispose() {
      body.dispose();
      lid.dispose();
    },
  };
}

/**
 * Dress one mascot (root) in the mix. Unless `animate` is false the swirl
 * flows: its clock advances whenever the body is drawn.
 */
export function wearFlavourMix(root, skin, { animate = true } = {}) {
  const start = performance.now();
  const tick = animate && skin.flow > 0 ? () => skin.setTime((performance.now() - start) / 1000) : null;
  root.traverse((o) => {
    if (o.isMesh && (o.name === 'Body' || o.name === 'Arm_R')) {
      o.material = skin.body;
      if (tick && o.name === 'Body') o.onBeforeRender = tick;
    }
  });
}
