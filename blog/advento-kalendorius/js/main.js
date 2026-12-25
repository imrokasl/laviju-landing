// Advent calendar: which doors are open today, what the device remembers,
// and the door sheet. The 3D garden is fetched afterwards (garden.js); the
// calendar itself never waits for it. Games come one by one, each only when
// it is first played (js/games/<id>.js and its stylesheet).

import { DAYS, GAMES } from './days.js?v=20261225-1';

const KEY = 'laviju:advento-kalendorius';
const VERSION = '20261122-1';
const ASSETS = '/blog/assets/advento-kalendorius/';
const MONTH = 12;
const DOORS = 24;

// What hangs behind each door: [name, picture, the elf's note]
const PIECES = [
  null,
  ['Supynės', 'supynes', 'Pirmiausia – supynės. Sodas be supynių nykštukui – kaip Kūčios be kūčiukų.'],
  ['Pirmasis rombas', 'rombas', 'Dešinį kampą jis papuošė pirmą. Sako, dešine ranka mazgai rišasi tvirčiau.'],
  ['Antrasis rombas', 'rombas', 'Dabar ir kairysis kampas turi savo rombą – sodas nebesvyra į vieną pusę.'],
  ['Paukštelis', 'paukstelis', 'Šiaudinis paukštelis atskrido naktį. Čiulbėti nemoka, bet suktis – dar ir kaip.'],
  ['Didysis rombas', 'rombas', 'Pats didžiausias. Nykštukas jį tempė visą naktį ir dabar miega kojinėje.'],
  ['Žvaigždė', 'zvaigzde', 'Pirmoji žvaigždė. Kol kas šiaudinė – tikroji pasirodys per Kūčias.'],
  ['Trečiasis rombas', 'rombas', 'Priekinis kampas užimtas. Nykštukas sako, kad iš čia geriausiai matyti virtuvė.'],
  ['Ketvirtasis rombas', 'rombas', 'Visi keturi kampai papuošti. Dabar sodas sukasi lygiai kaip karuselė.'],
  ['Varpelis', 'varpelis', 'Dzin! Jei naktį girdėjote skambant – tai buvo ne katinas.'],
  ['Antroji žvaigždė', 'zvaigzde', 'Vienai žvaigždei buvo liūdna. Dabar jos dvi ir mirksi viena kitai.'],
  ['Karūna', 'karuna', 'Karūna kabo pačiame sodo viduryje. Nykštukas ją pasimatavo – per didelė.'],
  ['Antrasis paukštelis', 'paukstelis', 'Pirmasis paukštelis sulaukė draugo. Jiedu sukasi į skirtingas puses.'],
  ['Mažasis rombas', 'rombas', 'Mažiukas, bet surišti jį buvo sunkiausia: šiaudai trumpi, o pirštinės storos.'],
  ['Dar vienas mažasis rombas', 'rombas', 'Kad pirmajam nebūtų nuobodu kabėti vienam.'],
  ['Širdelė', 'sirdele', 'Raudona, veltinė, susiūta kreivais dygsniais. Siuvo pats.'],
  ['Mažasis varpelis', 'varpelis', 'Skamba plonai plonai. Didysis varpelis pagaliau turi su kuo pasikalbėti.'],
  ['Dovanėlė', 'dovanele', 'Kas viduje? Nykštukas neišduoda. Purtyti galima, išvynioti – ne.'],
  ['Snaigė', 'snaige', 'Vienintelė snaigė, kuri neištirps ant delno.'],
  ['Karoliukai', 'karoliukai', 'Karoliukus jis vėrė užsimerkęs. Todėl spalvos susimaišė.'],
  ['Antra karoliukų gija', 'karoliukai', 'Šįkart vėrė atsimerkęs. Vis tiek susimaišė.'],
  ['Spurgelis', 'kutas', 'Spurgelis po varpeliu – kad būtų už ko pajudinti. Tik švelniai!'],
  ['Meduolis', 'meduolis', 'Kvepia cinamonu. Nykštukas prisiekia, kad nė karto neatsikando.'],
  ['Pirštinės', 'pirstines', 'Dvi pirštinės ant vienos virvelės – kad nepasimestų. Rytoj prireiks: ateina Kūčios.'],
  ['Kalėdų žvaigždė', 'kaledu-zvaigzde', 'Paskutinė dalis – pačiame viršuje. Sodas baigtas. Linksmų Kalėdų!'],
];

