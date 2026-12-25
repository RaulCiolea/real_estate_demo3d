// Movement on the floor plan: collision, path finding, room detection.
const C = 0.08, X0 = -6.95, Z0 = -6.3, W = 160, H = 160;
export class Plan {
  constructor(L) {
    this.walls = L.walls; this.fix = L.fixtures; this.rooms = L.rooms; this.leaves = L.leaves || {}; this.dyn = Object.values(this.leaves); this.free = new Uint8Array(W * H); const r = 0.155; // routes always lead around open doors
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) this.free[j * W + i] = this.inside(X0 + i * C, Z0 + j * C) && !this.hit(X0 + i * C, Z0 + j * C, r) ? 1 : 0; this.dyn = [];
  }
  inside(x, z) { return !!this.roomAt(x, z, true); }
  // the part of the living room in front of the kitchen counts as kitchen for the label
  roomAt(x, z, any) { if (!any && x < -3.6 && x > -4.3 && z > 1.5 && z < 3.65) return 'kitchen'; for (const [id, R] of this.rooms) for (const q of R) if (x >= q[0] && x <= q[2] && z >= q[1] && z <= q[3]) return id; return null; }
  hit(x, z, r) { for (const L of [this.walls, this.fix, this.dyn]) for (const q of L) { const dx = x - Math.min(Math.max(x, q[0]), q[2]), dz = z - Math.min(Math.max(z, q[1]), q[3]); if (dx * dx + dz * dz < r * r) return true; } return false; }
  slide(x, z, dx, dz, r = 0.145) { let nx = x + dx, nz = z + dz; if (!this.hit(nx, nz, r) && this.inside(nx, nz)) return [nx, nz]; if (!this.hit(x + dx, z, r) && this.inside(x + dx, z)) return [x + dx, z]; if (!this.hit(x, z + dz, r) && this.inside(x, z + dz)) return [x, z + dz]; return [x, z]; }
  cell(x, z) { return [Math.round((x - X0) / C), Math.round((z - Z0) / C)]; }
  nearest(x, z) { const [a, b] = this.cell(x, z); let best = null, bd = 1e9; for (let r = 0; r < 26 && !best; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const u = a + i, v = b + j; if (u < 0 || v < 0 || u >= W || v >= H || !this.free[v * W + u]) continue; const d = i * i + j * j; if (d < bd) { bd = d; best = [u, v]; } } return best; }
  // can a point on the floor be seen from another one? only walls count
  sight(x0, z0, x1, z1) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 12); for (let i = 1; i < n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; for (const w of this.walls) if (x > w[0] && x < w[2] && z > w[1] && z < w[3]) return false; } return true; }
  // the rooms that can be seen from a point: rays from there, and from a little to every side of it, until they meet a wall
  around(x, z) {
    let M = this.map; if (!M) { M = this.map = new Uint8Array(W * H).fill(255); this.names = [...new Set([...this.rooms].map((q) => q[0]))]; for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const a = X0 + i * C, b = Z0 + j * C; if (!this.walls.some((w) => a > w[0] && a < w[2] && b > w[1] && b < w[3])) M[j * W + i] = this.names.indexOf(this.roomAt(a, b, true)) + 1; } }
    let seen = 0; for (const [a, b] of [[0, 0], [0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]]) { const u0 = (x + a - X0) / C + 0.5, v0 = (z + b - Z0) / C + 0.5; if (u0 < 1 || v0 < 1 || u0 >= W - 1 || v0 >= H - 1) continue; for (let k = 0; k < 360; k++) { const c = Math.cos(k * 0.0174533) * 0.9, s = Math.sin(k * 0.0174533) * 0.9; for (let u = u0, v = v0; ; u += c, v += s) { const q = M[(v | 0) * W + (u | 0)]; if (q === 255) break; seen |= 1 << q; } } }
    return new Set(this.names.filter((_, i) => seen & (2 << i)));
  }
  see(a, b) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.5); for (let k = 0; k <= n; k++) { const x = Math.round(a[0] + ((b[0] - a[0]) * k) / n), y = Math.round(a[1] + ((b[1] - a[1]) * k) / n); if (!this.free[y * W + x]) return false; } return true; }
  path(x0, z0, x1, z1) {
    const s = this.nearest(x0, z0), g = this.nearest(x1, z1); if (!s || !g) return null; const G = new Float32Array(W * H).fill(1e9), P = new Int32Array(W * H).fill(-1); const si = s[1] * W + s[0], gi = g[1] * W + g[0]; const open = [[0, si]]; G[si] = 0;
    const h = (i) => Math.hypot((i % W) - g[0], ((i / W) | 0) - g[1]);
    while (open.length) { let m = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i; const [, i] = open.splice(m, 1)[0]; if (i === gi) break; const x = i % W, y = (i / W) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const u = x + dx, v = y + dy; if (u < 0 || v < 0 || u >= W || v >= H) continue; const k = v * W + u; if (!this.free[k] || !this.free[y * W + u] || !this.free[v * W + x]) continue; const c = G[i] + Math.hypot(dx, dy); if (c < G[k] - 1e-4) { G[k] = c; P[k] = i; open.push([c + h(k), k]); } } }
    if (P[gi] < 0 && gi !== si) return null; let q = [], i = gi; while (i >= 0) { q.push([i % W, (i / W) | 0]); i = P[i]; } q.reverse(); const o = [q[0]]; let a = 0; while (a < q.length - 1) { let b = q.length - 1; while (b > a + 1 && !this.see(q[a], q[b])) b--; o.push(q[b]); a = b; }
    return o.map(([x, y]) => [X0 + x * C, Z0 + y * C]);
  }
}
