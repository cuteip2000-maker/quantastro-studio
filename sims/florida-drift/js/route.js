// The drive itself. Every chapter is a list of path segments; the simulation below
// turns them into car motion at 60 samples a second. Times are the video's own clock.
const S = (L, v, o = {}) => ({ L, v, ...o });                       // straight: length m, exit speed m/s
const A = (R, deg, v, b = 0, o = {}) => ({ L: R * Math.abs(deg) * D2R, k: Math.sign(deg) / R, v, b, ...o }); // arc: + is right, b = drift angle
const Hold = (T, o = {}) => ({ T, v: 0, ...o });
const weave = (R, a, v, b, o) => [A(R, a, v, b, o), A(R, -2 * a, v, -b, o), A(R, a, v, b * .8, o)];
const free = { road: false };

const CHAPTERS = [
  { t: 55, end: 66, set: 'beach', name: '海灘大道', note: '從沙灘旁出發，暖胎甩尾', v0: 15, star: '沙灘上的觀眾', segs: [S(30, 20), ...weave(85, 15, 21, 26), S(60, 23, { flex: 1 }), ...weave(80, 14, 22, 30)] },
  { t: 66, end: 86, set: 'city', name: '開合橋與護欄滑行', note: '衝過河上的開合橋，再騎上水泥護欄', v0: 22, star: '河上的遊艇', segs: [S(40, 25), ...weave(80, 14, 23, 28), S(60, 26, { mark: 'river', flex: 1 }), S(40, 24), S(6.5, 22, { h: 1, prop: 1, mark: 'ramp' }), S(34, 21, { h: 1, prop: 1, rail: 1, mark: 'rail' }), S(30, 21, { h0: 0, h: 0 }), ...weave(70, 15, 20, 30)] },
  { t: 86, end: 118, set: 'city', cont: 1, name: '市區大道與水上摩托車', note: '繞著裝輪子的水上摩托車畫圈', star: '水上摩托車騎士', segs: [S(60, 24, { flex: 1 }), ...weave(60, 18, 20, 38), S(40, 17), S(14, 11), A(9, 1080, 10.5, 40, { ...free, mark: 'donut' }), S(45, 20)] },
  { t: 118, end: 142, set: 'city', cont: 1, name: '街角連續甩尾', note: '左右 90 度彎，最後繞過路中央的標誌', star: '路口的行人', segs: [S(40, 18), A(16, 90, 13, 36, { mark: 'c1' }), S(60, 21, { flex: 1 }), S(25, 15), A(16, -90, 13, -38), S(50, 18), S(20, 11), A(7, 360, 8.5, 42, { ...free, mark: 'sign' }), S(50, 19)] },
  { t: 142, end: 185, set: 'port', name: '港口的怪獸卡車', note: '怪獸卡車用前輪倒立，賽車繞著它轉', v0: 17, star: '怪獸卡車駕駛', segs: [S(60, 20, { mark: 'hall' }), S(40, 21), A(34, -50, 17, -30), A(34, 50, 16, 32), S(50, 16, { flex: 1 }), A(13, 1440, 13.5, 40, { mark: 'donut' }), S(20, 18), A(40, -60, 18, -28), S(60, 22, { mark: 'exit' })] },
  { t: 185, end: 198, set: 'drag', name: '路口跳躍', note: '高速通過隆起的路口，四輪離地', v0: 21, star: '路邊的行人', segs: [S(50, 27, { flex: 1 }), S(10, 27, { h: 1.55, mark: 'crest' }), S(9, 27, { h: 1.55 }), S(12, 27, { h: 0 }), S(60, 26), S(75, 0, { mark: 'brake' })] },
  { t: 198, end: 224, set: 'drag', cont: 1, name: '直線加速對決', note: '和 3,000 匹馬力的 El Camino 並排燒胎起跑', star: 'El Camino 駕駛', segs: [Hold(9, { spin: 1, mark: 'line' }), S(250, 52, { spin: .55 }), S(300, 54, { flex: 1 }), S(60, 50)] },
  { t: 224, end: 260, set: 'keys', name: '棕櫚大道到碼頭', note: '一路甩進佛羅里達礁島群', v0: 26, star: '碼頭的遊客', segs: [S(60, 26), ...weave(80, 14, 23, 32), S(40, 24), A(62, 60, 20, 32), S(50, 23, { flex: 1 }), A(55, -75, 19, -32), S(70, 24, { mark: 'marina' }), S(20, 16), A(20, 95, 13.5, 44, { mark: 'turn' }), S(60, 24), A(70, -40, 23, -28), S(50, 28)] },
  { t: 260, end: 285, set: 'seven', name: '跨海大橋追噴射機', note: '儀表顯示時速 164 英里（264 公里）', v0: 62, star: '噴射機座艙', segs: [S(500, 73.3), S(1200, 73.3, { flex: 1 })] },
  { t: 285, end: 308, set: 'mangrove', name: '小橋大飛躍', note: '窄路全速，靠橋面隆起飛出去', v0: 38, star: '路邊的釣客', segs: [S(70, 41), A(170, 22, 41, 7), S(40, 42), A(170, -22, 42, -7), S(60, 42.5, { flex: 1 }), S(19, 43, { h: 3, mark: 'hump' }), S(16, 43, { h: 3 }), S(26, 43, { h: 0 }), S(130, 38), A(90, 45, 27, 24), S(40, 30), A(80, -40, 26, -26), S(60, 30)] },
  { t: 308, end: 324, set: 'gap', name: '飛越斷橋與直升機', note: '從斷橋起飛，越過懸停的直升機', v0: 25, star: '懸停的直升機', segs: [S(110, 34), S(16, 34.5, { h: 2.5, prop: 1, mark: 'ramp' }), S(32, 34.5, { gap: 1, mark: 'gap' }), S(70, 33, { h0: 0, h: 0 }), S(60, 28, { flex: 1 }), S(60, 24)] },
  { t: 324, end: 357, set: 'strip', name: '跑道上的巨輪皮卡', note: '在四輛升高皮卡之間穿梭', v0: 24, star: '皮卡車底', segs: [S(50, 24), ...weave(75, 14, 22, 32), S(50, 19, { flex: 1 }), A(26, 45, 16, 30, { mark: 'slalom' }), A(26, -90, 16, -36), A(26, 90, 16, 36), A(26, -45, 14, -34), A(10, -720, 11.5, -42, { mark: 'loop' }), S(60, 24)] },
  { t: 357, end: 384, set: 'strip', cont: 1, name: '水池滑行', note: '衝進積水場地，濺起水牆再飛出土堤', star: '水池邊的觀眾', segs: [S(90, 26, { flex: 1 }), S(22, 19, { surf: 'water', mark: 'pool' }), A(16, 720, 15, 46, { surf: 'water', mark: 'poolLoop' }), S(24, 20, { surf: 'water' }), S(5, 20, { h: .7, prop: 1, mark: 'berm' }), S(40, 21, { h0: 0, h: 0 })] },
  { t: 384, end: 439, set: 'strip', cont: 1, name: '與直升機共舞', note: '直升機低空懸停，賽車圍著它甩尾', star: '直升機座艙', segs: [...weave(60, 18, 22, 36), S(80, 28, { flex: 1 }), S(70, 24, { turn: 1 }), S(60, 27), ...weave(70, 14, 22, 30, { surf: 'dirt' }), S(40, 16), A(14, 1800, 13, 42, { mark: 'heli' }), S(30, 15)] },
  { t: 439, end: 461, set: 'strip', cont: 1, name: '煙霧中謝幕', note: '車停下，車手爬上車頂，抓著直升機離開', star: '直升機座艙', segs: [A(7, 400, 8.5, 46, { mark: 'final' }), S(7, 0), Hold(13, { flex: 1, mark: 'stop' })] },
];
const T0 = CHAPTERS[0].t, T1 = CHAPTERS[CHAPTERS.length - 1].end, HZ = 60;
const FIELDS = ['x', 'y', 'z', 'th', 'yaw', 'pitch', 'roll', 'bp', 'br', 'heave', 'v', 'beta', 'steer', 'spinF', 'spinR', 'rpm', 'gear', 'air', 's', 'smoke', 'surf', 'gnd'];
const GEAR_TOP = [13, 21, 31, 43, 58, 80];

