// How the truck handles. In grip it is a two-wheel tyre model with help for the player. Pulling the handbrake while steering starts
// a drift, which has its own rules: steering in deepens the angle and tightens the line, steering out opens both, lifting off ends it. Everything here is plain numbers, so it can be tested without a picture.
const CARS = { mass: 1, a: 1.44, b: 1.44, inertia: 2.35, grip: 15.2, power: 205, push: 10, brake: 15, help: .82, ease: .35, loose: .66, looseSlide: .86 };
function newCar(s = 6, l = 0) {
  const i = Math.round(s), x = ROUTE.x[i] - Math.sin(ROUTE.th[i]) * l, z = ROUTE.z[i] + Math.cos(ROUTE.th[i]) * l;
  return { x, z, y: ROUTE.y[i], yaw: ROUTE.th[i], vx: 0, vz: 0, r: 0, i, s: i, l, steer: 0, delta: 0, thr: 0, brk: 0, hb: 0, on: 0, hit: 0, wall: 9, ax: 0, ay: 0, slip: 0, far: 0, u: 0, slide: 0, pull: 0, hitAt: null, dr: 0, dd: 1, lift: 0, easy: 0,
    gear: 0, shift: 0, rpm: 1100, ws: 0, spinF: 0, spinR: 0, bp: 0, dp: 0, br: 0, dr: 0, heave: 0, dh: 0, th: ROUTE.th[i], beta: 0, v: 0, slope: 0 };
}
// nearest metre of road, searched only near the last one, so the leg above or below is never picked
function nearIdx(x, z, i0, w) { let b = i0, m = 1e18; for (let i = Math.max(0, i0 - w); i <= Math.min(ROUTE.n - 1, i0 + w); i++) { const dx = ROUTE.x[i] - x, dz = ROUTE.z[i] - z, d = dx * dx + dz * dz; if (d < m) { m = d; b = i; } } return b; }
const touchOut = { pen: 0, nx: 0, nz: 0, room: 9 };
// how far a point is outside the drivable ground, and the way back in
function outside(x, z, i0, y) {
  const o = touchOut, i = nearIdx(x, z, i0, 7), th = ROUTE.th[i], nx = -Math.sin(th), nz = Math.cos(th), dx = x - ROUTE.x[i], dz = z - ROUTE.z[i], l = dx * nx + dz * nz, L = l > 0 ? ROUTE.R[i] : ROUTE.L[i], e = Math.sign(l) || 1; o.pen = Math.abs(l) - L; o.nx = -nx * e; o.nz = -nz * e;
  if (i === 0) { const a = -(dx * Math.cos(th) + dz * Math.sin(th)) - 13.5; if (a > 0) { o.pen = a; o.nx = Math.cos(th); o.nz = Math.sin(th); } } else if (i === ROUTE.n - 1 && o.pen <= 0) { const a = dx * Math.cos(th) + dz * Math.sin(th) - 1; if (a > 0) { o.pen = a; o.nx = -Math.cos(th); o.nz = -Math.sin(th); } }
  if (i0 > 4800 && o.pen > -1) for (const p of YARDS) { const px = p.x - x, pz = p.z - z, d = Math.hypot(px, pz); if (d - p.hw > 6 || Math.abs(p.y - y) > 4) continue; const q = d - p.hw + .32; if (q < o.pen) { o.pen = q; o.nx = px / (d || 1); o.nz = pz / (d || 1); } }
  o.room = -o.pen;
  if (i0 > 4800) for (const p of SOLID) { const px = x - p[0], pz = z - p[1], d = Math.hypot(px, pz); if (d < p[2] && Math.abs(SPOTS.top - y) > 40) { const q = p[2] - d; if (q > o.pen) { o.pen = q; o.nx = px / (d || 1); o.nz = pz / (d || 1); } } }
  return o;
}
const RIM = [[2.4, .92], [2.4, -.92], [-2.45, .95], [-2.45, -.95], [0, 1], [0, -1]];
// inp: steer -1..1 (right +), gas 0..1, brake 0..1, hand 0/1
function stepCar(c, inp, dt) {
  const C = CARS, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw); let u = c.vx * cs + c.vz * sn, w = -c.vx * sn + c.vz * cs; const V = Math.hypot(u, w), au = Math.abs(u), dir = u < -.5 ? -1 : 1, slide = Math.atan2(w, Math.max(au, 1.5)); // slide < 0: tail out to the left... velocity points left of the nose
  // pedals: brake turns into reverse once stopped
  let gas = inp.gas, brk = inp.brake, rev = 0; if (inp.brake > .1 && u < .8 && inp.gas < .1) { rev = inp.brake; brk = 0; } if (gas > .1 && u < -.8) { brk = Math.max(brk, gas); gas = 0; }
  // steering lock shrinks with speed to what the front tyres can use
  const lock = Math.min(.62, 2.88 * C.grip * 1.05 / Math.max(V * V, 1) + .17), into = clamp(-inp.steer * Math.sign(slide)), help = clamp(slide, -.75, .75) * (C.help - C.ease * into) * smooth(3, 8, V) * (dir > 0 ? 1 : 0), want = clamp(inp.steer * lock + help, -.72, .72); c.delta += clamp(want - c.delta, -5.5 * dt, 5.5 * dt);
  const den = Math.max(au, 4), aF = Math.atan2(w + C.a * c.r, den) - c.delta * dir, aR = Math.atan2(w - C.b * c.r, den), bite = a => Math.sin(1.4 * Math.atan(11 * a)), load = 1 + V * .0022;
  const pull = gas * Math.min(C.push, C.power / Math.max(V, 1)), used = clamp(pull / C.push), rear = (inp.hand ? .30 : 1) * Math.sqrt(1 - (lerp(C.loose, C.looseSlide, smooth(.1, .32, Math.abs(slide)) * smooth(4, 7, V)) * used) ** 2) * (1 - .25 * brk * smooth(4, 12, V));
  const roll = smooth(.3, 3, V), Ff = -C.grip / 2 * load * bite(aF) * (1 - .15 * brk) * Math.max(roll, .25), Fr = -C.grip / 2 * 1.04 * load * bite(aR) * rear * Math.max(roll, .25);
  let fx = pull - (brk * C.brake + (inp.hand ? 5 : 0)) * clamp(u / 1.2, -1, 1) - rev * (u > -9 ? 6 : 0) - .0019 * V * u - .25 * clamp(u, -1, 1) - (gas + rev + brk < .05 ? .9 * clamp(u, -1, 1) : 0);
  const bx = fx - Ff * Math.sin(c.delta), by = Ff * Math.cos(c.delta) + Fr; let ax = bx * cs - by * sn, az = bx * sn + by * cs;
  // a slide under power keeps most of its speed
  const sb = clamp(Math.abs(Math.sin(slide)) * 1.6); if (V > 5 && u > 0) { const k = gas * sb * 3; ax += c.vx / V * k; az += c.vz / V * k; }
  const i = c.i, th = ROUTE.th[i]; if (c.l * c.l < 40) { const g = 9.81 * .8 * ROUTE.slope[i]; if (V > .4 || gas || rev) { ax -= Math.cos(th) * g; az -= Math.sin(th) * g; } }
  let tq = (C.a * Ff * Math.cos(c.delta) - C.b * Fr) / C.inertia; tq -= c.r * (1.1 + 1.6 * smooth(4, 0, V)); tq += Math.sign(slide) * 9 * smooth(inp.hand ? .95 : .72, 1.25, Math.abs(slide)) * smooth(3, 7, V) - (Math.abs(slide) > .6 ? c.r * 1.6 : 0);
  // the drift: dr = how much of it is on, dd = which way it turns (+1 right)
  c.lift = inp.gas > .15 || inp.hand ? 0 : c.lift + dt; const st = inp.steer, sl0 = -slide * c.dd, start = u > 0 && V > 4.5 && Math.abs(st) > .3 && (inp.hand && (c.dr < .1 || st * c.dd > 0) || inp.gas > .4 && -slide * Math.sign(st) > .3 && c.dr < .1);
  if (start && c.dr < .1) c.dd = Math.sign(st); const inn = st * c.dd, keep = start || c.dr > .1 && u > 0 && V > 4 && c.lift < .3 && !(inn < .15 && sl0 < .2) && inp.brake < .5; c.dr = clamp(c.dr + (keep ? 9 : -5) * dt);
  c.easy = Math.abs(inn) < .2 && !inp.hand ? c.easy + dt : Math.max(0, c.easy - dt * 4); // wheel left alone: the slide fades out
  if (c.dr > 0) { const D = c.dr, sl = -slide * c.dd, aim = ((inn > 0 ? .56 + .22 * inn : .56 + .62 * inn) + (inp.hand ? .16 : 0)) * (1 - smooth(.35, 1.1, c.easy)) * lerp(1, .72, smooth(14, 34, V)), hold = C.grip * (inn > 0 ? .56 + .44 * inn : .56 + .5 * inn) * smooth(0, .25, sl + .06), dx = c.vx / Math.max(V, .1), dz = c.vz / Math.max(V, .1), go = pull * .52 - 3.6 * Math.abs(Math.sin(slide)) - (inp.hand ? 4.2 : 0) - brk * C.brake * .8 - .0019 * V * V - (inp.gas < .1 ? 1.5 : 0), g = c.l * c.l < 40 ? 9.81 * .8 * ROUTE.slope[i] : 0;
    ax = lerp(ax, dx * go - dz * c.dd * hold - Math.cos(th) * g, D); az = lerp(az, dz * go + dx * c.dd * hold - Math.sin(th) * g, D); const w0 = inp.hand ? 26 : 17; tq = lerp(tq, c.dd * w0 * (aim - sl) - 1.9 * Math.sqrt(w0) * (c.r - c.dd * hold / Math.max(V, 4)), D); }
  c.r += tq * dt; c.r = clamp(c.r, -3.4, 3.4); c.vx += ax * dt; c.vz += az * dt; c.ax += (bx - c.ax) * dt * 12; c.ay += (by - c.ay) * dt * 12;
  if (V < .25 && gas + rev < .05) { c.vx *= .9; c.vz *= .9; c.r *= .85; }
  c.x += c.vx * dt; c.z += c.vz * dt; c.yaw += c.r * dt;
  // walls: push out, lose the speed into the wall, scrape along it, and let the wall turn the nose
  c.wall = 9; const C2 = Math.cos(c.yaw), S2 = Math.sin(c.yaw); for (const [rx, rz] of RIM) { const ox = C2 * rx - S2 * rz, oz = S2 * rx + C2 * rz, o = outside(c.x + ox, c.z + oz, c.i, c.y); if (rx < 0) c.wall = Math.min(c.wall, o.room); if (o.pen <= 0) continue; c.x += o.nx * o.pen; c.z += o.nz * o.pen; const px = c.vx - c.r * oz, pz = c.vz + c.r * ox, vn = px * o.nx + pz * o.nz; if (vn < 0) { const arm = ox * o.nz - oz * o.nx, J = -1.18 * vn / (1 + arm * arm / C.inertia); c.vx += o.nx * J; c.vz += o.nz * J; { const kick = c.dr > .3 ? .22 : .55; c.r += clamp(arm * J / C.inertia * kick, -1.4, 1.4); }; const tx = -o.nz, tz = o.nx, vt = c.vx * tx + c.vz * tz, f = Math.sign(vt) * Math.min(Math.abs(vt), J * .16); c.vx -= tx * f; c.vz -= tz * f; if (-vn > c.hit) { c.hit = -vn; c.hitAt = [c.x + ox, c.z + oz]; } c.scrape = .12; } }
  c.scrape = Math.max(0, (c.scrape || 0) - dt);
  // place on the road
  const wide = c.far ? 40 : 6; c.i = nearIdx(c.x, c.z, c.i, wide); { const j = c.i, t = ROUTE.th[j], dx = c.x - ROUTE.x[j], dz = c.z - ROUTE.z[j], al = dx * Math.cos(t) + dz * Math.sin(t); c.l = -dx * Math.sin(t) + dz * Math.cos(t); c.s = clamp(j + clamp(al, -1, 1), 0, ROUTE.n - 1); c.far = Math.abs(c.l) > ROUTE.hw[j] + .6 ? 1 : 0; const f = Math.min(ROUTE.n - 1.001, Math.max(0, c.s)), k = f | 0; let y = lerp(ROUTE.y[k], ROUTE.y[k + 1], f - k), sl = ROUTE.slope[j]; if (c.far) { sl *= .0; } c.y = y; c.slope += (sl - c.slope) * (1 - Math.exp(-dt / .06)); }
  c.slide = slide; c.v = Math.hypot(c.vx, c.vz); c.u = u; c.pull = used;
}
// what the picture and the sound need to know, from the state of the car
function dressCar(c, q, dt, t) {
  const V = c.v; if (V > .6) c.th = Math.atan2(c.vz, c.vx); else c.th = c.yaw; let b = c.yaw - c.th; b = Math.atan2(Math.sin(b), Math.cos(b)); const back = Math.abs(b) > 1.9; c.beta = back ? 0 : V < 2 ? b * V / 2 : b; const sb = Math.abs(c.beta);
  const lon = clamp(c.ax, -14, 14), lat = clamp(c.ay, -14, 14); c.dp += ((lon * .0046 - c.bp) * 150 - 11 * c.dp) * dt; c.bp += c.dp * dt; c.dr += ((lat * .0068 - c.br) * 120 - 9 * c.dr) * dt; c.br += c.dr * dt; c.dh += (-c.heave * 260 - 15 * c.dh) * dt; c.heave = clamp(c.heave + c.dh * dt, -.1, .08);
  const slip = smooth(.12, .6, sb), wheel = c.u < 0 ? Math.abs(c.u) : Math.max(V * (1 + slip * .5 * (c.pull > .1 ? 1 : .2)), c.pull * (V < 9 ? lerp(15, 0, V / 9) : 0) + V); c.ws += (wheel - c.ws) * (1 - Math.exp(-dt / .09)); c.spinF += c.u * dt / .33; c.spinR += (c.hb ? 0 : c.u < 0 ? c.u : c.ws) * dt / .33;
  c.shift -= dt; if (c.shift < 0) { if (c.ws > GEAR_TOP[c.gear] * .97 && c.gear < 5) { c.gear++; c.shift = .3; SHIFT.at = t; SHIFT.dir = 1; } else if (c.gear > 0 && c.ws < GEAR_TOP[c.gear - 1] * .7) { c.gear--; c.shift = .22; SHIFT.at = t; SHIFT.dir = -1; } }
  const tr = V < .6 && c.pull < .05 ? 1050 : clamp(7600 * c.ws / GEAR_TOP[c.gear], 1500 + c.pull * 1100, 7600) * (c.pull > .05 ? 1 : .93) + (sb > .3 ? Math.sin(t * 43) * 160 : 0); c.rpm += (tr - c.rpm) * (1 - Math.exp(-dt / .06));
  const rel = c.yaw - ROUTE.th[c.i]; q.x = c.x; q.y = c.y; q.z = c.z; q.gnd = c.y; q.th = c.th; q.yaw = c.yaw; q.pitch = c.slope * Math.cos(rel); q.roll = -c.slope * Math.sin(rel); q.bp = c.bp; q.br = c.br; q.heave = c.heave; q.v = V; q.beta = c.beta; q.steer = c.delta; q.spinF = c.spinF; q.spinR = c.spinR; q.rpm = c.rpm; q.gear = c.u < -.6 ? -1 : c.gear; q.air = 0; q.s = c.s; q.surf = 0; q.out = false;
  const burn = Math.max(smooth(.15, .6, sb) * smooth(3, 10, V), c.pull > .8 && V < 6 ? .55 : 0, c.hb && V > 4 ? .5 : 0, c.brk > .8 && V > 9 ? .22 : 0); c.smoke = (c.smoke || 0) + (burn - (c.smoke || 0)) * (1 - Math.exp(-dt / .07)); q.smoke = c.smoke; return q;
}
// ---- a driver made of numbers: used to test the road and to set the medal times ----
function robot(c, skill = 1) {
  const V = c.v, look = 4.5 + V * .42; let j = Math.min(ROUTE.n - 1, Math.round(c.s + look)); const k = ROUTE.k[Math.min(ROUTE.n - 1, Math.round(c.s + look * .9))], l = clamp(k * 26, -1.2, 1.2) + (c.aside || 0), tx = ROUTE.x[j] - Math.sin(ROUTE.th[j]) * l, tz = ROUTE.z[j] + Math.cos(ROUTE.th[j]) * l, dx = tx - c.x, dz = tz - c.z, h = c.v > 2 ? Math.atan2(c.vz, c.vx) : c.yaw, a = Math.atan2(Math.sin(Math.atan2(dz, dx) - h), Math.cos(Math.atan2(dz, dx) - h)), kap = 2 * Math.sin(a) / Math.hypot(dx, dz), lock = Math.min(.62, 2.88 * CARS.grip * 1.05 / Math.max(V * V, 1) + .17);
  let vt = 60; for (let d = 0; d < 110; d += 2) { const n = Math.min(ROUTE.n - 1, Math.round(c.s + d)), q = Math.abs(ROUTE.k[n]), vc = Math.sqrt(10.2 * skill / Math.max(q, .004)); vt = Math.min(vt, Math.sqrt(vc * vc + 2 * 8.5 * skill * Math.max(0, d - 3))); }
  return { steer: clamp(Math.atan(2.88 * kap * 1.15) / lock + kap * V * V / CARS.grip * .35, -1, 1), gas: V < vt - .3 ? 1 : V < vt ? .35 : 0, brake: V > vt + 1 ? clamp((V - vt) / 3) : 0, hand: 0, vt };
}
