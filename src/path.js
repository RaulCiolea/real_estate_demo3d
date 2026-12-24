// A camera path through time: smooth position, heading and lens through a list of key poses.
import * as THREE from 'three';
const N = 7; // x, y, z, yaw, pitch, fov, light
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const heading = (p, t) => { const x = t[0] - p[0], y = t[1] - p[1], z = t[2] - p[2]; return [Math.atan2(-x, -z), Math.atan2(y, Math.hypot(x, z))]; };
export class Path {
  // keys: { t, p: [x,y,z], look: [x,y,z], fov, n, rest, go, cut } ; `rest` makes the camera settle on that key. At the ends of a path it stands still,
  // `go` lets it move there, as a share of its average speed. `cut`: from this key on the camera is somewhere else, the picture before it dissolves into the new one
  constructor(keys) {
    const c = keys.findIndex((k) => k.cut); if (c > 0) { this.a = new Path(keys.slice(0, c)); this.b = new Path(keys.slice(c)); this.cut = keys[c].t; this.end = this.b.end; return; }
    this.k = keys; let yaw = null;
    this.v = keys.map((k) => { const [y, q] = heading(k.p, k.look); yaw = yaw === null ? y : yaw + turn(y - yaw); return [...k.p, yaw, q, k.fov, k.n ?? 0]; });
    this.m = this.v.map((b, i) => { const a = this.v[i - 1], c = this.v[i + 1]; if (keys[i].go && (a || c)) { const o = a || c, h = keys[i].t - keys[i + (a ? -1 : 1)].t; return b.map((x, j) => ((x - o[j]) / h) * keys[i].go); } if (!a || !c || keys[i].rest) return b.map(() => 0); const h0 = keys[i].t - keys[i - 1].t, h1 = keys[i + 1].t - keys[i].t;
      return b.map((x, j) => { const d0 = (x - a[j]) / h0, d1 = (c[j] - x) / h1; if (j > 2 && d0 * d1 <= 0) return 0; const m = (d0 * h1 + d1 * h0) / (h0 + h1); return j > 2 ? Math.sign(m) * Math.min(Math.abs(m), 2.6 * Math.min(Math.abs(d0), Math.abs(d1))) : m; }); });
    this.end = keys.at(-1).t; this.out = new Float64Array(N);
  }
  at(t) {
    if (this.a) return (t < this.cut ? this.a : this.b).at(t);
    const K = this.k; let i = 0; while (i < K.length - 2 && t > K[i + 1].t) i++; const h = K[i + 1].t - K[i].t, u = Math.min(1, Math.max(0, (t - K[i].t) / h)), u2 = u * u, u3 = u2 * u, A = this.v[i], B = this.v[i + 1], P = this.m[i], Q = this.m[i + 1];
    for (let j = 0; j < N; j++) this.out[j] = (2 * u3 - 3 * u2 + 1) * A[j] + (u3 - 2 * u2 + u) * h * P[j] + (3 * u2 - 2 * u3) * B[j] + (u3 - u2) * h * Q[j]; return this.out;
  }
}
const E = new THREE.Euler(0, 0, 0, 'YXZ');
export const pose = (cam, x, y, z, yaw, pitch) => { cam.position.set(x, y, z); cam.quaternion.setFromEuler(E.set(pitch, yaw, 0)); };
