// Pictures for the graphics card. A worker unpacks them and cuts them into strips, which are handed over one at a time, so that the page never has to wait
// for a whole picture. A browser that does not bring the small test picture back as it was gets ordinary images, the way three.js loads them.
import * as THREE from 'three';

const TRY = 'data:image/webp;base64,UklGRkAAAABXRUJQVlA4TDQAAAAvA8AAEB8gECB2RIjQpl5IQHTZIuvNEhIQJ2TZRPMFBAX/RxeObNIcBAKESZMmbUT0P2gB', ROWS = [[220, 140, 60, 0], [40, 70, 210, 255], [30, 180, 90, 255], [200, 60, 20, 255]]; // from the bottom up

// The worker gets this as text, so it uses nothing from outside
const kit = () => ({
  // a picture as strips that fit one on top of the other; flip: the bottom row first, the way the graphics card counts
  async strips(file, flip, most) {
    const o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, im = await createImageBitmap(file, flip ? { ...o, imageOrientation: 'flipY' } : o), w = im.width, h = im.height, n = Math.max(1, Math.floor(most / w)), L = [];
    if (n >= h) return { w, h, L: [im] }; for (let y = 0; y < h; y += n) L.push(await createImageBitmap(im, 0, y, w, Math.min(n, h - y), o)); im.close(); return { w, h, L };
  },
  // a sheet of 48 tiles, eight in a row, as the layers of one texture with sides of S pixels
  async tiles(file, S, canvas) {
    const im = await createImageBitmap(file, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), c = canvas || new OffscreenCanvas(S, S), D = new Uint8Array(S * S * 4 * 48); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); x.translate(0, S); x.scale(1, -1);
    for (let i = 0; i < 48; i++) { x.drawImage(im, (i % 8) * 256, ((i / 8) | 0) * 256, 256, 256, 0, 0, S, S); D.set(x.getImageData(0, 0, S, S).data, i * S * S * 4); } im.close(); return D;
  },
});
const WORKER = `const K=(${kit})();onmessage=async({data:{id,f,a}})=>{try{const q=await K[f](...a);postMessage({id,q},q.L||[q.buffer])}catch(e){postMessage({id,bad:String(e)})}}`;

export class Pictures {
  // most: pixels handed over at once
  constructor(r, most) { this.r = r; this.most = most; this.asked = new Map(); this.n = 0; this.able = this.test().catch(() => 0); }

  // ---- files
  // set: what the texture needs besides its picture, which follows in send()
  async load(address, set) { const t = Object.assign(new THREE.Texture(), set); t.file = await this.file(address); return t; }
  async file(address) { const q = await fetch(address); if (!q.ok) throw new Error(`${q.status} ${address}`); return q.blob(); }

  // ---- the worker
  ask(f, ...a) { return new Promise((ok, no) => { if (!this.w) return no(new Error('no worker')); const id = ++this.n; this.asked.set(id, [ok, no]); this.w.postMessage({ id, f, a }); }); }
  stop() { this.w?.terminate(); this.w = null; for (const [, no] of this.asked.values()) no(new Error('worker')); this.asked.clear(); }
  // 0: ordinary images only, 1: colours arrive right, 2: also where a picture is transparent
  async test() {
    const g = this.r.getContext(), t = new THREE.Texture(), late = () => new Promise((_, no) => setTimeout(no, 4000)), b = new Uint8Array(64), at = URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }));
    this.w = new Worker(at); this.w.onmessage = ({ data: { id, q, bad } }) => { const p = this.asked.get(id); this.asked.delete(id); if (p) bad ? p[1](new Error(bad)) : p[0](q); }; this.w.onerror = () => this.stop();
    try {
      t.generateMipmaps = false; t.minFilter = THREE.NearestFilter; await this.hand(t, await Promise.race([this.ask('strips', await this.file(TRY), true, 8), late()]));
      const f = g.createFramebuffer(), S = this.r.state; S.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.r.properties.get(t).__webglTexture, 0); g.readPixels(0, 0, 4, 4, g.RGBA, g.UNSIGNED_BYTE, b); S.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(f); t.dispose();
      const good = ROWS.map((c, y) => c.every((v, i) => Math.abs(b[y * 16 + i] - v) < 9)); if (!good.slice(1).every(Boolean)) throw new Error('order'); return good[0] ? 2 : 1;
    } catch { this.stop(); return 0; } finally { URL.revokeObjectURL(at); }
  }

  // ---- to the graphics card
  // One picture is unpacked while the one before it is handed over, so that never more than two of them lie in memory. pause: called before every step
  async send(list, pause) {
    const able = await this.able, get = (t) => { if (!t?.file) return null; const p = able > (t.alpha ? 1 : 0) ? this.ask('strips', t.file, t.flipY, this.most).catch(() => this.image(t.file)) : this.image(t.file); p.catch(() => {}); return p; };
    for (let i = 0, next = get(list[0]); i < list.length; i++) { const q = await next; next = get(list[i + 1]); await this.hand(list[i], q, pause); }
  }
  image(file) { return new Promise((ok, no) => { const im = new Image(); im.onload = () => { URL.revokeObjectURL(im.src); ok(im); }; im.onerror = no; im.src = URL.createObjectURL(file); }); }
  async hand(t, q, pause) {
    const r = this.r; t.file = null; if (!q?.L) { if (q) { t.image = q; t.needsUpdate = true; } await pause?.(); r.initTexture(t); if (q) t.source.data = { width: q.width, height: q.height }; return; }
    t.image = { width: q.w, height: q.h }; t.flipY = false; t.source.dataReady = t.mipmapsAutoUpdate = false; t.needsUpdate = true; r.initTexture(t); // only room for it
    let y = 0; for (const s of q.L) { await pause?.(); t.mipmapsAutoUpdate = y + s.height >= q.h; r.copyTextureToTexture(new THREE.Texture(s), t, null, { x: 0, y, z: 0 }); y += s.height; s.close(); }
  }
  async tiles(address, S) { const file = await this.file(address); return (await this.able) ? this.ask('tiles', file, S).catch(() => kit().tiles(file, S, document.createElement('canvas'))) : kit().tiles(file, S, document.createElement('canvas')); }
}
