// Painterly canvas toolkit: procedural scenes + oil/pastel "paintify" filter.
export function rng(seed = 1) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

const lg = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
const rg = (c, x, y, r0, r1, st) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); st.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
function rect(c, x, y, w, h, f) { c.fillStyle = f; c.fillRect(x, y, w, h); }
export function glow(c, x, y, r, col, a = 1, op = 'lighter') {
  c.save(); c.globalCompositeOperation = op; c.globalAlpha = a;
  c.fillStyle = rg(c, x, y, 0, r, [[0, col], [1, 'rgba(0,0,0,0)']]); c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();
}

// Grain + chalky pastel streaks, applied only where paint exists.
function grain(c, w, h, r, amt) {
  c.save(); c.globalCompositeOperation = 'source-atop';
  const n = (w * h / 28) | 0;
  for (let i = 0; i < n; i++) {
    c.fillStyle = r() < 0.5 ? `rgba(255,246,228,${amt * r()})` : `rgba(25,16,10,${amt * r()})`;
    c.fillRect(r() * w, r() * h, 1 + r() * 2, 1);
  }
  c.lineCap = 'round';
  const m = (w * h / 900) | 0;
  for (let i = 0; i < m; i++) {
    const x = r() * w, y = r() * h, a = -0.6 + r() * 0.4, L = 6 + r() * 22;
    c.strokeStyle = `rgba(255,250,238,${amt * 0.55 * r()})`; c.lineWidth = 0.6 + r() * 1.6;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); c.stroke();
  }
  c.restore();
}

