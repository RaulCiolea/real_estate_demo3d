import * as THREE from 'three';
const VS = 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
export class Post {
  constructor(r, samples) {
    this.r = r; this.cam = new THREE.Camera(); this.sc = new THREE.Scene(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q);
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, stencilBuffer: true, depthBuffer: true }); this.N = 5; this.m = [];
    for (let i = 0; i < this.N; i++) this.m.push(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
    const S = (f, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
    this.down = S(`varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c=texture2D(t,v).rgb*4.; c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb; c/=8.; if(th>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th,th*2.4,l); c=min(c,vec3(10.)); } gl_FragColor=vec4(c,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } });
    this.up = S(`varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); c+=texture2D(t,v+vec2(-px.x*2.,0.)).rgb+texture2D(t,v+vec2(px.x*2.,0.)).rgb+texture2D(t,v+vec2(0.,px.y*2.)).rgb+texture2D(t,v-vec2(0.,px.y*2.)).rgb; c+=2.*(texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb); gl_FragColor=vec4(c/12.*.9,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.up.blending = THREE.AdditiveBlending; this.up.transparent = true;
    this.fin = S(`varying vec2 v; uniform sampler2D t,b; uniform float ex,bl,vg,fade,asp,ct,st,alp; uniform vec3 fc;
      // AgX-style display transform
      vec3 agx(vec3 c){ const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104); c=A*c; c=clamp(log2(max(c,1e-10)),-12.47393,4.026069); c=(c+12.47393)/(4.026069+12.47393); vec3 x2=c*c,x4=x2*x2; return 15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232; }
      vec3 agxInv(vec3 c){ const mat3 B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116); return B*c; }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec4 s=texture2D(t,v); vec3 c=(s.rgb+texture2D(b,v).rgb*bl)*ex; c=agx(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=pow(max(c,0.),vec3(ct)); l=dot(c,vec3(.2126,.7152,.0722)); c=l+st*(c-l); c=agxInv(c); c=clamp(c,0.,1.);
        vec2 q=(v-.5)*vec2(mix(1.,asp,.35),1.); c*=1.-vg*smoothstep(.32,1.05,length(q)*1.25); float a=mix(1.,clamp(max(s.a,max(c.r,max(c.g,c.b))),0.,1.),alp); c=mix(c,fc*a,fade); c+=(h(gl_FragCoord.xy)-.5)/255.*a; gl_FragColor=vec4(c,a); }`,
      { t: { value: null }, b: { value: null }, alp: { value: 0 }, ex: { value: 1 }, bl: { value: 0.05 }, vg: { value: 0.22 }, fade: { value: 0 }, asp: { value: 1.6 }, ct: { value: 1.1 }, st: { value: 1.1 }, fc: { value: new THREE.Color(0, 0, 0) } });
  }
  // the last picture before a cut, laid over the place behind it: k from 1 to 0, z makes it grow as if the camera went on
  keep() { const c = this.r.domElement; if (this.kept?.image.width !== c.width || this.kept.image.height !== c.height) { this.kept?.dispose(); this.kept = new THREE.FramebufferTexture(c.width, c.height); } this.r.copyFramebufferToTexture(this.kept); this.fresh = true; }
  over(k, z) {
    this.veil ||= new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform float k,z; void main(){ gl_FragColor=vec4(texture2D(t,(v-.5)/z+.5).rgb*k,k); }', uniforms: { t: { value: null }, k: { value: 0 }, z: { value: 1 } }, depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const u = this.veil.uniforms; u.t.value = this.kept; u.k.value = k; u.z.value = z; this.pass(this.veil, null, false);
  }
  size(w, h) { this.rt.setSize(w, h); this.fin.uniforms.asp.value = w / h; let a = w, b = h; for (const m of this.m) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m.setSize(a, b); } }
  pass(mat, to, clear = true) { this.q.material = mat; this.r.setRenderTarget(to); const ac = this.r.autoClear; this.r.autoClear = clear; this.r.render(this.sc, this.cam); this.r.autoClear = ac; }
  render(exposure, bloom = 0.05, th = 1.2, out = 0, src = this.rt) {
    this.fin.uniforms.ct.value = 1.1 + 0.16 * out; this.fin.uniforms.st.value = 1.1 + 0.16 * out;
    let s = src; this.m.forEach((m, i) => { this.down.uniforms.t.value = s.texture; this.down.uniforms.px.value.set(1 / s.width, 1 / s.height); this.down.uniforms.th.value = i ? 0 : th; this.pass(this.down, m); s = m; });
    for (let i = this.N - 1; i > 0; i--) { this.up.uniforms.t.value = this.m[i].texture; this.up.uniforms.px.value.set(0.5 / this.m[i].width, 0.5 / this.m[i].height); this.pass(this.up, this.m[i - 1], false); }
    const u = this.fin.uniforms; u.t.value = src.texture; u.b.value = this.m[0].texture; u.ex.value = exposure; u.bl.value = bloom; this.pass(this.fin, null);
  }
}
