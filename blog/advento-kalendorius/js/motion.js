// Advento kalendorius: the page moves with the reader's scrolling.
// The markup says what moves and the stylesheets say how; this file only measures and hands over numbers:
//
//   [data-scrub]  gets --p    0 → 1 while the element crosses the screen
//                             (its top at the bottom edge → its bottom at the top edge)
//                 and --pin   0 → 1 while it comes in
//                             (its top at the bottom edge → its top 60% of a screen higher)
//                 and --up    0 → 1 while it goes away at the top
//                             (its top at the top edge → its top one screen higher). For the hero, at the
//                             very top of the page, that is the scrolling itself: 0 before the reader
//                             scrolls, so what it moves stands where it was drawn, and
//                             calc(var(--up, 0) * 100vh) is how far the page has gone, up to a screen.
//   [data-sway]   gets --sway −1 … 1: a pendulum that scrolling pushes back and that swings itself out
//                             afterwards. data-sway="2" is a heavier, slower pendulum and "3" a lighter,
//                             quicker one, so neighbours do not swing as one.
//
// Only elements on (or near) the screen are measured, and the loop stops when nothing moves any more.
// Without this script, or when the reader asked for calm motion, the variables are never set: every rule
// that uses them must name its resting value, var(--p, 0.5), var(--pin, 1), var(--up, 0), var(--sway, 0).
//
// Three things belong to the whole page (none of them in calm motion):
//   snow   one light canvas over the page, made here (.adv-snow in motion.css): sparse soft flakes at several
//          depths fall through every section and drift sideways, white over the night (NIGHT below) and a
//          soft blue-grey over the snow-white. The scrolling carries near flakes further than far ones and a
//          quick scroll is a gust. It fades in below the hero (the hero has its own snow), rests while the
//          tab is hidden or a dialog is open, and draws fewer flakes with fewer pixels on phones. It does not
//          snow in a room: over a [data-indoors] section the flakes fade out.
//   wind   the scrolling is a breath of wind for the 3D garden: window.adventGarden.gust(velocity) on every
//          frame the page moves, once js/main.js has hung the garden up (with &besodo it never does)
//   straw  .read-progress gets the class is-straw and --read 0 → 1 (how far the page has been read):
//          motion.css draws the blog's reading bar as a golden straw with a red bead at its tip from it
//
// Other scripts of the page reach it through window.adventMotion:
//   calm            the reader asked for calm motion: nothing here runs
//   velocity        how fast the page scrolls right now, −1 … 1 (1 is a fast flick down), smoothed
//   on(fn)          fn({ y, velocity, dt, now }) on every frame the page moves; returns a function that stops it
//   watch(el)       start measuring an element that was added to the page later
//   kick(strength)  push the pendulums by hand (a little swing when something is hung up)

const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const TAU = Math.PI * 2;

const FLICK = 2600; // pixels a second that count as a fast flick
// f: swings a second; z: how soon it calms down (0 never, 1 at once)
const pendulums = {
  1: { f: 1.2, z: 0.2, x: 0, v: 0 },
  2: { f: 0.8, z: 0.16, x: 0, v: 0 },
  3: { f: 1.7, z: 0.24, x: 0, v: 0 },
};

const records = new Map();
const listeners = new Set();
let frameId = 0;
let last = 0;
let y = window.scrollY;
let velocity = 0;

// the reading bar: how tall the page is, measured when it changes (not on every frame)
const progress = document.querySelector('.read-progress');
let pageHeight = document.documentElement.scrollHeight;
let read = -1;

function request() {
  if (frameId || calm) return;
  last = performance.now() - 16;
  frameId = window.requestAnimationFrame(frame);
}

const watcher = 'IntersectionObserver' in window
  ? new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const record = records.get(entry.target);
      if (record) record.live = entry.isIntersecting;
    }
    request();
  }, { rootMargin: '12% 0px' })
  : null;

function watch(el) {
  if (calm || records.has(el)) return;
  const scrub = el.hasAttribute('data-scrub');
  const sway = el.hasAttribute('data-sway') ? (pendulums[el.dataset.sway] ? el.dataset.sway : '1') : null;
  if (!scrub && !sway) return;
  records.set(el, { el, scrub, sway, live: !watcher, p: -1, pin: -1, up: -1, s: 2 });
  if (watcher) watcher.observe(el);
  request();
}

