// Kūčiukų gaudynės: the elf sits on the kitchen shelf with a baking tray and drops
// kūčiukai; the child slides a clay bowl along the Christmas Eve table and catches
// twelve, as many as the dishes of Kūčios (the doors of December 10 and 22).
// Level 2: quicker, now and then two at once, gusts of wind through the window,
// the elf's pranks (a sock, a mitten, a snowball) and a gingerbread star worth two.
// Nothing is ever lost: a miss rolls away, three misses in a row make the game kinder.
//
// Drawing: the still scene on one canvas (painted again only on a resize), everything
// that moves on a second canvas, the elf, his words, the counter and the buttons in
// the DOM on top. Falling things live in field units (u across, p down), so a turned
// phone keeps the round and every screen keeps the same falling time.

const NS = 'adv-kuciukai';
const GOAL = 12;
const TAU = Math.PI * 2;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;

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

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a, b, t) {
  const x = hexRgb(a);
  const y = hexRgb(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

// a closed, smooth outline through the midpoints of a ring of points
function smoothPath(pts) {
  const p = new Path2D();
  const n = pts.length;
  const mid = (i) => {
    const a = pts[((i % n) + n) % n];
    const b = pts[(((i + 1) % n) + n) % n];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  const m0 = mid(-1);
  p.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i += 1) {
    const m = mid(i);
    p.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
  }
  p.closePath();
  return p;
}

// A sprite is a small canvas painted once at the screen's pixel density;
// w and h are its size in CSS pixels, drawn centred on the thing's middle.
function sprite(w, h, k, paint) {
  const c = makeCanvas(w * k, h * k);
  const g = c.getContext('2d');
  g.scale(k, k);
  g.translate(w / 2, h / 2);
  paint(g);
  return { c, w, h };
}

// ---------------------------------------------------------------------------
// The kūčiukas: a small puffed pillow of baked dough, golden on top, darker at
// the cut edges, a few poppy seeds. Every seed gives a different one.
// ---------------------------------------------------------------------------

function paintKuciukas(s, k, seed) {
  const r = rng(seed * 7919 + 13);
  const w = s * (1.02 + r() * 0.18);
  const h = s * (0.72 + r() * 0.14);
  const tone = r();
  const top = mix('#F2C77C', '#DDA157', tone);
  const mid = mix('#D79A4E', '#C17E3A', tone);
  const low = mix('#A9652B', '#8E4F1F', tone);
  const n = 2.3 + r() * 1.1;
  const ph = [r() * TAU, r() * TAU];
  const turn = (r() - 0.5) * 0.3;
  const pts = [];
  for (let i = 0; i < 36; i += 1) {
    const a = (i / 36) * TAU;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const x = (w / 2) * Math.sign(ca) * Math.abs(ca) ** (2 / n);
    const y = (h / 2) * Math.sign(sa) * Math.abs(sa) ** (2 / n);
    const j = 1 + 0.04 * Math.sin(a * 3 + ph[0]) + 0.025 * Math.sin(a * 5 + ph[1]);
    pts.push([x * j, y * j]);
  }
  const body = smoothPath(pts);
  const seeds = [];
  const count = 3 + Math.floor(r() * 5);
  for (let i = 0; i < count; i += 1) {
    seeds.push([(r() - 0.5) * w * 0.66, (r() - 0.62) * h * 0.6, r() * Math.PI, 0.8 + r() * 0.5]);
  }
  const blisters = [];
  for (let i = 0; i < 3; i += 1) blisters.push([(r() - 0.5) * w * 0.5, (r() - 0.7) * h * 0.45, 0.06 + r() * 0.06]);
  const box = Math.max(w, h) * 1.3;
  return sprite(box, box, k, (g) => {
    g.rotate(turn);
    const fill = g.createLinearGradient(0, -h / 2, 0, h / 2);
    fill.addColorStop(0, top);
    fill.addColorStop(0.45, mid);
    fill.addColorStop(1, low);
    g.fillStyle = fill;
    g.fill(body);
    g.save();
    g.clip(body);
    // the puffed top catches the light
    const hi = g.createRadialGradient(-w * 0.14, -h * 0.22, 0, -w * 0.14, -h * 0.22, w * 0.56);
    hi.addColorStop(0, 'rgba(255, 236, 182, 0.9)');
    hi.addColorStop(0.55, 'rgba(255, 226, 160, 0.25)');
    hi.addColorStop(1, 'rgba(255, 226, 160, 0)');
    g.fillStyle = hi;
    g.fillRect(-w, -h, w * 2, h * 2);
    // the baked rim
    g.lineWidth = s * 0.2;
    g.strokeStyle = 'rgba(122, 60, 20, 0.32)';
    g.stroke(body);
    for (const [x, y, rr] of blisters) {
      g.fillStyle = 'rgba(255, 240, 200, 0.35)';
      g.beginPath();
      g.ellipse(x, y, s * rr, s * rr * 0.7, 0, 0, TAU);
      g.fill();
    }
    for (const [x, y, a, z] of seeds) {
      g.fillStyle = '#2A2534';
      g.beginPath();
      g.ellipse(x, y, s * 0.05 * z, s * 0.034 * z, a, 0, TAU);
      g.fill();
      g.fillStyle = 'rgba(190, 205, 235, 0.55)';
      g.beginPath();
      g.arc(x - s * 0.015, y - s * 0.012, s * 0.014 * z, 0, TAU);
      g.fill();
    }
    g.restore();
    g.lineWidth = Math.max(0.8, s * 0.04);
    g.strokeStyle = 'rgba(96, 46, 14, 0.6)';
    g.stroke(body);
  });
}

// The gingerbread star (worth two): baked brown, white icing, a red sugar bead
function starPoints(R, r0) {
  const pts = [];
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r0 : R;
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  return pts;
}

function polyPath(pts) {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}

function paintStar(s, k) {
  const R = s * 0.82;
  const box = R * 2.5;
  return sprite(box, box, k, (g) => {
    const outer = polyPath(starPoints(R, R * 0.5));
    g.lineJoin = 'round';
    const fill = g.createRadialGradient(-R * 0.25, -R * 0.3, 0, 0, 0, R * 1.1);
    fill.addColorStop(0, '#DE9A57');
    fill.addColorStop(0.6, '#B8692F');
    fill.addColorStop(1, '#8E4A1E');
    g.fillStyle = fill;
    g.strokeStyle = fill;
    g.lineWidth = s * 0.22;
    g.stroke(outer);
    g.fill(outer);
    g.lineWidth = Math.max(1, s * 0.05);
    g.strokeStyle = 'rgba(92, 42, 12, 0.55)';
    g.stroke(outer);
    g.lineWidth = s * 0.075;
    g.strokeStyle = '#FFF8EC';
    g.stroke(polyPath(starPoints(R * 0.66, R * 0.33)));
    g.fillStyle = '#FFF8EC';
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i * TAU) / 5;
      g.beginPath();
      g.arc(Math.cos(a) * R * 0.42, Math.sin(a) * R * 0.42, s * 0.05, 0, TAU);
      g.fill();
    }
    g.fillStyle = '#B3324A';
    g.beginPath();
    g.arc(0, 0, s * 0.12, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(255, 220, 225, 0.85)';
    g.beginPath();
    g.arc(-s * 0.035, -s * 0.04, s * 0.04, 0, TAU);
    g.fill();
  });
}

// a soft round glow (behind the star, over the heap at the end)
function paintGlow(s, k, rgb, alpha) {
  return sprite(s, s, k, (g) => {
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, s / 2);
    gr.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    gr.addColorStop(0.45, `rgba(${rgb}, ${alpha * 0.35})`);
    gr.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = gr;
    g.fillRect(-s / 2, -s / 2, s, s);
  });
}

// a soft shadow blob, squashed into an ellipse when drawn
function paintBlob(s, k) {
  return sprite(s, s, k, (g) => {
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, s / 2);
    gr.addColorStop(0, 'rgba(30, 24, 40, 0.55)');
    gr.addColorStop(0.5, 'rgba(30, 24, 40, 0.22)');
    gr.addColorStop(1, 'rgba(30, 24, 40, 0)');
    g.fillStyle = gr;
    g.fillRect(-s / 2, -s / 2, s, s);
  });
}

// ---------------------------------------------------------------------------
// The elf's pranks: each one a different shape, colour and way of falling
// ---------------------------------------------------------------------------

// a striped wool sock (sways down like a leaf)
function paintSock(s, k) {
  const w = s * 1.35;
  const h = s * 1.75;
  return sprite(w * 1.25, h * 1.2, k, (g) => {
    g.scale(w / 100, h / 130);
    g.translate(-55, -64);
    const sock = new Path2D('M22 6L64 6L64 70Q66 82 80 86L90 89Q103 93 99 108Q96 122 82 121L46 120Q21 120 20 98Z');
    g.fillStyle = '#F6EFE2';
    g.fill(sock);
    g.save();
    g.clip(sock);
    g.fillStyle = '#C23A50';
    g.fillRect(0, 0, 100, 25);
    for (const y of [33, 50, 67]) g.fillRect(0, y, 100, 8);
    g.beginPath();
    g.arc(25, 110, 18, 0, TAU);
    g.arc(97, 106, 16, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(255, 220, 226, 0.5)';
    g.lineWidth = 2;
    for (let x = 27; x < 64; x += 6) {
      g.beginPath();
      g.moveTo(x, 7);
      g.lineTo(x, 23);
      g.stroke();
    }
    const sh = g.createLinearGradient(20, 0, 100, 0);
    sh.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
    sh.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
    sh.addColorStop(1, 'rgba(80, 10, 30, 0.3)');
    g.fillStyle = sh;
    g.fillRect(0, 0, 110, 130);
    g.restore();
    g.lineJoin = 'round';
    g.lineWidth = 3.2;
    g.strokeStyle = '#7F2034';
    g.stroke(sock);
  });
}

// a blue knitted mitten with a cream cuff (flutters and turns)
function paintMitten(s, k) {
  const w = s * 1.4;
  const h = s * 1.6;
  return sprite(w * 1.3, h * 1.25, k, (g) => {
    g.scale(w / 100, h / 120);
    g.translate(-54, -58);
    const hand = new Path2D('M24 74C15 54 14 26 30 13C44 1 66 4 72 22L74 42C80 34 93 36 94 47C95 58 86 67 78 74Z');
    const cuff = new Path2D();
    cuff.roundRect(19, 70, 62, 34, 7);
    g.fillStyle = '#3C62AE';
    g.fill(hand);
    g.save();
    g.clip(hand);
    g.fillStyle = '#F5F2EA';
    for (const [x, y] of [[36, 30], [56, 30], [46, 46], [36, 60], [56, 60]]) {
      g.beginPath();
      g.moveTo(x, y - 5);
      g.lineTo(x + 5, y);
      g.lineTo(x, y + 5);
      g.lineTo(x - 5, y);
      g.closePath();
      g.fill();
    }
    const sh = g.createRadialGradient(36, 24, 4, 50, 45, 60);
    sh.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
    sh.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    sh.addColorStop(1, 'rgba(14, 30, 71, 0.45)');
    g.fillStyle = sh;
    g.fillRect(0, 0, 110, 120);
    g.restore();
    g.lineJoin = 'round';
    g.lineWidth = 3.2;
    g.strokeStyle = '#1E3569';
    g.stroke(hand);
    g.fillStyle = '#F5F2EA';
    g.fill(cuff);
    g.save();
    g.clip(cuff);
    g.strokeStyle = 'rgba(150, 160, 190, 0.55)';
    g.lineWidth = 2.4;
    for (let x = 25; x < 80; x += 7) {
      g.beginPath();
      g.moveTo(x, 70);
      g.lineTo(x, 104);
      g.stroke();
    }
    g.fillStyle = '#B3324A';
    g.fillRect(19, 84, 62, 6);
    g.restore();
    g.lineWidth = 3;
    g.strokeStyle = '#8E98B5';
    g.stroke(cuff);
  });
}

// a snowball (falls straight and a little quicker, sheds snow dust)
function paintSnowball(s, k) {
  const R = s * 0.64;
  return sprite(R * 2.6, R * 2.6, k, (g) => {
    const r = rng(77);
    const pts = [];
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * TAU;
      const rr = R * (0.94 + r() * 0.12);
      pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    const ball = smoothPath(pts);
    const fill = g.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R * 1.05);
    fill.addColorStop(0, '#FFFFFF');
    fill.addColorStop(0.55, '#E9F0FB');
    fill.addColorStop(1, '#A9BEE2');
    g.fillStyle = fill;
    g.fill(ball);
    g.save();
    g.clip(ball);
    for (let i = 0; i < 9; i += 1) {
      const a = r() * TAU;
      const d = R * (0.2 + r() * 0.6);
      g.fillStyle = r() < 0.5 ? 'rgba(255, 255, 255, 0.8)' : 'rgba(150, 175, 220, 0.35)';
      g.beginPath();
      g.arc(Math.cos(a) * d, Math.sin(a) * d, R * (0.08 + r() * 0.1), 0, TAU);
      g.fill();
    }
    g.restore();
    g.lineWidth = Math.max(1, s * 0.05);
    g.strokeStyle = 'rgba(92, 125, 186, 0.75)';
    g.stroke(ball);
    g.fillStyle = '#FFFFFF';
    g.beginPath();
    g.arc(-R * 0.38, -R * 0.42, R * 0.13, 0, TAU);
    g.fill();
  });
}

// ---------------------------------------------------------------------------
// The bowl: glazed clay with a painted band, in two layers so the heap sits
// inside it (back: the inside and the far rim; front: the body and near rim).
// Its origin is the middle of the rim.
// ---------------------------------------------------------------------------

