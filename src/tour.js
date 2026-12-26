// The tour: what the visitor does, where the camera goes. Drawing lives in engine.js, the interface in ui.js.
import * as THREE from 'three';
import { Orbit } from './orbit.js';
import { Path, heading } from './path.js';
import { Plan } from './walk.js';
import { ROOMS, byId, NEAR, SHOTS } from './data.js';
import { keys as filmKeys, MARKS, END } from './film.js';
import { floorY, FLOOR0, FLOORS } from './city.js';
import { APT, lines } from './tower.js';
import { TERRACE_OUTSIDE } from './options.js';
import { ss, eye, tone } from './env.js';
import { Story } from './story.js';
import L from './layout.json';

const { clamp, lerp: mix } = THREE.MathUtils, V = (x, y, z) => new THREE.Vector3(x, y, z);
const soft = (t) => t * t * t * (t * (6 * t - 15) + 10), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const AXIS = V(30, 44, -82); // middle of the tower
export const TOP = FLOOR0 + FLOORS - 1;
const DOOR = { living: [TERRACE_OUTSIDE ? -2.8 : -1.92, 1.17], bedroom1: [3.5, 1.1] }; // where the camera comes in

export class Tour {
  constructor(engine, canvas, { coarse, calm, test, scale }) {
    Object.assign(this, { E: engine, cv: canvas, coarse, calm, test, fns: {}, need: 3, vt: 0, last: 0, hero: { x: 0, y: 0, gx: 0, gy: 0, t: 0 }, dk: 0, town: false, ready: false, shift: [0, 0], anims: new Set(), pts: new Map(), keysDown: new Set(), stick: { x: 0, y: 0 }, route: null, film: null, rev: null, scale: scale || 1 });
    this.S = { mode: 'site', floor: 18, n: 0.58, room: 'living', hover: 0, busy: false }; this.flip = 1; this.P = new Plan(L);
    this.W = { x: -2.45, z: -0.95, yaw: 0, pitch: 0, ty: 0, tp: 0, vx: 0, vz: 0, vy: 0, eye: 1.55, zoom: 1 }; this.cur = { p: V(0, 0, 0), yaw: 0, pitch: 0, fov: 40 };
    this.oT = new Orbit({ target: AXIS.clone(), minD: 62, maxD: 330, minEl: -0.12, maxEl: 1.05, damp: 6 }); this.oC = new Orbit({ target: V(10, 20, -40), minD: 170, maxD: 1250, minEl: 0.13, maxEl: 1.35, damp: 4.5, pan: true, box: [-620, 620, -620, 620] });
    this.oP = new Orbit({ target: V(-0.4, 0.4, 0.1), minD: 12, maxD: 90, minEl: 0.30, maxEl: 1.55, damp: 8, pan: true, box: [-5, 5, -5, 5] }); this.story = new Story(this); this.input();
  }
  on(k, f) { (this.fns[k] ||= []).push(f); return this; }
  emit(k, v) { for (const f of this.fns[k] || []) f(v); }
  wake(n = 2) { this.need = Math.max(this.need, n); }
  now() { return this.test ? this.vt : performance.now(); }
  // step(k) runs every frame with k from 0 to 1
  tween(ms, step, ease = soft) { return new Promise((done) => { this.anims.add({ t0: this.now(), ms: Math.max(1, this.calm ? Math.min(ms, 300) : ms), step, ease, done }); this.wake(); }); }
  indoors() { const a = this.a; return !this.inApt ? 0 : a.x > 2.4 ? 1 - ss(1.4, 3.0, a.z) : 1 - ss(2.7, 4.5, a.z); } // 1 in the rooms, 0 on the terrace and outside: which exposure the eye is set to
  dark(k) { this.dk = k; this.E.post.fin.uniforms.fade.value = Math.max(k, this.story.dim); this.wake(); }
  async blink(change) { await this.tween(300, (k) => this.dark(k)); await change(); this.apply(); await this.tween(460, (k) => this.dark(1 - k)); }