// A piece's plain name, for the games (the doors call two of a kind "the first" and "the second")
const KINDS = {
  supynes: 'Nykštukas supynėse', rombas: 'Rombas', paukstelis: 'Paukštelis', zvaigzde: 'Žvaigždė', varpelis: 'Varpelis', karuna: 'Karūna',
  sirdele: 'Širdelė', dovanele: 'Dovanėlė', snaige: 'Snaigė', karoliukai: 'Karoliukai', kutas: 'Spurgelis', meduolis: 'Meduolis',
  pirstines: 'Pirštinės', 'kaledu-zvaigzde': 'Kalėdų žvaigždė',
};

const NAMES = ['Pipiras', 'Kankorėžis', 'Trupinys', 'Zvimbalas', 'Blynas', 'Kibirkštis', 'Burbulas', 'Cinamonas', 'Žirniukas', 'Sagutis', 'Pūkas', 'Riešutas', 'Spurga', 'Čiaudulys', 'Girgždukas'];
const TICKLES = ['Kutena!', 'Aš nemiegojau!', 'Pastumk stipriau!', 'Tik nesakyk Kalėdų Seneliui.', 'Čia mano supynės.', 'Šššš… aš slepiuosi.'];
const WEEKDAYS = ['sekmadienis', 'pirmadienis', 'antradienis', 'trečiadienis', 'ketvirtadienis', 'penktadienis', 'šeštadienis'];

const root = document.querySelector('[data-advent]');
const $ = (selector, scope = root) => scope.querySelector(selector);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const local = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
const query = new URLSearchParams(window.location.search);

// ---------------------------------------------------------------------------
// The day (in Lithuania, whatever the device's clock thinks)
// ---------------------------------------------------------------------------

function vilniusDate() {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Vilnius', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const pick = (type) => Number(parts.find((p) => p.type === type).value);
    return { year: pick('year'), month: pick('month'), day: pick('day') };
  } catch (error) {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
  }
}

const date = vilniusDate();
// The season is named by its December: from January to October the last one stays open in full
const season = date.month >= 11 ? date.year : date.year - 1;
let today = date.month === MONTH ? Math.min(DOORS, date.day) : date.month === 11 ? 0 : DOORS;
let daysLeft = date.month === 11 ? 30 - date.day + 1 : 0;

// On a developer's machine: ?diena=5 pretends it is the 5th; &visos opens every door up to it, &atidaryta=3 the first three
const preview = local && query.has('diena');
if (preview) {
  today = Math.max(0, Math.min(DOORS, Number(query.get('diena')) || 0));
  daysLeft = today === 0 ? 3 : 0;
}

// ---------------------------------------------------------------------------
// What the device remembers
// ---------------------------------------------------------------------------

function load() {
  let saved = null;
  try {
    saved = JSON.parse(window.localStorage.getItem(KEY));
  } catch (error) {
    saved = null;
  }
  const state = { season, opened: [], name: '', games: {} };
  if (saved && typeof saved === 'object') {
    if (typeof saved.name === 'string') state.name = cleanName(saved.name);
    // what the games keep (a cut snowflake, which levels were played) outlives the season
    if (saved.games && typeof saved.games === 'object' && !Array.isArray(saved.games)) state.games = saved.games;
    if (saved.season === season && Array.isArray(saved.opened)) {
      state.opened = saved.opened.filter((d) => Number.isInteger(d) && d >= 1 && d <= DOORS);
    }
  }
  return state;
}

function save() {
  if (preview) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch (error) {
    // private mode, full storage: the calendar still works for this visit
  }
}

