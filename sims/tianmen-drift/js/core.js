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
// smooth value noise that repeats every `per` cells, for textures that tile
function tileNoise(seed, per) { const r = rng(seed), g = new Float32Array(per * per); for (let i = 0; i < g.length; i++) g[i] = r(); return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = ((xi % per) + per) % per, b = (a + 1) % per, c = (((yi % per) + per) % per) * per, d = ((((yi + 1) % per) + per) % per) * per; return lerp(lerp(g[a + c], g[b + c], u), lerp(g[a + d], g[b + d], u), v); }; }
const nTab = (() => { const r = rng(99), t = new Float32Array(4096); for (let i = 0; i < 4096; i++) t[i] = r(); return t; })();
const nHash = (x, y, z) => nTab[(Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 7 & 4095];
function noise3(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, v = y - Y, w = z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const a = (j, k) => lerp(nHash(X, Y + j, Z + k), nHash(X + 1, Y + j, Z + k), u); return lerp(lerp(a(0, 0), a(1, 0), v), lerp(a(0, 1), a(1, 1), v), w); }
const fbm = (x, y, z, o = 4) => { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z); n += a; a *= .5; x = x * 2.03 + 11.3; y = y * 2.03 + 5.1; z = z * 2.03 + 7.7; } return s / n; };
function makeTextures() {
  const r = rng(7);
  // limestone: colour in rgb, relief in alpha. Beds, vertical cracks, water stains
  { const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data, N = [4, 8, 16, 32, 64, 128].map((p, i) => tileNoise(20 + i, p)), H = new Float32Array(n * n), fb = (x, y, o0, o1) => { let s = 0, a = .5, t = 0; for (let o = o0; o < o1; o++) { s += a * N[o](x * N[o].p, y * N[o].p); t += a; a *= .56; } return s / t; }; N.forEach((f, i) => f.p = 4 << i);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, w = fb(u, v, 0, 3) * .14, beds = N[1]((u * .5 + w) * 8, (v * 2 + w * 1.5) * 8), rid = (o, a, b, k) => 1 - Math.abs(2 * N[o](a * N[o].p, b * N[o].p) - 1), ridge = rid(2, u + w * .7, v + w * .5) * .5 + rid(3, u + w * .5, v + w * .9) * .3 + rid(4, u, v) * .2, step = (v * 9 + w * 11 + N[2](u * 16, v * 16) * .9) % 1, ledge = step < .88 ? step / .88 : (1 - step) / .12; H[y * n + x] = fb(u + w * .3, v + w * .2, 1, 6) * .5 + beds * .14 + ledge * .15 + (1 - Math.pow(ridge, 2.2)) * .22; }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, h = H[i], up = H[((y + n - 3) % n) * n + x], q = clamp(h * 1.25), sh = clamp((h - up) * 3.2, -.3, .3), st = N[3](x / n * 32, y / n * 2) * .6 + N[1](x / n * 8, y / n * 8) * .4, l = .2 + q * .52 + sh - smooth(.55, .8, st) * .13, warm = N[1](x / n * 8 + .3, y / n * 8); d[i * 4] = 255 * clamp(l * lerp(.98, 1.08, warm)); d[i * 4 + 1] = 255 * clamp(l * 1.0); d[i * 4 + 2] = 255 * clamp(l * lerp(1.0, .87, warm)); d[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); const t = TEX.rock = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  }
  if (IMG.grain) { const g = TEX.rock.image.getContext('2d'); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .55; for (const [x, y] of [[0, 0], [512, 0], [0, 512], [512, 512]]) g.drawImage(IMG.grain, x, y, 512, 512); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  const leafy = (g, w, h, n, R, cols, wrap) => { for (let i = 0; i < n; i++) { const lit = clamp(i / n * .8 + r() * .35), x = r() * w, y = r() * h, a = r() * TAU, s = R * (.6 + r() * .8); g.fillStyle = cols[Math.min(cols.length - 1, (lit * cols.length) | 0)]; for (const [ox, oy] of wrap ? [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]] : [[0, 0]]) { g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.beginPath(); g.ellipse(0, 0, s, s * .42, 0, 0, TAU); g.fill(); g.restore(); } } };
  const GREEN = ['#10190c', '#182611', '#223518', '#2e4720', '#3c5a29', '#4d6d32', '#637f3e', '#7f9350'];
  TEX.forest = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#141d0e'; g.fillRect(0, 0, w, h); leafy(g, w, h, 15000, 11, GREEN, true); });
  // a spray of leaves on a clear ground: the building brick of every broad-leaved tree
  TEX.leaves = canvasTex(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#2c2a1a'; const tips = []; for (let b = 0; b < 15; b++) { const a = r() * TAU, L = 130 + r() * 95; g.lineWidth = 3; g.beginPath(); g.moveTo(256, 256); g.quadraticCurveTo(256 + Math.cos(a + .3) * L * .5, 256 + Math.sin(a + .3) * L * .5, 256 + Math.cos(a) * L, 256 + Math.sin(a) * L); g.stroke(); for (let k = 0; k < 9; k++) { const u = .25 + .75 * k / 8; tips.push([256 + Math.cos(a) * L * u, 256 + Math.sin(a) * L * u, a]); } }
    for (let i = 0; i < 1050; i++) { const [x, y, a] = tips[(r() * tips.length) | 0], q = a + (r() - .5) * 2.6, s = 11 + r() * 13, px = x + (r() - .5) * 34, py = y + (r() - .5) * 34; if (Math.hypot(px - 256, py - 256) > 238) continue; const lit = clamp(i / 1050 * .72 + r() * .3); g.save(); g.translate(px, py); g.rotate(q); g.fillStyle = GREEN[Math.min(7, (lit * 8) | 0)]; g.beginPath(); g.moveTo(-s * .2, 0); g.quadraticCurveTo(s * .4, -s * .42, s * 1.15, 0); g.quadraticCurveTo(s * .4, s * .42, -s * .2, 0); g.fill(); g.strokeStyle = 'rgba(190,205,130,.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(s, 0); g.stroke(); g.restore(); } }, { repeat: false });
  // long arching blades for the verges
  TEX.blades = canvasTex(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 170; i++) { const x = w * .5 + (r() - .5) * w * .5, lean = (r() - .5) * 1.5, L = h * (.45 + r() * .5), k = clamp(i / 170 * .7 + r() * .3), tx = clamp(x + lean * L * .62, 6, w - 6), ty = h - L * (1 - Math.abs(lean) * .3); g.strokeStyle = ['#26361a', '#35491f', '#486029', '#5f7834', '#7b8d46', '#a29f62'][(k * 5.9) | 0]; g.lineWidth = 3 + r() * 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + lean * L * .1, h - L * .8, tx, ty); g.stroke(); } }, { repeat: false });
  // dressed stone laid in rough courses
  TEX.stone = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#4a4a44'; g.fillRect(0, 0, w, h); const rows = 14, rh = h / rows; for (let j = 0; j < rows; j++) { let x = -r() * 60; const x0 = x; while (x < w + x0 - 8) { let bw = 60 + r() * 95; if (w + x0 - x - bw < 45) bw = w + x0 - x; const l = 92 + r() * 62, warm = r() * 14; for (const ox of [0, w]) { g.fillStyle = `rgb(${l + warm},${l + warm * .6},${l - 6})`; g.beginPath(); g.roundRect(x + 3 + ox, j * rh + 3, bw - 6, rh - 6, 9); g.fill(); g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(x + 8 + ox, j * rh + 5, bw - 16, 4); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + 8 + ox, j * rh + rh - 11, bw - 16, 5); } x += bw; } } speckle(g, w, h, 50000, ['rgba(0,0,0,.10)', 'rgba(255,255,255,.08)', 'rgba(70,85,45,.16)'], r, 1, 4); });
  // concrete slabs, 12 m across the picture and 12 m along
  TEX.road = canvasTex(2048, 2048, (g, w, h) => { g.fillStyle = '#85847e'; g.fillRect(0, 0, w, h); const im = IMG.grain2 || IMG.concrete; if (im) { g.globalCompositeOperation = 'hard-light'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) g.drawImage(im, x * 512, y * 512, 512, 512); g.globalCompositeOperation = 'source-over'; }
    speckle(g, w, h, 60000, ['rgba(0,0,0,.09)', 'rgba(255,255,255,.07)', 'rgba(60,55,40,.10)'], r, 1, 3);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const l = (r() - .5) * .17; g.fillStyle = l > 0 ? `rgba(255,255,250,${l})` : `rgba(0,0,0,${-l})`; g.fillRect(i * w / 2, j * h / 3, w / 2, h / 3); }
    for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, R = 30 + r() * 170, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(25,24,20,${.05 + r() * .1})`); q.addColorStop(1, 'rgba(25,24,20,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); }
    g.strokeStyle = 'rgba(28,27,24,.62)'; g.lineWidth = 5; for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(0, j * h / 3 + 3); g.lineTo(w, j * h / 3 + 3); g.stroke(); } g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
    for (let i = 0; i < 11; i++) { g.strokeStyle = `rgba(22,20,18,${.16 + r() * .22})`; g.lineWidth = .8 + r() * 1.3; let x = r() * w, y = r() * h, a = r() * TAU; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 60; k++) { a += (r() - .5) * 1.25; g.lineTo(x += Math.cos(a) * 9, y += Math.sin(a) * 9); } g.stroke(); } });
  TEX.concrete = canvasTex(1024, 1024, (g, w, h) => { if (IMG.concrete) g.drawImage(IMG.concrete, 0, 0, w, h); else { g.fillStyle = '#a19c92'; g.fillRect(0, 0, w, h); speckle(g, w, h, 40000, ['rgba(0,0,0,.1)', 'rgba(255,255,255,.1)'], r, 1, 3); } });
  const cut = (k, w, h) => canvasTex(w, h, g => g.drawImage(IMG[k], 0, 0, w, h), { repeat: false });
  TEX.puff = IMG.puff ? cut('puff', 512, 512) : canvasTex(128, 128, (g, w) => { for (let i = 0; i < 42; i++) { const a = r() * TAU, d = r() * 30, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, R = 14 + r() * 18, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); } }, { repeat: false });
  TEX.pine = IMG.pine ? canvasTex(512, 1024, (g, w, h) => { g.drawImage(IMG.pine, 0, 0, w, h); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(16,34,16,.42)'; g.fillRect(0, 0, w, h); }, { repeat: false }) : TEX.leaves;
}
