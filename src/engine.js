// Draws everything: the city, the apartment and the opening of the terrace that joins the two.
// The camera always lives in the city's frame (x east, y up, z south, metres); the apartment is drawn through a
// second camera in its own frame, because its baked light and reflections are tied to that frame.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { City, aptMatrix } from './city.js';
import { Apartment } from './apartment.js';
import { Post } from './post.js';
import { envAt } from './env.js';
import { TERRACE_OUTSIDE } from './options.js';
import { APT } from './tower.js';

const { lerp: mix, clamp } = THREE.MathUtils;
// outline of the two terraces, as seen from outside
const GATE = { x0: -4.40, x1: 2.32, z: 5.95, x2: 5.35, zb: 4.36, back: 3.9, y0: -0.03, y1: 2.735 };
// window openings on the room side: x0, x1, y0, y1, z
const WINDOWS = [[-3.45, -0.95, 0, 2.42, 3.90], [0, 1.62, 0, 2.42, 3.90], [2.95, 5.15, 0, 2.42, 2.44]];

export class Engine {
  constructor(canvas, { hi }) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, depth: false, stencil: false, powerPreference: 'high-performance' }));
    r.toneMapping = THREE.NoToneMapping; r.autoClear = false; r.info.autoReset = false; r.setClearColor(0x000000, 0);
    this.hi = hi; this.post = new Post(r, hi ? 4 : 2); this.city = new City(r, { hi }); this.apt = new Apartment(r, { hi });
    this.cam = new THREE.PerspectiveCamera(40, 1, 1, 16000); this.camA = new THREE.PerspectiveCamera(); this.camC = new THREE.PerspectiveCamera(); this.camR = new THREE.PerspectiveCamera();
    for (const c of [this.camA, this.camC, this.camR]) { c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; }
    this.eye = 1; this.floor = 0; this.M = new THREE.Matrix4(); this.Mi = new THREE.Matrix4(); this.w = 0; this.w2 = 0; this.reveal = 1; this.open = false; this.veil = 0; this.grow = 1; this.keeping = false; this.live = true; this.viewStale = true;
    this.portal(); this.backdrop(); this.mirrors = []; this.marker();
  }
  size(w, h, dpr) { this.W = w; this.H = h; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.pw = Math.max(2, Math.round(w * dpr)); this.ph = Math.max(2, Math.round(h * dpr)); this.post.size(this.pw, this.ph); this.cam.aspect = w / h; this.sizeMirrors(); }
  sizeMirrors() { const k = this.hi ? 0.8 : 0.6; for (const m of this.mirrors || []) m.getRenderTarget().setSize(Math.max(8, Math.round(this.pw * k)), Math.max(8, Math.round(this.ph * k))); }

  // ---- helpers of the scene
  portal() {
    const g = GATE, q = [], f = (a, b) => q.push(a[0], g.y0, a[1], b[0], g.y0, b[1], b[0], g.y1, b[1], a[0], g.y0, a[1], b[0], g.y1, b[1], a[0], g.y1, a[1]);
    f([g.x0, 4.17], [g.x0, g.z]); f([g.x0, g.z], [g.x1, g.z]); f([g.x1, g.z], [g.x1, g.zb]); f([g.x1, g.zb], [g.x2, g.zb]); f([g.x2, g.zb], [g.x2, 2.5]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); const S = { colorWrite: false, stencilWrite: true, stencilRef: 1 };
    this.gate = new THREE.Scene(); this.gate.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ ...S, depthWrite: false, side: THREE.DoubleSide, stencilZPass: THREE.ReplaceStencilOp })));
    const far = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...S, depthFunc: THREE.AlwaysDepth, stencilFunc: THREE.EqualStencilFunc, vertexShader: 'void main(){ gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(0.); }' })); far.frustumCulled = false; this.far = new THREE.Scene(); this.far.add(far);
  }
  backdrop() { // the city as a picture around the apartment: seen in reflections, and through the windows on phones
    this.back = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: null }, g: { value: new THREE.Vector3(1, 1, 1) }, rot: { value: new THREE.Vector2(Math.cos(APT.rot), Math.sin(APT.rot)) } },
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=(projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.)).xyww; }',
      fragmentShader: 'varying vec3 d; uniform samplerCube t; uniform vec3 g; uniform vec2 rot; void main(){ vec3 q=normalize(d); gl_FragColor=vec4(min(textureLod(t,vec3(q.x*rot.x+q.z*rot.y,q.y,-q.x*rot.y+q.z*rot.x),0.).rgb,vec3(30.))*g,1.); }' }));
    this.back.renderOrder = -1000; this.back.frustumCulled = false; this.apt.scene.add(this.back);
  }
  mirror(room, x, y, z, w, h, ry) {
    const m = new Reflector(new THREE.PlaneGeometry(w, h), { textureWidth: 8, textureHeight: 8, clipBias: 0.001, multisample: this.hi ? 4 : 2, shader: { name: 'mirror', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } }, vertexShader: 'uniform mat4 textureMatrix; varying vec4 u; void main(){ u=textureMatrix*vec4(position,1.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D tDiffuse; varying vec4 u; void main(){ gl_FragColor=vec4(texture2DProj(tDiffuse,u).rgb*vec3(.93,.95,.95),1.); }' } });
    m.position.set(x, y, z); m.rotation.y = ry; m.userData.room = room; m.visible = false; m.getRenderTarget().texture.type = THREE.HalfFloatType; this.apt.scene.add(m); m.updateMatrixWorld(true); this.mirrors.push(m);
    // the mirrored camera is a copy of ours, whose matrices are set by hand; the copy has to work out its own
    const g = m.getReflectionCamera; m.getReflectionCamera = (c) => { const k = g.call(m, c); k.matrixAutoUpdate = k.matrixWorldAutoUpdate = true; return k; }; this.sizeMirrors();
    const f = m.onBeforeRender; m.onBeforeRender = (...a) => { const v = this.back.visible; this.back.visible = true; f.apply(m, a); this.back.visible = v; }; // a window seen in the mirror shows the city too
  }
  // is a bathroom mirror in line with its open door for someone in the hall? A mirror costs a second drawing of the apartment
  glimpse(m, p) {
    const id = m.userData.room, z = -2.97, [a, b] = id === 'bathroom1' ? [0.42, 1.46] : [-2.02, -0.98]; if (p.z < z + 0.12) return true; if ((this.apt.move['door_' + id]?.k ?? 1) < 0.01) return false;
    const h = m.geometry.parameters.width / 2, c = Math.cos(m.rotation.y) * h, s = -Math.sin(m.rotation.y) * h, at = (k) => { const x = m.position.x + c * k, w = m.position.z + s * k; return p.x + ((x - p.x) * (z - p.z)) / (w - p.z); }, u = at(-1), v = at(1); return Math.max(u, v) > a && Math.min(u, v) < b;
  }
  marker() { // where a click on the floor would take you
    this.mark = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.19, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe2b8, transparent: true, opacity: 0.9, depthWrite: false })); this.mark.visible = false; this.mark.renderOrder = 6; this.apt.scene.add(this.mark);
  }

  // ---- loading
  loadTower() { return this.city.loadTower(); }
  async loadAll(onP) {
    await Promise.all([this.city.loadTown(onP), this.apt.load(onP)]);
    this.mirror('bathroom1', 2.24 - 0.0345, 1.665, -4.075, 0.975, 1.105, -Math.PI / 2); this.mirror('bathroom2', -0.795, 1.59, -5.67 + 0.0345, 0.595, 0.855, 0); this.ready = true;
  }

  // ---- state
  // compiles the shaders and sends the textures to the graphics card in small steps, so that the first move does not stutter
  async warm() {
    const r = this.r, A = this.apt.scene, C = this.city.scene, rest = () => new Promise((k) => setTimeout(k, 0)), set = new Set(); this.camera(); r.setRenderTarget(this.post.rt); const make = r.extensions.has('KHR_parallel_shader_compile') ? 'compileAsync' : 'compile', jobs = [r[make](C, this.camC), r[make](A, this.camA)]; r.setRenderTarget(null);
    for (const s of [A, C]) s.traverse((o) => { for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture && v.image) set.add(v); for (const u of Object.values(m.uniforms || {})) if (u?.value?.isTexture && u.value.image && !u.value.isRenderTargetTexture) set.add(u.value); } }); let t0 = performance.now();
    for (const x of set) { r.initTexture(x); if (performance.now() - t0 > 10) { await rest(); t0 = performance.now(); } } await Promise.race([Promise.allSettled(jobs), new Promise((k) => setTimeout(k, 6000))]);
    { const c = this.camA, t = this.post.rt; c.matrixWorld.makeRotationY(0.15).setPosition(-2.36, 1.6, 3.05); c.matrixWorldInverse.copy(c.matrixWorld).invert(); this.target(); t.scissor.set(0, 0, 1, 1); t.scissorTest = true; r.setRenderTarget(t); r.render(A, c); t.scissorTest = false; r.setRenderTarget(null); } // one pixel of the living room: the driver finishes its work before the camera gets there
  }
  setFloor(f) { if (f === this.floor) return; this.floor = f; this.M.copy(aptMatrix(f)); this.Mi.copy(this.M).invert(); this.city.setFloor(f); this.viewStale = true; if (this.ready) this.apt.dirty.add('living'); /* asks for a new picture of the city: reflections, and the windows on phones */ }
  setOpen(on) { this.open = on; const out = on && TERRACE_OUTSIDE; this.city.U.uOpen.value = out ? 1 : 0; this.city.open.visible = out; this.city.U.uHome.value = on && !TERRACE_OUTSIDE ? 1 : 0; }
  // n: hour, 0 midday to 1 night. While the hour is moving only the scene on screen is relit; `final` settles everything
  setLight(n, final = true, inside = true) {
    this.n = n; this.env = envAt(n); this.city.setEnv(this.env.city); this.viewStale = true;
    if (this.ready && (final || inside)) { this.apt.cq.material.uniforms.R.value = final ? 2 : 0; this.apt.setEnv(this.env); this.aptN = n; }
  }
  // the opening scene: the tower alone, lit like an object in a studio. k: 0 studio, 1 the city at the current hour
  setStudio(k) {
    const e = this.env, c = e.city; this.studioK = k; const l = clamp(1 - k * 5, 0, 1), up = THREE.MathUtils.smoothstep(k, 0.22, 1); // the studio light goes down first, then the evening comes up
    this.city.setEnv(k < 1 ? { a: c.a, b: 'night', mix: mix(0.80, c.b === 'night' ? c.mix : 0, up), sun: mix(0, c.sun, up) + 0.86 * l, night: mix(1, c.night, up), lamp: mix(0.6, c.lamp, up), haze: c.haze * up, dir: c.dir } : c);
  }
  // picture of the city from the terrace, for reflections and for the windows on phones
  refreshView() { this.back.material.uniforms.t.value = this.city.capture(this.floor, this.hi ? 768 : 1024); this.viewStale = false; for (const id in this.apt.probes) this.apt.dirty.add(id); }
  busy() { return this.apt.dirty.size > 0 || this.viewStale; }

  gains() {
    const e = this.env, w = this.w, G = this.city.U.gain.value, k = mix(1, e.view, w), s = this.studioK ?? 1, h = 1 - THREE.MathUtils.smoothstep(s, 0.22, 1);
    const x = mix(e.exOut * k, 1.95, h), t = [0.94, 1, 1.1]; const q = (i) => mix(1, e.wbIn[i], w); G.set(x * mix(e.wb[0], t[0], h) * q(0), x * mix(e.wb[1], t[1], h) * q(1), x * mix(e.wb[2], t[2], h) * q(2)); { const p = this.cam.position.clone().applyMatrix4(this.Mi), far = THREE.MathUtils.smoothstep(Math.hypot(p.x, p.y, p.z - 5), 10, 70); // seen from a distance the eye is set to the facade, not to the terrace
      const g = mix(e.exBal * mix(1, e.exFar, far), e.exIn * this.eye, w); const S = this.apt.shared; S.uGain.value.set(...[0, 1, 2].map((i) => g * mix(e.wbBal[i], e.wbIn[i], w))); S.uRoom.value.copy(S.uGain.value).multiplyScalar(Math.max(1, (e.exIn * mix(0.24, 0.62 + 1.3 * e.nightShare, far) * (1 - w)) / g)); /* and the rooms behind the terrace look lived in, not dark */ this.apt.tintCore((S.uRoom.value.y / (e.exIn * this.eye * e.wbIn[1])) * mix(0.6, 1, w)); } this.out = 1 - w;
  }
  camera(near) { // apartment camera and city camera from the main one
    const c = this.cam, A = this.camA, C = this.camC; c.updateMatrixWorld(); A.matrixWorld.multiplyMatrices(this.Mi, c.matrixWorld); A.matrixWorldInverse.copy(A.matrixWorld).invert(); A.projectionMatrix.copy(c.projectionMatrix); A.projectionMatrixInverse.copy(c.projectionMatrixInverse); A.matrixWorld.decompose(A.position, A.quaternion, A.scale);
    C.matrixWorld.copy(c.matrixWorld); C.matrixWorldInverse.copy(c.matrixWorldInverse); C.projectionMatrix.copy(c.projectionMatrix); if (near) { const f = 16000, e = C.projectionMatrix.elements; e[10] = -(f + near) / (f - near); e[14] = (-2 * f * near) / (f - near); } C.projectionMatrixInverse.copy(C.projectionMatrix).invert(); this.city.U.camP.value.copy(c.position); this.city.vh.value = this.ph; A.near = c.near; A.far = c.far;
  }
  // in the rooms, on the terrace or on the balcony; for a camera on its way out, until the terrace has left the picture
  within(p) { const g = GATE, out = this.camA.matrixWorld.elements[10] < -0.7; return p.y > -0.1 && p.y < (out ? 4 : 2.85) && p.x > -7 && p.x < 6.1 && p.z > -6 && p.z < (out ? g.z + 0.6 : p.x > g.x1 ? g.zb + 0.25 : g.z + 0.07); }
  // is the picture made only of what lies behind the terrace opening? then the apartment may be drawn in front of everything
  inside() {
    const p = this.camA.position, g = GATE; if (p.y > g.y1 || p.y < g.y0) return false; if (p.z <= (p.x > g.x1 ? g.zb : g.z)) return p.x > -6.8 && p.x < 5.9 && p.z > -5.8; if (p.z > 12) return false;
    const v = new THREE.Vector3(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(a, b, 0.5).applyMatrix4(this.camA.projectionMatrixInverse).transformDirection(this.camA.matrixWorld); if (v.z > -1e-3) return false; const t = (g.z - p.z) / v.z, x = p.x + v.x * t, y = p.y + v.y * t; if (x < g.x0 || x > g.x1 || y < g.y0 || y > g.y1) return false; } return true;
  }
  // screen rectangle that the windows cover, or null when none is in view
  windowRect() {
    const p = this.camA.position; if (p.z > 3.9 || (p.x > 2.4 && p.z > 2.44)) return [0, 0, 1, 1]; const V = new THREE.Matrix4().multiplyMatrices(this.camA.projectionMatrix, this.camA.matrixWorldInverse), R = [1, 1, -1, -1]; let any = false;
    for (const [x0, x1, y0, y1, z] of WINDOWS) { let P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => new THREE.Vector4(x, y, z, 1).applyMatrix4(V)); const o = []; P.forEach((a, i) => { const b = P[(i + 1) % 4], ia = a.w > 0.02, ib = b.w > 0.02; if (ia) o.push(a); if (ia !== ib) o.push(a.clone().lerp(b, (0.02 - a.w) / (b.w - a.w))); }); if (o.length < 3) continue;
      let a = 1, b = 1, c = -1, d = -1; for (const q of o) { const x = q.x / q.w, y = q.y / q.w; a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } if (c <= -1 || d <= -1 || a >= 1 || b >= 1) continue; any = true; R[0] = Math.min(R[0], a); R[1] = Math.min(R[1], b); R[2] = Math.max(R[2], c); R[3] = Math.max(R[3], d); }
    return any ? [Math.max(0, R[0] * 0.5 + 0.5), Math.max(0, R[1] * 0.5 + 0.5), Math.min(1, R[2] * 0.5 + 0.5), Math.min(1, R[3] * 0.5 + 0.5)] : null;
  }

  // ---- one frame
  target() { const r = this.r, t = this.post.rt; t.scissorTest = false; r.setRenderTarget(t); r.setClearColor(0x000000, 0); r.clear(true, true, true); }
  finish(bloom, th, alpha = 0, out = this.out) { const P = this.post; P.fin.uniforms.alp.value = alpha; P.render(1, bloom, th, out); if (this.keeping) P.keep(); else if (this.veil > 0 && P.fresh) P.over(this.veil, this.grow); }
  probe(room, near = []) { const A = this.apt; if (!A.dirty.size) return; { const t = performance.now(); if (this.spread && A.probes[room]?.tex && t - (this.probed || 0) < 110) return; this.probed = t; } /* a few a second are enough while the hour or the floor is being chosen */ if (this.viewStale) this.refreshView(); const id = [room, ...near, ...A.dirty].find((q) => A.dirty.has(q)); const e = this.env, k = e.exOut * e.view, b = this.back.visible; this.back.visible = true; this.back.material.uniforms.g.value.set(k * e.wb[0], k * e.wb[1], k * e.wb[2]).divideScalar(e.exIn); A.updateProbe(id, [this.mark, ...this.mirrors]); this.back.visible = b; }

  // the tower on black, with its reflection in the floor
  drawStudio() {
    const r = this.r, C = this.city, U = C.U; r.info.reset(); this.gains(); this.camera(); C.shadows(); this.target();
    const R = this.camR; R.matrixWorldInverse.copy(this.cam.matrixWorldInverse).multiply(new THREE.Matrix4().makeScale(1, -1, 1)); R.matrixWorld.copy(R.matrixWorldInverse).invert(); R.projectionMatrix.copy(this.cam.projectionMatrix); R.projectionMatrixInverse.copy(this.cam.projectionMatrixInverse);
    U.refl.value = 0.42; U.camP.value.set(this.cam.position.x, -this.cam.position.y, this.cam.position.z); r.render(C.scene, R); U.refl.value = 0; U.camP.value.copy(this.cam.position); r.clearDepth(); r.render(C.scene, this.camC); this.finish(0.09, 1.9, 1, 1);
  }
  // the world: outside, inside, and the passage between
  draw(room, near) {
    const r = this.r, C = this.city, A = this.apt; r.info.reset(); this.gains(); this.camera(); // the chosen floor opens only where the apartment is drawn behind it, otherwise it looks like its neighbours
    const p = this.camA.position, see = this.open && this.ready && (TERRACE_OUTSIDE ? Math.hypot(p.x, p.y, p.z - 5) < (this.hi ? 320 : 150) : this.within(p)); if (see !== C.open.visible) { C.open.visible = see; C.U.uOpen.value = see ? 1 : 0; C.dirty |= 1; }
    const inn = see && this.inside(); this.isIn = inn;
    if (inn || (this.open && this.ready)) this.probe(room || 'living', near); C.shadows();
    if (inn) {
      const on = this.live, rect = on ? this.windowRect() : null; this.sees = !!rect; this.back.visible = !on; { const G = C.U.gain.value; this.back.material.uniforms.g.value.copy(G); }
      this.camera(this.camA.position.z > 2.5 ? 0.35 : 1); this.target(); if (rect) { const t = this.post.rt, x = Math.floor(rect[0] * this.pw), y = Math.floor(rect[1] * this.ph); t.scissor.set(x, y, Math.ceil(rect[2] * this.pw) - x, Math.ceil(rect[3] * this.ph) - y); t.scissorTest = true; r.setRenderTarget(t); r.render(C.scene, this.camC); t.scissorTest = false; r.setRenderTarget(t); r.clearDepth(); }
      A.stencil(false); for (const m of this.mirrors) m.visible = room === m.userData.room || (room === 'hall' && this.glimpse(m, p)); r.render(A.scene, this.camA); for (const m of this.mirrors) m.visible = false;
    } else {
      this.sees = true; this.target(); r.render(C.scene, this.camC);
      if (see && p.z > 2) { this.back.visible = false; const mk = this.mark.visible; this.mark.visible = false; r.render(this.gate, this.camA); r.render(this.far, this.camA); A.stencil(true); r.render(A.scene, this.camA); A.stencil(false); this.mark.visible = mk; }
    }
    const w = this.w, n = this.env.nightShare; this.finish(mix(mix(0.05, 0.10, n), 0.055, w), mix(mix(1.6, 2.1, n), 2.8, w));
  }
  // the apartment without its ceiling
  drawPlan(k = 1) {
    const r = this.r, A = this.apt; r.info.reset(); this.camera(); this.probe('living'); { const e = this.env, g = e.exIn * mix(0.60, 0.92, e.nightShare) * k; A.shared.uGain.value.set(g * e.wbIn[0], g * e.wbIn[1], g * e.wbIn[2]); A.shared.uRoom.value.copy(A.shared.uGain.value); A.shared.uAmb.value = 0.16 / g; } this.back.visible = false; this.target(); A.stencil(false); this.mirrors.forEach((m) => { m.visible = false; }); r.render(A.scene, this.camA); A.shared.uAmb.value = 0; this.finish(0.04, 2.8, 0, 0);
  }
}
