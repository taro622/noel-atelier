import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as P from './paint.js';
import { ORNAMENTS, buildOrnament, renderThumbnails, setGlowBoost, glowMap } from './ornaments.js';
import * as T from './tree.js';

const $ = (id) => document.getElementById(id);
const tick = () => new Promise((r) => setTimeout(r, 16));
const veil = (msg, pct) => { $('veilMsg').textContent = msg; $('veilBar').style.width = pct + '%'; };

/* ---------- toasts ---------- */
function toast(msg, ms = 2600) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; $('toasts').appendChild(t);
  while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
  setTimeout(() => { t.style.transition = 'opacity .4s'; t.style.opacity = 0; setTimeout(() => t.remove(), 400); }, ms);
}

/* ---------- state ---------- */
const S = {
  stage: 1, backdrop: 'parlor', species: 'noble', foliage: 'evergreen', pot: 'brass',
  style: 'fairy', palette: 'amber', mode: 'twinkle', garland: 'beads', studio: 0.4,
  topper: 'star', gifts: true, spin: false, shop: null, placed: [], sel: null,
  room: { key: null, img: null, place: { x: 0.36, y: 0.88, h: 0.62 }, rot: 0, shadow: 0.6, dim: 0.35 },
};
const BACKDROPS = { parlor: ['Snowy Evening Parlor Window', P.sceneParlor], atelier: ['Vintage Ornament Atelier', P.sceneAtelier], conservatory: ['Sunlit Winter Conservatory', P.sceneConservatory] };
const ROOMS = { window: ['Snowy Evening Window', P.roomSnowyWindow], fireside: ['Fireside Wooden Parlor', P.roomFireside] };
const bdURL = {}, bdThumb = {}, roomCv = {}, roomThumb = {};

