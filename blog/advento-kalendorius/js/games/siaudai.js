// Šiaudų vėrimas: a sodas is threaded straw by straw on one long thread. The child leads
// a needle from knot to knot; every tap slides a golden straw from the bundle onto the
// thread (the doors of December 8 and 20).
// Level 1: four flat figures that grow: a triangle, a rhombus, a rhombus with a straw
// across (the child picks the first knot: only the two knots with three straws let one
// thread go round), and a butterfly of two rhombuses.
// Level 2: the true twelve-straw rombas (an octahedron) in soft perspective, then the
// rombas with a small four-straw pendant under it.
// Nobody gets stuck: the thread may pass through a straw a second time, as real sodas
// makers do. A figure finished with no straw used twice earns a gold star.

const NS = 'adv-siaudai';
let uid = 0;

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);
const easeBack = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function angleTo(a, b) {
  return Math.atan2(b.y - a.y, b.x - a.x);
}

function turnTo(a0, a1, t) {
  let d = (a1 - a0) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return a0 + d * t;
}

// ---------------------------------------------------------------------------
// The figures. Coordinates: x right, y down, z toward the viewer; one unit is
// one straw on level 1, the octahedron's radius on level 2.
// ---------------------------------------------------------------------------

const PERSP = 7;
const R3 = Math.sqrt(3);
const K = (x, y, z, nom, gen) => ({ x, y, z, nom, gen });

// the rombas is turned and seen from a little above: all six knots stand apart and
// no knot sits on a straw it does not belong to, even while the figure sways
const YAW = 0.78;
const TILT = 0.5;
const PA = 0.46;
const PH1 = 0.52;
const PH2 = 1.04;

const OCTA = [
  K(0, -1, 0, 'viršutinis mazgas', 'viršutinio mazgo'),
  K(0, 1, 0, 'apatinis mazgas', 'apatinio mazgo'),
  K(1, 0, 0, 'galinis dešinysis mazgas', 'galinio dešiniojo mazgo'),
  K(0, 0, 1, 'priekinis dešinysis mazgas', 'priekinio dešiniojo mazgo'),
  K(-1, 0, 0, 'priekinis kairysis mazgas', 'priekinio kairiojo mazgo'),
  K(0, 0, -1, 'galinis kairysis mazgas', 'galinio kairiojo mazgo'),
];
const OCTA_EDGES = [[0, 2], [0, 3], [0, 4], [0, 5], [2, 3], [3, 4], [4, 5], [5, 2], [1, 2], [1, 3], [1, 4], [1, 5]];

const DEFS = {
  1: [
    {
      key: 'trikampis',
      name: 'Trikampis',
      intro: 'Bakstelėk mirksintį mazgą – adata užvers šiaudą.',
      knots: [
        K(0, -R3 / 3, 0, 'viršutinis mazgas', 'viršutinio mazgo'),
        K(0.5, R3 / 6, 0, 'dešinysis mazgas', 'dešiniojo mazgo'),
        K(-0.5, R3 / 6, 0, 'kairysis mazgas', 'kairiojo mazgo'),
      ],
      edges: [[0, 1], [1, 2], [2, 0]],
      start: 0,
      top: 0,
    },
    {
      key: 'rombas',
      name: 'Rombas',
      intro: 'Dabar rombas. Keturi šiaudai – vienas siūlas!',
      knots: [
        K(0, -0.8, 0, 'viršutinis mazgas', 'viršutinio mazgo'),
        K(0.6, 0, 0, 'dešinysis mazgas', 'dešiniojo mazgo'),
        K(0, 0.8, 0, 'apatinis mazgas', 'apatinio mazgo'),
        K(-0.6, 0, 0, 'kairysis mazgas', 'kairiojo mazgo'),
      ],
      edges: [[0, 1], [1, 2], [2, 3], [3, 0]],
      start: 0,
      top: 0,
    },
    {
      key: 'skersinis',
      name: 'Rombas su skersiniu',
      intro: 'Rombas su skersiniu. Nuo kurio mazgo pradėsi? Rinkis!',
      knots: [
        K(0, -R3 / 2, 0, 'viršutinis mazgas', 'viršutinio mazgo'),
        K(0.5, 0, 0, 'dešinysis mazgas', 'dešiniojo mazgo'),
        K(0, R3 / 2, 0, 'apatinis mazgas', 'apatinio mazgo'),
        K(-0.5, 0, 0, 'kairysis mazgas', 'kairiojo mazgo'),
      ],
      edges: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 1]],
      start: null,
      top: 0,
    },
    {
      key: 'peteliske',
      name: 'Peteliškė',
      intro: 'Peteliškė iš dviejų rombų. Nepamiršk antro sparno!',
      knots: [
        K(-1.2, 0, 0, 'kairysis mazgas', 'kairiojo mazgo'),
        K(-0.6, -0.8, 0, 'kairysis viršutinis mazgas', 'kairiojo viršutinio mazgo'),
        K(0, 0, 0, 'vidurinis mazgas', 'vidurinio mazgo'),
        K(-0.6, 0.8, 0, 'kairysis apatinis mazgas', 'kairiojo apatinio mazgo'),
        K(0.6, -0.8, 0, 'dešinysis viršutinis mazgas', 'dešiniojo viršutinio mazgo'),
        K(1.2, 0, 0, 'dešinysis mazgas', 'dešiniojo mazgo'),
        K(0.6, 0.8, 0, 'dešinysis apatinis mazgas', 'dešiniojo apatinio mazgo'),
      ],
      edges: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5], [5, 6], [6, 2]],
      start: 0,
      top: 2,
    },
  ],
  2: [
    {
      key: 'rombas3d',
      name: 'Tikras rombas',
      intro: 'Tikras sodo rombas: dvylika šiaudų, šeši mazgai.',
      knots: OCTA,
      edges: OCTA_EDGES,
      start: 0,
      top: 0,
      yaw0: YAW,
      tilt: TILT,
      unit: Math.SQRT2,
    },
    {
      key: 'pakabukas',
      name: 'Rombas su pakabuku',
      intro: 'Dabar rombas su pakabuku. Pirmyn!',
      knots: [
        ...OCTA,
        K(-PA * Math.cos(YAW), 1 + PH1, -PA * Math.sin(YAW), 'pakabuko kairysis mazgas', 'pakabuko kairiojo mazgo'),
        K(PA * Math.cos(YAW), 1 + PH1, PA * Math.sin(YAW), 'pakabuko dešinysis mazgas', 'pakabuko dešiniojo mazgo'),
        K(0, 1 + PH2, 0, 'pakabuko apatinis mazgas', 'pakabuko apatinio mazgo'),
      ],
      edges: [...OCTA_EDGES, [1, 6], [1, 7], [6, 8], [7, 8]],
      start: 0,
      top: 0,
      yaw0: YAW,
      tilt: TILT,
      unit: Math.SQRT2,
    },
  ],
};

function project(f, view, out) {
  const cy = Math.cos(view.yaw);
  const sy = Math.sin(view.yaw);
  const ct = Math.cos(f.tilt);
  const st = Math.sin(f.tilt);
  for (let i = 0; i < f.n; i += 1) {
    const p = f.knots[i];
    const x1 = p.x * cy + p.z * sy;
    const zr = -p.x * sy + p.z * cy;
    const y2 = p.y * ct + zr * st;
    const z2 = -p.y * st + zr * ct;
    const k = PERSP / (PERSP - z2);
    const q = out[i];
    q.x = view.cx + x1 * k * view.s;
    q.y = view.cy + y2 * k * view.s;
    q.z = z2;
    q.d = zr;
    q.k = k;
  }
}

function prepare(def) {
  const f = { yaw0: 0, tilt: 0, unit: 1, ...def };
  f.n = f.knots.length;
  f.m = f.edges.length;
  f.adj = Array.from({ length: f.n }, () => []);
  f.edges.forEach(([a, b], e) => {
    f.adj[a].push({ e, to: b });
    f.adj[b].push({ e, to: a });
  });
  const pts = f.knots.map(() => ({}));
  const box = (yaw) => {
    project(f, { cx: 0, cy: 0, s: 1, yaw }, pts);
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  };
  const b = box(f.yaw0);
  f.ox = (b.x0 + b.x1) / 2;
  f.oy = (b.y0 + b.y1) / 2;
  f.bw = b.x1 - b.x0;
  f.bh = b.y1 - b.y0;
  // the box the figure sweeps while it turns on its thread
  const sp = { x0: 0, x1: 0, y0: Infinity, y1: -Infinity };
  for (let i = 0; i < 36; i += 1) {
    const s = box(f.yaw0 + (i / 36) * TAU);
    sp.x0 = Math.min(sp.x0, s.x0);
    sp.x1 = Math.max(sp.x1, s.x1);
    sp.y0 = Math.min(sp.y0, s.y0);
    sp.y1 = Math.max(sp.y1, s.y1);
  }
  f.sw = Math.max(-sp.x0, sp.x1) * 2;
  f.sh = sp.y1 - sp.y0;
  f.soy = (sp.y0 + sp.y1) / 2;
  // a little joint on every straw, at its own place
  f.nodes = f.edges.map((_, e) => 0.28 + ((e * 37 + f.key.length * 11) % 44) / 100);
  return f;
}

const FIGURES = { 1: DEFS[1].map(prepare), 2: DEFS[2].map(prepare) };

// ---------------------------------------------------------------------------
// One thread through all the straws still missing (`count[e] === 0`)
// ---------------------------------------------------------------------------

function reach(f, count, from, skip) {
  const seen = new Array(f.n).fill(false);
  const stack = [from];
  seen[from] = true;
  while (stack.length) {
    const v = stack.pop();
    for (const { e, to } of f.adj[v]) {
      if (count[e] !== 0 || e === skip || seen[to]) continue;
      seen[to] = true;
      stack.push(to);
    }
  }
  return seen;
}

// can every missing straw be threaded from knot `c` without using a straw twice?
function eulerFrom(f, count, c) {
  const deg = new Array(f.n).fill(0);
  let left = 0;
  f.edges.forEach(([a, b], e) => {
    if (count[e] !== 0) return;
    deg[a] += 1;
    deg[b] += 1;
    left += 1;
  });
  if (!left) return true;
  if (!deg[c]) return false;
  const seen = reach(f, count, c, -1);
  let odd = 0;
  for (let v = 0; v < f.n; v += 1) {
    if (deg[v] && !seen[v]) return false;
    if (deg[v] % 2) odd += 1;
  }
  if (odd === 0) return true;
  return odd === 2 && deg[c] % 2 === 1;
}

// Fleury: never take a bridge of the straws still missing unless it is the only way on
function fleuryStep(f, count, c) {
  const options = f.adj[c].filter((o) => count[o.e] === 0);
  if (options.length === 1) return options[0];
  for (const o of options) {
    if (reach(f, count, c, o.e)[o.to]) return o;
  }
  return options[0];
}

// When no one-thread path is left: the first step of a way through every missing straw
// that passes the fewest straws a second time (a cheapest-first search over the knot and
// the set of straws still missing; the figures are small enough for that).
function cheapestStep(f, count, c) {
  const m = f.m;
  let mask = 0;
  for (let e = 0; e < m; e += 1) if (count[e] === 0) mask |= 1 << e;
  const all = (1 << m) - 1;
  const size = f.n * (1 << m);
  const dist = new Uint8Array(size).fill(255);
  const first = new Int8Array(size).fill(-1);
  const startState = c * (1 << m) + mask;
  dist[startState] = 0;
  let cur = [startState];
  let next = [];
  for (let cost = 0; cur.length && cost < 250; cost += 1) {
    for (let i = 0; i < cur.length; i += 1) {
      const s = cur[i];
      if (dist[s] !== cost) continue;
      const v = Math.floor(s / (1 << m));
      const mk = s & all;
      if (mk === 0) return f.adj[c][first[s]];
      const adj = f.adj[v];
      for (let j = 0; j < adj.length; j += 1) {
        const bit = 1 << adj[j].e;
        const fresh = (mk & bit) !== 0;
        const t = adj[j].to * (1 << m) + (mk & ~bit);
        const nc = cost + (fresh ? 0 : 1);
        if (nc >= dist[t]) continue;
        dist[t] = nc;
        first[t] = s === startState ? j : first[s];
        (fresh ? cur : next).push(t);
      }
    }
    cur = next;
    next = [];
  }
  return f.adj[c][0];
}

function hintStep(f, count, c) {
  if (eulerFrom(f, count, c)) return fleuryStep(f, count, c);
  return cheapestStep(f, count, c);
}

function bestStart(f) {
  const none = new Array(f.m).fill(0);
  for (let v = 0; v < f.n; v += 1) {
    if (f.adj[v].length % 2 === 1 && eulerFrom(f, none, v)) return v;
  }
  for (let v = 0; v < f.n; v += 1) if (eulerFrom(f, none, v)) return v;
  return 0;
}

// ---------------------------------------------------------------------------
// Drawing: a golden straw, a ghost straw, the thread
// ---------------------------------------------------------------------------

function strawPath(c, len, w) {
  const h = w / 2;
  const r = Math.min(h * 0.7, len / 2);
  c.beginPath();
  c.moveTo(r, -h);
  c.lineTo(len - r, -h);
  c.quadraticCurveTo(len, -h, len, -h + r);
  c.lineTo(len, h - r);
  c.quadraticCurveTo(len, h, len - r, h);
  c.lineTo(r, h);
  c.quadraticCurveTo(0, h, 0, h - r);
  c.lineTo(0, -h + r);
  c.quadraticCurveTo(0, -h, r, -h);
  c.closePath();
}

