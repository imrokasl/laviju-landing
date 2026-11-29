// Rogučių kalnas: the door of December 14. A one-button sledging ride at the blue hour.
// The elf slides down a long snowy hill all by himself; the child's one action is a jump
// (a tap or click anywhere on the scene, or Space / ↑ / Enter). Drifts, little spruces
// and a snowman only go "pūkšt": nobody loses, and a child who never taps still reaches
// the lit house at the bottom.
//
// The world is measured in units (u). The view is 76 u wide on an upright phone and
// 100 to 108 u on a wide screen, so the elf, the jump and the speed (in screen widths per
// second) look alike everywhere. The physics runs on a fixed step of 1/120 s.

const NS = 'adv-rogutes';
const TAU = Math.PI * 2;
const TOTAL = 30;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (t) => t * t * (3 - 2 * t);

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(n) {
  let h = Math.imul(n | 0, 374761393) ^ 0x2545F491;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------------------------------------------------------------------------
// The jump
// ---------------------------------------------------------------------------

const STEP = 1 / 120;
const JUMP_V = 47; // a quick lift...
const G_UP = 125;
const G_FLOAT = 58; // ...a floaty top...
const G_DOWN = 190; // ...and a faster fall
const APEX = 9;
const MAX_FALL = 100;
const COYOTE = 0.13; // a tap a moment after leaving an edge still jumps
const BUFFER = 0.16; // a tap just before landing still counts
const RAMP_BONUS = 7;
const DECEL = 9; // the last glide into the drift by the house

const gravity = (vy) => (vy < -APEX ? G_UP : vy < APEX ? G_FLOAT : G_DOWN);

// ---------------------------------------------------------------------------
// The course: a gentle slope, drifts, a ramp, a frozen pond, a little wood,
// the big ramp over the brook and the last glide home
// ---------------------------------------------------------------------------

const GRID = 0.5;
const X0 = -150;
const X_END = 2900;
const START_X = 14;
const STOP_X = 2652;
const HOUSE_X = STOP_X + 21; // the middle of the house; its door is 5.5 u to the left
const END_GLIDE = 30; // the last stretch, where a tap only makes the sledge bob
const POND = [1124, 1396];
const BROOK = { x: 2166, w: 13, depth: 7.5 };
const RAMPS = [
  { lip: 930, len: 16, rise: 4.2, vy: 50, v: 42 },
  { lip: 2130, len: 18, rise: 5.4, vy: 57, v: 45 },
];

// the slope of the hill (drop per unit), the rolling bumps and the speed the sledge seeks
const SLOPE = [[-150, 0.02], [24, 0.02], [80, 0.12], [210, 0.17], [340, 0.15], [835, 0.15], [880, 0.21], [930, 0.21], [938, 0.3], [985, 0.24], [1045, 0.15], [1090, 0.1], [1122, 0], [1398, 0], [1440, 0.1], [1500, 0.14], [2040, 0.14], [2085, 0.22], [2130, 0.22], [2138, 0.3], [2220, 0.25], [2280, 0.15], [2420, 0.11], [2560, 0.05], [2636, 0], [2900, 0]];
const ROLL = [[-150, 0], [30, 0], [90, 1], [850, 1], [880, 0], [950, 0], [1000, 1], [1075, 1], [1110, 0], [1410, 0], [1450, 1], [2050, 1], [2085, 0], [2215, 0], [2255, 1], [2500, 1], [2580, 0]];
const SPEED = [[0, 30], [60, 36], [340, 38], [840, 38], [870, 43], [930, 43], [960, 41], [1090, 46], [1130, 48], [1390, 48], [1440, 40], [2040, 40], [2080, 45], [2130, 45], [2160, 42], [2300, 38], [2500, 34]];

const PARTS = [
  { at: START_X, key: 'open' },
  { at: 330, key: 'drifts' },
  { at: 850, key: 'ramp' },
  { at: 1090, key: 'pond' },
  { at: 1480, key: 'wood' },
  { at: 2040, key: 'brook' },
  { at: 2310, key: 'home' },
];

const OBSTACLES = [
  ['drift', 395], ['drift', 488], ['drift', 572], ['drift', 676],
  ['snowman', 1352],
  ['spruce', 1560], ['spruce', 1640], ['spruce', 1702], ['spruce', 1800], ['spruce', 1872],
];
const GROUND_STARS = [120, 180, 250, 440, 530, 1170, 1225, 1280, 2370, 2440];
const KIND = {
  drift: { reach: 3.8, tall: 2.4 },
  spruce: { reach: 2.5, tall: 4.6 },
  snowman: { reach: 2.9, tall: 4.8 },
};

// spruces standing a little up the slope, behind the track (x, size)
const WOOD = [[-40, 1], [-22, 0.8], [70, 0.9], [215, 1.05], [300, 0.85], [740, 0.95], [790, 1.1], [1000, 0.9], [1050, 0.8], [1455, 1], [1500, 0.85], [1528, 1.1], [1598, 0.9], [1622, 0.75], [1676, 1.05], [1742, 0.9], [1765, 1.15], [1835, 0.95], [1852, 0.8], [1910, 1.1], [1948, 0.85], [1995, 1], [2250, 0.9], [2335, 1], [2520, 0.85], [2604, 1]];
// where the camera is when a dark, blurred spruce passes close in front of it
const NEAR = [130, 300, 1190, 1330, 2390, 2540];

function curve(points) {
  return (x) => {
    if (x <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i += 1) {
      if (x <= points[i][0]) {
        const a = points[i - 1];
        const b = points[i];
        return a[1] + (b[1] - a[1]) * smooth((x - a[0]) / (b[0] - a[0]));
      }
    }
    return points[points.length - 1][1];
  };
}

function buildCourse(pace) {
  const n = Math.ceil((X_END - X0) / GRID) + 2;
  const h = new Float32Array(n);
  const plain = new Float32Array(n);
  const soft = new Float32Array(n);
  const base = new Float32Array(n);
  const speed = new Float32Array(n);
  const slopeAt = curve(SLOPE);
  const rollAt = curve(ROLL);
  const speedAt = curve(SPEED);
  let y = 0;
  for (let i = 0; i < n; i += 1) {
    const x = X0 + i * GRID;
    if (i > 0) y += slopeAt(x - GRID / 2) * GRID;
    const roll = rollAt(x) * (1.3 * Math.sin((x / 150) * TAU + 0.4) + 0.6 * Math.sin((x / 57) * TAU + 2.1));
    plain[i] = y + roll;
    let kick = 0;
    for (const r of RAMPS) {
      const a = r.lip - r.len;
      if (x >= a && x <= r.lip + 1e-6) {
        const t = (x - a) / r.len;
        kick -= r.rise * t * t;
      }
    }
    let dip = 0;
    const d = Math.abs(x - BROOK.x);
    if (d < BROOK.w) dip = BROOK.depth * 0.5 * (1 + Math.cos((Math.PI * d) / BROOK.w));
    h[i] = plain[i] + kick + dip;
    base[i] = slopeAt(x);
    speed[i] = speedAt(x) * pace;
  }
  // the camera follows a calm line: the hill without ramps or brook, averaged a little ahead
  const pre = new Float64Array(n + 1);
  for (let i = 0; i < n; i += 1) pre[i + 1] = pre[i] + plain[i];
  const back = Math.round(12 / GRID);
  const ahead = Math.round(28 / GRID);
  for (let i = 0; i < n; i += 1) {
    const a = Math.max(0, i - back);
    const b = Math.min(n - 1, i + ahead);
    soft[i] = (pre[b + 1] - pre[a]) / (b - a + 1);
  }
  return { n, h, soft, base, speed };
}

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

const pick = (list) => list[Math.floor(Math.random() * list.length)];

const LINES = {
  start: 'Šiandien čiuožiam nuo kalno! Kuo leisimės?',
  go: { rogutes: 'Laikykis! Važiuojam!', keptuve: 'Keptuvė sveika – važiuojam!' },
  teach: 'Oi, pusnis! Bakstelėk – ir peršoksim.',
  first: { rogutes: 'Valio! Skrendam!', keptuve: 'Valio! Keptuvė sukasi!' },
  drift: ['Pūkšt! Pilna kepurė sniego.', 'Pūkšt! Nieko tokio – čiuožiam toliau.', 'Oi, minkšta! Važiuojam toliau.'],
  spruce: ['Pūkšt! Eglutė nusipurtė sniegą.', 'Atsiprašau, eglute!'],
  snowman: 'Atsiprašau, sniego seni!',
  ramp: 'Tramplinas! Laikykis kepurės!',
  pond: 'Tvenkinys užšalęs. Slystam!',
  wood: 'Eglučių miškelis! Šokinėk per jas.',
  brook: 'Didysis tramplinas – per upelį!',
  home: 'Žiūrėk – namuose dega šviesos!',
  arrive: 'Pūkšt! Atvažiavom.',
};

function starWord(n) {
  const t = n % 10;
  const h = n % 100;
  if (t === 1 && h !== 11) return 'žvaigždę';
  if (t >= 2 && t <= 9 && !(h >= 12 && h <= 19)) return 'žvaigždes';
  return 'žvaigždžių';
}

function endLine(n, ride) {
  if (n >= TOTAL) return 'Visos trisdešimt! Tokių šuolių šis kalnas dar nematė.';
  if (n >= 24) return ride === 'keptuve' ? 'Pilna keptuvė žvaigždžių! Kepsim žvaigždėtus blynus?' : 'Kiek žvaigždžių! Rogutės net švyti.';
  if (n >= 15) return 'Smagiai nučiuožėm! Kitą kartą šoksim dar aukščiau.';
  return 'Kalnas nučiuožtas! Kitos žvaigždės palauks kito karto.';
}

// ---------------------------------------------------------------------------
// Little pictures for the HUD (plain fills, no ids)
// ---------------------------------------------------------------------------

const STAR_SVG = '<svg viewBox="-12 -12 24 24" aria-hidden="true" focusable="false">'
  + '<g fill="#EDBE4E" stroke="#A9781B" stroke-width=".6" stroke-linejoin="round">'
  + [0, 90, 180, 270].map((a) => `<path transform="rotate(${a})" d="M0-11.4 1.6-3.2 0-1.8-1.6-3.2Z"/>`).join('')
  + [45, 135, 225, 315].map((a) => `<path transform="rotate(${a})" d="M0-8.8 1.4-2.9 0-1.7-1.4-2.9Z"/>`).join('')
  + '</g><circle r="3" fill="#B3324A"/><circle cx="-.9" cy="-1" r=".85" fill="#fff" opacity=".7"/></svg>';
const MINI = {
  rogutes: '<svg viewBox="0 0 30 18" aria-hidden="true" focusable="false"><rect x="3.5" y="7" width="19" height="3.8" rx="1.7" fill="#E9B872"/>'
    + '<path d="M6.5 14V10.5M13 14V10.5M19.5 14V10.5" stroke="#E0566E" stroke-width="2.2" stroke-linecap="round"/>'
    + '<path d="M2.5 14.5H22c3.3 0 5.3-2.2 5.3-5.2 0-1.6-1-2.6-2.2-2.6" fill="none" stroke="#E0566E" stroke-width="2.6" stroke-linecap="round"/></svg>',
  keptuve: '<svg viewBox="0 0 30 18" aria-hidden="true" focusable="false"><path d="M1.8 6.2 9.5 9.6" stroke="#9AA6BD" stroke-width="2.8" stroke-linecap="round"/>'
    + '<path d="M8 8.6h19.5c0 4.1-3.1 6.9-7.1 6.9h-5.3C11.1 15.5 8 12.7 8 8.6Z" fill="#AEB9CC"/><ellipse cx="17.75" cy="8.6" rx="9.75" ry="2.2" fill="#56627A"/></svg>',
};
const HOUSE_SVG = '<svg viewBox="0 0 24 22" aria-hidden="true" focusable="false"><rect x="5" y="9.5" width="14" height="10.5" rx="1.2" fill="#7A5136"/>'
  + '<rect x="8.6" y="12.2" width="6.8" height="5" rx="1" fill="#F9E29A"/><path d="M2.4 11 12 2.8 21.6 11" fill="none" stroke="#F4F7FC" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>';
const PAUSE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6" y="5" width="4.4" height="14" rx="1.7"/><rect x="13.6" y="5" width="4.4" height="14" rx="1.7"/></svg>';
const HAND_SVG = '<svg viewBox="0 0 80 100" aria-hidden="true" focusable="false">'
  + '<circle class="adv-rogutes__ring" cx="30" cy="15" r="13"/><circle class="adv-rogutes__ring adv-rogutes__ring--b" cx="30" cy="15" r="13"/>'
  + '<g class="adv-rogutes__handg">'
  + '<path d="M24 19c0-4.4 2.7-7.2 6-7.2s6 2.8 6 7.2v23.5l1.8-1c3-1.7 6.6-.6 8 2.4l.4.9c2.6-1.4 5.8-.4 7.1 2.2l.4.9c2.8-1.2 6 .1 7.1 3l3.4 9.4c2.6 7.1 1.4 14.9-3.2 20.9l-2.4 3.2H35.6l-11.2-13.8c-1.5-1.9-3.4-3.4-5.6-4.5l-3.9-2c-2.7-1.4-3.6-4.8-1.9-7.3 1.7-2.4 5-3 7.5-1.4l3.5 2.3Z" fill="#fff" stroke="#1B3A78" stroke-width="3.2" stroke-linejoin="round"/>'
  + '<path d="M38.4 44v9.5M46.6 47v8.6M54.6 50.5v7" stroke="#A9BCE0" stroke-width="2.6" stroke-linecap="round"/>'
  + '<rect x="33.5" y="84" width="30" height="11" rx="4.5" fill="#B3324A" stroke="#7F2034" stroke-width="2.4"/>'
  + '</g></svg>';

// ---------------------------------------------------------------------------
// Drawing helpers (in world units unless said otherwise)
// ---------------------------------------------------------------------------

function rr(g, x, y, w, h, r) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + k, y);
  g.arcTo(x + w, y, x + w, y + h, k);
  g.arcTo(x + w, y + h, x, y + h, k);
  g.arcTo(x, y + h, x, y, k);
  g.arcTo(x, y, x + w, y, k);
  g.closePath();
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

