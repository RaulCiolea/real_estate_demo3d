// Orbit camera for the tower, the city and the 3D plan. The object follows the pointer, as when turning a model by hand.
import * as THREE from 'three';
const clamp = THREE.MathUtils.clamp;
export class Orbit {
  constructor(o) {
    Object.assign(this, { az: 0, el: 0.3, d: 100, target: new THREE.Vector3(), minD: 10, maxD: 1000, minEl: 0.02, maxEl: 1.5, speed: 1, pan: false, box: null, damp: 7, spin: 0 }, o);
    this.goal = { az: this.az, el: this.el, d: this.d, target: this.target.clone() };
  }
  // take over from any camera position, so that nothing jumps when control passes to the visitor
  from(pos, target) {
    if (target) this.target.copy(target); const v = pos.clone().sub(this.target); this.d = v.length(); this.az = Math.atan2(v.x, v.z); this.el = Math.asin(clamp(v.y / this.d, -1, 1));
    Object.assign(this.goal, { az: this.az, el: clamp(this.el, this.minEl, this.maxEl), d: clamp(this.d, this.minD, this.maxD) }); this.goal.target.copy(this.target);
  }
  set(az, el, d, target) { this.az = az; this.el = el; this.d = d; if (target) this.target.copy(target); Object.assign(this.goal, { az, el, d }); this.goal.target.copy(this.target); }
  drag(dx, dy, h) { const k = (3.4 / h) * this.speed; this.goal.az -= dx * k; this.goal.el = clamp(this.goal.el + dy * k, this.minEl, this.maxEl); }
  shift(dx, dy, h, fov) { if (!this.pan) return; const k = (2 * this.d * Math.tan((fov * Math.PI) / 360)) / h, s = Math.sin(this.az), c = Math.cos(this.az), t = this.goal.target; t.x += (-dx * c - dy * s) * k; t.z += (dx * s - dy * c) * k; if (this.box) { t.x = clamp(t.x, this.box[0], this.box[1]); t.z = clamp(t.z, this.box[2], this.box[3]); } }
  zoom(f) { this.goal.d = clamp(this.goal.d * f, this.minD, this.maxD); }
  // returns true while the camera is still moving
  update(dt) {
    const g = this.goal, a = 1 - Math.exp(-dt * this.damp); if (this.spin) g.az += this.spin * dt; const m = Math.abs(g.az - this.az) + Math.abs(g.el - this.el) + Math.abs(g.d - this.d) / this.d + this.target.distanceTo(g.target) / this.d;
    this.az += (g.az - this.az) * a; this.el += (g.el - this.el) * a; this.d += (g.d - this.d) * a; this.target.lerp(g.target, a); return m > 1e-4;
  }
  place(cam, floor) {
    const c = Math.cos(this.el); cam.position.set(this.target.x + this.d * c * Math.sin(this.az), this.target.y + this.d * Math.sin(this.el), this.target.z + this.d * c * Math.cos(this.az));
    if (floor) cam.position.y = Math.max(cam.position.y, floor(cam.position.x, cam.position.z)); cam.lookAt(this.target);
  }
}
