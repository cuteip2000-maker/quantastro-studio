// Tianmen mountain. The driven line comes first: rock faces, stone walls and slopes are laid out from it, so every wall stands
// where the car leaves room. Each set is one stretch of the mountain with its own ground, forest and far peaks.
// ---- mist: distance haze, thicker in the valleys, shared by every material ----
const MIST = { y: { value: 0 }, dens: { value: .0011 }, low: { value: .0022 } };
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogP;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogP=vec3(mvPosition.xyz);\n#endif';
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
 uniform vec3 fogColor; varying vec3 vFogP;
 #ifdef FOG_EXP2
 uniform float fogDensity;
 #else
 uniform float fogNear; uniform float fogFar;
 #endif
#endif`;
// near = level of the valley mist, far = haze per kilometre
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
 { float fd=length(vFogP), wy=cameraPosition.y+dot(viewMatrix[1].xyz,vFogP); float my=(wy+cameraPosition.y)*.5-fogNear; float lowm=exp(-max(my,-40.)*.02); float f=1.-exp(-max(fd-12.,0.)*fogFar*.001*(.55+.9*lowm)); vec3 fc=mix(fogColor*vec3(.62,.75,.80),fogColor,smoothstep(.25,.95,f)); gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,min(f,.97)); }
#endif`;

