// Painted sheets: flat views of the clothes, helmet and frame, projected back onto the models. Metres on the sheet.
const SHEET = {
  suit: { w: 3.8733, h: 1.66, y0: -.03, front: .82, back: 2.44, side: 3.49 }, // front, back, right side without arms
  lid: { w: 1.225, h: .525, side: .18, back: .58, top: .95 }, // right side, back, top
  bike: { w: 1.6, h: .9, x0: -.8, y0: .17 } }; // right side of frame, swingarm and fork legs
const kitCut = { value: 0 }; // first person: hides the arms nearer the shoulder than this
const KITGL = {
  suit: (() => { const q = SHEET.suit, v = `(kp.y-(${q.y0}))/${q.h.toFixed(4)}`, u = (c, a) => `vec2((${c.toFixed(4)}${a})/${q.w.toFixed(4)},${v})`; return `vec3 p=kp;if(kitS<.5){if(abs(p.z)<kitCut)discard;p.z=(p.z<0.?-1.:1.)*max(abs(p.z),.16);}vec3 a=texture2D(kit,${u(q.front, '-p.z')}).rgb,b=texture2D(kit,${u(q.back, '+p.z')}).rgb,c=texture2D(kit,${u(q.side, '+p.x')}).rgb;diffuseColor.rgb=mix(mix(b,a,smoothstep(-.15,.15,n.x)),c,smoothstep(.55,.78,abs(n.z))*kitS);`; })(),
  lid: (() => { const q = SHEET.lid, t = (c, a, y) => `texture2D(kit,vec2((${c.toFixed(4)}${a})/${q.w.toFixed(4)},.5+(${y})/${q.h.toFixed(4)})).rgb`; return `vec3 a=${t(q.side, '+kp.x', 'kp.y')},b=${t(q.back, '+kp.z', 'kp.y')},c=${t(q.top, '+kp.x', '-kp.z')};diffuseColor.rgb=mix(mix(a,b,smoothstep(.6,.8,-n.x)),c,smoothstep(.62,.82,n.y)*smoothstep(.0,.03,kp.y));`; })(),
  bike: (() => { const q = SHEET.bike; return `diffuseColor.rgb=texture2D(kit,vec2((kp.x-(${q.x0}))/${q.w.toFixed(4)},(kp.y-(${q.y0}))/${q.h.toFixed(4)})).rgb;`; })() };
