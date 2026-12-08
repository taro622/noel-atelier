// Procedural botanical tree, stands, lights, garlands, toppers and gifts.
import * as THREE from 'three';
import { rng, canvas, needleTexture } from './paint.js';
import { buildOrnament, glowMap, flameMap, plaidTex, GLOW } from './ornaments.js';

const Y0 = 0.5; // foliage base height
export const SPECIES = {
  noble: { name: 'Classic Noble Fir', note: 'Layered, full horizontal boughs', H: 2.3, R: 0.95, tiers: 13, bpt: 9, pitch: -0.08, sag: 0.1, shape: (v) => Math.pow(1 - v, 0.95), card: 0.3, dens: 1, fill: 1600 },
  alpine: { name: 'Slender Alpine Pine', note: 'Narrow, ascending branches', H: 2.55, R: 0.6, tiers: 16, bpt: 7, pitch: 0.45, sag: 0.0, shape: (v) => Math.pow(1 - v, 1.08), card: 0.24, dens: 1.05, fill: 1100 },
  spruce: { name: 'Fluffy Blue Spruce', note: 'Extra-dense, rounded and bushy', H: 2.25, R: 1.02, tiers: 15, bpt: 10, pitch: -0.02, sag: 0.06, shape: (v) => Math.pow(1 - v, 0.78) * (0.9 + 0.1 * Math.sin(Math.PI * v)), card: 0.32, dens: 1.5, fill: 2600 },
  nordic: { name: 'Nordic Twig Tree', note: 'Delicate, sparse winter branches', H: 2.35, R: 0.82, tiers: 10, bpt: 6, pitch: 0.18, sag: 0.03, shape: (v) => 1 - v, card: 0.16, dens: 0.4, fill: 160, twig: true },
};
export const FOLIAGE = {
  evergreen: { name: 'Faded Evergreen', cols: ['#3f5c3c', '#516d45', '#2d4531', '#5f7650'], sw: '#46613f' },
  snow: { name: 'Snow-Flocked White', cols: ['#34503a', '#3f5d42', '#2a4232'], snow: true, sw: '#e9eef0' },
  icy: { name: 'Frosted Icy Blue', cols: ['#6f909b', '#88aab4', '#5b7c88', '#a7c3cc'], frost: true, sw: '#8fb0b9' },
  champagne: { name: 'Vintage Champagne', cols: ['#c8b080', '#a98f5e', '#dfcd9f', '#b89c68'], metal: 0.45, sw: '#cdb685' },
};
export const profileOf = (sp) => { const s = SPECIES[sp]; return { H: s.H, R: s.R, y0: Y0, yTop: Y0 + s.H, out: s.twig ? 0.15 : 1, r: (v) => s.R * s.shape(Math.min(1, Math.max(0, v))) + 0.015 }; };

let _needle;
const needleTex = () => { if (!_needle) { _needle = new THREE.CanvasTexture(needleTexture()); _needle.colorSpace = THREE.SRGBColorSpace; _needle.anisotropy = 8; } return _needle; };

