import * as THREE from 'three';

/**
 * Idle life for the master mascot: natural blinks, an occasional "hello" wave
 * of the raised hand and a small "Hello!" speech bubble during the wave.
 *
 * Nothing here changes the sculpted model:
 *   - Wave: the rigged mascot's forearm + hand (Arm_R) hangs from a hinge on
 *     the elbow (Arm_R_Pivot). The wave rotates that hinge rigidly in the view
 *     plane — no vertex is bent or stretched — and only ever swings the hand
 *     outwards, away from the head. At angle 0 it is the original pose.
 *   - Blink: an upper eyelid shell in the body colour sits just outside each
 *     eyeball. When the eyes are open it is fully clipped away (and hidden), so
 *     the resting face is untouched; a blink sweeps its edge down into the
 *     yellow lower-lid cup.
 *   - Bubble: a DOM element projected next to the head (never over the eyes),
 *     absolutely positioned inside `popupParent` (give that element
 *     position: relative, or leave the default document.body).
 *
 * All timing is delta-time driven from the owner's render loop: no timers,
 * no extra animation loops. dispose() removes everything this module added.
 */

export const IDLE_CONFIG = {
  blink: {
    interval: [2, 5], // seconds between blinks (random in range)
    close: 0.075, // lid down
    hold: 0.035, // fully closed
    open: 0.13, // lid up
    doubleChance: 0.2, // probability that a blink is a quick double blink
    doubleGap: 0.09, // open time between the two blinks of a double
  },
  wave: {
    firstDelay: [3, 7], // first wave after the mascot appears
    interval: [8, 15], // seconds between waves (random in range)
    duration: 2.3, // whole gesture, rest → rest
    raise: 0.4, // ease into the waving position
    settle: 0.55, // ease back to the original pose
    waves: 3, // back-and-forth swings
    amplitude: 15, // degrees: maximum outward swing of the forearm + hand
  },
  popup: {
    text: 'Hello!',
    delay: 0.12, // after the wave starts
    fadeIn: 0.24,
    fadeOut: 0.3, // ends together with the wave
    anchor: [0.22, 1.64, 0.12], // model space: just above-right of the head, clear of the eyes
  },
};

const rand = ([a, b]) => a + Math.random() * (b - a);
const ease = (t) => t * t * (3 - 2 * t); // smoothstep
const backOut = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

/** Limits how many mascots wave at once (useful when several share a page). */
export function createWaveDirector({ maxConcurrent = 1, minGap = 1.2 } = {}) {
  let active = 0, quietUntil = 0;
  return {
    request(now = performance.now() / 1000) {
      if (active >= maxConcurrent || now < quietUntil) return false;
      active++;
      return true;
    },
    release(now = performance.now() / 1000) {
      active = Math.max(0, active - 1);
      quietUntil = now + minGap;
    },
  };
}

let lidGeometry = null; // shared by every mascot, created on first use (nothing GPU-side at import time)

const mergeConfig = (config = {}) => ({
  blink: { ...IDLE_CONFIG.blink, ...config.blink },
  wave: { ...IDLE_CONFIG.wave, ...config.wave },
  popup: { ...IDLE_CONFIG.popup, ...config.popup },
});