export function paintify(src, o = {}) {
  const { seed = 3, big = [6, 16], small = [2, 6], bigDen = 240, smallDen = 50, jitter = 18, grainAmt = 0.1, bg = null, cut = 30 } = o;
  const w = src.width, h = src.height, out = canvas(w, h), c = out.getContext('2d');
  if (bg) rect(c, 0, 0, w, h, bg);
  c.drawImage(src, 0, 0);
  const sd = src.getContext('2d').getImageData(0, 0, w, h).data;
  const r = rng(seed);
  const pass = (n, [a, b]) => {
    for (let i = 0; i < n; i++) {
      const x = (r() * w) | 0, y = (r() * h) | 0, k = (y * w + x) * 4;
      if (sd[k + 3] < cut) continue;
      const j = jitter;
      c.fillStyle = `rgba(${(sd[k] + (r() - 0.5) * j) | 0},${(sd[k + 1] + (r() - 0.5) * j) | 0},${(sd[k + 2] + (r() - 0.5) * j) | 0},${((0.45 + r() * 0.45) * sd[k + 3]) / 255})`;
      const L = a + r() * (b - a), an = r() * Math.PI, cs = Math.cos(an), sn = Math.sin(an);
      c.setTransform(cs, sn, -sn, cs, x, y);
      c.beginPath(); c.ellipse(0, 0, L, L * (0.24 + r() * 0.2), 0, 0, 6.283); c.fill();
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
  };
  pass((w * h / bigDen) | 0, big); pass((w * h / smallDen) | 0, small);
  if (grainAmt) grain(c, w, h, r, grainAmt);
  return out;
}

/* ---------- scene parts ---------- */
function floorBoards(c, w, h, y0, vx, top, bot, r) {
  rect(c, 0, y0, w, h - y0, lg(c, 0, y0, 0, h, [[0, top], [1, bot]]));
  c.strokeStyle = 'rgba(20,10,4,.45)'; c.lineWidth = 2;
  for (let i = -24; i <= 24; i++) { c.beginPath(); c.moveTo(vx + i * 46, y0); c.lineTo(vx + i * 190, h); c.stroke(); }
  c.strokeStyle = 'rgba(20,10,4,.25)';
  for (let k = 0; k < 9; k++) {
    const yy = y0 + Math.pow(k / 9, 1.6) * (h - y0) + 6;
    for (let i = 0; i < 14; i++) { const x = r() * w; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + 30 + r() * 40, yy); c.stroke(); }
  }
  c.strokeStyle = 'rgba(255,220,170,.08)'; c.lineWidth = 6;
  for (let i = 0; i < 40; i++) { const x = r() * w, y = y0 + r() * (h - y0); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 60, y + 4); c.stroke(); }
}
function village(c, x, y, w, h, r, dusk = true) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  rect(c, x, y, w, h, lg(c, 0, y, 0, y + h, dusk ? [[0, '#17213d'], [0.55, '#33476e'], [0.75, '#8a6a63'], [1, '#c9a27a']] : [[0, '#a9c4d4'], [1, '#f3dfb0']]));
  for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,250,220,${0.3 + r() * 0.6})`; c.fillRect(x + r() * w, y + r() * h * 0.4, 2, 2); }
  const base = y + h * 0.66;
  c.fillStyle = '#3c4b6a'; c.beginPath(); c.moveTo(x, base);
  for (let i = 0; i <= 10; i++) c.lineTo(x + (w * i) / 10, base - 30 - r() * 40); c.lineTo(x + w, base); c.fill();
  let bx = x - 10;
  while (bx < x + w) {
    const bw = 38 + r() * 60, bh = 50 + r() * 90, by = base - bh;
    rect(c, bx, by, bw, bh + 4, ['#1f2944', '#26304e', '#2b3757'][(r() * 3) | 0]);
    c.fillStyle = '#d8e2ee'; c.beginPath(); c.moveTo(bx - 6, by + 2); c.lineTo(bx + bw / 2, by - 26 - r() * 18); c.lineTo(bx + bw + 6, by + 2); c.fill();
    if (r() < 0.25) { rect(c, bx + bw / 2 - 3, by - 70, 6, 50, '#1f2944'); c.fillStyle = '#d8e2ee'; c.beginPath(); c.moveTo(bx + bw / 2 - 6, by - 66); c.lineTo(bx + bw / 2, by - 110); c.lineTo(bx + bw / 2 + 6, by - 66); c.fill(); }
    for (let k = 0; k < 4; k++) if (r() < 0.65) {
      const wx = bx + 6 + r() * (bw - 16), wy = by + 10 + r() * (bh - 26);
      rect(c, wx, wy, 7, 9, '#ffd27a'); glow(c, wx + 3, wy + 4, 18, 'rgba(255,190,90,.7)');
    }
    bx += bw + 2;
  }
  rect(c, x, base, w, h, lg(c, 0, base, 0, y + h, [[0, '#cfd9e6'], [1, '#8ea2c0']]));
  for (let i = 0; i < 7; i++) {
    const tx = x + r() * w, ty = base + 10 + r() * (h * 0.2), th = 40 + r() * 50;
    c.fillStyle = '#20342c'; c.beginPath(); c.moveTo(tx - th * 0.35, ty); c.lineTo(tx, ty - th); c.lineTo(tx + th * 0.35, ty); c.fill();
    c.fillStyle = 'rgba(235,242,250,.85)'; c.beginPath(); c.moveTo(tx - th * 0.2, ty - th * 0.45); c.lineTo(tx, ty - th); c.lineTo(tx + th * 0.2, ty - th * 0.45); c.fill();
  }
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.5})`; c.beginPath(); c.arc(x + r() * w, y + r() * h, 0.8 + r() * 2, 0, 6.283); c.fill(); }
  c.restore();
}
function windowFrame(c, x, y, w, h, cols = 3, rows = 3, col = '#d9cdb2') {
  c.strokeStyle = col; c.lineWidth = 22; c.strokeRect(x, y, w, h);
  c.lineWidth = 9;
  for (let i = 1; i < cols; i++) { c.beginPath(); c.moveTo(x + (w * i) / cols, y); c.lineTo(x + (w * i) / cols, y + h); c.stroke(); }
  for (let i = 1; i < rows; i++) { c.beginPath(); c.moveTo(x, y + (h * i) / rows); c.lineTo(x + w, y + (h * i) / rows); c.stroke(); }
  rect(c, x - 30, y + h + 8, w + 60, 22, col); rect(c, x - 30, y + h + 30, w + 60, 8, 'rgba(0,0,0,.3)');
}
function curtain(c, x, y, w, h, base, r) {
  for (let i = 0; i < 6; i++) {
    const fx = x + (w * i) / 6;
    rect(c, fx, y, w / 6 + 2, h, lg(c, fx, 0, fx + w / 6, 0, [[0, base], [0.5, 'rgba(255,140,140,.25)'], [1, base]]));
  }
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, y, w, 14);
}
function sconce(c, x, y) {
  glow(c, x, y - 10, 300, 'rgba(255,184,100,.55)');
  c.fillStyle = '#9b7a35'; c.beginPath(); c.ellipse(x, y + 40, 16, 34, 0, 0, 6.283); c.fill();
  c.strokeStyle = '#b8913f'; c.lineWidth = 6; c.beginPath(); c.moveTo(x, y + 40); c.quadraticCurveTo(x + 40, y + 40, x + 30, y + 4); c.stroke();
  rect(c, x + 22, y - 18, 16, 24, '#f3e6c7'); glow(c, x + 30, y - 26, 60, 'rgba(255,220,150,.95)');
  c.fillStyle = '#fff1c2'; c.beginPath(); c.ellipse(x + 30, y - 28, 5, 11, 0, 0, 6.283); c.fill();
}
function frame(c, x, y, w, h, inner) {
  rect(c, x - 14, y - 14, w + 28, h + 28, lg(c, x, y, x + w, y + h, [[0, '#c59b47'], [0.5, '#8a6a2a'], [1, '#d4b064']]));
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); inner(); c.restore();
}
function vignette(c, w, h, a = 0.55) {
  c.fillStyle = rg(c, w / 2, h * 0.55, Math.min(w, h) * 0.35, Math.max(w, h) * 0.8, [[0, 'rgba(0,0,0,0)'], [1, `rgba(12,8,6,${a})`]]);
  c.fillRect(0, 0, w, h);
}
function snowyPine(c, x, base, th, r, dark = '#25402f') {
  for (let k = 0; k < 4; k++) {
    const yy = base - (th * k) / 4.2, ww = th * 0.42 * (1 - k / 5);
    c.fillStyle = dark; c.beginPath(); c.moveTo(x - ww, yy); c.lineTo(x, yy - th * 0.42); c.lineTo(x + ww, yy); c.fill();
    c.fillStyle = 'rgba(244,246,250,.9)'; c.beginPath(); c.moveTo(x - ww * 0.9, yy - 2); c.quadraticCurveTo(x - ww * 0.3, yy - th * 0.12, x, yy - th * 0.42); c.lineTo(x + ww * 0.2, yy - th * 0.3); c.quadraticCurveTo(x - ww * 0.2, yy - th * 0.1, x - ww * 0.9, yy - 2); c.fill();
  }
}
function bauble2d(c, x, y, rad, col) {
  c.fillStyle = rg(c, x - rad * 0.35, y - rad * 0.35, rad * 0.1, rad, [[0, '#fff3d6'], [0.25, col], [1, 'rgba(0,0,0,.6)']]);
  c.beginPath(); c.arc(x, y, rad, 0, 6.283); c.fill(); rect(c, x - rad * 0.25, y - rad - 5, rad * 0.5, 6, '#c59b47');
}

