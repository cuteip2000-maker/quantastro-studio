async function boot() {
await loadImages();
const $ = id => document.getElementById(id), canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .86;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .15, 6000);
const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0002; sun.shadow.normalBias = .06; Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 460 }); scene.add(sun, sun.target);
let tier = 'high'; const post = makePost(renderer), hemi = new THREE.HemisphereLight(0xbfdcf0, 0x9a8a6c, 1); scene.add(hemi); scene.fog = new THREE.Fog(0xffffff, 100, 1000);

makeTextures(); initFx(); const groups = simulateAll(), car = makeCar(); scene.add(car.car); const mirror = makeMirror(renderer, scene, car.car); let mirrorCh = null, hallK = 0; const photo = makePhoto(renderer, mirror.cube);
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new V3() }, sc: { value: new THREE.Color() }, cl: { value: .5 }, map: { value: null }, use: { value: 0 } },
  vertexShader: 'varying vec3 d; void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d; uniform vec3 top,hor,sun,sc; uniform float cl,use; uniform sampler2D map; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.07+3.1;a*=.5;}return s;}
  void main(){vec3 v=normalize(d);if(use>.5){float e=asin(clamp(v.y,-1.,1.));vec3 c=texture2D(map,vec2(atan(v.z,v.x)/3.14159265,clamp(e/1.25+.02,.004,.996))).rgb*1.22;c=mix(c,top,smoothstep(.8,1.3,e));c=mix(hor,c,smoothstep(-.01,.13,e));float s=max(dot(v,sun),0.);c+=sc*(pow(s,900.)*5.+pow(s,18.)*.18);gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  return;}float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.75,y),.62));float s=max(dot(v,sun),0.);c+=sc*(pow(s,900.)*6.+pow(s,18.)*.22);if(v.y>.015){vec2 p=v.xz/(v.y+.16)*1.5;float k=fb(p),m=smoothstep(cl,cl+.27,k)*smoothstep(.015,.16,v.y);float l=fb(p+sun.xz*.16);c=mix(c,mix(vec3(.72,.77,.83),vec3(1.12),clamp((k-l)*3.+.62,0.,1.)),m*.92);}gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` });
const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 20), skyMat); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
const pm = new THREE.PMREMGenerator(renderer), envs = new Map(), envScene = new THREE.Scene(), envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), skyMat), envGround = new THREE.Mesh(new THREE.CircleGeometry(49, 24), new THREE.MeshBasicMaterial({ color: 0x8d8371 })); envGround.rotation.x = -Math.PI / 2; envGround.position.y = -1; envScene.add(envSky, envGround);

const sets = {}; let cur = null;
function getSet(name) {
  if (sets[name]) return sets[name];
  const s = makeSet(name, groups[name]); s.fx = groups[name].map(ch => { const f = chapterFx(ch, s.extra && s.extra[ch.t]); s.g.add(f.puffs); if (f.skids) s.g.add(f.skids); if (f.foam) s.g.add(f.foam); return { ch, ...f }; });
  s.g.traverse(o => { if (o.isMesh && !o.isInstancedMesh) o.matrixAutoUpdate = o.matrixAutoUpdate; }); s.g.visible = false; scene.add(s.g); return sets[name] = s;
}
function useSet(s) {
  if (cur === s) return; if (cur) cur.g.visible = false; cur = s; s.g.visible = true; const m = s.mood;
  skyMat.uniforms.top.value.set(m.top); skyMat.uniforms.hor.value.set(m.hor); skyMat.uniforms.sun.value.set(...m.sun).normalize(); skyMat.uniforms.sc.value.set(m.sunC); skyMat.uniforms.cl.value = m.cloud; skyMat.uniforms.map.value = TEX[m.img] || null; skyMat.uniforms.use.value = TEX[m.img] ? 1 : 0;
  if (!envs.has(s.name)) envs.set(s.name, pm.fromScene(envScene, .02).texture); scene.environment = envs.get(s.name);
  car.lights.set(m === DUSK ? .3 : 0); sun.color.set(m.sunC); sun.intensity = m.sunI; hemi.intensity = m.amb; hemi.color.set(m.top).lerp(new THREE.Color(0xffffff), .88); scene.fog.color.set(m.fog); scene.fog.near = m.near; scene.fog.far = m.far; FXU.uLight.value.set(m.smoke);
}

// ---------- state ----------
let t = T0, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, view = 'film', rate = 1, slow = false, lastView = 'film';
let pv = '', shotId = '', shownView = 'film'; const q = {}, fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; let lastInside = null, shownCh = null, shownStar = '';
function setInside(x) { if (lastInside === x) return; if (lastInside && lastInside.view) lastInside.view(false); else if (lastInside && lastInside.isObject3D) lastInside.traverse(o => { if (o.isMesh) o.material.side = o.userData.sd ?? o.material.side; }); lastInside = x; if (x && x.view) x.view(true); }
const fixAt = new Map(), sd = new V3(), sr = new V3(), su = new V3();
// other moving vehicles and the space each one fills
const MOVE = [['heli', [-5.6, 0, -4.2], [4.2, 3.3, 4.2]], ['jet', [-7, -1.2, -4.4], [7.6, 3.2, 4.4]], ['monster', [-3.6, .1, -2], [3.2, 3.6, 2]], ['elcam', [-2.9, .05, -1.1], [2.8, 1.6, 1.1]]];
// move the shadow map in whole texels so shadow edges hold still
function snapSun(S, px) { sr.set(0, 1, 0).cross(S).normalize(); su.copy(S).cross(sr); const p = sun.target.position, a = p.dot(sr), b = p.dot(su); p.addScaledVector(sr, Math.round(a / px) * px - a).addScaledVector(su, Math.round(b / px) * px - b); }
function draw() {
  const ch = chapterAt(t), set = getSet(ch.set); useSet(set); sample(ch, t, q); q.out = t > EXIT.from;
  let v = view, o = []; if (v === 'film') { let s = SHOTS[0]; for (const k of SHOTS) if (k[0] <= t + 1e-4) s = k; v = s[1]; o = s.slice(2); }
  const craft = v === 'star' && set.starCam[ch.t] && (set.starCam[ch.t](t) || {}).inside, fly = craft ? flightState(set, craft, t, q) : null; if (fly) drawScreens(fly, set, !playing);
  car.pose(q, t, v); car.car.updateMatrixWorld(true); car.door.set(EXIT.door(t)); FXU.uT.value = t; WU.uT.value = t; crowdTime.value = t;
  for (const f of set.fx) { f.puffs.visible = t >= f.ch.t && t < f.ch.end + 6; if (f.foam) f.foam.visible = f.puffs.visible; if (f.skids) f.skids.visible = t >= f.ch.t; }
  for (const a of set.acts) a(t);
  hallK = 0; if (set.hallEnd) { const k = 1 - smooth(set.hallEnd - 16, set.hallEnd + 14, q.x); hallK = k; car.lights.set(lerp(.3, 1, k)); hemi.intensity = set.mood.amb + k * .5; }
  const r = placeCamera(cam, v, o, { t, q, ch, set, car, fixAt }); pv = craft && craft === set.heli ? (ch.t === 308 ? 'heliSide' : 'heliFwd') : v; const photoOn = photo.has(pv); setInside(r.inside && r.inside.view && !photoOn ? r.inside : null); if (r.inside && r.inside.isObject3D) r.inside.visible = false; else { if (set.elcam) set.elcam.g.visible = true; if (set.monster) set.monster.g.visible = true; }
  photo.place(pv, cam, car, q, t, craft);
  if (set.scooter) { const hd = set.scooter.userData.head; hd.visible = hd.getWorldPosition(sd).setY(1.7).distanceTo(cam.position) > .45; }
  if (fly) pilotFeel(cam, fly, craft === set.jet ? 'jet' : 'heli'); cam.updateMatrixWorld(); car.lights.face(cam); $('hud').hidden = !fly || pv === 'heliSide'; if (!$('hud').hidden) drawHud($('hud'), cam, fly, craft === set.jet ? 'jet' : 'heli');
  const S = skyMat.uniforms.sun.value, sp = QUALITY[tier].span; cam.updateMatrixWorld(); cam.getWorldDirection(sd); sun.target.position.set(q.x + sd.x * sp * .35, 0, q.z + sd.z * sp * .35); snapSun(S, sp * 2 / QUALITY[tier].shadow); sun.position.copy(sun.target.position).addScaledVector(S, 220); sky.position.copy(cam.position);
  mirror.update(car.car.position, ch !== mirrorCh, QUALITY[tier].live && playing, [car.car, ...set.fx.flatMap(f => [f.puffs, f.skids, f.foam].filter(Boolean))]); mirrorCh = ch;
  const mv = photoOn ? [] : [{ o: car.car, lo: [-2.7, .045, -1.12], hi: [2.5, 1.75, 1.12] }]; for (const [k, lo, hi] of MOVE) if (set[k] && set[k].g.visible) mv.push({ o: set[k].g, lo, hi });
  shotId = ch.i + v + o.join(); shownView = v; renderer.toneMappingExposure = photoOn ? .92 : fly ? .98 : .86;
  post.air(S, sun.color, set.mood.haze ?? 1); post.render(scene, cam, t, shotId, mv, ['hood', 'door', 'wheel'].includes(v)); photo.draw(pv, q, t, S, sun.color, set.mood, hallK, renderer.toneMappingExposure, !playing); hud(ch, r.label);
}
// ---------- controls ----------
const segs = CHAPTERS.map((c, i) => `<button class="seg" data-i="${i}" style="flex:${c.end - c.t}" aria-label="${fmt(c.t)} ${c.name}" title="${fmt(c.t)} ${c.name}"><i></i></button>`).join(''); $('line').innerHTML = segs; const segEl = [...$('line').children];
$('views').innerHTML = VIEWS.map((v, i) => `<button data-v="${v.id}" title="${v.hint}"><b>${'1234567890-='[i]}</b>${v.name}</button>`).join('');
$('chapters').innerHTML = CHAPTERS.map((c, i) => `<button data-i="${i}"><b>${fmt(c.t)}</b><span>${c.name}<small>${c.note}</small></span></button>`).join('');
function setView(id, quiet) { view = id; for (const b of $('views').children) b.setAttribute('aria-pressed', b.dataset.v === id); const b = $('views').querySelector(`[data-v="${id}"]`), box = $('views'); box.scrollTo({ left: b.offsetLeft - box.clientWidth / 2 + b.offsetWidth / 2, behavior: quiet ? 'auto' : 'smooth' }); $('hint').textContent = VIEWS.find(v => v.id === id).hint; dirty = true; }
function setPlay(p) { if (p && t >= T1 - .05) t = T0; playing = p; $('play').setAttribute('aria-label', p ? '暫停' : '播放'); $('play').classList.toggle('on', p); dirty = true; }
function seek(x) { t = clamp(x, T0, T1); dirty = true; }
function hud(ch, star) {
  if (ch !== shownCh) { shownCh = ch; $('name').textContent = ch.name; $('note').textContent = ch.note; $('src').href = `https://www.youtube.com/watch?v=LXzPkkQirnM&t=${Math.floor(ch.t)}s`; segEl.forEach((e, i) => { e.classList.toggle('now', i === ch.i); if (i !== ch.i) e.firstChild.style.width = i < ch.i ? '100%' : '0'; }); [...$('chapters').children].forEach((e, i) => e.classList.toggle('now', i === ch.i)); }
  segEl[ch.i].firstChild.style.width = (t - ch.t) / (ch.end - ch.t) * 100 + '%';
  $('time').textContent = fmt(t); $('kmh').textContent = Math.round(q.v * 3.6); $('gear').textContent = q.v < .3 && q.rpm < 2000 ? 'N' : q.gear + 1; $('rpm').style.transform = `scaleX(${clamp(q.rpm / 9500)})`;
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
addEventListener('keydown', e => { if (e.target.closest('select') || e.ctrlKey || e.metaKey || e.altKey) return; const k = '1234567890-='.indexOf(e.key); if (e.key.length === 1 && k >= 0) setView(VIEWS[k].id); else if (e.key === ' ') { e.preventDefault(); if (e.target.closest('button,summary')) e.target.blur(); setPlay(!playing); } else if (e.key === 'ArrowLeft') seek(t - 3); else if (e.key === 'ArrowRight') seek(t + 3); else if (e.key === 'h' || e.key === 'H') toggleUi(); else if (e.key === 'm' || e.key === 'M') $('snd').click(); });
const ptr = new Map(); let pinch = 0;
canvas.onpointerdown = e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); };
canvas.onpointermove = e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (ptr.size === 1) { if (view !== 'orbit') { if (Math.hypot(dx, dy) < 8) return; startOrbit(); } orbit.yaw += dx * .006; orbit.pitch = clamp(orbit.pitch + dy * .005, -.04, 1.5); } p[0] = e.clientX; p[1] = e.clientY; if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { if (view !== 'orbit') startOrbit(); orbit.dist = clamp(orbit.dist * pinch / d, 4, 70); } pinch = d; } dirty = true; };
canvas.onpointerup = canvas.onpointercancel = e => { ptr.delete(e.pointerId); pinch = 0; };
function startOrbit() { const d = cam.position.clone().sub(new V3(q.x, q.y + .85, q.z)), L = clamp(d.length(), 5, 40); orbit.dist = L; orbit.yaw = Math.atan2(d.z, d.x); orbit.pitch = clamp(Math.asin(clamp(d.y / d.length(), -1, 1)), .03, 1.4); setView('orbit'); }
canvas.addEventListener('wheel', e => { e.preventDefault(); if (view !== 'orbit') startOrbit(); orbit.dist = clamp(orbit.dist * Math.exp(e.deltaY * .001), 4, 70); dirty = true; }, { passive: false });
// ---------- sound ----------
let au = null, sound = false, heardId = '';
function audio(dt) {
  if (!au) return; const dist = cam.position.distanceTo(car.car.position), h = cur.heli && cur.heli.g.visible ? clamp(20 / (cam.position.distanceTo(cur.heli.g.position) + 14), 0, 1) * smooth(170, 70, cam.position.distanceTo(cur.heli.g.position)) : 0, cut = shotId !== heardId; heardId = shotId;
  au.update({ on: sound && playing, rpm: q.rpm, v: q.v, smoke: q.smoke, gear: q.gear, wet: q.surf === 1, air: q.air, dist, inside: shownView === 'cockpit' || shownView === 'cabin', stretch: (slow ? .5 : 1) * (rate < 1 ? .5 + rate * .5 : 1), alive: t > 447 ? smooth(449, 447, t) : 1, rotor: h, pilot: pv === 'heliSide' || pv === 'heliFwd', jet: cur.jet && cur.jet.g.visible ? cam.position.distanceTo(cur.jet.g.position) : -1, jetIn: !!(cur.jet && lastInside === cur.jet), cut }, dt);
}
$('snd').onclick = () => { try { au ||= makeSound(new (window.AudioContext || window.webkitAudioContext)()); au.ctx.resume(); sound = !sound; } catch (e) { sound = false; $('hint').textContent = '這個瀏覽器無法播放音效'; } $('snd').setAttribute('aria-pressed', sound); $('snd').textContent = sound ? '音效開' : '音效關'; };
// ---------- loop ----------
let choice = 'auto', dpr = 1, ease = 1, slowF = 0, frames = 0, lowFor = 0;
try { choice = localStorage.getItem('gymQuality') || 'auto'; } catch (e) { } if (!QUALITY[choice]) choice = 'auto'; $('qual').value = choice; if (choice !== 'auto') tier = choice; else if (Math.min(screen.width, screen.height) < 600) tier = 'std';
function size() {
  const h = Math.max(120, innerHeight - $('bar').offsetHeight), Q = QUALITY[tier], own = devicePixelRatio || 1, most = renderer.capabilities.maxTextureSize; dpr = Math.min(Q.w / innerWidth, own * Q.over, most / innerWidth, most / h) * (choice === 'auto' ? ease : 1);
  canvas.style.height = $('hud').style.height = h + 'px'; renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, h, false); post.setup(tier, canvas.width, canvas.height); cam.aspect = innerWidth / h; cam.updateProjectionMatrix();
  const n = Math.min(Q.shadow, most); if (sun.shadow.mapSize.x !== n) { sun.shadow.mapSize.set(n, n); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } sun.shadow.radius = 2.4 * n / 2048 * 42 / Q.span; Object.assign(sun.shadow.camera, { left: -Q.span, right: Q.span, top: Q.span, bottom: -Q.span }); sun.shadow.camera.updateProjectionMatrix(); dirty = true;
}
$('qual').onchange = e => { choice = e.target.value; e.target.blur(); ease = 1; lowFor = 0; frames = slowF = 0; tier = choice === 'auto' ? 'high' : choice; try { localStorage.setItem('gymQuality', choice); } catch (e) { } size(); $('hint').textContent = `畫質${choice === 'auto' ? '自動' : QUALITY[tier].name}，目前以 ${canvas.width} × ${canvas.height} 繪製`; };
addEventListener('resize', size); size(); new ResizeObserver(size).observe($('bar'));
let last = 0; const queue = [...new Set(CHAPTERS.map(c => c.set))];
function frame(now) {
  if (window.__stop) return; requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
  if (playing) { const c = chapterAt(t); slow = view === 'film' && rate === 1 && (c.set === 'gap' || c.set === 'mangrove') && q.air > .5; t += dt * rate * (slow ? .4 : 1); if (t >= T1) { t = T1; setPlay(false); } }
  if (playing || dirty) { dirty = false; draw(); } audio(dt);
  if (playing && document.visibilityState === 'visible') { frames++; slowF += dt; if (frames === 90) { const fps = 90 / slowF; frames = 0; slowF = 0;
    if (choice === 'auto') { if (fps < 40) { if (ease > .62) { ease *= .84; size(); } else if (tier === 'high') { tier = 'std'; ease = 1; size(); } } }
    else if (fps < 24 && ++lowFor === 2) $('hint').textContent = '這台電腦跑這個畫質有點吃力，可以改選低一級或「畫質自動」'; } }
  if (frames % 45 === 20 && queue.length) { const n = queue.shift(); if (!sets[n]) { getSet(n); slowF = 0; frames = 0; } }
}
window.__sim = { seek, setView, draw, get t() { return t; }, get tier() { return tier; }, get playing() { return playing; }, set playing(p) { playing = p; }, renderer, cam, q, post, sets, scene, car, getSet, setPlay, SHOTS, CHAPTERS, blocked() { const ch = chapterAt(t), s = sets[ch.set], c = new V3(q.x, q.y + 1.1, q.z), d = c.clone().sub(cam.position), L = d.length(), rc = new THREE.Raycaster(cam.position, d.normalize(), .05, Math.max(.1, L - 3)); rc.camera = cam; const skip = new Set(s.fx.flatMap(f => [f.puffs, f.skids])); const list = []; s.g.traverse(o => { if (o.isMesh && !skip.has(o) && o.visible) list.push(o); }); const h = rc.intersectObjects(list, false)[0]; return h ? [+h.distance.toFixed(1), +L.toFixed(1), h.object.geometry.type, h.object.isInstancedMesh ? 'inst' : 'mesh'] : null; } };
function start(d) { if (d && typeof d.t === 'number') { t = clamp(d.t, T0, T1); view = VIEWS.some(v => v.id === d.view) ? d.view : 'film'; playing = !!d.playing; } setView(view, true); setPlay(playing); draw(); $('load').remove(); requestAnimationFrame(frame); }
for (const [i, n] of queue.entries()) { const m = $('msg'); if (m) m.textContent = `搭建場景 ${i + 1} / ${queue.length}`; await new Promise(r => setTimeout(r, 16)); getSet(n); } queue.length = 0; // everything is ready before the film starts, so it never stops to build
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ t, view, playing })); if (hot?.ready) hot.ready(start); else start(hot?.data);
}
boot().catch(e => { console.error(e); const m = document.getElementById('msg'); if (m) m.textContent = '無法啟動 3D 畫面，請重新整理或換用支援 WebGL 的瀏覽器。'; });
