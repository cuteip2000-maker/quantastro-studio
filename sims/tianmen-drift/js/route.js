// The drive itself, laid on the real road of map.js. Every chapter starts at a distance along that road (metres from the bottom gate) and follows
// its centre line; speed comes from the tightness of the bends. Times are the video's own clock.
const RN = ROADMAP.length / 4, RD = { x: i => ROADMAP[i * 4], z: i => ROADMAP[i * 4 + 1], y: i => ROADMAP[i * 4 + 2], s: i => ROADMAP[i * 4 + 3] }, ROAD_LEN = RD.s(RN - 1);
const RTH = new Float32Array(RN), RK = new Float32Array(RN); // heading and curvature (+ bends to the right)
{ for (let i = 0; i < RN; i++) { const a = Math.max(0, i - 1), b = Math.min(RN - 1, i + 1), t = Math.atan2(RD.z(b) - RD.z(a), RD.x(b) - RD.x(a)); RTH[i] = i ? RTH[i - 1] + Math.atan2(Math.sin(t - RTH[i - 1]), Math.cos(t - RTH[i - 1])) : t; }
  for (let i = 0; i < RN; i++) { const a = Math.max(0, i - 2), b = Math.min(RN - 1, i + 2); RK[i] = (RTH[b] - RTH[a]) / (RD.s(b) - RD.s(a)); } }
const roadIdx = s => { let a = 0, b = RN - 2; while (a < b) { const c = (a + b + 1) >> 1; if (RD.s(c) <= s) a = c; else b = c - 1; } return a; };
function roadAt(s) { // smooth curve through the map points
  s = clamp(s, 0, ROAD_LEN - .001); const i = roadIdx(s), u = (s - RD.s(i)) / (RD.s(i + 1) - RD.s(i)), h = RD.s(i + 1) - RD.s(i), th = lerp(RTH[i], RTH[i + 1], u), u2 = u * u, u3 = u2 * u, A = 2 * u3 - 3 * u2 + 1, B = u3 - 2 * u2 + u, C = -2 * u3 + 3 * u2, E = u3 - u2;
  return { x: A * RD.x(i) + B * h * Math.cos(RTH[i]) + C * RD.x(i + 1) + E * h * Math.cos(RTH[i + 1]), z: A * RD.z(i) + B * h * Math.sin(RTH[i]) + C * RD.z(i + 1) + E * h * Math.sin(RTH[i + 1]), y: lerp(RD.y(i), RD.y(i + 1), u), th, k: lerp(RK[i], RK[i + 1], u) };
}
// height of the ground from the public survey, metres above sea level
function mapH(x, z) { for (const G of GROUND) { const a = (x - G.x) / G.d, b = (z - G.z) / G.d, last = G === GROUND[1]; if (!last && (a < 0 || b < 0 || a >= G.nx - 1 || b >= G.nz - 1)) continue; const i = clamp(Math.floor(a), 0, G.nx - 2), j = clamp(Math.floor(b), 0, G.nz - 2), u = clamp(a - i), v = clamp(b - j), k = j * G.nx + i, H = G.h; return .1 * lerp(lerp(H[k], H[k + 1], u), lerp(H[k + G.nx], H[k + G.nx + 1], u), v); } }
// Each stretch has its own origin and heading, so numbers stay small: o = distance along the road that becomes 0,0,0, turn = map heading that becomes +x
const HOLE = [458, 1072], STAIR = [352, 867], UPHILL = Math.atan2(HOLE[1] - STAIR[1], HOLE[0] - STAIR[0]);
const PLACE = { foot: { o: 0, turn: RTH[4] }, bends: { o: 2150, turn: 0 }, valley: { o: 5000, turn: 0 }, station: { o: 5700, turn: 0 }, cliff: { o: 6980, turn: 0 }, stack: { o: 9700, turn: 0 }, gate: { o: 10900, turn: UPHILL + Math.PI / 2 } };
for (const k in PLACE) { const P = PLACE[k], q = roadAt(P.o), c = Math.cos(P.turn), s = Math.sin(P.turn); P.y = q.y; P.to = (x, z) => { x -= q.x; z -= q.z; return [x * c + z * s, z * c - x * s]; }; P.from = (x, z) => [q.x + x * c - z * s, q.z + z * c + x * s]; P.road = s2 => { const r = roadAt(s2), [x, z] = P.to(r.x, r.z); return { x, z, y: r.y - P.y, th: r.th - P.turn, k: r.k, s: s2 }; }; P.h = (x, z) => { const [a, b] = P.from(x, z); return mapH(a, b) - P.y; }; }

