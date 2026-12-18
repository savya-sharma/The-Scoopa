'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createRenderer } from '@/lib/webgl';
import { createScoopaMascot } from './mascot/createMascot.js';
import { MASCOT_SPEC } from './mascot/mascotSpec.js';
import { MascotIdle, createWaveDirector } from './mascotAnimations.js';
import { MASCOT_LIGHTING, MASCOT_QUALITY } from './ScoopaMascot.jsx';
import { loadPhotoFlavour, wearPhotoFlavour, PHOTO_FLAVOURS } from './mascot/photoFlavour.js';

/**
 * <ScoopaCrowd /> — a crowd of Scoopa mascots scattered over their parent
 * (the hero: the wordmark sits in the middle, they wave from all around it).
 *
 * One transparent canvas, one renderer, ONE built mascot cloned for the
 * crowd (the clones share its geometry and materials), each with its own
 * idle life: blinks, hello waves (a director keeps it to two at a time) and
 * the "Hello!" bubble. A pointer passing over one makes it hop and wave.
 *
 * The camera is orthographic in CSS pixels, so the layouts below place each
 * mascot by its centre in % of the box and its height in % of the box's
 * height (wide screens) or width (portrait screens).
 *
 * `start` — a function (cb) => unsubscribe that says when to pop them in
 * (the site passes its loader's onAppReady). Without it they pop in at once.
 */

//            x %  y %  size  tilt°  turn°
const WIDE = [
  [24, 38, 0.22, -12, 10],
  [52, 34, 0.22, -4, 0],
  [73, 39, 0.18, -10, 8],
  [93, 43, 0.24, -6, -6],
  [6, 66, 0.24, 0, 6],
  [78, 76, 0.22, -4, -4],
  [52, 85, 0.19, 0, 0],
  [24, 91, 0.23, -10, 10],
];
const TALL = [
  [18, 19, 0.32, -8, 8],
  [62, 13, 0.26, -3, 0],
  [88, 30, 0.28, -10, -6],
  [30, 35, 0.22, 4, 4],
  [84, 69, 0.32, -6, -6],
  [15, 71, 0.3, 4, 8],
  [50, 84, 0.28, 0, 0],
  [85, 93, 0.3, -8, -4],
];
const MODEL_H = 1.72; // the mascot's height in model units
const MODEL_CX = -0.05; // its horizontal middle (the raised hand reaches further left)
// Which crowd members wear a photo flavour skin instead of the yellow (index → flavour).
const SKINS = {
  0: PHOTO_FLAVOURS.vanilla,
  1: PHOTO_FLAVOURS.butterscotch,
  2: PHOTO_FLAVOURS.chocolate,
  3: PHOTO_FLAVOURS.kesarPista,
  4: PHOTO_FLAVOURS.strawberryVanilla,
  5: PHOTO_FLAVOURS.alphonsoMango,
};

export default function ScoopaCrowd({ className = '', start, quality = 'low', maxPixelRatio = 1.75 }) {
  const hostRef = useRef(null);
  const startRef = useRef(start);
  startRef.current = start;

  useEffect(() => {
    const host = hostRef.current;
    // without WebGL the crowd is shown as still pictures of the same mascots
    const stage = createCrowd(host, { quality, maxPixelRatio, start: startRef.current }) ?? createCrowdStill(host, startRef.current);
    return () => stage.dispose();
  }, [quality, maxPixelRatio]);

  return <div ref={hostRef} className={`scoopa-crowd ${className}`.trim()} aria-hidden="true" />;
}

