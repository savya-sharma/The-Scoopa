import * as THREE from 'three';
import { MASCOT_SPEC } from './mascotSpec.js';
import { buildMascotField, eyeFrames, raisedArmRig } from './mascotBody.js';
import { meshSDF } from './surfaceNets.js';
import { createMascotMaterials } from './mascotMaterials.js';
import { createEyes } from './mascotEyes.js';

/**
 * Scoopa master mascot — assembled from:
 *   mascotSpec.js       measured proportions (reference pixels → world units)
 *   mascotBody.js       sculpted surface (signed distance field)
 *   surfaceNets.js      SDF → smooth triangle mesh
 *   mascotEyes.js       eyeballs + pupils
 *   mascotMaterials.js  glossy golden-yellow finish
 *
 * Hierarchy (rigged, default):
 *   Scoopa_Mascot > [Body, Arm_R_Pivot > Arm_R, Eyes > (Eye_R, Eye_L) > (EyeWhite, Pupil)]
 * Arm_R_Pivot sits on the elbow: rotating it waves the forearm + hand rigidly.
 * At rest Body ∪ Arm_R is the same shape as the single-surface sculpt;
 * rigged: false meshes that single surface instead (used for reference comparison).
 *
 * Units: ground at y = 0, height ≈ 1.72, facing +z.
 */
export async function createScoopaMascot({
  spec = MASCOT_SPEC, materials = createMascotMaterials(), worker = true, rigged = true,
} = {}) {
  const [bodyMesh, armMesh] = await Promise.all([
    meshPart(spec, rigged ? 'body' : 'full', worker),
    rigged ? meshPart(spec, 'arm', worker) : null,
  ]);

  const root = new THREE.Group();
  root.name = 'Scoopa_Mascot';

  const body = new THREE.Mesh(toGeometry(bodyMesh), materials.body);
  body.name = 'Body';
  body.castShadow = body.receiveShadow = true;
  root.add(body);

  const { pivot } = raisedArmRig(spec);
  if (armMesh) {
    const hinge = new THREE.Group();
    hinge.name = 'Arm_R_Pivot'; // character's right arm (viewer's left)
    hinge.position.set(...pivot);
    const arm = new THREE.Mesh(toGeometry(armMesh), materials.body);
    arm.name = 'Arm_R';
    arm.position.set(-pivot[0], -pivot[1], -pivot[2]);
    arm.castShadow = arm.receiveShadow = true;
    hinge.add(arm);
    root.add(hinge);
  }

  // Eye placement only needs the cheap face profile, not the whole mesh.
  const field = buildMascotField(spec);
  root.add(createEyes(spec, eyeFrames(spec, field.faceZ), materials));

  const stats = { ...bodyMesh.stats };
  if (armMesh) {
    stats.triangles += armMesh.stats.triangles;
    stats.vertices += armMesh.stats.vertices;
    stats.ms = Math.max(bodyMesh.stats.ms, armMesh.stats.ms);
  }

  root.userData = {
    spec,
    materials,
    stats,
    height: body.geometry.boundingBox.max.y,
    wavePivot: pivot,
    dispose() {
      root.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
      Object.values(materials).forEach((m) => m.dispose());
    },
  };
  return root;
}

function toGeometry(mesh) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(mesh.positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(mesh.normals, 3));
  geometry.setIndex(new THREE.BufferAttribute(mesh.indices, 1));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

// Meshing is deterministic, so every mascot built from the same spec shares one
// result (React StrictMode remounts, several heroes on a page, route changes).
// Only the typed arrays are cached; each mascot gets its own GPU geometry.
const meshCache = new Map();

function meshPart(spec, part, useWorker) {
  const key = part + JSON.stringify(spec);
  if (!meshCache.has(key)) {
    const job = runMesher(spec, part, useWorker);
    meshCache.set(key, job);
    job.catch(() => meshCache.delete(key));
  }
  return meshCache.get(key);
}

function runMesher(spec, part, useWorker) {
  if (useWorker && typeof Worker !== 'undefined') {
    return new Promise((resolve, reject) => {
      const w = new Worker(new URL('./mascotMesher.worker.js', import.meta.url), { type: 'module' });
      w.onmessage = ({ data }) => { w.terminate(); resolve(data); };
      w.onerror = (e) => { w.terminate(); reject(e); };
      w.postMessage({ spec, part });
    }).catch(() => runMesher(spec, part, false));
  }
  const t0 = performance.now();
  const field = buildMascotField(spec, part);
  const mesh = meshSDF(field.sdf, { ...field.bounds, step: spec.quality.step, coarse: spec.quality.coarse });
  mesh.stats.ms = Math.round(performance.now() - t0);
  return Promise.resolve(mesh);
}
