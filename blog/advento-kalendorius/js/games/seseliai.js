// Šešėlių teatras (the shadow theatre). The elf hangs something behind a
// paper screen lit from behind by a lantern; only its shadow shows, swaying
// on its thread. The child picks the picture it belongs to. A right answer
// brings the lantern round to the front: the shadow gives way to the real
// thing in full colour. Level 2: the shadow turns on its thread, may hang
// tilted or mirrored, larger or smaller than life, and the wrong choices are
// the silhouettes most like it.
//
// The silhouette is the picture's own alpha used as a CSS mask on a dark-blue
// element; how alike two silhouettes are is measured once from small canvases.

const ROUNDS = { 1: 6, 2: 8 };
const CHOICES = { 1: 3, 2: 4 };
const FEWEST = 4;
const MAX_SIDE = 360; // pictures are studied and masked at most this big
const GRID = 18; // its silhouette fingerprint, compared between pictures
const CAPTION_FROM = 104; // tiles at least this big show their names
const LOAD_LIMIT = 9000;
const HOLD = 2900; // how long a found thing stays in the light
const HOLD_CALM = 2300;
const TAU = Math.PI * 2;

const FIRST = 'Žibintas uždegtas. Spektaklis prasideda!';
const START = [
  'Kas ten supasi už širmos?',
  '{vardas} pakabino naują paslaptį.',
  'Šešėlis meluoti nemoka. Tik truputį gudrauja.',
  'Pažiūrėk į kraštus – jie daug ką išduoda.',
  'Ššš… {vardas} jau kabina kitą.',
  'Ką gi šįkart paslėpė {vardas}?',
  'Tylos! Spektaklis tęsiasi.',
];
const TRICKS = {
  turn: 'Šis šešėlis sukasi ant siūlo. Palauk, kol atsisuks!',
  tilt: '{vardas} pakabino kreivai. Žinoma, tyčia.',
  mirror: 'Šitas atsisukęs kitu šonu.',
  big: 'Šitas kabo prie pat žibinto – šešėlis didžiulis!',
  small: 'Šitas kabo prie pat širmos, todėl šešėlis mažiukas.',
};
const WRONG = [
  'Oi, ne tas! Bandyk dar kartą.',
  'Beveik! Pažiūrėk dar sykį.',
  'Ne šitas. {vardas} kikena už širmos.',
  'Šešėlis purto galvą. Bandyk kitą!',
  'Gudrus šešėlis, ar ne? Dar kartą!',
];
const RIGHT_FIRST = [
  'Iš pirmo karto! Žibintas sušvito.',
  'Taip! Tavęs neapgausi.',
  'Atspėjai! Šešėlis pasidavė.',
  'Teisingai! {vardas} ploja už širmos.',
];
const RIGHT_LATER = [
  'Radai! Gudrus buvo tas šešėlis.',
  'Taip! Pagaliau pagautas.',
  'Štai kas ten kabojo!',
];
const SELF = 'Ei, čia gi aš! Pagavai.';
const LOADING = '{vardas} ruošia sceną…';
const EMPTY_TITLE = 'Teatras dar repetuoja';
const EMPTY = '{vardas} sako, kad šiandien teatre per mažai aktorių. Atverk daugiau durelių arba užsuk vėliau!';

const LAMP = `<svg class="adv-seseliai__lamp-art" viewBox="0 0 64 104" focusable="false" aria-hidden="true">
<defs>
<radialGradient id="adv-seseliai-glass" cx="50%" cy="60%" r="65%"><stop offset="0" stop-color="#FFFCEB"/><stop offset=".42" stop-color="#FFE08E"/><stop offset="1" stop-color="#E39A30"/></radialGradient>
<linearGradient id="adv-seseliai-brass" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#A87A16"/><stop offset=".5" stop-color="#F9E29A"/><stop offset="1" stop-color="#A87A16"/></linearGradient>
</defs>
<circle cx="32" cy="8" r="5.5" fill="none" stroke="url(#adv-seseliai-brass)" stroke-width="3"/>
<path d="M10 35 32 14 54 35Z" fill="#19346F" stroke="url(#adv-seseliai-brass)" stroke-width="3" stroke-linejoin="round"/>
<rect x="14" y="35" width="36" height="50" rx="3" fill="url(#adv-seseliai-glass)"/>
<rect x="27" y="67" width="10" height="17" rx="2" fill="#FFF6E0"/>
<path class="adv-seseliai__flame" d="M32 46c5 6 6.5 12.5 0 18.5c-6.5-6-5-12.5 0-18.5z" fill="#FFFFFF"/>
<path d="M14 35v50M50 35v50M32 35v4" fill="none" stroke="url(#adv-seseliai-brass)" stroke-width="3" stroke-linecap="round"/>
<rect x="9" y="85" width="46" height="10" rx="4" fill="#19346F" stroke="url(#adv-seseliai-brass)" stroke-width="3"/>
</svg>`;

