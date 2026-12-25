// The tower, modelled in code from the map outline and photographs: three pylons, three concave facades,
// white corner balconies, the glazed band with its projecting bay, crown, sign, podium and roof.
import { Solid, K, offs, along, at, sub, arc3 } from './solid.js';
import glyphs from './glyphs.json';
const LINES = []; // [ax, ay, az, bx, by, bz, kind] light lines: kind 0 fixed, 1 on every room floor, 2 on the open floor
export const lines = () => LINES;
const run = (P, y, k = 0) => { for (let i = 0; i < P.length - 1; i++) LINES.push([P[i][0], y, -P[i][1], P[i + 1][0], y, -P[i + 1][1], k]); };
export const FLOOR0 = 4, FLOORS = 17, PITCH = 3.16, BASE = 15; // floors 4 to 20
export const floorY = (f) => BASE + (f - FLOOR0) * PITCH;
export const APT = { e: 43.8, n: 74.5, rot: (-23 * Math.PI) / 180 }; // apartment origin and heading in the city frame
export const aptToPlan = (x, z) => [APT.e + 0.92050485 * x - 0.39073113 * z, APT.n - 0.39073113 * x - 0.92050485 * z];
const BEIGE = [178, 170, 155], BEIGE2 = [168, 160, 146], WHITE = [226, 227, 225], DARK = [58, 58, 60], STEEL = [150, 153, 156], LED = [255, 176, 92];
const TOP = BASE + FLOORS * PITCH, CR0 = 81, CR1 = 90.6;
const S = { L: [21.4, 60.1], R: [48.2, 69.7], sag: 7 }, NE = { L: [49.4, 90.7], R: [30.4, 109.9], sag: 6.4 }, W = { L: [9.4, 102.2], R: [7, 75.7], sag: 6.3 };
const arcOf = (f, n = 40) => { const mx = (f.L[0] + f.R[0]) / 2, my = (f.L[1] + f.R[1]) / 2, dx = f.R[0] - f.L[0], dy = f.R[1] - f.L[1], l = Math.hypot(dx, dy); return arc3(f.L, [mx - (dy / l) * f.sag, my + (dx / l) * f.sag], f.R, n); };
const PYL = [ // counter-clockwise, outside on the right
  [S.R, [53.1, 77.6], [49.5, 79.1], [49.5, 81.1], [52.7, 81.4], NE.L],
  [NE.R, [21.1, 106.9], [20.8, 103.9], [18.6, 103], [17.2, 105.4], W.L],
  [W.R, [10.4, 66.5], [13, 68.3], [14, 67.4], [12.5, 63.6], S.L]
];
export const OUTLINE = [...PYL[2].slice(0, -1), ...arcOf(S, 16).slice(0, -1), ...PYL[0].slice(0, -1), ...arcOf(NE, 16).slice(0, -1), ...PYL[1].slice(0, -1), ...arcOf(W, 16).slice(0, -1)];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k], dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, right = (d) => [d[1], -d[0]];
// outline of a corner balcony: one leg along the facade, one leg around the pylon
function cornerPath(f, end, P) {
  const A = arcOf(f), len = along(A).at(-1), C = end ? f.R : f.L, b = end ? dir(P[0], P[1]) : dir(P.at(-1), P.at(-2)); let np = right(b); if (!end) np = [-np[0], -np[1]];
  const tn = end ? dir(at(A, len - 1.5), C) : dir(at(A, 1.5), C); let nf = end ? right(tn) : [-right(tn)[0], -right(tn)[1]];
  const Kp = add(add(C, nf, 1.15), np, 1.3), q0 = at(A, end ? len - 5.1 : 5.1), t0 = end ? dir(at(A, len - 5.6), at(A, len - 4.6)) : dir(at(A, 5.6), at(A, 4.6)); const n0 = end ? right(t0) : [-right(t0)[0], -right(t0)[1]];
  const Q1 = add(q0, n0, 1.75), Q3 = add(add(C, b, 4.0), np, 1.3), Q4 = add(C, b, 4.0); const p = [q0, Q1, Kp, Q3, Q4]; return end ? p : p.reverse();
}
const Z = (k, a = 0, b = 0, c = 0) => [k, a, b, c];
// ---- one typical floor, y relative to its floor level. mat.w = 1 marks what the open apartment floor replaces
export function typicalFloor() {
  const s = new Solid(), H = PITCH; const y0 = -0.55, y1 = 1.15, yT = H - 0.55;
  [S, NE, W].forEach((f, fi) => {
    const A = arcOf(f), len = along(A).at(-1), e = 2.2, nb = 8, bw = (len - 2 * e) / nb, zone = fi === 0 ? e + bw * 5 : 1e9; const cuts = fi === 0 ? [[0, zone, 0], [zone, len, 1]] : [[0, len, 0]];
    for (const [a, b, fl] of cuts) {
      const P = sub(A, a, b), I = offs(P, -0.38), G = offs(P, -0.78), m = Z(K.panel, 15, 0, fl);
      s.wall(P, y0, y1, BEIGE, { u: a, ao0: 0.62, ao1: 0.95, m }); s.strip(P, I, y1, true, BEIGE, { m: Z(0, 0, 0, fl), ao0: 0.95, ao1: 0.6 }); s.strip(P, G, y0, false, BEIGE2, { m: Z(0, 0, 0, fl), ao0: 0.55, ao1: 0.12 });
      s.wall([...I].reverse(), 0.5, y1, BEIGE2, { m: Z(0, 0, 0, fl), ao0: 0.2, ao1: 0.5 });
      const R = offs(P, -0.16); s.wall(R, 1.36, 1.43, WHITE, { m: Z(0, 0, 0, fl), ao0: 0.8, ao1: 0.8 }); s.strip(R, offs(R, -0.06), 1.43, true, WHITE, { m: Z(0, 0, 0, fl) });
      if (fi === 0) run(offs(P, 0.05), y1 + 0.02, fl ? 3 : 1);
    }
    for (let i = -1; i <= nb; i++) { const a = i < 0 ? 0 : e + bw * i, b = i < 0 ? e : i === nb ? len : e + bw * (i + 1), mid = (a + b) / 2, fl = mid > zone ? 1 : 0, w = b - a; const P = offs(sub(A, a, b), -0.78), L = along(P), T = L.at(-1); // glass, uv.x runs over the room
      for (let k = 0; k < P.length - 1; k++) { const p = P[k], q = P[k + 1]; s.quad([p[0], 0.5, -p[1]], [q[0], 0.5, -q[1]], [q[0], yT, -q[1]], [p[0], yT, -p[1]], [255, 255, 255], { ao: [0.5, 0.5, 0.42, 0.42], uv: [[(L[k] / T) * w, 0.5], [(L[k + 1] / T) * w, 0.5], [(L[k + 1] / T) * w, yT], [(L[k] / T) * w, yT]], m: Z(K.glass, fi * 16 + i + 1, Math.round(w * 10), fl) }); }
      const p = at(A, b); if (i < nb) { const t = dir(at(A, b - 0.3), at(A, b + 0.3)), n = right(t); const c0 = add(add(p, t, -0.3), n, -0.36), c1 = add(add(p, t, 0.3), n, -0.36), d1 = add(add(p, t, 0.3), n, -0.8), d0 = add(add(p, t, -0.3), n, -0.8); s.wall([d0, c0, c1, d1], 0.6, yT, BEIGE2, { ao0: 0.7, ao1: 0.4, m: Z(0, 0, 0, fl) }); } }
    // corner balconies
    [0, 1].forEach((end) => { const P = PYL[end ? [0, 1, 2][fi] : [2, 0, 1][fi]], B = cornerPath(f, end, P), fl = fi === 0 && end ? 1 : 0, m = Z(0, 0, 0, fl);
      s.parapet(B, -0.65, 1.25, 0.14, WHITE, { yi: 0.02, ao0: 0.86, ao1: 1, aoI: 0.35, m }); const C = end ? f.R : f.L; const ring = end ? [...B, C, at(A, len - 2.5)] : [...B, at(A, 2.5), C]; s.flat(ring, 0.02, true, [150, 146, 140], { ao: 0.4, m }); s.flat(ring, -0.65, false, [190, 184, 172], { ao: 0.42, m });
      const pf = end ? [add(C, dir(P[0], P[1]), 0.8), add(C, dir(P[0], P[1]), 3.2)] : [add(C, dir(P.at(-1), P.at(-2)), 3.2), add(C, dir(P.at(-1), P.at(-2)), 0.8)]; const o = offs(pf, 0.03); s.quad([o[0][0], 0.1, -o[0][1]], [o[1][0], 0.1, -o[1][1]], [o[1][0], 2.35, -o[1][1]], [o[0][0], 2.35, -o[0][1]], [255, 255, 255], { ao: [0.3, 0.3, 0.35, 0.35], uv: [[0, 0.5], [2.4, 0.5], [2.4, yT], [0, yT]], m: Z(K.glass, fi * 16 + 12 + end, 24, fl) });
      if (fi === 0) run(offs(B.slice(1, 4), 0.05), 1.27, fl ? 3 : 1); });
  });
  return s;
}
// ---- everything that is not repeated
export function towerBody() {
  const s = new Solid(), pan = Z(K.panel, 13, 32, 1); const led = (P, y0, y1) => run(P, (y0 + y1) / 2); const v = (p, n, y0, y1) => { const a = add(p, n, 0.05); LINES.push([a[0], y0, -a[1], a[0], y1, -a[1], 0]); };
  for (const P of PYL) s.wall(P, 0, CR1, BEIGE, { m: pan, ao0: 0.9 });
  // fine cap line on the parapet, roof inside
  const ring = OUTLINE, I = offs(ring, -0.45, true); s.strip([...ring, ring[0]], [...I, I[0]], CR1, true, [196, 190, 178]); s.wall([...I].reverse(), CR1 - 1.3, CR1, BEIGE2, { closed: true, ao0: 0.45, ao1: 0.85 }); s.flat(I, CR1 - 1.3, true, [150, 146, 139], { m: Z(K.matte, 1), ao: 0.86 });
  [S, NE, W].forEach((f, fi) => { const A = arcOf(f), len = along(A).at(-1);
    s.wall(A, CR0, CR1, BEIGE, { m: pan, ao0: 0.9 }); const D = offs(A, -3.1); s.strip(A, D, CR0, false, [120, 114, 104], { ao0: 0.4, ao1: 0.1 });
    // recess: floor, glazing in white frames, jambs
    s.strip(A, D, TOP + 0.05, true, BEIGE2, { ao0: 0.7, ao1: 0.25 }); s.wall(A, TOP - 0.55, TOP + 0.35, BEIGE, { m: Z(K.panel, 15), ao0: 0.7 }); s.strip(A, offs(A, -0.3), TOP + 0.35, true, BEIGE); if (fi === 0) led(offs(A, 0.05), TOP + 0.33, TOP + 0.4);
    const G = offs(A, -2.7), L = along(G), T = L.at(-1); for (const [y0, y1, id] of [[TOP + 0.05, 74.9, 0], [75.4, CR0, 1]]) for (let k = 0; k < G.length - 1; k++) { const p = G[k], q = G[k + 1]; s.quad([p[0], y0, -p[1]], [q[0], y0, -q[1]], [q[0], y1, -q[1]], [p[0], y1, -p[1]], [255, 255, 255], { ao: [0.45, 0.45, 0.3, 0.3], uv: [[L[k], y0], [L[k + 1], y0], [L[k + 1], y1], [L[k], y1]], m: Z(K.glass, fi * 16 + 200 + id, 0, 4) }); }
    s.wall(offs(A, -2.62), 74.9, 75.4, BEIGE2, { ao0: 0.4, ao1: 0.4 });
    for (const end of [0, 1]) { const C = end ? f.R : f.L, t = end ? dir(at(A, len - 0.6), C) : dir(at(A, 0.6), C), n = end ? right(t) : [-right(t)[0], -right(t)[1]], inn = add(C, n, -3.2); s.wall(end ? [inn, C] : [C, inn], TOP - 0.6, CR0, BEIGE2, { m: Z(K.panel, 13, 32, 1), ao0: 0.45, ao1: 0.4 }); if (fi === 0) v(C, end ? dir([0, 0], add(n, right(dir(PYL[0][0], PYL[0][1])))) : dir([0, 0], add(n, right(dir(PYL[2].at(-2), PYL[2].at(-1))))), TOP, CR1); }
    if (fi === 0) { led(offs(A, 0.06), CR0 - 0.04, CR0 + 0.04); led(offs([...PYL[2].slice(-2, -1), ...A, PYL[0][1]], 0.06), CR1 - 0.05, CR1 + 0.04); }
    // projecting bay with eight tall windows
    const a0 = len * 0.155, a1 = len * 0.845, F = offs(sub(A, a0, a1), 1.35), B0 = offs(sub(A, a0 - 0.5, a1 + 0.5), -2.7), y0 = TOP + 0.5, y1 = 78.2, w0 = y0 + 2.0, w1 = w0 + 3.9; const FL = along(F), FT = FL.at(-1), pitch = FT / 8.25;
    const rim = [B0[0], F[0], ...F.slice(1, -1), F.at(-1), B0.at(-1)]; s.wall([B0[0], F[0]], y0, y1, BEIGE2, { m: Z(K.panel, 15), ao0: 0.55, ao1: 0.7 }); s.wall([F.at(-1), B0.at(-1)], y0, y1, BEIGE2, { m: Z(K.panel, 15), ao0: 0.55, ao1: 0.7 });
    s.wall(F, y0, w0, BEIGE2, { m: Z(K.panel, 14), ao0: 0.85 }); s.wall(F, w1, y1, BEIGE2, { m: Z(K.panel, 14) }); s.strip(F, B0.length === F.length ? B0 : offs(F, -4), y0, false, [140, 134, 122], { ao0: 0.45, ao1: 0.1 }); s.strip(F, offs(F, -4), y1, true, [170, 164, 152], { ao0: 0.9, ao1: 0.4 });
    let u = 0; for (let i = 0; i < 8; i++) { const c = pitch * (i + 0.625), h = 1.02, q0 = c - h, q1 = c + h; s.wall(sub(F, u, q0), w0, w1, BEIGE2, {}); const g = offs(sub(F, q0, q1), -0.22), gl = along(g); for (let k = 0; k < g.length - 1; k++) s.quad([g[k][0], w0, -g[k][1]], [g[k + 1][0], w0, -g[k + 1][1]], [g[k + 1][0], w1, -g[k + 1][1]], [g[k][0], w1, -g[k][1]], [255, 255, 255], { ao: [0.8, 0.8, 0.6, 0.6], uv: [[gl[k], 0], [gl[k + 1], 0], [gl[k + 1], w1 - w0], [gl[k], w1 - w0]], m: Z(K.glass, fi * 16 + 220 + i, 20, 5) });
      const e0 = at(F, q0), e1 = at(F, q1), g0 = g[0], g1 = g.at(-1); s.wall([e0, g0], w0, w1, WHITE, { ao0: 0.7 }); s.wall([g1, e1], w0, w1, WHITE, { ao0: 0.7 }); s.strip([e0, e1], [g0, g1], w0, true, WHITE, { ao0: 0.9, ao1: 0.7 }); u = q1; } s.wall(sub(F, u, FT), w0, w1, BEIGE2, {});
    if (fi === 0) { const o = offs(F, 0.05); led(o, y1 - 0.1, y1); led(o, y0, y0 + 0.1); v(F[0], right(dir(F[0], F[1])), y0, y1); v(F.at(-1), right(dir(F.at(-2), F.at(-1))), y0, y1); }
    // closed block above the end balconies of the two rear facades
    if (fi) for (const end of [0, 1]) { const P = PYL[end ? [0, 1, 2][fi] : [2, 0, 1][fi]], B = cornerPath(f, end, P), C = end ? f.R : f.L; const r = end ? [...B, C, at(A, len - 2.5)] : [...B, at(A, 2.5), C]; s.wall(B, TOP + 0.1, TOP + 6.4, BEIGE, { m: pan, ao0: 0.8 }); s.flat(r, TOP + 0.1, false, BEIGE2, { ao: 0.4 }); s.flat(r, TOP + 6.4, true, BEIGE2); }
    // wall between the podium roof and the first room floor
    s.wall(offs(A, -0.02), 0, BASE - 0.5, BEIGE2, { m: Z(K.panel, 15, 30), ao0: 0.6 });
  });
  const nS = right(dir(PYL[2][3], PYL[2][4])); v([12.5, 63.6], dir([0, 0], add(right(dir([12.5, 63.6], S.L)), dir(S.L, [12.5, 63.6]))), 0.5, CR1); v([53.1, 77.6], dir([0, 0], add(right(dir(S.R, [53.1, 77.6])), dir(S.R, [53.1, 77.6]))), 0.5, CR1);
  // ---- emblems on the pylons: a thin ring with the initials
  const disc = (P, a, y) => { const p = add(P, a.d, a.s), n = a.n, t = a.d, N = 44; const O = (r) => [...Array(N).keys()].map((i) => { const k = (i / N) * Math.PI * 2; return [Math.sin(k) * r, Math.cos(k) * r]; }); const pt = (q, d) => { const e = add(add(p, t, q[0]), n, d); return [e[0], y + q[1], -e[1]]; }; const o = O(1.62), i = O(1.5); const nn = [n[0], 0, -n[1]];
    for (let k = 0; k < N; k++) { const j = (k + 1) % N; s.quad(pt(o[j], 0.02), pt(o[k], 0.02), pt(o[k], 0.3), pt(o[j], 0.3), [120, 112, 100], {}); s.quad(pt(o[k], 0.3), pt(i[k], 0.3), pt(i[j], 0.3), pt(o[j], 0.3), [236, 232, 224], { n: nn, m: Z(K.sign, 1) }); s.quad(pt(i[k], 0.24), pt([0, 0], 0.24), pt([0, 0], 0.24), pt(i[j], 0.24), [74, 68, 60], { n: nn, m: Z(K.matte) }); }
    mono(1.42, (q, dep) => pt(q, 0.27 + dep), nn, 0.05); };
  // the initials, centred on the origin of a flat frame
  function mono(em, pt, n, dep) { const w = (glyphs.R[0] + glyphs.C[0]) * em; let u = -w / 2; for (const c of 'RC') { const x = u; glyph(s, glyphs[c][1], (q, d = 0) => pt([x + q[0] * em, (q[1] - 0.35) * em], d), n, dep); u += glyphs[c][0] * em; } }
  const emb = (P, a, b) => { const d = dir(P[a], P[b]), l = Math.hypot(P[b][0] - P[a][0], P[b][1] - P[a][1]); disc(P[a], { d, s: l / 2, n: right(d) }, 85.9); };
  for (const P of PYL) { emb(P, 0, 1); emb(P, P.length - 2, P.length - 1); }
  // ---- sign along the crown, two lines
  { const A = arcOf(S, 80), O = offs(A, 0.42), LO = along(O).at(-1), LA = along(A).at(-1);
    for (const [txt, em, y, gap] of [['INTERACTIVE 3D TOUR', 2.02, 86.05, 0.05], ['RAUL CIOLEA', 1.24, 84.05, 0.2]]) {
      const adv = (c) => (c === ' ' ? 0.34 + gap : glyphs[c][0] + gap) * em; let w = -gap * em; for (const c of txt) w += adv(c); let u = (LO - w) / 2;
      for (const c of txt) { if (c !== ' ') { const P = at(O, u), Q = at(O, u + glyphs[c][0] * em), d = dir(P, Q), n = right(d); glyph(s, glyphs[c][1], (q, dep = 0) => { const e = add(add(P, d, q[0] * em), n, dep); return [e[0], y + q[1] * em, -e[1]]; }, [n[0], 0, -n[1]], 0.16); } u += adv(c); }
      const r = offs(sub(A, (LA - w) / 2 - 0.3, (LA + w) / 2 + 0.3), 0.34); s.wall(r, y - 0.2, y - 0.12, DARK, {}); s.strip(r, offs(r, -0.3), y - 0.12, true, DARK, {}); } }
  roof(s); podium(s, led, v); return s;
}
// extruded letter; contours come from the font, y up, clockwise outside
import earcut from 'earcut';
function glyph(s, C, pt, n, dep = 0) {
  const area = (c) => c.reduce((a, p, i) => { const q = c[(i + 1) % c.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2; const inside = (p, c) => { let r = false; for (let i = 0, j = c.length - 1; i < c.length; j = i++) if (c[i][1] > p[1] !== c[j][1] > p[1] && p[0] < ((c[j][0] - c[i][0]) * (p[1] - c[i][1])) / (c[j][1] - c[i][1]) + c[i][0]) r = !r; return r; };
  const outer = C.filter((c) => area(c) < 0), holes = C.filter((c) => area(c) > 0); const m = [K.sign, 1, 0, 0];
  for (const o of outer) { const hs = holes.filter((h) => inside(h[0], o)), pts = [...o], idx = []; for (const h of hs) { idx.push(pts.length); pts.push(...h); } const T = earcut(pts.flat(), idx), b = s.p.length / 3; for (const q of pts) { const P = pt(q, dep); s.v(P[0], P[1], P[2], n, [244, 244, 240], 1, q[0], q[1], m); } for (let i = 0; i < T.length; i += 3) { const [a, c, d] = [T[i], T[i + 1], T[i + 2]], g = (pts[c][0] - pts[a][0]) * (pts[d][1] - pts[a][1]) - (pts[d][0] - pts[a][0]) * (pts[c][1] - pts[a][1]); if (g > 0) s.i.push(b + a, b + c, b + d); else s.i.push(b + a, b + d, b + c); }
    if (dep) for (const c of [o, ...hs]) for (let i = 0; i < c.length; i++) { const a = c[i], q = c[(i + 1) % c.length]; if (Math.hypot(a[0] - q[0], a[1] - q[1]) < 0.02) continue; s.quad(pt(q, 0), pt(a, 0), pt(a, dep), pt(q, dep), [214, 214, 210], { m: [K.sign, 0, 0, 0] }); } }
}
function roof(s) {
  const y = CR1 - 1.3, g = [168, 164, 156]; const b = (cx, cn, w, d, h, a, col, o = {}) => { const c = Math.cos(a), q = Math.sin(a), P = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([i, j]) => [cx + (i * c - j * q) / 2, cn + (i * q + j * c) / 2]); s.prism(P, o.y ?? y, (o.y ?? y) + h, col, { ao0: 0.55, aoT: 1, ...o }); };
  b(29.6, 85.2, 13, 9.5, 3.6, 0.34, BEIGE2, { m: Z(K.panel, 15, 0) }); b(29.6, 85.2, 13.5, 10, 0.25, 0.34, [196, 190, 178], { y: y + 3.6 }); b(27.2, 84.3, 4.2, 4.2, 2.2, 0.34, g, { y: y + 3.8 });
  for (const [e, n, a] of [[41.5, 79.6, 0.34], [44.6, 80.7, 0.34], [41, 84.2, 0.34], [20.6, 78, 1.9], [19.6, 81.2, 1.9], [22, 74.4, 1.9], [24.8, 97.4, -0.75], [27.6, 95.2, -0.75], [20.6, 94.8, 1.5]]) { b(e, n, 2.6, 1.9, 0.25, a, DARK); b(e, n, 2.4, 1.7, 1.5, a, [190, 192, 193], { y: y + 0.25 }); s.cyl(e, y + 1.75, -n, 0.62, 0.62, 0.16, [70, 72, 74], 12); }
  for (const [e, n, l, a] of [[36.4, 79.4, 9, 0.34], [24, 91, 8, -0.75], [34.5, 90.5, 6, 1.2]]) b(e, n, l, 0.7, 0.6, a, STEEL, { y: y + 0.35 });
  s.cyl(29.6, y + 3.8, -86.4, 0.34, 0.26, 5, [198, 60, 52], 8); s.cyl(29.6, y + 8.8, -86.4, 0.26, 0.2, 5, [226, 226, 222], 8); s.cyl(29.6, y + 13.8, -86.4, 0.2, 0.08, 5.5, [198, 60, 52], 8); s.cyl(29.6, y + 19.2, -86.4, 0.22, 0.22, 0.34, [255, 40, 26], 8, { m: Z(K.lamp, 3) });
  for (const [h, w] of [[8, 1.5], [11, 1.2], [14.5, 0.9]]) { s.box(29.6 - w, y + h, -86.45, 29.6 + w, y + h + 0.07, -86.35, STEEL); s.box(29.55, y + h, -86.4 - w, 29.65, y + h + 0.07, -86.4 + w, STEEL); }
  for (const [e, n] of [[33.5, 83], [25, 88.4]]) { s.cyl(e, y + 3.8, -n, 0.05, 0.05, 1.1, STEEL, 6); s.cyl(e, y + 4.9, -n, 0.15, 0.95, 0.35, [228, 228, 226], 14); }
}
export const SPOD = [[21.4, 60.1], [26.2, 57.1], [26.5, 55], [26.5, 52.9], [26.3, 51.7], [29.3, 54.1], [33.6, 56.3], [38.2, 58.1], [43.8, 59.6], [48.7, 60.1], [47.6, 61.6], [46.6, 63.3], [46.2, 65.2], [48.2, 69.7]];
function podium(s, led, v) {
  const GL = (P, y0, y1, id, kind = 6) => { const L = along(P); for (let k = 0; k < P.length - 1; k++) s.quad([P[k][0], y0, -P[k][1]], [P[k + 1][0], y0, -P[k + 1][1]], [P[k + 1][0], y1, -P[k + 1][1]], [P[k][0], y1, -P[k][1]], [255, 255, 255], { ao: [0.7, 0.7, 0.5, 0.5], uv: [[L[k], y0], [L[k + 1], y0], [L[k + 1], y1], [L[k], y1]], m: Z(K.glass, id, 0, kind) }); };
  const front = SPOD.slice(4, 10), dense = arc3(front[0], front[2], front[5], 24), side = SPOD.slice(9);
  // south podium: planted roof, solid upper band, glazed storeys behind raking fins
  const roofRing = [...SPOD.slice(0, 4), ...dense, ...SPOD.slice(10), ...arcOf(S, 24).reverse().slice(1)]; s.flat(roofRing, BASE - 0.35, true, [70, 118, 52], { m: Z(K.lawn) });
  s.parapet([...SPOD.slice(0, 4), ...dense, ...SPOD.slice(10)], 11.2, BASE + 0.25, 0.42, BEIGE, { m: Z(K.panel, 15, 20), yi: BASE - 0.4, cap: [204, 198, 186] }); const B = [...SPOD.slice(0, 4), ...dense, ...SPOD.slice(10)], In = offs(B, -0.9); s.strip(B, In, 11.2, false, [120, 114, 104], { ao0: 0.5, ao1: 0.15 }); GL(In, 0.2, 11.2, 240); s.wall(offs(In, 0.06), 5.0, 5.5, BEIGE2, { ao0: 0.5, ao1: 0.5 });
  const L = along(dense).at(-1); for (let i = 0; i <= 11; i++) { const p = at(dense, (L * i) / 11), q = at(dense, Math.min(L, (L * i) / 11 + 0.1)), d = i === 11 ? dir(at(dense, L - 0.1), p) : dir(p, q), n = right(d); s.prism([add(add(p, d, -0.16), n, -0.9), add(add(p, d, 0.16), n, -0.9), add(add(p, d, 0.16), n, 0.25), add(add(p, d, -0.16), n, 0.25)].reverse().reverse(), 0, 11.6, BEIGE, { ao0: 0.8 }); if (i % 2 === 0) v(add(p, n, 0.24), n, 5.8, 14.8); }
  led(offs(dense, 0.05), BASE + 0.18, BASE + 0.25);
  // gravel between the planting and the parapet
  for (const [a, b] of [[-0.40, -1.45], [-1.45, -0.40]]) s.strip(offs(B, a), offs(B, b), BASE - 0.31, true, [176, 170, 158], { m: Z(K.matte, 1) }); /* drawn from both sides: in the sharp corner the inner line crosses itself */ { const T = arcOf(S, 24); s.strip(T, offs(T, 1.05), BASE - 0.32, true, [176, 170, 158], { m: Z(K.matte, 1) }); }
  // entrance canopy over the drive
  const C = [[26.3, 51.7], [32.2, 44], [37.3, 46.5], [41.1, 48.1], [45.6, 49.6], [49.2, 50.3], [48.7, 60.1]], cf = arc3(C[1], C[3], C[5], 18), rim = [C[0], ...cf, C[6]]; s.wall(rim, 5.1, 6.35, [206, 200, 188], { m: Z(K.panel, 20), ao0: 0.9 }); s.flat([...rim, ...dense.slice(1, -1).reverse()], 6.3, true, [168, 164, 156], { m: Z(K.matte, 1) }); s.flat([...rim, ...dense.slice(1, -1).reverse()], 5.1, false, [214, 206, 190], { m: Z(K.lamp, 4), ao: 0.7 }); led(offs(cf, 0.05), 5.1, 5.18);
  for (const t of [0.04, 0.35, 0.66, 0.96]) { const p = at(offs(cf, -1.4), along(offs(cf, -1.4)).at(-1) * t); s.cyl(p[0], 0, -p[1], 0.38, 0.38, 5.15, [198, 192, 180], 14, { ao0: 0.6 }); }
  // the two rear podiums
  const NW = [[9.4, 102.2], [2.3, 95.5], [2.6, 92], [2.4, 88.3], [1.8, 84.6], [1, 81.1], [7, 75.7]], NEp = [[49.4, 90.7], [50.6, 99.4], [48.2, 101.1], [45.6, 103.4], [43, 106.6], [40.9, 109.7], [30.4, 109.9]];
  for (const [P, h, f] of [[NW, 17, W], [NEp, 14, NE]]) { s.parapet(P, h - 3.4, h, 0.35, BEIGE, { m: Z(K.panel, 15, 34), yi: h - 0.6 }); s.wall(P, 0, 0.6, BEIGE2, { ao0: 0.6 }); for (let y = 0.6, i = 0; y < h - 3.5; y += (h - 4) / Math.round((h - 4) / 3.4), i++) { const pitch = (h - 4) / Math.round((h - 4) / 3.4); GL(offs(P, -0.3), y, y + pitch - 1.1, 244 + i, 7); s.wall(P, y + pitch - 1.1, y + pitch, BEIGE2, { m: Z(K.panel, 15), ao0: 0.8 }); s.strip(P, offs(P, -0.3), y + pitch - 1.1, false, BEIGE2, { ao0: 0.4, ao1: 0.2 }); } s.flat([...P, ...arcOf(f, 24).reverse().slice(1, -1)], h - 0.6, true, [160, 156, 149], { m: Z(K.matte, 1) });
    for (const t of [0.2, 0.42, 0.68]) { const p = at(offs(P, -3), along(offs(P, -3)).at(-1) * t); s.box(p[0] - 1.3, h - 0.6, -p[1] - 0.9, p[0] + 1.3, h + 0.9, -p[1] + 0.9, [190, 192, 193], { ao0: 0.6 }); } }
}
// ---- the open floor: slabs around the apartment terrace, in the city frame, y relative to the floor
export function openFloor() {
  const s = new Solid(), q = (x, z) => aptToPlan(x, z), W2 = [236, 236, 234]; const A = arcOf(S), len = along(A).at(-1), bw = (len - 4.4) / 8, zone = 2.2 + bw * 5;
  const T = [at(A, zone), q(-4.55, 6.02), q(2.42, 6.02), q(2.42, 4.42), ...cornerPath(S, 1, PYL[0]).slice(2), S.R]; const ring = [...T, at(A, len - 3), at(A, len - 6), at(A, len - 9)].filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 0.05);
  for (const [y0, y1] of [[-0.42, -0.03], [2.735, 3.02]]) { s.wall(T, y0, y1, W2, { ao0: 0.9 }); s.flat(ring, y1, true, [170, 166, 160], { ao: 0.6 }); s.flat(ring, y0, false, [214, 210, 202], { ao: 0.5 }); }
  run(offs(T.slice(1, -2), 0.06), -0.2, 2);
  // facade beside the terrace, on the kitchen side and up to the pylon
  const wl = (a, b, y0, y1, o = {}) => s.wall([q(...a), q(...b)], y0, y1, o.col || BEIGE, { m: Z(K.panel, 15), ao0: 0.7, ao1: 0.55 }); { const a = at(A, zone), b = q(-4.42, 3.95); s.wall([add(a, dir(a, b), 0), b], -0.03, 2.735, BEIGE, { m: Z(K.panel, 15), ao0: 0.7, ao1: 0.5 }); } wl([5.35, 2.5], [6.6, 2.5], -0.03, 2.735);
  return s;
}
export const hitRing = OUTLINE;
