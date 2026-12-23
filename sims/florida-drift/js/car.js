// The 862 hp style wagon: box flares, gold wheels, roof rack, louvres, full cabin.
// Local frame: +x forward, +y up, +z right, origin on the ground under the centre.
const WB = 1.24, TRACK = .8, WR = .335;
function liveryTex(flip) {
  return canvasTex(2048, 512, (g, w, h) => {
    const r = rng(21), X = x => (x + 2.2) / 4.4 * w, Y = y => h - (y - .18) / .9 * h;
    const poly = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.fill(); };
    g.fillStyle = '#eceef0'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const x = -2.2 + r() * 4.4, y = .2 + r() * .9, s = .1 + r() * .28; poly(['#dfe2e5', '#d3d7db', '#f8f9fa', '#c7ccd1'][(r() * 4) | 0], [[x, y], [x + s, y + s * (r() - .2)], [x + s * r(), y - s]]); }
    poly('#d8262c', [[-.62, .2], [.78, .2], [.95, .7], [.5, 1.1], [-.45, 1.1]]);
    poly('#b81c23', [[-.62, .2], [.78, .2], [.1, .55]]); poly('#e5484a', [[-.45, 1.1], [.5, 1.1], [-.1, .72]]);
    poly('#1d4fae', [[-1.0, 1.1], [-.52, 1.1], [-.7, .2], [-.98, .2]]); poly('#163c86', [[-1.0, 1.1], [-.7, .75], [-1, .5]]);
    poly('#1d4fae', [[1.0, .95], [1.55, 1.0], [1.95, .6], [1.6, .55]]); poly('#d8262c', [[1.62, .95], [2.2, .9], [2.2, .62]]);
    poly('#1d4fae', [[-2.2, 1.1], [-1.75, 1.1], [-2.2, .55]]); poly('#d8262c', [[-2.2, .5], [-1.75, .75], [-1.7, .2], [-2.2, .2]]);
    if (IMG.side) g.drawImage(IMG.side, 0, 0, w, h);
    g.fillStyle = '#17191c'; g.fillRect(0, Y(.3), w, h);
    const text = (s, x, y, size, col, font = '900 italic', ff = '"Noto Sans TC","Arial Black",sans-serif') => { g.save(); g.translate(X(x), Y(y)); if (flip) g.scale(-1, 1); g.font = `${font} ${size}px ${ff}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, 0, 0); g.restore(); };
    text('飄移 DRIFT', .12, .6, 118, '#fff'); text('199', .46, .855, 84, '#fff', '900'); text('862', 1.86, .47, 54, '#1b1d20'); text('FLORIDA', -1.35, .885, 40, '#1b1d20');
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 4; for (const x of [.82, -.06, -.86]) { g.beginPath(); g.moveTo(X(x), Y(1.02)); g.lineTo(X(x), Y(.32)); g.stroke(); }
  }, { repeat: false });
}
function hoodTex() {
  return canvasTex(1024, 1024, (G, W) => { const c = document.createElement('canvas'); c.width = c.height = 1024; const k = c.getContext('2d'); k.scale(2, 2); drawHood(k, 512, 512); G.drawImage(c, 0, 0); }, { repeat: false });
}
function drawHood(g, w, h) {
    const r = rng(5); g.fillStyle = '#edeff1'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h, s = 20 + r() * 60; g.fillStyle = ['#d3d7db', '#f8f9fa', '#bfc5ca'][(r() * 3) | 0]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y + s * (r() - .4)); g.lineTo(x + s * r(), y + s); g.fill(); }
    g.fillStyle = '#202327'; g.beginPath(); g.moveTo(0, 150); g.lineTo(w, 185); g.lineTo(w, w - 185); g.lineTo(0, w - 150); g.fill();
    if (IMG.hood) g.drawImage(IMG.hood, 0, 0, w, h);
    g.save(); g.translate(w * .72, h / 2); g.rotate(Math.PI / 2); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 italic 74px "Arial Black",sans-serif'; g.fillText('199', 0, 20); g.restore();
    for (const s of [-1, 1]) { g.save(); g.translate(w * .5, h / 2 + s * 178); g.rotate(Math.PI / 2); g.fillStyle = '#202327'; g.font = '900 60px "Noto Sans TC",sans-serif'; g.textAlign = 'center'; g.fillText('飄移', 0, 20); g.restore(); }
}
let blurTex;
function makeWheel(gold = 0xc9962e, R = WR, W = .25) {
  const k = R / WR, H = Math.PI / 2, g = new THREE.Group(), b = new Builder(), m = new Builder();
  // tyre cross-section turned round the axle, shoulders and three grooves included
  const w2 = W / 2, pr = [[.232 * k, -w2 * .8], [.24 * k, -w2 * .96], [.272 * k, -w2 * 1.05], [R - .03, -w2 * 1.04], [R - .008, -w2 * .92], [R, -w2 * .78], ...[-.4, 0, .4].flatMap(q => [[R, (q - .07) * w2], [R - .008, (q - .06) * w2], [R - .008, (q + .06) * w2], [R, (q + .07) * w2]]), [R, w2 * .78], [R - .008, w2 * .92], [R - .03, w2 * 1.04], [.272 * k, w2 * 1.05], [.24 * k, w2 * .96], [.232 * k, w2 * .8]].map(p => new THREE.Vector2(...p));
  b.add(new THREE.LatheGeometry(pr, 48), 0x18191b, b.mat(0, 0, 0, H)); for (const s of [-1, 1]) for (const r of [.27, .295]) b.add(new THREE.TorusGeometry(r * k, .0025, 4, 48), 0x2c2e30, b.mat(0, 0, s * w2 * 1.05));
  g.add(b.mesh(std({ roughness: .86 })));
  const lip = [[.236, .95], [.238, 1.0], [.226, 1.0], [.214, .86], [.206, .4], [.2, -.6], [.214, -.95], [.236, -.98]].map(([r, z]) => new THREE.Vector2(r * k, z * w2));
  for (const s of [1, -1]) { // same face on both sides, so either side of the car can use the wheel
    if (s > 0) m.add(new THREE.LatheGeometry(lip.slice().reverse(), 48), gold, m.mat(0, 0, 0, H)); else m.add(new THREE.LatheGeometry(lip, 48), gold, new THREE.Matrix4().makeRotationX(-H));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, d = i % 2 ? .035 : -.035, A = a + d; m.box(.155 * k, .02 * k, .022, Math.cos(A) * .137 * k, Math.sin(A) * .137 * k, s * w2 * .72, gold, 0, s * .16, A); }
    m.add(new THREE.TorusGeometry(.066 * k, .014 * k, 8, 28), gold, m.mat(0, 0, s * w2 * .74)); m.cyl(.064 * k, .064 * k, .02, 0, 0, s * w2 * .7, gold, H, 0, 0, 24); m.cyl(.026 * k, .03 * k, .05, 0, 0, s * w2 * .8, 0xb1232a, H * s, 0, 0, 6);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; m.cyl(.008 * k, .008 * k, .024, Math.cos(a) * .046 * k, Math.sin(a) * .046 * k, s * w2 * .74, 0xd5d8da, H, 0, 0, 6); }
  }
  m.cyl(.165 * k, .165 * k, .024, 0, 0, 0, 0x8b8f92, H, 0, 0, 40); m.cyl(.09 * k, .09 * k, .06, 0, 0, 0, 0x2b2c2d, H, 0, 0, 24); g.add(m.mesh(std({ roughness: .27, metalness: .8, side: THREE.DoubleSide })));
  // at speed the spokes smear into this disc
  blurTex ||= canvasTex(256, 256, (c, w) => { const q = c.createRadialGradient(128, 128, 0, 128, 128, 128), st = (o, v, a) => q.addColorStop(o, `rgba(${v},${v},${v},${a})`); st(0, 235, .95); st(.28, 215, .95); st(.36, 120, .75); st(.7, 105, .66); st(.86, 130, .75); st(.9, 225, .95); st(1, 240, 1); c.fillStyle = q; c.beginPath(); c.arc(128, 128, 127, 0, TAU); c.fill(); }, { repeat: false });
  const bm = new THREE.MeshStandardMaterial({ map: blurTex, color: gold, roughness: .3, metalness: .6, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), d = new THREE.Group(); for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.CircleGeometry(.212 * k, 40), bm); q.position.z = s * w2 * .87; d.add(q); } d.visible = false; g.add(d);
  g.userData.blur = w => { const a = smooth(14, 55, Math.abs(w)); d.visible = a > .02; bm.opacity = a * .92; }; return g;
}
function makeCar() {
  const car = new THREE.Group(), body = new THREE.Group(); car.add(body);
  const white = 0xe9ebed, black = 0x17191c, b = new Builder(); const shellG = carShell(), coreMat = shellG.userData.core; body.add(shellG);
  // roof, pillars, rack, louvres
  const W1 = .68, W0 = .8;
 
  const pil = (a, c, r = .03, col = white) => b.tube(a, c, r, col);
  for (const s of [-1, 1]) {
    pil([.86, .95, s * (W0 - .01)], [.2, 1.36, s * (W1 - .012)], .026);
    b.tube([.05, 1.47, s * .56], [-1.6, 1.46, s * .56], .018, 0x26292c); for (const x of [0, -.8, -1.55]) b.box(.05, .08, .05, x, 1.42, s * .56, 0x26292c);
  }
  for (const x of [.0, -.55, -1.1, -1.55]) b.box(.05, .03, 1.2, x, 1.475, 0, 0x26292c);
  b.box(.1, .035, 1.24, .2, 1.345, 0, 0x2b7fd0, 0, 0, .5);
  for (let i = 0; i < 5; i++) b.box(.16, .018, 1.3, -1.86 - i * .055, 1.33 - i * .075, 0, black, 0, 0, .1);
  body.add(b.mesh(clear({ vertexColors: true })));
  // glass
  const gl = new Builder(), q = (a, c, d, e) => gl.quad(a, c, d, e, 0xffffff);
  q([.84, .96, W0 - .03], [.84, .96, -W0 + .03], [.2, 1.36, -W1 + .03], [.2, 1.36, W1 - .03]); q([-2.04, 1, -W0 + .04], [-2.04, 1, W0 - .04], [-1.79, 1.35, W1 - .03], [-1.79, 1.35, -W1 + .03]);
  for (const s of [-1, 1]) for (const [x0, x1, u0, u1] of [[.8, -.18, .2, -.22], [-.22, -1.06, -.26, -1.03], [-1.1, -2.0, -1.07, -1.75]]) q([x1, .98, s * W0], [x0, .97, s * W0], [u0, 1.36, s * W1], [u1, 1.36, s * W1]);
  const glass = new THREE.Mesh(gl.geo(), new THREE.MeshPhysicalMaterial({ color: 0x0b1318, roughness: .03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0, transparent: true, opacity: .36, side: THREE.DoubleSide, depthWrite: false })); body.add(glass);
  // active aero flap at the rear
  const wing = new THREE.Group(); wing.position.set(-1.8, 1.4, 0); const wb = new Builder(); wb.box(.34, .025, 1.36, -.17, 0, 0, 0x1d4fae); for (const s of [-1, 1]) wb.box(.34, .12, .015, -.17, 0, s * .68, 0xd8262c); wing.add(wb.mesh(clear({ vertexColors: true }))); body.add(wing);
  // cabin
  const c = new Builder(), dk = 0x1b1d21;
  c.box(2.6, .04, 1.5, -.55, .33, 0, 0x26292d); c.box(1.2, .22, .26, .1, .42, 0, dk);
  c.box(.1, .55, 1.55, .92, .6, 0, dk); for (const s of [-1, 1]) { c.box(2.5, .66, .02, -.42, .64, s * .785, 0x2c3035); c.box(.7, .05, .05, .1, .8, s * .76, 0x4a5057); }
  
  const cage = (a, d) => c.tube(a, d, .021, 0xdfe3e6);
  for (const s of [-1, 1]) { cage([.7, .4, s * .72], [.72, .97, s * .72]); cage([.7, .98, s * .71], [.17, 1.33, s * .61]); cage([.17, 1.33, s * .61], [-.55, 1.33, s * .61]); cage([-.55, 1.33, s * .61], [-.55, .34, s * .7]); cage([-.55, 1.3, s * .61], [-1.7, .6, s * .62]); cage([.68, .55, s * .73], [-.55, .82, s * .73]); cage([.68, .8, s * .73], [-.55, .5, s * .73]); }
  cage([.17, 1.33, -.61], [.17, 1.33, .61]); cage([-.55, 1.33, -.61], [-.55, 1.33, .61]); cage([-.55, 1.33, -.61], [-.55, .5, .65]); cage([-.55, 1.33, .61], [-.55, .5, -.65]);
  // bucket seats: a curved shell with raised sides, head rest wings and belt slots
  const shell = std({ vertexColors: false, color: 0x1a1c20, roughness: .92, side: THREE.DoubleSide }); for (const z of [-.37, .37]) { const wing = (u, a, b) => lerp(a, b, Math.pow(Math.abs(u), 3.2));
    body.add(gridMesh(22, 26, (i, j) => { const u = i / 11 - 1, v = j / 26, y = lerp(.42, 1.245, v), half = lerp(.235, .165, smooth(.55, .95, v)) * (1 - .25 * Math.pow(v, 14)), side = wing(u, 0, lerp(.2, .13, v) + .07 * smooth(.72, .92, v)); return [-.44 - .13 * v + side, y, z + u * half, u, v]; }, shell), gridMesh(22, 14, (i, j) => { const u = i / 11 - 1, v = j / 14; return [lerp(-.46, .06, v), .45 + .035 * v + wing(u, 0, .13) * (1 - .35 * v), z + u * .235, u, v]; }, shell));
    for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) c.tube([-.44 - .13 * i / 10 + lerp(.2, .13, i / 10) + .004, lerp(.5, 1.05, i / 10), z + s * .232 * (1 - .012 * i)], [-.44 - .13 * (i + 1) / 10 + lerp(.2, .13, (i + 1) / 10) + .004, lerp(.5, 1.05, (i + 1) / 10), z + s * .232 * (1 - .012 * (i + 1))], .006, 0xc92a24); c.box(.012, .022, .07, -.55, 1.0, z + s * .07, 0xb3201c); } c.box(.46, .05, .4, -.2, .4, z, 0x2a2d31); }
  cabinTrim(body, c);
  cabinFit(body);
  body.add(c.mesh(MAT.matte));
  const dc = document.createElement('canvas'); dc.width = 256; dc.height = 112; const dashT = new THREE.CanvasTexture(dc); dashT.colorSpace = THREE.SRGBColorSpace;
  const dash = new THREE.Mesh(new THREE.PlaneGeometry(.3, .13), new THREE.MeshBasicMaterial({ map: dashT, toneMapped: false })); dash.position.set(.49, 1.08, -.37); dash.rotation.y = -Math.PI / 2; body.add(dash);
  // steering wheel with gloves
  const st = new THREE.Group(); st.position.set(.3, .87, -.37); st.rotation.set(0, -Math.PI / 2, 0); st.rotation.order = 'YXZ'; st.rotation.x = -.3;
  const sw = new Builder(), wheelSpin = new THREE.Group(); sw.add(new THREE.TorusGeometry(.165, .0165, 14, 56), 0x232528); for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; sw.box(.0035, .002, .012, Math.cos(a) * .165, Math.sin(a) * .165, .0165, 0x8f959a, 0, 0, a); } sw.box(.008, .034, .012, 0, .165, .0115, 0xf2b632);
  for (const a of [0, Math.PI, -Math.PI / 2]) { sw.box(.115, .034, .007, Math.cos(a) * .098, Math.sin(a) * .098, 0, 0xb9bec2, 0, 0, a); for (const r of [.085, .115]) sw.cyl(.008, .008, .009, Math.cos(a) * r, Math.sin(a) * r, 0, 0x1b1d1f, Math.PI / 2, 0, 0, 12); } sw.cyl(.052, .056, .022, 0, 0, .004, 0x1d1f22, Math.PI / 2, 0, 0, 28); if (!IMG.hub) sw.cyl(.03, .03, .006, 0, 0, .017, 0xd8262c, Math.PI / 2, 0, 0, 24); const hubP = picture('hub', 640, 640); if (hubP) { const R = .058, f = new THREE.Mesh(new THREE.CircleGeometry(R, 56), panelMesh(hubP, 1, 1, .1).material); f.position.z = .0165; wheelSpin.add(f); sw.cyl(R, R + .003, .016, 0, 0, .008, 0x17191b, Math.PI / 2, 0, 0, 56); sw.cyl(.0175, .0188, .008, 0, 0, .0185, 0xd8262c, Math.PI / 2, 0, 0, 36); [[90, 0x2a62b8], [30, 0xe0b02c], [-30, 0x2a9a55], [-90, 0xf0802a], [-150, 0xe4e6e8], [150, 0x7f93a8]].forEach(([a, c]) => sw.cyl(.0046, .005, .006, Math.cos(a * Math.PI / 180) * R * .578, Math.sin(a * Math.PI / 180) * R * .578, .0175, c, Math.PI / 2, 0, 0, 22)); } else for (const [x, y, c] of [[-.052, .042, 0x2fae55], [.052, .042, 0xf2b632], [-.05, -.038, 0x2f7be0], [.05, -.038, 0xe9ebed]]) { sw.cyl(.013, .013, .012, x, y, .006, 0x26292c, Math.PI / 2, 0, 0, 14); sw.cyl(.0085, .0085, .016, x, y, .008, c, Math.PI / 2, 0, 0, 14); } sw.cyl(.016, .016, .12, 0, 0, -.065, 0x55595d, Math.PI / 2);
  wheelSpin.add(sw.mesh(fabric(std({ roughness: .6 }), 0, '', ['suedeT', .09, .8]))); st.add(wheelSpin); body.add(st); const driver = makeDriver(body, st);
  const wheels = [[WB, -1], [WB, 1], [-WB, -1], [-WB, 1]].map(([x, s]) => { const p = new THREE.Group(), w = makeWheel(); p.position.set(x, WR, s * TRACK); p.add(w); const ca = new Builder(); ca.box(.09, .2, .075, x > 0 ? -.125 : .125, .02, s * .035, 0xd8262c); p.add(ca.mesh(MAT.paint)); car.add(p); return { p, w, front: x > 0, s }; });
  const door = makeDoor(body);
  let dashAt = -1;
  const pose = (q, t, view) => {
    car.position.set(q.x, q.y, q.z); car.rotation.set(-q.roll, -q.yaw, q.pitch, 'YZX');
    body.rotation.set(-q.br, 0, q.bp); body.position.y = q.heave;
    for (const w of wheels) { w.p.rotation.y = w.front ? -q.steer : 0; w.w.rotation.z = -(w.front ? q.spinF : q.spinR); w.w.userData.blur((w.front ? q.v : Math.max(q.v, q.v > .5 || q.smoke > .1 ? q.smoke * 24 : 0)) / WR); w.p.position.y = WR + (q.air > .05 ? -.06 : 0); }
    wheelSpin.rotation.z = -q.steer * 2.6;
    wing.rotation.z = -clamp(q.air > .1 ? .5 : Math.abs(q.beta) * .5 + .05, 0, .6);
    const inside = view === 'cockpit', cabin = inside || view === 'cabin'; glass.material.opacity = cabin ? .06 : .36; driver.update(q, inside, shiftAt(t)); body.userData.lever.rotation.z = body.userData.stroke * .16; cabinLive(body, q, t);
    const k = Math.floor(t * 20); if (k !== dashAt) { dashAt = k; drawDash(dc.getContext('2d'), q); dashT.needsUpdate = true; }
  };
  // head lamps: two real light cones, a soft visible beam and a glare towards the camera
  const spots = [-1, 1].map(s => { const L = new THREE.SpotLight(0xfff0d2, 0, 75, .5, .95, 1.5); L.position.set(2.3, .69, s * .5); L.target.position.set(16, .1, s * 2.6); body.add(L, L.target); return L; });
  const addB = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, beamM = new THREE.ShaderMaterial({ ...addB, side: THREE.DoubleSide, uniforms: { k: { value: 0 } }, vertexShader: 'varying float u; varying vec3 n,v; void main(){u=uv.y;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float k; varying float u; varying vec3 n,v; void main(){float e=clamp(u,0.,1.),f=pow(clamp(abs(dot(normalize(n),normalize(v))),0.,1.),1.6);gl_FragColor=vec4(1.,.93,.78,clamp(k*.2*f*e*e*smoothstep(.0,.35,e)*(1.-smoothstep(.97,1.,e))*smoothstep(.3,2.5,length(v)),0.,1.));}' });
  const beams = new THREE.Group(); for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(.1, 2.0, 11, 40, 1, true); g.translate(0, -5.5, 0); g.rotateZ(Math.PI / 2 + .035); const m = new THREE.Mesh(g, beamM); m.position.set(2.16, .69, s * .5); m.rotation.y = -s * .09; m.renderOrder = 6; beams.add(m); } body.add(beams);
  const glowT = canvasTex(256, 256, (g, w) => { let G = g.createRadialGradient(128, 128, 0, 128, 128, 128); G.addColorStop(0, 'rgba(255,250,235,1)'); G.addColorStop(.08, 'rgba(255,240,205,.75)'); G.addColorStop(.3, 'rgba(255,220,160,.16)'); G.addColorStop(1, 'rgba(255,210,150,0)'); g.fillStyle = G; g.fillRect(0, 0, w, w); G = g.createLinearGradient(0, 0, w, 0); G.addColorStop(0, 'rgba(255,235,200,0)'); G.addColorStop(.5, 'rgba(255,240,215,.5)'); G.addColorStop(1, 'rgba(255,235,200,0)'); g.fillStyle = G; g.fillRect(0, 126, w, 4); }, { repeat: false }), glare = [-.595, -.4, .4, .595].map(z => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, ...addB, opacity: 0 })); s.position.set(2.2, .69, z); s.scale.setScalar(1.15); s.renderOrder = 7; body.add(s); s.onBeforeRender = () => {}; return s; });
  let lit = 0; const f = new V3(), w = new V3(), lights = { set(k) { lit = k; spots.forEach(s => s.intensity = k * 330); beamM.uniforms.k.value = k; beams.visible = k > .02; coreMat.emissiveIntensity = .55 + k * 5; }, face(cam) { f.set(1, 0, 0).transformDirection(body.matrixWorld); for (const s of glare) { w.copy(cam.position).sub(s.getWorldPosition(new V3())); const d = w.length(), a = w.normalize().dot(f); s.visible = lit > .02 && a > .1; s.material.opacity = lit * clamp(a) ** 3 * .95; s.scale.setScalar(1.0 + d * .035); } } };
  return { car, body, wheels, pose, lights, door };
}
// the driver's door: a cut in the finished body (six planes) and a separate door on hinges, shown only while it is open
function makeDoor(body) {
  const planes = [[0, 0, 1, .60], [-1, 0, 0, -.15], [1, 0, 0, -.8], [0, -1, 0, .3], [0, 1, 0, -1.335], [.55, .84, 0, -1.215]].map(([x, y, z, w]) => new THREE.Plane(new V3(x, y, z), w)), live = planes.map(() => new THREE.Plane(new V3(0, 1, 0), 1e6)), copies = new Map(), shared = new Set(Object.values(MAT));
  let shell = null; body.traverse(o => { if (!o.isMesh || !o.material.isMeshStandardMaterial) return; let m = o.material; if (m.map && !shell && o.geometry.attributes.position.getZ(0) < -.5) shell = m; if (shared.has(m)) { if (!copies.has(m)) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.userData.shared = 1; copies.set(m, c); } m = o.material = copies.get(m); } if (m.transparent) return; m.clippingPlanes = live; m.clipIntersection = true; });
  const g = new THREE.Group(), H = [.8, 0, -.85], skin = shell.clone(); skin.clippingPlanes = null; skin.side = THREE.FrontSide; g.position.set(...H); g.visible = false; body.add(g);
  const at = (i, j, d) => { const x = lerp(-.15, .8, i / 20), y = lerp(.3, beltY(x), j / 16); return [x - H[0], y, -hw(x, y) + d - H[2], (x + 2.2) / 4.4, (y - .18) / .9]; };
  g.add(gridMesh(20, 16, (i, j) => at(i, j, 0), skin, true)); const dt = new THREE.Texture(IMG.doorIn); dt.colorSpace = THREE.SRGBColorSpace; dt.anisotropy = 8; dt.needsUpdate = true; g.add(gridMesh(20, 16, (i, j) => [...at(i, j, .055).slice(0, 3), i / 20, j / 16], clear({ map: dt, roughness: .55, side: THREE.DoubleSide }), false));
  const b = new Builder(); b.box(.95, .02, .06, -.475, .305, .03, 0x17191c); b.box(.02, .66, .06, -.945, .64, .03, 0x17191c); b.box(.02, .62, .06, -.005, .62, .03, 0x17191c); b.box(.95, .025, .065, -.475, .965, .06, 0x101214); g.add(b.mesh(clear({ vertexColors: true })));
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return { set(k) { const on = k > .002; g.visible = on; g.rotation.y = -k * 1.3; live.forEach((p, i) => on ? p.copy(planes[i]).applyMatrix4(body.matrixWorld) : p.set(p.normal.set(0, 1, 0), 1e6)); } };
}
// gear changes are read from the route: w = how far the right hand has moved to the lever, stroke = pull (+) or push (-)
function shiftAt(t) {
  const c = chapterAt(t); if (!c.shifts) { c.shifts = []; for (let i = 1; i < c.N; i++) { const d = c.D.gear[i] - c.D.gear[i - 1]; if (d) c.shifts.push([c.t + i / HZ, Math.sign(d)]); } } let w = 0, stroke = 0, prev = -9; for (const [s, d] of c.shifts) { const u = t - s; w = Math.max(w, Math.min(smooth(-.42, -.1, u), 1 - smooth(.16, .5, u))); if (s - prev < 1.0 && t > prev && t < s) w = 1; prev = s; stroke += d * smooth(-.07, .01, u) * (1 - smooth(.05, .16, u)); } return { w, stroke };
}
// everything the in-car camera looks at: dashboard, switches, levers, padding, door cards, head lining
function cabinTrim(body, c) {
  const suede = (col, amp = .5, top = 0) => fabric(std({ vertexColors: false, color: col, roughness: .97, side: THREE.DoubleSide }), amp, '', ['suedeT', .3, .9, top]), carbon = tiled('carbon', 1, 1) || canvasTex(128, 128, (g, w) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const k = ((x + y) & 3) < 2, G = g.createLinearGradient(x * 8, y * 8, x * 8 + (k ? 8 : 0), y * 8 + (k ? 0 : 8)); G.addColorStop(0, k ? '#34373b' : '#17181a'); G.addColorStop(1, k ? '#212327' : '#26282c'); g.fillStyle = G; g.fillRect(x * 8, y * 8, 8, 8); } }), cf = (u, v) => { const t = carbon.clone(); t.repeat.set(u, v); t.needsUpdate = true; return new THREE.MeshPhysicalMaterial({ map: t, roughness: .38, clearcoat: .9, clearcoatRoughness: .1, side: THREE.DoubleSide }); };
  // dash top rolls over to a carbon face; a hood rises over the display
  const hood = z => Math.exp(-(((z + .37) / .2) ** 4)), top = [[.9, .955], [.78, .99], [.66, 1.0], [.56, .998], [.51, .985], [.488, .962], [.486, .935], [.505, .915]]; body.add(gridMesh(7, 60, (i, j) => { const z = lerp(-.77, .77, j / 60), h = hood(z) * [0, .0, .02, .03, .02, .01, 0, 0][i], edge = Math.pow(Math.abs(z) / .77, 8) * .05; return [top[i][0] + edge * .3, top[i][1] + h - edge, z, i / 7, j / 60]; }, suede(0x34383d)));
  body.add(gridMesh(4, 40, (i, j) => { const z = lerp(-.77, .77, j / 40); return [lerp(.505, .6, i / 4) + .02 * Math.sin(i / 4 * Math.PI), lerp(.916, .72, i / 4), z, i / 4, j / 40]; }, cf(3, 20))); c.box(.02, .012, 1.5, .497, .913, 0, 0xb3201c);
  const s = new Builder(), H = Math.PI / 2; // display housing with screws, brackets and warning lamps
  s.box(.035, .165, .34, .518, 1.085, -.37, 0x141518); s.box(.05, .012, .35, .505, 1.17, -.37, 0x1f2226); for (const z of [-1, 1]) { s.box(.02, .09, .02, .53, .995, -.37 + z * .1, 0x8b9195); for (const y of [-1, 1]) s.cyl(.0055, .0055, .008, .498, 1.085 + y * .073, -.37 + z * .16, 0xb8bdc1, 0, 0, H, 10); } [0x2fae55, 0xf2b632, 0xd8262c].forEach((k, i) => s.ball(.006, .5, 1.163, -.4 + i * .03, k));
  // centre panel: toggles with guards, starter, knobs and a breaker row
  const P = new THREE.Group(); P.position.set(.485, .85, .04); P.rotation.set(0, -H, 0, 'YXZ'); P.rotation.x = -.16; const b = new Builder(), face = new THREE.Mesh(new THREE.PlaneGeometry(.36, .2), std({ vertexColors: false, roughness: .55, map: canvasTex(720, 400, (g, w, h) => { g.fillStyle = '#1b1d20'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5c6166'; g.lineWidth = 5; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = '#e8eaec'; g.textAlign = 'center'; g.font = '700 25px "Noto Sans TC",Arial,sans-serif'; ['點火', '油泵', '風扇', '車燈', '雨刷'].forEach((t, i) => g.fillText(t, 90 + i * 135, 60)); ['煞車比', '增壓', '防滑'].forEach((t, i) => g.fillText(t, 120 + i * 170, 375)); g.fillText('啟動', 625, 375); g.strokeStyle = '#8f9498'; g.lineWidth = 3; for (let i = 0; i < 3; i++) for (let k = 0; k <= 10; k++) { const a = Math.PI * (.8 + k * .14); g.beginPath(); g.moveTo(120 + i * 170 + Math.cos(a) * 58, 275 + Math.sin(a) * 58); g.lineTo(120 + i * 170 + Math.cos(a) * 68, 275 + Math.sin(a) * 68); g.stroke(); } }, { repeat: false }) })); const pic = picture('racePanel', 1536, 864); if (pic) face.material = panelMesh(labelled(pic, 1536, 864, (g, k) => ['點火', '油泵', '風扇', '車燈', '雨刷', '防滑', '增壓', '通話'].forEach((w, i) => k(w, [57, 137, 212, 288, 365, 445, 521, 597][i] / 657 * 1536, 283, 40))), .36, .2).material; P.add(face);
  const px = u => (u / 720 - .5) * .36, py = v => (.5 - v / 400) * .2; if (pic) { const at = (x, y) => [(x / 657 - .5) * .36, (.5 - y / 370) * .2]; for (const X of [57, 137, 212, 288, 365, 445, 521, 597]) { const [x, y] = at(X, 47); b.box(.0165, .0205, .012, x, y, .008, 0xc9221c, -.18); b.box(.0165, .004, .016, x, y + .0105, .008, 0xd8362e); const q = at(X, 84); b.tube([q[0], q[1] + .004, .002], [q[0], q[1] + .002, .017], .0028, 0xc8ccd0); } for (const [X, Y, R, c] of [[158, 227, .0165, 0xd8262c], [227, 187, .0065, 0x2b6fd0], [273, 187, .0065, 0x2fae55], [366, 187, .0065, 0xe8c22a], [273, 269, .0065, 0xe8c22a], [319, 269, .0065, 0xd8262c], [366, 269, .0065, 0x2b6fd0], [625, 187, .0065, 0xe8842a], [543, 247, .0055, 0x2fae55]]) { const [x, y] = at(X, Y); b.cyl(R * .94, R, .008 + R * .4, x, y, .003, c, H, 0, 0, 26); b.add(new THREE.TorusGeometry(R * 1.2, R * .16, 8, 28), 0x8b9196, b.mat(x, y, .002)); } for (const X of [30, 63, 97, 406, 440, 474, 507, 580]) { const [x, y] = at(X, 244); b.cyl(.0055, .0055, .003, x, y, .002, 0x9ba1a6, H, 0, 0, 6); b.tube([x, y, .002], [x, y + .008, .018], .0026, 0xd9dcdf); b.ball(.0036, x, y + .008, .018, 0xe4e7ea, 1, 1, 1, 12); } }
  else for (let i = 0; i < 5; i++) { const x = px(90 + i * 135), y = py(125); b.cyl(.0095, .0095, .008, x, y, .004, 0x9ba1a6, H, 0, 0, 6); b.tube([x, y, .006], [x, y + (i === 4 ? -.012 : .012), .03], .0036, 0xd9dcdf); b.ball(.0052, x, y + (i === 4 ? -.012 : .012), .031, 0xeceeef); if (i === 0) b.box(.022, .036, .006, x, y + .026, .024, 0xd8262c, .5); b.ball(.0042, x, y - .024, .002, i < 4 ? 0x4be07a : 0x5a1512); for (const q of [-1, 1]) b.box(.0025, .03, .02, x + q * .017, y, .01, 0x6f757a); }
  if (!pic) for (let i = 0; i < 3; i++) { const x = px(120 + i * 170), y = py(275); b.cyl(.0165, .019, .02, x, y, .01, [0xb3201c, 0x2b7fd0, 0x2e3237][i], H, 0, 0, 22); b.box(.003, .014, .003, x, y + .008, .021, 0xf1f1ee, 0, 0, .4 * i); } if (!pic) { b.cyl(.026, .028, .008, px(625), py(275), .004, 0x9ba1a6, H, 0, 0, 26); b.cyl(.02, .021, .016, px(625), py(275), .008, 0xd8262c, H, 0, 0, 26); } for (const x of [-1, 1]) for (const y of [-1, 1]) b.cyl(.005, .005, .006, x * .17, y * .09, .003, 0xb8bdc1, H, 0, 0, 8); const pm = b.mesh(std({ roughness: .35, metalness: .25 })); P.add(pm); body.add(P);
  // passenger side: maker's plate and grab bar; round vents
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(.3, .075), clear({ map: canvasTex(600, 150, (g, w, h) => { g.fillStyle = '#e9ebec'; g.fillRect(0, 0, w, h); g.fillStyle = '#c92a24'; g.fillRect(0, 0, 150, h); g.fillStyle = '#fff'; g.font = '900 italic 84px "Arial Black",sans-serif'; g.textAlign = 'center'; g.fillText('199', 75, 106, 130); g.fillStyle = '#17191c'; g.font = '900 66px "Noto Sans TC",sans-serif'; g.fillText('佛羅里達飄移', 375, 100, 420); }, { repeat: false }) })); plate.position.set(.503, .87, .47); plate.rotation.set(0, -H, 0, 'YXZ'); plate.rotation.x = -.42; body.add(plate);
  s.tube([.47, .815, .36], [.47, .815, .6], .011, 0x9ba1a6); for (const z of [.36, .6]) s.tube([.47, .815, z], [.56, .815, z], .011, 0x9ba1a6); for (const z of [-.66, -.13, .69]) { s.cyl(.043, .043, .02, .497, .955, z, 0x2f3338, 0, 0, H, 26); s.cyl(.035, .035, .022, .495, .955, z, 0x08090a, 0, 0, H, 22); for (let i = -2; i <= 2; i++) s.box(.006, .0035, .062 - Math.abs(i) * .008, .483, .955 + i * .012, z, 0x43484d); }
  // hydraulic handbrake and sequential shifter, with boots and rods
  s.tube([.1, .55, .07], [.13, .9, .06], .013, 0x9ba1a6); limb(s, [.128, .87, .06], [.14, 1.03, .057], .0205, .023, 0x16171a); for (let i = 0; i < 6; i++) s.cyl(.0238, .0238, .005, .1295 + i * .0018, .885 + i * .024, .0597 - i * .0005, 0x2f3338, 0, 0, -.07, 18); s.cyl(.022, .022, .012, .142, 1.05, .0565, 0xd8262c, 0, 0, -.07, 18); s.cyl(.019, .019, .15, .2, .62, .07, 0x2b7fd0, 0, 0, H, 16); s.tube([.12, .64, .07], [.14, .62, .07], .01, 0xd9dcdf); s.box(.2, .03, .08, .12, .55, .07, 0x9ba1a6);
  const lv = new Builder(), lever = new THREE.Group(); lever.position.set(.2, .56, -.09); lv.tube([0, 0, 0], [.012, .33, -.01], .0115, 0xc9cdd0); lv.ball(.029, .014, .37, -.01, 0xd8262c, 1, 1.12, 1, 24); lv.cyl(.031, .031, .003, .014, .37, -.01, 0xf1f1ee, 0, 0, 0, 24); lv.cyl(.013, .017, .035, .013, .333, -.01, 0x2a2d31, 0, 0, 0, 18); lv.cyl(.016, .016, .02, .008, .2, -.006, 0xb3201c, 0, 0, 0, 16); lever.add(lv.mesh(std({ roughness: .3, metalness: .25 }))); body.add(lever); body.userData.lever = lever; for (let i = 0; i < 5; i++) s.cyl(.05 - i * .007, .056 - i * .007, .022, .2, .565 + i * .02, -.09, i % 2 ? 0x1b1c1f : 0x25282c, 0, 0, 0, 20); s.box(.34, .06, .12, .16, .53, -.01, 0x33373b);
  // roll bar padding with ties, extinguisher, net straps on the doors, roof hatch
  const pad = (a, d) => { limb(s, a, d, .034, .034, 0x1d1f22); for (let i = 1; i < 5; i++) { const p = a.map((v, k) => lerp(v, d[k], i / 5)); limb(s, p, p.map((v, k) => v + (d[k] - a[k]) * .004), .0355, .0355, 0x33373b); } }; for (const q of [-1, 1]) { pad([.62, 1.03, q * .694], [.2, 1.315, q * .615]); pad([.1, 1.33, q * .61], [-.5, 1.33, q * .61]); } pad([.17, 1.33, -.55], [.17, 1.33, .55]);
  s.cyl(.055, .055, .3, .42, .47, .42, 0xc92a24, H, 0, 0, 24); s.ball(.055, .42, .47, .57, 0xc92a24); s.cyl(.022, .022, .05, .42, .47, .645, 0x2a2d31, H, 0, 0, 14); for (const z of [.34, .5]) s.cyl(.0575, .0575, .018, .42, .47, z, 0xb8bdc1, H, 0, 0, 24);
  body.add(s.mesh(fabric(std({ roughness: .42, metalness: .12 }), 0, '', ['metalT', .4, .35, 1.2]))); for (const q of [-1, 1]) { body.add(gridMesh(20, 8, (i, j) => { const x = lerp(-.55, .8, i / 20), v = j / 8; return [x, lerp(.36, .93, v), q * (.768 - .02 * Math.sin(v * Math.PI)), i / 20, v]; }, cf(20, 9))); c.box(.17, .03, .012, .2, .86, q * .742, 0xb3201c); c.box(1.36, .03, .03, .12, .945, q * .752, 0x1f2226); }
  body.add(gridMesh(16, 12, (i, j) => { const u = i / 16, v = j / 12 * 2 - 1; return [lerp(.2, -1.78, u), 1.338 + .012 * (1 - v ** 4), v * .69, u, v]; }, suede(0x5a5f65, .7, 1.2))); c.box(.42, .012, .42, -.3, 1.338, 0, 0x2c3034); c.box(.36, .016, .36, -.3, 1.334, 0, 0x3d4247);
}
function drawDash(g, q) {
  g.fillStyle = '#140a02'; g.fillRect(0, 0, 256, 112); const n = clamp(q.rpm / 9500);
  for (let i = 0; i < 24; i++) { g.fillStyle = i / 24 < n ? (i > 19 ? '#ff3b1f' : '#ffb21c') : '#3a2208'; g.fillRect(8 + i * 10, 8, 7, 22); }
  g.fillStyle = '#ffb21c'; g.font = '700 58px monospace'; g.textAlign = 'right'; g.fillText(Math.round(q.v * 2.23694), 190, 96); g.font = '700 16px monospace'; g.fillText('MPH', 238, 96); g.textAlign = 'left'; g.fillStyle = '#ff5a2a'; g.font = '700 46px monospace'; g.fillText(q.v < .3 && q.rpm < 2000 ? 'N' : q.gear + 1, 14, 90);
}
