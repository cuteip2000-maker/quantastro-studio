// The seven stretches of the real road: what each one adds around the driven line.
const MIST_DAY = { top: 0x9fb4bd, hor: 0xd3dedd, sun: [-.42, .74, .38], sunC: 0xfff2df, sunI: 2.1, amb: 1.35, fog: 0xc3d1d2, low: -30, haze: 1.25, cloud: .30, smoke: 0xd3dce1, air: .55 };
const padFall = (ux, uz, h = 5) => function (x, z, e) { const d = Math.hypot(x - this.x, z - this.z) || 1, c = ((x - this.x) * ux + (z - this.z) * uz) / d, up = -.3 + smooth(.8, 4, e) * h + Math.max(0, e - 3) * .75, dn = -.3 - Math.max(0, e - .6) * .7; return e < .8 ? -.32 : lerp(dn, up, smooth(-.12, .3, c)); };
const disc = (x, z, y, hw, u, h) => ({ x, z, y, hw, pad: 1, fall: padFall(u[0], u[1], h) });
// what no map shows: the level of the valley mist, the lettering over the tunnel, and the garage the truck starts from
const SPEC = {
  foot: { seed: 1, low: -10, back: garage, names: ['通天大道'] }, bends: { seed: 2, low: -20 }, valley: { seed: 3, low: -30 }, station: { seed: 4, low: -30, names: ['天門隧道', '天門隧道'] },
  cliff: { seed: 5, low: -40 }, stack: { seed: 6, gorge: 7, low: -40 }, gate: { seed: 7, low: -40, haze: .9 },
};
for (const k in SPEC) { const S = SPEC[k], P = S.place = PLACE[k], G = GATE, [x, z] = P.to(...HOLE), near = k === 'gate'; S.gate = { a: UPHILL - P.turn, y: G.y1 - P.y, w: G.w, h: G.h, at: [x, z], top: 2.3, sw: G.sw }; if (near) S.gate.stairs = [G.sx, G.y0 - P.y, G.sz]; }
function makeSet(name, chs) {
  const g = new THREE.Group(), r = rng(name.length * 97 + name.charCodeAt(0)), spec = SPEC[name], ctx = { g, r, chs, acts: [], name, spec, obst: [], mood: { ...MIST_DAY, low: spec.low, haze: spec.haze || MIST_DAY.haze }, starCam: {}, keep: [], pads: [], dress: [] };
  ctx.mark = n => { for (const c of chs) if (c.marks[n]) return c.marks[n]; }; ctx.mid = n => { const c = chs.find(c => c.marks[n]), m = c.marks[n]; return [m.c[0], m.y, m.c[1]]; };
  const st = ctx.st = stations(chs, spec); SETDEF[name](ctx, st); neighbours(st, ctx.pads); makeLand(ctx, st, ctx.pads, spec); layRoad(ctx, st); layPads(ctx); holdWalls(ctx, st); rockFaces(ctx, st); guards(ctx, st); tunnels(ctx, st, spec.names); bridges(ctx, st);
  for (const f of ctx.dress) f(); for (const p of planned(ctx)) ctx.keep.push(p); grow(ctx, st, ctx.keep); if (spec.gate) heavenGate(ctx, spec.gate);
  const cl = []; for (let i = 0; i < 46; i++) { const a = r() * TAU, d = 190 + 900 * Math.pow(r(), .8), s = 120 + r() * 260 + d * .15; cl.push({ p: [spec.c[0] + Math.cos(a) * d, spec.low - 40 + r() * 190, spec.c[1] + Math.sin(a) * d, s], q: [.16 + r() * .30, r() * TAU, .4 + r()] }); } clouds(ctx, cl);
  ctx.tubes = runs(st, p => p.tun).map(L => L.map((p, i) => ({ x: p.x, y: p.y, z: p.z, deep: smooth(-1, 6, spec.back && L[0].s < 0 ? L.length - 1 - i : Math.min(i, L.length - 1 - i)) }))); ctx.dark = runs(st, p => p.tun).map(L => [spec.back && L[0].s < 0 ? -99 : L[0].s, L[L.length - 1].s]); return ctx;
}
function layPads(ctx) { // paved yards; edge stones stand on the side that drops away
  const blocks = []; for (const p of ctx.pads) { const g = new THREE.CircleGeometry(p.hw + .35, 72).rotateX(-Math.PI / 2), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, (P.getX(i) + p.x) / 12, (P.getZ(i) + p.z) / 12); const m = new THREE.Mesh(g, PADM()); m.position.set(p.x, p.y - .015, p.z); m.receiveShadow = true; ctx.g.add(m);
    const n = Math.round(TAU * p.hw / 2.6); for (let i = 0; i < n; i++) { const a = i / n * TAU, x = p.x + Math.cos(a) * (p.hw - .1), z = p.z + Math.sin(a) * (p.hw - .1); if (ctx.pads.some(q => q !== p && Math.hypot(q.x - x, q.z - z) < q.hw + .5)) continue; if (ctx.st.some(q => Math.hypot(q.x - x, q.z - z) < q.hw + 1.6)) continue; if (p.fall(p.x + Math.cos(a) * (p.hw + 5), p.z + Math.sin(a) * (p.hw + 5), 5) < 0) blocks.push([x, p.y, z, a]); else ctx.wallPts?.push([x, z]); } }
  { const r = ctx.r, P = []; for (const p of ctx.pads) for (let i = 0; i < p.hw * 1.1; i++) { const a = r() * TAU, d = Math.sqrt(r()) * p.hw * .5, q = 4 + r() * (p.hw * .38), s = r() * TAU, L = 1 + r() * 5, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; for (const o of [0, 1.7]) { const w = .15 + r() * .12, g = new THREE.RingGeometry(q + o, q + o + w, 40, 1, s, L).toNonIndexed().attributes.position; if (Math.hypot(x - p.x, z - p.z) + q + o + w > p.hw - .5) continue; for (let k = 0; k < g.count; k++) P.push(x + g.getX(k), p.y + .012, z + g.getY(k)); } } // rings left by earlier runs
    if (P.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x262422, transparent: true, opacity: .16, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, side: THREE.DoubleSide })); m.renderOrder = 1; ctx.g.add(m); } }
  if (blocks.length) { const b = new Builder(), r = ctx.r; for (const [x, y, z, a] of blocks) { const l = .62 + r() * .3, c = new THREE.Color(l, l, l * .97).getHex(); b.box(.42, .8, 1.6, x, y + .36, z, c, 0, -a + (r() - .5) * .06, 0); } ctx.g.add(b.mesh(CONC)); }
}
function garage(ctx, p) { // the blind end of the starting tunnel, painted with the mountain's name
  const w = new THREE.Mesh(new THREE.PlaneGeometry(11, 6.6), weather(new THREE.MeshStandardMaterial({ roughness: .95, envMapIntensity: .05, map: canvasTex(2048, 1229, (g, W, H) => { const r = rng(4); g.fillStyle = '#77756e'; g.fillRect(0, 0, W, H); if (IMG.concrete) { g.globalAlpha = .8; g.drawImage(IMG.concrete, 0, 0, W, H); g.globalAlpha = 1; } const m = (x0, y0, s, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 16) g.lineTo(x, y0 - s * (.5 + .5 * Math.sin(x * .004 + x0)) * (.6 + .5 * fbm(x * .006, x0, 1, 4)) - s * .3 * fbm(x * .02, x0, 5, 3)); g.lineTo(W, H); g.fill(); }; m(1, 900, 520, 'rgba(60,72,72,.35)'); m(3, 1010, 420, 'rgba(38,48,48,.5)'); m(5, 1120, 300, 'rgba(18,24,24,.7)'); g.fillStyle = 'rgba(20,22,22,.92)'; g.font = '900 420px "Noto Serif TC","Songti TC","PMingLiU","Noto Sans TC",serif'; g.textAlign = 'center'; g.fillText('天門山', W / 2, 560); g.fillStyle = '#a5231c'; g.fillRect(1660, 640, 120, 120); g.fillStyle = '#e9e2d2'; g.font = '900 56px "Noto Sans TC"'; g.fillText('飄', 1720, 695); g.fillText('移', 1720, 750); speckle(g, W, H, 9000, ['rgba(120,118,110,.4)'], r, 1, 5); }, { repeat: false }) }), 1)); w.position.set(...off(p, 0, 3)); w.rotation.y = -p.th + Math.PI / 2; ctx.g.add(w);
  const b = new Builder(), L = new Builder(); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) L.box(1.3, .05, .12, -10 + i * 14, 5.25, s * 2.6, 0xffffff); for (const s of [-1, 1]) for (const x of [-12, -9.5]) { b.cyl(.3, .3, .9, x, .45, s * 3.9, s > 0 ? 0x2b5a78 : 0x7c2a22, 0, 0, 0, 24); } ctx.g.add(b.mesh(MAT.matte), L.mesh(new THREE.MeshBasicMaterial({ color: 0xfff2d8 }), false)); for (const x of [-9, 6, 24]) { const l = new THREE.PointLight(0xffe9c8, 34, 26, 1.7); l.position.set(x, 4.8, 0); l.intensity = 24; ctx.g.add(l); }
}
const roadPt = (ch, t, l, y = 0) => { const q = sample(ch, t); return [q.x - Math.sin(q.th) * l, q.gnd + y, q.z + Math.cos(q.th) * l, q.th]; };
const chAt = (ctx, t) => ctx.chs.find(c => t >= c.t && t < c.end);
const outerSide = (p) => ['down', 'air'].includes(p.free[1].kind) || p.free[1].kind === 'leg' && p.free[1].dy < 0 ? 1 : ['down', 'air'].includes(p.free[-1].kind) || p.free[-1].kind === 'leg' && p.free[-1].dy < 0 ? -1 : 0;
function flagRow(ctx) { ctx.dress.push(() => { const L = []; for (const s of [-1, 1]) { let n = -1e9; for (const p of ctx.st) if (p.g.flags && (['down', 'air'].includes(p.free[s].kind) || p.free[s].kind === 'leg' && p.free[s].dy < 0) && p.s > n) { n = p.s + 3.1; L.push([...off(p, s * (p.hw + .75), 0), -.5 + ctx.r() * .3]); ctx.obst.push([L[L.length - 1][0], L[L.length - 1][2], 1]); } } flags(ctx, L); }); }
function mirrorAt(ctx, ...at) { ctx.dress.push(() => { for (const s of at) { const q = ctx.spec.place.road(s), l = -Math.sign(q.k) * 7.6, x = q.x - Math.sin(q.th) * l, z = q.z + Math.cos(q.th) * l; if (ctx.st.some(p => Math.hypot(p.x - x, p.z - z) < p.hw + .8)) continue; ctx.g.add(place(roadMirror(), x, Math.max(q.y - .3, ctx.h(x, z) - .2), z, -q.th - Math.PI / 2 - Math.sign(q.k) * .3)); ctx.keep.push([x, z, 1.4]); ctx.obst.push([x, z, .7]); } }); } // round mirrors on the outside of tight bends
// a level yard cut into the hillside: the bank rises on the side where the survey says uphill
function yard(ctx, x, z, y, hw, h = 6) { const P = ctx.spec.place, d = 45, gx = P.h(x + d, z) - P.h(x - d, z), gz = P.h(x, z + d) - P.h(x, z - d), L = Math.hypot(gx, gz) || 1; ctx.pads.push(disc(x, z, y, hw, [gx / L, gz / L], h)); }
function yards(ctx) { for (const c of ctx.chs) for (const m of c.yards || []) yard(ctx, m.c[0], m.c[1], m.y, m.w); }
// the cable car crosses the road on its real line; pylons stand where the map has them, their height is a guess
function cableway(ctx, hall) {
  const P = ctx.spec.place, S = [-67, -753], N = [[-69, -846], [-65, -1105], [-61, -1312], [-55, -1577]], U = [[-85, -557], [-95, -434], [-103, -340], [-133, 175], [-154, 432]], [sx, sz] = P.to(...S), y = P.road(5575).y;
  ctx.dress.push(() => { for (const L of [N, U]) { const pts = [[sx, y + 11.6, sz]]; let prev = S; for (const w of L) { const [x, z] = P.to(...w), th = Math.atan2(w[1] - prev[1], w[0] - prev[0]); prev = w; if (ctx.st.some(p => Math.hypot(p.x - x, p.z - z) < p.hw + 4) || ctx.pads.some(p => Math.hypot(p.x - x, p.z - z) < p.hw + 2)) continue; const g = ctx.h(x, z); ctx.keep.push([x, z, 4]); ctx.obst.push([x, z, 1.2]); pts.push(pylon(ctx, x, g, z, clamp(pts[pts.length - 1][1] + 8 - g, 26, 54), -th)); } cableLine(ctx, pts, 6); } });
  yard(ctx, sx, sz, y, 21); ctx.dress.push(() => { station(ctx, sx, y - .3, sz, Math.PI); ctx.obst.push([sx, sz, 17]); ctx.keep.push([sx, sz, 27]); });
}
const SETDEF = {
  foot(ctx) { mirrorAt(ctx, 584); },
  bends(ctx) { flagRow(ctx); mirrorAt(ctx, 1686, 2134, 2511, 2742); },
  valley(ctx) {
    yards(ctx); cableway(ctx); mirrorAt(ctx, 5135); const d = ctx.mid('donut');
    ctx.dress.push(() => { const p = ctx.panda = makePanda(); ctx.obst.push([d[0], d[2], 1]); ctx.g.add(p); ctx.acts.push(t => { const q = clamp(t, 111.3, 149), a = q * .55, x = d[0] + Math.cos(a) * .5, z = d[2] + Math.sin(a) * .5; p.position.set(x, d[1] + .01, z); { const c = chAt(ctx, q), w = c && c.t === 111.3 ? sample(c, q) : null; p.rotation.y = w ? -Math.atan2(w.z - z, w.x - x) + .25 * Math.sin(q * .9) : 0; } const u = p.userData; u.up.rotation.set(.05 * Math.sin(q * 3.1), 0, .05 * Math.sin(q * 2.3) - .03); u.head.rotation.set(.1 * Math.sin(q * 1.7), .35 * Math.sin(q * 1.1), .06 * Math.sin(q * 2.6)); u.wheels[0].rotation.z = -q * 3; u.wheels[1].rotation.z = q * 3; }); ctx.starCam[111.3] = () => ({ from: p.userData.head, eye: [.3, .03, 0], fov: 74 }); });
  },
  station(ctx) {
    yards(ctx); cableway(ctx); const a = ctx.mid('ring'), b = ctx.mid('trike'), y = a[1], q = ctx.spec.place.road(5640), n = [-Math.sin(q.th), Math.cos(q.th)], px = q.x - n[0] * 27, pz = q.z - n[1] * 27; yard(ctx, px, pz, y, 18);
    ctx.dress.push(() => {
      planter(ctx, a[0], y, a[2], 4.3); ctx.obst.push([a[0], a[2], 4], [b[0], b[2], 1.9]); const t = place(tricycle(), b[0], y, b[2], .9); t.traverse(o => { o.castShadow = true; }); ctx.g.add(t);
      const at = (l, f) => [px - n[0] * l + Math.cos(q.th) * f, pz - n[1] * l + Math.sin(q.th) * f], [cx, cz] = at(5, -7), [ex, ez] = at(9, -14.5), c = place(coach(), cx, y, cz, -q.th + 1.35), c2 = place(coach('#7c3a2b'), ex, y, ez, -q.th + 1.7); ctx.g.add(c, c2); ctx.obst.push([cx, cz, 3.2], [ex, ez, 3.2]); ctx.coach = c; ctx.starCam[177] = t => t > 188 ? { from: c, eye: [2.9, 1.95, -.5], fov: 46, hide: c } : null;
      flags(ctx, [0, 1, 2, 3, 4, 5].map(i => [...(([x, z]) => [x, y, z])(at(-11, -9 + i * 3.2)), .3]));
    });
  },
  cliff(ctx) { flagRow(ctx); mirrorAt(ctx, 6360, 6492, 6850, 6996, 7253, 7372, 7548, 7688); },
  stack(ctx) { flagRow(ctx); mirrorAt(ctx, 9291, 9408, 10130); ctx.dress.push(() => { const [x, y, z, th] = roadPt(chAt(ctx, 372.5), 372.5, -5.9); const l = place(stoneLion(), x, y - .3, z, -th + Math.PI); { const b = new Builder(); b.box(3, 9, 3, x, y - 4.7, z, 0x9a968a, 0, -th, 0); ctx.g.add(b.mesh(CONC)); } ctx.g.add(l); ctx.lion = l; ctx.keep.push([x, z, 2.4]); ctx.obst.push([x, z, 1.3]); }); },
  gate(ctx) {
    yards(ctx); mirrorAt(ctx, 10570, 10796); const c = ['d1', 'd2', 'd3'].map(n => ctx.mid(n)), y = c[0][1], mx = c.reduce((s, p) => s + p[0], 0) / 3, mz = c.reduce((s, p) => s + p[2], 0) / 3, G = ctx.spec.gate, [sx, , sz] = G.stairs, e = ctx.spec.place.road(11228); ctx.plaza = [mx, y, mz];
    yard(ctx, mx, mz, y, 24); yard(ctx, e.x, e.z, y, 19); yard(ctx, sx, sz + 7, y, 15); ctx.starCam[413.5] = () => ({ at: [e.x - Math.sin(e.th) * 5, y + 2.4, e.z + Math.cos(e.th) * 5] }); // among the visitors between the yard and the stairs
    ctx.dress.push(() => { const [x, yy, z, th] = roadPt(ctx.chs[1], 414.6, 0); ctx.g.add(place(lanternGate(), x, yy, z, -th)); for (let i = 0; i < 14; i++) ctx.keep.push([sx, sz - i * 15, 17]);
      const L = []; for (let i = 0; i < 12; i++) for (const s of [-1, 1]) L.push([sx + s * (11 + i * 1.1), y, sz + 2 + i * .9, -.4]); flags(ctx, L); });
  },
};
