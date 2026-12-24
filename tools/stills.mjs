// Takes the pictures of the page (assets/stills/*.webp) from the tour itself and writes src/stills.json with the
// positions of floors and rooms inside them. Run it again after every change of the model or of the light:
//   npm run build && node tools/stills.mjs            all pictures
//   node tools/stills.mjs room-living light plan      only those whose name starts with one of the words
// Needs Playwright with Chromium; without a graphics card it takes a few minutes. SCALE=1.5 draws the pictures in their own size,
// 2 (the default) a third larger and scales them down, which gives smoother edges. PAGES=2 works on two pictures at a time.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { build } from 'esbuild';
const root = path.join(import.meta.dirname, '..'), bundled = await build({ stdin: { contents: "export { OUTLINE, floorY, FLOOR0, FLOORS, PITCH } from './src/tower.js'; export { ROOMS, SHOTS } from './src/data.js';", resolveDir: root }, bundle: true, format: 'esm', write: false });
const { OUTLINE, floorY, FLOOR0, FLOORS, PITCH, ROOMS, SHOTS } = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].contents).toString('base64'));
const out = path.join(root, 'assets/stills'), scale = +(process.env.SCALE || 2), only = process.argv.slice(2);
let pw; for (const at of [import.meta.url, '/opt/node22/lib/node_modules/']) { try { pw = createRequire(at)('playwright'); break; } catch { /* look in the next place */ } }
if (!pw) { console.error('Playwright is missing: npm install --no-save playwright && npx playwright install chromium'); process.exit(1); }

// ---- cameras, in the axes of the apartment: standing point, point looked at, vertical field of view, hour
const LIGHT = { p: [-0.92, 1.46, -0.9], t: [-3.9, 0.95, 2.6] }, TALL = { p: [-2.05, 1.46, -1.15], t: [-2.42, 1.12, 3.0] };
const ROOM = {
  living: { p: [-3.86, 1.4, 3.32], t: [-1.0, 0.92, -0.4], f: 66 }, kitchen: { p: [-3.7, 1.4, 2.25], t: [-6.3, 1.02, 2.85], f: 56 },
  bedroom1: { p: [3.3, 1.42, -2.6], t: [4.75, 0.86, 0.8], f: 62 }, bedroom2: { p: [0.05, 1.5, -0.95], t: [1.12, 0.95, 2.6], f: 64 },
  bathroom1: { p: [1.92, 1.52, -3.27], t: [0.80, 0.64, -5.3], f: 73 }, bathroom2: { p: [-0.85, 1.5, -3.35], t: [-1.65, 0.9, -5.6], f: 70 },
  hall: { p: [-2.6, 1.5, -2.2], t: [2.3, 1.15, -2.1], f: 62 }, balcony1: { p: [-3.9, 1.5, 5.45], t: [1.5, 0.95, 4.75], f: 62 }, balcony2: { p: [2.9, 1.5, 2.8], t: [4.7, 0.85, 4.7], f: 66 },
};
const jobs = [];
const add = (name, w, h, q, run, o = {}) => { if (!only.length || only.some((k) => name.startsWith(k))) jobs.push({ name, w, h, q, run, ...o }); };
for (const [id, c] of Object.entries(ROOM)) add('room-' + id, 1280, 1120, 0.84, ['stand', id, c.p, c.t, c.f, c.n ?? 0.58]);
[0, 0.58, 1].forEach((n, i) => { add('light-' + i, 1920, 1010, 0.84, ['stand', 'living', LIGHT.p, LIGHT.t, 60, n]); add(`light-${i}-p`, 860, 1230, 0.82, ['stand', 'living', TALL.p, TALL.t, 74, n]); });
add('night', 1920, 1200, 0.84, ['stand', 'balcony1', [-4.0, 1.62, 4.75], [2.4, 1.18, 5.55], 60, 1]); add('night-p', 860, 1400, 0.82, ['stand', 'balcony1', [-4.0, 1.62, 4.75], [2.4, 1.02, 5.35], 74, 1]);
for (const n of ['kitchen_1', 'bathroom1_1', 'living_2', 'bedroom2_1']) { const [a, b, c, d] = SHOTS[n].crop; add(`vs-${n}-a`, c - a, d - b, 0.84, ['photo', n, a, b]); add(`vs-${n}-b`, c - a, d - b, 0.84, ['match', n]); }
// not on the page itself: the picture that appears when the link is shared, and the two of the README
add('preview', 1200, 630, 0.9, ['hero'], { to: 'assets/preview.jpg' }); add('readme-exterior', 1600, 900, 0.86, ['air', 0, -0.1, 210, [44, 40, -82], 38], { to: 'assets/readme/exterior.jpg' });
add('readme-living', 1600, 900, 0.86, ['stand', 'living', LIGHT.p, LIGHT.t, 60, 0.58], { to: 'assets/readme/living.jpg' });
add('tower', 900, 1500, 0.9, ['tower'], { alpha: true }); add('plan', 1760, 1100, 0.88, ['plan', false], { alpha: true }); add('plan-p', 1000, 1250, 0.88, ['plan', true], { alpha: true });