// The crowd for browsers without WebGL: a picture of each mascot (rendered
// from this same 3D crowd into public/mascot-still/crowd-{wide|tall}-{i}.webp,
// each a square 1.3× the mascot's height around its centre), placed with the
// same layouts as the 3D crowd. They pop in when `start` says so.
function createCrowdStill(host, start) {
  const imgs = WIDE.map(() => {
    const img = document.createElement('img');
    img.className = 'scoopa-crowd__still';
    img.alt = '';
    img.decoding = 'async';
    host.appendChild(img);
    return img;
  });
  const layout = () => {
    const W = host.clientWidth || 1;
    const H = host.clientHeight || 1;
    const tall = W / H < 0.85;
    imgs.forEach((img, i) => {
      const [x, y, size] = (tall ? TALL : WIDE)[i];
      const side = size * (tall ? W : H) * 1.3;
      const src = `/mascot-still/crowd-${tall ? 'tall' : 'wide'}-${i}.webp`;
      if (img.getAttribute('src') !== src) img.src = src;
      Object.assign(img.style, {
        width: `${side}px`,
        height: `${side}px`,
        left: `${(x / 100) * W - side / 2}px`,
        top: `${(y / 100) * H - side / 2}px`,
        animationDelay: `${-i * 0.7}s`,
        transitionDelay: `${i * 0.09}s`,
      });
    });
  };
  const ro = new ResizeObserver(layout);
  ro.observe(host);
  layout();
  const show = () => host.classList.add('is-ready', 'is-still');
  const unStart = start ? start(show) : (show(), null);
  return {
    dispose() {
      ro.disconnect();
      unStart?.();
      imgs.forEach((img) => img.remove());
      host.classList.remove('is-ready', 'is-still');
    },
  };
}

