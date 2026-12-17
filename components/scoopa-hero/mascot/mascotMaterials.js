import * as THREE from 'three';

/**
 * Materials for the master mascot. The reference reads as a polished,
 * glossy golden-yellow vinyl-like finish: saturated base colour, soft broad
 * highlights, no metal, no texture noise.
 */
export const MASCOT_LOOK = {
  body: {
    color: '#f5c000',
    roughness: 0.46,
    clearcoat: 0.35,
    clearcoatRoughness: 0.42,
    specularIntensity: 0.45,
    envMapIntensity: 0.55,
  },
  eyeWhite: { color: '#f4f4f2', roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.35 },
  pupil: { color: '#050505', roughness: 0.6, clearcoat: 0, specularIntensity: 0.5 },
};

export function createMascotMaterials(look = MASCOT_LOOK) {
  const body = new THREE.MeshPhysicalMaterial({ name: 'Mascot_Body', metalness: 0, ...look.body });
  const eyeWhite = new THREE.MeshPhysicalMaterial({ name: 'Mascot_EyeWhite', metalness: 0, ...look.eyeWhite });
  const pupil = new THREE.MeshPhysicalMaterial({
    name: 'Mascot_Pupil',
    metalness: 0,
    ...look.pupil,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return { body, eyeWhite, pupil };
}