// gives a mesh the sheet of its kind; at = where the mesh sits in the sheet's axes
function wear(mesh, kind, tex, side = 1, at = null) {
  const g = mesh.geometry, P = g.attributes.position.clone(), N = g.attributes.normal.clone(); if (at) { P.applyMatrix4(at); N.applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(at)); } g.setAttribute('kpos', P); g.setAttribute('knor', N); mesh.userData.kit = kind; if (!tex) return mesh;
  const m = mesh.material.clone(), o = mesh.material.onBeforeCompile, k = mesh.material.customProgramCacheKey; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; m.onBeforeCompile = (s, r) => { if (o) o.call(m, s, r); s.uniforms.kit = { value: tex }; s.uniforms.kitS = { value: side }; s.uniforms.kitCut = kitCut; s.vertexShader = 'attribute vec3 kpos,knor; varying vec3 kp,kn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nkp=kpos;kn=knor;'); s.fragmentShader = 'uniform sampler2D kit; uniform float kitS,kitCut; varying vec3 kp,kn;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n{vec3 n=normalize(kn);${KITGL[kind]}}`); }; m.customProgramCacheKey = () => 'kit' + kind + (k ? k.call(mesh.material) : ''); mesh.material = m; return mesh;
}
// The sheets drawn here are used until a painted picture (IMAGES.suit0, lid0 ...) replaces them. The race number is always added on top.
const hexs = c => '#' + c.toString(16).padStart(6, '0');
function sheetTex(kind, i, plain) { // plain leaves the number off, for the templates
  const D = RIDERS[i], q = SHEET[kind], pic = TEX[kind + i], K = pic && pic.image.width || (kind === 'suit' ? 2100 : 1400);
  return canvasTex(K, Math.round(K * q.h / q.w), (g, W, H) => {
    const J1 = hexs(D.jer), J2 = hexs(D.jer2), TR = hexs(D.trim), PA = hexs(D.pant), view = (cx, lo, hi, f) => { g.save(); g.setTransform(W / q.w, 0, 0, -H / q.h, cx * W / q.w, kind === 'suit' ? H * (1 + q.y0 / q.h) : H / 2); g.beginPath(); g.rect(lo, -2, hi - lo, 4); g.clip(); f(); g.restore(); };
    const box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, line = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(([x, y], n) => n ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }, oval = (c, x, y, a, b) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fill(); };
    if (pic) g.drawImage(pic.image, 0, 0, W, H);
    else if (kind === 'suit') {
      const low = () => { box(PA, -1, -.1, 2, 1.15); box('#0c0d0f', -1, 1.036, 2, .014); box('#101216', -1, -.1, 2, .25); box('#24272c', -1, -.1, 2, .195); box(J2, -1, .078, 2, .014); box('#c9622b', -1, -.1, 2, .132); };
      for (const back of [0, 1]) view(back ? q.back : q.front, -.81, .81, () => {
        box(J2, -1, 1.05, 2, 1); g.fillStyle = J1; g.beginPath(); g.moveTo(-.3, 1.385); g.lineTo(0, 1.25); g.lineTo(.3, 1.385); g.lineTo(.3, 2); g.lineTo(-.3, 2); g.fill(); line(TR, .042, [-.3, 1.385], [0, 1.25], [.3, 1.385]); low(); if (!back) for (const s of [-1, 1]) oval('#0d0e10', s * .125, .53, .064, .1);
        for (const s of [-1, 1]) { g.save(); g.beginPath(); g.rect(s < 0 ? -1 : .2, .85, .8, 1); g.clip(); const p = t => t < 0 ? [s * (.43 + t * .245), 1.27 - t * .17] : [s * (.43 + t * .235), 1.27 - t * .17]; box(J1, -1, .85, 2, 1); line(J2, .4, p(-.02), p(1)); line(TR, .4, p(-.17), p(-.02)); line('#0f1012', .5, p(.89), p(1.9)); g.restore(); } });
      view(q.side, -.23, .4, () => { box(J2, -1, 1.05, 2, 1); box(J1, -1, 1.33, 2, 1); box(TR, -1, 1.31, 2, .042); low(); box(TR, -.032, .58, .064, .3); oval('#0d0e10', .055, .53, .04, .1); });
    } else {
      view(q.side, -.18, .27, () => { box(J2, -1, -1, 2, 2); g.fillStyle = J1; g.beginPath(); g.moveTo(-1, -.13); g.lineTo(1, .13); g.lineTo(1, -1); g.lineTo(-1, -1); g.fill(); line(TR, .012, [-1, -.135], [1, .125]); line(TR, .016, [-.2, .085], [-.02, .1], [.11, .07]); box('#121417', -.2, .008, .28, .028); box(TR, .07, .108, .3, .1); });
      view(q.back, -.13, .145, () => { box(J2, -1, -1, 2, 2); box(J1, -1, -1, 2, .98); box(TR, -1, -.026, 2, .012); for (const s of [-1, 1]) line(TR, .016, [s * .05, .2], [s * .09, -.012]); box(TR, -.017, -.3, .034, .6); box('#121417', -.2, .008, .4, .028); });
      view(q.top, -.225, .3, () => { box(J2, -1, -1, 2, 2); for (const s of [-1, 1]) line(TR, .016, [-.2, s * .055], [.1, s * .075]); box(TR, -1, -.017, 2, .034); box(TR, .075, -.2, .4, .4); box(J2, .075, -.018, .4, .036); });
    }
    if (kind === 'suit' && !plain) { g.setTransform(1, 0, 0, 1, 0, 0); const k = W / q.w; g.font = `italic 900 ${.2 * k}px "Barlow Condensed","Arial Narrow",sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = .014 * k; g.strokeStyle = '#111'; g.fillStyle = '#fff'; const x = (q.back - .006) * k, y = H - (1.315 - q.y0) * k; g.strokeText(D.no, x, y); g.fillText(D.no, x, y); }
  }, { repeat: false });
}
