import * as THREE from 'three';
import Lenis from 'lenis';
import { animate } from 'motion';
import { startAvatar } from './avatar.js';
import { N, shapes, frozen } from './shapes.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (x) => Math.min(1, Math.max(0, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

/* ---------- Text set-up: headings are cut into letters that can slide ---------- */
const split = (el, by = '') => {
  const words = el.textContent.trim().split(/[ \n]+/); let n = 0;
  el.innerHTML = words.map((w) => `<span class="w">${by === 'word' ? `<i style="--n:${n++ * 3}">${w}</i>` : [...w].map((c) => `<i style="--n:${n++}">${c}</i>`).join('')}</span>`).join(' ');
};
$$('.state').forEach((el) => split(el));
$$('.hisaab h2,.mini h2,.contact h2').forEach((h) => { h.setAttribute('aria-label', h.textContent); split(h); h.innerHTML = `<span aria-hidden="true">${h.innerHTML}</span>`; });
$$('.big').forEach((el) => split(el, 'word'));
$$('.foot,.side,.copy,.next,.ask,.mail,.contact .go').forEach((el) => el.classList.add('fade'));
$$('.row').forEach((r) => { [...r.children].forEach((li) => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); r.append(c); }); r.classList.add('fade-row'); });
// The name: capitals that grow out from the middle and stretch towards the pointer.
const letters = $$('.line').flatMap((l) => { l.innerHTML = [...l.textContent].map((c) => `<i><b>${c}</b></i>`).join(''); return [...l.children].map((el, n) => ({ el, n, top: l.classList.contains('a'), h: 0, v: 0, x: 0, delay: 0 })); });
const name3 = { cap: 100, base: 200 };
function fitName() {
  const h1 = $('h1'), a = $('.line.a'), b = $('.line.b'), pad = parseFloat(getComputedStyle(b).left), w = document.documentElement.clientWidth;
  h1.style.fontSize = '100px';
  const c = document.createElement('canvas').getContext('2d'); c.font = '200px "Gasoek One"'; const m = c.measureText('H'), H = innerHeight, menuBox = menuButton.getBoundingClientRect();
  // As wide as the screen allows, but never so big that the letters would have to be squashed.
  // On a phone held sideways, the first line also has to end before the menu button.
  const beside = !tall && H < 560 ? (100 * (menuBox.left - 14 - w / 2)) / (a.offsetWidth - b.offsetWidth / 2) : Infinity;
  const most = H * (tall ? 0.2 : 0.235), F = Math.min(beside, (100 * (w - pad * 2)) / b.offsetWidth, (most / m.actualBoundingBoxAscent) * 200), k = F / 200, cap = m.actualBoundingBoxAscent * k;
  h1.style.fontSize = F + 'px';
  h1.style.setProperty('--cap', cap + 'px'); h1.style.setProperty('--drop', cap / 2 - ((m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2) * k + 'px');
  name3.cap = cap; name3.base = Math.min(most, cap * 2.6);
  // One line hugs the top, the other the bottom; the avatar stands between them.
  const left = (w - b.offsetWidth) / 2, under = left + a.offsetWidth > menuBox.left - 12, foot = tall ? H - $('.foot').offsetTop : 0;
  name3.top = under ? menuBox.bottom + 12 : Math.max(18, H * 0.03); name3.bottom = tall ? foot + 14 : Math.max(18, H * 0.03);
  h1.style.setProperty('--left', left + 'px'); h1.style.setProperty('--top', name3.top + 'px'); h1.style.setProperty('--bottom', name3.bottom + 'px');
  letters.forEach((l) => { const q = l.el.getBoundingClientRect(); l.x = q.x + q.width / 2; });
}
function stretchName(on, t, dt) {
  // Let the graphics chip stretch finished letters. Tall phone letters are redrawn while they stand, to stay sharp.
  const layer = !on || name3.base / name3.cap < 1.15 ? 'transform' : 'auto';
  if (layer !== name3.layer) { name3.layer = layer; letters.forEach((l) => { l.el.style.willChange = layer; }); }
  letters.forEach((l) => {
    const near = calm || pointer.x > 90 ? 0 : Math.exp(-(((l.x - (pointer.nx + 0.5) * innerWidth) / (innerWidth * 0.11)) ** 2)), side = (pointer.ny > 0) === l.top ? 1 : 0.35;
    const goal = on && (calm || t > l.delay) ? 1 + (calm ? 0 : 0.045 * Math.sin(t * 1.5 + l.n * 0.8 + (l.top ? 0 : 1.5)) + near * side * 0.13) : 0;
    if (calm) l.h = goal; else { l.v += ((goal - l.h) * (on ? 70 : 110) - l.v * (on ? 13 : 21)) * dt; l.h += l.v * dt; }
    l.el.style.visibility = l.h < 0.03 ? 'hidden' : '';
    l.el.style.transform = `scaleY(${Math.max(0, (l.h * name3.base) / name3.cap).toFixed(4)})`;
  });
}

/* ---------- Scenes ---------- */
const menu = $('.menu'), menuButton = $('button', menu), sheet = $('.sheet');
// The marbles use the avatar's own lights: amber, silver, blue and violet.
const amber = '#ffa560', silver = '#dfe7ec', blue = '#5468ff', violet = '#9478ff', sand = '#ffc48a';
const colours = {
  cloud: [amber, blue, silver, violet], sort: [amber, silver, blue, violet],
  abacus: [amber, '#8fa0ff', silver, violet, '#b9c3cd', '#7f8899'], walker: ['#7487ff', silver, '#4350c4', '#9aa3b8'],
  truck: [violet, amber, silver, '#6a60b0', '#c3b3ff'], signal: ['#6a5fb8', '#2a2547', '#ff5a36', amber, '#7fe0b0', silver], team: ['#8c82ab', sand, amber],
  cap: [violet, '#c3b3ff', amber], flask: [silver, amber, amber, sand], ship: [amber, silver, sand, blue],
  belts: [silver, blue, amber, violet], face: [violet, '#0b0a12', '#ffffff'],
};
const scenes = $$('.scene').map((el) => {
  const s = getComputedStyle(el), name = el.dataset.scene;
  return { el, pin: $('.pin', el), name, bg: s.getPropertyValue('--bg').trim(), ink: s.getPropertyValue('--ink').trim(), glow: s.getPropertyValue('--glow').trim(), edge: s.getPropertyValue('--edge').trim(), tints: colours[name].map((c) => new THREE.Color(c)) };
});
const hot = new THREE.Color('#ff5a36');
let W = 16, tall = false, tops = [], vh = innerHeight, active = -1, since = 0;

// How each object stands: largest size, resting turn, tilt towards you, floor shadow (width, height).
const stance = {
  face: [2.5, 0, 0, 1.3, -1.35],
  abacus: [2.9, -0.4, 0.12, 1.9, -1.25], walker: [3.45, -0.5, 0.06, 1.2, -1.07], truck: [3, -0.4, 0.16, 2.1, -0.84], signal: [2.9, -0.4, 0.06, 0.9, -1.06],
  team: [2.75, -0.16, 0.05], cap: [2.85, 0.35, 0.5, 1.5, -1], flask: [2.9, 0, 0.12, 1.3, -1.05], ship: [3, -0.25, 0.12],
};
const EYE = 5 / Math.tan((14 * Math.PI) / 180), o = { x: 0, y: 0, z: 0, r: 0, c: 0, k: 0 }, v = { walk: 0, lookX: 0, lookY: 0 };
// How much room an object takes at size 1, over all of its movement.
function reach(name) {
  const [, turn, tilt, , floor = 0] = stance[name], e = { l: 0, r: 0, t: 0, b: floor ? floor - 0.12 : 0 }, sway = name === 'cap' ? 0.45 : name === 'face' ? 0 : 0.18;
  for (const p of name === 'abacus' ? [0.02, 0.2] : name === 'walker' ? [0, 0.1] : [0.02, 0.2, 0.35, 0.5, 0.65, 0.8, 1]) for (const yaw of [turn - sway, turn, turn + sway]) {
    v.walk = p * 16 + yaw * 9;
    for (let i = 0; i < N; i++) {
      shapes[name](o, i, p, p * 7, v); if (o.r < 0.01) continue;
      const x = o.x * Math.cos(yaw) + o.z * Math.sin(yaw), z = o.z * Math.cos(yaw) - o.x * Math.sin(yaw), y = o.y * Math.cos(tilt) - z * Math.sin(tilt), q = EYE / (EYE - (z * Math.cos(tilt) + o.y * Math.sin(tilt)) * 2.6);
      e.l = Math.min(e.l, (x - o.r) * q); e.r = Math.max(e.r, (x + o.r) * q); e.t = Math.max(e.t, (y + o.r) * q); e.b = Math.min(e.b, (y - o.r) * q);
    }
  }
  return e;
}
const room = Object.fromEntries(Object.keys(stance).map((n) => [n, reach(n)]));
let spots = {};
const faces = {}; // where the avatar stands, in pixels
const spot = (name) => ({ ...spots[name] });

// Measure the space the words leave free on this screen, and fit each object inside it.
function layout() {
  const w = document.documentElement.clientWidth, px = 10 / vh, pad = $('.line.a').offsetLeft, menuEnd = menuButton.getBoundingClientRect().bottom, gap = tall ? 14 : Math.max(20, w * 0.025);
  const box = (el) => ({ x: el.offsetLeft, y: el.offsetTop, r: el.offsetLeft + el.offsetWidth, b: el.offsetTop + el.offsetHeight });
  const place = (name, L, T, R, B) => {
    const e = room[name], [most, turn, tilt, sw = 0, sh = 0] = stance[name], s = Math.max(0.3, Math.min(most, ((R - L) * px) / (e.r - e.l), ((B - T) * px) / (e.t - e.b)));
    return { x: ((L + R) / 2 - w / 2) * px - ((e.l + e.r) / 2) * s, y: (vh / 2 - (T + B) / 2) * px - ((e.t + e.b) / 2) * s, s, turn, tilt, sw, sh };
  };
  spots = { sort: { x: 0, y: 0, s: 1, turn: 0, tilt: 0, sw: 0, sh: 0 }, belts: { x: 0, y: 0, s: 1, turn: 0, tilt: 0, sw: 0, sh: 0 } };
  for (const { pin, name } of scenes) {
    if (name === 'cloud') {
      // Big and central, with hair and chin just touching the two lines.
      const lap = tall ? 0 : vh * 0.035, T = name3.top + name3.base - lap, B = vh - name3.bottom - name3.base + lap, h = Math.min(B - T - (tall ? 20 : 0), (w - pad * 2) * (tall ? 1 : 0.5) * 1.101);
      faces.cloud = { x: w / 2, y: (T + B) / 2, h }; spots.cloud = { x: 0, y: (vh / 2 - (T + B) / 2) * px, s: 1, turn: 0, tilt: 0, sw: 0, sh: 0 };
    } else if (name === 'sort') {
      const top = box($('.top', pin)), bottom = box($('.bottom', pin)), f = parseFloat(getComputedStyle($('.top', pin)).fontSize), T = top.b + f * 0.24 + 6, B = bottom.y - f * 0.06 - 6, bw = w - pad * 2;
      let best = [0, 42]; for (const c of [15, 20, 21, 28, 30, 35, 42, 60, 70]) { const g = Math.min(bw / c, (B - T) / (N / c)); if (g > best[0]) best = [g, c]; }
      v.cols = best[1]; v.gap = best[0] * px; v.w = (bw - 24) * px; v.h = (B - T - 24) * px; spots.sort.y = (vh / 2 - (T + B) / 2) * px;
    } else if (name === 'belts') {
      const q = $$('.row', pin).map(box), f = parseFloat(getComputedStyle($('.row', pin)).fontSize); v.lanes = [0, 1].map((k) => (vh / 2 - (q[k].b + f * 0.12 + q[k + 1].y) / 2) * px);
    } else {
      const h = $('h2', pin), title = box(h), f = parseFloat(getComputedStyle(h).fontSize), text = box($('.side,.copy,.ask', pin)), low = name === 'face' && !tall ? $('.mail', pin).offsetTop - 14 : vh - 26;
      const area = tall ? [pad, title.b + f * 0.2 + 10, w - pad, text.y - 14] : [Math.max(title.r, text.r) + gap, menuEnd + 10, w - pad, low];
      spots[name] = place(name, ...area);
      if (name === 'abacus') {
        // The app screen takes the same space, with a line of marbles under it.
        const [L, T, R, B] = area, el = $('.screen', pin), iw = Math.min(R - L, ((B - T) * (tall ? 0.86 : 0.84)) / 0.672, vh * 1.05), ih = iw * 0.672, y = (T + B) / 2 - ih / 2 - 8, x = tall ? (L + R) / 2 - iw / 2 : R - iw;
        Object.assign(el.style, { left: x + 'px', top: y + 'px', width: iw + 'px', right: 'auto', translate: 'none', maxWidth: 'none' });
        const s2 = (iw * px) / 2 / 1.42; spots.floor = { x: (x + iw / 2 - w / 2) * px, y: (vh / 2 - (y + ih)) * px - 0.05 + 0.95 * s2, s: s2, turn: 0, tilt: 0.05, sw: 0, sh: 0 };
      }
    }
  }
}

// The avatar stands on the first screen.
const avatar = $('.avatar'), wake = startAvatar($('.wobble')); let avatarAt = '';
function showAvatar(name) {
  const at = faces[name], on = name === 'cloud';
  if (on) {
    const w = (at.h * 1195) / 1316;
    Object.assign(avatar.style, { width: w + 'px', left: at.x - w / 2 + 'px', top: at.y - at.h / 2 + 'px' });
  }
  if (name === avatarAt || (!on && !avatarAt)) return;
  const first = !avatarAt; avatarAt = on ? name : '';
  if (on) { avatar.style.visibility = 'visible'; wake?.(true); if (!calm) animate(avatar, { opacity: [0, 1], scale: [0.5, 1], y: [60, 0], rotate: [-10, 0] }, { type: 'spring', stiffness: 85, damping: 13, delay: first ? 0.45 : 0.35, opacity: { duration: 0.4, delay: 0.35 } }); else avatar.style.opacity = 1; }
  else { const end = () => { if (!avatarAt) { avatar.style.visibility = 'hidden'; wake?.(false); } }; if (calm) end(); else animate(avatar, { opacity: 0, scale: 0.7, y: 30 }, { duration: 0.45, ease: [0.55, 0, 0.75, 0.2] }).finished.then(end); }
}

const paint = $('#paint');
function show(i) {
  const first = active < 0, now = scenes[i]; active = i; since = 0;
  scenes.forEach((s, n) => s.pin.classList.toggle('on', n === i)); showAvatar(now.name);
  document.documentElement.style.setProperty('--mink', now.ink); document.documentElement.style.setProperty('--mbg', now.bg);
  // The light of the next scene fades up where the marbles are heading, and settles into place.
  const el = document.createElement('i'), at = spot(now.name), x = clamp(0.5 + (at.x ?? 0) / W, 0.1, 0.9) * 100, y = clamp(0.5 - (at.y ?? 0) / 10, 0.1, 0.9) * 100;
  el.style.setProperty('--x', x + '%'); el.style.setProperty('--y', y + '%'); el.dataset.light = now.name; el.style.setProperty('--glow', now.glow); el.style.setProperty('--edge', now.edge); paint.append(el);
  const done = () => { while (paint.firstChild !== el && el.parentNode) paint.firstChild.remove(); };
  if (first || calm) return done();
  el.style.transformOrigin = `${x}% ${y}%`; el.style.willChange = 'transform,opacity';
  el.animate([{ opacity: 0, transform: 'scale(1.35)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 1200, easing: 'cubic-bezier(.33,0,.2,1)' }).onfinish = () => { el.style.willChange = ''; done(); };
}

/* ---------- Scroll, menu, copy ---------- */
const lenis = calm ? null : new Lenis({ lerp: 0.085 });
const goTo = (el, quick) => {
  if (!el) return; const y = el.getBoundingClientRect().top + scrollY + 4;
  lenis && !quick ? lenis.scrollTo(y, { duration: 1.6, lock: true }) : (lenis?.scrollTo(y, { immediate: true }), scrollTo(0, y));
};
document.addEventListener('focusin', (e) => { const pin = e.target.closest?.('.pin'); if (pin && !pin.classList.contains('on')) goTo(pin.parentNode, true); });
const setMenu = (open) => { menu.classList.toggle('open', open); sheet.inert = !open; menuButton.setAttribute('aria-expanded', open); $('span', menuButton).textContent = open ? 'Close' : 'Menu'; };
menuButton.onclick = () => setMenu(!menu.classList.contains('open'));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuButton.focus(); } });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (a) { e.preventDefault(); setMenu(false); const el = $(a.getAttribute('href')); goTo(el); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
  else if (!menu.contains(e.target)) setMenu(false);
});
$('#copy').onclick = async (e) => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('sanskarofficial30@gmail.com'); b.textContent = 'Email copied'; } catch { b.textContent = 'Select it above to copy'; }
  setTimeout(() => { b.textContent = 'Copy email'; }, 2400);
};

