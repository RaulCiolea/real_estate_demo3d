// The page shows photos (assets/photos) and none of these pictures. From here it only takes the outlines of the floors for the drawing of the tower
// (`node tools/stills.mjs tower`), and the Cycles kit takes its cameras. Takes pictures (assets/stills/*.webp) from the tour itself and writes src/stills.json with the
// positions of floors and rooms inside them. Run it again after every change of the model or of the light:
//   npm run build && node tools/stills.mjs            all pictures
//   node tools/stills.mjs room-living light plan      only those whose name starts with one of the words
// Needs Playwright with Chromium. Without a graphics card all pictures take about a quarter of an hour.
// FRAMES=16 averages sixteen slightly shifted frames, as the tour does when the visitor stands still; PAGES=3 works on three pictures at a time;
// SIZE=0.5 and OUT=/tmp/x make small trial pictures somewhere else and leave src/stills.json alone.
// KIT=tools/cycles writes what a rendering in Cycles needs instead: views.json (cameras, doors, light and exposure of every picture and of one
// panorama per room) and backdrop/*.webp (the city alone, to lay behind the windows).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { build } from 'esbuild';
const root = path.join(import.meta.dirname, '..'), bundled = await build({ stdin: { contents: "export { OUTLINE, floorY, FLOOR0, FLOORS, PITCH } from './src/tower.js'; export { ROOMS, SHOTS } from './src/data.js';", resolveDir: root }, bundle: true, format: 'esm', write: false });
const { OUTLINE, floorY, FLOOR0, FLOORS, PITCH, ROOMS, SHOTS } = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].contents).toString('base64'));
const kit = process.env.KIT && path.resolve(process.env.KIT), trial = process.env.OUT || kit, out = trial ? path.resolve(trial) : path.join(root, 'assets/stills'), size = +(process.env.SIZE || 1), frames = +(process.env.FRAMES || 16), only = process.argv.slice(2);
let pw; for (const at of [import.meta.url, '/opt/node22/lib/node_modules/']) { try { pw = createRequire(at)('playwright'); break; } catch { /* look in the next place */ } }
if (!pw) { console.error('Playwright is missing: npm install --no-save playwright && npx playwright install chromium'); process.exit(1); }

