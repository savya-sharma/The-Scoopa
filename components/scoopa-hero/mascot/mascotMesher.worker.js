import { buildMascotField } from './mascotBody.js';
import { meshSDF } from './surfaceNets.js';

// Meshes one part of the body field ('full' | 'body' | 'arm') off the main thread.
self.onmessage = ({ data }) => {
  const t0 = performance.now();
  const field = buildMascotField(data.spec, data.part);
  const mesh = meshSDF(field.sdf, { ...field.bounds, step: data.spec.quality.step, coarse: data.spec.quality.coarse });
  mesh.stats.ms = Math.round(performance.now() - t0);
  self.postMessage(mesh, [mesh.positions.buffer, mesh.normals.buffer, mesh.indices.buffer]);
};
