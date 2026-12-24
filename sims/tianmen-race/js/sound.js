// Engine and tyre sound, built from the physics of a twin-turbocharged V6 rather than from plain tones.
// Each loop holds a whole number of engine cycles: six exhaust pulses per two turns, uneven in strength
// and spacing (three from each bank, each bank with its own turbo and pipe), sent through resonating exhaust pipes.
const ENGINE_RPM = [1150, 2200, 3200, 4300, 5400, 6500, 7700];
function engineLoop(rpm, load, sr, seed) {
  const r = rng(seed), cycles = Math.max(8, Math.round(1.5 * rpm / 120)), N = Math.round(cycles * 120 / rpm * sr), cyc = N / cycles, x = new Float32Array(N), y = new Float32Array(N);
  const g = (a, b) => a + (b - a) * load, late = .0007 * sr, gains = [1, .87, .95, .9, .98, .84], spread = [0, late, -.15 * late, late * .85, .1 * late, late * 1.1];
  for (let c = 0; c < cycles; c++) for (let k = 0; k < 6; k++) {
    const miss = load < .5 && r() < .16 ? .25 : 1, amp = gains[k] * (1 + (r() - .5) * g(.7, .25)) * miss, at = (c + k / 6 + (r() - .5) * .007) * cyc + spread[k], fast = sr * g(.0008, .00034), slow = Math.min(cyc * .085, sr * .0021), len = Math.min(cyc * .9, sr * .03) | 0, i0 = Math.floor(at), fr = at - i0; let nz = 0;
    for (let i = 0; i < len; i++) { const u = i - fr; if (u < 0) continue; const A = u / fast * Math.exp(1 - u / fast), B = u / slow * Math.exp(1 - u / slow), C = u / (slow * 2.6) * Math.exp(1 - u / (slow * 2.6)); nz += ((r() * 2 - 1) - nz) * g(.35, .72); x[(((i0 + i) % N) + N) % N] += amp * (A * g(.35, 1) + B * .85 - C * .62 + nz * (B * g(.3, .75) + C * .22)); }
  }
  // pipe: two reflecting lengths, each reflection darker than the last. Two laps settle the loop.
  const d1 = Math.round(sr * .0112), d2 = Math.round(sr * .0037), b1 = new Float32Array(d1), b2 = new Float32Array(d2); let l1 = 0, l2 = 0, p1 = 0, p2 = 0, hp = 0, hx = 0;
  const peak = (f, q, db) => { const A = Math.pow(10, db / 40), w = TAU * f / sr, al = Math.sin(w) / 2 / q, a0 = 1 + al / A, c = { b0: (1 + al * A) / a0, b1: -2 * Math.cos(w) / a0, b2: (1 - al * A) / a0, a2: (1 - al / A) / a0, x1: 0, x2: 0, y1: 0, y2: 0 }; return v => { const o = c.b0 * v + c.b1 * c.x1 + c.b2 * c.x2 - c.b1 * c.y1 - c.a2 * c.y2; c.x2 = c.x1; c.x1 = v; c.y2 = c.y1; c.y1 = o; return o; }; };
  const eq = [peak(82, .9, 6), peak(215, 1.1, 4.5), peak(520, 1.3, g(1, 4.5)), peak(1150, 1.2, g(-2, 4.5)), peak(3100, 1, g(-9, 3)), peak(8000, .6, -9)], drive = g(1.1, 2.1), lpK = g(.22, .62); let lp = 0;
  for (let lap = 0; lap < 2; lap++) for (let i = 0; i < N; i++) {
    l1 += (b1[p1] - l1) * .42; l2 += (b2[p2] - l2) * .6; const v = x[i] - l1 * .5 - l2 * .34; b1[p1] = v; b2[p2] = x[i] * .7 - l2 * .3; p1 = (p1 + 1) % d1; p2 = (p2 + 1) % d2;
    hp = .9945 * (hp + v - hx); hx = v; let o = hp; for (const f of eq) o = f(o); o = Math.tanh(o * drive * .55) + .12 * o; lp += (o - lp) * lpK; y[i] = lp;
  }
  let s = 0; for (const v of y) s += v * v; s = .2 / Math.sqrt(s / N); for (let i = 0; i < N; i++) y[i] *= s; return y;
}
// makes a loop seamless by folding its tail over its start, then levels it
function closeLoop(x, N, rms) { const X = x.length - N, y = new Float32Array(N); let s = 0; for (let i = 0; i < N; i++) { y[i] = i < X ? x[i] * Math.sqrt(i / X) + x[N + i] * Math.sqrt(1 - i / X) : x[i]; s += y[i] * y[i]; } s = rms / Math.sqrt(s / N); for (let i = 0; i < N; i++) y[i] = Math.tanh(y[i] * s * 1.2) / 1.2; return y; }
// rubber dragged over asphalt. voice 1: the howl of tread blocks sticking and slipping; voice 0: the gritty scrape underneath
function tyreLoop(sr, howl, f0, seed) {
  const r = rng(seed), N = sr * 5 | 0, n = N + (sr * .25 | 0), x = new Float32Array(n), knots = Array.from({ length: 90 }, () => r()), at = (i, k) => { const u = i / sr * k, j = u | 0, f = u - j, h = f * f * (3 - 2 * f); return lerp(knots[j % 90], knots[(j + 1) % 90], h); };
  if (howl) { let ph = 0, jit = 0, l1 = 0, l2 = 0, grab = 0; for (let i = 0; i < n; i++) { jit += ((r() - .5) - jit) * .02; const f = f0 * (1 + .2 * (at(i, 2.3) - .5) + .07 * (at(i + 9999, 11) - .5) + jit * .9), rough = .55 + .45 * at(i * 1.7, 34); ph += f / sr; const p = ph - Math.floor(ph); // sticks (ramp), then lets go (snap back)
      const saw = p < .78 ? p / .78 * 2 - 1 : 1 - (p - .78) / .22 * 2; grab = saw * rough * (.35 + .9 * at(i + 5000, 5.5)); const nz = (r() - .5) * (1 - Math.abs(saw)) * 1.3; l1 += (grab + nz - l1) * .62; l2 += (l1 - l2) * .035; x[i] = l1 - l2; } }
  else { let a = 0, b = 0, c = 0, d = 0, g = 0; for (let i = 0; i < n; i++) { const w = r() * 2 - 1; if (r() < 420 / sr) g = .6 + r() * 1.7; g *= 1 - 95 / sr; a += (w - a) * .16; b += (a - b) * .022; c += (w - c) * .05; d += (c - d) * .012; const judder = .72 + .28 * Math.sin(TAU * 47 * i / sr + 5 * at(i, 3)); x[i] = ((a - b) * (.45 + g) + (c - d) * 1.7) * judder * (.7 + .6 * at(i, 7)); } }
  return closeLoop(x, N, .2);
}
function makeSound(A) {
  const G = v => { const g = A.createGain(); g.gain.value = v; return g; }, F = (type, f, Q = .7, gain = 0) => { const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; b.gain.value = gain; return b; }, link = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[0]; };
  const buf = d => { const b = A.createBuffer(1, d.length, A.sampleRate); b.copyToChannel(d, 0); return b; }, loop = b => { const s = A.createBufferSource(); s.buffer = b; s.loop = true; return s; };
  const out = G(0), comp = A.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .16; const lim = A.createDynamicsCompressor(); lim.threshold.value = -5; lim.ratio.value = 20; lim.knee.value = 0; lim.attack.value = .001; lim.release.value = .08; link(comp, out, lim, A.destination);
  // air: far engines lose their top end; a short outdoor echo adds space
  const air = F('lowpass', 9000, .5), cabin = F('peaking', 135, 1.1, 0), bus = G(1), ir = new Float32Array(A.sampleRate * .9 | 0), ri = rng(4); let q0 = 0; for (let i = 0; i < ir.length; i++) { const s = i / A.sampleRate; q0 += ((ri() * 2 - 1) - q0) * .3; ir[i] = q0 * Math.exp(-s * 7) * (s < .018 ? 0 : 1) * .9; } for (const [s, v] of [[.031, .5], [.047, -.35], [.083, .28], [.131, -.2]]) ir[s * A.sampleRate | 0] += v; const echo = A.createConvolver(); echo.normalize = true; echo.buffer = buf(ir); const wet = G(.3); link(bus, air, cabin, comp); link(air, echo, wet, comp);
  // inside a tunnel: long dense echo off stone, darker with every bounce
  const hr = new Float32Array(A.sampleRate * 2.6 | 0), rh = rng(12); let h0 = 0; for (let i = 0; i < hr.length; i++) { const s = i / A.sampleRate, k = .5 * Math.exp(-s * 1.5) + .05; h0 += ((rh() * 2 - 1) - h0) * k; hr[i] = h0 * Math.exp(-s * 2.1) * Math.min(1, s / .012); } for (const [s, v] of [[.012, .5], [.021, .42], [.034, -.36], [.052, .3]]) hr[s * A.sampleRate | 0] += v; const tunnelRoom = A.createConvolver(); tunnelRoom.normalize = true; tunnelRoom.buffer = buf(hr); const hallG = G(0); link(air, tunnelRoom, hallG, comp);
  const eng = G(1); eng.connect(bus); const layers = ENGINE_RPM.map((rpm, i) => [0, 1].map(on => { const s = loop(buf(engineLoop(rpm, on, A.sampleRate, 31 + i * 2 + on))), g = G(0); link(s, g, eng); return { s, g }; })); const t0 = A.currentTime + .05; layers.flat().forEach(l => l.s.start(t0));
  const rn = rng(8), nd = new Float32Array(A.sampleRate * 3 | 0); for (let i = 0; i < nd.length; i++) nd[i] = rn() * 2 - 1; const nb = buf(nd), noise = (...f) => { const s = loop(nb), g = G(0); link(s, ...f, g, bus); s.start(0, rn() * 2.5); return { g: g.gain, f }; };
  const hiss = noise(F('bandpass', 5200, 1.6)), whistle = noise(F('bandpass', 7000, 38), F('bandpass', 7000, 20)), wind = noise(F('lowpass', 420, .5)), spray = noise(F('highpass', 1600, .4));
  const play = (d, to, ...f) => { const l = loop(buf(d)), g = G(0); link(l, ...f, g, to); l.start(); return { g: g.gain, r: l.playbackRate, f }; }, sr = A.sampleRate, howl = [play(tyreLoop(sr, 1, 760, 5), bus, F('peaking', 1500, 1, 4)), play(tyreLoop(sr, 1, 905, 6), bus, F('peaking', 1900, 1, 4))], scrape = play(tyreLoop(sr, 0, 0, 7), bus, F('peaking', 650, .8, 3));
  const tone = (type, lpf) => { const o = A.createOscillator(), g = G(0); o.type = type; link(o, F('lowpass', lpf), g, bus); o.start(); return { f: o.frequency, g: g.gain }; }, gear1 = tone('triangle', 5000), gear2 = tone('sine', 7000);
  // one unburnt-fuel bang in the exhaust
  const popData = Array.from({ length: 5 }, (_, n) => { const r = rng(90 + n), L = A.sampleRate * .09 | 0, d = new Float32Array(L); let l = 0, m = 0; for (let i = 0; i < L; i++) { const s = i / A.sampleRate; l += ((r() * 2 - 1) - l) * .38; m += (l - m) * .12; d[i] = (l * Math.exp(-s * 95) + m * 2.2 * Math.exp(-s * 45) + Math.sin(TAU * (150 - s * 500) * s) * .5 * Math.exp(-s * 60)) * Math.min(1, i / 12); } return buf(d); });
  const shot = (b, gain, rate, when = 0, ...f) => { const s = A.createBufferSource(), g = G(gain); s.buffer = b; s.playbackRate.value = rate; link(s, ...f, g, bus); s.start(A.currentTime + when); return s; };
  const pop = (v, when) => shot(popData[Math.random() * 5 | 0], v, .75 + Math.random() * .5, when);
  const blowOff = v => { const s = A.createBufferSource(), f = F('bandpass', 4200, 1.3), g = G(0), n = A.currentTime; s.buffer = nb; link(s, f, g, bus); f.frequency.setValueAtTime(4600, n); f.frequency.exponentialRampToValueAtTime(1100, n + .34); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + .015); for (let i = 1; i < 7; i++) { g.gain.linearRampToValueAtTime(v * .3 * Math.exp(-i * .4), n + i * .045 - .012); g.gain.linearRampToValueAtTime(v * Math.exp(-i * .42), n + i * .045 + .012); } g.gain.linearRampToValueAtTime(0, n + .4); s.start(n, Math.random() * 2, .45); };
  let rpm = 1150, load = 0, spool = 0, gear = -1, dist = 0, pitch = 1, wob = 0, lastBlow = -9;
  const set = (p, v, c = .035) => p.setTargetAtTime(v, A.currentTime, c);
  return { ctx: A,
    // c: {on, rpm, v, smoke, gear, wet, air, dist, inside, stretch, alive, hall (0 outside .. 1 in a tunnel), cut}
    update(c, dt) {
      set(out.gain, c.on ? .7 : 0, .05); if (!c.on || dt <= 0) return; const st = c.stretch, d = Math.min(dt, .1); wob += d * st;
      // the driver never holds the pedal still: small throttle and speed movements while sliding
      const feather = c.smoke > .25 ? Math.sin(wob * 7.3) * .5 + Math.sin(wob * 11.9 + 1) * .3 + Math.sin(wob * 3.1 + 2) * .4 : 0, want = c.rpm * (1 + feather * .028), rate = (want - rpm) / d / st; rpm = c.cut ? want : rpm + (want - rpm) * (1 - Math.exp(-d / .035));
      const push = c.alive < .5 || c.rpm < 1500 ? 0 : c.air > .3 ? .15 : clamp(.42 + rate / 5200 + c.smoke * .6 + (c.v > 45 ? .4 : 0) + Math.max(-.25, feather * .16)), was = load; load += (push - load) * (1 - Math.exp(-d / (push < load ? .03 : .06)));
      spool += (clamp(load * (rpm - 1900) / 3600) - spool) * (1 - Math.exp(-d * st / (load > .5 ? .35 : .22)));
      const vr = c.cut ? 0 : clamp((c.dist - dist) / d / Math.max(.2, st), -75, 75); dist = c.dist; pitch += ((c.inside ? 1 : 343 / (343 + vr)) - pitch) * (1 - Math.exp(-d / .08)); const near = c.inside ? .95 : clamp(11 / (c.dist + 4), .1, 1), R = rpm * st * pitch;
      if (gear >= 0 && c.gear > gear && !c.cut) { pop(.75 * near, .02); if (Math.random() < .6) pop(.4 * near, .075); } if ((c.gear !== gear || (was > .5 && load < .42)) && spool > .45 && wob - lastBlow > 1.1 && !c.cut) { blowOff(.32 * spool * near); lastBlow = wob; } gear = c.gear;
      if (c.alive > .5 && load < .34 && rpm > 3900 && Math.random() < d * 11) pop((.18 + Math.random() * .5) * near, Math.random() * .03);
      // neighbouring recordings are blended; both run at the same crank speed so they stay in step
      let k = 0; while (k < ENGINE_RPM.length - 2 && rpm > ENGINE_RPM[k + 1]) k++; const m = clamp((rpm - ENGINE_RPM[k]) / (ENGINE_RPM[k + 1] - ENGINE_RPM[k])), vol = (.5 + .5 * load) * (.62 + .38 * clamp(rpm / 6500)) * c.alive * near * 1.25;
      layers.forEach((pair, i) => { const w = i === k ? Math.cos(m * Math.PI / 2) : i === k + 1 ? Math.sin(m * Math.PI / 2) : 0; pair.forEach((l, on) => { set(l.g.gain, w * vol * (on ? Math.sin(load * Math.PI / 2) : Math.cos(load * Math.PI / 2) * .8)); set(l.s.playbackRate, clamp(R / ENGINE_RPM[i], .2, 3), .02); }); });
      set(air.frequency, c.inside ? 2600 : clamp(16000 * Math.exp(-c.dist / 70), 1400, 14000), .08); set(cabin.gain, c.inside ? 6 : 0); set(wet.gain, (c.inside ? .06 : .3) * (1 - (c.hall || 0))); set(hallG.gain, (c.hall || 0) * (c.inside ? .45 : 1.1), .12);
      const fw = (4200 + 6200 * spool) * Math.sqrt(st); set(whistle.f[0].frequency, fw); set(whistle.f[1].frequency, fw * 1.01); set(whistle.g, spool * spool * .55 * near * c.alive); set(hiss.g, spool * load * .035 * near * c.alive);
      const mesh = R / 60 * 11; set(gear1.f, mesh, .02); set(gear2.f, mesh * 2.36, .02); const gw = clamp(c.v / 12) * c.alive * (c.inside ? 1 : .22 * near); set(gear1.g, gw * .03); set(gear2.g, gw * .014);
      // tyres: narrow bands of noise that wander in pitch as the slide loads and unloads
      const sl = c.air > .1 ? 0 : c.smoke, dry = c.wet ? 0 : 1, ty = near * (c.inside ? .62 : 1), grip = sl > .05 ? Math.pow(sl, .65) : 0, bite = .72 + .28 * Math.sin(wob * 3.7) + .16 * Math.sin(wob * 8.9 + 1), pull = (.86 + .16 * clamp(c.v / 28) + .07 * Math.sin(wob * 2.3) + .04 * Math.sin(wob * 9.1)) * st * pitch;
      howl.forEach((h, k) => { set(h.r, clamp(pull * (k ? 1.02 : .97), .2, 2)); set(h.g, dry * grip * (k ? 1.5 - bite : bite) * 1.0 * ty); }); set(scrape.r, clamp((.75 + .5 * clamp(c.v / 35) + .25 * sl) * st, .2, 2)); set(scrape.g, (dry * grip * 1.45 + (dry ? .1 : .03) * clamp(c.v / 60)) * ty); set(spray.g, c.wet ? clamp(c.v / 18) * .3 * ty : 0);
      set(wind.g, clamp(c.v / 80) ** 2 * .4 * (c.inside || c.dist < 5 ? 1 : .2));
    } };
}