/* ---------- studio backdrops (1600x1000) ---------- */
export function sceneParlor(seed = 11) {
  const w = 1600, h = 1000, cv = canvas(w, h), c = cv.getContext('2d'), r = rng(seed);
  rect(c, 0, 0, w, h, lg(c, 0, 0, 0, h, [[0, '#24323f'], [0.45, '#3c5262'], [0.8, '#2e3f4c']]));
  rect(c, 0, 150, w, 10, '#55707f');
  rect(c, 0, 600, w, 150, '#25333f');
  for (let i = 0; i < 8; i++) { c.strokeStyle = 'rgba(160,190,205,.22)'; c.lineWidth = 4; c.strokeRect(30 + i * 200, 624, 160, 100); }
  rect(c, 0, 742, w, 30, '#1b252d');
  floorBoards(c, w, h, 770, 800, '#6a4528', '#2e1a0e', r);
  glow(c, 800, 900, 520, 'rgba(255,170,90,.22)');
  village(c, 150, 190, 400, 420, r);
  windowFrame(c, 150, 190, 400, 420);
  glow(c, 350, 420, 300, 'rgba(120,150,210,.18)');
  curtain(c, 70, 160, 90, 560, '#6e1a25', r); curtain(c, 540, 160, 90, 560, '#6e1a25', r);
  rect(c, 50, 152, 600, 14, '#b8913f');
  frame(c, 1140, 330, 280, 190, () => {
    rect(c, 1140, 330, 280, 190, lg(c, 0, 330, 0, 520, [[0, '#3a4c6a'], [0.6, '#c9a27a'], [1, '#e8e4dc']]));
    snowyPine(c, 1200, 500, 120, r); snowyPine(c, 1360, 505, 90, r);
  });
  sconce(c, 1270, 250);
  rect(c, 1220, 600, 160, 12, '#4a2e1a'); rect(c, 1232, 612, 14, 150, '#3a2414'); rect(c, 1354, 612, 14, 150, '#3a2414');
  bauble2d(c, 1270, 585, 14, '#8e2430'); bauble2d(c, 1320, 588, 11, '#c59b47');
  vignette(c, w, h, 0.5);
  return cv;
}
export function sceneAtelier(seed = 21) {
  const w = 1600, h = 1000, cv = canvas(w, h), c = cv.getContext('2d'), r = rng(seed);
  for (let i = 0; i < 40; i++) rect(c, i * 40, 0, 41, 780, lg(c, i * 40, 0, i * 40 + 40, 0, [[0, '#5a3820'], [0.5, i % 2 ? '#6f4728' : '#654024'], [1, '#4b2e19']]));
  glow(c, 800, 380, 520, 'rgba(255,190,110,.28)');
  const cols = ['#8e2430', '#c59b47', '#2f5a44', '#a9c4d4', '#d9cdb2'];
  [[30, 560], [1050, 1570]].forEach(([x0, x1]) => {
    [210, 390, 570].forEach((sy) => {
      for (let x = x0 + 20; x < x1 - 30;) {
        const t = r();
        if (t < 0.45) { const rad = 14 + r() * 16; bauble2d(c, x + rad, sy - rad - 2, rad, cols[(r() * 5) | 0]); x += rad * 2 + 10; }
        else if (t < 0.7) {
          rect(c, x, sy - 54, 34, 46, '#8a6a2a'); rect(c, x + 5, sy - 48, 24, 34, '#ffd58a');
          glow(c, x + 17, sy - 32, 70, 'rgba(255,180,80,.75)'); c.fillStyle = '#8a6a2a'; c.beginPath(); c.moveTo(x - 2, sy - 54); c.lineTo(x + 17, sy - 72); c.lineTo(x + 36, sy - 54); c.fill(); x += 48;
        } else if (t < 0.88) {
          const cl = cols[(r() * 3) | 0]; rect(c, x, sy - 36, 30, 28, cl); rect(c, x - 3, sy - 38, 36, 5, '#3a2414'); rect(c, x - 3, sy - 11, 36, 5, '#3a2414'); x += 42;
        } else { rect(c, x, sy - 60, 26, 52, 'rgba(210,225,230,.5)'); rect(c, x + 4, sy - 40, 18, 30, cols[(r() * 5) | 0]); x += 36; }
      }
      rect(c, x0, sy - 8, x1 - x0, 16, '#8a5c35'); rect(c, x0, sy - 8, x1 - x0, 4, '#b07a48'); rect(c, x0, sy + 8, x1 - x0, 10, 'rgba(0,0,0,.35)');
    });
  });
  c.strokeStyle = '#2c4a34'; c.lineWidth = 26; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 60); for (let i = 0; i < 4; i++) c.quadraticCurveTo(200 + i * 400, 150, 400 + i * 400, 60); c.stroke();
  for (let i = 0; i < 4; i++) { c.fillStyle = '#8e2430'; c.beginPath(); c.arc(400 + i * 400, 66, 16, 0, 6.283); c.fill(); }
  for (let i = 0; i < 60; i++) { const x = r() * w; glow(c, x, 60 + Math.sin((x / 400) * Math.PI) * 60 * 0 + 30 + r() * 40, 16, 'rgba(255,210,130,.8)'); }
  rect(c, 0, 760, w, 22, '#2e1a0e');
  floorBoards(c, w, h, 782, 800, '#7a5030', '#341d10', r);
  glow(c, 800, 900, 500, 'rgba(255,170,90,.2)');
  vignette(c, w, h, 0.55);
  return cv;
}
export function sceneConservatory(seed = 31) {
  const w = 1600, h = 1000, cv = canvas(w, h), c = cv.getContext('2d'), r = rng(seed);
  rect(c, 0, 0, w, 740, lg(c, 0, 0, 0, 740, [[0, '#9fb8c8'], [0.45, '#e8d8b4'], [0.8, '#f6e2b4'], [1, '#f2ead8']]));
  glow(c, 1250, 260, 420, 'rgba(255,214,140,.75)');
  for (let layer = 0; layer < 3; layer++) {
    const base = 520 + layer * 70, n = 14 - layer * 3;
    for (let i = 0; i < n; i++) snowyPine(c, r() * w, base + r() * 30, 160 + layer * 90 + r() * 80, r, ['#5d7a72', '#3d5a4a', '#24402f'][layer]);
  }
  rect(c, 0, 690, w, 60, lg(c, 0, 690, 0, 750, [[0, '#f3efe6'], [1, '#d7dde4']]));
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(255,220,150,.07)'; c.beginPath(); c.moveTo(1250, 0); c.lineTo(200 + i * 180, 1000); c.lineTo(290 + i * 180, 1000); c.fill(); }
  c.restore();
  c.strokeStyle = '#efe6d2'; c.lineWidth = 16;
  for (let x = 0; x <= w; x += 200) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 740); c.stroke(); }
  c.lineWidth = 10; [240, 480].forEach((y) => { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); });
  c.lineWidth = 8; for (let x = 0; x < w; x += 200) { c.beginPath(); c.arc(x + 100, 240, 100, Math.PI, 0); c.stroke(); }
  rect(c, 0, 720, w, 40, '#d8ccb0');
  const y0 = 760; rect(c, 0, y0, w, h - y0, '#cdb894');
  for (let k = 0; k < 7; k++) {
    const ya = y0 + Math.pow(k / 7, 1.5) * (h - y0), yb = y0 + Math.pow((k + 1) / 7, 1.5) * (h - y0);
    for (let i = -12; i < 12; i++) {
      const xa = 800 + i * (60 + k * 30), xb = 800 + (i + 1) * (60 + k * 30);
      c.fillStyle = (i + k) % 2 ? '#d9c59e' : '#b89c72'; c.beginPath(); c.moveTo(xa, ya); c.lineTo(xb, ya); c.lineTo(800 + (i + 1) * (60 + (k + 1) * 30), yb); c.lineTo(800 + i * (60 + (k + 1) * 30), yb); c.fill();
    }
  }
  glow(c, 700, 880, 520, 'rgba(255,214,150,.35)');
  vignette(c, w, h, 0.35);
  return cv;
}