// o: { alpha, dim (0..1, far), gleam (0..1 or -1), node (0..1) }
function drawStraw(c, ax, ay, bx, by, w, o) {
  if (bx < ax) {
    [ax, bx] = [bx, ax];
    [ay, by] = [by, ay];
  }
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  if (len < 3 || w < 0.6) return;
  c.save();
  c.translate(ax, ay);
  c.rotate(Math.atan2(dy, dx));
  if (o && o.alpha !== undefined) c.globalAlpha *= o.alpha;
  const h = w / 2;
  strawPath(c, len, w);
  const body = c.createLinearGradient(0, -h, 0, h);
  body.addColorStop(0, '#9A6A1C');
  body.addColorStop(0.17, '#E2AC40');
  body.addColorStop(0.36, '#FDEBAE');
  body.addColorStop(0.56, '#EFC453');
  body.addColorStop(0.85, '#BA8327');
  body.addColorStop(1, '#7A4F12');
  c.fillStyle = body;
  c.fill();
  if (len > w * 1.6) {
    const ends = c.createLinearGradient(0, 0, len, 0);
    const e = Math.min(0.45, (w * 0.95) / len);
    ends.addColorStop(0, 'rgba(96, 56, 8, 0.62)');
    ends.addColorStop(e, 'rgba(96, 56, 8, 0)');
    ends.addColorStop(1 - e, 'rgba(96, 56, 8, 0)');
    ends.addColorStop(1, 'rgba(96, 56, 8, 0.62)');
    c.fillStyle = ends;
    c.fill();
  }
  if (o && o.node && w > 3.2 && len > w * 3) {
    const nx = len * o.node;
    c.fillStyle = 'rgba(126, 80, 16, 0.4)';
    c.fillRect(nx - w * 0.15, -h + 0.6, w * 0.3, w - 1.2);
    c.fillStyle = 'rgba(255, 246, 210, 0.55)';
    c.fillRect(nx + w * 0.15, -h + 0.6, Math.max(0.8, w * 0.08), w - 1.2);
  }
  if (w > 2.4) {
    const inset = Math.min(w * 0.6, len * 0.3);
    c.strokeStyle = 'rgba(255, 253, 236, 0.82)';
    c.lineWidth = Math.max(0.8, w * 0.12);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(inset, -h * 0.45);
    c.lineTo(len - inset, -h * 0.45);
    c.stroke();
  }
  if (o && o.dim > 0.01) {
    strawPath(c, len, w);
    c.fillStyle = `rgba(14, 28, 70, ${o.dim.toFixed(3)})`;
    c.fill();
  }
  if (o && o.gleam >= 0 && o.gleam <= 1) {
    const gx = -w * 2 + (len + w * 4) * o.gleam;
    const sh = c.createLinearGradient(gx - w * 1.8, 0, gx + w * 1.8, 0);
    sh.addColorStop(0, 'rgba(255, 255, 240, 0)');
    sh.addColorStop(0.5, 'rgba(255, 255, 240, 0.92)');
    sh.addColorStop(1, 'rgba(255, 255, 240, 0)');
    strawPath(c, len, w);
    c.fillStyle = sh;
    c.fill();
  }
  c.restore();
}

function drawGhost(c, ax, ay, bx, by, w, alpha, live, off) {
  if (alpha <= 0.01) return;
  c.save();
  c.globalAlpha *= alpha;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(ax, ay);
  c.lineTo(bx, by);
  c.strokeStyle = live ? 'rgba(255, 214, 130, 0.16)' : 'rgba(205, 220, 250, 0.08)';
  c.lineWidth = w;
  c.stroke();
  c.setLineDash([Math.max(2.2, w * 0.5), Math.max(4.5, w * 0.95)]);
  c.lineDashOffset = off;
  c.strokeStyle = live ? 'rgba(255, 228, 156, 0.98)' : 'rgba(224, 234, 252, 0.6)';
  c.lineWidth = Math.max(2.2, w * 0.34);
  c.stroke();
  c.restore();
}

function strokeThread(c, pts, w, alpha) {
  if (pts.length < 4 || alpha <= 0.01) return;
  c.save();
  c.globalAlpha *= alpha;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.strokeStyle = '#5E1022';
  c.lineWidth = w + 1.2;
  c.stroke();
  c.strokeStyle = '#C23E5A';
  c.lineWidth = w;
  c.stroke();
  c.restore();
}

// ---------------------------------------------------------------------------
// The window, the wall and the table (an SVG drawn once per size)
// ---------------------------------------------------------------------------

function spruce(x, y, h) {
  const w = h * 0.46;
  const f = (n) => n.toFixed(1);
  return `M${f(x)} ${f(y - h)}L${f(x + w * 0.42)} ${f(y - h * 0.62)}H${f(x + w * 0.2)}L${f(x + w * 0.72)} ${f(y - h * 0.3)}H${f(x + w * 0.36)}L${f(x + w)} ${f(y - h * 0.04)}H${f(x - w)}L${f(x - w * 0.36)} ${f(y - h * 0.3)}H${f(x - w * 0.72)}L${f(x - w * 0.2)} ${f(y - h * 0.62)}H${f(x - w * 0.42)}Z`;
}

function sceneSVG(G, id) {
  const { W, H, win, glass: q, tableY, fr } = G;
  const r = rng(11);
  const f = (n) => n.toFixed(1);
  const hz = q.y + q.h * 0.84;
  const ridge = (base, amp, f1, p1, f2, p2) => (u) => base - amp * (0.62 * Math.sin(u * f1 + p1) + 0.38 * Math.sin(u * f2 + p2));
  const far = ridge(hz - q.h * 0.035, q.h * 0.035, 5.1, 1.3, 11.7, 0.4);
  const near = ridge(hz + q.h * 0.05, q.h * 0.045, 3.3, 2.1, 8.9, 0.2);
  const hill = (fn) => {
    let d = `M${f(q.x - 2)} ${f(q.y + q.h + 2)}`;
    for (let x = q.x - 2; x <= q.x + q.w + 12; x += 10) d += `L${f(x)} ${f(fn((x - q.x) / q.w))}`;
    return `${d}L${f(q.x + q.w + 12)} ${f(q.y + q.h + 2)}Z`;
  };
  const glowR = Math.max(G.field.w, G.field.h) * 0.75;
  let s = `<svg class="${NS}__scenesvg" viewBox="0 0 ${f(W)} ${f(H)}" width="${f(W)}" height="${f(H)}" focusable="false" aria-hidden="true">`
    + '<defs>'
    + `<linearGradient id="${id}s" gradientUnits="userSpaceOnUse" x1="0" y1="${f(q.y)}" x2="0" y2="${f(hz)}">`
    + '<stop offset="0" stop-color="#081231"/><stop offset=".38" stop-color="#112862"/><stop offset=".72" stop-color="#22428A"/><stop offset=".93" stop-color="#4C6CB3"/><stop offset="1" stop-color="#859DD6"/></linearGradient>'
    + `<linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#AEC0EA"/><stop offset="1" stop-color="#6A84C4"/></linearGradient>`
    + `<linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1C1936"/><stop offset="1" stop-color="#36283A"/></linearGradient>`
    + `<linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#83583A"/><stop offset=".5" stop-color="#5F3E24"/><stop offset="1" stop-color="#3E2614"/></linearGradient>`
    + `<linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#875731"/><stop offset=".3" stop-color="#6A4122"/><stop offset="1" stop-color="#3B220F"/></linearGradient>`
    + `<radialGradient id="${id}p" gradientUnits="userSpaceOnUse" cx="${f(G.lampX)}" cy="${f(tableY + 4)}" r="${f(Math.max(W * 0.5, 260))}"><stop offset="0" stop-color="#FFDDA6" stop-opacity=".62"/><stop offset=".42" stop-color="#FFB46A" stop-opacity=".2"/><stop offset="1" stop-color="#FFB46A" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="${id}g" gradientUnits="userSpaceOnUse" cx="${f(G.lampX)}" cy="${f(G.lampY)}" r="${f(glowR)}"><stop offset="0" stop-color="#FFC983" stop-opacity=".26"/><stop offset=".55" stop-color="#FFB060" stop-opacity=".08"/><stop offset="1" stop-color="#FFB060" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="${id}r"><stop offset="0" stop-color="#EEF4FF" stop-opacity=".42"/><stop offset=".55" stop-color="#EEF4FF" stop-opacity=".12"/><stop offset="1" stop-color="#EEF4FF" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="${id}v"><stop offset="0" stop-color="#FFC66E" stop-opacity=".95"/><stop offset="1" stop-color="#FFC66E" stop-opacity="0"/></radialGradient>`
    + `<pattern id="${id}d" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M13 4 22 13 13 22 4 13Z" fill="none" stroke="#F9E29A" stroke-opacity=".07" stroke-width="1.3"/><circle cx="13" cy="4" r="1.3" fill="#B3324A" fill-opacity=".22"/></pattern>`
    + `<clipPath id="${id}c"><rect x="${f(q.x)}" y="${f(q.y)}" width="${f(q.w)}" height="${f(q.h)}"/></clipPath>`
    + '</defs>';

  // the wall around the window, lit by the lamp
  s += `<rect width="${f(W)}" height="${f(H)}" fill="url(#${id}w)"/>`
    + `<rect width="${f(W)}" height="${f(H)}" fill="url(#${id}d)"/>`;
  if (G.side) {
    s += `<ellipse cx="${f(G.panel.x + G.panel.w * 0.5)}" cy="${f(G.panel.y + G.panel.h * 0.36)}" rx="${f(G.panel.w * 0.9)}" ry="${f(G.panel.h * 0.6)}" fill="#FFB46A" fill-opacity=".1"/>`;
  }

  // outside: the blue hour
  s += `<g clip-path="url(#${id}c)">`
    + `<rect x="${f(q.x)}" y="${f(q.y)}" width="${f(q.w)}" height="${f(q.h)}" fill="url(#${id}s)"/>`;
  const stars = Math.round(clamp((q.w * q.h) / 14000, 10, 40));
  for (let i = 0; i < stars; i += 1) {
    const x = q.x + r() * q.w;
    const y = q.y + r() ** 1.6 * q.h * 0.5;
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.5 + r() * 0.9)}" fill="#F4F7FC" fill-opacity="${(0.35 + r() * 0.55).toFixed(2)}"/>`;
  }
  // a low sliver of moon, far to one side
  const mr = clamp(q.w * 0.022, 7, 15);
  const mx = q.x + q.w * 0.86;
  // upright, the elf's bubble spans the window: the moon rises just under it, never half behind it
  const my = G.side ? q.y + q.h * 0.2 : G.elf.y + G.elf.h + mr * 2.4;
  // (the second circle is cut from the same sky, which leaves a thin crescent)
  s += `<circle cx="${f(mx)}" cy="${f(my)}" r="${f(mr * 2.2)}" fill="#C9D8F6" fill-opacity=".07"/>`
    + `<circle cx="${f(mx)}" cy="${f(my)}" r="${f(mr)}" fill="#F6F0DA"/>`
    + `<circle cx="${f(mx + mr * 0.42)}" cy="${f(my - mr * 0.18)}" r="${f(mr * 0.9)}" fill="url(#${id}s)"/>`;
  s += `<path d="${hill(far)}" fill="#3B5698"/>`
    + `<path d="${hill(far)}" fill="none" stroke="#7F97D2" stroke-opacity=".55" stroke-width="1.4"/>`;
  const trees = Math.round(clamp(q.w / 34, 8, 34));
  let firs = '';
  for (let i = 0; i < trees; i += 1) {
    const u = (i + r() * 0.8) / trees;
    const x = q.x + u * q.w;
    const h = clamp(q.h * (0.03 + r() * 0.035), 7, 30);
    firs += spruce(x, far(u) + 2, h);
  }
  s += `<path d="${firs}" fill="#172A5E"/>`;
  s += `<path d="${hill(near)}" fill="url(#${id}h)"/>`
    + `<path d="${hill(near)}" fill="none" stroke="#DCE6F8" stroke-opacity=".7" stroke-width="1.6"/>`;
  // two little houses with a warm window each
  for (const u of [0.17, 0.71]) {
    const x = q.x + u * q.w;
    const y = near(u) + 3;
    const hh = clamp(q.h * 0.028, 8, 15);
    const w = hh * 1.45;
    s += `<circle cx="${f(x)}" cy="${f(y - hh * 0.4)}" r="${f(hh * 1.5)}" fill="url(#${id}v)" fill-opacity=".3"/>`
      + `<rect x="${f(x + w * 0.18)}" y="${f(y - hh * 1.62)}" width="${f(hh * 0.2)}" height="${f(hh * 0.5)}" fill="#22356E"/>`
      + `<path d="M${f(x - w / 2)} ${f(y)}V${f(y - hh * 0.9)}H${f(x + w / 2)}V${f(y)}Z" fill="#22356E"/>`
      + `<path d="M${f(x - w * 0.64)} ${f(y - hh * 0.82)}L${f(x)} ${f(y - hh * 1.62)}L${f(x + w * 0.64)} ${f(y - hh * 0.82)}Q${f(x)} ${f(y - hh * 0.98)} ${f(x - w * 0.64)} ${f(y - hh * 0.82)}Z" fill="#E6EDFA"/>`
      + `<rect x="${f(x - w * 0.3)}" y="${f(y - hh * 0.62)}" width="${f(hh * 0.32)}" height="${f(hh * 0.3)}" rx=".8" fill="#FFCB68"/>`
      + `<rect x="${f(x + w * 0.08)}" y="${f(y - hh * 0.62)}" width="${f(hh * 0.32)}" height="${f(hh * 0.3)}" rx=".8" fill="#FFCB68" fill-opacity=".75"/>`;
  }
  // frost in the corners of the glass and a sheen across it
  const fr0 = Math.max(q.w, q.h) * 0.2;
  s += `<circle cx="${f(q.x)}" cy="${f(q.y + q.h)}" r="${f(fr0)}" fill="url(#${id}r)"/>`
    + `<circle cx="${f(q.x + q.w)}" cy="${f(q.y + q.h)}" r="${f(fr0 * 0.85)}" fill="url(#${id}r)"/>`
    + `<circle cx="${f(q.x + q.w)}" cy="${f(q.y)}" r="${f(fr0 * 0.55)}" fill="url(#${id}r)"/>`
    + `<circle cx="${f(q.x)}" cy="${f(q.y)}" r="${f(fr0 * 0.45)}" fill="url(#${id}r)"/>`;
  // snow on the outer sill
  let drift = `M${f(q.x - 2)} ${f(q.y + q.h + 2)}`;
  for (let x = q.x - 2; x <= q.x + q.w + 12; x += 12) {
    const u = (x - q.x) / q.w;
    drift += `L${f(x)} ${f(q.y + q.h - clamp(q.h * 0.018, 4, 10) * (1.1 + 0.5 * Math.sin(u * 17 + 1) + 0.3 * Math.sin(u * 41)))}`;
  }
  drift += `L${f(q.x + q.w + 12)} ${f(q.y + q.h + 2)}Z`;
  s += `<path d="${drift}" fill="#E9F0FC"/>`
    + `<path d="${drift}" fill="none" stroke="#A9BDE6" stroke-width="1.2" stroke-opacity=".8"/>`;
  s += `<path d="M${f(q.x + q.w * 0.08)} ${f(q.y + q.h)}L${f(q.x + q.w * 0.3)} ${f(q.y)}H${f(q.x + q.w * 0.36)}L${f(q.x + q.w * 0.14)} ${f(q.y + q.h)}Z" fill="#FFFFFF" fill-opacity=".03"/>`
    + `<path d="M${f(q.x + q.w * 0.18)} ${f(q.y + q.h)}L${f(q.x + q.w * 0.4)} ${f(q.y)}H${f(q.x + q.w * 0.42)}L${f(q.x + q.w * 0.2)} ${f(q.y + q.h)}Z" fill="#FFFFFF" fill-opacity=".035"/>`;
  // the lamp's light caught in the glass
  s += `<rect x="${f(q.x)}" y="${f(q.y)}" width="${f(q.w)}" height="${f(q.h)}" fill="url(#${id}g)"/>`;
  s += '</g>';

  // the window frame
  const o = win;
  s += `<path fill-rule="evenodd" d="M${f(o.x)} ${f(o.y)}H${f(o.x + o.w)}V${f(o.y + o.h)}H${f(o.x)}Z M${f(q.x)} ${f(q.y)}V${f(q.y + q.h)}H${f(q.x + q.w)}V${f(q.y)}Z" fill="url(#${id}f)"/>`
    + `<rect x="${f(q.x - 1)}" y="${f(q.y - 1)}" width="${f(q.w + 2)}" height="${f(q.h + 2)}" fill="none" stroke="#2A170A" stroke-opacity=".7" stroke-width="2.4"/>`
    + `<path d="M${f(q.x - 2)} ${f(q.y + q.h + 2)}H${f(q.x + q.w + 2)}V${f(q.y - 2)}" fill="none" stroke="#D9A46B" stroke-opacity=".55" stroke-width="1.6"/>`
    + `<rect x="${f(o.x + 0.8)}" y="${f(o.y + 0.8)}" width="${f(o.w - 1.6)}" height="${f(o.h - 1.6)}" rx="2" fill="none" stroke="#B98656" stroke-opacity=".5" stroke-width="1.2"/>`;
  // a little brass hook at each top corner for the garland
  for (const x of [q.x + clamp(q.w * 0.012, 6, 12), q.x + q.w - clamp(q.w * 0.012, 6, 12)]) {
    s += `<circle cx="${f(x)}" cy="${f(q.y + fr * 0.15)}" r="${f(clamp(fr * 0.32, 2.6, 4.4))}" fill="#C99A45" stroke="#7A5418" stroke-width="1"/>`;
  }

  // the table
  const th = H - tableY;
  s += `<rect x="0" y="${f(tableY)}" width="${f(W)}" height="${f(th)}" fill="url(#${id}t)"/>`;
  for (let i = 0; i < 7; i += 1) {
    const y = tableY + th * (0.12 + i * 0.13) + r() * 3;
    s += `<path d="M0 ${f(y)}Q${f(W * 0.25)} ${f(y + 2.5)} ${f(W * 0.5)} ${f(y - 1)}T${f(W)} ${f(y + 1.5)}" fill="none" stroke="#2A1304" stroke-opacity=".2" stroke-width="1"/>`;
  }
  for (const u of [0.42, 0.78]) {
    const y = tableY + th * u;
    s += `<path d="M0 ${f(y)}H${f(W)}" stroke="#1E0D02" stroke-opacity=".38" stroke-width="1.6"/>`
      + `<path d="M0 ${f(y + 1.6)}H${f(W)}" stroke="#FFD9A6" stroke-opacity=".08" stroke-width="1"/>`;
  }
  s += `<rect x="0" y="${f(tableY)}" width="${f(W)}" height="${f(th)}" fill="url(#${id}p)"/>`
    + `<rect x="0" y="${f(tableY)}" width="${f(W)}" height="${f(Math.min(10, th * 0.15))}" fill="#1A0C03" fill-opacity=".35"/>`
    + `<path d="M0 ${f(tableY + 0.8)}H${f(W)}" stroke="#FFD6A0" stroke-opacity=".38" stroke-width="1.4"/>`;

  // a linen napkin under the straw bundle, with a red running stitch
  const b = G.bundle;
  if (b) {
    const nx = b.x + b.w * 0.04;
    const ny = Math.max(tableY + 4, b.y + b.h * 0.08);
    const nw = b.w * 0.92;
    const nh = Math.min(b.h * 0.86, H - ny - 4);
    const cx = nx + nw / 2;
    const cy = ny + nh / 2;
    s += `<g transform="rotate(-2.5 ${f(cx)} ${f(cy)})">`
      + `<rect x="${f(nx + 3)}" y="${f(ny + 5)}" width="${f(nw)}" height="${f(nh)}" rx="5" fill="#1A0C03" fill-opacity=".35"/>`
      + `<rect x="${f(nx)}" y="${f(ny)}" width="${f(nw)}" height="${f(nh)}" rx="5" fill="#EDE2CB"/>`
      + `<rect x="${f(nx)}" y="${f(ny)}" width="${f(nw)}" height="${f(nh)}" rx="5" fill="none" stroke="#C9B48E" stroke-width="1.2"/>`
      + `<rect x="${f(nx + 6)}" y="${f(ny + 6)}" width="${f(nw - 12)}" height="${f(nh - 12)}" rx="3" fill="none" stroke="#B3324A" stroke-width="1.6" stroke-dasharray="5 4" stroke-opacity=".85"/>`
      + '</g>';
  }
  s += '</svg>';
  return s;
}

