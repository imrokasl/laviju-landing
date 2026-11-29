// Pėdsakai sniege: a farmyard seen from above after fresh snow, at the blue hour
// (the door of December 12). In the night every animal walked from the crumbs under
// the bird feeder to its own hiding place and left its own true trail. The elf asks
// who hid where; the child follows that trail and taps the place it ends at.
// Five yards (3, 3, 4, 4, 5 trails); in the last one tiny floury boots lead to the
// biscuit tin on the porch.

const NS = 'adv-pedsakai';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const r3 = (n) => Math.round(n * 1000) / 1000;

// a small seeded random generator (mulberry32): a yard is the same yard every time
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

function mix(...parts) {
  let h = 0x9E3779B9;
  for (const p of parts) {
    h = Math.imul(h ^ (p >>> 0), 2654435761);
    h ^= h >>> 15;
  }
  return h >>> 0;
}

function shuffled(list, rand) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ---------------------------------------------------------------------------
// The prints. One unit is the size of one print; the animal walks toward -y.
// `out` is the dent the foot pressed in, `det` the toes and pads at its bottom,
// `line` strokes (a crow's toes).
// ---------------------------------------------------------------------------

function ell(cx, cy, rx, ry, deg = 0) {
  const a = (deg * Math.PI) / 180;
  const dx = Math.cos(a) * rx;
  const dy = Math.sin(a) * rx;
  return `M${r3(cx - dx)} ${r3(cy - dy)}A${rx} ${ry} ${deg} 1 1 ${r3(cx + dx)} ${r3(cy + dy)}A${rx} ${ry} ${deg} 1 1 ${r3(cx - dx)} ${r3(cy - dy)}Z`;
}
const dot = (cx, cy, r) => ell(cx, cy, r, r);

const SHAPES = {
  fox: {
    out: ell(0, -0.02, 0.36, 0.53),
    det: [
      'M-0.18 0.17Q0 0.07 0.18 0.17Q0.19 0.31 0 0.36Q-0.19 0.31 -0.18 0.17Z',
      ell(-0.21, -0.04, 0.085, 0.125, -12), ell(0.21, -0.04, 0.085, 0.125, 12),
      ell(-0.08, -0.27, 0.08, 0.125, -4), ell(0.08, -0.27, 0.08, 0.125, 4),
      dot(-0.085, -0.46, 0.045), dot(0.085, -0.46, 0.045), dot(-0.26, -0.21, 0.038), dot(0.26, -0.21, 0.038),
    ].join(''),
  },
  cat: {
    out: ell(0, 0, 0.45, 0.43),
    det: [
      'M-0.23 0.11Q-0.21 -0.02 0 -0.02Q0.21 -0.02 0.23 0.11Q0.25 0.29 0.12 0.31Q0.05 0.25 0 0.31Q-0.05 0.25 -0.12 0.31Q-0.25 0.29 -0.23 0.11Z',
      dot(-0.3, -0.12, 0.095), dot(-0.11, -0.3, 0.1), dot(0.11, -0.3, 0.1), dot(0.3, -0.12, 0.095),
    ].join(''),
  },
  dog: {
    out: ell(0, -0.03, 0.5, 0.6),
    det: [
      'M-0.27 0.19Q-0.23 0.02 0 0Q0.23 0.02 0.27 0.19Q0.25 0.4 0 0.42Q-0.25 0.4 -0.27 0.19Z',
      ell(-0.33, -0.12, 0.11, 0.15, -22), ell(-0.12, -0.34, 0.11, 0.155, -6),
      ell(0.12, -0.34, 0.11, 0.155, 6), ell(0.33, -0.12, 0.11, 0.15, 22),
      dot(-0.42, -0.31, 0.05), dot(-0.15, -0.56, 0.05), dot(0.15, -0.56, 0.05), dot(0.42, -0.31, 0.05),
    ].join(''),
  },
  hareHind: {
    out: ell(0, 0, 0.26, 0.64),
    det: 'M0 0.5Q-0.17 0.4 -0.17 0Q-0.17 -0.46 0 -0.53Q0.17 -0.46 0.17 0Q0.17 0.4 0 0.5Z',
  },
  hareFront: { out: ell(0, 0, 0.22, 0.27), det: ell(0, 0.01, 0.15, 0.19) },
  sqHind: {
    out: ell(0, -0.02, 0.26, 0.38),
    det: [ell(0, 0.1, 0.15, 0.17), dot(-0.17, -0.15, 0.056), dot(-0.06, -0.27, 0.056), dot(0.06, -0.27, 0.056), dot(0.17, -0.15, 0.056)].join(''),
  },
  sqFront: { out: ell(0, 0, 0.17, 0.2), det: [ell(0, 0.05, 0.1, 0.11), dot(-0.09, -0.1, 0.045), dot(0.09, -0.1, 0.045)].join('') },
  deer: {
    out: 'M0 -0.53C0.12 -0.42 0.36 -0.12 0.32 0.2C0.29 0.42 0.12 0.48 0 0.42C-0.12 0.48 -0.29 0.42 -0.32 0.2C-0.36 -0.12 -0.12 -0.42 0 -0.53Z',
    det: 'M-0.04 -0.46C-0.14 -0.35 -0.29 -0.1 -0.27 0.18C-0.25 0.37 -0.13 0.42 -0.045 0.36ZM0.04 -0.46C0.14 -0.35 0.29 -0.1 0.27 0.18C0.25 0.37 0.13 0.42 0.045 0.36Z',
  },
  crow: { out: dot(0, 0.04, 0.11), line: 'M0 0.04L0 -0.56M0 0.04L-0.31 -0.4M0 0.04L0.31 -0.4M0 0.04L0 0.44', lw: 0.125 },
  mouse: { out: dot(0, 0, 0.2), det: dot(0, 0, 0.135) },
  boot: {
    out: 'M0 -0.5C0.2 -0.5 0.23 -0.3 0.21 -0.1C0.19 0.03 0.15 0.08 0.14 0.13L-0.14 0.13C-0.15 0.08 -0.19 0.03 -0.21 -0.1C-0.23 -0.3 -0.2 -0.5 0 -0.5ZM-0.14 0.22L0.14 0.22Q0.16 0.47 0 0.48Q-0.16 0.47 -0.14 0.22Z',
    det: 'M0 -0.42C0.14 -0.42 0.16 -0.27 0.15 -0.1C0.14 0.01 0.11 0.05 0.1 0.08L-0.1 0.08C-0.11 0.05 -0.14 0.01 -0.15 -0.1C-0.16 -0.27 -0.14 -0.42 0 -0.42ZM-0.1 0.26L0.1 0.26Q0.11 0.42 0 0.42Q-0.11 0.42 -0.1 0.26Z',
  },
};

// the brush of a crow's wings where it took off (one side; mirrored for the other)
const WING = Array.from({ length: 6 }, (_, k) => `M0.22 ${r3(-0.12 + k * 0.17)}Q${r3(0.7 - k * 0.04)} ${r3(-0.5 + k * 0.2)} ${r3(1.3 - k * 0.08)} ${r3(-0.62 + k * 0.33)}`).join('');

// How each animal moves: one cycle of prints, [shape, along, lateral, turn°]
// (along and lateral in print units, forward and to the right of the trail).
const GAITS = {
  kiskis: { cycle: 4.6, wob: 4, prints: [['hareFront', 0, -0.12], ['hareFront', 0.72, 0.1], ['hareHind', 1.85, -0.4], ['hareHind', 1.85, 0.4]] },
  lape: { cycle: 2.3, wob: 3, prints: [['fox', 0, 0.05], ['fox', 1.15, -0.05]] },
  kate: { cycle: 1.75, wob: 3, prints: [['cat', 0, 0.09], ['cat', 0.875, -0.09]] },
  suo: { cycle: 2.7, wob: 15, jit: 0.13, prints: [['dog', 0, 0.44, -6], ['dog', 1.35, -0.44, 6]] },
  vovere: { cycle: 3.7, wob: 5, prints: [['sqFront', 0, -0.16], ['sqFront', 0.08, 0.16], ['sqHind', 0.95, -0.4], ['sqHind', 0.95, 0.4]] },
  stirna: { cycle: 3.4, wob: 4, prints: [['deer', 0, 0.08], ['deer', 1.7, -0.08]] },
  varna: { cycle: 1.65, wob: 6, wings: true, prints: [['crow', 0, 0.28, -9], ['crow', 0.82, -0.28, 9]] },
  pele: { cycle: 0.95, wob: 0, tail: true, prints: [['mouse', 0, -0.23], ['mouse', 0.12, 0.23]] },
  elf: { cycle: 1.4, wob: 4, flour: true, prints: [['boot', 0, 0.22, -7], ['boot', 0.7, -0.22, 7]] },
};

// ---------------------------------------------------------------------------
// The animals and their words
// ---------------------------------------------------------------------------

const ANIMALS = {
  kiskis: {
    name: 'Kiškis', nom: 'kiškis', gen: 'kiškio', pic: 25,
    who: 'Čia kiškis! Jo pėdsakas – dvi mažos pėdos ir dvi ilgos.',
    fact: 'Kiškis šuoliuoja: ilgosios užpakalinės pėdos nusileidžia priekyje.',
  },
  lape: {
    name: 'Lapė', nom: 'lapė', gen: 'lapės', pic: 26,
    who: 'Čia lapė! Jos pėdos siaurutės, vienoje eilutėje.',
    fact: 'Lapė deda pėdas į vieną eilutę – lyg eitų lynu.',
  },
  kate: {
    name: 'Katė', nom: 'katė', gen: 'katės', pic: 27,
    who: 'Čia katė! Jos pėdos apvalios ir be nagų.',
    fact: 'Katė vaikšto įtraukusi nagus, todėl pėdsake jų nesimato.',
  },
  suo: {
    name: 'Šuo', nom: 'šuo', gen: 'šuns', pic: 28,
    who: 'Čia šuo! Jo pėdos didelės, su nagais, ir eina zigzagu.',
    fact: 'Šuo nagų neįtraukia – jie matyti pėdsake. Ir bėga zigzagu!',
  },
  vovere: {
    name: 'Voverė', nom: 'voverė', gen: 'voverės', pic: 29,
    who: 'Čia voverė! Jos pėdsakai visada veda prie medžio.',
    fact: 'Voverė šuoliuoja nuo medžio prie medžio. Pėdos baigiasi prie kamieno!',
  },
  stirna: {
    name: 'Stirna', nom: 'stirna', gen: 'stirnos', pic: 30,
    who: 'Čia stirna! Jos pėdsakas – lyg perskelta širdelė.',
    fact: 'Stirnos koja – dvi kanopėlės, todėl pėdsakas lyg perskelta širdelė.',
  },
  varna: {
    name: 'Varna', nom: 'varna', gen: 'varnos', pic: 31,
    who: 'Čia varna! Trys pirštai į priekį, vienas – atgal.',
    fact: 'Varnos pėdoje trys pirštai žiūri į priekį, o vienas – atgal.',
  },
  pele: {
    name: 'Pelė', nom: 'pelė', gen: 'pelės', pic: 32,
    who: 'Čia pelė! Mažyčiai taškeliai ir uodegos brūkšnelis.',
    fact: 'Pelė tokia lengva, kad lieka tik taškeliai ir uodegos brūkšnelis.',
  },
};
const ANIMAL_KEYS = Object.keys(ANIMALS);
// what to look for, under the name on the print card (where there is room)
const LOOKS = {
  kiskis: 'Dvi mažos pėdos ir dvi ilgos',
  lape: 'Siauros pėdutės vienoje eilutėje',
  kate: 'Apvalios pėdutės be nagų',
  suo: 'Didelės pėdos su nagais, zigzagu',
  vovere: 'Ketvertukai, vedantys prie medžio',
  stirna: 'Lyg perskelta širdelė',
  varna: 'Trys pirštai į priekį, vienas atgal',
  pele: 'Taškeliai ir uodegos brūkšnelis',
  elf: 'Mažyčiai ir miltuoti!',
};
// trails a small child mixes up: not in the same yard in the first two rounds
const ALIKE = [['lape', 'kate'], ['lape', 'suo'], ['kate', 'suo'], ['kiskis', 'vovere'], ['pele', 'varna']];
const alike = (a, b) => ALIKE.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

const ROUNDS = [3, 3, 4, 4, 5];
const PRAISE = ['Radai!', 'Taip!', 'Teisingai!', 'Šaunu!'];
const INTRO = [
  (q) => `Naktį kieme kažkas vaikščiojo! ${q}`,
  (q) => `Naujas kiemas! ${q}`,
  (q) => `Čia pėdų daugiau. ${q}`,
  (q) => `Sek akimis ar pirštu. ${q}`,
  (q) => `Paskutinis kiemas! ${q}`,
];

// ---------------------------------------------------------------------------
// The hiding places, drawn as things of a winter yard at a slight tilt
// (viewBox 0 0 100 100, standing on the snow at y ≈ 90). `cap` is the snow on
// top: it jumps when the place opens.
// ---------------------------------------------------------------------------