function cleanName(value) {
  return String(value).replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
}

const state = load();
if (preview && (query.has('visos') || query.has('atidaryta'))) {
  const upTo = query.has('visos') ? today : Math.min(today, Number(query.get('atidaryta')) || 0);
  state.opened = Array.from({ length: upTo }, (_, i) => i + 1);
}
const opened = new Set(state.opened);

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

function daysWord(n) {
  if (n % 10 === 1 && n % 100 !== 11) return 'diena';
  if (n % 10 >= 2 && (n % 100 < 10 || n % 100 >= 20)) return 'dienos';
  return 'dienų';
}

const pad = (n) => String(n).padStart(2, '0');

function weekday(day) {
  // noon UTC of that day: the weekday is the same in Lithuania
  return WEEKDAYS[new Date(Date.UTC(season, MONTH - 1, day, 12)).getUTCDay()];
}

const elfName = () => state.name || 'Nykštukas';

// ---------------------------------------------------------------------------
// Doors
// ---------------------------------------------------------------------------

const doors = Array.from(root.querySelectorAll('[data-door]'));

function paintDoor(button) {
  const day = Number(button.dataset.door);
  const item = button.closest('.adv-door');
  const isOpen = opened.has(day);
  const ready = !isOpen && day <= today;
  item.classList.toggle('is-open', isOpen);
  item.classList.toggle('is-ready', ready);
  item.classList.toggle('is-today', ready && day === today && date.month === MONTH || (preview && ready && day === today));
  item.classList.toggle('is-locked', day > today);
  const [name, icon] = PIECES[day];
  $('use', button).setAttribute('href', `#adv-i-${isOpen ? icon : day > today ? 'spyna' : icon}`);
  // an opened door shows the piece itself, photographed from the garden
  if (isOpen && !$('.adv-door__pic', button)) {
    const pic = new Image(96, 96);
    pic.className = 'adv-door__pic';
    pic.alt = '';
    pic.decoding = 'async';
    pic.addEventListener('error', () => pic.remove());
    pic.src = `${ASSETS}durys/${pad(day)}.webp`;
    $('.adv-door__face', button).prepend(pic);
  }
  if (isOpen) {
    button.setAttribute('aria-label', `${day} durelės, atidarytos: ${name}`);
  } else if (ready) {
    button.setAttribute('aria-label', `${day} durelės – atidaryti`);
  } else {
    button.setAttribute('aria-label', `${day} durelės, dar užrakintos: atsidarys gruodžio ${day} d., ${weekday(day)}`);
  }
  button.setAttribute('aria-disabled', day > today ? 'true' : 'false');
}

function paintDoors() {
  doors.forEach(paintDoor);
}

let nudgeTimer = 0;
function refuse(button) {
  const item = button.closest('.adv-door');
  const day = Number(button.dataset.door);
  item.classList.remove('is-shaking');
  // restart the little shake
  void item.offsetWidth;
  item.classList.add('is-shaking');
  const note = $('[data-doors-note]');
  if (note) {
    note.textContent = `${day} durelės dar miega. Atsidarys gruodžio ${day} d. (${weekday(day)}).`;
    note.hidden = false;
    window.clearTimeout(nudgeTimer);
    nudgeTimer = window.setTimeout(() => { note.hidden = true; }, 4200);
  }
}

doors.forEach((button) => {
  button.addEventListener('click', () => {
    const day = Number(button.dataset.door);
    if (day > today) refuse(button);
    else openSheet(day, button);
  });
});

// ---------------------------------------------------------------------------
// The top of the page: what day it is, and the elf's name
// ---------------------------------------------------------------------------

const statusEl = $('[data-status]');
const goBtn = $('[data-hero-go]');
const goLabel = $('[data-hero-go-label]');

// "Today's door" exists only until Kūčios; after that every door is simply open
const inAdvent = preview || (date.month === MONTH && date.day <= DOORS);

