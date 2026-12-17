import * as THREE from 'three';
import { lengthAt } from './mascotSpec.js';

/**
 * The two eyes: separate eyeball + pupil meshes placed on the face surface
 * (positions come from the same field that sculpts the lower-lid cups, so the
 * eyes always sit inside their lids).
 */
export function createEyes(spec, frames, materials) {
  const group = new THREE.Group();
  group.name = 'Eyes';

  const ball = new THREE.SphereGeometry(1, 64, 48);


  frames.forEach((f, i) => {
    const eye = new THREE.Group();
    eye.name = i === 0 ? 'Eye_R' : 'Eye_L'; // character's right eye is on the viewer's left
    eye.position.set(f.x, f.y, f.z);
    eye.scale.set(f.r, f.r, f.rz);

    const white = new THREE.Mesh(ball, materials.eyeWhite);
    white.name = 'EyeWhite';
    eye.add(white);

    // Pupil: a spherical cap on the eyeball, offset as measured in the image.
    const pupilR = lengthAt(spec.eyes.pupil.radiusPx, f.z + f.rz);
    const [offX, offY] = spec.eyes.pupil.centerOffsetPx.map((v) => lengthAt(v, f.z + f.rz));
    const angle = Math.asin(Math.min(0.95, pupilR / f.r));
    const cap = new THREE.SphereGeometry(1.002, 48, 12, 0, Math.PI * 2, 0, angle);
    cap.rotateX(Math.PI / 2); // pole from +y to +z
    const pupil = new THREE.Mesh(cap, materials.pupil);
    pupil.name = 'Pupil';
    const dir = new THREE.Vector3(offX / f.r, -offY / f.r, 1).normalize(); // offY is +down in image pixels
    pupil.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    eye.add(pupil);

    eye.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    group.add(eye);
  });
  return group;
}