/* ---------- three setup ---------- */
const view = $('view'), glc = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture; scene.environment = envTex;
const cam = new THREE.PerspectiveCamera(34, 1, 0.05, 60), cam2 = new THREE.PerspectiveCamera(24, 1, 0.05, 80);
const controls = new OrbitControls(cam, glc);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, enablePan: false, minDistance: 1.6, maxDistance: 14, maxPolarAngle: 1.62, minPolarAngle: 0.25, zoomSpeed: 0.8, rotateSpeed: 0.7 });
const hemi = new THREE.HemisphereLight('#ffeedd', '#3b2a20', 0.8); scene.add(hemi);
const key = new THREE.DirectionalLight('#ffdcb0', 1.6); key.position.set(-2.5, 4, 4); scene.add(key);
const rim = new THREE.DirectionalLight('#a9c4d4', 0.7); rim.position.set(3, 3, -4); scene.add(rim);
const treeRoot = new THREE.Group(); scene.add(treeRoot);
const shadowTex = (() => { const c = P.canvas(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(0.6, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const contact = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); contact.rotation.x = -Math.PI / 2; contact.position.y = 0.003; scene.add(contact);
const cast = []; for (let i = 0; i < 7; i++) { const l = new THREE.PointLight('#ffb050', 0, 1.6, 2); cast.push(l); treeRoot.add(l); }

const parts = { foliage: null, pot: null, lights: null, garland: null, topper: null, gifts: null, proxy: null, orn: new THREE.Group() };
treeRoot.add(parts.orn);
let prof = T.profileOf(S.species);
const swap = (k, obj) => { if (parts[k]) { treeRoot.remove(parts[k]); parts[k].traverse?.((o) => { o.geometry?.dispose?.(); }); } parts[k] = obj; if (obj) treeRoot.add(obj); };

function buildFoliage() {
  const f = T.buildFoliage(S.species, S.foliage); prof = f.P; swap('foliage', f.group);
  const px = T.buildProxy(prof); swap('proxy', px);
  buildLights(); buildGarland(); buildTopper(); S.placed.forEach(posOrn);
}
function buildPot() { swap('pot', T.buildPot(S.pot)); }
function buildLights() {
  const L = T.buildLights(S.style, S.palette, prof); parts.lights = L; swap('lightsG', L.group);
  const cols = T.PALETTES[S.palette].c;
  cast.forEach((l, i) => { const s = (i + 0.5) / cast.length, p = T.surfacePoint(prof, s * 9 + 1, 0.05 + s * 0.85, 1.05, 0.12); l.position.copy(p); l.color.set(S.palette === 'multi' ? cols[i % cols.length] : cols[0]); });
}
function buildGarland() { swap('garland', T.buildGarland(S.garland, prof)); }
function buildTopper() { swap('topper', T.buildTopper(S.topper, prof)); }
function buildGifts() { if (!parts.gifts) { parts.gifts = T.buildGifts(); treeRoot.add(parts.gifts); } parts.gifts.visible = S.gifts; }

/* ---------- ornaments ---------- */
const ORN_SCALE = 1.65;
const selRing = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color: '#ffd27a', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); selRing.scale.set(0.34, 0.34, 1); selRing.userData.noPick = true;
let uid = 0;
function posOrn(o) { o.pivot.position.copy(T.surfacePoint(prof, o.th, o.v, 1.0, 0.11)); o.pivot.rotation.y = o.th; o.swing.scale.setScalar(ORN_SCALE * o.scale); }
function addOrn(kind, th, v, scale = 1, quiet) {
  const pivot = new THREE.Object3D(), swing = new THREE.Group(), obj = buildOrnament(kind);
  swing.add(obj); pivot.add(swing); parts.orn.add(pivot);
  const o = { id: ++uid, kind, th, v, scale, pivot, swing, ph: Math.random() * 6.28 }; pivot.userData.orn = o;
  S.placed.push(o); posOrn(o); return o;
}
function removeOrn(o) { parts.orn.remove(o.pivot); S.placed = S.placed.filter((x) => x !== o); if (S.sel === o) select(null); }
function select(o) {
  S.sel = o; if (selRing.parent) selRing.parent.remove(selRing);
  if (o) { selRing.position.set(0, -0.08, 0.02); o.swing.add(selRing); $('inspName').textContent = ORNAMENTS.find((x) => x.id === o.kind).name; $('inspScale').value = o.scale; $('inspOut').textContent = Math.round(o.scale * 100) + '%'; }
  $('insp').classList.toggle('on', !!o);
}
function curated() {
  [...S.placed].forEach(removeOrn);
  const kinds = ['bauble', 'lantern', 'bow', 'snowflake', 'gingerbread', 'bell', 'candycane', 'moon', 'icicle', 'cottage', 'gift', 'pinecone', 'teddy'], N = 32;
  for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, v = 0.05 + 0.84 * (1 - Math.sqrt(1 - u)); addOrn(kinds[(i * 5) % kinds.length], i * 2.39996 + 0.4, v, 1.08 - v * 0.35); }
  select(null); toast('A curated vintage arrangement has been hung on the tree');
}

/* ---------- framing ---------- */
const topExtra = () => (S.topper === 'none' ? 0.05 : S.topper === 'snowflake' ? 0.55 : 0.42);
const totalH = () => prof.yTop + topExtra();
const footR = () => Math.max(prof.R, S.gifts ? 1.25 : 0, S.pot === 'plaid' ? 1.1 : 0.45);
function frame(animate = false) {
  const w = view.clientWidth, h = view.clientHeight, a = w / h, H = totalH(), cy = H / 2, half = (cam.fov * Math.PI) / 360;
  const dV = ((H / 2) * 1.2) / Math.tan(half) + footR() * 0.6, dW = (footR() * 1.25) / (Math.tan(half) * a) + footR() * 0.5, d = Math.max(dV, dW);
  cam.position.set(0, cy + d * 0.1, d); controls.target.set(0, cy, 0); controls.update();
}

/* ---------- resize / layout ---------- */
let vw = 0, vh = 0;
function layout() {
  vw = view.clientWidth; vh = view.clientHeight;
  if (S.stage === 1) {
    Object.assign(glc.style, { left: '0', top: '0', width: '100%', height: '100%' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(vw, vh, false); cam.aspect = vw / vh; cam.updateProjectionMatrix();
  } else layoutRoom();
}
new ResizeObserver(() => { const w0 = vw; layout(); if (S.stage === 1 && !w0) frame(); }).observe(view);

/* ---------- picking ---------- */
const ray = new THREE.Raycaster(); ray.camera = cam; 
const ndc = (e) => { const r = glc.getBoundingClientRect(); return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
function hitOrn(e) {
  ray.setFromCamera(ndc(e), cam);
  const hits = ray.intersectObjects(parts.orn.children, true).filter((h) => !h.object.userData.noPick && !h.object.isSprite && !h.object.isPoints);
  for (const h of hits) { let o = h.object; while (o && !o.userData.orn) o = o.parent; if (o) return o.userData.orn; }
  return null;
}
function hitTree(e) {
  ray.setFromCamera(ndc(e), cam); treeRoot.updateMatrixWorld();
  const h = ray.intersectObject(parts.proxy, false)[0]; if (!h) return null;
  const p = treeRoot.worldToLocal(h.point.clone());
  return { th: Math.atan2(p.x, p.z), v: Math.min(0.94, Math.max(0.02, (p.y - prof.y0) / prof.H)) };
}
let down = null, drag = null;
view.addEventListener('pointerdown', (e) => {
  if (S.stage !== 1 || e.target !== glc || e.button !== 0) return;
  const o = hitOrn(e);
  if (o) { e.stopPropagation(); drag = o; select(o); glc.setPointerCapture(e.pointerId); glc.style.cursor = 'grabbing'; return; }
  down = { x: e.clientX, y: e.clientY };
}, true);
glc.addEventListener('pointermove', (e) => {
  if (S.stage !== 1) return;
  if (drag) { const t = hitTree(e); if (t) { drag.th = t.th; drag.v = t.v; posOrn(drag); } return; }
  if (!e.buttons) glc.style.cursor = hitOrn(e) ? 'pointer' : S.shop ? 'copy' : 'grab';
});
window.addEventListener('pointerup', (e) => {
  if (S.stage !== 1) return;
  if (drag) { drag = null; glc.style.cursor = 'pointer'; return; }
  if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
  if (moved > 6 || e.target !== glc) return;
  if (S.shop) { const t = hitTree(e); if (t) { const o = addOrn(S.shop, t.th, t.v); select(null); toast(`${ORNAMENTS.find((x) => x.id === o.kind).name} hung on the tree`, 1600); } else toast('Click on the branches to hang it', 1600); }
  else select(null);
});

/* ---------- UI: options ---------- */
function chips(el, items, keyName, onPick) {
  el.dataset.key = keyName;
  el.innerHTML = items.map((it) => `<button class="opt${it.img ? ' bd' : ''}${it.wide ? ' wide' : ''}" data-k="${it.k}">${it.img ? `<img src="${it.img}" alt="">` : it.sw ? `<span class="sw" style="background:${it.sw}"></span>` : ''}<span><b>${it.label}</b>${it.note ? `<small>${it.note}</small>` : ''}</span></button>`).join('');
  el.addEventListener('click', (e) => { const b = e.target.closest('.opt'); if (b) { onPick(b.dataset.k); refresh(); } });
}
function refresh() {
  document.querySelectorAll('.opts[data-key]').forEach((el) => { const v = el.dataset.key === 'room' ? S.room.key : S[el.dataset.key]; el.querySelectorAll('.opt').forEach((b) => b.classList.toggle('on', b.dataset.k === v)); });
  $('giftsT').classList.toggle('on', S.gifts); $('bSpin').classList.toggle('on', S.spin);
  document.querySelectorAll('.card').forEach((c) => c.classList.toggle('on', c.dataset.k === S.shop));
  $('selBanner').classList.toggle('on', !!S.shop && S.stage === 1); if (S.shop) $('selName').textContent = 'Hanging: ' + ORNAMENTS.find((x) => x.id === S.shop).name;
}
const swatchOf = { brass: 'linear-gradient(135deg,#e0c070,#8a6a2a)', wicker: 'repeating-linear-gradient(45deg,#a07a45 0 4px,#d1aa6c 4px 8px)', plaid: 'repeating-linear-gradient(0deg,#8e2430 0 6px,#24382e 6px 9px,#8e2430 9px 14px,#e9dcc0 14px 15px)', cross: 'linear-gradient(90deg,#7a5233,#a8784e)' };
function buildUI() {
  chips($('oBackdrop'), Object.entries(BACKDROPS).map(([k, [l]]) => ({ k, label: l, img: bdThumb[k] })), 'backdrop', (k) => { S.backdrop = k; $('backdrop').src = bdURL[k]; toast(BACKDROPS[k][0]); });
  chips($('oSpecies'), Object.entries(T.SPECIES).map(([k, s]) => ({ k, label: s.name, note: s.note })), 'species', (k) => { if (S.species === k) return; S.species = k; buildFoliage(); frame(); });
  chips($('oFoliage'), Object.entries(T.FOLIAGE).map(([k, f]) => ({ k, label: f.name, sw: f.sw })), 'foliage', (k) => { if (S.foliage === k) return; S.foliage = k; buildFoliage(); });
  chips($('oPot'), Object.entries(T.POTS).map(([k, l]) => ({ k, label: l, sw: swatchOf[k] })), 'pot', (k) => { S.pot = k; buildPot(); });
  chips($('oStyle'), Object.entries(T.LIGHT_STYLES).map(([k, l]) => ({ k, label: l })), 'style', (k) => { S.style = k; if (k !== 'none' && S.mode === 'off') S.mode = 'steady'; buildLights(); });
  chips($('oPalette'), Object.entries(T.PALETTES).map(([k, p]) => ({ k, label: p.name, sw: p.c.length > 3 ? `conic-gradient(${p.c.join(',')},${p.c[0]})` : p.c[0] })), 'palette', (k) => {
    S.palette = k; let msg = T.PALETTES[k].name + ' lights';
    if (S.style === 'none') { S.style = 'fairy'; msg += ' — string lights switched on'; } if (S.mode === 'off') { S.mode = 'steady'; msg += ' — lights switched on'; }
    buildLights(); toast(msg);
  });
  chips($('oMode'), Object.entries(T.MODES).map(([k, l]) => ({ k, label: l })), 'mode', (k) => { S.mode = k; });
  chips($('oGarland'), Object.entries(T.GARLANDS).map(([k, l]) => ({ k, label: l, wide: true })), 'garland', (k) => { S.garland = k; buildGarland(); });
  chips($('oTopper'), Object.entries(T.TOPPERS).map(([k, l]) => ({ k, label: l, wide: k === 'none' })), 'topper', (k) => { S.topper = k; buildTopper(); });
  chips($('oRoom'), Object.entries(ROOMS).map(([k, [l]]) => ({ k, label: l, img: roomThumb[k] })), 'room', (k) => useRoom(k));
  document.querySelectorAll('.tabs button').forEach((b) => (b.onclick = () => { document.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('on', x === b)); document.querySelectorAll('#s1 .pane').forEach((p) => p.classList.toggle('on', p.id === b.dataset.tab)); }));
  $('giftsT').onclick = () => { S.gifts = !S.gifts; buildGifts(); refresh(); toast(S.gifts ? 'Vintage gifts placed under the tree' : 'Gifts tucked away'); };
  const st = () => { S.studio = +$('studio').value; $('studioOut').textContent = S.studio < 0.34 ? 'Cozy Evening' : S.studio < 0.67 ? 'Warm Glow' : 'Sunlit Studio'; applyStudio(); };
  $('studio').oninput = st; st();
  $('bCurated').onclick = curated;
  $('bUndo').onclick = () => { const o = S.placed[S.placed.length - 1]; if (o) { removeOrn(o); toast('Removed the last ornament', 1400); } else toast('Nothing to undo', 1400); };
  $('bClear').onclick = () => { if (!S.placed.length) return toast('The tree is already bare', 1400); [...S.placed].forEach(removeOrn); toast('All ornaments cleared'); };
  $('bSpin').onclick = () => { S.spin = !S.spin; refresh(); };
  $('bReset').onclick = () => { treeRoot.rotation.y = 0; frame(); };
  $('selCancel').onclick = () => { S.shop = null; refresh(); };
  $('inspX').onclick = () => select(null);
  $('inspScale').oninput = (e) => { if (!S.sel) return; S.sel.scale = +e.target.value; $('inspOut').textContent = Math.round(S.sel.scale * 100) + '%'; posOrn(S.sel); };
  $('inspRemove').onclick = () => { if (S.sel) { removeOrn(S.sel); toast('Ornament removed', 1400); } };
  $('step1').onclick = () => setStage(1); $('step2').onclick = () => setStage(2); $('back').onclick = () => setStage(1);
  $('upload').onclick = () => $('file').click();
  $('file').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { const url = URL.createObjectURL(f), img = new Image(); img.src = url; await img.decode(); S.room.img = img; S.room.key = 'upload'; S.room.place = { x: 0.5, y: 0.9, h: 0.6 }; syncRoomSliders(); refresh(); layoutRoom(); toast('Room photo loaded — drag the tree onto your floor'); }
    catch { toast('That file could not be opened as an image'); }
    e.target.value = '';
  };
  const rs = (id, fn) => ($(id).oninput = (e) => { fn(+e.target.value); syncRoomSliders(); layoutRoom(); });
  rs('rH', (v) => (S.room.place.h = v)); rs('rRot', (v) => (S.room.rot = v)); rs('rSh', (v) => (S.room.shadow = v)); rs('rDim', (v) => (S.room.dim = v));
  $('save').onclick = exportPNG;
  $('modalClose').onclick = () => $('modal').classList.remove('on');
  $('modal').onclick = (e) => { if (e.target === $('modal')) $('modal').classList.remove('on'); };
  syncRoomSliders(); refresh();
}
function applyStudio() {
  const v = S.studio; hemi.intensity = 0.35 + 1.1 * v; key.intensity = 0.6 + 2.2 * v; rim.intensity = 0.3 + 0.6 * v;
  $('backdrop').style.filter = `brightness(${0.6 + 0.55 * v}) saturate(${0.9 + 0.2 * v})`;
}
function buildShop(thumbs) {
  $('shop').innerHTML = ORNAMENTS.map((o) => `<button class="card" data-k="${o.id}"><img src="${thumbs[o.id]}" alt=""><span>${o.name}</span></button>`).join('');
  $('shop').onclick = (e) => { const c = e.target.closest('.card'); if (!c) return; S.shop = S.shop === c.dataset.k ? null : c.dataset.k; refresh(); if (S.shop) toast(`Selected ${ORNAMENTS.find((x) => x.id === S.shop).name} — click the tree to hang it`); };
}

/* ---------- stage 2: room ---------- */
const roomC = $('room'), rctx = roomC.getContext('2d');
let imgRect = { x: 0, y: 0, w: 1, h: 1 }, box = { l: 0, t: 0, w: 1, h: 1 }, geo2 = null, savedRot = 0;
function syncRoomSliders() {
  const R = S.room; $('rH').value = R.place.h; $('rRot').value = R.rot; $('rSh').value = R.shadow; $('rDim').value = R.dim;
  $('rHo').textContent = Math.round(R.place.h * 100) + '%'; $('rRoto').textContent = (R.rot > 0 ? '+' : '') + R.rot + '°'; $('rSho').textContent = Math.round(R.shadow * 100) + '%'; $('rDimo').textContent = Math.round(R.dim * 100) + '%';
}
function useRoom(k) {
  if (!roomCv[k]) roomCv[k] = ROOMS[k][1]();
  S.room.key = k; S.room.img = roomCv[k]; S.room.place = k === 'window' ? { x: 0.36, y: 0.88, h: 0.66 } : { x: 0.4, y: 0.89, h: 0.68 }; syncRoomSliders(); layoutRoom();
}
// Stage-2 framing in tangent space: the frustum is sized from the real footprint, so gifts and
// skirt nearest the camera (which project lower than the ground centre) are never clipped.
function treeGeo2() {
  const H = totalH(), F = footR() + 0.2, d = H * 3, cy = H * 0.5;
  const tUp = (H * 1.04 - cy) / d, tDown = (cy + 0.02) / (d - F) * 1.04, tW = (F * 1.04) / (d - F * 0.75);
  const tSum = tUp + tDown;
  return { H, d, cy, tUp, tDown, tW, tSum, aspect: (2 * tW) / tSum, fb: (tDown - cy / d) / tSum };
}
function placeIn(rect) {
  const g = geo2, p = S.room.place, bh = p.h * rect.h, bw = bh * g.aspect, bx = rect.x + p.x * rect.w, by = rect.y + p.y * rect.h, k = bh / (g.d * g.tSum);
  return { l: bx - bw / 2, t: by - bh * (1 - g.fb), w: bw, h: bh, bx, by, treePx: prof.yTop * k, rPx: Math.max(prof.R * 0.85, S.pot === 'plaid' ? 1.05 : 0.45, S.gifts ? 1.15 : 0) * k };
}
function drawRoom(ctx, rect, b) {
  const R = S.room;
  ctx.drawImage(R.img, rect.x, rect.y, rect.w, rect.h);
  ctx.save(); ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, rect.h); ctx.clip();
  if (R.dim > 0) {
    ctx.fillStyle = `rgba(10,14,32,${0.62 * R.dim})`; ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    const cx = b.bx, cy = b.by - b.treePx * 0.45, rr = b.treePx * 1.0;
    ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr);
    g.addColorStop(0, `rgba(255,170,80,${0.34 * R.dim})`); g.addColorStop(0.5, `rgba(255,140,60,${0.14 * R.dim})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (R.shadow > 0) {
    ctx.save(); ctx.translate(b.bx, b.by); ctx.scale(1, 0.22);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, b.rPx * 1.15); g.addColorStop(0, `rgba(0,0,0,${0.85 * R.shadow})`); g.addColorStop(0.55, `rgba(0,0,0,${0.45 * R.shadow})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, b.rPx * 1.15, 0, 6.283); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}
function setCam2(g) {
  const n = 0.05; cam2.position.set(0, g.cy, g.d); cam2.lookAt(0, g.cy, 0); cam2.updateMatrixWorld();
  cam2.projectionMatrix.makePerspective(-g.tW * n, g.tW * n, g.tUp * n, -g.tDown * n, n, 80); cam2.projectionMatrixInverse.copy(cam2.projectionMatrix).invert();
}
function layoutRoom() {
  if (S.stage !== 2 || !S.room.img) return;
  vw = view.clientWidth; vh = view.clientHeight; const dpr = Math.min(devicePixelRatio, 2);
  roomC.width = vw * dpr; roomC.height = vh * dpr;
  const iw = S.room.img.width, ih = S.room.img.height, s = Math.min(vw / iw, vh / ih);
  imgRect = { w: iw * s, h: ih * s, x: (vw - iw * s) / 2, y: (vh - ih * s) / 2 };
  geo2 = treeGeo2(); const b = placeIn(imgRect); box = b;
  rctx.setTransform(dpr, 0, 0, dpr, 0, 0); rctx.fillStyle = '#14110d'; rctx.fillRect(0, 0, vw, vh); drawRoom(rctx, imgRect, b);
  Object.assign(glc.style, { left: b.l + 'px', top: b.t + 'px', width: b.w + 'px', height: b.h + 'px' });
  renderer.setPixelRatio(dpr); renderer.setSize(Math.max(1, Math.round(b.w)), Math.max(1, Math.round(b.h)), false);
  setCam2(geo2); treeRoot.rotation.y = THREE.MathUtils.degToRad(S.room.rot);
  setGlowBoost(1 + 1.3 * S.room.dim);
}
function setStage(n) {
  if (S.stage === n) return;
  S.stage = n; document.body.classList.toggle('stage2', n === 2);
  $('step1').classList.toggle('on', n === 1); $('step2').classList.toggle('on', n === 2);
  $('s1').style.display = n === 1 ? '' : 'none'; $('s2').classList.toggle('on', n === 2);
  $('backdrop').style.opacity = n === 1 ? 1 : 0; roomC.style.display = n === 2 ? 'block' : 'none';
  $('toolbar').style.display = n === 1 ? '' : 'none'; contact.visible = n === 1; controls.enabled = n === 1;
  select(null); refresh();
  if (n === 2) {
    savedRot = treeRoot.rotation.y; S.room.rot = Math.round(((THREE.MathUtils.radToDeg(savedRot) + 540) % 360) - 180); syncRoomSliders();
    if (!S.room.img) useRoom('window'); else layoutRoom();
    toast('Drag the tree to stand it on your floor');
  } else { treeRoot.rotation.y = savedRot; layout(); applyStudio(); }
}
// drag tree in stage 2
let d2 = null;
glc.addEventListener('pointerdown', (e) => { if (S.stage !== 2) return; d2 = { x: e.clientX, y: e.clientY, p: { ...S.room.place } }; glc.setPointerCapture(e.pointerId); glc.classList.add('drag'); });
glc.addEventListener('pointermove', (e) => { if (S.stage !== 2 || !d2) return; S.room.place.x = d2.p.x + (e.clientX - d2.x) / imgRect.w; S.room.place.y = Math.min(1.05, Math.max(0.05, d2.p.y + (e.clientY - d2.y) / imgRect.h)); layoutRoom(); });
glc.addEventListener('pointerup', () => { d2 = null; glc.classList.remove('drag'); });
glc.addEventListener('wheel', (e) => { if (S.stage !== 2) return; e.preventDefault(); S.room.place.h = Math.min(1.2, Math.max(0.15, S.room.place.h * (e.deltaY > 0 ? 0.95 : 1.05))); syncRoomSliders(); layoutRoom(); }, { passive: false });

/* ---------- export ---------- */
let lastBlob = null;
const dlP = window.claude?.use ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null);
async function saveBlob(blob, name) {
  const dl = await Promise.race([dlP, new Promise((r) => setTimeout(() => r(null), 2500))]);
  if (dl) {
    try { await dl.save({ filename: name, data: blob }); return 'saved'; }
    catch (err) { if (err?.code === 'declined') return 'declined'; if (err?.code === 'rate_limited') return 'busy'; console.warn('downloads', err); }
  }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); return 'saved'; } catch { return 'fail'; }
}
const saveMsg = { saved: 'Keepsake PNG saved to your downloads', declined: 'Download cancelled — you can save it from the preview', busy: 'A save is already open — try again in a moment', fail: 'Right-click the picture to save it' };
async function exportPNG() {
  if (!S.room.img) return toast('Choose a room first');
  toast('Composing your keepsake…', 1800); await tick();
  const img = S.room.img, sc = Math.min(1, 3000 / Math.max(img.width, img.height)), W = Math.round(img.width * sc), H = Math.round(img.height * sc);
  const out = P.canvas(W, H), ctx = out.getContext('2d'), rect = { x: 0, y: 0, w: W, h: H }, b = placeIn(rect);
  drawRoom(ctx, rect, b);
  const rh = Math.min(2048, Math.round(b.h)), rw = Math.round(rh * (b.w / b.h));
  renderer.setPixelRatio(1); renderer.setSize(rw, rh, false); setCam2(geo2); renderer.render(scene, cam2);
  ctx.drawImage(glc, b.l, b.t, b.w, b.h);
  layoutRoom();
  const blob = await new Promise((r) => out.toBlob(r, 'image/png')); lastBlob = blob;
  $('modalImg').src = URL.createObjectURL(blob); $('modal').classList.add('on');
  toast(saveMsg[await saveBlob(blob, 'noel-atelier-keepsake.png')]);
}
$('modalSave').onclick = async () => { if (lastBlob) toast(saveMsg[await saveBlob(lastBlob, 'noel-atelier-keepsake.png')]); };