const SNOW = '#FFFFFF';
const SNOW_SH = '#C3D3EE';
const capFill = (d) => `<path d="${d}" fill="${SNOW_SH}" transform="translate(0 2.6)"/><path d="${d}" fill="${SNOW}"/>`;
const capLine = (d, w) => `<path d="${d}" fill="none" stroke="${SNOW_SH}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 2.4)"/>`
  + `<path d="${d}" fill="none" stroke="${SNOW}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const drift = (w) => capFill(`M${50 - w} 93Q${50 - w * 0.55} 85.5 50 87Q${50 + w * 0.55} 85.5 ${50 + w} 93Q50 97.5 ${50 - w} 93Z`);
// a snow crescent lying on top of something round
const crest = (cx, cy, r) => capFill(`M${r3(cx - r * 0.86)} ${r3(cy - r * 0.42)}Q${r3(cx - r * 0.92)} ${r3(cy - r * 1.24)} ${cx} ${r3(cy - r * 1.2)}Q${r3(cx + r * 0.92)} ${r3(cy - r * 1.24)} ${r3(cx + r * 0.86)} ${r3(cy - r * 0.42)}Q${r3(cx + r * 0.42)} ${r3(cy - r * 0.78)} ${cx} ${r3(cy - r * 0.74)}Q${r3(cx - r * 0.42)} ${r3(cy - r * 0.78)} ${r3(cx - r * 0.86)} ${r3(cy - r * 0.42)}Z`);

function logEnd(cx, cy, r) {
  const i = r - 2.6;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#5A381D"/>`
    + `<circle cx="${cx - 0.5}" cy="${cy - 0.5}" r="${i}" fill="#E4B77E"/>`
    + `<circle cx="${cx - 0.5}" cy="${cy - 0.5}" r="${r3(i * 0.62)}" fill="none" stroke="#C48D52" stroke-width="1.4"/>`
    + `<circle cx="${cx - 0.5}" cy="${cy - 0.5}" r="${r3(i * 0.24)}" fill="#B07A43"/>`
    + `<path d="M${r3(cx - i * 0.86)} ${r3(cy - i * 0.3)}A${i} ${i} 0 0 1 ${r3(cx - i * 0.3)} ${r3(cy - i * 0.86)}" fill="none" stroke="#F7DDB2" stroke-width="1.6" stroke-linecap="round"/>`;
}

function tier(ya, yb, hw, light, dark) {
  const d = `M50 ${ya}L${50 + hw} ${yb}Q${r3(50 + hw * 0.62)} ${yb + 4.5} ${r3(50 + hw * 0.34)} ${yb + 1}Q${r3(50 + hw * 0.12)} ${yb + 5} 50 ${yb + 2}Q${r3(50 - hw * 0.12)} ${yb + 5} ${r3(50 - hw * 0.34)} ${yb + 1}Q${r3(50 - hw * 0.62)} ${yb + 4.5} ${50 - hw} ${yb}Z`;
  const half = `M50 ${ya}L${50 + hw} ${yb}Q${r3(50 + hw * 0.62)} ${yb + 4.5} ${r3(50 + hw * 0.34)} ${yb + 1}Q${r3(50 + hw * 0.12)} ${yb + 5} 50 ${yb + 2}Z`;
  return `<path d="${d}" fill="${light}"/><path d="${half}" fill="${dark}"/>`;
}

function tierSnow(ya, yb, hw, full) {
  const h = yb - ya;
  let s = '';
  if (full) {
    const y1 = ya + h * 0.52;
    s += capFill(`M50 ${ya - 1.5}L${r3(50 + hw * 0.56)} ${r3(y1)}Q${r3(50 + hw * 0.32)} ${r3(y1 - 4)} ${r3(50 + hw * 0.16)} ${r3(y1 + 0.5)}Q50 ${r3(y1 - 4.5)} ${r3(50 - hw * 0.16)} ${r3(y1 + 0.5)}Q${r3(50 - hw * 0.32)} ${r3(y1 - 4)} ${r3(50 - hw * 0.56)} ${r3(y1)}Z`);
  }
  for (const side of [-1, 1]) {
    const x = 50 + side * hw * 0.74;
    const y = ya + h * 0.74;
    s += `<ellipse cx="${r3(x)}" cy="${r3(y + 1.6)}" rx="7.5" ry="3" fill="${SNOW_SH}" transform="rotate(${r3(side * 38)} ${r3(x)} ${r3(y)})"/>`
      + `<ellipse cx="${r3(x)}" cy="${r3(y)}" rx="7.5" ry="3" fill="${SNOW}" transform="rotate(${r3(side * 38)} ${r3(x)} ${r3(y)})"/>`;
  }
  return s;
}

function snowBall(cx, cy, r) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#C6D6F0"/>`
    + `<circle cx="${cx - r * 0.1}" cy="${cy - r * 0.12}" r="${r * 0.9}" fill="${SNOW}"/>`
    + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#AFC3E6" stroke-width="1.1"/>`;
}

const PLACE_ART = {
  malkos: {
    body: '<path d="M10 90V58Q10 44 22 42H78Q90 44 90 58V90Z" fill="#6B4324"/>'
      + logEnd(25, 77, 12.5) + logEnd(50, 77, 12.5) + logEnd(75, 77, 12.5)
      + logEnd(37.5, 55.5, 12.5) + logEnd(62.5, 55.5, 12.5) + logEnd(50, 34.5, 12)
      + drift(46),
    cap: crest(50, 34.5, 12) + capFill('M10 50Q11 42 20 42Q26 41 27 46Q20 45 15 49Q12 50 10 50Z') + capFill('M90 50Q89 42 80 42Q74 41 73 46Q80 45 85 49Q88 50 90 50Z'),
  },
  buda: {
    body: '<path d="M20 91V54L50 30L80 54V91Z" fill="#C68F58"/>'
      + '<path d="M50 30L80 54V91H50Z" fill="#9A6534" opacity=".25"/>'
      + '<path d="M30 46V91M40 38V91M50 31V91M60 38V91M70 46V91" stroke="#8E5C30" stroke-width="1.3" opacity=".5"/>'
      + '<path d="M36.5 91V72A13.5 13.5 0 0 1 63.5 72V91Z" fill="#8C5A2E"/>'
      + '<path d="M39.5 91V72.5A10.5 10.5 0 0 1 60.5 72.5V91Z" fill="#2B2541"/>'
      + '<path d="M12 59L50 24L88 59" fill="none" stroke="#9E2B41" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>'
      + '<path d="M14.5 54.5L50 22L85.5 54.5" fill="none" stroke="#C64A5F" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>'
      + '<path d="M47 45.5Q50 42 53 45.5Q50 49.5 47 45.5Z" fill="#EDBE4E"/>'
      + drift(44),
    cap: capLine('M13 52.5L50 18.5L87 52.5', 7) + capFill('M9 57Q9 51 14 51Q17 55 13 59Q10 59 9 57Z') + capFill('M91 57Q91 51 86 51Q83 55 87 59Q90 59 91 57Z'),
  },
  egle: {
    body: '<rect x="45" y="82" width="10" height="11" rx="2" fill="#6B4423"/>'
      + tier(44, 84, 37, '#2C6D53', '#1C5040') + tier(26, 64, 29, '#317559', '#1F5643') + tier(7, 43, 19.5, '#38805F', '#225B46')
      + drift(34),
    cap: tierSnow(44, 84, 37, false) + tierSnow(26, 64, 29, false) + tierSnow(7, 43, 19.5, true),
  },
  senis: {
    body: '<path d="M37 47L22 37M25 39.5L19 38.5M63 47L78 36M75 38.5L80 32.5" stroke="#6B4423" stroke-width="2.4" stroke-linecap="round" fill="none"/>'
      + snowBall(50, 73, 19) + snowBall(50, 47, 14) + snowBall(50, 26, 10.5)
      + '<circle cx="46" cy="24.5" r="1.7" fill="#2B2A3A"/><circle cx="54" cy="24.5" r="1.7" fill="#2B2A3A"/>'
      + '<path d="M50 27.2L62.5 29.6L50 30.8Z" fill="#E77B2D"/>'
      + '<circle cx="46.2" cy="32" r=".95" fill="#2B2A3A"/><circle cx="50" cy="33.2" r=".95" fill="#2B2A3A"/><circle cx="53.8" cy="32" r=".95" fill="#2B2A3A"/>'
      + '<path d="M38.5 36.5Q50 41.5 61.5 36.5L62 41Q50 46.5 38 41Z" fill="#B3324A"/>'
      + '<path d="M55 41.5L59 54L53.5 53.5L51.5 42.5Z" fill="#9E2B41"/>'
      + '<circle cx="50" cy="49" r="1.6" fill="#2B2A3A"/><circle cx="50" cy="55" r="1.6" fill="#2B2A3A"/>'
      + drift(36),
    cap: '<path d="M41.5 18.4L43.6 8H56.4L58.5 18.4Z" fill="#3C62AE"/><path d="M50 8H56.4L58.5 18.4H52Z" fill="#2D4C8C" opacity=".6"/>'
      + '<rect x="39.5" y="17.2" width="21" height="3.4" rx="1.2" fill="#2D4C8C"/>'
      + capFill('M42.6 9Q50 3.4 57.4 9Q50 10.6 42.6 9Z'),
  },
  darzine: {
    body: '<rect x="7" y="28" width="86" height="64" fill="#A8384B"/>'
      + '<path d="M16 30V92M25 30V92M75 30V92M84 30V92" stroke="#7E2537" stroke-width="1.3" opacity=".5"/>'
      + '<rect x="3" y="21" width="94" height="10" rx="2" fill="#5A3A27"/>'
      + '<rect x="22.5" y="39.5" width="55" height="53" fill="#F1E2C8"/>'
      + '<rect x="25.5" y="42.5" width="24" height="50" fill="#8E2A3D"/><rect x="50.5" y="42.5" width="24" height="50" fill="#8E2A3D"/>'
      + '<path d="M25.5 42.5L49.5 92.5M49.5 42.5L25.5 92.5M50.5 42.5L74.5 92.5M74.5 42.5L50.5 92.5M25.5 67.5H49.5M50.5 67.5H74.5" stroke="#F1E2C8" stroke-width="2.8"/>'
      + '<circle cx="46.5" cy="67.5" r="1.8" fill="#3A2A2A"/><circle cx="53.5" cy="67.5" r="1.8" fill="#3A2A2A"/>'
      + '<path d="M18 31L20 38L22 31ZM62 31L64 40L66 31ZM82 31L83.5 36L85 31Z" fill="#E6EEFA"/>'
      + drift(46),
    cap: capFill('M2 23Q2 14 12 15Q30 11 50 13Q70 11 88 15Q98 14 98 23Q92 26 86 24Q82 29 77 25Q70 27 64 25Q58 28 52 25Q45 27 40 25Q33 28 28 25Q22 27 17 24Q9 27 2 23Z'),
  },
  roges: {
    body: '<rect x="9" y="30" width="9" height="62" rx="2" fill="#8C5D33"/><rect x="82" y="30" width="9" height="62" rx="2" fill="#8C5D33"/>'
      + '<rect x="4" y="44" width="92" height="6" rx="2" fill="#B07D4B"/><rect x="4" y="68" width="92" height="6" rx="2" fill="#B07D4B"/>'
      + capFill('M4 45Q20 40.5 50 42Q80 40.5 96 45Q50 47 4 45Z') + capFill('M4 69Q20 64.5 50 66Q80 64.5 96 69Q50 71 4 69Z')
      + '<g transform="rotate(-9 50 70)">'
      + '<rect x="31" y="40" width="38" height="8" rx="2" fill="#A97543"/><rect x="31" y="38" width="38" height="8" rx="2" fill="#DDAA6A"/>'
      + '<rect x="31" y="54" width="38" height="8" rx="2" fill="#A97543"/><rect x="31" y="52" width="38" height="8" rx="2" fill="#DDAA6A"/>'
      + '<rect x="31" y="68" width="38" height="8" rx="2" fill="#A97543"/><rect x="31" y="66" width="38" height="8" rx="2" fill="#DDAA6A"/>'
      + '<rect x="31" y="82" width="38" height="7" rx="2" fill="#A97543"/><rect x="31" y="80" width="38" height="7" rx="2" fill="#DDAA6A"/>'
      + '<path d="M33 93V34Q33 21 44 24M67 93V34Q67 21 56 24" fill="none" stroke="#8E2236" stroke-width="5.4" stroke-linecap="round" transform="translate(1 1)"/>'
      + '<path d="M33 93V34Q33 21 44 24M67 93V34Q67 21 56 24" fill="none" stroke="#C23A50" stroke-width="5" stroke-linecap="round"/>'
      + '</g>'
      + drift(46),
    cap: capFill('M8 31Q8 24.5 13.5 24.5Q19 24.5 19 31Q13.5 29.5 8 31Z') + capFill('M81 31Q81 24.5 86.5 24.5Q92 24.5 92 31Q86.5 29.5 81 31Z')
      + '<g transform="rotate(-9 50 70)">' + capFill('M31 39Q34 33 42 34.5Q50 32 58 34.5Q66 33 69 39Q50 41 31 39Z') + '</g>',
  },
  statine: {
    body: '<path d="M26 31Q19 61 26 91H74Q81 61 74 31Z" fill="#A46B37"/>'
      + '<path d="M62 31Q70 61 64 91H74Q81 61 74 31Z" fill="#7E4C22" opacity=".55"/>'
      + '<path d="M30 33Q25 61 30 89H36Q31 61 35 33Z" fill="#C98F55" opacity=".7"/>'
      + '<path d="M41 31Q38 61 41 91M50 31V91M59 31Q62 61 59 91" stroke="#6F4220" stroke-width="1.2" opacity=".5" fill="none"/>'
      + '<path d="M23.5 41Q50 45 76.5 41V47Q50 51 23.5 47Z" fill="#4D5568"/><path d="M23.5 75Q50 79 76.5 75V81Q50 85 23.5 81Z" fill="#4D5568"/>'
      + '<path d="M24 42.2Q50 46 76 42.2" stroke="#8D97AE" stroke-width="1.2" fill="none"/><path d="M24 76.2Q50 80 76 76.2" stroke="#8D97AE" stroke-width="1.2" fill="none"/>'
      + '<ellipse cx="50" cy="31" rx="24" ry="6.5" fill="#7A4A22"/><ellipse cx="50" cy="31.5" rx="20" ry="4.6" fill="#94602F"/>'
      + drift(36),
    cap: capFill('M25 31Q26 21 38 21Q44 14 52 15Q62 15 64 21Q75 21 75 31Q63 35.5 50 35.5Q37 35.5 25 31Z'),
  },
  kupeta: {
    body: '<rect x="48.4" y="3" width="3.2" height="30" rx="1.4" fill="#7A5130"/>'
      + '<path d="M12 91Q9 44 50 27Q91 44 88 91Z" fill="#DDAE56"/>'
      + '<path d="M62 31Q90 46 88 91H70Q78 56 62 31Z" fill="#B98A35" opacity=".5"/>'
      + '<path d="M22 86Q20 60 34 44M32 88Q30 62 42 40M46 90Q44 62 50 36M58 89Q60 62 56 38M70 88Q72 62 63 42M80 86Q82 64 72 46" stroke="#B5852F" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".75"/>'
      + '<path d="M27 84Q25 64 36 50M39 88Q37 66 45 48M52 88Q52 68 52 50" stroke="#F3D58C" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".8"/>'
      + drift(44),
    cap: capFill('M21 54Q24 34 50 27Q76 34 79 54Q73 50 67 54Q62 48 56 52Q50 47 44 52Q38 48 33 54Q27 50 21 54Z'),
  },
  landa: {
    body: '<rect x="3" y="40" width="94" height="6" fill="#8A5A33"/><rect x="3" y="66" width="94" height="6" fill="#8A5A33"/>'
      + Array.from({ length: 7 }, (_, i) => {
        const x = 6 + i * 12.6;
        return `<path d="M${r3(x)} 92V30L${r3(x + 5.3)} 23L${r3(x + 10.6)} 30V92Z" fill="${i % 2 ? '#B07B48' : '#C08A55'}"/>`;
      }).join('')
      + '<path d="M27 93Q27 63.5 50 62.5Q73 63.5 73 93Z" fill="#FFFFFF"/>'
      + '<path d="M31 93Q31 70 50 68Q69 70 69 93Z" fill="#26304F"/><path d="M36 93Q37 76 50 74Q63 76 64 93Z" fill="#141B33"/>'
      + drift(46),
    cap: Array.from({ length: 7 }, (_, i) => {
      const x = 6 + i * 12.6;
      return capFill(`M${r3(x - 0.8)} 31Q${r3(x + 5.3)} 19 ${r3(x + 11.4)} 31Q${r3(x + 5.3)} 28.5 ${r3(x - 0.8)} 31Z`);
    }).join(''),
  },
  dezute: {
    body: '<ellipse cx="50" cy="86" rx="30" ry="5" fill="#8C5D33" opacity=".35"/>'
      + '<rect x="27" y="46" width="46" height="40" rx="5" fill="#2F57A3"/>'
      + '<rect x="61" y="46" width="12" height="40" rx="5" fill="#1E3F82" opacity=".6"/>'
      + '<rect x="30" y="49" width="4" height="34" rx="2" fill="#6F92D6" opacity=".7"/>'
      + '<rect x="27" y="54" width="46" height="6" fill="#EDBE4E"/><rect x="27" y="74" width="46" height="4" fill="#EDBE4E"/>'
      + '<path d="M50 61.5l2.4 4.8 5.3.8-3.8 3.7.9 5.3-4.8-2.5-4.8 2.5.9-5.3-3.8-3.7 5.3-.8z" fill="#F9E29A"/>'
      + '<circle cx="20" cy="84" r="1.6" fill="#FFF8E6"/><circle cx="79" cy="82" r="1.3" fill="#FFF8E6"/><circle cx="74" cy="88" r="1.8" fill="#FFF8E6"/><circle cx="25" cy="89" r="1.2" fill="#FFF8E6"/><circle cx="83" cy="88" r="1" fill="#FFF8E6"/>',
    cap: '<g class="adv-pedsakai__lid"><rect x="24.5" y="39" width="51" height="10" rx="3.5" fill="#3C62AE"/><rect x="24.5" y="39" width="51" height="3.4" rx="1.7" fill="#7A9ADB"/>'
      + '<rect x="45" y="35.5" width="10" height="4.5" rx="2" fill="#EDBE4E"/>'
      + '<circle cx="36" cy="38.6" r="2.2" fill="#E4B77E"/><circle cx="34.6" cy="38" r=".6" fill="#8A5A33"/><circle cx="37.4" cy="39" r=".6" fill="#8A5A33"/></g>',
  },
};

