// ============================================================================
// The living logo (Hero.js): the real Scoopa wordmark drawn by a tiny WebGL
// program that displaces it, letter by letter.
//
// The wordmark is one raster whose letters share a continuous outline, so it
// can't be cut into pieces without visible seams. Instead every letter (and
// the two splashes) has a centre along the logo's width; a smooth field
// blends their individual offsets (lift, squash) across the image. Each
// letter moves on its own, and the joins between letters stretch like soft
// ice cream. A small lens bulges the logo under the pointer.
//
// No library: one quad, one texture, a handful of uniforms.
// ============================================================================

// letter centres along the wordmark (0–1), measured from its alpha profile:
// left splash, S, C, O, O, P, A, right splash
export const LETTERS = [0.04, 0.17, 0.324, 0.447, 0.559, 0.71, 0.87, 0.965];
export const N = LETTERS.length;

// the canvas is larger than the logo, so letters can rise above it and
// enter from below its bottom edge (the "mask")
export const PAD = { x: 0.05, top: 0.42, bottom: 0.3 };

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
#define N ${N}
varying vec2 vUv;
uniform sampler2D uTex;
uniform float uCenters[N];
uniform float uLift[N];    // in logo heights, + = up
uniform float uSquash[N];  // + = taller, − = squashed
uniform vec2 uPad;         // x: side pad, y: unused
uniform float uPadTop;
uniform float uPadBottom;
uniform float uAspect;     // logo width / height
uniform vec2 uMouse;       // in logo space (x 0–1, y in logo heights from the bottom)
uniform float uLens;

const float BASE = 0.14;   // the letters' baseline, from the bottom (logo heights)

void main() {
  // canvas → logo space: x in 0–1 of the logo's width, y in logo heights
  float x = (vUv.x - uPad.x) / (1.0 - 2.0 * uPad.x);
  float H = 1.0 + uPadTop + uPadBottom;
  float y = vUv.y * H - uPadBottom;

  // blend the letters' offsets smoothly across the width
  float wsum = 0.0;
  float lift = 0.0;
  float squash = 0.0;
  for (int i = 0; i < N; i++) {
    float d = (x - uCenters[i]) / 0.058;
    float w = exp(-d * d);
    wsum += w;
    lift += w * uLift[i];
    squash += w * uSquash[i];
  }
  wsum = max(wsum, 1e-4);
  lift /= wsum;
  squash /= wsum;

  // where in the original logo this pixel comes from
  float sy = (y - lift - BASE) / (1.0 + squash) + BASE;
  vec2 src = vec2(x, sy);

  // a soft lens under the pointer (aspect-correct distance)
  vec2 dv = vec2((x - uMouse.x) * uAspect, y - uMouse.y);
  float r2 = dot(dv, dv);
  float bulge = uLens * 0.09 * exp(-r2 / 0.09);
  src -= vec2(dv.x / uAspect, dv.y) * bulge;

  if (src.x < 0.0 || src.x > 1.0 || src.y < 0.0 || src.y > 1.0) {
    gl_FragColor = vec4(0.0);
    return;
  }
  gl_FragColor = texture2D(uTex, vec2(src.x, 1.0 - src.y));
}
`;

export function createLogoRenderer(canvas, image) {
  // no MSAA: the logo is a texture drawn at up to 2× density, so multisampling
  // adds nothing but a resolve blit (which some GPUs/drivers warn about)
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl || gl.isContextLost()) return null;
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
    return s;
  };
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("link");
  } catch {
    return null;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  // the logo texture, with mipmaps when the size allows (crisp when small)
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const u = (n) => gl.getUniformLocation(prog, n);
  const loc = {
    centers: u("uCenters"),
    lift: u("uLift"),
    squash: u("uSquash"),
    pad: u("uPad"),
    padTop: u("uPadTop"),
    padBottom: u("uPadBottom"),
    aspect: u("uAspect"),
    mouse: u("uMouse"),
    lens: u("uLens"),
  };
  gl.uniform1fv(loc.centers, new Float32Array(LETTERS));
  gl.uniform2f(loc.pad, PAD.x, 0);
  gl.uniform1f(loc.padTop, PAD.top);
  gl.uniform1f(loc.padBottom, PAD.bottom);
  gl.uniform1f(loc.aspect, image.naturalWidth / image.naturalHeight);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const lift = new Float32Array(N);
  const squash = new Float32Array(N);

  return {
    resize(w, h, dpr) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(state) {
      for (let i = 0; i < N; i++) {
        lift[i] = state.lift[i];
        squash[i] = state.squash[i];
      }
      gl.uniform1fv(loc.lift, lift);
      gl.uniform1fv(loc.squash, squash);
      gl.uniform2f(loc.mouse, state.mouse[0], state.mouse[1]);
      gl.uniform1f(loc.lens, state.lens);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    // Free our GPU resources but keep the context alive: the <canvas> element
    // stays mounted (React may run the effect again on the same element, e.g.
    // Strict Mode in development), and a canvas only ever has one context, so
    // a lost context would leave it permanently blank. The browser releases
    // the context itself when the canvas is removed.
    destroy() {
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
  };
}