export function buildFoliage(spId, folId) {
  const sp = SPECIES[spId], fo = FOLIAGE[folId], P = profileOf(spId), r = rng(spId.length * 31 + 7);
  const g = new THREE.Group(), cards = [], branches = [], snow = [];
  const up = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
  const addCard = (pos, dir, size, outer, v) => cards.push({ pos: pos.clone(), dir: dir.clone().normalize(), size, outer, v, roll: (r() - 0.5) * (sp.twig ? 2 : 1.2) });
  const bp = (start, dir, L, sag, t) => start.clone().addScaledVector(dir, L * t).add(tmp.set(0, -sag * L * t * t, 0));
  for (let i = 0; i < sp.tiers; i++) {
    const v = ((i + r() * 0.4) / sp.tiers) * 0.93;
    for (let b = 0; b < sp.bpt; b++) {
      const th = (b / sp.bpt) * Math.PI * 2 + i * 0.73 + r() * 0.35, pit = sp.pitch * (0.6 + 0.6 * v) + (r() - 0.5) * 0.15;
      const dir = new THREE.Vector3(Math.sin(th) * Math.cos(pit), Math.sin(pit), Math.cos(th) * Math.cos(pit));
      const L = P.r(v) * (0.88 + r() * 0.22), start = new THREE.Vector3(0, Y0 + v * sp.H, 0);
      const end = bp(start, dir, L, sp.sag, 1); branches.push([start, end, 0.004 + 0.014 * (1 - v)]);
      if (sp.twig) for (let k = 0; k < 3; k++) { const t = 0.35 + k * 0.2, s0 = bp(start, dir, L, sp.sag, t), d2 = dir.clone().applyAxisAngle(up, (k % 2 ? 1 : -1) * (0.5 + r() * 0.4)); d2.y += 0.25; branches.push([s0, s0.clone().addScaledVector(d2.normalize(), L * 0.3), 0.003]); addCard(s0.clone().addScaledVector(d2, L * 0.3), d2, sp.card * 0.8, 1, v); }
      const n = Math.max(2, Math.ceil((L / (sp.card * 0.34)) * sp.dens));
      for (let k = 0; k < n; k++) {
        const t = 0.14 + (0.86 * (k + r() * 0.6)) / n, p = bp(start, dir, L, sp.sag, t), sz = sp.card * (0.75 + r() * 0.45) * (0.62 + 0.38 * (1 - v));
        const d = dir.clone(); d.y -= sp.sag * 2 * t; addCard(p, d, sz, t, v);
        if (!sp.twig || r() < 0.4) for (const s of [-1, 1]) { const d2 = d.clone().applyAxisAngle(up, s * (0.75 + r() * 0.5)); d2.y += (r() - 0.4) * 0.3; addCard(p.clone().addScaledVector(d2, sz * 0.1), d2, sz * 0.85, t, v); }
      }
    }
  }
  for (let i = 0; i < sp.fill; i++) {
    const v = Math.pow(r(), 1.25) * 0.96, a = r() * Math.PI * 2, f = 0.3 + 0.68 * Math.sqrt(r()), rad = P.r(v) * f;
    const pos = new THREE.Vector3(Math.sin(a) * rad, Y0 + v * sp.H, Math.cos(a) * rad);
    const d = new THREE.Vector3(Math.sin(a + (r() - 0.5) * 1.6), (r() - 0.5) * 0.5 + sp.pitch * 0.5, Math.cos(a + (r() - 0.5) * 1.6));
    addCard(pos, d, sp.card * (0.6 + r() * 0.5) * (0.6 + 0.4 * (1 - v)), f, v);
  }
  for (let i = 0; i < 14; i++) { const v = 0.9 + i * 0.008, a = r() * 6.28; addCard(new THREE.Vector3(Math.sin(a) * 0.02, Y0 + v * sp.H - 0.05, Math.cos(a) * 0.02), new THREE.Vector3(Math.sin(a) * 0.5, 1.2, Math.cos(a) * 0.5), sp.card * 0.55, 1, v); }

  const mat = new THREE.MeshStandardMaterial({ map: needleTex(), alphaTest: 0.42, side: THREE.DoubleSide, roughness: fo.metal ? 0.5 : 0.82, metalness: fo.metal || 0, envMapIntensity: fo.metal ? 0.9 : 0.35 });
  const geo = new THREE.PlaneGeometry(1, 0.55).translate(0.5, 0, 0);
  const im = new THREE.InstancedMesh(geo, mat, cards.length), M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color(), white = new THREE.Color('#eef3f5');
  cards.forEach((c, i) => {
    X.copy(c.dir); Y.crossVectors(up, X); if (Y.lengthSq() < 1e-4) Y.set(1, 0, 0); Y.normalize().applyAxisAngle(X, c.roll); Z.crossVectors(X, Y).normalize();
    M.makeBasis(X, Y, Z); M.scale(S.setScalar(c.size)); M.setPosition(c.pos); im.setMatrixAt(i, M);
    col.set(fo.cols[(r() * fo.cols.length) | 0]).multiplyScalar(0.42 + 0.62 * Math.min(1, c.outer) + (r() - 0.5) * 0.12);
    if (fo.snow && c.outer > 0.55 && c.dir.y > -0.2 && r() < 0.42) { col.lerp(white, 0.35 + r() * 0.3); if (r() < 0.5) snow.push([c.pos.clone().addScaledVector(c.dir, c.size * 0.55).add(tmp.set(0, 0.018, 0)), c.size]); }
    if (fo.frost && c.outer > 0.7) col.lerp(white, 0.18 + r() * 0.15);
    im.setColorAt(i, col);
  });
  g.add(im);
  if (snow.length) {
    const sm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#f6f8fa', roughness: 0.95 }), snow.length), d = new THREE.Object3D();
    snow.forEach(([p, s], i) => { d.position.copy(p); d.rotation.set(r() * 0.4, r() * 6, r() * 0.4); d.scale.set(s * 0.26, s * 0.08, s * 0.2); d.updateMatrix(); sm.setMatrixAt(i, d.matrix); });
    g.add(sm);
  }
  const bark = new THREE.MeshStandardMaterial({ color: sp.twig ? '#5a4330' : '#3d2a1c', roughness: 1 });
  const bm = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 5).translate(0, 0.5, 0), bark, branches.length), q = new THREE.Quaternion(), d = new THREE.Vector3();
  branches.forEach(([a, b, rad], i) => { d.subVectors(b, a); const L = d.length(); q.setFromUnitVectors(up, d.normalize()); M.compose(a, q, S.set(rad, L, rad)); bm.setMatrixAt(i, M); });
  g.add(bm);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.06, sp.H + Y0 - 0.15, 10), bark); trunk.position.y = (sp.H + Y0 - 0.15) / 2 + 0.05; g.add(trunk);
  return { group: g, P, mat };
}