// ---- cameras, in the axes of the apartment: standing point, point looked at, vertical field of view
const LIGHT = { p: [-0.92, 1.46, -0.9], t: [-3.9, 0.95, 2.6] }, TALL = { p: [-2.05, 1.46, -1.15], t: [-2.42, 1.12, 3.0] }, OUT = { p: [-4.0, 1.62, 4.75], t: [2.4, 1.18, 5.55] };
const ROOM = { // width, height of the picture, then the camera
  living: [1600, 1067, [-3.86, 1.4, 3.32], [-1.0, 0.92, -0.4], 56], kitchen: [870, 1180, [-3.62, 1.42, 2.1], [-6.3, 1.02, 2.95], 62],
  bedroom1: [1100, 927, [3.3, 1.42, -2.6], [4.75, 0.86, 0.8], 58], bathroom1: [650, 930, [1.85, 1.46, -3.42], [0.40, 0.66, -4.62], 76], balcony1: [870, 922, [-3.9, 1.5, 5.45], [1.5, 0.95, 4.75], 60],
  bedroom2: [870, 836, [0.05, 1.5, -0.95], [1.12, 0.95, 2.6], 62], hall: [480, 960, [-2.45, 1.45, -2.15], [2.3, 1.1, -2.15], 62], bathroom2: [650, 845, [-0.85, 1.5, -3.35], [-1.65, 0.9, -5.6], 72], balcony2: [650, 845, [2.98, 1.52, 3.2], [4.9, 0.75, 4.55], 72],
};
const jobs = [];
const add = (name, w, h, q, n, run, o = {}) => { if (!only.length || only.some((k) => name.startsWith(k))) jobs.push({ name, w: Math.round(w * size), h: Math.round(h * size), q, n, run, ...o }); };
for (const [id, [w, h, p, t, f]] of Object.entries(ROOM)) add('room-' + id, w, h, 0.84, 0.58, ['stand', id, p, t, f]);
add('home', 1600, 1309, 0.84, 0.58, ['stand', 'living', [-2.05, 1.45, -1.45], [-2.62, 1.02, 3.2], 60]); add('home-p', 1170, 1170, 0.82, 0.58, ['stand', 'living', [-2.05, 1.45, -1.45], [-2.62, 0.98, 3.2], 66]);
[0, 0.58, 1].forEach((n, i) => { add('light-' + i, 1920, 1000, 0.84, n, ['stand', 'living', LIGHT.p, LIGHT.t, 58]); add(`light-${i}-p`, 1000, 1250, 0.82, n, ['stand', 'living', TALL.p, TALL.t, 72]); });
add('night', 1920, 960, 0.84, 1, ['stand', 'balcony1', OUT.p, OUT.t, 56]); add('night-p', 1000, 1250, 0.82, 1, ['stand', 'balcony1', OUT.p, [2.4, 1.02, 5.35], 70]);
for (let f = FLOOR0; f < FLOOR0 + FLOORS; f++) add('view-' + f, 1280, 800, 0.8, 0.58, ['view', f]);
for (const n of ['kitchen_1', 'bathroom1_1', 'living_2', 'bedroom2_1']) { const [a, b, c, d] = SHOTS[n].crop; add(`vs-${n}-a`, c - a, d - b, 0.84, null, ['photo', n, a, b]); add(`vs-${n}-b`, c - a, d - b, 0.84, 0, ['match', n]); }
add('tower', 900, 1500, 0.88, 0.58, ['tower']); add('plan', 1760, 1100, 0.86, 0.58, ['plan', false]); add('plan-p', 1170, 1170, 0.86, 0.58, ['plan', true]);
// not on the page itself: the picture that appears when the link is shared, and those of the README
add('preview', 1200, 630, 0.9, 0.58, ['hero'], { to: 'assets/preview.jpg' });
const README = { // width, height, hour, camera
  tower: [2000, 1000, 1, ['air', 0.22, 0.1, 250, [8, 52, -82], 30]], living: [1500, 1000, 0.58, ['stand', 'living', [-2.05, 1.45, -1.45], [-2.62, 1.02, 3.2], 60]], terrace: [1500, 1000, 0.58, ['stand', 'balcony1', [-3.9, 1.5, 5.45], [1.5, 0.95, 4.75], 60]],
  bedroom: [1500, 1000, 0.58, ['stand', 'bedroom1', [3.3, 1.42, -2.6], [4.75, 0.86, 0.8], 58]], plan: [1500, 1000, 0.58, ['plan', false]],
};
for (const [id, [w, h, n, run]] of Object.entries(README)) add('readme-' + id, w, h, 0.88, n, run, { to: `assets/readme/${id}.jpg` });