function createCrowd(host, { quality, maxPixelRatio, start }) {
  const reduced = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const renderer = createRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!renderer) return null;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = MASCOT_LIGHTING.exposure;
  const canvas = renderer.domElement;
  canvas.className = 'scoopa-crowd__canvas';
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = envTexture;
  scene.environmentIntensity = MASCOT_LIGHTING.environment;

  // the same studio lights as the single mascot; only their directions
  // matter (the world is in pixels here), so no shadows
  const L = MASCOT_LIGHTING;
  const lights = [new THREE.HemisphereLight(L.hemisphere.sky, L.hemisphere.ground, L.hemisphere.intensity)];
  for (const k of ['key', 'fill', 'rim', 'rimLeft']) {
    const l = new THREE.DirectionalLight(L[k].color, L[k].intensity);
    const [x, y, z] = L[k].position;
    l.position.set(x, y - 0.85, z).multiplyScalar(1000);
    lights.push(l);
  }
  scene.add(...lights);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 8000);
  camera.position.set(0, 0, 4000);

  let W = 1, H = 1;
  const crowd = []; // { root, idle, spot, phase, appear, delay, hop }
  let source = null, disposed = false, visible = true, started = !start, elapsed = 0;
  const skins = []; // loaded photo flavours (disposed with the crowd)

  // where each one stands, for the current size of the box
  function layout() {
    W = host.clientWidth || 1;
    H = host.clientHeight || 1;
    renderer.setSize(W, H, false);
    Object.assign(camera, { left: -W / 2, right: W / 2, top: H / 2, bottom: -H / 2 });
    camera.updateProjectionMatrix();
    const tall = W / H < 0.85;
    crowd.forEach((m, i) => {
      const [x, y, size, tilt, turn] = (tall ? TALL : WIDE)[i];
      const h = size * (tall ? W : H);
      m.spot = { x: (x / 100 - 0.5) * W, y: (0.5 - y / 100) * H, h, s: h / MODEL_H, tilt: THREE.MathUtils.degToRad(tilt), turn: THREE.MathUtils.degToRad(turn) };
    });
  }

  const director = createWaveDirector({ maxConcurrent: 2, minGap: 0.6 });
  const spec = { ...MASCOT_SPEC, quality: { step: MASCOT_QUALITY[quality] ?? MASCOT_QUALITY.low, coarse: 4 } };
  // A skin that fails to load just leaves that mascot yellow.
  const skinJobs = Object.entries(SKINS).map(([i, look]) => loadPhotoFlavour(look).then((skin) => [+i, skin]).catch(() => null));
  Promise.all([createScoopaMascot({ spec }), ...skinJobs])
    .then(([m, ...loaded]) => {
      const worn = new Map(loaded.filter(Boolean));
      skins.push(...worn.values());
      if (disposed) {
        m.userData.dispose();
        skins.forEach((k) => k.dispose());
        return;
      }
      source = m;
      // clone them all before any idle life is attached (it adds eyelids)
      const roots = WIDE.map((_, i) => (i === 0 ? m : m.clone()));
      roots.forEach((root, i) => {
        scene.add(root);
        const skin = worn.get(i);
        if (skin) wearPhotoFlavour(root, skin);
        const idle = new MascotIdle(root, {
          material: skin?.lid,
          director,
          popupParent: host,
          bubbleClassName: 'scoopa-mascot__hello',
          wave: !reduced,
          config: { wave: { firstDelay: [1.5 + i * 0.9, 4 + i * 1.4], interval: [7, 16] } },
        });
        crowd.push({ root, idle, phase: Math.random() * Math.PI * 2, appear: reduced ? 1 : 0, delay: i * 0.09, hop: -1 });
      });
      layout();
      renderer.compile(scene, camera);
      host.classList.add('is-ready');
    })
    .catch((err) => console.error('[ScoopaCrowd] could not build the mascot', err));

  const unStart = start?.(() => {
    started = true;
  });

  const timer = new THREE.Timer();
  timer.connect(document);
  const backOut = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

  const tick = () => {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.1);
    if (crowd.length && started) {
      elapsed += dt;
      for (const m of crowd) {
        const { spot } = m;
        if (m.appear < 1 && elapsed > m.delay) m.appear = Math.min(1, m.appear + dt / 0.6);
        const pop = m.appear >= 1 ? 1 : Math.max(0.001, backOut(m.appear));
        // a gentle bob and sway, each to its own beat; a hop when touched
        const t = elapsed * 1.1 + m.phase;
        const bob = reduced ? 0 : Math.sin(t) * 0.018 * spot.h;
        let hop = 0;
        if (m.hop >= 0) {
          m.hop += dt / 0.5;
          if (m.hop >= 1) m.hop = -1;
          else hop = Math.sin(m.hop * Math.PI) * 0.14 * spot.h;
        }
        const s = spot.s * pop;
        m.root.scale.setScalar(s);
        m.root.position.set(spot.x - MODEL_CX * s, spot.y - (MODEL_H / 2) * s + bob + hop, 0);
        m.root.rotation.set(0, spot.turn + (reduced ? 0 : Math.sin(t * 0.7) * 0.05), spot.tilt + (reduced ? 0 : Math.sin(t * 0.9) * 0.025));
        m.root.visible = m.appear > 0;
        m.idle.update(dt, camera, canvas);
      }
    }
    renderer.render(scene, camera);
  };

  // a pointer passing over a mascot: it hops, blinks and waves
  const onMove = (e) => {
    if (!crowd.length || !started || reduced) return;
    const r = host.getBoundingClientRect();
    const px = e.clientX - r.left - W / 2;
    const py = H / 2 - (e.clientY - r.top);
    for (const m of crowd) {
      const { spot } = m;
      if (Math.abs(px - spot.x) < spot.h * 0.32 && Math.abs(py - spot.y) < spot.h * 0.5 && m.hop < 0) {
        m.hop = 0;
        m.idle.triggerBlink(2);
        m.idle.triggerWave();
      }
    }
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  const setLoop = () => renderer.setAnimationLoop(visible && !disposed ? tick : null);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    setLoop();
  });
  io.observe(host);
  const ro = new ResizeObserver(() => {
    layout();
    if (!visible) renderer.render(scene, camera);
  });
  ro.observe(host);
  layout();
  setLoop();

  return {
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      io.disconnect();
      ro.disconnect();
      unStart?.();
      window.removeEventListener('pointermove', onMove);
      timer.dispose();
      crowd.forEach((m) => m.idle.dispose());
      source?.userData.dispose(); // the clones share its geometry and materials
      skins.forEach((k) => k.dispose());
      lights.forEach((l) => l.dispose?.());
      envTexture.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      host.classList.remove('is-ready');
    },
  };
}
