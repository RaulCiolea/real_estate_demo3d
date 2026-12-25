// Cars, vans and buses as smooth shells: rings across the body from nose to tail, with the glass, lamps and pillars where the rings put them.
// x to the right, y up, the nose at -z, origin on the ground between the wheels. Every model comes in full (near), simple, and as a bare shell for the far end of the boulevard.
import { Solid, K } from './solid.js';
const BLK = [20, 20, 22], GLA = [26, 31, 36], TRIM = [40, 41, 44], RIM = [176, 179, 183], HUB = [74, 77, 82], PLATE = [232, 234, 236], LMP = [226, 230, 232], RED = [188, 20, 14], P = [255, 255, 255], ROOF = [226, 228, 226];
const paint = [P, [K.paint, 1]], glass = [GLA, [K.paint, 2]], black = [BLK, [0]], trim = [TRIM, [0]], lampF = [LMP, [K.lamp, 1]], lampR = [RED, [K.tail, 1]], white = [ROOF, [0]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const dim = (y) => Math.min(1, 0.42 + y * 0.95); // less sky reaches the lower body

// R: rings from the left sill over the roof to the right sill; look(i, k): colour and material of strip k between the rings i and i + 1
function shell(s, R, look) {
  const n = R.length, m = R[0].length, N = R.map((r, i) => r.map((_, k) => unit(cross(minus(R[Math.min(n - 1, i + 1)][k], R[Math.max(0, i - 1)][k]), minus(r[Math.min(m - 1, k + 1)], r[Math.max(0, k - 1)])))));
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < m - 1; k++) { const [c, mt] = look(i, k), q = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]].map(([a, b]) => { const p = R[a][b]; return s.v(p[0], p[1], p[2], N[a][b], c, dim(p[1]), 0, 0, mt); }); s.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
}
// a thin piece lying on the shell, on both sides of the car: strip k behind ring i, from u0 to u1 along the car and v0 to v1 up the strip
function patch(s, R, [i, k, u0, u1, v0, v1], [col, mt]) {
  for (const [q, a, b] of [[k, v0, v1], [R[0].length - 2 - k, 1 - v1, 1 - v0]]) { const at = (u, v) => [0, 1, 2].map((j) => (R[i][q][j] * (1 - u) + R[i + 1][q][j] * u) * (1 - v) + (R[i][q + 1][j] * (1 - u) + R[i + 1][q + 1][j] * u) * v), n = unit(cross(minus(at(u1, a), at(u0, a)), minus(at(u0, b), at(u0, a)))); s.quad(...[[u0, a], [u1, a], [u1, b], [u0, b]].map(([u, v]) => at(u, v).map((x, j) => x + n[j] * 0.008)), col, { m: mt }); }
}
// closes the first or the last ring with horizontal strips, look(k) as above
function cap(s, r, back, look) { const m = r.length - 1; for (let k = 0; k < m / 2; k++) { const a = r[k], b = r[m - k], c = r[m - k - 1], d = r[k + 1], [col, mt] = look(k), ao = [dim(a[1]), dim(b[1]), dim(c[1]), dim(d[1])]; if (back) s.quad(a, b, c, d, col, { m: mt, ao }); else s.quad(b, a, d, c, col, { m: mt, ao: [ao[1], ao[0], ao[3], ao[2]] }); } }
const plate = (s, x, y0, y1, z, [col, mt], x0 = -x) => { if (z < 0) s.quad([x, y0, z], [x0, y0, z], [x0, y1, z], [x, y1, z], col, { m: mt }); else s.quad([x0, y0, z], [x, y0, z], [x, y1, z], [x0, y1, z], col, { m: mt }); };
function wheel(s, sg, x, z, r, fine) { // dark arch, tyre, rim with five spokes
  const n = fine ? 10 : 7, at = (t, q, X = x) => [sg * X, r + Math.sin(t) * q, z + Math.cos(t) * q], put = (a, b, c, d, [col, mt]) => (sg < 0 ? s.quad(b, a, d, c, col, { m: mt }) : s.quad(a, b, c, d, col, { m: mt }));
  if (fine) for (let i = 0; i < 9; i++) { const a = -0.25 + (i / 9) * 3.64, b = -0.25 + ((i + 1) / 9) * 3.64; put(at(a, 0, x - 0.012), at(b, r * 1.2, x - 0.012), at(a, r * 1.2, x - 0.012), at(a, r * 1.2, x - 0.012), black); }
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; put(at(a, r * 0.66), at(b, r * 0.66), at(b, r), at(a, r), black); put(at(a, r, x - 0.22), at(a, r), at(b, r), at(b, r, x - 0.22), black); put(at(a, 0, x + 0.004), at(b, r * 0.66), at(a, r * 0.66), at(a, r * 0.66), [fine ? (i % 2 ? HUB : RIM) : [128, 131, 135], [0]]); }
}
// one side of a ring from the sill to the middle of the roof; o: [z, sill, half width, shoulder, top, half width of the top, drop of its edge]
const half = ([z, y0, w, sh, top, t, e]) => [[w * 0.93, y0, z], [w * 0.985, y0 + 0.1, z], [w, y0 + (sh - y0) * 0.55, z], [w * 0.975, sh, z], [t, top - e, z], [t * 0.9, top - e * 0.35, z], [t * 0.5, top - e * 0.06, z], [0, top, z]];
const PICK = [1, 2, 3, 4, 7], BARE = [1, 3, 4, 7]; // points of the simple model and of the shell
const ring = (o, fine, far) => { let h = half(o); if (!fine) h = (far ? BARE : PICK).map((k) => h[k]); return [...h.map(([x, y, z]) => [-x, y, z]), ...h.slice(0, -1).reverse()]; };
// number of a strip as in the full model, counted from the sill, the same on both sides
const strip = (k, fine) => (fine ? Math.min(k, 13 - k) : [1, 2, 3, 5][Math.min(k, 7 - k)]);

