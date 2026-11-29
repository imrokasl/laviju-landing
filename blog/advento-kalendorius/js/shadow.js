// Advento kalendorius: the shadow of a straw garden on the wall of "Kas tas sodas?".
//
// The copy says that the slightest breath of air turns a sodas and its shadows walk across the walls, so
// here they do. A sodas hangs somewhere in front of the wall and a candle on the table below throws its
// shadow up onto it: a big octahedron of straws (two square pyramids base to base) with a small one inside,
// smaller ones hanging at its four side corners and one below. Each point is projected from the candle
// onto the wall, so the parts nearer the light throw bigger, softer shadows. The shadow turns as the reader
// scrolls past the section (the section's --p, worked out the same way js/motion.js does), a little more
// with the speed of the scrolling, leans like a pendulum when the page is flicked, and keeps drifting very
// slowly on its own. It is drawn small on a canvas under the words and let the browser soften it.
// Readers who asked for calm motion get it standing still; without this script the wall is simply a wall.

const section = document.querySelector('.adv-about');

const TURN = 2.6; // radians the sodas turns while the section crosses the screen
const DRIFT = 0.06; // radians a second it turns on its own
const RES = 0.36; // canvas pixels to a CSS pixel: a shadow needs no sharpness, the browser softens it
const LIGHT = [0.55, 0.95, -6]; // the candle: a little to the side and below, in front of the sodas
const WALL = 1.2; // the wall, behind the sodas
const PIVOT = -3.4; // where the sodas's thread is tied to the ceiling
const INK = [92, 56, 14];

const BIG = { a: 0.62, h: 1 };
const INNER = { a: 0.3, h: 0.46 };
const SIDE = { a: 0.19, h: 0.33, drop: 0.1 };
const LOW = { a: 0.25, h: 0.42, drop: 0.09 };
const EDGES = [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [3, 4], [4, 5], [5, 2]];
const PHASES = [0.4, 1.9, 3.1, 4.6, 2.5];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// an octahedron: top, bottom and the four corners of its square, turned by yaw
function octa(c, a, h, yaw) {
  const v = [[c[0], c[1] - h, c[2]], [c[0], c[1] + h, c[2]]];
  for (let k = 0; k < 4; k++) {
    const ang = yaw + (k * Math.PI) / 2;
    v.push([c[0] + a * Math.cos(ang), c[1], c[2] + a * Math.sin(ang)]);
  }
  return v;
}

// the whole sodas for a turn of the big one and of the small ones: straws, threads and beads
function build(turn, own) {
  const straws = [];
  const threads = [];
  const beads = [];
  const addOcta = (v) => {
    for (const [i, j] of EDGES) straws.push([v[i], v[j]]);
  };
  const big = octa([0, 0, 0], BIG.a, BIG.h, turn);
  addOcta(big);
  const inner = octa([0, 0, 0], INNER.a, INNER.h, turn + Math.PI / 4);
  addOcta(inner);
  threads.push([big[0], inner[0]], [inner[1], big[1]], [big[0], [0, PIVOT, 0]]);
  beads.push(big[1], ...big.slice(2));
  const hang = (corner, part, spin) => {
    const c = [corner[0], corner[1] + part.drop + part.h, corner[2]];
    const v = octa(c, part.a, part.h, spin);
    addOcta(v);
    threads.push([corner, v[0]]);
    // a little tassel under it
    threads.push([v[1], [v[1][0], v[1][1] + 0.12, v[1][2]]]);
    beads.push(v[0], [v[1][0], v[1][1] + 0.13, v[1][2]]);
  };
  for (let k = 0; k < 4; k++) hang(big[2 + k], SIDE, own[k]);
  hang(big[1], LOW, own[4]);
  return { straws, threads, beads };
}

if (section) start();

