// The advent garden: a straw mobile that hangs in the blue hour, turns when
// swiped, sways piece by piece, and has an elf living in it. The first time it
// is drawn it comes down on its thread; the page's scrolling is wind for it.
//
// Loaded only once the page asks for it (the page itself works without it).

import * as THREE from '../vendor/three.module.min.js';
import { loadModel } from './models.js';

const MODELS = '/blog/assets/advento-kalendorius/models/';

const HANG = 1.26; // where the garden's thread is tied, metres above its middle
const GROUND = -1.06; // the snow under it
const FOV = 26;
const PITCH = 0.115; // the camera looks down a little, so the shadow lies on the snow
const WHOLE = { cx: 0, cy: -0.19, w: 1.02, h: 1.92 }; // what a stage has to show
const SLOW = 0.3; // gravity's share: ornaments swing dreamily, not nervously
const DRIFT = 0.13; // rad/s the garden turns by itself
// The page's scrolling is a breath of wind (gust): how much it turns the garden, how hard it pushes the pieces
const GUST_TURN = 0.9;
const GUST_PUSH = 1.4;
// Arriving: it is let down on its thread (a spring, swings a second, how soon it calms) and swings itself to rest
const DROP = { f: 0.55, z: 0.72 };
const ARRIVE_SWING = { a: 0.075, f: 0.45, calm: 0.5 };

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const wrap = (a) => a - TAU * Math.round(a / TAU);
const ease = (t) => t * t * (3 - 2 * t);
const backOut = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;

// ---------------------------------------------------------------------------
// Surfaces
// ---------------------------------------------------------------------------

// kit.MATS: straw 0, thread 1, felt 2, wood 3, metal 4, paper 5, knit 6,
// ginger 7, gloss 8, icing 9
const SURFACE = `
  float advMat = floor(vMat + 0.5);
  if (advMat < 0.5) { roughnessFactor = 0.36; }
  else if (advMat < 1.5) { roughnessFactor = 0.88; }
  else if (advMat < 2.5) { roughnessFactor = 1.0; }
  else if (advMat < 3.5) { roughnessFactor = 0.6; }
  else if (advMat < 4.5) { roughnessFactor = 0.26; metalnessFactor = 1.0; }
  else if (advMat < 5.5) { roughnessFactor = 0.78; }
  else if (advMat < 6.5) { roughnessFactor = 0.96; }
  else if (advMat < 7.5) { roughnessFactor = 0.84; }
  else if (advMat < 8.5) { roughnessFactor = 0.06; }
  else { roughnessFactor = 0.42; }
`;

// Felt and wool catch the sky along their edges; straw glows a little by itself
const FUZZ = `
  {
    float advRim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.4);
    if ((advMat > 1.5 && advMat < 2.5) || (advMat > 5.5 && advMat < 6.5)) {
      outgoingLight += diffuseColor.rgb * advRim * vec3(0.62, 0.72, 0.95) * 0.85;
    } else if (advMat < 0.5) {
      outgoingLight += diffuseColor.rgb * (0.05 + advRim * 0.22);
    }
  }
`;

const BEND = `
  attribute float aBend;
  uniform vec2 uBend;
  vec3 advBend(vec3 p, float w) {
    float a = uBend.x * w;
    float c = cos(a), s = sin(a);
    p = vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
    a = uBend.y * w;
    c = cos(a); s = sin(a);
    return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z);
  }
`;

// The thread does not end anywhere: over the stage it thins out into the dark
const FADE = { value: new THREE.Vector2(10, 11) };

function makeMaterial(bend) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    if (bend) shader.uniforms.uBend = bend;
    shader.uniforms.uFade = FADE;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float aMat;\nvarying float vMat;\nvarying float vHigh;\n${bend ? BEND : ''}`)
      .replace('#include <begin_vertex>', `${bend ? 'vec3 transformed = advBend(position, aBend);' : '#include <begin_vertex>'}
        vMat = aMat;
        vHigh = (modelMatrix * vec4(transformed, 1.0)).y;`);
    if (bend) {
      shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = advBend(normal, aBend);');
    }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vMat;\nvarying float vHigh;\nuniform vec2 uFade;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (vHigh > uFade.x) {
          float advGone = (vHigh - uFade.x) / (uFade.y - uFade.x);
          if (advGone > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;
        }`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${SURFACE}`)
      .replace('#include <opaque_fragment>', `${FUZZ}\n#include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => (bend ? 'advento-bend' : 'advento');
  return material;
}

