// Snaigių karpykla: a paper snowflake is cut the way real ones are.
// The paper is folded into a 30 degree wedge, so every cut appears twelve
// times (six arms, each mirrored). Cuts are kept as data in wedge units (the
// paper's radius is 1000), never as pictures: the snowflake is drawn as twelve
// copies of one wedge mask, six turned and six mirrored.

const U = 1000;
const SQ3 = Math.sqrt(3);
const RIM = [750, 250 * SQ3]; // where the 30 degree fold meets the edge
const TAU = Math.PI * 2;
const MAX_POINTS = 800; // per snowflake (strokes and punches together)
const KEEP = 6;
const STEP = 7; // wedge units between the kept points of a stroke
const OFF = 200;
const B36 = '0123456789abcdefghijklmnopqrstuvwxyz';
const ID = [1, 0, 0, 1];
const FLAKE_ROT = -Math.PI / 2; // a point of the snowflake straight up
const FOLD_ROT = (-116 * Math.PI) / 180; // the folded wedge stands on its tip

// The twelve places of a cut: [a, b, c, d] maps (x, y) to (a x + c y, b x + d y)
const G = [];
for (let m = 0; m < 6; m += 1) {
  const a = (m * Math.PI) / 3;
  const c = Math.cos(a);
  const s = Math.sin(a);
  G.push([c, s, -s, c], [c, s, s, -c]);
}

const TOOLS = [
  { kind: 's', z: 120, label: 'Didelės žirklės', icon: 'big' },
  { kind: 's', z: 58, label: 'Mažos žirklės', icon: 'small' },
  { kind: 't', z: 150, label: 'Trikampis skylmušis', icon: 'tri' },
  { kind: 'd', z: 180, label: 'Rombo skylmušis', icon: 'dia' },
  { kind: 'c', z: 150, label: 'Apvalus skylmušis', icon: 'dot' },
];

const LINES = {
  start1: ['Mano žirklės stebuklingos: kirpk vieną kartą – skylučių bus dvylika!'],
  start2: ['Lapas sulankstytas dvylika kartų. Kirpk, o paskui – išlankstyk!'],
  first1: ['Matai? Vienas kirpimas, o skylučių – dvylika!'],
  first2: ['Čik! Kiaurai visus dvylika sluoksnių.'],
  elfGo: ['Čik čik… Netrukdyk, aš kuriu!'],
  elfDone: [
    'Truputį čia, truputį ten – ir jau snaigė!',
    'Kirpau užsimerkęs. Na, beveik.',
    'Čik čik! Mano žirklės greitesnės už vėją.',
    'Jei negražu – spausk „Atgal“. Bet juk gražu!',
  ],
  elfDone2: ['Sukarpiau aklai! Spausk „Išlankstyti!“ – pažiūrėsim, kas išėjo.'],
  unfold: ['Ta-dam! Iš vieno trikampėlio – visa snaigė!', 'Žiūrėk, kas išsiskleidė! Dviejų tokių nebūna.'],
  unfoldBare: ['Hm… Plikas šešiakampis. Pakirpk dar!'],
  bare: ['Be skylučių čia tik šešiakampis. Kirpk bent kartą arba paprašyk manęs!'],
  cap: ['Užteks, užteks! Popierius jau kaip nėrinys – kabink ant lango.'],
  fresh: ['Naujas lapas, naujos skylutės!'],
  hang: [
    'Dabar mūsų langas gražesnis už mano kepurę.',
    'Tokios snaigės neturi net Senis Šaltis.',
    'Kaimynų katinas jau spokso pro langą.',
    'Lauke sninga, o mūsų lange – dar gražiau.',
    'Dviejų vienodų snaigių nebūna. Ši – tik tavo!',
    'Ši snaigė neištirps. Pažadu!',
  ],
  gone: 'Seniausia snaigė išskrido pas kaimynus – vietos naujai.',
  view: ['Tavo snaigė. Vis dar graži!', 'Šitą prisimenu – kirpai labai drąsiai!'],
  removed: 'Snaigė išskrido pas kaimynus.',
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const rotM = (a) => [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a)];
// r·t: t first, then r
const mul = (r, t) => [
  r[0] * t[0] + r[2] * t[1],
  r[1] * t[0] + r[3] * t[1],
  r[0] * t[2] + r[2] * t[3],
  r[1] * t[2] + r[3] * t[3],
];
const apply = (m, x, y) => [m[0] * x + m[2] * y, m[1] * x + m[3] * y];

function newCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

// any point of the paper, folded into the wedge (0 to 30 degrees)
function fold(x, y) {
  const r = Math.hypot(x, y);
  if (r < 1e-6) return [0, 0];
  const sixth = Math.PI / 3;
  let t = Math.atan2(y, x) % sixth;
  if (t < 0) t += sixth;
  if (t > sixth / 2) t = sixth - t;
  return [r * Math.cos(t), r * Math.sin(t)];
}

// ---------------------------------------------------------------------------
// Keeping cuts as small strings: a kind letter (capital: cut on the folded
// sheet, blind), a size and points, every number as two base-36 digits
// ---------------------------------------------------------------------------

function enc(n) {
  const v = clamp(Math.round(n) + OFF, 0, 36 * 36 - 1);
  return B36[Math.floor(v / 36)] + B36[v % 36];
}

function dec(s, i) {
  const a = B36.indexOf(s[i]);
  const b = B36.indexOf(s[i + 1]);
  return a < 0 || b < 0 ? NaN : a * 36 + b - OFF;
}

function encodeOp(op) {
  let s = (op.b ? op.k.toUpperCase() : op.k) + enc(op.z);
  for (const v of op.p) s += enc(v);
  return s;
}

function decodeOp(s) {
  if (typeof s !== 'string' || s.length < 7 || (s.length - 3) % 4 !== 0 || s.length > 3 + 4 * MAX_POINTS) return null;
  const k = s[0].toLowerCase();
  if (!['s', 't', 'd', 'c'].includes(k)) return null;
  const z = dec(s, 1);
  if (!(z >= 10 && z <= 1000)) return null;
  const p = [];
  for (let i = 3; i < s.length; i += 2) {
    const v = dec(s, i);
    if (!Number.isFinite(v)) return null;
    p.push(v);
  }
  if (k !== 's' && p.length !== 2) return null;
  return { k, b: s[0] !== k, z, p };
}

