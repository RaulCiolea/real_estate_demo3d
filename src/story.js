// The page as a film that the reader winds by scrolling. The scene keeps its place, what it shows follows the page:
// 0 the tower alone on black, 1 the city around it at sunset, 2 the night and the line of one floor, 3 the apartment without its ceiling, 4 the tower at night, where the page ends.
// The rooms, their reflections and the hour of the tour are not touched: whoever enters begins at the tower on black, in the light of the tour.
import * as THREE from 'three';
import { ss } from './env.js';
import { Orbit } from './orbit.js';

const { clamp, lerp: mix } = THREE.MathUtils, IN = 2.62, OUT = 3.5, /* between these two the apartment is on screen */ NIGHT = 2.1;
// a smooth curve through the values y at the places x that never goes past them
function curve(x, y, t) {
  let i = 0; while (i < x.length - 2 && t > x[i + 1]) i++; const d = (k) => (k < 0 || k > x.length - 2 ? 0 : (y[k + 1] - y[k]) / (x[k + 1] - x[k])), m = (k) => { const a = d(k - 1), b = d(k); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const h = x[i + 1] - x[i], u = clamp((t - x[i]) / h, 0, 1), v = 1 - u; return y[i] + (y[i + 1] - y[i]) * u * u * (3 - 2 * u) + h * u * v * (m(i) * v - m(i + 1) * u);
}

export class Story {
  // place: () => { to, hidden, end }, where the page stands, whether it covers the scene, and how much of the footer has come in; home: the tour is about to begin, the film stays at its first picture
  constructor(T) { Object.assign(this, { T, to: 0, at: 0, dip: 0, dim: 0, light: 0, cut: null, said: -1, o: new Orbit({}), place: null, home: false }); }
  get away() { return this.at > 0.004 || !!this.cut; }

  // the compositions: az, y, ty the camera around the tower, its height and the height it looks at; the tower stands at X and reaches from `top` (its roof; the antenna needs about 0.08 more) to `foot`, in shares of the frame
  keys() {
    const T = this.T, up = T.tall, h = T.h, free = up > 0.5 ? clamp((T.hero.free || h * 0.64) / h, 0.3, 1) : 1, id = [T.w, h, free].join(); if (this.id === id) return this.K; this.id = id; const p = (phone, wide) => mix(wide, phone, up);
    const list = [
      { t: 0, az: -0.30, y: 17, ty: 45, fov: 28, X: p(0.5, 0.71), top: p(0.082, 0.105), foot: free * p(1.02, 1.04) },
      { t: 0.4, az: -0.25, y: 74, ty: 52, fov: p(36, 31), X: p(0.5, 0.7), top: p(0.095, 0.11), foot: p(0.72, 0.9) },
      { t: 1, az: -0.13, y: 122, ty: 46, fov: p(42, 34), X: p(0.5, 0.68), top: p(0.12, 0.13), foot: p(0.6, 0.76) },
      { t: 2, az: 0.17, y: 84, ty: 54, fov: p(42, 36), X: p(0.64, 0.68), top: p(0.1, 0.13), foot: p(0.73, 0.98) },
      { t: 2.6, az: 0.3, y: 68, ty: 60, fov: p(42, 38), X: p(0.54, 0.6), top: -0.34, foot: 1.5 },
      { t: 4, az: 0.14, y: 27, ty: 47, fov: p(38, 34), X: p(0.5, 0.69), top: p(0.09, 0.1), foot: p(0.7, 0.88) },
    ];
    for (const q of list) q.R = this.fit(q); this.K = Object.fromEntries(Object.keys(list[0]).map((k) => [k, list.map((q) => q[k])])); return this.K;
  }
  // how far the camera has to stand for the tower to fill its part of the frame
  fit(q) { let a = 60, b = 900; for (let i = 0; i < 18; i++) { const R = (a + b) / 2; this.T.shot({ ...q, R }); const k = this.T.E.cam, y = (H) => new THREE.Vector3(30, H, -82).project(k).y / 2; if (y(98) - y(0) > q.foot - q.top) a = R; else b = R; } return (a + b) / 2; }

  // a leap in the page, or a reader who asked for less motion: the picture goes dark for a moment instead of racing through everything between
  leap() { const T = this.T, me = (this.cut = {}), on = () => this.cut === me; T.tween(200, (k) => { if (on()) this.dip = k; }).then(() => { if (!on()) return; this.at = this.goal(); return T.tween(360, (k) => { if (on()) this.dip = 1 - k; }); }).then(() => { if (on()) { this.dip = 0; this.cut = null; } }); }
  // The film goes no further than what has been loaded: the first picture waits for the city, the night for the apartment
  goal() { const T = this.T, to = T.calm ? Math.round(this.to) : this.to; return to > OUT ? to : Math.min(to, T.ready ? 3 : T.town ? NIGHT : 0); }
  get held() { return !this.T.ready && this.to > NIGHT && this.to < OUT; }
  get still() { return !this.cut && Math.abs(this.at - this.goal()) < 0.02 && (this.light >= 1 || !this.at); } // at rest, or as good as; and the city is not lighting up either

  step(dt) {
    const T = this.T, E = T.E, H = T.hero, p = this.home ? { to: 0 } : this.place?.(); if (p) { this.to = p.to; if (p.hidden) { this.at = this.goal(); this.cut = null; this.dip = 0; } } const to = this.goal(), before = this.at;
    if (!this.cut) { if (Math.abs(to - this.at) > (T.calm ? 0.001 : 1.35)) this.leap(); else { const d = to - this.at; this.at = Math.abs(d) < 0.0006 ? to : this.at + d * (1 - Math.exp(-dt * 5.5)); } }
    const t = this.at, plan = t > IN && t < OUT && !!T.ready, moving = this.at !== before || this.at !== to || !!this.cut; if (T.town) this.light = Math.min(1, this.light + dt / 2.4); // a city that is ready only now lights up by itself, wherever the page stands
    const k = t >= OUT ? this.light : plan ? 1 : clamp((t - 0.04) / 0.86, 0, 1) * this.light, n = !T.town || plan || t <= 1.15 ? T.S.n : t >= 1.9 ? 1 : mix(T.S.n, 1, ss(1.15, 1.9, t));
    if (E.apt.ready && !!E.apt.cut !== plan) E.apt.setDollhouse(plan); if (Math.abs(n - E.n) > 0.0015 || (n !== E.n && (n === 1 || n === T.S.n)) || (E.city.sliding && !moving)) { E.dusk(n, moving); T.uncover(k); } else if (k !== E.studioK) T.uncover(k); if (!k && E.open) E.setOpen(false);
    const dark = Math.max(this.dip, t < IN ? ss(2.36, 2.6, t) : t < OUT ? 1 - ss(IN + 0.02, 2.88, t) : 1 - ss(OUT, 3.8, t), 0.32 * ss(1.2, 1.5, t) * (1 - ss(1.6, 1.9, t)) /* dusk */, (p?.end || 0) * 0.8 /* the light goes down where the page ends */); if (dark !== this.dim) { this.dim = dark; T.dark(T.dk); }
    if (plan) this.model(t); else { const K = this.keys(), q = {}; for (const id in K) q[id] = curve(K.t, K[id], t); const a = 1 - ss(0, 1, t), f = 1 - Math.exp(-dt * 2.2); H.t += dt; H.x += (H.gx - H.x) * f; H.y += (H.gy - H.y) * f; q.az += (Math.sin(H.t * 0.1) * 0.07 + H.x * 0.1) * a; q.y += H.y * 5 * a; T.shot(q); }
    const L = plan || !T.town ? 0 : ss(1.66, 1.9, t) * (1 - ss(2.14, 2.34, t)) * this.light; E.city.U.uGlow.value = L; T.emit('line', L > 0.02 ? [...T.floorEnd(T.S.floor), L] : null);
    if (Math.abs(t - this.said) > 0.004) { this.said = t; T.emit('page', t); } if (moving || this.light < 1 || (E.city.alone && !T.calm)) T.wake(1);
  }
  // the apartment turns towards the reader until it lies there as a plan
  model(t) { const T = this.T, k = ss(2.55, 3, t), q = T.planPose(this.room?.()), o = this.o; o.set(mix(-0.86, q.az, k), mix(0.42, q.el, k), q.d * mix(1.42, 1, k), q.t); o.fov = q.fov; T.shift = q.shift; T.orbitPose(o, true); T.apply(); }
  // back to the tower on black, in the light of the tour
  reset() { const T = this.T, E = T.E; Object.assign(this, { at: 0, dip: 0, dim: 0, cut: null, said: -1 }); if (E.apt.ready && E.apt.cut) E.apt.setDollhouse(false); if (E.n !== T.S.n) E.dusk(T.S.n, false); T.studio(); T.emit('line', null); T.shot(Object.fromEntries(Object.entries(this.keys()).map(([k, v]) => [k, v[0]]))); }
  // to where the page stands, without a way there
  snap() { this.to = this.place?.().to ?? 0; this.at = this.goal(); }
}
