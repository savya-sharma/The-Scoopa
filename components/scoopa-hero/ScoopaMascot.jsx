'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createRenderer } from '@/lib/webgl';
import { createScoopaMascot } from './mascot/createMascot.js';
import { MASCOT_SPEC } from './mascot/mascotSpec.js';
import { MascotIdle } from './mascotAnimations.js';
import { loadPhotoFlavour, wearPhotoFlavour, PHOTO_FLAVOURS } from './mascot/photoFlavour.js';
import { loadFlavourMix, wearFlavourMix } from './mascot/flavourMix.js';
import './ScoopaHero.css';

/**
 * <ScoopaMascot /> — the approved yellow Scoopa mascot, rendered with Three.js
 * on a transparent canvas that fills its parent, with its idle life (random
 * blinks, hello waves and the "Hello!" bubble).
 *
 * Client-only: everything that touches the browser or WebGL runs inside
 * effects, so the component server-renders as an empty, sized box.
 * Every GPU resource, observer and animation frame is released on unmount.
 */

/** Mesh resolution presets (world units per voxel; smaller = finer, slower to build). */
export const MASCOT_QUALITY = { high: 0.0065, medium: 0.0085, low: 0.011 };

/** Studio lighting tuned for the glossy golden-yellow finish. */
export const MASCOT_LIGHTING = {
  exposure: 0.62,
  environment: 0.45,
  hemisphere: { sky: '#fffaf0', ground: '#d9cbb8', intensity: 0.35 },
  key: { color: '#fff6e8', intensity: 3.4, position: [-3.8, 2.9, 1.9], shadow: 2048 },
  fill: { color: '#fff3df', intensity: 0.45, position: [2.8, 1.2, 2.6] },
  rim: { color: '#ffffff', intensity: 2.2, position: [2.6, 2.2, -2.8], shadow: 1024 },
  rimLeft: { color: '#ffffff', intensity: 1.0, position: [-2.8, 1.4, -2.2] },
};

// Still pictures for browsers without WebGL (rendered from the 3D mascot into
// public/mascot-still/); other skins fall back to the yellow one.
const STILLS = {
  mix: '/mascot-still/mascot-mix.webp',
  yellow: '/mascot-still/crowd-wide-6.webp',
};

function showStill(host, flavour) {
  const img = document.createElement('img');
  img.className = 'scoopa-mascot__still';
  img.alt = '';
  img.decoding = 'async';
  img.src = STILLS[flavour] ?? STILLS.yellow;
  host.appendChild(img);
  host.classList.add('is-ready');
  return {
    remove() {
      img.remove();
      host.classList.remove('is-ready');
    },
  };
}

// Region of model space kept in frame: the figure (≈ x −0.72…0.62, y 0…1.72)
// plus headroom above the head for the "Hello!" bubble.
const FRAME = { min: [-0.8, -0.06], max: [0.74, 2.0] };
const FOV = 20;

export default function ScoopaMascot({
  className = '',
  style,
  interactions = true, // blink + wave + Hello! (false = static figure)
  helloText = 'Hello!',
  animationConfig, // overrides for IDLE_CONFIG: { blink: {...}, wave: {...}, popup: {...} }
  quality = 'medium', // 'high' | 'medium' | 'low'
  shadow = true, // soft contact shadow under the feet
  float = false, // gentle idle bob between interactions
  flavour, // skin: 'mix' (every flavour swirled together) or a PHOTO_FLAVOURS id; default the yellow
  exposure = MASCOT_LIGHTING.exposure,
  maxPixelRatio = 2,
  respectReducedMotion = true, // prefers-reduced-motion: no waving / pop-in (blinks remain)
  ariaLabel = 'Scoopa, a cheerful yellow mascot, waving hello',
  onReady, // (stats, api) => void — api: { triggerWave(), triggerBlink(count) }
}) {
  const hostRef = useRef(null);
  const stageRef = useRef(null);
  const latest = useRef({});
  latest.current = { interactions, helloText, animationConfig, float, exposure, respectReducedMotion, onReady };

  // Build the stage once per hardware-level setting; prop tweaks below never rebuild it.
  useEffect(() => {
    const host = hostRef.current;
    const stage = createStage(host, { quality, shadow, maxPixelRatio, flavour, latest });
    stageRef.current = stage; // null without WebGL
    // without WebGL: a still picture of the same mascot in its place
    const still = stage ? null : showStill(host, flavour);
    return () => {
      stage?.dispose();
      still?.remove();
      stageRef.current = null;
    };
  }, [quality, shadow, maxPixelRatio, flavour]);

  // Live updates: no restart of the scene or of running animations.
  const configKey = JSON.stringify(animationConfig ?? null);
  useEffect(() => {
    stageRef.current?.applyProps();
  }, [interactions, helloText, configKey, float, exposure, respectReducedMotion]);

  return (
    <div
      ref={hostRef}
      className={`scoopa-mascot ${className}`.trim()}
      style={style}
      role="img"
      aria-label={ariaLabel}
    />
  );
}

