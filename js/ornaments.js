// 13 hand-built vintage ornaments. Each hangs from its hook at the origin, body toward -Y, facing +Z.
import * as THREE from 'three';
import { canvas, rng, glowTexture, flameTexture } from './paint.js';

export const ORNAMENTS = [
  { id: 'bauble', name: 'Cranberry Ribbed Bauble' },
  { id: 'bell', name: 'Antique Brass Bell' },
  { id: 'bow', name: 'Burgundy Velvet Bow' },
  { id: 'teddy', name: 'Plush Teddy Bear' },
  { id: 'snowflake', name: 'Frosted Silver Snowflake' },
  { id: 'gingerbread', name: 'Iced Gingerbread Person' },
  { id: 'candycane', name: 'Glossy Candy Cane' },
  { id: 'moon', name: 'Glowing Crescent Moon' },
  { id: 'icicle', name: 'Faceted Blue Icicle' },
  { id: 'cottage', name: 'Glowing Snowy Cottage' },
  { id: 'gift', name: 'Evergreen Gold-Ribbon Gift' },
  { id: 'pinecone', name: 'Frosted Pinecone' },
  { id: 'lantern', name: 'Miniature Brass Lantern' },
];

const tex = (cv, rep) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };

// Glow registry: emissive materials + halo sprites whose strength follows the scene's glow boost.
export const GLOW = { mats: [], sprites: [], boost: 1 };
function regMat(m) { GLOW.mats.push({ m, base: m.emissiveIntensity }); return m; }
export function setGlowBoost(b) {
  GLOW.boost = b;
  GLOW.mats.forEach(({ m, base }) => (m.emissiveIntensity = base * b));
  GLOW.sprites.forEach(({ m, base }) => (m.opacity = Math.min(1, base * b)));
}
let _glowTex, _flameTex;
export const glowMap = () => (_glowTex ||= tex(glowTexture()));
export const flameMap = () => (_flameTex ||= tex(flameTexture()));
function halo(color, size, opacity) {
  const m = new THREE.SpriteMaterial({ map: glowMap(), color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity });
  GLOW.sprites.push({ m, base: opacity });
  const s = new THREE.Sprite(m); s.scale.set(size, size, 1); s.userData.noPick = true; return s;
}

/* ---------- materials ---------- */
const brass = new THREE.MeshStandardMaterial({ color: '#c09a45', metalness: 0.9, roughness: 0.33 });
const aged = new THREE.MeshStandardMaterial({ color: '#9c7c36', metalness: 0.85, roughness: 0.5 });
const wire = new THREE.MeshStandardMaterial({ color: '#d7c18a', metalness: 1, roughness: 0.25 });
const jute = new THREE.MeshStandardMaterial({ color: '#a98a5c', roughness: 1 });
const snowM = new THREE.MeshStandardMaterial({ color: '#f4f6f8', roughness: 0.9 });
const darkM = new THREE.MeshStandardMaterial({ color: '#1a120c', roughness: 0.4 });

function wireLoop(y = -0.01, r = 0.009) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0016, 6, 20), wire); m.position.y = y; return m; }
function juteLoop(len = 0.03, w = 0.012) {
  const pts = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2; pts.push(new THREE.Vector3(Math.sin(a) * w, -len / 2 + Math.cos(a) * (len / 2), 0)); }
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 40, 0.0022, 5, true), jute);
}
function cap(y, r = 0.013, h = 0.016) {
  const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, h, 16), brass); c.position.y = y; g.add(c);
  const ri = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.0018, 6, 18), brass); ri.rotation.x = Math.PI / 2; ri.position.y = y - h / 2; g.add(ri);
  g.add(wireLoop(y + h / 2 + 0.007, 0.007)); return g;
}
function layeredCard(map, w, h, edge, layers = 6, depth = 0.012, rough = 0.9) {
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(w, h);
  const face = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: rough });
  const mid = new THREE.MeshStandardMaterial({ map, color: edge, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 });
  for (let i = 0; i < layers; i++) { const m = new THREE.Mesh(geo, i === 0 || i === layers - 1 ? face : mid); m.position.z = -depth / 2 + (i * depth) / (layers - 1); g.add(m); }
  return g;
}