export function buildProxy(P) {
  const pts = []; for (let i = 0; i <= 40; i++) { const v = i / 40; pts.push(new THREE.Vector2(P.r(v) * (P.out < 1 ? 0.9 : 1.0) + 0.07 * P.out, P.y0 + v * P.H)); }
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.visible = false; return m;
}
export const surfacePoint = (P, th, v, k = 0.95, add = 0.02) => { const rad = P.r(v) * k + add * (P.out ?? 1); return new THREE.Vector3(Math.sin(th) * rad, P.y0 + v * P.H, Math.cos(th) * rad); };

/* ---------- stands ---------- */
export const POTS = { brass: 'Antique Brass Pot', wicker: 'Woven Wicker Basket', plaid: 'Cranberry Plaid Skirt', cross: 'Wooden Cross Stand' };
function wickerTex() { const cv = canvas(128, 128), c = cv.getContext('2d'); c.fillStyle = '#6e4a25'; c.fillRect(0, 0, 128, 128); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const g = c.createLinearGradient(x * 16, 0, x * 16 + 16, 0); const o = (x + y) % 2; g.addColorStop(0, o ? '#a07a45' : '#7d5a30'); g.addColorStop(0.5, o ? '#d1aa6c' : '#9c7843'); g.addColorStop(1, o ? '#a07a45' : '#7d5a30'); c.fillStyle = g; c.fillRect(x * 16 + 1, y * 16 + 1, 14, 14); } return cv; }
export function buildPot(id) {
  const g = new THREE.Group(), tx = (cv, rx, ry) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 32), new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: 1 }));
  if (id === 'brass') {
    const pts = [[0, 0], [0.3, 0], [0.32, 0.03], [0.3, 0.06], [0.34, 0.2], [0.4, 0.38], [0.43, 0.4], [0.43, 0.43], [0.39, 0.43]].map(([x, y]) => new THREE.Vector2(x, y));
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), new THREE.MeshStandardMaterial({ color: '#b48a3c', metalness: 0.9, roughness: 0.38, side: THREE.DoubleSide })); g.add(m);
    for (const y of [0.12, 0.3]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.33 + y * 0.18, 0.008, 8, 64), new THREE.MeshStandardMaterial({ color: '#7a5d26', metalness: 0.9, roughness: 0.5 })); b.rotation.x = Math.PI / 2; b.position.y = y; g.add(b); }
    soil.position.y = 0.41; g.add(soil);
  } else if (id === 'wicker') {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.34, 0.42, 48, 1, true), new THREE.MeshStandardMaterial({ map: tx(wickerTex(), 10, 3), roughness: 0.95, side: THREE.DoubleSide })); m.position.y = 0.21; g.add(m);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.028, 10, 64), new THREE.MeshStandardMaterial({ color: '#9c7440', roughness: 0.9 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.42; g.add(rim);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 8, 20), new THREE.MeshStandardMaterial({ color: '#8e2430', roughness: 0.9 })); bow.position.set(0, 0.36, 0.42); bow.scale.set(1.6, 0.8, 0.5); g.add(bow);
    soil.position.y = 0.39; soil.scale.setScalar(1.15); g.add(soil);
  } else if (id === 'plaid') {
    const geo = new THREE.CylinderGeometry(0.1, 1.05, 0.2, 96, 3, true), p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x), rr = Math.hypot(v.x, v.z), w = 1 + 0.06 * Math.sin(a * 11) * (rr / 1.05); p.setXYZ(i, v.x * w, v.y + 0.02 * Math.sin(a * 11) * (rr / 1.05), v.z * w); }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tx(plaidTex(), 12, 2), roughness: 0.95, side: THREE.DoubleSide })); m.position.y = 0.1; g.add(m);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.2, 16), new THREE.MeshStandardMaterial({ color: '#2a1a10' })); st.position.y = 0.25; g.add(st);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.02, 6, 96), new THREE.MeshStandardMaterial({ color: '#e9dcc0', roughness: 1 })); edge.rotation.x = Math.PI / 2; edge.position.y = 0.0; g.add(edge);
  } else {
    const wood = new THREE.MeshStandardMaterial({ color: '#7a5233', roughness: 0.8 });
    for (const a of [0, Math.PI / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 0.12), wood); b.rotation.y = a + Math.PI / 4; b.position.y = 0.04 + (a ? 0.0 : 0.001); g.add(b); }
    const blk = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.2), wood); blk.position.y = 0.12; g.add(blk);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.5, 12), new THREE.MeshStandardMaterial({ color: '#4a3220', roughness: 1 })); trunk.position.y = 0.42; g.add(trunk);
  }
  return g;
}