const PLACES = {
  malkos: 'Malkų rietuvė',
  buda: 'Šuns būda',
  egle: 'Eglė',
  senis: 'Sniego senis',
  darzine: 'Daržinės durys',
  roges: 'Rogės prie tvoros',
  statine: 'Statinė',
  kupeta: 'Šieno kupeta',
  landa: 'Landa po tvora',
  dezute: 'Sausainių dėžutė',
};
const PLACE_KEYS = Object.keys(PLACES).filter((k) => k !== 'dezute');

function placeSVG(kind) {
  const art = PLACE_ART[kind];
  return `<svg class="${NS}__obj" viewBox="0 0 100 100" aria-hidden="true" focusable="false">`
    + `<g class="${NS}__body">${art.body}</g><g class="${NS}__cap">${art.cap}</g></svg>`;
}

// the bird feeder in the middle of the yard, with a bullfinch on its tray
const FEEDER = `<svg class="${NS}__feedsvg" viewBox="0 0 100 110" aria-hidden="true" focusable="false">`
  + capFill('M28 106Q39 99 50 100Q61 99 72 106Q50 111 28 106Z')
  + '<rect x="46" y="52" width="8" height="54" rx="2" fill="#7A5130"/><rect x="47.5" y="54" width="2" height="50" rx="1" fill="#A47447"/>'
  + '<rect x="24" y="31" width="3.6" height="21" fill="#8C5D33"/><rect x="72.4" y="31" width="3.6" height="21" fill="#8C5D33"/>'
  + '<rect x="19" y="49" width="62" height="8" rx="2" fill="#B98450"/><rect x="19" y="54.5" width="62" height="3" rx="1.5" fill="#8C5D33"/>'
  + '<circle cx="58" cy="48.6" r="1.4" fill="#E2B65A"/><circle cx="63" cy="48" r="1.2" fill="#6B4423"/><circle cx="67" cy="48.8" r="1.3" fill="#E2B65A"/><circle cx="54" cy="48.4" r="1" fill="#6B4423"/><circle cx="71" cy="48.3" r="1" fill="#F3D58C"/>'
  + '<path d="M13 35L50 12L87 35Z" fill="#9E2B41"/><path d="M50 12L87 35H50Z" fill="#7E2034" opacity=".5"/>'
  + capFill('M11 34Q13 27 21 27L48 10Q50 9 52 10L79 27Q87 27 89 34Q81 31 75 33L50 17.5L25 33Q19 31 11 34Z')
  + `<g class="${NS}__bird"><ellipse cx="38" cy="44.5" rx="6" ry="4.4" fill="#6E7484"/>`
  + '<ellipse cx="34" cy="46" rx="4.8" ry="3.9" fill="#D9534F"/><path d="M40 43.2Q44 43 46 45.6L41 45.8Z" fill="#2B2A3A"/>'
  + '<path d="M36.5 42.8Q40 41.6 42.5 43.2" stroke="#FFFFFF" stroke-width="1.2" fill="none" stroke-linecap="round"/>'
  + '<circle cx="31" cy="41" r="3.6" fill="#22232E"/><path d="M27.6 40.6L25.4 41.6L27.7 42.3Z" fill="#3A3A44"/>'
  + '<circle cx="30" cy="40.3" r=".7" fill="#FFFFFF"/></g>'
  + '</svg>';

// a short piece of trail, drawn large (the print card and the guest book)
function trackSVG(kind) {
  const g = GAITS[kind];
  const list = [];
  for (let k = 0; k < 6; k += 1) {
    for (const [shape, a, l, turn = 0] of g.prints) {
      const at = k * g.cycle + a;
      if (at <= 2.36) list.push({ shape, at, l, turn });
    }
  }
  const top = Math.max(...list.map((p) => p.at));
  let rim = '';
  let body = '';
  for (const p of list) {
    const x = r3(p.l);
    const y = r3(top / 2 - p.at);
    const sh = SHAPES[p.shape];
    rim += `<path d="${sh.out}" transform="translate(${r3(x + 0.035)} ${r3(y + 0.075)}) rotate(${p.turn})"/>`;
    body += `<g transform="translate(${x} ${y}) rotate(${p.turn})"><path class="${NS}__dent" d="${sh.out}"/>`
      + (sh.det ? `<path class="${NS}__toe" d="${sh.det}"/>` : '')
      + (sh.line ? `<path class="${NS}__claw" d="${sh.line}" stroke-width="${sh.lw}"/>` : '')
      + '</g>';
  }
  let extra = '';
  if (g.tail) extra += `<path class="${NS}__tail" d="M0 ${r3(top / 2 + 0.55)}C0.1 ${r3(top / 4)} -0.1 0.2 0 -0.2S0.1 ${r3(-top / 4)} 0 ${r3(-top / 2 - 0.55)}"/>`;
  if (g.flour) {
    const fr = rng(7);
    for (let i = 0; i < 26; i += 1) extra += `<circle class="${NS}__flour" cx="${r3((fr() - 0.5) * 1.6)}" cy="${r3((fr() - 0.5) * 3.1)}" r="${r3(0.025 + fr() * 0.05)}"/>`;
  }
  return `<svg class="${NS}__track" viewBox="-1.25 -1.75 2.5 3.5" aria-hidden="true" focusable="false">`
    + `<g class="${NS}__rim">${rim}</g>${g.tail ? extra : ''}${body}${g.flour ? extra : ''}</svg>`;
}

// ---------------------------------------------------------------------------
// A yard: where the places stand and where the trails run. Worked out in yard
// units (the short side is 1000) for the shape the yard has on this screen, so
// an upright phone and a phone on its side each get a yard laid out for them.
// ---------------------------------------------------------------------------

const U = 38; // one print, in yard units (the largest a print is ever drawn)
const PR = 85; // half a hiding place
const FENCE = 30; // the fence, from the edge
const RING = 112; // where the trails leave the crumbs, from the feeder
const DSEP = 2.9 * U; // two trails never come closer than this, except where they cross

function yardFrame(bucket) {
  const Wn = bucket >= 1 ? Math.round(1000 * bucket) : 1000;
  const Hn = bucket >= 1 ? 1000 : Math.round(1000 / bucket);
  const hb = Math.max(Hn * 0.11, 120);
  return { Wn, Hn, hb, C: { x: Wn / 2, y: hb + (Hn - hb) * 0.5 }, porch: { x: Wn / 2, y: hb + PR * 0.66, nx: 0, ny: 1 } };
}