const MARKUP = `<div class="adv-seseliai is-loading">
  <div class="adv-seseliai__stage">
    <div class="adv-seseliai__theatre is-closed">
      <div class="adv-seseliai__paper" aria-hidden="true">
        <div class="adv-seseliai__glow"><span class="adv-seseliai__glow-light"></span></div>
        <div class="adv-seseliai__wash"></div>
        <div class="adv-seseliai__hanger adv-seseliai__hanger--shadow">
          <div class="adv-seseliai__cast">
            <span class="adv-seseliai__thread"></span>
            <span class="adv-seseliai__box adv-seseliai__box--shadow">
              <span class="adv-seseliai__soft"><span class="adv-seseliai__ink"></span></span>
              <span class="adv-seseliai__core"><span class="adv-seseliai__ink"></span></span>
            </span>
          </div>
        </div>
        <div class="adv-seseliai__grain"></div>
        <div class="adv-seseliai__hanger adv-seseliai__hanger--real">
          <span class="adv-seseliai__thread adv-seseliai__thread--real"></span>
          <span class="adv-seseliai__box"><img class="adv-seseliai__real" alt="" draggable="false"></span>
        </div>
        <div class="adv-seseliai__bows"></div>
        <div class="adv-seseliai__sparks"></div>
        <p class="adv-seseliai__name"></p>
      </div>
      <div class="adv-seseliai__frame" aria-hidden="true">
        <div class="adv-seseliai__drape adv-seseliai__drape--l"><span class="adv-seseliai__tie"></span></div>
        <div class="adv-seseliai__drape adv-seseliai__drape--r"><span class="adv-seseliai__tie"></span></div>
        <div class="adv-seseliai__lamp">${LAMP}</div>
      </div>
      <div class="adv-seseliai__valance" aria-hidden="true"><span class="adv-seseliai__cloth"></span><span class="adv-seseliai__crest"><i></i><i></i><i></i></span></div>
      <ol class="adv-seseliai__lights" aria-hidden="true"></ol>
    </div>
  </div>
  <div class="adv-seseliai__panel">
    <div class="adv-seseliai__play">
      <p class="adv-seseliai__ask" id="adv-seseliai-ask">Kieno čia šešėlis?</p>
      <p class="adv-seseliai__elf"></p>
      <div class="adv-seseliai__picks" role="group" aria-labelledby="adv-seseliai-ask"></div>
    </div>
    <div class="adv-seseliai__end" hidden>
      <p class="adv-seseliai__end-title"></p>
      <p class="adv-seseliai__end-score"></p>
      <p class="adv-seseliai__end-elf"></p>
      <div class="adv-seseliai__end-actions">
        <button type="button" class="adv-go adv-seseliai__again">Dar kartą</button>
        <button type="button" class="adv-seseliai__btn adv-seseliai__close">Uždaryti</button>
      </div>
    </div>
  </div>
  <p class="adv-seseliai__sr" aria-live="polite"></p>
</div>`;

const ease = {
  out: (p) => 1 - (1 - p) ** 3,
  in: (p) => p * p * p,
  inOut: (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2),
  // lowered on its thread: a small bounce at the end
  back: (p) => 1 + 1.9 * (p - 1) ** 3 + 0.9 * (p - 1) ** 2,
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function nameKey(thing) {
  return thing.name.toLocaleLowerCase('lt').replace(/\s+/g, ' ').trim();
}

// How alike two silhouettes are: overlap of soft alpha grids (0 = nothing in common)
function overlap(a, b) {
  let lo = 0;
  let hi = 0;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] < b[i]) {
      lo += a[i];
      hi += b[i];
    } else {
      lo += b[i];
      hi += a[i];
    }
  }
  return hi > 0 ? lo / hi : 0;
}

function soften(grid) {
  const out = new Float32Array(grid.length);
  for (let y = 0; y < GRID; y += 1) {
    for (let x = 0; x < GRID; x += 1) {
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const yy = y + dy;
          const xx = x + dx;
          if (yy < 0 || xx < 0 || yy >= GRID || xx >= GRID) continue;
          const w = dx === 0 && dy === 0 ? 2 : 1;
          sum += grid[yy * GRID + xx] * w;
          count += w;
        }
      }
      out[y * GRID + x] = sum / count;
    }
  }
  return out;
}

function mirrored(grid) {
  const out = new Float32Array(grid.length);
  for (let y = 0; y < GRID; y += 1) {
    for (let x = 0; x < GRID; x += 1) out[y * GRID + x] = grid[y * GRID + (GRID - 1 - x)];
  }
  return out;
}