/* ---------- string lights ---------- */
export const LIGHT_STYLES = { fairy: 'Fairy Micro-Bulbs', candles: 'Clip-On Candles', stars: 'Glass Star Strand', none: 'No String Lights' };
export const PALETTES = { amber: { name: 'Warm Amber', c: ['#ffb54f', '#ffc56a', '#ffa83c'] }, icy: { name: 'Icy Blue', c: ['#a8d8ff', '#c9e8ff', '#8cc6ff'] }, multi: { name: 'Vintage Multi', c: ['#ff4b4b', '#ffb238', '#56d16e', '#4aa3ff'] } };
export const MODES = { steady: 'Steady Glow', twinkle: 'Gentle Twinkle', flicker: 'Candle Flicker', off: 'Lights Off' };
function starGeo(r1 = 0.022, r2 = 0.01) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? r2 : r1; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1 }); g.center(); return g; }

export function buildLights(style, palette, P) {
  const g = new THREE.Group(), r = rng(99);
  const bulbs = [], N = style === 'candles' ? 64 : style === 'stars' ? 80 : 150, T = style === 'candles' ? 6 : 8.5;
  if (style === 'none') return { group: g, update() {}, bulbs };
  const wirePts = [];
  for (let i = 0; i < N; i++) {
    const s = (i + 0.5) / N, v = 0.03 + s * 0.9 + (r() - 0.5) * 0.01, th = s * T * Math.PI * 2 + (r() - 0.5) * 0.15;
    const p = surfacePoint(P, th, v, 1.0, 0.09); bulbs.push({ p, th, ph: r() * 6.28, sp: 0.6 + r() * 1.4, c: new THREE.Color(PALETTES[palette].c[i % PALETTES[palette].c.length]) });
  }
  for (let i = 0; i <= 600; i++) { const s = i / 600, v = 0.03 + s * 0.9, th = s * T * Math.PI * 2; const p = surfacePoint(P, th, v, 0.99, 0.08); p.y -= Math.abs(Math.sin(s * N * Math.PI)) * 0.012; wirePts.push(p); }
  if (style !== 'candles') g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePts), 1200, 0.0028, 4), new THREE.MeshStandardMaterial({ color: '#25301f', roughness: 0.7 })));
  const D = new THREE.Object3D();
  let geo, mat;
  if (style === 'fairy') { geo = new THREE.SphereGeometry(0.014, 10, 8); geo.scale(1, 1.4, 1); mat = new THREE.MeshBasicMaterial({ color: '#ffffff' }); }
  else if (style === 'stars') { geo = starGeo(); mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95 }); }
  else { geo = new THREE.CylinderGeometry(0.009, 0.01, 0.07, 10); mat = new THREE.MeshStandardMaterial({ color: '#f3ead2', roughness: 0.6, emissive: '#5a3a10', emissiveIntensity: 0.4 }); }
  const im = new THREE.InstancedMesh(geo, mat, N);
  bulbs.forEach((b, i) => { D.position.copy(b.p); D.rotation.set(0, b.th, 0); if (style === 'candles') D.position.y += 0.035; D.updateMatrix(); im.setMatrixAt(i, D.matrix); im.setColorAt(i, style === 'candles' ? new THREE.Color('#f3ead2') : b.c); });
  g.add(im);
  if (style === 'candles') {
    const clip = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.012, 0.03), new THREE.MeshStandardMaterial({ color: '#c09a45', metalness: 0.9, roughness: 0.35 }), N);
    bulbs.forEach((b, i) => { D.position.copy(b.p); D.rotation.set(0, b.th, 0); D.updateMatrix(); clip.setMatrixAt(i, D.matrix); }); g.add(clip);
  }
  // flames / halos as additive point sprites
  const mk = (map, size, yOff) => {
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    bulbs.forEach((b, i) => { pos[i * 3] = b.p.x; pos[i * 3 + 1] = b.p.y + yOff; pos[i * 3 + 2] = b.p.z; });
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(bg, new THREE.PointsMaterial({ map, size, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    pts.userData.noPick = true; g.add(pts); return pts;
  };
  const halos = mk(glowMap(), style === 'candles' ? 0.24 : style === 'stars' ? 0.24 : 0.21, style === 'candles' ? 0.08 : 0);
  const flames = style === 'candles' ? mk(flameMap(), 0.05, 0.085) : null;
  const tmpC = new THREE.Color(), flameC = new THREE.Color('#ffd28a');
  return {
    group: g, bulbs,
    update(t, mode, boost) {
      let sum = 0;
      bulbs.forEach((b, i) => {
        let k = 1;
        if (mode === 'off') k = 0;
        else if (mode === 'twinkle') k = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * b.sp * 1.6 + b.ph), 1.6);
        else if (mode === 'flicker') k = 0.72 + 0.18 * Math.sin(t * 9 * b.sp + b.ph) + 0.1 * Math.sin(t * 23 + b.ph * 3);
        sum += k;
        const hc = style === 'candles' ? tmpC.copy(flameC).lerp(b.c, 0.65).clone() : b.c;
        tmpC.copy(hc).multiplyScalar(k * 0.75 * boost); halos.geometry.attributes.color.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
        if (flames) { tmpC.copy(flameC).lerp(b.c, 0.45).multiplyScalar(Math.max(k, 0) * 1.2); flames.geometry.attributes.color.setXYZ(i, tmpC.r, tmpC.g, tmpC.b); }
        if (style !== 'candles') { tmpC.copy(b.c); if (mode === 'off') tmpC.lerp(new THREE.Color('#5a5a52'), 0.75); else tmpC.multiplyScalar(0.55 + 0.9 * k); im.setColorAt(i, tmpC); }
      });
      halos.geometry.attributes.color.needsUpdate = true; if (flames) flames.geometry.attributes.color.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      return sum / bulbs.length;
    },
  };
}