function paintBowl(bw, k) {
  const rx = bw / 2;
  const ry = bw * 0.13;
  const bh = bw * 0.34;
  const ft = bw * 0.06;
  const fw = bw * 0.25;
  const pad = bw * 0.05;
  const w = bw + pad * 2;
  const oy = ry + pad;
  const h = oy + bh + ft + ry * 0.4 + pad;
  const ox = w / 2;
  const layer = (paint) => {
    const c = makeCanvas(w * k, h * k);
    const g = c.getContext('2d');
    g.scale(k, k);
    g.translate(ox, oy);
    paint(g);
    return c;
  };
  const body = new Path2D();
  body.ellipse(0, 0, rx, ry, 0, Math.PI, 0, true);
  body.bezierCurveTo(rx * 0.98, bh * 0.62, fw * 1.6, bh * 0.98, fw * 1.04, bh);
  body.lineTo(fw * 0.97, bh + ft);
  body.quadraticCurveTo(0, bh + ft + ry * 0.38, -fw * 0.97, bh + ft);
  body.lineTo(-fw * 1.04, bh);
  body.bezierCurveTo(-fw * 1.6, bh * 0.98, -rx * 0.98, bh * 0.62, -rx, 0);
  body.closePath();
  const mouth = new Path2D();
  mouth.ellipse(0, 0, rx, ry, 0, 0, TAU);

  const back = layer((g) => {
    const inside = g.createLinearGradient(0, -ry, 0, ry);
    inside.addColorStop(0, '#A9603A');
    inside.addColorStop(0.5, '#62301A');
    inside.addColorStop(1, '#3A190C');
    g.fillStyle = inside;
    g.fill(mouth);
    g.save();
    g.clip(mouth);
    g.strokeStyle = 'rgba(36, 12, 4, 0.4)';
    g.lineWidth = bw * 0.04;
    g.beginPath();
    g.ellipse(0, bw * 0.022, rx, ry, 0, Math.PI, 0, false);
    g.stroke();
    g.restore();
    g.lineCap = 'round';
    g.strokeStyle = '#BF7146';
    g.lineWidth = bw * 0.045;
    g.beginPath();
    g.ellipse(0, 0, rx, ry, 0, Math.PI, 0, false);
    g.stroke();
    g.strokeStyle = 'rgba(255, 206, 160, 0.75)';
    g.lineWidth = bw * 0.012;
    g.beginPath();
    g.ellipse(0, -bw * 0.008, rx * 0.985, ry * 0.95, 0, Math.PI * 1.08, Math.PI * 1.92, false);
    g.stroke();
  });

  const front = layer((g) => {
    const glaze = g.createLinearGradient(-rx, 0, rx, 0);
    glaze.addColorStop(0, '#D88D5E');
    glaze.addColorStop(0.35, '#BC683B');
    glaze.addColorStop(0.75, '#954820');
    glaze.addColorStop(1, '#6B2E14');
    g.fillStyle = glaze;
    g.fill(body);
    g.save();
    g.clip(body);
    const dark = g.createLinearGradient(0, 0, 0, bh + ft);
    dark.addColorStop(0.25, 'rgba(50, 16, 6, 0)');
    dark.addColorStop(1, 'rgba(50, 16, 6, 0.42)');
    g.fillStyle = dark;
    g.fillRect(-rx, -ry, bw, bh + ft + ry * 2);
    // the painted band: cream slip with a brown zigzag and a row of dots
    const d = bh * 0.3;
    g.strokeStyle = '#F2E4C8';
    g.lineWidth = bw * 0.075;
    g.beginPath();
    g.ellipse(0, d, rx, ry * 1.05, 0, Math.PI, 0, true);
    g.stroke();
    g.strokeStyle = '#8A3820';
    g.lineWidth = Math.max(1.2, bw * 0.014);
    g.lineJoin = 'round';
    g.beginPath();
    const N = 26;
    for (let i = 0; i <= N; i += 1) {
      const t = Math.PI - (i / N) * Math.PI;
      const x = rx * Math.cos(t);
      const y = d + ry * 1.05 * Math.sin(t) + (i % 2 ? -1 : 1) * bw * 0.02;
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.stroke();
    g.fillStyle = '#F2E4C8';
    for (let i = 1; i < 14; i += 1) {
      const t = Math.PI - (i / 14) * Math.PI;
      g.beginPath();
      g.arc(rx * 0.86 * Math.cos(t), d + bw * 0.09 + ry * Math.sin(t), Math.max(1, bw * 0.012), 0, TAU);
      g.fill();
    }
    g.strokeStyle = 'rgba(242, 228, 200, 0.7)';
    g.lineWidth = Math.max(1, bw * 0.008);
    g.beginPath();
    g.ellipse(0, bw * 0.04, rx, ry, 0, Math.PI, 0, true);
    g.stroke();
    g.strokeStyle = 'rgba(60, 20, 6, 0.5)';
    g.lineWidth = bw * 0.012;
    g.beginPath();
    g.moveTo(-fw * 1.1, bh);
    g.quadraticCurveTo(0, bh + ry * 0.4, fw * 1.1, bh);
    g.stroke();
    // a gloss on the glaze
    const gl = g.createRadialGradient(-rx * 0.55, bh * 0.36, 0, -rx * 0.55, bh * 0.36, bw * 0.2);
    gl.addColorStop(0, 'rgba(255, 238, 215, 0.5)');
    gl.addColorStop(1, 'rgba(255, 238, 215, 0)');
    g.fillStyle = gl;
    g.fillRect(-rx, 0, bw * 0.5, bh);
    g.fillStyle = 'rgba(255, 245, 230, 0.75)';
    g.beginPath();
    g.ellipse(-rx * 0.62, bh * 0.3, bw * 0.012, bw * 0.045, 0.35, 0, TAU);
    g.fill();
    g.restore();
    g.lineCap = 'round';
    g.strokeStyle = '#CF7E4E';
    g.lineWidth = bw * 0.045;
    g.beginPath();
    g.ellipse(0, 0, rx, ry, 0, Math.PI, 0, true);
    g.stroke();
    g.strokeStyle = 'rgba(255, 214, 178, 0.85)';
    g.lineWidth = bw * 0.012;
    g.beginPath();
    g.ellipse(0, -bw * 0.008, rx * 0.99, ry * 0.95, 0, Math.PI * 0.92, Math.PI * 0.08, true);
    g.stroke();
    g.lineCap = 'butt';
    g.strokeStyle = 'rgba(60, 22, 8, 0.55)';
    g.lineWidth = Math.max(1, bw * 0.008);
    g.stroke(body);
  });
  return { back, front, w, h, ox, oy, rx, ry, depth: bh + ft };
}

// ---------------------------------------------------------------------------
// The kitchen at the blue hour, painted once per size
// ---------------------------------------------------------------------------

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

function weave(g) {
  const c = makeCanvas(6, 6);
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(70, 90, 140, 0.05)';
  x.fillRect(0, 0, 6, 1);
  x.fillRect(0, 3, 6, 1);
  x.fillStyle = 'rgba(70, 90, 140, 0.035)';
  x.fillRect(0, 0, 1, 6);
  x.fillRect(3, 0, 1, 6);
  return g.createPattern(c, 'repeat');
}

function paintWindow(g, L, r) {
  const { x, y, w, h } = L.win;
  const fr = clamp(w * 0.03, 7, 15);
  const gx = x + fr;
  const gy = y + fr;
  const gw = w - fr * 2;
  const gh = h - fr * 2;
  // the frame, sunk a little into the wall
  g.save();
  g.shadowColor = 'rgba(4, 10, 30, 0.55)';
  g.shadowBlur = fr * 2.4;
  g.shadowOffsetY = fr * 0.6;
  g.fillStyle = '#E6DCC6';
  roundRect(g, x, y, w, h, fr * 0.5);
  g.fill();
  g.restore();
  const frame = g.createLinearGradient(x, y, x + w, y + h);
  frame.addColorStop(0, '#F3EBDA');
  frame.addColorStop(1, '#CBBE9F');
  g.fillStyle = frame;
  roundRect(g, x, y, w, h, fr * 0.5);
  g.fill();
  g.save();
  roundRect(g, gx, gy, gw, gh, fr * 0.25);
  g.clip();
  // the dusk outside
  const sky = g.createLinearGradient(0, gy, 0, gy + gh);
  sky.addColorStop(0, '#0A1638');
  sky.addColorStop(0.42, '#1B3473');
  sky.addColorStop(0.72, '#4C6FB6');
  sky.addColorStop(1, '#8EA9DE');
  g.fillStyle = sky;
  g.fillRect(gx, gy, gw, gh);
  for (let i = 0; i < 26; i += 1) {
    g.fillStyle = `rgba(230, 238, 255, ${0.25 + r() * 0.45})`;
    g.beginPath();
    g.arc(gx + r() * gw, gy + r() * gh * 0.5, 0.5 + r() * 0.9, 0, TAU);
    g.fill();
  }
  // the first evening star: Kūčios may begin
  const sx = gx + gw * 0.7;
  const sy = gy + gh * 0.17;
  const sr = clamp(gw * 0.02, 4, 9);
  const halo = g.createRadialGradient(sx, sy, 0, sx, sy, sr * 5);
  halo.addColorStop(0, 'rgba(255, 244, 205, 0.75)');
  halo.addColorStop(0.3, 'rgba(249, 226, 154, 0.22)');
  halo.addColorStop(1, 'rgba(249, 226, 154, 0)');
  g.fillStyle = halo;
  g.fillRect(sx - sr * 5, sy - sr * 5, sr * 10, sr * 10);
  g.fillStyle = '#FFF6D8';
  g.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const rr = i % 2 ? sr * 0.32 : sr * (i % 4 ? 1 : 1.5);
    g.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
  // hills, a forest and a little house far away
  const hy = gy + gh * 0.74;
  g.fillStyle = '#2A4A8C';
  g.beginPath();
  g.moveTo(gx, hy);
  for (let i = 0; i <= 8; i += 1) g.quadraticCurveTo(gx + gw * ((i - 0.5) / 8), hy - gh * (0.05 + r() * 0.05), gx + gw * (i / 8), hy - gh * 0.01);
  g.lineTo(gx + gw, gy + gh);
  g.lineTo(gx, gy + gh);
  g.fill();
  g.fillStyle = '#152B62';
  const tree = clamp(gh * 0.12, 10, 46);
  for (let tx = gx - 4; tx < gx + gw + 6; tx += tree * (0.32 + r() * 0.3)) {
    if (tx > gx + gw * 0.18 && tx < gx + gw * 0.36) continue;
    const th = tree * (0.55 + r() * 0.6);
    const base = hy + 2;
    g.beginPath();
    g.moveTo(tx, base - th);
    g.lineTo(tx + th * 0.3, base);
    g.lineTo(tx - th * 0.3, base);
    g.fill();
  }
  const hx = gx + gw * 0.27;
  const hs = clamp(gh * 0.07, 7, 24);
  g.fillStyle = '#1A2F66';
  g.fillRect(hx - hs * 0.7, hy - hs * 0.7, hs * 1.4, hs * 0.9);
  g.beginPath();
  g.moveTo(hx - hs * 0.95, hy - hs * 0.68);
  g.lineTo(hx, hy - hs * 1.4);
  g.lineTo(hx + hs * 0.95, hy - hs * 0.68);
  g.fill();
  g.fillStyle = '#E9F0FB';
  g.beginPath();
  g.moveTo(hx - hs * 0.95, hy - hs * 0.68);
  g.lineTo(hx, hy - hs * 1.4);
  g.lineTo(hx + hs * 0.95, hy - hs * 0.68);
  g.lineTo(hx + hs * 0.6, hy - hs * 0.8);
  g.lineTo(hx, hy - hs * 1.22);
  g.lineTo(hx - hs * 0.6, hy - hs * 0.8);
  g.fill();
  const lamp = g.createRadialGradient(hx, hy - hs * 0.3, 0, hx, hy - hs * 0.3, hs * 1.6);
  lamp.addColorStop(0, 'rgba(255, 210, 120, 0.55)');
  lamp.addColorStop(1, 'rgba(255, 210, 120, 0)');
  g.fillStyle = lamp;
  g.fillRect(hx - hs * 2, hy - hs * 2, hs * 4, hs * 3);
  g.fillStyle = '#FFD889';
  g.fillRect(hx - hs * 0.22, hy - hs * 0.48, hs * 0.44, hs * 0.36);
  // snow on the ground, and a soft drift on the sill outside
  const snow = g.createLinearGradient(0, hy, 0, gy + gh);
  snow.addColorStop(0, '#C9D8F2');
  snow.addColorStop(1, '#9BB4E2');
  g.fillStyle = snow;
  g.beginPath();
  g.moveTo(gx, hy + gh * 0.02);
  g.quadraticCurveTo(gx + gw * 0.3, hy - gh * 0.03, gx + gw * 0.6, hy + gh * 0.03);
  g.quadraticCurveTo(gx + gw * 0.85, hy + gh * 0.07, gx + gw, hy + gh * 0.01);
  g.lineTo(gx + gw, gy + gh);
  g.lineTo(gx, gy + gh);
  g.fill();
  g.fillStyle = '#EEF3FC';
  g.beginPath();
  g.moveTo(gx, gy + gh);
  for (let i = 0; i <= 6; i += 1) g.quadraticCurveTo(gx + gw * ((i - 0.5) / 6), gy + gh - fr * (1.1 + r() * 0.8), gx + gw * (i / 6), gy + gh - fr * 0.5);
  g.lineTo(gx + gw, gy + gh);
  g.fill();
  // a cold sheen on the glass
  g.globalAlpha = 0.07;
  g.fillStyle = '#FFFFFF';
  g.beginPath();
  g.moveTo(gx + gw * 0.08, gy);
  g.lineTo(gx + gw * 0.22, gy);
  g.lineTo(gx + gw * 0.02, gy + gh * 0.6);
  g.lineTo(gx, gy + gh * 0.6);
  g.lineTo(gx, gy + gh * 0.28);
  g.fill();
  g.globalAlpha = 1;
  g.restore();
  // the window bars
  const bar = fr * 0.62;
  g.fillStyle = frame;
  g.fillRect(x + w / 2 - bar / 2, gy, bar, gh);
  g.fillRect(gx, gy + gh * 0.42 - bar / 2, gw, bar);
  g.fillStyle = 'rgba(255, 255, 255, 0.35)';
  g.fillRect(x + w / 2 - bar / 2, gy, bar * 0.3, gh);
  // the sill
  const sill = fr * 1.05;
  g.save();
  g.shadowColor = 'rgba(4, 10, 30, 0.45)';
  g.shadowBlur = sill * 1.5;
  g.shadowOffsetY = sill * 0.5;
  g.fillStyle = '#EDE4D0';
  roundRect(g, x - fr * 0.9, y + h - sill * 0.4, w + fr * 1.8, sill, sill * 0.3);
  g.fill();
  g.restore();
  g.fillStyle = 'rgba(255, 255, 255, 0.55)';
  g.fillRect(x - fr * 0.9, y + h - sill * 0.4, w + fr * 1.8, Math.max(1.5, sill * 0.18));
  // a linen valance with a woven red band
  const vh = clamp(h * 0.11, 14, 34);
  const vx = x - fr * 0.6;
  const vw = w + fr * 1.2;
  g.save();
  g.shadowColor = 'rgba(4, 10, 30, 0.4)';
  g.shadowBlur = vh * 0.5;
  g.shadowOffsetY = vh * 0.18;
  g.fillStyle = '#F1EADB';
  g.beginPath();
  g.moveTo(vx, y - 2);
  g.lineTo(vx + vw, y - 2);
  const scal = Math.max(4, Math.round(vw / (vh * 1.5)));
  for (let i = scal; i >= 0; i -= 1) {
    const px0 = vx + (vw * i) / scal;
    if (i === scal) g.lineTo(px0, y + vh * 0.82);
    else g.quadraticCurveTo(px0 + vw / scal / 2, y + vh * 1.22, px0, y + vh * 0.82);
  }
  g.closePath();
  g.fill();
  g.restore();
  g.fillStyle = 'rgba(120, 130, 170, 0.18)';
  for (let i = 1; i < scal; i += 1) g.fillRect(vx + (vw * i) / scal - 1, y, 2, vh * 0.8);
  const by = y + vh * 0.38;
  const bs = vh * 0.15;
  g.fillStyle = '#B3324A';
  g.fillRect(vx, by - bs * 1.6, vw, Math.max(1, bs * 0.32));
  g.fillRect(vx, by + bs * 1.3, vw, Math.max(1, bs * 0.32));
  for (let px0 = vx + bs * 1.4; px0 < vx + vw - bs; px0 += bs * 2.8) {
    g.beginPath();
    g.moveTo(px0, by - bs);
    g.lineTo(px0 + bs, by);
    g.lineTo(px0, by + bs);
    g.lineTo(px0 - bs, by);
    g.fill();
  }
}

function paintJar(g, cx, base, h, fill, seedy, r) {
  const w = h * 0.72;
  const x = cx - w / 2;
  const y = base - h;
  g.save();
  g.shadowColor = 'rgba(4, 10, 30, 0.35)';
  g.shadowBlur = h * 0.12;
  g.shadowOffsetY = h * 0.04;
  g.fillStyle = 'rgba(200, 220, 245, 0.22)';
  roundRect(g, x, y + h * 0.16, w, h * 0.84, w * 0.2);
  g.fill();
  g.restore();
  g.save();
  roundRect(g, x + w * 0.06, y + h * 0.3, w * 0.88, h * 0.66, w * 0.16);
  g.clip();
  g.fillStyle = fill;
  g.fillRect(x, y + h * 0.36, w, h);
  if (seedy) {
    for (let i = 0; i < 60; i += 1) {
      g.fillStyle = r() < 0.5 ? 'rgba(150, 165, 200, 0.5)' : 'rgba(10, 10, 20, 0.5)';
      g.fillRect(x + r() * w, y + h * 0.36 + r() * h * 0.62, 1.2, 1.2);
    }
  } else {
    const hl = g.createLinearGradient(x, 0, x + w, 0);
    hl.addColorStop(0, 'rgba(255, 230, 150, 0.5)');
    hl.addColorStop(0.5, 'rgba(255, 230, 150, 0)');
    g.fillStyle = hl;
    g.fillRect(x, y + h * 0.36, w, h);
  }
  g.restore();
  g.strokeStyle = 'rgba(220, 235, 255, 0.55)';
  g.lineWidth = 1.2;
  roundRect(g, x, y + h * 0.16, w, h * 0.84, w * 0.2);
  g.stroke();
  g.fillStyle = 'rgba(255, 255, 255, 0.5)';
  roundRect(g, x + w * 0.14, y + h * 0.3, w * 0.09, h * 0.52, w * 0.05);
  g.fill();
  // a checked cloth cover tied with string
  g.fillStyle = '#F4EEE2';
  g.beginPath();
  g.moveTo(x - w * 0.1, y + h * 0.3);
  g.quadraticCurveTo(cx, y - h * 0.06, x + w * 1.1, y + h * 0.3);
  g.lineTo(x + w * 0.96, y + h * 0.2);
  g.lineTo(x + w * 0.04, y + h * 0.2);
  g.closePath();
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = 'rgba(179, 50, 74, 0.75)';
  const c = h * 0.07;
  for (let i = -2; i < 14; i += 2) g.fillRect(x - w * 0.1 + i * c, y - h * 0.1, c, h * 0.5);
  g.fillStyle = 'rgba(179, 50, 74, 0.4)';
  for (let j = 0; j < 6; j += 2) g.fillRect(x - w * 0.2, y + j * c, w * 1.4, c);
  g.restore();
  g.fillStyle = '#B3324A';
  g.fillRect(x + w * 0.02, y + h * 0.22, w * 0.96, Math.max(1.5, h * 0.035));
}

function paintScene(g, L, pics) {
  const { W, H } = L;
  const r = rng(1224);
  // the wall: wooden boards in the dusk
  const wall = g.createLinearGradient(0, 0, 0, L.frontY);
  wall.addColorStop(0, '#12224D');
  wall.addColorStop(0.6, '#1D336A');
  wall.addColorStop(1, '#283F7A');
  g.fillStyle = wall;
  g.fillRect(0, 0, W, H);
  const plank = clamp(W / 9, 46, 112);
  for (let px0 = (W % plank) / 2; px0 < W; px0 += plank) {
    g.fillStyle = 'rgba(4, 10, 32, 0.32)';
    g.fillRect(px0 - 1, 0, 2, L.frontY);
    g.fillStyle = 'rgba(124, 154, 214, 0.09)';
    g.fillRect(px0 + 1, 0, 1.2, L.frontY);
    g.strokeStyle = 'rgba(124, 154, 214, 0.045)';
    g.lineWidth = 1;
    for (let j = 0; j < 3; j += 1) {
      const gx = px0 + plank * (0.2 + r() * 0.6);
      g.beginPath();
      g.moveTo(gx, 0);
      g.bezierCurveTo(gx + plank * 0.08, L.frontY * 0.3, gx - plank * 0.08, L.frontY * 0.7, gx + plank * 0.03, L.frontY);
      g.stroke();
    }
  }
  paintWindow(g, L, r);
  // the candle's warm light on the wall
  const c = L.candle;
  g.save();
  g.globalCompositeOperation = 'screen';
  const warm = g.createRadialGradient(c.x, c.flameY, 0, c.x, c.flameY, Math.max(W, H) * 0.62);
  warm.addColorStop(0, 'rgba(255, 190, 110, 0.34)');
  warm.addColorStop(0.35, 'rgba(255, 170, 90, 0.1)');
  warm.addColorStop(1, 'rgba(255, 170, 90, 0)');
  g.fillStyle = warm;
  g.fillRect(0, 0, W, H);
  g.restore();

  // the shelf: a board with a carved trim under it
  const sy = L.shelfY;
  const bt = L.bt;
  const under = g.createLinearGradient(0, sy + bt, 0, sy + bt * 4.5);
  under.addColorStop(0, 'rgba(4, 10, 30, 0.5)');
  under.addColorStop(1, 'rgba(4, 10, 30, 0)');
  g.fillStyle = under;
  g.fillRect(0, sy + bt, W, bt * 3.5);
  const trimH = bt * 0.75;
  const scal = Math.max(8, Math.round(W / (trimH * 2.4)));
  g.fillStyle = '#7A4A2A';
  g.beginPath();
  g.moveTo(0, sy + bt - 1);
  for (let i = 0; i < scal; i += 1) {
    const a = (W * i) / scal;
    const b = (W * (i + 1)) / scal;
    g.lineTo(a, sy + bt - 1);
    g.quadraticCurveTo((a + b) / 2, sy + bt + trimH * 1.6, b, sy + bt - 1);
  }
  g.fill();
  g.fillStyle = 'rgba(14, 30, 71, 0.85)';
  for (let i = 0; i < scal; i += 1) {
    g.beginPath();
    g.arc((W * (i + 0.5)) / scal, sy + bt + trimH * 0.32, Math.max(1.2, trimH * 0.16), 0, TAU);
    g.fill();
  }
  const board = g.createLinearGradient(0, sy, 0, sy + bt);
  board.addColorStop(0, '#C38A55');
  board.addColorStop(0.5, '#A66F42');
  board.addColorStop(1, '#84522E');
  g.fillStyle = board;
  g.fillRect(0, sy, W, bt);
  g.strokeStyle = 'rgba(70, 36, 16, 0.28)';
  g.lineWidth = 1;
  for (let i = 0; i < 4; i += 1) {
    const yy = sy + bt * (0.25 + i * 0.18);
    g.beginPath();
    g.moveTo(0, yy);
    for (let px0 = 0; px0 <= W; px0 += W / 6) g.quadraticCurveTo(px0 + W / 12, yy + (r() - 0.5) * bt * 0.3, px0 + W / 6, yy);
    g.stroke();
  }
  g.fillStyle = 'rgba(255, 224, 176, 0.55)';
  g.fillRect(0, sy, W, Math.max(1.5, bt * 0.12));

  // things on the shelf: two jars at the left, the gingerbread tray at the right
  const jh = L.elfW * (L.low ? 0.62 : 0.56);
  paintJar(g, L.pad + jh * 0.42, sy + 1, jh, '#2C2A3A', true, r);
  paintJar(g, L.pad + jh * 1.15, sy + 1, jh * 0.8, '#D8952F', false, r);
  const tray = pics.tray;
  if (tray && tray.complete && tray.naturalWidth) {
    const th = L.elfW * (L.low ? 0.66 : 0.6);
    const tw = (th * tray.naturalWidth) / tray.naturalHeight;
    g.save();
    g.translate(W - L.pad - tw * 0.5, sy + 1);
    g.rotate(0.07);
    g.shadowColor = 'rgba(4, 10, 30, 0.45)';
    g.shadowBlur = th * 0.16;
    g.shadowOffsetX = -th * 0.05;
    g.drawImage(tray, -tw / 2, -th, tw, th);
    g.restore();
  }
  const man = pics.man;
  if (!L.low && man && man.complete && man.naturalWidth) {
    const ms = L.elfW * 0.62;
    g.save();
    g.shadowColor = 'rgba(4, 10, 30, 0.45)';
    g.shadowBlur = ms * 0.1;
    g.shadowOffsetY = ms * 0.06;
    g.drawImage(man, W - L.pad - ms * 0.95, sy + bt * 0.6, ms, ms);
    g.restore();
  }

  // the table under a linen cloth
  const top = g.createLinearGradient(0, L.backY, 0, L.frontY);
  top.addColorStop(0, '#C3CDE2');
  top.addColorStop(0.35, '#E3E7EF');
  top.addColorStop(1, '#F7F4ED');
  g.fillStyle = top;
  g.fillRect(0, L.backY, W, L.frontY - L.backY);
  g.fillStyle = 'rgba(14, 30, 71, 0.18)';
  g.fillRect(0, L.backY, W, Math.max(1.5, (L.frontY - L.backY) * 0.06));
  // hay under the cloth makes soft lumps
  for (let i = 0; i < 5; i += 1) {
    const lx = L.x0 + L.fw * (0.08 + i * 0.21 + r() * 0.06);
    const ly = lerp(L.backY, L.frontY, 0.35 + r() * 0.4);
    const lr = L.fw * 0.06;
    const lump = g.createRadialGradient(lx, ly - lr * 0.2, 0, lx, ly, lr);
    lump.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
    lump.addColorStop(0.6, 'rgba(255, 255, 255, 0.1)');
    lump.addColorStop(1, 'rgba(120, 140, 185, 0)');
    g.fillStyle = lump;
    g.beginPath();
    g.ellipse(lx, ly, lr, lr * 0.28, 0, 0, TAU);
    g.fill();
  }
  const crease = lerp(L.backY, L.frontY, 0.5);
  g.fillStyle = 'rgba(140, 158, 196, 0.2)';
  g.fillRect(0, crease, W, 1.2);
  g.fillStyle = 'rgba(255, 255, 255, 0.6)';
  g.fillRect(0, crease + 1.2, W, 1);
  // the drape over the front edge
  const drape = g.createLinearGradient(0, L.frontY, 0, H);
  drape.addColorStop(0, '#ECEFF5');
  drape.addColorStop(1, '#CCD5E6');
  g.fillStyle = drape;
  g.fillRect(0, L.frontY, W, H - L.frontY);
  const folds = Math.max(4, Math.round(W / 130));
  for (let i = 0; i < folds; i += 1) {
    const fx = (W * (i + 0.5)) / folds;
    const fwid = W / folds;
    const fold = g.createLinearGradient(fx - fwid / 2, 0, fx + fwid / 2, 0);
    fold.addColorStop(0, 'rgba(255, 255, 255, 0)');
    fold.addColorStop(0.35, 'rgba(255, 255, 255, 0.4)');
    fold.addColorStop(0.7, 'rgba(90, 110, 160, 0.08)');
    fold.addColorStop(1, 'rgba(255, 255, 255, 0)');
    g.fillStyle = fold;
    g.fillRect(fx - fwid / 2, L.frontY, fwid, H - L.frontY);
  }
  const lin = weave(g);
  g.fillStyle = lin;
  g.fillRect(0, L.backY, W, H - L.backY);
  if (L.bandY) {
    const bs = L.bandH / 2;
    const by = L.bandY + bs;
    g.fillStyle = '#B3324A';
    g.fillRect(0, L.bandY, W, Math.max(1.5, bs * 0.22));
    g.fillRect(0, L.bandY + L.bandH - Math.max(1.5, bs * 0.22), W, Math.max(1.5, bs * 0.22));
    const step = bs * 1.5;
    for (let px0 = (W % step) / 2; px0 < W + step; px0 += step) {
      const big = Math.round(px0 / step) % 2 === 0;
      const d = bs * (big ? 0.62 : 0.3);
      g.fillStyle = big ? '#B3324A' : '#2D4C8C';
      g.beginPath();
      g.moveTo(px0, by - d);
      g.lineTo(px0 + d, by);
      g.lineTo(px0, by + d);
      g.lineTo(px0 - d, by);
      g.fill();
    }
  }
  g.fillStyle = 'rgba(255, 255, 255, 0.95)';
  g.fillRect(0, L.frontY - 1, W, 2.4);
  const lip = g.createLinearGradient(0, L.frontY + 1, 0, L.frontY + 8);
  lip.addColorStop(0, 'rgba(60, 80, 130, 0.16)');
  lip.addColorStop(1, 'rgba(60, 80, 130, 0)');
  g.fillStyle = lip;
  g.fillRect(0, L.frontY + 1, W, 7);
  // hay peeking out from under the cloth
  // long dry stalks slipping out from under the cloth, each with a soft shadow
  const hay = ['#EBC65E', '#DDB04A', '#F4DC8C', '#C99536'];
  const tuft = (cx, cy, dir, n, len, spread) => {
    g.lineCap = 'round';
    const stalks = [];
    for (let i = 0; i < n; i += 1) {
      const a = dir + (r() - 0.5) * spread;
      const l = len * (0.6 + r() * 0.55);
      const sx = cx + (r() - 0.5) * len * 0.7;
      const bend = (r() - 0.5) * 0.35;
      stalks.push([sx, a, l, bend, 1.2 + r() * 0.9, hay[i % hay.length]]);
    }
    for (const [sx, a, l, bend, w] of stalks) {
      g.strokeStyle = 'rgba(60, 70, 110, 0.18)';
      g.lineWidth = w + 1;
      g.beginPath();
      g.moveTo(sx + 1, cy + 1.5);
      g.quadraticCurveTo(sx + Math.cos(a + bend) * l * 0.5 + 1, cy + Math.sin(a + bend) * l * 0.5 + 2, sx + Math.cos(a) * l + 1, cy + Math.sin(a) * l + 2.5);
      g.stroke();
    }
    for (const [sx, a, l, bend, w, col] of stalks) {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(sx, cy);
      g.quadraticCurveTo(sx + Math.cos(a + bend) * l * 0.5, cy + Math.sin(a + bend) * l * 0.5, sx + Math.cos(a) * l, cy + Math.sin(a) * l);
      g.stroke();
    }
  };
  const hl = clamp(H * 0.05, 18, 40);
  tuft(L.x0 + L.fw * 0.1, L.frontY - 1, Math.PI * 0.4, 9, hl, 0.7);
  tuft(L.x0 + L.fw * 0.86, L.frontY - 1, Math.PI * 0.62, 7, hl * 0.85, 0.6);
  tuft(L.x0 + L.fw * 0.035, L.backY + (L.frontY - L.backY) * 0.3, -Math.PI * 0.12, 6, hl * 0.7, 0.5);

  // the candle on its clay holder (its flame lives on the moving canvas)
  const pool = g.createRadialGradient(c.x, c.baseY, 0, c.x, c.baseY, L.bw * 2.2);
  pool.addColorStop(0, 'rgba(255, 214, 150, 0.6)');
  pool.addColorStop(0.4, 'rgba(255, 200, 130, 0.22)');
  pool.addColorStop(1, 'rgba(255, 200, 130, 0)');
  g.save();
  g.globalCompositeOperation = 'screen';
  g.fillStyle = pool;
  g.beginPath();
  g.ellipse(c.x, c.baseY, L.bw * 2.2, L.bw * 0.5, 0, 0, TAU);
  g.fill();
  g.restore();
  const cw = c.w;
  g.fillStyle = 'rgba(30, 24, 40, 0.25)';
  g.beginPath();
  g.ellipse(c.x + cw * 0.3, c.baseY + cw * 0.12, cw * 1.4, cw * 0.3, 0, 0, TAU);
  g.fill();
  const dish = g.createLinearGradient(c.x - cw * 1.2, 0, c.x + cw * 1.2, 0);
  dish.addColorStop(0, '#6F93D2');
  dish.addColorStop(1, '#2D4C8C');
  g.fillStyle = dish;
  g.beginPath();
  g.ellipse(c.x, c.baseY - cw * 0.12, cw * 1.2, cw * 0.32, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#9DB6E4';
  g.beginPath();
  g.ellipse(c.x, c.baseY - cw * 0.22, cw * 1.02, cw * 0.22, 0, 0, TAU);
  g.fill();
  const wax = g.createLinearGradient(c.x - cw / 2, 0, c.x + cw / 2, 0);
  wax.addColorStop(0, '#FFF6E2');
  wax.addColorStop(0.55, '#F3E3C2');
  wax.addColorStop(1, '#D2BC93');
  g.fillStyle = wax;
  roundRect(g, c.x - cw / 2, c.topY, cw, c.baseY - c.topY - cw * 0.2, [cw * 0.18, cw * 0.18, 2, 2]);
  g.fill();
  const lit = g.createLinearGradient(0, c.topY, 0, c.topY + c.h * 0.5);
  lit.addColorStop(0, 'rgba(255, 220, 140, 0.55)');
  lit.addColorStop(1, 'rgba(255, 220, 140, 0)');
  g.fillStyle = lit;
  g.fillRect(c.x - cw / 2, c.topY, cw, c.h * 0.5);
  g.fillStyle = '#FFF8EA';
  g.beginPath();
  g.moveTo(c.x - cw * 0.5, c.topY + cw * 0.15);
  g.quadraticCurveTo(c.x - cw * 0.52, c.topY + c.h * 0.32, c.x - cw * 0.36, c.topY + c.h * 0.36);
  g.quadraticCurveTo(c.x - cw * 0.26, c.topY + c.h * 0.3, c.x - cw * 0.28, c.topY + cw * 0.15);
  g.fill();
  g.strokeStyle = '#3A2A20';
  g.lineWidth = Math.max(1.2, cw * 0.07);
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(c.x, c.topY + cw * 0.05);
  g.lineTo(c.x + cw * 0.04, c.topY - cw * 0.2);
  g.stroke();
}

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

// "1 kūčiukas, 2 kūčiukai, 10 kūčiukų, 21 kūčiukas"
function kuciukuWord(n) {
  const t = n % 10;
  const h = n % 100;
  if (h >= 10 && h <= 20) return 'kūčiukų';
  if (t === 1) return 'kūčiukas';
  if (t === 0) return 'kūčiukų';
  return 'kūčiukai';
}

const LINES = {
  start1: 'Gaudyk dubeniu dvylika kūčiukų – kaip Kūčių patiekalų!',
  start2: 'Šiandien vėjuota, o aš – išdykęs. Gaudyk tik kūčiukus!',
  go: ['Žiūrėk į mano skardą!', 'Barstau! Laikyk dubenį!'],
  first: 'Pirmas! Dar vienuolika.',
  half: 'Šeši! Jau pusė dubens.',
  two: 'Dar du!',
  one: 'Dar vienas!',
  catch: ['Op!', 'Pagauta!', 'Vikriai!', 'Taip!', 'Puikiai!'],
  star: 'Meduolinė žvaigždė – už du!',
  miss: ['Nuriedėjo! Nieko tokio.', 'Pelytė dėkoja!', 'Kitas bus tavo!'],
  prank: {
    sock: 'Oi, čia mano kojinė!',
    mitten: 'Oi, čia mano pirštinė!',
    snow: 'Cha! Sniego gniūžtė – ne kūčiukas!',
  },
  dodge: ['Tavęs neapgausi!', 'Gudriai išsisukai!'],
  wind: 'Vėjas! Pučia pro langą!',
  windCalm: (dir) => `Pro langą pučia vėjas – ${dir > 0 ? 'į dešinę' : 'į kairę'}.`,
  end: 'Dvylika!',
  endLine: '„Lygiai tiek, kiek patiekalų ant Kūčių stalo. Tryliktą… suvalgiau aš.“',
};

const PRANK_NAME = { sock: 'kojinę', mitten: 'pirštinę', snow: 'sniego gniūžtę' };

const TRAY = '<svg class="adv-kuciukai__tray" viewBox="0 0 100 34" aria-hidden="true" focusable="false">'
  + '<ellipse cx="50" cy="31" rx="42" ry="3" fill="#0E1E47" opacity=".3"/>'
  + '<g fill="#D69A4E" stroke="#8E4F1F" stroke-width="1.2">'
  + '<rect x="22" y="3" width="13" height="9" rx="4"/><rect x="38" y="1" width="13" height="10" rx="4.4"/>'
  + '<rect x="55" y="3.5" width="12" height="8.5" rx="4"/><rect x="69" y="5" width="11" height="8" rx="3.6"/>'
  + '<rect x="30" y="6" width="12" height="8" rx="3.6"/><rect x="47" y="6.5" width="12" height="8" rx="3.6"/></g>'
  + '<g fill="#F3CD86" opacity=".8"><ellipse cx="27" cy="5.5" rx="3.2" ry="1.4"/><ellipse cx="43" cy="3.6" rx="3.4" ry="1.5"/>'
  + '<ellipse cx="60" cy="6" rx="3" ry="1.3"/><ellipse cx="35" cy="8.4" rx="3" ry="1.3"/><ellipse cx="52" cy="9" rx="3" ry="1.3"/></g>'
  + '<path d="M4 12.5Q4 10.5 6.5 10.5H93.5Q96 10.5 96 12.5L93 27Q92.4 29.5 89.6 29.5H10.4Q7.6 29.5 7 27Z" fill="#6E7B95"/>'
  + '<path d="M7.6 16H92.4L90.6 26.4Q90.2 27.6 88.8 27.6H11.2Q9.8 27.6 9.4 26.4Z" fill="#8995AE"/>'
  + '<path d="M4 12.5Q4 10.5 6.5 10.5H93.5Q96 10.5 96 12.5V14Q96 15 94.5 15H5.5Q4 15 4 14Z" fill="#D9E0EC"/>'
  + '<path d="M12 19H40" stroke="#C4CDDD" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>'
  + '</svg>';

const ARROW = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
  + `<path d="${d < 0 ? 'M14.5 5 7.5 12l7 7' : 'M9.5 5l7 7-7 7'}"/></svg>`;

const HAND = '<svg class="adv-kuciukai__handsvg" viewBox="0 0 48 58" aria-hidden="true" focusable="false">'
  + '<path d="M19.5 7.5a4.6 4.6 0 0 1 9.2 0v17.2l1.6-.4a4.2 4.2 0 0 1 5.1 3.3l.2.9 1.5-.3a4 4 0 0 1 4.8 3.4l.1.7a3.8 3.8 0 0 1 4.5 3.7v9.6c0 6.9-5.6 11.4-12.5 11.4h-6.6c-4.2 0-8-2.1-10.2-5.6L5.6 37.6a4.4 4.4 0 0 1 6.9-5.5l7 6Z"/>'
  + '</svg>';

// ---------------------------------------------------------------------------
// The game
// ---------------------------------------------------------------------------

// where the caught things sit in the bowl, in bowl widths from the rim's middle
// (the first ones deep inside, half hidden by the near rim; the heap grows up)
const HEAP = [
  [0, 0.065], [-0.14, 0.06], [0.14, 0.064], [-0.27, 0.045], [0.27, 0.05],
  [-0.07, -0.02], [0.075, -0.025], [-0.2, -0.005], [0.205, -0.01],
  [-0.065, -0.11], [0.07, -0.115], [0.002, -0.185], [0.12, -0.16],
];

export function mount(root, ctx) {
  const level = ctx && ctx.level === 2 ? 2 : 1;
  const calm = !!(ctx && ctx.reducedMotion);
  const elf = (ctx && ctx.elfName) || 'Nykštukas';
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
  const stop = (t) => {
    if (!t) return;
    clearTimeout(t);
    timers.delete(t);
  };

  const slots = Array.from({ length: GOAL }, () => `<i class="${NS}__slot"></i>`).join('');
  const legend = level === 2
    ? `<div class="${NS}__legend" role="img" aria-label="Gaudyk kūčiukus ir meduolines žvaigždes. Kojines, pirštines ir sniego gniūžtes praleisk.">`
      + `<span class="${NS}__lg ${NS}__lg--yes"><canvas data-k="k"></canvas><canvas data-k="star"></canvas><b>Gaudyk</b></span>`
      + `<span class="${NS}__lg ${NS}__lg--no"><canvas data-k="sock"></canvas><canvas data-k="mitten"></canvas><canvas data-k="snow"></canvas><b>Praleisk</b></span>`
      + '</div>'
    : '';

  const box = document.createElement('div');
  box.className = `${NS} ${NS}--l${level}${calm ? ' is-calm' : ''}`;
  box.innerHTML = `<canvas class="${NS}__bg" aria-hidden="true"></canvas>`
    + `<div class="${NS}__glow" aria-hidden="true"></div>`
    + `<canvas class="${NS}__fx" aria-hidden="true"></canvas>`
    + `<div class="${NS}__field" tabindex="-1" role="group" aria-label="Virtuvės stalas. Dubenį stumdyk rodyklėmis į kairę ir į dešinę."></div>`
    + `<div class="${NS}__elf" aria-hidden="true"><div class="${NS}__elfbody">`
    + `<img class="${NS}__elfimg" src="${assets}nykstukas.webp" alt="" decoding="async" draggable="false">${TRAY}</div></div>`
    + `<div class="${NS}__bubble" aria-hidden="true"><p class="${NS}__say"></p></div>`
    + `<div class="${NS}__hint" aria-hidden="true"><i class="${NS}__chev ${NS}__chev--l"></i>${HAND}<i class="${NS}__chev ${NS}__chev--r"></i></div>`
    + `<div class="${NS}__hud">`
    + `<button type="button" class="${NS}__arrow ${NS}__arrow--l" aria-label="Dubenį į kairę">${ARROW(-1)}</button>`
    + `<div class="${NS}__count" role="img" aria-label="Pagauta 0 iš ${GOAL}">${slots}</div>`
    + `<button type="button" class="${NS}__arrow ${NS}__arrow--r" aria-label="Dubenį į dešinę">${ARROW(1)}</button>`
    + '</div>'
    + `<div class="${NS}__intro"><button type="button" class="adv-go ${NS}__start">Pradėti</button>${legend}</div>`
    + `<div class="${NS}__end" hidden><div class="${NS}__panel">`
    + `<div class="${NS}__crest" aria-hidden="true"><img src="${assets}nykstukas.webp" alt="" decoding="async" draggable="false"></div>`
    + `<div class="${NS}__words"><h2 class="${NS}__title"></h2><p class="${NS}__who"></p><p class="${NS}__line"></p><p class="${NS}__stats"></p></div>`
    + `<div class="${NS}__btns"><button type="button" class="adv-go ${NS}__again">Dar kartą</button>`
    + `<button type="button" class="${NS}__close">Uždaryti</button></div>`
    + '</div></div>'
    + `<p class="${NS}__sr" aria-live="polite"></p>`;
  root.append(box);

  const $ = (sel) => box.querySelector(`.${NS}__${sel}`);
  const bgCv = $('bg');
  const fxCv = $('fx');
  const bg = bgCv.getContext('2d');
  const g = fxCv.getContext('2d');
  const glowEl = $('glow');
  const field = $('field');
  const elfEl = $('elf');
  const elfBody = $('elfbody');
  const bubbleEl = $('bubble');
  const sayEl = $('say');
  const hintEl = $('hint');
  const countEl = $('count');
  const slotEls = Array.from(box.querySelectorAll(`.${NS}__slot`));
  const btnL = box.querySelector(`.${NS}__arrow--l`);
  const btnR = box.querySelector(`.${NS}__arrow--r`);
  const intro = $('intro');
  const startBtn = $('start');
  const endEl = $('end');
  const srEl = $('sr');

  // pictures for the shelf (painted into the scene once they arrive)
  const pics = {};
  for (const [key, src] of [['tray', 'lipdukai/22.webp'], ['man', 'durys/22.webp']]) {
    const img = new Image();
    img.decoding = 'async';
    img.addEventListener('load', () => {
      if (!dead && L) paintBg();
    });
    img.src = assets + src;
    pics[key] = img;
  }

  // -------------------------------------------------------------------------
  // Layout by the root's own size
  // -------------------------------------------------------------------------

  let L = null;
  let dpr = 1;
  let S = null; // sprites at the current size

  function measure(W, H) {
    const low = H < 440 && W > H * 1.45;
    const pad = clamp(Math.min(W, H) * 0.025, 8, 18);
    const colW = low ? Math.round(clamp(W * 0.1, 74, 96)) : 0;
    const x0 = colW;
    const x1 = W - colW;
    const fw = x1 - x0;
    const elfW = Math.round(low ? clamp(H * 0.2, 58, 84) : clamp(Math.min(W * 0.27, H * 0.18), 64, 136));
    const shelfY = Math.round(elfW * 0.9 + (low ? 4 : pad * 0.8));
    const bt = Math.round(clamp(H * 0.021, 7, 15));
    const drapeH = Math.round(low ? clamp(H * 0.13, 40, 50) : clamp(H * 0.165, 106, 142));
    const frontY = H - drapeH;
    const depth = Math.round(clamp(H * 0.075, 22, 58));
    const backY = frontY - depth;
    const bw = Math.round(Math.min(clamp(fw * 0.25, 88, 190), H * (low ? 0.38 : 0.3)));
    const ks = Math.round(clamp(bw * 0.19, 17, 32) * 2) / 2;
    const baseY = frontY - depth * 0.36;
    const rimY = baseY - bw * 0.43;
    const spawnY = shelfY - elfW * 0.05;
    const wTop = shelfY + bt * 1.7 + (low ? 6 : H * 0.03);
    const wBottom = backY - (low ? 8 : H * 0.03);
    const wInset = fw * (low ? 0.13 : W < 560 ? 0.07 : 0.12);
    const win = { x: x0 + wInset, y: wTop, w: fw - wInset * 2, h: Math.max(40, wBottom - wTop) };
    const cw = clamp(bw * 0.12, 9, 20);
    const ch = bw * (low ? 0.4 : 0.5);
    // beside the middle of the table, where the bowl comes to rest at the end
    // (on a wide box far enough out that the end card does not hide its flame)
    const cx = Math.min(x0 + fw * 0.5 + (!low && W >= 560 ? Math.max(bw * 0.92, 238) : bw * 0.92), x1 - cw * 2.5);
    const cBase = backY + depth * 0.34;
    const candle = { x: cx, baseY: cBase, w: cw, h: ch, topY: cBase - ch, flameY: cBase - ch - cw * 0.95 };
    const bandH = low ? 0 : Math.round(clamp(H * 0.02, 10, 15));
    const bandY = low ? 0 : frontY + Math.round(clamp(drapeH * 0.09, 8, 13));
    return {
      W, H, low, pad, colW, x0, x1, fw, elfW, shelfY, bt, frontY, backY, depth, bw, ks, baseY, rimY,
      spawnY, win, candle, bandH, bandY, drapeH,
    };
  }

  function buildSprites() {
    const k = dpr;
    const ks = L.ks;
    S = {
      k,
      ks,
      bw: L.bw,
      kuc: Array.from({ length: 14 }, (_, i) => paintKuciukas(ks, k, i + 1)),
      star: paintStar(ks * 1.2, k),
      sock: paintSock(ks * 1.25, k),
      mitten: paintMitten(ks * 1.25, k),
      snow: paintSnowball(ks * 1.2, k),
      glow: paintGlow(ks * 4, k, '255, 214, 120', 0.7),
      blob: paintBlob(64, k),
      bowl: paintBowl(L.bw, k),
      heapGlow: paintGlow(L.bw * 1.6, k, '255, 218, 130', 0.55),
    };
    // the little pictures in the level-2 legend
    for (const c of box.querySelectorAll(`.${NS}__legend canvas`)) {
      const key = c.dataset.k;
      const sp = key === 'k' ? S.kuc[3] : S[key];
      const size = 34;
      c.width = size * k;
      c.height = size * k;
      const x = c.getContext('2d');
      const f = Math.min(size / sp.w, size / sp.h) * (key === 'k' ? 1.08 : 1.05);
      x.drawImage(sp.c, (size * k - sp.w * f * k) / 2, (size * k - sp.h * f * k) / 2, sp.w * f * k, sp.h * f * k);
    }
  }

  function paintBg() {
    bg.setTransform(dpr, 0, 0, dpr, 0, 0);
    bg.clearRect(0, 0, L.W, L.H);
    paintScene(bg, L, pics);
  }

  function px(el, props) {
    for (const [key, v] of Object.entries(props)) el.style.setProperty(key, typeof v === 'number' ? `${Math.round(v * 10) / 10}px` : v);
  }

  function layout() {
    const W = box.clientWidth;
    const H = box.clientHeight;
    if (W < 60 || H < 60) return;
    const nd = Math.min(2, window.devicePixelRatio || 1);
    const old = L;
    L = measure(W, H);
    const resized = !old || old.W !== W || old.H !== H || nd !== dpr;
    if (!resized) return;
    dpr = nd;
    for (const cv of [bgCv, fxCv]) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    if (!S || S.k !== dpr || S.ks !== L.ks || S.bw !== L.bw) buildSprites();
    box.classList.toggle('is-low', L.low);
    box.classList.toggle('is-narrow', !L.low && W < 560);
    const zoneTop = L.shelfY + L.bt * 1.8;
    const heapTop = L.rimY - L.bw * 0.24;
    px(box, {
      '--elf-w': L.elfW,
      '--elf-top': L.shelfY - L.elfW * 0.93,
      '--shelf-y': L.shelfY,
      '--front-y': L.frontY,
      '--hud-top': L.low ? L.frontY + 2 : L.bandY + L.bandH + 4,
      '--col-w': L.colW,
      '--zone-top': zoneTop,
      '--zone-h': Math.max(80, heapTop - zoneTop),
      '--end-top': zoneTop,
      '--end-h': Math.max(80, heapTop - zoneTop),
      '--bubble-h': L.shelfY - 4,
      '--glow-x': L.candle.x,
      '--glow-y': L.candle.flameY,
      '--glow-s': L.bw * 3.2,
      '--hint-x': L.x0 + L.fw * 0.5,
      '--hint-y': L.rimY + L.bw * 0.12,
      '--arrow-y': L.low ? (zoneTop + L.frontY) / 2 : 0,
    });
    boxLeft = box.getBoundingClientRect().left;
    paintBg();
    placeElf(true);
    if (!old) firstLayout();
    else if (talk.on) {
      // the room beside the elf changed: keep the bubble inside the box
      bubbleEl.style.maxWidth = `${Math.round(Math.min(talk.w, bubbleMax(), L.W - L.elfW - L.pad * 2))}px`;
      talk.w = bubbleEl.offsetWidth;
    }
    placeBubble(true);
    render();
    kick();
  }

  let frameReq = 0;
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(frameReq);
    frameReq = requestAnimationFrame(layout);
  });
  ro.observe(box);

  // field units to pixels
  const X = (u) => L.x0 + u * L.fw;
  const Y = (p) => L.spawnY + p * (L.rimY - L.spawnY);

  // -------------------------------------------------------------------------
  // State
  // -------------------------------------------------------------------------

  let state = 'intro'; // intro | play | ending | end
  let paused = document.hidden;
  let gt = 0; // the game's own clock: it stands still while the tab is hidden
  let count = 0;
  let missed = 0;
  let missRun = 0;
  let catchRun = 0;
  let kind = 0; // 0..2: how much kinder the game has quietly become
  let drops = 0;
  let starsDropped = 0;
  let lastPrank = false;
  let lastU = 0.5;
  let bag = [];
  let moved = false;
  let doneCalled = false;
  let items = [];
  let heap = [];
  let parts = [];
  let streaks = [];
  const bowl = { u: 0.5, v: 0, tu: null, q: 0, qv: 0, glow: 0, tilt: 0, endFrom: 0, endT: -1 };
  const elfS = { u: 0.22, v: 0, tu: 0.22, lean: 0, x: -1, l: 99 };
  const dir = { key: 0, btn: 0 };
  const director = { phase: 'rest', until: 0, plan: null, travelEnd: 0 };
  const wind = { phase: 'none', dir: 1, until: 0, next: 0, v: 0 };
  const talk = { on: false, side: 1, w: 0, x: -1, timer: 0 };
  // snow outside, in window units
  const flakes = Array.from({ length: 46 }, (_, i) => {
    const r = rng(500 + i);
    return { x: r(), y: r(), r: 0.6 + r() * 1.7, s: 0.05 + r() * 0.08, ph: r() * TAU };
  });

  const levelT = (level === 1 ? 2.0 : 1.45) * (calm ? 1.28 : 1);
  const halfCatch = () => L.bw * (level === 1 ? 0.52 : 0.45) + L.ks * (level === 1 ? 0.45 : 0.3);
  const elfRange = () => {
    const m = (L.elfW * 0.42) / L.fw + 0.01;
    let lo = m;
    let hi = 1 - m;
    if (talk.on) {
      const reach = (talk.w + L.elfW * 0.4 + L.pad) / L.fw;
      if (talk.side > 0) hi = Math.min(hi, (L.W - L.x0) / L.fw - reach);
      else lo = Math.max(lo, reach - L.x0 / L.fw);
    }
    if (hi < lo) hi = lo;
    return [lo, hi];
  };
  const bowlRange = () => {
    const m = (L.bw * 0.5) / L.fw + 0.004;
    return [m, 1 - m];
  };

  // -------------------------------------------------------------------------
  // The elf, his words, the counter, the screen reader's line
  // -------------------------------------------------------------------------

  function placeElf(force) {
    if (!L) return;
    const x = Math.round((X(elfS.u) - L.elfW / 2) * 2) / 2;
    const l = Math.round(elfS.lean * 10) / 10;
    if (!force && x === elfS.x && l === elfS.l) return;
    elfS.x = x;
    elfS.l = l;
    elfEl.style.transform = `translate3d(${x}px, 0, 0) rotate(${l}deg)`;
  }

  function placeBubble(force) {
    if (!talk.on || !L) return;
    const ex = X(elfS.u);
    let x = talk.side > 0 ? ex + L.elfW * 0.4 : ex - L.elfW * 0.4 - talk.w;
    x = Math.round(clamp(x, L.pad * 0.6, L.W - L.pad * 0.6 - talk.w));
    if (!force && x === talk.x) return;
    talk.x = x;
    bubbleEl.style.transform = `translate3d(${x}px, 0, 0)`;
  }

  const bubbleMax = () => (L.low ? Math.min(340, L.W * 0.42) : Math.min(380, Math.max(150, L.W * 0.62)));

  // A wrapped line keeps the box at its max width; shrink it to the longest line.
  function fitBubble() {
    bubbleEl.style.width = '';
    const inner = sayEl.clientWidth;
    if (inner > 0) {
      const range = document.createRange();
      range.selectNodeContents(sayEl);
      const k = sayEl.getBoundingClientRect().width / inner || 1;
      let widest = 0;
      for (const r of range.getClientRects()) widest = Math.max(widest, r.width / k);
      if (widest > 0 && widest < inner - 6) bubbleEl.style.width = `${Math.ceil(bubbleEl.offsetWidth - inner + widest + 2)}px`;
    }
    talk.w = bubbleEl.offsetWidth;
  }

  function say(text, ms) {
    if (!L) return;
    stop(talk.timer);
    const ex = X(elfS.u);
    const roomR = L.W - L.pad - (ex + L.elfW * 0.4);
    const roomL = ex - L.elfW * 0.4 - L.pad;
    talk.side = roomR >= roomL ? 1 : -1;
    talk.on = true;
    sayEl.textContent = text;
    // as wide as the words need, never wider than the room beside the elf
    bubbleEl.style.maxWidth = `${Math.round(Math.max(110, Math.min(bubbleMax(), talk.side > 0 ? roomR : roomL)))}px`;
    fitBubble();
    bubbleEl.classList.toggle('is-left', talk.side < 0);
    bubbleEl.classList.remove('is-on');
    void bubbleEl.offsetWidth;
    bubbleEl.classList.add('is-on');
    placeBubble(true);
    if (ms === Infinity) {
      talk.timer = 0;
      return;
    }
    const time = ms || clamp(1500 + text.length * 45, 2000, 4600);
    talk.timer = later(() => {
      talk.on = false;
      bubbleEl.classList.remove('is-on');
    }, time);
  }

  let srLast = 0;
  let srNext = '';
  let srTimer = 0;
  function flushSr() {
    srTimer = 0;
    if (!srNext) return;
    srEl.textContent = srNext;
    srNext = '';
    srLast = performance.now();
  }
  // the screen reader hears each catch, but never more than one line a moment
  function speak(text) {
    srNext = text;
    const wait = 1400 - (performance.now() - srLast);
    if (wait <= 0) flushSr();
    else if (!srTimer) srTimer = later(flushSr, wait);
  }

  function paintCount(popAt, dropAt) {
    slotEls.forEach((el, i) => el.classList.toggle('is-on', i < count));
    countEl.setAttribute('aria-label', `Pagauta ${count} iš ${GOAL}`);
    if (calm) return;
    if (popAt !== undefined) {
      for (let i = popAt; i < count; i += 1) {
        slotEls[i].animate([{ transform: 'scale(.4) rotate(-20deg)' }, { transform: 'scale(1.35) rotate(6deg)', offset: 0.55 }, { transform: 'scale(1) rotate(0)' }], { duration: 420, delay: (i - popAt) * 90, easing: 'ease-out' });
      }
    }
    if (dropAt !== undefined && slotEls[dropAt]) {
      slotEls[dropAt].animate([{ transform: 'translateY(-8px) scale(1.2)' }, { transform: 'translateY(0) scale(1)' }], { duration: 380, easing: 'cubic-bezier(.34,1.45,.6,1)' });
    }
  }

  function elfDo(cls, ms) {
    elfBody.classList.remove(cls);
    void elfBody.offsetWidth;
    elfBody.classList.add(cls);
    later(() => elfBody.classList.remove(cls), ms);
  }

  // -------------------------------------------------------------------------
  // What the elf drops next
  // -------------------------------------------------------------------------

  function nextPrank() {
    if (!bag.length) bag = ['sock', 'mitten', 'snow'].sort(() => Math.random() - 0.5);
    return bag.pop();
  }

  function chooseKind() {
    if (level === 1 || drops < 2) return 'k';
    const r = Math.random();
    if (!lastPrank && r < (kind ? 0.13 : 0.27)) return nextPrank();
    if (starsDropped < 2 && count >= 3 && count <= 9 && r > 0.88) return 'star';
    return 'k';
  }

  function chooseU(what) {
    const [lo, hi] = elfRange();
    if (what !== 'k' && what !== 'star') {
      // a prank falls near enough to be a real choice, never straight into a still bowl
      for (let i = 0; i < 20; i += 1) {
        const u = lerp(lo, hi, Math.random());
        if (Math.abs(u - bowl.u) < 0.45 && Math.abs(u - bowl.u) > 0.06) return u;
      }
      return lerp(lo, hi, Math.random());
    }
    if (kind > 0) {
      const spread = kind === 1 ? 0.2 : 0.11;
      return clamp(bowl.u + (Math.random() * 2 - 1) * spread, lo, hi);
    }
    const reach = level === 1 ? 0.55 : 0.72;
    for (let i = 0; i < 30; i += 1) {
      const u = lerp(lo, hi, Math.random());
      if (Math.abs(u - lastU) > 0.12 && Math.abs(u - bowl.u) <= reach) return u;
    }
    return clamp(bowl.u + (Math.random() - 0.5) * 0.5, lo, hi);
  }

  function planDrop() {
    const what = chooseKind();
    const plan = { what, u: chooseU(what), then: null };
    // level 2: now and then a second thing right after the first
    if (level === 2 && drops >= 3 && what === 'k' && wind.phase === 'none' && Math.random() < (kind ? 0.1 : 0.26)) {
      const [lo, hi] = elfRange();
      const side = plan.u < (lo + hi) / 2 ? 1 : -1;
      const second = !lastPrank && Math.random() < 0.5 && !kind ? nextPrank() : 'k';
      if (Math.random() < 0.45) plan.toss = second;
      else plan.then = { what: second, u: clamp(plan.u + side * (0.18 + Math.random() * 0.12), lo, hi), then: null };
    }
    return plan;
  }

  function release(plan, drift = 0) {
    const what = plan.what;
    drops += 1;
    lastPrank = what !== 'k' && what !== 'star';
    if (what === 'star') starsDropped += 1;
    lastU = plan.u;
    const T = levelT * (1 + kind * 0.2) * (what === 'snow' ? 0.86 : what === 'sock' || what === 'mitten' ? 1.06 : 1);
    const prank = lastPrank;
    items.push({
      what,
      prank,
      kIndex: Math.floor(Math.random() * S.kuc.length),
      u: plan.u,
      p: -0.02,
      vu: drift,
      drift,
      vp: 0.45 / T,
      gp: (2 * 0.55) / (T * T),
      rot: Math.random() * TAU,
      vr: (Math.random() < 0.5 ? -1 : 1) * (2.2 + Math.random() * 2.2),
      sway: what === 'sock' ? 0.05 : what === 'mitten' ? 0.035 : 0,
      swayW: what === 'sock' ? 3.1 : 4.4,
      ph: Math.random() * TAU,
      age: 0,
      stage: 'fall',
      alpha: 1,
      bounces: 0,
      floorP: 1 + (L.baseY - L.ks * 0.3 + (Math.random() - 0.4) * L.depth * 0.3 - L.rimY) / (L.rimY - L.spawnY),
    });
  }

  // is the field calm enough for the next drop?
  function ready() {
    const falling = items.filter((it) => it.stage === 'fall');
    if (level === 1) return falling.length === 0;
    const need = kind ? 0.55 : 0.4;
    return falling.every((it) => it.p >= need);
  }

  function direct() {
    if (state !== 'play') return;
    const d = director;
    if (d.phase === 'rest') {
      if (gt < d.until || !ready()) return;
      d.plan = planDrop();
      elfS.tu = d.plan.u;
      d.phase = 'travel';
      d.travelEnd = gt + 1.15;
    } else if (d.phase === 'travel') {
      const [lo, hi] = elfRange();
      elfS.tu = clamp(d.plan.u, lo, hi);
      d.plan.u = elfS.tu;
      if ((Math.abs(elfS.u - elfS.tu) < 0.012 && Math.abs(elfS.v) < 0.12) || gt > d.travelEnd) {
        d.phase = 'tip';
        d.until = gt + (calm ? 0.12 : 0.2);
        if (!calm) elfDo('is-tip', 420);
      }
    } else if (d.phase === 'tip' && gt >= d.until) {
      d.plan.u = elfS.u;
      if (d.plan.toss) {
        // two at once: one tumbles a little to each side
        const spread = 0.07 + Math.random() * 0.04;
        release(d.plan, -spread);
        release({ ...d.plan, what: d.plan.toss }, spread);
        d.plan.then = null;
      } else {
        release(d.plan);
      }
      if (d.plan.then) {
        d.plan = d.plan.then;
        elfS.tu = d.plan.u;
        d.phase = 'travel';
        d.travelEnd = gt + 0.55;
      } else {
        d.phase = 'rest';
        d.until = gt + (level === 1 ? 0.45 + kind * 0.25 : 0.2 + kind * 0.2);
      }
    }
  }

  function blow() {
    if (level !== 2 || state !== 'play') return;
    if (wind.phase === 'none') {
      if (!wind.next) wind.next = gt + 9 + Math.random() * 4;
      if (gt < wind.next || drops < 4) return;
      wind.phase = 'warn';
      wind.dir = Math.random() < 0.5 ? -1 : 1;
      wind.until = gt + (calm ? 1.4 : 0.9);
      say(calm ? LINES.windCalm(wind.dir) : LINES.wind, 2400);
      speak(LINES.windCalm(wind.dir));
    } else if (wind.phase === 'warn' && gt >= wind.until) {
      wind.phase = 'blow';
      wind.until = gt + (calm ? 3.2 : 2.0);
    } else if (wind.phase === 'blow' && gt >= wind.until) {
      wind.phase = 'none';
      wind.next = gt + 10 + Math.random() * 6;
    }
    const want = wind.phase === 'blow' ? wind.dir * (calm ? 0.07 : 0.2) * (kind ? 0.5 : 1) : 0;
    wind.v = want;
  }

  // -------------------------------------------------------------------------
  // Catching, missing, the elf's pranks
  // -------------------------------------------------------------------------

  const itU = (it) => it.u + (it.sway && !calm ? Math.sin(it.age * it.swayW + it.ph) * it.sway : 0);

  function heapXY(i) {
    const [hx, hy] = HEAP[Math.min(i, HEAP.length - 1)];
    return { x: X(bowl.u) + hx * L.bw, y: L.rimY + hy * L.bw };
  }

  function crumbs(x, y, rich) {
    if (calm) return;
    const n = rich ? 14 : 8;
    for (let i = 0; i < n; i += 1) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const v = L.bw * (1.1 + Math.random() * 1.6);
      parts.push({
        type: i % 3 === 0 ? 'spark' : 'crumb', x: x + (Math.random() - 0.5) * L.ks, y: y - L.ks * 0.2,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.5 + Math.random() * 0.35,
        size: L.ks * (i % 3 === 0 ? 0.32 : 0.1 + Math.random() * 0.08), color: pick(['#F2C77C', '#D79A4E', '#FFE7A8', '#B87436']),
      });
    }
    parts.push({ type: 'ring', x, y: L.rimY, t: 0, life: 0.45, size: L.bw * 0.5 });
  }

  function puff(x, y) {
    const n = calm ? 0 : 12;
    for (let i = 0; i < n; i += 1) {
      const a = -Math.PI * Math.random();
      const v = L.bw * (0.5 + Math.random() * 1.1);
      parts.push({ type: 'dust', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, t: 0, life: 0.6 + Math.random() * 0.4, size: L.ks * (0.08 + Math.random() * 0.1) });
    }
  }

  function caught(it) {
    it.gone = true;
    if (it.prank) {
      prankCaught(it);
      return;
    }
    const before = count;
    count = Math.min(GOAL, count + (it.what === 'star' ? 2 : 1));
    heap.push({ what: it.what, kIndex: it.kIndex, born: gt, rot: (Math.random() - 0.5) * 1.1, jx: (Math.random() - 0.5) * 0.025 });
    bowl.qv += calm ? 0 : it.what === 'star' ? 10 : 7;
    bowl.glow = 1;
    crumbs(X(itU(it)), L.rimY, it.what === 'star');
    missRun = 0;
    catchRun += 1;
    if (kind > 0 && catchRun >= 6) {
      kind -= 1;
      catchRun = 0;
    }
    paintCount(before);
    if (it.what === 'star') speak(`${LINES.star} Pagauta: ${count} iš ${GOAL}.`);
    else speak(`Pagauta: ${count} iš ${GOAL}.`);
    if (count >= GOAL) {
      finish();
      return;
    }
    if (it.what === 'star') say(LINES.star, 2200);
    else if (count === 1) say(LINES.first, 2000);
    else if (before < 6 && count >= 6) say(LINES.half, 2000);
    else if (count === GOAL - 2) say(LINES.two, 1500);
    else if (count === GOAL - 1) say(LINES.one, 1500);
    else if (Math.random() < 0.16 && !talk.on) say(pick(LINES.catch), 1200);
  }

  function prankCaught(it) {
    const out = { ...it, gone: false, stage: 'out', age: 0, p: 1, vp: -1.05, gp: 3.2, vu: (Math.random() < 0.5 ? -1 : 1) * 0.32, vr: (Math.random() < 0.5 ? -1 : 1) * 7 };
    items.push(out);
    bowl.qv += calm ? 0 : 5;
    elfDo('is-giggle', 1000);
    say(LINES.prank[it.what], 2400);
    const jumped = count > 0;
    if (jumped) jumpOut();
    speak(`Pagavai ${PRANK_NAME[it.what]}! ${jumped ? 'Vienas kūčiukas iššoko. ' : ''}Pagauta: ${count} iš ${GOAL}.`);
    catchRun = 0;
  }

  // one kūčiukas hops out of the bowl and rolls away across the cloth
  function jumpOut() {
    let e = heap.pop();
    if (e.what === 'star') {
      heap.push({ ...e, what: 'k', born: gt - 1 });
      e = { ...e, what: 'k' };
    }
    const pos = heapXY(heap.length);
    count = Math.max(0, count - 1);
    paintCount(undefined, count);
    const side = bowl.u > 0.5 ? -1 : 1;
    const p = (pos.y - L.spawnY) / (L.rimY - L.spawnY);
    items.push({
      what: 'k', prank: false, kIndex: e.kIndex, u: (pos.x - L.x0) / L.fw, p,
      vu: calm ? 0 : side * 0.3, vp: calm ? 0 : -0.75, gp: 2.6, rot: e.rot, vr: side * 9, sway: 0, swayW: 0, ph: 0,
      age: 0, stage: calm ? 'ghost' : 'fall', alpha: 1, bounces: 0, passed: true, jumped: true,
      floorP: 1 + (L.baseY - L.ks * 0.3 - L.rimY) / (L.rimY - L.spawnY),
    });
    if (calm) items[items.length - 1].u += side * (L.bw * 0.75) / L.fw;
  }

  function land(it) {
    if (it.prank) {
      if (!it.counted) {
        it.counted = true;
        if (state === 'play' && !talk.on && Math.random() < 0.5) say(pick(LINES.dodge), 1600);
      }
      if (it.what === 'snow') {
        puff(X(itU(it)), Y(it.floorP));
        it.gone = true;
        if (calm) {
          it.gone = false;
          it.stage = 'fade';
          it.p = it.floorP;
        }
        return;
      }
      it.u = itU(it);
      it.sway = 0;
      it.p = it.floorP;
      it.stage = calm ? 'fade' : 'lie';
      it.age = 0;
      it.lieRot = (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 0.4);
      return;
    }
    if (!it.counted && !it.jumped) {
      it.counted = true;
      if (state === 'play') {
        missed += 1;
        missRun += 1;
        catchRun = 0;
        if (missRun >= 3) {
          kind = Math.min(2, kind + 1);
          missRun = 0;
        }
        if (!talk.on && Math.random() < 0.3) say(pick(LINES.miss), 1600);
      }
    }
    if (calm) {
      it.stage = 'fade';
      it.p = it.floorP;
      it.age = 0;
      return;
    }
    if (it.bounces < 2 && it.vp > 0.12) {
      it.p = it.floorP;
      it.vp = -it.vp * (it.bounces ? 0.24 : 0.34);
      it.bounces += 1;
      if (it.bounces === 1 && !it.jumped) {
        const side = Math.sign(itU(it) - bowl.u) || 1;
        it.vu = side * (0.12 + Math.random() * 0.1);
      }
    } else {
      it.stage = 'roll';
      it.p = it.floorP;
      it.vp = 0;
      it.age = 0;
    }
  }

  function updateItem(it, dt) {
    it.age += dt;
    if (it.stage === 'fall') {
      const before = it.p;
      it.vp += it.gp * dt;
      it.p += it.vp * dt;
      if (!it.jumped && (!it.bounces || wind.v)) {
        // a tossed one keeps its own little drift; a gust bends every fall
        const want = wind.v + (it.bounces ? 0 : it.drift || 0);
        it.vu += (want - it.vu) * (1 - Math.exp(-(wind.v ? 2.6 : 1.8) * dt));
      }
      it.u = clamp(it.u + it.vu * dt, -0.2, 1.2);
      if (!it.bounces && !it.jumped) it.u = clamp(it.u, 0.02, 0.98);
      if (!calm) {
        if (it.what === 'k') it.rot += it.vr * 0.45 * dt;
        else if (it.what === 'star') it.rot = it.age * 0.9;
        else if (it.what === 'sock') it.rot = Math.sin(it.age * it.swayW + it.ph) * 0.55;
        else if (it.what === 'mitten') it.rot = Math.sin(it.age * it.swayW + it.ph) * 0.35 + it.age * 0.7;
        else if (it.what === 'snow') {
          it.rot = Math.sin(it.age * 9) * 0.12;
          if (Math.random() < dt * 14) parts.push({ type: 'dust', x: X(it.u) + (Math.random() - 0.5) * L.ks, y: Y(it.p) - L.ks * 0.4, vx: 0, vy: -L.bw * 0.2, t: 0, life: 0.5, size: L.ks * 0.07 });
        }
        if (it.bounces) it.rot += it.vu * 14 * dt;
      } else if (it.what === 'k') {
        it.rot = it.ph * 0.1;
      } else {
        it.rot = 0;
      }
      if (!it.passed && before < 1 && it.p >= 1) {
        it.passed = true;
        if (state === 'play' && Math.abs(itU(it) - bowl.u) * L.fw <= halfCatch()) {
          caught(it);
          return;
        }
      }
      if (it.p >= it.floorP && it.vp > 0) land(it);
    } else if (it.stage === 'roll') {
      it.vu *= Math.exp(-1.3 * dt);
      it.u += it.vu * dt;
      it.rot += ((it.vu * L.fw) / (L.ks * 0.45)) * dt;
      if (it.age > 0.9) it.alpha -= dt * 1.5;
    } else if (it.stage === 'out') {
      if (calm) {
        it.alpha -= dt * 2;
      } else {
        it.vp += it.gp * dt;
        it.p += it.vp * dt;
        it.u += it.vu * dt;
        it.rot += it.vr * dt;
        it.alpha -= dt * 1.1;
      }
    } else if (it.stage === 'lie') {
      it.rot += (it.lieRot - it.rot) * (1 - Math.exp(-10 * dt));
      if (it.age > 0.8) it.alpha -= dt * 1.6;
    } else if (it.stage === 'fade') {
      it.alpha -= dt * 1.4;
    } else if (it.stage === 'ghost') {
      it.alpha = it.age < 0.4 ? it.age / 0.4 : clamp(1 - (it.age - 1.1) / 0.6, 0, 1);
      if (it.age > 1.7) it.alpha = 0;
    }
    if (it.alpha <= 0 || it.u < -0.15 || it.u > 1.15) it.gone = true;
  }

  // -------------------------------------------------------------------------
  // The end of a round
  // -------------------------------------------------------------------------

  const store = ctx && ctx.saved && typeof ctx.saved === 'object' && ctx.saved.best && typeof ctx.saved.best === 'object'
    ? { ...ctx.saved.best }
    : {};

  function finish() {
    state = 'ending';
    director.phase = 'rest';
    wind.phase = 'none';
    wind.v = 0;
    dir.key = 0;
    dir.btn = 0;
    for (const it of items) {
      if (it.stage !== 'fall' || it.jumped) continue;
      it.gone = true;
      parts.push({ type: 'spark', x: X(itU(it)), y: Y(it.p), vx: 0, vy: -20, t: 0, life: 0.6, size: L.ks * 0.6 });
    }
    items = items.filter((it) => !it.gone);
    bowl.tu = null;
    bowl.v = 0;
    bowl.endFrom = bowl.u;
    bowl.endT = 0;
    elfS.tu = 0.5;
    box.classList.add('is-ending');
    if (ctx && typeof ctx.done === 'function') ctx.done();
    const prev = Number.isFinite(store[level]) ? store[level] : null;
    const record = prev === null || missed < prev;
    if (record) {
      store[level] = missed;
      if (ctx && typeof ctx.save === 'function') ctx.save({ best: { ...store } });
    }
    const best = store[level];
    const slipped = missed === 0
      ? 'Nė vienas kūčiukas nenuriedėjo pro šalį!'
      : `Pro šalį nuriedėjo ${missed} ${kuciukuWord(missed)} – pelytės irgi švęs Kūčias.`;
    const pill = record && prev !== null
      ? 'Naujas rekordas!'
      : best === 0 ? 'Rekordas: nė vieno pro šalį' : `Rekordas: ${best} pro šalį`;
    $('title').textContent = LINES.end;
    $('who').textContent = elf;
    $('line').textContent = LINES.endLine;
    const stats = $('stats');
    stats.textContent = '';
    const a = document.createElement('span');
    a.className = `${NS}__slipped`;
    a.textContent = slipped;
    const b = document.createElement('span');
    b.className = `${NS}__pill${record && prev !== null ? ' is-new' : ''}`;
    b.textContent = pill;
    stats.append(a, b);
    say(LINES.end, 2600);
    if (!calm) elfDo('is-cheer', 1700);
    speak(`Dvylika! ${elf} sako: lygiai tiek, kiek patiekalų ant Kūčių stalo. Tryliktą suvalgiau aš. ${slipped} ${/[!.]$/.test(pill) ? pill : `${pill}.`}`);
    later(showEnd, calm ? 800 : 1400);
  }

  function showEnd() {
    state = 'end';
    endEl.hidden = false;
    box.classList.add('is-ended');
    later(() => endEl.classList.add('is-on'), 30);
    later(() => $('again').focus({ preventScroll: true }), calm ? 60 : 450);
    kick();
  }

  // -------------------------------------------------------------------------
  // One step of the world
  // -------------------------------------------------------------------------

  const VMAX = level === 1 ? 0.85 : 1.0; // field widths a second, keys and buttons
  let windVis = 0;

  function step(dt) {
    gt += dt;
    blow();
    direct();

    // the bowl: eases to the finger, or speeds up while a key is held
    const [blo, bhi] = bowlRange();
    if (state === 'ending' || state === 'end') {
      if (bowl.endT >= 0 && bowl.endT < 1) {
        bowl.endT = Math.min(1, bowl.endT + dt / (calm ? 1.5 : 1.15));
        const nu = lerp(bowl.endFrom, 0.5, easeInOut(bowl.endT));
        bowl.v = (nu - bowl.u) / Math.max(dt, 0.001);
        bowl.u = nu;
      } else {
        bowl.v = 0;
      }
    } else {
      const d = dir.key || dir.btn;
      if (d) {
        bowl.tu = null;
        if (Math.sign(bowl.v) !== d) bowl.v *= 0.5;
        bowl.v = clamp(bowl.v + d * (VMAX / 0.24) * dt, -VMAX, VMAX);
        bowl.u += bowl.v * dt;
      } else if (bowl.tu !== null) {
        const nu = bowl.u + (clamp(bowl.tu, blo, bhi) - bowl.u) * (1 - Math.exp(-dt * 13));
        bowl.v = (nu - bowl.u) / Math.max(dt, 0.001);
        bowl.u = nu;
      } else {
        bowl.v *= Math.exp(-dt * 9);
        bowl.u += bowl.v * dt;
      }
      if (bowl.u < blo || bowl.u > bhi) {
        bowl.u = clamp(bowl.u, blo, bhi);
        bowl.v = 0;
      }
    }
    bowl.qv += (-260 * bowl.q - 15 * bowl.qv) * dt;
    bowl.q += bowl.qv * dt;
    bowl.tilt += ((calm ? 0 : clamp(bowl.v * 0.09, -0.08, 0.08)) - bowl.tilt) * (1 - Math.exp(-dt * 10));
    bowl.glow = Math.max(0, bowl.glow - dt * 1.8);

    // the elf slides along the shelf on a soft spring
    const [elo, ehi] = elfRange();
    elfS.tu = clamp(elfS.tu, elo, ehi);
    elfS.v += (44 * (elfS.tu - elfS.u) - 13 * elfS.v) * dt;
    elfS.u += elfS.v * dt;
    elfS.lean = calm ? 0 : clamp(elfS.v * 26, -9, 9);
    placeElf();
    placeBubble();

    for (const it of items) updateItem(it, dt);
    if (items.some((it) => it.gone)) items = items.filter((it) => !it.gone);

    // wind: streaks of snow before and during a gust (none in calm mode)
    const gusting = wind.phase !== 'none';
    windVis += ((gusting ? wind.dir : 0) - windVis) * (1 - Math.exp(-dt * 3));
    if (gusting && !calm && L) {
      const n = Math.random() < dt * 26 ? 1 : 0;
      for (let i = 0; i < n; i += 1) {
        streaks.push({
          x: wind.dir > 0 ? L.win.x + Math.random() * L.win.w * 0.3 : L.win.x + L.win.w * (0.7 + Math.random() * 0.3),
          y: lerp(L.shelfY + L.bt * 3, L.rimY, Math.random()),
          len: L.fw * (0.08 + Math.random() * 0.12),
          v: wind.dir * L.fw * (0.9 + Math.random() * 0.7),
          t: 0,
          life: 0.55 + Math.random() * 0.35,
          w: 1.2 + Math.random() * 1.6,
        });
      }
      if (Math.random() < dt * 18) {
        parts.push({ type: 'flake', x: wind.dir > 0 ? L.x0 + Math.random() * L.fw * 0.3 : L.x1 - Math.random() * L.fw * 0.3, y: lerp(L.shelfY + L.bt * 3, L.rimY, Math.random()), vx: wind.dir * L.fw * (0.35 + Math.random() * 0.3), vy: L.bw * 0.4, t: 0, life: 1.2, size: 1.2 + Math.random() * 1.6 });
      }
    }
    for (const s of streaks) {
      s.t += dt;
      s.x += s.v * dt;
    }
    if (streaks.length) streaks = streaks.filter((s) => s.t < s.life);

    for (const q of parts) {
      q.t += dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      if (q.type === 'crumb') q.vy += L.bw * 9 * dt;
      else if (q.type === 'dust') q.vy += L.bw * 2 * dt;
    }
    if (parts.length) parts = parts.filter((q) => q.t < q.life);

    // the heap gleams at the end
    if (state === 'end' && !calm && heap.length && Math.random() < dt * 5) {
      const e = heapXY(Math.floor(Math.random() * heap.length));
      parts.push({ type: 'twinkle', x: e.x + (Math.random() - 0.5) * L.ks, y: e.y - L.ks * 0.3, vx: 0, vy: -L.ks * 0.6, t: 0, life: 0.9, size: L.ks * (0.35 + Math.random() * 0.3) });
    }

    if (!calm) {
      for (const f of flakes) {
        f.y += f.s * dt * (1 + Math.abs(windVis) * 1.5);
        f.x += (Math.sin(gt * 0.7 + f.ph) * 0.012 + windVis * 0.22) * dt;
        if (f.y > 1.02) {
          f.y -= 1.04;
          f.x = Math.random();
        }
        f.x = ((f.x % 1) + 1) % 1;
      }
    }
  }

  // -------------------------------------------------------------------------
  // Drawing what moves
  // -------------------------------------------------------------------------

  function blit(spr, x, y, rot, scale, alpha) {
    g.globalAlpha = alpha;
    if (rot) {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.drawImage(spr.c, (-spr.w * scale) / 2, (-spr.h * scale) / 2, spr.w * scale, spr.h * scale);
      g.restore();
    } else {
      g.drawImage(spr.c, x - (spr.w * scale) / 2, y - (spr.h * scale) / 2, spr.w * scale, spr.h * scale);
    }
    g.globalAlpha = 1;
  }

  function blob(x, y, w, h, alpha) {
    g.globalAlpha = alpha;
    g.drawImage(S.blob.c, x - w / 2, y - h / 2, w, h);
    g.globalAlpha = 1;
  }

  function sparkle(x, y, s, alpha) {
    g.globalAlpha = alpha;
    g.fillStyle = '#FFF3C4';
    g.beginPath();
    g.moveTo(x, y - s);
    g.quadraticCurveTo(x, y, x + s, y);
    g.quadraticCurveTo(x, y, x, y + s);
    g.quadraticCurveTo(x, y, x - s, y);
    g.quadraticCurveTo(x, y, x, y - s);
    g.fill();
    g.globalAlpha = 1;
  }

  function drawWindowSnow() {
    const { x, y, w, h } = L.win;
    const fr = clamp(w * 0.03, 7, 15);
    const vh = clamp(h * 0.11, 14, 34);
    const gx = x + fr;
    const gy = y + vh * 1.15;
    const gw = w - fr * 2;
    const gh = y + h - fr - gy;
    if (gh < 10) return;
    g.save();
    g.beginPath();
    g.rect(gx, gy, gw, gh);
    g.clip();
    g.fillStyle = 'rgba(244, 248, 255, 0.85)';
    const big = L.W > 700 ? 1.15 : 0.9;
    for (const f of flakes) {
      g.beginPath();
      g.arc(gx + f.x * gw, gy + f.y * gh, f.r * big, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  function drawFlame() {
    const c = L.candle;
    const t = gt;
    const flick = calm ? 1 : 1 + Math.sin(t * 13) * 0.05 + Math.sin(t * 7.3 + 1) * 0.06;
    const sway = calm ? 0 : Math.sin(t * 3.1) * 0.07 + Math.sin(t * 8.7) * 0.035;
    const fh = c.w * 1.9 * flick;
    const fwid = c.w * 0.5;
    const bx = c.x + c.w * 0.04;
    const by = c.topY - c.w * 0.12;
    const halo = g.createRadialGradient(bx, by - fh * 0.45, 0, bx, by - fh * 0.45, c.w * 3.4);
    halo.addColorStop(0, 'rgba(255, 214, 130, 0.5)');
    halo.addColorStop(1, 'rgba(255, 190, 100, 0)');
    g.fillStyle = halo;
    g.fillRect(bx - c.w * 3.4, by - fh * 0.45 - c.w * 3.4, c.w * 6.8, c.w * 6.8);
    const tipX = bx + sway * fh;
    const shape = (s) => {
      g.beginPath();
      g.moveTo(bx, by);
      g.bezierCurveTo(bx - fwid * s, by - fh * 0.08 * s, bx - fwid * 0.8 * s, by - fh * 0.55 * s, tipX, by - fh * s);
      g.bezierCurveTo(bx + fwid * 0.8 * s, by - fh * 0.55 * s, bx + fwid * s, by - fh * 0.08 * s, bx, by);
      g.fill();
    };
    const outer = g.createLinearGradient(0, by, 0, by - fh);
    outer.addColorStop(0, 'rgba(255, 150, 60, 0.95)');
    outer.addColorStop(0.5, 'rgba(255, 196, 90, 0.95)');
    outer.addColorStop(1, 'rgba(255, 230, 160, 0.7)');
    g.fillStyle = outer;
    shape(1);
    g.fillStyle = '#FFF6D6';
    shape(0.58);
    g.fillStyle = 'rgba(110, 140, 230, 0.55)';
    g.beginPath();
    g.ellipse(bx, by - fh * 0.04, fwid * 0.42, fh * 0.07, 0, 0, TAU);
    g.fill();
  }

  function drawBowl() {
    const b = S.bowl;
    const bx = X(bowl.u);
    blob(bx + L.bw * 0.03, L.baseY + L.bw * 0.015, L.bw * 1.2, L.bw * 0.2, 0.75);
    g.save();
    g.translate(bx, L.baseY);
    g.scale(1 + bowl.q * 0.09, 1 - bowl.q * 0.11);
    g.rotate(bowl.tilt);
    g.translate(0, L.rimY - L.baseY);
    if (state === 'end' || state === 'ending') {
      const pulse = calm ? 0.7 : 0.6 + Math.sin(gt * 2.4) * 0.25;
      blit(S.heapGlow, 0, -L.bw * 0.08, 0, 1, pulse);
    }
    g.drawImage(b.back, -b.ox, -b.oy, b.w, b.h);
    heap.forEach((e, i) => {
      const [hx, hy] = HEAP[Math.min(i, HEAP.length - 1)];
      const t = clamp((gt - e.born) / 0.24, 0, 1);
      const x = (hx + e.jx) * L.bw;
      const y = hy * L.bw - (calm ? 0 : (1 - easeOut(t)) * L.bw * 0.3);
      blob(x, hy * L.bw + L.ks * 0.3, L.ks * 1.3, L.ks * 0.4, 0.4 * t);
      const spr = e.what === 'star' ? S.star : S.kuc[e.kIndex];
      blit(spr, x, y, e.rot, e.what === 'star' ? 0.8 : 0.92, calm ? t : 1);
    });
    g.drawImage(b.front, -b.ox, -b.oy, b.w, b.h);
    if (bowl.glow > 0 && calm) blit(S.glow, 0, -L.ks * 0.2, 0, 1.2, bowl.glow * 0.8);
    g.restore();
  }

  function drawItem(it) {
    const spr = it.what === 'k' ? S.kuc[it.kIndex] : S[it.what];
    const x = X(itU(it));
    const y = Y(it.p);
    if (it.what === 'star' && it.stage === 'fall') blit(S.glow, x, y, 0, 1, calm ? 0.7 : 0.6 + Math.sin(it.age * 8) * 0.25);
    blit(spr, x, y, it.rot, 1, clamp(it.alpha, 0, 1));
  }

  function render() {
    if (!L || !S) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, L.W, L.H);
    drawWindowSnow();
    drawFlame();
    // where each falling thing will come down: a shadow on the cloth
    for (const it of items) {
      if (it.stage !== 'fall' || it.jumped || it.bounces) continue;
      const near = clamp(it.p, 0, 1);
      const s = L.ks * (0.9 + near * 0.5);
      blob(X(itU(it)), L.baseY + L.ks * 0.1, s * 1.7, s * 0.42, (0.12 + near * 0.3) * it.alpha);
    }
    drawBowl();
    for (const it of items) drawItem(it);
    for (const q of parts) {
      const k = q.t / q.life;
      if (q.type === 'crumb') {
        g.globalAlpha = 1 - k;
        g.fillStyle = q.color;
        g.beginPath();
        g.arc(q.x, q.y, q.size, 0, TAU);
        g.fill();
        g.globalAlpha = 1;
      } else if (q.type === 'spark' || q.type === 'twinkle') {
        sparkle(q.x, q.y, q.size * Math.sin(Math.PI * Math.min(1, k * 1.2)), 1 - k * 0.6);
      } else if (q.type === 'ring') {
        g.globalAlpha = (1 - k) * 0.6;
        g.strokeStyle = '#FFE7A8';
        g.lineWidth = 2.5 * (1 - k) + 0.5;
        g.beginPath();
        g.ellipse(q.x, q.y, q.size * (0.7 + k * 0.6), q.size * 0.26 * (0.7 + k * 0.6), 0, 0, TAU);
        g.stroke();
        g.globalAlpha = 1;
      } else {
        g.globalAlpha = (1 - k) * 0.9;
        g.fillStyle = '#F4F8FF';
        g.beginPath();
        g.arc(q.x, q.y, q.size, 0, TAU);
        g.fill();
        g.globalAlpha = 1;
      }
    }
    for (const s of streaks) {
      const a = Math.sin((Math.PI * s.t) / s.life) * 0.5;
      const tail = s.x - Math.sign(s.v) * s.len;
      const grad = g.createLinearGradient(tail, 0, s.x, 0);
      grad.addColorStop(0, 'rgba(235, 242, 255, 0)');
      grad.addColorStop(1, `rgba(235, 242, 255, ${a})`);
      g.strokeStyle = grad;
      g.lineWidth = s.w;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(tail, s.y + s.len * 0.04);
      g.quadraticCurveTo((tail + s.x) / 2, s.y - s.len * 0.03, s.x, s.y);
      g.stroke();
    }
  }

  // -------------------------------------------------------------------------
  // The loop: runs while something moves; stops while the tab is hidden
  // -------------------------------------------------------------------------

  let raf = 0;
  let last = 0;

  function busy() {
    return !calm || state === 'play' || state === 'ending' || items.length > 0 || parts.length > 0
      || Math.abs(bowl.q) > 0.002 || Math.abs(bowl.qv) > 0.02 || bowl.glow > 0 || dir.key !== 0 || dir.btn !== 0
      || (bowl.tu !== null && Math.abs(bowl.tu - bowl.u) > 0.0008) || Math.abs(bowl.v) > 0.002
      || Math.abs(elfS.tu - elfS.u) > 0.001 || Math.abs(elfS.v) > 0.005;
  }

  function frame(now) {
    raf = 0;
    if (dead || paused || !L) {
      last = 0;
      return;
    }
    const dt = last ? Math.min(0.05, Math.max(0.001, (now - last) / 1000)) : 1 / 60;
    last = now;
    step(dt);
    render();
    if (busy()) raf = requestAnimationFrame(frame);
    else last = 0;
  }

  function kick() {
    if (!raf && !dead && !paused) raf = requestAnimationFrame(frame);
  }

  // -------------------------------------------------------------------------
  // Input: a finger or a mouse anywhere over the field, the arrow keys, the buttons
  // -------------------------------------------------------------------------

  let boxLeft = 0;

  function markMoved() {
    if (moved) return;
    moved = true;
    hintEl.classList.add('is-gone');
  }

  function aim(e) {
    if (!L || state === 'ending' || state === 'end') return;
    bowl.tu = (e.clientX - boxLeft - L.x0) / L.fw;
    markMoved();
    kick();
  }

  field.addEventListener('pointerdown', (e) => {
    boxLeft = box.getBoundingClientRect().left;
    try {
      field.setPointerCapture(e.pointerId);
    } catch (error) {
      // the pointer is already gone
    }
    aim(e);
  });
  field.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' || field.hasPointerCapture(e.pointerId)) aim(e);
  });
  field.addEventListener('pointerenter', () => {
    boxLeft = box.getBoundingClientRect().left;
  });

  for (const [btn, d] of [[btnL, -1], [btnR, 1]]) {
    const up = () => {
      if (dir.btn === d) dir.btn = 0;
      btn.classList.remove('is-held');
    };
    btn.addEventListener('pointerdown', (e) => {
      if (state === 'ending' || state === 'end') return;
      try {
        btn.setPointerCapture(e.pointerId);
      } catch (error) {
        // the pointer is already gone
      }
      bowl.tu = null;
      dir.btn = d;
      btn.classList.add('is-held');
      markMoved();
      kick();
    });
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
    // Enter or Space on a focused arrow: one step
    btn.addEventListener('click', (e) => {
      if (e.detail !== 0 || state === 'ending' || state === 'end') return;
      const [lo, hi] = bowlRange();
      bowl.tu = clamp(bowl.u + d * 0.14, lo, hi);
      markMoved();
      kick();
    });
  }

  const onKey = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const d = e.key === 'ArrowLeft' ? -1 : 1;
    if (e.type === 'keyup') {
      if (dir.key === d) dir.key = 0;
      return;
    }
    if (state === 'ending' || state === 'end' || !box.isConnected) return;
    const t = e.target;
    if (t && t.closest && t.closest('input, textarea, select, [contenteditable]')) return;
    e.preventDefault();
    dir.key = d;
    markMoved();
    kick();
  };
  const onBlur = () => {
    dir.key = 0;
    dir.btn = 0;
  };
  const onVis = () => {
    paused = document.hidden;
    if (paused) {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      onBlur();
    } else {
      kick();
    }
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVis);

  // -------------------------------------------------------------------------
  // A round
  // -------------------------------------------------------------------------

  function firstLayout() {
    say(level === 2 ? LINES.start2 : LINES.start1, Infinity);
  }

  function begin() {
    if (state !== 'intro') return;
    intro.classList.add('is-gone');
    later(() => {
      intro.hidden = true;
    }, calm ? 200 : 450);
    state = 'play';
    box.classList.add('is-playing');
    director.phase = 'rest';
    director.until = gt + 0.9;
    say(pick(LINES.go), 1800);
    field.focus({ preventScroll: true });
    kick();
  }

  function again() {
    for (const t of timers) clearTimeout(t);
    timers.clear();
    srTimer = 0;
    talk.timer = 0;
    state = 'play';
    count = 0;
    missed = 0;
    missRun = 0;
    catchRun = 0;
    kind = 0;
    drops = 0;
    starsDropped = 0;
    lastPrank = false;
    bag = [];
    items = [];
    heap = [];
    parts = [];
    streaks = [];
    bowl.endT = -1;
    bowl.tu = null;
    bowl.v = 0;
    bowl.q = 0;
    bowl.qv = 0;
    wind.phase = 'none';
    wind.v = 0;
    wind.next = 0;
    director.phase = 'rest';
    director.until = gt + 0.8;
    elfBody.classList.remove('is-tip', 'is-giggle', 'is-cheer');
    endEl.classList.remove('is-on');
    endEl.hidden = true;
    box.classList.remove('is-ended', 'is-ending');
    talk.on = false;
    bubbleEl.classList.remove('is-on');
    paintCount();
    say(level === 2 ? LINES.start2 : pick(LINES.go), 2600);
    field.focus({ preventScroll: true });
    kick();
  }

  startBtn.addEventListener('click', begin);
  $('again').addEventListener('click', again);
  $('close').addEventListener('click', () => {
    if (ctx && typeof ctx.close === 'function') ctx.close();
  });

  paintCount();
  // the first line may be measured before the serif font arrives
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!dead && talk.on) {
        fitBubble();
        placeBubble(true);
      }
    });
  }

  return {
    destroy() {
      dead = true;
      for (const t of timers) clearTimeout(t);
      timers.clear();
      cancelAnimationFrame(raf);
      cancelAnimationFrame(frameReq);
      ro.disconnect();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVis);
      for (const a of box.getAnimations({ subtree: true })) a.cancel();
      box.remove();
    },
  };
}