/* ---------- 3D ---------- */
const phone = Math.min(innerWidth, innerHeight) < 600;
let gl = null, quality = phone ? 2 : (navigator.hardwareConcurrency || 8) <= 4 ? 1 : 1.5; // modest computers get speed over sharpness
// The first screen has no marbles, so they get ready just after it has appeared, without freezing it.
async function prepare3D() {
  try { const g = start3D(); await g.renderer.compileAsync(g.scene, g.camera); gl = g; resize(); } catch (e) { $('#marbles').remove(); console.warn('3D is not available, showing the plain page.', e); }
}
function start3D() {
  const renderer = new THREE.WebGLRenderer({ canvas: $('#marbles'), alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // the check freezes the page while shaders compile
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 1, 60);
  camera.position.z = EYE; // the screen is exactly 10 units tall at z = 0
  // Plain lights instead of a reflection map, which froze the page for a second while it was built.
  const rim = new THREE.DirectionalLight('#fff', 0.7); rim.position.set(7, 2, 4); scene.add(new THREE.HemisphereLight('#ffffff', '#c9b8c4', 2.1), rim);
  const sun = new THREE.DirectionalLight('#fff', 2.2); sun.position.set(-5, 10, 9); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(1024); sun.shadow.radius = 4; sun.shadow.normalBias = 0.03;
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, phone ? 12 : 16, phone ? 8 : 11), new THREE.MeshStandardMaterial({ roughness: 0.32 }), N);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(0.5, 'rgba(0,0,0,.17)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0 })); floor.renderOrder = -1;
  scene.add(sun, floor, mesh);
  return { renderer, scene, camera, sun, mesh, floor };
}

