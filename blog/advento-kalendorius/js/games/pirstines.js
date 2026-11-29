// Pirštinių poros: a memory game of knitted mittens (the doors of December 6 and 23).
// A pair is a LEFT and a RIGHT mitten of the same pattern. A found pair flies up to
// the clothesline across the top and hangs there on two wooden pegs.
// Level 2: look-alike patterns, and after every third miss the elf swaps two
// face-down cards.

const NS = 'adv-pirstines';
let uid = 0;

// ---------------------------------------------------------------------------
// The yarn
// ---------------------------------------------------------------------------

const COLORS = {
  red: { name: 'Raudona', base: '#C23A50', motif: '#F7EEDC', accent: '#EDBE4E', edge: '#7F2034' },
  blue: { name: 'Mėlyna', base: '#3C62AE', motif: '#F5F2EA', accent: '#EDBE4E', edge: '#1E3569' },
  gold: { name: 'Geltona', base: '#EBBB4B', motif: '#B3324A', accent: '#FFF6DF', edge: '#93690F' },
  green: { name: 'Žalia', base: '#2F7259', motif: '#F5ECDB', accent: '#D8475C', edge: '#123A2A' },
  cream: { name: 'Balta', base: '#F6EFE2', motif: '#B3324A', accent: '#3C62AE', edge: '#A8916A' },
};
const TRUNK = '#8A5A33';
const SPRUCE = '#2F7259';

// ---------------------------------------------------------------------------
// The mitten: one outline (a left mitten seen from the back, thumb to the right),
// mirrored for the right hand. viewBox 0 0 100 130, the cuff at the bottom.
// ---------------------------------------------------------------------------

const HAND = 'M19 97C14 80 10.5 60 11.5 41C12.5 19.5 26 5.5 43.5 5.5C61.5 5.5 72.5 18.5 73.5 37L73.5 49C76.5 44.5 81.5 41.5 86.5 41.5C93.5 41.5 97.5 47.5 95.5 54.5C93 63 85.5 74 77.5 84C75.5 88 74.5 92 74 97Z';
const CUFF = 'M16.5 93.5C32 89.6 59.5 89.6 76.5 93.5L77.6 119.5C77.9 124 75 126.5 70.5 126.5L22.5 126.5C18.2 126.5 15.4 124 15.7 119.5Z';
const CUFF_TOP = 'M16.5 93.5C32 89.6 59.5 89.6 76.5 93.5';
const SEAM = 'M73.5 49C72.6 60 73 72 76.6 85';
// where a peg grips the cuff of a hung mitten (fraction of the width, from the left)
const GRIP_LEFT = 0.535;

// The knitting grid: stitches 5 wide, 4 tall (a knit stitch is wider than tall)
const SW = 5;
const SH = 4;
const GX = 0;
const GY = 2;
const COLS = 21;
const ROWS = 25;
const CC = 8; // the column down the middle of the back of the hand
const RC = 11; // the row across the middle

const mod = (n, m) => ((n % m) + m) % m;