const TREE_UV = { value: 0 };
// ---- surfaces ----
// rock on steep faces, undergrowth on gentle ones; pictures are laid from three sides so nothing stretches
function landMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: .5, side: o.side || THREE.FrontSide });
  m.onBeforeCompile = s => {
    s.uniforms.tR = { value: TEX.rock }; s.uniforms.tF = { value: TEX.forest };
    s.vertexShader = 'varying vec3 vWp,vWn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp=(modelMatrix*vec4(position,1.)).xyz; vWn=normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader = 'uniform sampler2D tR,tF; varying vec3 vWp,vWn; float hgt,rk;\n vec3 tri(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy).rgb*w.x+texture2D(t,p.xz).rgb*w.y+texture2D(t,p.xy).rgb*w.z;}\n' + WEATHER + s.fragmentShader
      .replace('#include <color_fragment>', `{ vec3 N=normalize(vWn),w=pow(abs(N),vec3(5.)); w/=w.x+w.y+w.z; float D=length(vViewPosition);
        vec3 p=vWp; float big=wn3(p*.045),mid=wn3(p*.31);
        vec3 a=tri(tR,p/vec3(${o.far ? '95.,130.,95.' : '9.,11.,9.'}),w), b=tri(tR,p/vec3(${o.far ? '31.,40.,31.' : '2.7,3.1,2.7'})+.37,w), c=tri(tR,p/vec3(41.,62.,41.)+.13,w);
        hgt=${o.far ? 'c.g*2.+a.g' : 'a.g*1.0+b.g*.32*(1.-smoothstep(12.,60.,D))'};
        vec3 rock=(a*.62+c*.62)*mix(vec3(1.),b*2.1,.4*(1.-smoothstep(20.,120.,D)))*${o.far ? '1.05' : '.93'};
        float streak=wn3(vec3(p.x*.55,p.y*.03,p.z*.55)); rock*=mix(1.,.52,smoothstep(.52,.8,streak)*(1.-w.y)); rock=mix(rock,rock*vec3(1.16,1.03,.84),smoothstep(.5,.85,big)*.7);
        vec3 fo=tri(tF,p/vec3(${o.far ? '46.' : '7.'}),w)*mix(.75,1.35,mid)*${o.far ? '1.0' : '.85'}; fo=mix(fo,tri(tF,p/vec3(${o.far ? '140.' : '31.'})+.4,w),.5); fo=mix(fo,fo*vec3(1.25,1.1,.8),smoothstep(.55,.8,big));
        { float cr=wn3(p*vec3(.36,.36,.36)+9.)*.6+wn3(p*.83)*.4, dk=smoothstep(14.,70.,D); fo*=mix(1.,mix(.38,1.12,smoothstep(.30,.68,cr))*.86,dk); fo*=mix(1.,.8,smoothstep(3.,14.,D)); }
        float moss=${(o.moss ?? .5).toFixed(2)}; rk=smoothstep(${o.far ? '.60,.42' : '.68,.48'},N.y+(mid-.5)*.26+(hgt-.6)*.1); float cling=smoothstep(.62,.78,wn3(p*.13+3.)*.65+wn3(p*.9)*.35+moss*.22+N.y*.25-.06); rk*=1.-cling*.86;
        diffuseColor.rgb=mix(fo,rock,rk); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { float h=hgt*${o.far ? '0.' : '.12'}*(1.-smoothstep(30.,160.,length(vViewPosition))); vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px); float dt=dot(px,r1); vec3 q=dFdx(h)*r1+dFdy(h)*r2; q*=min(1.,1.1*abs(dt)/max(length(q),1e-9)); normal=normalize(abs(dt)*normal-sign(dt)*q); }`);
  }; m.customProgramCacheKey = () => 'land' + JSON.stringify(o); return m;
}
let LAND, WALL, FAR, STONE, ROADM, CONC;
function landMaterials() {
  LAND ||= landMat(); WALL ||= landMat({ moss: .15, side: THREE.DoubleSide }); FAR ||= landMat({ far: 1 });
  STONE ||= weather(new THREE.MeshStandardMaterial({ map: TEX.stone, bumpMap: TEX.stone, bumpScale: 2.2, roughness: 1, side: THREE.DoubleSide, envMapIntensity: .5 }), 1.1);
  ROADM ||= weather(new THREE.MeshStandardMaterial({ map: TEX.road, bumpMap: TEX.road, bumpScale: .55, roughness: .83, envMapIntensity: .7 }), .75);
  CONC ||= weather(new THREE.MeshStandardMaterial({ map: TEX.concrete, vertexColors: true, roughness: .95, envMapIntensity: .6 }), 1.5, .05);
}
// ---- the road as a chain of stations ----
// Which side is uphill, and how steep: read off the survey 20 to 60 m out from the road.
function stations(chs, spec) { // the real road for the whole stretch: what is driven, and every other leg of it that lies near by
  const P = PLACE[chs[0].set], out = [], all = [], drv = chs.map(c => [c.D.s[0], c.D.s[c.N - 1]]); for (let s = 0; s < ROAD_LEN - 1; s += 2.35) all.push(P.road(s)); all.push(P.road(ROAD_LEN - .01));
  const seen = all.filter(p => drv.some(([a, b]) => p.s >= a - 40 && p.s <= b + 40)); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of seen) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); } spec.box = [x0, x1, z0, z1];
  const put = (q, s, path) => { const g = worksAt(s), nx = -Math.sin(q.th), nz = Math.cos(q.th), k = q.k; const out1 = { x: q.x, y: q.y, z: q.z, th: q.th, k, g, s, path, nx, nz, sl: {}, up: {} };
    for (const e of [-1, 1]) { const f = d => (P.h(q.x + nx * e * d, q.z + nz * e * d) - q.y) / d; out1.sl[e] = f(22) * .35 + f(40) * .4 + f(62) * .25; } const L = out1.sl[-1], R = out1.sl[1]; out1.up[-1] = L > .22 || L > R + .12 && L > 0; out1.up[1] = R > .22 || R > L + .12 && R > 0;
    const steep = Math.max(L, R, .2); out1.hw = g.w || (Math.abs(k) > 1 / 14 ? 5.3 : 4.1); out1.wh = g.wh || lerp(4, 17, smooth(.35, 1.5, steep)); out1.ov = g.ov || 0; out1.rw = g.rw ?? 3; g.edge ||= 'block'; g.up = 0; out.push(out1); };
  if (spec.back) { const q = P.road(0), c = Math.cos(q.th), n = Math.sin(q.th); for (let s = -17; s < -1; s += 2.3) put({ ...q, k: 0, x: q.x + c * s, z: q.z + n * s }, s, 0); } // the garage the truck starts in
  let path = 0, was = true; for (const q of all) { const near = q.x > x0 - 170 && q.x < x1 + 170 && q.z > z0 - 170 && q.z < z1 + 170; if (near) { if (!was) path++; put(q, q.s, path); } was = near; }
  spec.beyond = []; { let cur = null; for (const q of all) { const near = q.x > x0 - 168 && q.x < x1 + 168 && q.z > z0 - 168 && q.z < z1 + 168; if (!near) (cur ||= (spec.beyond.push([]), spec.beyond[spec.beyond.length - 1])).push(q); else cur = null; } }
  for (let i = 1; i < out.length - 1; i++) out[i].g.up = (out[i + 1].y - out[i - 1].y) / 4.7;
  // widths and wall heights change gently from one stretch to the next
  for (const f of ['hw', 'wh', 'ov', 'rw']) { const v = out.map(p => p[f]); out.forEach((p, i) => { let s = 0, n = 0; for (let k = -4; k <= 4; k++) { const q = out[i + k]; if (q && q.path === p.path && Math.abs(q.s - p.s) < 14) { s += v[i + k]; n++; } } p[f] = s / n; }); }
  for (const e of [-1, 1]) { const v = out.map(p => p.sl[e]); out.forEach((p, i) => { let s = 0, n = 0; for (let k = -5; k <= 5; k++) { const q = out[i + k]; if (q && q.path === p.path) { s += v[i + k]; n++; } } p.sl[e] = s / n; }); }
  for (const p of out) { p.tun = !!p.g.tunnel; p.br = !!p.g.bridge; p.free = {}; }
  return out;
}
const PROF = { dig: .32 };
function neighbours(st, pads) { // what lies on each side of a station: another leg of the road, a rock face, or a drop
  for (const p of st) for (const s of [-1, 1]) {
    let best = null; for (const q of st) { if (q.br || q.tun || q.path === p.path && Math.abs(q.s - p.s) < 34) continue; const dx = q.x - p.x, dz = q.z - p.z, l = (dx * p.nx + dz * p.nz) * s; if (l < 5 || l > 105) continue; const al = Math.abs(dx * p.nz - dz * p.nx); if (al > 7) continue; if (!best || l < best.l) best = { l, dy: q.y - p.y, hw: q.hw }; }
    let onPad = false; for (const q of pads) { const l = ((q.x - p.x) * p.nx + (q.z - p.z) * p.nz) * s, al = Math.abs((q.x - p.x) * p.nz - (q.z - p.z) * p.nx); if (al < q.hw - 1 && Math.abs(l) < q.hw + p.hw) onPad = true; }
    const inner = p.k * s > 1 / 42, up = p.up[s];
    p.free[s] = onPad ? { kind: 'pad' } : p.br ? { kind: 'air' } : best && best.l < 75 && !(up && best.dy < 2 && best.l > 40) ? { kind: 'leg', D: Math.max(1.5, best.l - best.hw - p.hw), dy: best.dy } : up ? { kind: 'up' } : inner && p.k * s > 1 / 25 ? { kind: 'core' } : { kind: 'down' };
  }
  // short odd stretches take the kind of their surroundings
  for (const s of [-1, 1]) for (let i = 2; i < st.length - 2; i++) { const a = st[i - 2].free[s], b = st[i + 2].free[s], c = st[i].free[s]; if (a.kind === b.kind && c.kind !== a.kind && c.kind !== 'pad' && a.kind !== 'pad' && st[i - 2].path === st[i + 2].path) st[i].free[s] = a; }
}
function profile(p, s, e) { // ground height beside a station, e metres past the edge of the paving
  const f = p.free[s];
  if (f.kind === 'pad') return -PROF.dig;
  if (f.kind === 'leg') { const u = clamp(e / f.D); if (f.dy >= 0) { const wall = Math.min(f.dy * .5, 4 + p.wh * .2); return e < 2 ? -PROF.dig : lerp(smooth(2, 4.2, e) * wall, f.dy, Math.pow(clamp((e - 4) / Math.max(1, f.D - 5)), .8)) - .3; } const rw = Math.min(-f.dy * .75, p.rw); return e < -1.6 ? -PROF.dig : lerp(-rw * smooth(-1.6, .4, e) - .3, f.dy, Math.pow(clamp((e - .4) / Math.max(1, f.D - 3)), .75)); }
  if (f.kind === 'core') return e < .6 ? -PROF.dig : .25 + Math.min(1.8, e * .22);
  if (f.kind === 'up') { const w = Math.max(p.wh, 2.4), o = p.ov; return e < 2 + (o ? 1.5 : 0) ? -PROF.dig : smooth(2 + (o ? 1.5 : 0), 4.6 + (o ? 1.5 : 0), e) * w + Math.min(150, Math.max(0, e - 4.6) * clamp(p.sl[s] * .8, .3, 1.15)); }
  if (f.kind === 'air') return -26 - Math.max(0, e) * .2;
  return e < -1.6 ? -PROF.dig : -Math.max(1.2, p.rw) * smooth(-1.6, .4, e) - .3 - Math.min(150, Math.max(0, e - 1) * clamp(-p.sl[s] * .95, .3, 1.2));
}
// Beyond the slopes beside the road the ground is the survey itself. It is only good to some 30 m and rounds off every cliff,
// so ledges and gullies are put back in where it is steep; the height of ridge and valley stays as measured.
function farHeight(x, z, spec) {
  const P = spec.place, d = 14, h0 = P.h(x, z), sl = Math.hypot(P.h(x + d, z) - h0, P.h(x, z + d) - h0) / d, o = spec.seed * 31.7, a = smooth(.25, 1.1, sl), n = fbm(x / 95 + o, 3, z / 95, 4) - .5, q = (h0 + n * 46) / 58, f = q - Math.floor(q);
  let h = h0 + a * ((Math.floor(q) + smooth(.22, .78, f) - q) * 58 * .85) + (fbm(x / 46 + o, 5.5, z / 46, 4) - .5) * lerp(12, 44, a);
  const r = Math.hypot(x, z); h += smooth(2600, 3600, r) * 60 * (fbm(x / 420, 1.3, z / 420, 3) - .3);
  return stairCut(x, z, h, spec);
}
// the slope that carries the great stairway up to the hole, kept open on both sides so the hole in the mountain stays in view from every stretch
const GATE = (() => { const P = PLACE.gate, [sx, sz] = P.to(...STAIR), [hx, hz] = P.to(...HOLE), y = roadAt(ROAD_LEN).y; return { sx, sz, hx, hz, y0: y, y1: y + 145, w: 57, h: 131.5, sw: 18 }; })();
function stairCut(x, z, h, spec) {
  const [gx, gz] = PLACE.gate.to(...spec.place.from(x, z)), G = GATE, lat = Math.abs(gx - G.sx), u = (G.sz - gz) / (G.sz - G.hz), Y = spec.place.y; if (u < 0 || lat > 420 || u > 4) return h; const line = lerp(G.y0, G.y1, Math.min(u, 1)) - Y;
  if (u > 1.02) return lerp(Math.min(h, G.y1 - Y - 40), h, smooth(120, 260, lat - (u - 1) * 90)); const side = lat - G.sw / 2 - 2.5; return lerp(h, lerp(line - 2.2, Math.min(h, line + 6 + Math.max(0, side) * .55), smooth(0, 16, side)), smooth(0, .03, u) * (1 - smooth(200, 400, lat)));
}
function makeLand(ctx, st, pads, spec) {
  landMaterials(); const all = [...st.filter(p => !p.br), ...pads], X = [], Z = []; const [x0, x1, z0, z1] = spec.box;
  const axis = (a, b, out) => { const n = Math.ceil((b - a + 60) / 2.5), s = (b - a + 60) / n, L = [], R = []; let q = s, v = a - 30; while (v > a - 330) { q = Math.min(13, q * 1.09); v -= q; L.push(v); } v = b + 30; q = s; while (v < b + 330) { q = Math.min(13, q * 1.09); v += q; R.push(v); } out.push(...L.reverse()); for (let i = 0; i <= n; i++) out.push(a - 30 + i * s); out.push(...R); }; axis(x0, x1, X); axis(z0, z1, Z);
  spec.c = [(x0 + x1) / 2, (z0 + z1) / 2]; const deep = spec.gorge ?? 12, gorge = []; for (const L of runs(st, p => p.br)) L.forEach((p, i) => gorge.push({ ...p, u: smooth(0, .3, Math.min(i, L.length - 1 - i) / L.length) })); const nx = X.length, nz = Z.length, H = new Float32Array(nx * nz), E = new Float32Array(nx * nz), n = all.length, dd = new Float32Array(n), blocks = new Map(), BS = 32, near = (x, z) => { // stations that can matter inside a 32 m block
    const bx = Math.floor(x / BS), bz = Math.floor(z / BS), k = bx * 4096 + bz; let L = blocks.get(k); if (L) return L; const cx = (bx + .5) * BS, cz = (bz + .5) * BS, r = BS * .7072, D = all.map(p => Math.hypot(p.x - cx, p.z - cz) - p.hw), m = Math.min(...D), lim = (Math.max(m, 0) + r) * 1.7 + 5 + r; L = []; D.forEach((d, i) => { if (d < lim) L.push(i); }); blocks.set(k, L); return L; }, local = (x, z) => {
    const C = near(x, z), nc = C.length; let m = 1e9; for (let c = 0; c < nc; c++) { const i = C[c], p = all[i], d = Math.hypot(p.x - x, p.z - z) - p.hw; dd[i] = d; if (d < m) m = d; }
    const lim = Math.max(m, 0) * 1.7 + 5; let W = 0, h = 0; for (let c = 0; c < nc; c++) { const i = C[c]; if (dd[i] >= lim) continue; const p = all[i], s = p.pad ? 1 : (x - p.x) * p.nx + (z - p.z) * p.nz >= 0 ? 1 : -1, w = 1 / Math.pow(Math.max(dd[i], 0) + 1.1, 5) * (p.pad ? 3 : 1); let y; if (p.tun) y = p.y + 11 + Math.max(0, dd[i]) * .6; else if (p.pad) y = p.y + p.fall(x, z, dd[i]); else { let e = dd[i]; y = p.y + profile(p, s, e); } W += w; h += w * y; } h /= W; for (const b of gorge) { const dx = x - b.x, dz = z - b.z, a = Math.abs(dx * b.nz - dz * b.nx), l = Math.abs(dx * b.nx + dz * b.nz); if (a < 2.4 && l < 95) { const up = (dx * b.nx + dz * b.nz) * (b.sl[1] - b.sl[-1]) > 0, g = b.y - 1.5 - deep * b.u + (up ? Math.max(0, l - 9) * 1.1 : -l * .2); if (g < h) h = lerp(h, g, smooth(.6, 6, m) * (up ? 1 - smooth(16, 40, l) : 1 - smooth(30, 60, l))); } } return [h, m]; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = X[i], z = Z[j], k = j * nx + i; let [h, m] = local(x, z); if (m > 5) { const a = smooth(5, 60, m); h += a * (fbm(x / 38, 3, z / 38, 4) - .5) * 26 + smooth(4, 16, m) * (fbm(x / 9, 7, z / 9, 3) - .5) * 5; } h = lerp(h, farHeight(x, z, spec), smooth(26, 95, m)); H[k] = stairCut(x, z, h, spec); E[k] = m; }
  const find = (A, v) => { let a = 0, b = A.length - 2; while (a < b) { const c = (a + b + 1) >> 1; if (A[c] <= v) a = c; else b = c - 1; } return a; }, get = (F, x, z) => { const i = find(X, x), j = find(Z, z), u = clamp((x - X[i]) / (X[i + 1] - X[i])), v = clamp((z - Z[j]) / (Z[j + 1] - Z[j])), k = j * nx + i; return lerp(lerp(F[k], F[k + 1], u), lerp(F[k + nx], F[k + nx + 1], u), v); };
  // no ground may show through the paving: pull down every grid point that a piece of road leans on
  const mouths = []; for (let i = 1; i < st.length; i++) if (st[i].path === st[i - 1].path && st[i].tun !== st[i - 1].tun) mouths.push({ ...st[i], dir: st[i].tun ? 1 : -1 }); ctx.mouths = mouths; const low = new Uint8Array(nx * nz);
  for (const p of st) { if (p.tun && !mouths.some(m => Math.hypot(m.x - p.x, m.z - p.z) < 3)) continue; const top = p.y - (p.br ? 1.4 : PROF.dig), n = Math.ceil(p.hw / 1.2); for (let c = -n; c <= n; c++) { const l = c / n * (p.hw + .4), i = find(X, p.x + p.nx * l), j = find(Z, p.z + p.nz * l); for (const k of [j * nx + i, j * nx + i + 1, j * nx + nx + i, j * nx + nx + i + 1]) { low[k] = 1; if (H[k] > top) H[k] = top; } } }
  const inside = (x, z) => x > X[0] && x < X[nx - 1] && z > Z[0] && z < Z[nz - 1]; ctx.h = (x, z) => inside(x, z) ? get(H, x, z) : farHeight(x, z, spec); ctx.edge = (x, z) => inside(x, z) ? get(E, x, z) : 999;
  // leave the mouths of the tunnels open: only the strip where the ground jumps from the road up over the arch, hidden behind the stone front
  const P = new Float32Array(nx * nz * 3), I = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) P.set([X[i], H[j * nx + i], Z[j]], (j * nx + i) * 3);
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2; const ks = [j * nx + i, j * nx + i + 1, j * nx + nx + i, j * nx + nx + i + 1]; if (ks.some(k => low[k]) && mouths.some(m => { const a = ((x - m.x) * Math.cos(m.th) + (z - m.z) * Math.sin(m.th)) * m.dir, l = (x - m.x) * m.nx + (z - m.z) * m.nz; return a > .2 && a < 8 && Math.abs(l) < 6.4 && ks.some(k => H[k] > m.y + .5); })) continue; const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; Math.abs(H[a] - H[d]) < Math.abs(H[b] - H[c]) ? I.push(a, c, d, a, d, b) : I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, LAND); m.receiveShadow = true; m.castShadow = true; ctx.g.add(m); ctx.land = m; ctx.rect = [X[0], X[nx - 1], Z[0], Z[nz - 1]];
  // far ring
  const na = 640, nr = 74, FP = [], FI = [], r0 = Math.min(X[nx - 1] - X[0], Z[nz - 1] - Z[0]) / 2 * .86, rr = i => r0 * Math.pow(3400 / r0, i / nr); for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) { const a = i / na * TAU, R = rr(j), x = spec.c[0] + Math.cos(a) * R, z = spec.c[1] + Math.sin(a) * R; let y = farHeight(x, z, spec); const q = Math.min(x - X[0], X[nx - 1] - x, z - Z[0], Z[nz - 1] - z); if (q > 0) y = Math.min(y, ctx.h(x, z)) - smooth(0, 14, q) * 60; FP.push(x, y, z); if (i < na && j < nr) { const p = j * (na + 1) + i; FI.push(p, p + 1, p + na + 1, p + 1, p + na + 2, p + na + 1); } }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(FP, 3)); fg.setIndex(FI); fg.computeVertexNormals(); const fm = new THREE.Mesh(fg, FAR); ctx.g.add(fm); ctx.far = fm;
  for (const L of spec.beyond) if (L.length > 3) { // the rest of the road, seen from afar: paving on a low bank
    const m = strip(L.map(q => ({ ...q, y: Math.max(q.y, farHeight(q.x, q.z, spec) - 14) + 1.2, nx: -Math.sin(q.th), nz: Math.cos(q.th) })), 2, (p, c) => off(p, c ? 4.3 : -4.3, 0), (p, c) => [c, p.s / 9], ROADM, false); ctx.g.add(m); const b = strip(L.map(q => ({ ...q, y: Math.max(q.y, farHeight(q.x, q.z, spec) - 14) + 1.1, nx: -Math.sin(q.th), nz: Math.cos(q.th) })), 4, (p, c) => off(p, [-15, -4.4, 4.4, 15][c], [-14, 0, 0, -14][c]), () => [0, 0], FAR, false); b.material = FAR2 ||= landMat({ far: 1, side: THREE.DoubleSide }); ctx.g.add(b); }
}
let FAR2;
// ---- strips that follow the road ----
function runs(st, test) { const out = []; let cur = null; st.forEach((p, i) => { const ok = test(p, i), join = cur && st[i - 1] && st[i - 1].path === p.path && Math.abs(st[i - 1].s - p.s) < 6; if (ok && join) cur.push(p); else { if (cur && cur.length > 1) out.push(cur); cur = ok ? [p] : null; } }); if (cur && cur.length > 1) out.push(cur); return out; }
function strip(list, cols, at, uv, mat, flip) { // at(p,c,i) -> [x,y,z]
  const P = [], U = [], I = [], n = cols; list.forEach((p, i) => { for (let c = 0; c < n; c++) { P.push(...at(p, c, i)); U.push(...uv(p, c, i)); if (i && c) { const a = (i - 1) * n + c - 1, b = a + 1, d = a + n, e = d + 1; flip ? I.push(a, d, b, b, d, e) : I.push(a, b, d, b, e, d); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
const off = (p, l, y) => [p.x + p.nx * l, p.y + y, p.z + p.nz * l];
const decal = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, ...o });
let wornT; const worn = () => wornT ||= canvasTex(256, 1024, (g, w, h) => { const r = rng(3); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${r() * .7})`; const s = 1 + r() * 7; g.fillRect(r() * w, r() * h, s, s * (1 + r() * 2)); } });
function layRoad(ctx, st, o = {}) {
  const yard = (p, l) => { const x = p.x + p.nx * l, z = p.z + p.nz * l; return ctx.pads.some(q => Math.abs(q.y - p.y) < .5 && Math.hypot(q.x - x, q.z - z) < q.hw - .2); }; // lines stop where a yard begins
  const yellow = decal(0xc9992b, { map: worn() }), white = decal(0xd6d6cf, { map: worn() });
  for (const L of runs(st, () => true)) {
    ctx.g.add(strip(L, 9, (p, c) => off(p, (c / 4 - 1) * (p.hw + .35), 0), (p, c) => [((c / 4 - 1) * (p.hw + .35)) / 12 + .5, p.s / 12], ROADM, false));
    for (const s of [-1, 1]) for (const Q of runs(L, p => !yard(p, s * p.hw))) { ctx.g.add(strip(Q, 2, (p, c) => off(p, s * (p.hw - .28 + c * .12) * 1, .012), (p, c) => [c, p.s / 5], white, s < 0)); }
    const dash = o.dash; for (const [a, b] of dash ? [[-.06, .06]] : [[-.07, .07]]) for (const Q of runs(L, p => !yard(p, 0) && (p.k ? true : Math.floor(p.s / 7) % 2 === 0))) ctx.g.add(strip(Q, 2, (p, c) => off(p, c ? b : a, .012), (p, c) => [c, p.s / 5], yellow, false));
    // the outer edge of the slab
    for (const s of [-1, 1]) for (const Q of runs(L, p => !yard(p, s * p.hw))) ctx.g.add(strip(Q, 2, (p, c) => off(p, s * (p.hw + .35), c ? -.6 : 0), (p, c) => [p.s / 6, c * .2], ROADM, s > 0));
  }
}
// stone wall holding up the outer edge, following the ground below it
function holdWalls(ctx, st) {
  for (const s of [-1, 1]) for (const L of runs(st, p => !p.br && !p.tun && !p.g.pier && ['down', 'leg'].includes(p.free[s].kind) && (p.free[s].kind === 'down' || p.free[s].dy < -1))) {
    const deep = p => Math.max(p.rw, Math.min(16, p.y - ctx.h(p.x + p.nx * s * (p.hw + 1.4), p.z + p.nz * s * (p.hw + 1.4)))) + 1.5;
    const m = strip(L, 4, (p, c) => { const d = deep(p) * c / 3; return off(p, s * (p.hw + .34 + d * .07), -.12 - d); }, (p, c) => [p.s / 5.5, -deep(p) * c / 3 / 5.5], STONE, s > 0); m.castShadow = true; ctx.g.add(m);
  }
}
// rock face beside the road: a curtain pushed in and out by noise, leaning over the car where ov is set
function rockFaces(ctx, st) {
  for (const s of [-1, 1]) for (const L0 of runs(st, p => !p.br && !p.tun && (p.free[s].kind === 'up' || p.free[s].kind === 'leg' && p.free[s].dy > 2.5) && (p.ov || ctx.h(p.x + p.nx * s * (p.hw + 7), p.z + p.nz * s * (p.hw + 7)) > p.y + .8))) { // no curtain where the hillside has been cut away
    // finer steps along the road
    const L = []; L0.forEach((p, i) => { L.push(p); const q = L0[i + 1]; if (q) { const m = { ...p }; for (const k of ['x', 'y', 'z', 'nx', 'nz', 'hw', 'wh', 'ov', 's']) m[k] = (p[k] + q[k]) / 2; L.push(m); } });
    const top = L.map(p => p.ov ? 99 : Math.max(.6, ctx.h(p.x + p.nx * s * (p.hw + 6), p.z + p.nz * s * (p.hw + 6)) - p.y + 1.2)), lid = L.map((_, i) => { let a = 0, n = 0; for (let k = -5; k <= 5; k++) if (top[i + k] !== undefined) { a += Math.min(top[i + k], top[i] + 2.5); n++; } return a / n; }); // never higher than the bank behind it
    const N = 26, m = strip(L, N, (p, c, i) => { const f = p.free[s], H = Math.min(lid[i], f.kind === 'leg' ? Math.min(f.dy * .5 + 1, 5 + p.wh * .2) : Math.max(p.wh, 2.4) + 1.2), end = smooth(0, 9, Math.min(i, L.length - 1 - i)), u = Math.min(1, c / 21), back = Math.max(0, c - 21), y = H * u * (p.ov ? 1 : 1) - .4, room = p.k * s > 0 ? Math.max(.4, 1 / Math.abs(p.k) - p.hw - 2) : 9;
      let l = .75 + 2.4 * u * u + (p.ov ? 1.2 * Math.sin(u * 3.14) * .8 - (p.ov + 1.8) * smooth(.38, .95, u) : 0); l += back * (p.ov ? 2.6 : 1.1); let yy = y + back * (p.ov ? .35 : .5);
      const X = p.x + p.nx * s * p.hw, Zz = p.z + p.nz * s * p.hw, amp = smooth(0, .12, u) * (p.ov ? 1.15 : 1) * Math.min(1, H / 5), n1 = fbm(X * .11, yy * .16 + p.y * .11, Zz * .11, 3) - .5, n2 = fbm(X * .42, yy * .55, Zz * .42, 3) - .5, bed = Math.sin((yy + p.y) * 1.9 + n1 * 9) * .16; l += amp * (n1 * 3.6 + n2 * 1.5 + bed); l = Math.max(.5 + (p.ov ? -p.ov * smooth(.35, .9, u) : 0), l); l = Math.min(l, room); yy += amp * n2 * .8; return off(p, s * (p.hw + l), lerp(-1.5, yy, .1 + .9 * end)); }, () => [0, 0], WALL, s < 0); m.castShadow = true; ctx.g.add(m);
  }
}
// guards on the outer edge
function guards(ctx, st) {
  const blocks = [], stripes = [], pipe = new Builder(), post = new Builder();
  for (const s of [-1, 1]) for (const L of runs(st, p => !p.tun && (p.br && !p.g.pier || ['down', 'air'].includes(p.free[s].kind) || p.free[s].kind === 'leg' && p.free[s].dy < -1.2))) {
    let next = L[0].s; L.forEach((p, i) => { const kind = p.br ? 'stripe' : p.g.edge, q = L[i + 1]; if (!q) return; const len = Math.hypot(q.x - p.x, q.z - p.z);
      if (kind === 'block' && p.s >= next) { blocks.push([p, s]); next = p.s + 2.55; }
      if (kind === 'stripe') stripes.push([p, q, s]);
      if (kind === 'pipe') { const a = off(p, s * (p.hw + .18), .92), b = off(q, s * (q.hw + .18), .92), n = Math.floor(p.s / 1.7) % 2; pipe.tube(a, b, .085, n ? 0xb99a3c : 0xb9b8ac); pipe.ball(.086, ...b, n ? 0xb99a3c : 0xb9b8ac); if (i % 2 === 0) post.box(.32, 1.0, .32, ...off(p, s * (p.hw + .18), .42), 0x9a978c, 0, -p.th); } });
  }
  const g = new THREE.BoxGeometry(1.55, .78, .42, 3, 2, 1), im = new THREE.InstancedMesh(g, CONC, blocks.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), r = ctx.r, col = new THREE.Color(); { const c = new Float32Array(g.attributes.position.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  blocks.forEach(([p, s], i) => { q.setFromEuler(new THREE.Euler((r() - .5) * .05, -p.th + (r() - .5) * .05, Math.atan(p.g.up || 0) + (r() - .5) * .03, 'YXZ')); M.compose(new V3(...off(p, s * (p.hw + .12), .36)), q, new V3(1, .95 + r() * .15, 1)); im.setMatrixAt(i, M); col.setScalar(.62 + r() * .3); im.setColorAt(i, col); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; if (blocks.length) ctx.g.add(im);
  if (stripes.length) { // low solid barrier with slanting black and yellow bands
    const P = [], U = [], I = []; for (const [p, q2, s] of stripes) { const prof = [[-.02, 0], [-.02, .1], [.06, .78], [.3, .78], [.38, 0]], b = P.length / 3; for (const p2 of [p, q2]) prof.forEach(([l, y], c) => { P.push(...off(p2, s * (p2.hw - .02 + l), y)); U.push(p2.s / 1.9, [0, .05, .72, .95, .3][c]); }); for (let c = 0; c < 4; c++) { const a = b + c; s > 0 ? I.push(a, a + 5, a + 1, a + 1, a + 5, a + 6) : I.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); } }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g2.setIndex(I); g2.computeVertexNormals(); const m = new THREE.Mesh(g2, stripeMat()); m.castShadow = m.receiveShadow = true; ctx.g.add(m); }
  if (pipe.p.length) { ctx.g.add(pipe.mesh(std({ roughness: .55, metalness: .1 })), post.mesh(CONC)); }
}
let stripeM; const stripeMat = () => stripeM ||= weather(new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide, map: canvasTex(512, 256, (g, w, h) => { const r = rng(6); g.fillStyle = '#a89446'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2b28'; for (const o of [-512, 0, 512]) { g.beginPath(); g.moveTo(o + 60, h); g.lineTo(o + 316, h); g.lineTo(o + 440, 0); g.lineTo(o + 184, 0); g.fill(); } speckle(g, w, h, 5200, ['rgba(140,135,120,.5)', 'rgba(60,58,50,.35)', 'rgba(170,165,150,.35)'], r, 1, 5); g.fillStyle = '#918d80'; g.fillRect(0, 0, w, 30); }) }), 1.1);
// ---- tunnels: lining, and a stone front at each open end ----
function tunnels(ctx, st, names = []) {
  let k = 0; for (const L of runs(st, p => p.tun)) {
    const W = 5.3, SH = 2.9, arch = c => { const u = c / 20; if (u < .2) return [-W, SH * u / .2]; if (u > .8) return [W, SH * (1 - u) / .2]; const a = Math.PI * (1 - (u - .2) / .6); return [Math.cos(a) * W, SH + Math.sin(a) * 3.3]; };
    const lining = weather(new THREE.MeshStandardMaterial({ map: TEX.concrete, color: 0x8b8a84, roughness: .95, side: THREE.BackSide, envMapIntensity: .04 }), 1.3, .05); lining.userData.dark = 1; const m = strip(L, 21, (p, c) => { const [l, y] = arch(c); return off(p, l, y); }, (p, c) => [p.s / 7, c / 6], lining, false); m.castShadow = true; m.material.shadowSide = THREE.DoubleSide; ctx.g.add(m); ctx.tunnel = L;
    for (const s of [-1, 1]) { const kerb = strip(L, 3, (p, c) => off(p, s * (c < 2 ? p.hw + .2 : W + .15), c ? .2 : -.3), (p, c) => [p.s / 6, c * .15], ROADM, s > 0); kerb.material = lining.clone(); kerb.material.side = THREE.DoubleSide; kerb.material.onBeforeCompile = lining.onBeforeCompile; kerb.material.customProgramCacheKey = lining.customProgramCacheKey; ctx.g.add(kerb); } // raised kerb between road and wall
    for (const e of [0, 1]) { const p = e ? L[L.length - 1] : L[0], d = e ? 1 : -1; if (ctx.spec.back && !e && p.s < 1) { ctx.spec.back(ctx, p); continue; }
      { const i = st.indexOf(p), q = st[i + d]; if (!q || q.path !== p.path) { const w = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), new THREE.MeshBasicMaterial({ color: 0x050505, side: THREE.DoubleSide })); w.position.set(...off(p, 0, 3)); w.rotation.y = -p.th + Math.PI / 2; ctx.g.add(w); continue; } } // the road runs on into the dark, out of the scene
      const sh = new THREE.Shape(); sh.moveTo(-9, -1.5); sh.lineTo(-9, 8.6); sh.lineTo(-3.4, 8.6); sh.lineTo(-3.4, 10.2); sh.lineTo(3.4, 10.2); sh.lineTo(3.4, 8.6); sh.lineTo(9, 8.6); sh.lineTo(9, -1.5); sh.lineTo(W, -1.5); for (let c = 20; c >= 0; c--) { const [x, y] = arch(c); sh.lineTo(x * 1.025, y * 1.012); } sh.lineTo(-W, -1.5); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 7.5, bevelEnabled: false }); { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 5, u.getY(i) / 5); } const f = new THREE.Mesh(g, STONE); f.position.set(...off(p, 0, 0)); f.rotation.y = -p.th + Math.PI / 2 * d; f.translateZ(-6.6); f.castShadow = f.receiveShadow = true; ctx.g.add(f);
      { const e2 = new THREE.Shape(); e2.moveTo(-9.6, -1.5); e2.lineTo(-9.6, 10.6); e2.lineTo(-5, 11.6); e2.lineTo(5, 11.6); e2.lineTo(9.6, 10.6); e2.lineTo(9.6, -1.5); e2.lineTo(W, -1.5); for (let c = 20; c >= 0; c--) { const [x, y] = arch(c); e2.lineTo(x * 1.03, y * 1.02); } e2.lineTo(-W, -1.5); e2.closePath(); const m2 = new THREE.Mesh(new THREE.ExtrudeGeometry(e2, { depth: 4.4, bevelEnabled: false }), WALL); m2.position.copy(f.position); m2.rotation.copy(f.rotation); m2.translateZ(-4); m2.castShadow = m2.receiveShadow = true; ctx.g.add(m2); } // rock around the arch, closing the ground behind the stone front
      const nm = signPlate(names[k] || '天門隧道', 3.6, .9, '#6d6b64', '#e9e6dc'); nm.position.copy(f.position); nm.rotation.copy(f.rotation); nm.translateZ(7.56); nm.translateY(7.45); ctx.g.add(nm);
      const ring = new Builder(); for (let i = 0; i < 17; i++) { const a = Math.PI * (i + .5) / 17; ring.box(.98, .62, .3, Math.cos(a) * (W + .28), SH + Math.sin(a) * 3.58, 7.5, i % 2 ? 0x8d8b83 : 0x7b7972, 0, 0, a + Math.PI / 2); } const rm = ring.mesh(CONC); rm.position.copy(f.position); rm.rotation.copy(f.rotation); ctx.g.add(rm); } k++; }
}
function signPlate(text, w, h, bg, fg, o = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ roughness: .8, transparent: !!o.clear, side: o.two ? THREE.DoubleSide : THREE.FrontSide, map: canvasTex(1024, Math.round(1024 * h / w), (g, W, H) => { if (!o.clear) { g.fillStyle = bg; g.fillRect(0, 0, W, H); if (!o.plain) { g.strokeStyle = fg; g.lineWidth = H * .03; g.strokeRect(H * .06, H * .06, W - H * .12, H - H * .12); } } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${H * (o.size || .62)}px "Noto Serif TC","Songti TC","PMingLiU","Noto Sans TC",serif`; g.fillText(text, W / 2, H * .53, W * .9); }, { repeat: false }) })); m.receiveShadow = true; return m; }
// ---- bridges and roads on stilts ----
function bridges(ctx, st) {
  for (const L of runs(st, p => p.br)) { const b = new Builder(); const deck = strip(L, 4, (p, c) => off(p, [-1, -1, 1, 1][c] * (p.hw + .5), [0, -1.1, -1.1, 0][c]), (p, c) => [p.s / 6, c * .3], new THREE.MeshStandardMaterial({ map: TEX.concrete, color: 0x9d9a90, roughness: 1, side: THREE.DoubleSide }), true); deck.castShadow = true; ctx.g.add(deck);
    const S0 = L[0].s, S1 = L[L.length - 1].s, low = Math.min(...L.map(p => ctx.h(p.x, p.z))), clr = (q) => Math.abs(q.y - ctx.h(q.x, q.z)) > 3 && !st.some(w => !w.br && w.y < q.y - 3 && Math.hypot(w.x - q.x, w.z - q.z) < w.hw + 2.2);
    let nx = S0 + 5; for (const p of L) if (p.s > nx && clr(p)) { nx = p.s + 10; const y = ctx.h(p.x, p.z) - 2, h = p.y - 1 - y; b.box(1.5, h, p.hw * 1.7, p.x, y + h / 2, p.z, 0xffffff, 0, -p.th); b.box(2.3, .7, p.hw * 2.15, p.x, p.y - 1.2, p.z, 0xf0f0ea, 0, -p.th); }
    // arched spandrels between the piers
    for (const s of [-1, 1]) { const n = 60, R = []; for (let i = 0; i <= n; i++) { const S = lerp(S0, S1, i / n); let a = L[0]; for (const p of L) if (Math.abs(p.s - S) < Math.abs(a.s - S)) a = p; const t = S - a.s, u = (S - S0) / 10 % 1, d = 1.0 + 2.3 * Math.pow(Math.abs(u - .5) * 2, 2.6); R.push([a.x + Math.cos(a.th) * t + a.nx * s * (a.hw + .35), a.y, a.z + Math.sin(a.th) * t + a.nz * s * (a.hw + .35), d]); } for (let i = 0; i < n; i++) { const [A1, B1] = [R[i], R[i + 1]]; b.quad([A1[0], A1[1] - A1[3], A1[2]], [B1[0], B1[1] - B1[3], B1[2]], [B1[0], B1[1] - .1, B1[2]], [A1[0], A1[1] - .1, A1[2]], 0xffffff); } }
    const m = b.mesh(new THREE.MeshStandardMaterial({ map: TEX.stone, vertexColors: true, roughness: 1, side: THREE.DoubleSide })); ctx.g.add(m); }
  const b = new Builder(); for (const s of [-1, 1]) for (const L of runs(st, p => p.g.pier && p.free[s].kind === 'down')) { let nx = L[0].s + 3; for (const p of L) if (p.s > nx) { nx = p.s + 6.5; const [x, , z] = off(p, s * (p.hw - .2), 0), y = ctx.h(x + p.nx * s, z + p.nz * s) - 4, h = p.y - .5 - y; if (h > 1) { b.box(.75, h, .75, x, y + h / 2, z, 0xe6e4dc, 0, -p.th); const c = off(p, s * (p.hw - 1.8), -.75); b.box(.6, .7, 4.6, ...c, 0xe6e4dc, 0, -p.th); } } ctx.g.add(strip(L, 3, (p, c) => off(p, s * (p.hw + (c === 2 ? -2.6 : .36)), c ? -.65 : 0), (p, c) => [p.s / 6, c * .2], new THREE.MeshStandardMaterial({ map: TEX.concrete, color: 0xaaa89e, roughness: 1, side: THREE.DoubleSide }), false)); } if (b.p.length) ctx.g.add(b.mesh(CONC));
}