// ---- the page, served from this folder
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); fs.mkdirSync(out, { recursive: true });
const info = path.join(root, 'src/stills.json'), meta = fs.existsSync(info) ? JSON.parse(fs.readFileSync(info)) : {};
async function worker() { // each one has its own browser, so they draw side by side
  const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 480 }, deviceScaleFactor: scale }); page.setDefaultTimeout(600000); page.on('pageerror', (e) => console.log('page:', e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html?test&q=hi#etaj=18&ora=58&turn`); await page.addStyleTag({ content: '#ui,.hero-back,.hero-front,#site{display:none!important} html,body{background:transparent!important}' });
  await page.waitForFunction(() => window.tur.ready && window.tur.T.S.mode === 'tower' && !window.tur.T.S.busy);
  await page.evaluate(() => {
    const { E, T } = window.tur, V = (q) => T.cur.p.clone().set(...q), fresh = () => { let n = 0; while (E.apt.dirty.size && n++ < 12) T.draw(); };
    const flat = (q) => { E.cam.updateMatrixWorld(true); const v = V(q).project(E.cam); return [(v.x + 1) / 2, (1 - v.y) / 2]; };
    window.take = {
      stand(room, p, at, fov, n) { E.w = 1; T.S.n = n; T.jump(room); if (room === 'bedroom1') E.apt.place({ door_bedroom1: 0 }); const d = at.map((v, i) => v - p[i]); T.W.x = p[0]; T.W.z = p[2]; T.fromApt(...p, Math.atan2(-d[0], -d[2]), Math.atan2(d[1], Math.hypot(d[0], d[2])), fov); T.shift = [0, 0]; T.apply(); E.w = 1; fresh(); },
      async match(name) { T.S.n = 0; T.jump('living'); const p = T.startCompare(name); for (let i = 0; i < 40; i++) { T.vt += 40; T.frame(T.vt); await 0; } await p; fresh(); },
      tower(pts, floors) {
        T.S.mode = 'site'; T.S.n = 0.58; E.setLight(0.58, true); T.studio(); E.city.U.rise.value = 6; T.heroOn = false; T.rev = null; const az = 0.30, R = 262; T.shift = [0, 0]; T.look(V([30 + Math.sin(az) * R, 9, -82 + Math.cos(az) * R]), V([31, 45.5, -82]), 24.6); T.apply(); E.w = 0;
        const o = {}; for (const [f, y0, y1] of floors) { const L = pts.map(([e, n]) => { const a = flat([e, y0, -n]), b = flat([e, y1, -n]); return [...a, ...b]; }); o[f] = L; } return o;
      },
      // the tower and the city at sunset: direction, height and distance of the camera, point looked at, angle of view
      air(az, el, d, at, fov) { T.S.n = 0.58; E.live = true; T.jump('tower'); T.bare(); const t = V(at); T.look(V([at[0] + Math.sin(az) * Math.cos(el) * d, at[1] + Math.sin(el) * d, at[2] + Math.cos(az) * Math.cos(el) * d]), t, fov); T.apply(); E.w = 0; },
      plan(up, rooms) { E.live = false; T.S.n = 0.58; T.jump('living'); T.S.mode = 'plan'; E.apt.setDollhouse(true); const q = T.planPose(); T.oP.set(q.az, up ? 1.26 : 1.10, up ? 23.2 : 20.4, q.t); T.oP.fov = up ? 48 : 37; T.orbitPose(T.oP, true); T.shift = [0, 0]; T.apply(); const f = E.finish.bind(E); E.finish = (a, b, c, d) => f(a, b, 1, d); fresh(); T.draw(); E.finish = f; return Object.fromEntries(rooms.map(([id, x, z]) => { const p = V([x, 0.9, z]).applyMatrix4(E.M); return [id, flat(p.toArray()).map((v) => +(v * 100).toFixed(2))]; })); },
    };
    window.save = (w, h, q, alpha, redraw, jpg) => { if (redraw) T.draw(); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { alpha }); g.imageSmoothingQuality = 'high'; g.drawImage(E.r.domElement, 0, 0, w, h); return pack(c, q, jpg); };
    // the reference image, cut like the matching view of the tour
    window.cut = async (n, x, y, w, h, q) => { const im = new Image(); im.src = `assets/photos/${n}.webp`; await im.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const k = im.naturalWidth / 1400; c.getContext('2d').drawImage(im, x * k, y * k, w * k, h * k, 0, 0, w, h); return pack(c, q); };
    const pack = async (c, q, jpg) => { const b = await new Promise((ok) => c.toBlob(ok, jpg ? 'image/jpeg' : 'image/webp', q)); const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
  });
  for (let j; (j = jobs.shift());) {
    const t0 = Date.now(), [kind, ...arg] = j.run;
    if (kind === 'hero') { // the first screen of the page without its menu and buttons
      const p2 = await browser.newPage({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: 1 }); await p2.goto(`http://127.0.0.1:${server.address().port}/index.html?test&q=hi`); await p2.addStyleTag({ content: '.top,.hero-text,.hero-go,.hero-load,.hero-note{visibility:hidden!important}' });
      await p2.waitForFunction(() => window.tur.ready && document.body.classList.contains('lit')); await p2.evaluate(async () => { for (let i = 0; i < 60; i++) { tur.T.vt += 50; tur.T.frame(tur.T.vt); } await tur.adv(60); }); await p2.screenshot({ path: path.join(root, j.to), type: 'jpeg', quality: Math.round(j.q * 100) }); await p2.close(); console.log(j.name, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); continue;
    } await page.setViewportSize({ width: Math.round(j.w / 1.5), height: Math.round(j.h / 1.5) }); await page.waitForTimeout(150);
    if (kind === 'tower') arg.push(OUTLINE, Array.from({ length: FLOORS }, (_, i) => [FLOOR0 + i, floorY(FLOOR0 + i), floorY(FLOOR0 + i) + PITCH]));
    if (kind === 'plan') arg.push(ROOMS.map((q) => [q.id, ...q.mid]));
    // the drawing buffer is emptied once the task ends, so the picture is drawn and saved in one go
    const r = await page.evaluate(async ([k, a, w, h, q, al, jpg]) => { if (k === 'photo') return { s: await window.cut(...a, w, h, q) }; const v = await window.take[k](...a), plan = k === 'plan', f = window.tur.E.finish; if (plan) { const E = window.tur.E, g = f.bind(E); E.finish = (x, y, z, o) => g(x, y, 1, o); } const s = await window.save(w, h, q, al, true, jpg); if (plan) window.tur.E.finish = f; return { v, s }; }, [kind, arg, j.w, j.h, j.q, !!j.alpha, !!j.to]);
    const file = Buffer.from(r.s, 'base64'); fs.writeFileSync(j.to ? path.join(root, j.to) : path.join(out, j.name + '.webp'), file); console.log(j.name.padEnd(18), `${j.w}x${j.h}`, (file.length / 1024).toFixed(0).padStart(5) + ' KB', ((Date.now() - t0) / 1000).toFixed(0) + ' s');
    if (kind === 'tower') meta.tower = { w: j.w, h: j.h, floors: Object.fromEntries(Object.entries(r.v).map(([f, L]) => [f, band(L, j.w, j.h)])) };
    if (kind === 'plan') (meta.plan ||= {})[arg[0] ? 'p' : 'l'] = r.v;
  }
  await browser.close();
}
// the south side of one floor as a closed line: outer corner of the left pylon, the concave front, outer corner of the right pylon; r is its right end
function band(L, w, h) {
  const P = L.slice(4, 23).map(([x0, y0, x1, y1]) => [x0 * w, y0 * h, x1 * w, y1 * h]), f = (v) => v.toFixed(1), z = P.at(-1);
  return { d: `M${P.map((p) => f(p[0]) + ' ' + f(p[1])).join('L')}L${[...P].reverse().map((p) => f(p[2]) + ' ' + f(p[3])).join('L')}Z`, r: [+f(z[0]), +f((z[1] + z[3]) / 2)] };
}
await Promise.all(Array.from({ length: Math.min(jobs.length, +(process.env.PAGES || 1)) }, worker)); fs.writeFileSync(info, JSON.stringify(meta)); server.close();