function simulate(ch, start) {
  // Fit the chapter to its length in the video by stretching the segments marked flex.
  const segs = ch.segs, dur = ch.end - ch.t; let v0 = start.v, fix = 0, fl = 0;
  for (const g of segs) { g.v0 = v0; const T = g.T ?? 2 * g.L / Math.max(.2, v0 + g.v); if (g.flex) fl += T; else fix += T; v0 = g.v; }
  const m = (dur - fix) / fl; ch.flex = m;
  let s = start.s, h = 0, t = 0;
  for (const g of segs) {
    if (g.flex) { if (g.T) g.T *= m; else g.L *= m; }
    g.L = g.L || 0; g.T = g.T ?? 2 * g.L / Math.max(.2, g.v0 + g.v); g.t0 = t; t += g.T; g.t1 = t;
    g.s0 = s; s += g.L; g.s1 = s; g.h0 = g.h0 ?? h; g.h1 = g.h ?? g.h0; h = g.h1; g.a = g.L ? (g.v ** 2 - g.v0 ** 2) / (2 * g.L) : 0;
  }
  ch.ground = q => { for (const g of segs) if (q < g.s1) return g.gap ? -60 : lerp(g.h0, g.h1, clamp((q - g.s0) / g.L)); return segs[segs.length - 1].h1; };
  const N = Math.round(dur * HZ) + 1, D = {}; for (const f of FIELDS) D[f] = new Float32Array(N);
  const q = { ...start }, sub = 4, dt = 1 / HZ / sub; let gi = 0;
  const r = rng(ch.t * 13), marks = ch.marks = {}, turnBase = start.turnBase; q.base = turnBase;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < (i ? sub : 1); j++) {
      const T = (i - 1) / HZ + (j + 1) * dt, tt = i ? T : 0;
      while (gi < segs.length - 1 && tt >= segs[gi].t1) gi++;
      const g = segs[gi], tau = clamp(tt - g.t0, 0, g.T);
      if (!g.in) { g.in = true; g.i0 = i; g.at = [q.x, q.y, q.z, q.th]; if (g.mark) marks[g.mark] = g; if (g.turn) q.base += TAU * g.turn; }
      if (!i) break;
      const pv = q.v; q.v = Math.max(0, g.v0 + g.a * tau); const ds = q.v * dt;
      q.k += ((g.k || 0) - q.k) * (1 - Math.exp(-dt / .13));
      q.th += q.k * ds; q.x += Math.cos(q.th) * ds; q.z += Math.sin(q.th) * ds; const ps = q.s; q.s += ds;
      // drift angle: critically damped towards the target
      const tb = (g.b || 0) * D2R + q.base, w = g.turn ? 3.2 : 4.6;
      q.db += (w * w * (tb - q.beta) - 2 * w * q.db) * dt; q.beta += q.db * dt;
      // vertical: follow the ground, or fall freely under gravity
      const H = ch.ground(q.s), vg = (H - ch.ground(ps)) / dt, yb = q.y + q.vy * dt - 4.905 * dt * dt;
      if (yb > H + .003) { q.y = yb; q.vy -= 9.81 * dt; q.fly += dt; }
      else { const hit = Math.min(0, q.vy - clamp(vg, -12, 12)); if (q.fly > .15) q.dh += clamp(hit * .55, -3.4, 0); q.fly = 0; q.y = H; q.vy = Math.abs(vg) > 14 ? 0 : vg; }
      const airborne = q.fly > .04;
      // attitude: slope on the ground, slow nose drop in the air
      const lat = airborne ? 0 : q.v * q.v * q.k, lon = airborne ? 0 : (q.v - pv) / dt;
      const slope = airborne ? clamp(q.vy / Math.max(6, q.v), -.3, .3) * .8 : Math.atan2(ch.ground(q.s + 1.2) < -20 ? 0 : ch.ground(q.s + 1.2) - ch.ground(q.s - 1.2), 2.4);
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
      const idle = q.v < .3 && !g.spin; const tr2 = idle ? 1150 : clamp(9300 * q.ws / GEAR_TOP[q.gear], 2600, 9300) + (b > .3 ? Math.sin(tt * 43) * 180 : 0);
      q.rpm += (tr2 - q.rpm) * (1 - Math.exp(-dt / .06));
      const ts = clamp(-Math.atan2(sb, cb) * .82 + q.k * 2.4, -.62, .62); q.steer += (ts - q.steer) * (1 - Math.exp(-dt / .09));
      q.smoke = airborne ? 0 : Math.max(smooth(.16, .62, b) * smooth(3, 10, q.v), g.spin || 0);
      q.surf = g.surf === 'water' ? 1 : g.surf === 'dirt' ? 2 : 0; q.airH = airborne ? Math.max(0, q.y - Math.max(0, H)) : 0; q.gnd = H < -20 ? 0 : H;
    }
    D.x[i] = q.x; D.y[i] = q.y; D.z[i] = q.z; D.th[i] = q.th; D.yaw[i] = q.th + q.beta; D.pitch[i] = q.pitch; D.roll[i] = q.roll; D.bp[i] = q.bp; D.br[i] = q.br; D.heave[i] = q.heave; D.v[i] = q.v;
    D.beta[i] = Math.atan2(Math.sin(q.beta), Math.cos(q.beta)); D.steer[i] = q.steer; D.spinF[i] = q.spinF; D.spinR[i] = q.spinR; D.rpm[i] = q.rpm; D.gear[i] = q.gear; D.air[i] = q.airH; D.s[i] = q.s; D.smoke[i] = q.smoke; D.surf[i] = q.surf; D.gnd[i] = q.gnd;
  }
  for (const g of segs) { g.i1 = Math.min(N - 1, Math.round(g.t1 * HZ)); g.i0 = Math.round(g.t0 * HZ); }
  ch.N = N; ch.D = D; q.turnBase = q.base; return q;
}
function simulateAll() {
  let q; const SETS = {};
  CHAPTERS.forEach((ch, i) => {
    ch.i = i;
    if (!ch.cont) q = { x: 0, y: 0, z: 0, th: 0, v: ch.v0, k: 0, beta: 0, db: 0, vy: 0, fly: 0, slope: 0, bp: 0, dp: 0, br: 0, dr: 0, heave: 0, dh: 0, pitch: 0, roll: 0, ws: ch.v0, spinF: 0, spinR: 0, gear: 2, shift: 0, rpm: 5000, steer: 0, s: 0, turnBase: 0, smoke: 0, surf: 0, airH: 0, gnd: 0 };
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
// centre of a looped segment
function centre(ch, name) { const g = ch.marks[name], D = ch.D, n = Math.round(TAU / Math.abs(g.k) / ((g.v0 + g.v) / 2) * HZ); let x = 0, z = 0, a = g.i1 - n - 8; for (let i = 0; i < n; i++) { x += D.x[a + i]; z += D.z[a + i]; } return [x / n, z / n]; }
