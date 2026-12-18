// ============================================================================
// The Scoopa scoop — the hero's character (Hero.js). An original character:
// a glossy strawberry scoop of ice cream with a scooped rim, melting drips
// for feet and sprinkles on its head.
//
//   body     a sphere reshaped into the scoop (restShape), re-deformed every
//            frame on the CPU by its jelly physics (squash & stretch about
//            its feet, a wobble that lets the top lag behind the feet)
//   face     painted on a canvas and projected onto the front of the body
//            in the material's shader, so it stretches and wobbles with it:
//            blinking eyes that follow the pointer, and a mouth that moves
//            between a soft smile, a grin, a laugh and a surprised "o"
//   gravity  it stands on the logo (the floor Hero.js reports every frame).
//            Drag it and it dangles; throw it and it flies, falls, lands
//            with a squash (and the logo's letters jump), then hops home.
//            The page's own scrolling shakes it like jelly.
//
//   const b = createBuddy(canvas, { onLand(impact) {} })
//   b.resize(w, h, dpr) · b.frame(dt, { homeX, floorY, pointer, scrollY })
//   b.grab(x, y) · b.drag(x, y) · b.release() · b.poke() · b.hover(on)
//   b.drop() (entrance) · b.box() (its on-screen box) · b.destroy()
// All coordinates are CSS px within the canvas, y down.
// ============================================================================
import * as THREE from "three";
import { createRenderer } from "@/lib/webgl";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const BODY = "#ff6fa5"; // strawberry
const SPRINKLES = ["#ffc928", "#16a995", "#102d70", "#ff7138", "#fff8e9", "#ffc928", "#16a995", "#ff7138", "#102d70", "#fff8e9", "#ffc928", "#16a995"];

