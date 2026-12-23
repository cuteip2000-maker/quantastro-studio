// The eight film locations. Scenery is placed only where the car's route leaves room.
const DAY = { img: 'skyDay', top: 0x2f79c8, hor: 0xbfe0ee, sun: [.6, .56, -.5], sunC: 0xffe7c4, sunI: 3.9, amb: .82, fog: 0xbfd5e0, near: 60, far: 1500, cloud: .5, smoke: 0xf4f6f8 };
const DUSK = { img: 'skyDusk', top: 0x7f9ab8, hor: 0xf6cfa0, sun: [-.72, .34, -.5], sunC: 0xffc98f, sunI: 3.6, amb: .74, fog: 0xe6c8a6, near: 140, far: 1100, cloud: .45, smoke: 0xf3e4d6 };
const GOLD = { haze: .62, img: 'skyGold', top: 0x5f97cc, hor: 0xf3dfba, sun: [-.55, .5, .55], sunC: 0xffe0ae, sunI: 3.4, amb: .58, fog: 0xdcd4b6, near: 160, far: 1300, cloud: .55, smoke: 0xf6efe4 };

function makeSet(name, chs) {
  const g = new THREE.Group(), r = rng(name.length * 97 + name.charCodeAt(0)), path = []; let acts = [];
  for (const c of chs) for (let i = 0; i < c.N; i += 8) path.push([c.D.x[i], c.D.z[i]]);
  const cell = new Map(), CS = 24, key = (x, z) => Math.floor(x / CS) + ',' + Math.floor(z / CS);
  for (const p of path) { const k = key(...p); (cell.get(k) || cell.set(k, []).get(k)).push(p); }
  const clear = (x, z, d) => { const n = Math.ceil(d / CS); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const p of cell.get(key(x + i * CS, z + j * CS)) || []) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < d * d) return false; return true; };
  const X = path.map(p => p[0]), Z = path.map(p => p[1]), box = [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)];
  const ctx = { g, r, chs, clear, box, acts, name, near: (x, z) => { let b = path[0], m = 1e9; for (let i = 0; i < path.length; i += 3) { const d = (path[i][0] - x) ** 2 + (path[i][1] - z) ** 2; if (d < m) m = d, b = path[i]; } return b; }, obst: [], mood: DAY, starCam: {}, water: null };
  const mark = n => { for (const c of chs) if (c.marks[n]) return c.marks[n]; };
  ctx.mark = mark; SETDEF[name](ctx); return ctx;
}
const lam = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 1, ...o }), rough = (map, k = 1) => ({ bumpMap: map, bumpScale: k });
function ground(ctx, tex, x0, x1, z0, z1, y = 0, tile = 14, order = 0) {
  if (tex.userData.tile) tile = tex.userData.tile; const t = tex.clone(); t.needsUpdate = true; t.repeat.set((x1 - x0) / tile, (z1 - z0) / tile);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), weather(lam(t, { ...rough(t, 1.6), polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order, color: tex === TEX.grass ? 0xb9b596 : tex === TEX.concrete || tex === TEX.pave ? 0xd2ccc2 : 0xe6e0d4 }), .9)); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; ctx.g.add(m); return m;
}
// road surface that follows the driven line, including crests; dz shifts it sideways
function ribbon(ctx, tex, width, o = {}) {
  const P = [], U = [], I = [], L = width * 2; let n = 0, link = false, run = 0, old = null;
  // Where the car leaves the road for a loop and comes back to it, the next slice can lie behind the last one. Such slices are left out, so
  // the strip never folds over itself, and the texture runs on by the distance covered on the road, not by the distance driven.
  const push = (x, y, z, th, s) => {
    const nx = -Math.sin(th), nz = Math.cos(th), dz = o.dz || 0, e = [-1, 1].map(k => [x + nx * (dz + k * width / 2), z + nz * (dz + k * width / 2)]);
    if (link) { const d = Math.hypot(x - old.x, z - old.z), ahead = e.every((p, i) => (p[0] - old.e[i][0]) * Math.cos(old.th) + (p[1] - old.e[i][1]) * Math.sin(old.th) > 0); if (!ahead) { if (d < width) return; link = false; } else run += d; } if (!link) run = s;
    e.forEach((p, i) => { P.push(p[0], y + (o.y ?? .012), p[1]); U.push(i, run / L); }); if (link) I.push(n - 2, n - 1, n, n - 1, n + 1, n); n += 2; link = true; old = { x, z, th, e };
  };
  ctx.chs.forEach((c, ci) => {
    if (ci === 0 || !c.cont) { link = false; for (const d of [-(o.lead ?? 120), -60, -30, -10]) push(d, 0, 0, 0, d); }
    for (const gseg of c.segs) {
      if (gseg.road === false || !gseg.L) { continue; }
      if (gseg.gap) { link = false; continue; }
      let last = -1e9; const st = o.step || 2;
      for (let i = gseg.i0; i <= gseg.i1; i++) { const s = c.D.s[i]; if (s - last < st && i !== gseg.i1) continue; last = s; const y = gseg.prop || !gseg.L ? 0 : c.ground(s); push(c.D.x[i], Math.max(0, y), c.D.z[i], c.D.th[i], s); }
    }
  });
  const c = ctx.chs[ctx.chs.length - 1], e = c.N - 1; if (o.tail !== 0) for (let d = 10; d <= (o.tail ?? 200); d += 10) push(c.D.x[e] + Math.cos(c.D.th[e]) * d, 0, c.D.z[e] + Math.sin(c.D.th[e]) * d, c.D.th[e], c.D.s[e] + d);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, weather(lam(tex, { ...rough(tex, 1.6), side: THREE.DoubleSide, roughness: .9, polygonOffset: true, polygonOffsetFactor: -(o.order || 2), polygonOffsetUnits: -(o.order || 2), color: 0xcbc5bc }), 1)); m.receiveShadow = true; m.castShadow = !!o.cast; ctx.g.add(m); return m;
}
// faded rings and arcs left by earlier runs
function oldMarks(ctx, x, z, R, n) { const m = new THREE.MeshBasicMaterial({ color: 0x2a2725, transparent: true, opacity: .1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, side: THREE.DoubleSide }), P = []; for (let i = 0; i < n; i++) { const a = ctx.r() * TAU, d = Math.sqrt(ctx.r()) * R, q = 5 + ctx.r() * 13, w = .16 + ctx.r() * .14, s = ctx.r() * TAU, L = 1 + ctx.r() * 5; for (const off of [0, 1.6]) { const g = new THREE.RingGeometry(q + off, q + off + w, 40, 1, s, L).toNonIndexed(), p = g.attributes.position; for (let k = 0; k < p.count; k++) P.push(x + Math.cos(a) * d + p.getX(k), .03, z + Math.sin(a) * d + p.getY(k)); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const M = new THREE.Mesh(g, m); M.renderOrder = 1; ctx.g.add(M); }
function wedge(b, x, z, L, w, h, c) { const v = (a, y, e) => [x + a, y, z + e * w / 2]; b.quad(v(0, .02, 1), v(L, h, 1), v(L, h, -1), v(0, .02, -1), c); b.quad(v(L, 0, 1), v(L, 0, -1), v(L, h, -1), v(L, h, 1), 0x55504a); b.quad(v(0, 0, 1), v(L, 0, 1), v(L, h, 1), v(0, .02, 1), 0x6b655d); b.quad(v(L, 0, -1), v(0, 0, -1), v(0, .02, -1), v(L, h, -1), 0x6b655d); }
let palmGeo, crossGeo;
function instance(ctx, geo, mat, list, shadow = true, color) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (const p of list) ctx.obst.push([p.x, p.z, 1.6]);
  list.forEach((p, i) => { q.setFromEuler(e.set(0, p.a || 0, 0)); M.compose(new V3(p.x, p.y || 0, p.z), q, new V3(p.w ?? p.s ?? 1, p.h ?? p.s ?? 1, p.w ?? p.s ?? 1)); m.setMatrixAt(i, M); if (color) m.setColorAt(i, c.set(p.c)); });
  m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; ctx.g.add(m); return m;
}
function palms(ctx, list) {
  if (!palmGeo) {
    const t = new Builder(), tg = new THREE.CylinderGeometry(1, 1, 8.7, 14, 60, true), tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const y = tp.getY(i) + 4.35, ring = (y * 5.2) % 1, R = .19 - y * .0085 + .11 * Math.exp(-y * 2.6) + .016 * (1 - ring) + (y > 7.8 ? .05 * (y - 7.8) : 0); tp.setXYZ(i, tp.getX(i) * R + Math.sin(y * .25) * .3, y, tp.getZ(i) * R); } tg.computeVertexNormals(); t.add(tg, 0x8c7c66); const x = .26;
    const P = [], U = [], N = [], I = [], r = rng(3); let n = 0;
    for (let f = 0; f < 17; f++) { const a = f / 17 * TAU + r() * .3, up = .9 - (f % 3) * .62, L = 2.7 + r() * .6, ca = Math.cos(a), sa = Math.sin(a); for (let k = 0; k <= 6; k++) { const u = k / 6, d = L * u * (1 - .18 * u), y = 8.3 + up * L * u * .75 - 2.3 * u * u * (1 + .25 * (f % 3)), w = IMG.frond ? .74 : .62; for (const e of [-1, 1]) { P.push(x + ca * d - sa * e * w, y - .2 * Math.abs(e), sa * d + ca * e * w); U.push(u, (e + 1) / 2); N.push(ca * .3, .9, sa * .3); } if (k) I.push(n - 2, n - 1, n, n - 1, n + 1, n); n += 2; } }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); fg.setIndex(I); palmGeo = [t.geo(), fg];
  }
  instance(ctx, palmGeo[0], MAT.rough, list); instance(ctx, palmGeo[1], lam(TEX.frond, { color: 0xd2ccb4, alphaTest: .28, alphaToCoverage: true, side: THREE.DoubleSide }), list);
}
function trees(ctx, tex, list) {
  if (!crossGeo) { const P = [], U = [], N = [], I = []; [0, 1, 2].forEach(k => { const a = k * Math.PI / 3, c = Math.cos(a) / 2, s = Math.sin(a) / 2, b = k * 4; P.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 1, -s); U.push(0, 0, 1, 0, 1, 1, 0, 1); for (let i = 0; i < 4; i++) N.push(0, 1, 0); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }); crossGeo = new THREE.BufferGeometry(); crossGeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); crossGeo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); crossGeo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); crossGeo.setIndex(I); }
  const m = new THREE.MeshLambertMaterial({ map: tex, alphaTest: IMG.tree ? .24 : .4, alphaToCoverage: true, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal);vec3 nonPerturbedNormal = normal;').replace('#include <map_fragment>', `#include <map_fragment>\n { vec3 tp=cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz; float tn=sin(tp.x*.21)*sin(tp.z*.17+1.)*.5+.5; diffuseColor.rgb*=mix(.36,1.02,smoothstep(.02,.92,vMapUv.y))*mix(vec3(.82,.88,.80),vec3(1.,.95,.82),tn); }`); };
  const wide = tex.userData.wide || 1; instance(ctx, crossGeo, m, wide === 1 ? list : list.map(p => ({ ...p, w: p.w * wide }))).receiveShadow = false;
}
function scatter(ctx, n, x0, x1, z0, z1, d, f) { const out = []; for (let i = 0; i < n; i++) { const x = lerp(x0, x1, ctx.r()), z = lerp(z0, z1, ctx.r()); if (ctx.clear(x, z, d)) out.push(f(x, z, ctx.r)); } return out; }
const treeAt = (h0, h1, k = .7) => (x, z, r) => { const h = lerp(h0, h1, r()); return { x, z, y: -.15, h, w: h * k * (.8 + r() * .4), a: r() * 3 }; };
const palmAt = (x, z, r) => ({ x, z, s: .75 + r() * .5, a: r() * TAU });
let facadeMats;
function buildings(ctx, list) { // {x,z,w,d,h,t}
  const mats = facadeMats ||= TEX.facades.map((t, i) => weather(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, ...(IMG['facade' + i] ? { roughness: 1, metalness: 1, ...(m => ({ roughnessMap: m, metalnessMap: m }))(glassMap(IMG['facade' + i])) } : { roughness: .6 }) }), .55));
  const bs = mats.map(() => new Builder()), roof = new Builder();
  for (const p of list) { const g = new THREE.BoxGeometry(p.w, p.h, p.d), U = g.attributes.uv; for (let i = 0; i < U.count; i++) { const f = i / 4 | 0, len = f < 2 ? p.d : p.w; U.setXY(i, U.getX(i) * Math.max(1, Math.round(len / (IMG['facade' + p.t] ? 5.4 : 8))), U.getY(i) * Math.max(1, Math.round(p.h / 3.4))); } bs[p.t].add(g, [0xd8d2c8, 0xc6bfb4, 0xe2ddd4, 0xb9b4ab, 0xcfc8bd][Math.abs(Math.round(p.x * 7 + p.z * 3)) % 5], bs[p.t].mat(p.x, p.h / 2, p.z)); roof.box(p.w + .5, .9, p.d + .5, p.x, p.h + .3, p.z, 0xd9d5cc); }
  dressBuildings(ctx, list, roof); bs.forEach((b, i) => b.p.length && ctx.g.add(b.mesh(mats[i]))); ctx.g.add(roof.mesh(MAT.matte)); shops(ctx, list);
}
const WU = { uT: { value: 0 } };
function water(ctx, x0, x1, z0, z1, y, deep = 0x0d5f78, shallow = 0x2fb3b0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.ShaderMaterial({
    uniforms: { uT: WU.uT, d: { value: new THREE.Color(deep) }, s: { value: new THREE.Color(shallow) }, h: { value: new THREE.Color(ctx.mood.hor) }, sky: { value: new THREE.Color(ctx.mood.top) }, sun: { value: new V3(...ctx.mood.sun).normalize() }, sc: { value: new THREE.Color(ctx.mood.sunC) }, map: { value: TEX[ctx.mood.img] || null }, um: { value: TEX[ctx.mood.img] ? 1 : 0 }, fc: { value: new THREE.Color(ctx.mood.fog) }, fr: { value: new THREE.Vector2(ctx.mood.near, ctx.mood.far) } },
    vertexShader: 'varying vec3 w; void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform float uT,um; uniform vec3 d,s,h,sky,sun,sc,fc; uniform vec2 fr; uniform sampler2D map; varying vec3 w;
    float hs(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
    const mat2 rr=mat2(.8,.6,-.6,.8); float crest(vec2 p){return 1.-abs(ns(p)*2.-1.);}
    // long swell, wind waves with sharp crests, then ripples that only exist close by
    float ht(vec2 p,float nr,float md){float a=ns(p*.11+uT*vec2(.16,.1))*1.1;p=rr*p;a+=crest(p*vec2(.32,.5)+uT*vec2(.35,.2))*.5*mix(.25,1.,md);p=rr*p;a+=crest(p*vec2(.8,1.25)-uT*vec2(.5,.32))*.23*md;p=rr*p;a+=ns(p*2.4+uT*vec2(.9,.6))*.13*nr;p=rr*p;a+=ns(p*6.1-uT*vec2(1.5,.9))*.05*nr;return a;}
    vec3 air(vec3 R){vec3 g=mix(h,sky,smoothstep(0.,.6,R.y));if(um>.5){float e=asin(clamp(R.y,0.,1.));vec3 c=texture2D(map,vec2(atan(R.z,R.x)/3.14159265,clamp(e/1.25+.02,.004,.996))).rgb*1.15;return mix(h,c,smoothstep(-.01,.16,e));}return g;}
    void main(){vec3 V=cameraPosition-w;float D=length(V);V/=D;vec2 p=w.xz;float e=.07+D*.0016,nr=1.-smoothstep(20.,110.,D),md=1.-smoothstep(70.,330.,D);float gust=smoothstep(.35,.75,ns(p*.013+uT*.012)*.65+ns(p*.05)*.35);float a=ht(p,nr,md);vec2 sl=vec2(a-ht(p+vec2(e,0),nr,md),a-ht(p+vec2(0,e),nr,md))/e*mix(.34,.62,gust)*mix(1.,.28,smoothstep(50.,900.,D));vec3 n=normalize(vec3(sl.x,1.,sl.y));
    float cv=dot(n,V);vec3 R=reflect(-V,n);R.y=abs(R.y);R=normalize(R);float f=.02+.98*pow(1.-clamp(cv,0.,1.),5.);f*=mix(1.,.72,smoothstep(100.,900.,D));
    float dp=ns(p*.018)*.7+ns(p*.07+3.)*.3;vec3 body=mix(d*.62,s*.8,dp*dp*1.1)*mix(1.06,.86,gust);body+=s*.32*pow(clamp(a*.55-.42,0.,1.),1.5)*(1.-f);vec3 c=mix(body,air(R),clamp(f*.92,0.,1.));
    vec2 cq=p*.027;float cs=sin(cq.x+1.7*sin(cq.y*.7+.4))+sin(cq.y*1.3+1.9*sin(cq.x*.6+2.))+.5*sin(cq.x*2.7+cq.y*2.1+sin(cq.y*3.));cs=mix(.5,1.,smoothstep(-1.25,-.35,cs));c*=mix(.8,1.,cs);
    float rs=max(dot(R,sun),0.);c+=sc*cs*(pow(rs,900.)*9.+pow(rs,120.)*.75+pow(rs,14.)*.07);float fo=smoothstep(1.62,1.8,a+ns(p*3.)*.12)*gust*nr;c=mix(c,vec3(.92),fo*.55);
    c=mix(c,fc,smoothstep(fr.x,fr.y,D)*.85);gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` }));
  m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); ctx.g.add(m); return m;
}
function spinTo(o, t, w = 0) { for (const k of o.wheels) k.rotation.z = -w; }

const SETDEF = {
  beach(c) {
    const [x0, x1] = [-250, 520], b = new Builder(); water(c, x0 - 500, x1 + 600, -900, -62, -.6);
    ground(c, TEX.sand, x0 - 300, x1 + 400, -64, -11, -.05, 16); ground(c, TEX.pave, x0 - 300, x1 + 400, -14, 34, -.03, 8, 1); ground(c, TEX.grass, x0 - 300, x1 + 400, 34, 300, -.04, 20);
    ribbon(c, TEX.roadTan, 15); for (let x = x0; x < x1; x += 6) b.box(5.8, .75, .35, x, .37, -11.5, 0xf3eadb);
    const list = [], pr = [], ps = []; for (let x = x0; x < x1; x += 9) { pr.push(palmAt(x + c.r() * 4, -13.5 - c.r() * 2, c.r)); if (x % 2) pr.push(palmAt(x + 3, 12.5 + c.r(), c.r)); }
    for (let x = x0; x < x1; x += 42) list.push({ x, z: 38 + c.r() * 8, w: 30, d: 24, h: 14 + c.r() * 52, t: [0, 3, 0, 4, 2][(c.r() * 5) | 0] });
    buildings(c, list); palms(c, pr); parked(c, Array.from({ length: 34 }, (_, i) => ({ x: x0 + i * 22 + c.r() * 5, z: 16.5, a: 0 })).filter(p => c.clear(p.x, p.z, 7)));
    for (const x of [30, 260]) { const z = -34; for (const [a, d] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) b.tube([x + a, -.2, z + d], [x + a * .8, 2.4, z + d * .8], .13, 0xe9d9bd); b.box(5, .18, 5, x, 2.45, z, 0xf2e2c6); b.box(3, 2.3, 3, x, 3.7, z, 0xf6e7c8); b.box(3.05, .8, 3.05, x, 3.95, z, 0x3e7f95); b.add(new THREE.ConeGeometry(3.4, 1.3, 4), 0xe0784f, b.mat(x, 5.5, z, 0, Math.PI / 4)); b.quad([x + 2.5, 2.4, z - .7], [x + 2.5, 2.4, z + .7], [x + 7, 0, z + .7], [x + 7, 0, z - .7], 0xe9d9bd); }
    const cl = [0xf4d03f, 0xe74c3c, 0x3498db, 0xffffff, 0x27ae90]; for (let i = 0; i < 60; i++) { const x = lerp(x0, x1, c.r()), z = -20 - c.r() * 34; b.cyl(.03, .03, 2.1, x, 1, z, 0xeeeeee); b.add(new THREE.ConeGeometry(1.3, .5, 10), cl[i % 5], b.mat(x, 2.1, z)); b.box(1.8, .06, .8, x + 1, .1, z + .5, cl[(i + 2) % 5]); ps.push({ x: x + 1.6, z: z - 1, y: -.05 }); }
    for (let i = 0; i < 26; i++) ps.push({ x: 40 + c.r() * 180, z: -13 - c.r() }); people(c, ps);
    for (let i = 0; i < 6; i++) { b.box(90, 7, 14, -300 + i * 190, 2, -620 - i * 30, 0x4a5560); b.box(14, 16, 12, -335 + i * 190, 10, -620 - i * 30, 0xe6e6e2); } c.g.add(b.mesh(MAT.matte));
  },
  city(c) {
    const b = new Builder(), rv = c.mark('river'), rx = rv.at[0] + 95, W = 32, [x0, x1, , z1] = c.box;
    ground(c, TEX.pave, x0 - 400, rx - W, -300, 420, -.04, 9); ground(c, TEX.pave, rx + W, x1 + 420, -300, 420, -.04, 9); water(c, rx - W, rx + W, -500, 600, -5.5, 0x1f5358, 0x3c7f78);
    for (const s of [-1, 1]) b.box(1, 6.5, 900, rx + s * W, -3.3, 50, 0xa79f92);
    ribbon(c, TEX.roadCity, 17); // deck
    b.box(W * 2 + 8, 1.1, 21, rx, -.62, 0, 0x97907f); for (const s of [-1, 1]) { b.box(W * 2 + 90, .85, .35, rx, .4, s * 10.2, 0xe2d3b1); for (const x of [-18, 18]) b.box(5, 7, 3, rx + x, -4.4, s * 7, 0x8b8576); }
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(30, 16.6), new THREE.MeshStandardMaterial({ color: 0x5c6166, metalness: .5, roughness: .5, map: canvasTex(128, 128, (g) => { g.fillStyle = '#9aa0a5'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#3b4045'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) g.fillRect(i * 16 + 3, j * 16 + 3, 11, 11); }), polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); deck.material.map.repeat.set(20, 11); deck.rotation.x = -Math.PI / 2; deck.position.set(rx, .02, 0); deck.receiveShadow = true; c.g.add(deck);
    // bridge keeper's tower
    b.box(4.6, 13, 4.6, rx + 21, 1, 14, 0xd98a45); b.box(5.4, 2.6, 5.4, rx + 21, 8.6, 14, 0x35505c); b.box(6, .3, 6, rx + 21, 7.2, 14, 0xf0d9a8); b.add(new THREE.ConeGeometry(5, 2.2, 4), 0xc0492f, b.mat(rx + 21, 11, 14, 0, Math.PI / 4));
    // barrier ride
    const rp = c.mark('ramp').at, rl = c.mark('rail'); wedge(b, rp[0], rp[2], 6.5, 2.6, 1, 0x3c3f43); for (const z of [-.78, .78]) for (let k = 0; k < 8; k++) { const x = rl.at[0] + 2.2 + k * 4.2, zz = rl.at[2] + z; b.box(4, .3, .62, x, .15, zz, 0xb9b1a3); b.box(4, .7, .3, x, .65, zz, k % 2 ? 0xcfc7b8 : 0xdcd4c4); }
    ground(c, TEX.concrete, 0, 1, 0, 1, -50);
    // cross streets, plazas
    const d = centre(c.chs[1], 'donut'), s = centre(c.chs[2], 'sign'); ground(c, TEX.concrete, d[0] - 24, d[0] + 24, d[1] - 24, d[1] + 24, .004, 12, 3); ground(c, TEX.concrete, d[0] - 8, d[0] + 8, d[1] - 200, d[1] + 200, .002, 12, 2); ground(c, TEX.concrete, s[0] - 22, s[0] + 22, s[1] - 22, s[1] + 22, .004, 12, 3); ground(c, TEX.concrete, s[0] - 7, s[0] + 7, s[1] - 160, s[1] + 160, .002, 12, 2);
    for (const e of [-1, 1]) b.box(4, .03, 40, d[0] + e * 22, .02, d[1], 0xa5503f);
    // stop sign in the middle of the street
    b.cyl(.06, .06, 2.7, s[0], 1.35, s[1], 0x9aa0a4); for (const e of [-1, 1]) b.add(new THREE.CylinderGeometry(.52, .52, .04, 8), 0xc4221f, b.mat(s[0] + e * .05, 2.9, s[1], Math.PI / 8, 0, Math.PI / 2)); b.cyl(1.1, 1.2, .2, s[0], .1, s[1], 0xd9c23a);
    // traffic lights
    for (const [x, z] of [[d[0] + 20, d[1]], [c.mark('c1').at[0] + 24, 0]]) { b.cyl(.13, .16, 7, x, 3.5, z - 13, 0x6d7276); b.tube([x, 6.8, z - 13], [x, 7, z + 6], .09, 0x6d7276); for (const k of [-4, 0, 4]) { b.box(.35, 1.1, .4, x, 6.4, z + k, 0xd9b52c); b.ball(.13, x - .2, 6.05, z + k, 0x2fe08a); } }
    const list = [], tl = [], pl = [], pc = []; for (let gx = x0 - 220; gx < x1 + 220; gx += 34) for (let gz = -190; gz < z1 + 190; gz += 34) { if (Math.abs(gx - rx) < W + 22) continue; const w = 24 + c.r() * 5, dd = 24 + c.r() * 5, far = Math.abs(gz) > 70; if (c.clear(gx, gz, 33)) list.push({ x: gx, z: gz, w, d: dd, h: (far ? 30 : 13) + c.r() * c.r() * (far ? 95 : 48), t: (c.r() * 5) | 0 }); }
    buildings(c, list);
    const P = c.chs.flatMap(k => { const o = []; for (let i = 0; i < k.N; i += 40) o.push([k.D.x[i], k.D.z[i], k.D.th[i]]); return o; });
    for (const [x, z, th] of P) for (const e of [-1, 1]) { const q = 12.4 + c.r() * 2, px = x - Math.sin(th) * q * e, pz = z + Math.cos(th) * q * e; if (Math.abs(px - rx) < W + 6 || !c.clear(px, pz, 11.6)) continue; const k = c.r(); if (k < .42) pl.push(palmAt(px, pz, c.r)); else if (k < .75) tl.push(treeAt(5, 8, .95)(px, pz, c.r)); else if (k < .86) pc.push({ x: px, z: pz, a: -th }); }
    palms(c, pl); trees(c, TEX.mangrove, tl); parked(c, pc);
    const sc = makeScooter(); c.g.add(sc); c.acts.push(t => { const u = t - 86; sc.position.set(d[0] + Math.cos(u * 1.6) * 1.4, 0, d[1] + Math.sin(u * 1.6) * 1.4); sc.rotation.set(-.1, -u * 1.6 - 1.6, 0); const k = sc.userData; k.wheels.forEach(w => w.rotation.z = -u * 1.6 * 1.4 / .2); k.back.rotation.x = Math.sin(u * 2.4) * .05; }); c.scooter = sc; oldMarks(c, d[0], d[1], 12, 7); oldMarks(c, s[0], s[1], 12, 7); c.starCam[86] = () => ({ from: sc, eye: [.05, 1.72, 0] });
    for (let i = 0; i < 9; i++) { const z = (i - 4) * 38 + 19, m = makeBoat(i % 3 === 0).mesh(MAT.paint); m.position.set(rx + (i % 2 ? 1 : -1) * (12 + c.r() * 10), -5.3, z); m.rotation.y = Math.PI / 2 + c.r() * .4; c.g.add(m); }
    c.starCam[66] = () => ({ at: [rx + 14, -2.6, 34] });
    const ps = []; for (let i = 0; i < 46; i++) { const a = c.r() * TAU, R = 24 + c.r() * 5, o = i % 2 ? d : s, x = o[0] + Math.cos(a) * R, z = o[1] + Math.sin(a) * R; if (c.clear(x, z, 9)) ps.push({ x, z }); } people(c, ps); c.starCam[118] = () => ({ at: [s[0] + 15, 1.7, s[1] - 16] }); c.g.add(b.mesh(MAT.matte));
  },
  port(c) {
    c.mood = DUSK; const b = new Builder(), d = centre(c.chs[0], 'donut'), ex = c.mark('exit').at, x0 = -160, x1 = 520;
    const qz = d[1] + 62; water(c, -1500, 2000, qz, 1500, -3.2, 0x3a5a66, 0x6c8784); ground(c, TEX.concrete, x0 - 400, x1 + 500, -420, qz, 0, 12); b.box(1100, 4, 1.4, 180, -2, qz, 0x8b8276);
    for (let x = -100; x < 480; x += 12) b.cyl(.35, .45, .9, x, .4, qz - 2, 0x2b2c2e);
    oldMarks(c, d[0], d[1], 60, 34); for (let i = 0; i < 9; i++) b.box(.16, .02, 60, 110 + i * 26, .015, -10, 0xd8c98a);
    // the dark hall the car starts in
    hall(c, -40, 83, 17, 7.6);
    // cruise terminal
    terminal(c, 230, -135);
    const list = []; for (let i = 0; i < 40; i++) list.push({ x: -300 + i * 30 + c.r() * 12, z: -330 - c.r() * 80, w: 22, d: 22, h: 28 + c.r() * c.r() * 110, t: (c.r() * 5) | 0 }); buildings(c, list);
    // yellow and concrete barriers round the arena
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, x = d[0] + Math.cos(a) * 31, z = d[1] + Math.sin(a) * 31; if (c.clear(x, z, 9)) b.box(3.4, 1, .6, x, .5, z, i % 3 ? 0xd9a63a : 0xb9b0a2, 0, -a + Math.PI / 2); }
    for (let i = 0; i < 26; i++) { const x = 90 + c.r() * 260, z = d[1] - 48 + c.r() * 96; if (!c.clear(x, z, 6)) continue; b.box(.5, .06, .5, x, .03, z, 0x222222); b.add(new THREE.ConeGeometry(.2, .85, 12), 0xf05a22, b.mat(x, .46, z)); b.cyl(.125, .15, .14, x, .55, z, 0xffffff); }
    // ship and cranes
    ship(c, 330, qz + 24); for (const x of [70, 150]) gantry(c, x, qz - 7);
    c.g.add(b.mesh(MAT.matte));
    const pud = new THREE.Mesh(new THREE.CircleGeometry(9, 30), new THREE.MeshStandardMaterial({ color: 0x4a4744, roughness: .06, metalness: .7, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); pud.rotation.x = -Math.PI / 2; pud.scale.set(1.6, 1, 1); pud.position.set(ex[0] + 25, .02, ex[2] - 18); c.g.add(pud);
    const M = makeMonster(), tilt = new THREE.Group(), yaw = new THREE.Group(); M.g.position.set(-1.7, 0, 0); tilt.add(M.g); yaw.add(tilt); yaw.position.set(d[0], 0, d[1]); c.g.add(yaw); c.obst.push([d[0], d[1], 7]); c.monster = M;
    c.acts.push(t => { const up = smooth(154.5, 157, t) * (1 - smooth(179.5, 181, t)), run = smooth(148, 155, t); yaw.position.x = d[0] - (1 - run) * 38; tilt.rotation.z = -up * (1.42 + Math.sin(t * 2.1) * .05); tilt.position.y = up * .1; yaw.rotation.y = -(t - 156) * .42 * smooth(156, 158, t); M.wheels.forEach((w, i) => w.rotation.z = -run * 45 - (i < 2 ? 0 : up * t * 9)); });
    c.starCam[142] = () => ({ from: M.g, eye: [.35, 3.0, -.45], up: 1 });
  },
  drag(c) {
    const b = new Builder(), cr = c.mark('crest').at, L = c.mark('line').at, x1 = 1150; ground(c, TEX.grass, -500, x1 + 400, -500, 400, -.04, 18); ribbon(c, TEX.roadDrag, 11); ground(c, TEX.concrete, -300, x1 + 200, -21, -9.5, .004, 14, 2);
    ground(c, TEX.concrete, cr[0] - 2, cr[0] + 33, -160, -21, 0, 14, 1); ground(c, TEX.concrete, cr[0] - 2, cr[0] + 33, 5, 160, 0, 14, 1);
    ground(c, TEX.grass, -300, x1, -8.8, -6.2, .1); for (const z of [-6.1, -8.9]) b.box(x1 + 300, .16, .2, (x1 - 300) / 2, .08, z, 0xd3cdbf); for (const z of [5.7, -21.5]) b.box(x1 + 300, .12, .3, (x1 - 300) / 2, .06, z, 0xd3cdbf);
    ground(c, TEX.concrete, L[0] - 8, L[0] + 20, -21, 5.4, .006, 14, 3); b.box(.25, .03, 11, L[0] + 2.7, .02, 0, 0xffffff); b.box(.25, .03, 11, L[0] + 2.7, .02, -15, 0xffffff);
    for (let x = -200; x < x1; x += 46) { b.cyl(.12, .17, 9, x, 4.5, 8.5, 0x6b5a48); b.box(.12, .14, 2.4, x, 8.4, 8.5, 0x6b5a48); if (x > -200) for (const z of [7.6, 9.4]) b.tube([x - 46, 8.45, z], [x, 8.45, z], .02, 0x222222); }
    const list = []; for (let i = 0; i < 26; i++) { const x = -260 + i * 58 + c.r() * 16, e = c.r() < .5 ? 1 : -1; list.push({ x, z: e > 0 ? 56 + c.r() * 12 : -72 - c.r() * 14, w: 26, d: 18, h: 9 + c.r() * 30, t: [0, 3, 4, 1][(c.r() * 4) | 0] }); } buildings(c, list);
    const ok = (l, m = 17) => l.filter(p => p.z > 11 || p.z < -26).filter(p => Math.abs(p.x - cr[0] - 15) > m); trees(c, TEX.mangrove, ok(scatter(c, 520, -260, x1 + 100, -58, 42, 11, treeAt(5, 10, 1)))); palms(c, ok(scatter(c, 260, -260, x1 + 100, -34, 22, 11, palmAt))); parked(c, Array.from({ length: 30 }, (_, i) => ({ x: L[0] + 120 + i * 26, z: -24.5, a: c.r() < .5 ? 0 : Math.PI })));
    const ps = []; for (let i = 0; i < 44; i++) ps.push({ x: L[0] - 25 + c.r() * 100, z: i % 2 ? 8 + c.r() * 3 : -24 - c.r() * 3, a: i % 2 ? Math.PI / 2 : -Math.PI / 2 }); people(c, ps);
    tufts(c, 5000, 6.6, 46, { skip: (x, z) => (z < -8 && z > -23) || (x > cr[0] - 4 && x < cr[0] + 35) || (x > L[0] - 10 && x < L[0] + 22 && z < 6), cols: [0x8aa04c, 0xa2ae5c, 0xb4b46a] });
    const fo = { fem: 1, hairKind: 'long', sleeve: 'short', bottom: 'short', skin: 0xd9a27c, top: 0x17191c, low: 0x5b7390, hair: 0x7a5230, shoe: 0xe9e7e0 }, armsUp = figure({ ...POSES.stand, arms: [-1, 1].map(s => [[.03, 1.55, s * .36], [.05, 1.78, s * .27], [.05, 1, -s * .1], [1, 0, 0], [.1, .12, .1], { spread: .16 }]) }, fo), armsDn = figure({ hip: [.02, .86, 0], lean: .3, look: [0, .15], arms: [-1, 1].map(s => [[.12, 1.0, s * .34], [.02, .8, s * .42], [-.3, -.9, s * .4], [-1, 0, 0], [.15, .15, .1]]), legs: [[[.2, .5, -.12], [.0, .085, -.15], [1, 0, -.2]], [[.16, .5, .14], [-.12, .1, .17], [1, -.1, .2]]] }, fo), flag = new THREE.Group(); flag.add(armsUp, armsDn); flag.position.set(L[0] + 11, .1, -7.5); flag.rotation.y = Math.PI; c.g.add(flag); c.acts.push(t => { const u = t - 206.4; armsUp.visible = u < .1; armsDn.visible = !armsUp.visible; flag.rotation.z = u < .1 ? .012 * Math.sin(t * 2.3) : .02 * Math.sin(t * 5) * smooth(3, 0, u); });
    c.g.add(b.mesh(MAT.matte));
    // the El Camino launches harder; its position comes from its own acceleration curve
    const E = makeElCamino(); c.g.add(E.g); const go = 207; const ex = t => { const u = Math.max(0, t - go); return L[0] + (u < 7 ? 5 * u * u : 245 + (u - 7) * 58) - (t < 190 ? 0 : 0); };
    c.acts.push(t => { const x = ex(t), u = t - go; E.g.position.set(x, 0, -15); E.g.rotation.z = u > 0 ? .035 * (1 - smooth(1, 4, u)) : 0; const s = (x - L[0]) / .36; E.wheels[0].rotation.z = E.wheels[1].rotation.z = -s; E.wheels[2].rotation.z = E.wheels[3].rotation.z = -s - (t > 199 ? Math.min(t - 199, 14) * 60 : 0); E.g.visible = true; });
    c.starCam[198] = () => ({ from: E.g, eye: [-.1, 1.2, .3], hide: 1 }); c.elcam = E; c.starCam[185] = () => ({ at: [cr[0] + 40, 1.7, 13] });
    c.extra = { 198: (li, r) => { for (let t = 199.5; t < 213; t += 1 / 45) for (const z of [-.8, .8]) { const x = ex(t) - 1.5; li.push({ a: [x, .3, -15 + z, t], b: [-5 * r() + (t > go ? 4 : 0), .7 + r() * 1.6, (r() - .5) * 3, 1.8 + r() * 2.2], c: [3 + r() * 3.5, r(), .6 * (1 - smooth(209, 213, t)), 0] }); } } };
  },
  keys(c) {
    const b = new Builder(), [x0, x1, z0, z1] = c.box, mr = c.mark('marina').at, tn = c.mark('turn').at; ground(c, TEX.grass, x0 - 400, x1 + 500, z0 - 300, z1 + 140, -.05, 18); water(c, x0 - 900, x1 + 1200, z1 + 90, z1 + 1200, .06); ribbon(c, TEX.roadTan, 14);
    ground(c, TEX.concrete, tn[0] - 26, tn[0] + 46, tn[2] - 22, tn[2] + 50, .003, 14, 1); ground(c, TEX.concrete, mr[0] - 20, tn[0] + 10, mr[2] - 60, mr[2] - 9, -.01, 14, 1);
    const P = []; for (const k of c.chs) for (let i = 0; i < k.N; i += 26) P.push([k.D.x[i], k.D.z[i], k.D.th[i]]); const pl = [], wall = [];
    P.forEach(([x, z, th], i) => { for (const e of [-1, 1]) { const q = 10.5, px = x - Math.sin(th) * q * e, pz = z + Math.cos(th) * q * e; if (!c.clear(px, pz, 9.8)) continue; if (i < 34) pl.push(palmAt(px, pz, c.r)); else if (i % 2) pl.push(palmAt(px, pz, c.r)); if (i > 8 && i < 26 && e > 0) b.box(9.5, 1.9, .4, x - Math.sin(th) * 14, .95, z + Math.cos(th) * 14, 0xf4efe5, 0, -th); if (i > 30 && e < 0 && i % 2) { b.box(10.5, .3, .08, px + Math.sin(th) * 1.6, .7, pz - Math.cos(th) * 1.6, 0xb8bdc1, 0, -th); b.box(.14, .8, .14, px + Math.sin(th) * 1.5, .4, pz - Math.cos(th) * 1.5, 0x8c9195, 0, -th); } } });
    palms(c, pl); trees(c, TEX.mangrove, scatter(c, 900, x0 - 150, x1 + 200, z0 - 120, z1 + 75, 19, treeAt(5, 9, 1)).filter(p => !(p.x > mr[0] - 25 && p.x < tn[0] + 15 && p.z < mr[2] - 8 && p.z > mr[2] - 62)));
    const cols = [0xffffff, 0xeef4f6, 0x24507e, 0xd9534a]; for (let i = 0; i < 26; i++) { const x = mr[0] - 14 + (i % 13) * 7.4, z = mr[2] - 20 - (i / 13 | 0) * 17; if (!c.clear(x, z, 13)) continue; const m = makeBoat(i % 4 === 1, cols[i % 4]).mesh(MAT.paint); m.position.set(x, 1, z); m.rotation.y = Math.PI / 2 + .25; c.g.add(m); b.box(3, .9, 1.2, x, .45, z, 0x54585c, 0, Math.PI / 2 + .25); }
    b.box(60, 9, 22, mr[0] + 26, 4.5, mr[2] - 74, 0x2a63a6); b.box(60.5, 1.2, 22.5, mr[0] + 26, 9, mr[2] - 74, 0xf0f2f3);
    for (let i = 0; i < 12; i++) { const x = tn[0] + 60 + i * 34, z = tn[2] + 40 + i * 14; if (c.clear(x, z, 17)) { b.box(13, 6, 10, x, 5.4, z, [0xf6c9a8, 0xbfe3dc, 0xfaf0c8, 0xf0b7b7][i % 4]); b.add(new THREE.ConeGeometry(10.5, 3.4, 4), 0xe6e1d8, b.mat(x, 10, z, 0, Math.PI / 4)); } }
    c.g.add(b.mesh(MAT.matte)); const ps = scatter(c, 60, mr[0] - 30, tn[0] + 30, mr[2] - 14, mr[2] + 30, 11, (x, z) => ({ x, z })); people(c, ps); tufts(c, 5000, 7.6, 40, { skip: (x, z) => (x > tn[0] - 28 && x < tn[0] + 48 && z > tn[2] - 24 && z < tn[2] + 52) || (x > mr[0] - 22 && x < tn[0] + 12 && z > mr[2] - 62 && z < mr[2] - 7) || z > z1 + 88 }); c.starCam[224] = () => ({ at: [tn[0] + 8, 1.7, tn[2] - 14] });
  },
  seven(c) {
    c.mood = { ...DAY, hor: 0xb5dbe8, fog: 0xbcdce8, near: 400, far: 3200 }; const b = new Builder(), y = 0; water(c, -2600, 4600, -2600, 2600, -9, 0x0b6d85, 0x35bfb8);
    ribbon(c, TEX.roadBridge, 11.4, { lead: 700, tail: 900 }); const a = -700, e = 2750, mid = (a + e) / 2, len = e - a; b.box(len, 1.3, 12.6, mid, -.7, 0, 0xaea38f); for (const s of [-1, 1]) { b.box(len, .82, .34, mid, .41, s * 6, 0xd8ccb5); b.box(len, .12, .5, mid, .86, s * 6, 0xe4d9c3); } for (let x = a; x < e; x += 40) { b.box(2.2, 8.5, 9, x, -5, 0, 0x9c917f); b.box(3, 1, 11, x, -1.6, 0, 0xa79c88); }
    for (const s of [-1, 1]) for (let x = a; x < e; x += 9) b.box(.25, .5, .1, x, .41, s * 5.8, 0x8f8572);
    b.box(len, .8, 7, mid, -2.2, 62, 0x7f7462); for (const s of [-1, 1]) for (const k of [.2, .8]) b.box(len, .16, .16, mid, -1.8 + k, 62 + s * 3.3, 0x2f6fb5); for (let x = a; x < e; x += 34) b.box(2.5, 7.5, 5.6, x, -6, 62, 0x8a7f6c);
    for (let x = a; x < e; x += 120) { b.cyl(.16, .22, 19, x, 0, 84, 0x7d766b); b.box(.2, .2, 5, x, 8.5, 84, 0x7d766b); }
    c.g.add(b.mesh(MAT.matte)); const isl = new Builder(); for (let i = 0; i < 9; i++) isl.ball(1, 300 + i * 330, -9, (i % 2 ? -1 : 1) * (900 + c.r() * 900), 0x5d7a45, 130 + c.r() * 120, 9, 50); c.g.add(isl.mesh(MAT.rough));
    const J = makeJet(); c.g.add(J.g); c.jet = J; const ch = c.chs[0]; const pos = t => { const q = sample(ch, clamp(t, ch.t, ch.end)); const u = t - ch.t; return [q.x + lerp(-260, 30, smooth(1, 9, u)) + 26 * Math.sin(u * .55) + smooth(19, 25, u) * 420, 13 + 7 * Math.sin(u * .6 + 1) + smooth(19, 25, u) * 60, -34 - 9 * Math.sin(u * .45)]; };
    c.acts.push(t => { const p = pos(t), n = pos(t + .1); J.g.position.set(...p); const d = [n[0] - p[0], n[1] - p[1], n[2] - p[2]]; J.g.rotation.set(clamp(d[2] * .8, -.6, .6) + .22, -Math.atan2(d[2], Math.max(1, d[0])), Math.atan2(d[1], Math.max(1, d[0])), 'YZX'); }); c.starCam[260] = () => ({ from: J.g, eye: [2.35, 1.0, .02], inside: J });
  },
  mangrove(c) {
    c.mood = { ...DAY, hor: 0xd5e6e2, fog: 0xc7d7cc, near: 120, far: 900 }; const h = c.mark('hump').at, [x0, x1, z0, z1] = c.box, b = new Builder(), th = h[3], L = 61, cx = h[0] + Math.cos(th) * 24, cz = h[2] + Math.sin(th) * 24;
    ribbon(c, TEX.roadNarrow, 9); const nx = -Math.sin(th), nz = Math.cos(th); ground(c, TEX.dry, x0 - 300, x1 + 400, z0 - 320, z1 + 320, -.06, 16); // creek
    const ck = new THREE.Mesh(new THREE.PlaneGeometry(26, 900), new THREE.MeshStandardMaterial({ color: 0x2f6470, roughness: .08, metalness: .55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); ck.rotation.x = -Math.PI / 2; ck.rotation.z = -th; ck.position.set(cx, -.03, cz); c.g.add(ck);
    const G = c.chs[0].ground, s0 = c.mark('hump').s0; for (const e of [-1, 1]) for (let k = -2; k < 17; k++) { const s = k * 4, y0 = Math.max(0, G(s0 + clamp(s, 0, 60))), y1 = Math.max(0, G(s0 + clamp(s + 4, 0, 60))), p = (q, y) => [h[0] + Math.cos(th) * q + nx * e * 4.75, y, h[2] + Math.sin(th) * q + nz * e * 4.75]; b.tube(p(s, y0 + .75), p(s + 4, y1 + .75), .13, 0xc9ced1); b.tube(p(s, y0 + .45), p(s + 4, y1 + .45), .1, 0xb3b9bd); b.tube(p(s, y0 - .5), p(s, y0 + .85), .08, 0x7d8387); b.quad(...(e > 0 ? [p(s, -.3), p(s + 4, -.3), p(s + 4, y1), p(s, y0)] : [p(s + 4, -.3), p(s, -.3), p(s, y0), p(s + 4, y1)]), 0x9a9285); }
    const P = c.chs[0]; for (let i = 0; i < P.N; i += 60) { const t = P.D.th[i], q = 7.6; const x = P.D.x[i] - Math.sin(t) * q, z = P.D.z[i] + Math.cos(t) * q; if (c.clear(x, z, 7)) { b.cyl(.11, .15, 9, x, 4.5, z, 0x6b5a48); b.box(.1, .12, 1.8, x, 8.3, z, 0x6b5a48, 0, -t); } }
    c.g.add(b.mesh(MAT.matte)); const inCreek = p => Math.abs((p.x - cx) * Math.cos(th) + (p.z - cz) * Math.sin(th)) < 17; trees(c, TEX.mangrove, scatter(c, 5200, x0 - 160, x1 + 260, z0 - 90, z1 + 90, 9.5, treeAt(4.5, 8, 1.05)).filter(p => !inCreek(p))); tufts(c, 7000, 5.2, 26, { skip: (x, z) => inCreek({ x, z }), tall: 1.1, cols: [0xc4b878, 0xa8a860, 0xd2c48a] });
    const w = [h[0] + Math.cos(th) * 98 + nx * 7.4, h[2] + Math.sin(th) * 98 + nz * 7.4]; people(c, [0, 1, 2, 3, 4].map(i => ({ x: w[0] + i * 1.6, z: w[1] + 1.4 + (i % 2) }))); c.starCam[285] = () => ({ at: [w[0], 1.7, w[1]] });
  },
  gap(c) {
    const ch = c.chs[0], g = c.mark('gap'), a = g.at[0], e = a + 32, W = 9.6, b = new Builder(), wy = -13; water(c, -1600, 2400, -1600, 1600, wy, 0x1b6d6c, 0x55b09a);
    const deck = (x0, x1) => { const m = (x0 + x1) / 2, L = x1 - x0; b.box(L, 1.5, W + .8, m, -.78, 0, 0xb5a88f); for (const s of [-1, 1]) { b.box(L, .95, .35, m, .45, s * (W / 2 + .2), 0xd9ceb8); for (let x = x0; x < x1; x += 4) b.box(.5, 1.15, .5, x + .3, .5, s * (W / 2 + .2), 0xcabfa8); } for (let x = x0 + 6; x < x1; x += 24) { b.box(2.4, 13, W - 1, x, -8, 0, 0xa3967f); } };
    ground(c, TEX.concrete, -340, a, -W / 2, W / 2, -.01, 10, 1); ground(c, TEX.concrete, e, 900, -W / 2, W / 2, -.01, 10, 1); deck(-340, a); deck(e, 900);
    const cut = [[a, -1], [e, 1]]; for (const [x, s] of cut) { b.box(5, 13.5, W + 4, x + s * 2.2, -7.6, 0, 0x9d8a70); b.box(5.4, 1.2, W + 5, x + s * 2.2, -1.6, 0, 0xc4b79f); for (let k = 0; k < 7; k++) b.tube([x, -.4 - k % 2 * .5, -4 + k * 1.3], [x - s * (.6 + c.r()), -.6 - c.r() * .8, -4 + k * 1.35], .04, 0x7a4a2e); }
    const rp = c.mark('ramp').at; wedge(b, rp[0], 0, 16, 3.4, 2.5, 0x3f444a); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) b.tube([rp[0] + 2 + k * 2.6, 0, s * 1.6], [rp[0] + 2 + k * 2.6, .15 * (2 + k * 2.6), s * 1.6], .06, 0xb8bdc1);
    // bridge tender's house
    b.box(6, 17, 7, a - 4, -5, -W / 2 - 4.4, 0xb8ab93); b.box(6.8, 5.6, 7.6, a - 4, 5.2, -W / 2 - 4.4, 0xd9cdb6); for (const k of [-1.7, 0, 1.7]) { b.box(6.9, 1.9, 1.1, a - 4, 5.8, -W / 2 - 4.4 + k * 1.3, 0x3c4b50); b.box(1.1, 1.9, 7.7, a - 4 + k, 5.8, -W / 2 - 4.4, 0x3c4b50); } b.box(7.6, .6, 8.4, a - 4, 8.3, -W / 2 - 4.4, 0xc8bba2); b.box(8.4, .25, 9.4, a - 4, 2.4, -W / 2 - 4.4, 0xc8bba2);
    c.g.add(b.mesh(MAT.matte));
    for (let i = 0; i < 90; i++) { const z = (c.r() < .5 ? -1 : 1) * (30 + c.r() * 230), x = a + 16 + (c.r() - .5) * 420, big = c.r() < .25, bo = makeBoat(big); if (c.r() < .4) { bo.cyl(.07, .1, 13, .3, 7, 0, 0xe8ecee); bo.tube([.3, 13, 0], [-3.4, 2, 0], .03, 0x9aa0a4); } const m = bo.mesh(MAT.paint, i < 40); m.position.set(x, wy + .1, z); m.rotation.y = c.r() * TAU; c.g.add(m); }
    const isl = [], pl = []; const ib = new Builder(); for (const s of [-1, 1]) { ib.ball(1, 100, wy - 1, s * 470, 0xd7c69c, 700, 3, 110, 30); for (let i = 0; i < 260; i++) isl.push({ ...treeAt(6, 11, 1)(-450 + c.r() * 1100, s * (430 + c.r() * 90), c.r), y: wy + 1 }); for (let i = 0; i < 70; i++) pl.push({ ...palmAt(-400 + c.r() * 1000, s * (392 + c.r() * 20), c.r), y: wy + 1 }); } c.g.add(ib.mesh(MAT.rough)); trees(c, TEX.mangrove, isl); palms(c, pl); buildings(c, []);
    const Hc = makeHeli(); c.g.add(Hc.g); c.heli = Hc; c.acts.push(t => { const u = t - 312.9; Hc.g.visible = true; Hc.g.position.set(a + 14, -2.75 + Math.sin(t * 1.3) * .14 - smooth(2, 7, u) * 0 + smooth(1, 6, u) * 12, smooth(3, 9, u) * 34); Hc.g.rotation.set(Math.sin(t * .9) * .03, Math.PI / 2 + .25 + Math.sin(t * .5) * .06, 0); Hc.g.parent !== c.g && c.g.add(Hc.g); Hc.spin(t); }); c.starCam[308] = () => ({ from: Hc.g, eye: [.3, 1.72, -.32], inside: Hc });
  },
  strip(c) {
    c.mood = GOLD; const [x0, x1, z0, z1] = c.box, b = new Builder(), zc = 9; ground(c, TEX.dry, x0 - 600, x1 + 700, -420, 440, -.05, 16);
    const rt = TEX.roadRun.clone(); rt.needsUpdate = true; rt.repeat.set(1, (x1 - x0 + 700) / 90); const rw = new THREE.Mesh(new THREE.PlaneGeometry(46, x1 - x0 + 700), lam(rt, { ...rough(rt), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); rw.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); rw.position.set((x0 + x1) / 2, 0, zc); rw.receiveShadow = true; c.g.add(rw);
    const hl = centre(c.chs[2], 'heli'), pc = centre(c.chs[1], 'poolLoop'); const pad = (x, z, R, tex, o) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(R / 6, R / 6); const m = new THREE.Mesh(new THREE.CircleGeometry(R, 48), lam(t, { ...rough(t), polygonOffset: true, polygonOffsetFactor: -o, polygonOffsetUnits: -o })); m.rotation.x = -Math.PI / 2; m.position.set(x, .004, z); m.receiveShadow = true; c.g.add(m); }; pad(hl[0], hl[1], 34, TEX.concrete, 2); pad(pc[0], pc[1], 34, TEX.concrete, 2); const fin = c.mark('stop').at, sl0 = c.mark('slalom').at; pad(fin[0], fin[2], 30, TEX.concrete, 2);
    for (let i = 0; i < 40; i++) { const x = x0 - 100 + i * 42; b.box(8, .02, 1.0, x, .02, zc, 0xd9d3c4); }
    oldMarks(c, hl[0], hl[1], 34, 20); oldMarks(c, sl0[0] + 60, 9, 40, 22); oldMarks(c, fin[0], fin[2], 24, 9);
    // pool with an earth bank, open where the car enters
    const pool = new THREE.Mesh(new THREE.CircleGeometry(26.5, 60), rippled({ color: 0x3f5f6b, roughness: .12, metalness: .1, envMapIntensity: .55, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); pool.rotation.x = -Math.PI / 2; pool.position.set(pc[0], .02, pc[1]); pool.receiveShadow = true; c.g.add(pool);
    const bm = c.mark('berm').at; { const N = 320, M = 14, open = Array.from({ length: N }, (_, i) => { const a = i / N * TAU; return c.clear(pc[0] + Math.cos(a) * 27.4, pc[1] + Math.sin(a) * 27.4, 3.4) ? 1 : 0; }), nz = (a, s) => Math.sin(a * 17 + s) * .5 + Math.sin(a * 41 + s * 2.3) * .3 + Math.sin(a * 97 + s * 5.1) * .2;
      const bank = gridMesh(N, M, (i, j) => { const a = i / N * TAU, v = j / M * 2 - 1; let k = 0; for (let e = -6; e <= 6; e++) k += open[(i + e + N) % N]; k = smooth(.45, 1, k / 13); const h = (.62 + nz(a, 1) * .16) * Math.pow(Math.max(0, 1 - v * v), .8) * k * (1 + .22 * nz(a * 1.3, v * 3 + 4)), R = 27.5 + v * (1.75 + nz(a, 9) * .25) + nz(a, 3) * .12; return [pc[0] + Math.cos(a) * R, h - .02, pc[1] + Math.sin(a) * R, i / 6, j / 6]; }, weather(new THREE.MeshStandardMaterial({ color: 0x6f5436, roughness: .95, side: THREE.DoubleSide }), 1.3, .16)); bank.castShadow = bank.receiveShadow = true; c.g.add(bank); } for (let k = 0; k < 6; k++) b.quad([bm[0], .03, bm[2] + 1.8], [bm[0] + 5, .7, bm[2] + 1.8], [bm[0] + 5, .7, bm[2] - 1.8], [bm[0], .03, bm[2] - 1.8], 0x7d6343); b.box(.3, .7, 3.6, bm[0] + 5, .34, bm[2], 0x6b5338); for (const [x, z] of [[-26, -8], [-26, 14], [28, 14]]) b.add(new THREE.ConeGeometry(.22, .8, 12), 0xf05a22, b.mat(pc[0] + x, .42, pc[1] + z));
    trees(c, TEX.pine, scatter(c, 4200, x0 - 260, x1 + 330, -135, 155, 30, treeAt(11, 20, .5)).filter(p => p.z < -26 || p.z > 48)); trees(c, TEX.mangrove, scatter(c, 900, x0 - 260, x1 + 330, -44, 66, 24, treeAt(2, 4, 1.2)).filter(p => p.z < -25 || p.z > 46));
    tufts(c, 6500, 9, 60, { skip: (x, z) => Math.abs(z - zc) < 23.6 || Math.hypot(x - hl[0], z - hl[1]) < 35 || Math.hypot(x - pc[0], z - pc[1]) < 35 || Math.hypot(x - fin[0], z - fin[2]) < 31, cols: [0xd6c680, 0xb8b068, 0xe0d096] });
    // lifted pickups
    const sl = c.mark('slalom').at, lp = centre(c.chs[0], 'loop'); c.trucks = []; for (let i = 0; i < 4; i++) { const T = makeLifted(i === 2, [0xb0252a, 0xb0252a, 0xc2331f, 0xb0252a][i]); const x = i === 3 ? lp[0] : sl[0] + 1.5 + i * 36.8, z = i === 3 ? lp[1] : sl[2] + 7.6; T.g.position.set(x, 0, z); T.g.rotation.y = i === 3 ? Math.PI / 2 : Math.PI; c.g.add(T.g); c.trucks.push(T); c.obst.push([x, z, 6]); }
    c.acts.push(t => c.trucks.forEach((T, i) => { T.g.position.y = Math.abs(Math.sin(t * 9 + i * 2)) * .025; }));
    c.starCam[324] = t => ({ at: t < 343 ? [sl[0] + 36.8 - 1.0, 3.1, sl[2] + 6.2] : [lp[0] - 1.1, 3.0, lp[1] + .6] }); c.starCam[357] = () => ({ at: [pc[0] + 6, 1.8, pc[1] - 29] });
    const ps = []; for (let i = 0; i < 24; i++) ps.push({ x: pc[0] - 24 + i * 2.1, z: pc[1] - 30.5 - c.r() * c.r() * 7 }); people(c, ps.filter(p => c.clear(p.x, p.z, 8) && Math.abs(p.x - pc[0] - 6) > 2)); c.g.add(b.mesh(MAT.matte));
    // helicopter: chases, hovers in the circle, then collects the driver
    const Hc = makeHeli(); c.g.add(Hc.g); c.heli = Hc; const [, , c3, c4] = c.chs, tL = c3.t + c3.marks.heli.t0, fx = c4.D.x[c4.N - 1], fz = c4.D.z[c4.N - 1], roofY = 1.4;
    const hp = t => { const q = sample(t < c3.end ? c3 : c4, t); const back = lerp(34, 16, smooth(390, 402, t)), k = smooth(tL - 3.2, tL + .8, t), o = smooth(438, 442, t), n = smooth(450.6, 456, t), up = smooth(456.8, 461.5, t);
      let p = [q.x - Math.cos(q.th) * back, 7.5 - k * 0, q.z - Math.sin(q.th) * back + 5]; p = [lerp(p[0], hl[0], k), lerp(7.5, 2.0 + Math.sin(t * 1.4) * .3, k), lerp(p[2], hl[1], k)]; const w = [fx - 26, 9, fz - 20], f = [fx - .1, roofY + 2.02 + Math.sin(t * 2) * .05, fz]; p = p.map((v, i) => lerp(v, w[i], o)); p = p.map((v, i) => lerp(v, f[i], n)); p[0] += up * up * 17; p[1] += up * 9; p[2] -= up * 6; return p; };
    c.acts.push(t => { const on = t > 386; Hc.g.parent !== c.g && c.g.add(Hc.g); Hc.g.visible = on; if (!on) return; const p = hp(t), q = sample(t < c3.end ? c3 : c4, t), k = smooth(tL - 1, tL + 1.5, t) * (1 - smooth(438, 441, t)); const aim = Math.atan2(q.z - p[2], q.x - p[0]), fw = 0; let y = lerp(fw, aim, 0); y = k > .02 ? Math.atan2(Math.sin(aim) * k + Math.sin(fw) * (1 - k), Math.cos(aim) * k + Math.cos(fw) * (1 - k)) : fw; const n = hp(t + .1), vx = (n[0] - p[0]) / .1; Hc.g.position.set(...p); Hc.g.rotation.set(Math.sin(t * .8) * .03, -y, -clamp(vx * .006, -.2, .2), 'YZX'); Hc.g.parent !== c.g && c.g.add(Hc.g); Hc.spin(t); });
    c.starCam[384] = c.starCam[439] = () => ({ from: Hc.g, eye: [.3, 1.72, -.32], inside: Hc });
    // the driver after climbing out
    const man = makeMover(), dr = man.g, side = c4.D.yaw[c4.N - 1]; c.g.add(dr); c.driver = dr; dr.rotation.order = 'YXZ';
    c.acts.push(t => { dr.visible = t > EXIT.from; if (!dr.visible) return; const hang = smooth(456.2, 456.9, t), up = smooth(456.8, 461.5, t), hover = hp(t), fly = smooth(456.5, 457.1, t), r = [fx - .2 * Math.cos(side), 0, fz - .2 * Math.sin(side)]; man.pose(exitPose(t, hang)); // from 456.8 the helicopter carries him off
      dr.position.set(fx, 0, fz); if (fly > 0) { dr.position.x += (hover[0] - .1 - r[0]) * fly; dr.position.y += Math.max(0, hover[1] - 1.98 - roofY) * fly; dr.position.z += (hover[2] - r[2]) * fly; } dr.rotation.set(up * .08 * Math.sin(t * 3), -side, up * .1 * Math.sin(t * 2.3)); });
  }
};