// ---------------------------------------------------------------------------
// Little pictures drawn once
// ---------------------------------------------------------------------------

const HAND = `<svg class="${NS}__handsvg" viewBox="0 0 54 70" aria-hidden="true" focusable="false"><g transform="rotate(-16 15 3)">`
  + '<path d="M10.5 27V8.5C10.5 5.2 12.6 3 15.2 3C17.8 3 19.9 5.2 19.9 8.5V22.4C21 20.6 23 19.8 25 20.1C27.2 20.4 28.7 22 29 24.1C30 22.4 32 21.7 34 22.1C36.1 22.6 37.5 24.3 37.6 26.5C38.7 25.4 40.4 25 41.9 25.6C43.8 26.4 44.7 28.2 44.7 30.3V37.5C44.7 46.6 38.8 52.4 30.2 52.4H24.6C19.6 52.4 16.2 50.2 13.6 46.2L6.4 35.4C5.1 33.4 5.6 30.9 7.6 29.7C9.2 28.7 10.5 29.2 10.5 29.2Z" fill="#FFF2E1" stroke="#7A4B2A" stroke-width="2.2" stroke-linejoin="round"/>'
  + '<path d="M19.9 22.4V30M29 24.1V31M37.6 26.5V32" fill="none" stroke="#7A4B2A" stroke-width="1.8" stroke-linecap="round" stroke-opacity=".55"/>'
  + '<path d="M12.6 8.2C12.8 6.4 13.9 5.2 15.2 5.2" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" stroke-opacity=".9"/>'
  + '<rect x="17" y="50" width="31" height="15" rx="4" transform="rotate(-6 32 57)" fill="#B3324A" stroke="#6E1528" stroke-width="1.6"/>'
  + '<path d="M22 51.5V64M26 51V63.6M30 50.6V63.2M34 50.2V62.8M38 49.8V62.4M42 49.4V62" transform="rotate(-6 32 57)" stroke="#8C1F37" stroke-width="1.4" stroke-linecap="round"/>'
  + '</g></svg>';

const STAR = `<svg class="${NS}__starsvg" viewBox="0 0 48 48" aria-hidden="true" focusable="false">`
  + '<path d="M24 3.5l6.2 12.6 13.9 2-10 9.8 2.4 13.8L24 35.2l-12.5 6.5 2.4-13.8-10-9.8 13.9-2z" fill="#EDBE4E" stroke="#B4842A" stroke-width="2" stroke-linejoin="round"/>'
  + '<path d="M24 9.6l4.2 8.6 9.4 1.4" fill="none" stroke="#FFF4C8" stroke-width="2.4" stroke-linecap="round" stroke-opacity=".9"/>'
  + '</svg>';

const MINI_STAR = (on) => `<svg class="${NS}__ministar${on ? ' is-on' : ''}" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M24 3.5l6.2 12.6 13.9 2-10 9.8 2.4 13.8L24 35.2l-12.5 6.5 2.4-13.8-10-9.8 13.9-2z"/></svg>`;

const UNDO_ICON = `<svg class="${NS}__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8.5 13.5 3.8 8.8l4.7-4.7"/><path d="M4.4 8.8h10a5.6 5.6 0 0 1 0 11.2H11"/></svg>`;
const HINT_ICON = `<svg class="${NS}__icon ${NS}__icon--fill" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.6l2.1 6.6 6.7 2.4-6.7 2.4L12 20.6l-2.1-6.6-6.7-2.4 6.7-2.4z"/><circle cx="19.2" cy="4.6" r="1.7"/><circle cx="4.8" cy="19" r="1.3"/></svg>`;
const KNOT_ICON = `<svg class="${NS}__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 11.5C9.4 7.6 4.2 6.3 3.6 9.6c-.6 3.3 4.4 3.9 8.4 1.9z"/><path d="M12 11.5c2.6-3.9 7.8-5.2 8.4-1.9.6 3.3-4.4 3.9-8.4 1.9z"/><path d="M11 12.2 7.6 19.8M13 12.2l3.4 7.6"/></svg>`;

function makeBallSprite(px) {
  const c = document.createElement('canvas');
  c.width = px;
  c.height = px;
  const s = c.getContext('2d');
  const r = px / 2;
  const body = s.createRadialGradient(r * 0.72, r * 0.62, r * 0.08, r, r, r);
  body.addColorStop(0, '#F7A0B2');
  body.addColorStop(0.3, '#D44C68');
  body.addColorStop(0.72, '#9D2243');
  body.addColorStop(1, '#580A21');
  s.fillStyle = body;
  s.beginPath();
  s.arc(r, r, r * 0.95, 0, TAU);
  s.fill();
  // wound thread
  s.save();
  s.beginPath();
  s.arc(r, r, r * 0.93, 0, TAU);
  s.clip();
  const turns = [[0.3, 0.32], [0.95, 0.5], [1.7, 0.24], [2.35, 0.42], [-0.45, 0.58], [1.25, 0.16]];
  turns.forEach(([a, k], i) => {
    s.strokeStyle = i % 2 ? 'rgba(255, 178, 196, 0.38)' : 'rgba(70, 4, 24, 0.42)';
    s.lineWidth = r * 0.085;
    s.beginPath();
    s.ellipse(r, r, r * 0.97, r * k, a, 0, TAU);
    s.stroke();
  });
  s.restore();
  s.fillStyle = 'rgba(255, 255, 255, 0.6)';
  s.beginPath();
  s.ellipse(r * 0.66, r * 0.58, r * 0.24, r * 0.13, -0.65, 0, TAU);
  s.fill();
  s.strokeStyle = 'rgba(60, 4, 20, 0.55)';
  s.lineWidth = r * 0.07;
  s.beginPath();
  s.arc(r, r, r * 0.92, 0, TAU);
  s.stroke();
  return c;
}

function makeFlakeSprite(px) {
  const c = document.createElement('canvas');
  c.width = px;
  c.height = px;
  const s = c.getContext('2d');
  const r = px / 2;
  const gr = s.createRadialGradient(r, r, 0, r, r, r);
  gr.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gr.addColorStop(0.35, 'rgba(240, 246, 255, 0.85)');
  gr.addColorStop(1, 'rgba(220, 232, 255, 0)');
  s.fillStyle = gr;
  s.fillRect(0, 0, px, px);
  return c;
}

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

const LINES = {
  move: ['Šmurkšt – ir ant siūlo!', 'Puikiai veri!', 'Siūlas bėga kaip upelis.', 'Dar vienas – ir dar!', 'Kaip tikras meistras!'],
  goodStart: 'Gera vieta! Čia susitinka trys šiaudai.',
  okStart: 'Gerai, bandom!',
  chooseAgain: 'Rinkis pradžią iš naujo.',
  repeat: 'Per tą patį šiaudą dukart? Taip daro ir tikri meistrai!',
  stuck: 'Čia visi šiaudai jau suverti. Grįžk per suvertą šiaudą!',
  nope: ['Iki ten šiaudo nėra.', 'Adata ten nepasieks – rinkis mirksintį!'],
  self: 'Adata jau čia!',
  undo: 'Šiaudas grįžo į ryšulį.',
  nothing: 'Nėra ko atšaukti.',
  hint: ['Štai čia!', 'Pabandyk šitą!'],
  hintBack: 'Grįžk per šitą šiaudą.',
  hintStart: 'Pradėk ten, kur susitinka trys šiaudai.',
  idle: 'Psst… gal čia?',
  ready: 'Visi šiaudai ant siūlo! Surišk mazgą.',
  star: 'Vienu siūlu! Nė vieno šiaudo dukart.',
  tied: ['Tvirtai surišta! Kabinam.', 'Gražuolis! Keliauja į girliandą.'],
  end1: 'Visa girlianda! Čia tai meistro darbas.',
  end2: 'Tokio rombo nebūtų suvėręs nė mano senelis!',
};

// ---------------------------------------------------------------------------
// The game
// ---------------------------------------------------------------------------

const SPIN = 0.0012; // radians per millisecond while a tied figure turns on its thread
const SPIN_SLOW = 0.00055; // in the garland

function px(el, props) {
  for (const [k, v] of Object.entries(props)) el.style.setProperty(k, typeof v === 'number' ? `${Math.round(v * 10) / 10}px` : v);
}

