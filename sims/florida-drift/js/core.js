// Shared helpers: seeded random, geometry builder, canvas textures.
const V3 = THREE.Vector3, TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Collects many small shapes into one vertex-coloured mesh.
class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  add(geo, color = 0xffffff, m = null, uvScale = null) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (m) g.applyMatrix4(m);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, c = new THREE.Color(color);
    for (let i = 0; i < P.count; i++) {
      this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i));
      this.c.push(c.r, c.g, c.b);
      this.u.push(U ? U.getX(i) * (uvScale ? uvScale[0] : 1) : 0, U ? U.getY(i) * (uvScale ? uvScale[1] : 1) : 0);
    }
    return this;
  }
  mat(x, y, z, rx = 0, ry = 0, rz = 0) { return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z); }
  box(w, h, d, x, y, z, c, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), c, this.mat(x, y, z, rx, ry, rz)); }
  cyl(r1, r2, h, x, y, z, c, rx, ry, rz, seg = 14) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), c, this.mat(x, y, z, rx, ry, rz)); }
  ball(r, x, y, z, c, sx = 1, sy = 1, sz = 1, seg = 14) { return this.add(new THREE.SphereGeometry(r, seg, Math.ceil(seg * .7)), c, new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z)); }
  tube(a, b, r, c) { // bar between two points
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize());
    return this.add(new THREE.CylinderGeometry(r, r, L, 8), c, new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), q, new V3(1, 1, 1)));
  }
  quad(a, b, c, d, col) { // corners counter-clockwise
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
    g.computeVertexNormals(); return this.add(g, col);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    return g;
  }
  mesh(mat, shadow = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = shadow; m.receiveShadow = true; return m; }
}
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, metalness: 0, ...o });
const MAT = { matte: std(), paint: std({ roughness: .28, metalness: .1 }), metal: std({ roughness: .3, metalness: .85 }), rough: std({ roughness: 1 }), two: std({ side: THREE.DoubleSide, roughness: .8 }) };