function resize() {
  vh = innerHeight; const w = document.documentElement.clientWidth;
  W = (10 * w) / vh; tall = w <= vh * 0.9 || (w <= 820 && w <= vh); fitName();
  layout(); if (active >= 0) showAvatar(scenes[active].name);
  tops = scenes.map((s) => { const r = s.el.getBoundingClientRect(); return [r.top + scrollY, r.height]; });
  emptied = false; if (!gl) return;
  gl.renderer.setPixelRatio(Math.min(devicePixelRatio, quality)); gl.renderer.setSize(w, vh, false);
  gl.camera.aspect = w / vh; gl.camera.updateProjectionMatrix();
  const c = gl.sun.shadow.camera; c.left = -W / 2 - 1; c.right = W / 2 + 1; c.top = 7; c.bottom = -7; c.far = 40; c.updateProjectionMatrix();
}

/* ---------- Marbles: each one is on its own spring, so shapes flow into each other ---------- */
const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), size = new Float32Array(N), lap = new Float32Array(N), stiff = Float32Array.from({ length: N }, (_, i) => 34 + ((i * 7919) % 100) * 0.55);
for (let i = 0; i < N; i++) { pos[i * 3] = Math.sin(i * 9.1) * 7; pos[i * 3 + 1] = 8 + (i % 60) * 0.2; }
const pointer = { x: 99, y: 99, nx: 0, ny: 0 }, look = { x: 0, y: 0 };
addEventListener('pointermove', (e) => { pointer.nx = e.clientX / innerWidth - 0.5; pointer.ny = 0.5 - e.clientY / innerHeight; if (e.pointerType !== 'touch') { pointer.x = pointer.nx * W; pointer.y = pointer.ny * 10; } });
document.documentElement.addEventListener('pointerleave', () => { pointer.x = pointer.y = 99; });
const matrix = new THREE.Matrix4(), tint = new THREE.Color();
let painted = false;