// the melting drips it stands on: angle round the body (front is +z, π/2),
// length below the body and thickness
const DRIPS = [
  { a: Math.PI / 2 - 0.5, len: 0.34, r: 0.2 },
  { a: Math.PI / 2 + 0.48, len: 0.3, r: 0.19 },
  { a: Math.PI / 2 + Math.PI - 0.55, len: 0.22, r: 0.18 },
  { a: Math.PI / 2 + Math.PI + 0.55, len: 0.25, r: 0.18 },
  { a: 0.1, len: 0.16, r: 0.16 },
  { a: Math.PI - 0.1, len: 0.13, r: 0.15 },
];

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const angDiff = (a, b) => {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const damp = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

// the scoop's resting shape, from a direction on the unit sphere: a ball,
// flatter underneath, with the wavy curl a scoop leaves round its base
function restShape(d) {
  const y = d.y;
  const th = Math.atan2(d.z, d.x);
  const ny = y >= 0 ? y : y * 0.8;
  let rr = 1 + (y < 0 ? 0.06 * Math.sin(-y * Math.PI) : 0);
  rr += Math.exp(-(((y + 0.66) / 0.09) ** 2)) * (0.085 + 0.035 * Math.sin(8 * th + 0.6));
  return new THREE.Vector3(d.x * rr, ny, d.z * rr);
}

// one drip: a teardrop hanging from the curl, fatter at its rounded tip
function dripShape(d, D) {
  const top = -0.42;
  const bottom = -0.8 - D.len;
  const cy = (top + bottom) / 2;
  const ry = (top - bottom) / 2;
  const yl = d.y; // -1 (tip) … 1 (top)
  const widen = yl < 0 ? 1.12 : 1 - 0.3 * yl;
  const ring = 0.74;
  return new THREE.Vector3(Math.cos(D.a) * ring + d.x * D.r * widen, cy + yl * ry, Math.sin(D.a) * ring + d.z * D.r * widen);
}

// a sphere's vertices, merged (no seams), reshaped by fn
function shaped(segW, segH, fn) {
  let g = new THREE.SphereGeometry(1, segW, segH);
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  g = mergeVertices(g);
  const at = g.attributes.position;
  const d = new THREE.Vector3();
  for (let i = 0; i < at.count; i++) {
    d.fromBufferAttribute(at, i).normalize();
    const p = fn(d);
    at.setXYZ(i, p.x, p.y, p.z);
  }
  return g;
}

// --------------------------------------------------------------------- face
// The face is drawn on a canvas covering the body's front, projected along
// the view axis: x ∈ [-FX, FX], y ∈ [FY - FH, FY + FH] (rest-shape units).
const FX = 0.85;
const FY = 0.0;
const FH = 0.42;
const CW = 1024;
const CH = 512;
const toCanvas = (x, y) => [((x / FX + 1) / 2) * CW, (1 - ((y - FY) / FH + 1) / 2) * CH];

function drawFace(ctx, f) {
  ctx.clearRect(0, 0, CW, CH);
  const ink = "#1a0f1f";
  // cheeks
  for (const s of [-1, 1]) {
    const [cx, cy] = toCanvas(s * 0.5, -0.1);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 70);
    g.addColorStop(0, `rgba(255, 70, 130, ${0.5 + f.squint * 0.2})`);
    g.addColorStop(1, "rgba(255, 70, 130, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 78, 50, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // eyes: glossy ovals that follow the pointer, blinking; squint: happy arcs
  for (const s of [-1, 1]) {
    const [ex, ey] = toCanvas(s * 0.29 + f.lookX * 0.05, 0.13 + f.lookY * 0.035);
    const rx = 66 * f.eyeSize;
    const ry = 86 * f.eyeSize;
    const open = Math.max(0, 1 - f.blink) * (1 - f.squint);
    if (f.squint > 0.5 || open < 0.12) {
      // closed / happy: a curved line (an arch when happy, flat when blinking)
      ctx.strokeStyle = ink;
      ctx.lineWidth = 22;
      ctx.lineCap = "round";
      ctx.beginPath();
      const arch = f.squint > 0.5 ? -42 : 12;
      ctx.moveTo(ex - rx, ey + 8);
      ctx.quadraticCurveTo(ex, ey + 8 + arch * 2, ex + rx, ey + 8);
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(ex, ey + ry * (1 - open) * 0.5, rx, ry * open, 0, 0, Math.PI * 2);
    ctx.fill();
    // highlights: a big one top-left, a small one below, shifted by the look
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ex, ey + ry * (1 - open) * 0.5, rx, ry * open, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(ex - rx * 0.32 + f.lookX * 10, ey - ry * 0.34 - f.lookY * 8, rx * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + rx * 0.34 + f.lookX * 6, ey + ry * 0.3, rx * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // mouth: open (0 a line … 1 wide open), smile (0 round "o" … 1 big smile)
  const [mx, my] = toCanvas(f.lookX * 0.035, -0.17);
  const w = (54 + 92 * f.smile) * f.mouthW;
  const lift = w * 0.32 * f.smile; // the corners rise with the smile
  const o = f.open;
  if (o < 0.08) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 20;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(mx - w, my - lift);
    ctx.quadraticCurveTo(mx, my + w * 0.55 * f.smile + 6, mx + w, my - lift);
    ctx.stroke();
    return;
  }
  const top = my - lift * 0.2 - o * w * 0.75 * (1 - f.smile); // a round "o" has a rounded top
  const bottom = my + o * w * (0.9 + 0.6 * f.smile);
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(mx - w, my - lift);
  ctx.bezierCurveTo(mx - w * 0.5, top, mx + w * 0.5, top, mx + w, my - lift);
  ctx.bezierCurveTo(mx + w * 0.9, bottom, mx - w * 0.9, bottom, mx - w, my - lift);
  ctx.closePath();
  ctx.fill();
  // the tongue
  if (o > 0.25) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#ff5c8f";
    ctx.beginPath();
    ctx.ellipse(mx, bottom - w * 0.05, w * 0.62, w * 0.42 * o, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// moods: what the face aims for (the face eases between them)
const MOODS = {
  smile: { open: 0.04, smile: 0.85, mouthW: 1, eyeSize: 1, squint: 0 },
  grin: { open: 0.38, smile: 1, mouthW: 1, eyeSize: 1, squint: 0 },
  laugh: { open: 0.85, smile: 1, mouthW: 1.05, eyeSize: 1.04, squint: 0 },
  happy: { open: 0.7, smile: 1, mouthW: 1.05, eyeSize: 1, squint: 1 },
  oh: { open: 0.75, smile: 0, mouthW: 0.85, eyeSize: 1.18, squint: 0 },
  whee: { open: 0.95, smile: 0.7, mouthW: 1, eyeSize: 1.12, squint: 0 },
};

export function createBuddy(canvas, { onLand, still = false } = {}) {
  const renderer = createRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  if (!renderer) return null; // no WebGL: no buddy
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.add(new THREE.HemisphereLight(0xfff8e9, 0xc94d7c, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(-0.6, 1, 0.9);
  scene.add(key);

  const camera = new THREE.PerspectiveCamera(22, 1, 10, 20000);

  // ---- the body: the ball and its drips, one mesh
  const parts = [shaped(96, 72, restShape), ...DRIPS.map((D) => shaped(32, 24, (d) => dripShape(d, D)))];
  const geo = new THREE.BufferGeometry();
  {
    const total = parts.reduce((n, g) => n + g.attributes.position.count, 0);
    const arr = new Float32Array(total * 3);
    const idx = [];
    let off = 0;
    for (const g of parts) {
      arr.set(g.attributes.position.array, off * 3);
      for (const i of g.index.array) idx.push(i + off);
      off += g.attributes.position.count;
      g.dispose();
    }
    geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    geo.setIndex(idx);
  }
  const pos = geo.attributes.position;
  const count = pos.count;
  const rest = new Float32Array(pos.array);
  let yTop = -Infinity;
  let yFeet = Infinity;
  for (let i = 0; i < count; i++) {
    yTop = Math.max(yTop, rest[i * 3 + 1]);
    yFeet = Math.min(yFeet, rest[i * 3 + 1]);
  }
  geo.setAttribute("aRest", new THREE.BufferAttribute(rest, 3));
  const tall = yTop - yFeet;
  const centre = tall * 0.5; // the pivot for spins, above the feet

  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = CW;
  faceCanvas.height = CH;
  const faceCtx = faceCanvas.getContext("2d");
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 4;

  const mat = new THREE.MeshPhysicalMaterial({
    color: BODY,
    roughness: 0.5,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.55,
  });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.faceMap = { value: faceTex };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 aRest;\nvarying vec2 vFaceUv;\nvarying float vFront;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vFaceUv = vec2((aRest.x / ${FX.toFixed(3)} + 1.0) * 0.5, ((aRest.y - ${FY.toFixed(3)}) / ${FH.toFixed(3)} + 1.0) * 0.5);
        vFront = smoothstep(0.2, 0.5, aRest.z);`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D faceMap;\nvarying vec2 vFaceUv;\nvarying float vFront;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec2 fuv = clamp(vFaceUv, 0.0, 1.0);
        vec4 faceC = texture2D(faceMap, fuv);
        float inside = step(0.0, vFaceUv.x) * step(vFaceUv.x, 1.0) * step(0.0, vFaceUv.y) * step(vFaceUv.y, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, faceC.rgb, faceC.a * vFront * inside);`,
      );
  };
  const body = new THREE.Mesh(geo, mat);

  // sprinkles on the head
  const sprinkleGeo = new THREE.CapsuleGeometry(0.04, 0.13, 4, 10);
  const sprinkleMat = new THREE.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const sprinkles = new THREE.InstancedMesh(sprinkleGeo, sprinkleMat, SPRINKLES.length);
  const capAxis = new THREE.Vector3(0, 0.88, 0.48).normalize();
  const capT1 = new THREE.Vector3(1, 0, 0);
  const capT2 = new THREE.Vector3().crossVectors(capAxis, capT1).normalize();
  const sprinkleRest = SPRINKLES.map((c, i) => {
    sprinkles.setColorAt(i, new THREE.Color(c));
    // a golden-angle spiral over the crown, leaning towards the front
    const ang = Math.sqrt((i + 0.6) / SPRINKLES.length) * 0.78;
    const phi = i * 2.399 + 0.3;
    const d = capAxis.clone().multiplyScalar(Math.cos(ang)).add(capT1.clone().multiplyScalar(Math.cos(phi) * Math.sin(ang))).add(capT2.clone().multiplyScalar(Math.sin(phi) * Math.sin(ang)));
    if (d.y < 0.55) d.y = 0.55;
    d.normalize();
    return { p: restShape(d), spin: phi * 1.3 };
  });
  sprinkles.instanceColor.needsUpdate = true;

  // inner: the body, its feet at the origin of `feet`; outer pivots round the middle
  const outer = new THREE.Group();
  const feet = new THREE.Group();
  feet.position.y = -centre;
  feet.add(body, sprinkles);
  outer.add(feet);
  scene.add(outer);

  // a soft shadow on the floor
  const shCanvas = document.createElement("canvas");
  shCanvas.width = shCanvas.height = 128;
  const shCtx = shCanvas.getContext("2d");
  const grad = shCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(16,45,112,0.55)");
  grad.addColorStop(1, "rgba(16,45,112,0)");
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const shTex = new THREE.CanvasTexture(shCanvas);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }));
  shadow.renderOrder = -1;
  scene.add(shadow);

  // ---- state
  let W = 1;
  let H = 1;
  let R = 80; // body radius in px
  const st = {
    x: 0, y: 0, vx: 0, vy: 0, // feet position (world px, y up) and velocity
    mode: "hidden", // hidden | air | ground | drag
    s: 0, sv: 0, // squash (+) / stretch (-)
    wx: 0, wy: 0, wvx: 0, wvy: 0, // wobble of the top relative to the feet (body units)
    rot: 0, rv: 0, // tilt (radians)
    hop: 1.5, idle: 6,
    px: 0, py: 0, pvx: 0, pvy: 0, // previous position / velocity actually travelled (for the jelly)
    grabX: 0, grabY: 0, tx: 0, ty: 0, samples: [],
    hovering: false, mood: "smile", moodT: 0, moodHold: 0,
    blinkT: 2.5, blinkPhase: -1,
    lastScroll: null, scrollV: 0,
  };
  const face = { open: 0.04, smile: 0.85, mouthW: 1, eyeSize: 1, squint: 0, blink: 0, lookX: 0, lookY: 0 };
  const drawn = {};
  let floorY = 0;
  let homeX = 0;
  const toWorld = (cx, cy) => [cx - W / 2, H / 2 - cy];
  const setMood = (m, hold = 0) => {
    st.mood = m;
    st.moodHold = hold;
  };

  // ---- deformation
  const out = pos.array;
  function deform() {
    const sy = 1 - st.s;
    const sxz = 1 + st.s * 0.55;
    for (let i = 0; i < count; i++) {
      const k = i * 3;
      const x = rest[k];
      const y = rest[k + 1] - yFeet; // height above the feet
      const z = rest[k + 2];
      const h = y / tall;
      const wgt = h * h * (3 - 2 * h); // the top lags most, the feet stay put
      out[k] = x * sxz + st.wx * wgt;
      out[k + 1] = y * sy + st.wy * wgt;
      out[k + 2] = z * sxz;
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    // the sprinkles ride on the deformed head
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const v = new THREE.Vector3();
    const n = new THREE.Vector3();
    const sc = new THREE.Vector3(1, 1, 1);
    sprinkleRest.forEach(({ p, spin }, i) => {
      const y = p.y - yFeet;
      const h = y / tall;
      const wgt = h * h * (3 - 2 * h);
      v.set(p.x * sxz + st.wx * wgt, y * sy + st.wy * wgt, p.z * sxz);
      n.copy(p).normalize();
      v.addScaledVector(n, 0.012);
      // lying on the surface, turned at random
      q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
      e.set(Math.PI / 2, spin, 0);
      q.multiply(new THREE.Quaternion().setFromEuler(e));
      m.compose(v, q, sc);
      sprinkles.setMatrixAt(i, m);
    });
    sprinkles.instanceMatrix.needsUpdate = true;
  }

  function paintFace() {
    let changed = false;
    for (const k in face) {
      if (Math.abs((drawn[k] ?? 99) - face[k]) > 0.004) {
        changed = true;
        break;
      }
    }
    if (!changed) return;
    Object.assign(drawn, face);
    drawFace(faceCtx, face);
    faceTex.needsUpdate = true;
  }

  function place() {
    outer.position.set(st.x, st.y + centre * R, 0);
    outer.scale.setScalar(R);
    outer.rotation.z = st.rot;
    const h = Math.max(0, st.y - floorY);
    const f = clamp(1 - h / (R * 5), 0, 1);
    shadow.visible = st.mode !== "hidden";
    shadow.position.set(st.x, floorY + R * 0.02, -R * 0.6);
    shadow.scale.set(R * 2.3 * (0.6 + 0.4 * f), R * 0.42 * (0.6 + 0.4 * f), 1);
    shadow.material.opacity = 0.5 * f;
    body.visible = sprinkles.visible = st.mode !== "hidden";
  }

  // ---- physics, one frame
  function step(dt, input) {
    const g = 26 * R; // gravity, scaled with the character
    homeX = input.homeX;
    floorY = input.floorY;

    if (st.mode === "drag") {
      // follows the pointer on a spring, dangling below the grab point
      const k = 520;
      const c = 2 * Math.sqrt(k) * 0.8;
      st.vx += (k * (st.tx - st.x) - c * st.vx) * dt;
      st.vy += (k * (st.ty - st.y) - c * st.vy) * dt;
      st.x += st.vx * dt;
      st.y += st.vy * dt;
      if (st.y < floorY) st.y = floorY;
    } else if (st.mode === "air") {
      st.vy -= g * dt;
      st.vx *= Math.exp(-0.25 * dt);
      st.x += st.vx * dt;
      st.y += st.vy * dt;
      const wall = W / 2 - R * 1.1;
      if (Math.abs(st.x) > wall) {
        st.x = Math.sign(st.x) * wall;
        st.vx *= -0.45;
        st.wvx += -Math.sign(st.x) * 4;
      }
      if (st.y <= floorY && st.vy <= 0) {
        const impact = -st.vy;
        st.y = floorY;
        st.sv += clamp((impact / R) * 0.14, 0, 6);
        st.vx *= 0.5;
        if (impact > 9 * R) {
          st.vy = impact * 0.3; // a bounce
        } else {
          st.vy = 0;
          st.mode = "ground";
          st.hop = 0.5;
        }
        if (impact > 6 * R) setMood("happy", 0.8);
        onLand?.(impact / R);
      }
    } else if (st.mode === "ground") {
      st.y = floorY; // standing on the logo, which moves as the page scrolls
      st.vx = st.vy = 0;
      st.hop -= dt;
      st.idle -= dt;
      const away = homeX - st.x;
      if (st.hop <= 0 && Math.abs(away) > R * 0.2) {
        // hop back home, a bit at a time
        const vy = Math.sqrt(2 * g * R * 0.55);
        const T = (2 * vy) / g;
        st.vx = clamp(away / T, -R * 7, R * 7);
        st.vy = vy;
        st.mode = "air";
        st.sv -= 1.2;
      } else if (st.idle <= 0 && !st.hovering) {
        // now and then, a happy little bounce on the spot
        st.idle = 7 + Math.random() * 6;
        st.vy = Math.sqrt(2 * g * R * 0.35);
        st.mode = "air";
        st.sv -= 1;
        setMood("grin", 1);
      }
    }

    // the jelly: the top lags behind the feet's acceleration (including
    // the page scrolling), and squashes / stretches round its feet
    const tvx = (st.x - st.px) / dt;
    const tvy = (st.y - st.py) / dt;
    let ax = (tvx - st.pvx) / dt;
    let ay = (tvy - st.pvy) / dt;
    st.px = st.x;
    st.py = st.y;
    st.pvx = tvx;
    st.pvy = tvy;
    if (input.scrollY != null) {
      if (st.lastScroll != null) {
        const v = (input.scrollY - st.lastScroll) / dt;
        ay += clamp((v - st.scrollV) / dt, -40 * R, 40 * R) * 1; // the page carries it up/down
        st.scrollV = v;
      }
      st.lastScroll = input.scrollY;
    }
    ax = clamp(ax, -120 * R, 120 * R);
    ay = clamp(ay, -120 * R, 120 * R);
    const kw = 170;
    const cw = 5.5;
    st.wvx += (-kw * st.wx - cw * st.wvx - (ax / R) * 0.14) * dt;
    st.wvy += (-kw * st.wy - cw * st.wvy - (ay / R) * 0.08) * dt;
    st.wx = clamp(st.wx + st.wvx * dt, -0.45, 0.45);
    st.wy = clamp(st.wy + st.wvy * dt, -0.3, 0.3);
    // stretched while dangling or flying fast, squashed on landing
    const sTarget = st.mode === "drag" ? -0.1 : st.mode === "air" ? -clamp(Math.abs(st.vy) / R / 120, 0, 0.16) : 0;
    st.sv += (-240 * (st.s - sTarget) - 8 * st.sv) * dt;
    st.s = clamp(st.s + st.sv * dt, -0.3, 0.42);
    // tilt: with sideways speed in the air, towards the pointer at rest
    const rTarget = st.mode === "air" || st.mode === "drag" ? clamp(-st.vx / R / 40, -0.45, 0.45) : -face.lookX * 0.06;
    st.rv += (-90 * (st.rot - rTarget) - 9 * st.rv) * dt;
    st.rot += st.rv * dt;
  }

  // ---- the face, one frame
  function expressions(dt, input) {
    // mood from what is happening
    st.moodHold -= dt;
    if (st.moodHold <= 0) {
      if (st.mode === "drag") st.mood = "oh";
      else if (st.mode === "air" && st.vy < -R * 4) st.mood = "whee";
      else if (st.hovering) st.mood = "laugh";
      else if (st.mode === "ground" || st.mode === "air") {
        // at rest it changes its smile now and then
        st.moodT -= dt;
        if (st.moodT <= 0 || !["smile", "grin"].includes(st.mood)) {
          st.mood = st.mood === "smile" ? "grin" : "smile";
          st.moodT = 2.5 + Math.random() * 3.5;
        }
      }
    }
    const m = MOODS[st.mood];
    for (const k in m) face[k] = damp(face[k], m[k], 12, dt);
    // blink every few seconds (sometimes twice)
    st.blinkT -= dt;
    if (st.blinkT <= 0 && st.blinkPhase < 0) st.blinkPhase = 0;
    if (st.blinkPhase >= 0) {
      st.blinkPhase += dt / 0.16;
      face.blink = Math.sin(Math.min(1, st.blinkPhase) * Math.PI);
      if (st.blinkPhase >= 1) {
        st.blinkPhase = -1;
        face.blink = 0;
        st.blinkT = Math.random() < 0.2 ? 0.12 : 2 + Math.random() * 3.5;
      }
    }
    // eyes follow the pointer
    let lx = 0;
    let ly = 0;
    if (input.pointer) {
      const [pxw, pyw] = toWorld(input.pointer[0], input.pointer[1]);
      const dx = pxw - st.x;
      const dy = pyw - (st.y + centre * R * 1.2);
      const d = Math.hypot(dx, dy) || 1;
      const reach = clamp(d / (R * 3), 0, 1);
      lx = (dx / d) * reach;
      ly = (dy / d) * reach;
    }
    if (st.mode === "drag") ly = -0.6; // looking down at the drop
    face.lookX = damp(face.lookX, lx, 8, dt);
    face.lookY = damp(face.lookY, ly, 8, dt);
  }

  function render() {
    deform();
    paintFace();
    place();
    renderer.render(scene, camera);
  }

  return {
    resize(w, h, dpr) {
      W = Math.max(1, w);
      H = Math.max(1, h);
      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H, false);
      // 1 world unit = 1 CSS px on the z = 0 plane
      camera.aspect = W / H;
      camera.position.set(0, 0, H / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      camera.near = camera.position.z * 0.2;
      camera.far = camera.position.z * 3;
      camera.updateProjectionMatrix();
    },
    // the character's height in px (feet to top)
    setSize(px) {
      R = px / tall;
    },
    frame(dt, input) {
      dt = Math.min(0.033, Math.max(0.001, dt));
      if (still) {
        homeX = input.homeX;
        floorY = input.floorY;
        st.x = homeX;
        st.y = floorY;
        st.mode = "ground";
      } else {
        // small fixed steps keep the springs stable
        const n = Math.ceil(dt / 0.008);
        for (let i = 0; i < n; i++) step(dt / n, input);
        expressions(dt, input);
      }
      render();
    },
    drop() {
      st.x = st.px = homeX;
      st.y = st.py = floorY + H * 0.9;
      st.vx = st.vy = st.pvx = st.pvy = 0;
      st.mode = "air";
      setMood("whee", 0.6);
    },
    grab(cx, cy) {
      const [x, y] = toWorld(cx, cy);
      st.grabX = x - st.x;
      st.grabY = y - st.y;
      st.tx = st.x;
      st.ty = st.y;
      st.mode = "drag";
      st.samples = [[performance.now(), x, y]];
      st.sv -= 1.5;
    },
    drag(cx, cy) {
      if (st.mode !== "drag") return;
      const [x, y] = toWorld(cx, cy);
      st.tx = x - st.grabX;
      st.ty = Math.max(floorY, y - st.grabY);
      const now = performance.now();
      st.samples.push([now, x, y]);
      while (st.samples.length > 2 && now - st.samples[0][0] > 100) st.samples.shift();
    },
    release() {
      if (st.mode !== "drag") return;
      const [t0, x0, y0] = st.samples[0];
      const [t1, x1, y1] = st.samples[st.samples.length - 1];
      const dtv = (t1 - t0) / 1000;
      const fresh = performance.now() - t1 < 80 && dtv > 0;
      const cap = 60 * R;
      st.vx = fresh ? clamp((x1 - x0) / dtv, -cap, cap) : st.vx * 0.3;
      st.vy = fresh ? clamp((y1 - y0) / dtv, -cap, cap) : Math.max(0, st.vy * 0.3);
      st.mode = "air";
    },
    // a tap: a giggle and a jump
    poke() {
      if (st.mode === "hidden") return;
      st.vy = Math.sqrt(2 * 26 * R * R * 0.9);
      st.vx = 0;
      st.mode = "air";
      st.sv -= 1.5;
      st.wvx += (Math.random() - 0.5) * 6;
      setMood("happy", 1.1);
    },
    hover(on) {
      st.hovering = on;
    },
    // the character's box on screen (CSS px, for the hit area)
    box() {
      const w = R * 2.2;
      const h = tall * R;
      const cx = W / 2 + st.x + st.wx * R * 0.5;
      const top = H / 2 - (st.y + h);
      return { left: cx - w / 2, top, width: w, height: h, visible: st.mode !== "hidden" };
    },
    get mode() {
      return st.mode;
    },
    destroy() {
      geo.dispose();
      mat.dispose();
      sprinkleGeo.dispose();
      sprinkleMat.dispose();
      faceTex.dispose();
      shTex.dispose();
      shadow.geometry.dispose();
      shadow.material.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