function slotsOf(F) {
  const { Wn, Hn, hb } = F;
  const m = FENCE + PR + 16;
  const top = hb + PR + 22;
  const bottom = Hn - m;
  const raw = [];
  const line = (x0, y0, x1, y1, nx, ny) => {
    const n = Math.max(2, Math.floor(Math.hypot(x1 - x0, y1 - y0) / 255) + 1);
    for (let i = 0; i < n; i += 1) raw.push({ x: lerp(x0, x1, i / (n - 1)), y: lerp(y0, y1, i / (n - 1)), nx, ny });
  };
  line(m, top, m, bottom, 1, 0);
  line(Wn - m, top, Wn - m, bottom, -1, 0);
  line(m, bottom, Wn - m, bottom, 0, -1);
  line(m, top, Wn - m, top, 0, 1);
  const out = [];
  for (const s of raw) {
    if (Math.abs(s.x - Wn / 2) < 250 && s.y < top + 10) continue; // the porch
    const twin = out.find((o) => Math.hypot(o.x - s.x, o.y - s.y) < 215);
    if (twin) {
      // a corner: the trail comes in on the diagonal
      twin.nx += s.nx;
      twin.ny += s.ny;
      continue;
    }
    out.push({ ...s });
  }
  for (const s of out) {
    const l = Math.hypot(s.nx, s.ny) || 1;
    s.nx /= l;
    s.ny /= l;
  }
  return out;
}

// the same line with its points at an even spacing
function resample(pts, step) {
  const out = [{ x: pts[0].x, y: pts[0].y }];
  let carry = 0;
  for (let i = 1; i < pts.length; i += 1) {
    let ax = pts[i - 1].x;
    let ay = pts[i - 1].y;
    const bx = pts[i].x;
    const by = pts[i].y;
    let seg = Math.hypot(bx - ax, by - ay);
    while (seg > 0 && carry + seg >= step) {
      const t = (step - carry) / seg;
      ax += (bx - ax) * t;
      ay += (by - ay) * t;
      out.push({ x: ax, y: ay });
      seg = Math.hypot(bx - ax, by - ay);
      carry = 0;
    }
    carry += seg;
  }
  const end = pts[pts.length - 1];
  if (carry > step * 0.3) out.push({ x: end.x, y: end.y });
  return out;
}

function buildTrail(F, slot, angle, rand, bends) {
  const { C } = F;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const s0 = { x: C.x + dx * RING, y: C.y + dy * RING };
  // the last steps come in from the yard, straight at the place
  const tl = Math.hypot(C.x - slot.x, C.y - slot.y) || 1;
  let ax = slot.nx * 0.6 + ((C.x - slot.x) / tl) * 0.4;
  let ay = slot.ny * 0.6 + ((C.y - slot.y) / tl) * 0.4;
  const al = Math.hypot(ax, ay) || 1;
  ax /= al;
  ay /= al;
  const e0 = { x: slot.x + ax * PR * 0.92, y: slot.y + ay * PR * 0.92 };
  const l0 = Math.hypot(e0.x - s0.x, e0.y - s0.y) || 1;
  // a smooth curve that leaves the crumbs outward and reaches the place head-on…
  const p1 = { x: s0.x + dx * l0 * 0.4, y: s0.y + dy * l0 * 0.4 };
  const p2 = { x: e0.x + ax * l0 * 0.34, y: e0.y + ay * l0 * 0.34 };
  const raw = [];
  const steps = Math.ceil(l0 / 5) + 10;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const m = 1 - t;
    const a = m * m * m;
    const b = 3 * m * m * t;
    const c = 3 * m * t * t;
    const d = t * t * t;
    raw.push({ x: a * s0.x + b * p1.x + c * p2.x + d * e0.x, y: a * s0.y + b * p1.y + c * p2.y + d * e0.y });
  }
  const base = resample(raw, 6);
  // …and wanders a little on the way: two or three gentle bends
  const n = base.length - 1;
  const amp = (0.05 + rand() * 0.06) * n * 6 * (rand() < 0.5 ? -1 : 1);
  const phase = (rand() - 0.5) * 0.4;
  const out = base.map((p, i) => {
    const s = i / n;
    const q = base[Math.min(i + 1, n)];
    const o = base[Math.max(i - 1, 0)];
    const tx = q.x - o.x;
    const ty = q.y - o.y;
    const ln = Math.hypot(tx, ty) || 1;
    const w = amp * Math.sin(Math.PI * s) * Math.sin(Math.PI * bends * s + phase);
    return { x: p.x - (ty / ln) * w, y: p.y + (tx / ln) * w };
  });
  return resample(out, 12);
}

function crossAt(a, b, c, d) {
  const rx = b.x - a.x;
  const ry = b.y - a.y;
  const sx = d.x - c.x;
  const sy = d.y - c.y;
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / den;
  const u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  const cos = Math.abs((rx * sx + ry * sy) / (Math.hypot(rx, ry) * Math.hypot(sx, sy)));
  return { x: a.x + rx * t, y: a.y + ry * t, cos };
}

// How fair is a yard? Counts what is wrong with it (0 = a good yard).
function judge(F, trails, asked, from = 0) {
  const { Wn, Hn, hb, C } = F;
  const lo = FENCE + 34;
  let bad = 0;
  let crossings = 0;
  let askedCross = false;
  for (const t of trails.slice(from)) {
    let out = false;
    let near = false;
    let crumbs = false;
    let turn = 0;
    t.pts.forEach((p, i) => {
      if (p.x < lo || p.x > Wn - lo || p.y < hb + 26 || p.y > Hn - lo) out = true;
      if (i > 14 && Math.hypot(p.x - C.x, p.y - C.y) < RING - 4) crumbs = true;
      for (const o of trails) {
        if (o === t) continue;
        if (Math.hypot(p.x - o.place.x, p.y - o.place.y) < PR + 1.2 * U) near = true;
      }
      if (t.who !== 'elf' && Math.hypot(p.x - F.porch.x, p.y - F.porch.y) < PR + U) near = true;
      if (i >= 2 && i % 2 === 0) {
        const a = Math.atan2(p.y - t.pts[i - 2].y, p.x - t.pts[i - 2].x);
        if (i >= 4) {
          let d = Math.abs(a - t.lastA);
          if (d > Math.PI) d = TAU - d;
          if (d > 0.62) bad += 1; // a sharp corner
          turn += d;
        }
        t.lastA = a;
      }
    });
    bad += (out ? 1 : 0) + (near ? 1 : 0) + (crumbs ? 1 : 0) + (turn > 3.8 ? 1 : 0)
      // long enough to show the gait at least twice
      + (t.pts.length * 12 < Math.max(200, GAITS[t.who].cycle * U * 1.9) ? 1 : 0);
    t.coarse = t.pts.filter((_, i) => i % 2 === 0 || i === t.pts.length - 1);
  }
  for (let i = 0; i < trails.length; i += 1) {
    for (let j = Math.max(i + 1, from); j < trails.length; j += 1) {
      const A = trails[i].coarse;
      const B = trails[j].coarse;
      const xs = [];
      for (let a = 1; a < A.length; a += 1) {
        for (let b = 1; b < B.length; b += 1) {
          const x = crossAt(A[a - 1], A[a], B[b - 1], B[b]);
          if (x) xs.push(x);
        }
      }
      if (xs.length > 1) bad += 2;
      for (const x of xs) {
        if (x.cos > 0.77) bad += 1; // too flat a crossing
        if (Math.hypot(x.x - C.x, x.y - C.y) < RING + 70) bad += 1;
        if (trails.some((t) => Math.hypot(x.x - t.place.x, x.y - t.place.y) < PR + 110)) bad += 1;
      }
      if (xs.length && (trails[i].who === asked || trails[j].who === asked)) askedCross = true;
      crossings += xs.length;
      let along = false;
      for (const p of A) {
        if (along) break;
        for (const q of B) {
          if (Math.abs(p.x - q.x) > DSEP || Math.abs(p.y - q.y) > DSEP) continue;
          if (Math.hypot(p.x - q.x, p.y - q.y) >= DSEP) continue;
          // among the crumbs every trail begins close to the others
          if (Math.hypot(p.x - C.x, p.y - C.y) < RING + 70 && Math.hypot(q.x - C.x, q.y - C.y) < RING + 70) continue;
          if (xs.some((x) => Math.hypot(p.x - x.x, p.y - x.y) < DSEP * 1.7)) continue;
          along = true;
          break;
        }
      }
      if (along) bad += 1;
    }
  }
  return { bad, crossings, askedCross };
}

// The whole game's plan, from one seed: who walks in which yard, who is asked
// about and where everybody hides.
function planGame(seed) {
  const rand = rng(mix(seed, 1));
  const asked = shuffled(ANIMAL_KEYS, rand).slice(0, ROUNDS.length);
  const seen = new Set();
  return ROUNDS.map((n, r) => {
    const q = asked[r];
    const order = shuffled(ANIMAL_KEYS.filter((k) => k !== q), rand).sort((a, b) => Number(seen.has(a)) - Number(seen.has(b)));
    const pick = [q];
    // from the third yard on, a look-alike trail walks next to the asked one
    if (r >= 2) {
      const twin = order.find((k) => alike(k, q));
      if (twin) pick.push(twin);
    }
    for (const k of order) {
      if (pick.length >= n) break;
      if (pick.includes(k) || (r < 2 && pick.some((p) => alike(p, k)))) continue;
      pick.push(k);
    }
    for (const k of order) if (pick.length < n && !pick.includes(k)) pick.push(k);
    pick.forEach((k) => seen.add(k));
    // the spruce belongs to the squirrel alone: a trail that ends at a tree is always hers
    const pool = shuffled(PLACE_KEYS.filter((k) => k !== 'egle'), rand);
    const placeOf = {};
    for (const a of pick) placeOf[a] = a === 'vovere' ? 'egle' : pool.shift();
    return { index: r, asked: q, animals: shuffled(pick, rand), placeOf, elf: r === ROUNDS.length - 1, seed: mix(seed, 100 + r), geo: new Map() };
  });
}

const WANT = [[1, 2], [1, 2], [1, 3], [2, 4], [2, 5]];

// where the places stand and the trails run in one yard, for one shape of yard
// (a generator, so that the next yard can be worked out in small slices)
function* yardSolver(round, bucket) {
  const F = yardFrame(bucket);
  const slots = slotsOf(F);
  const rand = rng(mix(round.seed, Math.round(bucket * 100)));
  const who = round.elf ? [...round.animals, 'elf'] : round.animals.slice();
  const n = round.animals.length;
  const want = WANT[round.index];
  let best = null;
  for (let attempt = 0; attempt < 900; attempt += 1) {
    if (attempt % 12 === 11) yield;
    const strict = attempt < 260;
    const spots = [];
    const gap = attempt < 600 ? 265 : 230;
    const pool = shuffled(slots, rand);
    while (spots.length < n) {
      const ok = pool.filter((s) => !spots.includes(s) && spots.every((c) => Math.hypot(c.x - s.x, c.y - s.y) >= gap));
      if (!ok.length) break;
      // of three candidates, the one farthest from the places already taken:
      // the hiding places spread round the whole yard
      let pickS = ok[0];
      let far = -1;
      for (const s of ok.slice(0, 3)) {
        const d = Math.min(Math.hypot(s.x - F.porch.x, s.y - F.porch.y), ...spots.map((c) => Math.hypot(c.x - s.x, c.y - s.y)));
        if (d > far) {
          far = d;
          pickS = s;
        }
      }
      spots.push(pickS);
    }
    if (spots.length < n) continue;
    const ends = who.map((w, i) => (w === 'elf' ? F.porch : spots[i]));
    // every trail leaves the crumbs roughly toward its place, the starts pushed
    // apart round the feeder; the bends on the way make the crossings
    const m = who.length;
    const angles = ends.map((e) => Math.atan2(e.y - F.C.y, e.x - F.C.x) + (rand() - 0.5) * 0.5);
    const rank = who.map((_, i) => i).sort((a, b) => angles[a] - angles[b]);
    const need = Math.min((TAU / m) * 0.92, 1.1);
    for (let pass = 0; pass < 24; pass += 1) {
      for (let r = 0; r < m; r += 1) {
        const a = rank[r];
        const b = rank[(r + 1) % m];
        let d = angles[b] - angles[a];
        if (r === m - 1) d += TAU;
        if (d < need) {
          angles[a] -= (need - d) / 2;
          angles[b] += (need - d) / 2;
        }
      }
    }
    // a few neighbours trade their starts: each trade is one crossing on the way
    const swaps = Math.min(m - 1, want[0] + Math.floor(rand() * (want[1] - want[0] + 1)));
    for (let s = 0; s < swaps; s += 1) {
      const r = Math.floor(rand() * m);
      const a = rank[r];
      const b = rank[(r + 1) % m];
      [angles[a], angles[b]] = [angles[b], angles[a]];
    }
    // the animals first; the elf's boots (last yard) find their way afterwards
    // through the start kept free for them
    const trails = round.animals.map((w, i) => ({ who: w, place: ends[i], pts: buildTrail(F, ends[i], angles[i], rand, rand() < 0.55 ? 2 : 3) }));
    const res = judge(F, trails, round.asked);
    let score = res.bad * 10;
    const soft = strict ? 10 : 2;
    if (res.crossings < want[0]) score += (want[0] - res.crossings) * soft;
    if (res.crossings > want[1]) score += (res.crossings - want[1]) * soft;
    if (n >= 3 && !res.askedCross) score += soft;
    const good = score === 0 || (!strict && !res.bad && res.crossings > 0);
    if (round.elf && (good || !best || score + 10 < best.score)) {
      let elf = null;
      for (let k = 0; k < (good ? 90 : 12); k += 1) {
        const angle = angles[n] + (k < 12 ? 0 : (rand() - 0.5) * (k < 50 ? 0.7 : 2));
        const t = { who: 'elf', place: F.porch, pts: buildTrail(F, F.porch, angle, rand, rand() < 0.5 ? 2 : 3) };
        const bad = judge(F, [...trails, t], round.asked, trails.length).bad;
        if (!elf || bad < elf.bad) elf = { bad, t };
        if (!bad) break;
      }
      score += elf.bad * 10;
      trails.push(elf.t);
    }
    if (!best || score < best.score) best = { score, trails, crossings: res.crossings };
    if (good && score < 10) break;
  }
  const trails = best.trails;
  const geo = {
    F,
    score: best.score,
    crossings: best.crossings,
    trails: trails.map((t) => ({ who: t.who, pts: t.pts, place: { x: t.place.x, y: t.place.y } })),
  };
  if (!round.geo.has(bucket)) round.geo.set(bucket, geo);
  return round.geo.get(bucket);
}

