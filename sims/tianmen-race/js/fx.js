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
// ---- live smoke and tyre marks: rings of puffs and strips that are overwritten from the oldest on ----
function liveFx(scene, NP = 1100, NS = 2600) {
  const blank = Array.from({ length: NP }, () => ({ a: [0, 0, 0, -99], b: [0, 0, 0, 1], c: [.01, 0, 0, 0] })), puffs = puffMesh(blank), ga = puffs.geometry.attributes; for (const k of 'abc') ga[k].setUsage(THREE.DynamicDrawUsage); scene.add(puffs);
  const sg = new THREE.BufferGeometry(), sp = new THREE.BufferAttribute(new Float32Array(NS * 18), 3), sk = new THREE.BufferAttribute(new Float32Array(NS * 18), 3); sp.setUsage(THREE.DynamicDrawUsage); sk.setUsage(THREE.DynamicDrawUsage); sg.setAttribute('position', sp); sg.setAttribute('k', sk); const skids = new THREE.Mesh(sg, skidMat); skids.frustumCulled = false; skids.renderOrder = 2; scene.add(skids);
  let pi = 0, si = 0, pd = [], sd = []; const prev = [null, null, null, null], r = Math.random, touch = (at, dirty, size) => { if (!dirty.length) return; at.clearUpdateRanges ? at.clearUpdateRanges() : 0; const a = Math.min(...dirty), b = Math.max(...dirty); if (at.addUpdateRange) at.addUpdateRange(a * size, (b - a + 1) * size); at.needsUpdate = true; };
  const puff = (a, b, c) => { ga.a.array.set(a, pi * 4); ga.b.array.set(b, pi * 4); ga.c.array.set(c, pi * 4); pd.push(pi); pi = (pi + 1) % NP; };
  return { puffs, skids, puff,
    clear() { ga.a.array.fill(-99); ga.a.needsUpdate = true; sp.array.fill(0); sp.needsUpdate = true; prev.fill(null); },
    step(q, t, dt) { const vx = Math.cos(q.th) * q.v, vz = Math.sin(q.th) * q.v, c = Math.cos(q.yaw), s = Math.sin(q.yaw), wheel = (wx, wz) => [q.x + c * wx - s * wz, q.z + s * wx + c * wz];
      if (q.smoke > .06) for (const [wx, w] of [[-WB, .8], [WB, .3]]) for (const wz of [-.85, .85]) if (r() < q.smoke * w * 36 * dt) { const [x, z] = wheel(wx, wz); puff([x, q.gnd + .25, z, t], [vx * .22 + (r() - .5) * 2.6, .7 + r() * 1.3, vz * .22 + (r() - .5) * 2.6, 1.5 + r() * 1.9], [2.2 + r() * 2.8, r(), .3 + q.smoke * .3, 0]); }
      [[-WB, -.8, .14], [-WB, .8, .14], [WB, -.8, .45], [WB, .8, .45]].forEach(([wx, wz, need], i) => { if (q.smoke < need || q.v < 1) { prev[i] = null; return; } const [x, z] = wheel(wx, wz), p = prev[i]; if (p && (p.x - x) ** 2 + (p.z - z) ** 2 < .16) return; const sb = Math.sin(q.beta), nx = -s * .19 - c * .19 * sb, nz = c * .19 - s * .19 * sb, y = q.gnd + .035, al = clamp(q.smoke * .7, .1, .55), cur = { x, z, l: [x - nx, y, z - nz], r: [x + nx, y, z + nz], al };
        if (p && (p.x - x) ** 2 + (p.z - z) ** 2 < 9) { sp.array.set([...p.l, ...p.r, ...cur.r, ...p.l, ...cur.r, ...cur.l], si * 18); sk.array.set([p.al, 0, t, p.al, 1, t, al, 1, t, p.al, 0, t, al, 1, t, al, 0, t], si * 18); sd.push(si); si = (si + 1) % NS; } prev[i] = cur; });
    },
    sparks(x, y, z, vx, vz, k, t) { for (let n = 0; n < 5 + k * 10; n++) puff([x, y + .4 + r() * .3, z, t], [vx * .3 + (r() - .5) * 5, 1 + r() * 2, vz * .3 + (r() - .5) * 5, .7 + r() * .8], [.7 + r() * .8, r(), .35, 2]); },
    flush() { for (const k of 'abc') touch(ga[k], pd, 4); touch(sp, sd, 18); touch(sk, sd, 18); pd = []; sd = []; } };
}
