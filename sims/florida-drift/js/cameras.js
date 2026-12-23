// Every view is worked out from the time alone, so views can be switched or scrubbed at any moment.
const VIEWS = [
  { id: 'film', name: '電影剪接', hint: '照影片的節奏自動換鏡頭' }, { id: 'chase', name: '追車', hint: '跟在車尾後方' }, { id: 'cockpit', name: '車手', hint: '車手眼睛看出去' }, { id: 'cabin', name: '車內', hint: '從車手肩後拍，看得到方向盤' },
  { id: 'hood', name: '車頂', hint: '從車頂越過引擎蓋往前看' }, { id: 'door', name: '車側', hint: '貼著車身往前看' }, { id: 'wheel', name: '前輪', hint: '看反打方向盤的前輪' },
  { id: 'drone', name: '空拍', hint: '空拍機斜角跟拍' }, { id: 'top', name: '正上方', hint: '最適合看甩尾路線' }, { id: 'trackside', name: '路邊', hint: '路旁攝影機跟拍' },
  { id: 'star', name: '對手', hint: '其他車手、飛行員或觀眾的眼睛' }, { id: 'orbit', name: '自由環繞', hint: '拖曳旋轉，滾輪或雙指縮放' },
];
// [video time, view, options]; fix = tripod [time on route, sideways m, height m]
const SHOTS = [
  [55, 'fix', 56.6, -6.4, .6], [58, 'fix', 61, -10, 1.6], [61.5, 'door'], [63.8, 'fix', 65, 8.6, 1.2],
  [66, 'drone'], [70, 'hood'], [73.2, 'fix', 73.5, 34, 13], [76, 'lead', 9, 1.3, 2], [78.4, 'fix', 80.2, 9.4, 1], [82.4, 'hood'], [84.4, 'chase'],
  [86, 'hood'], [88.6, 'top'], [94.5, 'fix', 96.2, 11.4, 1.3], [98.6, 'cockpit'], [101.8, 'top'], [108, 'star'], [111.5, 'door'], [114, 'drone'],
  [118, 'side'], [121.2, 'fix', 122, -14, 1.4], [124.5, 'cockpit'], [127.5, 'fix', 129.3, 11, 1.2], [131, 'side'], [133.6, 'star'], [137.4, 'drone'], [140, 'cabin'],
  [142, 'lead', 7, .7, 1.2], [145.2, 'wheel'], [147.6, 'door'], [150.5, 'drone', 30], [156, 'fix', 160, 20, 1.6], [160.4, 'top'], [164.4, 'door'], [167, 'cockpit'], [169.8, 'star'], [174, 'fix', 176, 17, 1.2], [178, 'drone', 24], [182, 'fix', 183.6, 7, .8],
  [185, 'cockpit'], [186.5, 'cabin'], [188, 'fix', 190.1, 7.6, .7], [191.6, 'lead', 9, .9, 2.5], [194.4, 'drone'],
  [198, 'lead', 8, 1, -3.6], [201, 'wheel'], [203.6, 'fix', 210.3, -7.4, 1.5, -7.5, 19], [206.2, 'star'], [209.6, 'lead', 9, 1.2, -4], [212.6, 'drone', 26], [216, 'side'], [219.4, 'hood'],
  [224, 'side'], [227, 'fix', 229.2, 9, 1.2], [230.6, 'door'], [235, 'fix', 237, -12, 1.4], [239.6, 'drone', 26], [244.6, 'chase'], [247, 'fix', 250.6, 13, 1.1], [252.4, 'drone', 24], [254.6, 'top'], [257, 'lead', 8, .8, 2],
  [260, 'hood'], [263.6, 'star'], [268.4, 'side'], [271.6, 'star2'], [276, 'lead', 9, 1, -3], [279.4, 'cockpit'], [282.4, 'fix', 283.7, -60, 12],
  [285, 'wheel'], [288.4, 'cabin'], [292, 'drone', 26], [295.2, 'fix', 297.95, 4.1, 1.2], [299.2, 'chase'], [303, 'fix', 304.8, 7, .8],
  [308, 'side'], [310.6, 'chase'], [311.6, 'fix', 312.95, 52, -1, 0, 30, -2.6], [314.3, 'star'], [316.2, 'drone', 30], [320, 'cockpit'],
  [324, 'side'], [327, 'drone'], [330, 'fix', 332, 13, 1], [335, 'fix', 339, -15, 1.3], [339.4, 'hood'], [342.6, 'star'], [345, 'fix', 348, -19, 1.4], [350.4, 'drone', 24], [354.6, 'door'],
  [357, 'door'], [361, 'chase'], [365.4, 'fix', 369.4, -33, 1.2], [371, 'top'], [374.6, 'cabin'], [377.4, 'fix', 379, 30, 1.2], [381.4, 'fix', 382.5, 9, .7],
  [384, 'fix', 385.8, 10, 1], [388, 'side'], [392, 'drone', 24], [396, 'star'], [400.6, 'heli'], [405, 'star'], [409.4, 'top'], [415, 'fix', 418, -24, 1.4], [419.5, 'hood'], [424, 'heli'], [428.6, 'cockpit'], [431.6, 'top'], [436, 'wheel'],
  [439, 'wheel'], [441.4, 'fix', 446, 12, 1.2], [447.6, 'fix', 446.2, -6.4, 1.35, .1, 3.2, .1, [451.9, 453.2, 5, .95]], [454.5, 'lead', 5.6, 2.1, -2.2, 1.15, 40], [456.2, 'fix', 446.3, -24, 1.5, 0, 19, 5],
];
const orbit = { yaw: 2.4, pitch: .28, dist: 9 };
const cP = new V3(), cL = new V3(), cT = new V3();
function carPoint(car, x, y, z, out) { return out.set(x, y, z).applyMatrix4(car.body.matrixWorld); }
function avgHeading(ch, t, back) { let x = 0, z = 0; for (let k = 0; k < 6; k++) { const i = clamp(Math.round((t - ch.t - back * k / 5) * HZ), 0, ch.N - 1); x += Math.cos(ch.D.th[i]); z += Math.sin(ch.D.th[i]); } return Math.atan2(z, x); }
function zoomFov(d, size = 6.4) { return clamp(2 * Math.atan(size / 2 / Math.max(1, d)) / D2R, 13, 62); }
// step a tripod along the road until no trunk, person or parked car is right in front of it
function dodge(set, x, z, th) { for (const d of [0, 2, -2, 4, -4, 6, -6, 9, -9]) { const X = x + Math.cos(th) * d, Z = z + Math.sin(th) * d; if (!set.obst.some(o => (o[0] - X) ** 2 + (o[1] - Z) ** 2 < o[2] ** 2)) return [X, Z]; } return [x, z]; }
function tripods(ch, set) { // one roadside camera every few seconds, on whichever side has room
  const len = ch.set === 'seven' ? 3.4 : 5.2, out = [], n = Math.max(1, Math.round((ch.end - ch.t) / len));
  for (let i = 0; i < n; i++) {
    const a = ch.t + (ch.end - ch.t) * i / n, b = ch.t + (ch.end - ch.t) * (i + 1) / n, q = sample(ch, (a + b) / 2); let best = null, near = null;
    for (const o of ch.set === 'gap' ? [46] : [9.5, 12, 15, 19, 24, 30, 38]) { for (const s of ch.set === 'gap' ? [1] : i % 2 ? [1, -1] : [-1, 1]) { const x = q.x - Math.sin(q.th) * o * s, z = q.z + Math.cos(q.th) * o * s; if (ch.set === 'seven' || ch.set === 'gap' || set.clear(x, z, 7.5)) { near ||= [x, z]; const [dx, dz] = dodge(set, x, z, q.th); if (dx === x && dz === z || o > 14) best = [x, ch.set === 'seven' ? 3.2 : 1.35, z]; if (best) { best[0] = dx; best[2] = dz; break; } } } if (best) break; }
    out.push({ a, b, p: best || [q.x, 14, q.z + 20] });
  } return out;
}
function placeCamera(cam, view, o, ctx) {
  const { t, q, ch, set, car } = ctx; let fov = 58, near = .15, label = '', inside = false, minY = .35; cam.up.set(0, 1, 0);
  const shake = clamp((q.v - 25) / 60) * .012 + q.smoke * .004, sx = Math.sin(t * 47) * shake, sy = Math.sin(t * 61 + 1) * shake;
  const base = () => cL.set(q.x, q.y + .85, q.z);
  if (view === 'star') { const s = (set.starCam[ch.t] || (() => null))(t); if (!s || (s.at && Math.hypot(s.at[0] - q.x, s.at[2] - q.z) > 95)) { view = 'trackside'; label = '路邊的觀眾'; } }
  if (view === 'star2' || view === 'heli') { const h = view === 'heli' ? set.heli.g : set.jet.g; cT.copy(h.position).sub(base()); const off = view === 'heli' ? [-9, 4.6, 5] : [-13, 4.5, 9]; cP.set(...off).applyAxisAngle(new V3(0, 1, 0), h.rotation.y).add(h.position); cL.lerp(h.position, .45); fov = 56; }
  else if (view === 'chase' || view === 'side') { const a = avgHeading(ch, t, .7) + (view === 'side' ? 1.15 : 0), d = view === 'side' ? 6.4 : 6.6 + q.v * .02; base(); cP.set(q.x - Math.cos(a) * d, q.y + (view === 'side' ? 1.15 : 2.15), q.z - Math.sin(a) * d); if (view === 'chase') cL.x += Math.cos(a) * 2, cL.z += Math.sin(a) * 2; fov = view === 'side' ? 48 : 60 + q.v * .12; }
  else if (view === 'lead') { const a = avgHeading(ch, t, .6), [d, h, s, up = 0, f = 44] = o; base(); cL.y += up; cP.set(q.x + Math.cos(a) * d - Math.sin(a) * s, Math.max(q.gnd, 0) + h, q.z + Math.sin(a) * d + Math.cos(a) * s); fov = f; }
  else if (view === 'drone') { const h = ch.t === 142 ? lerp(8, o[0] || 17, smooth(147.4, 150, t)) : o[0] || 17, a = avgHeading(ch, t, 1.4) + .75 + Math.sin(t * .11) * .5; base(); cP.set(q.x - Math.cos(a) * h * .95, q.y + h * .62, q.z - Math.sin(a) * h * .95); fov = 48; }
  else if (view === 'top') { base(); ch.hubs ||= ['donut', 'heli', 'loop', 'poolLoop', 'sign'].filter(n => ch.marks[n]).map(n => centre(ch, n)); for (const h of ch.hubs) { const w = .7 * (1 - smooth(17, 34, Math.hypot(h[0] - q.x, h[1] - q.z))); cL.x = lerp(cL.x, h[0], w); cL.z = lerp(cL.z, h[1], w); } cP.set(cL.x, q.y + 38, cL.z + .01); cam.up.set(Math.cos(ch.D.th[0]), 0, Math.sin(ch.D.th[0])); if (ch.t > 100) cam.up.set(0, 0, -1); fov = 46; }
  else if (view === 'cockpit') { carPoint(car, -.36, 1.2 + sy, -.33 + sx, cP); carPoint(car, 4, .96 + sy, .1 + q.steer * .9, cL); cam.up.set(0, 1, 0).applyQuaternion(car.body.getWorldQuaternion(new THREE.Quaternion())); fov = 74; near = .04; inside = 'cockpit'; }
  else if (view === 'cabin') { carPoint(car, .4, 1.12 + sy, .14 + sx, cP); carPoint(car, -.3, .92, -.42, cL); cam.up.set(0, 1, 0).applyQuaternion(car.body.getWorldQuaternion(new THREE.Quaternion())); fov = 52; near = .04; inside = 'cabin'; }
  else if (view === 'hood') { carPoint(car, .12, 1.6 + sy, sx, cP); carPoint(car, 6, .62 + sy, 0, cL); cam.up.set(0, 1, 0).applyQuaternion(car.body.getWorldQuaternion(new THREE.Quaternion())); fov = 78; }
  else if (view === 'door') { carPoint(car, -1.75, 1.12 + sy, 1.42 + sx, cP); carPoint(car, 3.2, .78, .75, cL); fov = 74; }
  else if (view === 'wheel') { carPoint(car, -.55, .5 + sy, 1.5 + sx, cP); carPoint(car, 2.3, .4, .72, cL); fov = 72; minY = .2; }
  else if (view === 'fix') { let [tp, s, h, az = 0, size = 6.4, ay = 0, to] = o; if (to) { const u = smooth(to[0], to[1], ctx.t); size = lerp(size, to[2], u); ay = lerp(ay, to[3], u); } /* the operator follows him up */ const k = chapterAt(tp), p = sample(k, tp); base(); cP.set(p.x - Math.sin(p.th) * s, Math.max(p.gnd, 0) + h, p.z + Math.cos(p.th) * s); if (Math.abs(s) > 5 && Math.abs(s) < 20) { const k = ctx.fixAt ||= new Map(), id = tp + ':' + s; if (!k.has(id)) k.set(id, dodge(set, cP.x, cP.z, p.th)); [cP.x, cP.z] = k.get(id); } fov = zoomFov(cP.distanceTo(cL), size); cL.y += ay; cL.x -= Math.sin(p.th) * az; cL.z += Math.cos(p.th) * az; }
  else if (view === 'trackside') { const T = ch.tripods ||= tripods(ch, set), k = T.find(w => t < w.b) || T[T.length - 1]; base(); cP.set(...k.p); fov = zoomFov(cP.distanceTo(cL), ch.set === 'gap' ? 20 : 6.4); }
  else if (view === 'star') {
    label = ch.star; const s = (set.starCam[ch.t] || (() => null))(t); base();
    if (!s) { const p = sample(ch, lerp(ch.t, ch.end, .6)); cP.set(p.x - Math.sin(p.th) * 11, 1.7, p.z + Math.cos(p.th) * 11); fov = zoomFov(cP.distanceTo(cL), 11); }
    else if (s.at) { cP.set(...s.at); minY = -8; fov = zoomFov(cP.distanceTo(cL), 12); }
    else { s.from.updateWorldMatrix(true, false); cP.set(...s.eye).applyMatrix4(s.from.matrixWorld); minY = -20; if (s.inside) { // pilots keep part of their own cockpit in view
        const f = new V3(1, -.12, 0).transformDirection(s.from.matrixWorld), d = cL.clone().sub(cP).normalize(), a = f.angleTo(d), m = s.inside === set.jet ? 1.05 : ch.set === 'gap' ? 1.5 : 1.0; if (a > m) d.lerp(f, clamp((a - m) / a)).normalize(); cL.copy(cP).addScaledVector(d.lerp(f, .3).normalize(), 20); inside = s.inside; fov = 78; near = .05; } else fov = s.hide ? 62 : 52; if (s.hide || s.up) inside = s.from; }
  }
  else { base(); const a = orbit.yaw - q.th * 0, c = Math.cos(orbit.pitch); cP.set(q.x + Math.cos(a) * c * orbit.dist, q.y + .85 + Math.sin(orbit.pitch) * orbit.dist, q.z + Math.sin(a) * c * orbit.dist); fov = 50; }
  if (cP.y < minY && ch.set !== 'gap') cP.y = minY;
  cam.position.copy(cP); if (cam.aspect < 1) fov = Math.min(84, fov * 1.25); if (cam.fov !== fov || cam.near !== near) { cam.fov = fov; cam.near = near; cam.updateProjectionMatrix(); } if (inside && inside.view && inside.g) cam.up.set(0, 1, 0).transformDirection(inside.g.matrixWorld); else cam.up.set(0, 1, 0); cam.lookAt(cL); return { label, inside };
}
