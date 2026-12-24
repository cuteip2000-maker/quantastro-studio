// The driver on foot at the start: he walks round the back of the truck out of the shadows and gets in on the left.
const ENTER = { from: 0, in: 4.4, door: t => smooth(2.75, 3.35, t) * (1 - smooth(4.55, 5.1, t)) };
function makeWalker() {
  const g = new THREE.Group(); let mv = null; // built when first needed
  const path = [[-7.4, -.2], [-5.2, -1.4], [-3.2, -1.95], [-.2, -1.92], [.35, -1.75]], L = [0]; for (let i = 1; i < path.length; i++) L.push(L[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const at = d => { let i = 0; d = clamp(d, 0, L[L.length - 1] - .001); while (d > L[i + 1]) i++; const k = (d - L[i]) / (L[i + 1] - L[i]), a = path[i], b = path[i + 1]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }, head = d => { const a = at(d - .5), b = at(d + .5); return -Math.atan2(b[1] - a[1], b[0] - a[0]); }, END = L[L.length - 1];
  return { g, update(t, q) {
    g.visible = t < ENTER.in; if (!g.visible) return; if (!mv) { mv = makeMover(); g.add(mv.g); }
    const T = clamp(t / 3.05), d = END * (T * (1.12 - .12 * T)), step = .72, ph = d / step, n = Math.floor(ph), f = ph - n, still = smooth(2.75, 3.05, t), yaw = head(d), foot = [0, 1].map(i => { const s = i ? 1 : -1, sw = (n & 1) === i; const a = Math.min(END, (n + (sw ? -.5 : .5)) * step), b = Math.min(END, (n + 1.5) * step), u = sw ? smooth(0, 1, f) : 0, p0 = at(Math.max(0, a)), p1 = at(b), h0 = head(Math.max(0, a)), x = lerp(p0[0], p1[0], u), z = lerp(p0[1], p1[1], u), w = .1; return { p: [x + Math.sin(h0) * w * s, .085 + (sw ? .1 * Math.sin(f * Math.PI) * (1 - still) : 0), z + Math.cos(h0) * w * s], yaw: h0, pitch: sw ? (.5 * Math.sin(Math.min(1, f * 1.6) * Math.PI) - .2 * smooth(.6, 1, f)) * (1 - still) : 0 }; });
    let hip = [...at(d), 0]; hip = [hip[0], .9 - .02 * Math.cos(ph * TAU) * (1 - still), hip[1]]; const c = Math.cos(yaw), s = Math.sin(yaw), to = (x, y, z) => [hip[0] + c * x + s * z, hip[1] + y, hip[2] - s * x + c * z], swing = Math.sin(ph * Math.PI) * .3 * (1 - still);
    let hand = [-1, 1].map(i => ({ p: to(.04 + swing * i, -.03 + Math.abs(swing) * .16, i * .27), flat: 0, dir: [c, 0, -s] })); const a = smooth(2.5, 2.9, t); if (a) { const D = 1.3 * ENTER.door(t); hand[1] = { p: vmix(hand[1].p, [.8 - .92 * Math.cos(D), .97, -.9 - .92 * Math.sin(D)], a), flat: 0, dir: [c, 0, -s] }; }
    let lean = .04, bend = .05, turn = yaw; const k = smooth(3.4, 4.3, t); if (k) { hip = vmix(hip, [-.1, .62, -.62], k); lean += .15 * k; bend += .55 * Math.sin(k * Math.PI); foot[1].p = vmix(foot[1].p, [.25, .4, -.6], smooth(3.3, 3.8, t)); foot[1].p[1] += .2 * Math.sin(smooth(3.3, 3.8, t) * Math.PI); foot[0].p = vmix(foot[0].p, [.2, .42, -.72], smooth(3.8, 4.3, t)); hand = hand.map((h, i) => ({ ...h, p: vmix(h.p, [.15, 1.05, i ? -.4 : -.75], k) })); }
    mv.pose({ hip, yaw: turn, lean, bend, foot, hand, look: .15 * Math.sin(t * 1.3), nod: .05, twist: -swing * .5, roll: 0 }); g.position.set(q.x, q.y, q.z); g.rotation.y = -q.yaw;
  } };
}
