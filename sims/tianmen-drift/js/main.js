// how deep inside a tunnel a point lies, 0 to 1
function tunnelAt(set, p) { let k = 0; for (const T of set.tubes || []) for (const q of T) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 5 && p.y < q.y + 7) k = Math.max(k, q.deep); } return k; }
async function boot() {
await loadImages();
const $ = id => document.getElementById(id), canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .15, 7000);
const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0002; sun.shadow.normalBias = .06; Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 620 }); scene.add(sun, sun.target);
let tier = 'high'; const post = makePost(renderer), hemi = new THREE.HemisphereLight(0xbfdcf0, 0x9a8a6c, 1); scene.add(hemi); scene.fog = new THREE.Fog(0xffffff, 100, 1000);

makeTextures(); initFx(); const groups = simulateAll(), car = makeCar(); scene.add(car.car); const mirror = makeMirror(renderer, scene, car.car); let mirrorCh = null, hallK = 0; const walker = makeWalker(); scene.add(walker.g); const photo = makePhoto(renderer, mirror.cube);
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new V3() }, sc: { value: new THREE.Color() }, cl: { value: .5 }, map: { value: null }, use: { value: 0 } },
  vertexShader: 'varying vec3 d; void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d; uniform vec3 top,hor,sun,sc; uniform float cl,use; uniform sampler2D map; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.07+3.1;a*=.5;}return s;}
  void main(){vec3 v=normalize(d);if(use>.5){float e=asin(clamp(v.y,-1.,1.));vec3 c=texture2D(map,vec2(atan(v.z,v.x)/3.14159265,clamp(e/1.25+.02,.004,.996))).rgb*1.22;c=mix(c,top,smoothstep(.8,1.3,e));c=mix(hor,c,smoothstep(-.01,.13,e));float s=max(dot(v,sun),0.);c+=sc*(pow(s,900.)*5.+pow(s,18.)*.18);gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  return;}float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.8,y),.7));float s=max(dot(v,sun),0.);c+=sc*pow(s,6.)*.16;if(v.y>.01){vec2 p=v.xz/(v.y+.22)*1.1;float k=fb(p),k2=fb(p*2.3+4.),l=fb(p+sun.xz*.2);float m=smoothstep(cl,cl+.4,k)*smoothstep(.02,.3,v.y);c=mix(c,mix(vec3(.50,.59,.64),vec3(.93,.97,.98),clamp((k-l)*2.6+.35+k2*.5,0.,1.)),m*.8);}gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` });
const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 20), skyMat); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
const pm = new THREE.PMREMGenerator(renderer), envs = new Map(), envScene = new THREE.Scene(), envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), skyMat), envGround = new THREE.Mesh(new THREE.CircleGeometry(49, 24), new THREE.MeshBasicMaterial({ color: 0x4d5a48 })); envGround.rotation.x = -Math.PI / 2; envGround.position.y = -1; envScene.add(envSky, envGround);

const sets = {}; let cur = null;
function getSet(name) {
  if (sets[name]) return sets[name];
  const s = makeSet(name, groups[name]); s.fx = groups[name].map(ch => { const f = chapterFx(ch); s.g.add(f.puffs); if (f.skids) s.g.add(f.skids); if (f.foam) s.g.add(f.foam); return { ch, ...f }; });
  s.g.traverse(o => { if (o.isMesh && !o.isInstancedMesh) o.matrixAutoUpdate = o.matrixAutoUpdate; }); s.g.visible = false; scene.add(s.g); return sets[name] = s;
}
function useSet(s) {
  if (cur === s) return; if (cur) cur.g.visible = false; cur = s; s.g.visible = true; const m = s.mood;
  skyMat.uniforms.top.value.set(m.top); skyMat.uniforms.hor.value.set(m.hor); skyMat.uniforms.sun.value.set(...m.sun).normalize(); skyMat.uniforms.sc.value.set(m.sunC); skyMat.uniforms.cl.value = m.cloud; skyMat.uniforms.map.value = TEX[m.img] || null; skyMat.uniforms.use.value = TEX[m.img] ? 1 : 0;
  if (!envs.has(s.name)) envs.set(s.name, pm.fromScene(envScene, .02).texture); scene.environment = envs.get(s.name);
  sun.color.set(m.sunC); sun.intensity = m.sunI; hemi.intensity = m.amb; hemi.color.set(m.top).lerp(new THREE.Color(0xffffff), .75); hemi.groundColor.set(0x56604a); scene.fog.color.set(m.fog); scene.fog.near = m.low; scene.fog.far = m.haze; FXU.uLight.value.set(m.smoke);
}

// ---------- state ----------
let t = T0, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, view = 'film', rate = 1, slow = false, lastView = 'film';
let pv = '', shotId = '', shownView = 'film'; const q = {}, fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; let lastInside = null, shownCh = null, shownStar = '';
function setInside(x) { if (lastInside === x) return; if (lastInside && lastInside.view) lastInside.view(false); else if (lastInside && lastInside.isObject3D) lastInside.traverse(o => { if (o.isMesh) o.material.side = o.userData.sd ?? o.material.side; }); lastInside = x; if (x && x.view) x.view(true); }
const fixAt = new Map(), sd = new V3(), sr = new V3(), su = new V3();
// move the shadow map in whole texels so shadow edges hold still
function snapSun(S, px) { sr.set(0, 1, 0).cross(S).normalize(); su.copy(S).cross(sr); const p = sun.target.position, a = p.dot(sr), b = p.dot(su); p.addScaledVector(sr, Math.round(a / px) * px - a).addScaledVector(su, Math.round(b / px) * px - b); }
function draw() {
  const ch = chapterAt(t), set = getSet(ch.set); useSet(set); sample(ch, t, q); q.out = t < ENTER.in;
  let v = view, o = [], shot = null; if (v === 'film') { let i = 0; while (i < SHOTS.length - 1 && SHOTS[i + 1][0] <= t + 1e-4) i++; v = SHOTS[i][1]; o = SHOTS[i].slice(2); shot = [SHOTS[i][0], Math.min(ch.end, i < SHOTS.length - 1 ? SHOTS[i + 1][0] : T1)]; } // ctx-shot
  car.pose(q, t, v); car.car.updateMatrixWorld(true); FXU.uT.value = t; crowdTime.value = t; walker.update(t, q);
  for (const f of set.fx) { f.puffs.visible = t >= f.ch.t && t < f.ch.end + 6; if (f.skids) f.skids.visible = t >= f.ch.t; }
  for (const a of set.acts) a(t);
  hallK = 0; for (const T of set.dark || []) hallK = Math.max(hallK, smooth(T[0] - 6, T[0] + 14, q.s) * (1 - smooth(T[1] - 12, T[1] + 4, q.s))); if (ch.set !== set.name) hallK = 0; car.lights.set(t < 5.8 ? 0 : Math.max(.04, hallK * .7)); hemi.intensity = set.mood.amb;
  const r = placeCamera(cam, v, o, { t, q, ch, set, car, fixAt, walker, shot }); pv = v; const photoOn = photo.has(pv); setInside(null); if (r.inside && r.inside.isObject3D) r.inside.visible = false;
  { const k = window.__camFix; if (k) { cam.position.set(...k.p); cam.fov = k.fov || 50; cam.up.set(0, 1, 0); cam.near = .15; cam.updateProjectionMatrix(); cam.lookAt(...k.l); } } photo.place(pv, cam, car, q, t, null); cam.updateMatrixWorld(); car.lights.face(cam); const indoor = tunnelAt(set, cam.position); hemi.intensity = set.mood.amb * lerp(1, .42, indoor); ROADM.envMapIntensity = .7 * (1 - .93 * indoor); PADM().envMapIntensity = ROADM.envMapIntensity; car.shade && car.shade(1 - .85 * indoor); sun.intensity = set.mood.sunI * lerp(1, .0, indoor);
  if (Math.abs(t - mapAt) > .12) { mapAt = t; MAP(ch); }
  const S = skyMat.uniforms.sun.value, sp = QUALITY[tier].span; cam.updateMatrixWorld(); cam.getWorldDirection(sd); sun.target.position.set(q.x + sd.x * sp * .35, q.y, q.z + sd.z * sp * .35); snapSun(S, sp * 2 / QUALITY[tier].shadow); sun.position.copy(sun.target.position).addScaledVector(S, 300); sky.position.copy(cam.position);
  mirror.update(car.car.position, ch !== mirrorCh, QUALITY[tier].live && playing, [car.car, ...set.fx.flatMap(f => [f.puffs, f.skids].filter(Boolean))]); mirrorCh = ch;
  const mv = photoOn ? [] : [{ o: car.car, lo: [-2.95, .05, -1.2], hi: [2.75, 1.95, 1.2] }];
  shotId = ch.i + v + o.join(); shownView = v; renderer.toneMappingExposure = (photoOn ? 1.05 : 1) * lerp(1, 1.5, indoor);
  post.air(S, sun.color, set.mood.air); post.render(scene, cam, t, shotId, mv, ['hood', 'wheel', 'bed', 'tail', 'nose', 'face'].includes(v)); photo.draw(pv, q, t, S, sun.color, set.mood, hallK, renderer.toneMappingExposure, !playing); hud(ch, r.label);
}
// ---------- controls ----------
const segs = CHAPTERS.map((c, i) => `<button class="seg" data-i="${i}" style="flex:${c.end - c.t}" aria-label="${fmt(c.t)} ${c.name}" title="${fmt(c.t)} ${c.name}"><i></i></button>`).join(''); $('line').innerHTML = segs; const segEl = [...$('line').children];
$('views').innerHTML = VIEWS.map((v, i) => `<button data-v="${v.id}" title="${v.hint}"><b>${'1234567890-=[]'[i]}</b>${v.name}</button>`).join('');
$('chapters').innerHTML = CHAPTERS.map((c, i) => `<button data-i="${i}"><b>${fmt(c.t)}</b><span>${c.name}<small>${c.note}</small></span></button>`).join('');
function setView(id, quiet) { view = id; for (const b of $('views').children) b.setAttribute('aria-pressed', b.dataset.v === id); const b = $('views').querySelector(`[data-v="${id}"]`), box = $('views'); box.scrollTo({ left: b.offsetLeft - box.clientWidth / 2 + b.offsetWidth / 2, behavior: quiet ? 'auto' : 'smooth' }); $('hint').textContent = VIEWS.find(v => v.id === id).hint; dirty = true; }
function setPlay(p) { if (p && t >= T1 - .05) t = T0; playing = p; $('play').setAttribute('aria-label', p ? '暫停' : '播放'); $('play').classList.toggle('on', p); dirty = true; }
function seek(x) { t = clamp(x, T0, T1); dirty = true; }
function hud(ch, star) {
  if (ch !== shownCh) { shownCh = ch; $('name').textContent = ch.name; $('note').textContent = ch.note; segEl.forEach((e, i) => { e.classList.toggle('now', i === ch.i); if (i !== ch.i) e.firstChild.style.width = i < ch.i ? '100%' : '0'; }); [...$('chapters').children].forEach((e, i) => e.classList.toggle('now', i === ch.i)); }
  segEl[ch.i].firstChild.style.width = (t - ch.t) / (ch.end - ch.t) * 100 + '%';
  $('time').textContent = fmt(t); $('kmh').textContent = Math.round(q.v * 3.6); $('gear').textContent = q.v < .3 && q.rpm < 2000 ? 'N' : q.gear + 1; $('rpm').style.transform = `scaleX(${clamp(q.rpm / 7800)})`;
  const a = Math.abs(q.beta / D2R); $('drift').textContent = q.air > .3 ? `離地 ${q.air.toFixed(1)} 公尺` : a > 8 && q.v > 2 ? `甩尾 ${Math.round(a > 180 ? 360 - a : a)}°` : slow ? '慢動作' : ''; if (star !== shownStar) { shownStar = star; $('star').textContent = star ? `目前是：${star}` : ''; }
}
let dirty = true, uiOn = true;
$('views').onclick = e => { const b = e.target.closest('button'); if (b) setView(b.dataset.v); };
$('chapters').onclick = e => { const b = e.target.closest('button'); if (b) { seek(CHAPTERS[b.dataset.i].t + .02); $('list').open = false; setPlay(true); } };
let drag = false; const lineSeek = e => { for (let i = 0; i < segEl.length; i++) { const r = segEl[i].getBoundingClientRect(); if (e.clientX < r.right + 1 || i === segEl.length - 1) { const c = CHAPTERS[i]; return seek(c.t + clamp((e.clientX - r.left) / r.width) * (c.end - c.t)); } } };
$('line').onpointerdown = e => { drag = true; $('line').setPointerCapture(e.pointerId); lineSeek(e); }; $('line').onpointermove = e => drag && lineSeek(e); $('line').onpointerup = $('line').onpointercancel = () => drag = false;
$('line').onclick = e => { const b = e.target.closest('button'); if (b && e.detail === 0) seek(CHAPTERS[b.dataset.i].t + .02); };
$('play').onclick = () => setPlay(!playing); const jump = d => { const i = chapterAt(t).i; seek(d < 0 && t - CHAPTERS[i].t > 2 ? CHAPTERS[i].t + .02 : CHAPTERS[clamp(i + d, 0, CHAPTERS.length - 1)].t + .02); }; $('prev').onclick = () => jump(-1); $('next').onclick = () => jump(1);
$('rate').onchange = e => { rate = +e.target.value; e.target.blur(); };
function toggleUi() { uiOn = !uiOn; document.body.classList.toggle('bare', !uiOn); $('show').hidden = uiOn; size(); } $('hide').onclick = toggleUi; $('show').onclick = toggleUi;
$('full').onclick = () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { $('hint').textContent = '這裡無法使用全螢幕'; }); };
addEventListener('keydown', e => { if (e.target.closest('select') || e.ctrlKey || e.metaKey || e.altKey) return; const k = '1234567890-=[]'.indexOf(e.key); if (e.key.length === 1 && k >= 0) setView(VIEWS[k].id); else if (e.key === ' ') { e.preventDefault(); if (e.target.closest('button,summary')) e.target.blur(); setPlay(!playing); } else if (e.key === 'ArrowLeft') seek(t - 3); else if (e.key === 'ArrowRight') seek(t + 3); else if (e.key === 'h' || e.key === 'H') toggleUi(); else if (e.key === 'm' || e.key === 'M') $('snd').click(); });
const ptr = new Map(); let pinch = 0;
canvas.onpointerdown = e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); };
canvas.onpointermove = e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (ptr.size === 1) { if (view !== 'orbit') { if (Math.hypot(dx, dy) < 8) return; startOrbit(); } orbit.yaw += dx * .006; orbit.pitch = clamp(orbit.pitch + dy * .005, -.04, 1.5); } p[0] = e.clientX; p[1] = e.clientY; if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { if (view !== 'orbit') startOrbit(); orbit.dist = clamp(orbit.dist * pinch / d, 4, 70); } pinch = d; } dirty = true; };
canvas.onpointerup = canvas.onpointercancel = e => { ptr.delete(e.pointerId); pinch = 0; };
function startOrbit() { const d = cam.position.clone().sub(new V3(q.x, q.y + .85, q.z)), L = clamp(d.length(), 5, 40); orbit.dist = L; orbit.yaw = Math.atan2(d.z, d.x); orbit.pitch = clamp(Math.asin(clamp(d.y / d.length(), -1, 1)), .03, 1.4); setView('orbit'); }
canvas.addEventListener('wheel', e => { e.preventDefault(); if (view !== 'orbit') startOrbit(); orbit.dist = clamp(orbit.dist * Math.exp(e.deltaY * .001), 4, 70); dirty = true; }, { passive: false });
// ---------- sound ----------
let au = null, sound = false, heardId = '';
function audio(dt) {
  if (!au) return; const dist = cam.position.distanceTo(car.car.position), h = 0, cut = shotId !== heardId; heardId = shotId;
  au.update({ on: sound && playing, rpm: q.rpm, v: q.v, smoke: q.smoke, gear: q.gear, wet: q.surf === 1, air: q.air, dist, inside: shownView === 'cockpit' || shownView === 'cabin', stretch: (slow ? .5 : 1) * (rate < 1 ? .5 + rate * .5 : 1), alive: t < 5.6 ? 0 : t > 473.4 ? smooth(474.6, 473.4, t) : 1, hall: hallK, rotor: h, pilot: false, jet: -1, jetIn: false, cut }, dt);
}
$('snd').onclick = () => { try { au ||= makeSound(new (window.AudioContext || window.webkitAudioContext)()); au.ctx.resume(); sound = !sound; } catch (e) { sound = false; $('hint').textContent = '這個瀏覽器無法播放音效'; } $('snd').setAttribute('aria-pressed', sound); $('snd').textContent = sound ? '音效開' : '音效關'; };
// ---------- loop ----------
let choice = 'auto', dpr = 1, ease = 1, slowF = 0, frames = 0, lowFor = 0;
try { choice = localStorage.getItem('tianmenQuality') || 'auto'; } catch (e) { } if (!QUALITY[choice]) choice = 'auto'; $('qual').value = choice; if (choice !== 'auto') tier = choice; else if (Math.min(screen.width, screen.height) < 600) tier = 'std';
function size() {
  const h = Math.max(120, innerHeight - $('bar').offsetHeight), Q = QUALITY[tier], own = devicePixelRatio || 1, most = renderer.capabilities.maxTextureSize; dpr = Math.min(Q.w / innerWidth, own * Q.over, most / innerWidth, most / h) * (choice === 'auto' ? ease : 1);
  canvas.style.height = $('hud').style.height = h + 'px'; renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, h, false); post.setup(tier, canvas.width, canvas.height); cam.aspect = innerWidth / h; cam.updateProjectionMatrix();
  const n = Math.min(Q.shadow, most); if (sun.shadow.mapSize.x !== n) { sun.shadow.mapSize.set(n, n); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } sun.shadow.radius = 2.4 * n / 2048 * 42 / Q.span; Object.assign(sun.shadow.camera, { left: -Q.span, right: Q.span, top: Q.span, bottom: -Q.span }); sun.shadow.camera.updateProjectionMatrix(); dirty = true;
}
$('qual').onchange = e => { choice = e.target.value; e.target.blur(); ease = 1; lowFor = 0; frames = slowF = 0; tier = choice === 'auto' ? 'high' : choice; try { localStorage.setItem('tianmenQuality', choice); } catch (e) { } size(); $('hint').textContent = `畫質${choice === 'auto' ? '自動' : QUALITY[tier].name}，目前以 ${canvas.width} × ${canvas.height} 繪製`; };
addEventListener('resize', size); size(); new ResizeObserver(size).observe($('bar'));
let last = 0; const queue = [...new Set(CHAPTERS.map(c => c.set))];
function frame(now) {
  if (window.__stop) return; requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
  if (playing) { const c = chapterAt(t); t += dt * rate * 1; if (t >= T1) { t = T1; setPlay(false); } }
  if (playing || dirty) { dirty = false; draw(); } audio(dt);
  if (playing && document.visibilityState === 'visible') { frames++; slowF += dt; if (frames === 90) { const fps = 90 / slowF; frames = 0; slowF = 0;
    if (choice === 'auto') { if (fps < 40) { if (ease > .62) { ease *= .84; size(); } else if (tier === 'high') { tier = 'std'; ease = 1; size(); } } }
    else if (fps < 24 && ++lowFor === 2) $('hint').textContent = '這台電腦跑這個畫質有點吃力，可以改選低一級或「畫質自動」'; } }
  if (frames % 45 === 20 && queue.length) { const n = queue.shift(); if (!sets[n]) { getSet(n); slowF = 0; frames = 0; } }
}
// small map of the whole road, with the truck on it
const MAP = (() => { const c = $('mapc'), w = 142, h = 214, k = 2, x0 = -790, z0 = -1190, m = 2080 / h, X = x => ((x - x0) / m + 3) * k, Z = z => ((z - z0) / m + 2) * k, base = document.createElement('canvas'); c.width = base.width = w * k; c.height = base.height = h * k; const g = base.getContext('2d'), line = (a, b, col, lw) => { g.strokeStyle = col; g.lineWidth = lw * k; g.beginPath(); for (let i = roadIdx(a); i <= roadIdx(b); i += 2) g.lineTo(X(RD.x(i)), Z(RD.z(i))); g.stroke(); }; g.lineJoin = g.lineCap = 'round'; line(0, ROAD_LEN - 1, 'rgba(10,20,18,.55)', 4); line(0, ROAD_LEN - 1, 'rgba(255,255,255,.62)', 1.5);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(X(HOLE[0]), Z(HOLE[1]), 3.2 * k, 0, 7); g.fill(); g.font = `700 ${13 * k}px "Noto Sans TC",sans-serif`; g.textAlign = 'right'; g.shadowColor = '#000'; g.shadowBlur = 5; g.fillText('天門洞', X(HOLE[0]) - 7 * k, Z(HOLE[1]) + 5 * k);
  return ch => { const g = c.getContext('2d'), P = PLACE[ch.set], [x, z] = P.from(q.x, q.z); g.clearRect(0, 0, c.width, c.height); g.drawImage(base, 0, 0); g.strokeStyle = '#ff4a3d'; g.lineWidth = 3 * k; g.lineCap = 'round'; g.beginPath(); for (let s = ch.D.s[0]; s <= q.s; s += 6) { const p = roadAt(s); g.lineTo(X(p.x), Z(p.z)); } g.lineTo(X(x), Z(z)); g.stroke(); g.fillStyle = '#ff4a3d'; g.strokeStyle = '#fff'; g.lineWidth = 1.6 * k; g.beginPath(); g.arc(X(x), Z(z), 4.2 * k, 0, 7); g.fill(); g.stroke(); $('mapt').textContent = `${(Math.max(0, q.s) / 1000).toFixed(1)} / ${(ROAD_LEN / 1000).toFixed(1)} 公里，海拔約 ${Math.round(P.y + q.y)} 公尺`; };
})(); let mapAt = -9;
window.__sim = { sun, hemi, walker, photo, set t(x) { t = x; }, set view(x) { view = x; }, seek, setView, draw, get t() { return t; }, get tier() { return tier; }, get playing() { return playing; }, set playing(p) { playing = p; }, renderer, cam, q, post, sets, scene, car, getSet, setPlay, SHOTS, CHAPTERS, blocked() { const ch = chapterAt(t), s = sets[ch.set], c = new V3(q.x, q.y + 1.1, q.z), d = c.clone().sub(cam.position), L = d.length(), rc = new THREE.Raycaster(cam.position, d.normalize(), .05, Math.max(.1, L - 3)); rc.camera = cam; const skip = new Set(s.fx.flatMap(f => [f.puffs, f.skids])); const list = []; s.g.traverse(o => { if (o.isMesh && !skip.has(o) && o.visible) list.push(o); }); const h = rc.intersectObjects(list, false)[0]; return h ? [+h.distance.toFixed(1), +L.toFixed(1), h.object.geometry.type, h.object.isInstancedMesh ? 'inst' : 'mesh'] : null; } };
function start(d) { if (d && typeof d.t === 'number') { t = clamp(d.t, T0, T1); view = VIEWS.some(v => v.id === d.view) ? d.view : 'film'; playing = !!d.playing; } setView(view, true); setPlay(playing); draw(); $('load').remove(); requestAnimationFrame(frame); }
if (window.__lazy) { $('load').remove(); return; }
for (const [i, n] of queue.entries()) { const m = $('msg'); if (m) m.textContent = `搭建場景 ${i + 1} / ${queue.length}`; await new Promise(r => setTimeout(r, 16)); getSet(n); } queue.length = 0; // everything is ready before the film starts, so it never stops to build
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ t, view, playing })); if (hot?.ready) hot.ready(start); else start(hot?.data);
}
boot().catch(e => { console.error(e); const m = document.getElementById('msg'); if (m) m.textContent = '無法啟動 3D 畫面，請重新整理或換用支援 WebGL 的瀏覽器。'; });