function createStage(host, { quality, shadow, maxPixelRatio, flavour, latest }) {
  const props = () => latest.current;
  const reducedQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reduced = () => props().respectReducedMotion && !!reducedQuery?.matches;

  const renderer = createRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!renderer) return null;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = props().exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.className = 'scoopa-mascot__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = envTexture;
  scene.environmentIntensity = MASCOT_LIGHTING.environment;

  const L = MASCOT_LIGHTING;
  const lights = [new THREE.HemisphereLight(L.hemisphere.sky, L.hemisphere.ground, L.hemisphere.intensity)];
  for (const k of ['key', 'fill', 'rim', 'rimLeft']) {
    const l = new THREE.DirectionalLight(L[k].color, L[k].intensity);
    l.position.set(...L[k].position);
    l.target.position.set(0, 0.85, 0);
    if (L[k].shadow) {
      l.castShadow = true;
      l.shadow.mapSize.set(L[k].shadow, L[k].shadow);
      Object.assign(l.shadow.camera, { left: -1.3, right: 1.3, top: 1.4, bottom: -1.2, near: 0.5, far: 12 });
      l.shadow.bias = -0.0004;
      l.shadow.normalBias = 0.02;
      l.shadow.radius = 6;
    }
    scene.add(l.target);
    lights.push(l);
  }
  scene.add(...lights);

  let ground = null;
  if (shadow) {
    // Shadow catcher fading out radially: just a soft contact shadow on any background.
    const mat = new THREE.ShadowMaterial({ opacity: 0.16 });
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vGroundXZ;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGroundXZ = (modelMatrix * vec4(position, 1.0)).xz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vGroundXZ;')
        .replace(/}\s*$/, '  gl_FragColor.a *= 1.0 - smoothstep(0.2, 0.62, length((vGroundXZ - vec2(0.04, 0.02)) * vec2(0.9, 1.25)));\n}');
    };
    ground = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), mat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
  }

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
  const frame = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Fit the frame box on both axes, centred.
    const t = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const hw = (FRAME.max[0] - FRAME.min[0]) / 2, hh = (FRAME.max[1] - FRAME.min[1]) / 2;
    const cx = (FRAME.max[0] + FRAME.min[0]) / 2, cy = (FRAME.max[1] + FRAME.min[1]) / 2;
    const dist = Math.max(hh / t, hw / (t * camera.aspect));
    camera.position.set(cx, cy + 0.12, dist);
    camera.lookAt(cx, cy, 0);
    camera.updateProjectionMatrix();
  };
  frame();

  let mascot = null, idle = null, skin = null, disposed = false, visible = true, appear = 1;
  const timer = new THREE.Timer();
  timer.connect(document); // ignore time spent in hidden tabs

  const api = {
    triggerWave: () => idle?.triggerWave(),
    triggerBlink: (count = 1) => idle?.triggerBlink(count),
    get idle() { return idle; },
  };

  function applyProps() {
    const p = props();
    renderer.toneMappingExposure = p.exposure;
    if (!mascot) return;
    const config = { ...p.animationConfig, popup: { ...p.animationConfig?.popup, text: p.helloText } };
    if (!p.interactions) {
      idle?.dispose();
      idle = null;
      return;
    }
    if (!idle) {
      idle = new MascotIdle(mascot, {
        material: skin?.lid,
        config, popupParent: host, bubbleClassName: 'scoopa-mascot__hello', wave: !reduced(),
      });
    } else {
      idle.setConfig(config);
      idle.setWaveEnabled(!reduced());
    }
  }
  const onReducedChange = () => applyProps();
  reducedQuery?.addEventListener?.('change', onReducedChange);

  const spec = { ...MASCOT_SPEC, quality: { step: MASCOT_QUALITY[quality] ?? MASCOT_QUALITY.medium, coarse: 4 } };
  // A skin that fails to load just leaves the mascot yellow.
  const skinJob = flavour === 'mix'
    ? loadFlavourMix().catch(() => null)
    : PHOTO_FLAVOURS[flavour] ? loadPhotoFlavour(PHOTO_FLAVOURS[flavour]).catch(() => null) : null;
  Promise.all([createScoopaMascot({ spec }), skinJob]).then(([m, loaded]) => {
    if (disposed) { m.userData.dispose(); loaded?.dispose(); return; }
    mascot = m;
    skin = loaded;
    if (skin && flavour === 'mix') wearFlavourMix(mascot, skin, { animate: !reduced() });
    else if (skin) wearPhotoFlavour(mascot, skin);
    scene.add(mascot);
    appear = reduced() ? 1 : 0;
    applyProps();
    renderer.compile(scene, camera);
    host.classList.add('is-ready');
    props().onReady?.(mascot.userData.stats, api);
  }).catch((err) => console.error('[ScoopaMascot] could not build the mascot', err));

  const tick = () => {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.1);
    if (mascot) {
      if (appear < 1) {
        appear = Math.min(1, appear + dt / 0.7);
        const k = appear - 1;
        mascot.scale.setScalar(Math.max(0.001, 1 + 2.2 * k * k * k + 1.2 * k * k)); // back-out pop
      } else {
        mascot.scale.setScalar(1);
      }
      const bob = props().float && !reduced() ? Math.sin(timer.getElapsed() * 1.2) * 0.012 : 0;
      mascot.position.y = bob;
      idle?.update(dt, camera, canvas);
    }
    renderer.render(scene, camera);
  };

  // Render only while on screen.
  const setLoop = () => renderer.setAnimationLoop(visible && !disposed ? tick : null);
  const io = typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; setLoop(); }, { rootMargin: '100px' })
    : null;
  io?.observe(host);
  const ro = new ResizeObserver(() => { frame(); if (!visible || !mascot) renderer.render(scene, camera); });
  ro.observe(host);
  setLoop();

  return {
    applyProps,
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      io?.disconnect();
      ro.disconnect();
      reducedQuery?.removeEventListener?.('change', onReducedChange);
      timer.dispose();
      idle?.dispose();
      mascot?.userData.dispose();
      skin?.dispose();
      if (ground) { ground.geometry.dispose(); ground.material.dispose(); }
      lights.forEach((l) => l.dispose?.());
      envTexture.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      host.classList.remove('is-ready');
    },
  };
}