function start() {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.className = 'adv-about__shadow';
  canvas.setAttribute('aria-hidden', 'true');
  section.prepend(canvas);

  const motion = window.adventMotion;
  const calm = motion ? motion.calm : window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let w = 0;
  let h = 0;
  let k = 1; // CSS pixels to a unit of the sodas on the wall
  let cx = 0;
  let cy = 0;
  let ink = '';
  let drift = 0;
  let spin = 0;
  let lean = 0;
  let leanV = 0;
  let frameId = 0;
  let last = 0;
  let visible = false;
  let odd = false;

  const rest = project([0, 0, 0]);

  function project(p) {
    const t = (WALL - LIGHT[2]) / (p[2] - LIGHT[2]);
    return [LIGHT[0] + t * (p[0] - LIGHT[0]), LIGHT[1] + t * (p[1] - LIGHT[1]), t];
  }

  function size() {
    w = section.clientWidth;
    h = section.clientHeight;
    if (!w || !h) return;
    canvas.width = Math.max(1, Math.round(w * RES));
    canvas.height = Math.max(1, Math.round(h * RES));
    const wide = w >= 1024;
    k = wide ? Math.min(w * 0.19, h * 0.31) : Math.min(w * 0.4, h * 0.2, 260);
    cx = w * (wide ? 0.5 : 0.52);
    cy = wide ? h * 0.44 : Math.max(k * 1.6, h * 0.3);
    // the light fades towards the edges of the shadow
    const grad = ctx.createRadialGradient(cx * RES, cy * RES, 0, cx * RES, cy * RES, k * 2.6 * RES);
    grad.addColorStop(0, `rgba(${INK}, 1)`);
    grad.addColorStop(1, `rgba(${INK}, 0.45)`);
    ink = grad;
  }

  function progress() {
    const box = section.getBoundingClientRect();
    const vh = window.innerHeight;
    return clamp((vh - box.top) / (vh + box.height), 0, 1);
  }

  function draw(p) {
    if (!w || !h) return;
    const turn = 0.35 + p * TURN + drift + spin;
    const own = PHASES.map((ph, i) => ph + turn * (0.55 + i * 0.07) + drift * 1.7);
    const { straws, threads, beads } = build(turn, own);
    const cos = Math.cos(lean);
    const sin = Math.sin(lean);
    // the lean: turned about the point where the thread is tied, then cast onto the wall
    const cast = (q) => {
      const y = q[1] - PIVOT;
      const s = project([q[0] * cos - y * sin, PIVOT + q[0] * sin + y * cos, q[2]]);
      return [(cx + (s[0] - rest[0]) * k) * RES, (cy + (s[1] - rest[1]) * k) * RES, s[2] / rest[2]];
    };
    const u = (k / 260) * RES;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;

    const lines = [
      ...straws.map(([a, b]) => [cast(a), cast(b), 1]),
      ...threads.map(([a, b]) => [cast(a), cast(b), 0]),
    ];
    // a soft penumbra first, then the shadow itself: nearer the candle, wider and fainter
    for (const pass of [0, 1]) {
      ctx.globalAlpha = pass ? 1 : 0.3;
      for (const [a, b, straw] of lines) {
        const f = (a[2] + b[2]) / 2;
        const width = straw ? (pass ? 2.6 : 9) : (pass ? 1 : 3.6);
        ctx.lineWidth = Math.max(0.5, width * u * f);
        if (pass) ctx.globalAlpha = clamp(1.5 - 0.55 * f, 0.55, 1);
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    for (const q of beads) {
      const s = cast(q);
      ctx.beginPath();
      ctx.arc(s[0], s[1], Math.max(0.6, 3.8 * u * s[2]), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function frame(now) {
    frameId = 0;
    if (!visible) return;
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    last = now;
    const v = motion ? motion.velocity : 0;
    drift += dt * DRIFT;
    spin += v * dt * 2.4;
    // a pendulum: the scrolling pushes it aside, and it swings back
    const omega = 2 * Math.PI * 0.42;
    leanV += (-omega * omega * (lean + v * 0.16) - 2 * 0.12 * omega * leanV) * dt;
    lean = clamp(lean + leanV * dt, -0.3, 0.3);
    // when nothing but the slow drift moves, every other frame is enough
    odd = !odd;
    const busy = Math.abs(v) > 0.002 || Math.abs(leanV) > 0.004;
    if (busy || odd) draw(progress());
    frameId = window.requestAnimationFrame(frame);
  }

  function run() {
    if (calm || frameId || !visible) return;
    last = performance.now();
    frameId = window.requestAnimationFrame(frame);
  }

  size();
  draw(calm ? 0.5 : progress());
  window.requestAnimationFrame(() => canvas.classList.add('is-on'));

  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      size();
      draw(calm ? 0.5 : progress());
    }).observe(section);
  }

  if (calm) return;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      run();
    }, { rootMargin: '10% 0px' }).observe(section);
  } else {
    visible = true;
    run();
  }
}