function paintStatus() {
  const waiting = inAdvent && today >= 1 && !opened.has(today);
  let text;
  if (today === 0) {
    text = `Pirmosios durelės atsidarys gruodžio 1 d. Liko ${daysLeft} ${daysWord(daysLeft)}.`;
  } else if (opened.size >= DOORS) {
    text = 'Sodas baigtas – visos 24 dalys savo vietose.';
  } else if (!inAdvent) {
    text = `Visos durelės atrakintos. Sode jau ${opened.size} iš 24 dalių.`;
  } else if (waiting) {
    text = `Šiandien gruodžio ${today} d. – ${elfName()} jau kažką sumeistravo.`;
  } else {
    text = today >= DOORS ? 'Šiandien Kūčios. Linksmų švenčių!' : `Šiandienos durelės atidarytos. Rytoj lauks ${today + 1}-osios.`;
  }
  statusEl.textContent = text;
  statusEl.hidden = false;
  goLabel.textContent = waiting ? 'Atidaryti šiandienos dureles' : 'Į kalendorių';
  goBtn.dataset.heroGo = waiting ? String(today) : '';
}

goBtn.addEventListener('click', (event) => {
  const day = Number(goBtn.dataset.heroGo);
  if (!day) return;
  event.preventDefault();
  openSheet(day, goBtn);
});

const nameForm = $('[data-name-form]');
const nameInput = $('#adv-name-input');
const named = $('[data-named]');

function paintName() {
  const has = Boolean(state.name);
  nameForm.hidden = has;
  named.hidden = !has;
  $('[data-named-name]').textContent = state.name;
}

nameForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = cleanName(nameInput.value);
  if (!name) {
    nameInput.focus();
    return;
  }
  state.name = name;
  save();
  paintName();
  paintStatus();
  if (garden) garden.cheer();
});

$('[data-name-dice]').addEventListener('click', () => {
  let pick = nameInput.value;
  while (pick === nameInput.value) pick = NAMES[Math.floor(Math.random() * NAMES.length)];
  nameInput.value = pick;
  nameInput.focus();
});

$('[data-name-edit]').addEventListener('click', () => {
  nameInput.value = state.name;
  state.name = '';
  paintName();
  nameInput.focus();
  nameInput.select();
});

// ---------------------------------------------------------------------------
// The elf talks back
// ---------------------------------------------------------------------------

const bubble = $('[data-bubble]');
let bubbleTimer = 0;

function say(text) {
  bubble.textContent = text;
  bubble.hidden = false;
  bubble.classList.remove('is-in');
  void bubble.offsetWidth;
  bubble.classList.add('is-in');
  window.clearTimeout(bubbleTimer);
  bubbleTimer = window.setTimeout(() => { bubble.hidden = true; }, 2600);
}

// ---------------------------------------------------------------------------
// The garden itself (fetched once the page has settled)
// ---------------------------------------------------------------------------

const hero = $('.adv-hero');
const heroHost = $('[data-garden-host]');
const heroStage = $('[data-garden-stage]');
let garden = null;
let gardenAsked = null;

function gardenDays() {
  return Array.from(opened);
}

function askGarden() {
  if (gardenAsked) return gardenAsked;
  gardenAsked = import(`./garden.js?v=${VERSION}`)
    .then(({ createGarden }) => createGarden(heroHost, {
      stage: heroStage,
      reducedMotion,
      onElf: () => say(TICKLES[Math.floor(Math.random() * TICKLES.length)]),
    }))
    .then((made) => {
      garden = made;
      garden.show(gardenDays());
      if (gameBox.open) garden.rest(true);
      hero.classList.add('is-live');
      $('[data-turn-box]').hidden = false;
      window.adventGarden = garden;
      return garden;
    })
    .catch((error) => {
      hero.classList.add('is-flat');
      if (local) console.warn('Garden:', error);
      return null;
    });
  return gardenAsked;
}

root.querySelectorAll('[data-turn]').forEach((button) => {
  button.addEventListener('click', () => { if (garden) garden.nudge(Number(button.dataset.turn)); });
});

