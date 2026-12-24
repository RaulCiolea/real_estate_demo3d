// Builds the city meshes from the compact footprint file: walls in facade bays, pitched roofs from a straight
// skeleton, parapets, chimneys and roof plant. Pure arrays, no three.js, so it also runs in the tools and in tests.
import earcut from 'earcut';
const ROOF = 44; // first roof layer of the facade atlas: 44 bitumen, 45 metal sheet, 46 tiles, 47 gravel
export class Buf {
  constructor(n = 4096) { this.p = new Float32Array(n * 3); this.n = new Int8Array(n * 4); this.u = new Float32Array(n * 2); this.d = new Uint8Array(n * 4); this.i = new Uint32Array(n * 2); this.v = 0; this.k = 0; }
  grow(a, b) {
    if ((this.v + a) * 3 > this.p.length) { const m = Math.max(this.v + a, (this.p.length / 3) * 2) | 0; for (const [q, s, T] of [['p', 3, Float32Array], ['n', 4, Int8Array], ['u', 2, Float32Array], ['d', 4, Uint8Array]]) { const t = new T(m * s); t.set(this[q]); this[q] = t; } }
    if (this.k + b > this.i.length) { const t = new Uint32Array(Math.max(this.k + b, this.i.length * 2)); t.set(this.i); this.i = t; }
  }
  vert(x, y, z, nx, ny, nz, u, v, a, b, c, d) { const i = this.v++; this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; this.n[i * 4] = nx * 127; this.n[i * 4 + 1] = ny * 127; this.n[i * 4 + 2] = nz * 127; this.u[i * 2] = u; this.u[i * 2 + 1] = v; this.d[i * 4] = a; this.d[i * 4 + 1] = b; this.d[i * 4 + 2] = c; this.d[i * 4 + 3] = d; return i; }
  tri(a, b, c) { this.i[this.k++] = a; this.i[this.k++] = b; this.i[this.k++] = c; }
}
const solve3 = (A, B, C) => { // n.x*x + n.y*y - t = c, three lines -> [x, y, t]
  const [a1, b1, d1] = A, [a2, b2, d2] = B, [a3, b3, d3] = C; const p = a1 - a2, q = b1 - b2, r = d1 - d2, s = a1 - a3, t = b1 - b3, u = d1 - d3; const D = p * t - q * s; if (Math.abs(D) < 1e-9) return null; const x = (r * t - q * u) / D, y = (p * u - r * s) / D; return [x, y, a1 * x + b1 * y - d1];
};
// Straight skeleton of a counter-clockwise polygon. Returns one node list per edge, each node [x, y, t].
export function skeleton(P) {
  const n = P.length, E = [], N = []; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 1e-6) return null; const nx = -dy / l, ny = dx / l; E.push([nx, ny, nx * a[0] + ny * a[1], dx / l, dy / l]); N.push([]); }
  const at = (i, j, t) => { const A = E[i], B = E[j], D = A[0] * B[1] - A[1] * B[0]; if (Math.abs(D) < 1e-7) return null; const c = A[2] + t, d = B[2] + t; return [(c * B[1] - A[1] * d) / D, (A[0] * d - c * B[0]) / D]; };
  const cross = (i, j) => E[i][3] * E[j][4] - E[i][4] * E[j][3]; const loops = [[...Array(n).keys()]]; let now = 0, guard = 0; const add = (e, x) => { N[e].push(x); };
  while (loops.length) {
    const L = loops.pop(); let T = L.t || 0;
    for (;;) {
      if (++guard > 900) return null; const m = L.length; if (m < 3) break;
      if (m === 3) { const s = solve3(E[L[0]], E[L[1]], E[L[2]]); if (s && s[2] >= T - 1e-3) L.forEach((e) => add(e, s)); break; }
      let best = null;
      for (let j = 0; j < m; j++) { const a = L[(j + m - 1) % m], b = L[j], c = L[(j + 1) % m]; if (a === c) continue; const s = solve3(E[a], E[b], E[c]); if (!s || s[2] < T - 1e-6) continue; // the edge must be shrinking
        const p0 = at(a, b, T), q0 = at(b, c, T); if (p0 && q0) { const l0 = (q0[0] - p0[0]) * E[b][3] + (q0[1] - p0[1]) * E[b][4]; const p1 = at(a, b, T + 0.01), q1 = at(b, c, T + 0.01); if (l0 > 1e-6 && p1 && q1 && (q1[0] - p1[0]) * E[b][3] + (q1[1] - p1[1]) * E[b][4] >= l0) continue; } if (!best || s[2] < best.s[2]) best = { s, j, k: -1 }; }
      for (let j = 0; j < m; j++) { const a = L[j], b = L[(j + 1) % m]; if (cross(a, b) > -1e-4) continue; // reflex corner between a and b
        for (let k = 0; k < m; k++) { const e = L[k]; if (e === a || e === b) continue; const s = solve3(E[a], E[b], E[e]); if (!s || s[2] < T - 1e-6 || (best && s[2] >= best.s[2])) continue; const p = at(L[(k + m - 1) % m], e, s[2]), q = at(e, L[(k + 1) % m], s[2]); if (!p || !q) continue; const w = s[0] * E[e][3] + s[1] * E[e][4]; if (w < p[0] * E[e][3] + p[1] * E[e][4] - 1e-3 || w > q[0] * E[e][3] + q[1] * E[e][4] + 1e-3) continue; best = { s, j, k }; } }
      if (!best) return null; T = best.s[2];
      if (best.k < 0) { const j = best.j; add(L[(j + m - 1) % m], best.s); add(L[j], best.s); add(L[(j + 1) % m], best.s); L.splice(j, 1); if (L.length === 2) break; } else {
        const { j, k } = best, e = L[k]; add(L[j], best.s); add(L[(j + 1) % m], best.s); add(e, best.s); const A = [], B = []; for (let q = (j + 1) % m; ; q = (q + 1) % m) { A.push(L[q]); if (q === k) break; } for (let q = k; ; q = (q + 1) % m) { B.push(L[q]); if (q === j) break; }
        if (B.length > 2) { B.t = T; loops.push(B); } L.length = 0; L.push(...A); }
    }
  }
  // faces: base edge plus its nodes ordered along the edge; the areas have to add up
  let area = 0, poly = 0; const F = []; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], dx = E[i][3], dy = E[i][4], l = (b[0] - a[0]) * dx + (b[1] - a[1]) * dy; const q = N[i].map((s) => [(s[0] - a[0]) * dx + (s[1] - a[1]) * dy, s[2]]).filter((s) => s[1] > 1e-3).sort((u, v) => v[0] - u[0] || v[1] - u[1]); const f = [[0, 0], [l, 0]]; for (const s of q) { const z = f[f.length - 1]; if (Math.abs(z[0] - s[0]) + Math.abs(z[1] - s[1]) > 2e-2) f.push(s); } let A = 0; for (let k = 0; k < f.length; k++) { const u = f[k], v = f[(k + 1) % f.length]; A += u[0] * v[1] - v[0] * u[1]; } area += A / 2; poly += (a[0] * b[1] - b[0] * a[1]) / 2; F.push({ a, d: [dx, dy], f, bad: A < -1e-3 }); }
  if (Math.abs(area - poly) > 0.012 * poly || F.some((f) => f.bad)) return null; return F;
}
const cut = (f, t, up) => { const o = []; for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length], A = up ? a[1] - t : t - a[1], B = up ? b[1] - t : t - b[1]; if (A >= 0) o.push(a); if (A * B < 0) { const k = A / (A - B); o.push([a[0] + (b[0] - a[0]) * k, t]); } } return o.length > 2 ? o : null; };
const inset = (R, w) => { const n = R.length, o = []; for (let i = 0; i < n; i++) { const a = R[(i + n - 1) % n], b = R[i], c = R[(i + 1) % n]; let ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1]; const l = Math.hypot(ux, uy) || 1, m = Math.hypot(vx, vy) || 1; ux /= l; uy /= l; vx /= m; vy /= m; const nx = -uy - vy, ny = ux + vx, k = nx * -uy + ny * ux; if (k < 0.25) return null; o.push([b[0] + (nx / k) * w, b[1] + (ny / k) * w]); } for (let i = 0; i < n; i++) { const a = R[i], b = R[(i + 1) % n], c = o[i], d = o[(i + 1) % n]; if ((b[0] - a[0]) * (d[0] - c[0]) + (b[1] - a[1]) * (d[1] - c[1]) <= 0) return null; } return o; };
export function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const inside = (x, y, R) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const a = R[i], b = R[j]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
export const stats = { skel: 0, fail: 0 };
// One chunk of buildings. Coordinates: x east, z south; rings run counter-clockwise seen from above with north up.
export function buildChunk(view, off, count, sty, hot, clutter) {
  const B = new Buf(count * 60); let o = off;
  for (let b = 0; b < count; b++) {
    const nr = view.getUint8(o), st = view.getUint8(o + 1), fl = view.getUint8(o + 2), rf = view.getUint8(o + 3), ft = view.getUint8(o + 4), rt = view.getUint8(o + 5), H = view.getUint16(o + 6, true) / 10, sd = view.getUint16(o + 8, true); o += 10; const rings = [], flags = [];
    for (let r = 0; r < nr; r++) { const n = view.getUint16(o, true); o += 2; const c = []; for (let i = 0; i < n; i++, o += 4) c.push([view.getInt16(o, true) / 10, -view.getInt16(o + 2, true) / 10]); const f = []; for (let i = 0; i < n; i++) f.push(view.getUint8(o++)); rings.push(c); flags.push(f); }
    if (o % 2) o++;
    const R0 = rings[0]; let cx = 0, cy = 0; for (const p of R0) { cx += p[0]; cy += p[1]; } cx /= R0.length; cy /= R0.length; const dist = Math.hypot(cx - hot[0], cy - hot[1]), rnd = mulberry(sd * 7919 + b), seed = sd & 255; let area = 0; for (let i = 0; i < R0.length; i++) { const a = R0[i], c = R0[(i + 1) % R0.length]; area += (a[0] * c[1] - c[0] * a[1]) / 2; }
    const W = sty[st][0]; let F = null, flat = rf === 0;
    if (!flat && nr === 1 && R0.length < 42) { F = skeleton(R0); if (F) stats.skel++; else { stats.fail++; } }
    if (!flat && !F) flat = true; let band = null; if (rf && flat && dist < 1500) { for (const w of rf === 2 ? [1.9, 1.3] : [5.2, 3.8, 2.6, 1.6]) { const q = rings.map((R) => inset(R, w)); if (q.every((x) => x)) { band = { q, w, h: rf === 2 ? w * 1.95 : w * 0.46 }; break; } } }
    const pit = !flat || !!band, para = flat && dist < 720 && H > 5 ? (st === 7 ? 0.5 : 0.75) : 0;
    const eave = pit && dist < 700 && rf === 1 ? 0.35 : 0;
    // ---- walls
    rings.forEach((R, ri) => { const n = R.length, f = flags[ri]; let i = 0, start = 0; // group edges with small turns into one facade
      const dir = (k) => { const a = R[k % n], b = R[(k + 1) % n]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }; const turn = (k) => { let d = dir(k + 1) - dir(k); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
      for (let k = 0; k < n; k++) if (turn(k + n - 1) > 0.42 || f[k] !== f[(k + n - 1) % n]) { start = k; break; }
      while (i < n) { const g = [start + i]; while (i + g.length < n && turn(start + i + g.length - 1) <= 0.42 && f[(start + i + g.length) % n] === f[(start + i) % n]) g.push(start + i + g.length); i += g.length; const fg = f[g[0] % n];
        if (fg === 255) continue; let L = 0; const len = g.map((k) => { const a = R[k % n], c = R[(k + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]); L += l; return l; }); const y0 = fg ? fg / 4 : 0, blank = fg > 0 || L < 1.6, nb = blank ? L / 3.6 : Math.max(1, Math.round(L / W)); let u = 0; const top = H + para;
        g.forEach((k, q) => { const a = R[k % n], c = R[(k + 1) % n], l = len[q] || 1e-6, nx = (c[1] - a[1]) / l, nz = (c[0] - a[0]) / l; const u1 = u + (len[q] / L) * nb; B.grow(8, 12); const lay = blank ? 9 * 4 : st * 4, fv = blank ? 0 : fl;
          const v0 = blank ? y0 / 3.2 : 0, v1 = blank ? top / 3.2 : fl; const A = B.vert(a[0], y0 - (fg ? 0.3 : 0.4), -a[1], nx, 0, nz, u, v0, lay, fv, ft, seed), C = B.vert(c[0], y0 - (fg ? 0.3 : 0.4), -c[1], nx, 0, nz, u1, v0, lay, fv, ft, seed), yt = blank ? top : H, D = B.vert(c[0], yt, -c[1], nx, 0, nz, u1, v1, lay, fv, ft, seed), Z = B.vert(a[0], yt, -a[1], nx, 0, nz, u, v1, lay, fv, ft, seed); B.tri(A, C, D); B.tri(A, D, Z);
          if (para && !blank) { const e = B.vert(a[0], H, -a[1], nx, 0, nz, u, 0.2, 36, 0, ft, seed), g1 = B.vert(c[0], H, -c[1], nx, 0, nz, u1, 0.2, 36, 0, ft, seed), h = B.vert(c[0], top, -c[1], nx, 0, nz, u1, 0.45, 36, 0, ft, seed), w = B.vert(a[0], top, -a[1], nx, 0, nz, u, 0.45, 36, 0, ft, seed); B.tri(e, g1, h); B.tri(e, h, w); } u = u1; }); }
    });
    // ---- roofs
    const rl = ROOF + (flat ? (seed % 3 === 0 ? 3 : 0) : rt === 2 || rt === 3 || rt === 6 ? 2 : 1);
    if (band) { const { q, w, h } = band, l0 = Math.hypot(w, h), sl = ROOF + (rt === 2 || rt === 3 || rt === 6 ? 2 : 1); rings.forEach((R, ri) => { const I = q[ri], n = R.length; let u = 0; for (let i = 0; i < n; i++) { const a = R[i], c = R[(i + 1) % n], d = I[(i + 1) % n], e = I[i], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = ((c[1] - a[1]) / L) * (h / l0), nz = ((c[0] - a[0]) / L) * (h / l0), ny = w / l0; B.grow(4, 6); const o2 = [[a, H, u, 0], [c, H, u + L / 6, 0], [d, H + h, u + L / 6, l0 / 6], [e, H + h, u, l0 / 6]].map(([p, y, U, V]) => B.vert(p[0], y, -p[1], nx, ny, nz, U, V, sl, 0, rt, seed)); B.tri(o2[0], o2[1], o2[2]); B.tri(o2[0], o2[2], o2[3]); u += L / 6; } });
      if (rf === 2 && dist < 700) rings.forEach((R, ri) => { if (ri) return; const n = R.length; for (let i = 0; i < n; i++) { const a = R[i], c = R[(i + 1) % n], L = Math.hypot(c[0] - a[0], c[1] - a[1]), m = Math.floor(L / 7.8); if (flags[ri][i] === 255) continue; for (let k = 0; k < m; k++) { const t = (k + 0.5) / m, dx = (c[0] - a[0]) / L, dy = (c[1] - a[1]) / L, x = a[0] + (c[0] - a[0]) * t - dy * 1.15, y = a[1] + (c[1] - a[1]) * t + dx * 1.15; clutter.push([x, H + 0.35, -y, 1.5, 2.1, 1.5, Math.atan2(dy, dx), 6]); } } });
      const pts = [], holes = []; q.forEach((R, ri) => { if (ri) holes.push(pts.length / 2); for (const p of R) pts.push(p[0], p[1]); }); const T = earcut(pts, holes); B.grow(pts.length / 2, T.length); const v0 = B.v; for (let i = 0; i < pts.length; i += 2) B.vert(pts[i], H + h, -pts[i + 1], 0, 1, 0, pts[i] / 9, pts[i + 1] / 9, 45, 0, rt, seed); for (let i = 0; i < T.length; i += 3) { const [a, c, d] = [T[i], T[i + 1], T[i + 2]]; const g = (pts[c * 2] - pts[a * 2]) * (pts[d * 2 + 1] - pts[a * 2 + 1]) - (pts[d * 2] - pts[a * 2]) * (pts[c * 2 + 1] - pts[a * 2 + 1]); if (g > 0) B.tri(v0 + a, v0 + c, v0 + d); else B.tri(v0 + a, v0 + d, v0 + c); }
    } else if (flat) {
      let inner = null; if (para) { inner = rings.map((R) => inset(R, 0.28)); if (inner.some((r) => !r)) inner = null; }
      if (inner) rings.forEach((R, ri) => { const I = inner[ri], n = R.length; for (let i = 0; i < n; i++) { if (flags[ri][i] === 255) continue; const a = R[i], c = R[(i + 1) % n], d = I[(i + 1) % n], e = I[i], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / l, nz = -(c[0] - a[0]) / l, t = H + para; B.grow(8, 12); const v = [a, c, d, e].map((p) => B.vert(p[0], t, -p[1], 0, 1, 0, 0.5, 0.5, 47, 0, 0, seed)); B.tri(v[0], v[1], v[2]); B.tri(v[0], v[2], v[3]); const w = [B.vert(e[0], t, -e[1], nx, 0, nz, 0, 0.45, 36, 0, ft, seed), B.vert(d[0], t, -d[1], nx, 0, nz, l / 3.6, 0.45, 36, 0, ft, seed), B.vert(d[0], H, -d[1], nx, 0, nz, l / 3.6, 0.2, 36, 0, ft, seed), B.vert(e[0], H, -e[1], nx, 0, nz, 0, 0.2, 36, 0, ft, seed)]; B.tri(w[0], w[1], w[2]); B.tri(w[0], w[2], w[3]); } });
      const pts = [], holes = []; rings.forEach((R, ri) => { if (ri) holes.push(pts.length / 2); for (const p of R) pts.push(p[0], p[1]); }); const T = earcut(pts, holes); B.grow(pts.length / 2, T.length); const v0 = B.v; for (let i = 0; i < pts.length; i += 2) B.vert(pts[i], H, -pts[i + 1], 0, 1, 0, pts[i] / 9, pts[i + 1] / 9, rl, 0, rt, seed); for (let i = 0; i < T.length; i += 3) { const [a, c, d] = [T[i], T[i + 1], T[i + 2]]; const s = (pts[c * 2] - pts[a * 2]) * (pts[d * 2 + 1] - pts[a * 2 + 1]) - (pts[d * 2] - pts[a * 2]) * (pts[c * 2 + 1] - pts[a * 2 + 1]); if (s > 0) B.tri(v0 + a, v0 + c, v0 + d); else B.tri(v0 + a, v0 + d, v0 + c); }
    } else {
      const s1 = rf === 2 ? 1.95 : 0.42 + (seed % 7) * 0.035, t1 = rf === 2 ? 1.5 : 1e9, s2 = 0.20; const hgt = (t) => (t < t1 ? t * s1 : t1 * s1 + (t - t1) * s2);
      for (const { a, d, f } of F) { const parts = rf === 2 ? [[cut(f, t1, false), s1], [cut(f, t1, true), s2]] : [[f, s1]]; for (const [g, s] of parts) { if (!g) continue; const l = Math.hypot(1, s), nx = (d[1] * s) / l, nz = (d[0] * s) / l, ny = 1 / l; B.grow(g.length, (g.length - 2) * 3); const v0 = B.v;
        for (const [p, t] of g) { const e = t < 1e-6 ? -eave : t; const X = a[0] + d[0] * p - d[1] * e, Y = a[1] + d[1] * p + d[0] * e; B.vert(X, H + hgt(Math.max(t, 0)) + (e < 0 ? e * s1 : 0), -Y, nx, ny, nz, p / 6, (t * l) / 6, rl, 0, rt, seed); }
        const T = g.length === 3 ? [0, 1, 2] : earcut(g.flat()); for (let i = 0; i < T.length; i += 3) { const [q, r, w] = [T[i], T[i + 1], T[i + 2]]; const sg = (g[r][0] - g[q][0]) * (g[w][1] - g[q][1]) - (g[w][0] - g[q][0]) * (g[r][1] - g[q][1]); if (Math.abs(sg) < 1e-5) continue; if (sg > 0) B.tri(v0 + q, v0 + r, v0 + w); else B.tri(v0 + q, v0 + w, v0 + r); } } }
      // chimneys on the ridges
      if (dist < 900) { const nodes = F.flatMap(({ a, d, f }) => f.filter((q) => q[1] > 1).map(([p, t]) => [a[0] + d[0] * p - d[1] * t, a[1] + d[1] * p + d[0] * t, t])); const m = nodes.length ? Math.min(5, 1 + ((area / 170) | 0)) : 0; for (let q = 0; q < m; q++) { const s = nodes[(rnd() * nodes.length) | 0], z = nodes[(rnd() * nodes.length) | 0], w = rnd() * 0.5, x = s[0] + (z[0] - s[0]) * w, y = s[1] + (z[1] - s[1]) * w; if (!inside(x, y, R0)) continue; const h = hgt(Math.min(s[2], z[2])); const a0 = Math.atan2(F[0].d[1], F[0].d[0]); clutter.push([x + (rnd() - 0.5) * 1.6, H + h - 0.9, -(y + (rnd() - 0.5) * 1.6), 0.55, 2.3 + rnd() * 0.6, 0.8 + rnd() * 0.9, a0, rnd() < 0.55 ? 1 : 0]); } }
    }
    // ---- roof plant
    if (flat && dist < 950 && area > 90) { const a0 = Math.atan2(R0[1][1] - R0[0][1], R0[1][0] - R0[0][0]); let bx = [1e9, 1e9, -1e9, -1e9]; for (const p of R0) bx = [Math.min(bx[0], p[0]), Math.min(bx[1], p[1]), Math.max(bx[2], p[0]), Math.max(bx[3], p[1])]; const spot = (m) => { for (let q = 0; q < 14; q++) { const x = bx[0] + rnd() * (bx[2] - bx[0]), y = bx[1] + rnd() * (bx[3] - bx[1]); if ([[m, m], [-m, m], [m, -m], [-m, -m]].every(([i, j]) => inside(x + i, y + j, R0) && !rings.slice(1).some((r) => inside(x + i, y + j, r)))) return [x, y]; } return null; };
      if (fl > 3) for (let q = 0, m = Math.min(4, 1 + ((area / 420) | 0)); q < m; q++) { const s = spot(3.2); if (s) clutter.push([s[0], H, -s[1], 3.4 + rnd() * 2.6, 2.3 + rnd() * 1.1, 2.8 + rnd() * 1.4, a0, 2]); }
      for (let q = 0, m = Math.min(st === 7 || st === 8 ? 14 : 8, (area / 110) | 0); q < m; q++) { const s = spot(1.0); if (s) { const t = rnd(); clutter.push(t < 0.5 ? [s[0], H, -s[1], 1 + rnd() * 1.1, 0.7 + rnd() * 0.7, 0.8 + rnd() * 0.5, a0, 3] : t < 0.8 ? [s[0], H, -s[1], 0.35, 0.8 + rnd() * 0.9, 0.35, a0, 4] : [s[0], H, -s[1], 1.4 + rnd() * 1.4, 0.45, 1 + rnd() * 1.6, a0, 5]); } } }
  }
  return { position: B.p.slice(0, B.v * 3), normal: B.n.slice(0, B.v * 4), uv: B.u.slice(0, B.v * 2), data: B.d.slice(0, B.v * 4), index: B.i.slice(0, B.k), verts: B.v, tris: B.k / 3 };
}