// a = where on the road it begins, vm = top speed m/s, hold = seconds parked first; yards = burnout circles that leave the road at a tangent and come back to
// the same point: at = distance along the road, R (+ to the right), n = turns, v = speed, b = drift angle
const CHAPTERS = [
  { t: 0, end: 21.5, set: 'foot', a: 0, hold: 9.6, vm: 18, name: '隧道裡發動', note: '車手走向皮卡，點火，衝出隧道', star: '隧道口的工作人員' },
  { t: 21.5, end: 50.7, set: 'foot', cont: 1, vm: 21, name: '通天大道', note: '真實路線起點往上 700 公尺，第一個髮夾彎', star: '路旁的觀景客' },
  { t: 50.7, end: 85.9, set: 'bends', a: 1600, vm: 20, name: '山腳髮夾彎與石拱橋', note: '第一個大甩尾，接著衝過山溝上的石拱橋', star: '石橋旁的遊客' },
  { t: 85.9, end: 111.3, set: 'bends', a: 2462, vm: 19, name: '紅旗護欄彎', note: '車尾貼著黃黑護欄滑過懸空的彎道', star: '護欄外的攝影師' },
  { t: 111.3, end: 149.1, set: 'valley', a: 4778, vm: 21, name: '繞著熊貓畫圈', note: '踩平衡車的熊貓站在路中央，皮卡繞著牠燒胎', star: '熊貓的眼睛', yards: [{ mark: 'donut', at: 4862, R: 7.4, n: 5, v: 8.7, b: 44, w: 14.5 }] },
  { t: 149.1, end: 177, set: 'valley', a: 5165, vm: 25, name: '白煙大迴轉', note: '長直路全速，迴轉彎裡多繞一整圈', star: '彎道內側', yards: [{ mark: 'loop', at: 5439, R: 10.5, n: 1, v: 10, b: 48, w: 17 }] },
  { t: 177, end: 213.2, set: 'station', a: 5478, vm: 20, name: '纜車站廣場', note: '繞過圓環花圃，再貼著紅色三輪車甩尾', star: '巴士駕駛座', yards: [{ mark: 'ring', at: 5614, R: -10, n: 1, v: 10, b: 42, w: 18 }, { mark: 'trike', at: 5662, R: -7.4, n: 2, v: 8.6, b: 44, w: 16 }] },
  { t: 213.2, end: 230.3, set: 'station', a: 5752, vm: 25, name: '衝過天門隧道', note: '全黑的隧道，地圖上通天大道唯一的一座', star: '隧道口的工作人員' },
  { t: 230.3, end: 276.6, set: 'cliff', a: 6120, vm: 20, name: '掛壁公路', note: '一邊是岩壁，一邊是深谷，岩石伸到頭頂上', star: '懸崖上的空拍機' },
  { t: 276.6, end: 306.1, set: 'cliff', cont: 1, vm: 21, name: '山谷雙髮夾', note: '繞過岩角，滑進插滿紅旗的彎', star: '草叢裡的攝影師' },
  { t: 306.1, end: 329.4, set: 'cliff', cont: 1, vm: 20, name: '懸崖上的迴轉彎', note: '從正上方看，路像一根髮夾掛在崖邊', star: '彎道外側' },
  { t: 329.4, end: 353.8, set: 'stack', a: 9150, vm: 19, name: '石牆疊彎', note: '石砌擋土牆一層比一層高', star: '岩石下的攝影師' },
  { t: 353.8, end: 374.3, set: 'stack', a: 9992, vm: 20, name: '立體迴旋橋', note: '先從橋下鑽過去，繞一大圈再開到橋上', star: '石獅子旁' },
  { t: 374.3, end: 413.5, set: 'gate', a: 10335, vm: 21, name: '懸空棧道', note: '路架在峭壁的柱子上，霧從谷底升起', star: '對面山頭' },
  { t: 413.5, end: 475, set: 'gate', cont: 1, vm: 19, name: '天門洞前謝幕', note: '穿過紅燈籠門，在天門洞的石階前燒光輪胎', star: '廣場上的觀眾', stop: 1, yards: [{ mark: 'd1', at: 11132, R: 10.5, n: 3, v: 10.5, b: 46, w: 19 }, { mark: 'd2', at: 11163, R: -12, n: 3, v: 11.5, b: 46, w: 19 }, { mark: 'd3', at: 11190, R: 8.6, n: 9, v: 9.4, b: 48, w: 19 }] },
];
// what the road looks like along the way: from, to, then w = half width, edge = guard on the outer side, flags, pier = on stilts, ov = how far the rock hangs over,
// wh = height of the rock face, rw = depth of the stone wall. Bridges and the tunnel stand where the map has them.
const WORKS = [
  [-20, 62, { tunnel: 1, w: 4.6 }], [1985, 2009, { bridge: 1 }], [2367, 2377, { bridge: 1 }], [2676, 2690, { bridge: 1 }], [2824, 2836, { bridge: 1 }], [3239, 3247, { bridge: 1 }], [7986, 7998, { bridge: 1 }], [8543, 8556, { bridge: 1 }], [10159, 10191, { bridge: 1 }],
  [5998, 6087, { tunnel: 1, w: 4.6 }],
  [2470, 2545, { edge: 'pipe', flags: 1, rw: 5 }], [2700, 2780, { edge: 'stripe', flags: 1, rw: 5 }], [6090, 6260, { wh: 16 }], [6260, 6420, { edge: 'stripe', wh: 14 }], [6500, 6680, { ov: 5, wh: 11 }], [6810, 6900, { rw: 8, wh: 16 }],
  [6960, 7030, { flags: 1, rw: 5 }], [7230, 7410, { flags: 1, rw: 5 }], [7500, 7720, { rw: 7 }], [9150, 9500, { rw: 8, edge: 'stripe', wh: 10 }], [9960, 10330, { rw: 6, edge: 'stripe' }],
  [10330, 10530, { pier: 1, edge: 'pipe', rw: 2, wh: 16 }], [10610, 10765, { pier: 1, edge: 'pipe', rw: 2, wh: 16 }], [10800, 11110, { edge: 'stripe', rw: 6, wh: 14 }],
];
const worksAt = s => { const g = {}; for (const [a, b, o] of WORKS) if (s >= a && s < b) Object.assign(g, o); return g; };
const T0 = CHAPTERS[0].t, T1 = CHAPTERS[CHAPTERS.length - 1].end, HZ = 60;
const FIELDS = ['x', 'y', 'z', 'th', 'yaw', 'pitch', 'roll', 'bp', 'br', 'heave', 'v', 'beta', 'steer', 'spinF', 'spinR', 'rpm', 'gear', 'air', 's', 'smoke', 'surf', 'gnd'];
const GEAR_TOP = [12, 18, 25, 34, 46, 60];