function canvasTex(w, h, draw, opt = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (opt.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function speckle(g, w, h, n, cols, r, seed = 1, smax = 2) {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; const s = .5 + r() * smax; g.fillRect(r() * w, r() * h, s, s); }
}
const TEX = {}, IMG = {};
// decode the artwork in images.js; a picture that is missing or broken keeps the drawn version
async function loadImages() { await Promise.all(Object.entries(typeof IMAGES === 'undefined' ? {} : IMAGES).map(([k, src]) => new Promise(ok => { const i = new Image(); i.onload = () => { IMG[k] = i; ok(); }; i.onerror = ok; i.src = src; }))); }
function makeTextures() {
  const r = rng(7);
  const road = (base, center, edge, seams, grain = 'grain') => canvasTex(1024, 2048, (g) => {
    const w = 512, h = 1024; g.scale(2, 2); g.fillStyle = base; g.fillRect(0, 0, w, h);
    if (IMG[grain]) { g.globalCompositeOperation = 'hard-light'; for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) g.drawImage(IMG[grain], x * 256, y * 256, 256, 256); g.globalCompositeOperation = 'source-over'; }
    else speckle(g, w, h, 26000, ['rgba(0,0,0,.10)', 'rgba(255,255,255,.09)', 'rgba(60,50,40,.10)'], r);
    for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(20,20,20,.16)'; g.lineWidth = 1 + r() * 1.5; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += (r() - .5) * 60, y += (r() - .3) * 50); g.stroke(); }
    for (const x of [.17, .33, .67, .83]) { const gr = g.createLinearGradient((x - .06) * w, 0, (x + .06) * w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, 'rgba(0,0,0,.10)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect((x - .06) * w, 0, .12 * w, h); }
    if (edge) { g.fillStyle = edge; g.fillRect(14, 0, 6, h); g.fillRect(w - 20, 0, 6, h); }
    if (center === 'double') { g.fillStyle = '#e3a92c'; g.fillRect(w / 2 - 9, 0, 5, h); g.fillRect(w / 2 + 4, 0, 5, h); }
    if (center === 'lanes') { g.fillStyle = '#e3a92c'; g.fillRect(w / 2 - 9, 0, 5, h); g.fillRect(w / 2 + 4, 0, 5, h); g.fillStyle = '#eee'; for (let y = 0; y < h; y += 512) { g.fillRect(w * .26, y, 5, 170); g.fillRect(w * .74, y, 5, 170); } }
    if (center === 'dash') { g.fillStyle = '#eee'; for (let y = 0; y < h; y += 512) g.fillRect(w / 2 - 3, y, 6, 170); }
    if (seams) { g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < h; y += 256) g.fillRect(0, y, w, 3); }
  });
  TEX.roadCity = road('#8b8781', 'lanes', '#e8e6df'); TEX.roadTan = road('#a89a86', 'dash', '#efebe0'); TEX.roadNarrow = road('#7d7a76', 'double', '#e6e4dc');
  TEX.roadBridge = road('#b3a894', 'double', '#efece2', true, 'grain2'); TEX.roadRun = road('#8f877a', null, null, true, 'grain2'); TEX.roadDrag = road('#8a8782', 'dash', '#e8e6df');
  const ground = (base, cols, n = 16000, s = 3) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); speckle(g, w, h, n, cols, r, 1, s); });
  TEX.sand = ground('#e2c592', ['rgba(255,240,205,.4)', 'rgba(150,110,60,.22)', 'rgba(190,150,95,.35)'], 30000, 1);
  TEX.grass = ground('#7f8a45', ['rgba(60,80,25,.4)', 'rgba(170,165,85,.35)', 'rgba(110,130,50,.45)'], 26000, 4);
  TEX.dry = ground('#a39a55', ['rgba(120,110,45,.4)', 'rgba(205,190,115,.4)', 'rgba(100,115,45,.4)'], 26000, 4);
  TEX.concrete = ground('#a7a199', ['rgba(255,255,255,.09)', 'rgba(0,0,0,.08)', 'rgba(110,95,80,.12)'], 30000, .8);
  TEX.pave = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c9b9a5'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, ['rgba(255,255,255,.12)', 'rgba(0,0,0,.08)'], r); g.strokeStyle = 'rgba(90,70,55,.35)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } });
  // photo grounds replace the drawn ones; tile = metres covered by one picture
  for (const [k, tile] of [['sand', 7], ['grass', 6], ['dry', 6], ['concrete', 7], ['pave', 8]]) if (IMG[k]) { TEX[k] = canvasTex(1024, 1024, (g, w, h) => g.drawImage(IMG[k], 0, 0, w, h)); TEX[k].userData = { tile }; }
  // building facades, one 4 m x 3.4 m bay per tile
  TEX.facades = [['#f1ece2', '#5d8ea3', 'balcony'], ['#dcb768', '#4a5a66', 'punch'], ['#c9dbe0', '#2f6f86', 'glass'], ['#e8e1d6', '#54707c', 'band'], ['#e9b7a0', '#4c6672', 'punch']].map(([wall, glass, kind], n) => IMG['facade' + n] ? canvasTex(1024, 1024, (g, w, h) => g.drawImage(IMG['facade' + n], 0, 0, w, h)) : canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = wall; g.fillRect(0, 0, w, h);
    const gl = (x, y, a, b) => { const q = g.createLinearGradient(x, y, x + a * .3, y + b); q.addColorStop(0, '#b9d9e4'); q.addColorStop(.35, glass); q.addColorStop(1, '#22333c'); g.fillStyle = q; g.fillRect(x, y, a, b); };
    if (kind === 'glass') { gl(4, 4, 122, 190); gl(130, 4, 122, 190); g.fillStyle = '#7fa3ad'; g.fillRect(0, 196, w, 60); }
    if (kind === 'band') { gl(0, 60, w, 110); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, 60, w, 8); g.fillStyle = wall; g.fillRect(124, 60, 8, 110); }
    if (kind === 'punch') { gl(40, 50, 70, 120); gl(146, 50, 70, 120); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(34, 170, 82, 8); g.fillRect(140, 170, 82, 8); }
    if (kind === 'balcony') { gl(12, 40, w - 24, 140); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 30, w, 14); g.fillStyle = 'rgba(200,225,230,.75)'; g.fillRect(0, 150, w, 62); g.fillStyle = '#fff'; g.fillRect(0, 146, w, 6); g.fillRect(0, 212, w, 16); }
  }));
  TEX.frond = canvasTex(256, 64, (g, w, h) => { g.clearRect(0, 0, w, h); for (let x = 4; x < w - 2; x += 3) { const L = 30 * Math.sin(Math.PI * Math.pow(x / w, .6)) + 2; for (const s of [-1, 1]) { g.strokeStyle = ['#5f7a2c', '#7c9438', '#4c6524', '#93a24a'][(r() * 4) | 0]; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, h / 2); g.lineTo(Math.min(w, x + 14), h / 2 + s * L); g.stroke(); } } g.fillStyle = '#a39a55'; g.fillRect(0, h / 2 - 2, w * .95, 3); }, { repeat: false });
  TEX.pine = canvasTex(256, 512, (g, w, h) => { // tall scruffy pine: bare trunk, loose tufts
    g.clearRect(0, 0, w, h); const cols = ['#26321c', '#35462a', '#4c5e35', '#697a44', '#8a9456'];
    g.strokeStyle = '#5c4a39'; g.lineWidth = 8; g.beginPath(); g.moveTo(w * .5, h); g.quadraticCurveTo(w * .46, h * .5, w * .52, h * .06); g.stroke();
    for (let i = 0; i < 40; i++) { const v = .24 + .74 * Math.pow(i / 40, .8), sp = w * .4 * Math.pow(1 - v, .5) * (.45 + r() * .7), s = i % 2 ? 1 : -1, x = w * .5 + s * sp * (.3 + r() * .7), y = h * (1 - v), R = 15 + r() * 21 * (1.2 - v);
      g.lineWidth = 2; g.strokeStyle = '#4f4031'; g.beginPath(); g.moveTo(w * .5, y + 16); g.lineTo(x, y); g.stroke();
      for (let n = 0; n < 130; n++) { const a = r() * TAU, d = Math.sqrt(r()) * R, px = x + Math.cos(a) * d * 1.35, py = y + Math.sin(a) * d * .75, lit = clamp(.5 - (py - y) / R * .5 - (px - x) / R * .2 + (r() - .5) * .5); g.strokeStyle = cols[Math.min(4, (lit * 5) | 0)]; g.lineWidth = 1.8; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (r() - .5) * 11, py - 2 - r() * 8); g.stroke(); } }
  }, { repeat: false });
  TEX.mangrove = canvasTex(512, 512, (g, w, h) => { // broad crown built from separate leafy clumps
    g.clearRect(0, 0, w, h); const cols = ['#22361a', '#2f4a22', '#44642a', '#617d35', '#849748', '#a3ad5c'];
    g.strokeStyle = '#584735'; for (let i = 0; i < 7; i++) { g.lineWidth = 12 - i; g.beginPath(); g.moveTo(w / 2 + (i - 3) * 6, h); g.quadraticCurveTo(w / 2 + (i - 3) * 14, h * .7, w / 2 + (i - 3) * 52, h * .42); g.stroke(); }
    const cl = []; for (let i = 0; i < 34; i++) { const a = r() * TAU, d = Math.sqrt(r()); cl.push([w / 2 + Math.cos(a) * d * w * .34, h * .46 + Math.sin(a) * d * h * .31, 34 + r() * 42]); } cl.sort((a, b) => a[1] - b[1]);
    for (const [x, y, R] of cl) for (let i = 0; i < 260; i++) { const a = r() * TAU, d = Math.pow(r(), .55) * R * (.8 + r() * .35), px = x + Math.cos(a) * d * 1.15, py = y + Math.sin(a) * d * .8; const lit = clamp(.5 - (py - y) / R * .55 - (px - x) / R * .2 + (r() - .5) * .45); g.fillStyle = cols[Math.min(5, (lit * 6) | 0)]; g.beginPath(); g.ellipse(px, py, 2.5 + r() * 5, 1.5 + r() * 3, r() * 3, 0, TAU); g.fill(); }
  }, { repeat: false });
  TEX.puff = canvasTex(128, 128, (g, w) => { for (let i = 0; i < 42; i++) { const a = r() * TAU, d = r() * 30, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, R = 14 + r() * 18; const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); } }, { repeat: false });
  const cut = (k, w, h) => canvasTex(w, h, g => g.drawImage(IMG[k], 0, 0, w, h), { repeat: false });
  if (IMG.frond) TEX.frond = cut('frond', 1024, 512); if (IMG.tree) { TEX.mangrove = cut('tree', 1024, 1024); TEX.mangrove.userData = { wide: 1.28 }; } if (IMG.pine) TEX.pine = cut('pine', 512, 1024); if (IMG.puff) TEX.puff = cut('puff', 512, 512); if (IMG.splash) TEX.splash = cut('splash', 2048, 1024);
  for (const k of ['skyDay', 'skyDusk', 'skyGold']) if (IMG[k]) { const t = TEX[k] = canvasTex(2048, 1008, (g, w, h) => g.drawImage(IMG[k], 0, 0, w, h)); t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
}
