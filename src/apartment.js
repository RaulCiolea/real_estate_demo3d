import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import MATS from './mats.json';
import LAYOUT from './layout.json';
import { url } from './assets.js';

const TILE = MATS;
const SPEC = { // tweaks on top of the Blender materials: r = roughness, s = reflection strength
  oak: { r: 0.40, s: 0.85 }, paint: { s: 0.10 }, ceil: { s: 0.05 }, calacatta: { r: 0.13, s: 0.9 }, terrazzo: { r: 0.34, s: 0.7 },
  walnut: { r: 0.42, s: 0.75 }, walnutk: { r: 0.42, s: 0.75 }, drape: { s: 0.1 }, linen: { s: 0.1 }, sofa: { s: 0.12 }, rug1: { s: 0.03 }, rug2: { s: 0.03 }, darkstone: { s: 0.8 }, balcony: { s: 0.5 }, leather: { s: 0.9 },
};
// cut surfaces of the units that reach the ceiling, for the view without it: x0, z0, x1, z1, height
const TOPS = [[-4.88, 3.04, -4.28, 3.64, 2.432], [-6.70, 1.68, -6.345, 3.64, 2.431], [-6.345, 3.285, -4.88, 3.64, 2.431], [-2.93, -3.65, -2.20, -2.955, 2.557], [2.10, -1.36, 2.70, 0.56, 2.699], [1.47, 1.66, 2.07, 3.12, 2.701]];
const GLOW = { led: 9, spot: 7, halo: 6, bulb: 9, display: 1.1 }; // brightness of the light sources themselves
const FAB = /sofa|pillow|throw|drape|olive$|linen|bedfab|green|charfab|towel|rug/;
export const ROOM_BOX = {
  living: [-4.28, 0, -1.42, -0.72, 2.7, 3.95], kitchen: [-6.70, 0, 1.68, -4.28, 2.43, 3.64], hall: [-2.93, 0, -2.97, 2.31, 2.56, -1.42],
  bedroom1: [2.51, 0, -2.99, 5.82, 2.7, 2.5], bedroom2: [-0.47, 0, -1.2, 2.07, 2.7, 3.95], bathroom1: [0, 0, -5.67, 2.24, 2.5, -3.17],
  bathroom2: [-2.21, 0, -5.67, -0.44, 2.5, -3.17], balcony1: [-9, -40, 4.17, 9, 2.7, 60], balcony2: [-9, -40, 2.9, 12, 2.7, 60],
};
const PROBE = {
  living: [-2.5, 1.35, 1.0], kitchen: [-5.35, 1.35, 2.45], hall: [-0.6, 1.4, -2.1], bedroom1: [3.6, 1.4, -0.2], bedroom2: [0.5, 1.35, 1.0],
  bathroom1: [1.2, 1.4, -4.3], bathroom2: [-1.35, 1.4, -4.1], balcony1: [-1.8, 1.4, 5.1], balcony2: [3.9, 1.4, 3.6],
};
// where the daylight comes from in each room; decides how the relief of wood, fabric and stone reads
const DAYLIGHT = { living: [0, 0.45, 0.9], kitchen: [0.75, 0.55, 0.35], hall: [-0.5, 0.8, 0.35], bedroom1: [0, 0.45, 0.9], bedroom2: [0, 0.45, 0.9], bathroom1: [0.1, 1, 0.3], bathroom2: [0.1, 1, 0.3], balcony1: [-0.4, 0.6, 0.7], balcony2: [-0.4, 0.6, 0.7] };
// parts that move. Sliding doors: how far they travel. Bathroom doors open into the hall, as in the reference images.
// The bedroom door rests wide open against the wardrobe (0) and stands half closed (1) while nobody is near.
const HALF = new Set(['art_c', 'floor_c', 'floor_n', 'floor_r', 'balcony_c', 'terrazzo_c']); // phones take the half-size copy (tools/textures/phone.py)
const MOVING = {
  sash_living: { at: [-2.8, 3.95], slide: 1.17, r: 1.9 }, sash_bedroom1: { at: [3.5, 2.6], slide: 1.02, r: 1.8 },
  door_bathroom1: { at: [0.94, -3.07], hinge: [0.5345, -2.952], turn: -1.5 }, door_bathroom2: { at: [-1.5, -3.07], hinge: [-1.9055, -2.952], turn: -1.5 },
  door_bedroom1: { at: [2.5, -1.9], hinge: [2.533, -1.528], turn: 0.77 },
};
const SWING = 0.98; // radius that a bathroom door sweeps, with room for a person