// On a developer's machine "&besodo" leaves the 3D garden out (quicker when
// only a game is being tried)
if (local && query.has('besodo')) hero.classList.add('is-flat');
else if ('requestIdleCallback' in window) window.requestIdleCallback(askGarden, { timeout: 1200 });
else window.setTimeout(askGarden, 300);

// ---------------------------------------------------------------------------
// A door, opened
// ---------------------------------------------------------------------------

const sheet = document.querySelector('[data-sheet]');
const gameBox = document.querySelector('[data-game]');
const gameRoot = $('[data-game-root]', gameBox);
const sheetStage = $('[data-sheet-stage]', sheet);
const sheetCard = $('[data-sheet-card]', sheet);
let sheetFrom = null;
let sheetDay = 0;

const wait = (ms) => new Promise((resolve) => { window.setTimeout(resolve, ms); });

const sheetSticker = $('[data-sheet-sticker]', sheet);
const sheetPlay = $('[data-sheet-play]', sheet);
sheetSticker.addEventListener('error', () => { sheetSticker.hidden = true; });
const sheetGameArt = $('[data-sheet-game-art]', sheet);
sheetGameArt.addEventListener('error', () => { sheetGameArt.style.visibility = 'hidden'; });

function fillSheet(day) {
  const { prank, task, thing, game: play } = DAYS[day];
  $('[data-sheet-prank]', sheet).textContent = prank.replace('{vardas}', elfName());
  $('[data-sheet-task]', sheet).textContent = task;
  sheetSticker.hidden = false;
  sheetSticker.alt = thing;
  sheetSticker.src = `${ASSETS}lipdukai/${pad(day)}.webp`;
  const box = $('[data-sheet-game]', sheet);
  box.hidden = !play;
  if (!play) return;
  const [id, level] = play;
  const game = GAMES[id];
  $('[data-sheet-game-name]', sheet).textContent = game.name;
  $('[data-sheet-game-note]', sheet).textContent = game.ready
    ? (level > 1 ? `${level} lygis: tas pats žaidimas, tik gudresnis.` : game.blurb)
    : 'Šis žaidimas dar kuriamas.';
  sheetGameArt.style.visibility = '';
  sheetGameArt.src = `${ASSETS}${game.art}.webp`;
  sheetPlay.hidden = !game.ready;
  sheetPlay.dataset.sheetPlay = `${id}:${level}`;
}

sheetPlay.addEventListener('click', () => {
  const [id, level] = sheetPlay.dataset.sheetPlay.split(':');
  const from = sheetFrom;
  closeSheet();
  openGame(id, Number(level), from);
});

async function openSheet(day, from) {
  if (sheet.open || gameBox.open) return;
  const [name, icon, line] = PIECES[day];
  fillSheet(day);
  const fresh = !opened.has(day);
  sheetFrom = from || null;
  sheetDay = day;
  $('[data-sheet-date]', sheet).textContent = `Gruodžio ${day} d. · ${weekday(day)}`;
  $('[data-sheet-title]', sheet).textContent = name;
  $('[data-sheet-line]', sheet).textContent = line;
  $('[data-sheet-icon]', sheet).setAttribute('href', `#adv-i-${icon}`);
  $('[data-sheet-tying]', sheet).textContent = fresh ? `${elfName()} riša…` : '';
  sheetCard.classList.toggle('is-tying', fresh);
  sheet.classList.toggle('is-flat', !garden);
  document.documentElement.classList.add('adv-lock');
  if (typeof sheet.showModal === 'function') sheet.showModal();
  else sheet.setAttribute('open', '');

  if (garden) {
    garden.move(sheetStage, sheetStage);
    garden.focus(day);
  }
  if (!fresh) return;

  // remembered at once: closing the sheet early must not lose the door
  const before = gardenDays();
  opened.add(day);
  state.opened = Array.from(opened).sort((a, b) => a - b);
  save();
  if (garden) garden.show(before);
  await wait(garden && !reducedMotion ? 900 : 250);
  if (garden && sheetDay === day) await garden.grow(day);
  paintDoors();
  paintStatus();
  paintShelf();
  if (sheetDay === day) {
    $('[data-sheet-tying]', sheet).textContent = '';
    sheetCard.classList.remove('is-tying');
  }
}