const CARS = [{ // saloon
  R: [[-2.15, 0.29, 0.72, 0.63, 0.67, 0.62, 0.02], [-2.08, 0.24, 0.84, 0.69, 0.755, 0.71, 0.03], [-1.78, 0.19, 0.885, 0.74, 0.82, 0.74, 0.035], [-1.33, 0.19, 0.90, 0.80, 0.89, 0.76, 0.035], [-0.98, 0.19, 0.90, 0.84, 0.95, 0.77, 0.04], [-0.28, 0.19, 0.90, 0.87, 1.39, 0.58, 0.06], [0.22, 0.19, 0.90, 0.885, 1.445, 0.585, 0.06], [0.31, 0.19, 0.90, 0.888, 1.445, 0.585, 0.06], [0.95, 0.19, 0.90, 0.90, 1.40, 0.57, 0.06], [1.28, 0.19, 0.90, 0.91, 1.23, 0.64, 0.05], [1.60, 0.19, 0.895, 0.92, 1.05, 0.72, 0.04], [2.00, 0.20, 0.88, 0.91, 1.0, 0.74, 0.03], [2.10, 0.25, 0.85, 0.87, 0.96, 0.73, 0.03], [2.15, 0.30, 0.77, 0.81, 0.87, 0.69, 0.02]],
  side: [4, 5, 7, 8], post: [6], front: [4], rear: [8, 9], eyes: [0.18, 1, 0.42, 0.44], tail: [0.1, 1, 0.75, 0.50], axles: [-1.34, 1.29], r: 0.315, mirror: [-0.74, 0.93], seams: [-0.86, 0.265, 1.02], plate: [0.42, 0.53, 0.52, 0.63]
}, { // sport utility
  R: [[-2.35, 0.34, 0.78, 0.78, 0.83, 0.68, 0.02], [-2.28, 0.30, 0.90, 0.85, 0.93, 0.77, 0.035], [-1.95, 0.25, 0.94, 0.92, 1.01, 0.80, 0.04], [-1.45, 0.25, 0.95, 0.97, 1.07, 0.82, 0.04], [-1.02, 0.25, 0.95, 1.00, 1.12, 0.83, 0.045], [-0.38, 0.25, 0.95, 1.03, 1.60, 0.66, 0.07], [0.24, 0.25, 0.95, 1.05, 1.675, 0.66, 0.07], [0.34, 0.25, 0.95, 1.053, 1.675, 0.66, 0.07], [1.15, 0.25, 0.95, 1.08, 1.66, 0.65, 0.07], [1.80, 0.25, 0.95, 1.10, 1.60, 0.64, 0.07], [2.16, 0.26, 0.93, 1.10, 1.20, 0.76, 0.05], [2.29, 0.29, 0.905, 1.05, 1.14, 0.76, 0.04], [2.35, 0.35, 0.84, 0.98, 1.05, 0.73, 0.02]],
  side: [4, 5, 7, 8], post: [6], front: [4], rear: [9], eyes: [0.3, 1, 0.4, 0.48], tail: [0.3, 1, 0.8, 0.56], axles: [-1.45, 1.36], r: 0.355, mirror: [-0.76, 1.09], seams: [-0.92, 0.29, 1.14], plate: [0.50, 0.61, 0.60, 0.71]
}, { // van
  R: [[-2.50, 0.32, 0.80, 0.80, 0.87, 0.68, 0.02], [-2.43, 0.28, 0.905, 0.89, 0.99, 0.76, 0.035], [-2.15, 0.22, 0.95, 0.98, 1.10, 0.80, 0.04], [-1.78, 0.22, 0.965, 1.06, 1.19, 0.83, 0.045], [-1.06, 0.22, 0.97, 1.12, 1.90, 0.76, 0.08], [-0.42, 0.22, 0.97, 1.13, 1.99, 0.77, 0.09], [-0.30, 0.22, 0.97, 1.13, 2.0, 0.77, 0.09], [0.78, 0.22, 0.97, 1.13, 2.01, 0.77, 0.09], [0.90, 0.22, 0.97, 1.13, 2.01, 0.77, 0.09], [1.98, 0.22, 0.97, 1.13, 2.0, 0.77, 0.09], [2.36, 0.23, 0.965, 1.13, 1.97, 0.765, 0.09], [2.46, 0.28, 0.94, 1.11, 1.91, 0.75, 0.08], [2.50, 0.32, 0.91, 1.08, 1.82, 0.73, 0.07]],
  side: [3, 4, 6, 8], post: [], front: [3], rear: [], eyes: [0.3, 1, 0.4, 0.50], tail: [0.05, 1, 0.8, 0.80], axles: [-1.55, 1.42], r: 0.34, mirror: [-1.42, 1.18], seams: [-1.28, -0.36, 0.84], plate: [0.48, 0.59, 0.50, 0.61], hatch: true
}];
// the shell alone, standing on a dark band instead of wheels: about ninety triangles, enough for a car that is a few pixels long
export function shape(kind) {
  const s = new Solid(), C = CARS[kind], n = C.R.length, f = C.front[0], b = C.rear[0] ?? n - 3, I = [0, 2, f, f + 1, b, (C.rear.at(-1) ?? n - 3) + 1, n - 1], R = I.map((i) => ring(C.R[i], false, true)), at = (q) => [1, 3, 5][Math.min(q, 5 - q)];
  shell(s, R, (j, q) => { const i = I[j], k = at(q); return k === 3 && j > 1 && j < 5 && i <= C.side.at(-1) ? glass : k === 5 && (C.front.includes(i) || C.rear.includes(i)) ? glass : paint; }); cap(s, R[0], false, () => paint); cap(s, R.at(-1), true, (q) => (C.hatch && at(q) === 3 ? glass : paint));
  const w = C.R[4][2] - 0.02, h = C.r, a = C.R[0][0] + 0.12, e = C.R[n - 1][0] - 0.12, P = [[w, a], [w, e], [-w, e], [-w, a]]; for (let i = 0; i < 4; i++) { const [x, z] = P[i], [u, v] = P[(i + 1) % 4]; s.quad([u, 0, v], [x, 0, z], [x, h, z], [u, h, v], BLK); }
  return s;
}
export function car(kind, fine) {
  const s = new Solid(), C = CARS[kind], n = C.R.length, R = C.R.map((o) => ring(o, fine));
  shell(s, R, (i, q) => { const k = strip(q, fine); if (k === 0) return trim; if (k === 3 && C.side.includes(i)) return glass; if (k === 3 && C.post.includes(i)) return black; if (k >= 5 && (C.front.includes(i) || C.rear.includes(i))) return glass; if (fine) return paint; if (i === 0) return k === 2 ? lampF : k >= 5 ? black : paint; return i === n - 2 && k === 2 ? lampR : paint; });
  cap(s, R[0], false, (q) => (strip(q, fine) === 0 ? trim : paint)); cap(s, R[n - 1], true, (q) => { const k = strip(q, fine); return k === 0 ? trim : C.hatch && k === 3 ? glass : paint; });
  const w = C.R[4][2], z0 = C.R[0][0], z1 = C.R[n - 1][0]; for (const sg of [-1, 1]) for (const z of C.axles) wheel(s, sg, w + 0.014, z, C.r, fine);
  s.quad([-w * 0.9, 0.2, z0 + 0.2], [w * 0.9, 0.2, z0 + 0.2], [w * 0.9, 0.2, z1 - 0.2], [-w * 0.9, 0.2, z1 - 0.2], BLK, { ao: [0.1, 0.1, 0.1, 0.1] });
  if (!fine) return s;
  // lamps: one band from the end face around the corner; v0, v1: height within the strip, u: how far along the side, x0: inner end on the face
  for (const [[v0, v1, u, x0], end, back] of [[C.eyes, 0, 0], [C.tail, n - 1, 1]]) {
    const look = back ? lampR : lampF, e = (v) => R[end][2].map((x, j) => x + (R[end][3][j] - x) * v), a = e(v0), b = e(v1), z = a[2] + (back ? 0.008 : -0.008);
    patch(s, R, [back ? n - 2 : 0, 2, 0, 1, v0, v1], look); patch(s, R, back ? [n - 3, 2, 1 - u, 1, v0, v1] : [1, 2, 0, u, v0, v1], look);
    for (const sg of [-1, 1]) { const q = [[sg * -a[0], a[1], z], [sg * x0, a[1], z], [sg * x0, b[1], z], [sg * -b[0], b[1], z]]; if (sg > 0 === !!back) q.reverse(); s.quad(...q, look[0], { m: look[1] }); }
  }
  patch(s, R, [0, 5, 0.12, 0.86, 0.3, 1], black); patch(s, R, [0, 6, 0.12, 0.86, 0, 1], black);
  plate(s, 0.26, C.plate[0], C.plate[1], z0 - 0.012, [PLATE, [0]]); plate(s, 0.26, C.plate[2], C.plate[3], z1 + 0.012, [PLATE, [0]]);
  for (const sg of [-1, 1]) { const [z, y] = C.mirror, a = sg > 0 ? w - 0.04 : -w - 0.17, b = sg > 0 ? w + 0.17 : -w + 0.04; s.box(a, y, z - 0.06, b, y + 0.13, z + 0.05, P, { m: [K.paint, 1], mt: [K.paint, 1], bottom: true }); for (const q of C.seams) { const y0 = C.R[5][1] + 0.12, y1 = C.R[5][3] - 0.02, X = sg * (w + 0.004); const f = [[X, y0, q - 0.008], [X, y0, q + 0.008], [X, y1, q + 0.008], [X, y1, q - 0.008]]; if (sg > 0) f.reverse(); s.quad(...f, [30, 30, 32]); } }
  return s;
}

