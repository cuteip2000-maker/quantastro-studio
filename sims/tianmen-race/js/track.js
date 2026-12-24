// The race track: the whole of Tongtian Avenue as one line from the bottom gate to the Gate of Heaven, in one set of coordinates.
// x and z are metres on the map, y is metres above the start.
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
// one frame for everything, so the car can drive from bottom to top without a jump. P.to/from: map <-> game, P.h: survey height.
const HOLE = [458, 1072], STAIR = [352, 867], UPHILL = Math.atan2(HOLE[1] - STAIR[1], HOLE[0] - STAIR[0]), PLACE = {};
function frameAt(q, turn, y) { const c = Math.cos(turn), s = Math.sin(turn), P = { y, turn }; P.to = (x, z) => { x -= q.x; z -= q.z; return [x * c + z * s, z * c - x * s]; }; P.from = (x, z) => [q.x + x * c - z * s, q.z + z * c + x * s]; P.road = s2 => { const r = roadAt(s2), [x, z] = P.to(r.x, r.z); return { x, z, y: r.y - P.y, th: r.th - P.turn, k: r.k, s: s2 }; }; P.h = (x, z) => { const [a, b] = P.from(x, z); return mapH(a, b) - P.y; }; return P; }
PLACE.map = frameAt({ x: -90, z: -40 }, 0, roadAt(0).y);
PLACE.gate = frameAt(roadAt(10900), UPHILL + Math.PI / 2, roadAt(10900).y); // the plaza squared up with the stairway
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
const HZ = 60, GEAR_TOP = [12, 18, 25, 34, 46, 60];
// the drive is built in pieces of about a kilometre; only the one the truck is in gets drawn. Pieces meet inside tunnels or on straights.
const CUTS = [0, 1000, 1985, 2920, 3900, 4960, 6042, 7120, 8180, 9120, 10040, ROAD_LEN - 1];
// checkpoints: where each stage starts. at = metres from the bottom gate
const FINISH = 11108;
const STAGES = [
  { id: 's1', at: 6, end: 1960, name: '山腳隧道', note: '衝出隧道，最快的長彎' },
  { id: 's2', at: 1960, end: 3700, name: '石拱橋', note: '四座石橋，髮夾一個接一個' },
  { id: 's3', at: 3700, end: 5560, name: '往纜車站', note: '繞過熊貓，長直路衝進廣場' },
  { id: 's4', at: 5560, end: 7440, name: '掛壁公路', note: '穿過天門隧道，岩石壓在頭頂' },
  { id: 's5', at: 7440, end: 9360, name: '懸崖疊彎', note: '一邊岩壁，一邊深谷' },
  { id: 's6', at: 9360, end: FINISH, name: '天門洞', note: '迴旋橋、懸空棧道，終點在天門洞前' },
];
const FULL = { id: 'full', at: 6, end: FINISH, name: '全程挑戰', note: '從山下一路開到天門洞' };