function hash(c, r, seed) {
  let h = Math.imul(c * 374761393 + r * 668265263 + seed * 2147483647, 1274126177);
  h ^= h >>> 13;
  h = Math.imul(h, 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// a little picture knitted in, chart rows from the top; letters are yarn codes
function sprite(rows, c0, r0) {
  const h = rows.length;
  const w = rows[0].length;
  const top = r0 - Math.floor(h / 2);
  const left = c0 - Math.floor(w / 2);
  return (c, r) => {
    const y = r - top;
    const x = c - left;
    if (y < 0 || y >= h || x < 0 || x >= w) return null;
    const ch = rows[y][x];
    return ch === '.' ? 0 : ch;
  };
}

function inBox(c, r, c0, r0, w, h, margin) {
  return Math.abs(c - c0) <= w / 2 + margin && Math.abs(r - r0) <= h / 2 + margin;
}

const FLAKE = [
  '.....X.....',
  '..X..X..X..',
  '...X.X.X...',
  '....XXX....',
  '.X...X...X.',
  'XXXXXAXXXXX',
  '.X...X...X.',
  '....XXX....',
  '...X.X.X...',
  '..X..X..X..',
  '.....X.....',
];
const TREE = [
  '.....A.....',
  '....AAA....',
  '.....X.....',
  '....XXX....',
  '...XXXXX...',
  '....XBX....',
  '...XXXXX...',
  '..XXXXXXX..',
  '....XXX....',
  '..XXBXXXX..',
  '.XXXXXXXBX.',
  'XXXXXXXXXXX',
  '.....T.....',
  '.....T.....',
];
const STAR = [
  '.....X.....',
  '.....X.....',
  '....XXX....',
  'XXXXXXXXXXX',
  '.XXXXXXXXX.',
  '..XXXXXXX..',
  '...XXXXX...',
  '..XXXXXXX..',
  '..XXX.XXX..',
  '.XX.....XX.',
];
const HEART = ['.X.X.', 'XXXXX', '.XXX.', '..X..'];
const CROSS = ['X...X', '.X.X.', '..A..', '.X.X.', 'X...X'];

// The twelve patterns. `art(c, r)` gives the yarn of a stitch: 0 the mitten's own
// colour, 'X' the pattern, 'A' the accent, 'T' a trunk, 'B' a bauble.
// `cuff`: plain in the mitten's colour, in the pattern's colour, or striped.
const PATTERNS = {
  stripes: {
    adj: 'dryžuota',
    cuff: 'motif',
    art: (c, r) => (mod(r, 5) < 2 ? 'X' : 0),
  },
  dots: {
    adj: 'taškuota',
    cuff: 'stripe',
    art: (c, r) => {
      const k = Math.floor((r + 1) / 5);
      const r0 = 5 * k - 1 + 2;
      const c0 = 1 + 3 * mod(k, 2);
      const dr = r - r0;
      const dc = mod(c - c0 + 3, 6) - 3;
      return Math.abs(dr) + Math.abs(dc) <= 1 ? 'X' : 0;
    },
  },
  zigzag: {
    with: 'su zigzagais',
    cuff: 'base',
    art: (c, r) => {
      const z = Math.abs(mod(c, 6) - 3);
      const t = mod(r - z, 7);
      if (t < 2) return 'X';
      if (t === 4 && mod(c, 6) === 3) return 'A';
      if (t === 4 && mod(c, 6) === 0) return 'A';
      return 0;
    },
  },
  diamonds: {
    with: 'su rombais',
    cuff: 'stripe',
    art: (c, r) => {
      const u = mod(c - CC + 4, 8) - 4;
      const v = mod(r - RC + 4, 8) - 4;
      const d = Math.abs(u) + Math.abs(v);
      if (d === 4) return 'X';
      if (d <= 1) return 'A';
      return 0;
    },
  },
  hearts: {
    with: 'su širdelėmis',
    cuff: 'motif',
    art: (c, r) => {
      const k = Math.floor((r + 1) / 6);
      const top = 6 * k - 1;
      const left = 1 + 4 * mod(k, 2);
      const y = r - top;
      const x = mod(c - left, 8);
      if (y < 0 || y > 3 || x > 4) return 0;
      return HEART[y][x] === 'X' ? 'X' : 0;
    },
  },
  snowflake: {
    with: 'su snaige',
    cuff: 'stripe',
    art: (() => {
      const flake = sprite(FLAKE, CC, RC - 1);
      return (c, r) => {
        const v = flake(c, r);
        if (v) return v;
        if (inBox(c, r, CC, RC - 1, 11, 11, 1)) return 0;
        if (mod(c, 4) === 1 && mod(r, 4) === 1) return 'X';
        if (mod(c, 4) === 3 && mod(r, 4) === 3) return 'X';
        return 0;
      };
    })(),
  },
  spruce: {
    with: 'su eglute',
    cuff: 'base',
    colors: (k) => ({
      X: k === 'green' ? '#F5ECDB' : k === 'red' || k === 'blue' ? '#F5ECDB' : SPRUCE,
      A: k === 'gold' ? '#C23A50' : COLORS.gold.base,
      B: k === 'red' ? COLORS.gold.base : '#C23A50',
      T: k === 'red' || k === 'blue' || k === 'green' ? '#F5ECDB' : TRUNK,
    }),
    art: (() => {
      const tree = sprite(TREE, CC, RC - 1);
      return (c, r) => {
        const v = tree(c, r);
        if (v) return v;
        if (inBox(c, r, CC, RC - 1, 11, 14, 1)) return 0;
        if (mod(c + r * 3, 7) === 0 && mod(r, 3) === 0) return 'X';
        return 0;
      };
    })(),
  },
  checks: {
    adj: 'languota',
    cuff: 'base',
    art: (c, r) => (mod(Math.floor(c / 2) + Math.floor(r / 2), 2) ? 'X' : 0),
  },
  band: {
    with: 'su plačia juosta',
    cuff: 'motif',
    art: (c, r) => {
      if (r === 6 || r === 15) return mod(c, 2) ? 'X' : 0;
      if (r < 8 || r > 13) return 0;
      const dv = Math.abs(r - 10.5);
      const du = Math.abs(mod(c - CC + 3, 6) - 3);
      return du + dv === 2.5 ? 'A' : 'X';
    },
  },
  speckles: {
    adj: 'strazdanota',
    cuff: 'stripe',
    // one freckle in every 3 x 3 block of stitches, at a random place in it
    art: (c, r) => {
      const bx = Math.floor(c / 3);
      const by = Math.floor(r / 3);
      if (mod(c, 3) + 3 * mod(r, 3) !== Math.floor(hash(bx, by, 7) * 9)) return 0;
      return hash(bx, by, 11) < 0.28 ? 'A' : 'X';
    },
  },
  star: {
    with: 'su žvaigžde',
    cuff: 'base',
    colors: (k) => ({ X: k === 'gold' || k === 'cream' ? COLORS[k].motif : COLORS.gold.base, A: COLORS[k].motif }),
    art: (() => {
      const star = sprite(STAR, CC, RC - 1);
      return (c, r) => {
        const v = star(c, r);
        if (v) return v;
        if (inBox(c, r, CC, RC - 1, 11, 10, 1)) return 0;
        if (hash(c, r, 3) < 0.08) return 'A';
        return 0;
      };
    })(),
  },
  crosses: {
    with: 'su kryželiais',
    cuff: 'motif',
    art: (c, r) => {
      const k = Math.floor((r + 1) / 7);
      const top = 7 * k - 1;
      const left = 1 + 4 * mod(k, 2);
      const y = r - top;
      const x = mod(c - left, 8);
      if (y < 0 || y > 4 || x > 4) return 0;
      const ch = CROSS[y][x];
      return ch === '.' ? 0 : ch;
    },
  },
};

const PATTERN_KEYS = Object.keys(PATTERNS);
const COLOR_KEYS = Object.keys(COLORS);
// patterns that read alike at a glance: never together on level 1
const CLASH = [['dots', 'crosses'], ['dots', 'speckles'], ['crosses', 'speckles'], ['snowflake', 'star'], ['stripes', 'band']];

function makeDesign(pattern, color) {
  const p = PATTERNS[pattern];
  const k = COLORS[color];
  const name = p.adj ? `${k.name} ${p.adj} pirštinė` : `${k.name} pirštinė ${p.with}`;
  return { key: `${pattern}-${color}`, pattern, color, name };
}

// the yarn paths of one design, knitted once and kept
const knitted = new Map();

function knit(design) {
  if (knitted.has(design.key)) return knitted.get(design.key);
  const p = PATTERNS[design.pattern];
  const k = COLORS[design.color];
  const yarn = { X: k.motif, A: k.accent, T: TRUNK, B: '#C23A50', ...(p.colors ? p.colors(design.color) : {}) };
  const paths = {};
  for (let r = 0; r < ROWS; r += 1) {
    let run = null;
    let start = 0;
    for (let c = 0; c <= COLS; c += 1) {
      const v = c < COLS ? p.art(c, r) || 0 : 0;
      if (v !== run) {
        if (run) {
          const x = GX + start * SW;
          const y = GY + r * SH;
          paths[run] = (paths[run] || '') + `M${x} ${y}h${(c - start) * SW + 0.04}v${SH + 0.04}h${-((c - start) * SW + 0.04)}Z`;
        }
        run = v;
        start = c;
      }
    }
  }
  const layers = Object.entries(paths).map(([code, d]) => ({ d, fill: yarn[code] }));
  const art = { layers, yarn };
  knitted.set(design.key, art);
  return art;
}

function shade(hex, amount) {
  // amount < 0 darkens toward deep night blue, > 0 lightens toward white
  const n = parseInt(hex.slice(1), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const to = amount < 0 ? [12, 22, 52] : [255, 255, 255];
  const t = Math.abs(amount);
  return `rgb(${rgb.map((v, i) => Math.round(v + (to[i] - v) * t)).join(' ')})`;
}

// the colour a shadow takes on a yarn: warm brown on cream, deep wine on red,
// otherwise the colourway's own dark edge
const CREAMS = ['#F7EEDC', '#F5F2EA', '#F5ECDB', '#F6EFE2', '#FFF6DF'];

function tint(hex, design) {
  if (CREAMS.includes(hex)) return '#7A6038';
  if (hex === '#B3324A') return '#4E0B1C';
  return COLORS[design.color].edge;
}

function cuffFill(design) {
  const p = PATTERNS[design.pattern];
  const k = COLORS[design.color];
  if (p.cuff === 'motif') return { fill: k.motif, stripe: null };
  if (p.cuff === 'stripe') return { fill: k.base, stripe: k.motif };
  return { fill: k.base, stripe: null };
}

// One mitten as an SVG string. side: 'L' | 'R'. hung: drawn upside down (pegged by
// the cuff) and without the shadow it casts on a card.
function mittenSVG(design, side, hung = false) {
  uid += 1;
  const id = `${NS}-m${uid}`;
  const k = COLORS[design.color];
  const art = knit(design);
  const cuff = cuffFill(design);
  const mirror = side === 'R' ? ' transform="matrix(-1 0 0 1 100 0)"' : '';
  const seed = (design.key.length * 7 + PATTERN_KEYS.indexOf(design.pattern) * 3) % 50;
  const handInk = tint(k.base, design);
  const cuffInk = tint(cuff.fill, design);
  const pale = CREAMS.includes(k.base);
  const paleCuff = CREAMS.includes(cuff.fill);
  const fuzz = shade(k.base, 0.22);
  const cuffFuzz = shade(cuff.fill, 0.3);
  const layers = art.layers.map((l) => `<path d="${l.d}" fill="${l.fill}"/>`).join('');
  const stripe = cuff.stripe
    ? `<rect x="10" y="104" width="74" height="4.4" fill="${cuff.stripe}"/><rect x="10" y="111" width="74" height="4.4" fill="${cuff.stripe}"/>`
    : '';
  const shadow = hung
    ? ''
    : `<g transform="translate(2.6 5.2)" fill="#1B3A78" opacity=".3" filter="url(#${id}s)"><g${mirror}><path d="${HAND}"/><path d="${CUFF}"/></g></g>`;
  const body = `<g${mirror}>`
    + `<path d="${HAND}" fill="${fuzz}" stroke="${fuzz}" stroke-width="2.6" stroke-dasharray=".2 1.5" stroke-linecap="round" opacity=".75"/>`
    + `<g clip-path="url(#${id}c)"><rect x="0" y="0" width="100" height="100" fill="${k.base}"/>${layers}`
    + `<rect x="0" y="0" width="100" height="100" fill="url(#${id}k)"/>`
    + `<rect x="0" y="0" width="100" height="100" fill="url(#${id}g)"/>`
    + `<path d="${SEAM}" fill="none" stroke="${handInk}" stroke-opacity=".35" stroke-width="1.4" stroke-linecap="round"/></g>`
    + `<path d="${HAND}" fill="none" stroke="${handInk}" stroke-opacity="${pale ? 0.6 : 0.55}" stroke-width="1.1"/>`
    + `<g clip-path="url(#${id}d)"><rect x="10" y="85" width="74" height="45" fill="${cuff.fill}"/>${stripe}`
    + `<rect x="10" y="85" width="74" height="45" fill="url(#${id}r)"/>`
    + `<rect x="10" y="85" width="74" height="45" fill="url(#${id}h)"/></g>`
    + `<path d="${CUFF}" fill="none" stroke="${cuffInk}" stroke-opacity="${paleCuff ? 0.55 : 0.5}" stroke-width="1.1"/>`
    + `<path d="${CUFF_TOP}" transform="translate(0 2.8)" fill="none" stroke="${cuffInk}" stroke-opacity=".3" stroke-width="1.8" stroke-linecap="round"/>`
    + `<path d="${CUFF_TOP}" fill="none" stroke="${cuffFuzz}" stroke-width="3.4" stroke-dasharray=".2 2" stroke-linecap="round"/>`
    + `<path d="${CUFF_TOP}" transform="translate(1 .9)" fill="none" stroke="${cuffFuzz}" stroke-width="2.3" stroke-dasharray=".2 2.4" stroke-linecap="round" opacity=".85"/>`
    + '</g>';
  const turn = hung ? ' transform="rotate(180 50 65)"' : '';
  return `<svg class="${NS}__svg" viewBox="-4 -2 108 134" aria-hidden="true" focusable="false">`
    + '<defs>'
    + `<clipPath id="${id}c"><path d="${HAND}"/></clipPath>`
    + `<clipPath id="${id}d"><path d="${CUFF}"/></clipPath>`
    + `<pattern id="${id}k" x="${GX}" y="${GY}" width="${SW}" height="${SH}" patternUnits="userSpaceOnUse">`
    + `<rect width="${SW}" height="${SH}" fill="${handInk}" fill-opacity="${pale ? 0.13 : 0.2}"/>`
    + `<ellipse cx="1.45" cy="2" rx="1.12" ry="2.15" transform="rotate(-30 1.45 2)" fill="#fff" fill-opacity="${pale ? 0.35 : 0.2}"/>`
    + `<ellipse cx="3.55" cy="2" rx="1.12" ry="2.15" transform="rotate(30 3.55 2)" fill="#fff" fill-opacity="${pale ? 0.35 : 0.2}"/>`
    + '</pattern>'
    + `<pattern id="${id}r" x="16" y="0" width="3.8" height="4" patternUnits="userSpaceOnUse">`
    + `<rect width="3.8" height="4" fill="${cuffInk}" fill-opacity="${paleCuff ? 0.2 : 0.3}"/>`
    + `<ellipse cx="1.9" cy="2" rx="1.3" ry="2.1" fill="#fff" fill-opacity="${paleCuff ? 0.45 : 0.24}"/>`
    + '</pattern>'
    + `<radialGradient id="${id}g" cx=".36" cy=".26" r=".9">`
    + '<stop offset="0" stop-color="#fff" stop-opacity=".3"/>'
    + '<stop offset=".45" stop-color="#fff" stop-opacity="0"/>'
    + `<stop offset="1" stop-color="${handInk}" stop-opacity="${pale ? 0.3 : 0.45}"/>`
    + '</radialGradient>'
    + `<linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1">`
    + '<stop offset="0" stop-color="#fff" stop-opacity=".25"/>'
    + '<stop offset=".3" stop-color="#fff" stop-opacity="0"/>'
    + `<stop offset="1" stop-color="${cuffInk}" stop-opacity="${paleCuff ? 0.22 : 0.35}"/>`
    + '</linearGradient>'
    + `<filter id="${id}f" x="-8%" y="-8%" width="116%" height="116%">`
    + `<feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="${seed}"/>`
    + '<feDisplacementMap in="SourceGraphic" scale="1.7" xChannelSelector="R" yChannelSelector="G"/>'
    + '</filter>'
    + `<filter id="${id}s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.6"/></filter>`
    + '</defs>'
    + `<g${turn}>${shadow}<g filter="url(#${id}f)">${body}</g></g>`
    + '</svg>';
}

// a plain mitten shape for the card backs and the end card
const SILHOUETTE = `<svg class="${NS}__sil" viewBox="8 2 92 128" aria-hidden="true" focusable="false"><path d="${HAND}"/><path d="${CUFF}"/></svg>`;

// a wooden clothes peg, drawn with plain fills (no ids)
const PEG = `<svg class="${NS}__pegsvg" viewBox="0 0 22 46" aria-hidden="true" focusable="false">`
  + '<path d="M3 4.5C3 2 5 1 7 1H11V45H7.4C5 45 3.6 43.5 3.6 41Z" fill="#E4BF86"/>'
  + '<path d="M11 1H15C17 1 19 2 19 4.5L18.4 41C18.4 43.5 17 45 14.6 45H11Z" fill="#D2A469"/>'
  + '<path d="M11 2V44" stroke="#9A6B37" stroke-width="1"/>'
  + '<path d="M5.2 4V40" stroke="#F6E2BC" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>'
  + '<rect x="1.4" y="15" width="19.2" height="6.4" rx="2" fill="#AEB9CB"/>'
  + '<rect x="1.4" y="15" width="19.2" height="2.2" rx="1.1" fill="#E3E9F2"/>'
  + '<path d="M3 21.4H19" stroke="#7D899C" stroke-width=".8"/>'
  + '</svg>';

// the elf peeking out while he swaps two cards
const ELF = `<img class="${NS}__elfsvg" src="/blog/assets/advento-kalendorius/nykstukas.webp" alt="" decoding="async" />`;

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function shuffle(list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// "per N ėjimų": the accusative after "per" changes with the number
function turnsWord(n) {
  const h = n % 100;
  const t = n % 10;
  if (h >= 11 && h <= 19) return 'ėjimų';
  if (t === 1) return 'ėjimą';
  if (t === 0) return 'ėjimų';
  return 'ėjimus';
}

const LINES = {
  start1: 'Kiekviena pirštinė turi porą: kairę ir dešinę. Surask jas!',
  start2: (elf) => `Pirštinės panašios kaip dvynukės. O ${elf} jau trina rankas…`,
  match: ['Pora! Kabinam ant virvės.', 'Yra! Dar viena pora sušils.', 'Valio! Kairė rado dešinę.', 'Puiku! Ši pora jau džiūsta.'],
  miss: ['Ne ta pora. Įsimink, kur jos guli!', 'Skirtingos. Bandyk dar!', 'Beveik! Šios dvi – ne pora.'],
  samePattern: 'Raštas tas pats, o spalva kita!',
  sameColor: 'Spalva ta pati, o raštas kitoks!',
  swap: [
    (elf) => `„Cha! Sukeičiau dvi korteles!“ – kikena ${elf}.`,
    (elf) => `${elf} sukeitė dvi korteles vietomis. Kur jos dabar?`,
    (elf) => `Op! ${elf} sumaišė dvi korteles. Sek akimis!`,
  ],
};

function endLine(turns, pairs, swaps, elf) {
  if (turns <= pairs + 2) return 'Kokia atmintis! Pirštinės nė nespėjo pasislėpti.';
  if (swaps > 0) return `${elf} maišė, maišė, o tu vis tiek visas poras suradai!`;
  if (turns <= pairs * 1.8) return 'Visos poros kabo ant virvės. Rankoms bus šilta!';
  return 'Visos pirštinės surado savo porą. Galima eiti į sniegą!';
}

// ---------------------------------------------------------------------------
// The deck
// ---------------------------------------------------------------------------

function chooseDesigns(level) {
  let designs = [];
  for (let tries = 0; tries < 400; tries += 1) {
    if (level === 1) {
      const patterns = shuffle(PATTERN_KEYS).slice(0, 6);
      const colors = shuffle([...COLOR_KEYS, pick(COLOR_KEYS)]);
      designs = patterns.map((p, i) => makeDesign(p, colors[i]));
      if (!CLASH.some(([a, b]) => patterns.includes(a) && patterns.includes(b))) break;
    } else {
      // three patterns in two colours each, four more once; every colour twice
      const patterns = shuffle(PATTERN_KEYS).slice(0, 7);
      const list = [patterns[0], patterns[0], patterns[1], patterns[1], patterns[2], patterns[2], ...patterns.slice(3)];
      const colors = shuffle([...COLOR_KEYS, ...COLOR_KEYS]);
      designs = list.map((p, i) => makeDesign(p, colors[i]));
      // a pattern twice must differ by colour at a glance: red and cream are each
      // other's negative (red on cream, cream on red), too alike for a child
      const twin = (i) => colors[i] !== colors[i + 1] && !(colors[i] === 'red' && colors[i + 1] === 'cream') && !(colors[i] === 'cream' && colors[i + 1] === 'red');
      if (twin(0) && twin(2) && twin(4)) break;
    }
  }
  return designs;
}

function buildDeck(level) {
  const deck = [];
  for (const design of chooseDesigns(level)) {
    deck.push({ design, side: 'L' }, { design, side: 'R' });
  }
  return shuffle(deck);
}

// ---------------------------------------------------------------------------
// The game
// ---------------------------------------------------------------------------

const ASPECT = 0.8; // a card's width to its height
const MIT = 134 / 108; // a mitten picture's height to its width
const GRIDS = {
  1: [[4, 3], [3, 4], [6, 2], [2, 6]],
  2: [[5, 4], [4, 5], [10, 2], [7, 3]],
};

function px(el, props) {
  for (const [k, v] of Object.entries(props)) el.style.setProperty(k, typeof v === 'number' ? `${Math.round(v * 10) / 10}px` : v);
}

export function mount(root, ctx) {
  const level = ctx && ctx.level === 2 ? 2 : 1;
  const calm = !!(ctx && ctx.reducedMotion);
  const elf = (ctx && ctx.elfName) || 'Nykštukas';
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

  const box = document.createElement('div');
  box.className = `${NS} ${NS}--l${level}${calm ? ' is-calm' : ''}`;
  box.innerHTML = `<div class="${NS}__snow" aria-hidden="true"></div>`
    + `<div class="${NS}__line" aria-hidden="true">`
    + `<svg class="${NS}__shade" focusable="false"></svg>`
    + `<div class="${NS}__mits"></div>`
    + `<svg class="${NS}__rope" focusable="false"></svg>`
    + `<div class="${NS}__pegs"></div>`
    + '</div>'
    + `<div class="${NS}__board" role="group" aria-label="Kortelės su pirštinėmis"></div>`
    + `<div class="${NS}__hud">`
    + `<p class="${NS}__turns"><span class="${NS}__turns-label">Ėjimai</span><b class="${NS}__turns-n">0</b></p>`
    + `<p class="${NS}__say" aria-live="polite"></p>`
    + '</div>'
    + `<p class="${NS}__sr" aria-live="polite"></p>`
    + `<div class="${NS}__fx" aria-hidden="true"></div>`
    + `<div class="${NS}__end" hidden><div class="${NS}__endcard">`
    + `<div class="${NS}__endicon" aria-hidden="true">${SILHOUETTE}${SILHOUETTE}</div>`
    + `<h2 class="${NS}__endtitle"></h2>`
    + `<p class="${NS}__endline"></p>`
    + `<div class="${NS}__endbtns">`
    + `<button type="button" class="adv-go ${NS}__again">Dar kartą</button>`
    + `<button type="button" class="${NS}__close">Uždaryti</button>`
    + '</div></div></div>';
  root.append(box);

  const $ = (sel) => box.querySelector(`.${NS}__${sel}`);
  const lineEl = $('line');
  const shadeSvg = $('shade');
  const ropeSvg = $('rope');
  const mits = $('mits');
  const pegs = $('pegs');
  const board = $('board');
  const turnsN = $('turns-n');
  const sayEl = $('say');
  const srEl = $('sr');
  const fx = $('fx');
  const end = $('end');

  let cards = [];
  let first = null;
  let second = null;
  let turns = 0;
  let misses = 0;
  let swaps = 0;
  let found = 0;
  let pairs = 0;
  let busy = false;
  let swapDue = false;
  let backTimer = 0;
  let inAir = 0;
  let geo = null;
  let hung = [];

  function say(text, quiet) {
    sayEl.textContent = text;
    if (quiet !== undefined) srEl.textContent = quiet;
  }

  function paintTurns() {
    turnsN.textContent = String(turns);
    if (turns && !calm) turnsN.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.34,1.45,.6,1)' });
  }

  // -------------------------------------------------------------------------
  // Cards
  // -------------------------------------------------------------------------

  function sideWord(side) {
    return side === 'L' ? 'kairė' : 'dešinė';
  }

  function label(card) {
    if (card.found && card.el.disabled) return `Kortelė ${card.index + 1}, pora rasta`;
    if (card.up) return `${card.design.name}, ${sideWord(card.side)}`;
    return `Kortelė ${card.index + 1}, užversta`;
  }

  function paintCard(card) {
    card.el.setAttribute('aria-label', label(card));
    card.el.dataset.pair = card.design.key;
    card.el.dataset.side = card.side;
    card.el.classList.toggle('is-up', card.up);
  }

  function deal(deck) {
    board.textContent = '';
    cards = deck.map(({ design, side }, index) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `${NS}__card`;
      el.style.setProperty('--i', String(index));
      el.innerHTML = `<span class="${NS}__flip">`
        + `<span class="${NS}__back"><span class="${NS}__emblem">${SILHOUETTE}</span></span>`
        + `<span class="${NS}__face"><span class="${NS}__mitten">${mittenSVG(design, side)}</span></span>`
        + '</span>';
      board.append(el);
      const card = { el, face: el.querySelector(`.${NS}__face`), index, design, side, up: false, found: false, seen: false };
      paintCard(card);
      return card;
    });
    if (!calm) {
      board.classList.remove('is-dealing');
      void board.offsetWidth;
      board.classList.add('is-dealing');
      later(() => board.classList.remove('is-dealing'), 1600);
    }
  }

  function flipUp(card) {
    card.up = true;
    card.seen = true;
    paintCard(card);
    srEl.textContent = label(card);
  }

  function flipDown(card) {
    card.up = false;
    card.el.classList.remove('is-miss', 'is-match');
    paintCard(card);
  }

  function onCard(card) {
    if (busy || dead || card.found) return;
    if (second) {
      const wasUp = card === first || card === second;
      turnBack();
      if (wasUp || busy) return;
    }
    if (card.up) return;
    flipUp(card);
    if (!first) {
      first = card;
      return;
    }
    second = card;
    turns += 1;
    paintTurns();
    if (first.design.key === second.design.key) matched(first, second);
    else missed(first, second);
  }

  function matched(a, b) {
    a.found = true;
    b.found = true;
    first = null;
    second = null;
    found += 1;
    const slot = found - 1;
    const pair = a.side === 'L' ? [a, b] : [b, a];
    pair.forEach((c) => c.el.classList.add('is-match'));
    say(pick(LINES.match), `Pora: ${a.design.name.toLowerCase()}. Kabinam ant virvės.`);
    if (found === pairs) {
      busy = true;
      if (ctx && typeof ctx.done === 'function') ctx.done();
    }
    later(() => flyPair(pair, slot), 700);
  }

  function missed(a, b) {
    misses += 1;
    let line = pick(LINES.miss);
    if (a.design.pattern === b.design.pattern) line = LINES.samePattern;
    else if (a.design.color === b.design.color) line = LINES.sameColor;
    say(line, `${line} ${a.design.name}, ${sideWord(a.side)}. ${b.design.name}, ${sideWord(b.side)}.`);
    a.el.classList.add('is-miss');
    b.el.classList.add('is-miss');
    if (level === 2 && misses % 3 === 0) swapDue = true;
    backTimer = later(turnBack, 1500);
  }

  function turnBack() {
    stop(backTimer);
    if (!second) return;
    const pair = [first, second];
    first = null;
    second = null;
    pair.forEach(flipDown);
    if (swapDue) {
      swapDue = false;
      busy = true;
      later(elfSwap, calm ? 300 : 620);
    }
  }

  // A found card leaves an empty place in the snow; focus moves on to a neighbour
  function retire(card) {
    card.el.classList.add('is-gone');
    if (document.activeElement === card.el) {
      const live = cards.filter((c) => !c.found);
      const next = live.find((c) => c.index > card.index) || live[live.length - 1];
      if (next) next.el.focus({ preventScroll: true });
    }
    card.el.disabled = true;
    paintCard(card);
  }

  // -------------------------------------------------------------------------
  // The elf's mischief (level 2)
  // -------------------------------------------------------------------------

  function relRect(el) {
    const r = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height };
  }

  function choosePair() {
    // two face-down cards with different mittens; the mischief bites best on cards
    // the child has already seen, and is easier to follow when they are not neighbours
    const pool = cards.filter((c) => !c.found && !c.up);
    const cols = geo ? geo.cols : 4;
    const tries = [];
    for (const a of pool) {
      for (const b of pool) {
        if (a.index >= b.index || a.design.key === b.design.key) continue;
        const far = Math.abs((a.index % cols) - (b.index % cols)) + Math.abs(Math.floor(a.index / cols) - Math.floor(b.index / cols));
        tries.push([a, b, (a.seen ? 2 : 0) + (b.seen ? 2 : 0) + (far >= 2 ? 1 : 0)]);
      }
    }
    if (!tries.length) return null;
    const most = Math.max(...tries.map((t) => t[2]));
    const [a, b] = pick(tries.filter((t) => t[2] === most));
    return [a, b];
  }

  function elfSwap() {
    const chosen = choosePair();
    if (!chosen) {
      busy = false;
      return;
    }
    const [a, b] = chosen;
    swaps += 1;
    say(pick(LINES.swap)(elf), `${elf} sukeitė vietomis korteles ${a.index + 1} ir ${b.index + 1}.`);
    const ra = relRect(a.el);
    const rb = relRect(b.el);

    // the elf peeks out between the two cards
    const peek = document.createElement('div');
    peek.className = `${NS}__elf`;
    peek.innerHTML = ELF;
    const size = clamp(Math.min(ra.w, ra.h) * 0.62, 46, 84);
    const upper = ra.y <= rb.y ? ra : rb;
    const ex = (ra.x + ra.w / 2 + rb.x + rb.w / 2) / 2;
    const ey = Math.max(geo ? geo.lineH * 0.25 : 0, upper.y - size * 0.62);
    px(peek, { '--x': ex - size / 2, '--y': ey, '--w': size });
    fx.append(peek);

    a.el.classList.add('is-elf');
    b.el.classList.add('is-elf');
    const lead = calm ? 250 : 650;
    later(() => {
      // trade what is under the two cards, then let each card travel from the other's place
      [a.design, b.design] = [b.design, a.design];
      [a.side, b.side] = [b.side, a.side];
      [a.seen, b.seen] = [b.seen, a.seen];
      const ma = a.face.firstElementChild;
      const mb = b.face.firstElementChild;
      a.face.append(mb);
      b.face.append(ma);
      paintCard(a);
      paintCard(b);
      const dx = rb.x - ra.x;
      const dy = rb.y - ra.y;
      const len = Math.hypot(dx, dy) || 1;
      const lift = clamp(len * 0.28, 24, 90);
      const nx = (-dy / len) * lift;
      const ny = (dx / len) * lift;
      const up = ny > 0 ? -1 : 1; // the first card arcs upward
      const time = calm ? 700 : 1000;
      if (calm) {
        for (const c of [a, b]) {
          c.el.animate([{ opacity: 1 }, { opacity: 0, offset: 0.35 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], { duration: time });
        }
      } else {
        a.el.animate([
          { transform: `translate(${dx}px, ${dy}px)` },
          { transform: `translate(${dx / 2 + nx * up}px, ${dy / 2 + ny * up}px) rotate(${-10 * up}deg) scale(1.12)`, offset: 0.5 },
          { transform: 'translate(0px, 0px)' },
        ], { duration: time, easing: 'cubic-bezier(.55,0,.25,1)' });
        b.el.animate([
          { transform: `translate(${-dx}px, ${-dy}px)` },
          { transform: `translate(${-dx / 2 - nx * up}px, ${-dy / 2 - ny * up}px) rotate(${10 * up}deg) scale(1.12)`, offset: 0.5 },
          { transform: 'translate(0px, 0px)' },
        ], { duration: time, easing: 'cubic-bezier(.55,0,.25,1)' });
        sparkTrail(ra, rb);
      }
      later(() => {
        a.el.classList.remove('is-elf');
        b.el.classList.remove('is-elf');
        peek.classList.add('is-leaving');
        busy = false;
        later(() => peek.remove(), 500);
      }, time + 60);
    }, lead);
  }

  function sparkTrail(ra, rb) {
    const ax = ra.x + ra.w / 2;
    const ay = ra.y + ra.h / 2;
    const bx = rb.x + rb.w / 2;
    const by = rb.y + rb.h / 2;
    for (let i = 0; i < 9; i += 1) {
      const t = (i + 0.5) / 9;
      const s = document.createElement('i');
      s.className = `${NS}__spark`;
      px(s, { '--x': ax + (bx - ax) * t + (Math.random() - 0.5) * 24, '--y': ay + (by - ay) * t + (Math.random() - 0.5) * 24, '--s': 6 + Math.random() * 8 });
      s.style.setProperty('--d', `${Math.round(120 + t * 600)}ms`);
      fx.append(s);
      later(() => s.remove(), 1800);
    }
  }

  // -------------------------------------------------------------------------
  // The clothesline
  // -------------------------------------------------------------------------

  function ropeY(g, rope, x) {
    const xa = g.inset;
    const xb = g.W - g.inset;
    const t = clamp((x - xa) / (xb - xa), 0, 1);
    return g.top + rope * g.step + 4 * g.sag * t * (1 - t);
  }

  // where the mitten of `side` of the pair in `slot` hangs
  function spot(g, slot, side) {
    const rope = Math.floor(slot / g.per);
    const k = slot % g.per;
    const cx = g.inset + 12 + g.slot * (k + 0.5);
    const x = cx + (side === 'L' ? -1 : 1) * g.mw * 0.37;
    const y = ropeY(g, rope, x);
    const fx0 = side === 'L' ? GRIP_LEFT : 1 - GRIP_LEFT;
    return { px: x, py: y, x: x - fx0 * g.mw, y: y - 0.041 * g.mh - g.mw * 0.035, w: g.mw, h: g.mh, fx: fx0 };
  }

  function drawRope(g) {
    const W = g.W;
    const H = g.lineH;
    const rw = clamp(g.mw * 0.052, 2.2, 4.2);
    let rope = '';
    let shade = '';
    for (let i = 0; i < g.ropes; i += 1) {
      const ya = g.top + i * g.step;
      const xa = g.inset;
      const xb = W - g.inset;
      const d = `M${xa} ${ya}Q${W / 2} ${ya + 2 * g.sag} ${xb} ${ya}`;
      const off = g.mh * 0.4;
      shade += `<path d="M${xa + 6} ${ya + off}Q${W / 2 + 6} ${ya + off + 2.4 * g.sag} ${xb + 6} ${ya + off}" fill="none" stroke="#3D63A8" stroke-opacity=".13" stroke-width="${rw * 2.2}" stroke-linecap="round"/>`;
      rope += `<path d="${d}" fill="none" stroke="#C7A877" stroke-width="${rw}" stroke-linecap="round"/>`
        + `<path d="${d}" fill="none" stroke="#8F6E42" stroke-opacity=".6" stroke-width="${rw}" stroke-dasharray="${rw * 0.7} ${rw * 0.9}"/>`
        + `<path d="${d}" transform="translate(0 ${-rw * 0.22})" fill="none" stroke="#F6EAD0" stroke-opacity=".75" stroke-width="${rw * 0.32}" stroke-linecap="round"/>`;
      for (const x of [xa, xb]) {
        const r = rw * 2.7;
        rope += `<circle cx="${x}" cy="${ya}" r="${r * 1.25}" fill="#8E6236"/>`
          + `<circle cx="${x}" cy="${ya}" r="${r}" fill="#D6A96F"/>`
          + `<circle cx="${x - r * 0.3}" cy="${ya - r * 0.3}" r="${r * 0.38}" fill="#F1D4A6"/>`
          + `<path d="M${x - r * 0.9} ${ya + r * 0.2}Q${x} ${ya + r * 1.1} ${x + r * 0.9} ${ya + r * 0.2}" fill="none" stroke="#C7A877" stroke-width="${rw * 0.9}"/>`
          + `<circle cx="${x}" cy="${ya + r * 1.15}" r="${rw * 0.95}" fill="#B3324A"/>`;
      }
    }
    for (const svg of [ropeSvg, shadeSvg]) {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('width', String(W));
      svg.setAttribute('height', String(H));
    }
    ropeSvg.innerHTML = rope;
    shadeSvg.innerHTML = shade;
  }

  function placePeg(peg, slot, side) {
    const s = spot(geo, slot, side);
    const pw = geo.mw * 0.24;
    const ph = pw * (46 / 22);
    px(peg, { '--x': s.px - pw / 2, '--y': s.py - ph * 0.4, '--w': pw, '--h': ph });
    peg.style.setProperty('--pr', `${((slot * 7 + (side === 'R' ? 3 : 0)) % 9) - 4}deg`);
  }

  function placeHung(item) {
    if (!geo) return;
    const s = spot(geo, item.slot, item.side);
    px(item.mit, { '--x': s.x, '--y': s.y, '--w': s.w, '--h': s.h });
    item.mit.style.setProperty('--ox', `${(s.fx * 100).toFixed(1)}%`);
    placePeg(item.peg, item.slot, item.side);
  }

  // empty pegs wait on the rope for the pairs still to be found
  let idle = [];
  function paintIdlePegs() {
    idle.forEach((p) => p.remove());
    idle = [];
    if (!geo) return;
    for (let slot = 0; slot < pairs; slot += 1) {
      if (hung.some((h) => h.slot === slot && h.landed)) continue;
      for (const side of ['L', 'R']) {
        const peg = document.createElement('div');
        peg.className = `${NS}__peg is-idle`;
        peg.dataset.slot = String(slot);
        peg.dataset.side = side;
        peg.innerHTML = PEG;
        placePeg(peg, slot, side);
        pegs.append(peg);
        idle.push(peg);
      }
    }
  }

  function makeHung(design, side, slot) {
    const mit = document.createElement('div');
    mit.className = `${NS}__mit`;
    mit.innerHTML = mittenSVG(design, side, true);
    const peg = document.createElement('div');
    peg.className = `${NS}__peg`;
    peg.innerHTML = PEG;
    const sign = side === 'L' ? -1 : 1;
    mit.style.setProperty('--t', `${(3.1 + (slot % 4) * 0.3 + (side === 'R' ? 0.18 : 0)).toFixed(2)}s`);
    mit.style.setProperty('--a', (2.2 + (slot % 3) * 0.6).toFixed(2));
    mit.style.setProperty('--s', String(sign));
    mits.append(mit);
    pegs.append(peg);
    const item = { design, side, slot, mit, peg };
    hung.push(item);
    placeHung(item);
    return item;
  }

  function flyPair(pair, slot) {
    const items = pair.map((card) => ({ card, item: makeHung(card.design, card.side, slot) }));
    inAir += items.length;
    items.forEach(({ card, item }, i) => later(() => launch(card, item), calm ? 0 : i * 150));
  }

  function landed(item) {
    item.landed = true;
    item.mit.classList.add('is-on');
    item.peg.classList.add('is-on');
    idle = idle.filter((p) => {
      if (p.dataset.slot !== String(item.slot) || p.dataset.side !== item.side) return true;
      p.remove();
      return false;
    });
    inAir -= 1;
    if (found === pairs && inAir === 0) later(finish, calm ? 350 : 650);
  }

  function launch(card, item) {
    const holder = card.face.querySelector(`.${NS}__mitten`);
    const svg = holder && holder.firstElementChild;
    if (calm || !svg || !geo) {
      retire(card);
      landed(item);
      return;
    }
    // measured from the button, which never turns (the face may still be mid-flip)
    const cardBox = relRect(card.el);
    const fw = cardBox.w * 0.82;
    const fh = fw * MIT;
    const from = { x: cardBox.x + (cardBox.w - fw) / 2, y: cardBox.y + cardBox.h * 0.51 - fh / 2, w: fw, h: fh };
    const to = spot(geo, item.slot, item.side);
    const fly = document.createElement('div');
    fly.className = `${NS}__fly`;
    px(fly, { '--x': from.x, '--y': from.y, '--w': from.w, '--h': from.h });
    fly.append(svg);
    fx.append(fly);
    retire(card);
    const dx = to.x + to.w / 2 - (from.x + from.w / 2);
    const dy = to.y + to.h / 2 - (from.y + from.h / 2);
    const s = to.w / from.w;
    const dir = item.side === 'L' ? -1 : 1;
    const bulge = dir * clamp(Math.abs(dy) * 0.22, 20, 80);
    const anim = fly.animate([
      { transform: 'translate(0px, 0px) rotate(0deg) scale(1)' },
      { transform: `translate(${dx * 0.1}px, ${-Math.min(28, Math.abs(dy) * 0.12)}px) rotate(${dir * 8}deg) scale(1.12)`, offset: 0.16 },
      { transform: `translate(${dx * 0.5 + bulge}px, ${dy * 0.62}px) rotate(${dir * 110}deg) scale(${(1 + s) / 2 + 0.06})`, offset: 0.58 },
      { transform: `translate(${dx}px, ${dy}px) rotate(${dir * 180}deg) scale(${s})` },
    ], { duration: 1000, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
    anim.onfinish = () => {
      if (dead) return;
      fly.remove();
      landed(item);
    };
  }

  // -------------------------------------------------------------------------
  // The end
  // -------------------------------------------------------------------------

  function finish() {
    busy = true;
    const title = `Suporuota per ${turns} ${turnsWord(turns)}!`;
    const line = endLine(turns, pairs, swaps, elf);
    $('endtitle').textContent = title;
    $('endline').textContent = line;
    say(`${title} ${line}`, '');
    end.hidden = false;
    box.classList.add('is-ended');
    lineEl.classList.add('is-cheer');
    later(() => end.classList.add('is-on'), 30);
    later(() => lineEl.classList.remove('is-cheer'), 2600);
    celebrate();
    later(() => $('again').focus({ preventScroll: true }), calm ? 50 : 420);
  }

  function celebrate() {
    if (!geo) return;
    const count = calm ? 10 : 18;
    for (let i = 0; i < count; i += 1) {
      const g = document.createElement('i');
      g.className = `${NS}__gem`;
      const x = geo.W * (0.06 + 0.88 * ((i + Math.random() * 0.8) / count));
      const y = geo.lineH * 0.9 + Math.random() * (geo.H - geo.lineH) * 0.8;
      px(g, { '--x': x, '--y': y, '--s': 9 + Math.random() * 12, '--rise': 60 + Math.random() * 90 });
      g.style.setProperty('--d', `${Math.round(Math.random() * 1400)}ms`);
      g.style.setProperty('--r', `${Math.round(Math.random() * 90 - 45)}deg`);
      fx.append(g);
    }
  }

  // -------------------------------------------------------------------------
  // Layout by the root's own size
  // -------------------------------------------------------------------------

  function measure(W, H, cap) {
    const n = cards.length;
    const pairsN = n / 2;
    const pad = clamp(Math.min(W, H) * 0.028, 8, 22);
    const hudH = H < 380 ? 30 : W < 560 ? 54 : 46;
    const inset = clamp(W * 0.035, 16, 40);
    const sag = clamp(W * 0.016, 6, 18);
    // the grid asked for at this shape of the box; another one only if it does not fit
    const A = W / H;
    const wanted = level === 1 ? (A >= 2.2 ? ['6x2'] : ['4x3']) : A >= 2.2 ? ['10x2', '7x3'] : A >= 1 ? ['5x4'] : ['4x5'];
    let best = null;
    for (const ropes of [1, 2]) {
      const per = Math.ceil(pairsN / ropes);
      const span = W - 2 * inset - 24;
      const slot = span / per;
      const mw = Math.min(slot / 1.8, (H * (ropes === 1 ? 0.15 : 0.1)) / MIT, 96, cap);
      const mh = mw * MIT;
      const top = Math.max(mw * 0.5 * 0.45, 8) + 6;
      // the second rope's pegs stay clear of the mittens hanging from the first
      const step = mh + mw * 0.45;
      const lineH = top + (ropes - 1) * step + sag + mh * 0.97 + 6;
      const bw = W - 2 * pad;
      const bh = H - lineH - hudH - pad;
      for (const [cols, rows] of GRIDS[level]) {
        if (cols * rows < n) continue;
        const gap = Math.round(clamp(Math.min(bw / cols, bh / rows) * 0.09, 6, 16));
        const cw = Math.floor(Math.min((bw - (cols - 1) * gap) / cols, ((bh - (rows - 1) * gap) / rows) * ASPECT));
        const score = cw * (wanted.includes(`${cols}x${rows}`) ? 1 : 0.7) + mw * 0.5 - Math.max(0, 30 - mw) * 3 - (cw < 48 ? 1000 : 0);
        if (!best || score > best.score) {
          best = { score, ropes, per, slot, mw, mh, top, step, sag, inset, lineH, pad, hudH, bw, bh, cols, rows, gap, cw, ch: Math.floor(cw / ASPECT), W, H };
        }
      }
    }
    return best;
  }

  function layout() {
    const W = box.clientWidth;
    const H = box.clientHeight;
    if (W < 40 || H < 40 || !cards.length) return;
    let g = measure(W, H, 999);
    g = measure(W, H, Math.max(26, g.cw * 0.8));
    geo = g;
    const gridW = g.cols * g.cw + (g.cols - 1) * g.gap;
    const gridH = g.rows * g.ch + (g.rows - 1) * g.gap;
    // height the cards cannot use goes partly to the clothesline: the ropes spread out
    const spare = Math.max(0, g.bh - gridH - g.gap * 2);
    if (spare > 12) {
      const give = Math.min(spare * 0.5, g.mh * (g.ropes > 1 ? 1.2 : 0.7));
      g.top += give * (g.ropes > 1 ? 0.25 : 0.4);
      if (g.ropes > 1) g.step += give * 0.45;
      g.lineH += give;
      g.bh -= give;
    }
    const areaTop = g.lineH + g.pad * 0.5;
    // one pixel of slack so rounding never wraps a card onto a row of its own
    px(board, { '--x': (W - gridW) / 2 - 0.5, '--y': areaTop + (g.bh - gridH) / 2, '--w': gridW + 1, '--h': gridH, '--cw': g.cw, '--ch': g.ch, '--gap': g.gap });
    px(box, { '--line-h': g.lineH, '--hud-h': g.hudH, '--pad': g.pad, '--area-y': areaTop, '--card-r': clamp(g.cw * 0.13, 8, 18) });
    box.classList.toggle('is-low', H < 380);
    box.classList.toggle('is-narrow', W < 560 && H >= 380);
    drawRope(g);
    hung.forEach(placeHung);
    paintIdlePegs();
  }

  let frame = 0;
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(layout);
  });
  ro.observe(box);

  // -------------------------------------------------------------------------
  // Input
  // -------------------------------------------------------------------------

  board.addEventListener('click', (event) => {
    const el = event.target.closest(`.${NS}__card`);
    const card = el && cards.find((c) => c.el === el);
    if (card) onCard(card);
  });

  // a tap on the snow turns two wrong cards back sooner
  box.addEventListener('pointerdown', (event) => {
    if (second && !event.target.closest('button')) turnBack();
  });

  board.addEventListener('keydown', (event) => {
    const card = cards.find((c) => c.el === event.target);
    if (!card) return;
    const live = cards.filter((c) => !c.el.disabled);
    let next = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      const i = live.indexOf(card);
      next = live[i + (event.key === 'ArrowRight' ? 1 : -1)] || null;
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const r0 = card.el.getBoundingClientRect();
      const down = event.key === 'ArrowDown';
      let bestDy = Infinity;
      let bestDx = Infinity;
      for (const c of live) {
        const r = c.el.getBoundingClientRect();
        const dy = down ? r.top - r0.top : r0.top - r.top;
        if (dy < r0.height * 0.5) continue;
        const dx = Math.abs(r.left - r0.left);
        if (dy < bestDy - 4 || (Math.abs(dy - bestDy) <= 4 && dx < bestDx)) {
          bestDy = dy;
          bestDx = dx;
          next = c;
        }
      }
    } else if (event.key === 'Home') {
      next = live[0];
    } else if (event.key === 'End') {
      next = live[live.length - 1];
    } else {
      return;
    }
    event.preventDefault();
    if (next) next.el.focus();
  });

  $('again').addEventListener('click', () => {
    start();
    const firstCard = cards[0];
    if (firstCard) firstCard.el.focus({ preventScroll: true });
  });
  $('close').addEventListener('click', () => {
    if (ctx && typeof ctx.close === 'function') ctx.close();
  });

  // -------------------------------------------------------------------------

  function start() {
    for (const t of timers) clearTimeout(t);
    timers.clear();
    for (const a of box.getAnimations({ subtree: true })) {
      if (!(typeof CSSAnimation !== 'undefined' && a instanceof CSSAnimation) && !(typeof CSSTransition !== 'undefined' && a instanceof CSSTransition)) a.cancel();
    }
    busy = false;
    first = null;
    second = null;
    turns = 0;
    misses = 0;
    swaps = 0;
    found = 0;
    inAir = 0;
    swapDue = false;
    hung.forEach((h) => {
      h.mit.remove();
      h.peg.remove();
    });
    hung = [];
    fx.textContent = '';
    end.hidden = true;
    end.classList.remove('is-on');
    box.classList.remove('is-ended');
    lineEl.classList.remove('is-cheer');
    const deck = buildDeck(level);
    pairs = deck.length / 2;
    deal(deck);
    paintTurns();
    say(level === 2 ? LINES.start2(elf) : LINES.start1, '');
    layout();
  }

  start();

  return {
    destroy() {
      dead = true;
      for (const t of timers) clearTimeout(t);
      timers.clear();
      cancelAnimationFrame(frame);
      ro.disconnect();
      for (const a of box.getAnimations({ subtree: true })) a.cancel();
      box.remove();
    },
  };
}