// the line the car drives in one chapter, every half metre: the road, with the circles of the yards put in
function driveLine(ch, s0, v0) {
  const P = PLACE[ch.set], L = [], st = .5, yards = [...(ch.yards || [])], dur = ch.end - ch.t; let s = s0; const far = Math.min(ROAD_LEN - 14, s0 + dur * ch.vm + 40);
  while (s < far) { const p = P.road(s); L.push({ ...p, b: 0, cap: 99 }); const y = yards[0]; if (y && s + st > y.at) { yards.shift(); y.at = s; const q = P.road(s), n = Math.round(TAU * Math.abs(y.R) * y.n / st), k = 1 / y.R, cx = q.x - Math.sin(q.th) * y.R, cz = q.z + Math.cos(q.th) * y.R; y.c = [cx, cz]; y.k = k; y.y = q.y; y.d0 = L.length * st; y.d1 = (L.length + n) * st; for (let i = 1; i <= n; i++) { const w = i * st * k * (TAU * Math.abs(y.R) * y.n / st / n); L.push({ x: cx + Math.sin(q.th + w) * y.R, z: cz - Math.cos(q.th + w) * y.R, y: q.y, th: q.th + w, k, s: y.at, b: y.b * Math.sign(k), cap: y.v, yard: y }); } y.turn = TAU * y.n * Math.sign(k); } s += st; }
  let add = 0, prev = null; for (const p of L) { if (prev && prev.yard && !p.yard) add += prev.yard.turn; if (!p.yard) p.th += add; else p.th += add; prev = p; } // headings run on without a jump
  // speed: what the bends allow, then no harder braking or pulling away than the truck can manage
  const V = L.map((p, i) => { let k = 0; for (let j = -4; j <= 4; j++) k = Math.max(k, Math.abs((L[i + j] || p).k)); return Math.min(p.cap, ch.vm, Math.sqrt(9.6 / Math.max(k, .004))); });
  V[0] = v0; for (let i = 1; i < V.length; i++) V[i] = Math.min(V[i], Math.sqrt(V[i - 1] ** 2 + 2 * 5.2 * st)); for (let i = V.length - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * 7.5 * st));
  // drift angle from the bend ahead
  const B = L.map((p, i) => { if (p.yard) return p.b; let k = 0, n = 0; for (let j = -4; j <= 16; j++) { const q = L[i + j]; if (q && !q.yard) k += q.k, n++; } k /= Math.max(1, n); return Math.sign(k) * (9 * smooth(1 / 75, 1 / 40, Math.abs(k)) + 33 * smooth(1 / 42, 1 / 13, Math.abs(k))); });
  L.forEach((p, i) => { p.v = V[i]; p.b = B[i]; }); return L;
}
function simulate(ch, start) {
  const dur = ch.end - ch.t, hold = ch.hold || 0, st = .5, L = driveLine(ch, start.s, hold ? 0 : start.v), last = L.length - 1.001, at = d => { const f = clamp(d / st, 0, last), i = f | 0; return [L[i], L[i + 1], f - i]; };
  ch.ground = d => { const [a, b, u] = at(d); return lerp(a.y, b.y, u); };
  const N = Math.round(dur * HZ) + 1, D = {}; for (const f of FIELDS) D[f] = new Float32Array(N);
  const q = { ...start }, sub = 4, dt = 1 / HZ / sub; let dist = 0; { const p = L[0]; q.x = p.x; q.z = p.z; q.th = p.th; q.y = q.gnd = p.y; q.beta = Math.atan2(Math.sin(q.beta), Math.cos(q.beta)); if (hold) q.v = 0; }
  ch.marks = {}; for (const y of ch.yards || []) ch.marks[y.mark] = y;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < (i ? sub : 1); j++) {
      const tt = i ? (i - 1) / HZ + (j + 1) * dt : 0; if (!i) break;
      const pv = q.v, d0 = dist, [e0, e1, eu] = at(dist); q.v = tt < hold ? 0 : Math.max(.3, lerp(e0.v, e1.v, eu)) * (ch.stop ? 1 - smooth(dur - 5.5, dur - .8, tt) : 1); if (q.v < .02) q.v = 0; dist += q.v * dt;
      const [A, C, w] = at(dist); q.x = lerp(A.x, C.x, w); q.z = lerp(A.z, C.z, w); q.th = lerp(A.th, C.th, w); q.s = lerp(A.s, C.s, w); q.k += (lerp(A.k, C.k, w) - q.k) * (1 - Math.exp(-dt / .1)); const g = { b: A.b || 0, spin: 0, T: tt < hold ? 1 : 0, L: tt < hold ? 0 : 1 };
      if (A.yard && A.yard.i0 === undefined) A.yard.i0 = i; if (A.yard) A.yard.i1 = i;
      // drift angle: critically damped towards the target
      const tb = g.b * D2R * smooth(2, 7, q.v), wn = 4.6;
      q.db += (wn * wn * (tb - q.beta) - 2 * wn * q.db) * dt; q.beta += q.db * dt;
      // vertical: follow the ground, or fall freely under gravity
      const H = ch.ground(dist), vg = (H - ch.ground(d0)) / dt, yb = q.y + q.vy * dt - 4.905 * dt * dt;
      if (yb > H + .003) { q.y = yb; q.vy -= 9.81 * dt; q.fly += dt; }
      else { const hit = Math.min(0, q.vy - clamp(vg, -12, 12)); if (q.fly > .15) q.dh += clamp(hit * .55, -3.4, 0); q.fly = 0; q.y = H; q.vy = Math.abs(vg) > 14 ? 0 : vg; }
      const airborne = q.fly > .04;
      // attitude: slope on the ground, slow nose drop in the air
      const lat = airborne ? 0 : q.v * q.v * q.k, lon = airborne ? 0 : (q.v - pv) / dt;
      const slope = airborne ? clamp(q.vy / Math.max(6, q.v), -.3, .3) * .8 : Math.atan2(ch.ground(dist + 1.2) - ch.ground(dist - 1.2), 2.4);
      const cb = Math.cos(q.beta), sb = Math.sin(q.beta);
      q.slope += (slope - q.slope) * (1 - Math.exp(-dt / (airborne ? .28 : .05)));
      const tp = clamp(lon * cb + lat * sb, -14, 14) * .0052, tr = clamp(lat * cb - lon * sb, -14, 14) * .0074;
      q.dp += ((tp - q.bp) * 150 - 11 * q.dp) * dt; q.bp += q.dp * dt;
      q.dr += ((tr - q.br) * 120 - 9 * q.dr) * dt; q.br += q.dr * dt;
      q.dh += (((airborne ? .07 : 0) - q.heave) * 260 - 15 * q.dh) * dt; q.heave = clamp(q.heave + q.dh * dt, -.13, .09);
      q.pitch = q.slope * cb; q.roll = -q.slope * sb;
      // wheels, gearbox, engine
      const b = Math.abs(Math.atan2(sb, cb)), slip = airborne ? .5 : smooth(.12, .6, b);
      const wheel = Math.max(q.v * (1 + slip * .5), (g.spin || 0) * lerp(27, 0, clamp(q.v / 45)) + q.v);
      q.ws += (wheel - q.ws) * (1 - Math.exp(-dt / .09));
      q.spinF += q.v * (1 - .1 * slip) * dt / .33 * (g.T && !g.L ? .15 : 1); q.spinR += q.ws * dt / .33;
      q.shift -= dt; if (q.shift < 0) { if (q.ws > GEAR_TOP[q.gear] * .97 && q.gear < 5) { q.gear++; q.shift = .28; } else if (q.gear > 0 && q.ws < GEAR_TOP[q.gear - 1] * .72) { q.gear--; q.shift = .2; } }
      const idle = q.v < .3 && !g.spin; const tr2 = idle ? (tt < 5.6 && ch.t === 0 ? 0 : 1050 + 2600 * Math.exp(-(((tt - 6.4) / .3) ** 2)) + 3300 * Math.exp(-(((tt - 7.6) / .35) ** 2))) : clamp(7600 * q.ws / GEAR_TOP[q.gear], 2200, 7600) + (b > .3 ? Math.sin(tt * 43) * 180 : 0);
      q.rpm += (tr2 - q.rpm) * (1 - Math.exp(-dt / .06));
      const ts = clamp(-Math.atan2(sb, cb) * .82 + q.k * 2.4, -.62, .62); q.steer += (ts - q.steer) * (1 - Math.exp(-dt / .09));
      q.smoke = airborne ? 0 : Math.max(smooth(.16, .62, b) * smooth(3, 10, q.v), g.spin || 0);
      q.surf = g.surf === 'water' ? 1 : g.surf === 'dirt' ? 2 : 0; q.airH = airborne ? Math.max(0, q.y - H) : 0; q.gnd = H;
    }
    D.x[i] = q.x; D.y[i] = q.y; D.z[i] = q.z; D.th[i] = q.th; D.yaw[i] = q.th + q.beta; D.pitch[i] = q.pitch; D.roll[i] = q.roll; D.bp[i] = q.bp; D.br[i] = q.br; D.heave[i] = q.heave; D.v[i] = q.v;
    D.beta[i] = Math.atan2(Math.sin(q.beta), Math.cos(q.beta)); D.steer[i] = q.steer; D.spinF[i] = q.spinF; D.spinR[i] = q.spinR; D.rpm[i] = q.rpm; D.gear[i] = q.gear; D.air[i] = q.airH; D.s[i] = q.s; D.smoke[i] = q.smoke; D.surf[i] = q.surf; D.gnd[i] = q.gnd;
  }
  ch.N = N; ch.D = D; return q;
}
function simulateAll() {
  let q; const SETS = {};
  CHAPTERS.forEach((ch, i) => {
    ch.i = i;
    if (!ch.cont) q = { x: 0, y: 0, z: 0, th: 0, v: ch.hold ? 0 : ch.vm * .85, h: 0, k: 0, beta: 0, db: 0, vy: 0, fly: 0, slope: 0, bp: 0, dp: 0, br: 0, dr: 0, heave: 0, dh: 0, pitch: 0, roll: 0, ws: ch.hold ? 0 : ch.vm * .85, spinF: 0, spinR: 0, gear: 2, shift: 0, rpm: 5000, steer: 0, s: ch.a, smoke: 0, surf: 0, airH: 0, gnd: 0 };
    q = simulate(ch, q); (SETS[ch.set] ||= []).push(ch);
  });
  return SETS;
}
const chapterAt = t => CHAPTERS.find(c => t < c.end) || CHAPTERS[CHAPTERS.length - 1];
function sample(ch, t, out = {}) {
  const f = clamp((t - ch.t) * HZ, 0, ch.N - 1.001), i = f | 0, a = f - i;
  for (const k of FIELDS) out[k] = lerp(ch.D[k][i], ch.D[k][i + 1], a);
  out.gear = ch.D.gear[i]; out.surf = ch.D.surf[i]; return out;
}
const centre = (ch, name) => ch.marks[name].c;
