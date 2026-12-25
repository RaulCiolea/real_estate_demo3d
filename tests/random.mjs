// Presses, taps, drags, changes the hour and the floor, opens and closes in random order, and checks after every pause that the tour is in a state
// a visitor can go on from: nothing hangs, the camera stands in a room and not in a wall, the picture is neither black nor empty, closing leads back to the page.
//   node tests/random.mjs [screen ...]      SEED=7 COUNT=600
import { SCREENS, launch, open, report, serve } from './lib.mjs';
const only = process.argv.slice(2), names = only.length ? only : ['laptop', 'phone'], seed = +(process.env.SEED || 1), count = +(process.env.COUNT || 600), site = await serve(), browser = await launch();

const play = async ({ seed, count }) => {
  const { T, E, ui } = window.tur, cv = document.querySelector('canvas'), U = E.city.U, done = [], bad = []; let s = seed, rests = 0;
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, pick = (a) => a[Math.floor(rnd() * a.length)], int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const step = async (n) => { for (let i = 0; i < n; i++) { T.vt += 40; T.frame(T.vt); for (let k = 0; k < 5; k++) await 0; } }, real = (ms) => new Promise((ok) => setTimeout(ok, ms));
  E.refreshView = () => { E.viewStale = false; E.apt.dirty.clear(); }; E.probe = () => { E.apt.dirty.clear(); }; T.paint = false; // the reflections take long to draw and are checked in the other tests
  const rooms = ['living', 'kitchen', 'bedroom1', 'bedroom2', 'bathroom1', 'bathroom2', 'hall', 'balcony1', 'balcony2'], shots = ['living_1', 'living_2', 'kitchen_1', 'bedroom1_1', 'bedroom2_1', 'hall_1', 'bathroom1_1', 'bathroom2_1', 'balcony1_1'];
  const pointer = (type, x, y, id = 1) => cv.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, button: 0, bubbles: true, isPrimary: id === 1 })), spot = () => [innerWidth * (0.08 + 0.84 * rnd()), innerHeight * (0.15 + 0.68 * rnd())];
  const acts = {
    go: () => { const w = pick(['tower', 'apartment', 'plan', 'city', 'film', ...rooms]); ui.go(w); return w; }, room: () => { const w = pick(rooms); ui.go(w); return w; }, light: () => { const n = pick([0, 0.58, 1]); T.lightTo(n); return n; }, floor: () => { const f = int(4, 22); T.setFloor(f); return f; },
    play: () => { ui.play(); }, next: () => { ui.do('next'); }, seek: () => { const t = rnd() * 98; T.seek(t); return t.toFixed(1); }, compare: () => { const n = pick(shots); T.startCompare(n); return n; }, back: () => { if (T.S.mode === 'compare') ui.do('leave'); }, refs: () => { ui.do('refs'); }, list: () => { const k = pick(['rooms', 'light', 'floor', 'more', null]); ui.sheet(k); return k; },
    walk: async () => { const k = pick(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowUp']); T.press(k, true); await step(int(4, 70)); T.press(k, false); return k; }, stick: async () => { T.joystick(rnd() * 2 - 1, rnd() * 2 - 1); await step(int(4, 60)); T.joystick(0, 0); },
    tap: () => { const [x, y] = spot(); pointer('pointerdown', x, y); pointer('pointerup', x, y); return `${x | 0},${y | 0}`; }, drag: async () => { let [x, y] = spot(); pointer('pointerdown', x, y); for (let i = 0; i < 8; i++) { x += rnd() * 60 - 30; y += rnd() * 40 - 20; pointer('pointermove', x, y); await step(1); } pointer('pointerup', x, y); }, wheel: () => { cv.dispatchEvent(new WheelEvent('wheel', { deltaY: rnd() * 400 - 200, bubbles: true, cancelable: true })); },
    pinch: async () => { const [x, y] = spot(); pointer('pointerdown', x - 40, y, 1); pointer('pointerdown', x + 40, y, 2); const k = rnd() * 60 - 25; for (let i = 0; i < 6; i++) { pointer('pointermove', x - 40 - (k * i) / 6, y, 1); pointer('pointermove', x + 40 + (k * i) / 6, y, 2); await step(1); } pointer('pointerup', x - 40 - k, y, 1); pointer('pointerup', x + 40 + k, y, 2); }, cancel: () => { const [x, y] = spot(); pointer('pointerdown', x, y); pointer('pointercancel', x, y); },
    turn: () => { const [w, h] = [T.w, T.h]; T.resize(h, w, 0.5); T.resize(w, h, 0.5); }, close: async () => { window.tur.close(); await step(int(0, 30)); await real(330); },
  }, likely = [['go', 6], ['room', 8], ['light', 4], ['floor', 2], ['play', 5], ['next', 3], ['seek', 3], ['compare', 5], ['back', 3], ['refs', 1], ['list', 3], ['walk', 7], ['stick', 4], ['tap', 9], ['drag', 7], ['wheel', 3], ['pinch', 2], ['cancel', 1], ['turn', 1], ['close', 6]].flatMap(([k, n]) => Array(n).fill(k));
  const state = () => ({ view: window.tur.view, mode: T.S.mode, room: T.S.room, busy: T.S.busy, moving: T.anims.size, light: +T.S.n.toFixed(3), floor: T.S.floor, eye: [T.a.x, T.a.y, T.a.z].map((v) => +v.toFixed(2)) });
  const wrong = (w) => { bad.push(`${w} after ${done.slice(-7).join(' > ')}: ${JSON.stringify(state())}`); };
  const look = () => { T.draw(); const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = 32; x.drawImage(cv, 0, 0, 32, 32); const d = x.getImageData(0, 0, 32, 32).data; let m = 0, q = 0; for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; m += v; q += v * v; } m /= 1024; return { mean: m, spread: Math.sqrt(Math.max(0, q / 1024 - m * m)) }; };
  const rest = async (pic) => { rests++; const film = () => T.S.mode === 'film' && T.film; let i = 0; while (i++ < 700 && (T.S.busy || T.anims.size || T.route || T.out || (film() && (!T.film.held || T.film.rate > 0.01)))) { if (film()) T.hold(); await step(1); } await step(4); if (i >= 700) return wrong('never comes to rest'); const m = T.S.mode, seen = [T.cur.p.x, T.cur.p.y, T.cur.p.z, T.cur.yaw, T.cur.pitch, T.cur.fov, E.eye, E.w, ...E.tone];
    if (seen.some((v) => !Number.isFinite(v))) return wrong('the camera is nowhere'); if (E.post.fin.uniforms.fade.value > 0.01) wrong('the picture stays dark'); if (E.veil > 0 || E.keeping) wrong('an old picture stays over the new one');
    if (window.tur.view === 'site') { if (m !== 'site' || E.studioK !== 0 || !E.city.alone || U.fade.value !== 0 || T.S.n !== 0.58) wrong('the page does not show the tower on black'); }
    else { if (m === 'site') return wrong('the tour is open and does not start'); if (E.studioK !== 1 || U.fade.value !== 1 || E.city.alone) wrong('the city is not fully lit'); if (document.querySelector('#ui').dataset.mode !== m) wrong('the interface shows another mode');
      if (m === 'walk') { const a = T.a; if (!T.inApt) wrong('the visitor is outside the apartment'); else for (const q of T.P.walls) if (a.x > q[0] - 0.02 && a.x < q[2] + 0.02 && a.z > q[1] - 0.02 && a.z < q[3] + 0.02) { wrong('the visitor stands in a wall'); break; } if (T.where(T.W.x, T.W.z, T.W.yaw) !== T.S.room) wrong('the name belongs to another room'); if (Math.abs(T.a.y - 1.55) > 0.06) wrong('the eye is not at eye height'); } }
    if (pic) { const p = look(); if (window.tur.view === 'tour' && (p.mean < 6 || p.spread < 2)) wrong(`the picture is empty (${p.mean.toFixed(1)}, ${p.spread.toFixed(1)})`); } };
  for (let i = 0; i < count && bad.length < 6; i++) {
    let k; try {
      if (window.tur.view !== 'tour') { const w = pick(['film', 'living', 'living', 'balcony1']), n = pick([undefined, undefined, 0, 1]); k = 'open ' + w + (n === undefined ? '' : ' at ' + n); done.push(k); if (rnd() < 0.3) document.querySelector('.pick input').value = int(4, 22); window.tur.open(w, { n }); await real(0); await step(int(1, 130)); document.body.classList.add('in'); }
      else { k = pick(likely); done.push(k); const r = await acts[k](); if (r !== undefined) done[done.length - 1] += ' ' + r; await step(int(0, rnd() < 0.3 ? 90 : 12)); }
      if (i % 6 === 5) await rest(i % 30 === 29);
    } catch (e) { bad.push(`${e.message} after ${done.slice(-7).join(' > ')} at ${(e.stack || '').split('\n').slice(1, 3).join(' ').replace(/http\S+\//g, '')}`); break; }
  }
  return { bad, rests, steps: done.length };
};

for (const id of names) { const { page, ctx, log } = await open(browser, id, site.url + 'index.html?test&q=lo'); await page.waitForFunction(() => window.tur?.ready); const r = await page.evaluate(play, { seed, count }); report(`${id.padEnd(7)} ${SCREENS[id].slice(0, 2).join('x').padEnd(10)} ${r.steps} random actions, ${r.rests} pauses checked, seed ${seed}`, [...new Set([...r.bad, ...log])]); await ctx.close(); }
await browser.close(); site.close();
