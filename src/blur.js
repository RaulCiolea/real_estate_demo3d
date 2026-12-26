// Turns a picture of the surroundings into sharp and rough reflections. Shaders and maths are those of THREE.PMREMGenerator (0.188), but the library does all of it at once and reads
// the picture 256 times for every point, more than 100 million times for a large room: a weak graphics card stands still for several frames. Here it is done in six steps, one per
// frame, with 64 readings, each from a copy that is small enough for the wider gaps between them
import * as THREE from 'three';
import { cubeSide } from './cube.js';
const READS = 64, rough = THREE.PMREMGenerator.lodToRoughness;
export class Blur {
  constructor(r) {
    const G = (this.g = new THREE.PMREMGenerator(r)); this.r = r; this.start(256); G._applyPMREM({ texture: { mipmaps: [] } }); // makes its materials and draws nothing
    const m = G._ggxMaterial, a = '#define GGX_SAMPLES 256u'; if (!m.fragmentShader.includes(a)) throw new Error('PMREMGenerator has changed'); m.fragmentShader = m.fragmentShader.replace(a, `#define GGX_SAMPLES ${READS}u`);
  }
  // the programs it draws with, to be asked for ahead
  get parts() { const G = this.g, M = G._cubeMapGenerator, f = M._compileMaterial; M._compileMaterial = () => {}; M.compileCubemapShader(); M._compileMaterial = f; return [M._cubemapMaterial, G._ggxMaterial, G._integrationMaterial].map((m) => [M._boxMesh, m]); }
  start(size) { const G = this.g; G._setSize(size); this.size = G._cubeSize; G._getSourceTarget(); }
  side(target, lod, mat, i) { const M = this.g._cubeMapGenerator, c = M._cubeCamera, s = target.width >> lod; M._boxMesh.material = mat; c.renderTarget = target; target.viewport.set(0, 0, s, s); cubeSide(c, this.r, M._boxMesh, i, lod); target.viewport.set(0, 0, target.width, target.height); }
  level(target, lod, from = 0, to = 6) {
    const G = this.g, last = target.texture.mipmaps.length - 1, k = rough(lod, last), even = lod > last - 3, m = even ? G._integrationMaterial : G._ggxMaterial, u = m.uniforms; u.envMap.value = G._sourceTarget.texture; u.roughness.value = k;
    if (even) u.sourceLod.value = Math.log2(this.size / 16); else u.lodBias.value = k > 0 ? Math.log2(this.size) + 0.5 * Math.log2(6 / (READS * k ** 4)) + 0.5 : 0; for (let i = from; i < to; i++) this.side(target, lod, m, i);
  }
  // step n of the way from the cube to P.rt; true when it was the last one
  step(cube, P, n) {
    const G = this.g, ac = this.r.autoClear; if (!n) { this.start(cube.width); P.rt ||= G._allocateTarget(); G._cubeMapGenerator.fromTexture(cube.texture, G._sourceTarget); return false; }
    const t = P.rt, last = t.texture.mipmaps.length - 1; if (n < 4) { this.level(t, 0, n * 2 - 2, n * 2); this.level(t, 1, n * 2 - 2, n * 2); } else for (let l = n < 5 ? 2 : last - 2; l <= (n < 5 ? last - 3 : last); l++) this.level(t, l); this.r.autoClear = ac; return n > 4;
  }
}
