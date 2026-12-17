import * as THREE from 'three';

/**
 * A flavour skin for the mascot made from a PHOTO of the ice cream
 * (e.g. /textures/vanilla-cream.jpg).
 *
 * The mascot is meshed from a distance field and has no UVs, so the photo is
 * projected from three sides in the model's own space and blended by the
 * surface normal (triplanar). Mirrored repeats mean the photo never shows a
 * hard tile edge, and because it's model space the cream stays put on the
 * body while the mascot bobs, turns and waves.
 *
 * Finishing, so it reads as cream on THIS character rather than a sticker:
 *   - the photo's own light and shadow is softened (contrast toward its mean
 *     colour), so the scene's studio lights do the shading;
 *   - the photo's brightness drives a gentle bump, so its swirls and pits
 *     catch the real lights;
 *   - its brightest, wettest areas become glossier.
 *
 *   const skin = await loadPhotoFlavour({ url: '/textures/vanilla-cream.jpg' });
 *   mesh.material = skin.body;          // body + arm
 *   new MascotIdle(root, { material: skin.lid })   // blinking lids in the cream colour
 *   skin.dispose();
 */

export const PHOTO_FLAVOURS = {
  vanilla: {
    url: '/textures/vanilla-cream.jpg',
    size: [1.3, 1.95], // model units one copy of the photo covers: the whole front of the mascot (1.2 × 1.72)
    centre: [-0.05, 0.86, 0], // model point the photo is centred on (the body's middle), so no repeat shows on the front
    cream: '#fbf1d8', // the base colour the photo's detail sits on (its own average is replaced by this)
    contrast: 0.68, // how much of the photo's light/dark detail is kept; the scene lights do the rest
    bump: 0.016, // relief from the photo's brightness, in model units
    roughness: 0.46,
    gloss: 0.16, // how much glossier the photo's bright areas get
    clearcoat: 0.3,
    clearcoatRoughness: 0.4,
    sheen: 0.4,
    sheenColor: '#fffaf0',
  },
  butterscotch: {
    url: '/textures/butterscotch-swirl.jpg',
    size: [1.55, 2.32], // a little larger than the body, so the caramel ribbons stay as big and lazy as in the photo
    centre: [-0.05, 0.86, 0],
    cream: null, // null: keep the photo's own colour balance (white cream / golden caramel)
    lidColour: '#fbf3e4', // the blinking lids: the whipped cream
    contrast: 1, // the caramel ribbons ARE the flavour, so the photo's colour is kept whole
    saturation: 1.15, // a little richer, to make up for the scene's soft white light
    creamLift: 0.7, // brighten the photo's grey-shadowed white cream (the scene lights shade it instead)
    bump: 0.012, // whipped cream ridges stand proud of the sunken caramel pools
    bumpBlur: 1.5, // take the relief from a softer level of the photo: smooth folds, no JPEG grain
    roughness: 0.5,
    gloss: 0.34,
    glossOn: 'caramel', // the wet sauce is the shiny part here, not the cream
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
    sheen: 0.3,
    sheenColor: '#fff6e6',
  },
  chocolate: {
    url: '/textures/chocolate-swirl.jpg',
    size: [1.8, 1.8], // a square photo: one copy is just bigger than the body, so its spiral centre sits on the belly
    centre: [-0.05, 0.86, 0],
    cream: '#7a3f27', // the photo's milk-chocolate mid-tone (its average reads too dark once shaded)
    lidColour: '#6f3a24',
    contrast: 0.6, // the photo's baked highlights are muted, so the scene lights make the shine instead of painted streaks
    saturation: 1.05,
    creamLift: 0,
    bump: 0.022, // thick, rounded spiral ridges of molten chocolate
    bumpBlur: 1.5,
    colourBlur: 0.5,
    roughness: 0.28, // silky, glossy, just-churned
    gloss: 0.14,
    glossOn: 'bright',
    clearcoat: 0.3, // soft enough not to mirror the room lights as specks
    clearcoatRoughness: 0.32,
    sheen: 0.15,
    sheenColor: '#d9a084',
  },
  kesarPista: {
    url: '/textures/kesar-pista-cream.jpg',
    size: [1.4, 2.1], // the photo's swirl centre lands on the belly
    centre: [-0.05, 0.86, 0],
    cream: '#c2dc58', // the photo's bright lime-pistachio (its average reads olive once the scene shades it)
    lidColour: '#bcd655',
    contrast: 0.8, // the photo's own light/shade is softened; the folds come from the relief instead
    saturation: 1.08,
    creamLift: 0,
    bump: 0.014, // smooth spread swirl ridges
    bumpBlur: 1.5,
    roughness: 0.42, // satin, freshly spread
    gloss: 0.18,
    glossOn: 'bright',
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
    sheen: 0.3,
    sheenColor: '#f2ffd6',
  },
  strawberryVanilla: {
    url: '/textures/strawberry-vanilla-swirl.jpg',
    size: [1.8, 1.8], // a square photo: one copy is just bigger than the body, so its central swirl sits on the belly
    centre: [-0.05, 0.86, 0],
    cream: null, // keep the photo's own raspberry-red ribbons and ivory cream
    lidColour: '#f8f0e2',
    contrast: 1,
    saturation: 1.05,
    creamLift: 0.6, // clean the photo's shadowed ivory, the scene lights shade it instead
    bump: 0.014, // soft folded ribbons
    bumpBlur: 1.5,
    roughness: 0.4, // the whole swirl is glossy in the photo…
    gloss: 0.22,
    glossOn: 'caramel', // …and the strawberry ribbons wettest of all
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
    sheen: 0.25,
    sheenColor: '#fff4f0',
  },
  alphonsoMango: {
    url: '/textures/alphonso-mango-cream.jpg',
    size: [1.4, 2.1], // the photo's spiral centre lands on the belly
    centre: [-0.05, 0.86, 0],
    cream: '#f9a516', // the photo's bright golden-saffron Alphonso pulp (its average reads too red once shaded)
    lidColour: '#f8a619',
    contrast: 0.72, // the photo's baked glints and shadows are muted; the scene lights shade and shine the spiral
    saturation: 1,
    creamLift: 0,
    bump: 0.03, // thick, rounded spiral ridges
    bumpBlur: 1.6, // smooth rounded folds, without the photo's glints turning into bumps
    colourBlur: 1, // melts the photo's pin-prick glints so they don't read as white specks
    roughness: 0.34, // wet, juicy gloss all over
    gloss: 0.12,
    glossOn: 'bright',
    clearcoat: 0.3, // a soft wet coat: a sharper one mirrors the room lights as pin-point specks on the small feet
    clearcoatRoughness: 0.38,
    sheen: 0.2,
    sheenColor: '#fff0c4',
  },
};

