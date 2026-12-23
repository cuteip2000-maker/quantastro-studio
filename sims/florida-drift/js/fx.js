// Smoke, spray and tyre marks. Everything is laid out in advance with its time of birth,
// so the shader can show any moment and the timeline can be dragged freely.
const FXU = { uT: { value: 0 }, uLight: { value: new THREE.Color(1, 1, 1) }, uMap: { value: null }, uSp: { value: null } };
let puffMat, skidMat, foamMat;
function initFx() {
  FXU.uMap.value = TEX.puff; FXU.uSp.value = TEX.splash || TEX.puff;
  puffMat = new THREE.ShaderMaterial({
    uniforms: FXU, transparent: true, depthWrite: false, // alpha is lowered under smoke so contact shadows do not show through it
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    // kinds in c.w: 0 smoke, 1 jet of spray, stretched from where it left the ground to where its tip has flown, 1.2 droplets, 1.4 spray mist, 2 dirt
    vertexShader: `attribute vec4 a; attribute vec4 b; attribute vec4 c; uniform float uT; varying vec2 vU; varying float vA; varying vec3 vC; varying float vS; varying vec2 vK;
    void main(){ float age=uT-a.w; float life=c.x; vU=vec2(0.); vA=0.; vC=vec3(0.); vS=0.; vK=vec2(0.);
      if(age<0.||age>life){gl_Position=vec4(2.,2.,2.,1.);return;}
      bool wet=c.w>.5&&c.w<1.5; float k=age/life; float dr=c.w>1.3&&c.w<1.5?2.2:c.w>.5?.35:1.7; float mv=(1.-exp(-dr*age))/dr;
      vec3 p=a.xyz+b.xyz*mv; if(c.w>1.5)p.y-=1.2*age*age; else if(c.w>1.3)p.y-=.9*age*age; else if(c.w>.5)p.y-=4.6*age*age; else p+=vec3(.5,.35,.3)*age;
      vec4 mvp=modelViewMatrix*vec4(p,1.); float d=-mvp.z; vec2 q=position.xy; vK=vec2(k,c.y);
      if(wet&&c.w<1.1){ vec3 P=a.xyz+b.xyz*.3*age, T=a.xyz+b.xyz*(.07+mv*1.1); P.y=a.y-.25*k; T.y=max(a.y+.12,a.y+b.y*(.07+mv*1.1)-4.6*age*age); vec3 A=(modelViewMatrix*vec4(P,1.)).xyz, B=(modelViewMatrix*vec4(T,1.)).xyz; vec2 s=B.xy-A.xy; float L=length(s); vec2 dir=L>.02?s/L:vec2(0.,1.); float full=length(T-P); L=max(L,full*.55); float w=b.w*(.45+.35*full)*(c.y>.5?1.:-1.); mvp=vec4(mix(A,B,uv.y),1.); mvp.xy=A.xy+dir*uv.y*L+vec2(dir.y,-dir.x)*q.x*w; }
      else if(wet&&c.w<1.3){ vec3 v=b.xyz*exp(-dr*age); v.y-=9.2*age; vec2 s=(modelViewMatrix*vec4(v,0.)).xy; float sp=length(s); vec2 dir=sp>.05?s/sp:vec2(0.,1.); mvp.xy+=dir*q.y*b.w*(1.2+sp*.3)+vec2(dir.y,-dir.x)*q.x*b.w; if(p.y<.02){gl_Position=vec4(2.,2.,2.,1.);return;} }
      else { float size=b.w*(c.w>1.5?(.5+1.6*sqrt(k)):(.35+2.1*sqrt(k))); float rot=c.y*6.28+age*(c.y-.5)*.9; q=mat2(cos(rot),-sin(rot),sin(rot),cos(rot))*q; mvp.xy+=q*size; }
      gl_Position=projectionMatrix*mvp; vU=uv; vS=c.w; vA=c.z*(wet?smoothstep(0.,.03,k)*(1.-smoothstep(.55,1.,k)):smoothstep(0.,.06,k)*pow(1.-k,1.35))*(c.w<1.1&&wet?smoothstep(1.6,5.,d):smoothstep(.6,wet?2.5:4.5,d));
      vC=c.w>1.5?vec3(.62,.5,.36):wet?vec3(.88,.93,.96):mix(vec3(.80,.82,.85),vec3(1.),c.y); if(!wet||c.w>1.3)vC*=.86+.2*q.y; }`,
    fragmentShader: `uniform sampler2D uMap,uSp; uniform vec3 uLight; varying vec2 vU; varying float vA; varying vec3 vC; varying float vS; varying vec2 vK;
    void main(){ float al; vec3 col=vC*uLight; vec2 e=vU*2.-1.;
      if(vS>.5&&vS<1.1){ float n=floor(fract(vK.y*7.31)*8.); vec4 s=texture2D(uSp,(vec2(mod(n,4.),floor(n/4.))+vU*.98+.01)/vec2(4.,2.)); float cut=smoothstep(.25,1.,vK.x)*1.15; al=s.a*vA*smoothstep(cut-.25,cut+.1,s.g+.1); col*=.55+.52*s.r; }
      else if(vS>1.1&&vS<1.3){ float r=e.x*e.x+e.y*e.y; al=(1.-smoothstep(.35,1.,r))*vA; col*=.8+.5*smoothstep(.5,0.,length(e-vec2(-.2,.3))); }
      else { vec4 tx=texture2D(uMap,vU); float t=tx.a; if(vS>1.5)t=smoothstep(.12,.85,t); al=t*vA*(vS>1.5?1.:.85); col*=vS>1.5?1.:mix(1.08,tx.r*1.08,.6); }
      if(al<.004)discard; gl_FragColor=vec4(col,al);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`
  });
  foamMat = new THREE.ShaderMaterial({ uniforms: FXU, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8,
    vertexShader: `attribute vec3 k; attribute float e; uniform float uT; varying vec3 w; varying vec2 v; void main(){float g=max(0.,uT-k.z); vec3 p=position; p.xz+=k.xy*(.22+.55*sqrt(g)); w=p; v=vec2(e,uT-k.z); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform vec3 uLight; varying vec3 w; varying vec2 v; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
    void main(){ if(v.y<0.||v.y>5.)discard; vec2 q=w.xz; q+=.55*(vec2(fb(q*.9+v.y*.12),fb(q*.9+7.))-.5); float fade=exp(-v.y*.7), ed=1.-smoothstep(.2,1.,abs(v.x)+.35*(fb(q*2.3)-.5)), lace=1.-abs(2.*fb(q*3.4+v.y*.07)-1.)*2.2, fine=fb(q*13.); float milk=ed*fade*.34, web=smoothstep(.62-.5*fade*ed,1.05-.35*fade*ed,lace*.95+fine*.3)*ed*min(1.,fade*fade*2.2); float a=clamp(milk+web*.75,0.,.92); if(a<.01)discard; gl_FragColor=vec4(uLight*mix(vec3(.55,.68,.68),vec3(.93,.96,.97),web),a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
  skidMat = new THREE.ShaderMaterial({
    uniforms: FXU, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 k; uniform float uT; varying vec3 vK; void main(){vK=vec3(k.x,k.y,step(k.z,uT)); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vK; void main(){ if(vK.z<.99)discard; float e=smoothstep(0.,.18,vK.y)*smoothstep(1.,.82,vK.y); gl_FragColor=vec4(.055,.05,.05,vK.x*e); }`
  });
}
function wheelAt(D, i, wx, wz) { const c = Math.cos(D.yaw[i]), s = Math.sin(D.yaw[i]); return [D.x[i] + c * wx - s * wz, D.z[i] + s * wx + c * wz]; }
function puffMesh(list) {
  const g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1); g.index = pl.index; g.setAttribute('position', pl.attributes.position); g.setAttribute('uv', pl.attributes.uv);
  const n = list.length, a = new Float32Array(n * 4), b = new Float32Array(n * 4), c = new Float32Array(n * 4);
  list.forEach((p, i) => { a.set(p.a, i * 4); b.set(p.b, i * 4); c.set(p.c, i * 4); });
  g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('b', new THREE.InstancedBufferAttribute(b, 4)); g.setAttribute('c', new THREE.InstancedBufferAttribute(c, 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, puffMat); m.frustumCulled = false; m.renderOrder = 5; return m;
}
// extra(list, r) lets a scene add its own puffs (other cars burning rubber)
function chapterFx(ch, extra) {
  const D = ch.D, r = rng(ch.t * 7 + 3), list = [], sk = { p: [], k: [] }, pc = ch.marks.poolLoop && centre(ch, 'poolLoop'), inPool = (x, z) => !pc || Math.hypot(x - pc[0], z - pc[1]) < 26;
  for (let i = 0; i < ch.N - 1; i++) {
    const t = ch.t + i / HZ, sm = D.smoke[i], wet = D.surf[i] === 1, dirt = D.surf[i] === 2;
    const vx = Math.cos(D.th[i]) * D.v[i], vz = Math.sin(D.th[i]) * D.v[i];
    if (wet && D.v[i] > 4) { // water thrown up and sideways
      for (let n = 0; n < 4; n++) {
        const wz = n & 1 ? .85 : -.85, rear = n < 2, [x, z] = wheelAt(D, i, rear ? -WB : WB, wz); if (!inPool(x, z)) continue;
        const side = Math.sign(wz), yw = D.yaw[i], sx = -Math.sin(yw) * side, sz = Math.cos(yw) * side, lead = (vx * sx + vz * sz) / 20, sp = clamp(D.v[i] / 20), gust = .6 + .4 * Math.sin(t * 11 + n * 2.1) * Math.sin(t * 4.3 + n); // lead > 0: this side ploughs into the water
        const th = (keep, up, out, back, w, life, al, kind, y = .06) => list.push({ a: [x + (r() - .5) * .5, y, z + (r() - .5) * .5, t + r() / 60], b: [vx * keep + sx * out - Math.cos(yw) * back + (r() - .5) * 1.6, up, vz * keep + sz * out - Math.sin(yw) * back + (r() - .5) * 1.6, w], c: [life, r(), al, kind] });
        if (rear && r() < .5) th(.3, sp * gust * (4 + r() * 4.5), 1 + r() * 2.5, 1 + r() * 3, .8 + r() * .5, .75 + r() * .45, .8, 1); // rooster tails
        if (r() < .22 + clamp(lead) * .5) th(.55, sp * (1.6 + r() * 2.6 + clamp(lead) * 1.8), 2 + r() * 3 + clamp(lead) * 4, 0, .9 + r() * .6, .5 + r() * .4, .85, 1); // low wave pushed aside
        if (r() < .3) th(.4, sp * (1.5 + r() * 2.5), 1 + r() * 2, 1, 1.2 + r() * 1.2, 1.1 + r() * 1.1, .13, 1.4, .5);
        for (let m = 0; m < 9; m++) { const s = r(), e = r(); th(.25 + r() * .5, sp * gust * (2 + e * e * 9), (r() * 1.3 - .15) * 6, r() * 3, .008 + s * s * s * .034, .7 + r() * .9, .8, 1.2); }
      }
    } else if (sm > .06) {
      for (const [wx, w] of [[-WB, .8], [WB, .34]]) for (const wz of [-.85, .85]) if (r() < sm * w * .62) {
        const [x, z] = wheelAt(D, i, wx, wz); list.push({ a: [x, D.gnd[i] + .25, z, t], b: [vx * .22 + (r() - .5) * 2.6 - (D.v[i] < 1 ? Math.cos(D.yaw[i]) * 3.5 * r() : 0), .7 + r() * 1.3, vz * .22 + (r() - .5) * 2.6, 1.5 + r() * 1.9], c: [2.6 + r() * 3.6, r(), dirt ? .5 : .34 + sm * .3, dirt ? 2 : 0] });
      }
    }
    if (i > 1 && D.air[i - 1] > .3 && D.air[i] <= .3 && D.v[i] > 5) for (let n = 0; n < 26; n++) list.push({ a: [D.x[i] + (r() - .5) * 3, D.gnd[i] + .1, D.z[i] + (r() - .5) * 2, t + .06], b: [vx * .4 + (r() - .5) * 5, .5 + r(), vz * .4 + (r() - .5) * 5, 1.1 + r()], c: [1.2 + r() * 1.4, r(), .3, 0] });
  }
  for (const [wx, wz, need] of [[-WB, -.8, .16], [-WB, .8, .16], [WB, -.8, .4], [WB, .8, .4]]) {
    let prev = null;
    for (let i = 0; i < ch.N; i += 3) {
      const on = D.smoke[i] > need && !D.surf[i] && D.air[i] < .03; if (!on) { prev = null; continue; }
      const [x, z] = wheelAt(D, i, wx, wz), nx = -Math.sin(D.yaw[i]) * .19 - Math.cos(D.yaw[i]) * .19 * Math.sin(D.beta[i]), nz = Math.cos(D.yaw[i]) * .19 - Math.sin(D.yaw[i]) * .19 * Math.sin(D.beta[i]), y = D.gnd[i] + .035, al = clamp(D.smoke[i] * .75, .1, .62), t = ch.t + i / HZ;
      const cur = [[x - nx, y, z - nz], [x + nx, y, z + nz], al, t];
      if (prev) { sk.p.push(...prev[0], ...prev[1], ...cur[1], ...prev[0], ...cur[1], ...cur[0]); sk.k.push(prev[2], 0, t, prev[2], 1, t, al, 1, t, prev[2], 0, t, al, 1, t, al, 0, t); }
      prev = cur;
    }
  }
  if (extra) extra(list, r);
  const out = { puffs: puffMesh(list), skids: null, foam: null };
  // white wake on the water: spreads behind each wheel and dies away
  const fo = { p: [], k: [], s: [] }; for (const [wx, wz] of [[-WB, -.8], [-WB, .8], [WB, -.8], [WB, .8]]) { let prev = null; for (let i = 0; i < ch.N; i += 4) { const [x, z] = wheelAt(D, i, wx, wz); if (D.surf[i] !== 1 || D.v[i] < 2 || !inPool(x, z)) { prev = null; continue; } const c = Math.cos(D.th[i]), s = Math.sin(D.th[i]), cur = { x, z, n: [-s, c], t: ch.t + i / HZ }; if (prev) for (const [P, e] of [[prev, -1], [cur, 1], [prev, 1], [prev, -1], [cur, -1], [cur, 1]]) { fo.p.push(P.x, .05, P.z); fo.k.push(P.n[0] * e, P.n[1] * e, P.t); fo.s.push(e); } prev = cur; } }
  if (fo.p.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(fo.p, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(fo.k, 3)); g.setAttribute('e', new THREE.Float32BufferAttribute(fo.s, 1)); out.foam = new THREE.Mesh(g, foamMat); out.foam.frustumCulled = false; out.foam.renderOrder = 3; }
  if (sk.p.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sk.p, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(sk.k, 3)); out.skids = new THREE.Mesh(g, skidMat); out.skids.frustumCulled = false; out.skids.renderOrder = 2; }
  return out;
}