function readSaved(saved) {
  try {
    if (!saved || typeof saved !== 'object' || !Array.isArray(saved.k)) return [];
    const out = [];
    for (const item of saved.k.slice(-KEEP)) {
      if (!Array.isArray(item)) continue;
      const ops = [];
      let points = 0;
      for (const s of item.slice(0, MAX_POINTS)) {
        const op = decodeOp(s);
        if (!op) continue;
        points += op.p.length / 2;
        if (points > MAX_POINTS) break;
        ops.push(op);
      }
      if (ops.length) out.push(ops);
    }
    return out;
  } catch (error) {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Shapes
// ---------------------------------------------------------------------------

// a punch's outline in wedge units, turned to face the centre
function punchPoints(k, z, x, y) {
  const a = x === 0 && y === 0 ? Math.PI : Math.atan2(y, x) + Math.PI;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  let shape;
  if (k === 'c') {
    shape = [];
    for (let i = 0; i < 28; i += 1) {
      const t = (i / 28) * TAU;
      shape.push([Math.cos(t) * 0.32, Math.sin(t) * 0.32]);
    }
  } else if (k === 't') {
    shape = [[0.55, 0], [-0.45, 0.45], [-0.45, -0.45]];
  } else {
    shape = [[0.5, 0], [0, 0.28], [-0.5, 0], [0, -0.28]];
  }
  return shape.map(([f, g]) => [x + (ux * f - uy * g) * z, y + (uy * f + ux * g) * z]);
}

function punchPath(ctx, k, z, x, y) {
  if (k === 'c') {
    ctx.moveTo(x + z * 0.32, y);
    ctx.arc(x, y, z * 0.32, 0, TAU);
    return;
  }
  const pts = punchPoints(k, z, x, y);
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

// ---------------------------------------------------------------------------
// The paper: one wedge mask (core) and the same wedge with a few pixels of
// mirrored paper beyond both folds (disp), so twelve copies meet without seams
// ---------------------------------------------------------------------------

function makePaper(M) {
  const pad = 3;
  const ox = Math.ceil(pad * 3.74) + 2;
  const oy = pad + 2;
  const sc = M / U;
  const w = Math.ceil(M + pad) + ox + 3;
  const h = Math.ceil(M * 0.4331 + pad) + oy + 3;
  const core = newCanvas(w, h);
  const disp = newCanvas(w, h);
  const cc = core.getContext('2d', { willReadFrequently: true });
  const P = { M, sc, ox, oy, w, h, core, disp };

  const base = (t) => cc.setTransform(t[0] * sc, t[1] * sc, t[2] * sc, t[3] * sc, ox, oy);

  P.reset = () => {
    cc.setTransform(1, 0, 0, 1, 0, 0);
    cc.globalCompositeOperation = 'source-over';
    cc.clearRect(0, 0, w, h);
    base(ID);
    cc.beginPath();
    cc.moveTo(0, 0);
    cc.lineTo(U, 0);
    cc.lineTo(RIM[0], RIM[1]);
    cc.closePath();
    cc.fillStyle = '#fff';
    cc.fill();
    cc.setTransform(1, 0, 0, 1, 0, 0);
  };

  // draws a cut; for a stroke `from` is the first new point (0: the whole stroke)
  P.cut = (op, from = 0) => {
    cc.globalCompositeOperation = 'destination-out';
    cc.fillStyle = '#000';
    cc.strokeStyle = '#000';
    cc.lineCap = 'round';
    cc.lineJoin = 'round';
    const p = op.p;
    const n = p.length / 2;
    for (const t of op.b ? [ID] : G) {
      base(t);
      cc.beginPath();
      if (op.k === 's') {
        if (!from) {
          cc.arc(p[0], p[1], op.z / 2, 0, TAU);
          cc.fill();
          cc.beginPath();
        }
        if (n > 1) {
          const s0 = Math.max(0, from - 1);
          cc.moveTo(p[2 * s0], p[2 * s0 + 1]);
          for (let i = s0 + 1; i < n; i += 1) cc.lineTo(p[2 * i], p[2 * i + 1]);
          cc.lineWidth = op.z;
          cc.stroke();
        }
      } else {
        punchPath(cc, op.k, op.z, p[0], p[1]);
        cc.fill();
      }
    }
    cc.globalCompositeOperation = 'source-over';
    cc.setTransform(1, 0, 0, 1, 0, 0);
  };

  P.rebuild = (ops) => {
    P.reset();
    for (const op of ops) P.cut(op, 0);
  };

  // core (or another wedge picture of the same size) plus its mirrors beyond the folds
  P.makeDisp = (src = core, dst = disp) => {
    const d = dst.getContext('2d');
    d.setTransform(1, 0, 0, 1, 0, 0);
    d.clearRect(0, 0, w, h);
    d.save();
    d.beginPath();
    d.moveTo(ox - 3.74 * pad, oy - pad);
    d.lineTo(ox + M + 0.58 * pad, oy - pad);
    d.lineTo(ox + 0.75 * M - 0.5 * pad, oy + 0.4330 * M + 0.866 * pad);
    d.closePath();
    d.clip();
    d.drawImage(src, 0, 0);
    d.setTransform(1, 0, 0, -1, 0, 2 * oy);
    d.drawImage(src, 0, 0);
    const r = SQ3 / 2;
    d.setTransform(0.5, r, r, -0.5, 0.5 * ox - r * oy, 1.5 * oy - r * ox);
    d.drawImage(src, 0, 0);
    d.restore();
    return dst;
  };

  // the pieces of paper: which one is the snowflake, how much is loose
  function label() {
    const img = cc.getImageData(0, 0, w, h);
    const a = img.data;
    const n = w * h;
    const lab = new Int32Array(n);
    const stack = new Int32Array(n);
    const comps = [0];
    let id = 0;
    for (let i = 0; i < n; i += 1) {
      if (lab[i] || a[i * 4 + 3] < 8) continue;
      id += 1;
      let top = 0;
      stack[top++] = i;
      lab[i] = id;
      let area = 0;
      let t0 = false;
      let t30 = false;
      while (top) {
        const j = stack[--top];
        area += 1;
        const x = j % w;
        const y = (j - x) / w;
        const ry = y - oy;
        if (ry < 2.5) t0 = true;
        if (-0.5 * (x - ox) + (SQ3 / 2) * ry > -2.5) t30 = true;
        if (x > 0 && !lab[j - 1] && a[(j - 1) * 4 + 3] >= 8) { lab[j - 1] = id; stack[top++] = j - 1; }
        if (x < w - 1 && !lab[j + 1] && a[(j + 1) * 4 + 3] >= 8) { lab[j + 1] = id; stack[top++] = j + 1; }
        if (y > 0 && !lab[j - w] && a[(j - w) * 4 + 3] >= 8) { lab[j - w] = id; stack[top++] = j - w; }
        if (y < h - 1 && !lab[j + w] && a[(j + w) * 4 + 3] >= 8) { lab[j + w] = id; stack[top++] = j + w; }
      }
      comps.push({ area, both: t0 && t30 });
    }
    let main = 0;
    let total = 0;
    for (let i = 1; i < comps.length; i += 1) {
      total += comps[i].area;
      const c = comps[i];
      const m = comps[main];
      if (!main || (c.both && !m.both) || (c.both === m.both && c.area > m.area)) main = i;
    }
    return { img, lab, main, total, mainArea: main ? comps[main].area : 0 };
  }

  P.analyse = () => {
    const { total, mainArea } = label();
    return { total, main: mainArea };
  };

  // keeps only the snowflake in core; returns the loose scraps as their own wedge picture
  P.filter = () => {
    const { img, lab, main, total, mainArea } = label();
    if (!main || total - mainArea < 6) return null;
    const scrap = cc.createImageData(w, h);
    const a = img.data;
    const s = scrap.data;
    for (let i = 0; i < lab.length; i += 1) {
      if (lab[i] && lab[i] !== main) {
        const q = i * 4;
        s[q] = a[q];
        s[q + 1] = a[q + 1];
        s[q + 2] = a[q + 2];
        s[q + 3] = a[q + 3];
        a[q + 3] = 0;
      }
    }
    cc.putImageData(img, 0, 0);
    const out = newCanvas(w, h);
    out.getContext('2d').putImageData(scrap, 0, 0);
    return out;
  };

  P.reset();
  return P;
}

// ---------------------------------------------------------------------------
// Drawing the paper
// ---------------------------------------------------------------------------

// one wedge picture under the 2x2 matrix m, k device pixels per wedge unit, tip at (cx, cy)
function drawWedge(ctx, P, src, m, k, cx, cy) {
  const s = k / P.sc;
  ctx.setTransform(
    m[0] * s, m[1] * s, m[2] * s, m[3] * s,
    cx - (m[0] * P.ox + m[2] * P.oy) * s,
    cy - (m[1] * P.ox + m[3] * P.oy) * s,
  );
  ctx.drawImage(src, 0, 0);
}

function composeFlake(ctx, P, src, cx, cy, R, rot) {
  const r = rotM(rot);
  for (const t of G) drawWedge(ctx, P, src, mul(r, t), R / U, cx, cy);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

const noiseCache = new WeakMap();
function noise(ctx) {
  let pattern = noiseCache.get(ctx);
  if (pattern) return pattern;
  const c = newCanvas(96, 96);
  const x = c.getContext('2d');
  const img = x.createImageData(96, 96);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random();
    img.data[i] = 40;
    img.data[i + 1] = 70;
    img.data[i + 2] = 130;
    img.data[i + 3] = v < 0.5 ? 0 : Math.round((v - 0.5) * 34);
  }
  x.putImageData(img, 0, 0);
  pattern = ctx.createPattern(c, 'repeat');
  noiseCache.set(ctx, pattern);
  return pattern;
}

// paper light: cool towards the edges, barely visible creases, a little fibre
function shadeFlake(ctx, cx, cy, R, rot, dpr) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  const g = ctx.createRadialGradient(cx - R * 0.16, cy - R * 0.22, R * 0.04, cx, cy, R * 1.03);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.5, '#F8FBFF');
  g.addColorStop(0.82, '#EAF1FB');
  g.addColorStop(1, '#D3E0F4');
  ctx.fillStyle = g;
  ctx.fillRect(cx - R * 1.1, cy - R * 1.1, R * 2.2, R * 2.2);
  const lw = Math.max(1, dpr * 0.75);
  for (let i = 0; i < 6; i += 1) {
    const a = rot + (i * Math.PI) / 6;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const nx = -uy * lw;
    const ny = ux * lw;
    ctx.lineWidth = lw;
    ctx.strokeStyle = i % 2 ? 'rgba(52, 88, 159, 0.09)' : 'rgba(52, 88, 159, 0.06)';
    ctx.beginPath();
    ctx.moveTo(cx - ux * R, cy - uy * R);
    ctx.lineTo(cx + ux * R, cy + uy * R);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.moveTo(cx - ux * R + nx, cy - uy * R + ny);
    ctx.lineTo(cx + ux * R + nx, cy + uy * R + ny);
    ctx.stroke();
  }
  ctx.fillStyle = noise(ctx);
  ctx.fillRect(cx - R * 1.1, cy - R * 1.1, R * 2.2, R * 2.2);
  ctx.restore();
}

// a whole snowflake in its own small picture, a point up
function flakeSprite(ops, R) {
  const P = makePaper(clamp(Math.round(R * 1.25), 140, 900));
  P.rebuild(ops);
  P.filter();
  P.makeDisp();
  const size = Math.ceil(R * 2.08) + 4;
  const c = newCanvas(size, size);
  const x = c.getContext('2d');
  composeFlake(x, P, P.disp, size / 2, size / 2, R, FLAKE_ROT);
  shadeFlake(x, size / 2, size / 2, R, FLAKE_ROT, Math.max(1, R / 300));
  return { c, R };
}

// the same picture, tinted blue: laid over a snowflake turned away from the light
function tinted(src) {
  const c = newCanvas(src.width, src.height);
  const x = c.getContext('2d');
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = '#6F8DC9';
  x.fillRect(0, 0, c.width, c.height);
  return c;
}

// ---------------------------------------------------------------------------
// Pictures for the buttons
// ---------------------------------------------------------------------------

const SCISSORS = '<g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="6.4" cy="6.6" r="2.9"/><circle cx="6.4" cy="17.4" r="2.9"/><path d="M8.8 8.3 20.5 16.2M8.8 15.7 20.5 7.8"/></g>';
const ICONS = {
  big: `<svg class="adv-snaiges__ico adv-snaiges__ico--big" viewBox="0 0 24 24" aria-hidden="true">${SCISSORS}</svg>`,
  small: `<svg class="adv-snaiges__ico adv-snaiges__ico--small" viewBox="0 0 24 24" aria-hidden="true">${SCISSORS}</svg>`,
  tri: '<svg class="adv-snaiges__ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.2 20.4 19H3.6Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  dia: '<svg class="adv-snaiges__ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8 17.6 12 12 21.2 6.4 12Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  dot: '<svg class="adv-snaiges__ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="currentColor"/></svg>',
  undo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5 4.5 11 9 15.5M5 11h9.5a5 5 0 0 1 0 10H12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  fresh: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8 20 7.4v9.2L12 21.2l-8-4.6V7.4Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 8.6v6.8M8.6 12h6.8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  hat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 17.6C6.3 11.4 9.6 6.3 16.2 4.2c-1.7 3.6-1.5 8.2.9 13.4Z" fill="currentColor"/><circle cx="17.7" cy="4.4" r="2.3" fill="currentColor"/><rect x="3" y="17" width="16.6" height="3.6" rx="1.8" fill="currentColor"/></svg>',
  flake: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5"/><path d="M9.6 3.9 12 6.3l2.4-2.4M9.6 20.1 12 17.7l2.4 2.4M4.2 10.6l3.2-.9-.9-3.2M19.8 13.4l-3.2.9.9 3.2M4.2 13.4l3.2.9-.9 3.2M19.8 10.6l-3.2-.9.9-3.2"/></g></svg>',
  fan: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5 4.2 8.2A10 10 0 0 1 19.8 8.2Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 20.5 9.2 4.4M12 20.5l2.8-16.1M12 20.5 6.2 6M12 20.5 17.8 6" stroke="currentColor" stroke-width="1.5"/></svg>',
};
// the elf himself, photographed from the garden (the same picture in every game)
const ELF = '<img src="/blog/assets/advento-kalendorius/nykstukas.webp" alt="" width="56" height="56" decoding="async" />';

const SAY = '<div class="adv-snaiges__say"><span class="adv-snaiges__elf">' + ELF + '</span><p class="adv-snaiges__bubble"><span class="adv-snaiges__who" data-sn-who></span><span class="adv-snaiges__line" data-sn-line></span></p></div>';

// ---------------------------------------------------------------------------
// The game
// ---------------------------------------------------------------------------

export function mount(root, ctx) {
  const level = ctx && ctx.level === 2 ? 2 : 1;
  const calm = Boolean(ctx && ctx.reducedMotion);
  const rawName = ctx && typeof ctx.elfName === 'string' ? ctx.elfName.trim() : '';
  const elfName = rawName || 'Nykštukas';
  const kept = readSaved(ctx && ctx.saved);
  const timers = new Set();
  let dead = false;

  const later = (fn, ms) => {
    const t = window.setTimeout(() => {
      timers.delete(t);
      if (!dead) fn();
    }, ms);
    timers.add(t);
    return t;
  };

  root.innerHTML = `
<div class="adv-snaiges${calm ? ' is-calm' : ''}" data-shape="tall" data-level="${level}">
  <div class="adv-snaiges__main" data-sn-main>
    <div class="adv-snaiges__stage">
      ${SAY}
      <div class="adv-snaiges__desk" data-sn-desk><canvas class="adv-snaiges__table" data-sn-table role="img"></canvas></div>
    </div>
    <div class="adv-snaiges__panel">
      <div class="adv-snaiges__tools" role="group" aria-label="Kuo kirpsi?">
        ${TOOLS.map((t, i) => `<button type="button" class="adv-snaiges__tool" data-sn-tool="${i}" aria-label="${t.label}" aria-pressed="${i ? 'false' : 'true'}">${ICONS[t.icon]}</button>`).join('')}
      </div>
      <div class="adv-snaiges__acts">
        <button type="button" class="adv-snaiges__act" data-sn-undo>${ICONS.undo}<span>Atgal</span></button>
        <button type="button" class="adv-snaiges__act" data-sn-fresh>${ICONS.fresh}<span>Naujas lapas</span></button>
        <button type="button" class="adv-snaiges__act adv-snaiges__act--elf" data-sn-elf aria-label="Nykštukas karpo">${ICONS.hat}<span data-sn-elf-label></span></button>
      </div>
      <button type="button" class="adv-go adv-snaiges__go" data-sn-go><span class="adv-snaiges__go-ico" data-sn-go-ico></span><span data-sn-go-label></span></button>
      <div class="adv-snaiges__kept">
        <p class="adv-snaiges__kept-title"><span>Mano snaigės</span><span class="adv-snaiges__kept-count" data-sn-count></span></p>
        <div class="adv-snaiges__kept-row" data-sn-kept></div>
      </div>
    </div>
  </div>
  <div class="adv-snaiges__layer adv-snaiges__ask" data-sn-ask hidden>
    <div class="adv-snaiges__ask-card" role="alertdialog" aria-labelledby="adv-snaiges-ask-q">
      <p class="adv-snaiges__ask-q" id="adv-snaiges-ask-q">Pradėti naują lapą?</p>
      <p class="adv-snaiges__ask-note">Ši snaigė pradings.</p>
      <div class="adv-snaiges__ask-acts">
        <button type="button" class="adv-go" data-sn-ask-yes>Taip, naują</button>
        <button type="button" class="adv-snaiges__ghost" data-sn-ask-no>Ne</button>
      </div>
    </div>
  </div>
  <div class="adv-snaiges__layer adv-snaiges__night" data-sn-night hidden>
    <div class="adv-snaiges__sky"><canvas data-sn-sky aria-hidden="true"></canvas></div>
    <div class="adv-snaiges__foot">
      ${SAY}
      <div class="adv-snaiges__foot-acts">
        <button type="button" class="adv-go" data-sn-again>Kirpti dar vieną</button>
        <button type="button" class="adv-snaiges__ghost" data-sn-close>Uždaryti</button>
        <button type="button" class="adv-go" data-sn-back>Grįžti</button>
        <button type="button" class="adv-snaiges__ghost adv-snaiges__ghost--red" data-sn-remove>Pašalinti</button>
      </div>
    </div>
  </div>
  <p class="adv-snaiges__live" aria-live="polite" data-sn-live></p>
</div>`;

  const $ = (s, from = root) => from.querySelector(s);
  const el = $('.adv-snaiges');
  const main = $('[data-sn-main]');
  const desk = $('[data-sn-desk]');
  const cv = $('[data-sn-table]');
  const mc = cv.getContext('2d');
  const toolBtns = Array.from(root.querySelectorAll('[data-sn-tool]'));
  const undoBtn = $('[data-sn-undo]');
  const freshBtn = $('[data-sn-fresh]');
  const elfBtn = $('[data-sn-elf]');
  const goBtn = $('[data-sn-go]');
  const keptRow = $('[data-sn-kept]');
  const askLayer = $('[data-sn-ask]');
  const night = $('[data-sn-night]');
  const sky = $('[data-sn-sky]');
  const liveEl = $('[data-sn-live]');
  const mainSay = $('.adv-snaiges__stage .adv-snaiges__say');
  const nightSay = $('.adv-snaiges__foot .adv-snaiges__say');
  // the button shows the typed name, but its aria-label stays fixed: labels of buttons may be counted in the site statistics
  $('[data-sn-elf-label]').textContent = `${elfName.length > 14 ? 'Nykštukas' : elfName} karpo`;
  for (const who of root.querySelectorAll('[data-sn-who]')) who.textContent = elfName;

  // -------------------------------------------------------------------------
  // State
  // -------------------------------------------------------------------------

  let tool = 0;
  let ops = [];
  let steps = [];
  let points = 0;
  let unfolded = false;
  let cuts = 0;
  let paper = null;
  let check = null;
  let fullArea = 0;
  let anim = null;
  let elfBusy = false;
  let drag = null;
  let hover = null;
  let raf = 0;
  let lastT = 0;
  let paperDirty = true;
  let foldDirty = true;
  let particles = [];
  let flashes = [];
  let sparks = [];
  let dpr = 1;
  let W = 0;
  let H = 0;
  let fc = [0, 0];
  let fR = 10;
  let tip = [0, 0];
  let dk = 0.1;
  let sizeKey = '';
  let askFrom = null;

  const flakeCv = newCanvas(1, 1);
  const foldCv = newCanvas(1, 1);
  const workCv = newCanvas(1, 1);
  const scrapCv = newCanvas(1, 1);
  const shadeCv = newCanvas(1, 1);

  const folded = () => level === 2 && !unfolded;
  const blocked = () => Boolean(anim) || elfBusy || !night.hidden || !askLayer.hidden;
  const recount = () => {
    points = 0;
    for (const op of ops) points += op.p.length / 2;
  };

  function live(text) {
    liveEl.textContent = text;
  }

  function say(text, box = mainSay) {
    const line = $('[data-sn-line]', box);
    line.textContent = text;
    const bubble = $('.adv-snaiges__bubble', box);
    bubble.classList.remove('is-new');
    void bubble.offsetWidth;
    bubble.classList.add('is-new');
    live(text);
  }

  // -------------------------------------------------------------------------
  // Size
  // -------------------------------------------------------------------------

  function layout() {
    if (dead) return;
    const rw = root.clientWidth;
    const rh = root.clientHeight;
    if (!rw || !rh) return;
    const wide = rw > rh * 1.04 && rw >= 560;
    const tight = wide ? rh < 560 : rh < 700;
    el.dataset.shape = wide ? 'wide' : 'tall';
    el.dataset.tight = tight ? '1' : '0';
    let inner;
    if (wide) {
      const panel = Math.round(clamp(rw * 0.33, 352, 384));
      el.style.setProperty('--sn-panel', `${panel}px`);
      inner = panel - (tight ? 20 : 28);
    } else {
      inner = Math.min(rw - 32, 560);
    }
    el.dataset.roomy = !wide && inner >= 480 ? '1' : '0';
    const btn = Math.floor(clamp(Math.min((inner - 4 * 8) / 5, wide ? 66 : rh * 0.088), 48, 76));
    const thumb = Math.floor(clamp((inner - 5 * 6) / 6, 48, wide ? 54 : 60));
    el.style.setProperty('--sn-btn', `${btn}px`);
    el.style.setProperty('--sn-thumb', `${thumb}px`);

    const r = desk.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(r.width * dpr));
    const h = Math.max(1, Math.round(r.height * dpr));
    const key = `${w}x${h}:${el.dataset.shape}${el.dataset.tight}`;
    if (key !== sizeKey) {
      sizeKey = key;
      W = w;
      H = h;
      for (const c of [cv, flakeCv, foldCv, workCv, scrapCv]) {
        c.width = W;
        c.height = H;
      }
      shadeCv.width = Math.ceil(W / 4);
      shadeCv.height = Math.ceil(H / 4);
      views();
    }
    if (!night.hidden) nightLayout();
  }

  function views() {
    const m = Math.min(W, H) * 0.05 + 8 * dpr;
    fR = Math.max(10, (Math.min(W, H) / 2 - m) / 1.08);
    // on a low wide box the elf talks from the left corner of the table: the paper moves right
    const side = el.dataset.shape === 'wide' && el.dataset.tight === '1' ? W * 0.36 : 0;
    fc = [clamp(side + fR * 0.92, W / 2, Math.max(W / 2, W - fR * 1.08 - m)), H / 2];
    const r = rotM(FOLD_ROT);
    const pts = [[0, 0], [U, 0], RIM].map(([x, y]) => apply(r, x, y));
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const bw = Math.max(...xs) - Math.min(...xs);
    const bh = Math.max(...ys) - Math.min(...ys);
    const fm = m + 6 * dpr;
    dk = Math.max(0.01, Math.min((W - side - 2 * fm) / bw, (H - 2 * fm) / bh));
    const mid = clamp(side + (bw * dk) / 2 + fm, W / 2, Math.max(W / 2, W - (bw * dk) / 2 - fm));
    tip = [
      mid - ((Math.max(...xs) + Math.min(...xs)) / 2) * dk,
      H / 2 - ((Math.max(...ys) + Math.min(...ys)) / 2) * dk,
    ];
    const need = Math.max(fR, level === 2 ? dk * U : 0);
    const M = clamp(Math.round(need / 16) * 16, 320, 1400);
    if (!paper || Math.abs(paper.M - M) > 48) {
      paper = makePaper(M);
      paper.rebuild(ops);
    }
    paperDirty = true;
    foldDirty = true;
    wake();
  }

  // device pixels <-> wedge units
  function toFlake(x, y) {
    const [a, b] = apply(rotM(-FLAKE_ROT), x - fc[0], y - fc[1]);
    return [(a * U) / fR, (b * U) / fR];
  }
  function fromFlake(x, y) {
    const [a, b] = apply(rotM(FLAKE_ROT), x, y);
    return [fc[0] + (a * fR) / U, fc[1] + (b * fR) / U];
  }
  function toFold(x, y) {
    const [a, b] = apply(rotM(-FOLD_ROT), x - tip[0], y - tip[1]);
    return [a / dk, b / dk];
  }
  function fromFold(x, y) {
    const [a, b] = apply(rotM(FOLD_ROT), x, y);
    return [tip[0] + a * dk, tip[1] + b * dk];
  }
  const mapIn = (x, y) => (folded() ? toFold(x, y) : fold(...toFlake(x, y)));
  const inRange = (u) => u[0] >= -195 && u[0] <= 1090 && u[1] >= -195 && u[1] <= 1090 && (folded() || Math.hypot(u[0], u[1]) < 1090);
  const unit = () => (folded() ? dk : fR / U);

  // -------------------------------------------------------------------------
  // Cutting
  // -------------------------------------------------------------------------

  function devPos(e) {
    const r = cv.getBoundingClientRect();
    return [((e.clientX - r.left) * W) / (r.width || 1), ((e.clientY - r.top) * H) / (r.height || 1)];
  }

  function touched() {
    paperDirty = true;
    foldDirty = true;
    wake();
  }

  function capped() {
    if (points < MAX_POINTS) return false;
    say(pick(LINES.cap));
    return true;
  }

  function afterCut() {
    cuts += 1;
    if (cuts === 1) say(pick(folded() ? LINES.first2 : LINES.first1));
    sync();
  }

  function onDown(e) {
    if (drag || blocked()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const pos = devPos(e);
    hover = e.pointerType === 'mouse' ? pos : null;
    if (capped()) return;
    const t = TOOLS[tool];
    if (t.kind !== 's') {
      punch(pos, t);
      return;
    }
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (error) {
      // the pointer is gone already
    }
    drag = { id: e.pointerId, last: pos, op: null, travel: 0, start: ops.length };
    steps.push(ops.length);
    strokeTo(pos, true);
    wake();
  }

  function strokeTo(pos, first) {
    const t = TOOLS[tool];
    const from = first ? pos : drag.last;
    const per = unit() * 4;
    const dist = Math.hypot(pos[0] - from[0], pos[1] - from[1]);
    const n = Math.max(1, Math.ceil(dist / per));
    for (let i = first ? n : 1; i <= n; i += 1) {
      const u0 = mapIn(lerp(from[0], pos[0], i / n), lerp(from[1], pos[1], i / n));
      if (!inRange(u0)) {
        drag.op = null;
        continue;
      }
      const u = [Math.round(u0[0]), Math.round(u0[1])];
      if (!drag.op) {
        if (points >= MAX_POINTS) {
          drag.capped = true;
          break;
        }
        drag.op = { k: 's', b: folded(), z: t.z, p: [u[0], u[1]] };
        ops.push(drag.op);
        points += 1;
        paper.cut(drag.op, 0);
        touched();
        continue;
      }
      const p = drag.op.p;
      const L = p.length;
      if (Math.hypot(u[0] - p[L - 2], u[1] - p[L - 1]) >= STEP) {
        if (points >= MAX_POINTS) {
          drag.capped = true;
          break;
        }
        p.push(u[0], u[1]);
        points += 1;
        paper.cut(drag.op, p.length / 2 - 1);
        touched();
      }
    }
    if (!first && !calm) {
      drag.travel += dist;
      if (drag.travel > 15 * dpr && overPaper(pos)) {
        drag.travel = 0;
        bit(pos[0], pos[1]);
      }
    }
    drag.last = pos;
  }

  function onMove(e) {
    if (dead) return;
    if (!drag) {
      if (e.pointerType === 'mouse') {
        hover = devPos(e);
        wake();
      }
      return;
    }
    if (e.pointerId !== drag.id) return;
    const list = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
    for (const one of list.length ? list : [e]) strokeTo(devPos(one), false);
    if (e.pointerType === 'mouse') hover = devPos(e);
    wake();
  }

  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.op) {
      const u0 = mapIn(drag.last[0], drag.last[1]);
      const p = drag.op.p;
      if (inRange(u0) && points < MAX_POINTS && Math.hypot(u0[0] - p[p.length - 2], u0[1] - p[p.length - 1]) >= 2) {
        p.push(Math.round(u0[0]), Math.round(u0[1]));
        points += 1;
        paper.cut(drag.op, p.length / 2 - 1);
        touched();
      }
    }
    const wasCapped = drag.capped;
    if (ops.length === drag.start) steps.pop();
    else afterCut();
    drag = null;
    if (wasCapped) capped();
    sync();
    wake();
  }

  function overPaper(pos) {
    if (folded()) {
      const [x, y] = toFold(pos[0], pos[1]);
      return y >= 0 && -0.5 * x + (SQ3 / 2) * y <= 0 && (SQ3 / 2) * x + 0.5 * y <= U * (SQ3 / 2);
    }
    const [x, y] = toFlake(pos[0], pos[1]);
    return Math.hypot(x, y) < U * 0.95;
  }

  // the screen places of one wedge point (twelve when the sheet is open)
  function places(u) {
    if (folded()) return [fromFold(u[0], u[1])];
    return G.map((g) => fromFlake(...apply(g, u[0], u[1])));
  }

  function punch(pos, t) {
    const u0 = mapIn(pos[0], pos[1]);
    if (!inRange(u0)) return;
    const op = { k: t.kind, b: folded(), z: t.z, p: [Math.round(u0[0]), Math.round(u0[1])] };
    steps.push(ops.length);
    ops.push(op);
    points += 1;
    paper.cut(op, 0);
    touched();
    punchFx(op);
    afterCut();
  }

  function punchFx(op) {
    const k = unit();
    const spots = places(op.p);
    const centre = folded() ? tip : fc;
    for (const [x, y] of spots) {
      flashes.push({ x, y, t: 0, r: op.z * k * 0.45 });
      if (calm || particles.length > 170) continue;
      const a = Math.atan2(centre[1] - y, centre[0] - x);
      particles.push({
        kind: op.k, x, y, a, z: op.z * k,
        vx: (Math.random() - 0.5) * 120 * dpr, vy: -(60 + Math.random() * 120) * dpr,
        va: (Math.random() - 0.5) * 7, life: 0, max: 0.9 + Math.random() * 0.4,
      });
    }
    wake();
  }

  function bit(x, y) {
    if (particles.length > 170) return;
    const s = (4 + Math.random() * 5) * dpr;
    particles.push({
      kind: 'bit', x, y, a: Math.random() * TAU, z: s,
      vx: (Math.random() - 0.5) * 140 * dpr, vy: -(40 + Math.random() * 90) * dpr,
      va: (Math.random() - 0.5) * 10, life: 0, max: 0.7 + Math.random() * 0.4,
    });
  }

  function sparkle(cx, cy, R, n) {
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * TAU;
      const r = R * (0.25 + Math.random() * 0.95);
      sparks.push({
        x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r,
        s: (5 + Math.random() * 7) * dpr, life: -Math.random() * 0.5, max: 0.8 + Math.random() * 0.6,
      });
    }
    wake();
  }

  // -------------------------------------------------------------------------
  // Drawing the table
  // -------------------------------------------------------------------------

  const STACK = [[4.5, 4.5, '#5675B8'], [3, 3, '#86A1D5'], [1.5, 1.5, '#BACBEA']];
  const EDGE = [[0, 1.6, '#9AB0DA']];

  // the paper with a soft shadow (from a quarter-size copy) and its edge
  function blit(c, src, layers, f = 1) {
    const s = shadeCv.getContext('2d');
    const sw = shadeCv.width;
    const sh = shadeCv.height;
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.clearRect(0, 0, sw, sh);
    s.shadowColor = 'rgba(3, 9, 30, 0.62)';
    s.shadowBlur = 4 * dpr;
    s.shadowOffsetX = sw + 60;
    s.shadowOffsetY = 2.6 * dpr;
    s.drawImage(src, -(sw + 60), 0, sw, sh);
    s.shadowColor = 'transparent';
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(shadeCv, 0, 0, W, H);
    if (f > 0) {
      for (const [dx, dy, color] of layers) {
        c.shadowColor = color;
        c.shadowBlur = 0;
        c.shadowOffsetX = dx * dpr * f;
        c.shadowOffsetY = dy * dpr * f;
        c.drawImage(src, 0, 0);
      }
    }
    c.shadowColor = 'transparent';
    c.shadowOffsetX = 0;
    c.shadowOffsetY = 0;
    c.drawImage(src, 0, 0);
  }

  function composeFold() {
    const f = foldCv.getContext('2d');
    f.setTransform(1, 0, 0, 1, 0, 0);
    f.clearRect(0, 0, W, H);
    drawWedge(f, paper, paper.core, rotM(FOLD_ROT), dk, tip[0], tip[1]);
    f.setTransform(1, 0, 0, 1, 0, 0);
    f.save();
    f.globalCompositeOperation = 'source-atop';
    const R = dk * U;
    const g = f.createRadialGradient(tip[0], tip[1], R * 0.05, tip[0], tip[1], R);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.6, '#F5F9FE');
    g.addColorStop(1, '#DAE5F6');
    f.fillStyle = g;
    f.fillRect(0, 0, W, H);
    f.lineCap = 'round';
    for (const [a, L] of [[FOLD_ROT, R], [FOLD_ROT + Math.PI / 6, (R * SQ3) / 2]]) {
      const x2 = tip[0] + Math.cos(a) * L;
      const y2 = tip[1] + Math.sin(a) * L;
      for (const [lw, color] of [[16, 'rgba(124, 154, 214, 0.13)'], [3, 'rgba(110, 140, 200, 0.24)']]) {
        f.lineWidth = lw * dpr;
        f.strokeStyle = color;
        f.beginPath();
        f.moveTo(tip[0], tip[1]);
        f.lineTo(x2, y2);
        f.stroke();
      }
    }
    f.fillStyle = noise(f);
    f.fillRect(0, 0, W, H);
    f.restore();
  }

  function composeFlakeCv() {
    paper.makeDisp();
    const f = flakeCv.getContext('2d');
    f.setTransform(1, 0, 0, 1, 0, 0);
    f.clearRect(0, 0, W, H);
    composeFlake(f, paper, paper.disp, fc[0], fc[1], fR, FLAKE_ROT);
    shadeFlake(f, fc[0], fc[1], fR, FLAKE_ROT, dpr);
  }

  function diamond(c, x, y, s) {
    c.beginPath();
    c.moveTo(x, y - s);
    c.lineTo(x + s, y);
    c.lineTo(x, y + s);
    c.lineTo(x - s, y);
    c.closePath();
  }

  function drawRing(c, glow) {
    const R = fR * 1.075;
    c.save();
    c.strokeStyle = 'rgba(199, 213, 240, 0.15)';
    c.lineWidth = dpr;
    c.setLineDash([2 * dpr, 8 * dpr]);
    c.beginPath();
    c.arc(fc[0], fc[1], R, 0, TAU);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = `rgba(237, 190, 78, ${0.32 + glow * 0.6})`;
    for (let i = 0; i < 12; i += 1) {
      const a = FLAKE_ROT + (i * Math.PI) / 6;
      diamond(c, fc[0] + Math.cos(a) * R, fc[1] + Math.sin(a) * R, (i % 2 ? 2.6 : 3.6) * dpr);
      c.fill();
    }
    c.restore();
  }

  // the eleven other places of the cut, while the finger is down
  function drawDots(c, pos) {
    const u = toFlake(pos[0], pos[1]);
    if (Math.hypot(u[0], u[1]) > U * 1.1) return;
    const spots = places(fold(u[0], u[1]));
    let skip = 0;
    let best = Infinity;
    spots.forEach((s, i) => {
      const d = Math.hypot(s[0] - pos[0], s[1] - pos[1]);
      if (d < best) {
        best = d;
        skip = i;
      }
    });
    c.save();
    c.shadowColor = 'rgba(249, 226, 154, 0.95)';
    c.shadowBlur = 9 * dpr;
    c.fillStyle = '#F9E29A';
    spots.forEach((s, i) => {
      if (i === skip) return;
      c.beginPath();
      c.arc(s[0], s[1], 4.4 * dpr, 0, TAU);
      c.fill();
    });
    c.restore();
  }

  // where the tool would cut (with a mouse): a punch shows all twelve places on the open sheet
  function drawPreview(c, pos) {
    const t = TOOLS[tool];
    const outline = (alpha) => {
      c.setLineDash([]);
      c.lineWidth = 3.2 * dpr;
      c.strokeStyle = `rgba(249, 226, 154, ${0.55 * alpha})`;
      c.stroke();
      c.setLineDash([4 * dpr, 3 * dpr]);
      c.lineWidth = 1.5 * dpr;
      c.strokeStyle = `rgba(14, 30, 71, ${0.85 * alpha})`;
      c.stroke();
    };
    c.save();
    if (t.kind === 's') {
      c.beginPath();
      c.arc(pos[0], pos[1], (t.z / 2) * unit(), 0, TAU);
      outline(1);
    } else {
      const to = folded() ? fromFold : fromFlake;
      const u = folded() ? toFold(pos[0], pos[1]) : toFlake(pos[0], pos[1]);
      const spots = folded() || Math.hypot(u[0], u[1]) > U * 1.05 ? [u] : G.map((g) => apply(g, ...fold(u[0], u[1])));
      let near = 0;
      if (spots.length > 1) {
        let best = Infinity;
        spots.forEach((s, i) => {
          const p = to(s[0], s[1]);
          const d = Math.hypot(p[0] - pos[0], p[1] - pos[1]);
          if (d < best) {
            best = d;
            near = i;
          }
        });
      }
      spots.forEach((s, i) => {
        const pts = punchPoints(t.kind, t.z, s[0], s[1]).map((p) => to(p[0], p[1]));
        c.beginPath();
        c.moveTo(pts[0][0], pts[0][1]);
        for (const p of pts.slice(1)) c.lineTo(p[0], p[1]);
        c.closePath();
        outline(i === near ? 1 : 0.45);
      });
    }
    c.restore();
  }

  function star(c, x, y, s) {
    c.beginPath();
    c.moveTo(x, y - s);
    c.quadraticCurveTo(x, y, x + s, y);
    c.quadraticCurveTo(x, y, x, y + s);
    c.quadraticCurveTo(x, y, x - s, y);
    c.quadraticCurveTo(x, y, x, y - s);
    c.fill();
  }

  function drawFx(c, dt) {
    flashes = flashes.filter((f) => (f.t += dt) < 0.45);
    c.save();
    c.lineWidth = 2 * dpr;
    for (const f of flashes) {
      c.globalAlpha = 1 - f.t / 0.45;
      c.strokeStyle = '#F9E29A';
      c.beginPath();
      c.arc(f.x, f.y, f.r * (calm ? 1 : 1 + f.t * 1.8), 0, TAU);
      c.stroke();
    }
    c.restore();

    const g = 900 * dpr;
    particles = particles.filter((p) => (p.life += dt) < p.max);
    for (const p of particles) {
      p.vy += g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.a += p.va * dt;
      c.save();
      c.globalAlpha = 1 - Math.pow(p.life / p.max, 2);
      c.translate(p.x, p.y);
      c.rotate(p.a + Math.PI);
      c.fillStyle = '#F4F8FE';
      c.strokeStyle = 'rgba(124, 154, 214, 0.85)';
      c.lineWidth = dpr;
      c.beginPath();
      if (p.kind === 'bit') {
        c.moveTo(-p.z / 2, -p.z / 3);
        c.lineTo(p.z / 2, -p.z / 2);
        c.lineTo(p.z / 3, p.z / 2);
        c.lineTo(-p.z / 2, p.z / 3);
        c.closePath();
      } else {
        punchPath(c, p.kind, p.z, 0, 0);
      }
      c.fill();
      c.stroke();
      c.restore();
    }

    sparks = sparks.filter((s) => (s.life += dt) < s.max);
    c.save();
    c.fillStyle = '#F9E29A';
    c.shadowColor = 'rgba(249, 226, 154, 0.9)';
    c.shadowBlur = 8 * dpr;
    for (const s of sparks) {
      if (s.life <= 0) continue;
      const k = Math.sin((Math.PI * s.life) / s.max);
      c.globalAlpha = k;
      star(c, s.x, s.y, s.s * (calm ? 1 : k));
    }
    c.restore();
  }

  function draw(now, dt) {
    const c = mc;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, H);
    if (!paper) return;
    if (anim && anim.kind === 'unfold') {
      drawUnfold(c, now);
    } else if (folded()) {
      if (foldDirty) {
        composeFold();
        foldDirty = false;
      }
      blit(c, foldCv, STACK);
    } else {
      drawRing(c, drag ? 1 : 0);
      if (paperDirty) {
        composeFlakeCv();
        paperDirty = false;
      }
      blit(c, flakeCv, EDGE);
      if (anim && anim.kind === 'scraps') drawScraps(c, now);
    }
    if (drag && !folded()) drawDots(c, drag.last);
    if (hover && !blocked()) drawPreview(c, hover);
    drawFx(c, dt);
  }

  function frame(now) {
    raf = 0;
    if (dead) return;
    const dt = clamp((now - lastT) / 1000, 0, 0.05);
    lastT = now;
    draw(now, dt);
    if (!dead && (anim || particles.length || flashes.length || sparks.length)) raf = window.requestAnimationFrame(frame);
  }

  function wake() {
    if (raf || dead) return;
    lastT = performance.now();
    raf = window.requestAnimationFrame(frame);
  }

  // -------------------------------------------------------------------------
  // Unfolding the folded sheet (level 2)
  // -------------------------------------------------------------------------

  function unfold() {
    paper.makeDisp();
    if (foldDirty) {
      composeFold();
      foldDirty = false;
    }
    anim = { kind: 'unfold', t0: performance.now(), dur: calm ? 650 : 1300, tint: tinted(paper.disp) };
    hover = null;
    sync();
    wake();
  }

  function drawUnfold(c, now) {
    const t = clamp((now - anim.t0) / anim.dur, 0, 1);
    if (calm) {
      if (paperDirty) {
        composeFlakeCv();
        paperDirty = false;
      }
      c.globalAlpha = 1 - t;
      blit(c, foldCv, STACK);
      c.globalAlpha = t;
      drawRing(c, 0);
      blit(c, flakeCv, EDGE);
      c.globalAlpha = 1;
    } else {
      // the folded sheet first settles in the middle, then its twelve layers fan out
      const g = easeInOut(clamp(t / 0.5, 0, 1));
      const k = lerp(dk, fR / U, g);
      const cx = lerp(tip[0], fc[0], g);
      const cy = lerp(tip[1], fc[1], g);
      const rot = lerp(FOLD_ROT, FLAKE_ROT, g);
      const R0 = rotM(rot);
      const w = workCv.getContext('2d');
      w.setTransform(1, 0, 0, 1, 0, 0);
      w.clearRect(0, 0, W, H);
      for (let j = 11; j >= 0; j -= 1) {
        const e = easeOut(clamp((t - 0.24 - j * 0.03) / 0.43, 0, 1));
        let L;
        let sy = 1;
        if (j % 2 === 0) {
          L = rotM(lerp(0, (j * Math.PI) / 6, e));
        } else {
          sy = lerp(1, -1, e);
          L = mul(rotM(lerp(0, ((j + 1) * Math.PI) / 6, e)), [1, 0, 0, sy]);
        }
        if (Math.abs(sy) < 0.02) continue;
        const m = mul(R0, L);
        drawWedge(w, paper, paper.disp, m, k, cx, cy);
        if (sy < 0.98) {
          w.globalAlpha = (1 - Math.abs(sy)) * 0.55;
          drawWedge(w, paper, anim.tint, m, k, cx, cy);
          w.globalAlpha = 1;
        }
      }
      w.setTransform(1, 0, 0, 1, 0, 0);
      shadeFlake(w, cx, cy, k * U, rot, dpr);
      c.globalAlpha = g;
      drawRing(c, 0);
      c.globalAlpha = 1;
      if (t < 0.25) blit(c, workCv, STACK, 1 - t / 0.25);
      else blit(c, workCv, EDGE, (t - 0.25) / 0.75);
    }
    if (t >= 1) {
      anim = null;
      unfolded = true;
      paperDirty = true;
      sparkle(fc[0], fc[1], fR, calm ? 10 : 18);
      say(pick(ops.length ? LINES.unfold : LINES.unfoldBare));
      sync();
    }
  }

  // -------------------------------------------------------------------------
  // The elf cuts: notches along both folds and the rim, the way pretty paper
  // snowflakes are really cut; a plan that would break the paper apart is
  // tried again
  // -------------------------------------------------------------------------

  function design(b) {
    const r = Math.random;
    const plan = [];
    const add = (k, z, x, y) => plan.push({ k, b, z: Math.round(z), p: [Math.round(x), Math.round(y)] });
    const on30 = (d) => [(d * SQ3) / 2, d / 2];
    // between the arms
    if (r() < 0.78) add('t', 560 + r() * 320, RIM[0], RIM[1]);
    else add('c', 300 + r() * 160, ...on30(790 + r() * 76));
    // side branches: notches in the rim
    if (r() < 0.75) {
      const t = 0.3 + r() * 0.3;
      add(r() < 0.7 ? 't' : 'c', 110 + r() * 90, lerp(U, RIM[0], t), lerp(0, RIM[1], t));
    }
    // a forked tip
    if (r() < 0.45) add('t', 110 + r() * 80, U, 0);
    // between the arms, nearer the middle
    if (r() < 0.75) add(pick(['t', 'd', 'c']), 90 + r() * 80, ...on30(230 + r() * 200));
    // holes along each arm
    const n = 1 + Math.floor(r() * 3);
    let d = 300 + r() * 140;
    for (let i = 0; i < n && d < 900; i += 1) {
      const z = 80 + r() * 90;
      add(pick(['d', 'c', 't', 'd']), z, d, 0);
      d += z * 0.9 + 60 + r() * 120;
    }
    // the middle
    const mid = r();
    if (mid < 0.35) add('c', 120 + r() * 120, 0, 0);
    else if (mid < 0.65) add('d', 150 + r() * 120, 0, 0);
    else if (mid < 0.85) add('t', 100 + r() * 60, 110 + r() * 60, 0);
    return plan;
  }

  function elfPlan() {
    if (!check) {
      check = makePaper(180);
      fullArea = check.analyse().total || 1;
    }
    const b = folded();
    let best = null;
    let bestScore = -Infinity;
    for (let i = 0; i < 12; i += 1) {
      const plan = design(b);
      check.rebuild(ops.concat(plan));
      const a = check.analyse();
      const share = a.total / fullArea;
      const whole = a.total ? a.main / a.total : 0;
      if (whole >= 0.985 && share >= 0.3 && share <= 0.82) return plan;
      const score = whole * 2 - Math.abs(share - 0.55);
      if (score > bestScore) {
        best = plan;
        bestScore = score;
      }
    }
    return best;
  }

  function elfCut() {
    if (points >= MAX_POINTS - 30) {
      say(pick(LINES.cap));
      return;
    }
    const plan = elfPlan();
    elfBusy = true;
    hover = null;
    steps.push(ops.length);
    sync();
    say(pick(LINES.elfGo));
    let i = 0;
    const next = () => {
      if (i >= plan.length) {
        elfBusy = false;
        cuts += 1;
        sync();
        say(pick(folded() ? LINES.elfDone2 : LINES.elfDone));
        return;
      }
      const op = plan[i];
      i += 1;
      ops.push(op);
      points += 1;
      paper.cut(op, 0);
      touched();
      punchFx(op);
      later(next, 170);
    };
    later(next, 260);
  }

  // -------------------------------------------------------------------------
  // Buttons
  // -------------------------------------------------------------------------

  const off = (b) => b.getAttribute('aria-disabled') === 'true';
  const setOff = (b, v) => b.setAttribute('aria-disabled', String(Boolean(v)));
  let goIcon = '';

  function sync() {
    const busy = blocked();
    toolBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === tool)));
    setOff(undoBtn, !steps.length || busy);
    setOff(freshBtn, busy);
    setOff(elfBtn, busy || points >= MAX_POINTS - 30);
    setOff(goBtn, busy);
    const f = folded();
    $('[data-sn-go-label]').textContent = f ? 'Išlankstyti!' : 'Kabinti ant lango';
    const icon = f ? 'fan' : 'flake';
    if (icon !== goIcon) {
      goIcon = icon;
      $('[data-sn-go-ico]').innerHTML = ICONS[icon];
    }
    el.dataset.mode = f ? 'folded' : 'open';
    cv.setAttribute('aria-label', f
      ? 'Sulankstytas popieriaus lapas. Kirpk pirštu arba pele, o paskui spausk „Išlankstyti!“.'
      : 'Popierinė snaigė ant stalo. Kirpk pirštu arba pele: kiekvienas kirpimas pasikartoja dvylika kartų.');
  }

  function nudge(b) {
    b.classList.remove('is-nudge');
    void b.offsetWidth;
    b.classList.add('is-nudge');
    later(() => b.classList.remove('is-nudge'), 1000);
  }

  function undo() {
    if (!steps.length || blocked()) return;
    ops.length = steps.pop();
    recount();
    paper.rebuild(ops);
    touched();
    sync();
    live('Atšaukta.');
  }

  function fresh(asked) {
    if (!asked && ops.length) {
      askLayer.hidden = false;
      main.inert = true;
      askFrom = document.activeElement;
      $('[data-sn-ask-yes]').focus({ preventScroll: true });
      sync();
      return;
    }
    ops = [];
    steps = [];
    points = 0;
    cuts = 0;
    unfolded = false;
    particles = [];
    flashes = [];
    sparks = [];
    paper.rebuild(ops);
    touched();
    sync();
    say(pick(LINES.fresh));
  }

  function closeAsk(yes) {
    askLayer.hidden = true;
    main.inert = false;
    if (yes) fresh(true);
    else sync();
    const back = askFrom && root.contains(askFrom) ? askFrom : freshBtn;
    back.focus({ preventScroll: true });
  }

  function persist() {
    try {
      if (ctx && typeof ctx.save === 'function') ctx.save({ v: 1, k: kept.map((f) => f.map(encodeOp)) });
    } catch (error) {
      // the calendar keeps going without it
    }
  }

  const thumbs = new WeakMap();
  function renderKept(fresh) {
    keptRow.textContent = '';
    $('[data-sn-count]').textContent = `${kept.length} iš ${KEEP}`;
    for (let i = 0; i < KEEP; i += 1) {
      if (i >= kept.length) {
        const slot = document.createElement('span');
        slot.className = 'adv-snaiges__slot';
        slot.setAttribute('aria-hidden', 'true');
        keptRow.append(slot);
        continue;
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `adv-snaiges__thumb${fresh && i === kept.length - 1 ? ' is-new' : ''}`;
      b.setAttribute('aria-label', `Mano snaigė ${i + 1}: pažiūrėti`);
      let pic = thumbs.get(kept[i]);
      if (!pic) {
        pic = newCanvas(120, 120);
        const sp = flakeSprite(kept[i], 45);
        pic.getContext('2d').drawImage(sp.c, 60 - sp.c.width / 2, 60 - sp.c.height / 2);
        thumbs.set(kept[i], pic);
      }
      const c = newCanvas(120, 120);
      c.setAttribute('aria-hidden', 'true');
      c.getContext('2d').drawImage(pic, 0, 0);
      b.append(c);
      b.addEventListener('click', () => {
        if (!blocked()) openNight('view', i, b);
      });
      keptRow.append(b);
    }
  }

  // -------------------------------------------------------------------------
  // Hanging it on the window
  // -------------------------------------------------------------------------

  let scrapDisp = null;

  function hang() {
    if (!ops.length) {
      say(pick(LINES.bare));
      nudge(elfBtn);
      return;
    }
    hover = null;
    const scrap = paper.filter();
    paperDirty = true;
    kept.push(ops.map((op) => ({ ...op, p: op.p.slice() })));
    let gone = false;
    while (kept.length > KEEP) {
      kept.shift();
      gone = true;
    }
    persist();
    try {
      if (ctx && typeof ctx.done === 'function') ctx.done();
    } catch (error) {
      // nothing to do
    }
    renderKept(true);
    if (scrap) {
      if (!scrapDisp || scrapDisp.width !== paper.w || scrapDisp.height !== paper.h) scrapDisp = newCanvas(paper.w, paper.h);
      paper.makeDisp(scrap, scrapDisp);
      const s = scrapCv.getContext('2d');
      s.setTransform(1, 0, 0, 1, 0, 0);
      s.clearRect(0, 0, W, H);
      composeFlake(s, paper, scrapDisp, fc[0], fc[1], fR, FLAKE_ROT);
      shadeFlake(s, fc[0], fc[1], fR, FLAKE_ROT, dpr);
      anim = { kind: 'scraps', t0: performance.now(), dur: calm ? 450 : 850, gone };
      sync();
      wake();
    } else {
      openNight('hang', gone);
    }
  }

  function drawScraps(c, now) {
    const t = clamp((now - anim.t0) / anim.dur, 0, 1);
    if (calm) {
      c.globalAlpha = 1 - t;
      c.drawImage(scrapCv, 0, 0);
      c.globalAlpha = 1;
    } else {
      // six pieces, one around each arm: they pop outwards, tumble and fall
      for (let k = 0; k < 6; k += 1) {
        const a = FLAKE_ROT + (k * Math.PI) / 3;
        const ux = Math.cos(a);
        const uy = Math.sin(a);
        const side = k % 2 ? 1 : -1;
        const px = fc[0] + ux * fR * 0.75;
        const py = fc[1] + uy * fR * 0.75;
        c.save();
        c.globalAlpha = 1 - t * t;
        c.translate(
          ux * fR * 0.3 * t + side * fR * 0.08 * t,
          uy * fR * 0.18 * t + t * t * H * 0.6 - Math.sin(Math.PI * t) * fR * 0.12,
        );
        c.translate(px, py);
        c.rotate(side * t * 1.5);
        c.translate(-px, -py);
        c.beginPath();
        c.moveTo(fc[0], fc[1]);
        c.arc(fc[0], fc[1], fR * 2, a - Math.PI / 6, a + Math.PI / 6);
        c.closePath();
        c.clip();
        c.drawImage(scrapCv, 0, 0);
        c.restore();
      }
    }
    if (t >= 1) {
      const { gone } = anim;
      anim = null;
      openNight('hang', gone);
    }
  }

  // -------------------------------------------------------------------------
  // The night window
  // -------------------------------------------------------------------------

  const againBtn = $('[data-sn-again]');
  const closeBtn = $('[data-sn-close]');
  const backBtn = $('[data-sn-back]');
  const removeBtn = $('[data-sn-remove]');
  let ns = null; // the window's state while it is open
  let nraf = 0;

  // small slots beside the big snowflake (fractions of the glass)
  const SLOTS = [[0.11, 0.6], [0.89, 0.66], [0.25, 0.15], [0.75, 0.17]];

  function seeded(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rounded(c, x, y, w, h, r) {
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function paperSprite(P, R) {
    P.makeDisp();
    const size = Math.ceil(R * 2.08) + 4;
    const c = newCanvas(size, size);
    const x = c.getContext('2d');
    composeFlake(x, P, P.disp, size / 2, size / 2, R, FLAKE_ROT);
    shadeFlake(x, size / 2, size / 2, R, FLAKE_ROT, dpr);
    return { c, R };
  }

  function paintBack(w, h, g) {
    const c = newCanvas(w, h);
    const x = c.getContext('2d');
    const rnd = seeded(2412);
    x.save();
    x.beginPath();
    x.rect(g.x, g.y, g.w, g.h);
    x.clip();
    const sky = x.createLinearGradient(0, g.y, 0, g.y + g.h);
    sky.addColorStop(0, '#060F2B');
    sky.addColorStop(0.45, '#12295C');
    sky.addColorStop(0.74, '#2E5096');
    sky.addColorStop(0.9, '#6688C9');
    x.fillStyle = sky;
    x.fillRect(g.x, g.y, g.w, g.h);
    const dusk = x.createRadialGradient(g.x + g.w * 0.4, g.y + g.h * 0.95, 0, g.x + g.w * 0.4, g.y + g.h * 0.95, g.w * 0.8);
    dusk.addColorStop(0, 'rgba(249, 226, 154, 0.22)');
    dusk.addColorStop(1, 'rgba(249, 226, 154, 0)');
    x.fillStyle = dusk;
    x.fillRect(g.x, g.y, g.w, g.h);
    // stars
    for (let i = 0; i < 70; i += 1) {
      const sx = g.x + rnd() * g.w;
      const sy = g.y + Math.pow(rnd(), 1.4) * g.h * 0.62;
      const r = (0.5 + rnd() * 1.1) * dpr;
      x.globalAlpha = 0.35 + rnd() * 0.6;
      x.fillStyle = rnd() < 0.2 ? '#F9E29A' : '#F4F7FC';
      x.beginPath();
      x.arc(sx, sy, r, 0, TAU);
      x.fill();
    }
    x.globalAlpha = 1;
    // a thin moon
    const mr = Math.min(g.w, g.h) * 0.065;
    const mx = g.x + g.w * 0.8;
    const my = g.y + g.h * 0.15;
    const halo = x.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 4.2);
    halo.addColorStop(0, 'rgba(249, 226, 154, 0.28)');
    halo.addColorStop(1, 'rgba(249, 226, 154, 0)');
    x.fillStyle = halo;
    x.fillRect(mx - mr * 4.2, my - mr * 4.2, mr * 8.4, mr * 8.4);
    const moon = newCanvas(mr * 2.4, mr * 2.4);
    const m = moon.getContext('2d');
    m.fillStyle = '#FBEBB4';
    m.beginPath();
    m.arc(mr * 1.2, mr * 1.2, mr, 0, TAU);
    m.fill();
    m.globalCompositeOperation = 'destination-out';
    m.beginPath();
    m.arc(mr * 1.62, mr * 0.96, mr * 0.86, 0, TAU);
    m.fill();
    x.drawImage(moon, mx - mr * 1.2, my - mr * 1.2);
    // far hills, spruces and two houses with warm windows
    const far = (t) => g.y + g.h * (0.75 + 0.028 * Math.sin(t * 7.1 + 1.2) + 0.018 * Math.sin(t * 15.3));
    x.beginPath();
    x.moveTo(g.x, g.y + g.h);
    for (let i = 0; i <= 48; i += 1) x.lineTo(g.x + (g.w * i) / 48, far(i / 48));
    x.lineTo(g.x + g.w, g.y + g.h);
    x.closePath();
    const hill = x.createLinearGradient(0, g.y + g.h * 0.7, 0, g.y + g.h);
    hill.addColorStop(0, '#5677BC');
    hill.addColorStop(1, '#3A5A9E');
    x.fillStyle = hill;
    x.fill();
    x.fillStyle = '#1A3271';
    for (let i = 0; i < 11; i += 1) {
      const t = (i + rnd() * 0.6) / 11;
      if (Math.abs(t - 0.34) < 0.06 || Math.abs(t - 0.62) < 0.05) continue;
      const tx = g.x + g.w * t;
      const ty = far(t) + g.h * 0.012;
      const th = g.h * (0.05 + rnd() * 0.05);
      for (let k = 0; k < 3; k += 1) {
        const top = ty - th + (k * th) / 3.2;
        const half = th * (0.18 + k * 0.08);
        x.beginPath();
        x.moveTo(tx, top);
        x.lineTo(tx + half, top + th * 0.42);
        x.lineTo(tx - half, top + th * 0.42);
        x.closePath();
        x.fill();
      }
    }
    for (const [t, s] of [[0.34, 1], [0.62, 0.8]]) {
      const hw = g.w * 0.055 * s;
      const hx = g.x + g.w * t - hw / 2;
      const hy = far(t) - hw * 0.5;
      x.fillStyle = '#1C306A';
      x.fillRect(hx, hy, hw, hw * 0.62);
      x.fillStyle = '#E9F0FA';
      x.beginPath();
      x.moveTo(hx - hw * 0.12, hy + hw * 0.04);
      x.lineTo(hx + hw / 2, hy - hw * 0.42);
      x.lineTo(hx + hw * 1.12, hy + hw * 0.04);
      x.closePath();
      x.fill();
      const wx = hx + hw * 0.36;
      const wy = hy + hw * 0.16;
      const glow = x.createRadialGradient(wx + hw * 0.14, wy + hw * 0.12, 0, wx + hw * 0.14, wy + hw * 0.12, hw * 0.9);
      glow.addColorStop(0, 'rgba(249, 226, 154, 0.5)');
      glow.addColorStop(1, 'rgba(249, 226, 154, 0)');
      x.fillStyle = glow;
      x.fillRect(wx - hw, wy - hw, hw * 2.4, hw * 2.4);
      x.fillStyle = '#F9E29A';
      x.fillRect(wx, wy, hw * 0.28, hw * 0.24);
    }
    // the near snow, lit by the moon, with blue shadows
    const near = (t) => g.y + g.h * (0.87 + 0.022 * Math.sin(t * 5.3 + 0.4) + 0.012 * Math.sin(t * 13));
    x.beginPath();
    x.moveTo(g.x, g.y + g.h);
    for (let i = 0; i <= 48; i += 1) x.lineTo(g.x + (g.w * i) / 48, near(i / 48));
    x.lineTo(g.x + g.w, g.y + g.h);
    x.closePath();
    const snow = x.createLinearGradient(0, g.y + g.h * 0.85, 0, g.y + g.h);
    snow.addColorStop(0, '#DCE7F7');
    snow.addColorStop(1, '#A9BFE6');
    x.fillStyle = snow;
    x.fill();
    x.restore();
    return c;
  }

  function paintFront(w, h, o, g, ft) {
    const c = newCanvas(w, h);
    const x = c.getContext('2d');
    // frost in the corners of the glass and a faint reflection
    x.save();
    x.beginPath();
    x.rect(g.x, g.y, g.w, g.h);
    x.clip();
    const q = Math.min(g.w, g.h);
    for (const [fx, fy, r, a] of [[0, 1, 0.34, 0.34], [1, 1, 0.3, 0.3], [0, 0, 0.18, 0.2], [1, 0, 0.16, 0.18]]) {
      const px = g.x + fx * g.w;
      const py = g.y + fy * g.h;
      const fr = x.createRadialGradient(px, py, 0, px, py, q * r);
      fr.addColorStop(0, `rgba(244, 247, 252, ${a})`);
      fr.addColorStop(0.6, `rgba(244, 247, 252, ${a * 0.35})`);
      fr.addColorStop(1, 'rgba(244, 247, 252, 0)');
      x.fillStyle = fr;
      x.fillRect(px - q * r, py - q * r, q * r * 2, q * r * 2);
    }
    const shine = x.createLinearGradient(g.x, g.y, g.x + g.w, g.y + g.h);
    shine.addColorStop(0.3, 'rgba(255, 255, 255, 0)');
    shine.addColorStop(0.42, 'rgba(255, 255, 255, 0.07)');
    shine.addColorStop(0.47, 'rgba(255, 255, 255, 0)');
    shine.addColorStop(0.53, 'rgba(255, 255, 255, 0.04)');
    shine.addColorStop(0.56, 'rgba(255, 255, 255, 0)');
    x.fillStyle = shine;
    x.fillRect(g.x, g.y, g.w, g.h);
    x.restore();
    // the frame and its bars
    const wood = x.createLinearGradient(o.x, o.y, o.x + o.w, o.y + o.h);
    wood.addColorStop(0, '#F7FAFE');
    wood.addColorStop(1, '#BFD0ED');
    x.fillStyle = wood;
    x.beginPath();
    rounded(x, o.x, o.y, o.w, o.h, ft * 0.5);
    x.rect(g.x, g.y, g.w, g.h);
    x.fill('evenodd');
    // a transom with three small panes above it, one big pane below for the snowflakes
    const bar = ft * 0.48;
    const by = g.y + g.h * 0.3;
    const line = Math.max(1, dpr);
    x.fillRect(g.x, by - bar / 2, g.w, bar);
    for (const f of [1 / 3, 2 / 3]) x.fillRect(g.x + g.w * f - bar / 2, g.y, bar, by - g.y);
    x.fillStyle = 'rgba(52, 88, 159, 0.35)';
    x.fillRect(g.x, by + bar / 2, g.w, line);
    for (const f of [1 / 3, 2 / 3]) x.fillRect(g.x + g.w * f + bar / 2, g.y, line, by - g.y - bar / 2);
    x.strokeStyle = 'rgba(40, 70, 140, 0.5)';
    x.lineWidth = 2 * dpr;
    x.strokeRect(g.x, g.y, g.w, g.h);
    // the sill
    const sx = o.x - ft * 0.7;
    const sw = o.w + ft * 1.4;
    const sy = o.y + o.h - ft * 0.4;
    const sh = ft * 1.05;
    const drop = x.createLinearGradient(0, sy + sh, 0, sy + sh + ft * 1.4);
    drop.addColorStop(0, 'rgba(3, 9, 30, 0.45)');
    drop.addColorStop(1, 'rgba(3, 9, 30, 0)');
    x.fillStyle = drop;
    x.fillRect(sx + ft * 0.3, sy + sh, sw - ft * 0.6, ft * 1.4);
    const sill = x.createLinearGradient(0, sy, 0, sy + sh);
    sill.addColorStop(0, '#F4F7FC');
    sill.addColorStop(1, '#AFC2E6');
    x.fillStyle = sill;
    x.beginPath();
    rounded(x, sx, sy, sw, sh, ft * 0.3);
    x.fill();
    return c;
  }

  function nightLayout(fresh) {
    const n = ns;
    if (!n) return;
    const r = sky.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width * dpr));
    const h = Math.max(1, Math.round(r.height * dpr));
    const key = `${w}x${h}`;
    if (!fresh && key === n.key) return;
    n.key = key;
    sky.width = w;
    sky.height = h;
    const m = Math.max(14 * dpr, Math.min(w, h) * 0.05);
    const aw = w - 2 * m;
    const ah = h - 2 * m - 10 * dpr;
    const ratio = clamp(aw / ah, 0.66, 1.2);
    let ow;
    let oh;
    if (aw / ah > ratio) {
      oh = ah;
      ow = oh * ratio;
    } else {
      ow = aw;
      oh = ow / ratio;
    }
    const ft = clamp(Math.min(ow, oh) * 0.045, 8 * dpr, 24 * dpr);
    const o = { x: (w - ow) / 2, y: m + (ah - oh) / 2, w: ow, h: oh };
    const g = { x: o.x + ft, y: o.y + ft, w: ow - 2 * ft, h: oh - 2 * ft };
    n.o = o;
    n.g = g;
    n.ft = ft;
    n.back = paintBack(w, h, g);
    n.front = paintFront(w, h, o, g, ft);
    const q = Math.min(g.w, g.h);
    const bigR = q * 0.29;
    const smallR = q * 0.085;
    if (fresh || !n.flakes.length || Math.abs(n.flakes[0].R - bigR) > bigR * 0.2) {
      n.flakes = [];
      const sprite = (sp) => ({ sp, tint: tinted(sp.c) });
      if (n.mode === 'hang') {
        n.flakes.push({ big: true, ...sprite(paperSprite(paper, bigR)), slot: [0.5, 0.55], R: bigR, phase: 0 });
        kept.slice(0, -1).slice(-SLOTS.length).reverse().forEach((ops2, i) => {
          n.flakes.push({ ...sprite(flakeSprite(ops2, smallR)), slot: SLOTS[i], R: smallR, phase: 1.3 + i * 1.7 });
        });
      } else if (kept[n.index]) {
        n.flakes.push({ big: true, ...sprite(flakeSprite(kept[n.index], bigR)), slot: [0.5, 0.55], R: bigR, phase: 0 });
      }
    } else {
      for (const f of n.flakes) f.R = f.big ? bigR : smallR;
    }
    if (n.from) {
      n.fromDev = { x: (n.from.x - r.left) * dpr, y: (n.from.y - r.top) * dpr, R: n.from.R * dpr };
    }
    if (!n.snow.length) {
      for (let i = 0; i < 110; i += 1) {
        n.snow.push({
          x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 2.2,
          v: 0.03 + Math.random() * 0.06, f: 0.4 + Math.random() * 0.8, p: Math.random() * TAU,
          d: 0.004 + Math.random() * 0.012, a: 0.35 + Math.random() * 0.6,
        });
      }
    }
    if (calm) drawNight(performance.now());
  }

  function drawNight(now) {
    const n = ns;
    if (!n || !n.back) return;
    const c = sky.getContext('2d');
    const g = n.g;
    const t = (now - n.t0) / 1000;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, sky.width, sky.height);
    c.drawImage(n.back, 0, 0);
    c.save();
    c.beginPath();
    c.rect(g.x, g.y, g.w, g.h);
    c.clip();
    c.fillStyle = '#F4F7FC';
    for (const s of n.snow) {
      const y = calm ? s.y : ((s.y + t * s.v) % 1.08) - 0.04;
      const x = s.x + (calm ? 0 : Math.sin(t * s.f + s.p) * s.d);
      c.globalAlpha = s.a;
      c.beginPath();
      c.arc(g.x + x * g.w, g.y + y * g.h, s.r * dpr, 0, TAU);
      c.fill();
    }
    c.restore();
    c.drawImage(n.front, 0, 0);

    for (const f of n.flakes) {
      let x = g.x + f.slot[0] * g.w;
      let y = g.y + f.slot[1] * g.h;
      let R = f.R;
      let spin = 0;
      let thread = 1;
      let amp = calm ? 0 : 1;
      if (f.big && !calm) amp = clamp((now - n.t0 - 300) / 2000, 0, 1);
      if (f.big && n.fromDev && !calm) {
        const e = easeInOut(clamp((now - n.t0 - 200) / 1300, 0, 1));
        const from = n.fromDev;
        if (e < 1 && Math.random() < 0.7) {
          n.sparks.push({ x: lerp(from.x, x, e) + (Math.random() - 0.5) * R * 0.8, y: lerp(from.y, y, e) - Math.sin(Math.PI * e) * g.h * 0.14 + (Math.random() - 0.5) * R * 0.8, s: (4 + Math.random() * 5) * dpr, life: 0, max: 0.7 });
        }
        x = lerp(from.x, x, e);
        y = lerp(from.y, y, e) - Math.sin(Math.PI * e) * g.h * 0.14;
        R = lerp(from.R, R, e);
        spin = (1 - e) * ((-2 * Math.PI) / 3);
        thread = clamp((now - n.t0 - 1500) / 350, 0, 1);
        amp = clamp((now - n.t0 - 1700) / 1800, 0, 1);
      }
      const turn = amp * 1.05 * Math.sin(t * 0.55 + f.phase);
      const sway = amp * 0.05 * Math.sin(t * 0.8 + f.phase * 1.7);
      if (thread > 0) {
        const top = g.y;
        const end = lerp(top, y - R * 0.95, thread);
        c.strokeStyle = 'rgba(244, 247, 252, 0.55)';
        c.lineWidth = Math.max(1, dpr * 0.9);
        c.beginPath();
        c.moveTo(x, top);
        c.lineTo(x, end);
        c.stroke();
        c.fillStyle = '#EDBE4E';
        diamond(c, x, top + 3 * dpr, 3.6 * dpr);
        c.fill();
      }
      const s = (R / f.sp.R) * f.sp.c.width;
      c.save();
      c.translate(x, y);
      c.rotate(spin + sway);
      c.scale(Math.cos(turn) || 0.001, 1);
      c.drawImage(f.sp.c, -s / 2, -s / 2, s, s);
      const shade = (1 - Math.abs(Math.cos(turn))) * 0.7;
      if (shade > 0.02) {
        c.globalAlpha = Math.min(0.6, shade);
        c.drawImage(f.tint, -s / 2, -s / 2, s, s);
      }
      c.restore();
    }

    if (!calm) {
      const dt = 1 / 60;
      n.sparks = n.sparks.filter((p) => (p.life += dt) < p.max);
      c.save();
      c.fillStyle = '#F9E29A';
      for (const p of n.sparks) {
        const k = Math.sin((Math.PI * p.life) / p.max);
        c.globalAlpha = k;
        star(c, p.x, p.y, p.s * k);
      }
      c.restore();
    }
  }

  function stopNight() {
    if (nraf) window.cancelAnimationFrame(nraf);
    nraf = 0;
  }

  function startNight() {
    stopNight();
    const loop = (now) => {
      nraf = 0;
      if (dead || !ns) return;
      drawNight(now);
      if (!calm) nraf = window.requestAnimationFrame(loop);
    };
    nraf = window.requestAnimationFrame(loop);
  }

  function openNight(mode, arg, opener) {
    let from = null;
    if (mode === 'hang') {
      const r = cv.getBoundingClientRect();
      from = { x: r.left + (fc[0] * r.width) / W, y: r.top + (fc[1] * r.height) / H, R: (fR * r.width) / W };
    }
    ns = { mode, index: mode === 'view' ? arg : -1, opener: opener || null, from, t0: performance.now(), flakes: [], snow: [], sparks: [], key: '' };
    night.dataset.mode = mode;
    againBtn.hidden = mode !== 'hang';
    closeBtn.hidden = mode !== 'hang';
    backBtn.hidden = mode !== 'view';
    removeBtn.hidden = mode !== 'view';
    removeBtn.textContent = 'Pašalinti';
    removeBtn.dataset.armed = '';
    night.hidden = false;
    main.inert = true;
    night.classList.remove('is-in');
    void night.offsetWidth;
    night.classList.add('is-in');
    nightLayout(true);
    if (mode === 'hang') {
      say(pick(LINES.hang), nightSay);
      if (arg) live(`${$('[data-sn-line]', nightSay).textContent} ${LINES.gone}`);
      againBtn.focus({ preventScroll: true });
    } else {
      say(pick(LINES.view), nightSay);
      backBtn.focus({ preventScroll: true });
    }
    sync();
    startNight();
  }

  function closeNight() {
    const n = ns;
    stopNight();
    ns = null;
    night.hidden = true;
    night.classList.remove('is-in');
    main.inert = false;
    sync();
    return n;
  }

  againBtn.addEventListener('click', () => {
    closeNight();
    fresh(true);
    toolBtns[tool].focus({ preventScroll: true });
  });
  closeBtn.addEventListener('click', () => {
    if (ctx && typeof ctx.close === 'function') ctx.close();
  });
  backBtn.addEventListener('click', () => {
    const n = closeNight();
    if (n && n.opener && root.contains(n.opener)) n.opener.focus({ preventScroll: true });
  });
  removeBtn.addEventListener('click', () => {
    if (!ns) return;
    if (!removeBtn.dataset.armed) {
      removeBtn.dataset.armed = '1';
      removeBtn.textContent = 'Tikrai pašalinti?';
      live('Paspausk dar kartą, ir snaigė išskris.');
      return;
    }
    const { index } = ns;
    closeNight();
    kept.splice(index, 1);
    persist();
    renderKept(false);
    say(LINES.removed);
    const first = keptRow.querySelector('button');
    (first || toolBtns[tool]).focus({ preventScroll: true });
  });

  // -------------------------------------------------------------------------
  // Wiring
  // -------------------------------------------------------------------------

  cv.addEventListener('pointerdown', onDown);
  cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerup', onUp);
  cv.addEventListener('pointercancel', onUp);
  cv.addEventListener('lostpointercapture', onUp);
  cv.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' && !drag) {
      hover = null;
      wake();
    }
  });
  toolBtns.forEach((b, i) => b.addEventListener('click', () => {
    tool = i;
    sync();
    live(TOOLS[i].label);
  }));
  undoBtn.addEventListener('click', () => {
    if (!off(undoBtn)) undo();
  });
  freshBtn.addEventListener('click', () => {
    if (!off(freshBtn)) fresh(false);
  });
  elfBtn.addEventListener('click', () => {
    if (!off(elfBtn)) elfCut();
  });
  goBtn.addEventListener('click', () => {
    if (off(goBtn) || blocked()) return;
    if (folded()) unfold();
    else hang();
  });
  $('[data-sn-ask-yes]').addEventListener('click', () => closeAsk(true));
  $('[data-sn-ask-no]').addEventListener('click', () => closeAsk(false));

  const ro = new ResizeObserver(() => layout());
  ro.observe(root);
  ro.observe(desk);
  ro.observe(sky);

  layout();
  renderKept(false);
  sync();
  say(pick(level === 2 ? LINES.start2 : LINES.start1));
  wake();

  return {
    destroy() {
      dead = true;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      stopNight();
      for (const t of timers) window.clearTimeout(t);
      timers.clear();
      ro.disconnect();
      drag = null;
      ns = null;
      root.textContent = '';
    },
  };
}
