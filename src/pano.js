// Panoramas computed with Cycles (tools/cycles), one per room and hour, seen from the spot where a visitor arrives. While somebody stands there the
// rooms are taken from the panorama; with the first step the live scene takes over again. The view behind the windows is always the live city.
// assets/pano/manifest.json lists what exists. Without panoramas nothing changes.
import * as THREE from 'three';
import { url } from './assets.js';
const NEAR = 0.04, STRIP = 256; // how close to the spot, in metres; lines sent to the graphics card per frame
export class Pano {
  constructor(r, hi) { this.r = r; this.hi = hi; this.k = 0; this.views = {}; this.any = false; this.kept = new Map(); this.name = null; this.rest = 0; this.last = new THREE.Vector3(); fetch(url('pano/manifest.json')).then((q) => q.json()).then((m) => { this.views = m.views || {}; this.any = Object.keys(this.views).length > 0; }).catch(() => { /* the live scene is enough */ }); }
  // the panorama that belongs to the place where the camera rests, if there is one for this hour and the doors stand as they do in it
  at(room, a, n, doors) { const v = this.views[room], h = v?.hours.find((h) => Math.abs(h / 100 - n) < 0.004); return h !== undefined && Math.hypot(a.x - v.p[0], a.y - v.p[1], a.z - v.p[2]) < NEAR && Object.keys(v.doors || {}).every((k) => Math.abs((doors[k]?.k || 0) - v.doors[k]) < 0.02) ? `${room}_${h}` : null; }
  get tex() { return this.kept.get(this.name)?.tex; }
  get turn() { return (this.views[this.name?.split('_')[0]]?.yaw || 0) / (2 * Math.PI); } // where the middle of the panorama looks; its two ends meet behind the visitor
  // name: what should be on screen, or null. Returns true while the picture is changing
  step(dt, a, name) {
    this.rest = a.distanceToSquared(this.last) < 1e-7 ? this.rest + dt : 0; this.last.copy(a); if (name && this.rest > 0.12 && !this.kept.has(name)) this.load(name); const q = this.kept.get(name); this.fill(q);
    const on = !!q?.done && this.rest > 0.12, same = this.name === name, k = this.k; if (on && (same || k <= 0)) { this.name = name; this.k = Math.min(1, k + dt / 0.7); } else this.k = Math.max(0, k - dt / 0.2); return this.k !== k || !!q?.bmp;
  }
  async load(name) {
    const q = { name }; this.kept.set(name, q); for (const [k, v] of this.kept) if (this.kept.size > 2 && k !== name && k !== this.name) { v.tex?.dispose(); v.bmp?.close(); this.kept.delete(k); }
    try { const b = await (await fetch(url(`pano/${name}${this.hi ? '' : '_m'}.webp`))).blob(); q.bmp = await createImageBitmap(b, { premultiplyAlpha: 'premultiply', imageOrientation: 'flipY', colorSpaceConversion: 'none' }); } catch { return; }
    const { width: w, height: h } = q.bmp, t = (q.tex = new THREE.DataTexture(null, w, h, THREE.RGBAFormat, THREE.UnsignedByteType)); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.source.dataReady = false; /* only room for it; the lines follow in fill() */ t.needsUpdate = true; this.r.initTexture(t); q.line = 0;
  }
  // sends the picture in strips, so that no frame has to wait for all of it
  fill(q) {
    if (!q?.bmp || q.line === undefined) return; const g = this.r.getContext(), S = this.r.state, { width: w, height: h } = q.bmp, n = Math.min(STRIP, h - q.line), set = (row, skip) => { S.pixelStorei(g.UNPACK_ROW_LENGTH, row); S.pixelStorei(g.UNPACK_SKIP_ROWS, skip); };
    S.bindTexture(g.TEXTURE_2D, this.r.properties.get(q.tex).__webglTexture); S.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); S.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); S.pixelStorei(g.UNPACK_ALIGNMENT, 4); set(w, q.line); g.texSubImage2D(g.TEXTURE_2D, 0, 0, q.line, w, n, g.RGBA, g.UNSIGNED_BYTE, q.bmp); set(0, 0);
    q.line += n; if (q.line >= h) { q.bmp.close(); q.bmp = null; q.done = true; }
  }
}