function yardGeometry(round, bucket) {
  if (round.geo.has(bucket)) return round.geo.get(bucket);
  const it = yardSolver(round, bucket);
  let step = it.next();
  while (!step.done) step = it.next();
  return step.value;
}

// ---------------------------------------------------------------------------
// Drawing the yard (canvas, in CSS pixels of the yard)
// ---------------------------------------------------------------------------

const PATHS = {};
function pathOf(shape) {
  if (!PATHS[shape]) {
    const s = SHAPES[shape];
    PATHS[shape] = { out: new Path2D(s.out), det: s.det ? new Path2D(s.det) : null, line: s.line ? new Path2D(s.line) : null };
  }
  return PATHS[shape];
}
let wingPath = null;

// prints are pressed into the snow: a light rim below, a blue dent, deeper toes
const LOOK_SNOW = { rim: 'rgba(255,255,255,0.95)', dent: 'rgba(112,145,210,0.4)', det: 'rgba(46,80,160,0.66)', flour: true };
const LOOK_GOLD = { rim: 'rgba(255,250,228,0.95)', dent: 'rgba(240,186,62,0.72)', det: 'rgba(146,88,0,0.9)', flour: false, halo: true };

function disc(c, x, y, r) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

// a trail in pixels, finely sampled, with the distance walked at every point
function pxTrail(pts, s) {
  const dense = resample(pts.map((p) => ({ x: p.x * s, y: p.y * s })), 2);
  const cum = [0];
  for (let i = 1; i < dense.length; i += 1) cum.push(cum[i - 1] + Math.hypot(dense[i].x - dense[i - 1].x, dense[i].y - dense[i - 1].y));
  return { dense, cum, len: cum[cum.length - 1] };
}

function at(tr, s) {
  const { cum, dense } = tr;
  let lo = 0;
  let hi = cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= s) lo = mid;
    else hi = mid;
  }
  const t = clamp((s - cum[lo]) / ((cum[hi] - cum[lo]) || 1), 0, 1);
  const i0 = Math.max(0, lo - 3);
  const i1 = Math.min(dense.length - 1, hi + 3);
  let tx = dense[i1].x - dense[i0].x;
  let ty = dense[i1].y - dense[i0].y;
  const l = Math.hypot(tx, ty) || 1;
  tx /= l;
  ty /= l;
  return { x: lerp(dense[lo].x, dense[hi].x, t), y: lerp(dense[lo].y, dense[hi].y, t), tx, ty };
}

// the prints along one trail, at the gait of whoever walked it
function stampsFor(who, tr, u, seed) {
  const g = GAITS[who];
  const rand = rng(seed);
  const prints = [];
  const end = tr.len - 0.35 * u;
  const jit = g.jit || 0.03;
  for (let k = 0; k < 400; k += 1) {
    const base = 0.5 * u + k * g.cycle * u;
    if (base > end) break;
    for (const [shape, a, l, turn = 0] of g.prints) {
      const s = base + a * u;
      if (s > end) continue;
      const q = at(tr, s);
      const lat = (l + (rand() - 0.5) * 2 * jit) * u;
      const fwd = (rand() - 0.5) * 2 * jit * u;
      const ang = Math.atan2(q.ty, q.tx) + Math.PI / 2 + ((turn + (rand() - 0.5) * 2 * g.wob) * Math.PI) / 180;
      const p = { shape, s, x: q.x - q.ty * lat + q.tx * fwd, y: q.y + q.tx * lat + q.ty * fwd, ang };
      if (g.flour) p.flour = Array.from({ length: 8 }, () => [(rand() - 0.5) * 1.4 * u, (rand() - 0.5) * 1.4 * u, (0.035 + rand() * 0.05) * u]);
      prints.push(p);
    }
  }
  prints.sort((a, b) => a.s - b.s);
  const extra = { tail: null, wings: null };
  if (g.wings) {
    const q = at(tr, Math.max(0, tr.len - 0.05 * u));
    extra.wings = { x: q.x, y: q.y, ang: Math.atan2(q.ty, q.tx) + Math.PI / 2, s: tr.len };
  }
  if (g.tail) {
    extra.tail = [];
    for (let s = 0.35 * u; s <= end + 0.2 * u; s += 0.22 * u) {
      const q = at(tr, s);
      const w = Math.sin(s / (0.85 * u)) * 0.07 * u;
      extra.tail.push({ x: q.x - q.ty * w, y: q.y + q.tx * w, s });
    }
  }
  return { prints, extra };
}

function drawPrint(c, p, u, look) {
  const P = pathOf(p.shape);
  const sh = SHAPES[p.shape];
  if (look.halo) {
    const r = u * 1.1;
    const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, 'rgba(255,212,104,0.5)');
    g.addColorStop(1, 'rgba(255,212,104,0)');
    c.fillStyle = g;
    c.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  }
  c.save();
  c.translate(p.x + u * 0.035, p.y + u * 0.08);
  c.rotate(p.ang);
  c.scale(u, u);
  c.fillStyle = look.rim;
  c.fill(P.out);
  if (P.line) {
    c.strokeStyle = look.rim;
    c.lineWidth = sh.lw;
    c.lineCap = 'round';
    c.stroke(P.line);
  }
  c.restore();
  c.save();
  c.translate(p.x, p.y);
  c.rotate(p.ang);
  c.scale(u, u);
  c.fillStyle = look.dent;
  c.fill(P.out);
  if (P.det) {
    c.fillStyle = look.det;
    c.fill(P.det);
  }
  if (P.line) {
    c.strokeStyle = look.det;
    c.lineWidth = sh.lw;
    c.lineCap = 'round';
    c.stroke(P.line);
  }
  c.restore();
  if (p.flour && look.flour) {
    for (const [dx, dy, r] of p.flour) {
      c.fillStyle = 'rgba(150,120,80,0.32)';
      disc(c, p.x + dx + r * 0.4, p.y + dy + r * 0.7, r);
      c.fillStyle = '#FFFAEE';
      disc(c, p.x + dx, p.y + dy, r);
    }
  }
}

function drawWings(c, w, u, look) {
  if (!wingPath) wingPath = new Path2D(WING);
  for (const [dx, dy, color] of [[u * 0.03, u * 0.07, look.rim], [0, 0, look.dent]]) {
    c.save();
    c.translate(w.x + dx, w.y + dy);
    c.rotate(w.ang);
    c.scale(u, u);
    c.strokeStyle = color;
    c.lineWidth = 0.1;
    c.lineCap = 'round';
    c.stroke(wingPath);
    c.scale(-1, 1);
    c.stroke(wingPath);
    c.restore();
  }
}

// a piece of a mouse's tail line, from point i0 to i1
function drawTail(c, pts, i0, i1, u, look) {
  if (i1 - i0 < 1) return;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const [dx, dy, color, w] of [[u * 0.02, u * 0.05, look.rim, 0.09], [0, 0, look.det, 0.07]]) {
    c.beginPath();
    c.moveTo(pts[i0].x + dx, pts[i0].y + dy);
    for (let i = i0 + 1; i <= i1; i += 1) c.lineTo(pts[i].x + dx, pts[i].y + dy);
    c.strokeStyle = color;
    c.lineWidth = w * u;
    c.stroke();
  }
}

// One trail drawn up to `upto` (pixels walked); `state` remembers what is done.
function drawTrailUpTo(c, t, upto, u, look, state) {
  const { prints, extra } = t.stamps;
  while (state.i < prints.length && prints[state.i].s <= upto) {
    drawPrint(c, prints[state.i], u, look);
    state.i += 1;
  }
  if (extra.tail) {
    let j = state.tail || 0;
    while (j + 1 < extra.tail.length && extra.tail[j + 1].s <= upto) j += 1;
    if (j > (state.tail || 0)) drawTail(c, extra.tail, state.tail || 0, j, u, look);
    state.tail = j;
  }
  if (extra.wings && !state.wings && upto >= extra.wings.s) {
    drawWings(c, extra.wings, u, look);
    state.wings = true;
  }
  return state.i >= prints.length && (!extra.wings || state.wings);
}