/* ---------- sample rooms for step 2 (1600x1100) ---------- */
export function roomSnowyWindow(seed = 41) {
  const w = 1600, h = 1100, cv = canvas(w, h), c = cv.getContext('2d'), r = rng(seed);
  rect(c, 0, 0, w, h, '#33465a');
  c.fillStyle = lg(c, 0, 0, 260, 0, [[0, '#1e2a36'], [1, '#2b3b4a']]); c.beginPath(); c.moveTo(0, 0); c.lineTo(260, 90); c.lineTo(260, 760); c.lineTo(0, 920); c.fill();
  rect(c, 260, 90, w - 260, 670, lg(c, 0, 90, 0, 760, [[0, '#2f4252'], [1, '#3f5667']]));
  rect(c, 260, 640, w - 260, 120, '#26343f'); rect(c, 260, 740, w - 260, 20, '#1a242c');
  c.fillStyle = '#5c3b22'; c.beginPath(); c.moveTo(0, 920); c.lineTo(260, 760); c.lineTo(w, 760); c.lineTo(w, h); c.lineTo(0, h); c.fill();
  c.save(); c.beginPath(); c.moveTo(0, 920); c.lineTo(260, 760); c.lineTo(w, 760); c.lineTo(w, h); c.lineTo(0, h); c.clip();
  floorBoards(c, w, h, 760, 700, '#6a4528', '#2a170b', r); c.restore();
  c.fillStyle = 'rgba(120,30,40,.55)'; c.beginPath(); c.ellipse(820, 960, 560, 110, 0, 0, 6.283); c.fill();
  c.strokeStyle = 'rgba(210,180,120,.5)'; c.lineWidth = 6; c.beginPath(); c.ellipse(820, 960, 520, 96, 0, 0, 6.283); c.stroke();
  village(c, 900, 170, 480, 440, r); windowFrame(c, 900, 170, 480, 440, 2, 3);
  glow(c, 1140, 420, 420, 'rgba(110,140,210,.22)');
  curtain(c, 820, 140, 90, 560, '#2f4a3c', r); curtain(c, 1370, 140, 90, 560, '#2f4a3c', r);
  rect(c, 1480, 560, 110, 12, '#4a2e1a'); rect(c, 1520, 572, 12, 190, '#3a2414');
  rect(c, 1505, 470, 40, 90, '#d9cdb2'); c.fillStyle = '#c59b47'; c.beginPath(); c.moveTo(1490, 470); c.lineTo(1560, 470); c.lineTo(1540, 420); c.lineTo(1510, 420); c.fill();
  glow(c, 1525, 460, 260, 'rgba(255,180,100,.5)');
  vignette(c, w, h, 0.45);
  return cv;
}
export function roomFireside(seed = 51) {
  const w = 1600, h = 1100, cv = canvas(w, h), c = cv.getContext('2d'), r = rng(seed);
  for (let i = 0; i < 16; i++) rect(c, i * 100, 0, 101, 780, lg(c, i * 100, 0, i * 100 + 100, 0, [[0, '#4a2c18'], [0.5, '#5e3a20'], [1, '#43281a']]));
  for (let i = 0; i < 16; i++) { c.strokeStyle = 'rgba(200,150,90,.18)'; c.lineWidth = 4; c.strokeRect(i * 100 + 14, 430, 72, 290); c.strokeRect(i * 100 + 14, 80, 72, 300); }
  rect(c, 0, 770, w, 24, '#2a170b');
  floorBoards(c, w, h, 794, 600, '#7a5030', '#2a170b', r);
  c.fillStyle = 'rgba(40,70,52,.7)'; c.beginPath(); c.ellipse(700, 980, 520, 100, 0, 0, 6.283); c.fill();
  c.strokeStyle = 'rgba(197,155,71,.55)'; c.lineWidth = 8; c.beginPath(); c.ellipse(700, 980, 480, 86, 0, 0, 6.283); c.stroke();
  rect(c, 1060, 380, 460, 410, '#d9cdb2'); rect(c, 1030, 360, 520, 34, '#efe6d2'); rect(c, 1140, 470, 300, 320, '#1a0f08');
  c.fillStyle = '#2a1a10'; c.fillRect(1180, 740, 220, 30);
  for (let i = 0; i < 9; i++) { const fx = 1200 + r() * 180; c.fillStyle = ['#ffcf6a', '#ff9a3c', '#e8552c'][i % 3]; c.beginPath(); c.moveTo(fx - 30, 745); c.quadraticCurveTo(fx - 10, 640 - r() * 60, fx, 600 - r() * 60); c.quadraticCurveTo(fx + 12, 660, fx + 30, 745); c.fill(); }
  glow(c, 1290, 660, 520, 'rgba(255,150,60,.6)');
  bauble2d(c, 1120, 340, 14, '#8e2430'); bauble2d(c, 1460, 340, 14, '#c59b47');
  rect(c, 1260, 290, 60, 70, '#c59b47'); glow(c, 1290, 320, 120, 'rgba(255,200,120,.5)');
  frame(c, 1180, 120, 220, 140, () => { rect(c, 1180, 120, 220, 140, lg(c, 0, 120, 0, 260, [[0, '#2b3b5c'], [1, '#c9a27a']])); snowyPine(c, 1290, 250, 110, r); });
  c.strokeStyle = '#2c4a34'; c.lineWidth = 22; c.beginPath(); c.moveTo(1040, 372); c.quadraticCurveTo(1290, 440, 1540, 372); c.stroke();
  vignette(c, w, h, 0.5);
  return cv;
}