/* ---------- 2D illustrations used as card faces ---------- */
function drawBow() {
  const cv = canvas(256, 256), c = cv.getContext('2d');
  const lobe = (s) => { c.beginPath(); c.moveTo(128, 104); c.bezierCurveTo(128 + s * 40, 30, 128 + s * 125, 40, 128 + s * 112, 100); c.bezierCurveTo(128 + s * 104, 140, 128 + s * 50, 132, 128, 112); c.closePath(); };
  const tail = (s) => { c.beginPath(); c.moveTo(128 + s * 6, 110); c.quadraticCurveTo(128 + s * 40, 170, 128 + s * 62, 236); c.lineTo(128 + s * 42, 222); c.lineTo(128 + s * 30, 242); c.quadraticCurveTo(128 + s * 16, 170, 128 - s * 6, 116); c.closePath(); };
  const velvet = (x0, x1) => { const g = c.createLinearGradient(x0, 40, x1, 200); g.addColorStop(0, '#9a2636'); g.addColorStop(0.5, '#6d1322'); g.addColorStop(1, '#3d0812'); return g; };
  for (const s of [-1, 1]) { tail(s); c.fillStyle = velvet(128, 128 + s * 60); c.fill(); c.strokeStyle = 'rgba(30,0,6,.6)'; c.lineWidth = 3; c.stroke(); }
  for (const s of [-1, 1]) { lobe(s); c.fillStyle = velvet(128, 128 + s * 110); c.fill(); c.strokeStyle = 'rgba(30,0,6,.6)'; c.lineWidth = 3; c.stroke(); }
  c.save(); c.setLineDash([7, 6]); c.strokeStyle = '#efe2c4'; c.lineWidth = 2.4;
  for (const s of [-1, 1]) { c.save(); c.translate(128 + s * 64, 92); c.scale(0.8, 0.74); c.translate(-(128 + s * 64), -92); lobe(s); c.stroke(); c.restore();
    c.save(); c.translate(128 + s * 30, 175); c.scale(0.72, 0.86); c.translate(-(128 + s * 30), -175); tail(s); c.stroke(); c.restore(); }
  c.restore();
  c.fillStyle = '#7a1726'; c.beginPath(); c.ellipse(128, 108, 20, 24, 0, 0, 6.283); c.fill();
  c.strokeStyle = 'rgba(255,200,200,.25)'; c.lineWidth = 3; c.beginPath(); c.moveTo(118, 94); c.lineTo(122, 122); c.stroke();
  velvetNoise(c, 256, 256, 9); return cv;
}
function velvetNoise(c, w, h, seed) { const r = rng(seed); c.save(); c.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 4000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,190,200,.06)' : 'rgba(0,0,0,.08)'; c.fillRect(r() * w, r() * h, 2, 2); } c.restore(); }
function drawGinger() {
  const cv = canvas(256, 320), c = cv.getContext('2d'), r = rng(4);
  const body = (pad) => {
    c.beginPath(); c.arc(128, 70, 46 + pad, 0, 6.283); c.fill();
    c.beginPath(); c.ellipse(128, 170, 54 + pad, 70 + pad, 0, 0, 6.283); c.fill();
    c.lineCap = 'round'; c.lineWidth = 42 + pad * 2;
    c.beginPath(); c.moveTo(80, 136); c.lineTo(34, 176); c.moveTo(176, 136); c.lineTo(222, 176); c.moveTo(104, 220); c.lineTo(84, 286); c.moveTo(152, 220); c.lineTo(172, 286); c.stroke();
  };
  c.fillStyle = c.strokeStyle = '#7a3e16'; body(4);
  const g = c.createRadialGradient(118, 140, 20, 128, 160, 170); g.addColorStop(0, '#d48a45'); g.addColorStop(1, '#a75a24');
  c.fillStyle = c.strokeStyle = g; body(0);
  for (let i = 0; i < 260; i++) { c.fillStyle = r() < 0.5 ? 'rgba(90,40,10,.35)' : 'rgba(255,220,170,.25)'; c.beginPath(); c.arc(30 + r() * 200, 20 + r() * 280, 1 + r() * 1.6, 0, 6.283); c.fill(); }
  c.strokeStyle = '#fbf6ec'; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round';
  const zig = (x0, y0, x1, y1, n = 5) => { c.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n, nx = -(y1 - y0), ny = x1 - x0, l = Math.hypot(nx, ny), o = (i % 2 ? 6 : -6) / l; c.lineTo(x0 + (x1 - x0) * t + nx * o, y0 + (y1 - y0) * t + ny * o); } c.stroke(); };
  zig(26, 160, 44, 190); zig(212, 190, 230, 160); zig(70, 280, 100, 290); zig(156, 290, 186, 280);
  c.beginPath(); c.arc(128, 78, 22, 0.25, Math.PI - 0.25); c.stroke();
  c.fillStyle = '#2b140a'; c.beginPath(); c.arc(112, 62, 6, 0, 6.283); c.arc(144, 62, 6, 0, 6.283); c.fill();
  c.fillStyle = '#c3263a'; c.beginPath(); c.moveTo(128, 120); c.lineTo(104, 108); c.lineTo(104, 132); c.closePath(); c.moveTo(128, 120); c.lineTo(152, 108); c.lineTo(152, 132); c.closePath(); c.fill();
  c.beginPath(); c.arc(128, 120, 6, 0, 6.283); c.fill();
  [154, 180, 206].forEach((y) => { c.fillStyle = '#c3263a'; c.beginPath(); c.arc(128, y, 7, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(126, y - 2, 2, 0, 6.283); c.fill(); });
  return cv;
}
function stripeTex() { const cv = canvas(512, 64), c = cv.getContext('2d'); c.fillStyle = '#f4ead6'; c.fillRect(0, 0, 512, 64); c.fillStyle = '#9b1c2c'; for (let i = -4; i < 24; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32 + 14, 0); c.lineTo(i * 32 + 14 + 40, 64); c.lineTo(i * 32 + 40, 64); c.fill(); } return cv; }
export function plaidTex(a = '#8e2430', b = '#24382e', d = '#e9dcc0') {
  const cv = canvas(128, 128), c = cv.getContext('2d'); c.fillStyle = a; c.fillRect(0, 0, 128, 128);
  c.globalAlpha = 0.55; c.fillStyle = b; c.fillRect(0, 40, 128, 34); c.fillRect(40, 0, 34, 128);
  c.globalAlpha = 0.8; c.fillStyle = d; c.fillRect(0, 96, 128, 4); c.fillRect(96, 0, 4, 128); c.fillStyle = '#c59b47'; c.fillRect(0, 20, 128, 2); c.fillRect(20, 0, 2, 128); return cv;
}
function furBump() { const cv = canvas(128, 128), c = cv.getContext('2d'), r = rng(8); c.fillStyle = '#808080'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 2200; i++) { const x = r() * 128, y = r() * 128, a = r() * 6.28, l = r() * 255; c.strokeStyle = `rgb(${l},${l},${l})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4); c.stroke(); } return cv; }
function cottageTex(emit) {
  const cv = canvas(256, 128), c = cv.getContext('2d');
  c.fillStyle = emit ? '#000' : '#e9dcc0'; c.fillRect(0, 0, 256, 128);
  if (!emit) { c.fillStyle = '#5a3a22'; [0, 60, 124, 188, 250].forEach((x) => c.fillRect(x, 0, 8, 128)); c.fillRect(0, 0, 256, 8); c.fillRect(0, 120, 256, 8); c.fillRect(0, 60, 256, 6); }
  const win = (x, y, w, h) => { c.fillStyle = emit ? '#ffb24d' : '#ffcf6e'; c.fillRect(x, y, w, h); if (!emit) { c.fillStyle = '#5a3a22'; c.fillRect(x + w / 2 - 2, y, 4, h); c.fillRect(x, y + h / 2 - 2, w, 4); } };
  win(18, 22, 30, 30); win(80, 22, 30, 30); win(144, 18, 34, 34); win(206, 22, 30, 30);
  c.fillStyle = emit ? '#ff9e3d' : '#6d3b1f'; c.fillRect(150, 70, 24, 50); return cv;
}
function giftTex() { const cv = canvas(128, 128), c = cv.getContext('2d'); c.fillStyle = '#2f5a3e'; c.fillRect(0, 0, 128, 128); const r = rng(3); for (let i = 0; i < 600; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.1)'; c.fillRect(r() * 128, r() * 128, 3, 1); } return cv; }

/* ---------- builders ---------- */
const B = {
  bauble() {
    const g = new THREE.Group(), geo = new THREE.SphereGeometry(0.055, 64, 40), p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = 1 + 0.045 * Math.cos(14 * Math.atan2(v.z, v.x)) * (1 - (v.y / 0.055) ** 2); p.setXYZ(i, v.x * f, v.y * 0.97, v.z * f); }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: '#9a1b29', metalness: 0.3, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06 }));
    m.position.y = -0.078; g.add(m, cap(-0.024)); return g;
  },
  bell() {
    const g = new THREE.Group();
    const prof = [[0.001, -0.014], [0.016, -0.016], [0.025, -0.028], [0.028, -0.05], [0.031, -0.072], [0.042, -0.092], [0.056, -0.104], [0.057, -0.11], [0.05, -0.108]].map(([x, y]) => new THREE.Vector2(x, y));
    g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 48), new THREE.MeshStandardMaterial({ color: '#a8873f', metalness: 0.85, roughness: 0.42, side: THREE.DoubleSide })));
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0025, 8, 40), aged); band.rotation.x = Math.PI / 2; band.position.y = -0.07; g.add(band);
    const cl = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), aged); cl.position.y = -0.106; g.add(cl);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.08), aged); rod.position.y = -0.066; g.add(rod);
    const top = new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.003, 8, 20), brass); top.position.y = -0.006; g.add(top); return g;
  },
  bow() { const g = new THREE.Group(), c = layeredCard(tex(drawBow()), 0.15, 0.15, '#3a0a12', 6, 0.016, 1); c.position.y = -0.07; g.add(c, wireLoop(-0.008)); return g; },
  teddy() {
    const g = new THREE.Group(), bump = tex(furBump(), [3, 3]);
    const fur = new THREE.MeshStandardMaterial({ color: '#b27d3e', roughness: 1, bumpMap: bump, bumpScale: 0.004 });
    const light = new THREE.MeshStandardMaterial({ color: '#e0b67e', roughness: 1, bumpMap: bump, bumpScale: 0.003 });
    const s = (r, x, y, z, sx = 1, sy = 1, sz = 1, m = fur) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
    s(0.038, 0, -0.105, 0, 1, 1.15, 0.9); s(0.024, 0, -0.105, 0.022, 1, 1.2, 0.5, light);
    s(0.032, 0, -0.05, 0); s(0.012, -0.025, -0.024, 0); s(0.012, 0.025, -0.024, 0); s(0.006, -0.025, -0.024, 0.006, 1, 1, 0.5, light); s(0.006, 0.025, -0.024, 0.006, 1, 1, 0.5, light);
    s(0.015, 0, -0.058, 0.026, 1.2, 0.9, 0.9, light); s(0.005, 0, -0.053, 0.04, 1.3, 0.9, 1, darkM);
    s(0.0042, -0.012, -0.043, 0.028, 1, 1, 1, darkM); s(0.0042, 0.012, -0.043, 0.028, 1, 1, 1, darkM);
    const armL = s(0.014, -0.04, -0.097, 0.008, 1, 1.9, 1); armL.rotation.z = -0.6; const armR = s(0.014, 0.04, -0.097, 0.008, 1, 1.9, 1); armR.rotation.z = 0.6;
    s(0.016, -0.022, -0.142, 0.018, 1, 1, 1.5); s(0.016, 0.022, -0.142, 0.018, 1, 1, 1.5);
    const plaid = new THREE.MeshStandardMaterial({ map: tex(plaidTex(), [4, 1]), roughness: 0.95 });
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0075, 10, 30), plaid); scarf.rotation.x = Math.PI / 2 - 0.15; scarf.position.y = -0.077; g.add(scarf);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.04, 0.004), plaid); tail.position.set(0.014, -0.096, 0.03); tail.rotation.z = 0.25; g.add(tail);
    const lp = juteLoop(0.024, 0.008); lp.position.y = -0.012; g.add(lp); return g;
  },
  snowflake() {
    const g = new THREE.Group(), f = new THREE.Group();
    const mat = regMat(new THREE.MeshPhysicalMaterial({ color: '#e4edf4', metalness: 0.55, roughness: 0.22, clearcoat: 1, emissive: '#a9c4d4', emissiveIntensity: 0.18 }));
    const tip = new THREE.MeshPhysicalMaterial({ color: '#cfe6f5', roughness: 0.1, transparent: true, opacity: 0.55 });
    const bx = (l, w, x, y, a, m = mat) => { const o = new THREE.Mesh(new THREE.BoxGeometry(l, w, 0.005), m); o.position.set(x, y, 0); o.rotation.z = a; return o; };
    for (let i = 0; i < 6; i++) {
      const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 3;
      arm.add(bx(0.062, 0.007, 0.031, 0, 0));
      [[0.026, 0.018], [0.044, 0.012]].forEach(([d, l]) => { arm.add(bx(l, 0.005, d + l * 0.35, l * 0.35, Math.PI / 3)); arm.add(bx(l, 0.005, d + l * 0.35, -l * 0.35, -Math.PI / 3)); });
      const t = new THREE.Mesh(new THREE.OctahedronGeometry(0.008), tip); t.position.x = 0.066; arm.add(t); f.add(arm);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 6), mat); hub.rotation.x = Math.PI / 2; f.add(hub);
    f.position.y = -0.082; f.rotation.z = Math.PI / 6; g.add(f, wireLoop(-0.01)); return g;
  },
  gingerbread() { const g = new THREE.Group(), c = layeredCard(tex(drawGinger()), 0.12, 0.15, '#6b3512', 7, 0.016, 0.85); c.position.y = -0.088; g.add(c); const l = juteLoop(0.026, 0.008); l.position.y = -0.006; g.add(l); return g; },
  candycane() {
    const g = new THREE.Group(), pts = [];
    for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI; pts.push(new THREE.Vector3(0.02 + Math.cos(a) * 0.02, -0.012 + Math.sin(a) * 0.02, 0)); }
    for (let i = 1; i <= 10; i++) pts.push(new THREE.Vector3(0, -0.012 - i * 0.014, 0));
    const t = tex(stripeTex()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 1);
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.0075, 14), new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }));
    m.position.x = -0.02; g.add(m); return g;
  },
  moon() {
    const g = new THREE.Group(), R = 0.052, k = 0.62, p0 = 0.95, c0 = (1 - k) * R * Math.cos(p0), sh = new THREE.Shape();
    for (let i = 0; i <= 40; i++) { const p = p0 + (i / 40) * (2 * Math.PI - 2 * p0); const pt = [R * Math.cos(p), R * Math.sin(p)]; i ? sh.lineTo(...pt) : sh.moveTo(...pt); }
    for (let i = 40; i >= 0; i--) { const p = p0 + (i / 40) * (2 * Math.PI - 2 * p0); sh.lineTo(k * R * Math.cos(p) + c0, R * Math.sin(p)); }
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 4, curveSegments: 24 }); geo.center();
    const mat = regMat(new THREE.MeshPhysicalMaterial({ color: '#f6e2b8', emissive: '#ffae47', emissiveIntensity: 0.9, roughness: 0.55, clearcoat: 0.6, transparent: true, opacity: 0.96 }));
    const m = new THREE.Mesh(geo, mat); m.rotation.z = -0.35; m.position.set(0.012, -0.075, 0); g.add(m);
    const h = halo('#ffb860', 0.24, 0.55); h.position.copy(m.position); g.add(h, cap(-0.022, 0.006, 0.01)); return g;
  },
  icicle() {
    const g = new THREE.Group(), prof = [[0.0, -0.012], [0.011, -0.014], [0.016, -0.03], [0.014, -0.07], [0.009, -0.13], [0.003, -0.18], [0, -0.195]].map(([x, y]) => new THREE.Vector2(x, y));
    const geo = new THREE.LatheGeometry(prof, 6), p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = v.y * 9, c = Math.cos(a), s = Math.sin(a); p.setXYZ(i, v.x * c - v.z * s, v.y, v.x * s + v.z * c); }
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, regMat(new THREE.MeshPhysicalMaterial({ color: '#bfe1f2', roughness: 0.06, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.8, flatShading: true, emissive: '#6aa2c0', emissiveIntensity: 0.15 }))));
    g.add(cap(-0.006, 0.011, 0.012)); return g;
  },
  cottage() {
    const g = new THREE.Group(), h = new THREE.Group();
    const wall = new THREE.MeshStandardMaterial({ map: tex(cottageTex(false)), emissiveMap: tex(cottageTex(true)), emissive: '#ffffff', emissiveIntensity: 1.3, roughness: 0.9 }); regMat(wall);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.048, 0.054), wall); body.position.y = -0.11; h.add(body);
    const sh = new THREE.Shape(); sh.moveTo(-0.046, 0); sh.lineTo(0, 0.04); sh.lineTo(0.046, 0); sh.lineTo(-0.046, 0);
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.066, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3 }), snowM); roof.position.set(0, -0.087, -0.033); h.add(roof);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.012), new THREE.MeshStandardMaterial({ color: '#8a3a2c', roughness: 0.9 })); ch.position.set(0.02, -0.06, 0); h.add(ch);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.064, 0.014, 28), snowM); base.position.y = -0.14; h.add(base);
    [[-0.045, 0.02], [0.046, 0.024]].forEach(([x, z]) => { const t = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.04, 10), new THREE.MeshStandardMaterial({ color: '#2f5a3e', roughness: 0.9 })); t.position.set(x, -0.115, z); h.add(t); const s = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.016, 10), snowM); s.position.set(x, -0.1, z); h.add(s); });
    const hl = halo('#ffad55', 0.2, 0.4); hl.position.set(0, -0.11, 0.04); h.add(hl);
    g.add(h, wireLoop(-0.04)); const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.008), wire); w.position.y = -0.05; g.add(w); h.position.y = 0.0; return g;
  },
  gift() {
    const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: '#d4aa50', metalness: 0.6, roughness: 0.32 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.062, 0.068), new THREE.MeshStandardMaterial({ map: tex(giftTex()), roughness: 0.75 })); box.position.y = -0.09; g.add(box);
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.064, 0.07), gold); r1.position.y = -0.09; g.add(r1);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.064, 0.014), gold); r2.position.y = -0.09; g.add(r2);
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0045, 8, 20), gold); l.scale.set(1.2, 0.8, 0.5); l.position.set(s * 0.015, -0.05, 0); l.rotation.z = s * 0.5; g.add(l); }
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), gold); k.position.y = -0.054; g.add(k);
    const lp = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0025, 8, 20), gold); lp.position.y = -0.034; g.add(lp); return g;
  },
  pinecone() {
    const g = new THREE.Group(), N = 84, d = new THREE.Object3D();
    const sc = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }), N);
    const fr = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), snowM, N); const col = new THREE.Color(), r = rng(12);
    for (let i = 0; i < N; i++) {
      const t = i / N, y = -0.035 - t * 0.115, rad = 0.036 * Math.sin(Math.PI * (0.12 + t * 0.85)) ** 0.8 + 0.004, a = i * 2.39996;
      d.position.set(Math.sin(a) * rad, y, Math.cos(a) * rad); d.rotation.set(0, a, 0); d.rotateX(0.9 - t * 0.5); d.scale.set(0.014, 0.0055, 0.017 * (0.6 + 0.6 * Math.sin(Math.PI * t))); d.updateMatrix(); sc.setMatrixAt(i, d.matrix);
      sc.setColorAt(i, col.setHSL(0.07, 0.45, 0.22 + r() * 0.12));
      d.translateZ(d.scale.z * 0.9); d.scale.multiplyScalar(0.5); d.updateMatrix(); fr.setMatrixAt(i, d.matrix);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 12), new THREE.MeshStandardMaterial({ color: '#3a2212', roughness: 1 })); core.scale.set(1, 2, 1); core.position.y = -0.09;
    g.add(core, sc, fr); const lp = juteLoop(0.03, 0.008); lp.position.y = -0.012; g.add(lp); return g;
  },
  lantern() {
    const g = new THREE.Group(), L = new THREE.Group();
    const glass = regMat(new THREE.MeshPhysicalMaterial({ color: '#f3d6a0', emissive: '#ff9f3a', emissiveIntensity: 0.85, roughness: 0.65, transparent: true, opacity: 0.88, side: THREE.DoubleSide }));
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.052, 6, 1, true), glass); L.add(body);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, post = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.056, 0.004), aged); post.position.set(Math.cos(a) * 0.026, 0, Math.sin(a) * 0.026); L.add(post); }
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.033, 0.024, 6), aged); roof.position.y = 0.038; L.add(roof);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), brass); dome.position.y = 0.052; L.add(dome);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.0025, 8, 20), brass); ring.position.y = 0.066; L.add(ring);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.026, 0.014, 6), aged); base.position.y = -0.033; L.add(base);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.008, 18), brass); foot.position.y = -0.044; L.add(foot);
    for (const s of [-1, 1]) { const sc = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.002, 6, 16, Math.PI * 1.3), brass); sc.position.set(s * 0.036, 0.004, 0); sc.rotation.z = s > 0 ? -1.4 : 1.4 + Math.PI * 0.7; L.add(sc); }
    const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameMap(), color: '#ffe2a0', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); fl.scale.set(0.014, 0.028, 1); fl.position.y = 0.002; fl.userData.noPick = true; L.add(fl);
    const h = halo('#ffa64d', 0.22, 0.55); L.add(h);
    L.position.y = -0.11; g.add(L); const lp = juteLoop(0.04, 0.01); lp.position.y = -0.024; g.add(lp);
    return g;
  },
};

const protos = {};
export function buildOrnament(id) {
  if (!protos[id]) { protos[id] = B[id](); protos[id].traverse((o) => { if (o.isMesh) { o.castShadow = false; } }); }
  const g = protos[id].clone(true); g.userData.kind = id; return g;
}

// Render a painterly shop thumbnail from the real 3D ornament.
export function renderThumbnails(env, paintify, size = 200) {
  const rnd = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  rnd.setSize(size, size); rnd.outputColorSpace = THREE.SRGBColorSpace; rnd.toneMapping = THREE.ACESFilmicToneMapping;
  const sc = new THREE.Scene(); sc.environment = env;
  sc.add(new THREE.HemisphereLight('#fff4e0', '#5a4636', 1.4));
  const key = new THREE.DirectionalLight('#ffe6c4', 2.2); key.position.set(1, 1.5, 2); sc.add(key);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 10), out = {};
  for (const { id } of ORNAMENTS) {
    const o = buildOrnament(id); o.rotation.y = -0.35; o.rotation.x = 0.08; sc.add(o);
    const box = new THREE.Box3().setFromObject(o), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    const d = (Math.max(s.y, s.x) * 0.62) / Math.tan(THREE.MathUtils.degToRad(15)); cam.position.set(c.x, c.y + d * 0.08, c.z + d); cam.lookAt(c);
    rnd.render(sc, cam);
    const cv = canvas(size, size); cv.getContext('2d').drawImage(rnd.domElement, 0, 0);
    out[id] = paintify(cv, { seed: id.length * 7, big: [2.5, 6], small: [1, 3], bigDen: 300, smallDen: 70, jitter: 22, grainAmt: 0.12 }).toDataURL('image/png');
    sc.remove(o);
  }
  rnd.dispose(); rnd.forceContextLoss?.();
  return out;
}