// The yard itself: snow at the blue hour, the house with lit windows at the top,
// the fence, long blue shadows, crumbs under the feeder.
function drawYard(c, v) {
  const { W, H, s, F, u, p } = v;
  const rand = rng(v.seed);
  const hb = F.hb * s;
  const fm = FENCE * s;
  // snow
  let g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#E2EBF8');
  g.addColorStop(0.45, '#EEF3FB');
  g.addColorStop(1, '#DCE6F5');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  // soft drifts and hollows
  for (let i = 0; i < 14; i += 1) {
    const x = rand() * W;
    const y = hb + rand() * (H - hb);
    const r = (0.12 + rand() * 0.2) * Math.max(W, H);
    g = c.createRadialGradient(x, y, 0, x, y, r);
    const light = i % 2 === 0;
    g.addColorStop(0, light ? 'rgba(255,255,255,0.55)' : 'rgba(124,154,214,0.12)');
    g.addColorStop(1, light ? 'rgba(255,255,255,0)' : 'rgba(124,154,214,0)');
    c.fillStyle = g;
    c.save();
    c.translate(x, y);
    c.scale(1, 0.55);
    c.translate(-x, -y);
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }
  // the field beyond the fence is a little bluer
  c.fillStyle = 'rgba(96,128,196,0.13)';
  c.fillRect(0, hb, fm, H - hb);
  c.fillRect(W - fm, hb, fm, H - hb);
  c.fillRect(fm, H - fm, W - 2 * fm, fm);
  // a blue vignette
  g = c.createRadialGradient(W / 2, H * 0.58, Math.min(W, H) * 0.3, W / 2, H * 0.58, Math.max(W, H) * 0.78);
  g.addColorStop(0, 'rgba(52,88,159,0)');
  g.addColorStop(1, 'rgba(52,88,159,0.2)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  // warm light from the windows, falling across the snow
  const winW = clamp(W * 0.13, 36, 92);
  for (const wx of v.windows) {
    const top = hb;
    const len = (H - hb) * 0.44;
    const half0 = winW * 0.62;
    const half1 = winW * 1.45;
    g = c.createLinearGradient(0, top, 0, top + len);
    g.addColorStop(0, 'rgba(255,206,112,0.5)');
    g.addColorStop(0.55, 'rgba(255,214,130,0.2)');
    g.addColorStop(1, 'rgba(255,214,130,0)');
    c.fillStyle = g;
    // four panes of light, with the window's cross between them
    const gap = Math.max(2, winW * 0.05);
    const half = (b) => lerp(half0, half1, b);
    for (const side of [-1, 1]) {
      for (const [b0, b1] of [[0, 0.42], [0.47, 1]]) {
        c.beginPath();
        c.moveTo(wx + side * gap, top + len * b0);
        c.lineTo(wx + side * half(b0), top + len * b0);
        c.lineTo(wx + side * half(b1), top + len * b1);
        c.lineTo(wx + side * gap, top + len * b1);
        c.closePath();
        c.fill();
      }
    }
  }
  // sparkles in the snow
  for (let i = 0; i < (W * H) / 900; i += 1) {
    const x = rand() * W;
    const y = hb + rand() * (H - hb);
    c.fillStyle = rand() < 0.65 ? 'rgba(255,255,255,0.95)' : 'rgba(124,154,214,0.4)';
    disc(c, x, y, 0.6 + rand() * 0.8);
  }
  // long blue shadows of the things standing in the yard
  const shadow = (x, y, w, long) => {
    c.save();
    c.translate(x, y);
    c.rotate(0.3);
    c.scale(1, 0.26);
    g = c.createRadialGradient(long * 0.35, 0, 0, long * 0.35, 0, long);
    g.addColorStop(0, 'rgba(40,72,148,0.3)');
    g.addColorStop(1, 'rgba(40,72,148,0)');
    c.fillStyle = g;
    c.fillRect(-long, -long, long * 2.7, long * 2);
    c.restore();
    c.save();
    c.translate(x, y);
    c.scale(1, 0.24);
    g = c.createRadialGradient(0, 0, 0, 0, 0, w);
    g.addColorStop(0, 'rgba(36,64,135,0.34)');
    g.addColorStop(1, 'rgba(36,64,135,0)');
    c.fillStyle = g;
    c.fillRect(-w, -w, w * 2, w * 2);
    c.restore();
  };
  for (const pl of v.places) if (pl.shown) shadow(pl.x, pl.y + p * 0.4, p * 0.48, p * 0.95);
  shadow(v.C.x, v.C.y + p * 0.17, p * 0.3, p * 0.8);
  // crumbs and seeds under the feeder
  const crumb = ['#C9934F', '#8A5A33', '#E7C27A', '#B07A43', '#5E3B1F'];
  for (let i = 0; i < 46; i += 1) {
    const a = rand() * TAU;
    const r = (0.25 + rand() * 0.75) * RING * s * 0.95;
    const x = v.C.x + Math.cos(a) * r;
    const y = v.C.y + Math.sin(a) * r * 0.85 + p * 0.05;
    c.fillStyle = 'rgba(52,88,159,0.25)';
    disc(c, x + 0.6, y + 0.9, 1.1 + rand() * 1.1);
    c.fillStyle = crumb[i % crumb.length];
    disc(c, x, y, Math.max(1, u * (0.07 + rand() * 0.07)));
  }
  drawFence(c, v);
  drawHouse(c, v);
}

function drawFence(c, v) {
  const { W, H, s, F, u } = v;
  const fm = FENCE * s;
  const top = F.hb * s + 4;
  const rail = Math.max(2.2, u * 0.2);
  const off = Math.max(3, u * 0.3);
  const runs = [
    [fm, top, fm, H - fm],
    [W - fm, top, W - fm, H - fm],
    [fm, H - fm, W - fm, H - fm],
  ];
  c.lineCap = 'round';
  for (const [x0, y0, x1, y1] of runs) {
    const along = x0 === x1 ? [1, 0] : [0, 1];
    for (const [d, color, w] of [[2.5, 'rgba(40,72,148,0.22)', rail * 1.5], [0, '#A3714A', rail]]) {
      for (const k of [-1, 1]) {
        c.beginPath();
        c.moveTo(x0 + along[0] * off * k + d, y0 + along[1] * off * k + d);
        c.lineTo(x1 + along[0] * off * k + d, y1 + along[1] * off * k + d);
        c.strokeStyle = color;
        c.lineWidth = w;
        c.stroke();
      }
    }
    // snow lying on the rails
    c.strokeStyle = 'rgba(255,255,255,0.85)';
    c.lineWidth = rail * 0.45;
    for (const k of [-1, 1]) {
      c.beginPath();
      c.moveTo(x0 + along[0] * off * k - 0.6, y0 + along[1] * off * k - 0.8);
      c.lineTo(x1 + along[0] * off * k - 0.6, y1 + along[1] * off * k - 0.8);
      c.stroke();
    }
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(2, Math.round(len / clamp(u * 3.2, 30, 58)));
    const ps = Math.max(6, u * 0.62);
    for (let i = 0; i <= n; i += 1) {
      const x = lerp(x0, x1, i / n);
      const y = lerp(y0, y1, i / n);
      c.fillStyle = 'rgba(40,72,148,0.25)';
      c.beginPath();
      c.roundRect(x - ps / 2 + 2, y - ps / 2 + 3, ps, ps, ps * 0.25);
      c.fill();
      c.fillStyle = '#8C5D33';
      c.beginPath();
      c.roundRect(x - ps / 2, y - ps / 2, ps, ps, ps * 0.25);
      c.fill();
      c.fillStyle = '#FFFFFF';
      disc(c, x - ps * 0.08, y - ps * 0.12, ps * 0.36);
    }
  }
}

function drawHouse(c, v) {
  const { W, s, F, u } = v;
  const hb = F.hb * s;
  const roof = hb * 0.36;
  const wallTop = roof * 0.7;
  // the log wall
  c.fillStyle = '#6A4126';
  c.fillRect(0, wallTop, W, hb - wallTop);
  const logH = Math.max(7, (hb - roof) / 4.4);
  let k = 0;
  for (let y = roof; y < hb + logH; y += logH) {
    c.fillStyle = k % 2 ? '#7C4D2C' : '#86562F';
    c.beginPath();
    c.roundRect(-4, y + 0.8, W + 8, logH - 1.6, logH / 2);
    c.fill();
    c.fillStyle = 'rgba(255,214,160,0.16)';
    c.fillRect(0, y + 1.6, W, Math.max(1.2, logH * 0.16));
    k += 1;
  }
  // the windows, lit from within
  const ww = clamp(W * 0.13, 36, 92);
  const wh = Math.min((hb - roof) * 0.62, ww * 0.85);
  const wy = roof + (hb - roof) * 0.16;
  for (const wx of v.windows) {
    let g = c.createRadialGradient(wx, wy + wh / 2, 0, wx, wy + wh / 2, ww * 1.15);
    g.addColorStop(0, 'rgba(255,214,120,0.55)');
    g.addColorStop(1, 'rgba(255,214,120,0)');
    c.fillStyle = g;
    c.fillRect(wx - ww * 1.2, wy - ww * 0.6, ww * 2.4, wh + ww * 1.2);
    c.fillStyle = '#F1E2C8';
    c.beginPath();
    c.roundRect(wx - ww / 2 - 3, wy - 3, ww + 6, wh + 6, 3);
    c.fill();
    g = c.createLinearGradient(0, wy, 0, wy + wh);
    g.addColorStop(0, '#FFEFB8');
    g.addColorStop(1, '#F2B445');
    c.fillStyle = g;
    c.fillRect(wx - ww / 2, wy, ww, wh);
    // little red curtains
    c.fillStyle = '#B3324A';
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(wx + (side * ww) / 2, wy);
      c.lineTo(wx + side * ww * 0.22, wy);
      c.quadraticCurveTo(wx + side * ww * 0.36, wy + wh * 0.5, wx + (side * ww) / 2, wy + wh * 0.62);
      c.closePath();
      c.fill();
    }
    c.fillStyle = '#F1E2C8';
    c.fillRect(wx - 1.5, wy, 3, wh);
    c.fillRect(wx - ww / 2, wy + wh * 0.45 - 1.5, ww, 3);
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.roundRect(wx - ww / 2 - 6, wy + wh + 2, ww + 12, Math.max(4, u * 0.36), 3);
    c.fill();
  }
  // the door with a wreath, and the porch steps in front of it
  const dx = v.porch.x;
  const dw = clamp(W * 0.085, 30, 62);
  const dh = (hb - roof) * 0.9;
  c.fillStyle = '#4E3020';
  c.fillRect(dx - dw / 2 - 3, hb - dh - 3, dw + 6, dh + 3);
  c.fillStyle = '#6B4423';
  c.fillRect(dx - dw / 2, hb - dh, dw, dh);
  c.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 1; i < 4; i += 1) c.fillRect(dx - dw / 2 + (dw * i) / 4 - 0.6, hb - dh, 1.2, dh);
  const wr = dw * 0.24;
  c.lineWidth = wr * 0.55;
  c.strokeStyle = '#2C6D53';
  c.beginPath();
  c.arc(dx, hb - dh * 0.68, wr, 0, TAU);
  c.stroke();
  c.fillStyle = '#B3324A';
  disc(c, dx, hb - dh * 0.68 + wr, wr * 0.32);
  for (const [bx, by] of [[0.7, -0.5], [-0.75, -0.2], [0.2, 0.85], [-0.4, 0.8]]) disc(c, dx + bx * wr, hb - dh * 0.68 + by * wr, wr * 0.14);
  const sw = dw * 1.9;
  const sh = Math.max(8, u * 0.75);
  for (let i = 0; i < 2; i += 1) {
    const w = sw + i * dw * 0.5;
    const y = hb - 2 + i * sh;
    c.fillStyle = 'rgba(40,72,148,0.25)';
    c.fillRect(dx - w / 2 + 3, y + 3, w, sh);
    c.fillStyle = i ? '#A87444' : '#B98450';
    c.beginPath();
    c.roundRect(dx - w / 2, y, w, sh, 3);
    c.fill();
    c.fillStyle = '#D6A96F';
    c.fillRect(dx - w / 2 + 2, y, w - 4, Math.max(1.5, sh * 0.2));
    c.fillStyle = '#FFFFFF';
    for (const ex of [dx - w / 2 + sh * 0.55, dx + w / 2 - sh * 0.55]) {
      c.beginPath();
      c.ellipse(ex, y + sh * 0.12, sh * 0.6, sh * 0.2, 0, 0, TAU);
      c.fill();
    }
  }
  // the snowy roof edge, with icicles and a string of lights
  let g = c.createLinearGradient(0, 0, 0, roof);
  g.addColorStop(0, '#C9D8F0');
  g.addColorStop(1, '#FFFFFF');
  c.fillStyle = 'rgba(40,72,148,0.3)';
  c.fillRect(0, roof - 2, W, 6);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(W, 0);
  c.lineTo(W, roof);
  const bumps = Math.max(6, Math.round(W / 46));
  for (let i = bumps; i >= 0; i -= 1) {
    const x = (W * i) / bumps;
    c.quadraticCurveTo(x + W / bumps / 2, roof + roof * 0.16, x, roof);
  }
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(214,227,246,0.95)';
  const rand = rng(v.seed + 5);
  for (let x = 10; x < W; x += 16 + rand() * 30) {
    const l = roof * (0.12 + rand() * 0.3);
    c.beginPath();
    c.moveTo(x - 2.5, roof + 1);
    c.lineTo(x, roof + l);
    c.lineTo(x + 2.5, roof + 1);
    c.fill();
  }
  const bulbs = ['#F9E29A', '#E8556B', '#8FB4F2', '#F9E29A', '#7FD1A8'];
  const step = clamp(W / 22, 18, 34);
  c.strokeStyle = 'rgba(40,40,60,0.5)';
  c.lineWidth = 1;
  c.beginPath();
  for (let x = 0; x <= W; x += step / 2) c.lineTo(x, roof + 3 + Math.sin(x / step * Math.PI) * 2.5);
  c.stroke();
  let n = 0;
  for (let x = step / 2; x < W; x += step) {
    const y = roof + 5.5;
    const col = bulbs[n % bulbs.length];
    g = c.createRadialGradient(x, y, 0, x, y, 9);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.globalAlpha = 0.45;
    c.fillStyle = g;
    c.fillRect(x - 9, y - 9, 18, 18);
    c.globalAlpha = 1;
    c.fillStyle = col;
    disc(c, x, y, 2.6);
    n += 1;
  }
}

// ---------------------------------------------------------------------------
// The game
// ---------------------------------------------------------------------------

const pick = (list) => list[Math.floor(Math.random() * list.length)];

function px(el, props) {
  for (const [k, val] of Object.entries(props)) el.style.setProperty(k, typeof val === 'number' ? `${Math.round(val * 10) / 10}px` : val);
}

const LENS = '<svg class="adv-pedsakai__lens" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
  + '<circle cx="10" cy="10" r="6.4" fill="#F9E29A" fill-opacity=".35" stroke="currentColor" stroke-width="2.4"/>'
  + '<path d="M14.8 14.8L20.5 20.5" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'
  + '<circle cx="8.3" cy="8.2" r="1.6" fill="#FFFFFF" fill-opacity=".8"/></svg>';