function closeSheet() {
  if (typeof sheet.close === 'function' && sheet.open) sheet.close();
  else sheet.removeAttribute('open');
}

sheet.addEventListener('close', () => {
  document.documentElement.classList.remove('adv-lock');
  sheetDay = 0;
  if (garden) {
    garden.focus(null);
    garden.move(heroHost, heroStage);
    // a door closed before the elf finished: the piece hangs anyway
    garden.show(gardenDays());
  }
  if (sheetFrom && document.contains(sheetFrom)) sheetFrom.focus({ preventScroll: true });
});

sheet.addEventListener('click', (event) => {
  if (event.target === sheet || event.target.closest('[data-sheet-close]')) closeSheet();
});

// ---------------------------------------------------------------------------
// The shelf of games, and a game being played
// ---------------------------------------------------------------------------

const shelf = $('[data-shelf]');
let gameFrom = null;
let gameMounted = null;
let gameTurn = 0;

function paintShelf() {
  shelf.textContent = '';
  for (const [id, game] of Object.entries(GAMES)) {
    const levels = game.days.map((day, i) => ({ level: i + 1, day, open: opened.has(day), soon: day > today }));
    const playable = game.ready && levels[0].open;
    const item = document.createElement('li');
    item.className = `adv-toy${playable ? ' is-open' : ''}${game.ready ? '' : ' is-making'}`;
    const art = new Image(160, 160);
    art.className = 'adv-toy__art';
    art.alt = '';
    art.loading = 'lazy';
    art.addEventListener('error', () => { art.style.visibility = 'hidden'; });
    art.src = `${ASSETS}${game.art}.webp`;
    const frame = document.createElement('span');
    frame.className = 'adv-toy__frame';
    frame.append(art);
    const name = document.createElement('h3');
    name.className = 'adv-toy__name';
    name.textContent = game.name;
    const blurb = document.createElement('p');
    blurb.className = 'adv-toy__blurb';
    blurb.textContent = game.blurb;
    const foot = document.createElement('div');
    foot.className = 'adv-toy__foot';
    if (playable) {
      for (const { level, day, open, soon } of levels) {
        if (open) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = level === 1 ? 'btn btn--primary adv-toy__play' : 'btn btn--ghost adv-toy__play';
          button.textContent = level === 1 ? 'Žaisti' : `${level} lygis`;
          button.setAttribute('aria-label', `${game.name}: ${level === 1 ? 'žaisti' : `${level} lygis`}`);
          button.addEventListener('click', () => openGame(id, level, button));
          foot.append(button);
        } else {
          const later = document.createElement('span');
          later.className = 'adv-toy__later';
          later.textContent = soon ? `${level} lygis – gruodžio ${day} d.` : `${level} lygis – už ${day} durelių`;
          foot.append(later);
        }
      }
    } else {
      const day = levels[0].day;
      const later = document.createElement('span');
      later.className = 'adv-toy__later adv-toy__later--lock';
      later.textContent = !game.ready ? 'Nykštukas dar meistrauja' : levels[0].soon ? `Atsirakins gruodžio ${day} d.` : `Laukia už ${day} durelių`;
      foot.append(later);
    }
    item.append(frame, name, blurb, foot);
    shelf.append(item);
  }
}

// Everything a game may ask for; a game never touches the calendar itself
function things() {
  const list = [];
  const seen = new Set();
  for (const day of Array.from(opened).sort((a, b) => a - b)) {
    const icon = PIECES[day][1];
    if (seen.has(icon)) continue;
    seen.add(icon);
    list.push({ id: `dalis-${day}`, name: KINDS[icon], src: `${ASSETS}durys/${pad(day)}.webp`, kind: 'piece' });
  }
  for (let day = 1; day <= DOORS; day += 1) {
    list.push({ id: `daiktas-${day}`, name: DAYS[day].thing, src: `${ASSETS}lipdukai/${pad(day)}.webp`, kind: 'thing' });
  }
  return list;
}