function moveMarbles(name, p, t, dt) {
  const at = spot(name === 'abacus' && p > 0.36 ? 'floor' : name), draw = shapes[name], tints = scenes[active].tints, wide = name === 'sort' || name === 'belts', still = calm;
  v.tall = tall; v.W = W;
  look.x = mix(look.x, calm ? 0 : pointer.nx, 1 - Math.exp(-dt * 5)); look.y = mix(look.y, calm ? 0 : pointer.ny, 1 - Math.exp(-dt * 5));
  v.lookX = look.x * 2; v.lookY = look.y * 2;
  const follow = name === 'face' ? 1.5 : wide ? 0 : 0.35, spin = name === 'cap' ? Math.sin(t * 0.5) * 0.3 : 0;
  const yaw = at.turn + look.x * follow + spin + (wide || name === 'face' || name === 'cloud' || calm ? 0 : Math.sin(t * 0.6) * 0.1), pitch = at.tilt - look.y * follow * 0.6;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), f = name === 'walker' ? frozen(p) : 0, blend = 1 - Math.exp(-dt * 4.5), steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps, soft = 0.12 + 0.88 * ease(since / 0.55) + 5 * ease((since - 1.1) / 1.4), col = gl.mesh.instanceColor.array;
  for (let i = 0; i < N; i++) {
    const j = i * 3; o.k = 0; draw(o, i, p, t, v);
    const x1 = o.x * cy + o.z * sy, z1 = o.z * cy - o.x * sy, y1 = o.y * cp - z1 * sp, z2 = z1 * cp + o.y * sp;
    const tx = at.x + x1 * at.s, ty = at.y + y1 * at.s, tz = z2 * at.s, r = o.r * at.s;
    if (still || (o.k !== lap[i] && since > 1.4)) { pos[j] = tx; pos[j + 1] = ty; pos[j + 2] = tz; vel[j] = vel[j + 1] = vel[j + 2] = 0; size[i] = r; }
    lap[i] = o.k;
    // Springs start soft, so nothing jumps, and tighten once an object has formed so moving parts keep up.
    const k = stiff[i] * soft, d = 2 * Math.sqrt(k);
    for (let n = 0; n < steps; n++) {
      vel[j] += ((tx - pos[j]) * k - vel[j] * d) * h; vel[j + 1] += ((ty - pos[j + 1]) * k - vel[j + 1] * d) * h; vel[j + 2] += ((tz - pos[j + 2]) * k - vel[j + 2] * d) * h;
      pos[j] += vel[j] * h; pos[j + 1] += vel[j + 1] * h; pos[j + 2] += vel[j + 2] * h;
    }
    if (!calm && name !== 'face') { const dx = pos[j] - pointer.x, dy = pos[j + 1] - pointer.y, q = dx * dx + dy * dy; if (q < 0.8) { const push = (1 - q / 0.8) * 75 * dt / (Math.sqrt(q) + 0.15); vel[j] += dx * push; vel[j + 1] += dy * push; vel[j + 2] += push * 0.4; } }
    size[i] = mix(size[i], r, blend);
    const s = Math.max(size[i], 1e-4); matrix.makeScale(s, s, s).setPosition(pos[j], pos[j + 1], pos[j + 2]); gl.mesh.setMatrixAt(i, matrix);
    tint.copy(tints[o.c] || tints[0]); if (f && o.c !== 3) tint.lerp(hot, f * (o.c === 1 ? 0.45 : 0.9));
    const q = painted && !calm ? blend : 1; col[j] = mix(col[j], tint.r, q); col[j + 1] = mix(col[j + 1], tint.g, q); col[j + 2] = mix(col[j + 2], tint.b, q);
  }
  painted = true; gl.mesh.instanceMatrix.needsUpdate = gl.mesh.instanceColor.needsUpdate = true;
  const F = gl.floor, on = at.sw && !(name === 'abacus' && p > 0.36) ? 1 : 0; F.material.opacity = mix(F.material.opacity, on && since > 0.35 ? 1 : 0, calm ? 1 : blend);
  if (on && F.material.opacity < 0.3) { F.scale.set(at.sw * at.s * 1.25, at.s * 0.42, 1); F.position.set(at.x, at.y + at.sh * at.s, -1.5); }
}