const BUS = [[1.22, 0.30], [1.26, 0.42], [1.275, 1.02], [1.265, 1.12], [1.225, 2.42], [1.19, 2.78], [1.02, 2.96], [0, 3.02]], BAY = 1.43;
export function bus(fine) {
  const s = new Solid(), Z = [[-6, 0.90], [-5.93, 0.965], [-5.76, 1]]; if (fine) for (let j = 1; j < 8; j++) for (const d of [-0.045, 0.045]) Z.push([-5.76 + j * BAY + d, 1]); Z.push([5.68, 1], [5.92, 0.975], [6, 0.93]);
  const pts = fine ? BUS : PICK.map((k) => BUS[k]), R = Z.map(([z, f]) => { const h = pts.map(([x, y]) => [x * f, y, z]); return [...h.map(([x, y, q]) => [-x, y, q]), ...h.slice(0, -1).reverse()]; }), last = Z.length - 2;
  shell(s, R, (i, q) => { const k = strip(q, fine), right = q * 2 > R[0].length - 1; if (k === 0) return trim; if (k >= 4) return white; if (i >= last) return k === 2 && i === last ? lampR : k === 3 ? white : paint; if (k === 3) return fine && i > 1 && i % 2 ? black : glass; if (fine && right && i > 1 && [0, 3, 5].includes((i - 2) / 2)) return glass; return paint; }); // doors on the right-hand side have glass down to the step
  cap(s, R[0], false, (q) => { const k = strip(q, fine); return k === 0 ? trim : k === 3 ? glass : k === 4 ? black : k > 4 ? white : paint; }); cap(s, R[Z.length - 1], true, (q) => { const k = strip(q, fine); return k === 0 ? trim : k >= 3 ? white : paint; });
  for (const sg of [-1, 1]) for (const z of [-3.3, 2.72]) wheel(s, sg, 1.287, z, 0.48, fine);
  for (const sg of [-1, 1]) plate(s, sg * 0.88 + 0.17, 0.62, 0.80, -6.014, lampF, sg * 0.88 - 0.17);
  const pod = (w, z0, z1, h, c = ROOF) => { const a = [[-w, 2.97, z0], [w, 2.97, z0], [w, 2.97, z1], [-w, 2.97, z1]], q = 0.14, b = [[-w + q, 2.97 + h, z0 + q], [w - q, 2.97 + h, z0 + q], [w - q, 2.97 + h, z1 - q], [-w + q, 2.97 + h, z1 - q]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; s.quad(a[j], a[i], b[i], b[j], c, { ao: [0.7, 0.7, 1, 1] }); } s.quad(b[3], b[2], b[1], b[0], c); };
  pod(0.86, -2.7, 0.3, 0.27); if (!fine) return s;
  pod(0.78, 1.9, 4.7, 0.19); pod(0.36, -4.6, -3.8, 0.10, [120, 123, 126]); pod(0.36, 0.75, 1.55, 0.10, [120, 123, 126]); // air conditioning, batteries, two hatches
  for (const z of [-2.1, -0.95]) for (let i = 0; i < 1; i++) s.quad([-0.42, 3.246, z + 0.42], [0.42, 3.246, z + 0.42], [0.42, 3.246, z - 0.42], [-0.42, 3.246, z - 0.42], [64, 67, 70]);
  plate(s, 0.72, 2.52, 2.70, -6.012 + 0.6 - 0.6, [[255, 168, 40], [K.lamp, 0]]); plate(s, 0.92, 1.55, 2.34, 6.012, glass); plate(s, 0.8, 0.52, 0.94, 6.012, [[34, 35, 38], [0]]); plate(s, 0.26, 1.16, 1.28, 6.014, [PLATE, [0]]);
  for (const sg of [-1, 1]) { const x = sg > 0 ? 1.2 : -1.52; s.box(x, 1.9, -6.16, x + 0.32 * 1, 2.32, -5.98, BLK, { bottom: true }); }
  return s;
}
// soft dark patch on the asphalt under a car, half sizes in x and z
export const FOOT = [[1.0, 2.25], [1.05, 2.45], [1.07, 2.6], [1.4, 6.1]];