export function mount(root, ctx) {
  const calm = !!(ctx && ctx.reducedMotion);
  const elfName = (ctx && ctx.elfName) || 'Nykštukas';
  const assets = (ctx && ctx.assets) || '/blog/assets/advento-kalendorius/';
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
  const clearTimers = () => {
    for (const t of timers) clearTimeout(t);
    timers.clear();
  };

  const box = document.createElement('div');
  box.className = `${NS}${calm ? ' is-calm' : ''}`;
  box.innerHTML = `<div class="${NS}__sky" aria-hidden="true"></div>`
    + `<div class="${NS}__yard" role="group" aria-label="Kiemas su pėdsakais">`
    + `<canvas class="${NS}__ground" aria-hidden="true"></canvas>`
    + `<canvas class="${NS}__glow" aria-hidden="true"></canvas>`
    + `<div class="${NS}__feeder" aria-hidden="true">${FEEDER}</div>`
    + `<div class="${NS}__places"></div>`
    + `<div class="${NS}__fx" aria-hidden="true"></div>`
    + '</div>'
    + `<canvas class="${NS}__flakes" aria-hidden="true"></canvas>`
    + `<div class="${NS}__panel">`
    + `<div class="${NS}__talk"><span class="${NS}__elfwrap" aria-hidden="true"><img class="${NS}__elf" src="${assets}nykstukas.webp" alt="" decoding="async"></span>`
    + `<p class="${NS}__bubble"></p></div>`
    + `<div class="${NS}__card" aria-hidden="true"><span class="${NS}__trk"></span>`
    + `<span class="${NS}__who"><img class="${NS}__pic" alt="" decoding="async"><b class="${NS}__name"></b></span><span class="${NS}__look"></span></div>`
    + `<div class="${NS}__meta"><span class="${NS}__dots" role="img">${'<i></i>'.repeat(ROUNDS.length)}</span>`
    + `<button type="button" class="${NS}__hint">${LENS}<span>Patark</span></button>`
    + `<button type="button" class="adv-go ${NS}__next" hidden>Kitas kiemas</button></div>`
    + '</div>'
    + `<p class="${NS}__sr" aria-live="polite"></p>`
    + `<div class="${NS}__end" hidden><div class="${NS}__book">`
    + `<h2 class="${NS}__endtitle">Šiąnakt kieme lankėsi:</h2>`
    + `<ul class="${NS}__guests"></ul>`
    + `<p class="${NS}__endline"><img class="${NS}__endelf" src="${assets}nykstukas.webp" alt="" decoding="async"><span></span></p>`
    + `<div class="${NS}__endbtns"><button type="button" class="adv-go ${NS}__again">Dar kartą</button>`
    + `<button type="button" class="${NS}__close">Uždaryti</button></div>`
    + '</div></div>';
  root.append(box);

  const $ = (sel) => box.querySelector(`.${NS}__${sel}`);
  const yardEl = $('yard');
  const ground = $('ground');
  const glowC = $('glow');
  const flakesC = $('flakes');
  const feeder = $('feeder');
  const placesEl = $('places');
  const fx = $('fx');
  const bubble = $('bubble');
  const card = $('card');
  const trk = $('trk');
  const pic = $('pic');
  const nameEl = $('name');
  const lookEl = $('look');
  const dots = $('dots');
  const hintBtn = $('hint');
  const nextBtn = $('next');
  const srEl = $('sr');
  const end = $('end');
  const gctx = ground.getContext('2d');
  const hctx = glowC.getContext('2d');
  const fctx = flakesC.getContext('2d');

  let seed = (Math.random() * 4294967296) >>> 0;
  let plan = planGame(seed);
  let ri = 0;
  let round = null;
  let phase = 'ask';
  let wrong = 0;
  let hinted = false;
  let elfShown = false;
  let doneCalled = false;
  let met = [];
  let places = new Map();
  let geo = null;
  let geoKey = '';
  let bucket = 1.3;
  let v = null;
  let dpr = 1;
  let needSort = false;
  let walk = null;
  let glow = null;
  let states = [];
  let flakes = [];
  let flakeT = 0;
  let raf = 0;
  const preloaded = new Set();

  function say(text, quiet) {
    bubble.textContent = text;
    srEl.textContent = quiet === undefined ? text : quiet;
    if (!calm) {
      bubble.classList.remove('is-new');
      void bubble.offsetWidth;
      bubble.classList.add('is-new');
    }
  }

  function setCard(who) {
    trk.innerHTML = trackSVG(who);
    card.classList.toggle('is-elf', who === 'elf');
    if (who === 'elf') pic.removeAttribute('src');
    else pic.src = `${assets}lipdukai/${ANIMALS[who].pic}.webp`;
    nameEl.textContent = who === 'elf' ? 'Batukai' : ANIMALS[who].name;
    lookEl.textContent = LOOKS[who];
    if (!calm) {
      card.classList.remove('is-new');
      void card.offsetWidth;
      card.classList.add('is-new');
    }
  }

  function paintDots() {
    [...dots.children].forEach((d, i) => {
      d.classList.toggle('is-done', i < ri || (i === ri && phase !== 'ask'));
      d.classList.toggle('is-now', i === ri);
    });
    dots.setAttribute('aria-label', `${ri + 1} kiemas iš ${ROUNDS.length}`);
  }

  function preload(r) {
    if (!r) return;
    for (const a of r.animals) {
      const src = `${assets}lipdukai/${ANIMALS[a].pic}.webp`;
      if (preloaded.has(src)) continue;
      preloaded.add(src);
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    }
  }

  // -------------------------------------------------------------------------
  // Layout by the root's own size: the question card and the elf above the yard
  // on an upright phone, beside it on a phone on its side and on a desktop
  // -------------------------------------------------------------------------

  function fitIn(r) {
    const A = r.w / Math.max(1, r.h);
    let b = Math.round(clamp(A, 0.5, 2.1) * 10) / 10;
    // near-square yards are cramped: they take the nearest good shape instead
    if (b > 0.8 && b < 1.3) b = A < 1.05 ? 0.8 : 1.3;
    let w = r.w;
    let h = r.h;
    if (A > b) w = h * b;
    else h = w / b;
    return { b, x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h };
  }

  function sizeCanvas(c, w, h) {
    const cw = Math.max(1, Math.round(w * dpr));
    const ch = Math.max(1, Math.round(h * dpr));
    if (c.width !== cw) c.width = cw;
    if (c.height !== ch) c.height = ch;
  }

  function layout() {
    const W = box.clientWidth;
    const H = box.clientHeight;
    if (W < 60 || H < 60 || !round) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const pad = clamp(Math.min(W, H) * 0.022, 8, 14);
    const sideW = clamp(W * 0.27, 212, 320);
    const topH = clamp(H * 0.205, 150, 178);
    const side = fitIn({ x: sideW + pad, y: pad, w: W - sideW - pad * 2, h: H - pad * 2 });
    const top = fitIn({ x: pad, y: topH, w: W - pad * 2, h: H - topH - pad });
    const short = (f) => Math.min(f.w, f.h);
    const useTop = short(top) > short(side) * (W / H < 1 ? 0.9 : 1.08);
    const f = useTop ? top : side;
    if (useTop) f.y = topH + Math.min((f.y - topH), pad);
    box.classList.toggle('is-top', useTop);
    box.classList.toggle('is-side', !useTop);
    box.classList.toggle('is-low', !useTop && H < 450);
    const panel = useTop
      ? { x: pad, y: pad * 0.6, w: W - pad * 2, h: f.y - pad * 1.3 }
      : { x: pad, y: pad, w: f.x - pad * 2, h: H - pad * 2 };
    px(box, { '--yx': f.x, '--yy': f.y, '--yw': f.w, '--yh': f.h, '--px': panel.x, '--py': panel.y, '--pw': panel.w, '--ph': panel.h });

    const key = `${ri}:${f.b}`;
    if (key !== geoKey) {
      geo = yardGeometry(round, f.b);
      geoKey = key;
      bucket = f.b;
    }
    const s = f.w / geo.F.Wn;
    const u = clamp(U * s, 9.5, 20);
    const p = clamp(2 * PR * s, 52, 118);
    v = {
      W: f.w, H: f.h, s, F: geo.F, u, p, seed: round.seed,
      C: { x: geo.F.C.x * s, y: geo.F.C.y * s },
      porch: { x: geo.F.porch.x * s, y: geo.F.porch.y * s },
      windows: [f.w * 0.22, f.w * 0.78],
      places: [],
      trails: [],
    };
    geo.trails.forEach((t, i) => {
      const tr = pxTrail(t.pts, s);
      v.trails.push({ who: t.who, tr, stamps: stampsFor(t.who, tr, u, mix(round.seed, i, 77)) });
      const kind = t.who === 'elf' ? 'dezute' : round.placeOf[t.who];
      const x = t.place.x * s;
      const y = t.place.y * s;
      v.places.push({ kind, x, y, shown: t.who !== 'elf' || elfShown });
      const pl = places.get(kind);
      if (pl) {
        pl.x = x;
        pl.y = y;
        px(pl.el, { '--x': x, '--y': y });
        pl.el.style.zIndex = String(10 + Math.round(y));
      }
    });
    px(box, { '--u': u, '--p': p, '--cx': v.C.x, '--cy': v.C.y });
    if (needSort) {
      // the tab order reads the yard like a page: top to bottom, left to right
      needSort = false;
      [...places.values()].sort((a, b) => (Math.abs(a.y - b.y) < p * 0.5 ? a.x - b.x : a.y - b.y)).forEach((pl) => placesEl.append(pl.el));
    }
    sizeCanvas(ground, f.w, f.h);
    sizeCanvas(glowC, f.w, f.h);
    sizeCanvas(flakesC, W, H);
    paintGround();
    paintGlow();
    if (!calm) {
      const want = Math.round(clamp((W * H) / 9000, 24, 110));
      if (flakes.length !== want) {
        flakes = Array.from({ length: want }, () => ({
          x: Math.random() * W, y: Math.random() * H, r: 0.9 + Math.random() * 2.2,
          vy: 0.006 + Math.random() * 0.01, vx: -0.004 + Math.random() * 0.01, ph: Math.random() * TAU, w: 0.6 + Math.random(),
        }));
      }
      flakes.W = W;
      flakes.H = H;
      wake();
    }
  }

  // -------------------------------------------------------------------------
  // Painting: the yard and its prints, the lit trail of a hint, the snowfall
  // -------------------------------------------------------------------------

  const visible = (t) => t.who !== 'elf' || elfShown;

  function walkFrac(now) {
    return walk ? clamp((now - walk.t0) / walk.dur, 0, 1) : 1;
  }

  function walkLen() {
    return Math.max(1, ...v.trails.filter((t) => walk && walk.who.has(t.who)).map((t) => t.tr.len));
  }

  function paintGround() {
    gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gctx.clearRect(0, 0, v.W, v.H);
    drawYard(gctx, v);
    const upto = walkFrac(performance.now()) * walkLen();
    states = v.trails.map(() => ({ i: 0 }));
    v.trails.forEach((t, k) => {
      if (!visible(t)) return;
      drawTrailUpTo(gctx, t, walk && walk.who.has(t.who) ? upto : Infinity, v.u, LOOK_SNOW, states[k]);
    });
  }

  function stepWalk(now) {
    const frac = walkFrac(now);
    const upto = frac * walkLen();
    gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    v.trails.forEach((t, k) => {
      if (walk.who.has(t.who) && visible(t)) drawTrailUpTo(gctx, t, upto, v.u, LOOK_SNOW, states[k]);
    });
    if (frac < 1) return true;
    const done = walk.done;
    walk = null;
    if (done) done();
    return false;
  }

  // the night's walk replayed: prints appear from the feeder outward
  function startWalk(who, dur, done) {
    walk = { who: new Set(who), t0: performance.now(), dur: Math.max(1, dur), done };
    if (calm || dur <= 1) {
      walk.t0 -= walk.dur;
      paintGround();
      walk = null;
      if (done) later(done, 0);
      return;
    }
    paintGround();
    wake();
  }

  function glowTrail() {
    return glow && v.trails.find((t) => t.who === glow.who);
  }

  function paintGlow() {
    hctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    hctx.clearRect(0, 0, v.W, v.H);
    const t = glowTrail();
    if (!t) return;
    glow.state = { i: 0 };
    const frac = calm ? 1 : clamp((performance.now() - glow.t0) / glow.dur, 0, 1);
    drawTrailUpTo(hctx, t, frac * t.tr.len + 0.01, v.u, LOOK_GOLD, glow.state);
  }

  function stepGlow(now) {
    const t = glowTrail();
    if (!t) return false;
    const frac = clamp((now - glow.t0) / glow.dur, 0, 1);
    hctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawTrailUpTo(hctx, t, frac * t.tr.len + 0.01, v.u, LOOK_GOLD, glow.state);
    return frac < 1;
  }

  function startGlow(who) {
    glow = { who, t0: performance.now(), dur: 1900, state: { i: 0 } };
    glowC.classList.remove('is-fading');
    paintGlow();
    if (!calm) wake();
  }

  function stopGlow() {
    glow = null;
    hctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    hctx.clearRect(0, 0, glowC.width, glowC.height);
  }

  function stepFlakes(now) {
    const dt = Math.min(50, now - (flakeT || now));
    flakeT = now;
    const W = flakes.W;
    const H = flakes.H;
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fctx.clearRect(0, 0, W, H);
    fctx.beginPath();
    for (const f of flakes) {
      f.y += f.vy * dt * (0.6 + f.r * 0.5);
      f.x += (f.vx + Math.sin(now / 1400 * f.w + f.ph) * 0.008) * dt;
      if (f.y > H + 6) {
        f.y = -6;
        f.x = Math.random() * W;
      }
      if (f.x > W + 6) f.x = -6;
      if (f.x < -6) f.x = W + 6;
      fctx.moveTo(f.x + 0.5 + f.r + 0.8, f.y + 0.9);
      fctx.arc(f.x + 0.5, f.y + 0.9, f.r + 0.8, 0, TAU);
    }
    fctx.fillStyle = 'rgba(96,128,196,0.3)';
    fctx.fill();
    fctx.beginPath();
    for (const f of flakes) {
      fctx.moveTo(f.x + f.r, f.y);
      fctx.arc(f.x, f.y, f.r, 0, TAU);
    }
    fctx.fillStyle = 'rgba(255,255,255,0.95)';
    fctx.fill();
  }

  function tick(now) {
    raf = 0;
    if (dead || !v) return;
    let again = false;
    if (walk) again = stepWalk(now) || again;
    if (glow && !calm) again = stepGlow(now) || again;
    if (!calm && flakes.length) {
      stepFlakes(now);
      again = true;
    }
    if (again) raf = requestAnimationFrame(tick);
  }

  function wake() {
    if (!raf && !dead && !document.hidden) raf = requestAnimationFrame(tick);
  }

  const onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else {
      flakeT = 0;
      wake();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  let frame = 0;
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(layout);
  });
  ro.observe(box);

  // -------------------------------------------------------------------------
  // The hiding places
  // -------------------------------------------------------------------------

  function buildPlaces() {
    placesEl.textContent = '';
    places = new Map();
    const list = round.animals.map((a) => ({ kind: round.placeOf[a], who: a }));
    if (round.elf) list.push({ kind: 'dezute', who: 'elf' });
    for (const it of list) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `${NS}__place ${NS}__place--${it.kind}`;
      const elf = it.who === 'elf';
      const src = elf ? `${assets}nykstukas.webp` : `${assets}lipdukai/${ANIMALS[it.who].pic}.webp`;
      el.innerHTML = `<span class="${NS}__peek"><img class="${NS}__ani${elf ? ` ${NS}__ani--elf` : ''}" src="${src}" alt="" decoding="async"></span>`
        + placeSVG(it.kind)
        + `<span class="${NS}__tag" aria-hidden="true">${elf ? elfName : ANIMALS[it.who].name}</span>`;
      el.setAttribute('aria-label', PLACES[it.kind]);
      el.dataset.who = it.who;
      if (elf) el.hidden = true;
      el.addEventListener('click', () => onPlace(it.kind));
      placesEl.append(el);
      places.set(it.kind, { ...it, el, open: false, x: 0, y: 0 });
    }
    needSort = true;
  }

  function replay(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function open(pl, how) {
    if (pl.open) {
      replay(pl.el, 'is-bump');
      return;
    }
    pl.open = true;
    pl.el.classList.add('is-open', `is-${how}`);
    // the typed name stays out of the label: labels of buttons may be counted in the site statistics
    const name = pl.who === 'elf' ? 'nykštukas' : ANIMALS[pl.who].nom;
    pl.el.setAttribute('aria-label', `${PLACES[pl.kind]}: čia ${name}`);
    puff(pl);
  }

  function burst(pl, count, cls, spread) {
    const p = v ? v.p : 60;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * TAU + Math.random() * 0.5;
      const d = p * spread * (0.7 + Math.random() * 0.5);
      const el = document.createElement('i');
      el.className = `${NS}__${cls}`;
      px(el, { '--x': pl.x, '--y': pl.y - p * 0.15, '--dx': Math.cos(a) * d, '--dy': Math.sin(a) * d * 0.8 - p * 0.15, '--s': p * (0.07 + Math.random() * 0.07) });
      el.style.setProperty('--d', `${Math.round(Math.random() * 120)}ms`);
      fx.append(el);
      later(() => el.remove(), 1500);
    }
  }

  function puff(pl) {
    if (!calm) burst(pl, 7, 'puff', 0.42);
  }

  function sparkle(pl) {
    if (calm) {
      const ring = document.createElement('i');
      ring.className = `${NS}__ring`;
      px(ring, { '--x': pl.x, '--y': pl.y, '--s': v.p * 1.5 });
      fx.append(ring);
      later(() => ring.remove(), 1600);
      return;
    }
    burst(pl, 12, 'spark', 0.95);
  }

  // -------------------------------------------------------------------------
  // A round: one yard, one question
  // -------------------------------------------------------------------------

  function startRound(i) {
    clearTimers();
    ri = i;
    round = plan[i];
    phase = 'ask';
    wrong = 0;
    hinted = false;
    elfShown = false;
    walk = null;
    stopGlow();
    fx.textContent = '';
    box.classList.remove('is-elfaway', 'is-found');
    for (const a of round.animals) if (!met.includes(a)) met.push(a);
    buildPlaces();
    geoKey = '';
    preload(round);
    layout();
    const a = ANIMALS[round.asked];
    const q = `Kur pasislėpė ${a.nom}?`;
    setCard(round.asked);
    say(INTRO[i](q), q);
    paintDots();
    hintBtn.hidden = false;
    nextBtn.hidden = true;
    if (!v) return;
    replay(yardEl, 'is-fresh');
    startWalk(round.animals, 1500, () => {
      if (ri === 0 && phase === 'ask') showStart();
    });
    prepareNext();
  }

  // the first yard shows where the asked trail begins
  function showStart() {
    const t = v.trails.find((x) => x.who === round.asked);
    const first = t && t.stamps.prints[0];
    if (!first) return;
    const ring = document.createElement('i');
    ring.className = `${NS}__begin`;
    px(ring, { '--x': first.x, '--y': first.y, '--s': v.u * 2.6 });
    fx.append(ring);
    later(() => ring.remove(), 5200);
  }

  // the next yard is worked out in small slices while this one is played
  function prepareNext() {
    const nxt = plan[ri + 1];
    if (!nxt) return;
    const b = bucket;
    const mine = plan;
    later(() => {
      preload(nxt);
      if (nxt.geo.has(b)) return;
      const it = yardSolver(nxt, b);
      const step = () => {
        if (plan !== mine) return;
        const t0 = performance.now();
        let r = it.next();
        while (!r.done && performance.now() - t0 < 6) r = it.next();
        if (!r.done) later(step, 40);
      };
      step();
    }, 2500);
  }

  function onPlace(kind) {
    const pl = places.get(kind);
    if (!pl || dead || !v) return;
    if (phase === 'ask') {
      if (pl.who === round.asked) found(pl);
      else missed(pl);
    } else if (phase === 'elfask') {
      if (pl.who === 'elf') foundElf(pl);
      else missedElf(pl);
    } else if (pl.open) {
      replay(pl.el, 'is-bump');
      srEl.textContent = pl.who === 'elf' ? elfName : ANIMALS[pl.who].name;
    }
  }

  function found(pl) {
    phase = 'found';
    open(pl, 'right');
    sparkle(pl);
    box.classList.add('is-found');
    say(`${pick(PRAISE)} ${ANIMALS[pl.who].fact}`);
    hintBtn.hidden = true;
    paintDots();
    later(revealOthers, calm ? 1100 : 1700);
  }

  function missed(pl) {
    wrong += 1;
    open(pl, 'wrong');
    replay(pl.el, 'is-wobble');
    const a = ANIMALS[pl.who];
    const q = ANIMALS[round.asked];
    if (wrong >= 2 && !hinted) {
      say(`${a.who} Žiūrėk – ${q.gen} pėdos šviečia!`);
      hint(true);
    } else {
      say(`${a.who} O kur ${q.nom}?`);
    }
  }

  function hint(auto) {
    if (phase !== 'ask' && phase !== 'elfask') return;
    const who = phase === 'elfask' ? 'elf' : round.asked;
    hinted = true;
    startGlow(who);
    replay(hintBtn, 'is-used');
    if (!auto) say(who === 'elf' ? 'Žiūrėk – batukų pėdos šviečia!' : `Žiūrėk – ${ANIMALS[who].gen} pėdos šviečia!`);
  }

  // after the answer everybody else in the yard pops out with a little wave
  function revealOthers() {
    const rest = [...places.values()].filter((p) => !p.open && p.who !== 'elf').sort((a, b) => a.y - b.y);
    const step = calm ? 220 : 420;
    rest.forEach((p, i) => later(() => open(p, 'wave'), i * step));
    if (rest.length) later(() => { srEl.textContent = `Kieme dar slėpėsi: ${rest.map((p) => ANIMALS[p.who].nom).join(', ')}.`; }, 200);
    later(afterReveal, rest.length * step + (calm ? 700 : 1300));
  }

  function afterReveal() {
    if (round.elf) {
      elfIntro();
      return;
    }
    phase = 'done';
    const hadFocus = box.contains(document.activeElement);
    nextBtn.hidden = false;
    if (hadFocus) nextBtn.focus({ preventScroll: true });
  }

  function nextRound() {
    if (ri + 1 < plan.length) {
      const hadFocus = box.contains(document.activeElement);
      startRound(ri + 1);
      if (hadFocus) hintBtn.focus({ preventScroll: true });
    }
  }

  // -------------------------------------------------------------------------
  // The last yard's surprise: tiny floury boots
  // -------------------------------------------------------------------------

  function elfIntro() {
    phase = 'elfwait';
    stopGlow();
    box.classList.add('is-elfaway');
    box.classList.remove('is-found');
    say('O čia kas? Dar vieni pėdsakai… mažyčiai ir miltuoti!');
    elfShown = true;
    v.places.forEach((p) => { p.shown = true; });
    startWalk(['elf'], 2100, () => {
      const tin = places.get('dezute');
      if (tin) {
        tin.el.hidden = false;
        replay(tin.el, 'is-arriving');
      }
      setCard('elf');
      phase = 'elfask';
      wrong = 0;
      hinted = false;
      hintBtn.hidden = false;
      say('O kieno šitie batukai?');
    });
  }

  function foundElf(pl) {
    phase = 'elffound';
    open(pl, 'right');
    sparkle(pl);
    later(() => sparkle(pl), 380);
    hintBtn.hidden = true;
    say('Pagavai! Aš tik… tikrinau sausainius.');
    paintDots();
    later(finish, calm ? 2400 : 3200);
  }

  function missedElf(pl) {
    wrong += 1;
    replay(pl.el, 'is-wobble');
    const who = ANIMALS[pl.who].nom;
    if (wrong >= 2 && !hinted) {
      say(`Čia ${who}. Žiūrėk – batukų pėdos šviečia!`);
      hint(true);
    } else {
      say(`Čia ${who}. O batukai veda kitur!`);
    }
  }

  // -------------------------------------------------------------------------
  // The end: the night's guest book
  // -------------------------------------------------------------------------

  function finish() {
    phase = 'end';
    const list = $('guests');
    list.textContent = '';
    for (const a of met) {
      const li = document.createElement('li');
      li.className = `${NS}__guest`;
      li.innerHTML = `<img class="${NS}__gpic" src="${assets}lipdukai/${ANIMALS[a].pic}.webp" alt="" decoding="async">`
        + `<span class="${NS}__gtrk">${trackSVG(a)}</span><b class="${NS}__gname">${ANIMALS[a].name}</b>`;
      list.append(li);
    }
    const li = document.createElement('li');
    li.className = `${NS}__guest ${NS}__guest--elf`;
    li.innerHTML = `<img class="${NS}__gpic" src="${assets}nykstukas.webp" alt="" decoding="async">`
      + `<span class="${NS}__gtrk">${trackSVG('elf')}</span><b class="${NS}__gname"></b>`;
    li.querySelector('b').textContent = elfName;
    list.append(li);
    const line = `${elfName} mirkteli: „Pėdsekio akis! O sausainių… beveik nesumažėjo.“`;
    $('endline').querySelector('span').textContent = line;
    srEl.textContent = `Šiąnakt kieme lankėsi: ${met.map((a) => ANIMALS[a].nom).join(', ')} ir ${elfName}. ${line}`;
    end.hidden = false;
    later(() => end.classList.add('is-on'), 30);
    later(() => $('again').focus({ preventScroll: true }), calm ? 60 : 450);
    if (!doneCalled) {
      doneCalled = true;
      if (ctx && typeof ctx.done === 'function') ctx.done();
    }
  }

  function again() {
    end.classList.remove('is-on');
    end.hidden = true;
    seed = (seed + 0x9E3779B9 + Math.floor(Math.random() * 1e6)) >>> 0;
    plan = planGame(seed);
    met = [];
    startRound(0);
    const first = placesEl.querySelector('button:not([hidden])');
    if (first) first.focus({ preventScroll: true });
  }

  // -------------------------------------------------------------------------
  // Input
  // -------------------------------------------------------------------------

  hintBtn.addEventListener('click', () => hint(false));
  nextBtn.addEventListener('click', nextRound);
  $('again').addEventListener('click', again);
  $('close').addEventListener('click', () => {
    if (ctx && typeof ctx.close === 'function') ctx.close();
  });

  startRound(0);

  return {
    destroy() {
      dead = true;
      clearTimers();
      cancelAnimationFrame(raf);
      cancelAnimationFrame(frame);
      raf = 0;
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      for (const a of box.getAnimations({ subtree: true })) a.cancel();
      box.remove();
    },
  };
}