function loadStyle(href) {
  if (document.querySelector(`link[href="${href}"]`)) return Promise.resolve();
  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.addEventListener('load', resolve);
    link.addEventListener('error', resolve);
    document.head.append(link);
  });
}

async function openGame(id, level, from) {
  const game = GAMES[id];
  // (a game still in the making opens only through "?zaidimas=" on a developer's machine)
  if (!game || (!game.ready && !(local && query.get('zaidimas') === id)) || gameBox.open || sheet.open) return;
  gameFrom = from || null;
  gameTurn += 1;
  const turn = gameTurn;
  const memory = state.games[id] && typeof state.games[id] === 'object' ? state.games[id] : {};
  $('[data-game-title]', gameBox).textContent = game.name;
  $('[data-game-level]', gameBox).textContent = game.days.length > 1 ? `${level} lygis` : '';
  gameBox.dataset.game = id;
  gameRoot.className = 'adv-game__root';
  gameRoot.innerHTML = '<p class="adv-game__wait">Nykštukas ruošia žaidimą…</p>';
  document.documentElement.classList.add('adv-lock');
  if (typeof gameBox.showModal === 'function') gameBox.showModal();
  else gameBox.setAttribute('open', '');
  // the garden behind the game box is not drawn while a game is played
  if (garden) garden.rest(true);

  try {
    const [module] = await Promise.all([
      import(`./games/${id}.js?v=${VERSION}`),
      loadStyle(`/blog/advento-kalendorius/js/games/${id}.css?v=${VERSION}`),
    ]);
    if (turn !== gameTurn || !gameBox.open) return;
    gameRoot.textContent = '';
    gameRoot.classList.add(`adv-game__root--${id}`);
    gameMounted = module.mount(gameRoot, {
      level,
      reducedMotion,
      elfName: elfName(),
      assets: ASSETS,
      things: things(),
      saved: memory.data === undefined ? null : memory.data,
      // a small thing of the game's own to find again next time (kept on this device only)
      save(data) {
        state.games[id] = { ...state.games[id], data };
        save();
      },
      // the child finished a round: the level is remembered as played
      done() {
        const played = new Set((state.games[id] && state.games[id].played) || []);
        played.add(level);
        state.games[id] = { ...state.games[id], played: Array.from(played).sort() };
        save();
      },
      close: closeGame,
    }) || null;
  } catch (error) {
    if (local) console.warn('Game:', error);
    if (turn !== gameTurn) return;
    gameRoot.innerHTML = '<p class="adv-game__wait">Žaidimo įkelti nepavyko. Patikrinkite ryšį ir pabandykite dar kartą.</p>';
  }
}

function closeGame() {
  if (typeof gameBox.close === 'function' && gameBox.open) gameBox.close();
  else gameBox.removeAttribute('open');
}

gameBox.addEventListener('close', () => {
  gameTurn += 1;
  if (gameMounted && typeof gameMounted.destroy === 'function') {
    try {
      gameMounted.destroy();
    } catch (error) {
      if (local) console.warn('Game:', error);
    }
  }
  gameMounted = null;
  gameRoot.textContent = '';
  document.documentElement.classList.remove('adv-lock');
  if (garden) garden.rest(false);
  if (gameFrom && document.contains(gameFrom)) gameFrom.focus({ preventScroll: true });
});

$('[data-game-close]', gameBox).addEventListener('click', closeGame);

// ---------------------------------------------------------------------------

paintDoors();
paintStatus();
paintName();
paintShelf();
root.classList.add('is-ready');

// On a developer's machine: ?zaidimas=snaiges&lygis=2 opens a game at once
if (local && query.has('zaidimas')) openGame(query.get('zaidimas'), Number(query.get('lygis')) || 1, null);
