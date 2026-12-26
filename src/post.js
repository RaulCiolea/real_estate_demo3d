import * as THREE from 'three';
const VS = 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const USED = 'vec4 at(sampler2D t, vec2 p, vec4 s){ return texture2D(t, min(p * s.xy, s.zw)); }\n';
export class Post {
  constructor(r, samples) {
    this.r = r; this.part = new THREE.Vector4(1, 1, 1, 1); this.cam = new THREE.Camera(); this.sc = new THREE.Scene(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q);
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, stencilBuffer: true, depthBuffer: true, resolveDepthBuffer: false, resolveStencilBuffer: false }); this.N = 5; this.m = [];
    for (let i = 0; i < this.N; i++) this.m.push(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
    // v runs over the part of a target that is in use; s says how much of the whole that is, and where its last pixels lie
    const S = (f, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: USED + 'uniform vec4 s;' + f, uniforms: { s: { value: new THREE.Vector4(1, 1, 1, 1) }, ...u }, depthTest: false, depthWrite: false });
    this.down = S(`varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c=at(t,v,s).rgb*4.; c+=at(t,v+px,s).rgb+at(t,v-px,s).rgb+at(t,v+vec2(px.x,-px.y),s).rgb+at(t,v+vec2(-px.x,px.y),s).rgb; c/=8.; if(th>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th,th*2.4,l); c=min(c,vec3(10.)); } gl_FragColor=vec4(c,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } });
    this.up = S(`varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); c+=at(t,v+vec2(-px.x*2.,0.),s).rgb+at(t,v+vec2(px.x*2.,0.),s).rgb+at(t,v+vec2(0.,px.y*2.),s).rgb+at(t,v-vec2(0.,px.y*2.),s).rgb; c+=2.*(at(t,v+px,s).rgb+at(t,v-px,s).rgb+at(t,v+vec2(px.x,-px.y),s).rgb+at(t,v+vec2(-px.x,px.y),s).rgb); gl_FragColor=vec4(c/12.*.9,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.up.blending = THREE.AdditiveBlending; this.up.transparent = true;
    this.fin = S(`varying vec2 v; uniform sampler2D t,b,pano,alone; uniform vec4 sb; uniform vec2 n; uniform float up,ex,bl,vg,fade,asp,ct,st,alp,pk; uniform float turn; uniform vec3 fc,d0,dx,dy;
      // AgX-style display transform
      vec3 agx(vec3 c){ const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104); c=A*c; c=clamp(log2(max(c,1e-10)),-12.47393,4.026069); c=(c+12.47393)/(4.026069+12.47393); vec3 x2=c*c,x4=x2*x2; return 15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232; }
      vec3 agxInv(vec3 c){ const mat3 B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116); return B*c; }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      vec3 look(vec3 c){ c=pow(max(agx(c*ex),0.),vec3(ct)); float l=dot(c,vec3(.2126,.7152,.0722)); return clamp(agxInv(l+st*(c-l)),0.,1.); }
      // the scene has fewer pixels than the canvas: it is read along a sharp curve (a cubic in five readings), not along a straight line. Lamps are pressed down for that, so that no dark ring forms around them
      vec4 press(vec2 p){ vec4 c=at(t,p,s); return vec4(c.rgb/(1.+max(c.r,max(c.g,c.b))),c.a); }
      vec4 crisp(vec2 p){ const float A=-.6; vec2 x=p*n, c=floor(x-.5)+.5, f=x-c, g=f*f, h=g*f, w0=A*(h-2.*g+f), w1=(A+2.)*h-(A+3.)*g+1., w3=A*(g-h), w=1.-w0-w3, q=(c+(w-w1)/w)/n, a=(c-1.)/n, b=(c+2.)/n;
        vec4 r=press(q)*w.x*w.y+press(vec2(q.x,a.y))*w.x*w0.y+press(vec2(a.x,q.y))*w0.x*w.y+press(vec2(b.x,q.y))*w3.x*w.y+press(vec2(q.x,b.y))*w.x*w3.y; r=max(r/(w.x*w.y+w.x*(w0.y+w3.y)+w.y*(w0.x+w3.x)),0.); return vec4(r.rgb/max(1.-max(r.r,max(r.g,r.b)),1e-3),r.a); }
      void main(){ vec4 q0=up>0.?crisp(v):at(t,v,s); vec3 c=look(q0.rgb+at(b,v,sb).rgb*bl);
        // the panorama lies over the view outside; pk leads from the live rooms to it
        if(pk>0.){ vec3 d=normalize(d0+v.x*dx+v.y*dy); vec4 p=textureLod(pano,vec2(.5-turn+atan(d.x,-d.z)*.15915494,.5+asin(clamp(d.y,-1.,1.))*.31830989),0.); c=mix(c,(pk<1.?look(at(alone,v,s).rgb):c)*(1.-p.a)+p.rgb,pk); }
        vec2 q=(v-.5)*vec2(mix(1.,asp,.35),1.); c*=1.-vg*smoothstep(.32,1.05,length(q)*1.25); float a=mix(1.,clamp(max(q0.a,max(c.r,max(c.g,c.b))),0.,1.),alp); c=mix(c,fc*a,fade); c+=(h(gl_FragCoord.xy)-.5)/255.*a; gl_FragColor=vec4(c,a); }`,
      { t: { value: null }, b: { value: null }, sb: { value: new THREE.Vector4(1, 1, 1, 1) }, n: { value: new THREE.Vector2(1, 1) }, up: { value: 0 }, alp: { value: 0 }, ex: { value: 1 }, bl: { value: 0.05 }, vg: { value: 0.13 }, fade: { value: 0 }, asp: { value: 1.6 }, ct: { value: 1.1 }, st: { value: 1.1 }, fc: { value: new THREE.Color(0, 0, 0) }, pano: { value: null }, alone: { value: null }, pk: { value: 0 }, turn: { value: 0 }, d0: { value: new THREE.Vector3() }, dx: { value: new THREE.Vector3() }, dy: { value: new THREE.Vector3() } });
    // the small ones behind hole(), save(), gather() and over(), made here so that the driver can prepare them all beforehand
    const M = (fragmentShader, uniforms, more) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...more }), over = { transparent: true, blending: THREE.CustomBlending };
    this.wipe = M('void main(){ gl_FragColor=vec4(0.); }', {}, { ...over, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor });
    this.copy = M(USED + 'varying vec2 v; uniform sampler2D t; uniform vec4 s; void main(){ gl_FragColor=at(t,v,s); }', { t: { value: null }, s: { value: this.part } });
    this.mean = M(`${USED}varying vec2 v; uniform sampler2D t,o; uniform float k; uniform vec4 s; vec3 f(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); } vec3 g(vec3 c){ return c/max(1.-max(c.r,max(c.g,c.b)),1e-3); }
      void main(){ vec4 a=at(t,v,s), b=at(o,v,s); float w=k<1.?mix(1.,k,clamp(a.a,0.,1.)):1.; gl_FragColor=vec4(w<1.?g(mix(f(max(b.rgb,0.)),f(max(a.rgb,0.)),w)):a.rgb,a.a); }`, { t: { value: null }, o: { value: null }, k: { value: 1 }, s: { value: this.part } });
    this.veil = M('varying vec2 v; uniform sampler2D t; uniform float k,z; void main(){ gl_FragColor=vec4(texture2D(t,(v-.5)/z+.5).rgb*k,k); }', { t: { value: null }, k: { value: 0 }, z: { value: 1 } }, { ...over, premultipliedAlpha: true, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  }
  // Alpha marks what belongs to the apartment. The city behind its windows is drawn first and is taken out of the mark here
  hole() { this.pass(this.wipe, this.rt, false); }
  // keeps what has been drawn so far: the view outside, before the rooms cover it
  save() { const w = this.rt.width, h = this.rt.height; if (this.out?.width !== w || this.out.height !== h) { this.out?.dispose(); this.out = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); } this.fitTo(this.out, this.uw, this.uh); this.copy.uniforms.t.value = this.rt.texture; this.pass(this.copy, this.out); this.fin.uniforms.alone.value = this.out.texture; }
  // While the camera rests, pictures shifted by a fraction of a pixel are averaged, so that frames, fabric and joints get as clean as in an offline rendering.
  // Behind the windows the city stays live. n: how many pictures are in the average already; k: share of the new one
  gather(k) {
    const w = this.rt.width, h = this.rt.height; if (this.hist?.[0].width !== w || this.hist[0].height !== h) { this.hist?.forEach((q) => q.dispose()); this.hist = [0, 1].map(() => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false })); k = 1; }
    for (const q of this.hist) this.fitTo(q, this.uw, this.uh);
    const [a, b] = this.hist, u = this.mean.uniforms; u.t.value = this.rt.texture; u.o.value = b.texture; u.k.value = k; this.pass(this.mean, a); this.hist.reverse(); return a;
  }
  // the last picture before a cut, laid over the place behind it: k from 1 to 0, z makes it grow as if the camera went on
  keep() { const c = this.r.domElement; if (this.kept?.image.width !== c.width || this.kept.image.height !== c.height) { this.kept?.dispose(); this.kept = new THREE.FramebufferTexture(c.width, c.height); } this.r.copyFramebufferToTexture(this.kept); this.fresh = true; }
  over(k, z) {
    const u = this.veil.uniforms; u.t.value = this.kept; u.k.value = k; u.z.value = z; this.pass(this.veil, null, false);
  }
  size(w, h) { this.rt.setSize(w, h); this.fin.uniforms.asp.value = w / h; let a = w, b = h; for (const m of this.m) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m.setSize(a, b); } this.use(w, h); }
  // from now on only w x h pixels of the targets are drawn, resolved and read; nothing is allocated for that
  use(w, h) { this.uw = w; this.uh = h; this.fitTo(this.rt, w, h); this.fit4(this.part, this.rt, w, h); let a = w, b = h; this.um = this.m.map((m) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.fitTo(m, a, b); return this.fit4(new THREE.Vector4(), m, a, b); }); }
  fitTo(t, w, h) { t.viewport.set(0, 0, w, h); t.scissor.set(0, 0, w, h); t.scissorTest = true; }
  fit4(v, t, w, h) { return v.set(w / t.width, h / t.height, (w - 0.5) / t.width, (h - 0.5) / t.height); }
  pass(mat, to, clear = true) { this.q.material = mat; this.r.setRenderTarget(to); const ac = this.r.autoClear; this.r.autoClear = clear; this.r.render(this.sc, this.cam); this.r.autoClear = ac; }
  render(exposure, bloom = 0.05, th = 1.2, ct = 0, st = 0, src = this.rt) {
    this.fin.uniforms.ct.value = 1.1 + ct; this.fin.uniforms.st.value = 1.1 + st;
    const D = this.down.uniforms, U = this.up.uniforms; for (let i = 0; i < this.N; i++) { const s = i ? this.m[i - 1] : src; D.t.value = s.texture; D.s.value = i ? this.um[i - 1] : this.part; D.px.value.set(1 / s.viewport.z, 1 / s.viewport.w); D.th.value = i ? 0 : th; this.pass(this.down, this.m[i]); }
    for (let i = this.N - 1; i > 0; i--) { const m = this.m[i]; U.t.value = m.texture; U.s.value = this.um[i]; U.px.value.set(0.5 / m.viewport.z, 0.5 / m.viewport.w); this.pass(this.up, this.m[i - 1], false); }
    const u = this.fin.uniforms; u.t.value = src.texture; u.s.value = this.part; u.b.value = this.m[0].texture; u.sb.value = this.um[0]; u.n.value.set(this.uw, this.uh); u.up.value = this.uw < this.r.domElement.width ? 1 : 0; u.ex.value = exposure; u.bl.value = bloom; this.pass(this.fin, null);
  }
}
