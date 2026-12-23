// The race car seen from inside, built from photographs (images-car.js). The live world is drawn through the windows; steering wheel,
// arms, gear lever, driver, display and needles are separate layers that move. Sunlight is worked out per pixel from the shape of the cabin.
const PHOTO_VIEWS = {
  cockpit: { eye: [-.36, 1.2, -.33], at: [4, .96, .1], fov: 74, cx: .5, order: ['carIn'] },
  cabin: { eye: [-.22, 1.3, .3], at: [.34, .84, -.4], fov: 72, cx: .41, order: ['shIn'] },
  heliSide: { eye: [.42, 1.74, -.42], at: [.32, 1.42, .5], fov: 70, cx: .47, craft: 1 },
  heliFwd: { eye: [.3, 1.72, -.32], at: [4, 1.2, -.1], fov: 78, cx: .52, craft: 1 },
};
function makePhoto(renderer, cube) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(74, 1, .01, 10), one = new THREE.Vector2(1, 1);
  const U = { uT: { value: new THREE.Vector2() }, uEye: { value: new V3() }, uR: { value: new THREE.Matrix3() }, uSun: { value: new V3() }, uSunC: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uCube: { value: cube }, uEx: { value: 1 }, uHeli: { value: 0 }, uSway: { value: new THREE.Vector2() } };
  const vs = `uniform vec2 uT,uC,uS,uOff,uE,uDir,uSway; uniform float uAng,uDep,uR0,uR1,uSw,uDisc,uK,uDish; uniform mat3 uR; varying vec2 vUv; varying vec3 vRay;
    void main(){ vUv=uv; vec2 p=position.xy; float c=cos(uAng),s=sin(uAng);
      if(uDisc>.5){vec2 q=vec2(c*p.x-s*p.y,s*p.x+c*p.y);p=uC+vec2(q.x*uS.x+q.y*uK,q.y*uS.y+q.x*uK-uDish*(1.-q.y*q.y))+uOff;}
      else{float w=uR1>uR0?smoothstep(uR0,uR1,dot(p-uE,uDir)):1.;vec2 q=(p-uC)/uS;q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);p=mix(p,uC+q*uS+uOff,w);p+=uSway*uSw*smoothstep(0.,900.,1152.-p.y);}
      vec3 v=vec3((p.x/1024.-1.)*uT.x,(1.-p.y/576.)*uT.y,-1.);vRay=uR*v;gl_Position=projectionMatrix*viewMatrix*vec4(v*uDep,1.);}`;
  const fs = `uniform sampler2D map; uniform samplerCube uCube; uniform vec3 uEye,uSun,uSunC,uAmb; uniform float uFade,uKind,uReach,uEx,uHeli; varying vec2 vUv; varying vec3 vRay;
    float box(float a,float b,float x,float s){return smoothstep(a-s,a+s,x)*(1.-smoothstep(b-s,b+s,x));}
    // does sunlight reach this point of the cabin through the windscreen, a side window or the rear window?
    float sunlit(vec3 P){ if(uSun.y<.02)return 0.;float L=0.;vec3 S=uSun;
      if(uHeli>.5){vec3 Q=P+S*(max(1.98-P.y,0.)/S.y);return .85*(1.-box(-1.2,.32,Q.x,.05)*box(-.62,.62,Q.z,.05))*(1.-box(-.02,.02,Q.z,.02)*.8);}
      vec3 n=vec3(.4,.64,0.);float d=dot(S,n);if(d>0.){float t=dot(vec3(.84,.96,0.)-P,n)/d;vec3 Q=P+S*t;if(t>0.)L=max(L,box(.2,.84,Q.x,.03)*box(-.6,.6,Q.z,.04));}
      if(abs(S.z)>.01){float t=(sign(S.z)*.74-P.z)/S.z;vec3 Q=P+S*t;if(t>0.)L=max(L,box(.96,1.34,Q.y,.025)*(box(-1.,-.27,Q.x,.03)+box(-.17,.7-(Q.y-.96),Q.x,.03)));}
      if(S.x<-.01){float t=(-1.9-P.x)/S.x;vec3 Q=P+S*t;if(t>0.)L=max(L,box(1.02,1.33,Q.y,.03)*box(-.58,.58,Q.z,.04));}
      return L;}
    vec3 soft(vec3 c){return mix(c,.6+.4*(1.-exp(-(c-.6)/.4)),step(.6,c));}
    vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));}
    void main(){ vec3 r=normalize(vRay);
      if(uKind>3.5){vec2 q=vUv*2.-1.;vec3 c=textureCube(uCube,normalize(vec3(-1.,q.y*.08-.03,q.x*.42))).rgb*uEx*.8;c*=.35+.65*smoothstep(1.,.8,abs(q.x))*smoothstep(1.1,.6,abs(q.y));gl_FragColor=vec4(enc(soft(c)),1.);return;}
      if(uKind>2.5){float a=texture2D(map,vUv,4.).a;gl_FragColor=vec4(0.,0.,0.,a*.42*uFade);return;}
      vec4 t=texture2D(map,vUv);
      if(uKind>1.5){gl_FragColor=vec4(enc(t.rgb*.95),t.a);return;}
      vec3 P; if(uKind>.5&&uHeli>.5){float a=((r.x>0.?1.15:-1.)-uEye.x)/r.x;a=min(a,((r.y>0.?1.98:.6)-uEye.y)/r.y);a=min(a,((r.z>0.?.75:-.75)-uEye.z)/r.z);P=uEye+r*(a-.01);}else if(uKind>.5){float a=1e3;a=min(a,((r.x>0.?.75:-1.6)-uEye.x)/r.x);a=min(a,((r.y>0.?1.4:.35)-uEye.y)/r.y);a=min(a,((r.z>0.?.72:-.72)-uEye.z)/r.z);if(r.y<0.){float b=(.98-uEye.y)/r.y;if(uEye.x+r.x*b>.42)a=min(a,b);}P=uEye+r*(a-.01);}
      else P=uEye+vRay*uReach;
      float L=sunlit(P); vec3 c=t.rgb*(uAmb+uSunC*L*1.5); c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.9); float al=t.a;
      if(uKind>.5){float g=.012+pow(max(dot(r,uSun),0.),7.)*.24;vec3 h=soft(uSunC*.8);c=mix(h,c,al/(al+(1.-al)*g+1e-4));al=al+(1.-al)*g;}
      gl_FragColor=vec4(enc(soft(c)),al*uFade);}`;
  const mat = (map, o = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, map: { value: map }, uC: { value: new THREE.Vector2() }, uS: { value: one.clone() }, uOff: { value: new THREE.Vector2() }, uE: { value: new THREE.Vector2(...(o.e || [0, 0])) }, uDir: { value: new THREE.Vector2(...(o.dir || [1, 0])).normalize() }, uAng: { value: 0 }, uDep: { value: o.dep || 1 }, uReach: { value: o.reach || .6 }, uR0: { value: o.r ? o.r[0] : 0 }, uR1: { value: o.r ? o.r[1] : 0 }, uSw: { value: o.sway || 0 }, uDisc: { value: o.disc ? 1 : 0 }, uK: { value: o.k || 0 }, uDish: { value: o.dish ?? 10 }, uFade: { value: 1 }, uKind: { value: o.kind || 0 } } });
  const grid = (b, nx = 24, ny = 16) => { const P = [], V = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { P.push(lerp(b[0], b[2], i / nx), lerp(b[1], b[3], j / ny), 0); V.push(i / nx, 1 - j / ny); if (i < nx && j < ny) { const a = j * (nx + 1) + i; I.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setIndex(I); return g; };
  const quad = c => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c.flatMap(p => [...p, 0]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  const tex = k => { const t = new THREE.Texture(IMG[k]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const groups = {}; for (const k in PHOTO_VIEWS) scene.add(groups[k] = new THREE.Group()); let order = 0;
  const add = (g, geo, m) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = order++; groups[g].add(o); o.u = m.uniforms; return o; };
  const layer = (g, k, o = {}) => { const t = tex(k), geo = o.disc ? grid([-1, -1, 1, 1], 24, 24) : grid(PHOTO_BOX[k]), sh = o.shade && add(g, geo, mat(t, { ...o, kind: 3 })), m = add(g, geo, mat(t, o)); if (sh) sh.u.uOff.value = new THREE.Vector2(); m.sh = sh; return m; };
  // --- driver's eyes
  const mirror = add('cockpit', quad([[1158, 444], [1522, 444], [1520, 519], [1160, 519]]), mat(null, { kind: 4 })); layer('cockpit', 'carIn', { kind: 1 });
  const dc = document.createElement('canvas'); dc.width = 1024; dc.height = 448; const dg = dc.getContext('2d'); dg.scale(4, 4); const dt = new THREE.CanvasTexture(dc); dt.colorSpace = THREE.SRGBColorSpace; add('cockpit', quad([[772, 573], [1049, 571], [1051, 695], [774, 699]]), mat(dt, { kind: 2 }));
  const red = canvasTex(8, 8, g => { g.fillStyle = '#ff4a26'; g.fillRect(0, 0, 8, 8); }), needles = [[1103, 660], [1170, 660], [1239, 661]].map(([x, y]) => { const n = add('cockpit', quad([[x - 1.6, y + 6], [x - .8, y - 21], [x + .8, y - 21], [x + 1.6, y + 6]]), mat(red, { kind: 2 })); n.u.uC.value.set(x, y); return n; });
  const lever = layer('cockpit', 'lever', { dep: .85, reach: .8, e: [1290, 1200], dir: [0, -1], r: [0, 360] });
  const wheel = layer('cockpit', 'wheelF', { disc: 1, dep: .72, reach: .68, shade: 1 }); wheel.u.uC.value.set(901, 926); wheel.u.uS.value.set(200, 224); wheel.sh.u.uC.value.set(901, 926); wheel.sh.u.uS.value.set(200, 224);
  const armL = layer('cockpit', 'armL', { dep: .62, reach: .58, e: [430, 1152], dir: [.73, -.685], r: [20, 260], shade: 1 }), armR = layer('cockpit', 'armR', { dep: .62, reach: .58, e: [1290, 1152], dir: [-.55, -.83], r: [20, 260], shade: 1 }), armS = layer('cockpit', 'armS', { dep: .62, reach: .6, e: [1900, 1250], dir: [-.8, -.6], r: [60, 560], shade: 1 });
  for (const a of [armL, armR]) for (const u of [a.u, a.sh.u]) { u.uC.value.set(901, 926); u.uS.value.set(200, 224); }
  // --- over the driver's shoulder
  add('cabin', quad([[1240, 330], [1652, 285], [1650, 392], [1240, 402]]), mat(null, { kind: 4 })); const seat = layer('cabin', 'shOut', { kind: 1 }), crew = layer('cabin', 'shIn', { kind: 1 });
  add('cabin', quad([[1068, 457], [1287, 467], [1281, 598], [1063, 563]]), mat(dt, { kind: 2 }));
  const needles2 = [[1339, 571], [1418, 580], [1505, 590]].map(([x, y]) => { const n = add('cabin', quad([[x - 2.2, y + 7], [x - 1, y - 25], [x + 1, y - 25], [x + 2.2, y + 7]]), mat(red, { kind: 2 })); n.u.uC.value.set(x, y); return n; });
  const lever2 = layer('cabin', 'shLev', { dep: .85, reach: .8, e: [1288, 905], dir: [0, -1], r: [0, 100] }), W2 = [1031.7, 716, 120.07, 154.23], wheel2 = layer('cabin', 'shWh', { disc: 1, dep: .8, reach: .85, shade: 1, k: -3.18 * 1.04, dish: 0 });
  for (const u of [wheel2.u, wheel2.sh.u]) { u.uC.value.set(W2[0], W2[1]); u.uS.value.set(W2[2] * 1.04, W2[3] * 1.04); }
  const arm2L = layer('cabin', 'shL', { dep: .75, reach: .8, e: [665, 780], dir: [.9, -.4], r: [0, 230], shade: 1 }), arm2R = layer('cabin', 'shR', { dep: .7, reach: .7, e: [900, 1060], dir: [.55, -.83], r: [0, 270], shade: 1 }), arm2S = layer('cabin', 'shS', { dep: .7, reach: .7, e: [900, 1060], dir: [.75, -.66], r: [0, 330], shade: 1 });
  for (const a of [arm2L, arm2R]) for (const u of [a.u, a.sh.u]) { u.uC.value.set(W2[0], W2[1]); u.uS.value.set(W2[2], W2[3]); }
  const head = layer('cabin', 'shHead', { dep: .65, reach: .55 }); head.u.uC.value.set(400, 740);
  // --- helicopter: beside the pilot, and out through the front
  const pane = (c, n = 8) => { // a flat screen seen at an angle: corners top left, top right, bottom right, bottom left
    const [a, b, d, e] = c, sx = a[0] - b[0] + d[0] - e[0], sy = a[1] - b[1] + d[1] - e[1], x1 = b[0] - d[0], x2 = e[0] - d[0], y1 = b[1] - d[1], y2 = e[1] - d[1], D = x1 * y2 - x2 * y1, g = (sx * y2 - x2 * sy) / D, h = (x1 * sy - sx * y1) / D, geo = grid([0, 0, 1, 1], n, n), P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = P.getY(i), w = g * u + h * v + 1; P.setXY(i, ((b[0] - a[0] + g * b[0]) * u + (e[0] - a[0] + h * e[0]) * v + a[0]) / w, ((b[1] - a[1] + g * b[1]) * u + (e[1] - a[1] + h * e[1]) * v + a[1]) / w); } return geo; };
  const SZ = { pfd: [640, 400], map: [640, 400], radar: [320, 320], eng: [320, 200] }, live = k => mat(screenTex(k, ...SZ[k]), { kind: 2 }), screen = (g, k, c) => add(g, pane(c), live(k));
  layer('heliSide', 'hlIn', { kind: 1 }); screen('heliSide', 'pfd', [[142, 862], [370, 700], [420, 814], [234, 1011]]);
  const pBody = layer('heliSide', 'hlBody', { dep: .9, reach: .8 }), pA = layer('heliSide', 'hlHeadA', { dep: .9, reach: .8 }), pB = layer('heliSide', 'hlHeadB', { dep: .9, reach: .8 }); for (const m of [pA, pB]) m.u.uC.value.set(1185, 590);
  layer('heliFwd', 'hfIn', { kind: 1 }); screen('heliFwd', 'pfd', [[818, 848], [1081, 835], [1083, 986], [819, 996]]); screen('heliFwd', 'pfd', [[1427, 825], [1658, 819], [1658, 956], [1427, 964]]); screen('heliFwd', 'radar', [[1283, 959], [1354, 957], [1367, 1012], [1293, 1016]]); screen('heliFwd', 'eng', [[1189, 966], [1262, 962], [1273, 1015], [1198, 1021]]);
  { const P = [[1130, 833], [1378, 826], [1380, 958], [1362, 917], [1148, 924], [1153, 984], [1131, 988]], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(p => [...p, 0]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap(p => [(p[0] - 1130) / 249, 1 - (p[1] - 830 + (p[0] - 1130) * .028) / 160]), 2)); g.setIndex([0, 1, 3, 0, 3, 4, 1, 2, 3, 0, 4, 6, 4, 5, 6]); add('heliFwd', g, live('map')); }
  const hR = layer('heliFwd', 'hfR', { dep: .8, reach: .6, e: [2048, 1152], dir: [-.8, -.6], r: [0, 260] }), hL = layer('heliFwd', 'hfL', { dep: .7, reach: .5, e: [500, 1152], dir: [.7, -.7], r: [0, 220] }), hM = layer('heliFwd', 'hfM', { dep: .7, reach: .5 });
  const basis = {}; for (const k in PHOTO_VIEWS) { const v = PHOTO_VIEWS[k], m = new THREE.Matrix4().lookAt(new V3(...v.eye), new V3(...v.at), new V3(0, 1, 0)); basis[k] = new THREE.Quaternion().setFromRotationMatrix(m); }
  const qb = new THREE.Quaternion(), H = new THREE.Quaternion(), eu = new THREE.Euler(), off = new V3(), v3 = new V3(), M = new THREE.Matrix4(), tint = new THREE.Color(); const Rv = new THREE.Quaternion(), Yq = new THREE.Quaternion(), ax = new V3(0, 1, 0), az = new V3(0, 0, 1), ex = new V3(1, 0, 0); let on = null, last = -1, hid = null, S0 = null;
  const needleSet = (n, q, t) => [clamp(q.rpm / 9500), clamp(q.v / 75), clamp(.35 + q.rpm / 16000 + Math.sin(t * 3) * .02)].forEach((v, i) => n[i].u.uAng.value = -2.2 + v * 4.4);
  const fade = (m, k) => { m.visible = k > .003; m.u.uFade.value = k; if (m.sh) { m.sh.visible = m.visible; m.sh.u.uFade.value = k; } }, move = (m, x, y, a) => { m.u.uOff.value.set(x, y); if (a !== undefined) m.u.uAng.value = a; if (m.sh) { m.sh.u.uOff.value.set(x + 10, y + 20); if (a !== undefined) m.sh.u.uAng.value = a; } };
  return {
    has: v => !!PHOTO_VIEWS[v], groups,
    // places the camera at the photographer's eye; the lens is shifted, not turned, so the picture and the world stay in register
    place(view, main, car, q, t, craft) {
      const inside = view in PHOTO_VIEWS; if (on !== (inside ? view : null)) { const own = !inside ? null : PHOTO_VIEWS[view].craft ? craft.g : car.car; if (own !== hid) { const put = (g, l) => g && g.traverse(o => { if ((o.isMesh || o.isSprite) && !o.userData.rotor) o.layers.set(l); }); put(hid, 0); put(own, 5); hid = own; } on = inside ? view : null; if (!inside) main.clearViewOffset(); }
      if (!inside) return; const v = PHOTO_VIEWS[view], A = main.aspect, ty = Math.tan(v.fov * D2R / 2), tx = ty * 16 / 9; U.uT.value.set(tx, ty);
      const tv = Math.min(ty * .93, tx * .94 / A), sy = view === 'cockpit' ? Math.max(0, ty * .955 - tv) : Math.min(0, tv - ty * (v.craft ? .97 : .8)), roomX = Math.max(0, tx * .94 - tv * A), sx = clamp((v.cx * 2 - 1) * tx - (view === 'cockpit' ? .12 * tx * (A < 1) : 0), -roomX, roomX);
      U.uHeli.value = v.craft ? 1 : 0; if (v.craft) { // the airframe leans and turns a little further than it really does, so that the car stays behind the glass
        const g = craft.g; g.updateMatrixWorld(true); v3.set(q.x, q.y + .7, q.z); g.worldToLocal(v3).sub(off.set(...v.eye)); const a = Math.atan2(v3.z, v3.x) / D2R, e = Math.atan2(v3.y, Math.hypot(v3.x, v3.z)) / D2R; let y, p = 0;
        if (view === 'heliSide') y = clamp(a - 66, -45, 45) * smooth(-40, 30, a); else { y = clamp(a - 24 * Math.tanh(a / 24), -48, 48) * (1 - smooth(110, 165, Math.abs(a))); p = 11 * Math.tanh(Math.max(0, -7 - e) / 11); }
        Rv.setFromAxisAngle(ax, -y * D2R).multiply(view === 'heliSide' ? Yq.setFromAxisAngle(ex, -clamp(e - 13, 0, 22) * smooth(0, 40, a) * D2R) : Yq.setFromAxisAngle(az, -p * D2R)); g.getWorldQuaternion(qb).multiply(Rv); main.position.set(...v.eye).applyMatrix4(g.matrixWorld);
        const T = t * 23, k = .0022; off.set(Math.sin(T) * k, Math.sin(T * 1.31 + 1) * k, 0); eu.set(0, 0, Math.sin(t * 1.1) * .003); H.setFromEuler(eu); for (const c of [main, cam]) { c.fov = Math.atan(tv) / D2R * 2; c.setViewOffset(A * 1000, 1000, sx / (tv * 2) * 1000, sy / (tv * 2) * 1000, A * 1000, 1000); }
        main.quaternion.copy(qb).multiply(basis[view]); main.near = .05; main.updateMatrixWorld(); cam.position.copy(off); cam.quaternion.copy(H); cam.updateMatrixWorld(); U.uEye.value.set(...v.eye); U.uR.value.setFromMatrix4(M.makeRotationFromQuaternion(basis[view])); return;
      }
      const amp = clamp(q.v / 45) * .0035 + q.smoke * .0025 + clamp(q.air) * .002, bump = Math.sin(t * 47) * .6 + Math.sin(t * 71 + 2) * .4, bob = Math.sin(t * 61 + 1) * .6 + Math.sin(t * 38) * .4;
      off.set(bump * amp + clamp(q.br * .25, -.012, .012), bob * amp, clamp(q.bp * .2, -.012, .012)); eu.set(bob * amp * .5, view === 'cockpit' ? -clamp(q.steer * .05, -.022, .022) : 0, bump * amp * .6); H.setFromEuler(eu);
      for (const c of [main, cam]) { c.fov = Math.atan(tv) / D2R * 2; c.setViewOffset(A * 1000, 1000, sx / (tv * 2) * 1000, sy / (tv * 2) * 1000, A * 1000, 1000); }
      car.body.getWorldQuaternion(qb); main.position.copy(off).applyQuaternion(basis[view]).add(v3.set(...v.eye)).applyMatrix4(car.body.matrixWorld); main.quaternion.copy(qb).multiply(basis[view]).multiply(H); main.updateMatrixWorld();
      cam.position.copy(off); cam.quaternion.copy(H); cam.updateMatrixWorld(); U.uEye.value.set(...v.eye); U.uR.value.setFromMatrix4(M.makeRotationFromQuaternion(basis[view]));
    },
    draw(view, q, t, S, sunC, mood, hall, ex, still) {
      if (!on) return; for (const k in groups) groups[k].visible = k === on;
      U.uSun.value.copy(S).applyQuaternion(qb.invert()); qb.invert(); const day = mood === DUSK ? .62 : mood === GOLD ? .84 : 1.02, shade = .72 + .28 * Math.sin(q.x * .11 + Math.sin(q.z * .07) * 2); // trees and buildings passing between car and sun
      tint.set(mood.hor); const mx = Math.max(tint.r, tint.g, tint.b, .01); U.uAmb.value.setRGB(1, 1, 1).lerp(tint.multiplyScalar(1 / mx), .4).multiplyScalar(day * (1 - hall * .5)); U.uSunC.value.copy(sunC).multiplyScalar((mood === DUSK ? .75 : 1) * shade * (1 - hall)); U.uEx.value = ex;
      const s = q.out ? 0 : shiftAt(t).w, st = shiftAt(t).stroke, busy = clamp(q.v / 9) * (1 - clamp(q.air * 4)), turn = q.out ? 0 : q.steer * 3.6 + busy * (Math.sin(t * 4.7) * .06 + Math.sin(t * 8.3 + 1) * .035 + q.smoke * Math.sin(t * 11.3) * .07), // the driver keeps correcting, more so in a slide
        A = 1 - smooth(.42, .58, s), hand = .95 * Math.tanh(turn / .95), out = q.out ? 0 : 1;
      const tick = Math.floor(t * 20); if (tick !== last) { last = tick; drawDash(dg, q); dt.needsUpdate = true; }
      if (on === 'cockpit') {
        move(wheel, 0, 0, turn); move(armL, 0, 0, hand); move(armR, 165 * s, -40 * s, hand * (1 - s)); move(armS, -165 * (1 - s), 45 + 40 * (1 - s) + st * 22); move(lever, 0, 45 + st * 22); lever.u.uR0.value = -1; lever.u.uE.value.y = 1200; fade(armL, out); fade(armR, A * out); fade(armS, (1 - A) * out);
        needleSet(needles, q, t);
      } else if (on === 'heliSide') {
        const n = Math.floor(t / 6.5), u = t - n * 6.5 - 1.2, w = smooth(0, .34, u) * (1 - smooth(1.9, 2.3, u)), b = Math.sin(t * 1.7) * 1.6, nod = Math.sin(t * .9) * .012 + Math.sin(t * 2.3) * .006;
        move(pBody, 0, b * .5); move(pA, -10 * w, b, nod); move(pB, 10 * (1 - w), b, nod); fade(pA, 1 - smooth(.5, 1, w)); fade(pB, smooth(0, .5, w));
      } else if (on === 'heliFwd') {
        const sx = Math.sin(t * .9) * 5 + Math.sin(t * 2.7) * 3, sy = Math.sin(t * 1.3 + 1) * 4 + Math.sin(t * 3.1) * 2; move(hR, sx, sy); move(hM, sx, sy); move(hL, sy * .4, Math.sin(t * .7) * 6);
      } else {
        const h2 = hand * .62; crew.visible = !!out; seat.visible = !out;
        move(wheel2, 0, 0, turn); move(arm2L, 0, 0, h2); move(arm2R, 150 * s, 45 * s, h2 * (1 - s)); move(arm2S, -150 * (1 - s) + st * 14, -45 * (1 - s) - st * 12); move(lever2, st * 14, -st * 12); fade(arm2L, out); fade(arm2R, A * out); fade(arm2S, (1 - A) * out);
        fade(head, out); move(head, clamp(q.bp * 200, -12, 12), clamp(q.br * 120, -5, 5) + Math.sin(t * 61) * busy * .8, clamp(-q.bp * .25, -.02, .02) + Math.sin(t * 9) * busy * .003); needleSet(needles2, q, t);
      }
      const auto = renderer.autoClear, tm = renderer.toneMapping; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(scene, cam); renderer.autoClear = auto;
    },
  };
}