/* ---------- loop ---------- */
const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if (S.stage === 1) { if (S.spin && !drag) treeRoot.rotation.y += dt * 0.35; controls.update(); setGlowBoost(1.35 - 0.5 * S.studio); }
  const boost = S.stage === 2 ? 1 + 1.2 * S.room.dim : 1.3 - 0.45 * S.studio;
  const k = parts.lights && S.style !== 'none' ? parts.lights.update(t, S.mode, boost) : 0;
  cast.forEach((l, i) => (l.intensity = S.style === 'none' ? 0 : k * 0.35 * boost * (S.mode === 'flicker' ? 0.85 + 0.15 * Math.sin(t * 11 + i) : 1)));
  for (const o of S.placed) { o.swing.rotation.z = Math.sin(t * 1.3 + o.ph) * 0.07; o.swing.rotation.x = Math.sin(t * 1.05 + o.ph * 1.7) * 0.045; }
  if (S.sel) selRing.material.opacity = 0.4 + 0.2 * Math.sin(t * 4);
  renderer.render(scene, S.stage === 1 ? cam : cam2);
}

/* ---------- boot ---------- */
(async function boot() {
  try {
    const keys = Object.keys(BACKDROPS);
    for (let i = 0; i < keys.length; i++) {
      veil(['Mixing the oil paints…', 'Stretching the canvas…', 'Glazing the winter light…'][i], 10 + i * 20); await tick();
      const k = keys[i], cv = P.paintify(BACKDROPS[k][1](), { seed: i + 3 }); bdURL[k] = cv.toDataURL('image/jpeg', 0.9);
      const th = P.canvas(240, 150); th.getContext('2d').drawImage(cv, 0, 0, 240, 150); bdThumb[k] = th.toDataURL('image/jpeg', 0.85);
      if (k === S.backdrop) $('backdrop').src = bdURL[k];
    }
    veil('Painting the ornaments…', 70); await tick();
    const thumbs = renderThumbnails(envTex, P.paintify);
    veil('Sketching the sample rooms…', 80); await tick();
    for (const k of Object.keys(ROOMS)) { const raw = ROOMS[k][1](); roomCv[k] = P.paintify(raw, { seed: 9 }); const th = P.canvas(240, 165); th.getContext('2d').drawImage(roomCv[k], 0, 0, 240, 165); roomThumb[k] = th.toDataURL('image/jpeg', 0.85); }
    veil('Growing the fir…', 90); await tick();
    buildFoliage(); buildPot(); buildGifts();
    buildShop(thumbs); buildUI(); layout(); frame(); loop();
    $('veil').style.opacity = 0; setTimeout(() => $('veil').remove(), 600);
    setTimeout(() => toast('Drag to turn the tree · scroll to zoom · open Ornaments to decorate', 4200), 700);
  } catch (err) { console.error(err); veil('Something went wrong: ' + err.message, 100); }
})();
