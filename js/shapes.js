// Endless wax-ball shapes. Each call invents a new one: a radius for every direction (y is up),
// built from a random family, often blended with a second family, then bent by random modifiers.
window.RandomShape = (() => {
  const TAU = Math.PI * 2, W = 128, H = 64;
  const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  const int = (a, b) => Math.floor(rnd(a, b + 1)), chance = p => Math.random() < p;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const unit = () => { const y = rnd(-1, 1), t = rnd(TAU), g = Math.sqrt(1 - y * y); return [g * Math.cos(t), y, g * Math.sin(t)]; };
  // points spread over the sphere, so lumps and facets do not all land on one side
  const spread = n => { const out = []; for (let i = 0; i < n; i++) { let best, far = -1; for (let k = 0; k < 12; k++) { const u = unit(); let d = 9; for (const o of out) d = Math.min(d, 1 - u[0] * o[0] - u[1] * o[1] - u[2] * o[2]); if (d > far) { far = d; best = u; } } out.push(best); } return out; };

  // an outline r(angle): petals, points or a free wobbly curve
  const outline = () => {
    const n = int(2, 9), kind = int(0, 3), ph = rnd(TAU), d = rnd(.16, .42) * (n > 6 ? .7 : 1), pow = rnd(.45, 1.9);
    const side = Math.cos(Math.PI / Math.max(3, n)), waves = Array.from({ length: 5 }, (_, i) => [i + 1, rnd(.26) / Math.sqrt(i + 1), rnd(TAU)]);
    const mix = chance(.45) ? rnd(.3, 1) : 0, mirror = chance(.6);
    return t => {
      let r, a = t + ph;
      if (kind === 0) r = 1 - d + d * Math.abs(Math.cos(a * n / 2)) ** pow * 1.3;
      else if (kind === 1) { const u = a / TAU * n, k = Math.abs(u - Math.floor(u) - .5) * 2; r = 1 - d + d * 1.3 * k ** (1 + pow * .5); }
      else if (kind === 2) { const m = Math.max(3, n), s = TAU / m, q = ((a % s) + s) % s - s / 2; r = side / Math.cos(q) * 1.1; }
      else r = 1;
      const w = mirror ? Math.acos(Math.cos(t - ph)) : t, g = kind === 3 ? 1 : mix;
      if (g) for (const [k, amp, p] of waves) r *= 1 + g * amp * (mirror ? Math.cos(k * w + (p > Math.PI ? Math.PI : 0)) : Math.cos(k * w + p));
      return Math.max(.42, r);
    };
  };
  const FAMILY = {
    // a cookie-cutter outline with a random thickness and edge
    slab() { const o = outline(), h = rnd(.42, .72), p = rnd(2.1, 5), twist = chance(.3) ? rnd(-1.1, 1.1) : 0;
      return (x, y, z) => { const g = Math.hypot(x, z); return ((g / o(Math.atan2(-z, x) + twist * y)) ** p + (Math.abs(y) / h) ** p) ** (-1 / p); }; },
    // boxes, pillows, diamonds and everything between
    block() { const p = rnd(1.15, 7), q = chance(.5) ? p : rnd(1.3, 7), a = rnd(.65, 1.1), b = rnd(.55, 1.1), c = rnd(.65, 1.1);
      return (x, y, z) => ((Math.abs(x / a) ** p + Math.abs(z / c) ** p) ** (q / p) + Math.abs(y / b) ** q) ** (-1 / q); },
    // several balls squashed together
    lumps() { const n = int(3, 9), c = spread(n).map(u => { const d = rnd(.38, .72); return [u[0] * d, u[1] * d, u[2] * d, rnd(.30, .52)]; }); const core = rnd(.48, .68), k = rnd(9, 22);
      return (x, y, z) => { let s = Math.exp(core * k); for (const [a, b, d, r] of c) { const m = a * x + b * y + d * z, q = r * r - (a * a + b * b + d * d - m * m); if (q > 0 && m > 0) s += Math.exp((m + Math.sqrt(q)) * k) - 1; } return Math.log(s) / k; }; },
    // a cut stone with random facets
    gem() { const f = spread(int(5, 16)).map(u => [...u, rnd(.66, .95)]), k = rnd(12, 40);
      return (x, y, z) => { let s = Math.exp(k / 1.35); for (const [a, b, c, d] of f) { const m = (a * x + b * y + c * z) / d; if (m > 0) s += Math.exp(k * m); } return k / Math.log(s); }; },
    // rolled between two palms: almost round
    ball() { const u = unit(), d = rnd(.03, .12), a = rnd(.86, 1); return (x, y, z) => (1 + d * (u[0] * x + u[1] * y + u[2] * z)) / Math.hypot(x, y / a, z); },
    // turned on a lathe: tops, acorns, bells, gourds, with optional ribs
    lathe() { const w = Array.from({ length: 4 }, (_, i) => [i + 1, rnd(-.24, .24) / Math.sqrt(i + 1), rnd(TAU)]), ribs = chance(.6) ? int(3, 12) : 0, rd = rnd(.05, .18), tw = chance(.5) ? rnd(-3, 3) : 0, s = rnd(.7, 1.25), sharp = rnd(.5, 1.6);
      return (x, y, z) => { const v = Math.acos(clamp(y, -1, 1)), g = Math.hypot(x, z); let r = 1 / Math.hypot(g, y / s); for (const [k, a, p] of w) r *= 1 + a * Math.cos(k * v + p); if (ribs) r *= 1 - rd * g * (1 - Math.abs(Math.cos((Math.atan2(-z, x) + tw * y) * ribs / 2)) ** sharp); return r; }; },
    // knobs or spikes growing out of a ball
    knobs() { const n = int(4, 18), pts = spread(n).map(u => [...u, rnd(.5, 1)]), h = rnd(.25, .6), k = rnd(5, 12) * Math.sqrt(n / 6), spike = chance(.45);
      return (x, y, z) => { let m = 0; for (const [a, b, c, w] of pts) { const t = 1 - a * x - b * y - c * z; m = Math.max(m, w * (spike ? Math.max(0, 1 - Math.sqrt(t * k * .55)) : Math.exp(-t * k))); } return .74 + h * m; }; },
    // soft waves running all over, like kneaded dough
    dough() { const w = Array.from({ length: 5 }, () => { const u = unit(), f = rnd(1.5, 4.6); return [u[0] * f, u[1] * f, u[2] * f, rnd(TAU), rnd(.06, .26) / Math.sqrt(f / 1.5)]; });
      return (x, y, z) => { let r = 1; for (const [a, b, c, p, m] of w) r *= 1 + m * Math.sin(a * x + b * y + c * z + p); return r; }; }
  };
  const names = Object.keys(FAMILY); let last = '';

  function make() {
    let a; do a = names[int(0, names.length - 1)]; while (a === last); last = a;
    const f = FAMILY[a](); let g = null, mix = 0;
    if (chance(.45)) { let b; do b = names[int(0, names.length - 1)]; while (b === a); g = FAMILY[b](); mix = rnd(.2, .55); }
    const sq = chance(.5) ? [rnd(.78, 1.2), rnd(.8, 1.1), rnd(.78, 1.2)] : [1, 1, 1];
    const taper = chance(.35) ? rnd(-.28, .28) : 0, tu = unit(), dents = chance(.3) ? spread(int(1, 3)).map(u => [...u, rnd(.1, .26), rnd(5, 12)]) : [];
    const raw = (x, y, z) => {
      let r = f(x, y, z); if (g) r = r ** (1 - mix) * g(x, y, z) ** mix;
      r *= 1 + taper * (tu[0] * x + tu[1] * y + tu[2] * z);
      for (const [a, b, c, d, k] of dents) r *= 1 - d * Math.exp(-(1 - a * x - b * y - c * z) * k);
      return r / Math.hypot(x / sq[0], y / sq[1], z / sq[2]);
    };
    const soft = rnd(.07, .2), ring = [0, 1, 2, 3, 4, 5].map(i => [Math.cos(i * TAU / 6) * soft, Math.sin(i * TAU / 6) * soft]);
    const dip = (x, y, z) => { let s = raw(x, y, z) * 2; const ax = Math.abs(y) < .9 ? [z, 0, -x] : [0, -z, y], l = Math.hypot(...ax), u = ax.map(v => v / l), w = [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]];
      for (const [a, b] of ring) { const p = x + u[0] * a + w[0] * b, q = y + u[1] * a + w[1] * b, r = z + u[2] * a + w[2] * b, m = Math.hypot(p, q, r); s += raw(p / m, q / m, r / m); } return s / 8; };
    // sample it, then find how it would settle on a table: the side whose support is nearest the middle
    const S = [], N = 1400; for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, q = Math.sqrt(1 - y * y), t = i * 2.399963, u = [q * Math.cos(t), y, q * Math.sin(t)], r = raw(...u); S.push([u[0] * r, u[1] * r, u[2] * r, r]); }
    let down = [0, -1, 0], low = 9; for (let i = 0; i < 260; i++) { const y = 1 - 2 * (i + .5) / 260, q = Math.sqrt(1 - y * y), t = i * 2.399963, u = [q * Math.cos(t), y, q * Math.sin(t)]; let h = 0; for (const p of S) h = Math.max(h, p[0] * u[0] + p[1] * u[1] + p[2] * u[2]); h -= u[1] < -.999 ? .01 : 0; if (h < low) { low = h; down = u; } }
    // basis whose -y is that side
    const Y = down.map(v => -v), t = Math.abs(Y[0]) < .8 ? [1, 0, 0] : [0, 0, 1], dot = t[0] * Y[0] + t[1] * Y[1] + t[2] * Y[2];
    let X = t.map((v, i) => v - dot * Y[i]); { const l = Math.hypot(...X); X = X.map(v => v / l); }
    const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
    let wide = 0, top = 0, vol = 0; for (const p of S) { const h = p[0] * Y[0] + p[1] * Y[1] + p[2] * Y[2]; top = Math.max(top, h); wide = Math.max(wide, Math.sqrt(Math.max(0, p[3] ** 2 - h * h))); vol += p[3] ** 3 / N; }
    // same amount of wax every time, but never wider than the camera or so thin that it tears the mesh
    const big = Math.max(...S.map(p => p[3])), k = Math.min(.96 / Math.cbrt(vol), 1.24 / big), tab = new Float32Array((W + 1) * (H + 1));
    for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { const v = j / H * Math.PI, a = i / W * TAU, q = Math.sin(v), x = q * Math.cos(a), y = Math.cos(v), z = q * Math.sin(a);
      tab[j * (W + 1) + i] = clamp(k * dip(x * X[0] + y * Y[0] + z * Z[0], x * X[1] + y * Y[1] + z * Z[1], x * X[2] + y * Y[2] + z * Z[2]), .36, 1.24); }
    const R = (x, y, z) => { const l = Math.hypot(x, y, z) || 1, v = Math.acos(clamp(y / l, -1, 1)) / Math.PI * H; let a = Math.atan2(z, x) / TAU; if (a < 0) a += 1; a *= W;
      const j = Math.min(H - 1, v | 0), i = Math.min(W - 1, a | 0), s = a - i, t = v - j, o = j * (W + 1) + i; return (tab[o] * (1 - s) + tab[o + 1] * s) * (1 - t) + (tab[o + W + 1] * (1 - s) + tab[o + W + 2] * s) * t; };
    return { n: '왁뿌볼', fam: a, made: true, R, el: clamp(66 - 32 * (top + low) / 2 / wide * 1.1, 34, 60) };
  }
  return { make, names };
})();
