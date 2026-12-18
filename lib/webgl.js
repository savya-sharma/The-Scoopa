// createRenderer — a THREE.WebGLRenderer, or null when this browser cannot
// give us WebGL (hardware acceleration turned off, a blocklisted graphics
// driver, an old or locked-down device, or too many 3D canvases open at once).
//
// THREE throws in that case, and an uncaught throw inside a React effect takes
// the whole page down ("This page couldn't load"). Every 3D scene on the site
// creates its renderer through here and simply skips itself when it gets null:
// the page still works, just without that 3D element.
import * as THREE from "three";

export function createRenderer(options) {
  try {
    return new THREE.WebGLRenderer(options);
  } catch (err) {
    if (process.env.NODE_ENV !== "production") console.warn("[Scoopa] WebGL unavailable, skipping a 3D scene:", err);
    return null;
  }
}