export class MascotIdle {
  /**
   * @param {THREE.Object3D} mascot  Scoopa_Mascot root (or a clone of it)
   * @param {object} opts
   *   material    the body material the eyelids are made of (default: Body's)
   *   config      overrides for IDLE_CONFIG (deep-merged per section)
   *   director    optional createWaveDirector() shared between mascots
   *   popupParent element that receives the bubble (default document.body)
   *   bubbleClassName  CSS class of the bubble element (default 'scoopa-hello')
   *   wave        false disables the wave + bubble (e.g. prefers-reduced-motion); blinks continue
   */
  constructor(mascot, {
    material, config = {}, director = null, popupParent = document.body, bubbleClassName = 'scoopa-hello', wave = true,
  } = {}) {
    this.cfg = mergeConfig(config);
    this.waveEnabled = wave;
    this.mascot = mascot;
    this.director = director;
    this.time = 0;
    this.enabled = true;
    this.timeScale = 1; // 0 freezes the idle animation (debugging / screenshots)

    this.hinge = mascot.getObjectByName('Arm_R_Pivot'); // absent on an un-rigged mascot: no wave
    this.restAngle = this.hinge ? this.hinge.rotation.z : 0;
    this.waveAngle = 0;

    // The lid material is per mascot (its uniform drives this mascot's blink only).
    this.uLid = { value: 0 };
    this.lidMaterial = patchLid((material || mascot.getObjectByName('Body').material).clone(), this.uLid);
    lidGeometry ??= new THREE.SphereGeometry(1.06, 64, 40);
    this.lids = ['Eye_R', 'Eye_L'].map((name) => {
      const lid = new THREE.Mesh(lidGeometry, this.lidMaterial);
      lid.name = 'UpperLid';
      lid.visible = false;
      mascot.getObjectByName(name).add(lid);
      return lid;
    });

    this.bubble = document.createElement('div');
    this.bubble.className = bubbleClassName;
    this.bubble.setAttribute('aria-hidden', 'true');
    this.bubble.textContent = this.cfg.popup.text;
    popupParent.appendChild(this.bubble);

    this.blink = { next: rand(this.cfg.blink.interval), t: -1, count: 1 };
    this.wave = { next: rand(this.cfg.wave.firstDelay), t: -1 };
    this._v = new THREE.Vector3();
  }

  /** Advance by dt seconds. camera + canvas are needed to place the bubble. */
  update(dt, camera, canvas) {
    if (!this.enabled) return;
    dt = Math.min(dt, 0.1) * this.timeScale; // a background tab must not fast-forward through gestures
    this.time += dt;
    this._updateBlink(dt);
    this._updateWave(dt);
    if (this.hinge) this.hinge.rotation.z = this.restAngle + this.waveAngle;
    this._updateBubble(camera, canvas);
  }

  /** Replace the timing / popup settings without restarting anything. */
  setConfig(config) {
    this.cfg = mergeConfig(config);
    this.bubble.textContent = this.cfg.popup.text;
  }

  /** Turn the hello wave (and its bubble) on or off; blinking is unaffected. */
  setWaveEnabled(on) {
    this.waveEnabled = on;
  }

  /** Start a wave now (ignores the shared director). */
  triggerWave() {
    if (this.hinge && this.wave.t < 0) this.wave.t = 0;
  }

  /** Start a (double) blink now. */
  triggerBlink(count = 1) {
    if (this.blink.t < 0) Object.assign(this.blink, { t: 0, count });
  }

  _updateBlink(dt) {
    const b = this.blink, c = this.cfg.blink;
    if (b.t < 0) {
      b.next -= dt;
      // Don't start a blink in the first moments of a wave (keeps gestures readable).
      if (b.next <= 0 && !(this.wave.t >= 0 && this.wave.t < 0.35)) {
        b.t = 0;
        b.count = Math.random() < c.doubleChance ? 2 : 1;
      }
      this._setLid(0);
      return;
    }
    b.t += dt;
    const one = c.close + c.hold + c.open;
    const total = one * b.count + c.doubleGap * (b.count - 1);
    if (b.t >= total) {
      b.t = -1;
      b.next = rand(c.interval);
      this._setLid(0);
      return;
    }
    let t = b.t % (one + c.doubleGap);
    let amount = 0;
    if (t < c.close) amount = ease(t / c.close);
    else if ((t -= c.close) < c.hold) amount = 1;
    else if ((t -= c.hold) < c.open) amount = 1 - ease(t / c.open);
    this._setLid(amount);
  }

  _setLid(amount) {
    this.uLid.value = amount;
    const show = amount > 0.001;
    if (this.lids[0].visible !== show) this.lids.forEach((l) => (l.visible = show));
  }

