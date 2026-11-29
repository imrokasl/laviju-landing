// Varpelių melodija: five brass bells on a long straw in a winter window (the door of
// December 16). The elf rings a short phrase, the child rings it back along a string of
// beads on the sill; the phrases grow into the "Jingle Bells" refrain; then the bells are
// the child's to play and to record. The bells are synthesized with the Web Audio API;
// the game never waits for sound (every visual is driven by its own timers).

const NS = 'adv-varpeliai';
let uid = 0;

// ---------------------------------------------------------------------------
// The bells: big (low) to small (high), a pentatonic scale, a colour and a mark each
// ---------------------------------------------------------------------------

const BELLS = [
  { freq: 523.25, c: '#C8354F', cd: '#7A1529', cl: '#F49AA8', cs: 'rgba(200, 53, 79, 0.2)', label: 'Pirmas varpelis, žemiausias' },
  { freq: 587.33, c: '#E37A22', cd: '#8C3F06', cl: '#FBC58F', cs: 'rgba(227, 122, 34, 0.2)', label: 'Antras varpelis' },
  { freq: 659.25, c: '#2B8D5C', cd: '#0F4A2D', cl: '#9EDDBA', cs: 'rgba(43, 141, 92, 0.2)', label: 'Trečias varpelis' },
  { freq: 783.99, c: '#2F66C9', cd: '#13336E', cl: '#A9C3F3', cs: 'rgba(47, 102, 201, 0.2)', label: 'Ketvirtas varpelis' },
  { freq: 880.0, c: '#8A4FC8', cd: '#46206F', cl: '#D3B8F2', cs: 'rgba(138, 79, 200, 0.2)', label: 'Penktas varpelis, aukščiausias' },
];
const SCALE = [1, 0.92, 0.85, 0.78, 0.72];
// how far below the lowest line each bell hangs (a shallow arc with a little play)
const DROP = [0.1, 0.03, 0, 0.05, 0.13];
const ORD = ['pirmas', 'antras', 'trečias', 'ketvirtas', 'penktas'];
const ORD_GEN = ['pirmo', 'antro', 'trečio', 'ketvirto', 'penkto'];