// the golden straw star: eight thin rays, a red knot, a soft glow
function paintStar(g, R) {
  const glow = g.createRadialGradient(0, 0, 0, 0, 0, R * 1.4);
  glow.addColorStop(0, 'rgba(255, 238, 178, 0.62)');
  glow.addColorStop(0.42, 'rgba(249, 226, 154, 0.24)');
  glow.addColorStop(1, 'rgba(249, 226, 154, 0)');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(0, 0, R * 1.4, 0, TAU);
  g.fill();
  for (let i = 0; i < 8; i += 1) {
    const long = i % 2 === 0;
    const len = long ? R : R * 0.74;
    const w = long ? R * 0.17 : R * 0.15;
    g.save();
    g.rotate((i * Math.PI) / 4 - Math.PI / 2);
    g.beginPath();
    g.moveTo(R * 0.14, 0);
    g.quadraticCurveTo(len * 0.42, -w, len, 0);
    g.quadraticCurveTo(len * 0.42, w, R * 0.14, 0);
    g.closePath();
    const lg = g.createLinearGradient(0, -w, 0, w);
    lg.addColorStop(0, '#FFF0BC');
    lg.addColorStop(0.45, '#F2C658');
    lg.addColorStop(1, '#B58321');
    g.fillStyle = lg;
    g.fill();
    g.strokeStyle = 'rgba(118, 78, 8, 0.5)';
    g.lineWidth = R * 0.035;
    g.stroke();
    g.restore();
  }
  g.beginPath();
  g.arc(0, 0, R * 0.29, 0, TAU);
  g.strokeStyle = 'rgba(179, 50, 74, 0.9)';
  g.lineWidth = R * 0.07;
  g.stroke();
  const dot = g.createRadialGradient(-R * 0.06, -R * 0.07, 0, 0, 0, R * 0.21);
  dot.addColorStop(0, '#F47F92');
  dot.addColorStop(0.5, '#C73A55');
  dot.addColorStop(1, '#7F2034');
  g.fillStyle = dot;
  g.beginPath();
  g.arc(0, 0, R * 0.21, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(255, 255, 255, 0.8)';
  g.beginPath();
  g.arc(-R * 0.07, -R * 0.08, R * 0.06, 0, TAU);
  g.fill();
}

// a soft mound of snow; the moon is up on the right, so the shade sits on the left
function paintDrift(g, w, h, lean, seed) {
  const hw = w / 2;
  g.fillStyle = 'rgba(70, 104, 176, 0.2)';
  g.beginPath();
  g.ellipse(-w * 0.2, 0.3, w * 0.58, 0.8, 0, 0, TAU);
  g.fill();
  const shape = () => {
    g.beginPath();
    g.moveTo(-hw, 1.3);
    g.bezierCurveTo(-hw * 0.88, -h * 0.3, -hw * 0.5, -h * 1.02, lean * hw, -h);
    g.bezierCurveTo(hw * 0.5 + lean * hw * 0.4, -h * 0.98, hw * 0.88, -h * 0.32, hw, 1.3);
    g.closePath();
  };
  shape();
  const body = g.createLinearGradient(hw * 0.7, -h, -hw * 0.7, 1);
  body.addColorStop(0, '#FFFFFF');
  body.addColorStop(0.45, '#F0F5FD');
  body.addColorStop(1, '#C1D1EE');
  g.fillStyle = body;
  g.fill();
  g.save();
  shape();
  g.clip();
  const shade = g.createRadialGradient(-hw * 0.78, 0.4, 0, -hw * 0.78, 0.4, w * 0.55);
  shade.addColorStop(0, 'rgba(112, 144, 210, 0.55)');
  shade.addColorStop(1, 'rgba(112, 144, 210, 0)');
  g.fillStyle = shade;
  g.fillRect(-hw - 1, -h - 1, w + 2, h + 3);
  const foot = g.createLinearGradient(0, -0.6, 0, 1.3);
  foot.addColorStop(0, 'rgba(150, 178, 228, 0)');
  foot.addColorStop(1, 'rgba(150, 178, 228, 0.6)');
  g.fillStyle = foot;
  g.fillRect(-hw - 1, -0.6, w + 2, 2);
  g.restore();
  g.beginPath();
  g.moveTo(-hw * 0.15 + lean * hw * 0.5, -h * 0.99);
  g.bezierCurveTo(hw * 0.35, -h * 1.0, hw * 0.78, -h * 0.55, hw * 0.93, 0.1);
  g.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  g.lineWidth = 0.3;
  g.lineCap = 'round';
  g.stroke();
  const r = rng(seed);
  g.fillStyle = '#FFFFFF';
  for (let i = 0; i < 5; i += 1) {
    const sx = (r() - 0.3) * w * 0.6;
    const sy = -h * (0.25 + r() * 0.55);
    const s = 0.16 + r() * 0.14;
    g.beginPath();
    g.moveTo(sx, sy - s * 1.8);
    g.lineTo(sx + s * 0.6, sy);
    g.lineTo(sx, sy + s * 1.8);
    g.lineTo(sx - s * 0.6, sy);
    g.closePath();
    g.fill();
  }
}

// a little spruce carrying snow on its boughs; origin at the foot of the trunk
function paintSpruce(g, k, lights) {
  g.fillStyle = 'rgba(64, 98, 168, 0.24)';
  g.beginPath();
  g.ellipse(-1.3 * k, 0.25, 3 * k, 0.6, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#4A3122';
  rr(g, -0.4 * k, -1.9 * k, 0.8 * k, 2.2 * k, 0.2 * k);
  g.fill();
  g.fillStyle = '#7A5238';
  rr(g, 0.04 * k, -1.9 * k, 0.32 * k, 2.2 * k, 0.15 * k);
  g.fill();
  const bulbs = [];
  for (let i = 0; i < 4; i += 1) {
    const base = (-1.3 - i * 1.5) * k;
    const top = base - 2.6 * k;
    const hw = (2.5 - i * 0.52) * k;
    const droop = 0.3 * k;
    g.beginPath();
    g.moveTo(0, top);
    g.bezierCurveTo(-hw * 0.25, top + (base - top) * 0.45, -hw * 0.7, base - droop, -hw, base + droop * 0.6);
    const parts = i < 2 ? 4 : 3;
    for (let j = 1; j <= parts; j += 1) {
      const xb = -hw + (2 * hw * j) / parts;
      g.quadraticCurveTo(xb - hw / parts, base - droop * 1.5, xb, j === parts ? base + droop * 0.6 : base + droop * 0.25);
    }
    g.bezierCurveTo(hw * 0.7, base - droop, hw * 0.25, top + (base - top) * 0.45, 0, top);
    g.closePath();
    const lg = g.createLinearGradient(-hw, 0, hw, 0);
    lg.addColorStop(0, '#11312E');
    lg.addColorStop(0.5, '#1E5046');
    lg.addColorStop(1, '#357A62');
    g.fillStyle = lg;
    g.fill();
    // snow resting on the boughs
    g.beginPath();
    g.moveTo(0, top - 0.14 * k);
    g.bezierCurveTo(-hw * 0.22, top + (base - top) * 0.4, -hw * 0.62, base - droop * 1.7, -hw * 0.92, base - droop * 0.3);
    g.quadraticCurveTo(-hw * 0.64, base - droop * 2.7, -hw * 0.32, base - droop * 1.9);
    g.quadraticCurveTo(0, base - droop * 3.4, hw * 0.32, base - droop * 2.1);
    g.quadraticCurveTo(hw * 0.66, base - droop * 2.5, hw * 0.94, base - droop * 0.3);
    g.bezierCurveTo(hw * 0.62, base - droop * 1.7, hw * 0.22, top + (base - top) * 0.4, 0, top - 0.14 * k);
    g.closePath();
    const sg = g.createLinearGradient(-hw, top, hw, base);
    sg.addColorStop(0, '#A9BEE4');
    sg.addColorStop(0.45, '#E6EEFA');
    sg.addColorStop(1, '#FFFFFF');
    g.fillStyle = sg;
    g.fill();
    if (lights) {
      for (let j = 0; j < parts; j += 1) bulbs.push(-hw * 0.8 + ((hw * 1.6) * (j + 0.5)) / parts, base + droop * 0.1);
    }
  }
  if (lights) {
    for (let i = 0; i < bulbs.length; i += 2) {
      const warm = (i / 2) % 3;
      const glow = g.createRadialGradient(bulbs[i], bulbs[i + 1], 0, bulbs[i], bulbs[i + 1], 0.9);
      glow.addColorStop(0, warm === 1 ? 'rgba(255, 140, 150, 0.7)' : 'rgba(255, 220, 140, 0.75)');
      glow.addColorStop(1, 'rgba(255, 210, 140, 0)');
      g.fillStyle = glow;
      g.fillRect(bulbs[i] - 1, bulbs[i + 1] - 1, 2, 2);
      g.fillStyle = warm === 1 ? '#F06A80' : '#FFE7A0';
      g.beginPath();
      g.arc(bulbs[i], bulbs[i + 1], 0.22, 0, TAU);
      g.fill();
    }
    // a straw star on the top
    g.save();
    g.translate(0, (-1.3 - 3 * 1.5) * k - 2.6 * k - 0.5);
    paintStar(g, 1.1);
    g.restore();
  }
}

function ball(g, cx, cy, r) {
  const gr = g.createRadialGradient(cx + r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
  gr.addColorStop(0, '#FFFFFF');
  gr.addColorStop(0.55, '#EAF0FB');
  gr.addColorStop(1, '#AABEE5');
  g.fillStyle = gr;
  g.beginPath();
  g.arc(cx, cy, r, 0, TAU);
  g.fill();
}

function paintSnowman(g) {
  g.fillStyle = 'rgba(64, 98, 168, 0.24)';
  g.beginPath();
  g.ellipse(-0.8, 0.2, 2.8, 0.55, 0, 0, TAU);
  g.fill();
  ball(g, 0, -1.75, 1.95);
  ball(g, 0.1, -4.5, 1.45);
  g.strokeStyle = '#5A3B28';
  g.lineWidth = 0.24;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-1.15, -4.85);
  g.lineTo(-2.9, -6.15);
  g.moveTo(-2.35, -5.75);
  g.lineTo(-2.55, -6.55);
  g.moveTo(1.4, -4.85);
  g.lineTo(3.05, -5.85);
  g.moveTo(2.5, -5.5);
  g.lineTo(3.1, -6.25);
  g.stroke();
  g.fillStyle = '#22283A';
  for (const yy of [-5.05, -4.3, -3.55]) {
    g.beginPath();
    g.arc(0.45, yy, 0.17, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#B3324A';
  rr(g, -1.2, -6.2, 2.6, 0.66, 0.3);
  g.fill();
  rr(g, 0.55, -6.0, 0.62, 1.8, 0.26);
  g.fill();
  g.fillStyle = '#F2DFC0';
  g.fillRect(0.55, -5.0, 0.62, 0.16);
  g.fillRect(0.55, -4.6, 0.62, 0.16);
}

// the head (with a borrowed pot for a hat); origin at its middle
function paintHead(g) {
  ball(g, 0, 0, 1.08);
  g.fillStyle = '#22283A';
  g.beginPath();
  g.arc(-0.05, -0.22, 0.13, 0, TAU);
  g.arc(0.5, -0.25, 0.13, 0, TAU);
  g.fill();
  for (let i = 0; i < 4; i += 1) {
    g.beginPath();
    g.arc(-0.18 + i * 0.24, 0.5 + Math.sin(i * 1.05) * 0.08, 0.07, 0, TAU);
    g.fill();
  }
  g.beginPath();
  g.moveTo(0.42, 0.02);
  g.lineTo(2.1, 0.22);
  g.lineTo(0.42, 0.42);
  g.closePath();
  g.fillStyle = '#E87A2E';
  g.fill();
  g.fillStyle = '#3C62AE';
  rr(g, -0.95, -1.8, 1.9, 1.0, 0.18);
  g.fill();
  g.fillStyle = '#5B82CC';
  rr(g, -1.18, -0.98, 2.36, 0.28, 0.14);
  g.fill();
  g.fillStyle = '#F4F7FC';
  for (const [px, py] of [[-0.5, -1.4], [0.15, -1.25], [0.6, -1.55]]) {
    g.beginPath();
    g.arc(px, py, 0.1, 0, TAU);
    g.fill();
  }
  g.strokeStyle = '#2B4C8C';
  g.lineWidth = 0.18;
  g.beginPath();
  g.moveTo(0.95, -1.55);
  g.quadraticCurveTo(1.6, -1.6, 1.55, -1.1);
  g.stroke();
}

// the wooden sledge (rogutės); origin where the runners touch the snow
function runnerPath(g) {
  g.beginPath();
  g.moveTo(-6.3, -0.3);
  g.quadraticCurveTo(-6.45, 0.06, -6.0, 0.06);
  g.lineTo(4.3, 0.06);
  g.bezierCurveTo(6.3, 0.06, 7.45, -1.0, 7.35, -2.45);
  g.bezierCurveTo(7.25, -3.45, 6.05, -3.75, 5.5, -3.05);
  g.bezierCurveTo(5.22, -2.65, 5.55, -2.3, 5.95, -2.42);
  g.bezierCurveTo(6.45, -2.6, 6.55, -1.35, 5.3, -0.8);
  g.bezierCurveTo(4.9, -0.62, 4.6, -0.58, 4.3, -0.58);
  g.lineTo(-5.95, -0.58);
  g.quadraticCurveTo(-6.3, -0.58, -6.3, -0.3);
  g.closePath();
}

function paintSledge(g, part) {
  if (part === 'back') {
    g.save();
    g.translate(0.6, -0.62);
    runnerPath(g);
    g.fillStyle = '#651A2B';
    g.fill();
    g.fillStyle = '#7A2034';
    for (const px of [-3.9, -0.3, 3.1]) {
      rr(g, px - 0.27, -2.4, 0.54, 2.2, 0.2);
      g.fill();
    }
    g.restore();
    g.beginPath();
    g.moveTo(-5.55, -2.32);
    g.lineTo(4.75, -2.32);
    g.lineTo(5.3, -3.05);
    g.lineTo(-5.0, -3.05);
    g.closePath();
    const top = g.createLinearGradient(0, -3.05, 0, -2.3);
    top.addColorStop(0, '#F3CD96');
    top.addColorStop(1, '#C8955A');
    g.fillStyle = top;
    g.fill();
    g.strokeStyle = 'rgba(110, 66, 30, 0.6)';
    g.lineWidth = 0.14;
    for (let k = 1; k < 4; k += 1) {
      const xa = -5.55 + k * 2.58;
      g.beginPath();
      g.moveTo(xa, -2.32);
      g.lineTo(xa + 0.55, -3.05);
      g.stroke();
    }
    return;
  }
  for (const px of [-3.9, -0.3, 3.1]) {
    rr(g, px - 0.31, -2.35, 0.62, 2.1, 0.22);
    g.fillStyle = '#C23A50';
    g.fill();
    g.fillStyle = 'rgba(255, 150, 165, 0.55)';
    g.fillRect(px + 0.02, -2.2, 0.16, 1.7);
  }
  rr(g, -5.65, -2.5, 10.5, 0.8, 0.28);
  const side = g.createLinearGradient(0, -2.5, 0, -1.7);
  side.addColorStop(0, '#C58A50');
  side.addColorStop(1, '#8C5A2E');
  g.fillStyle = side;
  g.fill();
  g.fillStyle = 'rgba(255, 228, 180, 0.7)';
  g.fillRect(-5.3, -2.48, 9.8, 0.14);
  g.strokeStyle = 'rgba(96, 58, 24, 0.5)';
  g.lineWidth = 0.08;
  g.beginPath();
  g.moveTo(-4.6, -2.05);
  g.bezierCurveTo(-2.4, -2.2, -0.6, -1.9, 1.8, -2.08);
  g.moveTo(0.4, -1.92);
  g.bezierCurveTo(2.2, -1.98, 3.2, -2.18, 4.3, -2.0);
  g.stroke();
  // a little golden diamond, the calendar's sign, on the side of the seat
  g.save();
  g.translate(-0.3, -2.1);
  g.rotate(Math.PI / 4);
  g.fillStyle = '#EDBE4E';
  rr(g, -0.24, -0.24, 0.48, 0.48, 0.1);
  g.fill();
  g.restore();
  runnerPath(g);
  const run = g.createLinearGradient(0, -3.7, 0, 0.1);
  run.addColorStop(0, '#E4627A');
  run.addColorStop(0.55, '#B3324A');
  run.addColorStop(1, '#7F2034');
  g.fillStyle = run;
  g.fill();
  g.strokeStyle = 'rgba(255, 170, 185, 0.7)';
  g.lineWidth = 0.12;
  g.beginPath();
  g.moveTo(-5.7, -0.5);
  g.lineTo(4.3, -0.5);
  g.bezierCurveTo(5.4, -0.5, 6.15, -1.2, 6.25, -2.0);
  g.stroke();
  // the straw rope
  g.strokeStyle = '#D9B26A';
  g.lineWidth = 0.22;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(6.05, -2.9);
  g.bezierCurveTo(5.0, -0.9, 3.1, -0.9, 2.3, -2.4);
  g.stroke();
}

// the frying pan of the prank (keptuvė)
const PAN_CY = -3.3;
const PAN_RX = 5.4;
const PAN_RY = 1.3;

function paintPan(g, part) {
  if (part === 'back') {
    g.beginPath();
    g.moveTo(-4.9, PAN_CY + 0.2);
    g.lineTo(-8.5, PAN_CY - 1.4);
    g.lineTo(-8.35, PAN_CY - 2.1);
    g.lineTo(-4.7, PAN_CY - 0.6);
    g.closePath();
    g.fillStyle = '#2E3440';
    g.fill();
    g.save();
    g.translate(-8.4, PAN_CY - 1.75);
    g.rotate(0.42);
    rr(g, -3.7, -0.45, 3.9, 0.9, 0.45);
    const wood = g.createLinearGradient(0, -0.45, 0, 0.45);
    wood.addColorStop(0, '#9A6844');
    wood.addColorStop(1, '#5A3A24');
    g.fillStyle = wood;
    g.fill();
    g.fillStyle = '#1B2230';
    g.beginPath();
    g.arc(-3.05, 0, 0.19, 0, TAU);
    g.fill();
    g.restore();
    g.beginPath();
    g.ellipse(0, PAN_CY, PAN_RX, PAN_RY, 0, 0, TAU);
    const inside = g.createRadialGradient(0.8, PAN_CY + 0.2, 0, 0, PAN_CY, PAN_RX);
    inside.addColorStop(0, '#3F4858');
    inside.addColorStop(1, '#141922');
    g.fillStyle = inside;
    g.fill();
    g.beginPath();
    g.ellipse(0, PAN_CY, PAN_RX, PAN_RY, 0, Math.PI, TAU);
    g.strokeStyle = '#7C889E';
    g.lineWidth = 0.24;
    g.stroke();
    return;
  }
  g.beginPath();
  g.moveTo(-PAN_RX, PAN_CY);
  g.bezierCurveTo(-PAN_RX + 0.1, -1.1, -4.3, 0.06, -2.6, 0.06);
  g.lineTo(2.6, 0.06);
  g.bezierCurveTo(4.3, 0.06, PAN_RX - 0.1, -1.1, PAN_RX, PAN_CY);
  g.ellipse(0, PAN_CY, PAN_RX, PAN_RY, 0, 0, Math.PI, false);
  g.closePath();
  const iron = g.createLinearGradient(-PAN_RX, 0, PAN_RX, 0);
  iron.addColorStop(0, '#1E232C');
  iron.addColorStop(0.35, '#3A4250');
  iron.addColorStop(0.64, '#717E94');
  iron.addColorStop(0.82, '#3C4452');
  iron.addColorStop(1, '#22272F');
  g.fillStyle = iron;
  g.fill();
  g.beginPath();
  g.ellipse(0, PAN_CY, PAN_RX, PAN_RY, 0, 0.06, Math.PI - 0.06);
  g.strokeStyle = '#CBD7EC';
  g.lineWidth = 0.28;
  g.stroke();
  g.beginPath();
  g.moveTo(2.7, PAN_CY + 1.7);
  g.quadraticCurveTo(3.75, -1.25, 2.95, -0.45);
  g.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  g.lineWidth = 0.34;
  g.lineCap = 'round';
  g.stroke();
}

// a log house with lit windows; origin at the middle of its front, on the snow
function paintHouse(g, open) {
  // warm light on the snow under the windows
  for (const wx of [2.1, 7.3]) {
    const glow = g.createRadialGradient(wx, 0.4, 0, wx, 0.4, 3.6);
    glow.addColorStop(0, 'rgba(255, 205, 120, 0.45)');
    glow.addColorStop(1, 'rgba(255, 205, 120, 0)');
    g.fillStyle = glow;
    g.fillRect(wx - 3.6, -1, 7.2, 3);
  }
  // a fence on the left
  for (const fx of [-17.5, -15.2, -12.9]) {
    g.fillStyle = '#4E3524';
    rr(g, fx - 0.25, -3.2, 0.5, 3.4, 0.15);
    g.fill();
    g.fillStyle = '#F4F8FF';
    rr(g, fx - 0.36, -3.55, 0.72, 0.5, 0.25);
    g.fill();
  }
  g.fillStyle = '#5E412C';
  g.fillRect(-17.8, -2.5, 6.6, 0.32);
  g.fillRect(-17.8, -1.3, 6.6, 0.32);
  g.fillStyle = '#EEF3FC';
  g.fillRect(-17.8, -2.62, 6.6, 0.14);
  // foundation and log walls
  g.fillStyle = '#29314E';
  rr(g, -10.7, -1.0, 21.4, 1.3, 0.3);
  g.fill();
  g.save();
  g.beginPath();
  g.rect(-10.1, -9.7, 20.2, 8.8);
  g.clip();
  for (let k = 0; k < 10; k += 1) {
    const y = -0.95 - (k + 1) * 0.92;
    rr(g, -10.4, y, 20.8, 0.92, 0.44);
    const log = g.createLinearGradient(0, y, 0, y + 0.92);
    log.addColorStop(0, '#86593B');
    log.addColorStop(0.45, '#68452E');
    log.addColorStop(1, '#3E281B');
    g.fillStyle = log;
    g.fill();
  }
  const tint = g.createLinearGradient(-10, 0, 10, 0);
  tint.addColorStop(0, 'rgba(14, 28, 74, 0.55)');
  tint.addColorStop(1, 'rgba(34, 58, 118, 0.22)');
  g.fillStyle = tint;
  g.fillRect(-10.2, -9.8, 20.4, 9);
  g.restore();
  for (const cx of [-10.25, 10.25]) {
    for (let k = 0; k < 9; k += 1) {
      const cy = -1.4 - k * 0.92;
      g.fillStyle = '#7C5539';
      g.beginPath();
      g.arc(cx, cy, 0.44, 0, TAU);
      g.fill();
      g.strokeStyle = 'rgba(40, 24, 14, 0.6)';
      g.lineWidth = 0.08;
      g.beginPath();
      g.arc(cx, cy, 0.24, 0, TAU);
      g.stroke();
    }
  }
  // the gable with upright boards and a round attic window
  g.beginPath();
  g.moveTo(-10.4, -9.6);
  g.lineTo(0, -16.3);
  g.lineTo(10.4, -9.6);
  g.closePath();
  g.fillStyle = '#3F2A1D';
  g.fill();
  g.save();
  g.clip();
  g.strokeStyle = 'rgba(20, 12, 8, 0.5)';
  g.lineWidth = 0.1;
  for (let x = -10; x <= 10; x += 1.1) {
    g.beginPath();
    g.moveTo(x, -17);
    g.lineTo(x, -9.5);
    g.stroke();
  }
  g.fillStyle = 'rgba(14, 28, 74, 0.4)';
  g.fillRect(-11, -17, 22, 8);
  g.restore();
  const attic = g.createRadialGradient(0, -12.3, 0, 0, -12.3, 2.2);
  attic.addColorStop(0, 'rgba(255, 210, 120, 0.5)');
  attic.addColorStop(1, 'rgba(255, 210, 120, 0)');
  g.fillStyle = attic;
  g.fillRect(-2.2, -14.5, 4.4, 4.4);
  g.fillStyle = '#EDE3CF';
  g.beginPath();
  g.arc(0, -12.3, 1.0, 0, TAU);
  g.fill();
  g.fillStyle = '#FFD98A';
  g.beginPath();
  g.arc(0, -12.3, 0.72, 0, TAU);
  g.fill();
  g.strokeStyle = '#5A3B28';
  g.lineWidth = 0.14;
  g.beginPath();
  g.moveTo(-0.72, -12.3);
  g.lineTo(0.72, -12.3);
  g.moveTo(0, -13.02);
  g.lineTo(0, -11.58);
  g.stroke();
  // the chimney
  g.fillStyle = '#7A3634';
  rr(g, 5.2, -19.2, 1.9, 5.2, 0.15);
  g.fill();
  g.fillStyle = 'rgba(30, 12, 12, 0.35)';
  for (let k = 0; k < 4; k += 1) g.fillRect(5.2, -18.5 + k * 1.05, 1.9, 0.09);
  g.fillStyle = '#F6F9FF';
  rr(g, 4.95, -19.75, 2.4, 0.85, 0.42);
  g.fill();
  // roof boards and a thick blanket of snow
  g.beginPath();
  g.moveTo(-12.3, -9.1);
  g.lineTo(0, -17.1);
  g.lineTo(12.3, -9.1);
  g.lineTo(12.3, -8.5);
  g.lineTo(0, -16.4);
  g.lineTo(-12.3, -8.5);
  g.closePath();
  g.fillStyle = '#2C1F19';
  g.fill();
  g.beginPath();
  g.moveTo(-12.9, -9.0);
  g.quadraticCurveTo(-12.9, -9.7, -12.2, -9.85);
  g.lineTo(-0.6, -17.8);
  g.quadraticCurveTo(0, -18.2, 0.6, -17.8);
  g.lineTo(12.2, -9.85);
  g.quadraticCurveTo(12.9, -9.7, 12.9, -9.0);
  const drips = [12.1, 10.4, 8.6, 6.7, 4.6, 2.5, 0.4, -1.8, -4.1, -6.3, -8.4, -10.5, -12.1];
  for (let i = 0; i < drips.length; i += 1) {
    const xx = drips[i];
    g.quadraticCurveTo(xx + 0.85, -8.3 - (i % 2) * 0.25, xx, -8.75 + (i % 3) * 0.12);
  }
  g.closePath();
  const snow = g.createLinearGradient(-12, 0, 12, 0);
  snow.addColorStop(0, '#B4C6E8');
  snow.addColorStop(0.48, '#DCE6F7');
  snow.addColorStop(0.52, '#F4F8FF');
  snow.addColorStop(1, '#FFFFFF');
  g.fillStyle = snow;
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  g.lineWidth = 0.22;
  g.beginPath();
  g.moveTo(0.4, -17.95);
  g.lineTo(12.25, -9.9);
  g.stroke();
  g.fillStyle = '#DCEAFA';
  for (const ix of [-11.2, -8.9, -6.2, -3.6, 3.1, 5.8, 8.8, 11.0]) {
    g.beginPath();
    g.moveTo(ix - 0.22, -8.6);
    g.lineTo(ix + 0.22, -8.6);
    g.lineTo(ix, -7.5 - hash(ix * 10) * 0.6);
    g.closePath();
    g.fill();
  }
  // two windows with carved white frames, warm light and a straw star
  for (const wx of [2.1, 7.3]) {
    const glow = g.createRadialGradient(wx, -5.5, 0, wx, -5.5, 4.2);
    glow.addColorStop(0, 'rgba(255, 196, 96, 0.4)');
    glow.addColorStop(1, 'rgba(255, 196, 96, 0)');
    g.fillStyle = glow;
    g.fillRect(wx - 4.2, -9.7, 8.4, 8.4);
    g.fillStyle = '#E9DFCB';
    rr(g, wx - 2.0, -7.7, 4.0, 4.4, 0.25);
    g.fill();
    g.beginPath();
    g.moveTo(wx - 2.3, -7.6);
    g.lineTo(wx, -8.7);
    g.lineTo(wx + 2.3, -7.6);
    g.closePath();
    g.fill();
    const glass = g.createRadialGradient(wx, -5.4, 0, wx, -5.4, 2.4);
    glass.addColorStop(0, '#FFF3C6');
    glass.addColorStop(0.6, '#FBD27A');
    glass.addColorStop(1, '#E4A23E');
    g.fillStyle = glass;
    rr(g, wx - 1.55, -7.25, 3.1, 3.55, 0.15);
    g.fill();
    g.fillStyle = 'rgba(179, 50, 74, 0.85)';
    g.beginPath();
    g.moveTo(wx - 1.55, -7.25);
    g.quadraticCurveTo(wx - 0.7, -6.4, wx - 1.15, -3.7);
    g.lineTo(wx - 1.55, -3.7);
    g.closePath();
    g.moveTo(wx + 1.55, -7.25);
    g.quadraticCurveTo(wx + 0.7, -6.4, wx + 1.15, -3.7);
    g.lineTo(wx + 1.55, -3.7);
    g.closePath();
    g.fill();
    g.fillStyle = '#5A3B28';
    g.fillRect(wx - 0.09, -7.25, 0.18, 3.55);
    g.fillRect(wx - 1.55, -5.6, 3.1, 0.18);
    g.fillStyle = '#F6F9FF';
    rr(g, wx - 2.3, -3.55, 4.6, 0.5, 0.25);
    g.fill();
  }
  g.save();
  g.translate(2.1 - 0.78, -6.5);
  paintStar(g, 0.62);
  g.restore();
  // the lamp over the door
  const lampGlow = g.createRadialGradient(-5.5, -7.6, 0, -5.5, -7.6, 2.4);
  lampGlow.addColorStop(0, 'rgba(255, 214, 130, 0.65)');
  lampGlow.addColorStop(1, 'rgba(255, 214, 130, 0)');
  g.fillStyle = lampGlow;
  g.fillRect(-7.9, -10, 4.8, 4.8);
  g.fillStyle = '#FFE6A6';
  g.beginPath();
  g.arc(-5.5, -7.6, 0.32, 0, TAU);
  g.fill();
  // the door
  if (open) {
    const inside = g.createLinearGradient(0, -6.6, 0, -0.9);
    inside.addColorStop(0, '#FFE9B0');
    inside.addColorStop(1, '#F3B551');
    g.fillStyle = '#3A2618';
    rr(g, -7.35, -6.85, 3.7, 6.0, 0.3);
    g.fill();
    g.fillStyle = inside;
    rr(g, -7.05, -6.6, 3.1, 5.7, 0.2);
    g.fill();
    // the door leaf swung open toward us
    g.beginPath();
    g.moveTo(-7.05, -6.6);
    g.lineTo(-8.5, -7.0);
    g.lineTo(-8.5, -0.5);
    g.lineTo(-7.05, -0.9);
    g.closePath();
    g.fillStyle = '#5E3E28';
    g.fill();
  } else {
    g.fillStyle = '#3A2618';
    rr(g, -7.35, -6.85, 3.7, 6.0, 0.3);
    g.fill();
    g.fillStyle = '#5E3E28';
    rr(g, -7.05, -6.6, 3.1, 5.7, 0.2);
    g.fill();
    g.strokeStyle = 'rgba(25, 14, 8, 0.6)';
    g.lineWidth = 0.1;
    for (const bx of [-6.3, -5.5, -4.7]) {
      g.beginPath();
      g.moveTo(bx, -6.5);
      g.lineTo(bx, -1.0);
      g.stroke();
    }
    g.fillStyle = 'rgba(20, 36, 90, 0.35)';
    g.fillRect(-7.05, -6.6, 3.1, 5.7);
  }
  // a wreath with a red bow
  g.strokeStyle = '#2F6B52';
  g.lineWidth = 0.42;
  g.beginPath();
  g.arc(open ? -8.0 : -5.5, -4.9, 0.72, 0, TAU);
  g.stroke();
  g.fillStyle = '#B3324A';
  g.beginPath();
  g.arc(open ? -8.0 : -5.5, -4.25, 0.24, 0, TAU);
  g.fill();
  // the step in front of the door
  g.fillStyle = '#F2F6FE';
  rr(g, -7.9, -1.0, 4.8, 0.7, 0.3);
  g.fill();
  // a spruce in the yard with warm lights and a straw star
  g.save();
  g.translate(14.4, 0.1);
  paintSpruce(g, 0.98, true);
  g.restore();
}

// ---------------------------------------------------------------------------
// The game
// ---------------------------------------------------------------------------

export function mount(root, ctx) {
  const calm = !!(ctx && ctx.reducedMotion);
  const elfName = (ctx && ctx.elfName) || 'Nykštukas';
  const assets = (ctx && ctx.assets) || '/blog/assets/advento-kalendorius/';
  const pace = calm ? 0.85 : 1;

  // On a developer's machine only: ?rog-greitis=4 runs the ride four times faster
  // (the same physics, more steps per frame) and ?rog-nuo=5 starts at the fifth part.
  let timeScale = 1;
  let devFrom = 0;
  const host = location.hostname;
  const dev = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  if (dev) {
    const q = new URLSearchParams(location.search);
    timeScale = clamp(Number(q.get('rog-greitis')) || 1, 0.25, 12);
    devFrom = clamp(Math.round(Number(q.get('rog-nuo')) || 0), 0, PARTS.length);
  }

  const saved = ctx && ctx.saved && typeof ctx.saved === 'object' ? ctx.saved : null;
  let best = saved && Number.isFinite(saved.best) ? clamp(Math.round(saved.best), 0, TOTAL) : null;
  let ride = saved && saved.ride === 'keptuve' ? 'keptuve' : 'rogutes';
  let shownRide = ride;

  // ---- the hill ----------------------------------------------------------
  const course = buildCourse(pace);
  const GN = course.n;
  const GH = course.h;
  const GS = course.soft;
  const GB = course.base;
  const GV = course.speed;
  const at = (x) => clamp((x - X0) / GRID, 0, GN - 1.001);
  function groundAt(x) {
    const f = at(x);
    const i = f | 0;
    return GH[i] + (GH[i + 1] - GH[i]) * (f - i);
  }
  function softAt(x) {
    const f = at(x);
    const i = f | 0;
    return GS[i] + (GS[i + 1] - GS[i]) * (f - i);
  }
  const baseSlopeAt = (x) => GB[at(x) | 0];
  const speedAt = (x) => GV[at(x) | 0];
  const slopeAt = (x) => (groundAt(x + 0.75) - groundAt(x - 0.75)) / 1.5;
  const plainAt = (x) => groundAt(x); // away from ramps and the brook the two agree

  const ramps = RAMPS.map((r) => ({ ...r, top: GH[Math.round((r.lip - X0) / GRID)], v: r.v * pace }));
  const pondY = groundAt((POND[0] + POND[1]) / 2);
  const REEDS = [POND[0] - 6, POND[0] - 2.5, POND[1] + 3];
  const BANKS = [POND[0] + 2, POND[1] - 2];
  const STONES = [0, 0.9, 0, 0.75];
  const inRampZone = (xx) => {
    for (let i = 0; i < ramps.length; i += 1) if (xx > ramps[i].lip - ramps[i].len - 8 && xx <= ramps[i].lip) return true;
    return false;
  };

  // the water of the brook fills the bottom of its gully
  const brookY = groundAt(BROOK.x) - 1.5;
  let brookL = BROOK.x;
  let brookR = BROOK.x;
  while (groundAt(brookL - 0.1) > brookY) brookL -= 0.1;
  while (groundAt(brookR + 0.1) > brookY) brookR += 0.1;
  STONES[0] = brookL - 2.6;
  STONES[2] = brookR + 1.8;

  // the flight off a ramp's lip with no tap: the stars hang along it
  function arcOf(r) {
    let x = r.lip;
    let y = r.top;
    let vy = -r.vy;
    const pts = [];
    for (let i = 0; i < 3000; i += 1) {
      x += r.v * STEP;
      vy = Math.min(MAX_FALL, vy + gravity(vy) * STEP);
      y += vy * STEP;
      pts.push(x, y);
      if (y >= groundAt(x)) break;
    }
    return pts;
  }

  const obstacles = OBSTACLES.map(([kind, x], i) => ({
    kind,
    x,
    gy: groundAt(x),
    reach: KIND[kind].reach,
    tall: KIND[kind].tall,
    variant: i % 3,
    hit: false,
    t: -9,
    hx: 0,
    hy: 0,
    hvx: 0,
    hvy: 0,
    hr: 0,
    hvr: 0,
  }));
  const stars = [];
  for (const x of GROUND_STARS) stars.push({ x, y: groundAt(x) - 5, taken: false, kind: 0 });
  for (const o of obstacles) stars.push({ x: o.x, y: o.gy - 14, taken: false, kind: 1 });
  for (const r of ramps) {
    const pts = arcOf(r);
    const dist = pts[pts.length - 2] - r.lip;
    for (let k = 0; k < 5; k += 1) {
      const tx = r.lip + dist * (0.14 + 0.18 * k);
      let j = 0;
      while (j < pts.length - 2 && pts[j] < tx) j += 2;
      stars.push({ x: pts[j], y: pts[j + 1] - 5, taken: false, kind: 2 });
    }
  }
  stars.sort((a, b) => a.x - b.x);
  stars.forEach((s, i) => {
    s.i = i;
  });
  const wood = WOOD.map(([x, k]) => ({ x, k, gy: groundAt(x) }));

  // ---- the box -----------------------------------------------------------
  const timers = new Set();
  let dead = false;
  const later = (fn, ms) => {
    const t = setTimeout(() => {
      timers.delete(t);
      if (!dead) fn();
    }, ms);
    timers.add(t);
    return t;
  };
  const stop = (t) => {
    clearTimeout(t);
    timers.delete(t);
  };

  const elfSrc = `${assets}nykstukas.webp`;
  const box = document.createElement('div');
  box.className = `${NS} is-start${calm ? ' is-calm' : ''}`;
  box.innerHTML = `<canvas class="${NS}__canvas" aria-hidden="true"></canvas>`
    + `<button type="button" class="${NS}__scene" aria-label="Šokti" disabled></button>`
    + `<div class="${NS}__hint" aria-hidden="true" hidden>${HAND_SVG}</div>`
    + `<div class="${NS}__hud">`
    + `<span class="${NS}__face" aria-hidden="true"><img src="${elfSrc}" alt="" decoding="async" /></span>`
    + `<div class="${NS}__way" aria-hidden="true"><span class="${NS}__road"><i class="${NS}__done"></i></span>`
    + `<span class="${NS}__mini">${MINI[ride]}</span><span class="${NS}__home">${HOUSE_SVG}</span></div>`
    + `<p class="${NS}__count"><span class="${NS}__staricon">${STAR_SVG}</span><span class="${NS}__sr">Žvaigždės: </span><b class="${NS}__n">0</b><span class="${NS}__sr"> iš ${TOTAL}</span></p>`
    + `<button type="button" class="${NS}__pause" aria-label="Pauzė">${PAUSE_SVG}</button>`
    + '</div>'
    + `<p class="${NS}__bubble" aria-hidden="true"><span class="${NS}__who"></span><span class="${NS}__line"></span></p>`
    + `<div class="${NS}__start"><div class="${NS}__picks" role="group" aria-label="Kuo leisiesi nuo kalno?">`
    + `<button type="button" class="${NS}__pick" data-ride="rogutes"><canvas class="${NS}__pickart" aria-hidden="true"></canvas><span class="${NS}__pickname">Rogutės</span></button>`
    + `<button type="button" class="${NS}__pick" data-ride="keptuve"><canvas class="${NS}__pickart" aria-hidden="true"></canvas><span class="${NS}__pickname">Keptuvė</span></button>`
    + '</div></div>'
    + `<div class="${NS}__paused" hidden><div class="${NS}__card ${NS}__card--pause">`
    + `<p class="${NS}__cardsay"><img class="${NS}__cardelf" src="${elfSrc}" alt="" decoding="async" /><span>Palauksiu. Kalnas niekur nepabėgs.</span></p>`
    + `<div class="${NS}__btns"><button type="button" class="adv-go ${NS}__resume">Tęsti</button>`
    + `<button type="button" class="${NS}__ghost ${NS}__restart">Iš naujo</button></div>`
    + '</div></div>'
    + `<div class="${NS}__end" hidden><div class="${NS}__card ${NS}__card--end">`
    + `<img class="${NS}__endstar" src="${assets}durys/06.webp" alt="" decoding="async" />`
    + `<h2 class="${NS}__endtitle"></h2>`
    + `<p class="${NS}__record"><span class="${NS}__best"></span><span class="${NS}__new" hidden>Naujas rekordas!</span></p>`
    + `<p class="${NS}__cardsay"><img class="${NS}__cardelf" src="${elfSrc}" alt="" decoding="async" /><span class="${NS}__endline"></span></p>`
    + `<div class="${NS}__btns"><button type="button" class="adv-go ${NS}__again">Dar kartą</button>`
    + `<button type="button" class="${NS}__ghost ${NS}__close">Uždaryti</button></div>`
    + '</div></div>'
    + `<div class="${NS}__veil" aria-hidden="true"></div>`
    + `<p class="${NS}__sr" aria-live="polite"></p>`;
  root.append(box);

  const $ = (sel) => box.querySelector(`.${NS}__${sel}`);
  const cv = $('canvas');
  const g = cv.getContext('2d', { alpha: false });
  const scene = $('scene');
  const hint = $('hint');
  const hud = $('hud');
  const way = $('way');
  const doneBar = $('done');
  const mini = $('mini');
  const nEl = $('n');
  const starIcon = $('staricon');
  const pauseBtn = $('pause');
  const bubble = $('bubble');
  const whoEl = $('who');
  const lineEl = $('line');
  const startEl = $('start');
  const picks = Array.from(box.querySelectorAll(`.${NS}__pick`));
  const pausedEl = $('paused');
  const endEl = $('end');
  const live = box.querySelector(`p.${NS}__sr[aria-live]`);
  whoEl.textContent = elfName;

  // ---- the picture of the elf --------------------------------------------
  const elfImg = new Image();
  elfImg.decoding = 'async';
  let elfReady = false;
  elfImg.addEventListener('load', () => {
    if (dead) return;
    elfReady = true;
    art.elf = null;
    needArt = true;
    wake();
  });
  elfImg.src = elfSrc;

  // ---- sizes -------------------------------------------------------------
  let W = 0;
  let H = 0;
  let dpr = 1;
  let s = 10; // css px per unit
  let S = 10; // device px per unit
  let VW = 100;
  let VH = 60;
  let anchorY = 0.6;
  let topU = 8;
  let horizon = 0;
  let band = 0;
  let bankDrop = 10; // how far below the hill the near bank of snow starts (u)
  let flyTX = 0;
  let flyTY = 0;
  let wayW = 0;
  let needLayout = true;
  let needArt = true;
  const art = {};

  // ---- the state of the ride ---------------------------------------------
  let phase = 'start'; // start | ride | arrived | end
  let paused = false;
  let T = 0; // the clock of the world, in seconds
  let rideT0 = 0;
  let endPan = 0;
  let endHouseU = 36; // where the house stands in the view at the end (u from the left)
  let cheerAcc = 0;
  let x = START_X;
  let y = groundAt(START_X);
  let v = 0;
  let vy = 0;
  let onGround = true;
  let since = 0; // seconds since the runners left the snow
  let airKind = '';
  let airJumped = false;
  let buf = 9; // seconds since a tap that waits for the snow
  let ang = 0;
  let spin = 0;
  let spinT = 0;
  let spinDur = 0;
  let sq = 0;
  let sqv = 0;
  let wob = 0;
  let slow = 0;
  let camX = 0;
  let camY = 0;
  let px = x;
  let py = y;
  let pang = 0;
  let pcamX = 0;
  let pcamY = 0;
  let count = 0;
  let shown = 0;
  let jumps = 0;
  let teach = 0; // 0 not yet, 1 waiting for the first jump, 2 learned
  let taught = false;
  let part = 0;
  let obFrom = 0;
  let stFrom = 0;
  let doorT = 0;
  let shake = 0;
  let lastPress = -1;
  let hintOn = false;
  let wayP = -1;
  let raf = 0;
  let lastNow = 0;
  let acc = 0;
  let sayTimer = 0;
  let cheer = 0;
  let frameCamX = 0;
  let worldOX = 0;
  let worldOY = 0;

  // runner tracks: a ring of points (NaN breaks the line where the sledge flew)
  const TRK = 640;
  const trk = new Float32Array(TRK * 2);
  let trkW = 0;
  let trkN = 0;
  let trkLast = -1e9;

  // particles: snow puffs, spray, golden glints, ice dust
  const PN = 280;
  const pX = new Float32Array(PN);
  const pY = new Float32Array(PN);
  const pVX = new Float32Array(PN);
  const pVY = new Float32Array(PN);
  const pLife = new Float32Array(PN);
  const pMax = new Float32Array(PN);
  const pSize = new Float32Array(PN);
  const pKind = new Uint8Array(PN);
  let pNext = 0;

  // stars flying to the counter
  const FN = 14;
  const fX = new Float32Array(FN);
  const fY = new Float32Array(FN);
  const fT = new Float32Array(FN).fill(-1);

  // snowfall over everything (device px)
  const SN = calm ? 22 : 74;
  const sX = new Float32Array(SN);
  const sY = new Float32Array(SN);
  const sZ = new Float32Array(SN);
  const sPh = new Float32Array(SN);
  const sK = new Uint8Array(SN);
  const snowRnd = rng(1214);
  for (let i = 0; i < SN; i += 1) {
    sX[i] = snowRnd();
    sY[i] = snowRnd();
    sZ[i] = 0.35 + snowRnd() * 0.95;
    sPh[i] = snowRnd() * TAU;
    sK[i] = sZ[i] > 1.05 ? 2 : sZ[i] > 0.7 ? 1 : 0;
  }
  let snowInit = false;

  // ---- words ---------------------------------------------------------------
  function announce(text) {
    live.textContent = text;
  }

  function say(text, hold) {
    lineEl.textContent = text;
    bubble.classList.add('is-on');
    if (!calm) bubble.animate([{ transform: 'scale(0.86)', opacity: 0.4 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.34,1.5,.6,1)' });
    announce(text);
    stop(sayTimer);
    if (!hold) sayTimer = later(() => bubble.classList.remove('is-on'), 2300 + text.length * 30);
  }

  // ---- particles -----------------------------------------------------------
  function emit(kind, ex, ey, evx, evy, life, size) {
    const i = pNext;
    pNext = (pNext + 1) % PN;
    pX[i] = ex;
    pY[i] = ey;
    pVX[i] = evx;
    pVY[i] = evy;
    pLife[i] = life;
    pMax[i] = life;
    pSize[i] = size;
    pKind[i] = kind;
  }

  function puff(ex, ey, n, power) {
    const k = calm ? Math.ceil(n * 0.3) : n;
    for (let i = 0; i < k; i += 1) {
      const a = -Math.PI * (0.1 + Math.random() * 0.8);
      const sp = power * (0.4 + Math.random() * 0.8);
      emit(0, ex + (Math.random() - 0.5) * 2, ey - Math.random() * 1.5, Math.cos(a) * sp, Math.sin(a) * sp, 0.5 + Math.random() * 0.5, 0.8 + Math.random() * 1.3);
    }
  }

  function glints(ex, ey, n) {
    const k = calm ? Math.ceil(n * 0.35) : n;
    for (let i = 0; i < k; i += 1) {
      const a = Math.random() * TAU;
      const sp = 4 + Math.random() * 9;
      emit(1, ex, ey, Math.cos(a) * sp, Math.sin(a) * sp - 3, 0.45 + Math.random() * 0.4, 0.5 + Math.random() * 0.6);
    }
  }

  // ---- the ride -------------------------------------------------------------
  function partAt(xx) {
    let k = 0;
    for (let i = 0; i < PARTS.length; i += 1) if (xx >= PARTS[i].at) k = i;
    return k;
  }

  function startSpin(d) {
    if (ride !== 'keptuve' || calm) return;
    spinT = 0;
    spinDur = d;
  }

  function jump() {
    onGround = false;
    since = 0;
    airKind = 'jump';
    airJumped = true;
    vy = -JUMP_V;
    buf = 9;
    sqv -= 7;
    jumps += 1;
    puff(x - 3, y, 5, 9);
    startSpin(0.62);
    if (jumps === 1) say(LINES.first[ride]);
  }

  function press() {
    if (phase !== 'ride' || paused) return;
    lastPress = performance.now();
    if (teach === 1) {
      teach = 2;
      taught = true;
      hideHint();
      v = Math.max(v, 27);
    }
    if (x > STOP_X - END_GLIDE) {
      // the last glide to the house: the sledge only bobs, it stays on the snow
      sqv += 4;
      return;
    }
    if (onGround) {
      if (inRampZone(x)) {
        // the ramp is about to throw the sledge: the tap makes the throw bigger
        buf = 0;
        sqv += 5;
        return;
      }
      jump();
    } else if (since < COYOTE && !airJumped) {
      airJumped = true;
      if (airKind === 'ramp') vy -= RAMP_BONUS;
      else {
        vy = -JUMP_V;
        jumps += 1;
        startSpin(0.62);
      }
    } else {
      buf = 0;
    }
  }

  function launch(r) {
    onGround = false;
    since = 0;
    airKind = 'ramp';
    airJumped = false;
    y = r.top;
    v = r.v;
    vy = -r.vy;
    if (buf < 0.6) {
      vy -= RAMP_BONUS;
      airJumped = true;
      buf = 9;
    }
    puff(x - 1, y, 8, 12);
    startSpin(0.9);
  }

  function land(gy) {
    const sl = slopeAt(x);
    const impact = vy - sl * v;
    y = gy;
    onGround = true;
    vy = sl * v;
    if (spinDur > 0 && spinT < spinDur) spinT = spinDur;
    const k = clamp(impact / 60, 0, 1.5);
    sqv += k * 9;
    if (impact > 22) {
      puff(x - 2, y, Math.round(4 + k * 10), 6 + k * 10);
      if (!calm) shake = Math.max(shake, k * 4.5);
      for (let i = 0; i < (calm ? 2 : 6); i += 1) emit(3, x + 4 + Math.random() * 3, y - 0.3, 6 + Math.random() * 10, -4 - Math.random() * 8, 0.5, 0.5);
    }
    if (buf < BUFFER && x <= STOP_X - END_GLIDE) {
      if (inRampZone(x)) return; // kept for the lip
      jump();
    }
  }

  function hit(o) {
    o.hit = true;
    o.t = T;
    v = teach === 1 ? 10 : v * 0.5;
    slow = 0.45;
    wob = 1;
    sqv += 4;
    if (teach === 1) {
      teach = 2;
      taught = true;
      hideHint();
    }
    puff(o.x, o.gy - (o.kind === 'drift' ? 2 : 3), 14, 11);
    if (o.kind === 'spruce') {
      for (let i = 0; i < (calm ? 3 : 10); i += 1) emit(0, o.x + (Math.random() - 0.5) * 4, o.gy - 3 - Math.random() * 4, (Math.random() - 0.5) * 4, -2 - Math.random() * 3, 0.9, 0.5 + Math.random() * 0.6);
      say(pick(LINES.spruce));
    } else if (o.kind === 'snowman') {
      o.hx = o.x + 0.15;
      o.hy = o.gy + 0.5 - 6.65;
      o.hvx = calm ? 3 : 9 + v * 0.3;
      o.hvy = calm ? 0 : -16;
      o.hvr = calm ? 1 : 7;
      say(LINES.snowman);
    } else {
      say(pick(LINES.drift));
    }
    if (!calm) shake = Math.max(shake, 2.5);
  }

  function take(st) {
    st.taken = true;
    count += 1;
    glints(st.x, st.y, 10);
    const sx = (st.x - camX) * S;
    const sy = (st.y - camY) * S;
    if (calm) {
      shown = count;
      paintCount();
      return;
    }
    for (let i = 0; i < FN; i += 1) {
      if (fT[i] < 0) {
        fX[i] = sx;
        fY[i] = sy;
        fT[i] = 0;
        return;
      }
    }
    shown += 1;
    paintCount();
  }

  function paintCount() {
    nEl.textContent = String(shown);
    if (!calm) nEl.animate([{ transform: 'scale(1.45)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.34,1.5,.6,1)' });
    else nEl.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 300 });
  }

  function track() {
    if (Math.abs(x - trkLast) < 0.6) return;
    trkLast = x;
    trk[trkW * 2] = x;
    trk[trkW * 2 + 1] = y;
    trkW = (trkW + 1) % TRK;
    if (trkN < TRK) trkN += 1;
  }

  function trackBreak() {
    trk[trkW * 2] = NaN;
    trk[trkW * 2 + 1] = NaN;
    trkW = (trkW + 1) % TRK;
    if (trkN < TRK) trkN += 1;
    trkLast = -1e9;
  }

  const teachX = OBSTACLES[0][1] - 14;

  function stepRide(dt) {
    const x0 = x;
    since += dt;
    buf += dt;
    if (onGround) {
      let target = speedAt(x) + (slopeAt(x) - baseSlopeAt(x)) * 35;
      let rate = target > v ? 0.9 : 1.8;
      if (x > POND[0] && x < POND[1]) rate = target > v ? 1.6 : 0.5;
      if (slow > 0) {
        slow -= dt;
        target *= 0.55;
      }
      if (teach === 0 && x > teachX - 60) {
        teach = jumps > 0 ? 2 : 1;
      }
      if (teach === 1) {
        target = clamp((teachX + 6 - x) * 0.55, 0.5, target);
        rate = 3;
        if (!hintOn && x > teachX - 20) showHint();
      }
      v += (target - v) * (1 - Math.exp(-rate * dt));
      if (x > STOP_X - 260) {
        const cap = Math.sqrt(2 * DECEL * Math.max(0, STOP_X - x));
        if (v > cap) v = cap;
      }
    }
    x += v * dt;
    if (onGround) {
      let thrown = null;
      for (let i = 0; i < ramps.length; i += 1) if (x0 <= ramps[i].lip && x > ramps[i].lip) thrown = ramps[i];
      if (thrown) {
        trackBreak();
        launch(thrown);
      } else {
        const gy = groundAt(x);
        const fall = y + vy * dt + 0.5 * G_DOWN * dt * dt;
        if (gy > fall + 0.02) {
          // the snow falls away faster than the sledge (a crest or the brook's bank)
          onGround = false;
          since = 0;
          airKind = 'drop';
          airJumped = false;
          vy += G_DOWN * dt;
          y = fall;
          trackBreak();
        } else {
          vy = (gy - y) / dt;
          y = gy;
          track();
        }
      }
    } else {
      vy = Math.min(MAX_FALL, vy + gravity(vy) * dt);
      y += vy * dt;
      const gy = groundAt(x);
      if (y >= gy) land(gy);
    }
    // what the runners meet
    for (let i = obFrom; i < obstacles.length; i += 1) {
      const o = obstacles[i];
      if (o.x - o.reach > x) break;
      if (o.x + o.reach < x) {
        if (i === obFrom) obFrom += 1;
        continue;
      }
      if (!o.hit && y > o.gy - o.tall) hit(o);
    }
    for (let i = stFrom; i < stars.length; i += 1) {
      const st = stars[i];
      if (st.x - 3.6 > x) break;
      if (st.x + 3.6 < x) {
        if (i === stFrom) stFrom += 1;
        continue;
      }
      if (!st.taken && st.y > y - 13 && st.y < y + 2) take(st);
    }
    // the parts of the hill and what the elf says about them
    const k = partAt(x);
    if (k !== part) {
      part = k;
      const key = PARTS[k].key;
      if (LINES[key] && typeof LINES[key] === 'string') say(LINES[key]);
    }
    // snow spray behind the runners
    if (onGround && v > 6) {
      const ice = x > POND[0] && x < POND[1];
      const chance = (calm ? 0.12 : 0.55) * Math.min(1, v / 40);
      if (Math.random() < chance) emit(ice ? 3 : 2, x - 5.6, y - 0.2, -v * 0.25 - Math.random() * 4, -3 - Math.random() * 6, 0.45, ice ? 0.45 : 0.6 + Math.random() * 0.5);
    }
    // the end of the hill (always on the snow, never in the air)
    if (!onGround && x > STOP_X - 0.05) {
      x = STOP_X - 0.05;
      v = 0;
    }
    if (onGround && (x >= STOP_X - 0.05 || (x > STOP_X - 4 && v < 0.3))) arrive();
  }

  function arrive() {
    phase = 'arrived';
    v = 0;
    scene.disabled = true;
    box.classList.remove('is-ride');
    box.classList.add('is-arrived');
    sqv += 6;
    puff(x + 5.5, y - 1, 18, 9);
    say(LINES.arrive, true);
    // on a developer's machine the length of the ride is left on the box, for tuning
    if (dev) box.dataset.rogLaikas = (T - rideT0).toFixed(1);
    later(finish, calm ? 1400 : 1900);
  }

  function step(dt) {
    pcamX = camX;
    pcamY = camY;
    px = x;
    py = y;
    pang = ang;
    T += dt;
    if (phase === 'ride') stepRide(dt);
    if (phase === 'arrived' || phase === 'end') doorT = Math.min(1, doorT + dt / 0.9);
    // the look of the rider: tilt, spin, squash and wobble
    let target = onGround ? Math.atan(slopeAt(x)) : clamp(Math.atan2(vy, Math.max(v, 1)) * 0.55, -0.45, 0.55);
    if (phase === 'start') target = Math.atan(slopeAt(x));
    else if (calm && !onGround) target = ang; // calm: no tipping in the air
    ang += (target - ang) * (1 - Math.exp(-12 * dt));
    if (spinDur > 0) {
      spinT += dt;
      if (spinT >= spinDur) {
        spinDur = 0;
        spin = 0;
      } else {
        const t = spinT / spinDur;
        spin = smooth(t) * TAU;
      }
    }
    sqv += (-140 * sq - 11 * sqv) * dt;
    sq += sqv * dt;
    sq = clamp(sq, -0.6, 0.8);
    wob = Math.max(0, wob - dt * 1.6);
    // the snowman's head, once knocked off, rolls away
    for (let i = 0; i < obstacles.length; i += 1) {
      const o = obstacles[i];
      if (o.kind !== 'snowman' || !o.hit) continue;
      const gy = groundAt(o.hx) - 1.05;
      if (o.hy < gy || o.hvy < 0) {
        o.hvy += 60 * dt;
        o.hy += o.hvy * dt;
        if (o.hy > gy) {
          o.hy = gy;
          o.hvy = Math.abs(o.hvy) > 6 ? -Math.abs(o.hvy) * 0.35 : 0;
        }
      } else {
        o.hy = gy;
      }
      o.hx += o.hvx * dt;
      o.hvx *= Math.exp(-1.2 * dt);
      o.hr += (o.hvx / 1.05) * dt;
    }
    // the camera
    const ax = 0.2 + 0.08 * smooth(clamp((x - (STOP_X - 170)) / 170, 0, 1));
    camX = x - ax * VW;
    // at the house the camera settles so that the end card leaves the house in view
    if (phase === 'arrived' || phase === 'end') {
      endPan = Math.min(1, endPan + dt / 1.6);
      camX += (HOUSE_X - endHouseU - camX) * smooth(endPan);
    }
    let cy = softAt(x) - anchorY * VH;
    const topOfElf = y - 13.5;
    if (topOfElf < cy + topU) cy = topOfElf - topU;
    if (phase === 'start' || camY === 0) camY = cy;
    else camY += (cy - camY) * (1 - Math.exp(-5 * dt));
    if (shake > 0) shake = Math.max(0, shake - dt * 14);
  }

  // ---- the hint: a hand tapping the scene ---------------------------------
  function placeHint() {
    if (!hintOn) return;
    // in the open air ahead of the hat, above the drift
    const hx = clamp((x - camX + 11) * s, 40, W - 40);
    const hy = clamp((y - camY - 20) * s, 70, H - 90);
    hint.style.setProperty('--hx', `${Math.round(hx)}px`);
    hint.style.setProperty('--hy', `${Math.round(hy)}px`);
    hint.style.setProperty('--hs', `${Math.round(clamp(s * 7, 54, 84))}px`);
  }

  function showHint() {
    hintOn = true;
    hint.hidden = false;
    placeHint();
    say(LINES.teach, true);
  }

  function hideHint() {
    if (!hintOn) return;
    hintOn = false;
    hint.hidden = true;
    bubble.classList.remove('is-on');
  }

  // ---- layout ---------------------------------------------------------------
  function layout() {
    needLayout = false;
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (w < 40 || h < 40) return false;
    W = w;
    H = h;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    const aspect = W / H;
    const wantVW = aspect <= 0.62 ? 76 : aspect >= 1.35 ? 100 : 76 + ((aspect - 0.62) / (1.35 - 0.62)) * 24;
    s = Math.min(W / wantVW, H / 44);
    S = s * dpr;
    VW = W / s;
    VH = H / s;
    anchorY = aspect < 0.9 ? 0.67 : H < 420 ? 0.62 : 0.6;
    const anchor = anchorY * H;
    horizon = anchor - clamp(18 * s, 0.32 * anchor, 0.44 * anchor);
    band = anchor - horizon;
    bankDrop = 9 + clamp((VH * (1 - anchorY) - 20) * 0.2, 0, 8);
    // The end card stands at the right (or, upright, at the top); the camera then
    // puts the house in the free space beside it, the elf at least 9 u from the edge.
    const tallBox = aspect < 0.9;
    const padR = clamp(W * 0.05, 16, 64);
    const cardW = Math.round(tallBox ? Math.min(400, W - 32) : Math.min(400, W - 2 * padR, Math.max(300, W * 0.44)));
    endHouseU = tallBox ? 0.6 * VW : Math.max(30, (W - padR - cardW - 10) / s - 16);
    box.style.setProperty('--rog-card', `${cardW}px`);
    // the toys to choose from wait to the right of the rider
    box.style.setProperty('--rog-left', `${Math.round(0.2 * W + 10 * s)}px`);
    box.classList.toggle('is-tall', aspect < 0.9);
    box.classList.toggle('is-low', H < 420);
    box.classList.toggle('is-narrow', W < 560);
    const rb = box.getBoundingClientRect();
    const hr = hud.getBoundingClientRect();
    topU = (hr.bottom - rb.top + 6) / s;
    const si = starIcon.getBoundingClientRect();
    flyTX = (si.left + si.width / 2 - rb.left) * dpr;
    flyTY = (si.top + si.height / 2 - rb.top) * dpr;
    wayW = Math.max(0, way.clientWidth - mini.offsetWidth - 22);
    wayP = -1;
    if (!snowInit) {
      snowInit = true;
      for (let i = 0; i < SN; i += 1) {
        sX[i] *= cv.width;
        sY[i] *= cv.height;
      }
    } else {
      for (let i = 0; i < SN; i += 1) {
        sX[i] %= cv.width;
        sY[i] %= cv.height;
      }
    }
    needArt = true;
    placeHint();
    return true;
  }

  // ---- pictures, painted once per size --------------------------------------
  function sprite(wu, hu, axu, ayu, paint) {
    const c = canvas(wu * S, hu * S);
    const cg = c.getContext('2d');
    cg.setTransform(S, 0, 0, S, axu * S, ayu * S);
    paint(cg);
    return { c, ax: axu, ay: ayu, w: c.width / S, h: c.height / S };
  }

  function buildArt() {
    needArt = false;
    const Wd = cv.width;
    const Hd = cv.height;
    const hz = horizon * dpr;
    const an = anchorY * Hd;
    const b = band * dpr;
    const tall = W / H < 0.9;
    // the sky
    const sky = canvas(Wd, Hd);
    const k = sky.getContext('2d');
    const sg = k.createLinearGradient(0, 0, 0, Hd);
    const f = clamp(hz / Hd, 0.2, 0.8);
    sg.addColorStop(0, '#050C26');
    sg.addColorStop(f * 0.45, '#0B1A44');
    sg.addColorStop(f * 0.82, '#1A3673');
    sg.addColorStop(f, '#4769B0');
    sg.addColorStop(Math.min(1, f + 0.08), '#7C9AD6');
    sg.addColorStop(1, '#8FA9DE');
    k.fillStyle = sg;
    k.fillRect(0, 0, Wd, Hd);
    const r = rng(77);
    const nStars = Math.round((Wd * hz) / (dpr * dpr * 4200));
    art.twinkle = [];
    for (let i = 0; i < nStars; i += 1) {
      const sx = r() * Wd;
      const sy = Math.pow(r(), 1.4) * hz * 0.92;
      const sz = (0.5 + r() * 0.9) * dpr;
      k.globalAlpha = 0.3 + r() * 0.6;
      k.fillStyle = '#F4F7FC';
      k.beginPath();
      k.arc(sx, sy, sz, 0, TAU);
      k.fill();
      if (i % 9 === 0 && art.twinkle.length < 16) art.twinkle.push(sx, sy, 1.6 + r() * 1.6, r() * TAU);
    }
    k.globalAlpha = 1;
    // the moon
    // the moon sits clear of the HUD; on a low screen it rests on the far hills
    const low = H < 420;
    const mr = (tall ? W * 0.11 : low ? H * 0.08 : Math.min(H * 0.075, W * 0.055)) * dpr;
    const mx = Wd * (tall ? 0.73 : low ? 0.62 : 0.78);
    const my = tall ? Math.max(hz * 0.47, mr + 128 * dpr) : low ? Math.max(hz - b * 0.3 - mr * 0.35, mr + 56 * dpr) : Math.max(hz * 0.5, mr + 66 * dpr);
    const halo = k.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 4.2);
    halo.addColorStop(0, 'rgba(226, 234, 255, 0.34)');
    halo.addColorStop(0.35, 'rgba(160, 186, 240, 0.14)');
    halo.addColorStop(1, 'rgba(124, 154, 214, 0)');
    k.fillStyle = halo;
    k.fillRect(mx - mr * 4.2, my - mr * 4.2, mr * 8.4, mr * 8.4);
    const disc = k.createRadialGradient(mx + mr * 0.28, my - mr * 0.3, mr * 0.1, mx, my, mr);
    disc.addColorStop(0, '#FFFEF7');
    disc.addColorStop(0.62, '#F0F3FA');
    disc.addColorStop(1, '#CFD9EE');
    k.fillStyle = disc;
    k.beginPath();
    k.arc(mx, my, mr, 0, TAU);
    k.fill();
    art.moonX = mx;
    art.moonR = mr;
    k.fillStyle = 'rgba(160, 178, 214, 0.32)';
    for (const [cx, cy, cr] of [[-0.32, -0.18, 0.2], [0.18, 0.26, 0.15], [0.3, -0.34, 0.1], [-0.1, 0.42, 0.09], [-0.45, 0.25, 0.08]]) {
      k.beginPath();
      k.ellipse(mx + cx * mr, my + cy * mr, cr * mr, cr * mr * 0.85, 0, 0, TAU);
      k.fill();
    }
    // a pale band of light along the horizon
    const hb = k.createRadialGradient(Wd * 0.62, hz + b * 0.2, 0, Wd * 0.62, hz + b * 0.2, Wd * 0.75);
    hb.addColorStop(0, 'rgba(176, 198, 240, 0.32)');
    hb.addColorStop(1, 'rgba(176, 198, 240, 0)');
    k.fillStyle = hb;
    k.fillRect(0, 0, Wd, Hd);
    art.sky = sky;

    // the layers behind the hill, as tiles that wrap
    const TW = Math.ceil(Math.max(Wd * 1.3, b * 7.5));
    const layer = (y0, y1, p, paint, fill) => {
      const c = canvas(TW, y1 - y0);
      const cg = c.getContext('2d');
      paint(cg, TW, y1 - y0);
      return { c, y0, p, fill };
    };
    const sine = (x0, k1, ph) => Math.sin((TAU * k1 * x0) / TW + ph);
    // far hills, two hazy ranges
    art.far = layer(hz - b * 0.45, hz + b * 0.5, 0.04, (cg, tw, th) => {
      const o = b * 0.45;
      ridge(cg, tw, th, (xx) => o - b * (0.2 + 0.08 * sine(xx, 2, 0.4) + 0.05 * sine(xx, 5, 1.9) + 0.025 * sine(xx, 11, 0.7) + 0.012 * sine(xx, 23, 2.4)), '#3F60A7', '#34559C', 'rgba(205, 220, 250, 0.3)');
      ridge(cg, tw, th, (xx) => o - b * (0.06 + 0.05 * sine(xx, 3, 2.2) + 0.035 * sine(xx, 7, 0.3) + 0.012 * sine(xx, 17, 1.1)), '#2F5094', '#244383', 'rgba(190, 210, 245, 0.35)');
    });
    // the dark line of the forest
    art.forest = layer(hz - b * 0.2, hz + b * 0.62, 0.1, (cg, tw, th) => {
      const o = b * 0.2;
      const base = (xx) => o + b * (0.18 + 0.05 * sine(xx, 2, 1.1) + 0.03 * sine(xx, 7, 0.2));
      const tr = rng(31);
      for (let xx = 0; xx < tw; xx += b * (0.028 + tr() * 0.04)) {
        // the wood thins out here and there into clearings
        const dense = 0.5 + 0.5 * sine(xx, 3, 0.8);
        if (tr() > 0.25 + dense * 0.75) continue;
        const hh = b * (0.07 + tr() * 0.1 + dense * 0.08);
        for (const off of [0, -tw, tw]) silhouette(cg, xx + off, base(xx) + b * 0.04, hh, '#10265A', 'rgba(168, 190, 232, 0.55)');
      }
      ridge(cg, tw, th, base, '#152F67', '#0F2457', 'rgba(150, 175, 225, 0.25)');
    });
    // the village: warm windows and chimney smoke
    const chimneys = [];
    art.village = layer(hz + b * 0.02, hz + b * 0.98, 0.2, (cg, tw, th) => {
      const o = -b * 0.02;
      const field = (xx) => o + b * (0.44 + 0.03 * sine(xx, 1, 0.6) + 0.018 * sine(xx, 3, 2));
      const vr = rng(52);
      const spots = [0.06, 0.13, 0.2, 0.36, 0.5, 0.58, 0.66, 0.75, 0.83, 0.93];
      for (let i = 0; i < spots.length; i += 1) {
        const hx = spots[i] * tw + (vr() - 0.5) * b * 0.05;
        const church = i === 6;
        const hw = b * (church ? 0.13 : 0.1 + vr() * 0.06);
        if (vr() < 0.6) silhouette(cg, hx - hw * 0.75 - b * 0.03, field(hx) + b * 0.03, b * (0.12 + vr() * 0.1), '#17305F', 'rgba(190, 208, 240, 0.55)');
        cottage(cg, hx, field(hx) + b * 0.03, hw, church, vr, chimneys);
      }
      ridge(cg, tw, th, field, '#9AB0DE', '#6F8AC4', 'rgba(236, 243, 255, 0.75)');
      // warm light spilling onto the snow below the windows
      for (let i = 0; i < chimneys.length; i += 2) {
        const gx = chimneys[i];
        const gl = cg.createRadialGradient(gx, field(gx) + b * 0.05, 0, gx, field(gx) + b * 0.05, b * 0.12);
        gl.addColorStop(0, 'rgba(255, 205, 120, 0.28)');
        gl.addColorStop(1, 'rgba(255, 205, 120, 0)');
        cg.fillStyle = gl;
        cg.fillRect(gx - b * 0.12, field(gx), b * 0.24, b * 0.17);
      }
      // little fences along the field
      cg.strokeStyle = 'rgba(52, 70, 120, 0.55)';
      cg.lineWidth = Math.max(1, b * 0.006);
      for (let xx = b * 0.4; xx < tw; xx += b * 1.1) {
        for (let j = 0; j < 6; j += 1) {
          const fx = xx + j * b * 0.035;
          const fy = field(fx) + b * 0.035;
          cg.beginPath();
          cg.moveTo(fx, fy);
          cg.lineTo(fx, fy - b * 0.035);
          cg.stroke();
        }
      }
    });
    art.chimneys = chimneys;
    // snowy hills nearer by, with a few spruces
    art.mid = layer(hz + b * 0.36, hz + b * 1.32, 0.42, (cg, tw, th) => {
      const o = -b * 0.36;
      const crest = (xx) => o + b * (0.8 + 0.08 * sine(xx, 2, 0.3) + 0.045 * sine(xx, 5, 1.9) + 0.015 * sine(xx, 13, 0.4));
      const mr2 = rng(64);
      for (let i = 0; i < 11; i += 1) {
        const tx = mr2() * tw;
        const hh = b * (0.12 + mr2() * 0.12);
        for (const off of [0, -tw, tw]) silhouette(cg, tx + off, crest(tx) + b * 0.05, hh, '#1A3A5E', 'rgba(232, 240, 252, 0.85)');
      }
      ridge(cg, tw, th, crest, '#B9CBEB', '#8199CF', 'rgba(240, 246, 255, 0.85)');
    }, '#8199CF');

    // the snow of the hill itself, lit from above
    const hill = g.createLinearGradient(0, an - b * 0.5, 0, Hd);
    hill.addColorStop(0, '#F7FAFF');
    hill.addColorStop(0.35, '#E3EBF8');
    hill.addColorStop(1, '#AEC2E8');
    art.hill = hill;
    // the ice mirrors the sky: pale far away, deeper blue close by
    const ice = g.createLinearGradient(0, an - S, 0, an + 6.5 * S);
    ice.addColorStop(0, '#E4F0FF');
    ice.addColorStop(0.3, '#A8C6EE');
    ice.addColorStop(1, '#4A6FB3');
    art.ice = ice;
    // the bank of snow nearest to us, in the blue shade
    const bank = g.createLinearGradient(0, an + (bankDrop - 3) * S, 0, Hd);
    bank.addColorStop(0, '#D4E0F4');
    bank.addColorStop(0.18, '#A9BCE3');
    bank.addColorStop(1, '#7189C3');
    art.bank = bank;
    // the moon again, broken up on the ice
    art.reflect = (() => {
      const rw = Math.max(8, Math.round(mr * 1.5));
      const rh = Math.max(16, Math.round(7 * S));
      const c = canvas(rw, rh);
      const cg = c.getContext('2d');
      cg.translate(rw / 2, rh * 0.35);
      cg.scale(1, rh / rw);
      const rg = cg.createRadialGradient(0, 0, 0, 0, 0, rw / 2);
      rg.addColorStop(0, 'rgba(255, 252, 240, 0.8)');
      rg.addColorStop(0.45, 'rgba(236, 242, 255, 0.35)');
      rg.addColorStop(1, 'rgba(220, 232, 255, 0)');
      cg.fillStyle = rg;
      cg.fillRect(-rw / 2, -rw / 2, rw, rw);
      return c;
    })();
    const water = g.createLinearGradient(0, an - 0.1 * Hd, 0, an + 0.3 * Hd);
    water.addColorStop(0, '#2A4E92');
    water.addColorStop(1, '#0B1A42');
    art.water = water;

    // sprites in world units
    art.star = sprite(6.6, 6.6, 3.3, 3.3, (cg) => paintStar(cg, 2.25));
    art.drift = [[10.4, 3.6, 0.12], [11.6, 4.1, -0.1], [9.6, 3.4, 0.2]].map(([w, h, l], i) => sprite(w + 2.6, h + 3, w / 2 + 1.3, h + 0.8, (cg) => paintDrift(cg, w, h, l, 11 + i)));
    art.spruce = [0.82, 0.9, 0.98].map((kk) => sprite(7.6 * kk, 9.6 * kk + 1, 4.4 * kk, 8.7 * kk + 0.2, (cg) => paintSpruce(cg, kk, false)));
    // the same spruces a little further away: bluer in the moonlight
    art.spruceFar = [0.82, 0.9, 0.98].map((kk) => sprite(7.6 * kk, 9.6 * kk + 1, 4.4 * kk, 8.7 * kk + 0.2, (cg) => {
      paintSpruce(cg, kk, false);
      cg.globalCompositeOperation = 'source-atop';
      cg.fillStyle = 'rgba(46, 74, 140, 0.32)';
      cg.fillRect(-10, -12, 20, 14);
    }));
    art.snowman = sprite(8, 8.6, 3.8, 7.6, paintSnowman);
    art.head = sprite(4.6, 3.6, 1.4, 2.0, paintHead);
    art.houseShut = sprite(37, 23, 19, 20.6, (cg) => paintHouse(cg, false));
    art.houseOpen = sprite(37, 23, 19, 20.6, (cg) => paintHouse(cg, true));
    art.pool = sprite(26, 5, 18, 2.2, (cg) => {
      cg.scale(1, 0.18);
      const pg = cg.createRadialGradient(-5, 0, 0, -5, 0, 12);
      pg.addColorStop(0, 'rgba(255, 214, 140, 0.75)');
      pg.addColorStop(0.5, 'rgba(255, 196, 110, 0.3)');
      pg.addColorStop(1, 'rgba(255, 196, 110, 0)');
      cg.fillStyle = pg;
      cg.fillRect(-18, -12, 26, 24);
    });
    art.reeds = sprite(5, 6.5, 2.2, 5.6, (cg) => {
      cg.lineCap = 'round';
      for (const [rx, rh, lean] of [[-1.2, 4.2, -0.25], [0, 5.2, 0.1], [1.1, 3.6, 0.35]]) {
        cg.strokeStyle = '#3A3A2A';
        cg.lineWidth = 0.2;
        cg.beginPath();
        cg.moveTo(rx, 0.5);
        cg.quadraticCurveTo(rx + lean * 0.5, -rh * 0.5, rx + lean, -rh);
        cg.stroke();
        cg.fillStyle = '#6B4128';
        rr(cg, rx + lean - 0.26, -rh + 0.2, 0.52, 1.5, 0.26);
        cg.fill();
        cg.fillStyle = '#F4F8FF';
        rr(cg, rx + lean - 0.3, -rh + 0.05, 0.6, 0.42, 0.2);
        cg.fill();
      }
    });
    // dry straw-coloured grass poking out of the near bank
    art.tuft = sprite(6, 6.4, 3, 5.6, (cg) => {
      cg.lineCap = 'round';
      const blades = [[-1.5, 3.1, -1.1], [-0.8, 4.4, -0.5], [-0.1, 5.1, 0.05], [0.5, 4.0, 0.6], [1.2, 3.2, 1.2], [0.1, 3.6, -0.3], [-1.0, 2.4, -0.2]];
      for (let i = 0; i < blades.length; i += 1) {
        const [bx, bh, lean] = blades[i];
        cg.strokeStyle = i % 3 === 0 ? '#A57A35' : i % 3 === 1 ? '#D6AE59' : '#C29444';
        cg.lineWidth = 0.26;
        cg.beginPath();
        cg.moveTo(bx, 0.3);
        cg.quadraticCurveTo(bx + lean * 0.2, -bh * 0.6, bx + lean, -bh);
        cg.stroke();
      }
      cg.fillStyle = '#E3C47E';
      for (const [hx, hy, ha] of [[-0.75, -4.3, -0.15], [0.05, -5.0, 0.05], [0.95, -3.0, 0.35]]) {
        cg.save();
        cg.translate(hx, hy);
        cg.rotate(ha);
        cg.beginPath();
        cg.ellipse(0, 0, 0.26, 0.7, 0, 0, TAU);
        cg.fill();
        cg.restore();
      }
      cg.fillStyle = '#EEF4FE';
      cg.beginPath();
      cg.ellipse(0, 0.35, 2.3, 0.75, 0, Math.PI, TAU);
      cg.fill();
    });
    art.fence = sprite(9, 4.6, 0.6, 4.0, (cg) => {
      for (const fx of [0, 3.6, 7.2]) {
        cg.fillStyle = '#4E3524';
        rr(cg, fx - 0.26, -3.4, 0.52, 3.8, 0.15);
        cg.fill();
        cg.fillStyle = '#F4F8FF';
        rr(cg, fx - 0.38, -3.78, 0.76, 0.52, 0.26);
        cg.fill();
      }
      cg.fillStyle = '#5E412C';
      cg.fillRect(-0.3, -2.6, 7.8, 0.34);
      cg.fillRect(-0.3, -1.3, 7.8, 0.34);
      cg.fillStyle = '#EEF3FC';
      cg.fillRect(-0.3, -2.74, 7.8, 0.16);
    });
    art.sled = {
      rogutes: { back: sprite(16.4, 5.4, 7.2, 4.6, (cg) => paintSledge(cg, 'back')), front: sprite(16.4, 5.4, 7.2, 4.6, (cg) => paintSledge(cg, 'front')) },
      keptuve: { back: sprite(19.5, 7.6, 12.7, 7.1, (cg) => paintPan(cg, 'back')), front: sprite(19.5, 7.6, 12.7, 7.1, (cg) => paintPan(cg, 'front')) },
    };
    // the elf, scaled down once and well
    art.elf = null;
    if (elfReady) {
      const size = Math.max(8, Math.round(10.5 * S));
      let src = elfImg;
      let sw = elfImg.naturalWidth || 288;
      while (sw / 2 > size) {
        const half = canvas(sw / 2, sw / 2);
        const hg = half.getContext('2d');
        hg.imageSmoothingQuality = 'high';
        hg.drawImage(src, 0, 0, half.width, half.height);
        src = half;
        sw = half.width;
      }
      const c = canvas(size, size);
      const cg = c.getContext('2d');
      cg.imageSmoothingQuality = 'high';
      cg.drawImage(src, 0, 0, size, size);
      art.elf = c;
    }
    // soft things in device px
    const soft = (rad, inner, outer) => {
      const c = canvas(rad * 2, rad * 2);
      const cg = c.getContext('2d');
      const rg = cg.createRadialGradient(rad, rad, 0, rad, rad, rad);
      rg.addColorStop(0, inner);
      rg.addColorStop(1, outer);
      cg.fillStyle = rg;
      cg.fillRect(0, 0, rad * 2, rad * 2);
      return c;
    };
    art.puff = soft(Math.max(4, Math.round(S * 1.2)), 'rgba(255, 255, 255, 0.95)', 'rgba(235, 242, 255, 0)');
    art.smoke = soft(Math.max(4, Math.round(b * 0.05)), 'rgba(196, 210, 238, 0.7)', 'rgba(170, 190, 230, 0)');
    art.flake = [1.4, 2.2, 3.2].map((rad) => soft(Math.ceil(rad * dpr * 1.6), 'rgba(255, 255, 255, 0.95)', 'rgba(255, 255, 255, 0)'));
    art.glint = (() => {
      const rad = Math.max(4, Math.round(S * 0.9));
      const c = canvas(rad * 2, rad * 2);
      const cg = c.getContext('2d');
      cg.translate(rad, rad);
      const gl = cg.createRadialGradient(0, 0, 0, 0, 0, rad);
      gl.addColorStop(0, 'rgba(255, 240, 190, 0.9)');
      gl.addColorStop(1, 'rgba(255, 220, 140, 0)');
      cg.fillStyle = gl;
      cg.fillRect(-rad, -rad, rad * 2, rad * 2);
      cg.fillStyle = '#FFF4CF';
      cg.beginPath();
      cg.moveTo(0, -rad);
      cg.quadraticCurveTo(rad * 0.12, -rad * 0.12, rad, 0);
      cg.quadraticCurveTo(rad * 0.12, rad * 0.12, 0, rad);
      cg.quadraticCurveTo(-rad * 0.12, rad * 0.12, -rad, 0);
      cg.quadraticCurveTo(-rad * 0.12, -rad * 0.12, 0, -rad);
      cg.fill();
      return c;
    })();
    // a big spruce close to the camera, out of focus: halved a few times (each
    // halving averages), then doubled back up, which leaves an even, soft blur
    art.near = (() => {
      const hh = Math.round(Hd * 0.5);
      const ww = Math.round(hh * 0.62);
      let cur = canvas(ww / 2, hh / 2);
      const cg = cur.getContext('2d');
      cg.scale(0.5, 0.5);
      silhouette(cg, ww / 2, hh, hh * 0.98, '#0C1A42', 'rgba(92, 120, 182, 0.95)');
      const resize = (k) => {
        const n = canvas(cur.width * k, cur.height * k);
        const ng = n.getContext('2d');
        ng.imageSmoothingQuality = 'high';
        ng.drawImage(cur, 0, 0, n.width, n.height);
        cur = n;
      };
      const down = Math.max(2, Math.min(4, Math.round(Math.log2(hh / 70))));
      for (let i = 0; i < down; i += 1) resize(0.5);
      for (let i = 0; i < down; i += 1) resize(2);
      return { c: cur, w: ww, h: hh };
    })();
    paintPicks();
  }

  function ridge(cg, tw, th, fn, top, bottom, rim) {
    let minY = th;
    cg.beginPath();
    cg.moveTo(0, th);
    for (let xx = 0; xx <= tw + 4; xx += 4) {
      const yy = fn(Math.min(xx, tw));
      if (yy < minY) minY = yy;
      cg.lineTo(xx, yy);
    }
    cg.lineTo(tw, th);
    cg.closePath();
    const lg = cg.createLinearGradient(0, minY, 0, th);
    lg.addColorStop(0, top);
    lg.addColorStop(1, bottom);
    cg.fillStyle = lg;
    cg.fill();
    if (rim) {
      cg.beginPath();
      for (let xx = 0; xx <= tw + 4; xx += 4) {
        const yy = fn(Math.min(xx, tw));
        if (xx === 0) cg.moveTo(xx, yy);
        else cg.lineTo(xx, yy);
      }
      cg.strokeStyle = rim;
      cg.lineWidth = Math.max(1, 1.4 * dpr);
      cg.stroke();
    }
  }

  // a spruce as a silhouette, with snow on the moonlit side of its tiers (device px)
  function silhouette(cg, sx, sy, hh, color, snow) {
    const tiers = 4;
    const w = hh * 0.42;
    cg.fillStyle = color;
    cg.fillRect(sx - hh * 0.025, sy - hh * 0.12, hh * 0.05, hh * 0.14);
    for (let i = 0; i < tiers; i += 1) {
      const base = sy - hh * (0.08 + i * 0.21);
      const top = base - hh * 0.34;
      const hw = w * (1 - i * 0.2);
      cg.beginPath();
      cg.moveTo(sx, top);
      cg.quadraticCurveTo(sx - hw * 0.35, base - hh * 0.12, sx - hw, base);
      cg.quadraticCurveTo(sx, base - hh * 0.06, sx + hw, base);
      cg.quadraticCurveTo(sx + hw * 0.35, base - hh * 0.12, sx, top);
      cg.closePath();
      cg.fillStyle = color;
      cg.fill();
      if (snow) {
        cg.beginPath();
        cg.moveTo(sx + hw * 0.08, top + hh * 0.05);
        cg.quadraticCurveTo(sx + hw * 0.4, base - hh * 0.12, sx + hw * 0.92, base - hh * 0.005);
        cg.quadraticCurveTo(sx + hw * 0.5, base - hh * 0.06, sx + hw * 0.15, base - hh * 0.06);
        cg.closePath();
        cg.fillStyle = snow;
        cg.fill();
      }
    }
  }

  function cottage(cg, hx, hy, hw, church, vr, chimneys) {
    const wallH = hw * (church ? 0.9 : 0.62);
    const roofH = hw * 0.5;
    cg.fillStyle = church ? '#2E4277' : vr() < 0.5 ? '#2B3E72' : '#33477D';
    cg.fillRect(hx - hw / 2, hy - wallH, hw, wallH);
    if (church) {
      const tw = hw * 0.34;
      cg.fillRect(hx - tw / 2, hy - wallH - hw * 0.9, tw, hw * 0.9);
      cg.beginPath();
      cg.moveTo(hx - tw * 0.7, hy - wallH - hw * 0.9);
      cg.lineTo(hx, hy - wallH - hw * 1.55);
      cg.lineTo(hx + tw * 0.7, hy - wallH - hw * 0.9);
      cg.closePath();
      cg.fillStyle = '#E2EAF8';
      cg.fill();
      cg.strokeStyle = '#E8C46A';
      cg.lineWidth = Math.max(1, hw * 0.03);
      cg.beginPath();
      cg.moveTo(hx, hy - wallH - hw * 1.55);
      cg.lineTo(hx, hy - wallH - hw * 1.75);
      cg.moveTo(hx - hw * 0.06, hy - wallH - hw * 1.68);
      cg.lineTo(hx + hw * 0.06, hy - wallH - hw * 1.68);
      cg.stroke();
      windowGlow(cg, hx, hy - wallH - hw * 0.55, hw * 0.07, hw * 0.12);
    }
    // the roof under its snow
    cg.beginPath();
    cg.moveTo(hx - hw * 0.62, hy - wallH + hw * 0.02);
    cg.lineTo(hx, hy - wallH - roofH);
    cg.lineTo(hx + hw * 0.62, hy - wallH + hw * 0.02);
    cg.closePath();
    const rg = cg.createLinearGradient(hx - hw * 0.6, 0, hx + hw * 0.6, 0);
    rg.addColorStop(0, '#A9BCE2');
    rg.addColorStop(0.5, '#D9E4F6');
    rg.addColorStop(1, '#F3F7FF');
    cg.fillStyle = rg;
    cg.fill();
    if (!church) {
      const cx = hx + hw * (vr() < 0.5 ? 0.22 : -0.24);
      const cy = hy - wallH - roofH * 0.55;
      cg.fillStyle = '#2C2A40';
      cg.fillRect(cx - hw * 0.05, cy - hw * 0.2, hw * 0.1, hw * 0.24);
      cg.fillStyle = '#EAF0FB';
      cg.fillRect(cx - hw * 0.065, cy - hw * 0.22, hw * 0.13, hw * 0.05);
      chimneys.push(cx, cy - hw * 0.22);
    }
    const nw = church ? 2 : 1 + Math.floor(vr() * 2.2);
    for (let i = 0; i < nw; i += 1) {
      const wx = hx - hw * 0.3 + (nw === 1 ? hw * 0.3 : (hw * 0.6 * i) / (nw - 1));
      if (vr() < 0.82) windowGlow(cg, wx, hy - wallH * 0.48, hw * 0.075, hw * 0.1);
    }
  }

  function windowGlow(cg, wx, wy, ww, wh) {
    const gl = cg.createRadialGradient(wx, wy, 0, wx, wy, ww * 5);
    gl.addColorStop(0, 'rgba(255, 205, 110, 0.5)');
    gl.addColorStop(1, 'rgba(255, 205, 110, 0)');
    cg.fillStyle = gl;
    cg.fillRect(wx - ww * 5, wy - ww * 5, ww * 10, ww * 10);
    cg.fillStyle = '#F9D77A';
    cg.fillRect(wx - ww / 2, wy - wh / 2, ww, wh);
  }

  // the two vehicles on the start buttons, with the elf in them
  function paintPicks() {
    for (const btn of picks) {
      const c = btn.querySelector('canvas');
      const cw = c.clientWidth;
      const ch = c.clientHeight;
      if (!cw || !ch) continue;
      c.width = Math.round(cw * dpr);
      c.height = Math.round(ch * dpr);
      const cg = c.getContext('2d');
      const key = btn.dataset.ride;
      const span = key === 'keptuve' ? 19.5 : 15.5;
      const k = Math.min(c.width / span, c.height / 14.4);
      cg.setTransform(k, 0, 0, k, c.width / 2 + (key === 'keptuve' ? 2.6 : -0.4) * k, c.height - 1.3 * k);
      cg.fillStyle = 'rgba(80, 112, 180, 0.22)';
      cg.beginPath();
      cg.ellipse(0, 0.3, 7.5, 0.9, 0, 0, TAU);
      cg.fill();
      cg.rotate(-0.06);
      const paint = key === 'keptuve' ? paintPan : paintSledge;
      paint(cg, 'back');
      if (elfReady) {
        cg.imageSmoothingQuality = 'high';
        const ex = key === 'keptuve' ? 0.15 : -0.5;
        const ey = key === 'keptuve' ? -1.0 : -2.05;
        cg.drawImage(elfImg, ex - 5.25, ey - 10.5, 10.5, 10.5);
      }
      paint(cg, 'front');
    }
  }

  // ---- drawing a frame --------------------------------------------------------
  function render(alpha) {
    const Wd = cv.width;
    const Hd = cv.height;
    const rx = px + (x - px) * alpha;
    const ry = py + (y - py) * alpha;
    const ra = pang + (ang - pang) * alpha;
    const cX = pcamX + (camX - pcamX) * alpha;
    const cY = pcamY + (camY - pcamY) * alpha;
    const shx = shake > 0 ? Math.sin(T * 61) * shake * dpr : 0;
    const ox = worldOX;
    const oy = worldOY;
    const x0 = cX - 3;
    const x1 = cX + VW + 3;

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.drawImage(art.sky, 0, 0);
    if (!calm) {
      const tw = art.twinkle;
      g.fillStyle = '#FFFFFF';
      for (let i = 0; i < tw.length; i += 4) {
        const a = 0.5 + 0.5 * Math.sin(T * 1.7 + tw[i + 3]);
        g.globalAlpha = a * a;
        const r = tw[i + 2] * dpr;
        g.drawImage(art.glint, tw[i] - r * 2, tw[i + 1] - r * 2, r * 4, r * 4);
      }
      g.globalAlpha = 1;
    }
    // the layers behind: they slide slower than the hill
    const lift = calm ? 0 : clamp(softAt(cX + 0.2 * VW) - anchorY * VH - cY, -12, 12) * S;
    drawLayer(art.far, cX, lift);
    drawLayer(art.forest, cX, lift);
    const vOff = drawLayer(art.village, cX, lift);
    drawSmoke(vOff, lift);
    drawLayer(art.mid, cX, lift);

    // the hill: a smooth curve of snow
    g.setTransform(S, 0, 0, S, ox, oy);
    const stepU = Math.max(0.6, VW / 110);
    hillPath(x0, x1, stepU, true);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = art.hill;
    g.fill();
    g.setTransform(S, 0, 0, S, ox, oy);
    // a band of blue shade just under the crest, and the moonlit rim
    g.translate(0, 1.0);
    hillPath(x0, x1, stepU, false);
    g.strokeStyle = '#9DB5E2';
    g.globalAlpha = 0.32;
    g.lineWidth = 1.8;
    g.stroke();
    g.setTransform(S, 0, 0, S, ox, oy);
    hillPath(x0, x1, stepU, false);
    g.globalAlpha = 0.5;
    g.strokeStyle = '#FFFFFF';
    g.lineWidth = 0.9;
    g.stroke();
    g.globalAlpha = 1;
    g.lineWidth = 0.28;
    g.stroke();
    // sparkles in the snow
    g.fillStyle = '#FFFFFF';
    const i0 = Math.floor(x0 / 2.2);
    const i1 = Math.ceil(x1 / 2.2);
    for (let i = i0; i <= i1; i += 1) {
      const hv = hash(i);
      if (hv > 0.55) continue;
      const sxu = i * 2.2 + hv * 2;
      const dep = 0.8 + hash(i + 7919) * 7;
      const tw = calm ? 0.6 : 0.5 + 0.5 * Math.sin(T * (1.5 + hv * 3) + i);
      g.globalAlpha = tw * (1 - dep / 9);
      const sz = 0.09 + hv * 0.12;
      g.fillRect(sxu - sz, groundAt(sxu) + dep - sz, sz * 2, sz * 2);
    }
    g.globalAlpha = 1;
    drawPond(x0, x1);
    drawBrook(x0, x1);
    drawRamps(x0, x1);
    drawTracks(x0);

    // things on the hill, behind the track
    for (let i = 0; i < wood.length; i += 1) {
      const t = wood[i];
      if (t.x < x0 - 6 || t.x > x1 + 6) continue;
      const sp = art.spruceFar[i % 3];
      const kk = t.k * 0.8;
      g.drawImage(sp.c, t.x - sp.ax * kk, t.gy + 0.25 - sp.ay * kk, sp.w * kk, sp.h * kk);
    }
    if (x1 > POND[0] - 20 && x0 < POND[1] + 20) {
      const rd = art.reeds;
      for (let i = 0; i < REEDS.length; i += 1) g.drawImage(rd.c, REEDS[i] - rd.ax, groundAt(REEDS[i]) + 0.2 - rd.ay, rd.w, rd.h);
    }
    if (x1 > BROOK.x + 10 && x0 < BROOK.x + 40) {
      const fe = art.fence;
      const fx = BROOK.x + BROOK.w + 4;
      g.drawImage(fe.c, fx - fe.ax, groundAt(fx) + 0.4 - fe.ay, fe.w, fe.h);
    }
    if (x1 > HOUSE_X - 22 && x0 < HOUSE_X + 22) {
      const hs = art.houseShut;
      const hy = groundAt(HOUSE_X) + 0.3;
      g.drawImage(hs.c, HOUSE_X - hs.ax, hy - hs.ay, hs.w, hs.h);
      if (doorT > 0) {
        const ho = art.houseOpen;
        g.globalAlpha = doorT;
        g.drawImage(ho.c, HOUSE_X - ho.ax, hy - ho.ay, ho.w, ho.h);
        const pl = art.pool;
        g.drawImage(pl.c, HOUSE_X - 5.5 - pl.ax + 5, hy + 1.6 - pl.ay, pl.w, pl.h);
        g.globalAlpha = 1;
      }
      drawChimney(HOUSE_X + 6.15, hy - 19.8);
    }

    // drifts, spruces and the snowman
    for (let i = 0; i < obstacles.length; i += 1) {
      const o = obstacles[i];
      if (o.x < x0 - 8 || o.x > x1 + 8) continue;
      const since2 = T - o.t;
      if (o.kind === 'drift') {
        const sp = art.drift[o.variant];
        const flat = o.hit ? Math.min(1, since2 / 0.18) : 0;
        g.translate(o.x, o.gy + 0.4);
        g.rotate(Math.atan(slopeAt(o.x)));
        g.scale(1 + flat * 0.18, 1 - flat * 0.5);
        g.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h);
        g.setTransform(S, 0, 0, S, ox, oy);
      } else if (o.kind === 'spruce') {
        const sp = art.spruce[o.variant];
        const sway = o.hit && !calm ? Math.sin(since2 * 17) * 0.14 * Math.exp(-since2 * 2.6) : 0;
        g.translate(o.x, o.gy + 0.6);
        if (sway) g.rotate(sway);
        g.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h);
        g.setTransform(S, 0, 0, S, ox, oy);
      } else {
        const sp = art.snowman;
        g.drawImage(sp.c, o.x - sp.ax, o.gy + 0.5 - sp.ay, sp.w, sp.h);
        const hd = art.head;
        if (o.hit) {
          g.translate(o.hx, o.hy);
          g.rotate(o.hr);
        } else g.translate(o.x + 0.15, o.gy + 0.5 - 6.65);
        g.drawImage(hd.c, -hd.ax, -hd.ay, hd.w, hd.h);
        g.setTransform(S, 0, 0, S, ox, oy);
      }
    }

    // the stars
    const st = art.star;
    for (let i = stFrom > 3 ? stFrom - 3 : 0; i < stars.length; i += 1) {
      const sv = stars[i];
      if (sv.x > x1 + 4) break;
      if (sv.taken || sv.x < x0 - 4) continue;
      const bob = calm ? 0 : Math.sin(T * 2.2 + i) * 0.3;
      const rot = calm ? 0 : Math.sin(T * 1.3 + i * 0.7) * 0.22;
      const pulse = calm ? 1 : 1 + Math.sin(T * 3.1 + i) * 0.05;
      g.translate(sv.x, sv.y + bob);
      if (rot) g.rotate(rot);
      g.drawImage(st.c, -st.ax * pulse, -st.ay * pulse, st.w * pulse, st.h * pulse);
      g.setTransform(S, 0, 0, S, ox, oy);
    }

    drawRider(rx, ry, ra);

    // the drift by the house that catches the sledge
    if (x1 > STOP_X - 10 && x0 < STOP_X + 20) {
      const sp = art.drift[1];
      g.translate(STOP_X + 9.6, groundAt(STOP_X + 9.6) + 0.5);
      g.scale(0.6, 0.72);
      g.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h);
      g.setTransform(S, 0, 0, S, ox, oy);
    }

    // particles
    for (let i = 0; i < PN; i += 1) {
      if (pLife[i] <= 0) continue;
      const life = pLife[i] / pMax[i];
      const kind = pKind[i];
      const sz = pSize[i] * (kind === 0 ? 1.6 - life * 0.6 : 1);
      g.globalAlpha = kind === 1 ? Math.min(1, life * 2) : life * (kind === 3 ? 0.9 : 0.85);
      const img = kind === 1 ? art.glint : art.puff;
      g.drawImage(img, pX[i] - sz, pY[i] - sz, sz * 2, sz * 2);
    }
    g.globalAlpha = 1;

    drawBank(cX);

    // a dark spruce passing close by, out of focus
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (!calm) {
      const nr = art.near;
      for (let i = 0; i < NEAR.length; i += 1) {
        const sxp = (NEAR[i] - cX) * 1.6 * S + Wd / 2 + shx * 1.5;
        if (sxp < -nr.w || sxp > Wd + nr.w) continue;
        g.drawImage(nr.c, sxp - nr.w / 2, Hd - nr.h * 0.55, nr.w, nr.h);
      }
    }

    // snowfall
    for (let i = 0; i < SN; i += 1) {
      const fl = art.flake[sK[i]];
      g.globalAlpha = 0.45 + sZ[i] * 0.4;
      g.drawImage(fl, sX[i] - fl.width / 2, sY[i] - fl.height / 2);
    }
    g.globalAlpha = 1;

    // stars on their way to the counter
    for (let i = 0; i < FN; i += 1) {
      if (fT[i] < 0) continue;
      const t = fT[i];
      const e = t * t;
      const cxp = fX[i] + (flyTX - fX[i]) * 0.3;
      const cyp = Math.min(fY[i], flyTY) - 60 * dpr;
      const qx = (1 - e) * (1 - e) * fX[i] + 2 * (1 - e) * e * cxp + e * e * flyTX;
      const qy = (1 - e) * (1 - e) * fY[i] + 2 * (1 - e) * e * cyp + e * e * flyTY;
      const sc = (1 - t * 0.55) * S;
      g.drawImage(st.c, qx - st.ax * sc, qy - st.ay * sc, st.w * sc, st.h * sc);
    }
  }

  function drawLayer(L, cX, lift) {
    const Wd = cv.width;
    // whole pixels, so that the two copies of the tile meet without a seam
    const off = calm ? 0 : -Math.round((((cX * L.p * S) % L.c.width) + L.c.width) % L.c.width);
    const yy = L.y0 + lift * L.p * 0.6;
    g.drawImage(L.c, off, yy);
    if (off + L.c.width < Wd) g.drawImage(L.c, off + L.c.width, yy);
    if (L.fill) {
      const bottom = yy + L.c.height - 1;
      if (bottom < cv.height) {
        g.fillStyle = L.fill;
        g.fillRect(0, bottom, Wd, cv.height - bottom);
      }
    }
    return off;
  }

  function drawSmoke(off, lift) {
    const ch = art.chimneys;
    const L = art.village;
    const yy = L.y0 + lift * L.p * 0.6;
    const b = band * dpr;
    const sm = art.smoke;
    for (let c = 0; c < ch.length; c += 2) {
      for (let copy = 0; copy < 2; copy += 1) {
        const cx = ch[c] + off + copy * L.c.width;
        if (cx < -b * 0.3 || cx > cv.width + b * 0.3) continue;
        const cy = ch[c + 1] + yy;
        for (let k = 0; k < 5; k += 1) {
          const ph = calm ? (k + 0.5) / 5 : (T * 0.16 + k / 5 + c * 0.137) % 1;
          const r = b * (0.012 + ph * 0.035);
          g.globalAlpha = 0.5 * (1 - ph) * Math.min(1, ph * 6);
          g.drawImage(sm, cx + ph * b * 0.08 + Math.sin(ph * 5 + c) * b * 0.012 - r, cy - ph * b * 0.3 - r, r * 2, r * 2);
        }
      }
    }
    g.globalAlpha = 1;
  }

  function drawChimney(cx, cy) {
    const sm = art.smoke;
    for (let k = 0; k < 6; k += 1) {
      const ph = calm ? (k + 0.5) / 6 : (T * 0.22 + k / 6) % 1;
      const r = 0.7 + ph * 2.6;
      g.globalAlpha = 0.55 * (1 - ph) * Math.min(1, ph * 6);
      g.drawImage(sm, cx + ph * 4 + Math.sin(ph * 6) * 0.6 - r, cy - ph * 9 - r, r * 2, r * 2);
    }
    g.globalAlpha = 1;
  }

  // the line of the snow, with the ramps' lips cut sharp
  function hillPath(x0, x1, stepU, closed) {
    g.beginPath();
    if (closed) g.moveTo(x0, groundAt(x0) + 400);
    let first = !closed;
    let xx = x0;
    while (xx <= x1 + stepU) {
      for (const r of ramps) {
        if (r.lip > xx - stepU && r.lip <= xx) {
          if (first) {
            g.moveTo(r.lip - 0.01, r.top);
            first = false;
          } else g.lineTo(r.lip - 0.01, r.top);
          g.lineTo(r.lip + 1.0, groundAt(r.lip + 1.0));
          if (xx < r.lip + 1.0) xx = r.lip + 1.0;
        }
      }
      if (first) {
        g.moveTo(xx, groundAt(xx));
        first = false;
      } else g.lineTo(xx, groundAt(xx));
      xx += stepU;
    }
    if (closed) {
      g.lineTo(xx - stepU, groundAt(xx - stepU) + 400);
      g.closePath();
    }
  }

  // how far the pond reaches towards us at xx: rounded at its two ends
  function pondDepth(xx) {
    const inside = Math.min(xx - POND[0] - 3, POND[1] - 3 - xx);
    if (inside <= 0) return 0;
    return 5.4 * Math.sqrt(Math.min(1, inside / 9)) + 0.35 * Math.sin(xx * 0.31) + 0.2 * Math.sin(xx * 0.83 + 1);
  }

  function pondPath(a, b, yy) {
    g.beginPath();
    g.moveTo(a, yy);
    g.lineTo(b, yy);
    for (let xx = b; xx >= a; xx -= 0.8) g.lineTo(xx, yy + Math.max(0, pondDepth(xx)));
    g.lineTo(a, yy + Math.max(0, pondDepth(a)));
    g.closePath();
  }

  function drawPond(x0, x1) {
    if (x1 < POND[0] || x0 > POND[1]) return;
    const a = Math.max(x0 - 1, POND[0] + 3);
    const b = Math.min(x1 + 1, POND[1] - 3);
    if (b <= a) return;
    const yy = pondY;
    pondPath(a, b, yy);
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = art.ice;
    g.fill();
    g.restore();
    // inside the ice: the moon (which stays where the moon is) and long streaks of sheen
    g.save();
    g.clip();
    g.setTransform(1, 0, 0, 1, 0, 0);
    const rf = art.reflect;
    g.globalAlpha = 0.9;
    g.drawImage(rf, art.moonX - rf.width / 2, yy * S + worldOY - rf.height * 0.2);
    restoreWorld();
    g.strokeStyle = '#FFFFFF';
    g.lineCap = 'round';
    g.lineWidth = 0.2;
    const i0 = Math.floor(a / 6);
    for (let i = i0; i * 6 < b; i += 1) {
      const sx2 = i * 6 + hash(i) * 4;
      const len = 2.5 + hash(i + 5) * 8;
      const dy = 0.9 + hash(i + 3) * 3.6;
      g.globalAlpha = 0.18 + hash(i + 9) * 0.32;
      g.beginPath();
      g.moveTo(sx2, yy + dy);
      g.lineTo(sx2 + len, yy + dy);
      g.stroke();
    }
    g.restore();
    restoreWorld();
    // the far edge catches the moonlight, the near one is a lip of snow
    g.strokeStyle = '#FFFFFF';
    g.lineCap = 'round';
    g.globalAlpha = 0.95;
    g.lineWidth = 0.26;
    g.beginPath();
    g.moveTo(a, yy + 0.05);
    g.lineTo(b, yy + 0.05);
    g.stroke();
    g.beginPath();
    for (let xx = a; xx <= b; xx += 0.8) {
      const d = pondDepth(xx);
      if (xx === a) g.moveTo(xx, yy + Math.max(0, d));
      else g.lineTo(xx, yy + Math.max(0, d));
    }
    g.lineWidth = 0.75;
    g.strokeStyle = '#F4F8FF';
    g.stroke();
    g.globalAlpha = 1;
    // soft banks at the two ends
    const sp = art.drift[2];
    for (let i = 0; i < BANKS.length; i += 1) {
      const ex = BANKS[i];
      if (ex < x0 - 8 || ex > x1 + 8) continue;
      g.translate(ex, groundAt(ex) + 0.9);
      g.scale(0.62, 0.55);
      g.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h);
      restoreWorld();
    }
  }

  function restoreWorld() {
    g.setTransform(S, 0, 0, S, worldOX, worldOY);
  }

  // ---- the bank of snow nearest to us -------------------------------------------
  // It keeps below the hill (and dips under the brook) but its own swells slide
  // past faster than the hill, which is what makes it look near.
  const BANK_PAR = 1.35;

  function bankY(cX, sx, par) {
    const wx = cX + sx / S;
    const bx = cX * par + sx / S;
    const top = Math.max(softAt(wx), groundAt(wx) - 2);
    const swell = 1.5 * Math.sin(bx * 0.085) + 0.8 * Math.sin(bx * 0.21 + 1.3) + 0.35 * Math.sin(bx * 0.47 + 2.1);
    return (top + bankDrop + swell) * S + worldOY;
  }

  function drawBank(cX) {
    const Wd = cv.width;
    const Hd = cv.height;
    const par = calm ? 1 : BANK_PAR;
    const stp = Math.max(8, Math.round(12 * dpr));
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.beginPath();
    g.moveTo(-stp, Hd + 4);
    let minY = Hd;
    for (let sx = -stp; sx <= Wd + stp; sx += stp) {
      const yy = bankY(cX, sx, par);
      if (yy < minY) minY = yy;
      g.lineTo(sx, yy);
    }
    g.lineTo(Wd + stp, Hd + 4);
    g.closePath();
    if (minY >= Hd) return;
    // a soft shade on the hill just behind the bank, then the bank, then its moonlit rim
    g.strokeStyle = 'rgba(52, 82, 150, 0.16)';
    g.lineWidth = 9 * dpr;
    g.stroke();
    g.fillStyle = art.bank;
    g.fill();
    g.translate(0, 1.4 * dpr);
    g.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    g.lineWidth = 2 * dpr;
    g.stroke();
    g.translate(0, 4 * dpr);
    g.strokeStyle = 'rgba(214, 226, 246, 0.35)';
    g.lineWidth = 5 * dpr;
    g.stroke();
    g.setTransform(1, 0, 0, 1, 0, 0);
    // dry grass here and there
    const tf = art.tuft;
    const k0 = Math.floor((cX * par) / 9) - 1;
    const k1 = Math.ceil((cX * par + Wd / S) / 9) + 1;
    for (let k = k0; k <= k1; k += 1) {
      if (hash(k + 401) > 0.38) continue;
      const sx = (k * 9 + hash(k + 33) * 5 - cX * par) * S;
      const yy = bankY(cX, sx, par);
      if (yy > Hd + 2) continue;
      const sc = S * (1.05 + hash(k + 71) * 0.5);
      g.drawImage(tf.c, sx - tf.ax * sc, yy + 0.6 * sc - tf.ay * sc, tf.w * sc, tf.h * sc);
    }
  }

  function drawBrook(x0, x1) {
    if (x1 < brookL - 2 || x0 > brookR + 2) return;
    g.beginPath();
    g.moveTo(brookL, brookY);
    g.lineTo(brookR, brookY);
    for (let xx = brookR; xx >= brookL; xx -= 0.5) g.lineTo(xx, groundAt(xx) + 0.3);
    g.closePath();
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = art.water;
    g.fill();
    g.restore();
    // ripples drifting downstream and a broken reflection of the moon
    g.strokeStyle = '#9DB8EA';
    g.lineCap = 'round';
    g.lineWidth = 0.16;
    const wdt = brookR - brookL;
    for (let k = 0; k < 4; k += 1) {
      const ph = calm ? k / 4 : ((T * 0.35 + k / 4) % 1);
      const sx2 = brookL + 0.6 + ph * (wdt - 2.4);
      g.globalAlpha = 0.6 * Math.sin(ph * Math.PI);
      g.beginPath();
      g.moveTo(sx2, brookY + 0.35 + (k % 2) * 0.35);
      g.lineTo(sx2 + 1.1, brookY + 0.35 + (k % 2) * 0.35);
      g.stroke();
    }
    g.globalAlpha = 0.85;
    g.strokeStyle = '#F4F0D8';
    g.lineWidth = 0.2;
    g.beginPath();
    g.moveTo(BROOK.x + 0.4, brookY + 0.3);
    g.lineTo(BROOK.x + 1.6, brookY + 0.3);
    g.moveTo(BROOK.x + 0.8, brookY + 0.7);
    g.lineTo(BROOK.x + 1.4, brookY + 0.7);
    g.stroke();
    g.globalAlpha = 1;
    // shelves of ice at the edges
    g.fillStyle = '#EEF5FF';
    rr(g, brookL - 0.6, brookY - 0.2, 2.0, 0.42, 0.2);
    g.fill();
    rr(g, brookR - 1.5, brookY - 0.2, 2.1, 0.42, 0.2);
    g.fill();
    // stones with caps of snow
    for (let i = 0; i < STONES.length; i += 2) {
      const sx2 = STONES[i];
      const sr = STONES[i + 1];
      const sy2 = groundAt(sx2) + 0.2;
      g.fillStyle = '#3F4A66';
      g.beginPath();
      g.ellipse(sx2, sy2, sr * 1.3, sr, 0, Math.PI, TAU);
      g.fill();
      g.fillStyle = '#F4F8FF';
      g.beginPath();
      g.ellipse(sx2 + 0.1, sy2 - sr * 0.75, sr * 0.95, sr * 0.38, 0, 0, TAU);
      g.fill();
    }
  }

  function drawRamps(x0, x1) {
    for (let ri = 0; ri < ramps.length; ri += 1) {
      const r = ramps[ri];
      if (r.lip < x0 - 4 || r.lip - r.len > x1 + 4) continue;
      const lipX = r.lip;
      const footY = groundAt(lipX + 1.0);
      // the wooden face of the lip
      g.beginPath();
      g.moveTo(lipX - 0.6, r.top + 0.1);
      g.lineTo(lipX + 0.05, r.top - 0.05);
      g.lineTo(lipX + 1.05, footY + 0.1);
      g.lineTo(lipX + 0.1, footY + 0.6);
      g.closePath();
      g.fillStyle = '#8A5A33';
      g.fill();
      g.strokeStyle = 'rgba(40, 22, 10, 0.5)';
      g.lineWidth = 0.08;
      for (let k = 1; k < 4; k += 1) {
        const t = k / 4;
        g.beginPath();
        g.moveTo(lipX - 0.6 + 0.7 * t, r.top + (footY - r.top) * t);
        g.lineTo(lipX + 0.05 + 1.0 * t, r.top + (footY - r.top) * t);
        g.stroke();
      }
      // a board along the packed snow of the kicker
      g.strokeStyle = '#B98552';
      g.lineWidth = 0.42;
      g.lineCap = 'round';
      g.beginPath();
      for (let xx = lipX - 3.6; xx <= lipX; xx += 0.4) {
        if (xx === lipX - 3.6) g.moveTo(xx, groundAt(xx) + 0.22);
        else g.lineTo(xx, groundAt(xx) + 0.22);
      }
      g.stroke();
      // two little flags
      for (let fi = 0; fi < 2; fi += 1) {
        const fx = fi ? lipX - r.len * 0.75 : lipX - 1.4;
        const flip = 1;
        const fy = groundAt(fx);
        g.strokeStyle = '#E8EDF7';
        g.lineWidth = 0.18;
        g.beginPath();
        g.moveTo(fx, fy + 0.2);
        g.lineTo(fx, fy - 4.2);
        g.stroke();
        const wave = calm ? 0 : Math.sin(T * 6 + fx) * 0.25;
        g.fillStyle = '#B3324A';
        g.beginPath();
        g.moveTo(fx, fy - 4.2);
        g.quadraticCurveTo(fx + 1.0 * flip, fy - 3.95 + wave, fx + 2.0 * flip, fy - 3.6 + wave);
        g.lineTo(fx, fy - 3.0);
        g.closePath();
        g.fill();
      }
    }
  }

  function drawTracks(x0) {
    if (trkN < 2) return;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (let lane = 0; lane < 2; lane += 1) {
      g.beginPath();
      let pen = false;
      const startI = (trkW - trkN + TRK) % TRK;
      for (let k = 0; k < trkN; k += 1) {
        const idx = (startI + k) % TRK;
        const tx = trk[idx * 2];
        if (tx !== tx || tx < x0 - 2) {
          pen = false;
          continue;
        }
        if (tx > x - 4.5) break;
        const ty = trk[idx * 2 + 1] + 0.32 + lane * 0.5;
        if (!pen) g.moveTo(tx, ty);
        else g.lineTo(tx, ty);
        pen = true;
      }
      g.strokeStyle = lane ? '#8FA9DB' : '#A7BCE6';
      g.globalAlpha = lane ? 0.55 : 0.7;
      g.lineWidth = 0.17;
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  function drawRider(rx, ry, ra) {
    const veh = art.sled[shownRide];
    const isPan = shownRide === 'keptuve';
    const ex = isPan ? 0.15 : -0.5;
    const eb = isPan ? -1.0 : -2.05;
    // a soft shadow on the snow under the rider
    const gy = groundAt(rx);
    const hgt = Math.max(0, gy - ry);
    g.globalAlpha = 0.28 * Math.max(0, 1 - hgt / 16);
    g.fillStyle = '#5B7CC0';
    g.beginPath();
    g.ellipse(rx - 0.6, gy + 0.35, 6.3 * (1 - Math.min(0.5, hgt / 30)), 0.65, Math.atan(slopeAt(rx)), 0, TAU);
    g.fill();
    g.globalAlpha = 1;
    g.translate(rx, ry);
    let a = ra;
    if (wob > 0 && !calm) a += Math.sin(T * 24) * 0.2 * wob;
    g.rotate(a);
    if (spinDur > 0) {
      const pivot = -4.6;
      g.translate(0, pivot);
      g.rotate(spin);
      g.translate(0, -pivot);
    }
    const breath = phase === 'start' && !calm ? Math.sin(T * 2.4) * 0.012 : 0;
    g.scale(1 + sq * 0.12, 1 - sq * 0.2 + breath);
    // the scarf end trailing behind
    if (art.elf) {
      const sxa = ex - 1.05;
      const sya = eb - 2.8;
      const speed = clamp(v / 40, 0, 1.3);
      const len = 2.2 + speed * 2.6;
      const flut = calm ? 0.3 : 1;
      g.beginPath();
      g.moveTo(sxa + 0.3, sya - 0.35);
      for (let k = 1; k <= 5; k += 1) {
        const t = k / 5;
        g.lineTo(sxa - t * len, sya - 0.35 + t * (0.9 - speed * 0.6) + Math.sin(T * 13 - k * 1.2) * t * 0.35 * flut * speed);
      }
      for (let k = 5; k >= 1; k -= 1) {
        const t = k / 5;
        g.lineTo(sxa - t * len, sya + 0.5 - t * 0.1 + t * (0.9 - speed * 0.6) + Math.sin(T * 13 - k * 1.2 - 0.4) * t * 0.35 * flut * speed);
      }
      g.lineTo(sxa + 0.3, sya + 0.5);
      g.closePath();
      g.fillStyle = '#7FB4E6';
      g.fill();
      g.strokeStyle = '#3F78BA';
      g.lineWidth = 0.12;
      g.stroke();
    }
    g.drawImage(veh.back.c, -veh.back.ax, -veh.back.ay, veh.back.w, veh.back.h);
    if (art.elf) g.drawImage(art.elf, ex - 5.25, eb - 10.5, 10.5, 10.5);
    g.drawImage(veh.front.c, -veh.front.ax, -veh.front.ay, veh.front.w, veh.front.h);
    g.setTransform(S, 0, 0, S, worldOX, worldOY);
  }

  // ---- the loop -------------------------------------------------------------
  function visuals(dt) {
    for (let i = 0; i < PN; i += 1) {
      if (pLife[i] <= 0) continue;
      pLife[i] -= dt;
      const kind = pKind[i];
      const grav = kind === 1 ? -2 : kind === 0 ? 22 : 34;
      const drag = kind === 0 ? 2.2 : 1.2;
      pVX[i] -= pVX[i] * drag * dt;
      pVY[i] += grav * dt - pVY[i] * drag * 0.5 * dt;
      pX[i] += pVX[i] * dt;
      pY[i] += pVY[i] * dt;
    }
    for (let i = 0; i < FN; i += 1) {
      if (fT[i] < 0) continue;
      fT[i] += dt / 0.6;
      if (fT[i] >= 1) {
        fT[i] = -1;
        shown += 1;
        paintCount();
      }
    }
    const Wd = cv.width;
    const Hd = cv.height;
    const camDX = (camX - frameCamX) * S;
    frameCamX = camX;
    const fall = (calm ? 9 : 15) * dpr;
    for (let i = 0; i < SN; i += 1) {
      sY[i] += fall * (0.5 + sZ[i]) * dt;
      sX[i] += (calm ? -3 : Math.sin(T * 0.7 + sPh[i]) * 9 - 6) * sZ[i] * dpr * dt;
      if (!calm) sX[i] -= camDX * sZ[i] * 0.35;
      if (sY[i] > Hd + 8) {
        sY[i] = -8;
        sX[i] = Math.random() * Wd;
      }
      if (sX[i] < -8) sX[i] += Wd + 16;
      else if (sX[i] > Wd + 8) sX[i] -= Wd + 16;
    }
    if (cheer > 0) {
      cheer -= dt;
      cheerAcc += dt * (calm ? 3 : 9);
      while (cheerAcc >= 1) {
        cheerAcc -= 1;
        emit(1, HOUSE_X - 34 + Math.random() * 50, groundAt(HOUSE_X) - 3 - Math.random() * 20, (Math.random() - 0.5) * 3, -1.5 - Math.random() * 2.5, 1.3, 0.45 + Math.random() * 0.55);
      }
    }
    // the progress line
    const p = clamp((x - START_X) / (STOP_X - START_X), 0, 1);
    if (Math.abs(p - wayP) > 0.0015) {
      wayP = p;
      doneBar.style.transform = `scaleX(${p.toFixed(4)})`;
      mini.style.transform = `translateX(${(p * wayW).toFixed(1)}px)`;
    }
  }

  function frame(now) {
    raf = 0;
    if (dead) return;
    if (needLayout && !layout()) {
      raf = requestAnimationFrame(frame);
      return;
    }
    if (needArt) buildArt();
    let dt = lastNow ? (now - lastNow) / 1000 : 0;
    lastNow = now;
    if (dt > 0.1) dt = 0.1;
    if (!paused) {
      const scaled = dt * (phase === 'ride' ? timeScale : 1);
      acc += scaled;
      let n = 0;
      while (acc >= STEP && n < 1500) {
        step(STEP);
        acc -= STEP;
        n += 1;
      }
      visuals(scaled);
    }
    worldOX = -(pcamX + (camX - pcamX) * (acc / STEP)) * S;
    worldOY = -(pcamY + (camY - pcamY) * (acc / STEP)) * S;
    if (shake > 0) {
      worldOX += Math.sin(T * 61) * shake * dpr;
      worldOY += Math.cos(T * 47) * shake * dpr * 0.7;
    }
    render(paused ? 1 : acc / STEP);
    if (!paused) raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (!raf && !dead) {
      lastNow = 0;
      raf = requestAnimationFrame(frame);
    }
  }

  // ---- the flow of a round ------------------------------------------------------
  function reset() {
    for (const t of timers) clearTimeout(t);
    timers.clear();
    phase = 'start';
    paused = false;
    const from = devFrom > 0 ? PARTS[devFrom - 1].at : START_X;
    x = from;
    y = groundAt(from);
    v = 0;
    vy = 0;
    onGround = true;
    since = 0;
    airKind = '';
    airJumped = false;
    buf = 9;
    ang = Math.atan(slopeAt(x));
    spin = 0;
    spinDur = 0;
    sq = 0;
    sqv = 0;
    wob = 0;
    slow = 0;
    shake = 0;
    count = 0;
    shown = 0;
    jumps = 0;
    teach = taught || devFrom > 2 ? 2 : 0;
    part = partAt(x);
    obFrom = 0;
    stFrom = 0;
    doorT = 0;
    endPan = 0;
    cheer = 0;
    cheerAcc = 0;
    trkN = 0;
    trkLast = -1e9;
    pLife.fill(0);
    fT.fill(-1);
    for (const o of obstacles) {
      o.hit = false;
      o.t = -9;
    }
    for (const st of stars) st.taken = false;
    camY = 0;
    step(0);
    pcamX = camX;
    pcamY = camY;
    px = x;
    py = y;
    nEl.textContent = '0';
    hintOn = false;
    hint.hidden = true;
    pausedEl.hidden = true;
    endEl.hidden = true;
    endEl.classList.remove('is-on');
    box.classList.remove('is-ride', 'is-arrived', 'is-ended', 'is-paused');
    box.classList.add('is-start');
    scene.disabled = true;
    startEl.hidden = false;
    shownRide = ride;
    mini.innerHTML = MINI[ride];
    if (art.sky) paintPicks();
    say(LINES.start, true);
  }

  function begin(key) {
    if (phase !== 'start') return;
    ride = key;
    shownRide = key;
    mini.innerHTML = MINI[key];
    phase = 'ride';
    box.classList.remove('is-start');
    box.classList.add('is-ride');
    startEl.hidden = true;
    scene.disabled = false;
    scene.focus({ preventScroll: true });
    v = devFrom > 0 ? speedAt(x) : 9;
    rideT0 = T;
    say(LINES.go[key]);
    later(() => {
      if (phase === 'ride') announce('Šokti galima tarpo klavišu, rodykle aukštyn arba bakstelėjus ekraną.');
    }, 2600);
    wake();
  }

  function finish() {
    phase = 'end';
    const before = best;
    best = before === null ? count : Math.max(before, count);
    if (ctx && typeof ctx.save === 'function') ctx.save({ best, ride });
    if (ctx && typeof ctx.done === 'function') ctx.done();
    const title = `Surinkai ${count} ${starWord(count)} iš ${TOTAL}`;
    const line = endLine(count, ride);
    $('endtitle').textContent = title;
    $('best').textContent = `Rekordas: ${best}`;
    const fresh = before !== null && count > before;
    $('new').hidden = !fresh;
    $('endline').textContent = line;
    bubble.classList.remove('is-on');
    box.classList.remove('is-arrived');
    box.classList.add('is-ended');
    endEl.hidden = false;
    later(() => endEl.classList.add('is-on'), 30);
    announce(`${title}. Rekordas: ${best}.${fresh ? ' Naujas rekordas!' : ''} ${line}`);
    cheer = calm ? 1.5 : 3;
    later(() => $('again').focus({ preventScroll: true }), calm ? 60 : 450);
  }

  function again(focusRide) {
    box.classList.add('is-veiled');
    later(() => {
      reset();
      box.classList.remove('is-veiled');
      const btn = picks.find((b) => b.dataset.ride === ride) || picks[0];
      if (focusRide) btn.focus({ preventScroll: true });
      wake();
    }, calm ? 120 : 340);
  }

  function pause() {
    if (phase !== 'ride' || paused) return;
    paused = true;
    pausedEl.hidden = false;
    box.classList.add('is-paused');
    scene.disabled = true;
    $('resume').focus({ preventScroll: true });
  }

  function resume() {
    if (!paused) return;
    paused = false;
    pausedEl.hidden = true;
    box.classList.remove('is-paused');
    scene.disabled = false;
    scene.focus({ preventScroll: true });
    wake();
  }

  // ---- input ----------------------------------------------------------------------
  scene.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    if (document.activeElement !== scene) scene.focus({ preventScroll: true });
    press();
  });
  // a click with no pointer behind it (a screen reader's double tap) also jumps
  scene.addEventListener('click', (event) => {
    if (event.detail === 0 && performance.now() - lastPress > 300) press();
  });
  scene.addEventListener('contextmenu', (event) => event.preventDefault());

  box.addEventListener('keydown', (event) => {
    const k = event.key;
    if (k !== ' ' && k !== 'Spacebar' && k !== 'ArrowUp' && k !== 'Enter') return;
    if (phase !== 'ride' || paused) return;
    const t = event.target;
    if (t !== scene && t !== box && t.closest && t.closest('button')) return;
    event.preventDefault();
    if (!event.repeat) press();
  });
  box.addEventListener('keyup', (event) => {
    if ((event.key === ' ' || event.key === 'Spacebar') && event.target === scene) event.preventDefault();
  });

  for (const btn of picks) {
    btn.addEventListener('click', () => begin(btn.dataset.ride));
    const showIt = () => {
      if (phase === 'start') shownRide = btn.dataset.ride;
    };
    btn.addEventListener('pointerenter', showIt);
    btn.addEventListener('focus', showIt);
    btn.addEventListener('pointerleave', () => {
      if (phase === 'start' && document.activeElement !== btn) shownRide = ride;
    });
  }
  pauseBtn.addEventListener('click', pause);
  $('resume').addEventListener('click', resume);
  $('restart').addEventListener('click', () => {
    paused = false;
    pausedEl.hidden = true;
    again(true);
  });
  $('again').addEventListener('click', () => again(true));
  $('close').addEventListener('click', () => {
    if (ctx && typeof ctx.close === 'function') ctx.close();
  });

  const onVisibility = () => {
    if (document.hidden) pause();
  };
  document.addEventListener('visibilitychange', onVisibility);

  const ro = new ResizeObserver(() => {
    needLayout = true;
    if (paused) {
      // draw once more at the new size
      if (!raf) raf = requestAnimationFrame(frame);
    } else wake();
  });
  ro.observe(box);

  reset();
  wake();

  return {
    destroy() {
      dead = true;
      for (const t of timers) clearTimeout(t);
      timers.clear();
      cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      for (const a of box.getAnimations({ subtree: true })) a.cancel();
      elfImg.src = '';
      cv.width = 1;
      cv.height = 1;
      box.remove();
    },
  };
}
