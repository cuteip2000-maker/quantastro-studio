// The course: centre line from the map, heights from the survey, race features laid on top.
// s = metres along the course, d = metres to the rider's right of the centre line.
const COURSE = (() => {
  const L = GEO.line, n = L.x.length, th = new Float32Array(n), k = new Float32Array(n), cs = new Float32Array(n);
  const bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer;
  // ---- survey ground ----
  const G = GEO.near, H = new Uint16Array(bytes(G.h)), W = GEO.wood, wb = new Uint8Array(bytes(W.b));
  const survey = (x, z) => { let u = clamp((x - G.x0) / G.c, 0, G.nx - 1.001), v = clamp((z - G.z0) / G.c, 0, G.nz - 1.001); const i = u | 0, j = v | 0, a = j * G.nx + i; u -= i; v -= j; return G.base + G.unit * ((H[a] * (1 - u) + H[a + 1] * u) * (1 - v) + (H[a + G.nx] * (1 - u) + H[a + G.nx + 1] * u) * v); };
  const wood = (x, z) => { const i = Math.floor((x - G.x0) / W.c), j = Math.floor((z - G.z0) / W.c); if (i < 0 || j < 0 || i >= W.nx || j >= W.nz) return 0; const q = j * W.nx + i; return wb[q >> 3] >> (7 - (q & 7)) & 1; };
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); th[i] = Math.atan2(L.z[b] - L.z[a], L.x[b] - L.x[a]); }
  for (let i = 1; i < n; i++) { while (th[i] - th[i - 1] > Math.PI) th[i] -= TAU; while (th[i] - th[i - 1] < -Math.PI) th[i] += TAU; }
  const blur = (a, w) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0, t = 0; for (let j = -w; j <= w; j++) { const q = clamp(i + j, 0, n - 1), g = Math.exp(-j * j / (w * w * .3)); s += a[q] * g; t += g; } o[i] = s / t; } return o; };
  for (let i = 0; i < n; i++) k[i] = th[Math.min(n - 1, i + 1)] - th[Math.max(0, i - 1)]; for (let i = 1; i < n - 1; i++) k[i] /= 2;
  const K = blur(k, 4), KB = blur(k, 9);
  for (let i = 0; i < n; i++) { const c = Math.cos(th[i]), q = Math.sin(th[i]); cs[i] = clamp((survey(L.x[i] - q * 6, L.z[i] + c * 6) - survey(L.x[i] + q * 6, L.z[i] - c * 6)) / 12, -.42, .42); }
  const CS = blur(cs, 8);

  // ---- sections, in the order race reports describe them: [from, name, note, half width, share of hillside tilt kept, roughness] ----
  const SECTIONS = [
    { s: 0, name: '起點', note: '出發坡道、跳台與右彎土牆', hw: 2.7, off: .2, rough: 0 },
    { s: 192, name: '第一段側斜草坡', note: '路面往山谷傾，別重煞', hw: 3.4, off: .72, rough: .1 },
    { s: 306, name: '石頭區', note: '挑石頭少的線走', hw: 2.7, off: .3, rough: 1, kind: 'rock' },
    { s: 392, name: '第二段側斜草坡', note: '上半段最陡', hw: 3.4, off: .75, rough: .12 },
    { s: 566, name: '長左彎與草坡', note: '出涵洞後走外側', hw: 3.2, off: .3, rough: .1 },
    { s: 625, name: '樹樁區', note: '樹根多，出口速度決定後面', hw: 2.6, off: .3, rough: .85, kind: 'root', stumps: 1 },
    { s: 812, name: 'Motorway', note: '全場最快，連續跳台', hw: 2.9, off: .08, rough: 0 },
    { s: 1440, name: '木造彎牆', note: '貼著木牆過彎', hw: 2.5, off: .05, rough: 0 },
    { s: 1505, name: '下段森林', note: '樹根和急彎', hw: 2.3, off: .22, rough: .9, kind: 'root' },
    { s: 1772, name: "Vali's Hell", note: '又陡又急，先減速', hw: 2.2, off: .15, rough: .55, kind: 'rock' },
    { s: 1884, name: '粗樹根', note: '跳過樹根', hw: 2.3, off: .2, rough: .9, kind: 'root' },
    { s: 1978, name: 'Monster Gap', note: '飛出森林的大跳台', hw: 2.7, off: .05, rough: 0 },
    { s: 2036, name: '終點直線', note: '全力踩到底', hw: 3.3, off: .1, rough: 0 }];
  const FIN = 2168, secAt = s => { let i = SECTIONS.length - 1; while (i > 0 && SECTIONS[i].s > s) i--; return i; };
  const field = key => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = SECTIONS[secAt(i)][key] || 0; return blur(a, 6); };
  const HW = field('hw'), OFF = field('off'), RG = new Float32Array(n);
  for (let i = 0; i < n; i++) { const q = SECTIONS[secAt(i)], e = secAt(i) < SECTIONS.length - 1 ? SECTIONS[secAt(i) + 1].s : n; RG[i] = q.rough * smooth(q.s, q.s + 9, i) * (1 - smooth(e - 9, e, i)); }

  // ---- shaped earth: [kind, lip position, ...] ----
  const JUMPS = [
    { s: 47, up: 5, flat: 5, down: 6, h: .8 }, { s: 99, up: 5, flat: 8, down: 8, h: 1.05, road: 1 }, { s: 181, up: 5, flat: 8, down: 9, h: 1.0, road: 1 },
    { s: 603, up: 10, drop: 1, h: .8 }, { s: 793, up: 6, flat: 7, down: 8, h: 1.0 },
    { s: 868, up: 6, flat: 9, down: 9, h: 1.15 }, { s: 926, up: 6, gap: 11, down: 10, h: 1.25 }, { s: 1002, up: 6.5, flat: 11, down: 10, h: 1.35 }, { s: 1068, up: 6.5, gap: 12, down: 11, h: 1.35 },
    { s: 1127, up: 6, flat: 11, down: 10, h: 1.25, road: 1 }, { s: 1196, up: 6.5, flat: 12, down: 11, h: 1.45 }, { s: 1262, up: 6, gap: 11, down: 10, h: 1.25 }, { s: 1326, up: 6, flat: 10, down: 10, h: 1.2 }, { s: 1390, up: 5, flat: 8, down: 9, h: .95 },
    { s: 1546, up: 9, drop: 1, h: .75 }, { s: 1577, up: 9, drop: 1, h: .7 }, { s: 1725, up: 11, drop: 1, h: .85 },
    { s: 1820, up: 10, drop: 1, h: 1.05 }, { s: 1845, up: 9, drop: 1, h: 1.0 }, { s: 1925, up: 5, flat: 4, down: 6, h: .65 },
    { s: 1994, up: 6.5, gap: 11.5, down: 15, h: 1.3, big: 1 }, { s: 2063, up: 5.5, flat: 8, down: 9, h: 1.0 }, { s: 2112, up: 6, flat: 9, down: 9, h: 1.15 }];
  const TUNNELS = [{ s: 384 }, { s: 537 }], ROADX = [105, 187, 1132];
  const shape = (q, s) => { const a = s - (q.s - q.up); if (a < 0) return 0; if (a < q.up) return q.h * (q.drop ? smooth(0, 1, a / q.up * .5) * 2 : Math.pow(a / q.up, 1.65)); let b = s - q.s; if (q.drop) return q.h * clamp(1 - b / .55);
    if (q.gap) { if (b < q.gap) { const f = Math.max(clamp(1 - b / .7), smooth(q.gap - 5, q.gap, b) * .92); return q.h * f - .35 * Math.sin(Math.PI * clamp(b / q.gap)); } b -= q.gap; return q.h * .92 * (1 - smooth(0, 1, b / q.down)); }
    if (b < q.flat) return q.h * lerp(1, .9, clamp(b / q.flat)); b -= q.flat; return b < q.down ? q.h * .9 * (1 - smooth(0, 1, b / q.down)) : 0; };
  const EX = new Float32Array(n * 4 + 1), TUN = new Float32Array(n); // extra height every 25 cm
  for (let i = 0; i < EX.length; i++) { const s = i / 4; let e = 0; for (const q of JUMPS) e += shape(q, s); for (const t of TUNNELS) e -= 2.5 * (1 - smooth(3.5, 19, Math.abs(s - t.s))); e += 1.7 * (1 - smooth(4, 15, s)); EX[i] = e; }
  for (let i = 0; i < n; i++) for (const t of TUNNELS) TUN[i] = Math.max(TUN[i], 1 - smooth(5, 15, Math.abs(i - t.s)));
  const at = (A, s) => { s = clamp(s, 0, n - 1.001); const i = s | 0, f = s - i; return A[i] + (A[i + 1] - A[i]) * f; };
  const extra = s => { s = clamp(s, 0, n - 1.01) * 4; const i = s | 0; return EX[i] + (EX[i + 1] - EX[i]) * (s - i); };
  const berm = (s, d) => { const q = at(KB, s), o = -Math.sign(q) * d, w = at(HW, s), m = smooth(.025, .11, Math.abs(q)); if (!m) return 0; const u = clamp((o + w * .45) / (w * 1.45), 0, 1.25); return m * 1.45 * u * u; };
  const bed = (s, d) => at(L.y, s) + extra(s) + d * at(CS, s) * at(OFF, s) + berm(s, d); // height of the riding surface
  // how much stone or root there is at a spot, 0 to 1; the same pattern places the visible rocks and roots
  const lump = (s, d) => smooth(.44, .66, noise3(s * .23, 3.3, d * .75 + 40));
  const rough = (s, d) => at(RG, s) * lump(s, d);

  // ---- nearest points ----
  const cell = 8, map = new Map(), key = (i, j) => i * 4096 + j; for (let i = 0; i < n; i++) { const q = key(Math.floor(L.x[i] / cell) + 999, Math.floor(L.z[i] / cell) + 999); (map.get(q) || map.set(q, []).get(q)).push(i); }
  const project = (i, x, z) => { let s = i; for (let r = 0; r < 2; r++) { const j = clamp(Math.floor(s), 0, n - 2), ax = L.x[j], az = L.z[j], ux = L.x[j + 1] - ax, uz = L.z[j + 1] - az, t = ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz); s = clamp(j + (r ? clamp(t) : t), 0, n - 1.001); } const X = at(L.x, s), Z = at(L.z, s), a = at(th, s), d = -(x - X) * Math.sin(a) + (z - Z) * Math.cos(a), r = Math.hypot(x - X, z - Z); return { s, d: r > Math.abs(d) + .3 ? Math.sign(d || 1) * r : d, r }; };
  const legs = (x, z, R = 14) => { const c = []; const I = Math.floor(x / cell) + 999, J = Math.floor(z / cell) + 999, m = Math.ceil(R / cell); for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) { const q = map.get(key(I + a, J + b)); if (q) for (const i of q) { const D = (L.x[i] - x) ** 2 + (L.z[i] - z) ** 2; if (D < R * R) c.push([i, D]); } } c.sort((a, b) => a[0] - b[0]); const out = []; let best = null, prev = -99; for (const q of c) { if (q[0] - prev > 9) { if (best) out.push(best); best = q; } else if (q[1] < best[1]) best = q; prev = q[0]; } if (best) out.push(best); return out.map(q => project(q[0], x, z)); };
  const locate = (x, z, hint) => { if (hint !== undefined) { let b = 0, m = 1e9; for (let i = Math.max(0, (hint | 0) - 14), e = Math.min(n, (hint | 0) + 22); i < e; i++) { const D = (L.x[i] - x) ** 2 + (L.z[i] - z) ** 2; if (D < m) { m = D; b = i; } } return project(b, x, z); } let b = 0, m = 1e9; for (let i = 0; i < n; i++) { const D = (L.x[i] - x) ** 2 + (L.z[i] - z) ** 2; if (D < m) { m = D; b = i; } } return project(b, x, z); };
  // ---- the ground everyone uses. info gets [metres outside the riding surface, s, d] of the nearest stretch ----
  const lumpy = (x, z) => (fbm(x * .11, 2, z * .11, 3) - .5) * .9 + (fbm(x * .5, 7, z * .5, 2) - .5) * .16;
  const raw = (x, z, info) => { const g = survey(x, z) + lumpy(x, z), q = legs(x, z); let K = 0, sw = 0, sh = 0, E = 99, S = 0, D = 0; for (const p of q) { const w = at(HW, p.s) + .7, e = Math.max(0, p.r - w), tn = at(TUN, p.s), reach = lerp(6.5, 1.3, tn), k = 1 - smooth(0, 1, e / reach); if (p.r - w < E) { E = p.r - w; S = p.s; D = p.d; } if (k <= 0) continue; const h = bed(p.s, clamp(p.d, -w, w)), a = k * k / (e * e + .04); K = Math.max(K, k); sw += a; sh += a * h; } if (info) { info[0] = E; info[1] = S; info[2] = D; } return sw ? lerp(g, sh / sw, K) : g; };
  return { n, x: L.x, z: L.z, y: L.y, th, k: K, HW, RG, TUN, SECTIONS, JUMPS, TUNNELS, ROADX, FIN, START: 5, SPLITS: [384, 812, 1440, 1978], at, secAt, bed, rough, lump, locate, legs, raw, survey, wood, extra, bytes };
})();