/* ---------- garland ---------- */
export const GARLANDS = { none: 'No Decorative Garland', beads: 'Cranberry & Antique Gold Beads', ribbon: 'Gold Satin Ribbon' };
export function buildGarland(id, P) {
  const g = new THREE.Group(); if (id === 'none') return g;
  const turns = 3.6, pts = [];
  for (let i = 0; i <= 700; i++) { const s = i / 700, v = 0.06 + 0.82 * s, th = s * turns * Math.PI * 2 + 0.6; const p = surfacePoint(P, th, v, 1.0, 0.12); p.y -= 0.07 * Math.sin(Math.PI * ((s * turns * 4) % 1)) * (1 - s * 0.5); pts.push(p); }
  const curve = new THREE.CatmullRomCurve3(pts), len = curve.getLength();
  if (id === 'beads') {
    const n = Math.floor(len / 0.034), geo = new THREE.SphereGeometry(0.016, 14, 10);
    const red = new THREE.InstancedMesh(geo, new THREE.MeshPhysicalMaterial({ color: '#8e1d2a', roughness: 0.18, clearcoat: 1 }), Math.ceil(n / 2));
    const gold = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#c59b47', metalness: 0.95, roughness: 0.28 }), Math.ceil(n / 2));
    const D = new THREE.Object3D(); let a = 0, b = 0;
    for (let i = 0; i < n; i++) { D.position.copy(curve.getPointAt(i / n)); const s = i % 2 ? 0.75 : 1; D.scale.setScalar(s); D.updateMatrix(); if (i % 2) gold.setMatrixAt(b++, D.matrix); else red.setMatrixAt(a++, D.matrix); }
    red.count = a; gold.count = b; g.add(red, gold);
  } else {
    const N = 900, w = 0.05, pos = [], nor = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, p = curve.getPointAt(t), T = curve.getTangentAt(t), Nn = new THREE.Vector3(p.x, 0, p.z).normalize(), Bv = new THREE.Vector3().crossVectors(Nn, T).normalize();
      const tw = Math.sin(t * 90) * 0.35; Bv.applyAxisAngle(T, tw);
      const a = p.clone().addScaledVector(Bv, w / 2), b = p.clone().addScaledVector(Bv, -w / 2);
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z); const nn = new THREE.Vector3().crossVectors(T, Bv).normalize(); nor.push(nn.x, nn.y, nn.z, nn.x, nn.y, nn.z); uv.push(t * 40, 0, t * 40, 1);
      if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#d6ad55', metalness: 0.65, roughness: 0.3, side: THREE.DoubleSide })));
  }
  return g;
}