const textureCache = new Map(); // url → Promise<{ texture, mean }>

export function loadPhoto(url) {
  if (!textureCache.has(url)) {
    const job = new THREE.TextureLoader().loadAsync(url).then((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = texture.wrapT = THREE.MirroredRepeatWrapping;
      texture.anisotropy = 4;
      return { texture, mean: meanColour(texture.image) };
    });
    job.catch(() => textureCache.delete(url));
    textureCache.set(url, job);
  }
  return textureCache.get(url);
}

// the photo's average colour (sRGB), from a tiny downscale
function meanColour(image) {
  const c = document.createElement('canvas');
  c.width = c.height = 8;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, 0, 0, 8, 8);
  const d = g.getImageData(0, 0, 8, 8).data;
  let r = 0, gg = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
  const n = d.length / 4;
  return new THREE.Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace);
}

const GLSL = /* glsl */ `
uniform sampler2D uPhoto;
uniform vec2 uPhotoRepeat;
uniform vec3 uPhotoMean;
uniform vec3 uPhotoCream;
uniform vec3 uPhotoCentre;
uniform vec3 uPhotoTone;         // saturation, cream lift, bump blur
uniform float uPhotoColourBlur;  // soften the colour (mip bias): melts the photo's tiny baked glints
uniform vec4 uPhotoP;            // contrast, bump (model units), roughness, gloss
uniform float uPhotoGlossSat;    // 0: brightest areas are glossiest, 1: most saturated (sauce) areas are
varying vec3 vPhPos;
varying vec3 vPhNrm;
varying float vPhScale;

vec3 ph_sample(vec3 p, vec3 n, float bias){
  vec3 w = pow(abs(n), vec3(4.0));
  w /= (w.x + w.y + w.z);
  // a different offset per side, so the three projections don't echo each other
  // each projection is centred on the body, so one copy of the photo covers it
  vec3 q = p - uPhotoCentre;
  vec3 cz = texture2D(uPhoto, q.xy * uPhotoRepeat + 0.5, bias).rgb;
  vec3 cx = texture2D(uPhoto, vec2(-q.z, q.y) * uPhotoRepeat + vec2(0.36, 0.5), bias).rgb;
  vec3 cy = texture2D(uPhoto, q.xz * uPhotoRepeat.xx + vec2(0.62, 0.3), bias).rgb;
  return cx * w.x + cy * w.y + cz * w.z;
}
float ph_luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

vec3 ph_bump(vec3 surfPos, vec3 surfNorm, float h, float faceDir){
  vec3 sx = dFdx(surfPos);
  vec3 sy = dFdy(surfPos);
  vec3 r1 = cross(sy, surfNorm);
  vec3 r2 = cross(surfNorm, sx);
  float det = dot(sx, r1) * faceDir;
  vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * surfNorm - grad);
}
`;

