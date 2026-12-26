// Draws everything: the city, the apartment and the opening of the terrace that joins the two.
// The camera always lives in the city's frame (x east, y up, z south, metres); the apartment is drawn through a
// second camera in its own frame, because its baked light and reflections are tied to that frame.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { City, aptMatrix } from './city.js';
import { Apartment } from './apartment.js';
import { Post } from './post.js';
import { Pano } from './pano.js';
import { Pictures } from './pictures.js';
import { envAt, STUDIO } from './env.js';
import { TERRACE_OUTSIDE } from './options.js';
import { APT } from './tower.js';

const { lerp: mix, clamp } = THREE.MathUtils, REST = 24; // pictures that are averaged while the camera rests
// outline of the two terraces, as seen from outside
const GATE = { x0: -4.40, x1: 2.32, z: 5.95, x2: 5.35, zb: 4.36, back: 3.9, y0: -0.03, y1: 2.735 };
// window openings on the room side: x0, x1, y0, y1, z
const WINDOWS = [[-3.45, -0.95, 0, 2.42, 3.90], [0, 1.62, 0, 2.42, 3.90], [2.95, 5.15, 0, 2.42, 2.44]];

export class Engine {
  constructor(canvas, { hi }) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, depth: false, stencil: false, powerPreference: 'high-performance' }));
    r.setOpaqueSort(this.order = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (a.object.userData.last || 0) - (b.object.userData.last || 0) || a.z - b.z || a.id - b.id); // what is near first, so that little is coloured twice
    r.toneMapping = THREE.NoToneMapping; r.autoClear = false; r.info.autoReset = false; r.setClearColor(0x000000, 0);
    this.hi = hi; this.pics = new Pictures(r, hi ? 1 << 20 : 1 << 19); const tier = { hi, pics: this.pics, pause: () => this.breathe(), gap: (gpu) => this.gap(gpu), work: (f, ms) => this.work(f, ms), make: (...a) => this.make(...a) }; this.post = new Post(r, hi ? 4 : 2); this.city = new City(r, tier); this.apt = new Apartment(r, tier); this.pano = new Pano(r, hi);
    this.cam = new THREE.PerspectiveCamera(40, 1, 1, 16000); this.camA = new THREE.PerspectiveCamera(); this.camC = new THREE.PerspectiveCamera();
    for (const c of [this.camA, this.camC]) { c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; }
    this.eye = 1; this.tone = [1, 1, 1]; this.floor = 0; this.M = new THREE.Matrix4(); this.Mi = new THREE.Matrix4(); this.w = 0; this.w2 = 0; this.reveal = 1; this.open = false; this.veil = 0; this.grow = 1; this.keeping = false; this.live = true; this.viewStale = true; this.rest = false; this.still = 0;
    this.k = 1; this.low = 0; this.full = false; this.thrift = false; /* for a graphics card that cannot keep up: while the camera moves indoors, the city behind the windows is the picture the reflections use, and mirrors are drawn smaller */ this.part = 0; this.whole = false; this.portal(); this.backdrop(); this.mirrors = []; this.marker(); this.v4 = new THREE.Vector4();
    // the samples of the big target are brought together only once per frame, after the last thing drawn into it
    { const t = this.post.rt, n = t.samples; for (const s of [this.city.scene, this.gate, this.far, this.post.sc]) { s.onBeforeRender = () => { if (this.mute) t.samples = 0; }; s.onAfterRender = () => { t.samples = n; }; } }
  }
  // w, h: size on the page; dpr: sharpness of the canvas; top: the share of it that the scene has at most; k: the share of that share it is drawn with. All targets have the size of the
  // largest scene and only a part of them is used, so k may change from one frame to the next without anything being allocated
  size(w, h, dpr, k = this.k, top = 1) {
    this.W = w; this.H = h; const n = (v) => Math.max(2, Math.round(v)), a = n(w * dpr), b = n(h * dpr), c = n(a * top), d = n(b * top);
    if (a !== this.cw || b !== this.ch || c !== this.fw || d !== this.fh) { this.cw = a; this.ch = b; this.fw = c; this.fh = d; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.post.size(c, d); this.sizeMirrors(); } this.cam.aspect = w / h; this.sharp(k);
  }
  sharp(k) { this.k = k; this.share(this.rest); }
  // a picture at rest is never less sharp than `low`, however little of it is drawn while the camera moves; full: nothing moves at all, so one picture with all pixels
  share(rest) { const k = this.full ? 1 : rest ? Math.max(this.k, this.low) : this.k, w = Math.max(2, Math.round(this.fw * k)), h = Math.max(2, Math.round(this.fh * k)); if (w === this.pw && h === this.ph && this.post.uw === w && this.post.uh === h) return; this.pw = w; this.ph = h; this.post.use(w, h); this.still = 0; }
  sizeMirrors() { const k = this.hi ? 0.8 : 0.6; this.looking?.getRenderTarget().setSize(Math.max(8, Math.round(this.fw * k)), Math.max(8, Math.round(this.fh * k))); }

  // ---- helpers of the scene
  portal() {
    const g = GATE, q = [], f = (a, b) => q.push(a[0], g.y0, a[1], b[0], g.y0, b[1], b[0], g.y1, b[1], a[0], g.y0, a[1], b[0], g.y1, b[1], a[0], g.y1, a[1]);
    f([g.x0, 4.17], [g.x0, g.z]); f([g.x0, g.z], [g.x1, g.z]); f([g.x1, g.z], [g.x1, g.zb]); f([g.x1, g.zb], [g.x2, g.zb]); f([g.x2, g.zb], [g.x2, 2.5]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); const S = { colorWrite: false, stencilWrite: true, stencilRef: 1 };
    this.gate = new THREE.Scene(); this.gate.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ ...S, depthWrite: false, side: THREE.DoubleSide, stencilZPass: THREE.ReplaceStencilOp })));
    const far = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...S, depthFunc: THREE.AlwaysDepth, stencilFunc: THREE.EqualStencilFunc, vertexShader: 'void main(){ gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(0.); }' })); far.frustumCulled = false; this.far = new THREE.Scene(); this.far.add(far);
  }
  backdrop() { // the city as a picture around the apartment: seen in reflections, and through the windows on phones
    this.back = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: null }, g: { value: new THREE.Vector3(1, 1, 1) }, w: { value: 0 }, rot: { value: new THREE.Vector2(Math.cos(APT.rot), Math.sin(APT.rot)) } },
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=(projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.)).xyww; }',
      fragmentShader: 'varying vec3 d; uniform samplerCube t; uniform vec3 g; uniform vec2 rot; uniform float w; void main(){ vec3 q=normalize(d), c=min(textureLod(t,vec3(q.x*rot.x+q.z*rot.y,q.y,-q.x*rot.y+q.z*rot.x),0.).rgb,vec3(30.))*g; float l=dot(c,vec3(.2126,.7152,.0722)); gl_FragColor=vec4(mix(c,vec3(l),w*smoothstep(0.,.3,(c.b-c.r)/max(l,1e-4))),1.); }' }));
    this.back.renderOrder = -1000; this.back.frustumCulled = false; this.apt.scene.add(this.back);
  }
  mirror(glass) { // a live reflection laid over a mirror of the model; its place and size come from the glass itself. One target serves all of them: two mirrors never lie on the same part of the picture
    const { room } = glass.userData, box = new THREE.Box3().setFromObject(glass, true), s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), thin = s.x < s.z ? 'x' : 'z', side = Math.sign(this.apt.probes[room].pos[thin] - c[thin]);
    const R = (this.looking ||= new Reflector(new THREE.PlaneGeometry(1, 1), { textureWidth: 8, textureHeight: 8, clipBias: 0.001, multisample: this.hi ? 4 : 2, shader: { name: 'mirror', uniforms: { s: { value: new THREE.Vector4(1, 1, 1, 1) }, color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } }, vertexShader: 'uniform mat4 textureMatrix; varying vec4 u; void main(){ u=textureMatrix*vec4(position,1.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D tDiffuse; uniform vec4 s; varying vec4 u; void main(){ gl_FragColor=vec4(texture2D(tDiffuse,min(u.xy/u.w*s.xy,s.zw)).rgb*vec3(.875,.895,.89),1.); }' } })), T = R.getRenderTarget(), held = R.material.uniforms.tDiffuse, m = new THREE.Mesh(new THREE.PlaneGeometry(thin === 'x' ? s.z : s.x, s.y), (held.value = null, R.material.clone()));
    held.value = m.material.uniforms.tDiffuse.value = T.texture; m.material.uniforms.textureMatrix.value = new THREE.Matrix4(); { const a = (thin === 'x' ? s.z : s.x) / 2, b = s.y / 2; m.userData.q = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, y]) => new THREE.Vector3(x, y, 0)); }
    c[thin] += side * (s[thin] / 2 + 0.001); m.position.copy(c); m.rotation.y = thin === 'x' ? side * Math.PI / 2 : side > 0 ? 0 : Math.PI; m.userData.room = room; m.visible = false; this.apt.scene.add(m); m.updateMatrixWorld(true); this.mirrors.push(m);
    // the mirrored camera is a copy of ours, whose matrices are set by hand; the copy has to work out its own
    if (!this.mirrors[1]) { T.resolveDepthBuffer = false; const g = R.getReflectionCamera; R.getReflectionCamera = (c) => { const k = g.call(R, c); k.matrixAutoUpdate = k.matrixWorldAutoUpdate = true; return k; }; this.sizeMirrors(); }
    // windows seen in the mirror show the city; the light strip hidden behind the glass stays out of its own reflection
    const strips = this.apt.meshes.filter((q) => q.userData.mat === 'halo');
    m.paint = () => { const b = this.back, on = b.visible, G = b.material.uniforms.g.value, g = G.clone(); this.outlook().multiply(this.apt.shared.uGain.value); b.visible = true; strips.forEach((s) => { s.visible = false; }); R.matrixWorld.copy(m.matrixWorld); R.onBeforeRender(this.r, this.apt.scene, this.camA); m.material.uniforms.textureMatrix.value.copy(R.material.uniforms.textureMatrix.value); b.visible = on; G.copy(g); strips.forEach((s) => { s.visible = true; }); };
  }
  // The reflections are taken before the picture that shows them, and only when their glass is in it; of each only the part that falls on the glass is drawn
  reflect(room) {
    if (!this.mirrors.length) return; const A = this.apt, k = this.hi && !(this.thrift && !this.rest) ? 0.8 : 0.6, w = Math.round(this.pw * k), h = Math.round(this.ph * k), v = this.v4, V = this.camA.matrixWorldInverse, P = this.camA.projectionMatrix, L = [];
    for (const m of this.mirrors) {
      const id = m.userData.room; m.visible = false; if (room !== id && !(room === 'hall' && A.move['door_' + id]?.k > 0)) continue; let a = 1, b = 1, c = -1, d = -1, near = false;
      for (const q of m.userData.q) { v.set(q.x, q.y, q.z, 1).applyMatrix4(m.matrixWorld).applyMatrix4(V); v.x = -v.x; const s = P.elements[8]; P.elements[8] = -s; v.applyMatrix4(P); P.elements[8] = s; if (v.w < 0.02) { near = true; break; } a = Math.min(a, v.x / v.w); b = Math.min(b, v.y / v.w); c = Math.max(c, v.x / v.w); d = Math.max(d, v.y / v.w); }
      if (near) { a = b = -1; c = d = 1; } else if (a >= 1 || b >= 1 || c <= -1 || d <= -1) continue; const t = this.looking.getRenderTarget(), x = Math.max(0, Math.floor((a * 0.5 + 0.5) * w) - 2), y = Math.max(0, Math.floor((b * 0.5 + 0.5) * h) - 2);
      t.viewport.set(0, 0, w, h); (m.userData.on ||= new THREE.Vector4()).set(x, y, Math.min(w, Math.ceil((c * 0.5 + 0.5) * w) + 2) - x, Math.min(h, Math.ceil((d * 0.5 + 0.5) * h) + 2) - y); t.scissorTest = true; this.post.fit4(m.material.uniforms.s.value, t, w, h); L.push(m);
    }
    if (!L.length) return; const Z = Object.values(A.zones), was = Z.map((q) => q.visible); A.show(null); for (const m of L) { this.looking.getRenderTarget().scissor.copy(m.userData.on); m.paint(); } Z.forEach((q, i) => { q.visible = was[i]; }); for (const m of L) m.visible = true;
  }
  marker() { // where a click on the floor would take you
    this.mark = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.19, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe2b8, transparent: true, opacity: 0.9, depthWrite: false })); this.mark.visible = false; this.mark.renderOrder = 6; this.apt.scene.add(this.mark); this.over = new THREE.Scene();
  }

  // ---- loading
  // the opening picture: the tower, two skies and a dozen programs
  async loadTower() {
    const C = this.city, P = this.post, q = P.q; await C.loadTower(); this.camera();
    const jobs = [this.make(this.parts(C.scene), C.scene, this.camC), this.make([[C.body, C.dep], [C.floors, C.dep]], C.scene, C.casc[0].cam, C.casc[0].rt), this.make([[q, P.down], [q, P.up]], P.sc, P.cam, P.m[0]), this.make([[q, P.fin]], P.sc, P.cam, null)];
    await this.pics.send([C.sky3.set, C.sky3.night, C.U.giT.value], this.gap(true)); await Promise.all(jobs);
  }
  // the city comes first: it is small, and two thirds of the page's film need nothing else
  // town, home: called for every file that has arrived. Those of the apartment are asked for when the line is free again
  async loadTown(town, home) { await this.city.loadTown(town, () => this.apt.fetch(home)); town(); await this.warm(this.city.scene, this.camC, Object.values(this.city.sky3)); town(); await this.rehearseTown(); }
  async loadHome(n) {
    await this.apt.build(); for (const m of this.apt.meshes) if (m.userData.mat === 'mirror') this.mirror(m);
    this.ready = true; this.viewStale = true; this.part = 0; this.apt.setEnv(envAt(n)); this.aptN = n; await this.warm(this.apt.scene, this.camA); await this.rehearseHome();
  }

  // ---- state
  // All of this goes on while the picture of the page may be moving. moving() and breathe() are told by the page how to give way: every step waits for the next picture, and a heavy one
  // for a rest between two moves, though no longer than ms
  moving() { return false; }
  breathe() { return new Promise((k) => setTimeout(k, 0)); }
  // the browser's next turn, sooner than a timer would bring it
  soon() { if (!this.bell) { this.bell = new MessageChannel(); this.due = []; this.bell.port1.onmessage = () => { for (const k of this.due.splice(0)) k(); }; } return new Promise((k) => { this.due.push(k); this.bell.port2.postMessage(0); }); }
  // a flag in the work of the graphics card, and the wait until it has got there
  flag() { const g = this.r.getContext(), d = this.deaf; if (d) { if (g.getSyncParameter(d, g.SYNC_STATUS) !== g.SIGNALED) return null; g.deleteSync(d); this.deaf = null; } const s = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); return s; }
  async reach(s, calm = false) {
    if (!s) return; const g = this.r.getContext(), t = performance.now(); let ms = 0;
    while (g.getSyncParameter(s, g.SYNC_STATUS) !== g.SIGNALED) { if ((ms = performance.now() - t) > 2000) { if (this.deaf) g.deleteSync(s); else this.deaf = s; return; } /* no answer: nobody waits for flags any more until this one has been reached, however late */ await (ms < 8 && !calm ? this.soon() : new Promise((k) => setTimeout(k, 3))); } g.deleteSync(s);
  }
  // Between light steps the browser gets its turn every few milliseconds. gpu: steps for the graphics card, which is never more than three of them behind; otherwise the script would have to
  // wait for it in the middle of one
  gap(gpu = false) { let t = performance.now(); const M = []; return async () => { if (gpu) { M.push(this.flag()); if (M.length > 3) await this.reach(M.shift()); } if (performance.now() - t < (this.moving() ? 2 : 5)) return; await this.breathe(); t = performance.now(); }; }
  // A step that could be heavy. While the picture moves: if the step is likely to be felt (ms: the milliseconds to expect; otherwise the last three tell, script and graphics card together), it
  // waits for a rest: the longer it is, the longer. It begins when the graphics card has nothing else to do and is over when the card is done with it, so that nothing piles up in front of the
  // next picture. While the picture rests, or somebody waits for the tour, one step follows the other. A test that moves the time itself gets everything at once
  async work(f, ms = 0) {
    if (this.whole) return f(); const L = (this.steps ||= []), M = (this.behind ||= []);
    if (!this.moving()) { await this.breathe(); f(); M.push(this.flag()); if (M.length > 2) await this.reach(M.shift()); return; }
    const w = Math.max(ms, [...L].sort((a, b) => a - b)[1] || 0); await this.breathe(w > 6 ? Math.min(1500, w * 40) : 0); while (M.length) await this.reach(M.shift()); await this.reach(this.flag());
    const t = performance.now(); f(); await this.reach(this.flag()); L.push(performance.now() - t); if (L.length > 3) L.shift();
  }
  // Asks the driver for the programs of these things ([object, its material]), a few at a time, and waits until it has made them; nothing else stands still meanwhile
  async make(L, scene, cam, to = this.post.rt) {
    const r = this.r, left = new Set(), gap = this.gap(); for (const [o, m] of L) { const own = o.material; o.material = m; r.setRenderTarget(to); for (const q of r.compile(o, cam, scene)) left.add(q); r.setRenderTarget(null); o.material = own; await gap(); }
    for (const end = performance.now() + 6000; left.size && performance.now() < end; ) { for (const m of left) if (r.properties.get(m).currentProgram?.isReady() !== false) left.delete(m); if (left.size) await new Promise((k) => setTimeout(k, 12)); }
  }
  parts(scene) { const had = new Set(), L = []; scene.traverse((o) => { const m = o.material, k = m && m.id + (o.isInstancedMesh ? 'i' : ''); if (m && !had.has(k)) { had.add(k); L.push([o, m]); } }); return L; }
  // the programs and the pictures of a scene
  async warm(scene, cam, more = []) {
    const set = new Set(more), add = (v) => { if (v?.isTexture && !v.isRenderTargetTexture && (v.file || v.image)) set.add(v); }; this.camera(); const job = this.make(this.parts(scene), scene, cam);
    scene.traverse(({ material: m }) => { if (m) { Object.values(m).forEach(add); for (const u of Object.values(m.uniforms || {})) add(u?.value); } }); await this.pics.send([...set], this.gap(true)); await job;
  }
  // Everything that can appear is drawn once while the page is still loading, each time into a single pixel: the driver prepares its programs and its memory here, not in the middle of a walk
  dot(to, scene, cam) { const r = this.r; to.scissor.set(0, 0, 1, 1); to.scissorTest = true; r.setRenderTarget(to); r.render(scene, cam); r.setRenderTarget(null); this.post.use(this.pw, this.ph); }
  above(s) { const c = new THREE.OrthographicCamera(-s, s, s, -s, -9000, 9000); c.rotation.x = -Math.PI / 2; c.updateMatrixWorld(); return c; }
  async rehearseTown() {
    const r = this.r, C = this.city, P = this.post, t = P.rt, near = this.above(40), far = this.above(6000), L = [...C.scene.children, C.open, C.glow, C.lights, C.beam].filter(Boolean), H = C.town.children, N = 24;
    // with everything in its place, also what is hidden while the tower stands alone
    const all = (f) => this.work(() => { const was = L.map((q) => q.visible), e = C.eye; L.forEach((q) => { q.visible = true; }); C.eye = null; f(); L.forEach((q, i) => { q.visible = was[i]; }); C.eye = e; });
    C.shadows(); await all(() => C.parking()); for (let i = -N; i < H.length; i += N) await all(() => { L.forEach((q) => { q.visible = i < 0 === (q !== C.town); }); H.forEach((q, k) => { q.visible = k >= i && k < i + N; }); this.dot(t, C.scene, far); H.forEach((q) => { q.visible = true; }); }); // first all but the buildings, then these, a few at a time: their shapes go to the graphics card here
    for (const c of C.casc) await all(() => { const o = C.scene.overrideMaterial; C.scene.overrideMaterial = C.dep; this.dot(c.rt, C.scene, c.cam); C.scene.overrideMaterial = o; c.rt.scissorTest = false; });
    await this.make([[P.q, P.wipe], [P.q, P.mean], [P.q, P.copy]], P.sc, P.cam); await this.make([[P.q, P.veil]], P.sc, P.cam, null); for (const s of [this.gate, this.far]) await this.make(this.parts(s), s, near);
    await this.work(() => { this.dot(t, this.gate, near); this.dot(t, this.far, near); if (this.hi) { P.hole(); P.gather(1); P.gather(1); } if (this.pano.any) P.save(); r.setRenderTarget(null); P.keep(); P.over(0, 1); P.fresh = false; r.setRenderTarget(null); });
  }
  async rehearseHome() {
    const A = this.apt, t = this.post.rt, near = this.above(40), inside = (f, to = t, rooms = null) => this.work(() => { const b = this.back.visible, m = this.mark.visible, cut = A.cut; A.show(rooms); this.back.visible = this.mark.visible = true; f?.(); this.dot(to, A.scene, near); this.back.visible = b; this.mark.visible = m; if (A.cut !== cut) A.setDollhouse(!!cut); A.stencil(false); for (const q of this.mirrors) q.visible = false; }, 12);
    for (const id in A.zones) await inside(null, t, new Set([id])); // room by room: their shapes go to the graphics card here
    await this.work(() => { const c = this.camA; A.show(null); c.matrixWorld.makeRotationY(0.15).setPosition(-2.36, 1.6, 3.05); c.matrixWorldInverse.copy(c.matrixWorld).invert(); this.dot(t, A.scene, c); }, 12); // the living room first: the driver finishes its work before the camera gets there
    await inside(() => { for (const m of this.mirrors) m.visible = true; }); await inside(() => A.stencil(true)); await inside(() => A.setDollhouse(true)); if (this.looking) await inside(null, this.looking.getRenderTarget());
  }
  setFloor(f) { if (f === this.floor) return; this.part = 0; this.floor = f; this.M.copy(aptMatrix(f)); this.Mi.copy(this.M).invert(); this.city.setFloor(f); this.viewStale = true; if (this.ready) this.apt.dirty.add('living'); /* asks for a new picture of the city: reflections, and the windows on phones */ }
  setOpen(on) { this.open = on; const out = on && TERRACE_OUTSIDE; this.city.U.uOpen.value = out ? 1 : 0; this.city.open.visible = out; this.city.U.uHome.value = on && !TERRACE_OUTSIDE ? 1 : 0; }
  // n: hour, 0 midday to 1 night. While the hour is moving only the scene on screen is relit; `final` settles everything
  setLight(n, final = true, inside = true) {
    this.n = n; this.env = envAt(n); this.city.sliding = !final; this.city.setEnv(this.env.city); this.viewStale = true; if (final) this.part = 0;
    if (this.ready && (final || inside)) { this.apt.setEnv(this.env); this.aptN = n; }
  }
  // the hour of the city alone, for the pictures of the page: the rooms, their reflections and the view in them keep the hour of the tour
  dusk(n, moving) { this.n = n; this.env = envAt(n); this.city.sliding = moving; this.city.setEnv(this.env.city); }
  // the opening scene: the tower alone on black, drawn by its own lines of light and a lamp from the side that comes up with them.
  // k: 0 black, 1 the city at the current hour; the lamp goes out first, then the sun rises
  setStudio(k) {
    const e = this.env, c = e.city, ss = THREE.MathUtils.smoothstep; this.studioK = k; this.city.U.foot.value = 1 - ss(k, 0.12, 0.34); if (k >= 1) return this.city.setEnv(c); const up = ss(k, 0.22, 1), side = 1 - ss(k, 0, 0.2);
    const q = { a: c.a, b: 'night', mix: mix(0.94, c.b === 'night' ? c.mix : 0, up), sun: c.sun * up, night: mix(1, c.night, up), lamp: mix(0.8, c.lamp, up), haze: c.haze * up, dir: c.dir };
    if (side > 0) Object.assign(q, { sun: side * mix(0.3, 1, ss(this.city.U.rise.value, 10, 92)), col: STUDIO.col, dir: STUDIO.dir }); this.city.setEnv(q);
  }
  // picture of the city from the terrace, for reflections and for the windows on phones; one of its six sides per call, or the whole of it
  refreshView(whole = this.whole || !this.back.material.uniforms.t.value) {
    this.back.material.uniforms.t.value = this.city.capture(this.floor, this.hi ? 768 : 1024, whole ? -1 : this.part++); if (!whole && this.part < 6) return; this.part = 0; this.viewStale = false; this.apt.renew();
  }
  busy() { return this.apt.dirty.size > 0 || this.viewStale; }

  gains() {
    const e = this.env, w = this.w, G = this.city.U.gain.value, k = mix(1, e.view, w), s = this.studioK ?? 1, h = this.black = 1 - THREE.MathUtils.smoothstep(s, 0.22, 1);
    const p = this.cam.position.clone().applyMatrix4(this.Mi), far = THREE.MathUtils.smoothstep(Math.hypot(p.x, p.y, p.z - 5), 10, 70); // seen from a distance the eye is set to the facade, not to the terrace
    const x = mix(e.exOut * k * mix(e.near, 1, far), 1.95, h), t = [0.94, 1, 1.1]; const q = (i) => mix(1, e.wbIn[i], w); G.set(x * mix(e.wb[0], t[0], h) * q(0), x * mix(e.wb[1], t[1], h) * q(1), x * mix(e.wb[2], t[2], h) * q(2)); { const g = mix(e.exBal * mix(1, e.exFar, far), e.exIn * this.eye, w); const S = this.apt.shared; S.uGain.value.set(...[0, 1, 2].map((i) => g * mix(e.wbBal[i], e.wbIn[i] * this.tone[i], w))); S.uRoom.value.copy(S.uGain.value).multiplyScalar(Math.max(1, (e.exIn * mix(0.24, 0.62 + 1.3 * e.nightShare, far) * (1 - w)) / g)); /* and the rooms behind the terrace look lived in, not dark */ this.apt.tintCore((S.uRoom.value.y / (e.exIn * this.eye * e.wbIn[1])) * mix(0.6, 1, w)); } this.out = 1 - w;
  }
  camera(near) { // apartment camera and city camera from the main one
    const c = this.cam, A = this.camA, C = this.camC; c.updateMatrixWorld(); A.matrixWorld.multiplyMatrices(this.Mi, c.matrixWorld); A.matrixWorldInverse.copy(A.matrixWorld).invert(); A.projectionMatrix.copy(c.projectionMatrix); A.projectionMatrixInverse.copy(c.projectionMatrixInverse); A.matrixWorld.decompose(A.position, A.quaternion, A.scale);
    C.matrixWorld.copy(c.matrixWorld); C.matrixWorldInverse.copy(c.matrixWorldInverse); C.projectionMatrix.copy(c.projectionMatrix); if (near) { const f = 16000, e = C.projectionMatrix.elements; e[10] = -(f + near) / (f - near); e[14] = (-2 * f * near) / (f - near); } C.projectionMatrixInverse.copy(C.projectionMatrix).invert(); this.city.U.camP.value.copy(c.position); this.city.look(C); this.city.vh.value = this.ph; A.near = c.near; A.far = c.far;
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

  // Which rooms are drawn: those that can be seen from here. plan: the floor plan while somebody walks or the film runs. From the terrace, through an open
  // bathroom door with its mirror, and for the fixed cameras of the comparison, that is all of them
  cull(p) {
    const A = this.apt, P = this.plan, D = A.move, shut = (id) => !(D['door_' + id]?.k > 0), room = P && p.z < (p.x > 2.4 ? 2.3 : 3.8) ? P.roomAt(p.x, p.z, true) : null; if (!room || room.startsWith('balcony')) { this.spot = null; return A.show(null); }
    if (room.startsWith('bathroom') && shut(room)) { this.spot = null; return A.show(new Set([room, 'hall'])); } const doors = !shut('bathroom1') + 2 * !shut('bathroom2'); if (doors !== this.ajar) { this.ajar = doors; this.spot = null; } if (!this.spot || Math.hypot(p.x - this.spot[0], p.z - this.spot[1]) > 0.05) { this.spot = [p.x, p.z]; this.seen = P.around(p.x, p.z); this.seen.add('balcony1').add('balcony2'); for (const b of ['bathroom1', 'bathroom2']) if (shut(b)) this.seen.delete(b); this.seen.add(room); } A.show(this.seen);
  }

  // ---- one frame
  // the camera rests: is there still something to gain from another picture?
  get rough() { return this.hi && this.isIn && this.pano.k < 1 && this.pw * this.ph < 5.6e6 && this.still < REST; }
  shake(c, n) { const h = (b) => { let f = 1, r = 0; for (let i = n; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r - 0.5; }, e = c.projectionMatrix.elements; if (n) { e[8] += (2 * h(2)) / this.pw; e[9] += (2 * h(3)) / this.ph; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); } }
  target() { const r = this.r, t = this.post.rt; t.scissor.set(0, 0, this.pw, this.ph); r.setRenderTarget(t); r.setClearColor(0x000000, 0); r.clear(true, true, true); }
  // the samples and the depth have done their work: a phone need not carry them out to its memory
  spent() { const g = this.r.getContext(), f = this.r.properties.get(this.post.rt).__webglMultisampledFramebuffer; if (!f) return; this.r.state.bindFramebuffer(g.FRAMEBUFFER, f); g.invalidateFramebuffer(g.FRAMEBUFFER, [g.COLOR_ATTACHMENT0, g.DEPTH_STENCIL_ATTACHMENT]); this.r.setRenderTarget(null); }
  finish(bloom, th, alpha = 0, out = this.out, src) { const P = this.post; P.fin.uniforms.pk.value = this.isIn && this.walking ? this.pano.k : 0; P.fin.uniforms.alp.value = alpha; const e = this.env, h = this.black ?? 0; P.render(1, bloom, th, out * mix(e.ct, 0.16, h), out * mix(e.st, 0.16, h), src); if (this.keeping) P.keep(); else if (this.veil > 0 && P.fresh) P.over(this.veil, this.grow); }
  outlook() { const e = this.env, k = e.exOut * e.view * e.near; return this.back.material.uniforms.g.value.set(k * e.wb[0], k * e.wb[1], k * e.wb[2]).divideScalar(e.exIn); } // how bright the city stands behind the windows of a reflection
  probe(room, near = []) { const A = this.apt; if (!A.dirty.size) return; if (this.viewStale && !A.job?.id && !this.turn) { this.refreshView(); if (!this.whole) { this.turn = !this.part; return; } } /* while the hour moves, the view and the room take turns */ const id = [room, ...near, ...A.dirty].find((q) => A.dirty.has(q)); const b = this.back.visible, w = this.back.material.uniforms.w; this.back.visible = true; this.outlook(); w.value = id.startsWith('balcony') ? 0 : 0.8; /* glass, stone and lacquer indoors mirror a white window, as a camera set to daylight shows it, not a blue one */ A.updateProbe(id, [this.mark, ...this.mirrors], this.whole); if (!A.job.id) this.turn = false; w.value = 0; this.back.visible = b; }

  // which way each point of the picture looks, for the panorama
  ahead() { const u = this.post.fin.uniforms, c = this.camA, m = new THREE.Matrix3().setFromMatrix4(c.matrixWorld), f = (x, y) => { const q = new THREE.Vector3(x, y, 0.5).applyMatrix4(c.projectionMatrixInverse); return q.multiplyScalar(-1 / q.z).applyMatrix3(m); }; u.d0.value.copy(f(-1, -1)); u.dx.value.copy(f(1, -1)).sub(u.d0.value); u.dy.value.copy(f(-1, 1)).sub(u.d0.value); u.pano.value = this.pano.tex; u.turn.value = this.pano.turn; }
  // the tower on black
  drawStudio() {
    this.share(false); const r = this.r, C = this.city, U = C.U; if (!C.ready) C.hide(); /* what has just been built stays out of the picture while the rest is loading */ r.info.reset(); this.gains(); this.camera(); C.shadows(); this.target();
    U.camP.value.copy(this.cam.position); r.render(C.scene, this.camC); this.spent(); this.finish(0.15, 1.3, 1, 1);
  }
  // the world: outside, inside, and the passage between
  draw(room, near) {
    this.share(this.rest); let src; const r = this.r, C = this.city, A = this.apt; r.info.reset(); this.gains(); this.camera(); // the chosen floor opens only where the apartment is drawn behind it, otherwise it looks like its neighbours
    const p = this.camA.position, see = this.open && this.ready && (TERRACE_OUTSIDE ? Math.hypot(p.x, p.y, p.z - 5) < (this.hi ? 320 : 150) : this.within(p)); if (see !== C.open.visible) { C.open.visible = see; C.U.uOpen.value = see ? 1 : 0; }
    const inn = see && this.inside(); this.isIn = inn; if (inn) this.cull(p); else if (this.ready) A.show(null);
    if (!this.page && (inn || (this.open && this.ready)) && !(this.studioK < 1)) this.probe(room || 'living', near); /* not before it is fully light outside: the windows and the glass would keep a picture of a dark city. Nor on the page, whose film has hours of its own */ C.shadows();
    if (inn) {
      const on = this.live && !(this.thrift && !this.rest && !(room || '').startsWith('balcony')), rect = on ? this.windowRect() : null; this.sees = !!rect; this.back.visible = !on; { const G = C.U.gain.value; this.back.material.uniforms.g.value.copy(G); }
      this.camera(this.camA.position.z > 2.5 ? 0.35 : 1); const n = this.rest && this.hi && this.pw * this.ph < 5.6e6 ? this.still : -1; A.stencil(false); if (!(this.pano.k >= 1)) { if (n > 0 && n < REST) this.shake(this.camA, n); this.reflect(room); if (n > 0 && n < REST) { this.camA.projectionMatrix.copy(this.cam.projectionMatrix); this.camA.projectionMatrixInverse.copy(this.cam.projectionMatrixInverse); } } this.mute = !(this.pano.k > 0); this.target(); if (rect) { const t = this.post.rt, x = Math.floor(rect[0] * this.pw), y = Math.floor(rect[1] * this.ph); t.scissor.set(x, y, Math.ceil(rect[2] * this.pw) - x, Math.ceil(rect[3] * this.ph) - y); r.setRenderTarget(t); r.render(C.scene, this.camC); t.scissor.set(0, 0, this.pw, this.ph); r.setRenderTarget(t); r.clearDepth(); }
      const pk = this.pano.k, mk = this.mark.visible; if (pk > 0) { if (!on) { A.group.visible = this.mark.visible = false; r.render(A.scene, this.camA); A.group.visible = true; this.mark.visible = mk; } if (pk < 1) { this.post.save(); r.setRenderTarget(this.post.rt); } this.ahead(); }
      if (pk >= 1) { this.still = 0; this.spent(); this.finish(0.055, 2.8, 0, this.out); if (mk) { this.over.add(this.mark); r.setRenderTarget(null); r.render(this.over, this.camA); A.scene.add(this.mark); } return; }
      if (n >= 0) { if (rect) { this.mute = true; this.post.hole(); r.setRenderTarget(this.post.rt); } if (n < REST) this.shake(this.camA, n); }
      this.mute = false; r.render(A.scene, this.camA); for (const m of this.mirrors) m.visible = false; this.spent(); if (n >= 0) { src = this.post.gather(n < REST ? 1 / (n + 1) : 0); if (n < REST) this.still++; } else this.still = 0;
    } else {
      this.still = 0; this.sees = true; this.target(); const two = see && p.z > 2; this.mute = two; r.render(C.scene, this.camC);
      if (two) { this.back.visible = false; const mk = this.mark.visible; this.mark.visible = false; r.render(this.gate, this.camA); r.render(this.far, this.camA); A.stencil(true); this.mute = false; r.render(A.scene, this.camA); A.stencil(false); this.mark.visible = mk; } this.spent();
    }
    const w = this.w, n = this.env.nightShare; this.finish(mix(mix(0.05, 0.10, n), 0.055, w), mix(mix(1.6, 2.1, n), 2.8, w), 0, this.out, src);
  }
  // the apartment without its ceiling
  drawPlan(k = 1) {
    this.share(false); const r = this.r, A = this.apt; r.info.reset(); this.camera(); A.show(null); this.probe('living'); { const e = this.env, g = e.exIn * mix(0.60, 0.92, e.nightShare) * k; A.shared.uGain.value.set(g * e.wbIn[0], g * e.wbIn[1], g * e.wbIn[2]); A.shared.uRoom.value.copy(A.shared.uGain.value); A.shared.uAmb.value = 0.16 / g; } this.back.visible = false; this.target(); A.stencil(false); this.mirrors.forEach((m) => { m.visible = false; }); r.render(A.scene, this.camA); A.shared.uAmb.value = 0; this.spent(); this.finish(0.04, 2.8, 0, 0);
  }
}