/* ---------- toppers ---------- */
export const TOPPERS = { star: 'Antique Brass Star', angel: 'Glowing Glass Angel', bow: 'Burgundy Velvet Bow', snowflake: 'Frosted Crystal Snowflake', none: 'No Topper' };
export function buildTopper(id, P) {
  const g = new THREE.Group(); g.position.y = P.yTop - 0.04; if (id === 'none') return g;
  const halo = (c, s, o) => { const m = new THREE.SpriteMaterial({ map: glowMap(), color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o }); GLOW.sprites.push({ m, base: o }); const sp = new THREE.Sprite(m); sp.scale.set(s, s, 1); sp.userData.noPick = true; return sp; };
  const at = (o, y) => { o.position.y = y; return o; };
  if (id === 'star') {
    const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.07 : 0.17; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.025, bevelSegments: 2 }); geo.center();
    const mat = new THREE.MeshStandardMaterial({ color: '#c9a04a', metalness: 0.9, roughness: 0.3, emissive: '#7a5410', emissiveIntensity: 0.35 });
    const m = new THREE.Mesh(geo, mat); m.position.y = 0.2; g.add(m, at(halo('#ffcf7a', 0.9, 0.5), 0.2));
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.12), mat); stem.position.y = 0.04; g.add(stem);
  } else if (id === 'angel') {
    const glass = new THREE.MeshPhysicalMaterial({ color: '#fff6e6', emissive: '#ffcf8a', emissiveIntensity: 0.6, roughness: 0.3, transparent: true, opacity: 0.85, clearcoat: 1 });
    const dress = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 24, 1, true), glass); dress.position.y = 0.11; g.add(dress);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.035, 20, 16), glass); head.position.y = 0.25; g.add(head);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 8, 24), new THREE.MeshStandardMaterial({ color: '#d4aa50', metalness: 1, roughness: 0.2, emissive: '#c59b47', emissiveIntensity: 0.5 })); ring.position.y = 0.3; ring.rotation.x = Math.PI / 2.3; g.add(ring);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), glass); w.scale.set(0.9, 1.3, 0.15); w.position.set(s * 0.07, 0.17, -0.04); w.rotation.z = s * -0.5; g.add(w); }
    g.add(at(halo('#ffd99a', 0.8, 0.5), 0.17));
  } else if (id === 'bow') { const b = buildOrnament('bow'); b.scale.setScalar(2.6); b.position.y = 0.26; g.add(b); }
  else { const f = buildOrnament('snowflake'); f.scale.setScalar(3); f.position.y = 0.32; g.add(f, at(halo('#cfe6ff', 0.7, 0.35), 0.08)); }
  return g;
}