// ---- the page, served from this folder
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); if (kit) fs.mkdirSync(path.join(kit, 'backdrop'), { recursive: true }); else fs.mkdirSync(out, { recursive: true }); const home = `http://127.0.0.1:${server.address().port}/index.html?test&q=hi`;
const info = path.join(root, 'src/stills.json'), meta = fs.existsSync(info) ? JSON.parse(fs.readFileSync(info)) : {};
const put = (j, file, t0) => { const to = j.to && !trial ? path.join(root, j.to) : path.join(out, j.name + (j.to ? '.jpg' : '.webp')); fs.writeFileSync(to, file); console.log(j.name.padEnd(18), `${j.w}x${j.h}`, (file.length / 1024).toFixed(0).padStart(5) + ' KB', ((Date.now() - t0) / 1000).toFixed(0) + ' s'); };
// a change of the hour redraws all reflections, so each browser keeps to one hour as long as there is work for it
const next = (n) => { const i = jobs.findIndex((j) => j.n === n || j.n === null); return jobs.splice(Math.max(0, i), 1)[0]; };
async function worker(first) { // each one has its own browser, so they draw side by side
  const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 480 }, deviceScaleFactor: 1 }); page.setDefaultTimeout(600000); page.on('pageerror', (e) => console.log('page:', e.message));
  await page.goto(home + '#etaj=18&ora=58&camera=living'); await page.addStyleTag({ content: ':root{--top:0px!important;--low:0px!important} #ui,.bar,#site{display:none!important}' });
  await page.waitForFunction(() => window.tur.ready && window.tur.T.S.mode === 'walk' && !window.tur.T.S.busy);
  await page.evaluate(() => {
    const { E, T } = window.tur, V = (q) => T.cur.p.clone().set(...q), fresh = () => { let n = 0; while (E.apt.dirty.size && n++ < 12) T.draw(); };
    const flat = (q) => { E.cam.updateMatrixWorld(true); const v = V(q).project(E.cam); return [(v.x + 1) / 2, (1 - v.y) / 2]; };
    const place = (p, at, fov) => { const d = at.map((v, i) => v - p[i]); T.W.x = p[0]; T.W.z = p[2]; T.fromApt(...p, Math.atan2(-d[0], -d[2]), Math.atan2(d[1], Math.hypot(d[0], d[2])), fov); T.shift = [0, 0]; T.apply(); E.w = T.indoors(); };
    window.take = {
      stand(n, room, p, at, fov) { T.S.n = n; T.jump(room); if (room === 'bedroom1') E.apt.place({ door_bedroom1: 0 }); place(p, at, fov); fresh(); },
      view(n, f) { T.S.n = n; T.jump('balcony1'); if (T.S.floor === 18) fresh(); T.S.floor = f; E.setFloor(f); E.apt.dirty.clear(); place([-1.2, 1.62, 5.5], [-0.2, 0.35, 12.2], 54); },
      async match(n, name) { T.S.n = 0; T.jump('living'); const p = T.startCompare(name); for (let i = 0; i < 40; i++) { T.vt += 40; T.frame(T.vt); await 0; } await p; fresh(); },
      tower(n, pts, floors) {
        T.S.mode = 'site'; T.S.n = 0.58; E.setLight(0.58, true); E.city.U.rise.value = 1e4; T.studio(); T.heroOn = false; T.rev = null; const az = 0.24, R = 262; T.shift = [0, 0]; T.look(V([30 + Math.sin(az) * R, 11, -82 + Math.cos(az) * R]), V([31, 45.8, -82]), 24.6); T.apply(); E.w = 0;
        const o = {}; for (const [f, y0, y1] of floors) o[f] = pts.map(([e, n]) => [...flat([e, y0, -n]), ...flat([e, y1, -n])]); return o;
      },
      // the tower and the city at sunset: direction, height and distance of the camera, point looked at, angle of view
      air(n, az, el, d, at, fov) { T.S.n = n; E.live = true; T.jump('tower'); T.bare(); const t = V(at); T.look(V([at[0] + Math.sin(az) * Math.cos(el) * d, at[1] + Math.sin(el) * d, at[2] + Math.cos(az) * Math.cos(el) * d]), t, fov); T.apply(); E.w = 0; },
      plan(n, up, rooms) { E.live = false; T.S.n = n; T.jump('plan'); const q = T.planPose(); T.oP.set(q.az, up ? 1.26 : 1.10, up ? 21.5 : 20.0, q.t); T.oP.fov = up ? 45 : 37; T.orbitPose(T.oP, true); T.shift = [0, 0]; T.apply(); fresh(); return Object.fromEntries(rooms.map(([id, x, z]) => { const p = V([x, 0.9, z]).applyMatrix4(E.M); return [id, flat(p.toArray()).map((v) => +(v * 100).toFixed(2))]; })); },
    };
    // the camera that has just been placed, in the axes of the apartment and as shares of the picture's width; the exposure that the tour uses there; doors
    window.view = (plan) => { if (!plan) { E.camera(); E.gains(); } const m = E.camA.matrixWorld.elements, P = E.cam.projectionMatrix.elements, r = (v, k = 5) => +v.toFixed(k), a = E.W / E.H; return { p: [m[12], m[13], m[14]].map((v) => r(v)), d: [-m[8], -m[9], -m[10]].map((v) => r(v, 6)), f: r(P[0] / 2, 6), c: [r(0.5 - P[8] / 2), r(P[9] / 2 / a)], gain: E.apt.shared.uGain.value.toArray().map((v) => r(v, 4)), terrace: E.w < 0.5, doors: Object.fromEntries(Object.entries(E.apt.move).map(([k, v]) => [k, r(v.k, 3)])) }; };
    window.shut = () => E.apt.place(Object.fromEntries(Object.keys(E.apt.move).map((k) => [k, 0])));
    window.standAt = async (id, n) => { T.S.n = n; window.shut(); T.jump(id); T.paint = false; for (let i = 0; i < 60; i++) { T.vt += 40; T.frame(T.vt); await 0; } T.paint = true; return window.view(); };
    window.hour = () => { const e = E.env, a = (c) => c.toArray().map((v) => +v.toFixed(4)); return { sky: a(e.skyColor), skyI: +e.skyI.toFixed(4), sun: a(e.sunColor), sunI: +(e.sunI * (e.day + e.set)).toFixed(4), lamp: +(e.lamp * 0.62).toFixed(4), terrace: [+e.ct.toFixed(3), +e.st.toFixed(3)] }; };
    window.cityOnly = (on) => { E.apt.group.visible = !on; };
    const pack = async (c, q, jpg) => { const b = await new Promise((ok) => c.toBlob(ok, jpg ? 'image/jpeg' : 'image/webp', q)); const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
    window.save = (w, h, q, jpg, n) => { if (n > 1) T.settle(n); else T.draw(); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { alpha: false }); g.imageSmoothingQuality = 'high'; g.drawImage(E.r.domElement, 0, 0, w, h); return pack(c, q, jpg); };
    // the reference image, cut like the matching view of the tour
    window.cut = async (n, x, y, w, h, W, H, q) => { const im = new Image(); im.src = `assets/photos/${n}.webp`; await im.decode(); const c = document.createElement('canvas'); c.width = W; c.height = H; const k = im.naturalWidth / 1400; c.getContext('2d').drawImage(im, x * k, y * k, w * k, h * k, 0, 0, W, H); return pack(c, q); };
  });
  if (kit) { await describe(page); await browser.close(); return; }
  let n = first;
  for (let j; (j = next(n));) {
    const t0 = Date.now(), [kind, ...arg] = j.run; if (j.n !== null) n = j.n;
    if (kind === 'hero') { // the first screen of the page without its links and buttons
      const p2 = await browser.newPage({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: 1 }); await p2.goto(home + '&wait'); await p2.addStyleTag({ content: '.bar button,.hero .go,.note,.hero-load{display:none!important}' });
      await p2.waitForFunction(() => document.body.classList.contains('done')); await p2.evaluate(async (N) => { const T = window.tur.T; for (let i = 0; i < 60; i++) { T.vt += 50; T.frame(T.vt); } T.settle(N); }, frames); await p2.waitForTimeout(1600); put(j, await p2.screenshot({ type: 'jpeg', quality: Math.round(j.q * 100) }), t0); await p2.close(); continue;
    }
    if (kind === 'photo') { const [m, x, y] = arg, [a, b, c, d] = SHOTS[m].crop; put(j, Buffer.from(await page.evaluate((v) => window.cut(...v), [m, x, y, c - a, d - b, j.w, j.h, j.q]), 'base64'), t0); continue; }
    const out2 = ['view', 'tower', 'air'].includes(kind); /* the city is not averaged over several frames, so it is drawn at twice the size instead */ await page.setViewportSize({ width: j.w * (out2 ? 2 : 1), height: j.h * (out2 ? 2 : 1) }); await page.waitForTimeout(150);
    if (kind === 'tower') arg.push(OUTLINE, Array.from({ length: FLOORS }, (_, i) => [FLOOR0 + i, floorY(FLOOR0 + i), floorY(FLOOR0 + i) + PITCH]));
    if (kind === 'plan') arg.push(ROOMS.map((q) => [q.id, ...q.mid]));
    // the drawing buffer is emptied once the task ends, so the picture is drawn and saved in one go
    const r = await page.evaluate(async ([k, a, n, w, h, q, jpg, N]) => { const v = await window.take[k](n, ...a); const s = await window.save(w, h, q, jpg, N); return { v, s }; }, [kind, arg, j.n, j.w, j.h, j.q, !!j.to, out2 ? 1 : frames]);
    put(j, Buffer.from(r.s, 'base64'), t0); if (kind === 'tower') meta.tower = { w: 900, h: 1500, floors: Object.fromEntries(Object.entries(r.v).map(([f, L]) => [f, band(L, 900, 1500)])) }; if (kind === 'plan') (meta.plan ||= {})[arg[0] ? 'p' : 'l'] = r.v;
  }
  await browser.close();
}
// the doors that can be seen from where a visitor arrives, found with rays through the model: a panorama is only shown while these stand as they do in it
const SEES = { living: ['sash_living', 'door_bathroom1', 'door_bathroom2'], kitchen: ['sash_living', 'door_bathroom1', 'door_bathroom2'], bedroom1: ['sash_bedroom1', 'door_bedroom1', 'door_bathroom1'], bedroom2: ['door_bathroom1', 'door_bathroom2'], bathroom1: ['door_bathroom1', 'door_bedroom1'], bathroom2: ['door_bathroom2'], hall: ['sash_living', 'door_bathroom1', 'door_bathroom2'], balcony1: ['sash_living'], balcony2: ['sash_bedroom1'] };
// everything that tools/cycles/build_scene.py and render.py need to know about the tour
async function describe(page) {
  const SUN = [[-0.18, 0.508, 0.842, 0.012], [-0.5825, 0.2756, 0.7647, 0.016], [0, 1, 0, 0]], names = ['Midday', 'Sunset', 'Night'], hours = [], panoramas = [], stills = [], size0 = { width: 960, height: 640 };
  await page.setViewportSize(size0); await page.waitForTimeout(200);
  for (const [i, n] of [0, 0.58, 1].entries()) {
    const gain = {}; let h; for (const q of ROOMS) { const v = await page.evaluate(([id, n]) => window.standAt(id, n), [q.id, n]); h ||= await page.evaluate(() => window.hour()); gain[q.id] = v.gain; if (!i) panoramas.push({ room: q.id, p: v.p, yaw: +Math.atan2(v.d[0], -v.d[2]).toFixed(5), terrace: v.terrace, doors: v.doors, sees: SEES[q.id] }); }
    hours.push({ id: String(Math.round(n * 100)), name: names[i], ...h, dir: SUN[i].slice(0, 3), radius: SUN[i][3], gain });
  }
  for (const j of jobs.filter((j) => ['stand', 'match', 'plan'].includes(j.run[0]) && !j.to).sort((a, b) => a.n - b.n)) {
    const [kind, ...arg] = j.run, shot = SHOTS[arg[0]] || {}; await page.setViewportSize({ width: j.w, height: j.h }); await page.waitForTimeout(150); if (kind === 'plan') arg.push([]);
    const v = await page.evaluate(async ([k, a, n, w, h, q]) => { window.shut(); await window.take[k](n, ...a); if (k === 'plan') { window.tur.T.draw(); return { v: window.view(true) }; } const v = window.view(); window.cityOnly(true); const s = await window.save(w, h, q, false, 1); window.cityOnly(false); return { v, s }; }, [kind, arg, j.n, j.w, j.h, 0.9]);
    const { gain, ...rest } = v.v; stills.push({ name: j.name, w: j.w, h: j.h, hour: String(Math.round(j.n * 100)), room: kind === 'stand' ? arg[0] : kind === 'match' ? arg[0].split('_')[0] : 'plan', ...rest, gain, ...(shot.near ? { near: shot.near } : {}), ...(shot.hide ? { hide: shot.hide } : {}), ...(kind === 'plan' ? { open: true } : {}) });
    if (v.s) fs.writeFileSync(path.join(kit, 'backdrop', j.name + '.webp'), Buffer.from(v.s, 'base64')); console.log(j.name);
  }
  // with names given, only those pictures are noted again and the rest of the list stays
  const file = path.join(kit, 'views.json'); if (only.length && fs.existsSync(file)) { const old = JSON.parse(fs.readFileSync(file)).stills; for (const q of old) if (!stills.some((r) => r.name === q.name)) stills.push(q); stills.sort((a, b) => a.hour - b.hour); }
  const doors = await page.evaluate(() => Object.fromEntries(Object.entries(window.tur.E.apt.move).map(([k, m]) => [k, m.hinge ? { hinge: m.hinge, turn: m.turn } : { slide: m.slide }])));
  fs.writeFileSync(file, JSON.stringify({ hours, doors, panoramas, stills }, null, 1)); console.log('views.json:', panoramas.length, 'panoramas,', stills.length, 'stills');
}
// the south side of one floor as a closed line: outer corner of the left pylon, the concave front, outer corner of the right pylon; r is its right end
function band(L, w, h) {
  const P = L.slice(4, 23).map(([x0, y0, x1, y1]) => [x0 * w, y0 * h, x1 * w, y1 * h]), f = (v) => v.toFixed(1), z = P.at(-1);
  return { d: `M${P.map((p) => f(p[0]) + ' ' + f(p[1])).join('L')}L${[...P].reverse().map((p) => f(p[2]) + ' ' + f(p[3])).join('L')}Z`, r: [+f(z[0]), +f((z[1] + z[3]) / 2)] };
}
const hours = [0.58, 0.58, 1, 0].filter((n) => jobs.some((j) => j.n === n)); await Promise.all(Array.from({ length: kit ? 1 : Math.min(jobs.length, +(process.env.PAGES || 1)) }, (_, i) => worker(hours[i % hours.length] ?? 0.58)));
if (!trial) fs.writeFileSync(info, JSON.stringify(meta)); server.close();