// What the shiny things reflect: a twilight sky over snow, a warm lamp, a cool window
function makeEnvironment(renderer) {
  const scene = new THREE.Scene();
  const dome = new THREE.SphereGeometry(6, 32, 16);
  const pos = dome.attributes.position;
  const colours = new Float32Array(pos.count * 3);
  const top = new THREE.Color(0x14295c);
  const mid = new THREE.Color(0x6f8fd0);
  const low = new THREE.Color(0xd9e6fb);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i) / 6;
    if (y > 0) c.copy(mid).lerp(top, Math.min(1, y * 1.6));
    else c.copy(mid).lerp(low, Math.min(1, -y * 2.2));
    colours.set([c.r, c.g, c.b], i * 3);
  }
  dome.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  scene.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const lamp = (colour, power, x, y, z, size) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide }));
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  lamp(0xffd39a, 9, -3, 2.4, 3.4, 2.6);
  lamp(0xa9c6ff, 5, 3.6, 1.2, -2.6, 2.2);
  lamp(0xffffff, 6, 0.6, 4.6, 1.2, 1.4);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(scene, 0.035).texture;
  pmrem.dispose();
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
  return texture;
}

// ---------------------------------------------------------------------------
// Snow and sparks
// ---------------------------------------------------------------------------

function makeSnow(count) {
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i += 1) seeds[i] = Math.random();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uScale: { value: 1000 },
      uCentre: { value: new THREE.Vector3() },
      uExtent: { value: new THREE.Vector3(1, 1, 1) },
      // the page's scrolling: how far the air has carried the flakes (metres) and how fast it blows now (−1 … 1)
      uShift: { value: 0 },
      uStreak: { value: 0 },
    },
    vertexShader: `
      attribute vec4 aSeed;
      uniform float uTime;
      uniform float uScale;
      uniform vec3 uCentre;
      uniform vec3 uExtent;
      uniform float uShift;
      uniform float uStreak;
      varying float vAlpha;
      varying float vStretch;
      void main() {
        float speed = mix(0.09, 0.24, aSeed.w);
        float near = 0.35 + 0.65 * aSeed.w;
        vec3 u = aSeed.xyz;
        u.y = fract(u.y - (uTime * speed + uShift * near) / (2.0 * uExtent.y));
        u.x = fract(u.x + sin(uTime * (0.22 + aSeed.w * 0.4) + aSeed.z * 31.0) * 0.014 + uTime * 0.003);
        vec3 p = uCentre + (u - 0.5) * 2.0 * uExtent;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float size = mix(0.007, 0.026, pow(aSeed.w, 4.0));
        vStretch = 1.0 + min(abs(uStreak), 1.0) * 2.2 * near;
        gl_PointSize = max(1.6, size * uScale / -mv.z) * vStretch;
        vAlpha = mix(0.45, 0.95, fract(aSeed.w * 7.3)) * smoothstep(0.0, 0.06, u.y) * (1.0 - smoothstep(0.92, 1.0, u.y)) / sqrt(vStretch);
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      varying float vStretch;
      void main() {
        vec2 q = (gl_PointCoord - 0.5) * 2.0;
        q.x *= vStretch;
        float d = length(q);
        gl_FragColor = vec4(0.94, 0.97, 1.0, (1.0 - smoothstep(0.2, 1.0, d)) * vAlpha);
      }
    `,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 2;
  return points;
}

function makeSparks(count) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('aLife', new THREE.BufferAttribute(new Float32Array(count), 1));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uScale: { value: 1000 } },
    vertexShader: `
      attribute float aLife;
      uniform float uScale;
      varying float vLife;
      void main() {
        vLife = aLife;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (0.006 + 0.022 * aLife) * uScale / -mv.z;
      }
    `,
    fragmentShader: `
      varying float vLife;
      void main() {
        vec2 q = abs(gl_PointCoord - 0.5) * 2.0;
        float star = max(0.0, 1.0 - (q.x + q.y)) + max(0.0, 1.0 - length(q) * 1.6) * 0.6;
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.5) * star * vLife, star * vLife);
      }
    `,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 3;
  points.visible = false;
  return { points, velocity: new Float32Array(count * 3), count, alive: 0 };
}

// ---------------------------------------------------------------------------
// The garden
// ---------------------------------------------------------------------------