function createBodyMaterial({ texture, mean }, look) {
  const material = new THREE.MeshPhysicalMaterial({
    name: 'Mascot_Body_Photo',
    color: '#ffffff',
    metalness: 0,
    roughness: look.roughness,
    clearcoat: look.clearcoat,
    clearcoatRoughness: look.clearcoatRoughness,
    sheen: look.sheen,
    sheenColor: new THREE.Color(look.sheenColor),
    sheenRoughness: 0.5,
    specularIntensity: 0.45,
    envMapIntensity: 0.55,
  });
  const uniforms = {
    uPhoto: { value: texture },
    uPhotoRepeat: { value: new THREE.Vector2(1 / look.size[0], 1 / look.size[1]) },
    uPhotoMean: { value: mean.clone() },
    uPhotoCream: { value: look.cream ? new THREE.Color(look.cream) : mean.clone() },
    uPhotoColourBlur: { value: look.colourBlur ?? 0 },
    uPhotoTone: { value: new THREE.Vector3(look.saturation ?? 1, look.creamLift ?? 0, look.bumpBlur ?? 0) },
    uPhotoCentre: { value: new THREE.Vector3(...look.centre) },
    uPhotoP: { value: new THREE.Vector4(look.contrast, look.bump, look.roughness, look.gloss) },
    uPhotoGlossSat: { value: look.glossOn === 'caramel' ? 1 : 0 },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPhPos;\nvarying vec3 vPhNrm;\nvarying float vPhScale;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPhPos = position;\nvPhNrm = normal;\nvPhScale = length(modelMatrix[0].xyz);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 phNrm = normalize(vPhNrm);
        vec3 phCol = ph_sample(vPhPos, phNrm, uPhotoColourBlur);
        float phL = ph_luma(uPhotoTone.z > 0.0 ? ph_sample(vPhPos, phNrm, uPhotoTone.z) : phCol);
        float phMeanL = ph_luma(uPhotoMean);
        vec3 phAlb = uPhotoCream + (phCol - uPhotoMean) * uPhotoP.x;
        float phCreamy = 1.0 - smoothstep(0.06, 0.24, max(phCol.r, max(phCol.g, phCol.b)) - min(phCol.r, min(phCol.g, phCol.b)));
        phAlb = mix(phAlb, vec3(0.97, 0.955, 0.93), phCreamy * uPhotoTone.y);
        phAlb = mix(vec3(ph_luma(phAlb)), phAlb, uPhotoTone.x);
        diffuseColor.rgb *= clamp(phAlb, 0.0, 1.0);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float phSat = max(phCol.r, max(phCol.g, phCol.b)) - min(phCol.r, min(phCol.g, phCol.b));
        float phGloss = mix(smoothstep(phMeanL, phMeanL + 0.2, phL), smoothstep(0.12, 0.4, phSat), uPhotoGlossSat);
        roughnessFactor = clamp(uPhotoP.z - uPhotoP.w * phGloss, 0.12, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = ph_bump(-vViewPosition, normal, (phL - phMeanL) * uPhotoP.y * vPhScale, faceDirection);`);
  };
  material.customProgramCacheKey = () => 'scoopa-photo-flavour';
  return material;
}

/** Load a photo flavour → { body, lid, dispose }. Rejects if the photo can't be loaded. */
export async function loadPhotoFlavour(look = PHOTO_FLAVOURS.vanilla) {
  const photo = await loadPhoto(look.url);
  const body = createBodyMaterial(photo, look);
  // the blinking eyelids: plain cream in the photo's own colour, same finish
  const lid = new THREE.MeshPhysicalMaterial({
    name: 'Mascot_Lid_Photo',
    color: new THREE.Color(look.lidColour ?? look.cream),
    metalness: 0,
    roughness: look.roughness,
    clearcoat: look.clearcoat,
    clearcoatRoughness: look.clearcoatRoughness,
    sheen: look.sheen,
    sheenColor: new THREE.Color(look.sheenColor),
  });
  return {
    body,
    lid,
    dispose() {
      body.dispose();
      lid.dispose();
    },
  };
}

/** Dress one mascot (root) in a photo flavour's body material. */
export function wearPhotoFlavour(root, skin) {
  root.traverse((o) => {
    if (o.isMesh && (o.name === 'Body' || o.name === 'Arm_R')) o.material = skin.body;
  });
}