export function mount(root, ctx) {
  const level = ctx && ctx.level === 2 ? 2 : 1;
  const calm = !!(ctx && ctx.reducedMotion);
  const elf = (ctx && ctx.elfName) || 'Nykštukas';
  const assets = (ctx && ctx.assets) || '/blog/assets/advento-kalendorius/';
  const figs = FIGURES[level];
  const kept = ctx && ctx.saved && typeof ctx.saved === 'object' ? Number(ctx.saved.one) : 0;
  let totalOne = Number.isFinite(kept) && kept > 0 ? Math.floor(kept) : 0;

  uid += 1;
  const sid = `${NS}-${uid}-`;

  const box = document.createElement('div');
  box.className = `${NS} ${NS}--l${level}${calm ? ' is-calm' : ''}`;
  box.innerHTML = `<div class="${NS}__scene" aria-hidden="true"></div>`
    + `<div class="${NS}__glow" aria-hidden="true"></div>`
    + `<canvas class="${NS}__canvas" aria-hidden="true"></canvas>`
    + `<div class="${NS}__knots" role="group" aria-label="Figūros mazgai"></div>`
    + `<div class="${NS}__hand" aria-hidden="true"><div class="${NS}__handin">${HAND}</div></div>`
    + `<div class="${NS}__star" aria-hidden="true">${STAR}<span>Vienu siūlu!</span></div>`
    + `<div class="${NS}__pic" aria-hidden="true" hidden><img class="${NS}__picimg" src="${assets}${level === 1 ? 'lipdukai/08.webp' : 'durys/02.webp'}" alt="" decoding="async" /></div>`
    + `<div class="${NS}__elf">`
    + `<div class="${NS}__portrait"><img class="${NS}__face" src="${assets}nykstukas.webp" alt="" decoding="async" /></div>`
    + `<p class="${NS}__bubble"><span class="${NS}__who"></span><span class="${NS}__line"></span></p>`
    + '</div>'
    + `<div class="${NS}__tools">`
    + `<button type="button" class="${NS}__tool ${NS}__undo" aria-label="Atgal">${UNDO_ICON}<span class="${NS}__toolname">Atgal</span></button>`
    + `<button type="button" class="${NS}__tool ${NS}__hint">${HINT_ICON}<span class="${NS}__toolname">Patark</span></button>`
    + `<button type="button" class="adv-go ${NS}__tie" hidden>${KNOT_ICON}<span>Surišk mazgą!</span></button>`
    + '</div>'
    + `<div class="${NS}__bundle">`
    + `<canvas class="${NS}__sheaf" aria-hidden="true"></canvas>`
    + `<p class="${NS}__tag"><span class="${NS}__tag-t">Liko šiaudų:</span> <b class="${NS}__tag-n">0</b></p>`
    + '</div>'
    + `<div class="${NS}__end" hidden><div class="${NS}__card">`
    + `<h2 class="${NS}__endtitle"></h2>`
    + `<p class="${NS}__stars"></p>`
    + `<p class="${NS}__total"></p>`
    + `<div class="${NS}__endbtns">`
    + `<button type="button" class="adv-go ${NS}__again">Dar kartą</button>`
    + `<button type="button" class="${NS}__close">Uždaryti</button>`
    + '</div></div></div>'
    + `<p class="${NS}__sr" aria-live="polite"></p>`;
  root.append(box);

  const $ = (sel) => box.querySelector(`.${NS}__${sel}`);
  const scene = $('scene');
  const canvas = $('canvas');
  const knotsEl = $('knots');
  const handEl = $('hand');
  const starEl = $('star');
  const picEl = $('pic');
  const face = $('face');
  const bubble = $('bubble');
  const lineEl = $('line');
  const tools = $('tools');
  const undoBtn = $('undo');
  const hintBtn = $('hint');
  const tieBtn = $('tie');
  const bundleEl = $('bundle');
  const sheaf = $('sheaf');
  const tagT = $('tag-t');
  const tagN = $('tag-n');
  const endEl = $('end');
  const endTitle = $('endtitle');
  const starsEl = $('stars');
  const totalEl = $('total');
  const againBtn = $('again');
  const srEl = $('sr');
  $('who').textContent = elf;

  const g = canvas.getContext('2d');
  const ball = makeBallSprite(72);
  const flake = makeFlakeSprite(24);

  // -------------------------------------------------------------------------
  // State
  // -------------------------------------------------------------------------

  let dead = false;
  let hidden = document.hidden;
  let raf = 0;
  let last = 0;
  let clock = 0;
  let waits = [];
  let idleTimer = 0;
  let idleShown = false;

  let W = 0;
  let H = 0;
  let dpr = 1;
  let geo = null;
  let flakes = [];

  let fi = 0;
  let fig = null;
  let path = [];
  let steps = [];
  let count = [];
  let phase = 'play'; // choose | play | ready | tie | away | end
  let made = [];
  let roundStars = 0;
  let remarked = false;
  let nopes = 0;
  let moves = 0;
  let doneSent = false;
  let refocus = false;

  const P = Array.from({ length: 12 }, () => ({ x: 0, y: 0, z: 0, d: 0, k: 1 }));
  const Q = Array.from({ length: 12 }, () => ({ x: 0, y: 0, z: 0, d: 0, k: 1 }));
  let move = null;
  let flights = [];
  const gleams = new Map();
  let sparks = [];
  let shake = null;
  let figT0 = 0;
  let needleT0 = 0;
  let tieT0 = 0;
  let tieStar = false;
  let tieKnot = 0;
  let tieYaw = 0;
  let awayT0 = 0;
  let endT0 = 0;
  let hintK = -1;
  let handOn = false;
  let handAt = null;
  let knotBtns = [];
  let focusK = 0;
  let lastWork = null;

  const later = (ms, fn) => {
    waits.push({ at: clock + ms, fn });
    kick();
  };

  // -------------------------------------------------------------------------
  // Words and the elf
  // -------------------------------------------------------------------------

  function announce(text) {
    srEl.textContent = text;
  }

  function say(text, sr, mood) {
    lineEl.textContent = text;
    announce(sr === undefined ? text : sr);
    if (calm) return;
    const frames = mood === 'joy'
      ? [{ transform: 'none' }, { transform: 'translateY(-9px) rotate(-6deg)', offset: 0.25 }, { transform: 'translateY(0) rotate(4deg)', offset: 0.5 }, { transform: 'translateY(-5px) rotate(-3deg)', offset: 0.72 }, { transform: 'none' }]
      : mood === 'hmm'
        ? [{ transform: 'none' }, { transform: 'rotate(9deg) translateX(3px)', offset: 0.35 }, { transform: 'rotate(-3deg)', offset: 0.7 }, { transform: 'none' }]
        : [{ transform: 'none' }, { transform: 'translateY(-5px) rotate(-3deg)', offset: 0.4 }, { transform: 'none' }];
    face.animate(frames, { duration: mood === 'joy' ? 900 : 520, easing: 'cubic-bezier(.3,.7,.4,1)' });
    bubble.animate([{ transform: 'scale(.94)', opacity: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.34,1.45,.6,1)' });
  }

  // -------------------------------------------------------------------------
  // Figure state helpers
  // -------------------------------------------------------------------------

  const here = () => (path.length ? path[path.length - 1] : -1);
  const missing = (e) => count[e] === 0;
  const leftCount = () => count.reduce((n, c) => n + (c === 0 ? 1 : 0), 0);
  const joined = (a, b) => (a < 0 ? null : fig.adj[a].find((o) => o.to === b) || null);
  const gen = (k) => fig.knots[k].gen;

  function knotLabel(i, c) {
    const kn = fig.knots[i];
    const free = fig.adj[i].filter((o) => missing(o.e)).length;
    let where;
    if (phase === 'choose') where = 'Gali pradėti čia';
    else if (i === c) where = 'Čia adata';
    else {
      const o = joined(c, i);
      if (!o) where = 'Nuo adatos čia šiaudo nėra';
      else where = missing(o.e) ? 'Gali vesti adatą čia' : 'Gali grįžti čia per suvertą šiaudą';
    }
    return `${cap(kn.nom)}. ${where}. Nesuvertų šiaudų prie jo: ${free}.`;
  }

  function paintKnots() {
    if (!fig) return;
    const c = here();
    const opts = c >= 0 ? fig.adj[c] : [];
    const go = new Set();
    for (const o of opts) if (missing(o.e)) go.add(o.to);
    const playing = phase === 'play';
    const stuck = playing && c >= 0 && go.size === 0 && leftCount() > 0;
    knotBtns.forEach((b, i) => {
      b.classList.toggle('is-go', phase === 'choose' || (playing && go.has(i)));
      b.classList.toggle('is-again', stuck && opts.some((o) => o.to === i));
      b.classList.toggle('is-here', i === c && phase !== 'choose');
      b.classList.toggle('is-hint', i === hintK);
      b.setAttribute('aria-label', knotLabel(i, c));
      b.tabIndex = i === focusK ? 0 : -1;
    });
  }

  function paintTools() {
    const live = phase === 'play' || phase === 'ready';
    const canUndo = live && (steps.length > 0 || (fig && fig.start === null && path.length === 1));
    undoBtn.classList.toggle('is-off', !canUndo);
    undoBtn.setAttribute('aria-disabled', String(!canUndo));
    const hintOk = phase === 'play' || phase === 'choose';
    hintBtn.hidden = phase === 'ready';
    hintBtn.classList.toggle('is-off', !hintOk);
    hintBtn.setAttribute('aria-disabled', String(!hintOk));
    tieBtn.hidden = phase !== 'ready';
    tools.classList.toggle('is-ready', phase === 'ready');
    tools.classList.toggle('is-busy', phase === 'tie' || phase === 'away');
  }

  function paintLeft(pop, sheafToo = true) {
    const n = fig ? leftCount() : 0;
    const all = fig && n === 0;
    tagT.textContent = all ? 'Visi ant siūlo!' : 'Liko šiaudų:';
    tagN.textContent = String(n);
    tagN.hidden = !!all;
    if (pop && !calm) tagN.animate([{ transform: 'scale(1.4)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.34,1.45,.6,1)' });
    if (sheafToo) paintSheaf();
  }

  // -------------------------------------------------------------------------
  // The straw bundle (the counter) on its own little canvas
  // -------------------------------------------------------------------------

  function paintSheaf() {
    if (!geo) return;
    const r = geo.sheaf;
    const cw = Math.max(1, Math.round(r.w * dpr));
    const ch = Math.max(1, Math.round(r.h * dpr));
    if (sheaf.width !== cw || sheaf.height !== ch) {
      sheaf.width = cw;
      sheaf.height = ch;
    }
    const s = sheaf.getContext('2d');
    s.setTransform(dpr, 0, 0, dpr, 0, 0);
    s.clearRect(0, 0, r.w, r.h);
    const left = fig && phase !== 'end' ? leftCount() : 0;
    const n = Math.min(left, 12);
    const L = Math.min(r.w * 0.78, r.h * 3.2);
    const w = clamp(r.h * 0.12, 5.5, 10);
    const cx = r.w * 0.44;
    const cy = r.h * (geo.side ? 0.62 : 0.68);
    const ang = -0.14;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    if (n > 0) {
      s.fillStyle = 'rgba(40, 18, 4, 0.28)';
      s.beginPath();
      s.ellipse(cx + 3, cy + w * 1.5 + 3, L * 0.48, Math.max(5, w * 1.2 + n * 0.6), ang, 0, TAU);
      s.fill();
    } else {
      // every straw is on the thread: only the untied red string lies on the napkin
      s.save();
      s.translate(cx, cy);
      s.rotate(ang);
      s.lineCap = 'round';
      s.strokeStyle = 'rgba(60, 10, 20, 0.22)';
      s.lineWidth = 3;
      s.beginPath();
      s.moveTo(-L * 0.3, 3.5);
      s.bezierCurveTo(-L * 0.12, -9, -L * 0.04, 15, 0, 1.5);
      s.bezierCurveTo(L * 0.07, -11, L * 0.16, 13, L * 0.3, 2.5);
      s.stroke();
      s.strokeStyle = '#B3324A';
      s.lineWidth = 2;
      s.beginPath();
      s.moveTo(-L * 0.3, 2);
      s.bezierCurveTo(-L * 0.12, -10.5, -L * 0.04, 13.5, 0, 0);
      s.bezierCurveTo(L * 0.07, -12.5, L * 0.16, 11.5, L * 0.3, 1);
      s.stroke();
      s.restore();
    }
    const rand = rng(5);
    let top = null;
    for (let i = 0; i < n; i += 1) {
      const lift = (i - (n - 1) / 2) * w * 0.5;
      const along = (rand() - 0.5) * L * 0.12;
      const tw = (rand() - 0.5) * 0.07;
      const mx = cx + ca * along + sa * lift;
      const my = cy + sa * along - ca * lift;
      const a = ang + tw;
      const dx = Math.cos(a) * L / 2;
      const dy = Math.sin(a) * L / 2;
      drawStraw(s, mx - dx, my - dy, mx + dx, my + dy, w, { node: 0.3 + rand() * 0.4 });
      top = { x: mx, y: my, ang: a, len: L, w };
    }
    // the red thread round the middle, and its bow
    const th = Math.max(4, n * w * 0.5 + w * 1.2);
    s.save();
    s.translate(cx, cy);
    s.rotate(ang);
    s.lineCap = 'round';
    const wraps = n > 0 ? [-3.4, 0, 3.4] : [];
    s.strokeStyle = '#7E1A33';
    s.lineWidth = 3;
    for (const off of wraps) {
      s.beginPath();
      s.moveTo(off - 2, th / 2 + 1);
      s.lineTo(off + 2, -th / 2 - 1);
      s.stroke();
    }
    s.strokeStyle = '#C94360';
    s.lineWidth = 1.8;
    for (const off of wraps) {
      s.beginPath();
      s.moveTo(off - 2, th / 2 + 1);
      s.lineTo(off + 2, -th / 2 - 1);
      s.stroke();
    }
    s.lineWidth = 2;
    s.strokeStyle = '#B3324A';
    const by = n > 0 ? -th / 2 - 2 : 0;
    s.beginPath();
    s.ellipse(-6, by - 4, 6, 3.6, 0.5, 0, TAU);
    s.stroke();
    s.beginPath();
    s.ellipse(6, by - 4, 6, 3.6, -0.5, 0, TAU);
    s.stroke();
    s.beginPath();
    s.moveTo(0, by);
    s.quadraticCurveTo(-4, by + 4, -9, by + 1);
    s.moveTo(0, by);
    s.quadraticCurveTo(5, by + 6, 10, by + 4);
    s.stroke();
    s.fillStyle = '#9A2440';
    s.beginPath();
    s.arc(0, by, 2.4, 0, TAU);
    s.fill();
    s.restore();
    geo.top = top
      ? { x: r.x + top.x, y: r.y + top.y, ang: top.ang, len: top.len, w: top.w }
      : { x: r.x + cx, y: r.y + cy, ang, len: L, w };
  }

  // -------------------------------------------------------------------------
  // Layout from the root's own size
  // -------------------------------------------------------------------------

  const inset = (r, d) => ({ x: r.x + d, y: r.y + d, w: r.w - 2 * d, h: r.h - 2 * d });

  function fitView(f, r, mode) {
    const work = mode === 'work';
    // a low screen keeps thinner margins so the knots stay far enough apart for a finger
    const tight = work && geo && geo.low;
    const mx = work ? (tight ? 24 : clamp(r.w * 0.07, 30, 60)) : 0;
    const my = work ? (tight ? 20 : clamp(r.h * 0.07, 30, 58)) : 0;
    const bw = work ? f.bw : f.sw;
    const bh = work ? f.bh : f.sh;
    let s = Math.min((r.w - 2 * mx) / bw, (r.h - 2 * my) / bh);
    // a small figure is not blown up: one straw stays a straw's length
    if (work) s = Math.min(s, (f.unit > 1 ? clamp(Math.min(r.w, r.h) * 0.6, 120, 330) : clamp(Math.min(r.w, r.h) * 0.46, 96, 250)) / f.unit);
    s = Math.max(4, s);
    const oy = work ? f.oy : f.soy;
    return { cx: r.x + r.w / 2 - (work ? f.ox : 0) * s, cy: r.y + r.h / 2 - oy * s, s, yaw: f.yaw0 };
  }

  function layout() {
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (w < 80 || h < 80) return;
    W = w;
    H = h;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const side = W / H >= 1.25 && W >= 600;
    const low = H < 440;
    const pad = clamp(Math.min(W, H) * 0.024, 8, 18);
    const fr = clamp(Math.min(W, H) * 0.02, 7, 14);
    const G = { W, H, side, low, pad, fr };
    if (side) {
      const panelW = low ? clamp(W * 0.33, 230, 300) : clamp(W * 0.27, 230, 320);
      const tableH = clamp(H * 0.16, 54, 116);
      G.tableY = H - tableH;
      G.panel = { x: W - panelW - pad, y: pad, w: panelW, h: H - 2 * pad };
      G.win = { x: pad * 0.5, y: pad * 0.5, w: G.panel.x - pad * 1.5, h: G.tableY - pad * 0.5 };
      G.glass = inset(G.win, fr);
      const gh = clamp(H * 0.12, 42, 86);
      G.garland = { x: G.glass.x, y: G.glass.y, w: G.glass.w, h: gh };
      // the work hangs in the window; only its lowest knots may reach over the table
      const fy = G.glass.y + gh + 2;
      // (a low screen lets them reach a little further, so the knots keep a finger's width apart)
      G.field = { x: G.win.x + 4, y: fy, w: G.win.w - 8, h: G.tableY + tableH * (low ? 0.55 : 0.3) - fy };
      const elfH = low ? clamp(H * 0.3, 96, 124) : clamp(H * 0.36, 160, 260);
      G.elf = { x: G.panel.x, y: pad, w: panelW, h: elfH };
      const bundleH = clamp(tableH - 6, 50, 104);
      G.bundle = { x: G.panel.x, y: H - pad * 0.4 - bundleH, w: panelW, h: bundleH };
      const toolsH = 56;
      G.tools = { x: G.panel.x, y: G.bundle.y - 10 - toolsH, w: panelW, h: toolsH };
      // the end card sits between the elf and the (now empty) napkin; when that is too tight it covers the napkin
      const endT = G.elf.y + elfH + 8;
      G.endRoom = G.bundle.y - 6 - endT >= 224;
      G.end = { x: G.panel.x, y: endT, w: panelW, h: (G.endRoom ? G.bundle.y - 6 : H - pad) - endT };
      // the finished figures hang inside the window, never over its frame
      G.endArea = { x: G.field.x, y: G.field.y, w: G.field.w, h: G.glass.y + G.glass.h - 6 - G.field.y };
      // a picture on the wall between the elf and the tools, if there is room for it
      const room = G.tools.y - (G.elf.y + elfH) - 24;
      if (room > (low ? 64 : 120)) {
        const ps = Math.min(room * 0.86, panelW * 0.56, 190);
        G.pic = { x: G.panel.x + panelW / 2 - ps / 2, y: G.elf.y + elfH + 12 + (room - ps) / 2, w: ps, h: ps };
      }
    } else {
      const tableH = clamp(H * 0.13, 80, 116);
      G.tableY = H - tableH;
      G.win = { x: pad * 0.5, y: pad * 0.5, w: W - pad, h: G.tableY - pad * 0.5 };
      G.glass = inset(G.win, fr);
      const gh = clamp(H * 0.075, 44, 78);
      G.garland = { x: G.glass.x, y: G.glass.y, w: G.glass.w, h: gh };
      const elfH = clamp(H * 0.1, 68, 96);
      G.elf = { x: pad + 2, y: G.garland.y + gh + 2, w: W - 2 * pad - 4, h: elfH };
      const fy = G.elf.y + elfH + 2;
      G.field = { x: pad, y: fy, w: W - 2 * pad, h: G.tableY - fy - 2 };
      const dockY = G.tableY + 7;
      const dockH = H - dockY - pad * 0.5;
      const bw = clamp(W * 0.4, 128, 250);
      G.bundle = { x: pad, y: dockY, w: bw, h: dockH };
      G.tools = { x: pad + bw + 8, y: dockY + (dockH - 56) / 2, w: W - 2 * pad - bw - 8, h: 56 };
      // tall enough for the card with its extra total line
      const endH = clamp(H * 0.26, 204, 224);
      // a wide screen keeps the napkin in sight and puts the card where the tools were
      G.endRoom = G.tools.w >= 400;
      G.end = G.endRoom
        ? { x: G.tools.x, y: H - endH - pad * 0.5, w: G.tools.w, h: endH }
        : { x: pad, y: H - endH - pad * 0.5, w: W - 2 * pad, h: endH };
      G.endArea = { x: G.field.x, y: G.field.y, w: G.field.w, h: G.end.y - G.field.y - 4 };
    }
    G.lampX = G.field.x + G.field.w / 2;
    G.lampY = G.field.y + G.field.h * 0.62;
    G.sheaf = { x: G.bundle.x, y: G.bundle.y, w: G.bundle.w, h: G.bundle.h };
    geo = G;

    box.classList.toggle('is-side', side);
    box.classList.toggle('is-stack', !side);
    box.classList.toggle('is-low', low);
    box.classList.toggle('is-narrow', !side && W < 430);
    box.classList.toggle('is-endroom', !!G.endRoom);
    const rect = (name, r) => px(box, { [`--${name}-x`]: r.x, [`--${name}-y`]: r.y, [`--${name}-w`]: r.w, [`--${name}-h`]: r.h });
    rect('elf', G.elf);
    rect('tools', G.tools);
    rect('bundle', G.bundle);
    rect('end', G.end);
    px(box, { '--lamp-x': G.lampX, '--lamp-y': G.lampY, '--lamp-r': Math.max(G.field.w, G.field.h) * 0.7, '--face': side && !low ? clamp(H * 0.15, 84, 116) : side ? clamp(G.elf.h * 0.6, 50, 64) : clamp(G.elf.h * 0.9, 54, 86) });
    picEl.hidden = !G.pic;
    if (G.pic) rect('pic', G.pic);
    scene.innerHTML = sceneSVG(G, sid);

    // snow, as much as the glass is big
    const gl = G.glass;
    const nf = Math.round(clamp((gl.w * gl.h) / 7000, 26, 110));
    const rnd = rng(23);
    flakes = Array.from({ length: nf }, () => {
      const z = rnd();
      return { x: rnd(), y: rnd(), r: 0.8 + z * z * 3, v: 10 + z * 26, ph: rnd() * TAU, a: 0.35 + z * 0.5 };
    });

    if (fig) {
      G.view = fitView(fig, G.field, 'work');
      sizeKnots();
    }
    paintSheaf();
    lastWork = null;
    draw();
    kick();
  }

  function sizeKnots() {
    if (!geo || !fig) return;
    project(fig, geo.view, Q);
    let md = Infinity;
    for (let i = 0; i < fig.n; i += 1) {
      for (let j = i + 1; j < fig.n; j += 1) md = Math.min(md, Math.hypot(Q[i].x - Q[j].x, Q[i].y - Q[j].y));
    }
    const kb = clamp(md * 0.86, 48, 60);
    const s = geo.view.s * fig.unit;
    geo.ballR = clamp(s * 0.068, 7.5, 13);
    geo.strawW = clamp(s * 0.066, 6.5, 14);
    geo.needle = clamp(s * 0.3, 30, 58);
    px(knotsEl, { '--kb': kb, '--ring': geo.ballR * 2 + 16 });
  }

  // -------------------------------------------------------------------------
  // Views: the work, a garland slot, a place in the final hanging
  // -------------------------------------------------------------------------

  function spinAngle(t) {
    const u = t - 450;
    if (calm || u <= 0) return 0;
    return u < 700 ? (SPIN * u * u) / 1400 : SPIN * (u - 350);
  }

  function liftPx() {
    return geo ? clamp(geo.field.h * 0.05, 8, 30) : 0;
  }

  function swayYaw() {
    if (calm || level !== 2) return 0;
    return 0.05 * Math.sin(clock / 1700) + 0.018 * Math.sin(clock / 1130 + 1);
  }

  function slotRect(i) {
    const gr = geo.garland;
    const n = figs.length;
    const x0 = gr.x + 14;
    const x1 = gr.x + gr.w - 14;
    const cx = x0 + ((x1 - x0) * (i + 0.5)) / n;
    const ly = garlandY(cx);
    const slotW = Math.min((x1 - x0) / n, gr.h * 1.6);
    return { cx, ly, rect: { x: cx - slotW / 2, y: ly + 6, w: slotW, h: gr.y + gr.h - ly - 8 } };
  }

  function garlandY(x) {
    const gr = geo.garland;
    const x0 = gr.x + 8;
    const x1 = gr.x + gr.w - 8;
    const t = clamp((x - x0) / (x1 - x0));
    return gr.y + geo.fr * 0.15 + 4 * clamp(gr.h * 0.1, 5, 10) * t * (1 - t);
  }

  function slotView(i, f) {
    const sr = slotRect(i);
    const v = fitView(f, sr.rect, 'mini');
    return v;
  }

  // The finished figures hang together like a real sodas: every straw the same length, on one
  // straw bar or, when that gives bigger figures, on two bars one under the other.
  function endPlaces() {
    const area = geo.endArea;
    const n = made.length;
    const head = clamp(area.h * 0.05, 8, 22);
    const gap = clamp(area.w * 0.04, 12, 40);
    const all = made.map((_, i) => i);
    const options = n === 4 ? [[all], [[0, 1], [2, 3]]] : [[all]];
    let best = null;
    for (const rows of options) {
      const rowH = area.h / rows.length;
      // the thread from the bar to a figure
      const hang = clamp(rowH * 0.07, 14, 30);
      let s = Infinity;
      for (const row of rows) {
        const sw = row.reduce((t, i) => t + made[i].fig.sw, 0);
        s = Math.min(s, (area.w * 0.88 - gap * (row.length - 1)) / sw);
        for (const i of row) s = Math.min(s, (rowH - head - hang - 12) / made[i].fig.sh);
      }
      if (!best || s > best.s) best = { rows, rowH, hang, s };
    }
    const { rows, rowH, hang, s } = best;
    const out = new Array(n);
    const bars = [];
    rows.forEach((row, r) => {
      const barY = area.y + r * rowH + head;
      bars.push(barY);
      const used = row.reduce((t, i) => t + made[i].fig.sw * s, 0);
      const space = (area.w - used) / (row.length + 1);
      const tallest = Math.max(...row.map((i) => made[i].fig.sh * s));
      // every second figure hangs a little lower, if the row has the room
      const drop = row.length > 2 ? clamp(rowH - head - hang - 12 - tallest, 0, rowH * 0.12) : 0;
      let x = area.x + space;
      row.forEach((i, j) => {
        const f = made[i].fig;
        const cx = x + (f.sw * s) / 2;
        x += f.sw * s + space;
        const top = barY + hang + (j % 2) * drop;
        out[i] = { cx, barY, view: { cx, cy: top - (f.soy - f.sh / 2) * s, s } };
      });
    });
    return { places: out, bars };
  }

  function workView() {
    if (!geo || !geo.view || !fig) return null;
    let { cx, cy, s } = geo.view;
    let yaw = fig.yaw0 + swayYaw();
    let alpha = 1;
    if (phase === 'tie' || phase === 'away') {
      const t = clock - tieT0;
      yaw = tieYaw + spinAngle(t);
      if (!calm) cy -= liftPx() * easeInOut(clamp((t - 450) / 800));
      if (phase === 'away') {
        const u = clamp((clock - awayT0) / (calm ? 500 : 900));
        if (calm) alpha = 1 - u;
        else {
          const to = slotView(fi, fig);
          const e = easeInOut(u);
          cx = lerp(cx, to.cx, e);
          cy = lerp(cy, to.cy, e) - Math.sin(Math.PI * e) * 30;
          s = lerp(s, to.s, e);
        }
      }
    }
    return { cx, cy, s, yaw, alpha };
  }

  // -------------------------------------------------------------------------
  // Drawing
  // -------------------------------------------------------------------------

  function drawSnow() {
    const gl = geo.glass;
    g.save();
    g.beginPath();
    g.rect(gl.x, gl.y, gl.w, gl.h);
    g.clip();
    const t = clock / 1000;
    for (const f of flakes) {
      const fall = calm ? 0 : t * f.v;
      const y = gl.y - 6 + ((f.y * (gl.h + 12) + fall) % (gl.h + 12));
      const x = gl.x + f.x * gl.w + (calm ? 0 : Math.sin(t * 0.7 + f.ph) * (3 + f.r * 2.2));
      const r = f.r * 1.6;
      g.globalAlpha = f.a;
      g.drawImage(flake, x - r, y - r, r * 2, r * 2);
    }
    g.restore();
    g.globalAlpha = 1;
  }

  function drawBall(x, y, r, dim, alpha) {
    if (r < 0.5) return;
    g.save();
    g.globalAlpha *= alpha;
    g.drawImage(ball, x - r, y - r, r * 2, r * 2);
    if (dim > 0.01) {
      g.fillStyle = `rgba(14, 28, 70, ${dim.toFixed(3)})`;
      g.beginPath();
      g.arc(x, y, r * 0.95, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  function drawNeedle(ex, ey, ang, len, alpha) {
    if (alpha <= 0.01) return;
    const t = Math.max(3, len * 0.095);
    g.save();
    g.globalAlpha *= alpha;
    g.translate(ex, ey);
    g.rotate(ang);
    const body = () => {
      g.beginPath();
      g.moveTo(0, -t / 2);
      g.lineTo(len * 0.78, -t * 0.4);
      g.quadraticCurveTo(len * 0.94, -t * 0.26, len, 0);
      g.quadraticCurveTo(len * 0.94, t * 0.26, len * 0.78, t * 0.4);
      g.lineTo(0, t / 2);
      g.arc(0, 0, t / 2, Math.PI / 2, Math.PI * 1.5);
      g.closePath();
    };
    g.save();
    g.translate(2, 3.5);
    body();
    g.fillStyle = 'rgba(6, 12, 34, 0.3)';
    g.fill();
    g.restore();
    body();
    const gr = g.createLinearGradient(0, -t / 2, 0, t / 2);
    gr.addColorStop(0, '#FFFFFF');
    gr.addColorStop(0.42, '#D3DBE7');
    gr.addColorStop(1, '#7D899B');
    g.fillStyle = gr;
    g.fill();
    g.strokeStyle = 'rgba(52, 62, 84, 0.55)';
    g.lineWidth = 0.8;
    g.stroke();
    g.fillStyle = 'rgba(28, 36, 58, 0.88)';
    g.beginPath();
    g.ellipse(t * 1.25, 0, t * 0.95, t * 0.17, 0, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(t * 2.6, -t * 0.2);
    g.lineTo(len * 0.8, -t * 0.16);
    g.stroke();
    g.restore();
  }

  function drawBow(x, y, r, sc, alpha) {
    if (sc <= 0.01) return;
    g.save();
    g.globalAlpha *= alpha;
    g.translate(x, y - r * 0.4);
    g.scale(sc, sc);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const loop = (sx) => {
      g.beginPath();
      g.ellipse(sx * r * 0.95, -r * 0.5, r * 0.85, r * 0.48, sx * -0.55, 0, TAU);
    };
    for (const sx of [-1, 1]) {
      loop(sx);
      g.fillStyle = 'rgba(194, 62, 90, 0.35)';
      g.fill();
      g.strokeStyle = '#7E1A33';
      g.lineWidth = r * 0.34;
      g.stroke();
      g.strokeStyle = '#D04D6A';
      g.lineWidth = r * 0.2;
      g.stroke();
    }
    g.strokeStyle = '#B3324A';
    g.lineWidth = r * 0.22;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(-r * 0.4, r * 0.8, -r * 0.9, r * 1.5);
    g.moveTo(0, 0);
    g.quadraticCurveTo(r * 0.5, r * 0.9, r * 0.8, r * 1.6);
    g.stroke();
    g.fillStyle = '#9A2440';
    g.beginPath();
    g.arc(0, 0, r * 0.32, 0, TAU);
    g.fill();
    g.restore();
  }

  // ends of the straw between knots a and b, pulled back from the knot balls
  function ends(A, B, back) {
    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const ba = Math.min(back * A.k, len * 0.3);
    const bb = Math.min(back * B.k, len * 0.3);
    return [A.x + ux * ba, A.y + uy * ba, B.x - ux * bb, B.y - uy * bb];
  }

  function shading(pts, f) {
    let d0 = Infinity;
    let d1 = -Infinity;
    for (let i = 0; i < f.n; i += 1) {
      d0 = Math.min(d0, pts[i].d);
      d1 = Math.max(d1, pts[i].d);
    }
    const range = d1 - d0;
    return (z) => (range < 0.05 ? 1 : (z - d0) / range);
  }

  // A finished figure, small or big, hanging on its own thread (garland, end)
  function drawHung(f, view, o) {
    project(f, view, Q);
    const s = view.s * f.unit;
    const w = clamp(s * 0.075, 2, 13);
    const br = clamp(s * 0.075, 2.2, 12);
    const dep = shading(Q, f);
    g.save();
    g.globalAlpha = o.alpha;
    if (o.from) {
      const T = Q[f.top];
      g.strokeStyle = '#B3324A';
      g.lineWidth = Math.max(1, br * 0.28);
      g.beginPath();
      g.moveTo(o.from.x, o.from.y);
      g.lineTo(T.x, T.y);
      g.stroke();
    }
    const items = [];
    f.edges.forEach(([a, b], e) => items.push({ z: (Q[a].z + Q[b].z) / 2, e, a, b }));
    for (let i = 0; i < f.n; i += 1) items.push({ z: Q[i].z + 0.02, k: i });
    items.sort((x, y) => x.z - y.z);
    for (const it of items) {
      if (it.k !== undefined) {
        const p = Q[it.k];
        drawBall(p.x, p.y, br * p.k * (0.85 + 0.15 * dep(p.d)), (1 - dep(p.d)) * 0.3, 1);
      } else {
        const A = Q[it.a];
        const B = Q[it.b];
        const dd = (dep(A.d) + dep(B.d)) / 2;
        const [ax, ay, bx, by] = ends(A, B, br * 0.9);
        drawStraw(g, ax, ay, bx, by, w * ((A.k + B.k) / 2) * (0.88 + 0.12 * dd), { dim: (1 - dd) * 0.34, node: f.nodes[it.e], gleam: o.gleam === undefined ? -1 : o.gleam });
      }
    }
    if (o.star) {
      let x1 = -Infinity;
      let y0 = Infinity;
      for (let i = 0; i < f.n; i += 1) {
        x1 = Math.max(x1, Q[i].x);
        y0 = Math.min(y0, Q[i].y);
      }
      const ss = clamp(s * 0.22, 9, 26);
      drawMiniStar(view.cx + f.sw * view.s * 0.36, Math.max(y0, view.cy - f.sh * view.s * 0.4) + ss * 0.2, ss);
    }
    g.restore();
  }

  function drawMiniStar(x, y, size) {
    g.save();
    g.translate(x, y);
    g.scale(size / 48, size / 48);
    g.translate(-24, -24);
    g.beginPath();
    g.moveTo(24, 3.5);
    const pts = [[30.2, 16.1], [44.1, 18.1], [34.1, 27.9], [36.5, 41.7], [24, 35.2], [11.5, 41.7], [13.9, 27.9], [3.9, 18.1], [17.8, 16.1]];
    for (const [px0, py0] of pts) g.lineTo(px0, py0);
    g.closePath();
    g.fillStyle = '#EDBE4E';
    g.shadowColor = 'rgba(237, 190, 78, 0.8)';
    g.shadowBlur = 8;
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = '#A8781E';
    g.lineWidth = 2.5;
    g.stroke();
    g.restore();
  }

  function drawGarland() {
    const gr = geo.garland;
    const x0 = gr.x + 8;
    const x1 = gr.x + gr.w - 8;
    const sag = garlandY((x0 + x1) / 2) - garlandY(x0);
    const y0 = garlandY(x0);
    g.save();
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(6, 12, 34, 0.3)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x0 + 1, y0 + 3);
    g.quadraticCurveTo((x0 + x1) / 2 + 1, y0 + 2 * sag + 3, x1 + 1, y0 + 3);
    g.stroke();
    g.strokeStyle = '#B3324A';
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) / 2, y0 + 2 * sag, x1, y0);
    g.stroke();
    g.restore();
    const ending = phase === 'end';
    for (let i = 0; i < figs.length; i += 1) {
      const sl = slotRect(i);
      const item = made[i];
      if (item && !ending) {
        const v = slotView(i, item.fig);
        v.yaw = item.yaw + (calm ? 0 : (clock - item.t0) * SPIN_SLOW);
        const fade = calm ? clamp((clock - item.t0) / 400) : 1;
        drawHung(item.fig, v, { alpha: fade, from: { x: sl.cx, y: sl.ly }, star: item.star });
      } else if (!ending && !(i === fi && phase === 'away')) {
        // a place still waiting for its figure: a little dashed diamond on a thread
        const d = clamp(sl.rect.h * 0.3, 6, 16);
        const cx = sl.cx;
        const cy = sl.rect.y + sl.rect.h * 0.45;
        g.save();
        g.globalAlpha = i === fi ? 0.75 : 0.42;
        g.strokeStyle = '#B3324A';
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(cx, sl.ly);
        g.lineTo(cx, cy - d);
        g.stroke();
        g.setLineDash([3, 3]);
        g.strokeStyle = i === fi ? '#F9E29A' : '#C7D5F0';
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(cx, cy - d);
        g.lineTo(cx + d * 0.7, cy);
        g.lineTo(cx, cy + d);
        g.lineTo(cx - d * 0.7, cy);
        g.closePath();
        g.stroke();
        g.restore();
      }
    }
  }

  function needlePose() {
    const c = here();
    if (c < 0 || phase === 'choose') return null;
    const R = geo.ballR;
    const restAt = (len) => {
      if (len >= 2) return angleTo(P[path[len - 2]], P[path[len - 1]]);
      // the first knot: the needle points away from the middle of the figure
      let mx = 0;
      let my = 0;
      for (let i = 0; i < fig.n; i += 1) {
        mx += P[i].x;
        my += P[i].y;
      }
      mx /= fig.n;
      my /= fig.n;
      const p = P[path[0]];
      if (Math.hypot(p.x - mx, p.y - my) < 4) return -Math.PI * 0.62;
      return Math.atan2(p.y - my, p.x - mx);
    };
    const at = (k, ang) => ({ ex: P[k].x + Math.cos(ang) * R * 0.9 * P[k].k, ey: P[k].y + Math.sin(ang) * R * 0.9 * P[k].k, ang });
    if (!move || clock - move.t0 >= move.dur || calm) return at(c, restAt(path.length));
    const t = (clock - move.t0) / move.dur;
    const A = P[move.from];
    const B = P[move.to];
    const ab = angleTo(A, B);
    if (move.kind === 'back') {
      const back = angleTo(B, A);
      const fwd = turnTo(back, back + Math.PI, 1);
      if (t < 0.72) {
        const u = easeInOut(t / 0.72);
        const x = lerp(B.x, A.x, u) + Math.cos(fwd) * R * 0.9;
        const y = lerp(B.y, A.y, u) + Math.sin(fwd) * R * 0.9;
        return { ex: x, ey: y, ang: fwd };
      }
      return at(move.to, turnTo(fwd, restAt(path.length), easeOut((t - 0.72) / 0.28)));
    }
    if (t < 0.22) return at(move.from, turnTo(restAt(path.length - 1), ab, easeOut(t / 0.22)));
    const u = easeInOut((t - 0.22) / 0.78);
    return {
      ex: lerp(A.x, B.x, u) + Math.cos(ab) * R * 0.9,
      ey: lerp(A.y, B.y, u) + Math.sin(ab) * R * 0.9,
      ang: ab,
    };
  }

  function drawWork() {
    if (!fig || phase === 'end') return;
    const v = workView();
    if (!v) return;
    lastWork = v;
    project(fig, v, P);
    const R = geo.ballR;
    const SW = geo.strawW;
    const dep = shading(P, fig);
    const intro = clamp((clock - figT0) / 450);
    const t = clock;
    const tying = phase === 'tie' || phase === 'away';
    const tt = clock - tieT0;
    const beadA = tying ? 1 - clamp(tt / 400) : 1;
    const c = here();
    const flying = new Set(flights.map((f) => f.e));
    const flyingOut = new Set(flights.filter((f) => f.dir === 'out').map((f) => f.e));
    g.save();
    g.globalAlpha = v.alpha * intro;

    // the thread the figure hangs on, once tied
    if (tying) {
      const a = calm ? clamp((tt - 200) / 400) : clamp((tt - 450) / 300);
      const T = P[fig.top];
      const topY = phase === 'away' ? T.y - 40 : geo.garland.y + geo.garland.h * 0.4;
      g.save();
      g.globalAlpha *= a * (phase === 'away' ? 1 - clamp((clock - awayT0) / 300) : 1);
      g.strokeStyle = '#B3324A';
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(T.x, Math.min(topY, T.y - 10));
      g.lineTo(T.x, T.y);
      g.stroke();
      g.restore();
    }

    // soft shadows of the threaded straws
    if (!tying || !calm) {
      g.save();
      g.strokeStyle = 'rgba(4, 10, 30, 0.22)';
      g.lineCap = 'round';
      const off = clamp(SW * 0.45, 3, 6);
      fig.edges.forEach(([a, b], e) => {
        if (missing(e) || flying.has(e)) return;
        const [ax, ay, bx, by] = ends(P[a], P[b], R * 1.1);
        g.lineWidth = SW * 1.1 * P[a].k;
        g.beginPath();
        g.moveTo(ax + off * 0.6, ay + off);
        g.lineTo(bx + off * 0.6, by + off);
        g.stroke();
      });
      g.restore();
    }

    // the thread through all the knots so far (inside the straws, seen between them)
    if (path.length) {
      const pts = [];
      const p0 = P[path[0]];
      const firstTo = path.length > 1 ? P[path[1]] : null;
      const away = firstTo ? Math.atan2(p0.y - firstTo.y, p0.x - firstTo.x) : -Math.PI / 2;
      const tail = R * 2.4;
      pts.push(p0.x + Math.cos(away + 0.5) * tail, p0.y + Math.sin(away + 0.5) * tail + tail * 0.5);
      pts.push(p0.x + Math.cos(away) * tail * 0.5, p0.y + Math.sin(away) * tail * 0.5);
      for (let i = 0; i < path.length; i += 1) {
        const p = P[path[i]];
        pts.push(p.x, p.y);
      }
      strokeThread(g, pts, Math.max(1.4, SW * 0.16), 1);
    }

    // straws, ghosts and knots, far ones first
    const items = [];
    fig.edges.forEach(([a, b], e) => items.push({ z: (P[a].z + P[b].z) / 2, e, a, b }));
    for (let i = 0; i < fig.n; i += 1) items.push({ z: P[i].z + 0.02, k: i });
    items.sort((x, y) => x.z - y.z);
    const dash = calm ? 0 : -(t / 40) % 1000;
    for (const it of items) {
      if (it.k !== undefined) {
        const i = it.k;
        const p = P[i];
        let x = p.x;
        if (shake && shake.k === i && !calm) {
          const u = (t - shake.t0) / 380;
          if (u < 1) x += Math.sin(u * 22) * 4 * (1 - u);
        }
        const pop = calm ? 1 : easeBack(clamp((t - figT0 - i * 60) / 380));
        drawBall(x, p.y, R * p.k * (0.86 + 0.14 * dep(p.d)) * Math.max(0, pop), (1 - dep(p.d)) * 0.32, 1);
        continue;
      }
      const { e, a, b } = it;
      const A = P[a];
      const B = P[b];
      const dd = (dep(A.d) + dep(B.d)) / 2;
      const kk = (A.k + B.k) / 2;
      if (missing(e) || flyingOut.has(e)) {
        const live = phase === 'play' && (a === c || b === c);
        const [ax, ay, bx, by] = a === c ? ends(A, B, R * 1.5) : b === c ? ends(B, A, R * 1.5) : ends(A, B, R * 1.5);
        drawGhost(g, ax, ay, bx, by, SW * kk, (0.55 + 0.45 * dd) * (tying ? 1 - clamp(tt / 300) : 1), live, dash);
        continue;
      }
      if (flying.has(e)) continue;
      const gt = gleams.get(e);
      let gleam = -1;
      if (gt !== undefined) {
        const u = (t - gt) / 420;
        if (u >= 0 && u <= 1) gleam = u;
        else if (u > 1) gleams.delete(e);
      }
      const [ax, ay, bx, by] = ends(A, B, R * 1.12);
      drawStraw(g, ax, ay, bx, by, SW * kk * (0.88 + 0.12 * dd), { dim: (1 - dd) * 0.34, node: fig.nodes[e], gleam });
      if (count[e] > 1 && beadA > 0.01) {
        // the thread runs through this straw twice: two red lines and a little bead
        const dx = bx - ax;
        const dy = by - ay;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const o = SW * kk * 0.17;
        g.save();
        g.globalAlpha *= beadA * 0.8;
        g.strokeStyle = '#B3324A';
        g.lineWidth = Math.max(1.2, SW * 0.12);
        g.lineCap = 'round';
        for (const sgn of [-1, 1]) {
          g.beginPath();
          g.moveTo(ax + nx * o * sgn + dx * 0.06, ay + ny * o * sgn + dy * 0.06);
          g.lineTo(bx + nx * o * sgn - dx * 0.06, by + ny * o * sgn - dy * 0.06);
          g.stroke();
        }
        g.globalAlpha = (g.globalAlpha / 0.8);
        const mx = (ax + bx) / 2;
        const my = (ay + by) / 2;
        const rr = clamp(SW * 0.62, 6.5, 10);
        g.fillStyle = '#B3324A';
        g.strokeStyle = '#FFF4DE';
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(mx, my, rr, 0, TAU);
        g.fill();
        g.stroke();
        g.fillStyle = '#FFFFFF';
        g.font = `800 ${Math.round(rr * 1.25)}px Inter, system-ui, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(count[e]), mx, my + 0.5);
        g.restore();
      }
    }

    // the bow of the knot just tied
    if (tying) {
      const T = P[tieKnot];
      const sc = calm ? clamp((tt - 80) / 300) : easeBack(clamp((tt - 80) / 380));
      drawBow(T.x, T.y, R * 1.05, sc, 1);
    }

    // the needle and the thread in its eye
    const pose = needlePose();
    if (pose) {
      let na = calm ? clamp((t - needleT0) / 260) : clamp((t - needleT0) / 200);
      if (tying) na *= 1 - clamp(tt / 260);
      if (calm && move && t - move.t0 < move.dur) na = 0.35 + 0.65 * ((t - move.t0) / move.dur);
      if (na > 0.01) {
        const len = geo.needle;
        let { ex, ey } = pose;
        if (tying && !calm) ey -= tt * 0.08;
        const A = P[here()];
        const moving = move && t - move.t0 < move.dur && !calm && move.kind !== 'back';
        const from = moving ? P[move.from] : A;
        g.save();
        g.globalAlpha *= na;
        g.strokeStyle = '#C23E5A';
        g.lineWidth = Math.max(1.4, SW * 0.16);
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(from.x, from.y);
        g.lineTo(ex + Math.cos(pose.ang) * len * 0.07, ey + Math.sin(pose.ang) * len * 0.07);
        g.stroke();
        // a short end of thread hanging out of the eye
        const bx = ex - Math.cos(pose.ang) * len * 0.05;
        const by = ey - Math.sin(pose.ang) * len * 0.05;
        g.beginPath();
        g.moveTo(ex + Math.cos(pose.ang) * len * 0.07, ey + Math.sin(pose.ang) * len * 0.07);
        g.quadraticCurveTo(bx + 4, by + len * 0.2, bx - len * 0.08, by + len * 0.32);
        g.stroke();
        g.restore();
        drawNeedle(ex, ey, pose.ang, len, na);
      }
    }
    g.restore();
    g.globalAlpha = 1;
  }

  function drawFlights() {
    if (!flights.length || !fig || !lastWork) return;
    const R = geo.ballR;
    const keep = [];
    for (const f of flights) {
      const t = clamp((clock - f.t0) / f.dur);
      const [a, b] = fig.edges[f.e];
      const A = P[a];
      const B = P[b];
      const [ax, ay, bx, by] = ends(A, B, R * 1.12);
      const to = { x: (ax + bx) / 2, y: (ay + by) / 2, ang: Math.atan2(by - ay, bx - ax), len: Math.hypot(bx - ax, by - ay), w: geo.strawW * (A.k + B.k) / 2 };
      const from = geo.top;
      let toAng = to.ang;
      while (toAng - from.ang > Math.PI / 2) toAng -= Math.PI;
      while (toAng - from.ang < -Math.PI / 2) toAng += Math.PI;
      const p = f.dir === 'in' ? easeOut(t) : 1 - easeInOut(t);
      const dist = Math.hypot(to.x - from.x, to.y - from.y);
      const arc = Math.min(140, dist * 0.32) * Math.sin(Math.PI * p);
      const x = lerp(from.x, to.x, p);
      const y = lerp(from.y, to.y, p) - arc;
      const ang = lerp(from.ang, toAng, p) + (f.dir === 'in' ? Math.sin(Math.PI * p) * 0.6 : 0);
      let len = lerp(from.len, to.len, p);
      if (f.dir === 'in' && t > 0.8) len *= 1 + 0.06 * Math.sin(((t - 0.8) / 0.2) * Math.PI);
      const w = lerp(from.w, to.w, p);
      const dx = (Math.cos(ang) * len) / 2;
      const dy = (Math.sin(ang) * len) / 2;
      g.save();
      g.strokeStyle = 'rgba(4, 10, 30, 0.18)';
      g.lineWidth = w * 1.2;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x - dx + 6, y - dy + 12 + arc * 0.3);
      g.lineTo(x + dx + 6, y + dy + 12 + arc * 0.3);
      g.stroke();
      g.restore();
      drawStraw(g, x - dx, y - dy, x + dx, y + dy, w, { node: fig.nodes[f.e] });
      if (t >= 1) {
        if (f.dir === 'in') {
          gleams.set(f.e, clock);
          burst(B.x, B.y, 7, 1);
        } else paintSheaf();
      } else keep.push(f);
    }
    flights = keep;
  }

  function burst(x, y, n, size) {
    if (calm) return;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU + Math.random() * 0.6;
      const v = (0.05 + Math.random() * 0.09) * size;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.03, t0: clock, life: 520 + Math.random() * 360, s: (3 + Math.random() * 4) * Math.sqrt(size) });
    }
  }

  function drawSparks() {
    if (!sparks.length) return;
    const keep = [];
    g.save();
    for (const p of sparks) {
      const age = clock - p.t0;
      const u = age / p.life;
      if (u >= 1) continue;
      keep.push(p);
      const x = p.x + p.vx * age;
      const y = p.y + p.vy * age + 0.00008 * age * age;
      const s = p.s * (1 - u * 0.6);
      g.globalAlpha = (1 - u) * (u < 0.15 ? u / 0.15 : 1);
      g.fillStyle = '#F9E29A';
      g.shadowColor = 'rgba(237, 190, 78, 0.9)';
      g.shadowBlur = 6;
      g.beginPath();
      g.moveTo(x, y - s);
      g.lineTo(x + s * 0.6, y);
      g.lineTo(x, y + s);
      g.lineTo(x - s * 0.6, y);
      g.closePath();
      g.fill();
    }
    g.restore();
    sparks = keep;
  }

  function drawEnd() {
    const { places, bars } = endPlaces();
    const n = made.length;
    const area = geo.endArea;
    const barT = calm ? clamp((clock - endT0) / 500) : easeOut(clamp((clock - endT0) / 600));
    // the straw bars the figures hang from: the first on two threads from above, a second one under it
    const bx0 = area.x + area.w * 0.06;
    const bx1 = area.x + area.w * 0.94;
    g.save();
    g.globalAlpha = barT;
    bars.forEach((barY, r) => {
      const upTo = r === 0 ? area.y - 30 : bars[r - 1];
      g.strokeStyle = '#B3324A';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(bx0 + 10, barY);
      g.lineTo(bx0 + 10, upTo);
      g.moveTo(bx1 - 10, barY);
      g.lineTo(bx1 - 10, upTo);
      g.stroke();
    });
    bars.forEach((barY, r) => drawStraw(g, bx0, barY, bx1, barY, clamp(area.w * 0.012, 7, 12) * (r ? 0.85 : 1), { node: r ? 0.62 : 0.38 }));
    g.restore();
    const lower = [];
    for (let i = 0; i < n; i += 1) {
      const item = made[i];
      const pl = places[i];
      const to = pl.view;
      const u = calm ? 1 : easeInOut(clamp((clock - endT0 - i * 130) / 950));
      const from = item.from || to;
      const v = {
        cx: lerp(from.cx, to.cx, u),
        cy: lerp(from.cy, to.cy, u) - (calm ? 0 : Math.sin(Math.PI * u) * 24),
        s: lerp(from.s, to.s, u),
        yaw: item.yaw + (calm ? 0 : (clock - item.t0) * SPIN_SLOW),
      };
      const fade = calm ? clamp((clock - endT0 - i * 120) / 450) : 1;
      lower.push({ item, v, pl, fade, u });
    }
    for (const { item, v, pl, fade, u } of lower) {
      drawHung(item.fig, v, { alpha: fade, from: u > 0.5 ? { x: pl.cx, y: pl.barY } : null, star: item.star });
    }
  }

  function placeDom() {
    if (fig && phase !== 'end' && phase !== 'tie' && phase !== 'away') {
      for (let i = 0; i < knotBtns.length; i += 1) {
        const p = P[i];
        const b = knotBtns[i];
        const x = Math.round(p.x * 10) / 10;
        const y = Math.round(p.y * 10) / 10;
        if (b._x !== x || b._y !== y) {
          b._x = x;
          b._y = y;
          b.style.transform = `translate(${x}px, ${y}px)`;
        }
      }
    }
    if (handOn) {
      let x;
      let y;
      if (handAt === 'tie') {
        x = geo.tools.x + geo.tools.w * 0.62;
        y = geo.tools.y + geo.tools.h * 0.55;
      } else if (handAt !== null && P[handAt]) {
        x = P[handAt].x;
        y = P[handAt].y;
      }
      if (x !== undefined) {
        const tx = Math.round(x);
        const ty = Math.round(y);
        if (handEl._x !== tx || handEl._y !== ty) {
          handEl._x = tx;
          handEl._y = ty;
          handEl.style.transform = `translate(${tx}px, ${ty}px)`;
        }
      }
    }
  }

  function draw() {
    if (!geo) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    drawSnow();
    drawGarland();
    if (phase === 'end') drawEnd();
    else drawWork();
    drawFlights();
    drawSparks();
    placeDom();
  }

  // -------------------------------------------------------------------------
  // The loop: runs while anything moves; in calm mode it rests when all is still
  // -------------------------------------------------------------------------

  function busy() {
    if (waits.length || flights.length || sparks.length || shake) return true;
    if (move && clock - move.t0 < move.dur + 50) return true;
    if (clock - figT0 < 1200 || clock - needleT0 < 400) return true;
    if (phase === 'tie' || phase === 'away') return true;
    if (phase === 'end' && clock - endT0 < 2400) return true;
    for (const t0 of gleams.values()) if (clock - t0 < 500) return true;
    if (made.some((m) => clock - m.t0 < 500)) return true;
    return false;
  }

  function frame(now) {
    raf = 0;
    if (dead || hidden) return;
    const dt = last ? clamp(now - last, 0, 48) : 16;
    last = now;
    clock += dt;
    if (shake && clock - shake.t0 > 400) shake = null;
    if (waits.length) {
      const due = waits.filter((w) => w.at <= clock);
      if (due.length) {
        waits = waits.filter((w) => w.at > clock);
        for (const w of due) {
          if (dead) return;
          w.fn();
        }
      }
    }
    draw();
    if (!calm || busy()) raf = requestAnimationFrame(frame);
    else last = 0;
  }

  function kick() {
    if (!raf && !dead && !hidden) raf = requestAnimationFrame(frame);
  }

  // -------------------------------------------------------------------------
  // Hints
  // -------------------------------------------------------------------------

  function armIdle() {
    clearTimeout(idleTimer);
    idleTimer = 0;
    if (dead || hidden || idleShown) return;
    if (phase !== 'play' && phase !== 'choose') return;
    idleTimer = setTimeout(() => {
      idleTimer = 0;
      if (dead || hidden) return;
      if (phase === 'play' || phase === 'choose') {
        idleShown = true;
        showHint('idle');
      }
    }, 9000);
  }

  function showHand(target) {
    handAt = target;
    handOn = true;
    handEl._x = undefined;
    handEl.classList.add('is-on');
    placeDom();
    kick();
  }

  function hideHand() {
    handOn = false;
    handAt = null;
    handEl.classList.remove('is-on');
  }

  function showHint(mode) {
    if (!fig) return;
    let k;
    let back = false;
    if (phase === 'choose') k = bestStart(fig);
    else if (phase === 'play') {
      const o = hintStep(fig, count, here());
      k = o.to;
      back = !missing(o.e);
    } else return;
    hintK = k;
    paintKnots();
    showHand(k);
    const sr = phase === 'choose' ? `Patarimas: pradėk nuo ${gen(k)}.` : `Patarimas: vesk adatą iki ${gen(k)}.`;
    if (mode === 'intro') announce(sr);
    else if (mode === 'idle') say(LINES.idle, sr);
    else if (phase === 'choose') say(LINES.hintStart, sr);
    else say(back ? LINES.hintBack : pick(LINES.hint), sr);
  }

  // -------------------------------------------------------------------------
  // Playing
  // -------------------------------------------------------------------------

  function settle() {
    if (move) move.t0 = -1e9;
    for (const f of flights) {
      if (f.dir === 'out') paintSheaf();
    }
    flights = [];
  }

  function chooseStart(i) {
    path = [i];
    phase = 'play';
    needleT0 = clock;
    focusK = i;
    hintK = -1;
    hideHand();
    idleShown = false;
    const odd = fig.adj[i].length % 2 === 1;
    say(odd ? LINES.goodStart : LINES.okStart, `Adata pradeda nuo ${gen(i)}.`, odd ? 'joy' : undefined);
    burst(P[i].x, P[i].y, 8, 1);
    paintKnots();
    paintTools();
    armIdle();
    kick();
  }

  function nope(i) {
    shake = { k: i, t0: clock };
    const b = knotBtns[i];
    b.classList.add('is-nope');
    later(450, () => b.classList.remove('is-nope'));
    nopes += 1;
    const sr = `Nuo adatos iki ${gen(i)} šiaudo nėra.`;
    if (nopes === 1 || nopes % 3 === 0) say(pick(LINES.nope), sr, 'hmm');
    else announce(sr);
  }

  function step(o) {
    settle();
    const c = here();
    const fresh = missing(o.e);
    count[o.e] += 1;
    path.push(o.to);
    steps.push(o.e);
    move = { from: c, to: o.to, e: o.e, t0: clock, dur: calm ? 240 : 560, kind: fresh ? 'new' : 'again' };
    if (fresh) {
      if (calm) gleams.set(o.e, clock);
      else flights.push({ e: o.e, dir: 'in', t0: clock, dur: 520 });
    } else if (calm) gleams.set(o.e, clock);
    else later(420, () => gleams.set(o.e, clock));
    hintK = -1;
    hideHand();
    idleShown = false;
    focusK = o.to;
    moves += 1;
    const left = leftCount();
    paintLeft(fresh);
    if (left === 0) {
      phase = 'ready';
      paintKnots();
      paintTools();
      say(LINES.ready, `Šiaudas suvertas iki ${gen(o.to)}. ${LINES.ready}`, 'joy');
      if (box.contains(document.activeElement) && knotsEl.contains(document.activeElement)) tieBtn.focus({ preventScroll: true });
      later(calm ? 300 : 700, () => {
        if (!calm && phase === 'ready') tieBtn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 600, easing: 'ease-in-out' });
      });
      later(6000, () => {
        if (phase === 'ready') showHand('tie');
      });
      clearTimeout(idleTimer);
      kick();
      return;
    }
    paintKnots();
    paintTools();
    const stuck = fig.adj[o.to].every((x) => !missing(x.e));
    const srBase = fresh
      ? `Šiaudas suvertas iki ${gen(o.to)}. Liko šiaudų: ${left}.`
      : `Siūlas dar kartą perėjo per šiaudą iki ${gen(o.to)}. Liko šiaudų: ${left}.`;
    if (!fresh && !remarked) {
      remarked = true;
      say(LINES.repeat, srBase, 'joy');
    } else if (stuck && fresh) {
      // only when a new straw led into the dead end; walking back through old ones needs no repeat of it
      say(LINES.stuck, `${srBase} ${LINES.stuck}`, 'hmm');
    } else if (fresh && (moves === 1 || moves % 3 === 0)) {
      say(pick(LINES.move), srBase);
    } else {
      announce(srBase);
    }
    armIdle();
    kick();
  }

  function onKnot(i) {
    if (dead || !fig) return;
    if (phase === 'choose') {
      chooseStart(i);
      return;
    }
    if (phase !== 'play' && phase !== 'ready') return;
    const c = here();
    if (i === c) {
      shake = { k: i, t0: clock };
      say(LINES.self, `${cap(fig.knots[i].nom)}: čia adata.`);
      kick();
      return;
    }
    const o = joined(c, i);
    if (!o) {
      nope(i);
      kick();
      return;
    }
    step(o);
  }

  function undo() {
    if (phase !== 'play' && phase !== 'ready') return;
    if (!steps.length) {
      if (fig.start === null && path.length === 1) {
        path = [];
        phase = 'choose';
        hintK = -1;
        hideHand();
        say(LINES.chooseAgain, 'Atgal. Rinkis, nuo kurio mazgo pradėti.');
        paintKnots();
        paintTools();
        armIdle();
        kick();
        return;
      }
      if (!calm) undoBtn.animate([{ transform: 'none' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: 320 });
      announce(LINES.nothing);
      return;
    }
    settle();
    const e = steps.pop();
    const B = path.pop();
    const A = here();
    count[e] -= 1;
    const back = count[e] === 0;
    if (phase === 'ready') {
      phase = 'play';
      hideHand();
    }
    move = { from: B, to: A, e, t0: clock, dur: calm ? 200 : 440, kind: 'back' };
    if (back && !calm) flights.push({ e, dir: 'out', t0: clock, dur: 480 });
    focusK = A;
    hintK = -1;
    hideHand();
    const left = leftCount();
    // the straw flies back first, then lies in the bundle again
    paintLeft(true, !(back && !calm));
    paintKnots();
    paintTools();
    say(LINES.undo, `Atgal. Adata vėl prie ${gen(A)}. Liko šiaudų: ${left}.`);
    if (document.activeElement === tieBtn || tieBtn.contains(document.activeElement)) undoBtn.focus({ preventScroll: true });
    armIdle();
    kick();
  }

  function tie() {
    if (phase !== 'ready') return;
    settle();
    refocus = box.contains(document.activeElement);
    tieYaw = fig.yaw0 + swayYaw();
    phase = 'tie';
    tieT0 = clock;
    tieStar = steps.length === fig.m;
    tieKnot = here();
    hintK = -1;
    hideHand();
    clearTimeout(idleTimer);
    knotsEl.classList.add('is-off');
    paintTools();
    if (refocus) hintBtn.focus({ preventScroll: true });
    steps.forEach((e, i) => gleams.set(e, clock + 180 + i * (calm ? 0 : 60)));
    burst(P[tieKnot].x, P[tieKnot].y, 12, 1.3);
    later(240, () => say(tieStar ? LINES.star : pick(LINES.tied), tieStar ? 'Surišta vienu siūlu! Gauni auksinę žvaigždutę.' : 'Surišta! Figūra keliauja į girliandą.', 'joy'));
    if (tieStar) {
      roundStars += 1;
      totalOne += 1;
      if (ctx && typeof ctx.save === 'function') {
        try {
          ctx.save({ one: totalOne });
        } catch (error) {
          // a full storage must not break the game
        }
      }
      later(calm ? 300 : 650, showStar);
    }
    const lastOne = fi === figs.length - 1;
    if (lastOne) later(calm ? 1900 : 3200, finishLevel);
    else {
      later(calm ? 2000 : 3300, () => {
        phase = 'away';
        awayT0 = clock;
        later(calm ? 520 : 920, arrive);
      });
    }
    kick();
  }

  function showStar() {
    if (!lastWork || !fig) return;
    let y0 = Infinity;
    for (let i = 0; i < fig.n; i += 1) y0 = Math.min(y0, P[i].y);
    px(starEl, { '--x': lastWork.cx, '--y': Math.max(geo.field.y + 30, y0 - 8) });
    const frames = calm
      ? [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
      : [
        { opacity: 0, transform: 'translate(-50%, -50%) scale(.3) rotate(-30deg)' },
        { opacity: 1, transform: 'translate(-50%, -50%) scale(1.12) rotate(6deg)', offset: 0.18 },
        { opacity: 1, transform: 'translate(-50%, -50%) scale(1) rotate(0)', offset: 0.3 },
        { opacity: 1, transform: 'translate(-50%, -62%) scale(1)', offset: 0.82 },
        { opacity: 0, transform: 'translate(-50%, -80%) scale(.9)' },
      ];
    starEl.animate(frames, { duration: 2300, easing: 'ease-out', fill: 'both' });
    if (lastWork) burst(lastWork.cx, Math.max(geo.field.y + 30, y0 - 8), 16, 1.6);
  }

  function arrive() {
    const v = workView();
    made.push({ fig, star: tieStar, t0: clock, yaw: v ? v.yaw : fig.yaw0 });
    startFigure(fi + 1);
  }

  function startFigure(i) {
    fi = i;
    fig = figs[i];
    path = fig.start === null ? [] : [fig.start];
    steps = [];
    count = new Array(fig.m).fill(0);
    move = null;
    flights = [];
    gleams.clear();
    shake = null;
    hintK = -1;
    hideHand();
    idleShown = false;
    phase = fig.start === null ? 'choose' : 'play';
    figT0 = clock;
    needleT0 = clock + 420;
    focusK = fig.start === null ? 0 : fig.start;
    knotsEl.textContent = '';
    knotBtns = fig.knots.map((kn, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `${NS}__knot`;
      b.dataset.k = String(k);
      b.tabIndex = -1;
      knotsEl.append(b);
      return b;
    });
    knotsEl.classList.remove('is-off');
    if (geo) {
      geo.view = fitView(fig, geo.field, 'work');
      sizeKnots();
      project(fig, workView(), P);
    }
    paintLeft(false);
    paintKnots();
    paintTools();
    placeDom();
    say(fig.intro, `${fig.name}. Šiaudų: ${fig.m}. ${fig.intro}`);
    if (level === 1 && i === 0) {
      later(calm ? 300 : 900, () => {
        if (phase === 'play' && !steps.length && fig === figs[0]) showHint('intro');
      });
    }
    if (refocus) {
      knotBtns[focusK].focus({ preventScroll: true });
      refocus = false;
    }
    armIdle();
    kick();
  }

  function finishLevel() {
    const v = workView() || geo.view;
    made.push({ fig, star: tieStar, t0: clock, yaw: v.yaw, from: { cx: v.cx, cy: v.cy, s: v.s } });
    for (let i = 0; i < made.length - 1; i += 1) {
      const m = made[i];
      const sv = slotView(i, m.fig);
      m.from = { cx: sv.cx, cy: sv.cy, s: sv.s };
    }
    phase = 'end';
    endT0 = clock;
    knotsEl.classList.add('is-off');
    hideHand();
    clearTimeout(idleTimer);
    paintTools();
    paintSheaf();
    if (!doneSent) {
      doneSent = true;
      if (ctx && typeof ctx.done === 'function') ctx.done();
    }
    const n = figs.length;
    const title = level === 1 ? 'Girlianda baigta!' : 'Rombai suverti!';
    endTitle.textContent = title;
    let icons = '';
    for (let i = 0; i < n; i += 1) icons += MINI_STAR(i < roundStars);
    starsEl.innerHTML = `<span class="${NS}__starrow">${icons}</span><span class="${NS}__startext">Vienu siūlu: ${roundStars} iš ${n}</span>`;
    const total = totalOne > roundStars ? `Iš viso vienu siūlu suverta figūrų: ${totalOne}` : '';
    totalEl.textContent = total;
    totalEl.hidden = !total;
    const line = level === 1 ? LINES.end1 : LINES.end2;
    endEl.hidden = false;
    box.classList.add('is-ended');
    later(40, () => endEl.classList.add('is-on'));
    say(line, `${title} Vienu siūlu: ${roundStars} iš ${n}. ${total ? `${total}. ` : ''}${line}`, 'joy');
    later(calm ? 80 : 500, () => againBtn.focus({ preventScroll: true }));
    kick();
  }

  function start() {
    waits = [];
    for (const a of box.getAnimations({ subtree: true })) {
      if (!(typeof CSSAnimation !== 'undefined' && a instanceof CSSAnimation) && !(typeof CSSTransition !== 'undefined' && a instanceof CSSTransition)) a.cancel();
    }
    made = [];
    roundStars = 0;
    remarked = false;
    nopes = 0;
    moves = 0;
    doneSent = false;
    sparks = [];
    endEl.hidden = true;
    endEl.classList.remove('is-on');
    box.classList.remove('is-ended');
    startFigure(0);
  }

  // -------------------------------------------------------------------------
  // Input
  // -------------------------------------------------------------------------

  knotsEl.addEventListener('click', (event) => {
    const b = event.target.closest(`.${NS}__knot`);
    if (!b) return;
    focusK = Number(b.dataset.k);
    onKnot(focusK);
  });

  knotsEl.addEventListener('keydown', (event) => {
    const i = knotBtns.indexOf(event.target);
    if (i < 0 || !fig) return;
    const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const d = dirs[event.key];
    if (!d) return;
    event.preventDefault();
    const pickFrom = (list) => {
      let best = -1;
      let score = Infinity;
      for (const j of list) {
        if (j === i) continue;
        const dx = P[j].x - P[i].x;
        const dy = P[j].y - P[i].y;
        const dist = Math.hypot(dx, dy) || 1;
        const cos = (dx * d[0] + dy * d[1]) / dist;
        if (cos < 0.3) continue;
        const sc = dist * (1 + 2.2 * (1 - cos));
        if (sc < score) {
          score = sc;
          best = j;
        }
      }
      return best;
    };
    let j = pickFrom(fig.adj[i].map((o) => o.to));
    if (j < 0) j = pickFrom(fig.knots.map((_, k) => k));
    if (j < 0) return;
    focusK = j;
    paintKnots();
    knotBtns[j].focus();
  });

  // a tap on a ghost straw next to the needle threads it too (small fingers miss knots)
  box.addEventListener('click', (event) => {
    if (phase !== 'play' || !fig) return;
    if (event.target.closest('button') || event.target.closest(`.${NS}__elf`) || event.target.closest(`.${NS}__bundle`)) return;
    const r = box.getBoundingClientRect();
    const x = event.clientX - r.left;
    const y = event.clientY - r.top;
    const c = here();
    if (c < 0) return;
    let best = null;
    let bestD = Math.max(20, geo.strawW * 1.6);
    for (const o of fig.adj[c]) {
      const A = P[c];
      const B = P[o.to];
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const l2 = dx * dx + dy * dy || 1;
      const t = ((x - A.x) * dx + (y - A.y) * dy) / l2;
      if (t < 0.18 || t > 1.05) continue;
      const dd = Math.hypot(A.x + t * dx - x, A.y + t * dy - y);
      const score = dd + (missing(o.e) ? 0 : 8);
      if (score < bestD) {
        bestD = score;
        best = o;
      }
    }
    if (best) {
      focusK = best.to;
      step(best);
    }
  });

  undoBtn.addEventListener('click', undo);
  hintBtn.addEventListener('click', () => {
    if (phase === 'play' || phase === 'choose') showHint('ask');
  });
  tieBtn.addEventListener('click', tie);
  againBtn.addEventListener('click', () => {
    refocus = true;
    start();
  });
  $('close').addEventListener('click', () => {
    if (ctx && typeof ctx.close === 'function') ctx.close();
  });

  const onVisible = () => {
    hidden = document.hidden;
    if (hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      clearTimeout(idleTimer);
      idleTimer = 0;
    } else {
      armIdle();
      kick();
    }
  };
  document.addEventListener('visibilitychange', onVisible);

  let layoutFrame = 0;
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(layoutFrame);
    layoutFrame = requestAnimationFrame(() => {
      layoutFrame = 0;
      if (!dead) layout();
    });
  });
  ro.observe(box);

  start();
  layout();

  return {
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(layoutFrame);
      raf = 0;
      clearTimeout(idleTimer);
      waits = [];
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisible);
      for (const a of box.getAnimations({ subtree: true })) a.cancel();
      box.remove();
    },
  };
}
