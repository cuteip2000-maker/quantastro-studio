// Curved outer shell of the wagon: sides with flared arches, bonnet, nose, tail, roof and window frames.
// Same frame as car.js. hw() gives the half width of the car at any point along its side.
const ARCH = .43, XF = 1.96, XR = -1.96;
const beltY = x => x > .85 ? lerp(.95, .8, clamp((x - .85) / 1.25)) : lerp(1.0, .95, clamp((x + 2.05) / 2.9));
function sillY(x) { for (const wx of [-WB, WB]) { const d = Math.abs(x - wx); if (d <= ARCH + 1e-6) return WR + Math.sqrt(Math.max(0, ARCH * ARCH - d * d)); } return .255; }
function hw(x, y) {
  const h = clamp((y - .255) / (beltY(x) - .255)); let z = .862 - .05 * Math.pow(Math.max(0, .5 - h) / .5, 2) - .05 * Math.pow(Math.max(0, h - .5) / .5, 2.4);
  z -= .013 * smooth(.795, .83, h); z += .007 * smooth(.30, .27, h);
  if (x > 1.45) z -= .1 * Math.pow((x - 1.45) / .51, 2.2); if (x < -1.5) z -= .07 * Math.pow((-1.5 - x) / .46, 2.2);
  for (const wx of [-WB, WB]) { const r = Math.hypot(x - wx, y - WR), k = (1 - smooth(.545, .64, r)) * (1 - smooth(.80, .885, y)); z = lerp(z, .958 - .02 * smooth(.43, .47, .9 - r), k); }
  return z;
}
function gridMesh(nu, nv, at, mat, flip) { // at(i,j) -> [x,y,z,u,v]
  const P = [], U = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = at(i, j); P.push(q[0], q[1], q[2]); U.push(q[3], q[4]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
const clear = (o = {}) => new THREE.MeshPhysicalMaterial({ roughness: .42, metalness: .05, clearcoat: 1, clearcoatRoughness: .035, ...o });
const bow = u => Math.pow(1 - Math.pow(Math.abs(u), 4.5), .5), crown = u => .04 * (1 - u * u);
function noseTex() {
  return canvasTex(1024, 512, (g, w, h) => {
    const box = (x, y, a, b, c, r = 8) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, a, b, r); g.fill(); };
    g.fillStyle = '#eceef0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d4fae'; g.beginPath(); g.moveTo(0, 250); g.lineTo(190, 330); g.lineTo(120, h); g.lineTo(0, h); g.fill(); g.fillStyle = '#d8262c'; g.beginPath(); g.moveTo(w, 250); g.lineTo(w - 190, 330); g.lineTo(w - 120, h); g.lineTo(w, h); g.fill();
    box(92, 62, 840, 162, '#0c0d0f', 14); g.strokeStyle = '#3c4247'; g.lineWidth = 5; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(372, 84 + i * 20); g.lineTo(652, 84 + i * 20); g.stroke(); }
    g.lineWidth = 2; g.strokeStyle = '#23272b'; for (let i = 0; i < 24; i++) { g.beginPath(); g.moveTo(372 + i * 12, 74); g.lineTo(372 + i * 12, 212); g.stroke(); }
    box(270, 330, 484, 108, '#0b0c0d', 18); g.lineWidth = 2; g.strokeStyle = '#33383d'; for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(276 + i * 12, 334); g.lineTo(276 + i * 12, 434); g.stroke(); } for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(274, 338 + i * 12); g.lineTo(750, 338 + i * 12); g.stroke(); }
    for (const x of [150, 794]) box(x, 344, 80, 72, '#121315', 34); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 246); g.lineTo(w, 246); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(0, 34); g.lineTo(w, 34); g.stroke();
    g.fillStyle = '#15171a'; g.fillRect(0, 474, w, 38); g.fillStyle = '#17191c'; g.font = '900 italic 46px "Noto Sans TC","Arial Black",sans-serif'; g.textAlign = 'center'; g.fillText('飄移 DRIFT', w / 2, 306);
  }, { repeat: false });
}
function tailTex() {
  return canvasTex(1024, 512, (g, w, h) => {
    const box = (x, y, a, b, c, r = 8) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, a, b, r); g.fill(); };
    g.fillStyle = '#eceef0'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8262c'; g.beginPath(); g.moveTo(0, 300); g.lineTo(260, 512); g.lineTo(0, 512); g.fill(); g.fillStyle = '#1d4fae'; g.beginPath(); g.moveTo(w, 300); g.lineTo(w - 260, 512); g.lineTo(w, 512); g.fill();
    for (const x of [58, 736]) { box(x, 96, 230, 118, '#141517', 12); }
    g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 4; g.strokeRect(300, -10, 424, 262); g.beginPath(); g.moveTo(0, 262); g.lineTo(w, 262); g.stroke();
    box(404, 116, 216, 84, '#202327', 6); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 56px "Noto Sans TC",sans-serif'; g.fillText('飄移 199', w / 2, 178, 196); g.fillStyle = '#17191c'; g.font = '900 italic 54px "Arial Black",sans-serif'; g.fillText('862 HP', w / 2, 348);
    box(150, 400, 724, 112, '#0c0d0e', 20); g.fillStyle = '#26292d'; for (let i = 0; i < 9; i++) g.fillRect(200 + i * 78, 408, 8, 104);
  }, { repeat: false });
}
function roundPoly(pts, r) { const s = new THREE.Path(), n = pts.length, v = pts.map(p => new THREE.Vector2(...p)); for (let i = 0; i < n; i++) { const a = v[(i + n - 1) % n], b = v[i], c = v[(i + 1) % n], p = b.clone().add(a.clone().sub(b).setLength(r)), q = b.clone().add(c.clone().sub(b).setLength(r)); i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y); s.quadraticCurveTo(b.x, b.y, q.x, q.y); } s.closePath(); return s; }
function carShell() {
  const G = new THREE.Group(), white = clear({ color: 0xe9ebed }), carbon = clear({ color: 0x1a1c1f, roughness: .5 });
  // columns are packed round the wheel openings so the arches stay round
  let xs = []; for (let x = XR; x <= XF + 1e-6; x += .049) xs.push(x); for (const wx of [-WB, WB]) { xs = xs.filter(x => Math.abs(x - wx) > ARCH + .012); for (let i = 0; i <= 28; i++) xs.push(wx - ARCH * Math.cos(i / 28 * Math.PI)); xs.push(wx - ARCH - .002, wx + ARCH + .002); } xs.push(XF); xs = [...new Set(xs.map(x => +x.toFixed(4)))].sort((a, b) => a - b);
  for (const s of [-1, 1]) G.add(gridMesh(xs.length - 1, 34, (i, j) => { const x = xs[i], a = sillY(x), y = lerp(a, beltY(x), j / 34); return [x, y, s * hw(x, y), ((x < -1.6 ? -1.6 + (x + 1.6) * .6 : x) + 2.2) / 4.4, (y - .18) / .9]; }, clear({ map: liveryTex(s < 0) }), s < 0));
  const cu = i => Math.sin((i / 40 * 2 - 1) * Math.PI / 2);
  // nose and tail wrap round to meet the sides
  const wrap = (x0, dir, D, tex, sweep) => G.add(gridMesh(40, 20, (i, j) => { const u = cu(i), v = j / 20, top = beltY(x0) + crown(u), y = lerp(.235, top, v), roll = .045 * Math.pow(smooth(.86, 1, v), 1.6); return [x0 + dir * (D - roll + .025 * smooth(.45, .3, y) + sweep * (y - .6)) * bow(u), y, u * hw(x0, Math.min(y, beltY(x0))), dir > 0 ? .5 - u / 2 : .5 + u / 2, v]; }, clear({ map: tex }), dir > 0));
  wrap(XF, 1, .16, noseTex(), -.06); wrap(XR, -1, .16, tailTex(), -.1);
  // bonnet meets the nose at its top edge
  const nx = u => XF + (.16 - .045 - .06 * (beltY(XF) - .6)) * bow(u);
  G.add(gridMesh(24, 30, (i, j) => { const u = j / 30 * 2 - 1, x = lerp(.86, nx(u), i / 24), bulge = .022 * smooth(.62, .5, Math.abs(u)) * smooth(1.95, 1.75, x); const y = beltY(Math.min(x, XF)) + crown(u) + bulge, z = u * hw(Math.min(x, XF), beltY(Math.min(x, XF))); return [x, y, z, (x - .84) / 1.27, .5 - z / 1.66]; }, clear({ map: hoodTex() }), true));
  // roof skin with rolled edges
  const W1 = .69; G.add(gridMesh(26, 24, (i, j) => { const f = i / 26, u = Math.sin((j / 24 * 2 - 1) * Math.PI / 2), x = lerp(-1.82, .235, f), y = 1.352 + .038 * (1 - Math.pow(Math.abs(u), 5)) + .014 * Math.sin(f * Math.PI) - .014 * smooth(.92, 1, f); return [x, y, u * W1, f, j / 24]; }, white, true));
  // window frames lie on the tilted cabin side; a black seal sits just behind each
  const holes = [[[.725, .985], [.21, 1.325], [-.2, 1.332], [-.165, .99]], [[-.255, .99], [-.285, 1.332], [-1.02, 1.332], [-1.05, 1.0]], [[-1.135, 1.005], [-1.1, 1.332], [-1.72, 1.32], [-1.93, 1.02]]];
  const frame = (grow, mat, out) => { for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(.885, .935); sh.lineTo(.21, 1.372); sh.lineTo(-1.8, 1.362); sh.lineTo(-2.075, .985); sh.closePath(); for (const h of holes) { const cx = h.reduce((a, p) => a + p[0], 0) / 4, cy = h.reduce((a, p) => a + p[1], 0) / 4; sh.holes.push(roundPoly(h.map(([x, y]) => [x - Math.sign(x - cx) * grow, y - Math.sign(y - cy) * grow]), .035)); } const g = new THREE.ShapeGeometry(sh, 6), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, s * (.803 - (P.getY(i) - .955) / .405 * .118 + out)); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, .28, s * .96); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; G.add(m); } };
  const ds = m => { m.side = THREE.DoubleSide; return m; }; frame(0, ds(clear({ color: 0xe9ebed })), .006); frame(.014, ds(new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: .7 })), 0);
  // dark trim: arch liners, splitter, skirts, diffuser, cowl
  const b = new Builder(), k = 0x0f1011; b.box(3.9, .06, 1.5, 0, .25, 0, k); for (const wx of [-WB, WB]) for (const s of [-1, 1]) { b.cyl(.44, .44, .02, wx, WR, s * .52, k, Math.PI / 2, 0, 0, 28); }
  const sp = new THREE.Shape(); sp.moveTo(1.5, -.9); sp.lineTo(2.0, -.86); sp.quadraticCurveTo(2.24, -.8, 2.27, -.5); sp.lineTo(2.27, .5); sp.quadraticCurveTo(2.24, .8, 2.0, .86); sp.lineTo(1.5, .9); b.add(new THREE.ExtrudeGeometry(sp, { depth: .022, bevelEnabled: false }), k, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, .215, 0));
  for (const s of [-1, 1]) { b.box(1.6, .035, .13, 0, .225, s * .87, k); b.box(.3, .1, .012, 2.0, .26, s * .87, k); for (const x of [2.2]) b.tube([x, .22, s * .45], [2.1, .42, s * .45], .009, 0x9aa0a5); b.cyl(.045, .05, .16, -2.16, .3, s * .3, 0x8f9498, 0, 0, Math.PI / 2, 20); b.cyl(.036, .036, .162, -2.165, .3, s * .3, 0x050505, 0, 0, Math.PI / 2, 20); }
  for (let i = -3; i <= 3; i++) b.box(.36, .13, .012, -2.03, .21, i * .2, k); b.box(.07, .03, 1.5, .87, .955, 0, k); b.box(.1, .03, 1.52, -2.04, .992, 0, k);
  G.add(b.mesh(std({ roughness: .55 })));
  const liner = new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 1, side: THREE.DoubleSide }); for (const wx of [-WB, WB]) for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(ARCH + .002, ARCH + .002, .42, 32, 1, true, Math.PI * .47, Math.PI * 1.06), liner); m.rotation.x = Math.PI / 2; m.position.set(wx, WR, s * .732); G.add(m); }
  // lamps: bowl, bright core and a clear cover
  const bowl = new Builder(), core = new Builder(), red = new Builder(); const R = .078, F = 2.106;
  for (const s of [-1, 1]) { for (const [z, dx] of [[.40, 0], [.595, .012]]) { bowl.cyl(R, R * .5, .07, F - dx - .015, .69, s * z, 0xd9dde0, 0, 0, -Math.PI / 2, 24); bowl.add(new THREE.TorusGeometry(R + .004, .009, 8, 28), 0x9ba1a6, bowl.mat(F - dx + .022, .69, s * z, 0, Math.PI / 2)); core.ball(R * .72, F - dx + .012, .69, s * z, 0xfff6dd, .35, 1, 1, 18); }
    for (let i = 0; i < 3; i++) red.box(.03, .125, .118, -2.083 + i * .008, .775, s * (.42 + i * .13), i === 0 ? 0xe9e2d0 : i === 1 ? 0xff2a1c : 0xc4160f, 0, 0, .05); }
  const coreM = std({ roughness: .1, emissive: 0xfff0cc, emissiveIntensity: .55 }); G.userData.core = coreM; G.add(bowl.mesh(MAT.metal), core.mesh(coreM, false), red.mesh(clear({ vertexColors: true, roughness: .25, emissive: 0x4a0502, emissiveIntensity: .8 })));
  // bonnet hardware, wipers, mirrors, fuel cap, door handles
  const t = new Builder(); t.add(new THREE.CapsuleGeometry(.045, .3, 6, 14), 0x1a1c1f, new THREE.Matrix4().makeRotationX(Math.PI / 2).scale(new V3(3.6, 1.1, 1)).setPosition(1.32, .945, 0)); t.box(.02, .05, .3, 1.482, .948, 0, 0x030303);
  for (const s of [-1, 1]) { t.tube([.86, .985, s * .55 - .05], [.62, 1.13, s * .28 - .05], .008, 0x111111); t.cyl(.016, .016, .02, 1.95, .855, s * .42, 0xb9bec3); for (const x of [.1, -.74]) t.box(.13, .022, .018, x, .845, s * .866, 0x15171a);
    t.ball(.075, .6, 1.05, s * .93, s > 0 ? 0x1d4fae : 0xd8262c, .95, .8, 1.35, 20); t.box(.012, .085, .15, .54, 1.05, s * .93, 0x9fb7c4); t.tube([.63, 1.0, s * .8], [.61, 1.03, s * .9], .018, 0x15171a); }
  G.add(t.mesh(clear({ vertexColors: true }))); return G;
}
