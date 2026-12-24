// Picture finishing: the scene is drawn in high dynamic range, then contact shadows, motion blur,
// glow, film tone and grain are added on the way to the screen. Also keeps the car's live reflections.
const QUALITY = {
  std: { w: 1920, over: 1, shadow: 2048, span: 55, ao: 0, blur: 0, bloom: 1, rays: 0, live: 0, name: '標準' },
  high: { w: 2560, over: 1.5, shadow: 4096, span: 75, ao: 12, blur: 9, bloom: 1, rays: 1, live: 1, name: '高' },
  ultra: { w: 3840, over: 4, shadow: 8192, span: 85, ao: 20, blur: 15, bloom: 1, rays: 1, live: 1, name: '最高' },
};
const EXPOSE = 1 / 65, MOVERS = 4;
// The bike and rider write 2 in the alpha channel. Motion blur then follows them pixel by pixel, and the ground seen between the wheels blurs like the rest of the road.
function markOwn(root) { root.traverse(o => { if (!o.isMesh) return; for (const m of [o.material].flat()) { if (m.userData.own) continue; m.userData.own = 1; if (m.transparent) { Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); continue; } const f = m.onBeforeCompile, k = m.customProgramCacheKey, plain = k === THREE.Material.prototype.customProgramCacheKey; m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.fragmentShader = s.fragmentShader.replace(/}\s*$/, 'gl_FragColor.a=2.;\n}'); }; m.customProgramCacheKey = () => 'own' + (plain ? f.toString() : k.call(m)); m.needsUpdate = true; } }); }
function makePost(renderer) {
  const gl = renderer.getContext(), HF = THREE.HalfFloatType, quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
  const vs = 'varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}', U = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
  const mk = (u, f, defines = {}) => new THREE.ShaderMaterial({ uniforms: U(u), vertexShader: vs, fragmentShader: 'varying vec2 uv0;\n' + f, defines, depthTest: false, depthWrite: false, toneMapped: false });
  const run = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(qs, qc); };
  const sunD = new V3(0, 1, 0), sunC = new THREE.Color(), sp = new V3(); let hazeK = 1;
  let main = null, aoA, aoB, b1, b2, b3, b4, r1, r2, cfg = QUALITY.high, W = 0, H = 0;
  const flat = (w, h, type = HF) => { const t = new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type, depthBuffer: false }); t.texture.generateMipmaps = false; return t; };
  const aoMat = n => mk({ tD: null, px: new THREE.Vector2(), k: new THREE.Vector4(), nf: new THREE.Vector2() }, `uniform sampler2D tD; uniform vec2 px,nf; uniform vec4 k;
    float Z(vec2 u){float d=texture2D(tD,u).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));} vec3 P(vec2 u){float z=Z(u);return vec3((u*2.-1.+k.zw)*k.xy*z,-z);}
    void main(){vec3 p=P(uv0);float z=-p.z;if(z>90.){gl_FragColor=vec4(1.,min(z,6e4),0.,1.);return;}
      vec3 r=P(uv0+vec2(px.x,0.))-p,l=p-P(uv0-vec2(px.x,0.)),t=P(uv0+vec2(0.,px.y))-p,b=p-P(uv0-vec2(0.,px.y));
      vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
      float a=6.2831*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),o=0.,w=0.;
      for(int i=0;i<N;i++){float f=(float(i)+.5)/float(N),R=.95*f*f+.03;float s=min(R/(z*k.y*2.),.22*f+.01);a+=2.399963;vec2 u=uv0+vec2(cos(a)*k.y/k.x,sin(a))*s;vec3 v=P(u)-p;float d=dot(v,v);o+=max(0.,dot(v,n)-.012-z*.0009)/(d+.02)*sqrt(R)*step(d,2.2);w+=1.;}
      gl_FragColor=vec4(mix(clamp(1.-o*1.75/w,0.,1.),1.,smoothstep(45.,90.,z)),z,0.,1.);}`, { N: n });
  const aoM = { 12: aoMat(12), 20: aoMat(20) };
  const aoBlur = mk({ t: null, px: new THREE.Vector2() }, `uniform sampler2D t;uniform vec2 px;void main(){vec2 c=texture2D(t,uv0).rg;float s=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 q=texture2D(t,uv0+(vec2(x,y)+.5)*px).rg;float k=1./(.02+abs(q.g-c.g)/c.g*8.);s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`);
  const bright = mk({ t: null, px: new THREE.Vector2() }, `uniform sampler2D t;uniform vec2 px;void main(){vec3 s=vec3(0.);float w=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec3 c=min(texture2D(t,uv0+(vec2(x,y)*2.-1.)*px).rgb,vec3(12.));float l=max(c.r,max(c.g,c.b)),k=1./(1.+l);s+=c*max(0.,l-1.25)/max(l,.001)*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`);
  const gauss = mk({ t: null, d: new THREE.Vector2() }, `uniform sampler2D t;uniform vec2 d;void main(){vec3 s=texture2D(t,uv0).rgb*.1964;s+=(texture2D(t,uv0+d*1.41).rgb+texture2D(t,uv0-d*1.41).rgb)*.2969;s+=(texture2D(t,uv0+d*3.29).rgb+texture2D(t,uv0-d*3.29).rgb)*.0945;s+=(texture2D(t,uv0+d*5.18).rgb+texture2D(t,uv0-d*5.18).rgb)*.0104;gl_FragColor=vec4(s,1.);}`);
  // light shafts: bright sky near the sun, smeared away from it wherever something stands in front
  const raysM = mk({ t: null, tD: null, s: new THREE.Vector2(), asp: 1, k: 1 }, `uniform sampler2D t,tD; uniform vec2 s; uniform float asp,k; void main(){vec2 d=(s-uv0)*.92/30.,u=uv0+d*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 o=vec3(0.);float w=1.;for(int i=0;i<30;i++){if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){float far=step(.99999,texture2D(tD,u).r);vec2 q=(u-s)*vec2(asp,1.);vec3 c=min(texture2D(t,u).rgb,vec3(5.));o+=c*far*w*exp(-dot(q,q)*7.);}w*=.962;u+=d;}gl_FragColor=vec4(o/30.*k,1.);}`);
  const mats = () => Array.from({ length: MOVERS }, () => new THREE.Matrix4()), vecs = () => Array.from({ length: MOVERS }, () => new V3(1e9, 1e9, 1e9));
  const finMat = (ao, blur) => mk({ t: null, tD: null, tA: null, b1: null, b2: null, inv: new THREE.Matrix4(), prev: new THREE.Matrix4(), cp: new V3(), amt: 0, hold: 0, ex: .86, seed: 0, asp: 1, tR: null, rk: 0, sd: new V3(), sc: new THREE.Color(), hz: 0, mi: mats(), mp: mats(), lo: vecs(), hi: vecs() }, `uniform sampler2D t,tD,tA,b1,b2,tR; uniform vec3 sd,sc; uniform float rk,hz; uniform mat4 inv,prev,mi[${MOVERS}],mp[${MOVERS}]; uniform vec3 lo[${MOVERS}],hi[${MOVERS}],cp; uniform float amt,hold,ex,seed,asp;
    vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return a/b;}
    vec3 aces(vec3 c){c*=ex/.6;c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=fit(c);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
    vec3 get(vec2 u){vec4 c=texture2D(t,u);
    #if AO
      float a=texture2D(tA,u).r;c.rgb*=mix(1.,a,clamp(c.a,0.,1.)*.92);
    #endif
      return max(c.rgb,0.);}
    float rnd(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
    void main(){vec3 c;
    #if BLUR
      float d=texture2D(tD,uv0).r,own=step(1.5,texture2D(t,uv0).a);vec2 v=vec2(0.);if(amt>0.){vec4 w=inv*vec4(vec3(uv0,d)*2.-1.,1.);w/=w.w;vec4 p=w;bool rode=false;if(own>.5)for(int i=0;i<${MOVERS};i++){vec3 q=(mi[i]*w).xyz;if(all(greaterThan(q,lo[i]))&&all(lessThan(q,hi[i]))){p=mp[i]*vec4(q,1.);rode=true;break;}}vec4 o=prev*p;if(o.w>.01)v=(uv0-(o.xy/o.w*.5+.5))*amt;if(own>.5&&(hold>.5||!rode))v=vec2(0.);float L=length(v*vec2(asp,1.));v*=min(1.,.045/max(L,1e-5))*clamp(texture2D(t,uv0).a*1.25-.25,0.,1.);} // smoke and spray hang still in the picture: they must not be dragged along with the road behind them

      if(dot(v,v)>1e-7){float j=rnd(gl_FragCoord.xy+seed)-.5,W=0.;c=vec3(0.);for(int i=0;i<BLUR;i++){vec2 u=clamp(uv0+v*((float(i)+.5+j)/float(BLUR)-.5),.001,.999);float e=texture2D(tD,u).r,k=(1.-e)>(1.-d)*1.6+1e-6?.0:1.;k*=own>.5?1.:step(texture2D(t,u).a,1.2);c+=get(u)*k;W+=k;}c=W>0.?c/W:get(uv0);}else c=get(uv0);
    #else
      c=get(uv0);
    #endif
      float dz=texture2D(tD,uv0).r; vec4 fw=inv*vec4(vec3(uv0,dz)*2.-1.,1.); vec3 rv=fw.xyz/fw.w-cp; float rl=length(rv), mu=max(dot(rv/rl,sd),0.); if(dz<.99999){float f=(1.-exp(-rl*.0016))*hz; c=c*mix(vec3(1.),vec3(.88,.95,1.),f)+sc*(pow(mu,5.)*.3+pow(mu,40.)*.35)*f;}
      if(rk>0.) c+=texture2D(tR,uv0).rgb*rk;
      c+=texture2D(b1,uv0).rgb*.16+texture2D(b2,uv0).rgb*.2;vec2 q=(uv0-.5)*vec2(min(asp,1.5),1.);c*=1.-dot(q,q)*.24;c=aces(c);
      float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,.99);c=mix(c,c*c*(3.-2.*c),.36);float sh=(1.-y)*(1.-y);c=max(c+vec3(-.010,-.001,.014)*sh*smoothstep(0.,.12,y),0.)*mix(vec3(1.),vec3(1.025,1.,.955),y);
      c=mix(c*12.92,1.055*pow(max(c,0.),vec3(.41666))-.055,step(.0031308,c));c+=(rnd(gl_FragCoord.xy*1.7+seed*3.1)-.5)*.018;gl_FragColor=vec4(c,1.);}`, { AO: ao ? 1 : 0, BLUR: blur });
  const fin = Object.fromEntries(Object.entries(QUALITY).map(([k, q]) => [k, finMat(q.ao, q.blur)]));
  let key = 'high', last = { t: -1, id: '' }; const pVP = new THREE.Matrix4(), VP = new THREE.Matrix4(), pPos = new V3(), pDir = new V3(), dir = new V3(), pM = new Map();
  const free = () => { [main, aoA, aoB, b1, b2, b3, b4, r1, r2].forEach(x => { if (x) { if (x.depthTexture) x.depthTexture.dispose(); x.dispose(); } }); main = null; };
  return {
    get size() { return [W, H]; },
    setup(k, w, h) {
      key = k; cfg = QUALITY[k]; w = Math.round(w); h = Math.round(h); if (main && W === w && H === h && main.userKey === k) return; free(); W = w; H = h;
      main = new THREE.WebGLRenderTarget(w, h, { type: HF, samples: 4 }); main.userKey = k; main.texture.generateMipmaps = false; main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
      aoA = flat(w / 2, h / 2); aoB = flat(w / 2, h / 2); b1 = flat(w / 4, h / 4); b2 = flat(w / 4, h / 4); b3 = flat(w / 16, h / 16); b4 = flat(w / 16, h / 16); r1 = flat(w / 4, h / 4); r2 = flat(w / 4, h / 4); last.t = -1;
    },
    air(dir, col, k) { sunD.copy(dir); sunC.copy(col); hazeK = k; },
    // hold: the camera is bolted to the car, so camera shake must not smear the car itself
    // id names the shot: blur is only computed between two frames of the same shot
    render(scene, cam, t, id, movers, hold) {
      renderer.setRenderTarget(main); renderer.render(scene, cam);
      const V = (o, a, b) => o.value.set(a, b), f = fin[key], u = f.uniforms, tan = Math.tan(cam.fov * D2R / 2);
      if (cfg.ao) { const m = aoM[cfg.ao], a = m.uniforms; a.tD.value = main.depthTexture; V(a.px, 1 / W, 1 / H); a.k.value.set(tan * cam.aspect, tan, cam.projectionMatrix.elements[8], cam.projectionMatrix.elements[9]); V(a.nf, cam.near, cam.far); run(m, aoA); aoBlur.uniforms.t.value = aoA.texture; V(aoBlur.uniforms.px, 2 / W, 2 / H); run(aoBlur, aoB); }
      bright.uniforms.t.value = main.texture; V(bright.uniforms.px, 1 / W, 1 / H); run(bright, b1); const g = (a, b, x, y) => { gauss.uniforms.t.value = a.texture; V(gauss.uniforms.d, x, y); run(gauss, b); };
      g(b1, b2, 4 / W, 0); g(b2, b1, 0, 4 / H); g(b1, b3, 0, 0); for (let i = 0; i < 2; i++) { g(b3, b4, 16 / W * (1 + i), 0); g(b4, b3, 0, 16 / H * (1 + i)); }
      VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); cam.getWorldDirection(dir); const dt = t - last.t, ok = cfg.blur && dt > 1e-4 && dt < .3 && last.id === id && pPos.distanceTo(cam.position) < 3 + 110 * dt && pDir.dot(dir) > .8;
      u.amt.value = ok ? EXPOSE / dt : 0; u.hold.value = hold ? 1 : 0; u.inv.value.copy(VP).invert(); u.prev.value.copy(pVP); u.t.value = main.texture; u.tD.value = main.depthTexture; u.tA.value = aoB.texture; u.b1.value = b1.texture; u.b2.value = b3.texture; u.ex.value = renderer.toneMappingExposure; u.seed.value = Math.round(t * 60) % 61; u.asp.value = cam.aspect;
      for (let i = 0; i < MOVERS; i++) { const m = movers[i], z = m && pM.get(m.o); if (m && z) { u.mi.value[i].copy(m.o.matrixWorld).invert(); u.mp.value[i].copy(z); u.lo.value[i].set(...m.lo); u.hi.value[i].set(...m.hi); } else { u.lo.value[i].setScalar(1e9); } }
      u.sd.value.copy(sunD); u.sc.value.copy(sunC); u.hz.value = hazeK; u.cp.value.copy(cam.position); let rk = 0;
      if (cfg.rays) { sp.copy(cam.position).addScaledVector(sunD, 1000).project(cam); const ahead = dir.dot(sunD); if (ahead > .15) { const off = Math.max(Math.abs(sp.x), Math.abs(sp.y)); rk = clamp((1.9 - off) / .9) * smooth(.15, .4, ahead); } if (rk > 0) { const m = raysM.uniforms; m.t.value = main.texture; m.tD.value = main.depthTexture; m.s.value.set(sp.x * .5 + .5, sp.y * .5 + .5); m.asp.value = cam.aspect; run(raysM, r1); g(r1, r2, 4 / W, 0); g(r2, r1, 0, 4 / H); u.tR.value = r1.texture; } } u.rk.value = rk * .5 * hazeK;
      run(f, null); pVP.copy(VP); pPos.copy(cam.position); pDir.copy(dir); pM.clear(); for (const m of movers) pM.set(m.o, m.o.matrixWorld.clone()); last = { t, id };
    },
  };
}
// The surroundings as seen from the car, redrawn one cube side per frame and used as its reflections.
function makeMirror(renderer, scene, car) {
  const rt = new THREE.WebGLCubeRenderTarget(256, { generateMipmaps: false }) /* 8 bit on purpose: it caps glints that would light the whole car */, cc = new THREE.CubeCamera(.3, 6000, rt), pm = new THREE.PMREMGenerator(renderer); let out = null, face = 0, at = null, ready = false; const mats = new Set(); car.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial && !Object.values(MAT).includes(o.material) && !o.material.userData.shared) mats.add(o.material); });
  cc.coordinateSystem = renderer.coordinateSystem; cc.updateCoordinateSystem();
  const side = (i, hide) => { const seen = hide.map(o => o.visible); hide.forEach(o => o.visible = false); const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt, i); renderer.render(scene, cc.children[i]); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = auto; hide.forEach((o, k) => o.visible = seen[k]); };
  const finish = () => { const n = pm.fromCubemap(rt.texture, out); if (!out) out = n; if (!ready) { ready = true; for (const m of mats) { m.envMap = out.texture; m.envMapIntensity = 1; m.needsUpdate = true; } } };
  return { cube: rt.texture, update(pos, cut, live, hide) {
    const all = cut || !ready; if (!all && !live) { if (at && at.distanceTo(pos) < 45) return; }
    if (all || face === 0) { cc.position.set(pos.x, pos.y + .9, pos.z); cc.updateMatrixWorld(true); at = pos.clone(); }
    if (all || !live) { for (let i = 0; i < 6; i++) side(i, hide); face = 0; finish(); } else { side(face, hide); face = (face + 1) % 6; if (!face) finish(); }
  } };
}