function frame(now) {
  frameId = 0;
  const dt = clamp((now - last) / 1000, 0.001, 0.05);
  last = now;

  const yNow = window.scrollY;
  const raw = clamp((yNow - y) / dt / FLICK, -1, 1);
  y = yNow;
  velocity += (raw - velocity) * (1 - Math.exp(-dt * 10));
  if (Math.abs(velocity) < 0.0005) velocity = 0;
  let moving = raw !== 0 || velocity !== 0;

  // a hung thing lags behind the scrolling and, once the page stops, swings itself out
  for (const s of Object.values(pendulums)) {
    const w = 2 * Math.PI * s.f;
    s.v += (-w * w * (s.x + velocity) - 2 * s.z * w * s.v) * dt;
    s.x = clamp(s.x + s.v * dt, -1.4, 1.4);
    if (Math.abs(s.x) > 0.002 || Math.abs(s.v) > 0.012) moving = true;
    else if (velocity === 0) { s.x = 0; s.v = 0; }
  }

  // measure everything first, write afterwards: the page is laid out once a frame
  const vh = window.innerHeight;
  const writes = [];
  for (const record of records.values()) {
    if (!record.live) continue;
    if (record.scrub) {
      const box = record.el.getBoundingClientRect();
      const p = clamp((vh - box.top) / (vh + box.height), 0, 1);
      const pin = clamp((vh - box.top) / (vh * 0.6), 0, 1);
      const up = clamp(-box.top / vh, 0, 1);
      if (Math.abs(p - record.p) > 0.0008 || Math.abs(pin - record.pin) > 0.0008 || Math.abs(up - record.up) > 0.0008) {
        record.p = p;
        record.pin = pin;
        record.up = up;
        writes.push([record.el, '--p', p.toFixed(4)], [record.el, '--pin', pin.toFixed(4)], [record.el, '--up', up.toFixed(4)]);
      }
    }
    if (record.sway) {
      const s = clamp(pendulums[record.sway].x, -1, 1);
      if (Math.abs(s - record.s) > 0.0015 || (s === 0 && record.s !== 0)) {
        record.s = s;
        writes.push([record.el, '--sway', s.toFixed(3)]);
      }
    }
  }
  if (progress) {
    const r = clamp(yNow / Math.max(1, pageHeight - vh), 0, 1);
    if (Math.abs(r - read) > 0.0003) {
      read = r;
      writes.push([progress, '--read', r.toFixed(4)]);
    }
  }
  for (const [el, name, value] of writes) el.style.setProperty(name, value);

  for (const fn of listeners) fn({ y, velocity, dt, now });
  if (moving) request();
}

// ---------------------------------------------------------------------------
// Snow over the whole page
// ---------------------------------------------------------------------------

// The night parts of the page under the snow (anything else is snow-white or butter): the shelf of games, the
// blue box at the end and the footer. [data-night] marks one more, should a section grow a night of its own.
const NIGHT = '.adv-shelf__panel, .cta__inner, .footer, [data-night]';
// It does not snow in a room: over a [data-indoors] section the flakes fade out a little way past its edges.
const INDOORS = '[data-indoors]';

function hexToRgb(value, fallback) {
  const hex = String(value || '').trim().replace('#', '');
  return /^[0-9a-f]{6}$/i.test(hex) ? [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) : fallback;
}

