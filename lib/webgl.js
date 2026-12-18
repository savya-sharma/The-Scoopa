// createRenderer — a THREE.WebGLRenderer, or null when this browser cannot
// give us WebGL (hardware acceleration turned off, a blocklisted graphics
// driver, an old or locked-down device, or too many 3D canvases open at once).
//
// THREE throws in that case, and an uncaught throw inside a React effect takes
// the whole page down ("This page couldn't load"). Every 3D scene on the site
// creates its renderer through here; when it gets null it shows a still
// picture of itself instead (ScoopaCrowd / ScoopaMascot), so nothing is lost.
import * as THREE from "three";

let available; // checked once per page: does this browser give out WebGL at all?

function webglAvailable() {
  if (available === undefined) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2") || document.createElement("canvas").getContext("webgl");
      available = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext(); // hand the test context straight back
    } catch {
      available = false;
    }
  }
  return available;
}

export function createRenderer(options) {
  // checked first so THREE never tries (it logs errors before it throws)
  if (!webglAvailable()) return null;
  try {
    return new THREE.WebGLRenderer(options);
  } catch (err) {
    if (process.env.NODE_ENV !== "production") console.warn("[Scoopa] WebGL unavailable, showing the still instead:", err);
    return null;
  }
}