/* small helper textures */
export function glowTexture(inner = 'rgba(255,255,255,1)', size = 128) {
  const cv = canvas(size, size), c = cv.getContext('2d');
  c.fillStyle = rg(c, size / 2, size / 2, 0, size / 2, [[0, inner], [0.25, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]);
  c.fillRect(0, 0, size, size); return cv;
}
export function flameTexture() {
  const cv = canvas(64, 128), c = cv.getContext('2d');
  c.fillStyle = rg(c, 32, 84, 2, 44, [[0, 'rgba(255,255,240,1)'], [0.35, 'rgba(255,200,90,.9)'], [1, 'rgba(255,120,20,0)']]);
  c.beginPath(); c.moveTo(32, 8); c.quadraticCurveTo(60, 80, 32, 124); c.quadraticCurveTo(4, 80, 32, 8); c.fill(); return cv;
}
export function needleTexture(seed = 5) {
  const cv = canvas(256, 128), c = cv.getContext('2d'), r = rng(seed); c.lineCap = 'round';
  c.strokeStyle = '#6b5a48'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 64); c.lineTo(246, 64); c.stroke();
  for (let i = 0; i < 70; i++) {
    const x = 6 + (i / 70) * 238, f = 1 - (x / 256) * 0.45;
    for (const s of [-1, 1]) {
      const L = (34 + r() * 22) * f, a = s * (0.75 + r() * 0.5), l = 150 + r() * 105;
      c.strokeStyle = `rgb(${l | 0},${(l * 1.02) | 0},${(l * 0.92) | 0})`; c.lineWidth = 2 + r() * 1.6;
      c.beginPath(); c.moveTo(x, 64); c.lineTo(x + Math.cos(a) * L * 0.55 + 10, 64 + Math.sin(a) * L); c.stroke();
    }
  }
  for (let i = 0; i < 40; i++) { const l = 190 + r() * 60; c.strokeStyle = `rgb(${l},${l},${l * 0.9})`; c.lineWidth = 2; const x = 230 + r() * 20; c.beginPath(); c.moveTo(x - 10, 64); c.lineTo(x + 6, 64 + (r() - 0.5) * 30); c.stroke(); }
  return cv;
}