// dice pips: the bell's mark, the same on the bell and on its beads (unit square, -1..1)
const PIPS = [
  [[0, 0]],
  [[-1, -1], [1, 1]],
  [[-1, -1], [0, 0], [1, 1]],
  [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
];

// ---------------------------------------------------------------------------
// The tune (the refrain of "Jingle Bells"), as [bell, beats]
// ---------------------------------------------------------------------------

const C = 0;
const D = 1;
const E = 2;
const G = 3;
const PART_A = [[E, 1], [E, 1], [E, 2]];
const PART_B = [[E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4]];
const STEPS = [PART_A, [...PART_A, ...PART_A], PART_B, [...PART_A, ...PART_A, ...PART_B]];
const BEAT = 400; // ms of a beat when the elf shows a phrase
const BEAT_FINALE = 330;
const REC_MAX = 40;
const REC_GAP = 1400; // the longest pause kept in a recording

const LINES = {
  intro: 'Stiklinės jau pavargo. Dabar – varpeliai!',
  introSaved: 'Tavo melodija vis dar čia! Skambinam?',
  listen: [
    'Klausyk ir žiūrėk į karoliukus!',
    'Dabar – dukart tiek!',
    'O dabar – nauja dalis!',
    'Visa melodija! Ar pakartosi?',
  ],
  again: 'Klausyk dar kartą…',
  turn: ['Dabar tu!', 'Tavo eilė!', 'Skambink tu!'],
  good: ['Skamba! Kaip tikras varpininkas!', 'Valio! Tiksliai kaip aš!', 'Puiku! Kaimynai jau ploja.', 'Dzin dzin! Tobula!'],
  wrong: [
    'Dzin! Gražiai, bet ne tas.',
    'Cha! Tas varpelis skamba kitaip.',
    'Oi, ne tas. Bandyk dar!',
    'Gražus garsas! Tik ne šis.',
  ],
  show: 'Žiūrėk – reikiamas varpelis pašoko!',
  showCalm: 'Žiūrėk – reikiamas varpelis šviečia!',
  finale: 'Visa melodija! Skambinam visi kartu!',
  free: 'Dabar grok, ką nori!',
  freeDone: 'Valio, visa melodija! Dabar grok, ką nori!',
  freeSaved: 'Dabar grok, ką nori! Tavo melodija čia.',
  recording: 'Įrašinėju… Skambink!',
  recorded: 'Įrašyta! Spausk „Paklausyti“.',
  recEmpty: 'Nieko neįrašiau. Skambink, kai įrašinėju!',
  recFull: 'Užteks! Melodija jau ilga.',
  playing: 'Klausyk, kaip skamba tavo melodija!',
  played: 'Gražu! Kaimynai vėl manys, kad lyja.',
  cleared: 'Tuščia. Kurk iš naujo!',
  noRec: 'Pirma įrašyk melodiją!',
  bareOn: 'Be užuominų! Drąsiai!',
  bareOff: 'Užuominos vėl čia.',
  soundOff: 'Garsas išjungtas. Žiūrėk į varpelius!',
  soundOn: 'Garsas įjungtas.',
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const r1 = (v) => Math.round(v * 10) / 10;

function rand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function px(el, props) {
  for (const [k, v] of Object.entries(props)) el.style.setProperty(k, typeof v === 'number' ? `${r1(v)}px` : v);
}

// ---------------------------------------------------------------------------
// Sound: a small bell is a sine fundamental with inharmonic partials, each with its own
// exponential decay. A side effect only: nothing waits for it, every call is guarded.
// ---------------------------------------------------------------------------

const PARTIALS = [
  // [ratio, level, seconds to fade]
  [1, 1, 1.6],
  [1.004, 0.32, 1.25],
  [2.0, 0.5, 0.8],
  [3.0, 0.3, 0.42],
  [4.2, 0.22, 0.3],
  [5.4, 0.14, 0.2],
];

function makeSound() {
  const AC = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;
  if (!AC) return null;
  let ac = null;
  let out = null;
  let asked = 0;
  let closed = false;
  const voices = [];

  function wake() {
    if (closed) return;
    try {
      if (!ac) {
        ac = new AC();
        const limit = ac.createDynamicsCompressor();
        limit.threshold.value = -10;
        limit.knee.value = 6;
        limit.ratio.value = 14;
        limit.attack.value = 0.002;
        limit.release.value = 0.18;
        const tone = ac.createBiquadFilter();
        tone.type = 'lowpass';
        tone.frequency.value = 7600;
        tone.Q.value = 0.5;
        out = ac.createGain();
        out.gain.value = 0.2;
        out.connect(tone);
        tone.connect(limit);
        limit.connect(ac.destination);
      }
      if (ac.state !== 'running') {
        asked = performance.now();
        const p = ac.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    } catch (error) {
      /* the game simply stays silent */
    }
  }

  function fade(v, now) {
    try {
      v.g.gain.cancelScheduledValues(now);
      v.g.gain.setTargetAtTime(0, now, 0.025);
      for (const o of v.oscs) o.stop(now + 0.15);
    } catch (error) {
      /* already stopped */
    }
  }

  function ring(freq, level = 1) {
    if (!ac || closed) return;
    // a context still waking up from the tap that woke it plays the note as soon as it can
    if (ac.state !== 'running' && performance.now() - asked > 450) return;
    try {
      const t = ac.currentTime + 0.004;
      const g = ac.createGain();
      g.gain.value = 0.48 * level;
      g.connect(out);
      const oscs = [];
      for (const [m, a, d] of PARTIALS) {
        const o = ac.createOscillator();
        o.type = 'sine';
        o.frequency.value = freq * m;
        const e = ac.createGain();
        e.gain.setValueAtTime(0, t);
        e.gain.linearRampToValueAtTime(a, t + 0.003);
        e.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(e);
        e.connect(g);
        o.start(t);
        o.stop(t + d + 0.05);
        oscs.push(o);
      }
      const v = { g, oscs };
      oscs[0].onended = () => {
        const i = voices.indexOf(v);
        if (i >= 0) voices.splice(i, 1);
        try {
          g.disconnect();
        } catch (error) {
          /* gone */
        }
      };
      voices.push(v);
      while (voices.length > 12) fade(voices.shift(), ac.currentTime);
    } catch (error) {
      /* silent */
    }
  }

  function hush() {
    if (!ac) return;
    try {
      const now = ac.currentTime;
      voices.splice(0).forEach((v) => fade(v, now));
    } catch (error) {
      /* silent */
    }
  }

  function sleep() {
    hush();
    try {
      if (ac && ac.state === 'running') ac.suspend().catch(() => {});
    } catch (error) {
      /* silent */
    }
  }

  function close() {
    closed = true;
    hush();
    try {
      if (ac) ac.close().catch(() => {});
    } catch (error) {
      /* silent */
    }
    ac = null;
  }

  return { wake, ring, hush, sleep, close, started: () => !!ac };
}

// ---------------------------------------------------------------------------
// Pictures drawn here: a brass bell, the teaspoon, frost flowers, icons
// ---------------------------------------------------------------------------

// The bell, drawn on 0 0 100 124 and shown through viewBox 10 2 80 120: the crown loop
// at the top (y 7), the mouth at y 102, the clapper ball under it.
const BODY = 'M50 25C36.5 25 29.6 35 29 51.5C28.4 68 25.6 80 15.6 91.6C11.6 96.4 12.6 101 18.8 101.8L81.2 101.8C87.4 101 88.4 96.4 84.4 91.6C74.4 80 71.6 68 71 51.5C70.4 35 63.5 25 50 25Z';

function pipsSVG(i, cx, cy, step, r, fill) {
  return PIPS[i].map(([x, y]) => `<circle cx="${cx + x * step}" cy="${cy + y * step}" r="${r}" fill="${fill}"/>`).join('');
}

function bellSVG(i) {
  uid += 1;
  const b = BELLS[i];
  const id = `${NS}-b${uid}`;
  return `<svg class="${NS}__bellsvg" viewBox="10 2 80 120" aria-hidden="true" focusable="false">`
    + '<defs>'
    + `<linearGradient id="${id}a" x1="0" x2="1" y1="0" y2="0">`
    + '<stop offset="0" stop-color="#4B2F03"/><stop offset=".13" stop-color="#8E6213"/>'
    + '<stop offset=".3" stop-color="#E9C46A"/><stop offset=".38" stop-color="#FFF3C4"/>'
    + '<stop offset=".47" stop-color="#E8B952"/><stop offset=".7" stop-color="#B07C1C"/>'
    + '<stop offset=".88" stop-color="#7A520B"/><stop offset="1" stop-color="#4A2E02"/>'
    + '</linearGradient>'
    + `<linearGradient id="${id}v" x1="0" x2="0" y1="0" y2="1">`
    + '<stop offset="0" stop-color="#FFF6DA" stop-opacity=".35"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/>'
    + '<stop offset=".8" stop-color="#3A2400" stop-opacity=".12"/><stop offset="1" stop-color="#2A1800" stop-opacity=".45"/>'
    + '</linearGradient>'
    + `<radialGradient id="${id}w" cx=".5" cy="0" r="1">`
    + '<stop offset="0" stop-color="#FFE6A6" stop-opacity=".55"/><stop offset=".6" stop-color="#FFE6A6" stop-opacity="0"/>'
    + '</radialGradient>'
    + `<radialGradient id="${id}m" cx=".42" cy=".38" r=".7">`
    + '<stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#FBF5E8"/><stop offset="1" stop-color="#E4D6B8"/>'
    + '</radialGradient>'
    + `<radialGradient id="${id}k" cx=".38" cy=".32" r=".75">`
    + '<stop offset="0" stop-color="#FFF4CC"/><stop offset=".45" stop-color="#D7A43E"/><stop offset="1" stop-color="#5E3D05"/>'
    + '</radialGradient>'
    + `<linearGradient id="${id}r" x1="0" x2="0" y1="0" y2="1">`
    + `<stop offset="0" stop-color="${b.cl}"/><stop offset=".45" stop-color="${b.c}"/><stop offset="1" stop-color="${b.cd}"/>`
    + '</linearGradient>'
    + `<clipPath id="${id}c"><path d="${BODY}"/></clipPath>`
    + '</defs>'
    // the clapper (behind the body, its ball peeps out under the mouth)
    + `<g class="${NS}__clap"><path d="M50 40V100" stroke="#5A3A06" stroke-width="2.4"/>`
    + `<circle cx="50" cy="105.5" r="7" fill="url(#${id}k)"/><circle cx="47.6" cy="103" r="2" fill="#FFF8DC" opacity=".8"/></g>`
    // the crown loop
    + '<ellipse cx="50" cy="15" rx="6.2" ry="8" fill="none" stroke="#6E4A08" stroke-width="4.6"/>'
    + '<ellipse cx="50" cy="15" rx="6.2" ry="8" fill="none" stroke="#E2B24C" stroke-width="2.6"/>'
    + '<path d="M45.2 12.4A6 7.6 0 0 1 50.6 7.1" fill="none" stroke="#FFF1C2" stroke-width="1.3" stroke-linecap="round"/>'
    // the body
    + `<path d="${BODY}" fill="url(#${id}a)"/>`
    + `<g clip-path="url(#${id}c)">`
    + `<rect x="0" y="20" width="100" height="90" fill="url(#${id}v)"/>`
    + `<ellipse cx="50" cy="26" rx="34" ry="22" fill="url(#${id}w)"/>`
    // two raised bands around the waist
    + '<path d="M14 86.5Q50 92.5 86 86.5" fill="none" stroke="#4A2E02" stroke-opacity=".45" stroke-width="3.2"/>'
    + '<path d="M14 85.2Q50 91.2 86 85.2" fill="none" stroke="#FFEFB8" stroke-opacity=".75" stroke-width="1.3"/>'
    + '<path d="M18 79.5Q50 85 82 79.5" fill="none" stroke="#4A2E02" stroke-opacity=".38" stroke-width="2.4"/>'
    + '<path d="M18 78.4Q50 83.9 82 78.4" fill="none" stroke="#FFEFB8" stroke-opacity=".6" stroke-width="1.1"/>'
    // the long gleam and a glint on the shoulder
    + '<path d="M38.6 31C34.6 40 34 58 32 72C31 79 28.6 84 26 88" fill="none" stroke="#FFFBEA" stroke-opacity=".7" stroke-width="4.2" stroke-linecap="round"/>'
    + '<path d="M63.5 36C66.5 46 66.8 60 68.6 72" fill="none" stroke="#FFF1C4" stroke-opacity=".28" stroke-width="2.4" stroke-linecap="round"/>'
    + '<ellipse cx="43" cy="31.5" rx="5.5" ry="2.6" transform="rotate(-24 43 31.5)" fill="#FFFDF2" opacity=".9"/>'
    + '</g>'
    + `<path d="${BODY}" fill="none" stroke="#3E2701" stroke-opacity=".55" stroke-width="1.3"/>`
    // the mouth and its rim
    + '<ellipse cx="50" cy="101.2" rx="33.4" ry="4.3" fill="#2B1A02"/>'
    + '<path d="M16.6 101.2A33.4 4.6 0 0 0 83.4 101.2" fill="none" stroke="#F3D489" stroke-width="2.2" stroke-linecap="round"/>'
    // the mark: an enamel medallion with the bell's pips
    + '<circle cx="50" cy="58" r="13.6" fill="#7A520B" opacity=".5"/>'
    + `<circle cx="50" cy="57.4" r="12.6" fill="url(#${id}m)" stroke="#9C7115" stroke-width="1.6"/>`
    + pipsSVG(i, 50, 57.4, 5.2, 2.75, b.c)
    // the bow, in the bell's colour
    + `<path d="M48 27.5L41.5 41.5L45.6 40.1L46.8 44.4L51 29Z" fill="${b.c}" stroke="${b.cd}" stroke-width=".9" stroke-linejoin="round"/>`
    + `<path d="M52 27.5L58.5 41.5L54.4 40.1L53.2 44.4L49 29Z" fill="${b.c}" stroke="${b.cd}" stroke-width=".9" stroke-linejoin="round"/>`
    + `<path d="M50 25.5C44 17 32.5 15.6 31.6 22.6C30.8 29 41 31.2 50 26.4Z" fill="url(#${id}r)" stroke="${b.cd}" stroke-width="1.1" stroke-linejoin="round"/>`
    + `<path d="M50 25.5C56 17 67.5 15.6 68.4 22.6C69.2 29 59 31.2 50 26.4Z" fill="url(#${id}r)" stroke="${b.cd}" stroke-width="1.1" stroke-linejoin="round"/>`
    + `<path d="M35 21.6C37.4 19.4 42 20 45.6 23.4" fill="none" stroke="${b.cd}" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/>`
    + `<path d="M65 21.6C62.6 19.4 58 20 54.4 23.4" fill="none" stroke="${b.cd}" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/>`
    + '<path d="M34.2 20.2C35.6 18.8 38 18.6 40 19.4" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.2" stroke-linecap="round"/>'
    + `<rect x="45.6" y="21.4" width="8.8" height="8.4" rx="3.4" fill="${b.c}" stroke="${b.cd}" stroke-width="1.1"/>`
    + '<path d="M47.4 23.6Q50 22.6 52.4 23.6" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.1" stroke-linecap="round"/>'
    + '</svg>';
}

// a silver teaspoon (the elf's mallet), viewBox 0 0 40 120, the bowl at the bottom
const SPOON = `<svg class="${NS}__spoonsvg" viewBox="0 0 40 120" aria-hidden="true" focusable="false">`
  + '<path d="M17.4 6C17.4 3 22.6 3 22.6 6L22 74C22 78 18 78 18 74Z" fill="#C9D3E2" stroke="#6F7E96" stroke-width="1.6"/>'
  + '<path d="M19.2 8L19 72" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>'
  + '<ellipse cx="20" cy="96" rx="13" ry="21" fill="#B8C4D6" stroke="#6F7E96" stroke-width="1.8"/>'
  + '<ellipse cx="20" cy="97" rx="9" ry="16" fill="#E9EEF6"/>'
  + '<ellipse cx="16.2" cy="90" rx="3" ry="8" fill="#fff" opacity=".9"/>'
  + '</svg>';

// a frost flower growing out of a corner into the pane, viewBox 0 0 100 100
function frostPaths(seed) {
  const rnd = rand(seed);
  let thick = '';
  let thin = '';
  const fronds = 5 + Math.floor(rnd() * 2);
  for (let f = 0; f < fronds; f += 1) {
    const ang = ((f + 0.5) / fronds) * (Math.PI / 2) + (rnd() - 0.5) * 0.25;
    const len = 46 + rnd() * 46;
    const bend = (rnd() - 0.5) * 0.5;
    let x = 0;
    let y = 0;
    let a = ang;
    const seg = 7;
    let stem = 'M0 0';
    for (let s = 1; s <= seg; s += 1) {
      a += bend / seg;
      const l = len / seg;
      const nx = x + Math.cos(a) * l;
      const ny = y + Math.sin(a) * l;
      stem += `L${r1(nx)} ${r1(ny)}`;
      // feathery barbs, shorter toward the tip
      if (s > 1) {
        const bl = (len * 0.22) * (1 - s / (seg + 1.5)) + 2;
        for (const side of [-1, 1]) {
          const ba = a + side * (0.75 + rnd() * 0.2);
          const bx = nx + Math.cos(ba) * bl;
          const by = ny + Math.sin(ba) * bl;
          thin += `M${r1(nx)} ${r1(ny)}L${r1(bx)} ${r1(by)}`;
          if (bl > 7) {
            const sa = ba - side * 0.7;
            const mx = nx + Math.cos(ba) * bl * 0.55;
            const my = ny + Math.sin(ba) * bl * 0.55;
            thin += `M${r1(mx)} ${r1(my)}L${r1(mx + Math.cos(sa) * bl * 0.35)} ${r1(my + Math.sin(sa) * bl * 0.35)}`;
          }
        }
      }
      x = nx;
      y = ny;
    }
    thick += stem;
  }
  return { thick, thin };
}

const ICONS = {
  again: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M4 3.8v4.6h4.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bell: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3.2c-3.6 0-5.6 2.6-5.6 6.4 0 3.4-.9 5.4-2.6 7.2h16.4c-1.7-1.8-2.6-3.8-2.6-7.2 0-3.8-2-6.4-5.6-6.4Z" fill="currentColor"/><circle cx="12" cy="19.4" r="2" fill="currentColor"/><path class="is-x" d="M3.5 3.5l17 17" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  eye: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 6.5c-4.6 0-8 3.6-9.4 5.5 1.4 1.9 4.8 5.5 9.4 5.5s8-3.6 9.4-5.5C20 10.1 16.6 6.5 12 6.5Z" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/><path class="is-x" d="M4 4l16 16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  rec: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="6.5" fill="currentColor"/></svg>',
  stop: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6.5" y="6.5" width="11" height="11" rx="2.5" fill="currentColor"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.6v12.8c0 .8.9 1.3 1.6.8l9.6-6.4c.6-.4.6-1.2 0-1.6L9.6 4.8C8.9 4.3 8 4.8 8 5.6Z" fill="currentColor"/></svg>',
  clear: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 7h12M10 7V5h4v2M7.5 7l.9 12.2c.1.9.8 1.6 1.7 1.6h3.8c.9 0 1.6-.7 1.7-1.6L16.5 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  notes: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 17.5V6l10-2v11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="6.6" cy="17.6" r="2.6" fill="currentColor"/><circle cx="16.6" cy="15.2" r="2.6" fill="currentColor"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
};

// ---------------------------------------------------------------------------
// The game
// ---------------------------------------------------------------------------

function readSaved(saved) {
  const out = { sound: true, mine: null };
  if (!saved || typeof saved !== 'object') return out;
  if (saved.sound === false) out.sound = false;
  const m = saved.mine;
  if (m && Array.isArray(m.n) && Array.isArray(m.t) && m.n.length && m.n.length === m.t.length && m.n.length <= REC_MAX) {
    const n = m.n.map((v) => Math.round(Number(v)));
    const t = m.t.map((v) => Math.round(Number(v)));
    const ok = n.every((v) => v >= 0 && v <= 4) && t.every((v, k) => Number.isFinite(v) && v >= 0 && (k === 0 || v >= t[k - 1]));
    if (ok) out.mine = { n, t };
  }
  return out;
}

export function mount(root, ctx) {
  const calm = !!(ctx && ctx.reducedMotion);
  const elfName = (ctx && ctx.elfName) || 'Nykštukas';
  const assets = (ctx && ctx.assets) || '/blog/assets/advento-kalendorius/';
  const memory = readSaved(ctx && ctx.saved);
  const sound = makeSound();
  const timers = new Set();
  const playTimers = new Set();
  let dead = false;

  const later = (fn, ms, set = timers) => {
    const t = setTimeout(() => {
      set.delete(t);
      if (!dead) fn();
    }, ms);
    set.add(t);
    return t;
  };

  // -------------------------------------------------------------------------
  // Markup
  // -------------------------------------------------------------------------

  const bellsHTML = BELLS.map((b, i) => `<button type="button" class="${NS}__bell" data-i="${i}" aria-label="${b.label}">`
    + `<span class="${NS}__hang"><span class="${NS}__thread"></span>`
    + `<span class="${NS}__body"><span class="${NS}__halo"></span><span class="${NS}__flash"></span>`
    + `<span class="${NS}__art">${bellSVG(i)}</span></span></span></button>`).join('');

  const btn = (key, label, icon, extra = '') => `<button type="button" class="${NS}__btn ${NS}__${key}" data-k="${key}"${extra}>`
    + `<span class="${NS}__ico">${ICONS[icon]}</span><span class="${NS}__lbl">${label}</span></button>`;
  const knob = `<span class="${NS}__knob" aria-hidden="true"></span>`;

  const box = document.createElement('div');
  box.className = `${NS}${calm ? ' is-calm' : ''}`;
  box.innerHTML = `<svg class="${NS}__sky" aria-hidden="true" focusable="false"></svg>`
    + `<canvas class="${NS}__snow" aria-hidden="true"></canvas>`
    + `<div class="${NS}__glass" aria-hidden="true"></div>`
    + `<svg class="${NS}__frame" aria-hidden="true" focusable="false"></svg>`
    + `<div class="${NS}__sill" aria-hidden="true"></div>`
    + `<img class="${NS}__glasses" src="${assets}lipdukai/16.webp" alt="" aria-hidden="true" decoding="async" draggable="false" />`
    + `<svg class="${NS}__straw" aria-hidden="true" focusable="false"></svg>`
    + `<div class="${NS}__bells" role="group" aria-label="Penki varpeliai">${bellsHTML}</div>`
    + `<div class="${NS}__beads" aria-hidden="true"><svg class="${NS}__string" focusable="false"></svg><span class="${NS}__minetag">Mano melodija</span><div class="${NS}__beadrow"></div></div>`
    + `<img class="${NS}__elf" src="${assets}nykstukas.webp" alt="" decoding="async" draggable="false" />`
    + `<div class="${NS}__say"><div class="${NS}__bubble">`
    + `<p class="${NS}__who"><span class="${NS}__name"></span><span class="${NS}__steps" aria-hidden="true"><i></i><i></i><i></i><i></i></span></p>`
    + `<p class="${NS}__line"></p></div></div>`
    + `<div class="${NS}__panel">`
    + `<button type="button" class="adv-go ${NS}__start" data-k="start"><span class="${NS}__ico">${ICONS.bell}</span><span>Skambinti!</span></button>`
    + btn('mine', 'Mano melodija', 'notes')
    + btn('repeat', 'Pakartok', 'again')
    + btn('hints', 'Be užuominų', 'eye', ` role="switch" aria-checked="false"`).replace('</button>', `${knob}</button>`)
    + btn('rec', 'Įrašyti', 'rec')
    + btn('listen', 'Paklausyti', 'play')
    + btn('clear', 'Iš naujo', 'clear')
    + `<button type="button" class="adv-go ${NS}__again" data-k="again"><span class="${NS}__ico">${ICONS.again}</span><span>Dar kartą</span></button>`
    + btn('close', 'Uždaryti', 'close')
    + btn('sound', 'Garsas', 'bell', ` role="switch" aria-checked="true"`).replace('</button>', `${knob}</button>`)
    + '</div>'
    + `<div class="${NS}__fx" aria-hidden="true"><div class="${NS}__spoon">${SPOON}</div></div>`
    + `<p class="${NS}__sr" aria-live="polite"></p>`;
  root.append(box);

  const $ = (sel) => box.querySelector(`.${NS}__${sel}`);
  const skySvg = $('sky');
  const snowCanvas = $('snow');
  const frameSvg = $('frame');
  const sillEl = $('sill');
  const glassesEl = $('glasses');
  const strawSvg = $('straw');
  const bellsEl = $('bells');
  const beadsEl = $('beads');
  const stringSvg = $('string');
  const beadRow = $('beadrow');
  const elfEl = $('elf');
  const sayEl = $('say');
  const bubbleEl = $('bubble');
  const lineEl = $('line');
  const stepsEls = Array.from(box.querySelectorAll(`.${NS}__steps i`));
  const panel = $('panel');
  const fx = $('fx');
  const spoon = $('spoon');
  const srEl = $('sr');
  const buttons = {};
  for (const b of panel.querySelectorAll('button')) buttons[b.dataset.k] = b;
  $('name').textContent = elfName;

  const bells = Array.from(bellsEl.querySelectorAll(`.${NS}__bell`)).map((el, i) => ({
    i,
    el,
    hang: el.querySelector(`.${NS}__hang`),
    thread: el.querySelector(`.${NS}__thread`),
    body: el.querySelector(`.${NS}__body`),
    art: el.querySelector(`.${NS}__art`),
    flash: el.querySelector(`.${NS}__flash`),
    clap: el.querySelector(`.${NS}__clap`),
    ang: 0,
    vel: 0,
    hk: 0.3,
    lastPointer: 0,
  }));
  bells.forEach((b, i) => px(b.el, { '--c': BELLS[i].c, '--cd': BELLS[i].cd, '--cl': BELLS[i].cl, '--cs': BELLS[i].cs }));

  if (!sound) buttons.sound.remove();

  // -------------------------------------------------------------------------
  // State
  // -------------------------------------------------------------------------

  let phase = 'intro'; // intro | elf | child | between | finale | free | rec | playback
  let step = 0;
  let pos = 0;
  let wrongs = 0;
  let phrase = STEPS[0];
  let bare = false;
  let soundOn = memory.sound;
  let mine = memory.mine;
  let rec = null;
  let geo = null;
  let beads = []; // { i, d, el }
  let beadMode = 'tune';
  let resumeFn = null;
  let doneCalled = false;
  let spoonAt = null;

  function persist() {
    try {
      if (ctx && typeof ctx.save === 'function') ctx.save({ sound: soundOn, mine });
    } catch (error) {
      /* nothing to keep */
    }
  }

  function say(text, quiet) {
    lineEl.textContent = text;
    srEl.textContent = quiet === undefined ? text : quiet;
    if (!calm) {
      bubbleEl.classList.remove('is-new');
      void bubbleEl.offsetWidth;
      bubbleEl.classList.add('is-new');
    }
  }

  function paintSteps() {
    const tune = phase !== 'intro' && phase !== 'free' && phase !== 'rec' && phase !== 'playback';
    stepsEls.forEach((el, k) => {
      el.classList.toggle('is-done', k < step || phase === 'finale' || (k === step && phase === 'between'));
      el.classList.toggle('is-now', tune && k === step && phase !== 'between' && phase !== 'finale');
    });
    box.querySelector(`.${NS}__steps`).hidden = !tune;
  }

  // which buttons the panel shows in this phase
  function paintPanel() {
    const tune = ['elf', 'child', 'between', 'finale'].includes(phase);
    const free = ['free', 'rec', 'playback'].includes(phase);
    const show = {
      start: phase === 'intro',
      mine: phase === 'intro' && !!mine,
      repeat: tune,
      hints: tune,
      rec: free,
      listen: free,
      clear: free,
      again: free,
      close: free,
      sound: true,
    };
    for (const [k, el] of Object.entries(buttons)) el.hidden = !show[k];
    const canRepeat = phase === 'elf' || phase === 'child';
    buttons.repeat.setAttribute('aria-disabled', String(!canRepeat));
    buttons.repeat.classList.toggle('is-off', !canRepeat);
    // record / listen change their words while they work
    const recLbl = buttons.rec.querySelector(`.${NS}__lbl`);
    const recIco = buttons.rec.querySelector(`.${NS}__ico`);
    recLbl.textContent = phase === 'rec' ? 'Baigti' : 'Įrašyti';
    recIco.innerHTML = phase === 'rec' ? ICONS.stop : ICONS.rec;
    buttons.rec.classList.toggle('is-live', phase === 'rec');
    const lisLbl = buttons.listen.querySelector(`.${NS}__lbl`);
    const lisIco = buttons.listen.querySelector(`.${NS}__ico`);
    lisLbl.textContent = phase === 'playback' ? 'Sustoti' : 'Paklausyti';
    lisIco.innerHTML = phase === 'playback' ? ICONS.stop : ICONS.play;
    buttons.listen.classList.toggle('is-off', !mine && phase !== 'playback');
    buttons.clear.classList.toggle('is-off', !mine && phase !== 'rec');
    buttons.hints.setAttribute('aria-checked', String(bare));
    if (buttons.sound.isConnected) buttons.sound.setAttribute('aria-checked', String(soundOn));
    box.classList.toggle('is-bare', bare);
    box.classList.toggle('is-free', free);
    box.dataset.phase = phase;
    paintSteps();
    if (geo) placePanel(geo);
  }

  // -------------------------------------------------------------------------
  // The scene: the blue hour behind the glass, the window, the straw
  // -------------------------------------------------------------------------

  function hillPath(W, base, amp, phase, freq, bottom) {
    let d = `M0 ${r1(bottom)}L0 ${r1(base + Math.sin(phase) * amp)}`;
    const n = Math.max(12, Math.round(W / 14));
    for (let k = 1; k <= n; k += 1) {
      const x = (W * k) / n;
      const y = base + Math.sin(phase + (x / W) * freq * Math.PI * 2) * amp + Math.sin(phase * 2.3 + (x / W) * freq * 5.1) * amp * 0.35;
      d += `L${r1(x)} ${r1(y)}`;
    }
    return `${d}L${r1(W)} ${r1(bottom)}Z`;
  }

  function spruce(x, base, h, fill, snow) {
    const w = h * 0.62;
    let out = '';
    for (let k = 0; k < 3; k += 1) {
      const top = base - h + k * h * 0.26;
      const bw = w * (0.55 + k * 0.22);
      const bot = top + h * 0.42;
      out += `<path d="M${r1(x)} ${r1(top)}L${r1(x + bw / 2)} ${r1(bot)}L${r1(x - bw / 2)} ${r1(bot)}Z" fill="${fill}"/>`;
      out += `<path d="M${r1(x - bw * 0.36)} ${r1(bot - h * 0.03)}Q${r1(x)} ${r1(bot - h * 0.1)} ${r1(x + bw * 0.4)} ${r1(bot - h * 0.02)}" fill="none" stroke="${snow}" stroke-width="${r1(Math.max(1.2, h * 0.05))}" stroke-linecap="round"/>`;
    }
    return out;
  }

  function drawSky(g) {
    const W = g.W;
    const Hs = g.sillY + 6;
    uid += 1;
    const id = `${NS}-s${uid}`;
    const R = rand(1607);
    let stars = '';
    const count = Math.round(W / 20);
    for (let k = 0; k < count; k += 1) {
      const x = R() * W;
      const y = R() * Hs * 0.5;
      const r = 0.6 + R() * (R() < 0.15 ? 1.6 : 0.9);
      stars += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="#FFFFFF" opacity="${(0.3 + R() * 0.6).toFixed(2)}"/>`;
    }
    const far = Hs * 0.73;
    const near = Hs * 0.85;
    let trees = '';
    const Rt = rand(311);
    const treeN = Math.round(W / 60);
    for (let k = 0; k < treeN; k += 1) {
      const x = (k + Rt()) * (W / treeN);
      const h = Hs * (0.05 + Rt() * 0.04);
      trees += spruce(x, far + Math.sin(0.8 + (x / W) * 2.2 * Math.PI * 2) * Hs * 0.018 + h * 0.15, h, '#2B4787', 'rgba(214, 228, 248, 0.55)');
    }
    let nearTrees = '';
    for (const [fx0, fh] of [[0.05, 0.2], [0.11, 0.14], [0.93, 0.22], [0.86, 0.13]]) {
      const x = W * fx0;
      nearTrees += spruce(x, near + Hs * 0.04, Hs * fh, '#1B2F63', 'rgba(232, 240, 252, 0.8)');
    }
    // a cottage with a lit window far across the field
    const hx = W * (g.side ? 0.3 : 0.64);
    const hs = clamp(Hs * 0.07, 14, 40);
    const hy = near - hs * 0.15;
    const house = `<circle cx="${r1(hx + hs * 0.1)}" cy="${r1(hy - hs * 0.45)}" r="${r1(hs * 1.3)}" fill="url(#${id}g)"/>`
      + `<rect x="${r1(hx - hs * 0.6)}" y="${r1(hy - hs * 0.75)}" width="${r1(hs * 1.2)}" height="${r1(hs * 0.75)}" fill="#22386E"/>`
      + `<path d="M${r1(hx - hs * 0.78)} ${r1(hy - hs * 0.7)}L${r1(hx)} ${r1(hy - hs * 1.3)}L${r1(hx + hs * 0.78)} ${r1(hy - hs * 0.7)}Z" fill="#EAF1FB"/>`
      + `<rect x="${r1(hx - hs * 0.12)}" y="${r1(hy - hs * 0.55)}" width="${r1(hs * 0.3)}" height="${r1(hs * 0.28)}" rx="1" fill="#FFD983"/>`
      + `<rect x="${r1(hx + hs * 0.3)}" y="${r1(hy - hs * 1.25)}" width="${r1(hs * 0.14)}" height="${r1(hs * 0.3)}" fill="#22386E"/>`;
    // the moon sits between two threads, below the straw
    const moonR = clamp(W * 0.016, 8, 17);
    const b3 = bells[3].g;
    const b4 = bells[4].g;
    const mx = b3 && b4 ? (b3.cx + b4.cx) / 2 : W * 0.8;
    const my = b3 && b4 ? g.strawY + Math.max(moonR * 3, (Math.min(b3.top, b4.top) - g.strawY) * 0.42) : Hs * 0.2;
    skySvg.setAttribute('viewBox', `0 0 ${W} ${r1(Hs)}`);
    skySvg.setAttribute('width', String(W));
    skySvg.setAttribute('height', String(r1(Hs)));
    skySvg.innerHTML = '<defs>'
      + `<linearGradient id="${id}a" x1="0" x2="0" y1="0" y2="1">`
      + '<stop offset="0" stop-color="#091640"/><stop offset=".42" stop-color="#173777"/>'
      + '<stop offset=".7" stop-color="#3E62AC"/><stop offset=".86" stop-color="#7E9AD6"/><stop offset="1" stop-color="#A9BCE4"/>'
      + '</linearGradient>'
      + `<radialGradient id="${id}m"><stop offset="0" stop-color="#FFF4D2" stop-opacity=".5"/><stop offset="1" stop-color="#FFF4D2" stop-opacity="0"/></radialGradient>`
      + `<radialGradient id="${id}g"><stop offset="0" stop-color="#FFD27A" stop-opacity=".55"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient>`
      + `<linearGradient id="${id}h" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#C9D8F2"/><stop offset="1" stop-color="#93AADB"/></linearGradient>`
      + `<linearGradient id="${id}n" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#EEF3FC"/><stop offset="1" stop-color="#B6C7EA"/></linearGradient>`
      + '</defs>'
      + `<rect width="${W}" height="${r1(Hs)}" fill="url(#${id}a)"/>`
      + stars
      + `<circle cx="${r1(mx)}" cy="${r1(my)}" r="${r1(moonR * 5)}" fill="url(#${id}m)"/>`
      + `<circle cx="${r1(mx)}" cy="${r1(my)}" r="${r1(moonR)}" fill="#FFF7DE"/>`
      + `<circle cx="${r1(mx - moonR * 0.3)}" cy="${r1(my + moonR * 0.15)}" r="${r1(moonR * 0.22)}" fill="#F1E3B8" opacity=".6"/>`
      + `<path d="${hillPath(W, far, Hs * 0.018, 0.8, 2.2, Hs)}" fill="url(#${id}h)"/>`
      + trees
      + house
      + `<path d="${hillPath(W, near, Hs * 0.022, 2.1, 1.3, Hs)}" fill="url(#${id}n)"/>`
      + nearTrees;
  }

  function drawFrame(g) {
    const W = g.W;
    const Hw = g.sillY + 2;
    const f = g.frame;
    uid += 1;
    const id = `${NS}-f${uid}`;
    const mx = g.side ? g.stageW : W / 2;
    const mw = f * 0.8;
    const my = Math.round(Hw * 0.36);
    const mh = f * 0.72;
    const cols = [[f, mx - mw / 2], [mx + mw / 2, W - f]];
    const rows = [[f, my - mh / 2], [my + mh / 2, Hw - f * 0.55]];
    const panes = [];
    for (const [y0, y1] of rows) for (const [x0, x1] of cols) panes.push({ x0, x1, y0, y1, low: y1 > my });
    const holes = panes.map((p) => `M${r1(p.x0)} ${r1(p.y0)}H${r1(p.x1)}V${r1(p.y1)}H${r1(p.x0)}Z`).join('');
    let frost = '';
    let mounds = '';
    let bevel = '';
    const fa = frostPaths(5);
    const fb = frostPaths(23);
    for (const [k, p] of panes.entries()) {
      const pw = p.x1 - p.x0;
      const ph = p.y1 - p.y0;
      const s = Math.min(pw, ph) * (p.low ? 0.0062 : 0.0042);
      const corners = p.low
        ? [[p.x0, p.y1, s, -s, 'a'], [p.x1, p.y1, -s, -s, 'b'], [p.x0, p.y0, s * 0.55, s * 0.55, 'b'], [p.x1, p.y0, -s * 0.55, s * 0.55, 'a']]
        : [[p.x0, p.y0, s * 1.1, s * 1.1, k % 2 ? 'a' : 'b'], [p.x1, p.y0, -s * 1.1, s * 1.1, k % 2 ? 'b' : 'a'], [p.x0, p.y1, s * 0.7, -s * 0.7, 'a'], [p.x1, p.y1, -s * 0.7, -s * 0.7, 'b']];
      for (const [x, y, sx, sy, v] of corners) {
        frost += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(Math.abs(sx) * 60)}" fill="url(#${id}z)"/>`;
        frost += `<use href="#${id}${v}" transform="translate(${r1(x)} ${r1(y)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})"/>`;
      }
      if (p.low) {
        const mhgt = clamp(ph * 0.05, 5, 16);
        mounds += `<path d="M${r1(p.x0)} ${r1(p.y1)}L${r1(p.x0)} ${r1(p.y1 - mhgt * 1.3)}C${r1(p.x0 + pw * 0.2)} ${r1(p.y1 - mhgt * 0.6)} ${r1(p.x0 + pw * 0.35)} ${r1(p.y1 - mhgt * 1.1)} ${r1(p.x0 + pw * 0.55)} ${r1(p.y1 - mhgt * 0.75)}S${r1(p.x1 - pw * 0.12)} ${r1(p.y1 - mhgt * 0.4)} ${r1(p.x1)} ${r1(p.y1 - mhgt * 1.2)}L${r1(p.x1)} ${r1(p.y1)}Z" fill="#EEF4FD" opacity=".92"/>`;
      }
      bevel += `<path d="M${r1(p.x0)} ${r1(p.y1)}V${r1(p.y0)}H${r1(p.x1)}" fill="none" stroke="#6E5A3A" stroke-opacity=".38" stroke-width="2.4"/>`
        + `<path d="M${r1(p.x1)} ${r1(p.y0)}V${r1(p.y1)}H${r1(p.x0)}" fill="none" stroke="#FFF8EA" stroke-opacity=".7" stroke-width="1.6"/>`;
    }
    const frostDef = (p, key) => `<g id="${id}${key}" fill="none" stroke="#F4F8FF" stroke-linecap="round">`
      + `<path d="${p.thick}" stroke-width="2.4" stroke-opacity=".5" vector-effect="non-scaling-stroke"/>`
      + `<path d="${p.thin}" stroke-width="1.2" stroke-opacity=".55" vector-effect="non-scaling-stroke"/></g>`;
    frameSvg.setAttribute('viewBox', `0 0 ${W} ${r1(Hw)}`);
    frameSvg.setAttribute('width', String(W));
    frameSvg.setAttribute('height', String(r1(Hw)));
    frameSvg.innerHTML = '<defs>'
      + frostDef(fa, 'a') + frostDef(fb, 'b')
      + `<radialGradient id="${id}z"><stop offset="0" stop-color="#F2F7FF" stop-opacity=".34"/><stop offset=".6" stop-color="#F2F7FF" stop-opacity=".08"/><stop offset="1" stop-color="#F2F7FF" stop-opacity="0"/></radialGradient>`
      + `<linearGradient id="${id}w" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#F3E9D6"/><stop offset=".5" stop-color="#E6D6BA"/><stop offset="1" stop-color="#D4BF9C"/></linearGradient>`
      + '</defs>'
      + mounds
      + frost
      + `<path d="M0 0H${W}V${r1(Hw)}H0Z${holes}" fill="url(#${id}w)" fill-rule="evenodd"/>`
      + bevel
      // the putty line around the outer frame and a warm lamp-light rim at the bottom rail
      + `<path d="M${r1(f * 0.35)} ${r1(Hw)}V${r1(f * 0.35)}H${r1(W - f * 0.35)}V${r1(Hw)}" fill="none" stroke="#B9A584" stroke-opacity=".55" stroke-width="1.2"/>`;
  }

  function strawY(g, x) {
    const t = clamp((x - g.sx0) / (g.sx1 - g.sx0), 0, 1);
    return g.strawY + 4 * g.sag * t * (1 - t);
  }

  function drawStraw(g) {
    const W = g.W;
    const H = g.sillY;
    const sw = g.sw;
    const d = `M${r1(g.sx0)} ${r1(g.strawY)}Q${r1((g.sx0 + g.sx1) / 2)} ${r1(g.strawY + 2 * g.sag)} ${r1(g.sx1)} ${r1(g.strawY)}`;
    let out = '';
    // the two threads it hangs from, tied to little nails in the frame
    for (const t of [0.035, 0.965]) {
      const x = g.sx0 + (g.sx1 - g.sx0) * t;
      const y = strawY(g, x);
      const top = g.frame * 0.5;
      const nx = x + (t < 0.5 ? -1 : 1) * sw * 1.2;
      out += `<path d="M${r1(x)} ${r1(y)}L${r1(nx)} ${r1(top)}" stroke="#9E2238" stroke-width="2.2" stroke-linecap="round"/>`
        + `<circle cx="${r1(nx)}" cy="${r1(top)}" r="${r1(Math.max(2.6, sw * 0.32))}" fill="#7C6A55"/>`
        + `<circle cx="${r1(nx - 0.8)}" cy="${r1(top - 0.8)}" r="${r1(Math.max(1, sw * 0.12))}" fill="#E8DDC9"/>`;
    }
    out += `<path d="${d}" transform="translate(0 ${r1(sw * 0.9)})" fill="none" stroke="#0B1638" stroke-opacity=".28" stroke-width="${r1(sw * 1.1)}" stroke-linecap="round"/>`
      + `<path d="${d}" fill="none" stroke="#A9781D" stroke-width="${r1(sw)}" stroke-linecap="round"/>`
      + `<path d="${d}" transform="translate(0 ${r1(-sw * 0.1)})" fill="none" stroke="#E7BC52" stroke-width="${r1(sw * 0.66)}" stroke-linecap="round"/>`
      + `<path d="${d}" transform="translate(0 ${r1(-sw * 0.24)})" fill="none" stroke="#FFF0BE" stroke-width="${r1(sw * 0.2)}" stroke-linecap="round" stroke-opacity=".9"/>`;
    // joints of the straw
    for (let k = 1; k < 9; k += 1) {
      const x = g.sx0 + ((g.sx1 - g.sx0) * k) / 9 + (k % 2 ? sw : -sw);
      const y = strawY(g, x);
      out += `<path d="M${r1(x - 1)} ${r1(y - sw * 0.5)}L${r1(x + 1)} ${r1(y + sw * 0.5)}" stroke="#8C5F12" stroke-width="2" stroke-opacity=".7"/>`
        + `<path d="M${r1(x + 1.4)} ${r1(y - sw * 0.42)}L${r1(x + 2.6)} ${r1(y + sw * 0.2)}" stroke="#FFF3CC" stroke-width="1.2" stroke-opacity=".8"/>`;
    }
    // red wraps where the bells' threads are tied
    for (const b of bells) {
      if (!b.g) continue;
      const x = b.g.cx;
      const y = strawY(g, x);
      out += `<path d="M${r1(x - 3)} ${r1(y - sw * 0.56)}L${r1(x - 3)} ${r1(y + sw * 0.56)}M${r1(x + 2)} ${r1(y - sw * 0.56)}L${r1(x + 2)} ${r1(y + sw * 0.56)}" stroke="#B3324A" stroke-width="2.6" stroke-linecap="round"/>`
        + `<circle cx="${r1(x)}" cy="${r1(y + sw * 0.5)}" r="${r1(Math.max(2.4, sw * 0.3))}" fill="#C23A50"/>`;
    }
    strawSvg.setAttribute('viewBox', `0 0 ${W} ${r1(H)}`);
    strawSvg.setAttribute('width', String(W));
    strawSvg.setAttribute('height', String(r1(H)));
    strawSvg.innerHTML = out;
  }

  // -------------------------------------------------------------------------
  // Layout from the root's own size
  // -------------------------------------------------------------------------

  function measure(W, H) {
    const side = H < 470 && W > H * 1.45;
    const pad = clamp(Math.min(W, H) * 0.03, 10, 22);
    const g = { W, H, side, pad };
    g.frame = Math.round(clamp(Math.min(W, H) * 0.026, 9, 20));
    if (side) {
      g.colW = clamp(W * 0.37, 260, 360);
      g.stageW = W - g.colW;
      g.sillY = Math.round(H - clamp(H * 0.27, 84, 116));
      g.strawY = g.frame + clamp(H * 0.05, 10, 22);
      g.bx0 = g.frame + 2;
      g.bx1 = g.stageW - 6;
      g.bellBottom = g.sillY - 14;
      g.hang = 0.98;
      g.beadZone = { x0: pad + 6, x1: g.stageW - pad, y0: g.sillY + 16, y1: H - 8, maxS: 25 };
      const es = clamp((H - g.sillY) * 0.98, 64, 108);
      g.elf = { x: g.stageW - es * 0.08, y: H - es - 1, s: es };
      const sx = g.elf.x + es * 0.98;
      g.say = { x: sx, y: g.sillY + 6, w: W - pad * 0.7 - sx, h: H - g.sillY - 12 };
      const gh = clamp(H * 0.12, 32, 48);
      g.glasses = { x: W - g.frame - 8 - gh * 2.5, y: g.sillY + 6 - gh, h: gh };
      g.panel = { x: g.stageW + 8, y: g.frame + 6, w: W - g.stageW - g.frame - 14, h: g.glasses.y - g.frame - 12, cols: 2 };
    } else {
      const wide = W >= 900;
      g.stageW = W;
      const gap = 8;
      const btnH = 52;
      const cols = 3;
      const rows = Math.ceil(6 / cols);
      const panelH = rows * btnH + (rows - 1) * gap;
      const es = wide ? clamp(H * 0.21, 92, 150) : clamp(Math.min(W * 0.23, H * 0.15), 66, 116);
      const beadS = wide ? 46 : W < 500 ? 32 : 38;
      const bottom = H - pad;
      let rowTop;
      if (wide) {
        const rowH = Math.max(es, panelH);
        rowTop = bottom - rowH;
        const pw = Math.min(500, W * 0.44);
        g.panel = { x: W - pad - pw, y: rowTop + (rowH - panelH) / 2, w: pw, h: panelH, cols };
        g.elf = { x: pad * 1.3, y: bottom - es + pad * 0.3, s: es };
        const sx = g.elf.x + es * 0.96;
        g.say = { x: sx, y: rowTop - 4, w: g.panel.x - 18 - sx, h: rowH + 4 };
      } else {
        const panelTop = bottom - panelH;
        const pw = Math.min(W - 2 * pad, 500);
        g.panel = { x: (W - pw) / 2, y: panelTop, w: pw, h: panelH, cols };
        rowTop = panelTop - 10 - es;
        // the elf and his bubble, centred as a group on a wider screen
        const sw = Math.min(W - pad - es * 0.96 - pad * 0.4, 470);
        const gx = Math.max(pad * 0.4, (W - (es * 0.96 + sw)) / 2);
        g.elf = { x: gx, y: rowTop, s: es };
        const sx = g.elf.x + es * 0.96;
        g.say = { x: sx, y: rowTop, w: sw, h: es };
      }
      const beadH = beadS * (wide ? 2.0 : 2.9);
      const by1 = rowTop - 6;
      g.beadZone = { x0: wide ? W * 0.14 : pad + 4, x1: wide ? W * 0.86 : W - pad - 4, y0: by1 - beadH, y1: by1, maxS: beadS };
      g.sillY = Math.round(g.beadZone.y0 - (wide ? 16 : 10));
      g.strawY = g.frame + clamp(H * 0.035, 12, 30);
      g.bx0 = wide ? W * 0.1 : g.frame * 0.6;
      g.bx1 = wide ? W * 0.9 : W - g.frame * 0.6;
      g.bellBottom = g.sillY - clamp(H * 0.04, 14, 30);
      g.hang = 0.82;
      const gh = clamp(W * 0.05, 34, 62);
      g.glasses = { x: W - g.frame - 8 - gh * 2.5, y: g.sillY + 7 - gh, h: gh };
    }
    g.sag = clamp(W * 0.012, 4, 14);
    g.sw = clamp(Math.min(W, H) * 0.017, 7, 12);
    g.pitch = (g.bx1 - g.bx0) / 5;
    g.sx0 = Math.max(g.frame + 4, g.bx0 + g.pitch * 0.12);
    g.sx1 = Math.min(g.stageW - (g.side ? 2 : g.frame + 4), g.bx1 - g.pitch * 0.12);
    return g;
  }

  function placeBells(g) {
    const zone = g.bellBottom - g.strawY;
    const maxW = Math.min(g.pitch * (g.side ? 0.8 : 0.9), zone * (g.side ? 0.36 : 0.37), 140);
    for (const b of bells) {
      const i = b.i;
      const w = maxW * SCALE[i];
      const h = w * 1.5;
      const cx = g.bx0 + g.pitch * (i + 0.5);
      const knot = strawY(g, cx);
      let bottom = g.strawY + zone * g.hang - DROP[i] * zone * 0.55;
      bottom = Math.min(bottom, g.bellBottom);
      bottom = Math.max(bottom, knot + h + 16);
      const top = bottom - h;
      const hw = Math.min(g.pitch - 4, Math.max(w + 26, 64));
      const bx = cx - hw / 2;
      const by = knot - 3;
      const bh = bottom - by + 14;
      const tb = top - knot; // where the body starts below the knot
      b.g = { cx, w, h, top, bottom, knot };
      b.hk = clamp(64 / (tb + 40), 0.07, 0.55);
      px(b.el, { '--x': bx, '--y': by, '--w': hw, '--h': bh });
      px(b.hang, { '--hx': hw / 2, '--hy': 3 });
      px(b.thread, { '--len': tb + h * 0.05 + 1, '--tw': clamp(w * 0.03, 1.8, 3) });
      px(b.body, { '--bt': tb, '--bw': w, '--bh': h });
    }
  }

  function placeSay(g) {
    px(elfEl, { '--x': g.elf.x, '--y': g.elf.y, '--s': g.elf.s });
    px(sayEl, { '--x': g.say.x, '--y': g.say.y, '--w': g.say.w, '--h': g.say.h });
    px(glassesEl, { '--x': g.glasses.x, '--y': g.glasses.y, '--h': g.glasses.h });
    px(sillEl, { '--y': g.sillY });
  }

  function placePanel(g) {
    const p = g.panel;
    px(panel, { '--x': p.x, '--y': p.y, '--w': p.w, '--h': p.h, '--cols': String(p.cols) });
  }

  // -------------------------------------------------------------------------
  // The bead string on the sill
  // -------------------------------------------------------------------------

  function makeBead(i, d) {
    const el = document.createElement('span');
    el.className = `${NS}__bead`;
    px(el, { '--c': BELLS[i].c, '--cd': BELLS[i].cd, '--cl': BELLS[i].cl });
    let pips = '';
    for (let k = 0; k < PIPS[i].length; k += 1) pips += '<i></i>';
    el.innerHTML = `<span class="${NS}__gem"></span><span class="${NS}__pips">${pips}</span>`;
    const dots = el.querySelectorAll('i');
    PIPS[i].forEach(([x, y], k) => px(dots[k], { '--px': `${50 + x * 24}%`, '--py': `${50 + y * 24}%` }));
    return { i, d, el };
  }

  function renderBeads(notes, mode, filled) {
    beadMode = mode;
    beadRow.textContent = '';
    beads = notes.map(([i, d]) => {
      const bead = makeBead(i, d);
      if (filled) bead.el.classList.add('is-done');
      beadRow.append(bead.el);
      return bead;
    });
    beadsEl.classList.toggle('is-mine', mode !== 'tune');
    if (geo) placeBeads(geo);
  }

  function placeBeads(g) {
    const z = g.beadZone;
    const availW = z.x1 - z.x0;
    const n = beads.length;
    px(beadsEl, { '--x': z.x0, '--y': z.y0, '--w': availW, '--h': z.y1 - z.y0 });
    const H = z.y1 - z.y0;
    const top = beadMode === 'tune' ? 0 : 24; // room for the "Mano melodija" tag
    const Hr = H - top;
    let rows = 1;
    const units = [];
    let u = 0;
    for (let k = 0; k < n; k += 1) {
      units.push(u);
      u += 1 + (beadMode === 'tune' ? Math.max(0, beads[k].d - 1) * 0.6 : 0);
    }
    const U = n ? units[n - 1] + 1 : 0;
    let s = n ? Math.min(z.maxS, availW / (U * 1.32), Hr / 1.5) : z.maxS;
    let perRow = n;
    if (beadMode !== 'tune' && n > 8 && s < z.maxS * 0.66) {
      rows = 2;
      perRow = Math.ceil(n / 2);
      s = Math.min(z.maxS * 0.86, availW / (perRow * 1.32), Hr / 2.6);
    }
    const pitch = s * 1.32;
    const lines = [];
    for (let r = 0; r < rows; r += 1) {
      const from = r * perRow;
      const to = Math.min(n, from + perRow);
      const span = rows === 1 ? U : to - from;
      const x0 = (availW - span * pitch) / 2 + pitch / 2;
      const y = rows === 1 ? top + Hr * 0.5 : top + Hr * (r ? 0.75 : 0.27);
      const pts = [];
      for (let k = from; k < to; k += 1) {
        const ux = rows === 1 ? units[k] : k - from;
        const x = x0 + ux * pitch;
        const yy = y + Math.sin(k * 1.3 + 0.4) * s * 0.07;
        px(beads[k].el, { '--bx': x - s / 2, '--by': yy - s / 2, '--s': s });
        beads[k].cx = x;
        beads[k].cy = yy;
        beads[k].s = s;
        beads[k].el.style.setProperty('--tilt', `${((k * 37) % 13) - 6}deg`);
        pts.push([x, yy]);
      }
      lines.push({ y, pts, x0: x0 - pitch * 0.5, x1: x0 + (span - 0.5) * pitch });
    }
    // the cotton string, a little loose, with a knot at each end
    let d = '';
    let knots = '';
    for (const L of lines) {
      if (!L.pts.length) {
        const y = top + Hr * 0.5;
        d += `M${r1(availW * 0.04)} ${r1(y)}C${r1(availW * 0.3)} ${r1(y - 6)} ${r1(availW * 0.6)} ${r1(y + 7)} ${r1(availW * 0.96)} ${r1(y)}`;
        continue;
      }
      const first = L.pts[0];
      const last = L.pts[L.pts.length - 1];
      const ax = Math.max(4, first[0] - pitch * 0.9);
      const bx = Math.min(availW - 4, last[0] + pitch * 0.9);
      d += `M${r1(ax)} ${r1(first[1] + s * 0.18)}Q${r1((ax + first[0]) / 2)} ${r1(first[1] + s * 0.32)} ${r1(first[0])} ${r1(first[1])}`;
      for (let k = 1; k < L.pts.length; k += 1) {
        const [x0, y0] = L.pts[k - 1];
        const [x1, y1] = L.pts[k];
        d += `Q${r1((x0 + x1) / 2)} ${r1((y0 + y1) / 2 + s * 0.12)} ${r1(x1)} ${r1(y1)}`;
      }
      d += `Q${r1((last[0] + bx) / 2)} ${r1(last[1] + s * 0.32)} ${r1(bx)} ${r1(last[1] + s * 0.14)}`;
      knots += `<circle cx="${r1(ax)}" cy="${r1(first[1] + s * 0.18)}" r="${r1(Math.max(2.4, s * 0.12))}" fill="#B3324A"/>`
        + `<circle cx="${r1(bx)}" cy="${r1(last[1] + s * 0.14)}" r="${r1(Math.max(2.4, s * 0.12))}" fill="#B3324A"/>`;
    }
    stringSvg.setAttribute('viewBox', `0 0 ${r1(availW)} ${r1(H)}`);
    stringSvg.setAttribute('width', String(r1(availW)));
    stringSvg.setAttribute('height', String(r1(H)));
    stringSvg.innerHTML = `<path d="${d}" transform="translate(1 3)" fill="none" stroke="#3B220C" stroke-opacity=".28" stroke-width="3.4" stroke-linecap="round"/>`
      + `<path d="${d}" fill="none" stroke="#B3324A" stroke-width="2.6" stroke-linecap="round"/>`
      + `<path d="${d}" fill="none" stroke="#FFFFFF" stroke-opacity=".75" stroke-width="2.6" stroke-dasharray="1.6 3.2" stroke-linecap="round"/>`
      + knots;
  }

  // -------------------------------------------------------------------------
  // Snow behind the glass (a canvas; still in calm mode)
  // -------------------------------------------------------------------------

  const snowCtx = snowCanvas.getContext ? snowCanvas.getContext('2d') : null;
  let flakes = [];
  let sparkleUntil = 0;
  let dprNow = 1;

  function seedSnow(g) {
    const Rr = rand(42);
    const W = g.W;
    const H = g.sillY;
    const count = Math.round(clamp((W * H) / 7000, 36, 130));
    flakes = [];
    for (let k = 0; k < count; k += 1) {
      const far = Rr() < 0.6;
      flakes.push({
        x: Rr() * W,
        y: Rr() * H,
        r: far ? 0.8 + Rr() * 1.1 : 1.6 + Rr() * 1.9,
        vy: far ? 10 + Rr() * 12 : 22 + Rr() * 22,
        a: far ? 0.45 + Rr() * 0.3 : 0.7 + Rr() * 0.3,
        ph: Rr() * Math.PI * 2,
        sw: 6 + Rr() * 14,
        gold: Rr() < 0.4,
      });
    }
  }

  function sizeSnow(g) {
    dprNow = Math.min(2, window.devicePixelRatio || 1);
    snowCanvas.width = Math.max(1, Math.round(g.W * dprNow));
    snowCanvas.height = Math.max(1, Math.round(g.sillY * dprNow));
    px(snowCanvas, { '--w': g.W, '--h': g.sillY });
  }

  function drawSnow(now) {
    if (!snowCtx || !geo) return;
    const c = snowCtx;
    c.setTransform(dprNow, 0, 0, dprNow, 0, 0);
    c.clearRect(0, 0, geo.W, geo.sillY);
    const sparkle = now < sparkleUntil;
    const t = now / 1000;
    for (const f of flakes) {
      const x = f.x + Math.sin(t * 0.6 + f.ph) * f.sw;
      if (sparkle && f.gold) {
        const tw = 0.55 + 0.45 * Math.sin(t * 9 + f.ph * 3);
        c.fillStyle = `rgba(255, 226, 140, ${(0.25 * tw).toFixed(3)})`;
        c.beginPath();
        c.arc(x, f.y, f.r * 3.2, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = `rgba(255, 244, 205, ${(0.95 * tw).toFixed(3)})`;
      } else {
        c.fillStyle = `rgba(255, 255, 255, ${f.a.toFixed(2)})`;
      }
      c.beginPath();
      c.arc(x, f.y, f.r, 0, Math.PI * 2);
      c.fill();
    }
  }

  function stepSnow(dt) {
    if (!geo) return;
    const H = geo.sillY;
    for (const f of flakes) {
      f.y += f.vy * dt;
      if (f.y > H + 4) {
        f.y = -4;
        f.x = Math.random() * geo.W;
      }
    }
  }

  function layout() {
    const W = box.clientWidth;
    const H = box.clientHeight;
    if (W < 60 || H < 60) return;
    const g = measure(W, H);
    geo = g;
    box.classList.toggle('is-side', g.side);
    box.classList.toggle('is-wide', !g.side && W >= 900);
    box.classList.toggle('is-small', !g.side && W < 500);
    placeBells(g);
    drawSky(g);
    drawFrame(g);
    drawStraw(g);
    placeSay(g);
    placePanel(g);
    placeBeads(g);
    px(box, { '--sill-y': g.sillY, '--frame': g.frame });
    const oldW = snowCanvas.width;
    sizeSnow(g);
    if (!flakes.length || Math.abs(oldW - snowCanvas.width) > 2) seedSnow(g);
    drawSnow(performance.now());
    if (spoonAt !== null) spoonTo(spoonAt, true);
    paintBells();
    wakeLoop();
  }

  // -------------------------------------------------------------------------
  // The bells move: a damped swing from the top (a glow and a pulse in calm mode)
  // -------------------------------------------------------------------------

  let raf = 0;
  let lastT = 0;
  let hidden = typeof document !== 'undefined' && document.hidden;
  const DAMP = 2.3;
  const period = (i) => 0.82 + 0.38 * SCALE[i];

  function paintBells(now = performance.now()) {
    const t = now / 1000;
    for (const b of bells) {
      const idle = calm ? 0 : Math.sin(t * (0.8 + b.i * 0.07) + b.i * 1.7) * 0.9;
      const a = b.ang + idle;
      b.hang.style.transform = `rotate(${(a * b.hk).toFixed(2)}deg)`;
      b.body.style.transform = `rotate(${(a * (1 - b.hk)).toFixed(2)}deg)`;
      if (b.clap) b.clap.style.transform = `rotate(${(-b.ang * 0.85).toFixed(2)}deg)`;
    }
  }

  function tick(now) {
    raf = 0;
    if (dead || hidden) return;
    const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 1 / 60;
    lastT = now;
    for (const b of bells) {
      if (b.ang === 0 && b.vel === 0) continue;
      const w0 = (2 * Math.PI) / period(b.i);
      for (let s = 0; s < 2; s += 1) {
        const h = dt / 2;
        b.vel += (-w0 * w0 * b.ang - DAMP * b.vel) * h;
        b.ang += b.vel * h;
      }
      if (Math.abs(b.ang) < 0.02 && Math.abs(b.vel) < 0.3) {
        b.ang = 0;
        b.vel = 0;
      }
    }
    if (!calm) {
      stepSnow(dt);
      drawSnow(now);
      paintBells(now);
    }
    wakeLoop();
  }

  function wakeLoop() {
    if (dead || raf || hidden || calm) return;
    raf = requestAnimationFrame(tick);
  }

  function kick(i, dir, amp) {
    if (calm) return;
    const b = bells[i];
    const w0 = (2 * Math.PI) / period(i);
    const A = amp || 9 + (1 - SCALE[i]) * 16;
    b.vel = clamp(b.vel + dir * A * w0, -A * w0 * 1.5, A * w0 * 1.5);
    wakeLoop();
  }

  function ringBell(i, opts = {}) {
    const b = bells[i];
    if (soundOn && sound) sound.ring(BELLS[i].freq, opts.level || 1);
    const dir = opts.dir || (Math.random() < 0.5 ? -1 : 1);
    if (!calm) {
      kick(i, dir, opts.amp);
      b.flash.animate([
        { opacity: 0, transform: 'scale(.55)' },
        { opacity: 1, transform: 'scale(1)', offset: 0.16 },
        { opacity: 0, transform: 'scale(1.75)' },
      ], { duration: 950, easing: 'cubic-bezier(.2,.7,.3,1)' });
      b.art.animate([{ scale: '1' }, { scale: '1.05', offset: 0.18 }, { scale: '1' }], { duration: 420, easing: 'ease-out' });
      if (opts.by === 'elf') spoonTap();
    } else {
      b.art.animate([{ scale: '1' }, { scale: '1.06', offset: 0.3 }, { scale: '1' }], { duration: 560, easing: 'ease-out' });
      b.flash.animate([{ opacity: 0 }, { opacity: 0.95, offset: 0.2 }, { opacity: 0 }], { duration: 1000, easing: 'ease-out' });
    }
  }

  // the bell that is wanted bounces to show itself (in calm mode it glows)
  function showBell(i) {
    const el = bells[i].el;
    el.classList.remove('is-show');
    void el.offsetWidth;
    el.classList.add('is-show');
  }

  function clearWant() {
    for (const b of bells) b.el.classList.remove('is-want', 'is-show');
    for (const bead of beads) bead.el.classList.remove('is-next');
  }

  function paintNext() {
    clearWant();
    if (phase !== 'child' || pos >= phrase.length) return;
    const want = phrase[pos][0];
    bells[want].el.classList.add('is-want');
    if (beads[pos]) beads[pos].el.classList.add('is-next');
  }

  // -------------------------------------------------------------------------
  // The elf's teaspoon, sparks and gems
  // -------------------------------------------------------------------------

  let spoonPos = null;

  function spoonTo(i, instant) {
    const b = bells[i];
    if (calm || !b.g || !geo) return;
    spoonAt = i;
    const s = clamp(b.g.h * 0.95, 44, 120);
    const w = s / 3;
    const r = 34;
    const rad = (r * Math.PI) / 180;
    const tx = b.g.cx + b.g.w * 0.36;
    const ty = b.g.top + b.g.h * 0.64;
    const L = s * 0.77;
    const ox = -Math.sin(rad) * L;
    const oy = Math.cos(rad) * L;
    const next = { x: tx - ox - w / 2, y: ty - oy - s * 0.03, r };
    px(spoon, { '--sw': w, '--sh': s });
    const T = (p) => `translate(${r1(p.x)}px, ${r1(p.y)}px) rotate(${p.r}deg)`;
    if (!instant && spoonPos && spoon.classList.contains('is-on')) {
      const mid = { x: (spoonPos.x + next.x) / 2, y: Math.min(spoonPos.y, next.y) - clamp(Math.abs(next.x - spoonPos.x) * 0.35, 14, 60), r: r - 18 };
      spoon.animate([{ transform: T(spoonPos) }, { transform: T(mid), offset: 0.5 }, { transform: T(next) }], { duration: 160, easing: 'cubic-bezier(.3,.6,.4,1)' });
    }
    spoon.style.transform = T(next);
    spoon.classList.add('is-on');
    spoonPos = next;
  }

  function spoonTap() {
    if (calm || !spoon.classList.contains('is-on')) return;
    const svg = spoon.firstElementChild;
    if (svg) svg.animate([{ rotate: '-14deg' }, { rotate: '3deg', offset: 0.35 }, { rotate: '-5deg' }], { duration: 260, easing: 'ease-out' });
  }

  function spoonHome() {
    spoon.classList.remove('is-on');
    spoonAt = null;
    spoonPos = null;
  }

  function beadCenter(bead) {
    const z = geo.beadZone;
    return { x: z.x0 + bead.cx, y: z.y0 + bead.cy, s: bead.s };
  }

  function burst(bead) {
    if (!geo || !bead.s) return;
    const { x, y, s } = beadCenter(bead);
    const n = calm ? 4 : 7;
    for (let k = 0; k < n; k += 1) {
      const a = (k / n) * Math.PI * 2 + Math.random() * 0.5;
      const d = s * (0.9 + Math.random() * 0.6);
      const el = document.createElement('i');
      el.className = `${NS}__spark`;
      px(el, { '--x': x, '--y': y, '--dx': Math.cos(a) * d, '--dy': Math.sin(a) * d - s * 0.3, '--s': 5 + Math.random() * 5 });
      el.style.setProperty('--sc', k % 3 === 0 ? BELLS[bead.i].cl : '#FFE7A0');
      fx.append(el);
      later(() => el.remove(), 900);
    }
  }

  function celebrate() {
    if (!geo) return;
    const count = calm ? 10 : 22;
    for (let k = 0; k < count; k += 1) {
      const g = document.createElement('i');
      g.className = `${NS}__glint`;
      const x = geo.stageW * (0.05 + 0.9 * ((k + Math.random() * 0.8) / count));
      const y = geo.sillY * (0.45 + Math.random() * 0.5);
      px(g, { '--x': x, '--y': y, '--s': 8 + Math.random() * 11, '--rise': 70 + Math.random() * 110 });
      g.style.setProperty('--d', `${Math.round(Math.random() * 1200)}ms`);
      g.style.setProperty('--r', `${Math.round(Math.random() * 90 - 45)}deg`);
      fx.append(g);
      later(() => g.remove(), 4200);
    }
  }

  function flashBead(bead, fill) {
    const el = bead.el;
    if (fill) {
      el.classList.add('is-done');
      burst(bead);
    }
    el.classList.remove('is-lit');
    void el.offsetWidth;
    el.classList.add('is-lit');
  }

  // -------------------------------------------------------------------------
  // The elf plays (driven by our own timers, never by the audio clock)
  // -------------------------------------------------------------------------

  function timeline(notes, beat) {
    let at = 0;
    const out = notes.map(([i, d]) => {
      const n = { i, at };
      at += d * beat;
      return n;
    });
    return { notes: out, end: at };
  }

  function stopPlay() {
    for (const t of playTimers) clearTimeout(t);
    playTimers.clear();
    elfEl.classList.remove('is-playing');
    spoonHome();
  }

  function elfPlay(notes, end, opts, onEnd) {
    stopPlay();
    if (hidden) {
      // a hidden tab: play when the child is back
      resumeFn = () => elfPlay(notes, end, opts, onEnd);
      return;
    }
    elfEl.classList.add('is-playing');
    const lead = opts.lead === undefined ? 600 : opts.lead;
    notes.forEach((nt, k) => {
      if (!calm) later(() => spoonTo(nt.i), Math.max(0, lead + nt.at - 170), playTimers);
      later(() => {
        ringBell(nt.i, { dir: k % 2 ? 1 : -1, by: 'elf', level: 0.92 });
        const bead = beads[k];
        if (bead) flashBead(bead, opts.fill);
        if (opts.onNote) opts.onNote(nt, k);
      }, lead + nt.at, playTimers);
    });
    later(() => {
      elfEl.classList.remove('is-playing');
      spoonHome();
      onEnd();
    }, lead + end + (opts.tail === undefined ? 350 : opts.tail), playTimers);
  }

  // -------------------------------------------------------------------------
  // The tune, phrase by phrase
  // -------------------------------------------------------------------------

  function playStep(again) {
    stopPlay();
    phase = 'elf';
    pos = 0;
    wrongs = 0;
    phrase = STEPS[step];
    renderBeads(phrase, 'tune');
    clearWant();
    paintPanel();
    const line = again ? LINES.again : LINES.listen[step];
    say(line, `${line} ${elfName} skambina, o tu klausyk. ${step + 1} dalis iš 4.`);
    const { notes, end } = timeline(phrase, BEAT);
    elfPlay(notes, end, { lead: again ? 500 : 900 }, childTurn);
  }

  function childTurn() {
    phase = 'child';
    pos = 0;
    wrongs = 0;
    for (const bead of beads) bead.el.classList.remove('is-done', 'is-lit', 'is-nope');
    paintPanel();
    paintNext();
    const w = phrase[0][0];
    say(pick(LINES.turn), `Tavo eilė. Pradėk nuo ${ORD_GEN[w]} varpelio (${w + 1}).`);
  }

  function childNote(i) {
    const want = phrase[pos][0];
    const bead = beads[pos];
    if (i === want) {
      bead.el.classList.remove('is-next', 'is-nope');
      bead.el.classList.add('is-done');
      burst(bead);
      pos += 1;
      wrongs = 0;
      if (pos >= phrase.length) {
        stepDone();
        return;
      }
      paintNext();
      const w = phrase[pos][0];
      srEl.textContent = `Teisingai! Kitas – ${ORD[w]} varpelis (${w + 1}).`;
      return;
    }
    wrongs += 1;
    bead.el.classList.remove('is-nope');
    void bead.el.offsetWidth;
    bead.el.classList.add('is-nope');
    const tail = `Tai buvo ${ORD[i]} varpelis. Reikia ${ORD_GEN[want]} (${want + 1}).`;
    if (wrongs >= 2) {
      showBell(want);
      const line = calm ? LINES.showCalm : LINES.show;
      say(line, `${line} ${tail}`);
    } else {
      const line = pick(LINES.wrong);
      say(line, `${line} ${tail}`);
    }
  }

  function stepDone() {
    phase = 'between';
    clearWant();
    paintPanel();
    const line = pick(LINES.good);
    say(line, `${line} ${step + 1} dalis iš 4 suskambėjo.`);
    // the bells cheer a little
    bells.forEach((b, k) => later(() => kick(b.i, k % 2 ? 1 : -1, 4), k * 70));
    if (!calm) beads.forEach((bead, k) => later(() => flashBead(bead, false), k * 45));
    later(() => {
      if (step < STEPS.length - 1) {
        step += 1;
        playStep(false);
      } else {
        finale();
      }
    }, calm ? 1600 : 2000);
  }

  // all four steps done: the elf and the bells play the whole line once more, everything
  // swinging and the snow sparkling
  function finale() {
    phase = 'finale';
    phrase = STEPS[STEPS.length - 1];
    renderBeads(phrase, 'tune');
    clearWant();
    paintPanel();
    say(LINES.finale);
    const { notes, end } = timeline(phrase, BEAT_FINALE);
    sparkleUntil = performance.now() + 700 + end + 2600;
    box.classList.add('is-party');
    celebrate();
    elfPlay(notes, end, {
      lead: 700,
      fill: true,
      tail: 700,
      onNote: (nt) => {
        if (calm) return;
        for (const b of bells) if (b.i !== nt.i) kick(b.i, Math.random() < 0.5 ? -1 : 1, 2.5);
      },
    }, () => {
      box.classList.remove('is-party');
      celebrate();
      if (!doneCalled) {
        doneCalled = true;
        try {
          if (ctx && typeof ctx.done === 'function') ctx.done();
        } catch (error) {
          /* the calendar keeps its own books */
        }
      }
      later(() => goFree(true), calm ? 900 : 1400);
    });
  }

  function startTune(focusBell) {
    stopPlay();
    rec = null;
    step = 0;
    doneCalled = false;
    fx.querySelectorAll(`.${NS}__glint`).forEach((g) => g.remove());
    box.classList.remove('is-party');
    playStep(false);
    if (focusBell) bells[0].el.focus({ preventScroll: true });
  }

  // -------------------------------------------------------------------------
  // Free play: the bells are the child's; record, listen, clear
  // -------------------------------------------------------------------------

  function mineNotes() {
    return mine ? mine.n.map((i) => [i, 1]) : [];
  }

  function goFree(afterTune) {
    stopPlay();
    rec = null;
    phase = 'free';
    clearWant();
    renderBeads(mineNotes(), 'mine', true);
    paintPanel();
    const line = afterTune ? LINES.freeDone : mine ? LINES.freeSaved : LINES.free;
    say(line, `${line} Klavišai nuo 1 iki 5 skambina varpeliais. „Įrašyti“ įrašo tavo melodiją.`);
  }

  function startRec() {
    stopPlay();
    phase = 'rec';
    rec = { n: [], t: [], last: 0 };
    renderBeads([], 'mine');
    paintPanel();
    say(LINES.recording, 'Įrašinėju. Skambink varpeliais, o pabaigoje spausk „Baigti“.');
  }

  function recNote(i) {
    const now = performance.now();
    const t = rec.n.length ? rec.t[rec.t.length - 1] + Math.min(REC_GAP, Math.max(70, now - rec.last)) : 0;
    rec.n.push(i);
    rec.t.push(Math.round(t));
    rec.last = now;
    const bead = makeBead(i, 1);
    bead.el.classList.add('is-done');
    beadRow.append(bead.el);
    beads.push(bead);
    if (geo) placeBeads(geo);
    burst(bead);
    if (rec.n.length >= REC_MAX) finishRec(true);
  }

  function finishRec(full) {
    const got = rec && rec.n.length ? { n: rec.n.slice(), t: rec.t.slice() } : null;
    rec = null;
    phase = 'free';
    if (got) {
      mine = got;
      persist();
    }
    renderBeads(mineNotes(), 'mine', true);
    paintPanel();
    if (!got) say(LINES.recEmpty);
    else say(full ? LINES.recFull : LINES.recorded);
  }

  function listen() {
    if (phase === 'playback') {
      stopPlay();
      phase = 'free';
      paintPanel();
      say(LINES.free);
      return;
    }
    if (phase === 'rec') finishRec(false);
    if (!mine) {
      say(LINES.noRec);
      return;
    }
    phase = 'playback';
    renderBeads(mineNotes(), 'mine', true);
    paintPanel();
    say(LINES.playing);
    const notes = mine.n.map((i, k) => ({ i, at: mine.t[k] }));
    const end = mine.t[mine.t.length - 1] + 450;
    elfPlay(notes, end, { lead: 450 }, () => {
      phase = 'free';
      paintPanel();
      say(LINES.played);
    });
  }

  function clearMine() {
    stopPlay();
    rec = null;
    mine = null;
    persist();
    phase = 'free';
    renderBeads([], 'mine');
    paintPanel();
    say(LINES.cleared);
  }

  // -------------------------------------------------------------------------
  // Input: a tap rings at once; keys 1–5 from anywhere in the game
  // -------------------------------------------------------------------------

  function press(i, dir) {
    if (dead) return;
    if (soundOn && sound) sound.wake();
    ringBell(i, { dir });
    if (phase === 'child') childNote(i);
    else if (phase === 'rec') recNote(i);
    else if (phase === 'intro' && !calm) {
      const s = buttons.start;
      s.classList.remove('is-nudge');
      void s.offsetWidth;
      s.classList.add('is-nudge');
    }
  }

  let glide = null;

  function bellAt(x, y) {
    for (const b of bells) {
      const r = b.el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return b.i;
    }
    return -1;
  }

  bellsEl.addEventListener('pointerdown', (event) => {
    const el = event.target.closest(`.${NS}__bell`);
    if (!el || event.button > 0) return;
    const b = bells[Number(el.dataset.i)];
    b.lastPointer = performance.now();
    const r = el.getBoundingClientRect();
    glide = { id: event.pointerId, i: b.i };
    press(b.i, event.clientX < r.left + r.width / 2 ? 1 : -1);
  });

  // sliding a finger along the bells rings each one it passes
  bellsEl.addEventListener('pointermove', (event) => {
    if (!glide || event.pointerId !== glide.id) return;
    const i = bellAt(event.clientX, event.clientY);
    if (i < 0 || i === glide.i) return;
    const dir = i > glide.i ? 1 : -1;
    glide.i = i;
    bells[i].lastPointer = performance.now();
    press(i, dir);
  });

  const endGlide = (event) => {
    if (glide && event.pointerId === glide.id) glide = null;
    // a touch only counts as a gesture that may start sound when it ends
    if (soundOn && sound && event.type === 'pointerup') sound.wake();
  };
  bellsEl.addEventListener('pointerup', endGlide);
  bellsEl.addEventListener('pointercancel', endGlide);

  // a click without a pointer before it (a screen reader, a switch): ring too
  bellsEl.addEventListener('click', (event) => {
    const el = event.target.closest(`.${NS}__bell`);
    if (!el) return;
    const b = bells[Number(el.dataset.i)];
    if (performance.now() - b.lastPointer < 800) return;
    press(b.i, 1);
  });

  bellsEl.addEventListener('keydown', (event) => {
    const el = event.target.closest(`.${NS}__bell`);
    if (!el) return;
    const i = Number(el.dataset.i);
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) press(i, 1);
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const next = clamp(i + (event.key === 'ArrowRight' ? 1 : -1), 0, 4);
      bells[next].el.focus();
    }
  });

  function onKey(event) {
    if (dead || event.altKey || event.ctrlKey || event.metaKey) return;
    const k = event.key;
    if (k.length !== 1 || k < '1' || k > '5') return;
    const tag = event.target && event.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    event.preventDefault();
    if (!event.repeat) press(Number(k) - 1, 1);
  }
  document.addEventListener('keydown', onKey);

  panel.addEventListener('click', (event) => {
    const el = event.target.closest('button');
    if (!el || el.hidden) return;
    const k = el.dataset.k;
    const kbd = event.detail === 0;
    if (soundOn && sound && (k === 'start' || k === 'again' || k === 'mine' || k === 'listen' || k === 'sound')) sound.wake();
    if (k === 'start' || k === 'again') startTune(kbd);
    else if (k === 'mine') goFree(false);
    else if (k === 'repeat') {
      if (phase === 'elf' || phase === 'child') playStep(true);
    } else if (k === 'hints') {
      bare = !bare;
      paintPanel();
      if (phase === 'child') paintNext();
      say(bare ? LINES.bareOn : LINES.bareOff);
    } else if (k === 'sound') {
      soundOn = !soundOn;
      if (!soundOn && sound) sound.hush();
      persist();
      paintPanel();
      say(soundOn ? LINES.soundOn : LINES.soundOff);
    } else if (k === 'rec') {
      if (phase === 'rec') finishRec(false);
      else startRec();
    } else if (k === 'listen') listen();
    else if (k === 'clear') clearMine();
    else if (k === 'close') {
      if (ctx && typeof ctx.close === 'function') ctx.close();
    }
  });

  // -------------------------------------------------------------------------
  // A hidden tab: silence, and the elf stops playing until the child is back
  // -------------------------------------------------------------------------

  function onVisibility() {
    if (document.hidden) {
      hidden = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (sound) sound.sleep();
      if (playTimers.size) {
        const was = phase;
        stopPlay();
        if (was === 'elf') resumeFn = () => playStep(true);
        else if (was === 'finale') resumeFn = () => finale();
        else if (was === 'playback') {
          phase = 'free';
          paintPanel();
        }
      }
    } else {
      hidden = false;
      lastT = 0;
      if (sound && soundOn && sound.started()) sound.wake();
      const fn = resumeFn;
      resumeFn = null;
      if (fn) later(fn, 450);
      wakeLoop();
    }
  }
  document.addEventListener('visibilitychange', onVisibility);

  // -------------------------------------------------------------------------

  let frame = 0;
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(layout);
  });
  ro.observe(box);

  renderBeads(STEPS[0], 'tune');
  paintPanel();
  layout();
  say(mine ? LINES.introSaved : LINES.intro, `${mine ? LINES.introSaved : LINES.intro} Spausk „Skambinti!“: ${elfName} suskambins melodiją, o tu ją pakartosi. Varpeliai skamba ir nuo klavišų 1–5.`);

  return {
    destroy() {
      dead = true;
      for (const t of timers) clearTimeout(t);
      timers.clear();
      for (const t of playTimers) clearTimeout(t);
      playTimers.clear();
      if (raf) cancelAnimationFrame(raf);
      cancelAnimationFrame(frame);
      ro.disconnect();
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
      if (sound) sound.close();
      for (const a of box.getAnimations({ subtree: true })) a.cancel();
      box.remove();
    },
  };
}