/* ---------- gifts ---------- */
export function buildGifts() {
  const g = new THREE.Group(), r = rng(77);
  const wraps = [['#8e2430', '#c59b47'], ['#24382e', '#e9dcc0'], ['#e9dcc0', '#8e2430'], ['#a9c4d4', '#f4efe3'], ['#c59b47', '#24382e'], ['#5b2a3a', '#c59b47'], ['#2f5a3e', '#d4aa50']];
  const spots = [[0.78, 0.55, 0.36, 0.26], [-0.82, 0.42, 0.3, 0.34], [0.18, 0.95, 0.26, 0.2], [-0.32, 0.88, 0.22, 0.24], [1.02, -0.12, 0.28, 0.22], [-1.0, -0.25, 0.26, 0.2], [0.55, 0.95, 0.18, 0.16]];
  spots.forEach(([x, z, s, h], i) => {
    const [a, b] = wraps[i % wraps.length], bx = new THREE.Group();
    const cv = canvas(64, 64), c = cv.getContext('2d'); c.fillStyle = a; c.fillRect(0, 0, 64, 64);
    if (i % 3 === 1) { c.fillStyle = 'rgba(255,255,255,.25)'; for (let k = 0; k < 9; k++) c.fillRect(0, k * 8, 64, 3); } if (i % 3 === 2) { c.fillStyle = 'rgba(255,240,210,.35)'; for (let k = 0; k < 20; k++) { c.beginPath(); c.arc(r() * 64, r() * 64, 2.5, 0, 6.28); c.fill(); } }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const box = new THREE.Mesh(new THREE.BoxGeometry(s, h, s * (0.8 + r() * 0.4)), new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 })); box.position.y = h / 2; bx.add(box);
    const rm = new THREE.MeshStandardMaterial({ color: b, metalness: b === '#c59b47' || b === '#d4aa50' ? 0.6 : 0, roughness: 0.4 });
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(s * 0.14, h + 0.004, box.geometry.parameters.depth + 0.004), rm); r1.position.y = h / 2; bx.add(r1);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(s + 0.004, h + 0.004, s * 0.14), rm); r2.position.y = h / 2; bx.add(r2);
    for (const k of [-1, 1]) { const l = new THREE.Mesh(new THREE.TorusGeometry(s * 0.14, s * 0.04, 8, 20), rm); l.position.set(k * s * 0.13, h + s * 0.08, 0); l.rotation.z = k * 0.6; l.scale.set(1.2, 0.85, 0.5); bx.add(l); }
    bx.position.set(x, 0, z); bx.rotation.y = r() * 1.2 - 0.6; g.add(bx);
  });
  return g;
}
