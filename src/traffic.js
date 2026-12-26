// Traffic: cars follow the lanes of the map and keep their distance. Where lanes cross or join there are lights, and lanes that
// would meet never have green together, so no car ever drives through another. Nothing here draws, city.js places the models.
import { mulberry } from './citygen.js';

const HALF = [[2.2, 0.92], [2.3, 0.95], [2.45, 0.97], [6.0, 1.27]]; // half length and half width of the four models, the last one is the bus
const SPACE = [92, 66, 47], SPEED = [7.5, 9.5, 11.5], GREEN = [6, 10, 15]; // by size of the street: metres between cars, metres per second, seconds
const LINE = 5; // stop line in front of the first crossing lane, metres
const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), dir = (A, i) => Math.atan2(A[i + 1][1] - A[i][1], A[i + 1][0] - A[i][0]);
const ease = (s) => { const k = Math.min(1, s / 13); return 1 - k * k * (3 - 2 * k); }; // a change of lane takes 13 metres

export class Traffic {
  // V: view on the map file, part: [offset, length] of the lanes, hot: centre, reach: metres around it, colour: (model, random) => rgb
  constructor(V, part, hot, reach, colour) {
    const r = (this.rnd = mulberry(21)), W = (this.lanes = []), [o, len] = part; let p = o;
    while (p < o + len) { const n = V.getUint16(p, true), cl = V.getUint16(p + 2, true), P = [], D = [0]; p += 4; for (let i = 0; i < n; i++, p += 4) P.push([V.getInt16(p, true) / 10, V.getInt16(p + 2, true) / 10]); for (let i = 1; i < n; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = D[n - 1], q = P[(n / 2) | 0]; if (T > 18 && Math.hypot(q[0] - hot[0], q[1] + hot[1]) < reach && Math.hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) > 9) W.push({ P, D, T, cl, c: [], next: [], main: null, from: 0, arms: [], id: W.length }); }
    // every lane knows where it can continue, so cars follow the streets instead of vanishing at a junction
    const all = []; for (const w of W) { const e = w.P.at(-1), h = dir(w.P, w.P.length - 2); w.may = []; for (const v of W) { if (v === w) continue; let best = null; for (let i = 0; i < v.P.length - 1; i++) { const a = v.P[i], l = v.D[i + 1] - v.D[i] || 1, ux = (v.P[i + 1][0] - a[0]) / l, uz = (v.P[i + 1][1] - a[1]) / l, t = Math.min(l, Math.max(0, (e[0] - a[0]) * ux + (e[1] - a[1]) * uz)), d = Math.hypot(a[0] + ux * t - e[0], a[1] + uz * t - e[1]), hv = dir(v.P, i); if (d < 7.5 && (!best || d < best.d) && turn(hv, h) < 1.95 && v.T - v.D[i] - t > 14) best = { w: v, s: v.D[i] + t, d, h: hv, a: w }; } if (best) { w.may.push(best); all.push(best); } } }
    // lanes side by side go on side by side: each gets its own next lane; besides that only a turn into another street
    const took = new Set(); for (const x of all.sort((a, b) => a.d - b.d)) if (!x.a.main && x.s < 14 && !took.has(x.w)) { x.a.main = x; took.add(x.w); }
    for (const w of W) { w.may.sort((a, b) => a.d - b.d); const m = w.main || w.may[0]; w.next = m ? [m, ...w.may.filter((x) => x !== m && turn(x.h, m.h) > 0.5).slice(0, 2)] : []; }
    for (const w of W) w.next.forEach((x) => { x.w.from++; const q = this.on(x.w, x.s), e = w.P.at(-1); x.o = [e[0] - q[0], e[1] - q[1]]; });
    this.sources = W.filter((w) => !w.from && w.next.length); if (!this.sources.length) this.sources = W; this.colour = colour;
  }
  // The rest of the preparation, in small steps: the crossings, the cars, and fifteen seconds of driving, so that the streets do not look freshly laid out. pause: called between them
  async start(pause) {
    const r = this.rnd, W = this.lanes, colour = this.colour; await pause(); this.junctions(); await pause();
    const fleet = []; for (const w of W) { const m = Math.floor(w.T / SPACE[w.cl]), v = SPEED[w.cl]; for (let i = 0; i < m; i++) { const u = r(), k = w.cl === 2 && u > 0.965 ? 3 : u < 0.68 ? 0 : u < 0.9 ? 1 : 2; if (r() < 0.12) continue; fleet.push({ w, v: v * (0.86 + r() * 0.28), u: v, s: ((i + 0.5 * r()) / m) * w.T, colour: colour(k, r), k, l: HALF[k][0], b: HALF[k][1], h: null, g: 1, o: [0, 0], os: -99, at: [0, 0], d: [1, 0], off: false, wait: 0, end: 99 }); } }
    this.cars = []; for (const c of fleet) { c.nx = this.choose(c.w); this.place(c, 0); if (w0(c) && !this.cars.some((q) => this.touch(c, q, 1.5))) this.cars.push(c); } // nobody starts inside a crossing or another car
    for (let i = 0; i < 150; i++) { await pause(); this.step(0.1); } return this;
  }
  choose(w) { return w.next.length ? w.next[(this.rnd() ** 1.6 * w.next.length) | 0] : null; }
  on({ P, D }, s) { let k = 1; while (k < D.length - 1 && D[k] < s) k++; const a = P[k - 1], b = P[k], L = D[k] - D[k - 1] || 1, t = (s - D[k - 1]) / L, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; return [a[0] + dx * L * t, a[1] + dz * L * t, dx, dz]; }
  place(c, dt) { const p = this.on(c.w, c.s), f = ease(c.s - c.os), h = Math.atan2(-p[2], -p[3]); c.h = c.h === null || !dt ? h : c.h + Math.atan2(Math.sin(h - c.h), Math.cos(h - c.h)) * (1 - Math.exp(-dt * 3)); c.at[0] = p[0] + c.o[0] * f; c.at[1] = p[1] + c.o[1] * f; c.d[0] = -Math.sin(c.h); c.d[1] = -Math.cos(c.h); }
  // do two cars touch, seen from above (with a margin in metres)
  touch(a, b, m = 0) { const x = b.at[0] - a.at[0], z = b.at[1] - a.at[1]; if (x * x + z * z > 160) return false; const c = Math.abs(a.d[0] * b.d[0] + a.d[1] * b.d[1]), s = Math.abs(a.d[0] * b.d[1] - a.d[1] * b.d[0]), t = (d, p, q) => Math.abs(x * d[0] + z * d[1]) < p.l + q.l * c + q.b * s + m && Math.abs(x * d[1] - z * d[0]) < p.b + q.l * s + q.b * c + m; return t(a.d, a, b) && t(b.d, b, a); }
  // find where lanes cross or join, gather those places into junctions and share out the green phases
  junctions() {
    const W = this.lanes, C = 30, G = new Map(), X = [], seen = new Set();
    for (const w of W) for (let i = 0; i < w.P.length - 1; i++) { const [a, b] = [w.P[i], w.P[i + 1]], n = Math.ceil((w.D[i + 1] - w.D[i]) / 10) || 1, own = new Set(); for (let k = 0; k <= n; k++) for (const [ox, oz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) own.add(Math.floor((a[0] + ((b[0] - a[0]) * k) / n + ox) / C) * 8192 + Math.floor((a[1] + ((b[1] - a[1]) * k) / n + oz) / C)); for (const q of own) { if (!G.has(q)) G.set(q, []); G.get(q).push([w, i]); } }
    for (const L of G.values()) for (let m = 0; m < L.length; m++) for (let n = m + 1; n < L.length; n++) {
      let [a, i] = L[m], [b, j] = L[n]; if (a === b) continue; if (a.id > b.id) [a, i, b, j] = [b, j, a, i]; const key = ((a.id * 512 + b.id) * 512 + i) * 512 + j; if (seen.has(key)) continue; seen.add(key);
      const p = a.P[i], q = b.P[j], rx = a.P[i + 1][0] - p[0], rz = a.P[i + 1][1] - p[1], sx = b.P[j + 1][0] - q[0], sz = b.P[j + 1][1] - q[1], d = rx * sz - rz * sx; if (Math.abs(d) < 1e-6) continue; const t = ((q[0] - p[0]) * sz - (q[1] - p[1]) * sx) / d, u = ((q[0] - p[0]) * rz - (q[1] - p[1]) * rx) / d; if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      X.push({ a, b, sa: a.D[i] + t * Math.hypot(rx, rz), sb: b.D[j] + u * Math.hypot(sx, sz), x: p[0] + rx * t, z: p[1] + rz * t });
    }
    for (const a of W) for (const n of a.next) { const e = a.P.at(-1); if (n.s > 8) X.push({ a, b: n.w, sa: a.T, sb: n.s, x: e[0], z: e[1] }); for (const b of W) if (b.id > a.id) for (const m of b.next) if (m.w === n.w && Math.abs(m.s - n.s) < 14) X.push({ a, b, sa: a.T, sb: b.T, x: e[0], z: e[1] }); }
    const up = X.map((_, i) => i), top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let i = 0; i < X.length; i++) for (let j = i + 1; j < X.length; j++) if (Math.hypot(X[i].x - X[j].x, X[i].z - X[j].z) < 9) up[top(i)] = top(j);
    const J = new Map(); X.forEach((x, i) => { const k = top(i); if (!J.has(k)) J.set(k, { arms: [], pairs: [], now: 0, t: 0, shut: false }); J.get(k).pairs.push(x); }); this.cross = [...J.values()];
    for (const j of this.cross) {
      const S = new Map(); for (const x of j.pairs) for (const [w, s] of [[x.a, x.sa], [x.b, x.sb]]) { if (!S.has(w)) S.set(w, []); S.get(w).push(s); }
      for (const [w, L] of S) { L.sort((a, b) => a - b); let q = null; for (const s of L) if (q && s - q.s1 < 30) q.s1 = s; else j.arms.push((q = { w, j, s0: s, s1: s, no: -1, foes: new Set(), ask: 0 })); } // a ring passes the same junction twice
      const arm = (w, s) => j.arms.find((a) => a.w === w && s >= a.s0 && s <= a.s1); for (const x of j.pairs) { const a = arm(x.a, x.sa), b = arm(x.b, x.sb); a.foes.add(b); b.foes.add(a); }
      j.arms.sort((a, b) => b.w.cl - a.w.cl || b.foes.size - a.foes.size); for (const a of j.arms) { const used = new Set([...a.foes].map((f) => f.no)); let n = 0; while (used.has(n)) n++; a.no = n; a.w.arms.push(a); }
      j.n = 1 + Math.max(...j.arms.map((a) => a.no)); j.green = [...Array(j.n)].map((_, n) => GREEN[Math.max(...j.arms.filter((a) => a.no === n).map((a) => a.w.cl))]);
    }
    for (const w of W) w.arms.sort((a, b) => a.s0 - b.s0);
  }
  step(dt) {
    const { cars, lanes } = this; for (const a of lanes) a.c.length = 0; for (const c of cars) if (!c.off) c.w.c.push(c); for (const a of lanes) if (a.c.length > 1) a.c.sort((x, y) => y.s - x.s);
    for (const j of this.cross) { // lights: green runs out, the crossing empties, then the next lanes that have somebody waiting get theirs
      let full = false; for (const a of j.arms) { a.ask = 0; for (const c of a.w.c) { const d = a.s0 - LINE - c.s - c.l; if (d < c.u * c.u * 0.1) { if (c.s - c.l < a.s1 + 1.5) full = true; } else if (d < 45) a.ask++; } if (a.s1 > a.w.T - 1.5) for (const n of a.w.next) for (const c of n.w.c) if (c.os === n.s && c.s - c.l < n.s + 1.5 && c.s >= n.s) full = true; }
      j.t += dt; const asks = (n) => j.arms.some((a) => a.no === n && a.ask); if (!j.shut && ((j.t > j.green[j.now]) || (j.t > 3 && !asks(j.now)))) { for (let k = 1; k < j.n; k++) if (asks((j.now + k) % j.n)) { j.shut = true; j.then = (j.now + k) % j.n; break; } } if (j.shut && !full) { j.shut = false; j.now = j.then; j.t = 0; }
    }
    for (const a of lanes) a.c.forEach((c, i) => {
      let back = 1e9, fast = 99; if (i) { const f = a.c[i - 1]; back = f.s - f.l; fast = f.u; } else if (c.nx) for (const f of c.nx.w.c) if (f.s >= c.nx.s - 1 && f !== c && a.T + f.s - c.nx.s - f.l < back) { back = a.T + f.s - c.nx.s - f.l; fast = f.u; }
      const nose = c.s + c.l; let gap = back - nose - 2.2; for (const q of a.arms) { const d = q.s0 - LINE - nose; if (d < c.u * c.u * 0.1) continue; if (d > 60) break; if (q.j.shut || q.j.now !== q.no || (back < q.s1 + 2 * c.l + 4 && fast < 4)) { gap = Math.min(gap, d); break; } }
      const v = Math.min(c.v, Math.max(0, gap * 0.8)); c.u += Math.max(-8 * dt, Math.min(2.4 * dt, v - c.u)); if (c.u < 0.02) c.u = 0; c.wait = c.u < 0.4 ? c.wait + dt : Math.max(0, c.wait - 2 * dt);
    });
    for (const c of cars) {
      if (c.off) { const w = this.sources[(this.rnd() * this.sources.length) | 0], q = w.P[0]; if (cars.some((f) => !f.off && Math.hypot(f.at[0] - q[0], f.at[1] - q[1]) < 15)) continue; Object.assign(c, { w, s: 0, os: -99, g: 0, h: null, off: false, u: c.v, wait: 0 }); c.nx = this.choose(w); }
      c.s += c.u * dt; c.end = 99; if (c.s >= c.w.T) { if (c.nx) { const n = c.nx; c.s = n.s + c.s - c.w.T; c.w = n.w; c.os = n.s; c.o = n.o; c.nx = this.choose(c.w); } else { c.off = true; continue; } } else if (!c.nx) c.end = c.w.T - c.s;
      this.place(c, dt); if (c.wait > 60) { c.g -= dt * 2; if (c.g <= 0) c.off = true; } else c.g = Math.min(1, c.g + dt * 2); // a queue that does not move for a minute dissolves
    }
  }
}
const w0 = (c) => c.w.arms.every((a) => c.s + c.l < a.s0 - LINE || c.s - c.l > a.s1 + 2);
