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

function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (o.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const TEX = {};
async function loadImages() {
  await Promise.all(Object.entries(IMAGES).map(([k, src]) => new Promise(ok => {
    const i = new Image(); i.onload = () => { const t = TEX[k] = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; ok(); }; i.onerror = ok; i.src = src; })));
}
const nTab = (() => { const r = rng(99), t = new Float32Array(4096); for (let i = 0; i < 4096; i++) t[i] = r(); return t; })();
const nHash = (x, y, z) => nTab[(Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 7 & 4095];
function noise3(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, v = y - Y, w = z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const a = (j, k) => lerp(nHash(X, Y + j, Z + k), nHash(X + 1, Y + j, Z + k), u); return lerp(lerp(a(0, 0), a(1, 0), v), lerp(a(0, 1), a(1, 1), v), w); }
const fbm = (x, y, z, o = 4) => { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z); n += a; a *= .5; x = x * 2.03 + 11.3; y = y * 2.03 + 5.1; z = z * 2.03 + 7.7; } return s / n; };
const mixAdd = (b, geo, m) => { const g = geo.toNonIndexed(), k = b.c.length; b.add(g, 0xffffff, m); const C = g.attributes.color; for (let i = 0; i < C.count * 3; i++) b.c[k + i] = C.array[i]; }; // keep a geometry's own colours