function letItSnow() {
  const hero = document.querySelector('.adv-hero');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.className = 'adv-snow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);

  const phone = Math.min(window.innerWidth, window.innerHeight) < 700;
  const ratio = Math.min(window.devicePixelRatio || 1, phone ? 1.25 : 1.5);
  const dialogs = Array.from(document.querySelectorAll('dialog'));

  // one soft flake drawn once per colour, from the page's own tokens: the light on the night, the dusk on snow
  const tokens = window.getComputedStyle(document.body);
  function flakeOf([r, g, b]) {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const s = c.getContext('2d');
    const glow = s.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, `rgba(${r}, ${g}, ${b}, 1)`);
    glow.addColorStop(0.4, `rgba(${r}, ${g}, ${b}, 0.72)`);
    glow.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    s.fillStyle = glow;
    s.fillRect(0, 0, 32, 32);
    return c;
  }
  const onNight = flakeOf(hexToRgb(tokens.getPropertyValue('--adv-on-night'), [244, 247, 252]));
  const onSnow = flakeOf(hexToRgb(tokens.getPropertyValue('--adv-dusk'), [124, 154, 214]));

  let width = 1;
  let height = 1;
  const flakes = [];
  let zones = []; // the night parts, in page pixels
  let rooms = []; // the parts under a roof, top and bottom in page pixels
  let heroEnd = 0; // where the hero and its own snow end, in page pixels
  let lastY = window.scrollY;
  let time = 0;
  let last = 0;
  let id = 0;
  let measuredAt = 0;

  function makeFlake() {
    const z = Math.random() ** 1.5; // depth: more far flakes than near ones
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      z,
      r: 0.9 + z * 2.3, // px
      fall: 12 + z * 40 + Math.random() * 8, // px a second
      sway: (5 + z * 14) * (0.6 + Math.random() * 0.8), // px either side
      w: TAU * (0.1 + Math.random() * 0.2), // how quickly it rocks
      phase: Math.random() * TAU,
      lean: Math.random() * 1.4 - 0.4, // which way a gust takes it: most one way, a few the other
      vx: 0, // what a gust gave it, px a second
      vy: 0,
    };
  }

  function measure() {
    const top = window.scrollY;
    zones = Array.from(document.querySelectorAll(NIGHT), (el) => {
      const box = el.getBoundingClientRect();
      return { l: box.left, r: box.right, t: box.top + top, b: box.bottom + top };
    }).filter((zone) => zone.b > zone.t);
    rooms = Array.from(document.querySelectorAll(INDOORS), (el) => {
      const box = el.getBoundingClientRect();
      return { t: box.top + top, b: box.bottom + top };
    });
    heroEnd = hero ? hero.getBoundingClientRect().bottom + top : 0;
  }

  function size() {
    width = Math.max(1, canvas.clientWidth || window.innerWidth);
    height = Math.max(1, canvas.clientHeight || window.innerHeight);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const count = Math.round(clamp((width * height) / (phone ? 30000 : 26000), 14, 54));
    while (flakes.length < count) flakes.push(makeFlake());
    flakes.length = count;
    measure();
  }

  // nothing to draw while the tab is hidden, a dialog is open or the hero still fills the screen
  const running = () => !document.hidden && !dialogs.some((d) => d.open) && heroEnd - window.scrollY < height;

  function draw(now) {
    id = 0;
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    last = now;
    time += dt;
    const top = window.scrollY;
    const dy = clamp(top - lastY, -height, height);
    lastY = top;
    if (now - measuredAt > 2000) {
      measure();
      measuredAt = now;
    }

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const start = heroEnd - top; // the page's snow begins where the hero ends, and fades in over a band
    const band = height * 0.3;
    const air = 1 - Math.exp(-dt * 2.2); // how soon the air calms down after a gust
    const W = width + 40;
    const H = height + 40;
    for (const f of flakes) {
      // a quick scroll is a gust: it carries the flakes along and swirls them sideways, then dies down
      f.vy += (-velocity * 300 * f.z - f.vy) * air;
      f.vx += (velocity * 110 * f.z * f.lean - f.vx) * air;
      // near flakes are carried further by the scrolling than far ones
      const carried = dy * (0.12 + 0.38 * f.z);
      f.y += (f.fall + f.vy) * dt - carried;
      f.x += (Math.cos(time * f.w + f.phase) * f.sway * f.w + 3 + f.vx) * dt;
      f.y = (((f.y + 20) % H) + H) % H - 20;
      f.x = (((f.x + 20) % W) + W) % W - 20;

      if (f.y < start) continue;
      const py = f.y + top;
      let night = false;
      for (const zone of zones) {
        if (py >= zone.t && py <= zone.b && f.x >= zone.l && f.x <= zone.r) {
          night = true;
          break;
        }
      }
      let alpha = night ? 0.3 + 0.5 * f.z : 0.26 + 0.38 * f.z;
      for (const room of rooms) {
        const inside = Math.min(py - room.t, room.b - py);
        if (inside > 0) alpha *= clamp(1 - inside / 110, 0, 1);
      }
      if (alpha < 0.01) continue;
      if (f.y < start + band) {
        const k = (f.y - start) / band;
        alpha *= k * k * (3 - 2 * k);
      }
      // fast ones streak a little, as a flake does past a window
      const speed = Math.abs(f.fall + f.vy - carried / dt);
      const stretch = 1 + Math.min(1.5, Math.max(0, speed - 150) / 700);
      const r = f.r * 1.8;
      ctx.globalAlpha = alpha / Math.sqrt(stretch);
      ctx.drawImage(night ? onNight : onSnow, f.x - r, f.y - r * stretch, r * 2, r * 2 * stretch);
    }
    ctx.globalAlpha = 1;

    if (running()) id = window.requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, width, height);
  }

  function wake() {
    if (id || !running()) return;
    last = performance.now();
    lastY = window.scrollY;
    id = window.requestAnimationFrame(draw);
  }

  size();
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', () => {
    size();
    wake();
  });
  window.addEventListener('load', () => {
    measure();
    wake();
  });
  document.addEventListener('visibilitychange', wake);
  if ('MutationObserver' in window) {
    const opened = new MutationObserver(wake);
    dialogs.forEach((d) => opened.observe(d, { attributes: true, attributeFilter: ['open'] }));
  }
  if ('ResizeObserver' in window) new ResizeObserver(() => { measure(); wake(); }).observe(document.body);
  wake();
}

if (!calm) {
  document.querySelectorAll('[data-scrub], [data-sway]').forEach(watch);
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', () => {
    pageHeight = document.documentElement.scrollHeight;
    request();
  });
  window.addEventListener('load', request);
  if (progress) progress.classList.add('is-straw');
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      pageHeight = document.documentElement.scrollHeight;
      request();
    }).observe(document.body);
  }
  letItSnow();
}

window.adventMotion = {
  calm,
  get velocity() { return velocity; },
  on(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  watch,
  kick(strength = 0.6) {
    if (calm) return;
    for (const s of Object.values(pendulums)) s.v += strength * 2 * Math.PI * s.f;
    request();
  },
};

// the garden feels the scrolling as wind (it may not be there yet, or ever)
window.adventMotion.on(({ velocity: v }) => {
  const garden = window.adventGarden;
  if (garden && typeof garden.gust === 'function') garden.gust(v);
});
