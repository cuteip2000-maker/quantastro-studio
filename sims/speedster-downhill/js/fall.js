// A real fall: the rider becomes a jointed figure and the bike a loose rigid body, each with its own knocks and bounces.
// Points of the figure: hips, shoulders, head, elbows, wrists, knees, ankles (left, then right).
const PT = { pL: 0, pR: 1, sL: 2, sR: 3, hd: 4, eL: 5, eR: 6, wL: 7, wR: 8, kL: 9, kR: 10, aL: 11, aR: 12 };
const PR = [.13, .13, .12, .12, .15, .06, .06, .05, .05, .08, .08, .07, .07], PM = [.07, .07, .1, .1, .2, .35, .35, .5, .5, .2, .2, .4, .4]; // radius, 1 / share of mass
class Fall {
  // P: the 13 joints in world axes at the moment of the crash; M: the bike's matrix
  constructor(ride, P, M) {
    const K = ride.kind, g = ride.side, v = new V3(ride.vx, ride.vy, ride.vz), sp = ride.v, f = new V3(Math.cos(ride.yaw), 0, Math.sin(ride.yaw)), r = new V3(-f.z, 0, f.x), up = new V3(0, 1, 0), rnd = () => Math.random() - .5;
    this.ride = ride; this.t = 0; this.p = P.map(p => p.clone()); this.hits = 0;
    // rider: thrown speed (m/s) and spin (rad/s) for each way of falling. Spin about r is nose down when negative.
    const T = { low: [f.clone().multiplyScalar(-.04 * sp).addScaledVector(up, .2).addScaledVector(r, g * .8), f.clone().multiplyScalar(g * 2.2)], endo: [up.clone().multiplyScalar(1.9), r.clone().multiplyScalar(-4.6)], bar: [f.clone().multiplyScalar(-.1 * sp).addScaledVector(up, 1.3).addScaledVector(r, g * .5), r.clone().multiplyScalar(-3).addScaledVector(up, -g * 2.5)], land: [up.clone().multiplyScalar(1.7).addScaledVector(r, g * 1.1), r.clone().multiplyScalar(-2.6).addScaledVector(f, g * 1.6)], hit: [f.clone().multiplyScalar(-.45 * sp).addScaledVector(up, 1.4), r.clone().multiplyScalar(-4).addScaledVector(up, rnd() * 4)] }[K] || [new V3(), new V3()];
    const c = new V3(); this.p.forEach(p => c.addScaledVector(p, 1 / 13)); const w = T[1].addScaledVector(up, rnd() * 1.5); this.v = this.p.map(p => v.clone().add(T[0]).add(w.clone().cross(p.clone().sub(c))));
    // rods [a, b, length, how hard]; short ropes stop joints from folding through the body, weak ones let him curl up
    const L = (a, b, k = 1) => [PT[a], PT[b], this.p[PT[a]].distanceTo(this.p[PT[b]]), k]; this.rods = [L('pL', 'pR'), L('sL', 'sR'), L('pL', 'sL'), L('pR', 'sR'), L('pL', 'sR'), L('pR', 'sL'), L('hd', 'sL'), L('hd', 'sR'), L('hd', 'pL', .35), L('hd', 'pR', .35)]; for (const s of 'LR') this.rods.push(L('s' + s, 'e' + s), L('e' + s, 'w' + s), L('p' + s, 'k' + s), L('k' + s, 'a' + s));
    this.min = []; for (const s of 'LR') this.min.push([PT['w' + s], PT['s' + s], .24], [PT['a' + s], PT['p' + s], .36], [PT['k' + s], PT['s' + s], .3], [PT['w' + s], PT.hd, .24], [PT['k' + s], PT.hd, .3], [PT['e' + s], PT['p' + s], .2]); this.min.push([PT.kL, PT.kR, .17], [PT.aL, PT.aR, .16], [PT.wL, PT.wR, .12]);
    this.curl = []; for (const s of 'LR') this.curl.push([PT['w' + s], PT.hd, .32], [PT['k' + s], PT['s' + s], .5], [PT['a' + s], PT['p' + s], .55]);
    // bike
    const q = new THREE.Quaternion(), s1 = new V3(); this.x = new V3(); M.decompose(this.x, q, s1); this.q = q; this.com = new V3(0, .52, 0); this.x.add(this.com.clone().applyQuaternion(q)); const B = { low: [f.clone().multiplyScalar(-.02 * sp).addScaledVector(up, .5).addScaledVector(r, g * .4), [g * 3.4, 0, .4]], endo: [f.clone().multiplyScalar(-.25 * sp).addScaledVector(up, 1.6), [rnd() * 2, rnd(), -6]], bar: [f.clone().multiplyScalar(-.5 * sp).addScaledVector(up, 1.1).addScaledVector(r, -g * 1), [g * 3, -g * 5.5, -2]], land: [f.clone().multiplyScalar(-.08 * sp).addScaledVector(up, 2.5).addScaledVector(r, -g * .9), [-g * 2.4, rnd() * 2, ride.tip < 0 ? 2.6 : -2.6]], hit: [f.clone().multiplyScalar(-1.15 * sp).addScaledVector(up, 1.2), [rnd() * 3, rnd() * 4, -4]] }[K] || [new V3(), [0, 0, 0]];
    this.bv = v.clone().add(B[0]); this.bw = new V3(...B[1]).applyQuaternion(q); // spin in world axes
    this.rough = 0; this.M = new THREE.Matrix4(); this.sus = [0, 0, 0, 0]; this.sq = [0, 0]; this.out();
  }
  static ground(x, z, n) { const e = .25, h = GROUND.get(x, z); n.set(GROUND.get(x - e, z) - GROUND.get(x + e, z), 2 * e, GROUND.get(x, z - e) - GROUND.get(x, z + e)).normalize(); return h; }
  step(dt) {
    this.t += dt; if (this.rise) this.rise.step(dt); else { for (let i = 0; i < 2; i++) { this.body(dt / 2); this.bike(dt / 2); } this.still = this.v.every(v => v.lengthSq() < .8) && this.bv.lengthSq() < .5 && this.bw.lengthSq() < 1.5 ? (this.still || 0) + dt : 0; if (this.t > 1.5 && (this.still > .25 || this.t > 3.4)) { this.rise = new Rise(this); this.s0 = this.ride.s; } }
    this.out();
  }
  get done() { return this.rise ? this.rise.done : false; }
  body(dt) {
    const p = this.p, v = this.v, n = Fall.n || (Fall.n = new V3()), d = Fall.d || (Fall.d = new V3()), old = p.map(q => q.clone()); for (let i = 0; i < 13; i++) { v[i].y -= GR * dt; v[i].multiplyScalar(1 - .12 * dt); p[i].addScaledVector(v[i], dt); }
    const pull = (a, b, L, k) => { d.subVectors(p[b], p[a]); const l = d.length() || 1e-6, m = (l - L) / l * k / (PM[a] + PM[b]); p[a].addScaledVector(d, m * PM[a]); p[b].addScaledVector(d, -m * PM[b]); };
    for (const [a, b, L] of this.curl) if (p[a].distanceTo(p[b]) > L) pull(a, b, L, .006);
    const touch = []; for (let it = 0; it < 7; it++) { for (const [a, b, L, k] of this.rods) pull(a, b, L, k); for (const [a, b, L] of this.min) if (p[a].distanceTo(p[b]) < L) pull(a, b, L, .6); if (it > 3) for (let i = 0; i < 13; i++) { const h = Fall.ground(p[i].x, p[i].z, n), pen = PR[i] - (p[i].y - h) * n.y; if (pen > 0) { p[i].addScaledVector(n, pen); touch[i] = n.clone(); } } }
    for (let i = 0; i < 13; i++) { const o = SOLID.hit(p[i].x, p[i].z, PR[i]); if (o) { d.set(p[i].x - o[0], 0, p[i].z - o[1]); const l = d.length() || 1; p[i].addScaledVector(d, (o[2] + PR[i] - l) / l); } }
    let hard = 0; for (let i = 0; i < 13; i++) { const u = d.subVectors(p[i], old[i]).divideScalar(dt), was = v[i].dot(n); if (touch[i]) { const N = touch[i], vn = v[i].dot(N), un = u.dot(N); if (vn < -2.5) hard = Math.max(hard, -vn); u.addScaledVector(N, -un); const s = u.length(), mu = .74; u.multiplyScalar(Math.max(0, 1 - mu * (GR * dt * 1.6 + Math.max(0, -vn) * .3) / Math.max(s, .01))); u.addScaledVector(N, vn < -1.4 ? -vn * .24 : Math.max(0, un * .0)); } v[i].copy(u); const s = v[i].length(); if (s > 26) v[i].multiplyScalar(26 / s); }
    if (hard > 3 && this.t - (this.last || -1) > .16) { this.last = this.t; this.hits++; this.ride.events.push('thud'); this.ride.land = hard; }
  }
  bike(dt) {
    const x = this.x, v = this.bv, w = this.bw, q = this.q, n = Fall.m || (Fall.m = new V3()), I = [1 / .95, 1 / 2.1, 1 / 2.5], im = 1 / 17, iq = q.clone().invert(); v.y -= GR * dt; v.multiplyScalar(1 - .08 * dt); w.multiplyScalar(1 - .35 * dt); x.addScaledVector(v, dt); { const a = w.length() * dt; if (a > 1e-7) q.premultiply(new THREE.Quaternion().setFromAxisAngle(w.clone().normalize(), a)).normalize(); }
    const inv = u => { const a = u.clone().applyQuaternion(iq); a.set(a.x * I[0], a.y * I[1], a.z * I[2]); return a.applyQuaternion(q); }, ax = new V3(0, 0, 1).applyQuaternion(q), fw = new V3(1, 0, 0).applyQuaternion(q), C = [];
    for (const [a, k] of [[FRONT, 0], [[-.6, .37], 1]]) { const c = new V3(a[0], a[1], 0).sub(this.com).applyQuaternion(q), d = new V3(0, -1, 0).addScaledVector(ax, ax.y); if (d.lengthSq() > 1e-4) d.normalize(); C.push([c.addScaledVector(d, .366), 1, k]); }
    for (const [a, b, c] of [[.33, 1.0, .39], [.33, 1.0, -.39], [-.30, .87, 0], [-.13, .345, .19], [-.13, .345, -.19], [.42, .9, 0], [-.68, .37, .07], [-.68, .37, -.07]]) C.push([new V3(a, b, c).sub(this.com).applyQuaternion(q), 0, 0]);
    let deep = 0, dn = null; for (const [r, tyre, k] of C) { const X = x.x + r.x, Z = x.z + r.z, h = Fall.ground(X, Z, n), pen = (h - x.y - r.y) * n.y; if (pen <= 0) continue; if (pen > deep) { deep = pen; dn = n.clone(); } const u = v.clone().add(w.clone().cross(r)), vn = u.dot(n); if (vn >= 0) continue; const push = (N, j) => { v.addScaledVector(N, j * im); w.add(inv(r.clone().cross(N)).multiplyScalar(j)); }, kk = N => 1 / (im + inv(r.clone().cross(N)).cross(r).dot(N)), e = vn < -.8 ? tyre ? .56 : .26 : 0, j = -(1 + e) * vn * kk(n); push(n, j); if (tyre) this.sus[k + 2] += -vn * .5; if (vn < -2.2 && this.t - (this.rl || -1) > .14) { this.rl = this.t; this.ride.events.push('clank'); this.ride.land = -vn; }
      u.addScaledVector(n, -vn); if (tyre) { const al = fw.clone().addScaledVector(n, -fw.dot(n)).normalize(), s = u.dot(al), up = 1 - Math.abs(ax.y); u.addScaledVector(al, -s * .96 * up); } const s = u.length(); if (s > .02) { u.divideScalar(s); push(u, -Math.min(s * kk(u), .75 * j)); } }
    if (deep > .004) x.addScaledVector(dn, (deep - .004) * .5); const o = SOLID.hit(x.x, x.z, .35); if (o) { const d = new V3(x.x - o[0], 0, x.z - o[1]).normalize(), vn = v.dot(d); if (vn < 0) { v.addScaledVector(d, -1.35 * vn); w.y += (Math.random() - .5) * 3; } x.addScaledVector(d, .02); } if (w.length() > 14) w.multiplyScalar(14 / w.length());
    for (const k of [0, 1]) { const s = this.sus; s[k + 2] += (-s[k] * 260 - s[k + 2] * 13) * dt; s[k] = clamp(s[k] + s[k + 2] * dt, -.03, .16); }
  }
  out() { const r = this.ride, p = this.p; r.x = (p[0].x + p[1].x + p[2].x + p[3].x) / 4; r.z = (p[0].z + p[1].z + p[2].z + p[3].z) / 4; const g = GROUND.get(r.x, r.z); r.y = Math.max(g, (p[0].y + p[2].y) / 2 - .75); const v = this.v[0]; r.vx = v.x; r.vy = v.y; r.vz = v.z; r.v = Math.hypot(v.x, v.z); r.shake *= .985; const l = COURSE.locate(r.x, r.z, r.s); r.s = l.s; r.d = l.d; this.place(); }
  place() { this.M.compose(this.x.clone().sub(this.com.clone().applyQuaternion(this.q)), this.q, new V3(1, 1, 1)); }
}