/* ---------- One loop drives everything ---------- */
const facts = $$('.facts p'), states = $$('.state'), rows = $$('.row'), screen = $('.screen img');
let emptied = false, folded = false, glide = 0, was = -1, leaving = 0, wasHome = false, first = true, last = 0, slow = 0, lastY = scrollY;
function frame(ms) {
  requestAnimationFrame(frame);
  const t = ms / 1000, gap = last ? t - last : 0.016, dt = Math.min(0.06, gap); last = t; since += dt; lenis?.raf(ms);
  const y = scrollY, i = Math.max(0, tops.findLastIndex(([top]) => y >= top - 2)); if (i !== active) show(i);
  const aim = clamp((y - tops[i][0]) / Math.min(tops[i][1], Math.max(1, document.documentElement.scrollHeight - vh - tops[i][0]))), name = scenes[i].name, p = (glide = calm || i !== was ? aim : mix(glide, aim, 1 - Math.exp(-dt * 9))); was = i;
  if (name === 'abacus') {
    const n = p < 0.34 ? 0 : p < 0.67 ? 1 : 2; facts.forEach((f, j) => { f.classList.toggle('now', j === n); f.classList.toggle('gone', j < n); });
  }
  const rise = calm ? +(p > 0.34) : ease((p - 0.3) / 0.24), here = name === 'abacus' ? rise : 0; seen = mix(seen, here, calm ? 1 : 1 - Math.exp(-dt * 5));
  // Softened a little, so its white does not glare on the dark page.
  screen.style.opacity = clamp(seen * 3) * 0.88; screen.style.visibility = seen < 0.01 ? 'hidden' : '';
  screen.style.transform = `translateY(${(1 - seen) * 45}%) rotateX(${(1 - seen) * 62}deg) rotateY(${calm ? 0 : pointer.nx * 7}deg)`;
  // The name grows in when you arrive and folds away when you leave.
  const home = name === 'cloud';
  if (home && !wasHome) letters.forEach((l) => { l.delay = t + (first ? 0.15 : 0.35) + l.n * 0.05 + (l.top ? 0 : 0.12); });
  if (home) { leaving = 0.6; first = false; } else leaving -= dt;
  if (leaving > 0) stretchName(home, t, dt);
  else if (!folded) letters.forEach((l) => { l.h = l.v = 0; l.el.style.visibility = 'hidden'; });
  folded = leaving <= 0;
  wasHome = home;
  if (name === 'walker') { const f = frozen(p); states.forEach((s, j) => s.classList.toggle('on', j === (f > 0.5 ? 1 : 0))); if (!calm) v.walk += dt * 4.6 * (1 - f) + ((y - lastY) / vh) * 3 * (1 - f); else v.walk = 0.9; }
  const tools = name === 'belts' ? 1 : 0;
  rows.forEach((r, j) => { r.shown = mix(r.shown ?? 0, tools, calm ? 1 : 1 - Math.exp(-dt * (tools ? 4.5 - j * 0.8 : 11))); const half = r.half ??= r.scrollWidth / 2, dir = j % 2 ? 1 : -1; r.style.visibility = r.shown < 0.01 ? 'hidden' : ''; if (r.shown < 0.01 && !tools) return; r.style.opacity = r.shown; r.style.transform = `translate3d(${(j % 2 ? -half * 0.8 : -half * 0.1) + dir * (tools ? p : r.p ?? 0) * half * 0.55 - dir * (1 - r.shown) * 260}px,0,0)`; if (tools) r.p = p; });
  lastY = y;
  if (!gl) return;
  // Nothing to draw once the marbles have gone behind the avatar.
  const empty = home && since > 1.6; if (empty && emptied) return; emptied = empty;
  moveMarbles(name, p, calm ? 1 : t, dt); gl.renderer.render(gl.scene, gl.camera);
  // On slow computers, trade sharpness for smoothness.
  if (t > 4 && !document.hidden) { slow = gap > 0.03 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 50 && quality > 0.8) { quality -= 0.35; slow = 0; resize(); } }
}
let seen = 0;

document.fonts.ready.then(() => {
  resize(); addEventListener('resize', () => { rows.forEach((r) => { r.half = undefined; }); resize(); }); addEventListener('load', resize);
  document.fonts.load('200px "Gasoek One"').then(resize);
  requestAnimationFrame(frame); window.__ready = true; screen.decode?.().catch(() => {}); setTimeout(async () => { if (scrollY < vh) await wake.ready(); await prepare3D(); wake.ready(); }, scrollY > vh ? 0 : 1500);
});

// For layout checks while developing: where the marbles are on screen. Not in the published build.
if (import.meta.env.DEV) window.__box = () => {
  const b = { x: 1e9, y: 1e9, r: -1e9, b: -1e9 }, q = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    if (size[i] < 0.02) continue;
    q.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).project(gl.camera); const x = (q.x + 1) * innerWidth / 2, y = (1 - q.y) * innerHeight / 2, r = (size[i] * innerHeight) / 10;
    b.x = Math.min(b.x, x - r); b.r = Math.max(b.r, x + r); b.y = Math.min(b.y, y - r); b.b = Math.max(b.b, y + r);
  }
  return b;
};