// ---- fine ground tiles round the course: the mesh and the wheels share the same numbers ----
const TILE = 20, TN = 40, TS = TILE / TN;
const GROUND = (() => {
  const tiles = new Map(), C = COURSE, key = (i, j) => i * 8192 + j;
  const build = () => { for (let i = 0; i < C.n; i += 4) for (let a = -26; a <= 26; a += 13) for (let b = -26; b <= 26; b += 13) { const I = Math.floor((C.x[i] + a) / TILE), J = Math.floor((C.z[i] + b) / TILE), q = key(I + 999, J + 999); if (tiles.has(q)) continue; tiles.set(q, { i: I, j: J, x: I * TILE, z: J * TILE, h: null }); } };
  const fill = t => { const m = TN + 3, h = t.h = new Float32Array(m * m), A = t.a = new Float32Array(m * m * 3), f = [0, 0, 0]; for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const q = j * m + i; h[q] = C.raw(t.x + (i - 1) * TS, t.z + (j - 1) * TS, f); A[q * 3] = f[0]; A[q * 3 + 1] = f[1]; A[q * 3 + 2] = f[2]; } };
  const get = (x, z) => { const t = tiles.get(key(Math.floor(x / TILE) + 999, Math.floor(z / TILE) + 999)); if (!t) return C.survey(x, z); if (!t.h) fill(t); let u = (x - t.x) / TS + 1, v = (z - t.z) / TS + 1; const i = u | 0, j = v | 0, a = j * (TN + 3) + i, h = t.h; u -= i; v -= j; // same diagonal as the mesh
    return u + v <= 1 ? h[a] + (h[a + 1] - h[a]) * u + (h[a + TN + 3] - h[a]) * v : h[a + TN + 4] + (h[a + TN + 3] - h[a + TN + 4]) * (1 - u) + (h[a + 1] - h[a + TN + 4]) * (1 - v); };
  return { tiles, build, fill, get, has: (x, z) => tiles.has(key(Math.floor(x / TILE) + 999, Math.floor(z / TILE) + 999)) };
})();