const boxProj = /* glsl */`
uniform vec3 uBoxMin; uniform vec3 uBoxMax; uniform vec3 uProbe; uniform float uParallax; varying vec3 vWp;
vec3 boxDir(vec3 d){ if(uParallax<.5) return d; vec3 a=(uBoxMax-vWp)/d, b=(uBoxMin-vWp)/d; vec3 f=max(a,b); float t=max(0.,min(min(f.x,f.y),f.z)); return normalize(vWp+d*t-uProbe); }
`;
export class Apartment {
  constructor(renderer, tier) {
    this.r = renderer; this.tier = tier; this.scene = new THREE.Scene(); this.group = new THREE.Group(); this.scene.add(this.group);
    this.room = 'living'; this.meshes = []; this.ceiling = []; this.caps = []; this.glass = []; this.dirty = new Set(Object.keys(PROBE));
    this.shared = { uKey: { value: 0.2 }, uGain: { value: new THREE.Vector3(1, 1, 1) }, uRoom: { value: new THREE.Vector3(1, 1, 1) }, uAmb: { value: 0 }, uCut: { value: 1e3 } }; this.move = {}; this.kd = {}; for (const id in PROBE) this.kd[id] = { value: new THREE.Vector3(0.25, 0.62, 0.62) };
    this.pmrem = new THREE.PMREMGenerator(renderer); this.probes = {}; this.lookup = {};
    this.emis = [];
  }
  async load(onP) {
    const tl = new THREE.TextureLoader(); const an = Math.min(8, this.r.capabilities.getMaxAnisotropy()); const cache = {};
    const tex = (n, srgb) => cache[n] ||= tl.loadAsync(url(`tex/${n}${!this.tier.hi && HALF.has(n) ? '_m' : ''}.webp`)).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; if (srgb) t.colorSpace = THREE.SRGBColorSpace; onP?.(); return t; });
    const lm = (n) => new THREE.TextureLoader().loadAsync(url(`light/${n}_${this.tier.hi ? 'h' : 'm'}.webp`)).then((t) => { t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter; onP?.(); return t; });
    const names = Object.keys(MATS); const need = [];
    const T = {}; for (const n of names) { const m = MATS[n]; for (const k of ['tex', 'nor', 'rtex']) if (m[k]) need.push(tex(m[k].split('.')[0], k === 'tex').then((t) => { (T[n] ||= {})[k] = t; })); }
    const glP = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url('apartment.glb')).then((g) => { onP?.(); return g; });
    const metaP = fetch(url('light/meta.json')).then((r) => r.json());
    const [gl, meta, sky, day, set, lamp] = await Promise.all([glP, metaP, lm('sky'), lm('day'), lm('set'), lm('lamp'), ...need]);
    this.initComposite(meta, { sky, day, set, lamp });
    for (const id in PROBE) this.probes[id] = { tex: null, rt: null, pos: new THREE.Vector3(...PROBE[id]) };
    this.T = T; const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    for (const m of [...gl.scene.children]) {
      const [grp, room, mat] = (m.userData.name || m.name).split('|').length === 3 ? (m.userData.name || m.name).split('|') : this.nameOf(m, gl);
      m.userData = { grp, room, mat }; m.material = this.material(mat, room, grp); m.matrixAutoUpdate = false; m.updateMatrix();
      if (grp === 'ceiling') this.ceiling.push(m); if (grp === 'caps') { this.caps.push(m); m.visible = false; }
      if (/^(glass|smoke|railglass)$/.test(mat)) { m.renderOrder = 5; this.glass.push(m); } if (mat === 'sheer') m.renderOrder = 4;
      this.meshes.push(m); this.group.add(m);
    }
    for (const m of [...this.caps]) this.skirt(m); this.core();
    for (const [x0, z0, x1, z1, y] of TOPS) { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), this.capTop ||= new THREE.MeshBasicMaterial({ color: 0x463729 })); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.visible = false; this.caps.push(m); this.group.add(m); }
    for (const id in MOVING) { const g = new THREE.Group(), h = MOVING[id].hinge; this.group.add(g); this.move[id] = { g, k: 0, a: 0, b: 0, t: 1, ...MOVING[id] }; if (h) g.position.set(h[0], 0, h[1]); for (const m of this.meshes) if (m.userData.grp === id) { g.add(m); if (h) { m.position.x -= h[0]; m.position.z -= h[1]; m.updateMatrix(); } } }
    this.group.updateMatrixWorld(true); this.ready = true;
  }
  // Doors open by themselves for someone who walks up to them. On the way to a room `want` says which bathroom door is needed;
  // the other one stays shut, or shuts behind whoever comes out. Returns true while something moves
  doors(dt, x, z, yaw, film, want) {
    let busy = false;
    for (const id in this.move) {
      const m = this.move[id], [a, b] = m.at, d = Math.hypot(x - a, z - b), within = z < -3 && (a > 0 ? x > -0.2 : x < -0.2); let on;
      if (m.slide) on = d < m.r ? 1 : 0; else if (id === 'door_bedroom1') on = x > 0.2 ? 0 : 1;
      else { const facing = ((a - x) * -Math.sin(yaw) + (b - z) * -Math.cos(yaw)) / (d + 1e-3); m.f = facing > 0.95 && d < 2.1 ? (m.f || 0) + dt : 0; on = !film && (within || (z < -1.1 && (m.b ? d < 2.7 : m.f > 0.6 || (d < 1.22 && facing > 0.85)))) ? 1 : 0; } // a glance in passing does not open it
      if (want && id in want) on = want[id] || within || (m.b && x > m.hinge[0] - 0.15 && Math.hypot(x - m.hinge[0], z - m.hinge[1]) < SWING + 0.12) ? 1 : 0; if (on !== m.b) { m.a = m.k; m.b = on; m.t = 0; } if (m.t >= 1) continue;
      busy = true; m.t = Math.min(1, m.t + (dt * (m.slide ? 0.9 : 1.15)) / Math.max(0.35, Math.abs(m.b - m.a))); m.k = m.a + (m.b - m.a) * m.t * m.t * (3 - 2 * m.t); this.swing(m);
    }
    return busy;
  }
  swing(m) { if (m.slide) m.g.position.x = m.k * m.slide; else m.g.rotation.y = m.k * m.turn; m.g.updateMatrixWorld(true); }
  // puts doors straight into place, for a fixed camera
  place(want) { for (const id in want) { const m = this.move[id]; m.a = m.b = m.k = want[id]; m.t = 1; this.swing(m); } }
  // a door that is opening asks whoever stands in its way to step back; returns the free spot
  giveWay(x, z) { for (const id of ['door_bathroom1', 'door_bathroom2']) { const m = this.move[id]; if (!m || !m.b || m.k > 0.96 || z < -2.95) continue; const dx = x - m.hinge[0], dz = z - m.hinge[1], r = Math.hypot(dx, dz); if (r < SWING && dx > -0.05) return [m.hinge[0] + (dx / r) * SWING, m.hinge[1] + (dz / r) * SWING]; } return null; }
  // while the apartment is seen from outside it may only be drawn inside the opening of its terrace
  tintCore(k) { this.inner?.material.color.setHex(0xb3a798).multiplyScalar(Math.min(1, k)); } // as bright as the walls look from where the visitor stands
  showCore() { if (this.inner) this.inner.visible = !this.cut && !this.masked && !this.inWall; } // inWall: the lens of one reference image stands inside a wall
  stencil(on) { if (this.masked === on) return; this.masked = on; this.showCore(); for (const m of this.meshes) { const q = m.material; q.stencilWrite = on; q.stencilRef = 1; q.stencilFunc = on ? THREE.EqualStencilFunc : THREE.AlwaysStencilFunc; } }
  nameOf(m, gl) { const i = gl.parser.associations.get(m)?.nodes; return gl.parser.json.nodes[i].name.split('|'); }
  material(name, room, grp) {
    const d = MATS[name], T = this.T[name] || {}, s = SPEC[name] || {}, col = new THREE.Color().setRGB(d.rgb[0] / 255, d.rgb[1] / 255, d.rgb[2] / 255, THREE.SRGBColorSpace);
    const box = ROOM_BOX[room] || ROOM_BOX.balcony1, pr = this.probes[room] ? room : 'balcony1';
    if (d.emit) { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: new THREE.Color().setRGB(...d.emit[0].map((v) => v / 255), THREE.SRGBColorSpace) }); m.userData.base = m.color.clone(); m.userData.k = GLOW[name]; m.onBeforeCompile = (sh) => { sh.uniforms.uGain = this.shared.uRoom; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uGain;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb *= uGain;');
      if (name === 'led') { // a strip seen almost from the side is thinner than a pixel and would break up into dots: it fades out there
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFlat;').replace('#include <project_vertex>', '#include <project_vertex>\nvec3 lw=(modelMatrix*vec4(transformed,1.)).xyz; vFlat=smoothstep(.02,.11,(lw.y-cameraPosition.y)/distance(lw,cameraPosition));');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFlat;').replace('gl_FragColor.rgb *= uGain;', 'gl_FragColor.rgb *= uGain*mix(.06,1.,vFlat);');
      } }; m.customProgramCacheKey = () => 'aptglow' + (name === 'led'); this.emis.push(m); return m; }
    if (name === 'cap') return new THREE.MeshBasicMaterial({ color: 0x5f574d, side: THREE.DoubleSide });
    if (/^(glass|smoke|railglass)$/.test(name)) return this.glassMat(name, room);
    const m = new THREE.MeshStandardMaterial({ color: col, map: T.tex || null, normalMap: T.nor || null, roughnessMap: T.rtex || null, roughness: d.rtex ? 1 : (s.r ?? d.rough), metalness: d.metal, side: /drape|sheer|leaf/.test(name) ? THREE.DoubleSide : THREE.FrontSide });
    if (room === 'ext' && name === 'stucco') m.color.multiplyScalar(0.5);
    if (T.nor) m.normalScale.setScalar(d.ns);
    if (d.rtex) m.roughness = 0.95;
    m.envMapIntensity = s.s ?? (d.rough > 0.9 ? 0.1 : 1);
    if (name === 'sheer') { m.transparent = true; m.opacity = 0.6; m.depthWrite = false; m.map = null; m.color.set(0xffffff); m.lightMapIntensity = 1; }
    if (name !== 'mirror') { m.lightMap = this.composite.texture; m.lightMapIntensity = Math.PI * (name === 'sheer' ? 1.9 : name === 'drape' ? 1.25 : 1); }
    m.envMap = this.dummyEnv();
    const U = { uBoxMin: { value: new THREE.Vector3(box[0], box[1], box[2]) }, uBoxMax: { value: new THREE.Vector3(box[3], box[4], box[5]) }, uProbe: { value: this.probes[pr].pos }, uParallax: { value: 1 }, uKey: this.shared.uKey, uGain: room === 'ext' || pr.startsWith('balcony') ? this.shared.uGain : this.shared.uRoom, uAmb: this.shared.uAmb, uKd: this.kd[pr] };
    m.userData.room = pr; const fab = FAB.test(name), nor = !!T.nor, ext = room === 'ext'; if (ext) U.uCut = this.shared.uCut;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      // thin edges: interpolate inside the triangle, otherwise MSAA samples read a neighbouring light-map island
      const cen = (c) => c.replace('#include <uv_pars_vertex>', THREE.ShaderChunk.uv_pars_vertex).replace('#include <uv_pars_fragment>', THREE.ShaderChunk.uv_pars_fragment).replace('varying vec2 vLightMapUv;', 'centroid varying vec2 vLightMapUv;');
      sh.vertexShader = cen(sh.vertexShader); sh.fragmentShader = cen(sh.fragmentShader);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uKey, uAmb; uniform vec3 uKd, uGain;\n' + boxProj).replace('#include <lightmap_pars_fragment>', `#include <lightmap_pars_fragment>\n#ifdef USE_LIGHTMAP\nvec4 lmTex(){ ${this.tier.hi ? 'vec2 z=vec2(textureSize(lightMap,0)); vec2 a=dFdx(vLightMapUv)*z,b=dFdy(vLightMapUv)*z; float l=.5*log2(max(max(dot(a,a),dot(b,b)),1e-6)); return textureLod(lightMap,vLightMapUv,clamp(l-1.,0.,1.));' : 'return textureLod(lightMap,vLightMapUv,0.);'} }\n#endif`)
        .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment
          .replace('return PI * envMapColor.rgb * envMapIntensity;', 'return vec3(0.0);')
          .replace('vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );', 'vec4 envMapColor = textureLod( envMap, boxDir( reflectVec ), roughnessToMip( roughness ) );'))
        .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps
          .replace('texture2D( lightMap, vLightMapUv )', 'lmTex()').replace('irradiance += lightMapIrradiance;', nor ? `
            vec3 Lk = normalize((viewMatrix*vec4(uKd,0.)).xyz); float rel = dot(normal - nonPerturbedNormal, Lk);
            irradiance += uAmb + lightMapIrradiance * clamp(1. + rel*${fab ? '1.25' : '.9'}, .35, 1.6);` : 'irradiance += uAmb + lightMapIrradiance;')
          .replace('radiance += iblRadiance;', name === 'mirror' ? 'radiance += iblRadiance;' : `float lmL = dot(lightMapTexel.rgb, vec3(.3,.6,.1)); ${/oak|terrazzo|calacatta|marble|screen|hob|ceramic|balcony|chrome|steel|inox|ovglass|leather/.test(name) ? '' : 'iblRadiance = min(iblRadiance, vec3(uKey*4.)) * smoothstep(.02,.22,dot(normal,normalize(vViewPosition)));'} radiance += iblRadiance * clamp(lmL/(uKey*.8), .12, 1.15);`));
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb *= uGain;');
      if (ext) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCut;').replace('#include <clipping_planes_fragment>', 'if (vWp.y > uCut || (uCut < 9. && vWp.y > 2.4 && ((vWp.x < 2.62 && vWp.z > 5.75) || (vWp.x > 2.5 && vWp.x < 5.45 && vWp.z > 4.3)))) discard;');
      // the bedroom rug is worn: lighter and darker patches, larger than the woven tile
      if (name === 'rug2') sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nfloat rh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float rn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x),f.y); }').replace('#include <map_fragment>', '#include <map_fragment>\nvec2 rq=vWp.xz*vec2(3.1,2.3); diffuseColor.rgb*=mix(.50,2.15,smoothstep(.26,.74,rn(rq)*.5+rn(rq*2.3+7.)*.3+rn(rq*vec2(6.,3.)+3.)*.2));');
      if (fab) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'float fz = pow(1.-saturate(dot(normal, normalize(vViewPosition))), 3.); outgoingLight += diffuseColor.rgb*irradianceFuzz*fz*.55;\n#include <opaque_fragment>').replace('#include <lights_fragment_begin>', 'vec3 irradianceFuzz = lmTex().rgb;\n#include <lights_fragment_begin>');
    };
    m.customProgramCacheKey = () => `apt${+ext}${+(name === 'rug2')}${+nor}${+fab}${+(name === 'mirror')}${+/oak|terrazzo|calacatta|marble|screen|hob|ceramic|balcony|chrome|steel|inox|ovglass|leather/.test(name)}`;
    return m;
  }
  dummyEnv() { if (!this._d) { const s = new THREE.Scene(); s.background = new THREE.Color(0.2, 0.2, 0.2); this._d = this.pmrem.fromScene(s).texture; } return this._d; }
  glassMat(name, room) {
    const smoke = name === 'smoke', rail = name === 'railglass';
    const box = ROOM_BOX[room] || ROOM_BOX.living;
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { env: { value: null }, uBoxMin: { value: new THREE.Vector3(box[0], box[1], box[2]) }, uBoxMax: { value: new THREE.Vector3(box[3], box[4], box[5]) }, uProbe: { value: (this.probes[room] || this.probes.living).pos }, uParallax: { value: smoke ? 1 : 1 }, tint: { value: smoke ? new THREE.Vector4(0.006, 0.0058, 0.0055, 0.74) : rail ? new THREE.Vector4(0.004, 0.008, 0.0075, 0.065) : new THREE.Vector4(0, 0.002, 0.002, 0.045) }, k: { value: smoke ? 0.42 : 0.75 }, uGain: this.shared.uGain },
      vertexShader: 'varying vec3 vWp; varying vec3 vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWp=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform samplerCube env; uniform vec4 tint; uniform float k; uniform vec3 uGain; varying vec3 vN;${boxProj}
        void main(){ vec3 V=normalize(vWp-cameraPosition); vec3 N=normalize(vN); if(dot(N,V)>0.) N=-N; float c=clamp(-dot(N,V),0.,1.); float F=.04+.96*pow(1.-c,5.); F=min(F*2.,1.)*k; vec3 R=boxDir(reflect(V,N)); vec3 e=min(textureLod(env,R,1.2).rgb,vec3(6.)), am=min(textureLod(env,vec3(0.,1.,0.),5.).rgb+textureLod(env,-N,5.).rgb,vec3(3.)); gl_FragColor=vec4((tint.rgb*am+e*F)*uGain, clamp(tint.a+F*.8,0.,1.)); }`,
    });
    m.userData.room = this.probes[room] ? room : 'living'; m.userData.glass = true; return m;
  }
  initComposite(meta, maps) {
    const W = this.tier.hi ? meta.size : 2048; this.W = W;
    /* never read more than two texels wide: beyond that, light from the neighbouring surface in the map would show along the joints */
    this.composite = new THREE.WebGLRenderTarget(W, W, { type: THREE.HalfFloatType, generateMipmaps: this.tier.hi, minFilter: this.tier.hi ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, anisotropy: 4 });
    this.composite.texture.channel = 1;
    this.cq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
      uniforms: { R: { value: 2 }, a: { value: maps.sky }, b: { value: maps.day }, c: { value: maps.set }, d: { value: maps.lamp }, mx: { value: new THREE.Vector4(meta.max.sky, meta.max.day, meta.max.set, meta.max.lamp) }, C: { value: meta.c }, wa: { value: new THREE.Color() }, wb: { value: new THREE.Color() }, wc: { value: new THREE.Color() }, wd: { value: new THREE.Color() } },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `precision highp float; uniform int R; uniform sampler2D a,b,c,d; uniform vec4 mx; uniform float C; uniform vec3 wa,wb,wc,wd;
        vec3 dec(sampler2D t, ivec2 p, float m){ vec3 q=texelFetch(t,p,0).rgb; vec3 s=q; float w=1.; // smooth out 8-bit steps, keep edges
          for(int j=-R;j<=R;j++)for(int i=-R;i<=R;i++){ if(i==0&&j==0)continue; ivec2 e=clamp(p+ivec2(i,j),ivec2(0),textureSize(t,0)-1); vec3 v=texelFetch(t,e,0).rgb; vec3 df=abs(v-q); float k=step(max(df.r,max(df.g,df.b)),2.2/255.); s+=v*k; w+=k; }
          q=s/w; return (exp2(q*log2(1.+m*C))-1.)/C; }
        void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec3 o=dec(a,p,mx.x)*wa+dec(d,p,mx.w)*wd; if(wb.r>0.)o+=dec(b,p,mx.y)*wb; if(wc.r>0.)o+=dec(c,p,mx.z)*wc; gl_FragColor=vec4(o,1.); }`,
    }));
    this.cs = new THREE.Scene(); this.cs.add(this.cq); this.cc = new THREE.Camera();
  }
  setEnv(e) {
    this.env = e; const u = this.cq.material.uniforms;
    u.wa.value.copy(e.skyColor).multiplyScalar(e.skyI); u.wb.value.copy(e.sunColor).multiplyScalar(e.sunI * e.day); u.wc.value.copy(e.sunColor).multiplyScalar(e.sunI * e.set); u.wd.value.setRGB(0.90, 0.965, 1.07).multiplyScalar(e.lamp * 0.62);
    const rt = this.r.getRenderTarget(); this.r.setRenderTarget(this.composite); this.r.render(this.cs, this.cc); this.r.setRenderTarget(rt);
    for (const m of this.emis) m.color.copy(m.userData.base).multiplyScalar(m.userData.k * (0.25 + 0.75 * Math.min(1, e.lamp / 1.2))); { const k = Math.min(1, (e.skyI + (e.day + e.set) * 0.5) / (1.1 * e.lamp + 0.01)); for (const id in DAYLIGHT) { const d = DAYLIGHT[id]; this.kd[id].value.set(d[0] * k + 0.12 * (1 - k), d[1] * k + (1 - k), d[2] * k + 0.18 * (1 - k)).normalize(); } }
    this.shared.uKey.value = 0.05 + 0.11 * e.lamp + 0.05 * e.skyI; for (const id in PROBE) this.dirty.add(id);
  }
  // reflections: one cube map per room, refreshed only when the light changes
  updateProbe(id, hideDuring = []) {
    const P = this.probes[id]; if (!P) return; this.dirty.delete(id); const size = this.tier.hi ? 256 : 128;
    this.crt ||= new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.cube ||= new THREE.CubeCamera(0.05, 400, this.crt); this.cube.position.copy(P.pos);
    const vis = hideDuring.map((o) => [o, o.visible]), g = this.shared.uGain.value.clone(), gr = this.shared.uRoom.value.clone(), ac = this.r.autoClear, cut = this.cut; hideDuring.forEach((o) => { o.visible = false; }); this.shared.uGain.value.set(1, 1, 1); this.shared.uRoom.value.set(1, 1, 1); this.r.autoClear = true; if (cut) this.setDollhouse(false); this.stencil(false);
    this.cube.update(this.r, this.scene); if (cut) this.setDollhouse(true); vis.forEach(([o, v]) => { o.visible = v; }); this.shared.uGain.value.copy(g); this.shared.uRoom.value.copy(gr); this.r.autoClear = ac;
    P.rt = this.pmrem.fromCubemap(this.crt.texture, P.rt); P.tex = P.rt.texture;
    for (const m of this.meshes) { const q = m.material; if (q.userData.room !== id) continue; if (q.userData.glass) q.uniforms.env.value = P.tex; else if (q.envMap !== undefined && q.isMeshStandardMaterial) q.envMap = P.tex; }
  }
  // rooms with a lower ceiling: a band from their walls up to the height of the cut, just behind the wall surfaces
  skirt(cap) {
    const g = cap.geometry, P = g.attributes.position, I = g.index, n = new Map(), v = new THREE.Vector3(), at = (i) => { v.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(cap.matrix); return [Math.round(v.x * 250) / 250, v.y, Math.round(v.z * 250) / 250]; }, key = (a) => a[0] + ' ' + a[2], N = I ? I.count : P.count;
    for (let i = 0; i < N; i += 3) { const t = [at(i), at(i + 1), at(i + 2)]; for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3], q = [key(a), key(b)].sort().join('|'); if (n.has(q)) n.set(q, null); else n.set(q, [a, b, c]); } }
    const V = []; for (const e of n.values()) { if (!e) continue; const [a, b, c] = e, dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); if (l < 1e-3) continue; let ox = -dz / l, oz = dx / l; if ((c[0] - a[0]) * ox + (c[2] - a[2]) * oz < 0) { ox = -ox; oz = -oz; } const p = [a[0] + ox * 0.003, a[2] + oz * 0.003], q = [b[0] + ox * 0.003, b[2] + oz * 0.003], y1 = a[1] - 0.001, y0 = 2.40; V.push(p[0], y0, p[1], q[0], y0, q[1], q[0], y1, q[1], p[0], y0, p[1], q[0], y1, q[1], p[0], y1, p[1]); }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); const m = new THREE.Mesh(h, new THREE.MeshBasicMaterial({ color: 0x857b6e, side: THREE.DoubleSide })); m.visible = false; this.caps.push(m); this.group.add(m);
  }
  // a plain core inside the walls, a few millimetres behind their surfaces: it closes the hairline joints between two sheets, where the sky would show as bright dots.
  // Only the outline of all blocks together is drawn, without the ends of walls at doors and windows; in the corners of the rooms its pieces overlap.
  core() {
    const W = LAYOUT.walls, uniq = (i, j) => [...new Set(W.flatMap((w) => [w[i], w[j]]))].sort((a, b) => a - b), X = uniq(0, 2), Z = uniq(1, 3), e = 0.008, V = [];
    const full = X.slice(1).map((_, i) => Z.slice(1).map((_, k) => { const x = (X[i] + X[i + 1]) / 2, z = (Z[k] + Z[k + 1]) / 2; return W.some((w) => x > w[0] && x < w[2] && z > w[1] && z < w[3]); }));
    const runs = (A, B, at, put) => { for (let k = 0; k < B.length - 1; k++) for (const d of [-1, 1]) for (let i = 0; i < A.length - 1; i++) { if (!at(i, k) || at(i, k + d)) continue; const i0 = i; while (at(i + 1, k) && !at(i + 1, k + d)) i++; const l = at(i0 - 1, k), r = at(i + 1, k), len = A[i + 1] - A[i0], a = A[i0] - (l ? 3 * e : -e), b = A[i + 1] + (r ? 3 * e : -e); if (len < (l || r ? 0.12 : 0.5)) continue; put(a, b, d < 0 ? B[k] + e : B[k + 1] - e); } };
    runs(X, Z, (i, k) => !!full[i]?.[k], (a, b, z) => V.push(a, 0, z, b, 0, z, b, 2.68, z, a, 0, z, b, 2.68, z, a, 2.68, z)); runs(Z, X, (k, i) => !!full[i]?.[k], (a, b, x) => V.push(x, 0, a, x, 0, b, x, 2.68, b, x, 0, a, x, 2.68, b, x, 2.68, a));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); this.inner = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xb3a798, side: THREE.DoubleSide })); this.group.add(this.inner);
  }
  setDollhouse(on) { this.cut = on; this.showCore(); this.shared.uCut.value = on ? 2.697 : 1e3; this.ceiling.forEach((m) => { m.visible = !on; }); this.caps.forEach((m) => { m.visible = on; }); for (const m of this.meshes) if (m.material.userData?.k === GLOW.spot) m.visible = !on; }
}
