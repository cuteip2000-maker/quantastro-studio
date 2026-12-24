// Ground: fine tiles beside the course, a coarser hillside round them, and the real mountains across the valley.
const uT = { value: 0 }, SUN = new V3(.62, .60, .42).normalize(), HAZE = new THREE.Color(0xb9d0e2);
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogP;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogP=mvPosition.xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; varying vec3 vFogP; uniform float fogNear,fogFar;\n#endif';
// blue haze that thickens towards the valley floor
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
 { float fd=length(vFogP), wy=cameraPosition.y+dot(viewMatrix[1].xyz,vFogP), my=(wy+cameraPosition.y)*.5; float f=1.-exp(-fd*fogFar*(.45+.9*exp(-max(my-fogNear,-100.)*.0022))); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*mix(vec3(.62,.78,1.),vec3(1.),f),f*.93); }
#endif`;
const ROADMAP = (() => { // distance to the nearest gravel road
  const m = new Map(), C = 16; const segs = []; for (const [t, p] of GEO.roads) for (let i = 1; i < p.length; i++) { const q = [...p[i - 1], ...p[i], t === 'track' ? 1.75 : 2.6]; segs.push(q); const L = Math.hypot(q[2] - q[0], q[3] - q[1]), n = Math.ceil(L / 8); for (let k = 0; k <= n; k++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const K = (Math.floor(lerp(q[0], q[2], k / n) / C) + a) + ',' + (Math.floor(lerp(q[1], q[3], k / n) / C) + b); (m.get(K) || m.set(K, new Set()).get(K)).add(q); } }
  return { segs, dist(x, z) { const S = m.get(Math.floor(x / C) + ',' + Math.floor(z / C)); let d = 99; if (S) for (const q of S) { const ux = q[2] - q[0], uz = q[3] - q[1], t = clamp(((x - q[0]) * ux + (z - q[1]) * uz) / (ux * ux + uz * uz + 1e-6)); d = Math.min(d, Math.hypot(x - q[0] - ux * t, z - q[1] - uz * t) - q[4]); } return d; } };
})();
const woodAt = (x, z) => { let s = 0; for (const [a, b] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) s += COURSE.wood(x + a, z + b); return s / 5; };
function landMaterial(far) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: .55 });
  m.onBeforeCompile = s => {
    for (const k of ['grass', 'herb', 'dirt', 'gravel', 'floor', 'stone']) s.uniforms['t_' + k] = { value: TEX[k] };
    s.vertexShader = 'attribute vec3 aC; attribute vec2 aM; varying vec3 vC,vW,vNw; varying vec2 vM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=(modelMatrix*vec4(position,1.)).xyz; vC=aC; vM=aM; vNw=normal;');
    s.fragmentShader = `varying vec3 vC,vW,vNw; varying vec2 vM; uniform sampler2D t_grass,t_herb,t_dirt,t_gravel,t_floor,t_stone; float gH=0.,gR=1.; vec2 gD=vec2(0.);\n` + WEATHER + s.fragmentShader.replace('#include <color_fragment>', far ? `{
      vec3 N=normalize(vNw); float h=vW.y, n1=wn3(vW*.0021)*.6+wn3(vW*.0083)*.4, n2=wn3(vW*.021)*.55+wn3(vW*.067)*.45, n3=wn3(vW*.17);
      vec3 mead=mix(vec3(.105,.165,.040),vec3(.175,.205,.070),n2), wood=mix(vec3(.016,.034,.016),vec3(.036,.060,.024),n2*.7+n3*.3)*(.75+.5*n3), alp=mix(vec3(.115,.135,.052),vec3(.17,.165,.085),n2);
      float line=1650.+(n1-.5)*420.; float w=smoothstep(.40,.47,n1+(N.y<.93?.16:-.10)+smoothstep(880.,1100.,h)*.16)*(1.-smoothstep(line-60.,line+60.,h+(n2-.5)*160.));
      vec3 c=mix(mix(mead,alp,smoothstep(1300.,1800.,h)),wood,w);
      vec3 q=vW*vec3(.004,.022,.004); float bed=wn3(q)*.6+wn3(q*vec3(4.,3.,4.))*.4; vec3 st=texture2D(t_stone,vW.xz*.0021+vW.y*.0013).rgb; vec3 rock=mix(vec3(.33,.325,.31),vec3(.56,.55,.52),bed)*(.6+st*.9);
      float rk=smoothstep(.86,.70,N.y+(n2-.5)*.22)*smoothstep(1050.,1500.,h+(n1-.5)*300.); rk=max(rk,smoothstep(1950.,2250.,h+(n2-.5)*420.)); c=mix(c,rock,rk);
      float sn=smoothstep(.60,.70,wn3(vW*.0052)*.5+wn3(vW*.019)*.5+(h-2250.)*.00035-max(0.,.62-N.y)*.6)*smoothstep(1950.,2200.,h); c=mix(c,vec3(.86,.89,.93),sn*.9);
      diffuseColor.rgb=c; }` : `{
      vec2 p=vW.xz; float D=length(vViewPosition), nr=1.-smoothstep(18.,75.,D), e=vC.x, s=vC.y, d=vC.z; float big=wn3(vW*.028), mid=wn3(vW*.23), fine=wn3(vW*1.35);
      vec3 g=mix(texture2D(t_grass,p*.31).rgb,texture2D(t_herb,p*.43+.3).rgb,smoothstep(.35,.65,mid)); g=mix(g,texture2D(t_herb,p*.057).rgb,mix(.72,.32,nr)); g*=mix(vec3(.80,.92,.72),vec3(1.32,1.16,.86),big)*mix(.85,1.15,mid);
      vec3 f=texture2D(t_floor,p*.37).rgb*mix(.62,1.05,mid); f=mix(f,texture2D(t_herb,p*.51).rgb*.62,smoothstep(.52,.72,wn3(vW*.42)*.6+fine*.4)*.8);
      vec3 b1=texture2D(t_dirt,p*.33).rgb, b2=texture2D(t_dirt,p*.083+.2).rgb; vec3 di=mix(b1,b2,.38); 
      vec3 gr=texture2D(t_gravel,p*.42).rgb*mix(.85,1.1,mid);
      float wd=smoothstep(.25,.7,vM.x+(mid-.5)*.5); vec3 c=mix(g,f,wd);
      float road=1.-smoothstep(-.35,.35,vM.y+(fine-.5)*.9), rut=smoothstep(.55,.95,abs(vM.y+.95))*0.; c=mix(c,gr,road*(1.-rut)); c=mix(c,g*.8,road*smoothstep(-1.35,-1.75,vM.y)*.45*smoothstep(.4,.6,mid));
      // the ridden line: bare earth in the middle, turf holding on at the edges
      float worn=mix(.95,.15,smoothstep(190.,196.,s)*(1.-smoothstep(300.,310.,s))+smoothstep(394.,404.,s)*(1.-smoothstep(560.,572.,s))); float edge=mix(-1.7,.12,worn)+(mid-.5)*1.5+(fine-.5)*.7; float t=(1.-smoothstep(edge-.25,edge+.45,e))*step(e,6.);
      float line=exp(-pow((d+sin(s*.11)*.5)/.85,2.)); vec3 soil=di*mix(vec3(1.22,1.17,1.10),vec3(.72,.65,.60),max(wd,.0)*.85)*mix(1.12,.80,line)*mix(.86,1.12,mid); soil=mix(soil,gr*vec3(.95,.9,.82),.32*smoothstep(806.,816.,s)*(1.-smoothstep(1436.,1444.,s)));
      c=mix(c,soil,t); float st=smoothstep(.80,.62,normalize(vNw).y)*(1.-t*.6)*smoothstep(-.2,.6,e); c=mix(c,di*.72,st*.8);
      { float fk=t*(1.-smoothstep(.004,.022,length(fwidth(p)))); if(fk>0.){ const float E=.011; float h0=dot(b1,vec3(.4)); gD=vec2(dot(texture2D(t_dirt,(p+vec2(E,0.))*.33).rgb,vec3(.4))-h0,dot(texture2D(t_dirt,(p+vec2(0.,E))*.33).rgb,vec3(.4))-h0)*.055/E*fk; gD*=min(1.,1.1/max(length(gD),1e-4)); } } gH=(1.-t)*(dot(g,vec3(.5))*.9); gR=1.-t*.08; diffuseColor.rgb=c*mix(.78,1.,smoothstep(-.1,1.,e)*.5+.5); }`)
      .replace('#include <normal_fragment_maps>', far ? '#include <normal_fragment_maps>' : `#include <normal_fragment_maps>
 { float hh=gH*.045*(1.-smoothstep(.004,.016,length(fwidth(vW.xz)))); vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px); float dt=dot(px,r1); vec3 q=dFdx(hh)*r1+dFdy(hh)*r2; q*=min(1.,1.2*abs(dt)/max(length(q),1e-9)); normal=normalize(abs(dt)*normal-sign(dt)*q); normal=normalize(normal-mat3(viewMatrix)*vec3(gD.x,0.,gD.y)); }`);
  }; m.customProgramCacheKey = () => 'land' + far; return m;
}
function makeLand(scene) {
  const mat = landMaterial(0), G = GEO.near, tiles = [], m = TN + 3;
  const idx = step => { const I = [], n = TN / step, w = TN + 1, at = (i, j) => j * step * w + i * step; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); I.push(a, c, b, b, c, d); }
    const S = w * w, rim = (f, k0) => { for (let i = 0; i < n; i++) { const a = f(i), b = f(i + 1), A = S + k0 + i * step, B = S + k0 + (i + 1) * step; I.push(a, A, b, b, A, B, a, b, A, b, B, A); } }; rim(i => at(i, 0), 0); rim(i => at(i, n), w); rim(i => at(0, i), 2 * w); rim(i => at(n, i), 3 * w); return new THREE.BufferAttribute(new Uint16Array(I), 1); };
  const I1 = idx(1), I2 = idx(2), I4 = idx(5);
  for (const t of GROUND.tiles.values()) {
    if (!t.h) GROUND.fill(t); const w = TN + 1, V = w * w + 4 * w, P = new Float32Array(V * 3), N = new Float32Array(V * 3), C = new Float32Array(V * 3), M = new Float32Array(V * 2); let v = 0;
    const put = (i, j, drop) => { const q = (j + 1) * m + i + 1, x = t.x + i * TS, z = t.z + j * TS, h = t.h; P.set([x, h[q] - drop, z], v * 3); const nx = h[q - 1] - h[q + 1], nz = h[q - m] - h[q + m], l = Math.hypot(nx, 2 * TS, nz); N.set([nx / l, 2 * TS / l, nz / l], v * 3); C.set([t.a[q * 3], t.a[q * 3 + 1], t.a[q * 3 + 2]], v * 3); M[v * 2] = drop ? M[0] : woodAt(x, z); M[v * 2 + 1] = Math.max(ROADMAP.dist(x, z), t.a[q * 3] < 1.2 ? 1.2 - t.a[q * 3] : -9); v++; };
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) put(i, j, 0); for (let i = 0; i < w; i++) put(i, 0, 1.4); for (let i = 0; i < w; i++) put(i, TN, 1.4); for (let i = 0; i < w; i++) put(0, i, 1.4); for (let i = 0; i < w; i++) put(TN, i, 1.4);
    const at = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(N, 3), aC: new THREE.BufferAttribute(C, 3), aM: new THREE.BufferAttribute(M, 2) }, geos = [I1, I2, I4].map(I => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(I); return g; }); geos[0].computeBoundingSphere(); geos[1].boundingSphere = geos[2].boundingSphere = geos[0].boundingSphere;
    const o = new THREE.Mesh(geos[0], mat); o.receiveShadow = true; o.castShadow = true; o.matrixAutoUpdate = false; scene.add(o); tiles.push({ o, geos, x: t.x + TILE / 2, z: t.z + TILE / 2 });
  }
  // hillside, 5 m squares near the course and 10 m squares further out
  const near = new Set(); for (const t of GROUND.tiles.values()) for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) near.add(Math.floor((t.x + a * 20) / 80) + ',' + Math.floor((t.z + b * 20) / 80));
  for (let Z = G.z0; Z < 960; Z += 80) for (let X = G.x0; X < 880; X += 80) { const st = near.has(Math.floor(X / 80) + ',' + Math.floor(Z / 80)) ? 5 : 10, n = 80 / st, P = [], N = [], C = [], M = [], I = [], hh = (x, z) => COURSE.survey(x, z); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = X + i * st, z = Z + j * st, q = new V3(hh(x - 5, z) - hh(x + 5, z), 10, hh(x, z - 5) - hh(x, z + 5)).normalize(); P.push(x, hh(x, z) - (st > 5 ? 0 : .04), z); N.push(q.x, q.y, q.z); C.push(99, 0, 0); M.push(woodAt(x, z), 9); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (GROUND.has(X + (i + .5) * st, Z + (j + .5) * st)) continue; const a = j * (n + 1) + i; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } if (!I.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(M, 2)); g.setIndex(I); const o = new THREE.Mesh(g, mat); o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o); }
  // gravel roads outside the tiles
  { const P = [], N = [], U = [], I = []; for (const [t, p] of GEO.roads) { const w = t === 'track' ? 1.75 : 2.6; let S = 0; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 5)), nx = -(bz - az) / L * w, nz = (bx - ax) / L * w; for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n, x0 = lerp(ax, bx, a), z0 = lerp(az, bz, a), x1 = lerp(ax, bx, b), z1 = lerp(az, bz, b); if (Math.max(Math.abs(x0 - 40), Math.abs(z0) - 100) > 830 || GROUND.has((x0 + x1) / 2, (z0 + z1) / 2)) continue; const v = P.length / 3; for (const [x, z, s, u] of [[x0, z0, -1, a], [x0, z0, 1, a], [x1, z1, -1, b], [x1, z1, 1, b]]) { P.push(x + nx * s, COURSE.survey(x + nx * s, z + nz * s) + .16, z + nz * s); N.push(0, 1, 0); U.push((s + 1) * w / 5, (S + u * L) / 5); } I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); } S += L; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: TEX.gravel, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); o.receiveShadow = true; scene.add(o); }
  // the valley and the Leoganger Steinberge
  const F = GEO.far, FH = new Int16Array(COURSE.bytes(F.h)), n = F.n, P = [], C = [], M = [], I = [], X = i => -F.r + i * F.c, inside = (x, z) => x > G.x0 && x < 880 && z > G.z0 && z < 960;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = X(i), z = X(j); P.push(x, FH[j * n + i] - (inside(x, z) ? 14 : 0), z); C.push(99, 0, 0); M.push(0, 9); } for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { if (inside(X(i), X(j)) && inside(X(i + 1), X(j + 1))) continue; const a = j * n + i; I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(M, 2)); g.setIndex(I); g.computeVertexNormals(); const o = new THREE.Mesh(g, landMaterial(1)); o.matrixAutoUpdate = false; scene.add(o);
  return { lod(p, k) { for (const t of tiles) { const d = Math.hypot(t.x - p.x, t.z - p.z); t.o.geometry = t.geos[d < 45 * k ? 0 : d < 130 * k ? 1 : 2]; t.o.castShadow = d < 42; } } };
}