export function mount(root, ctx) {
  const level = ctx && Number(ctx.level) === 2 ? 2 : 1;
  const calm = Boolean(ctx && ctx.reducedMotion);
  const elf = (ctx && typeof ctx.elfName === 'string' && ctx.elfName.replace(/\s+/g, ' ').trim()) || 'Nykštukas';
  const rounds = ROUNDS[level];
  const wanted = CHOICES[level];
  const voice = (line) => line.replace(/\{vardas\}/g, elf);

  let dead = false;
  let raf = 0;
  let needsLayout = true;
  const timers = new Set();
  const loading = new Set();
  const written = new Map();

  root.innerHTML = MARKUP;
  const q = (name) => root.querySelector(`.adv-seseliai__${name}`);
  const wrap = root.querySelector('.adv-seseliai');
  const stage = q('stage');
  const theatre = q('theatre');
  const paper = q('paper');
  const shadowBox = q('box--shadow');
  const inks = Array.from(root.querySelectorAll('.adv-seseliai__ink'));
  const real = q('real');
  const bowsBox = q('bows');
  const sparks = q('sparks');
  const label = q('name');
  const lightsList = q('lights');
  const play = q('play');
  const ask = q('ask');
  const elfLine = q('elf');
  const picks = q('picks');
  const end = q('end');
  const endTitle = q('end-title');
  const endScore = q('end-score');
  const endElf = q('end-elf');
  const againButton = q('again');
  const closeButton = q('close');
  const live = q('sr');

  wrap.classList.toggle('is-calm', calm);
  wrap.classList.toggle('is-hard', level === 2);
  if (calm) theatre.classList.remove('is-closed');

  const game = {
    phase: 'loading',
    pool: [],
    order: [],
    round: 0,
    tries: 0,
    results: [],
    choices: [],
    answer: null,
    trick: { dir: 1, tilt: 0, size: 1, turning: false },
    done: false,
    lastLine: '',
  };
  let geo = null;
  let buttons = [];
  let lights = [];
  let bows = [];

  // ---------------------------------------------------------------------------
  // Small helpers: timers that die with the game, the live line, the elf's voice
  // ---------------------------------------------------------------------------

  function later(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      if (!dead) fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function say(text) {
    live.textContent = '';
    later(() => {
      live.textContent = text;
    }, 80);
  }

  function pickLine(list) {
    const options = list.filter((line) => line !== game.lastLine);
    const line = options[Math.floor(Math.random() * options.length)] || list[0];
    game.lastLine = line;
    return line;
  }

  function speak(line) {
    elfLine.textContent = voice(line);
    elfLine.classList.remove('is-new');
    void elfLine.offsetWidth;
    elfLine.classList.add('is-new');
  }

  function put(node, key, prop, value) {
    if (written.get(key) === value) return;
    written.set(key, value);
    node.style.setProperty(prop, value);
  }

  const cssUrl = (src) => `url("${String(src).replace(/["\\\n\r]/g, '')}")`;

  // ---------------------------------------------------------------------------
  // Motion: one loop sways the thread, lowers and lifts the thing, turns it
  // ---------------------------------------------------------------------------

  const tween = (value) => ({ from: value, to: value, t0: 0, ms: 0, fn: ease.out });
  const mo = {
    amp: tween(0),
    kick: tween(0),
    drop: tween(0),
    tilt: tween(0),
    size: tween(1),
    face: tween(0),
    phase: Math.random() * TAU,
  };

  function value(tw, now) {
    if (!tw.ms) return tw.to;
    const p = (now - tw.t0) / tw.ms;
    if (p >= 1) {
      tw.ms = 0;
      return tw.to;
    }
    if (p <= 0) return tw.from;
    return tw.from + (tw.to - tw.from) * tw.fn(p);
  }

  function go(tw, to, ms, fn = ease.inOut, from) {
    const now = performance.now();
    tw.from = from === undefined ? value(tw, now) : from;
    tw.to = to;
    tw.t0 = now;
    tw.ms = ms;
    tw.fn = fn;
    if (!ms) tw.from = to;
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (needsLayout) {
      needsLayout = false;
      if (layout()) place();
      else needsLayout = true;
    }
    const t = now / 1000;
    const w = TAU / 3.9;
    let sway = 0;
    if (!calm) {
      const amp = value(mo.amp, now);
      const kick = value(mo.kick, now);
      sway = amp * (0.8 * Math.sin(w * t + mo.phase) + 0.2 * Math.sin(w * 0.43 * t + mo.phase * 1.7)) + kick * Math.sin(t * 14);
    }
    const face = value(mo.face, now);
    const trick = game.trick;
    const turning = trick.turning ? 0.675 + 0.325 * Math.cos((TAU / 7.4) * t + mo.phase) : 1;
    const turn = trick.dir * turning * (1 - face) + face;
    put(paper, 'sway', '--ses-sway', `${sway.toFixed(3)}deg`);
    put(paper, 'drop', '--ses-drop', `${value(mo.drop, now).toFixed(1)}px`);
    put(shadowBox, 'turn', '--ses-turn', turn.toFixed(4));
    put(shadowBox, 'tilt', '--ses-tilt', `${value(mo.tilt, now).toFixed(2)}deg`);
    put(shadowBox, 'size', '--ses-size', value(mo.size, now).toFixed(4));
    if (!calm) {
      for (const bow of bows) {
        const angle = 2.4 * Math.sin(w * 1.12 * t + bow.phase);
        const text = `${angle.toFixed(3)}deg`;
        if (bow.last !== text) {
          bow.last = text;
          bow.node.style.setProperty('--ses-bsway', text);
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Layout: the theatre is the hero; the choices go below it or beside it
  // ---------------------------------------------------------------------------

  function layout() {
    const W = root.clientWidth;
    const H = root.clientHeight;
    if (!W || !H) return false;
    const n = Math.max(1, buttons.length || wanted);
    let mode = 'row';
    if (W / H >= 1.45 && H < 520) mode = 'side';
    else if (W < 620 || W / H < 0.85) mode = 'stack';
    let cols = n;
    let tile;
    let gap;
    let panel = 0;
    if (mode === 'row') {
      gap = 16;
      tile = Math.min(150, (W - 56 - (n - 1) * gap) / n, H * 0.2);
    } else if (mode === 'stack') {
      gap = 12;
      cols = n <= 3 ? n : Math.ceil(n / 2);
      const rows = Math.ceil(n / cols);
      tile = Math.min(132, (W - 28 - (cols - 1) * gap) / cols, (H * 0.5 - 104 - (rows - 1) * gap) / rows);
    } else {
      gap = 10;
      panel = Math.round(clamp(W * 0.43, 250, 430));
      const room = H - 24 - 78;
      let best = 0;
      for (const c of new Set([n, Math.ceil(n / 2)])) {
        const rows = Math.ceil(n / c);
        const s = Math.min((panel - (c - 1) * gap) / c, (room - (rows - 1) * gap) / rows);
        if (s > best) {
          best = s;
          cols = c;
        }
      }
      tile = Math.min(124, best);
    }
    tile = Math.max(60, Math.floor(tile));
    wrap.classList.toggle('is-row', mode === 'row');
    wrap.classList.toggle('is-stack', mode === 'stack');
    wrap.classList.toggle('is-side', mode === 'side');
    wrap.classList.toggle('has-caps', tile >= CAPTION_FROM);
    picks.classList.toggle('has-orphan', n > cols && n % cols === 1);
    put(wrap, 'tile', '--ses-tile', `${tile}px`);
    put(wrap, 'cols', '--ses-cols', String(cols));
    put(wrap, 'gap', '--ses-gap', `${gap}px`);
    put(wrap, 'panel', '--ses-panel', `${panel}px`);
    return true;
  }

  // Where a thing hangs on the paper: its tie point right under the pivot
  function fit(look, PW, PH) {
    const [x0, y0, x1, y1] = look.box;
    const cw = x1 - x0;
    const ch = y1 - y0;
    const side = Math.max(look.ax - x0, x1 - look.ax, 0.05);
    const room = PH * 0.66;
    const k = Math.min(room / ch, (PW * 0.56) / cw, (PW * 0.37) / side, 480);
    const h = ch * k;
    const top = PH * 0.09 + (room - h) * 0.45;
    const most = Math.max(1, Math.min((PH * 0.95 - top) / h, (PW * 0.43) / (side * k)));
    return {
      k,
      x: PW / 2 - look.ax * k,
      y: top - y0 * k,
      top,
      tie: top + (look.ay - y0) * k,
      h,
      ox: look.ax * k,
      oy: look.ay * k,
      cx: PW / 2 + ((x0 + x1) / 2 - look.ax) * k,
      cy: top + h / 2,
      reach: Math.max(cw * k, h) / 2,
      lift: top + h + 40,
      most,
    };
  }

  function place() {
    const PW = paper.clientWidth;
    const PH = paper.clientHeight;
    if (!PW || !PH) return;
    put(paper, 'blur', '--ses-blur', `${clamp(PH * 0.0032, 0.6, 1.8).toFixed(2)}px`);
    if (game.answer) {
      geo = fit(game.answer.look, PW, PH);
      put(paper, 'x', '--ses-x', `${geo.x.toFixed(1)}px`);
      put(paper, 'y', '--ses-y', `${geo.y.toFixed(1)}px`);
      put(paper, 'k', '--ses-k', `${geo.k.toFixed(1)}px`);
      put(paper, 'thread', '--ses-thread', `${geo.tie.toFixed(1)}px`);
      put(paper, 'ox', '--ses-ox', `${geo.ox.toFixed(1)}px`);
      put(paper, 'oy', '--ses-oy', `${geo.oy.toFixed(1)}px`);
      put(paper, 'label', '--ses-label', `${(geo.top + geo.h + PH * 0.025).toFixed(1)}px`);
    }
    if (bows.length) placeBows(PW, PH);
  }

  // ---------------------------------------------------------------------------
  // Pictures: load every candidate, keep the ones that came, learn their shapes
  // ---------------------------------------------------------------------------

  const small = document.createElement('canvas');
  small.width = GRID;
  small.height = GRID;
  const smallPen = small.getContext('2d', { willReadFrequently: true });

  function loadPicture(thing) {
    return new Promise((resolve) => {
      const img = new Image();
      let settled = false;
      let timer = 0;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        timers.delete(timer);
        loading.delete(img);
        resolve(ok ? img : null);
      };
      loading.add(img);
      timer = later(() => finish(false), LOAD_LIMIT);
      img.decoding = 'async';
      img.addEventListener('load', () => finish(img.naturalWidth > 0 && img.naturalHeight > 0));
      img.addEventListener('error', () => finish(false));
      img.src = thing.src;
    });
  }

  // The picture's alpha made firm: a translucent wash (a beam of light, a
  // watercolour cloud of snow) casts no shadow, the solid parts a clean one
  function harden(img) {
    const f = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * f));
    const h = Math.max(1, Math.round(img.naturalHeight * f));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const pen = canvas.getContext('2d', { willReadFrequently: true });
    if (!pen) return null;
    try {
      pen.drawImage(img, 0, 0, w, h);
      const pic = pen.getImageData(0, 0, w, h);
      const d = pic.data;
      for (let i = 0; i < d.length; i += 4) {
        const t = clamp((d[i + 3] - 112) / 72, 0, 1);
        d[i] = 22;
        d[i + 1] = 32;
        d[i + 2] = 74;
        d[i + 3] = Math.round(t * t * (3 - 2 * t) * 255);
      }
      pen.putImageData(pic, 0, 0);
      return { canvas, data: d, w, h };
    } catch (error) {
      return null;
    }
  }

  function study(img) {
    const firm = harden(img);
    if (!firm || !smallPen) return null;
    const { canvas, data, w, h } = firm;
    let x0 = w;
    let y0 = h;
    let x1 = -1;
    let y1 = -1;
    let mass = 0;
    let middle = 0;
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const a = data[(y * w + x) * 4 + 3];
        if (a > 40) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
          mass += a;
          middle += (x + 0.5) * a;
        }
      }
    }
    if (x1 - x0 < 6 || y1 - y0 < 6) return null;
    // the picture sits in a square box (object-fit: contain), as on screen
    const S = Math.max(w, h);
    const sx = (S - w) / 2;
    const sy = (S - h) / 2;
    // where the thread is tied: a firm point high up and near the middle of
    // the weight, so the thing hangs balanced and no stray speck or corner
    // far to one side claims the thread
    const cx = middle / mass;
    const run = Math.max(3, Math.round(S * 0.02));
    let tieX = (x0 + x1 + 1) / 2;
    let tieY = y0;
    let best = Infinity;
    for (let x = x0; x <= x1; x += 1) {
      let count = 0;
      for (let y = y0; y <= y1; y += 1) {
        count = data[(y * w + x) * 4 + 3] > 40 ? count + 1 : 0;
        if (count < run) continue;
        const top = y - run + 1;
        const score = top + Math.abs(x + 0.5 - cx);
        if (score < best) {
          best = score;
          tieX = x + 0.5;
          tieY = top;
        }
        break;
      }
    }
    const ax = (tieX + sx) / S;
    const ay = (tieY + sy) / S;
    // the fingerprint: the outline's box squeezed into a small grid, aspect kept
    const bw = x1 - x0 + 1;
    const bh = y1 - y0 + 1;
    const g = Math.min(GRID / bw, GRID / bh);
    const fw = bw * g;
    const fh = bh * g;
    let tiny;
    try {
      smallPen.clearRect(0, 0, GRID, GRID);
      smallPen.imageSmoothingQuality = 'high';
      smallPen.drawImage(canvas, x0, y0, bw, bh, (GRID - fw) / 2, (GRID - fh) / 2, fw, fh);
      tiny = smallPen.getImageData(0, 0, GRID, GRID).data;
    } catch (error) {
      return null;
    }
    const raw = new Float32Array(GRID * GRID);
    for (let i = 0; i < raw.length; i += 1) raw[i] = tiny[i * 4 + 3] / 255;
    const grid = soften(raw);
    return {
      box: [(x0 + sx) / S, (y0 + sy) / S, (x1 + 1 + sx) / S, (y1 + 1 + sy) / S],
      ax,
      ay,
      grid,
      flip: mirrored(grid),
    };
  }

  // The silhouette's mask, made when the thing first goes behind the screen
  function maskOf(thing) {
    if (!thing.mask) {
      const firm = harden(thing.img);
      let url = '';
      try {
        url = firm ? firm.canvas.toDataURL('image/png') : '';
      } catch (error) {
        url = '';
      }
      thing.mask = cssUrl(url || thing.src);
    }
    return thing.mask;
  }

  function likeness(a, b) {
    const key = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
    if (!game.alike.has(key)) game.alike.set(key, Math.max(overlap(a.look.grid, b.look.grid), overlap(a.look.grid, b.look.flip)));
    return game.alike.get(key);
  }

  // ---------------------------------------------------------------------------
  // A game: answers, choices, tricks
  // ---------------------------------------------------------------------------

  function makeOrder() {
    const out = [];
    let bag = [];
    while (out.length < rounds) {
      if (!bag.length) {
        bag = shuffle(game.pool.slice());
        const last = out[out.length - 1];
        if (last && bag[0] === last && bag.length > 1) [bag[0], bag[1]] = [bag[1], bag[0]];
      }
      out.push(bag.shift());
    }
    return out;
  }

  function makeChoices(answer) {
    const n = Math.min(wanted, game.pool.length);
    const others = game.pool
      .filter((thing) => thing !== answer)
      .map((thing) => ({ thing, alike: likeness(answer, thing) + Math.random() * 0.015 }));
    // level 2: the most alike silhouettes; level 1: clearly different ones
    others.sort((a, b) => (level === 2 ? b.alike - a.alike : a.alike - b.alike));
    let candidates = others.map((o) => o.thing);
    if (level === 1) {
      const half = candidates.slice(0, Math.max(n + 1, Math.ceil(candidates.length / 2)));
      candidates = shuffle(half).concat(candidates.slice(half.length));
    }
    const names = new Set([nameKey(answer)]);
    const chosen = [];
    for (const thing of candidates) {
      if (chosen.length >= n - 1) break;
      if (names.has(nameKey(thing))) continue;
      names.add(nameKey(thing));
      chosen.push(thing);
    }
    for (const thing of candidates) {
      if (chosen.length >= n - 1) break;
      if (!chosen.includes(thing)) chosen.push(thing);
    }
    return shuffle([answer, ...chosen]);
  }

  function makeTrick(index) {
    if (level === 1) return { dir: 1, tilt: 0, size: 1, turning: false, line: '' };
    const kinds = shuffle(['tilt', 'mirror', 'big', 'small']);
    const count = index === 0 ? 1 : Math.random() < 0.55 ? 2 : 1;
    const picked = [];
    for (const kind of kinds) {
      if (picked.length >= count) break;
      if ((kind === 'big' && picked.includes('small')) || (kind === 'small' && picked.includes('big'))) continue;
      picked.push(kind);
    }
    const turning = !calm;
    let line = TRICKS[picked[0]];
    if (turning && (index === 0 || Math.random() < 0.2)) line = TRICKS.turn;
    return {
      dir: picked.includes('mirror') ? -1 : 1,
      tilt: picked.includes('tilt') ? (Math.random() < 0.5 ? -1 : 1) * (13 + Math.random() * 8) : 0,
      size: picked.includes('big') ? 1.3 : picked.includes('small') ? 0.66 : 1,
      turning,
      line,
    };
  }

  // ---------------------------------------------------------------------------
  // Buttons and footlights
  // ---------------------------------------------------------------------------

  function makeButtons(n) {
    picks.textContent = '';
    buttons = [];
    for (let i = 0; i < n; i += 1) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'adv-seseliai__pick is-empty';
      button.setAttribute('aria-disabled', 'true');
      button.style.setProperty('--ses-i', String(i));
      const img = document.createElement('img');
      img.className = 'adv-seseliai__pick-pic';
      img.alt = '';
      img.draggable = false;
      const cap = document.createElement('span');
      cap.className = 'adv-seseliai__pick-cap';
      cap.setAttribute('aria-hidden', 'true');
      button.append(img, cap);
      button.addEventListener('click', () => choose(i));
      picks.append(button);
      buttons.push(button);
    }
    needsLayout = true;
  }

  function fillButtons() {
    game.choices.forEach((thing, i) => {
      const button = buttons[i];
      if (!button) return;
      button.classList.remove('is-empty', 'is-wrong', 'is-right', 'is-done');
      button.removeAttribute('aria-disabled');
      button.setAttribute('aria-label', thing.name);
      button.firstChild.src = thing.src;
      button.lastChild.textContent = thing.name;
    });
  }

  function makeLights() {
    lightsList.textContent = '';
    lights = [];
    for (let i = 0; i < rounds; i += 1) {
      const li = document.createElement('li');
      lightsList.append(li);
      lights.push(li);
    }
  }

  function paintLights() {
    lights.forEach((li, i) => {
      let state = '';
      if (i < game.results.length) state = game.results[i] ? 'is-gold' : 'is-pale';
      else if (i === game.round && game.phase === 'guess') state = 'is-now';
      li.className = state;
    });
  }

  // ---------------------------------------------------------------------------
  // The rounds
  // ---------------------------------------------------------------------------

  function setShadow(thing) {
    const url = maskOf(thing);
    for (const ink of inks) ink.style.setProperty('--ses-src', url);
    real.src = thing.src;
    label.textContent = thing.name;
  }

  function newGame(delay) {
    game.order = makeOrder();
    game.round = 0;
    game.results = [];
    game.done = false;
    game.lastLine = '';
    makeLights();
    picks.classList.add('is-swapping');
    if (delay) later(startRound, delay);
    else startRound();
  }

  function startRound() {
    if (dead) return;
    const answer = game.order[game.round];
    game.answer = answer;
    game.tries = 0;
    game.choices = makeChoices(answer);
    game.trick = makeTrick(game.round);
    setShadow(answer);
    place();
    theatre.classList.remove('is-lit', 'is-gone');

    const most = geo ? geo.most : 1;
    const size = game.trick.size > 1 ? Math.min(game.trick.size, most) : game.trick.size;
    go(mo.tilt, game.trick.tilt, 0);
    go(mo.size, size, 0);
    go(mo.face, 0, 0);
    if (!calm) {
      const lift = geo ? geo.lift : 400;
      go(mo.drop, 0, 1150, ease.back, -lift);
      go(mo.amp, level === 2 ? 3.4 : 3, 2600, ease.out, 6.5);
      go(mo.kick, 0, 0);
    } else {
      go(mo.drop, 0, 0);
    }

    fillButtons();
    picks.classList.remove('is-swapping');
    picks.classList.add('is-arriving');
    later(() => picks.classList.remove('is-arriving'), 800);

    let line;
    if (game.round === 0 && level === 1) line = FIRST;
    else if (level === 2 && game.trick.line && (game.round === 0 || Math.random() < 0.7)) line = game.trick.line;
    else line = pickLine(game.round === 0 ? START.slice(0, 4) : START);
    game.lastLine = line;
    speak(line);
    ask.classList.remove('is-waiting');
    game.phase = 'guess';
    paintLights();
    say(`${game.round + 1} iš ${rounds}. Kieno čia šešėlis?`);
  }

  function choose(index) {
    if (game.phase !== 'guess') return;
    const button = buttons[index];
    const thing = game.choices[index];
    if (!button || !thing || button.classList.contains('is-wrong')) return;
    if (thing !== game.answer) wrong(button);
    else right(button);
  }

  function wrong(button) {
    game.tries += 1;
    button.classList.add('is-wrong');
    button.setAttribute('aria-disabled', 'true');
    if (!calm) go(mo.kick, 0, 1500, ease.out, 4.2);
    speak(pickLine(WRONG));
    say('Ne tas. Bandyk dar kartą.');
  }

  function right(button) {
    game.phase = 'reveal';
    const first = game.tries === 0;
    game.results.push(first);
    buttons.forEach((b) => {
      b.setAttribute('aria-disabled', 'true');
      if (b !== button && !b.classList.contains('is-wrong')) b.classList.add('is-done');
    });
    button.classList.add('is-right');
    theatre.classList.add('is-lit');
    if (!calm) {
      go(mo.face, 1, 1000, ease.inOut);
      go(mo.tilt, 0, 1000, ease.inOut);
      go(mo.size, 1, 1000, ease.inOut);
      go(mo.amp, 1.2, 1600, ease.out);
    }
    later(sparkle, calm ? 250 : 420);
    const thing = game.answer;
    speak(thing.id === 'dalis-1' ? SELF : pickLine(first ? RIGHT_FIRST : RIGHT_LATER));
    say(`Teisingai: ${thing.name}.`);
    paintLights();
    const last = game.round === rounds - 1;
    if (last && !game.done) {
      game.done = true;
      if (ctx && typeof ctx.done === 'function') ctx.done();
    }
    later(last ? showEnd : nextRound, calm ? HOLD_CALM : HOLD);
  }

  function lift(then) {
    if (calm) {
      theatre.classList.add('is-gone');
      later(then, 360);
    } else {
      go(mo.drop, -(geo ? geo.lift : 400), 520, ease.in);
      later(then, 540);
    }
  }

  function nextRound() {
    game.phase = 'between';
    game.round += 1;
    theatre.classList.remove('is-lit');
    picks.classList.add('is-swapping');
    lift(startRound);
  }

  // ---------------------------------------------------------------------------
  // Golden diamonds
  // ---------------------------------------------------------------------------

  function sparkle() {
    if (!geo) return;
    const made = [];
    const count = 14;
    for (let i = 0; i < count; i += 1) {
      const spark = document.createElement('span');
      spark.className = 'adv-seseliai__spark';
      const angle = (i / count) * TAU + Math.random() * 0.4;
      const dist = geo.reach * (0.75 + Math.random() * 0.55) + 12;
      spark.style.setProperty('--ses-sx', `${geo.cx.toFixed(1)}px`);
      spark.style.setProperty('--ses-sy', `${geo.cy.toFixed(1)}px`);
      spark.style.setProperty('--ses-dx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
      spark.style.setProperty('--ses-dy', `${(Math.sin(angle) * dist * 0.85 - 10).toFixed(1)}px`);
      spark.style.setProperty('--ses-d', `${(Math.random() * 0.28).toFixed(2)}s`);
      spark.style.setProperty('--ses-s', `${Math.round(7 + Math.random() * 9)}px`);
      sparks.append(spark);
      made.push(spark);
    }
    later(() => made.forEach((spark) => spark.remove()), 2200);
  }

  // ---------------------------------------------------------------------------
  // The end: the whole cast comes down for a bow
  // ---------------------------------------------------------------------------

  function showEnd() {
    game.phase = 'end';
    lift(() => {
      const hadFocus = root.contains(document.activeElement);
      theatre.classList.add('is-bowing', 'is-lit');
      theatre.classList.remove('is-gone');
      game.answer = null;
      const gold = game.results.filter(Boolean).length;
      const share = gold / rounds;
      let line;
      if (gold === rounds) line = 'Visi iš pirmo karto! {vardas} sako, kad tavęs už širmos neapgausi.';
      else if (share >= 0.6) line = 'Puikios akys! {vardas} jau galvoja, ką paslėpti kitą kartą.';
      else if (share >= 0.3) line = 'Šešėliai buvo gudrūs, bet tavo akys – dar gudresnės!';
      else line = 'Šiandien šešėliai labai gudravo, bet tu juos visus pagavai!';
      endTitle.textContent = `Visi ${rounds} šešėliai atspėti!`;
      endScore.textContent = gold > 0 ? `Iš pirmo karto – ${gold} iš ${rounds}` : 'Kiekvieną radai – tai svarbiausia';
      endScore.hidden = false;
      endElf.textContent = voice(line);
      againButton.hidden = false;
      play.hidden = true;
      end.hidden = false;
      paintLights();
      buildBows();
      place();
      say(`Visi ${rounds} šešėliai atspėti. ${endScore.textContent}. ${voice(line)}`);
      if (hadFocus) againButton.focus({ preventScroll: true });
    });
  }

  function buildBows() {
    clearBows();
    const seen = new Set();
    const cast = [];
    game.order.forEach((thing, i) => {
      if (seen.has(thing)) return;
      seen.add(thing);
      cast.push({ thing, gold: Boolean(game.results[i]) });
    });
    cast.forEach(({ thing, gold }, i) => {
      const node = document.createElement('span');
      node.className = `adv-seseliai__bow${gold ? ' is-gold' : ''}`;
      node.style.setProperty('--ses-i', String(i));
      const inner = document.createElement('span');
      inner.className = 'adv-seseliai__bow-in';
      const thread = document.createElement('span');
      thread.className = 'adv-seseliai__bow-thread';
      const box = document.createElement('span');
      box.className = 'adv-seseliai__bow-box';
      const ink = document.createElement('span');
      ink.className = 'adv-seseliai__bow-ink';
      ink.style.setProperty('--ses-src', maskOf(thing));
      const img = document.createElement('img');
      img.className = 'adv-seseliai__bow-pic';
      img.alt = '';
      img.draggable = false;
      img.src = thing.src;
      box.append(ink, img);
      inner.append(thread, box);
      node.append(inner);
      bowsBox.append(node);
      bows.push({ node, thing, phase: i * 1.3 + Math.random() * 0.6, last: '' });
    });
  }

  function placeBows(PW, PH) {
    const n = bows.length;
    // rows of a garland between the tied-back drapes; as many rows as make
    // the pictures biggest, every other row shifted so threads pass between
    const left = PW * 0.11;
    const width = PW * 0.78;
    const top = PH * 0.05;
    const height = PH * 0.9;
    let rows = 1;
    let best = 0;
    for (let r = 1; r <= Math.min(4, n); r += 1) {
      const c = Math.ceil(n / r);
      const s = Math.min(width / c, height / r);
      if (s > best * 1.04) {
        best = s;
        rows = r;
      }
    }
    const cols = Math.ceil(n / rows);
    const cellW = width / cols;
    const cellH = height / rows;
    const s = Math.min(cellW, cellH, 260) * 0.8;
    bows.forEach((bow, i) => {
      const { box, ax, ay } = bow.thing.look;
      const [x0, y0, x1, y1] = box;
      const k = s / Math.max(y1 - y0, x1 - x0);
      const row = Math.floor(i / cols);
      const inRow = Math.min(cols, n - row * cols);
      const col = i % cols;
      const shift = rows > 1 && cols > 1 ? (row % 2 ? 0.2 : -0.2) * cellW : 0;
      // the picture centred in its cell, the thread wherever its tie point is
      const middle = left + (cols - inRow) * cellW * 0.5 + (col + 0.5) * cellW + shift;
      const x = clamp(middle + (ax - (x0 + x1) / 2) * k, (ax - x0) * k + PW * 0.05, PW * 0.95 - (x1 - ax) * k);
      const head = top + row * cellH + Math.max(0, cellH - (y1 - y0) * k) * (col % 2 ? 0.6 : 0.2);
      const node = bow.node;
      // upper rows in front: the longer threads pass behind them
      node.style.setProperty('--ses-z', String(rows - row));
      node.style.setProperty('--ses-bx', `${x.toFixed(1)}px`);
      node.style.setProperty('--ses-bt', `${(head + (ay - y0) * k).toFixed(1)}px`);
      node.style.setProperty('--ses-bh', `${head.toFixed(1)}px`);
      node.style.setProperty('--ses-bk', `${k.toFixed(1)}px`);
      node.style.setProperty('--ses-box-x', `${(-ax * k).toFixed(1)}px`);
      node.style.setProperty('--ses-box-y', `${(head - y0 * k).toFixed(1)}px`);
      node.style.setProperty('--ses-fall', `${(head + (y1 - y0) * k + 30).toFixed(1)}px`);
    });
  }

  function clearBows() {
    bowsBox.textContent = '';
    bows = [];
  }

  function again() {
    if (game.phase !== 'end') return;
    game.phase = 'restart';
    const hadFocus = root.contains(document.activeElement);
    theatre.classList.remove('is-lit');
    if (!calm) theatre.classList.add('is-closed');
    later(
      () => {
        clearBows();
        theatre.classList.remove('is-bowing');
        end.hidden = true;
        play.hidden = false;
        newGame(calm ? 0 : 520);
        if (hadFocus && buttons[0]) buttons[0].focus({ preventScroll: true });
        if (!calm) later(() => theatre.classList.remove('is-closed'), 120);
      },
      calm ? 200 : 780,
    );
  }

  function showEmpty() {
    game.phase = 'empty';
    wrap.classList.remove('is-loading');
    picks.textContent = '';
    buttons = [];
    play.hidden = true;
    end.hidden = false;
    endTitle.textContent = EMPTY_TITLE;
    endScore.hidden = true;
    endElf.textContent = voice(EMPTY);
    againButton.hidden = true;
    say(`${EMPTY_TITLE}. ${voice(EMPTY)}`);
    needsLayout = true;
  }

  againButton.addEventListener('click', again);
  closeButton.addEventListener('click', () => {
    if (ctx && typeof ctx.close === 'function') ctx.close();
  });

  // ---------------------------------------------------------------------------
  // Start: the curtain is down while the elf gets the pictures ready
  // ---------------------------------------------------------------------------

  const ro = new ResizeObserver(() => {
    needsLayout = true;
  });
  ro.observe(root);
  ro.observe(stage);
  // the paper can settle a moment later than the stage around it
  ro.observe(paper);

  makeButtons(wanted);
  ask.classList.add('is-waiting');
  elfLine.textContent = voice(LOADING);
  layout();
  raf = requestAnimationFrame(frame);

  async function begin() {
    const list = [];
    const seen = new Set();
    for (const thing of Array.isArray(ctx && ctx.things) ? ctx.things : []) {
      if (!thing || typeof thing.src !== 'string' || !thing.src || typeof thing.name !== 'string' || !thing.name.trim()) continue;
      if (seen.has(thing.src)) continue;
      seen.add(thing.src);
      list.push({ id: String(thing.id || thing.src), name: thing.name.trim(), src: thing.src, kind: thing.kind });
    }
    const images = await Promise.all(list.map(loadPicture));
    if (dead) return;
    game.alike = new Map();
    game.pool = [];
    // a few pictures at a time, so the page never freezes on a slow phone
    for (let i = 0; i < list.length; i += 1) {
      if (i && i % 6 === 0) {
        await new Promise((resolve) => later(resolve, 0));
        if (dead) return;
      }
      if (!images[i]) continue;
      const look = study(images[i]);
      if (look) game.pool.push({ ...list[i], look, img: images[i], mask: '' });
    }
    if (game.pool.length < FEWEST) {
      showEmpty();
      return;
    }
    wrap.classList.remove('is-loading');
    if (buttons.length !== Math.min(wanted, game.pool.length)) makeButtons(Math.min(wanted, game.pool.length));
    if (calm) {
      newGame(0);
    } else {
      later(() => theatre.classList.remove('is-closed'), 120);
      newGame(700);
    }
  }

  begin();

  return {
    destroy() {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(raf);
      for (const id of timers) clearTimeout(id);
      timers.clear();
      ro.disconnect();
      for (const img of loading) img.removeAttribute('src');
      loading.clear();
      bows = [];
      root.textContent = '';
    },
  };
}