  _updateWave(dt) {
    const w = this.wave, c = this.cfg.wave;
    if (w.t < 0) {
      w.next -= dt;
      if (w.next <= 0 && this.hinge && this.waveEnabled) {
        if (this.director && !this.director.request()) {
          w.next = 0.4 + Math.random() * 1.2; // someone else is waving: try again shortly
        } else {
          w.t = 0;
        }
      }
      this.waveAngle = 0;
      return;
    }
    w.t += dt;
    if (w.t >= c.duration) {
      w.t = -1;
      w.next = rand(c.interval);
      this.waveAngle = 0;
      this.director?.release();
      return;
    }
    // Envelope eases in/out of the gesture; the swing rides on top of it.
    // Angle stays within [0, amplitude]: the hand only swings outwards.
    const env = Math.min(ease(Math.min(1, w.t / c.raise)), ease(Math.min(1, (c.duration - w.t) / c.settle)));
    const swing = Math.sin(((w.t - c.raise * 0.5) / (c.duration - c.raise * 0.5)) * c.waves * Math.PI * 2);
    const A = THREE.MathUtils.degToRad(c.amplitude);
    this.waveAngle = A * env * (0.5 + 0.5 * swing);
  }

  _updateBubble(camera, canvas) {
    const w = this.wave, c = this.cfg.wave, p = this.cfg.popup;
    let k = 0, grow = 1;
    if (w.t >= 0 && camera) {
      const t = w.t - p.delay;
      const out = c.duration - p.delay - p.fadeOut;
      if (t > 0) {
        if (t < p.fadeIn) { k = ease(t / p.fadeIn); grow = backOut(t / p.fadeIn); }
        else if (t < out) k = 1;
        else { k = 1 - ease(Math.min(1, (t - out) / p.fadeOut)); grow = 0.92 + 0.08 * k; }
      }
    }
    const el = this.bubble;
    if (k <= 0 || !this.mascot.visible) {
      if (el.style.opacity !== '0') el.style.opacity = '0';
      return;
    }
    // Canvas position relative to the bubble's containing element.
    const rect = canvas.getBoundingClientRect();
    const parent = el.parentElement.getBoundingClientRect();
    const ox = rect.left - parent.left, oy = rect.top - parent.top;
    const v = this._v;
    const toScreen = (x, y, z) => {
      v.set(x, y, z);
      this.mascot.localToWorld(v).project(camera);
      return [ox + (v.x * 0.5 + 0.5) * rect.width, oy + (0.5 - v.y * 0.5) * rect.height];
    };
    const [ax, ay] = toScreen(...p.anchor);
    const [, fy] = toScreen(0, 0, 0);
    const [, hy] = toScreen(0, 1.72, 0);
    const font = THREE.MathUtils.clamp(Math.abs(fy - hy) * 0.075, 11, 22);
    el.style.fontSize = `${font.toFixed(1)}px`;
    el.style.opacity = k.toFixed(3);
    el.style.transform = `translate(${ax.toFixed(1)}px, ${ay.toFixed(1)}px) translateY(-100%) scale(${(0.55 + 0.45 * grow).toFixed(3)})`;
  }

  dispose() {
    this.enabled = false;
    if (this.wave.t >= 0) this.director?.release();
    if (this.hinge) this.hinge.rotation.z = this.restAngle;
    this.lids.forEach((l) => l.removeFromParent());
    this.lidMaterial.dispose();
    this.bubble.remove();
  }
}

/** Upper eyelid: an eyeball-hugging shell clipped above a plane that sweeps down as uLid → 1. */
function patchLid(material, uLid) {
  material.side = THREE.DoubleSide;
  // Same depth offset as the pupil decal, so the closed lid always covers the pupil.
  Object.assign(material, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLid = uLid;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLidPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLidPos = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLidPos;\nuniform float uLid;')
      .replace(
        '#include <clipping_planes_fragment>',
        // Edge goes from above the eye (open) to well under its centre, hidden inside
        // the lower-lid cup (closed), so no sliver of eye white is left.
        'if (vLidPos.y < mix(1.08, -0.42, uLid)) discard;\n#include <clipping_planes_fragment>',
      );
  };
  material.customProgramCacheKey = () => 'scoopa-lid';
  return material;
}