export async function createGarden(host, { stage, reducedMotion = false, onElf = () => {}, onPiece = () => {} } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'adv-canvas';
  canvas.setAttribute('aria-hidden', 'true');

  const small = Math.min(window.innerWidth, window.innerHeight) < 700 || (navigator.hardwareConcurrency || 4) <= 4;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;

  const [gardenModel, elfModel] = await Promise.all([loadModel(`${MODELS}sodas.bin`), loadModel(`${MODELS}nykstukas.bin`)]);

  const scene = new THREE.Scene();
  scene.environment = makeEnvironment(renderer);
  scene.environmentIntensity = 0.8;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 30);

  scene.add(new THREE.HemisphereLight(0x9db9ff, 0xfff1dc, 0.55));
  const key = new THREE.DirectionalLight(0xffdcae, 2.5);
  key.position.set(-1.6, 1.5, 2.6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x86aaff, 1.5);
  rim.position.set(1.8, 0.7, -2.2);
  scene.add(rim);
  const overhead = new THREE.DirectionalLight(0xdfe9ff, 0.55);
  overhead.position.set(0.32, 3.4, 0.75);
  overhead.target.position.set(0, -0.3, 0);
  overhead.castShadow = true;
  overhead.shadow.mapSize.set(small ? 1024 : 1536, small ? 1024 : 1536);
  overhead.shadow.camera.left = -0.85;
  overhead.shadow.camera.right = 0.85;
  overhead.shadow.camera.top = 0.85;
  overhead.shadow.camera.bottom = -0.85;
  overhead.shadow.camera.near = 1;
  overhead.shadow.camera.far = 6;
  overhead.shadow.radius = 7;
  overhead.shadow.blurSamples = 12;
  overhead.shadow.bias = -0.0006;
  scene.add(overhead, overhead.target);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ color: 0x1f418a, opacity: 0.34 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = GROUND;
  ground.receiveShadow = true;
  scene.add(ground);

  // rig: tied at the top, sways as a whole; spin: turns about the thread
  const rig = new THREE.Group();
  rig.position.y = HANG;
  const spin = new THREE.Group();
  spin.position.y = -HANG;
  rig.add(spin);
  scene.add(rig);
  const material = makeMaterial(null);
  const ropeGeometry = new THREE.CylinderGeometry(0.0015, 0.0015, 3, 5);
  const ropePoints = ropeGeometry.attributes.position.count;
  const linen = new THREE.Color(0xd9c9a8).toArray();
  ropeGeometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ropePoints * 3).map((_, i) => linen[i % 3]), 3));
  ropeGeometry.setAttribute('aMat', new THREE.BufferAttribute(new Uint8Array(ropePoints).fill(1), 1));
  const rope = new THREE.Mesh(ropeGeometry, material);
  rope.position.y = 1.5;
  rig.add(rope);
  const hatBend = { value: new THREE.Vector2(0.15, 0.7) };
  const hatMaterial = makeMaterial(hatBend);

  // --- pieces -------------------------------------------------------------
  const pieces = new Map();
  for (const part of gardenModel.parts) {
    const node = new THREE.Group();
    const mesh = new THREE.Mesh(part.geometry, material);
    mesh.castShadow = true;
    node.add(mesh);
    const box = part.geometry.boundingBox;
    const length = Math.max(0.035, -(box.min.y + box.max.y) / 2);
    const piece = {
      day: part.day,
      kind: part.kind,
      parent: part.parent,
      pivot: new THREE.Vector3(...part.pivot),
      node,
      mesh,
      length,
      w0: Math.sqrt((9.81 * SLOW) / length),
      hangs: !['frame', 'swing', 'burst'].includes(part.kind),
      ax: 0, az: 0, ay: 0, vx: 0, vz: 0, vy: 0,
      seed: Math.random() * 100,
      grow: null,
    };
    mesh.userData.piece = piece;
    pieces.set(part.day, piece);
  }
  for (const piece of pieces.values()) {
    const parent = pieces.get(piece.parent);
    piece.node.position.copy(piece.pivot);
    if (parent) {
      piece.node.position.sub(parent.pivot);
      parent.node.add(piece.node);
    } else {
      spin.add(piece.node);
    }
  }
  const frame = pieces.get(0);
  const swing = pieces.get(1);
  const star = pieces.get(24);

  // --- the elf ------------------------------------------------------------
  const elf = new THREE.Group();
  const joints = {};
  for (const part of elfModel.parts) {
    const node = new THREE.Group();
    const mesh = new THREE.Mesh(part.geometry, part.bends ? hatMaterial : material);
    mesh.castShadow = true;
    mesh.userData.elf = true;
    node.add(mesh);
    joints[part.name] = { node, pivot: new THREE.Vector3(...part.pivot), parent: part.parent };
  }
  for (const joint of Object.values(joints)) {
    const parent = joints[joint.parent];
    joint.node.position.copy(joint.pivot);
    if (parent) {
      joint.node.position.sub(parent.pivot);
      parent.node.add(joint.node);
    } else {
      elf.add(joint.node);
    }
  }
  const J = Object.fromEntries(Object.entries(joints).map(([name, joint]) => [name, joint.node]));
  const hipsY = joints.kunas.pivot.y;
  // on the swing's seat, and before the swing exists on one of the frame's level straws
  const SEAT_SWING = { parent: swing.node, position: new THREE.Vector3(0, -0.151 - hipsY, -0.006), turn: 0 };
  const SEAT_STRAW = { parent: frame.node, position: new THREE.Vector3(0.147, 0.021 - hipsY, 0.147), turn: Math.PI / 4 };
  const elfState = { seat: null, hop: null, cheer: 0, wave: 0, look: 0, hatX: 0.15, hatZ: 0.7, hatVX: 0, hatVZ: 0, pump: 0.5 };

  function seatElf(seat) {
    elfState.seat = seat;
    seat.parent.add(elf);
    elf.position.copy(seat.position);
    elf.rotation.set(0, seat.turn, 0);
  }
  seatElf(SEAT_STRAW);

  const snow = makeSnow(reducedMotion ? 260 : small ? 420 : 900);
  scene.add(snow);
  const sparks = makeSparks(56);
  scene.add(sparks.points);

  // --- which pieces hang ----------------------------------------------------
  function show(days) {
    const set = new Set(days);
    for (const piece of pieces.values()) {
      piece.node.visible = piece.day === 0 || set.has(piece.day);
      if (piece.grow) piece.grow.resolve();
      piece.grow = null;
      piece.mesh.scale.setScalar(1);
      piece.mesh.position.set(0, 0, 0);
      piece.mesh.rotation.set(0, 0, 0);
    }
    elfState.hop = null;
    seatElf(swing.node.visible ? SEAT_SWING : SEAT_STRAW);
  }

  // --- view -------------------------------------------------------------------
  let stageEl = stage || host;
  let width = 1;
  let height = 1;
  let pixelRatio = 1;
  let scalePx = 300; // CSS pixels per metre at the garden
  const view = { ...WHOLE };
  const viewTarget = { ...WHOLE };
  const tmp = new THREE.Vector3();
  const tmp2 = new THREE.Vector3();

  function fit() {
    const box = canvas.getBoundingClientRect();
    const rect = stageEl.getBoundingClientRect();
    const left = rect.left - box.left;
    const top = rect.top - box.top;
    scalePx = Math.max(40, Math.min(rect.width / view.w, rect.height / view.h));
    const distance = height / scalePx / (2 * Math.tan(THREE.MathUtils.degToRad(FOV) / 2));
    camera.aspect = width / height;
    camera.near = Math.max(0.2, distance - 4);
    camera.far = distance + 9;
    camera.position.set(view.cx, view.cy + Math.sin(PITCH) * distance, Math.cos(PITCH) * distance);
    camera.lookAt(view.cx, view.cy, 0);
    const shiftX = width / 2 - (left + rect.width / 2);
    const shiftY = height / 2 - (top + rect.height / 2);
    camera.setViewOffset(width, height, shiftX, shiftY, width, height);
    camera.updateProjectionMatrix();
    const stageTop = view.cy + rect.height / 2 / scalePx;
    FADE.value.set(stageTop - 0.03, stageTop + 0.13);
    const u = snow.material.uniforms;
    u.uCentre.value.set(view.cx + shiftX / scalePx, view.cy - shiftY / scalePx, -0.2);
    u.uExtent.value.set(width / scalePx / 2 + 0.5, height / scalePx / 2 + 0.3, 1.5);
    u.uScale.value = scalePx * distance * pixelRatio;
    sparks.points.material.uniforms.uScale.value = u.uScale.value;
  }

  function resize() {
    const box = host.getBoundingClientRect();
    width = Math.max(1, Math.round(box.width));
    height = Math.max(1, Math.round(box.height));
    pixelRatio = Math.min(window.devicePixelRatio || 1, small ? 1.6 : 2);
    const budget = small ? 2.6e6 : 4.2e6;
    pixelRatio = Math.min(pixelRatio, Math.sqrt(budget / (width * height)));
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    fit();
  }

  // --- turning it -------------------------------------------------------------
  let yaw = 0.5;
  let yawVel = DRIFT;
  let yawAcc = 0;
  let drift = reducedMotion ? 0 : DRIFT;
  let focusYaw = null;
  // the page's scrolling, −1 … 1 (down is positive): what the reader blows now and what the air does with it
  let breezeWant = 0;
  let breeze = 0;
  let snowShift = 0;
  const soft = (b) => Math.tanh(b * 1.4) / 1.4; // a hard flick is a strong gust, never a storm

  // arriving: the first time it is drawn it is let down on its thread from above the stage and swings itself
  // to rest (t < 0: in place, as for a reader who asked for calm motion)
  const arrive = { t: reducedMotion ? -1 : 0, y: 0, v: 0, tx: 0, tz: 0, caught: false };
  const drag = { on: false, id: null, x: 0, y: 0, t: 0, moved: 0, start: 0 };
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function inStage(e) {
    const r = stageEl.getBoundingClientRect();
    return e.clientX >= r.left - 24 && e.clientX <= r.right + 24 && e.clientY >= r.top && e.clientY <= r.bottom;
  }

  function tap(e) {
    const box = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const meshes = [];
    spin.traverseVisible((o) => { if (o.isMesh && o !== rope) meshes.push(o); });
    const hit = raycaster.intersectObjects(meshes, false)[0];
    if (!hit) return;
    if (hit.object.userData.elf) {
      elfState.wave = 1.5;
      elfState.pump = 1;
      onElf();
      return;
    }
    const piece = hit.object.userData.piece;
    if (!piece) return;
    if (piece.hangs) {
      const a = Math.random() * TAU;
      piece.vx += Math.cos(a) * 3.2;
      piece.vz += Math.sin(a) * 3.2;
      piece.vy += (Math.random() - 0.5) * 5;
    } else if (piece === swing) {
      elfState.pump = 1;
    } else {
      yawVel += (ndc.x > 0 ? -1 : 1) * 0.9;
    }
    onPiece(piece.day);
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !inStage(e)) return;
    drag.on = true;
    drag.id = e.pointerId;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.t = performance.now();
    drag.start = drag.t;
    drag.moved = 0;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (error) {
      // a pointer that is already gone: the drag simply ends at the canvas edge
    }
    canvas.classList.add('is-grabbing');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag.on || e.pointerId !== drag.id) return;
    const now = performance.now();
    const dx = e.clientX - drag.x;
    drag.moved += Math.abs(dx) + Math.abs(e.clientY - drag.y);
    const turn = (dx / scalePx) * 3.1; // a swipe as wide as the garden turns it about half-way round
    yaw += turn;
    const dt = Math.max(1, now - drag.t) / 1000;
    yawVel = lerp(yawVel, clamp(turn / dt, -9, 9), 0.5);
    focusYaw = null;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.t = now;
  });
  const release = (e) => {
    if (!drag.on || e.pointerId !== drag.id) return;
    drag.on = false;
    canvas.classList.remove('is-grabbing');
    if (performance.now() - drag.t > 90) yawVel = 0;
    if (Math.abs(yawVel) > 0.05) drift = Math.sign(yawVel) * (reducedMotion ? 0 : DRIFT);
    if (e.type === 'pointerup' && drag.moved < 8 && performance.now() - drag.start < 450) tap(e);
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  function nudge(direction) {
    focusYaw = null;
    yawVel += direction * 2.4;
    drift = direction * (reducedMotion ? 0 : DRIFT);
  }

  // --- a new piece arrives ---------------------------------------------------
  function burst(at) {
    const pos = sparks.points.geometry.attributes.position;
    const life = sparks.points.geometry.attributes.aLife;
    for (let i = 0; i < sparks.count; i += 1) {
      pos.setXYZ(i, at.x, at.y, at.z);
      const a = Math.random() * TAU;
      const up = Math.random() * 2 - 0.6;
      const speed = 0.25 + Math.random() * 0.55;
      sparks.velocity.set([Math.cos(a) * speed, up * 0.5 + 0.2, Math.sin(a) * speed], i * 3);
      life.setX(i, 0.6 + Math.random() * 0.4);
    }
    pos.needsUpdate = true;
    life.needsUpdate = true;
    sparks.alive = 1.4;
    sparks.points.visible = true;
  }

  function grow(day) {
    const piece = pieces.get(day);
    if (!piece || piece.node.visible) return Promise.resolve();
    piece.node.visible = true;
    if (reducedMotion) {
      if (piece === swing) seatElf(SEAT_SWING);
      return Promise.resolve();
    }
    scene.updateMatrixWorld(true);
    J.galva.getWorldPosition(tmp);
    const from = piece.node.worldToLocal(tmp.clone());
    piece.mesh.scale.setScalar(0.001);
    return new Promise((resolve) => {
      piece.grow = { t: 0, from, resolve };
    });
  }

  function advanceGrowth(dt) {
    for (const piece of pieces.values()) {
      const g = piece.grow;
      if (!g) continue;
      g.t = Math.min(1, g.t + dt / 0.95);
      const k = ease(g.t);
      piece.mesh.position.copy(g.from).multiplyScalar(1 - k);
      piece.mesh.position.y += Math.sin(g.t * Math.PI) * 0.22;
      piece.mesh.scale.setScalar(Math.max(0.001, backOut(g.t)));
      piece.mesh.rotation.y = (1 - k) * -5.5;
      if (g.t >= 1) {
        piece.grow = null;
        piece.mesh.position.set(0, 0, 0);
        piece.mesh.rotation.set(0, 0, 0);
        piece.mesh.scale.setScalar(1);
        piece.vx += 2.6;
        piece.vz -= 1.8;
        piece.vy += 3;
        piece.node.getWorldPosition(tmp);
        tmp.y -= piece.hangs ? piece.length : 0;
        burst(tmp);
        elfState.cheer = 1.7;
        if (piece === swing) {
          // he moves in: a hop from the straw to his new seat
          swing.node.attach(elf);
          elfState.hop = { t: 0, from: elf.position.clone(), turn: elf.rotation.y };
          elfState.seat = SEAT_SWING;
        }
        g.resolve();
      }
    }
  }

  function focus(day) {
    const piece = day == null ? null : pieces.get(day);
    if (!piece) {
      focusYaw = null;
      Object.assign(viewTarget, WHOLE);
      return;
    }
    const around = Math.hypot(piece.pivot.x, piece.pivot.z);
    if (around > 0.05) focusYaw = 0.42 - Math.atan2(piece.pivot.x, piece.pivot.z);
    const y = piece.pivot.y - (piece.hangs ? piece.length : 0.05);
    viewTarget.cx = 0;
    viewTarget.cy = lerp(WHOLE.cy, y, 0.4);
    viewTarget.w = 1.0;
    viewTarget.h = 1.56;
  }

  // --- every frame -----------------------------------------------------------
  let time = 0;
  let prevYawVel = yawVel;

  function swayPieces(dt) {
    const wind = reducedMotion ? 0 : 0.11;
    // the scrolling's gust blows across the screen; each piece feels it in the turned garden's own directions
    const gust = soft(breeze) * GUST_PUSH;
    const gustX = gust * Math.cos(yaw);
    const gustZ = gust * Math.sin(yaw);
    for (const piece of pieces.values()) {
      if (!piece.hangs || !piece.node.visible) continue;
      const { x, z } = piece.pivot;
      const s = piece.seed;
      let pushX = (yawVel * yawVel * x - yawAcc * z) * SLOW;
      let pushZ = (yawVel * yawVel * z + yawAcc * x) * SLOW;
      pushX += wind * (Math.sin(time * 0.9 + s) + 0.6 * Math.sin(time * 2.3 + s * 3));
      pushZ += wind * (Math.cos(time * 0.7 + s * 2) + 0.6 * Math.sin(time * 1.9 + s * 5));
      const gusty = 0.75 + 0.25 * Math.sin(time * 2.1 + s * 4);
      pushX += gustX * gusty;
      pushZ += gustZ * gusty;
      const k = piece.w0 * piece.w0;
      const c = 0.16 * piece.w0;
      piece.vz += (-k * piece.az - c * piece.vz + pushX / piece.length) * dt;
      piece.vx += (-k * piece.ax - c * piece.vx - pushZ / piece.length) * dt;
      piece.vy += (-2.2 * piece.ay - 0.5 * piece.vy - yawAcc * 0.5 + wind * 1.6 * Math.sin(time * 0.5 + s) + gust * 1.6 * Math.sin(s * 7)) * dt;
      piece.ax = clamp(piece.ax + piece.vx * dt, -1.15, 1.15);
      piece.az = clamp(piece.az + piece.vz * dt, -1.15, 1.15);
      piece.ay = clamp(piece.ay + piece.vy * dt, -2.6, 2.6);
      piece.node.rotation.set(piece.ax, piece.ay, piece.az);
    }
    if (star.node.visible) star.node.rotation.y += dt * (0.5 + Math.abs(yawVel) * 0.4);
  }

  function poseElf(dt) {
    const st = elfState;
    const onSwing = st.seat === SEAT_SWING;
    const beat = time * 2.5;
    const swingNow = Math.sin(beat);
    st.pump = lerp(st.pump, reducedMotion ? 0 : 0.5, 1 - Math.exp(-dt * 0.35));
    swing.node.rotation.x = swingNow * 0.26 * st.pump;

    if (st.hop) {
      st.hop.t = Math.min(1, st.hop.t + dt / 0.85);
      const k = ease(st.hop.t);
      elf.position.lerpVectors(st.hop.from, SEAT_SWING.position, k);
      elf.position.y += Math.sin(st.hop.t * Math.PI) * 0.14;
      elf.rotation.set(0, lerp(st.hop.turn, SEAT_SWING.turn, k) + Math.sin(st.hop.t * Math.PI) * TAU * 0, 0);
      if (st.hop.t >= 1) st.hop = null;
    }

    st.cheer = Math.max(0, st.cheer - dt);
    st.wave = Math.max(0, st.wave - dt);
    const cheer = ease(clamp(Math.min(st.cheer, 1.7 - st.cheer) * 4, 0, 1));
    const wave = ease(clamp(Math.min(st.wave, 1.5 - st.wave) * 5, 0, 1));
    const air = st.hop ? Math.sin(st.hop.t * Math.PI) : 0;
    const go = onSwing ? st.pump : 0.25;
    const calm = reducedMotion ? 0 : 1;

    J.kunas.rotation.set((onSwing ? -0.06 + swingNow * 0.1 * go : -0.04) - cheer * 0.12, 0, Math.sin(time * 1.3) * 0.03 * calm);
    J.kunas.position.y = joints.kunas.pivot.y + cheer * Math.abs(Math.sin(time * 11)) * 0.008;

    // he keeps an eye on whoever is watching, as far as his neck allows
    scene.updateMatrixWorld();
    elf.getWorldDirection(tmp);
    camera.getWorldPosition(tmp2);
    const towards = wrap(Math.atan2(tmp2.x, tmp2.z) - Math.atan2(tmp.x, tmp.z));
    const want = Math.abs(towards) < 1.9 ? clamp(towards, -0.95, 0.95) : 0;
    st.look = lerp(st.look, want, 1 - Math.exp(-dt * 5));
    J.galva.rotation.set(-0.1 + Math.sin(time * 0.8) * 0.05 * calm - cheer * 0.2, st.look, Math.sin(time * 0.6 + 1) * 0.07 * calm + wave * 0.16);

    for (const [tag, side] of [['k', -1], ['d', 1]]) {
      const kick = Math.sin(beat + (side > 0 ? 0.5 : 0)) * go;
      J[`slaunis_${tag}`].rotation.set(-1.42 + air * 0.5 + kick * 0.06, 0, side * 0.1);
      J[`blauzda_${tag}`].rotation.set(1.22 + kick * 0.46 - air * 0.7, 0, 0);
      let out = onSwing && !st.hop ? 0.86 : 0.34;
      let fore = onSwing && !st.hop ? 0.1 : -0.28;
      let front = onSwing ? -0.12 : 0.16;
      let bend = 0;
      out = lerp(out, 2.55 + Math.sin(time * 13 + side) * 0.14, cheer);
      fore = lerp(fore, 0.2, cheer);
      if (side > 0) {
        out = lerp(out, 2.45 + Math.sin(time * 15) * 0.3, wave);
        bend = wave * 0.3;
      }
      out = lerp(out, 1.7, air * (1 - cheer));
      J[`zastas_${tag}`].rotation.set(front * (1 - cheer), 0, side * out);
      J[`dilbis_${tag}`].rotation.set(-bend, 0, side * fore);
    }

    // the hat's tip is always a little late
    const wantX = 0.12 - swing.node.rotation.x * 1.6 - Math.cos(beat) * 0.3 * go * (onSwing ? 1 : 0) + air * 0.6;
    const wantZ = 0.72 - clamp(yawVel, -4, 4) * 0.22 + Math.sin(time * 1.1) * 0.05 * calm - soft(breeze) * 0.3;
    st.hatVX += ((wantX - st.hatX) * 46 - st.hatVX * 3.4) * dt;
    st.hatVZ += ((wantZ - st.hatZ) * 46 - st.hatVZ * 3.4) * dt;
    st.hatX += st.hatVX * dt;
    st.hatZ += st.hatVZ * dt;
    hatBend.value.set(clamp(st.hatX, -1.4, 1.4), clamp(st.hatZ, -1.6, 1.6));
  }

  function advanceSparks(dt) {
    if (sparks.alive <= 0) return;
    sparks.alive -= dt;
    const pos = sparks.points.geometry.attributes.position;
    const life = sparks.points.geometry.attributes.aLife;
    for (let i = 0; i < sparks.count; i += 1) {
      const v = sparks.velocity;
      v[i * 3 + 1] -= 0.55 * dt;
      pos.setXYZ(i, pos.getX(i) + v[i * 3] * dt, pos.getY(i) + v[i * 3 + 1] * dt, pos.getZ(i) + v[i * 3 + 2] * dt);
      life.setX(i, Math.max(0, life.getX(i) - dt * 0.75));
    }
    pos.needsUpdate = true;
    life.needsUpdate = true;
    if (sparks.alive <= 0) sparks.points.visible = false;
  }

  function advanceArrival(dt) {
    if (arrive.t < 0) return;
    if (arrive.t === 0) {
      // start with its lowest piece just above the stage, where the thread fades into the dark
      scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(spin);
      arrive.y = Math.max(1.6, FADE.value.y - box.min.y + 0.05);
      yawVel = 0.55;
    }
    arrive.t += dt;
    const w = TAU * DROP.f;
    arrive.v += (-w * w * arrive.y - 2 * DROP.z * w * arrive.v) * dt;
    arrive.y += arrive.v * dt;
    if (!arrive.caught && arrive.v > 0) {
      // the thread has caught it at its lowest point: whatever hangs from it swings
      arrive.caught = true;
      for (const piece of pieces.values()) {
        if (!piece.hangs || !piece.node.visible) continue;
        piece.vx += (Math.random() - 0.5) * 1.6;
        piece.vz += (Math.random() - 0.5) * 1.6;
        piece.vy += (Math.random() - 0.5) * 2.4;
      }
      elfState.pump = Math.max(elfState.pump, 0.9);
    }
    const a = ARRIVE_SWING.a * Math.exp(-ARRIVE_SWING.calm * arrive.t);
    const phase = TAU * ARRIVE_SWING.f * arrive.t;
    arrive.tz = a * Math.sin(phase + 0.5);
    arrive.tx = a * 0.55 * Math.sin(phase - 1.1);
    if (arrive.t > 2.5 && a < 0.0008 && Math.abs(arrive.y) < 0.0005 && Math.abs(arrive.v) < 0.002) settleArrival();
    rig.position.y = HANG + arrive.y;
  }

  function settleArrival() {
    arrive.t = -1;
    arrive.y = 0;
    arrive.v = 0;
    arrive.tx = 0;
    arrive.tz = 0;
    rig.position.y = HANG;
  }

  function step(dt) {
    time += dt;
    breeze = lerp(breeze, breezeWant, 1 - Math.exp(-dt * 5));
    breezeWant *= Math.exp(-dt * 3); // nobody blowing: the air calms down by itself
    if (!drag.on) {
      if (focusYaw != null) {
        const off = wrap(focusYaw - yaw);
        yawVel = lerp(yawVel, clamp(off * 3.2, -3.5, 3.5), 1 - Math.exp(-dt * 8));
      } else {
        yawVel = lerp(yawVel, drift, 1 - Math.exp(-dt * 0.9));
        yawVel += soft(breeze) * GUST_TURN * dt;
      }
      yaw += yawVel * dt;
    }
    yawAcc = lerp(yawAcc, clamp((yawVel - prevYawVel) / dt, -40, 40), 0.35);
    prevYawVel = yawVel;
    spin.rotation.y = yaw;
    if (!reducedMotion) {
      advanceArrival(dt);
      rig.rotation.x = Math.sin(time * 0.53) * 0.012 + arrive.tx;
      rig.rotation.z = Math.sin(time * 0.41 + 2) * 0.014 + arrive.tz;
    }

    let refit = false;
    for (const key of ['cx', 'cy', 'w', 'h']) {
      if (Math.abs(view[key] - viewTarget[key]) > 0.0005) {
        view[key] = lerp(view[key], viewTarget[key], 1 - Math.exp(-dt * 3.2));
        refit = true;
      }
    }
    if (refit) fit();

    swayPieces(dt);
    poseElf(dt);
    advanceGrowth(dt);
    advanceSparks(dt);
    if (!reducedMotion) {
      // a scroll down carries the flakes down past the garden a little faster, and streaks them
      const u = snow.material.uniforms;
      snowShift += breeze * dt * 1.1;
      u.uTime.value = time;
      u.uShift.value = snowShift;
      u.uStreak.value = breeze;
    }
  }

  let frameId = 0;
  let last = 0;
  let wanted = true;
  let seen = true;
  let resting = false;

  function render(now) {
    frameId = requestAnimationFrame(render);
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    last = now;
    step(dt * 0.5);
    step(dt * 0.5);
    renderer.render(scene, camera);
  }

  function schedule() {
    const run = wanted && seen && !resting && !document.hidden;
    if (run && !frameId) {
      last = performance.now();
      frameId = requestAnimationFrame(render);
    } else if (!run && frameId) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
  }

  let watcher = null;
  function watch(el) {
    if (watcher) watcher.disconnect();
    if (!('IntersectionObserver' in window)) return;
    watcher = new IntersectionObserver((entries) => {
      seen = entries[entries.length - 1].isIntersecting;
      schedule();
    }, { rootMargin: '80px' });
    watcher.observe(el);
  }

  const sizer = new ResizeObserver(resize);

  function move(newHost, newStage) {
    // carried somewhere else while still coming down (into a door's sheet, say): there it simply hangs
    if (arrive.t > 0) {
      arrive.y = 0;
      arrive.v = 0;
      arrive.caught = true;
      rig.position.y = HANG;
    }
    sizer.disconnect();
    host = newHost;
    stageEl = newStage || newHost;
    host.appendChild(canvas);
    sizer.observe(host);
    if (stageEl !== host) sizer.observe(stageEl);
    watch(host);
    seen = true;
    resize();
    schedule();
  }

  document.addEventListener('visibilitychange', schedule);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    wanted = false;
    schedule();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    wanted = true;
    schedule();
  });

  move(host, stageEl);
  // one frame before anyone sees it, so the first picture is already whole
  step(0.016);
  renderer.render(scene, camera);

  return {
    canvas,
    show,
    grow,
    focus,
    move,
    nudge,
    // a game is open in front of the garden: nobody sees it, so it is not drawn
    rest(on) {
      resting = !!on;
      schedule();
    },
    cheer() { elfState.cheer = 1.7; },
    wave() { elfState.wave = 1.5; },
    // the page is being scrolled: a breath of wind, strength −1 … 1 (scrolling down is positive), told on
    // every frame the page moves (js/motion.js); it turns the garden a little and swings what hangs
    gust(strength = 0) {
      if (reducedMotion || !Number.isFinite(strength)) return;
      breezeWant = clamp(strength, -1, 1);
    },
    has(day) { return pieces.has(day) && pieces.get(day).node.visible; },
    // for checks in the console and in tests
    debug: { pieces, elf, joints: J, camera, scene, renderer, get yaw() { return yaw; }, set yaw(v) { yaw = v; }, step, render: () => renderer.render(scene, camera) },
  };
}