  // ---------- camera
  resize(w, h, dpr, k, top) { this.w = w; this.h = h; this.E.size(w, h, dpr, k, top); if (this.S.mode === 'plan') this.layPlan(); this.wake(4); }
  get tall() { return clamp((1.25 - this.w / this.h) / 0.75, 0, 1); }
  lens(f) { const k = mix(1, 1.42, this.tall); return (Math.atan(Math.tan((f * Math.PI) / 360) * k) * 360) / Math.PI; }
  look(p, at, fov) { const c = this.cur, [y, q] = heading([p.x, p.y, p.z], [at.x, at.y, at.z]); c.p.copy(p); c.yaw = y; c.pitch = q; c.fov = fov; }
  apply() { // the current pose becomes the camera of the engine
    const c = this.cur, k = this.E.cam; k.position.copy(c.p); k.quaternion.setFromEuler(new THREE.Euler(c.pitch, c.yaw, 0, 'YXZ')); k.fov = c.fov; const a = c.p.clone().applyMatrix4(this.E.Mi), d = a.z > 2 ? Math.hypot(Math.max(0, Math.abs(a.x + 1) - 4), Math.max(0, a.y - 2.7, -a.y), Math.max(0, a.z - 6)) : 0; this.a = a; this.inApt = a.y > -0.03 && a.y < 2.74 && a.z < 6 && a.z > -5.8 && a.x > -6.8 && a.x < 5.9;
    k.near = this.inApt ? 0.05 : clamp(d * 0.12, 0.05, 1); k.far = 16000; if (this.shift[0] || this.shift[1]) k.setViewOffset(this.w, this.h, this.shift[0] * this.w, this.shift[1] * this.h, this.w, this.h); else if (k.view?.enabled) k.clearViewOffset(); k.updateProjectionMatrix();
  }
  toApt() { const c = this.cur, a = c.p.clone().applyMatrix4(this.E.Mi); return { x: a.x, y: a.y, z: a.z, yaw: c.yaw - APT.rot, pitch: c.pitch }; }
  fromApt(x, y, z, yaw, pitch, fov) { const c = this.cur; c.p.set(x, y, z).applyMatrix4(this.E.M); c.yaw = yaw + APT.rot; c.pitch = pitch; c.fov = fov; }
  world(key) { if (key.f !== 'a') return key; const t = (q) => V(...q).applyMatrix4(this.E.M).toArray(); return { ...key, p: t(key.p), look: t(key.look) }; }
  // pose as a key frame, to start a path from wherever the camera is
  key(t) { const c = this.cur, d = V(-Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), -Math.cos(c.yaw) * Math.cos(c.pitch)); return { t, p: c.p.toArray(), look: c.p.clone().addScaledVector(d, 10).toArray(), fov: c.fov, rest: 1 }; }
  async fly(list, ms) { const P = new Path([this.key(0), ...list.map((k) => this.world(k))]); let t = 0; this.unveil(); await this.tween(ms, (k) => { const v = P.at(k * P.end); this.pass(P, k * P.end, t); t = k * P.end; this.cur.p.set(v[0], v[1], v[2]); this.cur.yaw = v[3]; this.cur.pitch = v[4]; this.cur.fov = v[5]; this.apply(); }, (t) => mix(t, soft(t), 0.75)); }
  // a cut in a path: the pictures just before it are kept, the last one dissolves into the place behind it
  pass(P, t, before) {
    const E = this.E, c = P.cut; if (!c) return; E.keeping = t < c && t > c - 0.45; if (before >= c || t < c) return;
    this.eyes = true; // the eye is already used to the light of the room when the picture appears
    if (E.post.fresh) { const me = (this.veil = {}); this.tween(1150, (k) => { if (this.veil !== me) return; E.veil = 1 - ss(0, 1, k); E.grow = 1 + 0.55 * k; if (k >= 1) this.unveil(); }, (k) => k); }
  }
  unveil() { this.veil = null; this.E.veil = 0; this.E.keeping = this.E.post.fresh = false; }
  // way points that lead around the tower instead of through it
  around(to, R = 92) { const p = this.cur.p, a0 = Math.atan2(p.x - AXIS.x, p.z - AXIS.z), a1 = Math.atan2(to.x - AXIS.x, to.z - AXIS.z), d = wrap(a1 - a0), n = Math.floor(Math.abs(d) / 0.62), r0 = Math.max(R, Math.hypot(p.x - AXIS.x, p.z - AXIS.z)), o = []; for (let i = 1; i <= n; i++) { const k = i / (n + 1), a = a0 + d * k, r = mix(r0, R, k); o.push({ p: [AXIS.x + Math.sin(a) * r, mix(p.y, to.y, k), AXIS.z + Math.cos(a) * r], look: [AXIS.x, mix(AXIS.y, to.y, k), AXIS.z], fov: this.lens(42) }); } return o; }

  // ---------- light and floor
  setLight(n, final = true) { const out = !this.inApt && this.S.mode !== 'plan'; this.S.n = n; this.E.setLight(n, final, !out); if (this.rev) this.E.setStudio(this.rev.k); this.wake(3); this.emit('light', n); }
  async lightTo(n) { const a = this.S.n, id = (this.lt = {}), d = Math.abs(n - a); if (d < 0.004) return this.setLight(n, true); let i = 0; await this.tween(700 + 1500 * d, (k) => { if (this.lt === id && (this.E.hi || !(i++ % 2))) this.setLight(mix(a, n, k), false); }); if (this.lt === id) { this.setLight(n, true); this.emit('state'); } }
  setFloor(f) { f = clamp(Math.round(f), FLOOR0, TOP); if (f === this.S.floor && this.E.floor === f) return; const a = this.inApt || this.S.mode === 'plan' ? this.toApt() : null, fov = this.cur.fov; this.S.floor = f; this.E.setFloor(f); if (a) { this.fromApt(a.x, a.y, a.z, a.yaw, a.pitch, fov); this.apply(); } if (this.S.mode === 'tower') this.glow(1); this.wake(4); this.emit('floor', f); this.emit('state'); }
  glow(v) { const U = this.E.city.U; U.uGlow.value = v; this.tween(1100, (k) => { U.uGlow.value = mix(v, 0.35, k); }); }
  hover(f) { if (f === this.S.hover) return; this.S.hover = f; this.E.city.U.uHov.value = f || -9; this.emit('hover', f); this.wake(3); }
  room(id) { if (id && id !== this.S.room) { this.S.room = id; this.emit('room', id); this.emit('state'); } }
  mode(m) { if (this.S.mode !== m) this.S.was = this.S.mode; this.S.mode = m; this.hover(0); this.E.mark.visible = false; const A = this.E.apt; A.inWall = m === 'compare' && !!SHOTS[this.cmp].inWall; A.ready && A.setDollhouse(m === 'plan'); this.emit('mode', m); this.emit('state'); this.wake(4); }

  // ---------- the opening scene and the way in and out of the tour
  // The camera of a picture of the page: around the tower, which stands at X and begins at `top`, in shares of the frame. The frame is shifted, not the camera, so the walls stay upright
  shot(q) { const k = this.E.cam; this.look(V(AXIS.x + Math.sin(q.az) * q.R, q.y, AXIS.z + Math.cos(q.az) * q.R), V(AXIS.x, q.ty, AXIS.z), q.fov); this.shift = [0, 0]; this.apply(); k.updateMatrixWorld(); const p = V(AXIS.x, 98, AXIS.z).project(k); this.shift = [p.x * 0.5 + 0.5 - q.X, 0.5 - p.y * 0.5 - q.top]; this.apply(); k.updateMatrixWorld(); }
  // where the light line of a floor ends on the left of the picture
  floorEnd(f) { this.rim ||= lines().filter((l) => l[6] === 1 || l[6] === 3).flatMap((l) => [[l[0], l[1], l[2]], [l[3], l[4], l[5]]]); const v = V(0, 0, 0); let x = 9, y = 0; for (const p of this.rim) { v.set(p[0], p[1] + floorY(f), p[2]).project(this.E.cam); if (v.x < x) { x = v.x; y = v.y; } } return [(x * 0.5 + 0.5) * this.w, (0.5 - y * 0.5) * this.h]; }
  // uncovers the city around the tower
  reveal(ms = 3400) { if (this.S.mode !== 'site' && !this.rev) return; const me = (this.rev = { k: 0 }), s0 = [...this.shift]; this.E.setOpen(true); this.tween(ms, (k) => { if (this.rev !== me) return; me.k = k; this.uncover(k); this.shift = [s0[0] * (1 - soft(k)), s0[1] * (1 - soft(k))]; if (k >= 1) this.rev = null; }, (t) => t); }
  // k: 0 the tower alone, 1 the whole city; in between a wave of light runs out from the tower
  uncover(k) { const E = this.E, U = E.city.U, q = clamp((k - 0.2) / 0.62, 0, 1); if (k > 0 && !E.open) E.setOpen(true); if (E.city.alone !== k <= 0.2) E.city.studio(k <= 0.2); U.rev.value = k >= 1 ? 1e7 : 40 + 7200 * q ** 2.3 + 3e5 * q ** 8; U.fade.value = ss(0.62, 1, k); /* the sky, once the light has reached the horizon */ E.setStudio(k); }
  studio() { const U = this.E.city.U; this.rev = null; this.E.setOpen(false); this.E.city.studio(true); this.E.setStudio(0); U.fade.value = 0; U.rev.value = 40; U.uGlow.value = 0; this.E.w = 0; }
  // while the tower stands alone on black: the city as the windows and the reflections show it, then the reflections room by room. After that the way in never has to stop for them
  async prepare() { const E = this.E; if (!E.ready || !E.busy()) return; const free = () => this.S.mode === 'site' && !this.rev;
    while (E.viewStale && free()) await E.work(() => { if (!free() || !E.viewStale) return; const s = this.shift; this.bare(); E.dusk(this.S.n, false); E.refreshView(); this.studio(); this.shift = s; this.wake(4); });
    while (E.apt.dirty.size && free() && !E.viewStale) await E.work(() => { if (!free() || E.viewStale) return; const n = E.n; if (n !== this.S.n) E.dusk(this.S.n, false); E.probe('living'); if (n !== this.S.n) E.dusk(n, false); });
  }
  // back to the opening scene, at any moment, also out of the middle of a flight or while the city is still lighting up
  leave() { return (this.out ||= this.goOut().finally(() => { this.out = null; })); }
  async goOut() {
    this.story.home = false; if (this.S.mode === 'site' && !this.S.busy) return; const end = () => { this.endCompare(); this.stop(); this.film = null; }; end(); this.S.busy = true; await this.tween(320, (k) => this.dark(k));
    this.anims.clear(); await this.tween(1, () => {}); end(); this.anims.clear(); this.unveil(); // whatever was still on its way ends here
    if (this.S.n !== 0.58) { this.S.n = 0.58; this.E.setLight(0.58, true); this.emit('light', 0.58); } this.mode('site'); if (this.S.floor !== 18) { this.S.floor = 18; this.E.setFloor(18); this.emit('floor', 18); } this.story.reset(); this.story.snap(); this.story.step(0); this.S.busy = false; this.prepare(); this.tween(500, (k) => this.dark(1 - k));
  }
  // the tour begins at the tower on black, wherever the page stands; `hidden`: the page covers the scene, so nothing has to go dark first
  async rewind(hidden) { this.story.home = true; if (!this.story.away) return; this.S.busy = true; if (!hidden) await this.tween(240, (k) => this.dark(k)); this.dark(1); this.story.reset(); this.S.busy = false; this.tween(420, (k) => this.dark(1 - k)); }
  // what: 'film', 'tower', 'city', 'plan' or a room
  async start(what) {
    if (this.S.busy) return; const site = this.S.mode === 'site'; if (what === 'film') return this.play(); this.stop(); if (byId[what]) return this.goRoom(what); if (what === this.S.mode) return; this.S.busy = true;
    if (what === 'tower') await this.toTower(site); else if (what === 'city') await this.toCity(site); else if (what === 'plan') await this.toPlan(site); this.S.busy = false; this.emit('state');
  }
  towerPose() { const y = floorY(this.S.floor), az = mix(-0.12, 0.02, this.tall), k = mix(152, 204, this.tall); return { p: V(AXIS.x + 6 + Math.sin(az) * k, y * 0.5 + 24, AXIS.z + Math.cos(az) * k), t: V(AXIS.x + mix(9, 2, this.tall), mix(45, y, 0.18), AXIS.z + 6), fov: this.lens(40) }; }
  async toTower(site) { const q = this.towerPose(); if (site) { this.reveal(3000); this.mode('tower'); await this.fly([{ t: 1, p: q.p.toArray(), look: q.t.toArray(), fov: q.fov, rest: 1 }], 3000); } else if (this.inApt && /living|kitchen|balcony1/.test(this.S.room)) { const w = this.walkOut(); this.mode('tower'); await this.fly([...w, { t: 5, p: q.p.toArray(), look: q.t.toArray(), fov: q.fov, rest: 1 }], 4600); } else if (this.S.mode === 'city') { this.mode('tower'); const v = this.around(q.p, 130).map((k, i) => ({ ...k, t: i + 1 })); await this.fly([...v, { t: v.length + 1.4, p: q.p.toArray(), look: q.t.toArray(), fov: q.fov, rest: 1 }], 2800 + v.length * 300); } else await this.blink(() => { this.mode('tower'); this.shift = [0, 0]; this.look(q.p, q.t, q.fov); }); this.oT.from(this.cur.p, q.t); this.oT.fov = q.fov; this.glow(1); }
  cityPose() { return { p: V(112, floorY(this.S.floor) * 0.4 + 82, 128), t: V(18, 22, -60), fov: this.lens(46) }; }
  walkOut() { const a = this.toApt(), z = Math.max(a.z, 1.2); return [...(a.z < 3 ? [{ t: 0.7, f: 'a', p: [mix(a.x, -2.8, 0.75), 1.55, Math.max(z, 2.3)], look: [-2.8, 1.5, 9], fov: this.lens(60) }] : []), { t: 1.6, f: 'a', p: [-2.8, 1.75, 6.6], look: [-3.4, 1.4, 20], fov: this.lens(56) }, { t: 2.9, f: 'a', p: [-6, 4, 26], look: [-14, -4, 60], fov: this.lens(50) }]; }
  async toCity(site) {
    const q = this.cityPose(); if (site) { this.reveal(3000); this.mode('city'); await this.fly([{ t: 1, p: q.p.toArray(), look: q.t.toArray(), fov: q.fov, rest: 1 }], 3600); } else if (this.inApt) { const b2 = /balcony2|bedroom1/.test(this.S.room); if (b2 || /living|kitchen|balcony1/.test(this.S.room)) { const w = b2 ? [{ t: 1, f: 'a', p: [3.86, 1.6, 3.6], look: [3.6, 1.2, 10], fov: this.lens(58) }, { t: 1.6, f: 'a', p: [3.5, 2.1, 6.8], look: [2, 0, 20], fov: this.lens(55) }, { t: 2.4, f: 'a', p: [3.4, 4, 14], look: [-6, -6, 50], fov: this.lens(52) }] : this.walkOut(); this.mode('city'); await this.fly([...w, { t: w.at(-1).t + 2.6, p: q.p.toArray(), look: q.t.toArray(), fov: q.fov, rest: 1 }], 5200); } else await this.blink(() => { this.mode('city'); this.look(q.p, q.t, q.fov); }); } else if (this.S.mode === 'plan') await this.blink(() => { this.mode('city'); this.shift = [0, 0]; this.look(q.p, q.t, q.fov); }); else { this.mode('city'); const v = this.around(q.p, 130).map((k, i) => ({ ...k, t: i + 1 })); await this.fly([...v, { t: v.length + 1.4, p: q.p.toArray(), look: q.t.toArray(), fov: q.fov, rest: 1 }], 3000 + v.length * 300); }
    this.oC.from(this.cur.p, q.t); this.oC.fov = q.fov;
  }
  // The plan from above through a long lens, so that the walls hardly lean; it fills what the list of rooms leaves free. l, b: pixels taken on the left and below, m: margin
  planPose({ l = 0, b = 0, m = 16 } = this.inset?.() || {}) {
    const el = 1.16, fov = 26, F = this.h / 2 / Math.tan((fov * Math.PI) / 360), t = V(-0.4, 0.6, 0.1), s = Math.sin(el), c = Math.cos(el), W = Math.max(80, this.w - l - 2 * m), H = Math.max(80, this.h - b - 2 * m), box = (d) => { const R = [1e9, 1e9, -1e9, -1e9]; for (const x of [-6.9, 6.1]) for (const y of [0, 2.7]) for (const z of [-5.95, 5.95]) { const a = x - t.x, e = y - t.y, g = z - t.z, k = F / (d - e * s - g * c), u = a * k, v = (g * s - e * c) * k; R[0] = Math.min(R[0], u); R[1] = Math.min(R[1], v); R[2] = Math.max(R[2], u); R[3] = Math.max(R[3], v); } return R; };
    let a = 14, z = 400; for (let i = 0; i < 24; i++) { const d = (a + z) / 2, q = box(d); if (q[2] - q[0] > W || q[3] - q[1] > H) a = d; else z = d; } const q = box(z); return { az: 0, el, d: z, t, fov, shift: [((q[0] + q[2]) / 2 - l / 2) / this.w, ((q[1] + q[3]) / 2 + b / 2) / this.h] };
  }
  layPlan() { const q = this.planPose(); this.oP.minD = q.d * 0.3; this.oP.maxD = q.d * 1.25; this.oP.set(q.az, q.el, q.d, q.t); this.oP.fov = q.fov; this.shift = q.shift; this.orbitPose(this.oP, true); }
  async toPlan(site) { if (site) { this.bare(); this.E.setLight(this.S.n, true); } await this.blink(() => { this.mode('plan'); this.layPlan(); }); }
  orbitPose(o, apt, floor) { const c = this.E.camP ||= new THREE.PerspectiveCamera(); o.place(c, floor); const t = o.target.clone(); if (apt) { c.position.applyMatrix4(this.E.M); t.applyMatrix4(this.E.M); } this.look(c.position, t, o.fov); }

  // uncovers the city at once, without the wave of light
  bare() { const U = this.E.city.U; this.rev = null; this.shift = [0, 0]; this.E.setOpen(true); this.E.city.studio(false); this.E.setStudio(1); U.rev.value = 1e7; U.fade.value = 1; }
  // straight to a place, without the flight: for links that open the tour at a given point
  jump(what) {
    this.stop(); this.endCompare(); this.story.reset(); this.bare(); const q = byId[what]; if (q) { const g = this.aim(q); Object.assign(this.W, { x: q.p[0], z: q.p[1], yaw: g.yaw, ty: g.yaw, pitch: g.pitch, tp: g.pitch, vx: 0, vz: 0, vy: 0, zoom: 1 }); this.mode('walk'); this.stepWalk(0); this.apply(); this.E.w = this.indoors(); this.room(what); this.E.eye = eye(what, this.S.n); this.E.tone = [...tone(what, this.S.n)]; }
    else if (what === 'plan') { this.mode('plan'); this.layPlan(); this.apply(); }
    else { const p = what === 'city' ? this.cityPose() : this.towerPose(), o = what === 'city' ? this.oC : this.oT; this.mode(what === 'city' ? 'city' : 'tower'); this.look(p.p, p.t, p.fov); this.apply(); o.from(this.cur.p, p.t); o.fov = p.fov; }
    this.E.setLight(this.S.n, true); this.wake(4); this.emit('state');
  }

  // ---------- into the apartment
  async goRoom(id) {
    if (this.S.busy) return; const q = byId[id], g = this.aim(q); this.stop(); this.endCompare(); if (this.S.mode === 'walk') return this.walkTo(q.p[0], q.p[1], g); this.S.busy = true; const site = this.S.mode === 'site', deep = this.S.mode === 'plan';
    const door = /living|kitchen|balcony1/.test(id) ? DOOR.living : /bedroom1|balcony2/.test(id) ? DOOR.bedroom1 : null, set = () => { Object.assign(this.W, { x: q.p[0], z: q.p[1], yaw: g.yaw, ty: g.yaw, pitch: g.pitch, tp: g.pitch, vx: 0, vz: 0, vy: 0, zoom: 1 }); };
    if (deep) { const a = this.toApt(), s = [...this.shift]; this.tween(1100, (k) => { this.shift = [s[0] * (1 - k), s[1] * (1 - k)]; }); set(); await this.fly([{ t: 1, f: 'a', p: [mix(a.x, q.p[0], 0.8), 5.2, mix(a.z, q.p[1], 0.8)], look: [q.p[0] - Math.sin(g.yaw) * 1.5, 0.5, q.p[1] - Math.cos(g.yaw) * 1.5], fov: this.lens(56) }, { t: 2, ...this.stand(q, g) }], 2300); this.room(id); this.mode('walk'); }
    else if (door) { if (site) this.reveal(2600); const x = door[0], z = id.startsWith('b') && id !== 'bedroom1' ? 0 : 1, zf = door === DOOR.living ? 7.4 : 6.4, to = V(x, 2.4, 26).applyMatrix4(this.E.M), v = this.around(to).map((k, i) => ({ ...k, t: (i + 1) * 0.8 })), t = v.length * 0.8; set(); this.mode('walk'); await this.fly([...v, { t: t + 1.2, f: 'a', p: [x, 2.9, 36], look: [x + 0.2, 1.4, 3], fov: this.lens(43) }, { t: t + 1.9, f: 'a', p: [x, 2.1, 17], look: [x + 0.2, 1.4, 3], fov: this.lens(47) }, ...(!TERRACE_OUTSIDE ? this.window(x, t + 2.9, q, g) : [{ t: t + 2.7, f: 'a', p: [x, 1.66, zf], look: [x + 0.2, 1.35, 0], fov: this.lens(56) }, ...(z ? [{ t: t + 3.6, f: 'a', p: [x, 1.55, door === DOOR.living ? 3.3 : 2.2], look: id === 'kitchen' ? [-5, 1.2, 1.9] : [x + 0.3, 1.25, -2], fov: this.lens(60) }] : []), { t: t + 4.7, ...this.stand(q, g) }])], 3600 + t * 700 + (site ? 1400 : 0)); this.room(id); }
    else { if (site) this.reveal(1200); const a = V(-1, 2, 34).applyMatrix4(this.E.M); this.tween(1100, (k) => this.dark(ss(0.45, 1, k)), (t) => t); await this.fly([{ t: 1, p: this.cur.p.clone().lerp(a, 0.55).toArray(), look: V(-1, 1.4, 4).applyMatrix4(this.E.M).toArray(), fov: this.cur.fov }], 1100); set(); if (this.rev) await this.tween(this.calm ? 1 : 250, () => {}); this.room(id); this.mode('walk'); this.stepWalk(0); this.apply(); this.E.w = this.indoors(); this.E.eye = eye(id, this.S.n); this.E.tone = [...tone(id, this.S.n)]; await this.tween(620, (k) => this.dark(1 - k)); }
    this.S.busy = false; this.emit('state'); this.emit('arrive', id);
  }
  // up to the window at x; the picture dissolves into the room, where the camera comes to rest after one last step
  window(x, t, q, g) { const at = this.stand(q, g), s = [1.1, 0.9, 0.7, 0.5, 0.3, 0.1].find((k) => { const a = q.p[0] + Math.sin(g.yaw) * k, b = q.p[1] + Math.cos(g.yaw) * k; return this.P.inside(a, b) && !this.P.hit(a, b, 0.16); }) || 0; return [{ t, f: 'a', p: [x, 1.74, 6.4], look: [x + 0.15, 1.62, 1], fov: this.lens(50), go: 0.45 }, { ...at, t, p: [q.p[0] + Math.sin(g.yaw) * s, at.p[1], q.p[1] + Math.cos(g.yaw) * s], rest: 0, cut: 1, go: 1 }, { ...at, t: t + 2.2 }]; }
  stand(q, g) { return { f: 'a', p: [q.p[0], this.W.eye, q.p[1]], look: [q.p[0] - Math.sin(g.yaw) * 4, this.W.eye + Math.tan(g.pitch) * 4, q.p[1] - Math.cos(g.yaw) * 4], fov: this.lens(60), rest: 1 }; }
  aim(q) { const t = (this.tall > 0.5 && q.tall) || q.t, dx = t[0] - q.p[0], dz = t[2] - q.p[1]; return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(t[1] - this.W.eye, Math.hypot(dx, dz)) * 0.85 - 0.09 * this.tall, id: q.id }; }

  // ---------- walking
  takeWalk() { const a = this.toApt(), n = this.P.nearest(a.x, a.z), y = wrap(a.yaw); Object.assign(this.W, { x: a.x, z: a.z, yaw: y, ty: y, pitch: a.pitch, tp: a.pitch, vx: 0, vz: 0, vy: 0, zoom: 1 }); if (this.P.hit(a.x, a.z, 0.145) && n) { const x = -6.95 + n[0] * 0.08, z = -6.3 + n[1] * 0.08; this.tween(500, (k) => { this.W.x = mix(a.x, x, k); this.W.z = mix(a.z, z, k); }); } const e0 = a.y; if (Math.abs(e0 - 1.55) > 0.01) this.tween(700, (k) => { this.W.eye = mix(e0, 1.55, k); }); this.mode('walk'); }
  walkTo(x, z, face) {
    const W = this.W, p = this.P.path(W.x, W.z, x, z); if (!p || !p.length) return false; if (face) p[p.length - 1] = [x, z]; p[0] = [W.x, W.z]; let len = 0; const d = [0]; for (let i = 1; i < p.length; i++) { len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); d.push(len); } if (len < 0.05 && !face) return false;
    const room = this.P.roomAt(x, z, true); this.want = { door_bathroom1: +(room === 'bathroom1'), door_bathroom2: +(room === 'bathroom2') };
    this.route?.done(); return new Promise((done) => { this.route = { p, d, len, s: 0, v: 0, top: clamp(len / 2.3, 1.15, 2.3), face, done }; this.wake(); });
  }
  // the kitchen has no wall towards the living room: whoever stands in front of it and looks at it is in the kitchen
  where(x, z, yaw) { const id = this.P.roomAt(x, z); return id === 'living' && x < -2.6 && z > 1.3 && Math.sin(yaw) > 0.6 ? 'kitchen' : id; }
  onRoute(R, s) { let i = 1; while (i < R.d.length - 1 && R.d[i] < s) i++; const a = R.p[i - 1], b = R.p[i] || a, k = R.d[i] > R.d[i - 1] ? clamp((s - R.d[i - 1]) / (R.d[i] - R.d[i - 1]), 0, 1) : 1; return [mix(a[0], b[0], k), mix(a[1], b[1], k)]; }
  stepWalk(dt) {
    const W = this.W, K = this.keysDown, v0 = [W.x, W.z, W.yaw, W.pitch]; let moving = false;
    const gate = this.route && this.want && Object.keys(this.want).find((k) => this.want[k]), leaf = gate && this.E.apt.move[gate], wait = leaf?.b && leaf.k < 0.8 && W.z > -2.95 && Math.hypot(W.x - leaf.at[0], W.z - leaf.at[1]) < 1.35;
    if (this.route) { // on the way: turn first, set off, slow down for a door that is still opening and before the end
      const R = this.route, left = R.len - R.s, look = !R.free && R.face, last = left < clamp(R.len * 0.36, 0.7, 2.1), off = look && !last ? Math.abs(W.ty - W.yaw) : 0, go = wait ? 0 : Math.min(R.top, Math.sqrt(4.4 * left) + 0.06) * mix(1, 0.1, ss(0.7, 1.8, off));
      R.v += clamp(go - R.v, -7 * dt, 3.4 * dt); R.s = left < 0.012 ? R.len : Math.min(R.len, R.s + R.v * dt); const h = Math.min(0.14, R.s, R.len - R.s), a = this.onRoute(R, R.s - h), b = this.onRoute(R, R.s + h), q = this.onRoute(R, Math.min(R.len, R.s + 0.9)); W.x = (a[0] + b[0]) / 2; W.z = (a[1] + b[1]) / 2; moving = true;
      if (look) { this.glide = true; if (last) { W.ty = W.yaw + wrap(R.face.yaw - W.yaw); W.tp = R.face.pitch; } else if (Math.hypot(q[0] - W.x, q[1] - W.z) > 0.25) { W.ty = W.yaw + wrap(Math.atan2(W.x - q[0], W.z - q[1]) - W.yaw); W.tp += (-0.04 - W.tp) * (1 - Math.exp(-dt * 1.3)); } }
      if (R.s >= R.len) { this.route = null; R.done?.(); if (R.face) this.emit('arrive', this.S.room); } }
    else if (!this.route) { let f = (K.has('f') ? 1 : 0) - (K.has('b') ? 1 : 0) - this.stick.y, s = (K.has('r') ? 1 : 0) - (K.has('l') ? 1 : 0) + this.stick.x; const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; } const v = K.has('run') ? 2.9 : 1.75, sn = Math.sin(W.yaw), cs = Math.cos(W.yaw), a = 1 - Math.exp(-dt * (l > 0.02 ? 8 : 6)); W.vx += ((-sn * f + cs * s) * v - W.vx) * a; W.vz += ((-cs * f - sn * s) * v - W.vz) * a;
      if (Math.hypot(W.vx, W.vz) > 0.004) { const n = this.P.slide(W.x, W.z, W.vx * dt, W.vz * dt); if (n[0] === W.x) W.vx *= 0.5; if (n[1] === W.z) W.vz *= 0.5; W.x = n[0]; W.z = n[1]; moving = true; } }
    { const g = this.E.apt.giveWay(W.x, W.z); if (g) { const a = 1 - Math.exp(-dt * 7), n = this.P.slide(W.x, W.z, (g[0] - W.x) * a, (g[1] - W.z) * a); if (this.route) this.route.p[0] = n; W.x = n[0]; W.z = n[1]; moving = true; } }
    const t = (K.has('tl') ? 1 : 0) - (K.has('tr') ? 1 : 0); if (t) W.ty += t * dt * 1.6; if (this.glide && !t && !this.route?.free) { // the head turns like a head: it gathers speed, never whips round and comes to rest softly
      const d = W.ty - W.yaw; let c = 42 * d - 13 * W.vy; if (c * W.vy >= 0) c = clamp(c, -9, 9); W.vy = clamp(W.vy + c * dt, -2.7, 2.7); W.yaw += W.vy * dt; W.pitch += (W.tp - W.pitch) * (1 - Math.exp(-dt * 3.4)); if (!this.route && Math.abs(d) < 0.002 && Math.abs(W.vy) < 0.01) this.glide = false;
    } else { this.glide = false; W.vy = 0; const a = 1 - Math.exp(-dt * 15); W.yaw += (W.ty - W.yaw) * a; W.pitch += (W.tp - W.pitch) * a; }
    this.fromApt(W.x, W.eye, W.z, W.yaw, W.pitch, this.lens(60) / W.zoom); if (moving || t || Math.abs(v0[2] - W.yaw) + Math.abs(v0[3] - W.pitch) > 1e-4) this.wake(); this.room(this.where(W.x, W.z, W.yaw));
  }

  // ---------- the film
  // goes on from where it was left; `again`: from the beginning. Until the picture is dark the old film simply runs on
  async play(again = false) {
    if (this.S.busy) return; this.endCompare(); const F = this.film; if (F && this.S.mode === 'film' && !again) { F.goal = 1; F.held = false; this.emit('film', F); this.wake(); return; }
    this.route = null; const site = this.S.mode === 'site', t0 = F && F.t < END - 1 && !site && !again ? F.t : 0; const k = 1 - this.tall, list = filmKeys(floorY(this.S.floor), k).map((q) => this.world({ ...q, fov: this.lens(q.fov) }));
    const go = () => { this.film = { t: t0, rate: 0.35, goal: 1, yaw: 0, pitch: 0, mark: null, held: false, inside: false }; this.film.path = new Path([this.key(0), ...list]); this.mode('film'); this.emit('film', this.film); };
    if (site) { this.reveal(3600); go(); } else if (!t0) { this.S.busy = true; await this.tween(320, (q) => this.dark(q)); if (this.S.n !== 0.58) { this.S.n = 0.58; this.E.setLight(0.58, true); this.emit('light', 0.58); } const y = floorY(this.S.floor); this.look(V(66, 12, 128 + this.tall * 70), V(33, 44, -78), this.lens(34)); this.apply(); go(); this.S.busy = false; this.tween(700, (q) => this.dark(1 - q)); }
    else { this.S.busy = true; await this.tween(300, (q) => this.dark(q)); const p = F.path; go(); this.film.path = p; this.stepFilm(0); this.apply(); this.S.busy = false; this.tween(460, (q) => this.dark(1 - q)); }
  }
  hold() { const F = this.film; if (F && this.S.mode === 'film' && !F.held) { F.goal = F.rush = 0; F.held = true; this.emit('film', F); } }
  skip() { const F = this.film; if (F && this.S.mode === 'film') { F.goal = 1; F.held = false; const m = MARKS.find((q) => q.t > F.t + 0.3); F.rush = m ? m.t : 0; this.emit('film', F); this.wake(); } }
  // to a second of the film, from the timeline
  seek(t) { const F = this.film; if (!F || this.S.mode !== 'film') return; F.t = clamp(t, 0, END - 0.6); F.rush = 0; this.unveil(); this.eyes = true; F.yaw = F.pitch = 0; const n = clamp(F.path.at(F.t)[6], 0, 1); if (Math.abs(n - this.S.n) > 0.004) { this.S.n = n; this.E.setLight(n, true, false); this.emit('light', n); } this.stepFilm(0); this.wake(4); }
  // the point on the tower that the camera looks at, or null if it looks elsewhere
  pivot() { const c = this.cur, k = Math.cos(c.pitch), d = V(-Math.sin(c.yaw) * k, Math.sin(c.pitch), -Math.cos(c.yaw) * k), s = ((AXIS.x - c.p.x) * d.x + (AXIS.z - c.p.z) * d.z) / (k * k), q = c.p.clone().addScaledVector(d, s); return s > 0 && Math.hypot(q.x - AXIS.x, q.z - AXIS.z) < 26 && q.y > 5 && q.y < 95 ? q : null; }
  // leaves the film where it is; it can be continued later from the same second. In the air the view goes on turning around the point it was looking at
  stop() { this.route?.done(); this.route = null; if (this.S.mode !== 'film') return; this.E.keeping = false; if (this.inApt) this.takeWalk(); else { const q = this.pivot(), far = this.cur.p.y > 100 || (!q && this.cur.p.distanceTo(AXIS) > 190), o = far ? this.oC : this.oT; o.from(this.cur.p, q || (far ? V(18, 22, -60) : V(AXIS.x + 5, 50, AXIS.z + 6))); o.fov = this.cur.fov; this.mode(far ? 'city' : 'tower'); } this.emit('film', null); }
  stepFilm(dt) {
    const F = this.film, a = 1 - Math.exp(-dt * 3); if (F.rush && F.t >= F.rush - 0.4) F.rush = 0; F.rate += ((F.rush ? 3.2 : F.goal) - F.rate) * a; if (F.rate < 0.004 && !F.goal) F.rate = 0; const before = F.t; F.t = Math.min(END, F.t + dt * F.rate); const v = F.path.at(F.t); this.pass(F.path, F.t, before);
    if (!F.held) { F.yaw *= Math.exp(-dt * 2.6); F.pitch *= Math.exp(-dt * 2.6); } this.cur.p.set(v[0], v[1], v[2]); this.cur.yaw = v[3] + F.yaw; this.cur.pitch = clamp(v[4] + F.pitch, -1.2, 1.2); this.cur.fov = v[5];
    const n = clamp(v[6], 0, 1); if (F.t > 66 && Math.abs(n - this.S.n) > 0.0015) { this.S.n = n; this.E.setLight(n, false, false); this.emit('light', n); } if (F.t > 80 && this.E.aptN !== 1 && n > 0.985) { this.S.n = 1; this.E.setLight(1, true); this.emit('light', 1); }
    const m = MARKS.findLast((q) => F.t >= q.t); if (m !== F.mark) { F.mark = m; this.emit('mark', m); } F.wait = m.wait && F.t > m.wait[0] && F.t < m.wait[1] ? (F.t - m.wait[0]) / (m.wait[1] - m.wait[0]) : 0; if (F.rate > 0.002 || !F.held) this.wake(); this.emit('filmtime', F); if (F.t >= END) { this.stop(); this.film = null; this.emit('end'); }
  }

  // ---------- the reference image over the live scene, from the same point; the images show daylight, so the scene goes to midday and back
  async startCompare(name) {
    if (this.S.busy || !SHOTS[name]) return; this.S.busy = true; const first = this.S.mode !== 'compare'; if (this.S.mode === 'film' && this.inApt) this.stop(); /* the way back leads to where the film was */ this.route?.done(); this.route = null; if (first) this.back = { ...this.W, room: this.S.room }; await this.tween(260, (k) => this.dark(k)); this.cmp = name; this.mode('compare'); if (first && this.S.n > 0.02) { this.lt = null; this.back.n = this.S.n; this.setLight(0, true); } this.E.apt.place(SHOTS[name].doors || {}); this.E.apt.hide(SHOTS[name].hide); this.comparePose(); this.E.eye = eye(this.cmpRoom(), this.S.n); this.E.tone = [...tone(this.cmpRoom(), this.S.n)]; await this.tween(420, (k) => this.dark(1 - k)); this.S.busy = false; this.emit('state');
  }
  cmpRoom() { return this.cmp ? this.cmp.split('_')[0] : null; }
  comparePose() { // the lens of the reference image, extended to the shape of the screen
    const q = SHOTS[this.cmp], [u0, v0, u1, v1] = q.crop, s = Math.min(this.w / (u1 - u0), this.h / (v1 - v0)), rx = (this.w - (u1 - u0) * s) / 2, ry = (this.h - (v1 - v0) * s) / 2, x0 = rx - u0 * s, y0 = ry - v0 * s, [yaw, pitch] = heading([0, 0, 0], q.d);
    this.rect = [rx, ry, (u1 - u0) * s, (v1 - v0) * s]; this.photo = [x0 - rx, y0 - ry, 1400 * s, 1050 * s]; // where the picture lies on screen, and the whole image inside that frame
    this.fromApt(...q.p, yaw, pitch, (Math.atan(this.h / 2 / (q.f * s)) * 360) / Math.PI); this.shift = [0, 0]; this.apply(); const k = this.E.cam, e = k.projectionMatrix.elements; k.near = q.near; k.updateProjectionMatrix(); e[8] = 1 - (2 * (x0 + q.c[0] * s)) / this.w; e[9] = (2 * (y0 + q.c[1] * s)) / this.h - 1; k.projectionMatrixInverse.copy(k.projectionMatrix).invert(); this.wake(3);
  }
  endCompare() { if (this.S.mode !== 'compare') return; const b = this.back, n = this.P.hit(b.x, b.z, 0.145) && this.P.nearest(b.x, b.z); if (n) [b.x, b.z] = [-6.95 + n[0] * 0.08, -6.3 + n[1] * 0.08]; Object.assign(this.W, { x: b.x, z: b.z, yaw: b.yaw, pitch: b.pitch, zoom: b.zoom, ty: b.yaw, tp: b.pitch, vx: 0, vz: 0, vy: 0 }); this.cmp = null; this.E.apt.hide(); this.mode('walk'); this.room(b.room); this.stepWalk(0); this.apply(); if (b.n && this.S.n < 0.02) { this.lt = null; this.setLight(b.n, true); } }

  // ---------- pointer, touch, keys
  input() {
    const c = this.cv, at = (e) => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    // `label`: the name in the picture under the finger. A drag or a pinch may start there; without movement it counts as a press on the name
    this.down = (e, label) => { if (this.S.mode === 'site') return; c.focus({ preventScroll: true }); const [x, y] = at(e); this.pts.set(e.pointerId, { x, y, m: 0, label, mouse: e.pointerType === 'mouse', b: e.button, vx: 0, vy: 0, t: this.now() }); if (this.pts.size === 2) { this.pinch = this.gap(); for (const p of this.pts.values()) p.m = 99; } this.emit('grab', true); try { c.setPointerCapture(e.pointerId); } catch { /* synthetic event */ } };
    c.addEventListener('pointerdown', (e) => this.down(e)); c.addEventListener('pointermove', (e) => {
      const [x, y] = at(e), p = this.pts.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') { this.over = [x, y]; this.wake(1); } return; } const dx = x - p.x, dy = y - p.y; p.x = x; p.y = y; p.m += Math.abs(dx) + Math.abs(dy); if (this.S.busy) return;
      if (this.pts.size === 2) { const g = this.gap(), k = this.pinch / Math.max(20, g), o = this.orbit(); this.pinch = g; if (o) { o.zoom(k); if (o.pan) o.shift(dx / 2, dy / 2, this.h, this.cur.fov); else o.drag(dx / 2, dy / 2, this.h); } else if (this.S.mode === 'walk') this.W.zoom = clamp(this.W.zoom / k, 1, 2.2); this.wake(); return; }
      if (p.m < 4) return; const t = this.now(), q = Math.min(1, (t - p.t) / 40); p.t = t; p.vx = mix(p.vx, dx, q); p.vy = mix(p.vy, dy, q); this.drag(dx, dy, p);
    });
    const up = (e) => { const p = this.pts.get(e.pointerId); if (!p) return; this.pts.delete(e.pointerId); if (!this.pts.size) this.emit('grab', false); if (p.label) this.lifted = performance.now(); if (e.type === 'pointercancel' || this.S.busy) return; if (p.m < 8) return p.label ? p.label.click() : this.tap(p.x, p.y); if (this.now() - p.t < 60 && this.S.mode === 'walk' && !this.pts.size) this.turn(p.vx * 3.2, p.vy * 1.6, p.mouse); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', () => { this.over = null; this.E.mark.visible = false; this.hover(0); this.wake(); });
    const wheel = (e) => { if (this.S.busy) return; e.preventDefault(); const o = this.orbit(), d = clamp(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160); if (o) o.zoom(Math.exp(d * 0.0011)); else if (this.S.mode === 'walk') { const v = -d * 0.0075; this.route = null; this.W.vx += -Math.sin(this.W.yaw) * v; this.W.vz += -Math.cos(this.W.yaw) * v; } this.wake(); };
    this.on('mode', (m) => c[m === 'site' ? 'removeEventListener' : 'addEventListener']('wheel', wheel, { passive: false })); // not on the page: there the browser would have to ask the script before every bit of scrolling
    c.addEventListener('contextmenu', (e) => { if (this.S.mode !== 'site') e.preventDefault(); });
  }
  gap() { const [a, b] = [...this.pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }
  orbit() { return { tower: this.oT, city: this.oC, plan: this.oP }[this.S.mode]; }
  // dragging to the right looks to the right, dragging up looks up; `flip` = -1 is the other convention
  turn(dx, dy, mouse) { const W = this.W, k = ((this.cur.fov * Math.PI) / 180 / this.h) * (mouse ? 1.25 : 1.55) * this.flip; W.ty -= dx * k; W.tp = clamp(W.tp - dy * k, -1.25, 1.15); this.glide = false; if (this.route) this.route.free = true; this.wake(); }
  drag(dx, dy, p) {
    const o = this.orbit(), m = this.S.mode; if (o) { o.spin = 0; if (o.pan && p.b === 2) o.shift(dx, dy, this.h, this.cur.fov); else o.drag(dx, dy, this.h); this.wake(); } else if (m === 'walk') this.turn(dx, dy, p.mouse);
    else if (m === 'film') { if (this.inApt || this.a.length() < 45 || !this.pivot()) { this.hold(); /* inside, close to the facade or on the way out over the city: look around from where the camera is */ const F = this.film, k = ((this.cur.fov * Math.PI) / 180 / this.h) * (p.mouse ? 1.25 : 1.55) * this.flip; F.yaw -= dx * k; F.pitch = clamp(F.pitch - dy * k, -1.1, 1.1); this.wake(); } else if (!this.rev) { this.stop(); this.drag(dx, dy, p); } }
  }
  ray(x, y) { const k = this.E.cam, n = new THREE.Vector3((x / this.w) * 2 - 1, 1 - (y / this.h) * 2, 0.5).applyMatrix4(k.projectionMatrixInverse).transformDirection(k.matrixWorld); return new THREE.Ray(k.position.clone(), n); }
  // point of the floor under the pointer, in the apartment's axes, if nothing stands in between
  ground(x, y) { const r = this.ray(x, y).applyMatrix4(this.E.Mi), o = r.origin, d = r.direction; if (d.y > -0.04) return null; const t = -o.y / d.y, a = o.x + d.x * t, b = o.z + d.z * t; return t < 14 && this.P.inside(a, b) && this.P.sight(o.x, o.z, a, b) ? [a, b] : null; }
  tap(x, y) {
    const m = this.S.mode; if (m === 'film') { if (this.film.held) this.play(); else this.hold(); return; } if (m === 'walk') { const g = this.ground(x, y); if (g) { this.walkTo(g[0], g[1]); this.emit('step'); } return; }
    if (m === 'tower') { const h = this.E.city.pick(this.ray(x, y)); if (h?.floor) { if (h.floor === this.S.floor) this.goRoom('living'); else this.setFloor(h.floor); } } else if (m === 'plan') { const id = this.under(x, y); if (id) this.goRoom(id); }
  }
  under(x, y) { const r = this.ray(x, y).applyMatrix4(this.E.Mi), t = (0.9 - r.origin.y) / r.direction.y; return this.P.roomAt(r.origin.x + r.direction.x * t, r.origin.z + r.direction.z * t, true); } // the room of the plan under the pointer
  press(code, on) { const k = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', KeyQ: 'tl', KeyE: 'tr', ShiftLeft: 'run' }[code]; if (!k) return false; if (!on) { this.keysDown.delete(k); return true; } if (this.S.mode === 'film' && this.inApt && k !== 'run') this.stop(); if (this.S.mode !== 'walk' || this.S.busy) return false; this.keysDown.add(k); if (k !== 'run') { this.route?.done(); this.route = null; } this.wake(); return true; }
  joystick(x, y) { if (this.S.mode === 'film' && this.inApt && Math.hypot(x, y) > 0.2) this.stop(); this.stick.x = x; this.stick.y = y; if (x || y) { this.route?.done(); this.route = null; } this.wake(); }

  // ---------- places marked in the picture; returns [{ id, x, y, d }] in pixels
  tags() {
    const m = this.S.mode, o = [], v = new THREE.Vector3(), put = (id, p, d) => { v.copy(p).project(this.E.cam); if (v.z < 1 && Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.9) o.push({ id, x: (v.x * 0.5 + 0.5) * this.w, y: (0.5 - v.y * 0.5) * this.h, d }); };
    if (m === 'walk' && !this.route && !this.S.busy) { const W = this.W; for (const q of ROOMS) { if (q.id === this.S.room) continue; const [x, y, z] = q.tag, d = Math.hypot(x - W.x, z - W.z); if (d < 0.9 || d > 8.5) continue; if (!this.P.sight(W.x, W.z, x, z)) continue; put(q.id, V(x, y, z).applyMatrix4(this.E.M), d); } }
    if (m === 'plan') for (const q of ROOMS) put(q.id, V(q.mid[0], 0.05, q.mid[1]).applyMatrix4(this.E.M), 0);
    if (m === 'film' && this.film?.wait) { const n = this.film.mark.next, q = byId[n]; if (q && this.inApt) put(n, V(...q.tag).applyMatrix4(this.E.M), 1); } if (m === 'film' && this.film?.mark?.id === 'floor') put('floor', (TERRACE_OUTSIDE ? V(2.27, 1.12, 5.88) : V(-1.6, 1.5, 3.1)).applyMatrix4(this.E.M), 0); return o;
  }

  // ---------- one frame
  frame(now) {
    const dt = Math.min(this.test ? 0.05 : 0.1, Math.max(0, (now - this.last) / 1000)) || 0.016; this.last = now; const S = this.S, E = this.E;
    for (const a of [...this.anims]) { const k = clamp((this.now() - a.t0) / a.ms, 0, 1); a.step(a.ease(k)); this.wake(); if (k >= 1) { this.anims.delete(a); a.done(); } }
    if (S.mode === 'site') { if (!this.heroOn) return false; if (!S.busy) this.story.step(dt); }
    else if (S.mode === 'film') this.stepFilm(dt); else if (S.mode === 'walk' && !S.busy) this.stepWalk(dt); else if (S.mode === 'compare') { /* fixed */ } else { const o = this.orbit(); if (o && !S.busy) { if (o.update(dt)) this.wake(); this.orbitPose(o, S.mode === 'plan', S.mode === 'plan' ? null : (x, z) => E.city.roof(x, z) + 9); } }
    if (S.mode !== 'site' && S.mode !== 'compare') this.apply();
    if (S.mode !== 'site') { const a = this.a, inn = this.inApt, w = this.indoors(), k = 1 - Math.exp(-dt * 3.2); if (this.eyes) { this.eyes = false; E.w = w; const q = this.P.roomAt(a.x, a.z) || S.room; E.eye = eye(q, S.n); E.tone = [...tone(q, S.n)]; } if (Math.abs(w - E.w) > 0.002) { E.w += (w - E.w) * (S.mode === 'compare' ? 1 : k); this.wake(); } if (E.apt.ready && E.open && a.z < 40 && a.z > -7 && Math.abs(a.y) < 30 && S.mode !== 'compare') { if (!this.route) this.want = null; if (!(E.pano.k > 0 && E.walking && !this.route) && E.apt.doors(dt, a.x, a.z, this.cur.yaw - APT.rot, S.mode === 'film', this.want)) this.wake(); /* in front of a panorama the doors wait for the first step */ this.P.dyn = Object.keys(this.P.leaves).filter((id) => E.apt.move[id].k > 0.5).map((id) => this.P.leaves[id]); }
      { const to = inn && S.mode !== 'compare' ? eye(S.room, S.n) : S.mode === 'compare' ? E.eye : 1, d = to - E.eye; if (Math.abs(d) > 0.002) { E.eye = Math.abs(d) < 0.004 ? to : E.eye + d * (1 - Math.exp(-dt * 2.2)); this.wake(); } if (S.mode !== 'compare') { const T = tone(inn ? S.room : '', S.n); for (let i = 0; i < 3; i++) { const v = T[i] - E.tone[i]; if (Math.abs(v) > 5e-4) { E.tone[i] += v * (1 - Math.exp(-dt * 2.2)); this.wake(); } } } } if (S.mode === 'film') { if (inn) this.room(this.where(a.x, a.z, this.cur.yaw - APT.rot)); if (inn !== this.wasIn) { this.wasIn = inn; this.emit('state'); } } }
    if (this.over && !this.pts.size && !S.busy) { const [x, y] = this.over; if (S.mode === 'walk' && !this.route) { const g = this.ground(x, y), k = E.mark; if (!!g !== k.visible) this.wake(); k.visible = !!g; if (g && (Math.abs(k.position.x - g[0]) + Math.abs(k.position.z - g[1]) > 0.004)) { k.position.set(g[0], 0.022, g[1]); this.wake(); } this.emit('point', !!g); } else if (S.mode === 'tower') { const h = E.city.pick(this.ray(x, y)); this.hover(h?.floor || 0); this.emit('point', !!h?.floor); } else { E.mark.visible = false; const id = S.mode === 'plan' ? this.under(x, y) : null; this.emit('point', !!id); this.emit('aim', id); } } else if (E.mark.visible) { E.mark.visible = false; this.wake(); }
    { const P = E.pano; E.walking = S.mode === 'walk'; if (P.any || P.k > 0) { const free = E.walking && !S.busy && !this.route && this.inApt; if (P.step(dt, this.a, free ? P.at(S.room, this.a, S.n, E.apt.move) : null)) this.wake(1); } }
    this.hot = this.need > 0; const site = S.mode === 'site', plan = S.mode === 'plan' || (site && !!E.apt.cut), town = !site || !E.city.alone, alive = town && !plan && !this.calm && (site || (E.sees && E.live && !(E.thrift && !S.room.startsWith('balcony')))), still = !this.hot && !S.busy && town && (site || !(E.ready && E.busy())); if (!still) this.moved = now; E.rest = still && !plan; E.full = still && !alive && (plan || !E.hi || !E.isIn); if (!E.rest) E.still = 0; // at rest the picture is refined first; after that only the traffic moves: at the full rate where that costs nothing, otherwise at an even half of it
    if (this.need <= 0 && !(E.ready && E.busy() && S.mode !== 'site')) { if (!(E.rest && E.rough) && !(E.full && E.k < 1 && !this.fine && now - this.moved > 180) && (!alive || now - (this.drawn || 0) < (this.easy ? 12 : 30))) return false; }
    if (E.city.ready && town) E.city.tick(Math.min(0.1, (now - (this.drawn || now)) / 1000)); this.need--; this.drawn = now; this.fine = E.full; if (!this.test || this.paint) this.draw(); return true;
  }
  // for tests and page pictures: the finished picture of a resting camera
  settle(n = 24) { const E = this.E; E.rest = true; E.still = 0; for (let i = 0; i < n; i++) this.draw(); E.rest = false; }
  draw() { const E = this.E, m = this.S.mode; if (m === 'plan' || (m === 'site' && E.apt.cut)) E.drawPlan(); else if (E.city.alone) E.drawStudio(); else { const room = this.cmpRoom() || this.S.room; E.plan = m === 'walk' || m === 'film' ? this.P : null; E.page = m === 'site'; E.draw(room, NEAR[room]); } this.emit('draw'); }
}
