// Joins the page and the tour: starts the 3D scene, loads it in two steps, opens and closes the tour.
import { Engine } from './engine.js';
import { Tour, TOP } from './tour.js';
import { FLOOR0 } from './tower.js';
import { Ui } from './ui.js';
import { site } from './site.js';
import { byId } from './data.js';
import { url } from './assets.js';
import { Pace, limits } from './pace.js';
import { meter } from './meter.js';
import { t, chosen, setLanguage, switchLanguage, onLanguage } from './i18n.js';

const $ = (s) => document.querySelector(s), body = document.body, canvas = $('#gl'), Q = new URLSearchParams(location.search), H = new URLSearchParams(location.hash.slice(1));
const media = (q) => matchMedia(q), coarse = media('(pointer: coarse)').matches, calm = media('(prefers-reduced-motion: reduce)').matches, LIVE = Q.get('test') === 'live', TEST = Q.has('test') && !LIVE; // ?test: time moves only when a test says so; ?test=live: everything as usual, but open to a test
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), load = $('.hero-load');

// ---------- words
$('.lang').addEventListener('click', switchLanguage); onLanguage((l) => { $('.lang').textContent = l === 'ro' ? 'EN' : 'RO'; tell(); });

// ---------- can this browser draw the scene, and how well?
const probe = () => { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return null; const o = { tex: g.getParameter(g.MAX_TEXTURE_SIZE) }; g.getExtension('WEBGL_lose_context')?.loseContext(); return o; };
const gpu = probe(), hi = Q.get('q') === 'hi' || (Q.get('q') !== 'lo' && !coarse && (navigator.deviceMemory || 8) >= 4 && (gpu?.tex || 0) >= 8192);
let E, T, ui, view = 'site', dead = '', part = 0, first = 0, /* shares of everything and of the city that are loaded */ idle = false;
const page = site();
// what is still loading, and then the way on. The film of the page can be wound as soon as the city stands; only its last picture needs the apartment
const tell = () => { const held = T?.town && T.story.held, go = (T?.town || idle) && !held; load.textContent = dead ? t(dead) : go ? t('scroll') : held ? t('load', Math.round(part * 100)) : t('scene', Math.round(first * 100)); body.classList.toggle('done', go && !dead); };
const fail = (k) => { dead = k; tell(); body.classList.add('flat'); const im = new Image(); im.className = 'still'; im.alt = ''; im.src = url('photos/living_1.webp'); canvas.after(im); if (view === 'tour') close(); };

// ---------- size: the canvas has the sharpness of the screen, the scene on it is drawn with as many pixels as the graphics card can keep up with (pace.js)
const sizes = limits(devicePixelRatio || 1, coarse ? (Math.min(innerWidth, innerHeight) < 600 ? 'phone' : 'tablet') : hi ? 'strong' : 'plain'), pace = new Pace(sizes, { set: (k) => { E.sharp(k / sizes.most); T.wake(2); }, lean: hi && !TEST ? (on) => { E.thrift = on; } : null, fixed: TEST }); let count = null;
const fit = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (w && h) { T.hero.free = $('.hero').offsetTop - canvas.offsetTop; T.resize(w, h, sizes.canvas, pace.k / sizes.most, sizes.most / sizes.canvas); T.wake(6); if (!TEST) T.frame(performance.now()); } };
const kind = () => (view === 'site' && E.city.alone ? 'page' : T.S.mode === 'plan' || E.apt.cut ? 'plan' : E.isIn ? 'in' : 'out');

// ---------- loading: first the tower, then the city, then the apartment
let ready = null, asked = false; const STEPS = 38, /* 35 files and buildings, the rest is for the graphics card */ wait = (on) => ui.wait(on ? part : null);
function progress(n = 1, town = 0) { part = Math.min(0.99, part + n / STEPS); first = Math.min(0.99, first + town); tell(); if (view !== 'site' && asked) wait(true); if (!T.town) lines(6 + first * 72); }
// the lines of the tower light up floor by floor while the city loads; the line of the eighteenth floor then runs on over the page
const lines = (h) => { E.city.U.rise.value = h; if (E.city.alone && !T.rev) E.setStudio(0); T.wake(2); };
const all = () => ready ||= (async () => {
  progress(0.5, 0.06); await E.loadTown((n = 1) => progress(n, n / 10), (n) => progress(n)); E.setLight(T.S.n, true); T.studio(); T.town = true; lines(1e4); tell(); T.wake(3);
  await E.loadHome(T.S.n); await T.prepare(); part = 1; T.ready = true; tell(); T.wake(3);
})();
const lowData = () => { const c = navigator.connection; return !!c && (c.saveData || /2g|3g/.test(c.effectiveType || '')); };

// ---------- into the tour and back
let from = null, wish = null; /* what somebody has asked for and is not there yet */
const still = (on) => { for (const e of [$('#site'), $('.bar')]) e.inert = on; $('#ui').inert = !on; };
async function open(what, { n, jump } = {}) {
  if (dead) return scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); /* the reason stands under the title */ const again = !!wish; if (again && view === 'tour') return;
  wish = { what, n, jump }; from = document.activeElement;
  view = body.dataset.view = 'tour'; still(true); $('.lang').blur(); canvas.focus({ preventScroll: true }); try { if (!history.state?.tour) history.pushState({ tour: 1 }, ''); } catch { /* sandboxed page */ }
  asked = true; if (part < 1) wait(true); if (again) return; // closed while it was still being prepared, and asked for again: the first call goes on with the new wish
  if (part < 1) { try { await all(); } catch (e) { return broken(e); } if (view === 'tour') wait(false); }
  while (view === 'tour') { // the tour begins at the tower on black; for another hour the reflections are taken before the flight, not during it. Somebody may close it meanwhile, and come back
    await T.out; /* the visit before this one may still be closing */ if (view !== 'tour') break; ({ what, n, jump } = wish); if (n !== undefined && Math.abs(n - T.S.n) > 0.001) T.setLight(n, true);
    if (jump) break; await T.rewind(page.place().hidden); await T.prepare(); if (!T.out && !T.story.away && wish.what === what) break;
  }
  wish = null; asked = false; if (view !== 'tour') return; setTimeout(() => { if (view === 'tour') body.classList.add('in'); }, 900); if (jump) { body.classList.add('in'); T.jump(what); } else T.start(what);
}
async function close() {
  if (view !== 'tour') return; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); ui.sheet(null); ui.hint(null); wait(false); asked = false; body.classList.remove('in', 'drag', 'point'); const p = dead ? null : T.leave(); view = 'gone'; setTimeout(() => { view = body.dataset.view = 'site'; still(false); (from?.isConnected ? from : canvas).focus?.({ preventScroll: true }); }, calm || !p ? 0 : 300); await p;
}
const leave = () => { if (history.state?.tour) history.back(); else close(); };
addEventListener('popstate', () => { if (view === 'tour' && !history.state?.tour) close(); });
const broken = (e) => { console.error(e); wish = null; fail(location.protocol === 'file:' && !window.__EMBED ? 'loadFile' : 'loadFail'); };

// links that open the tour at a place: #etaj=18&ora=58&camera=living, #etaj=12&plan, #tur
let writing = 0; const link = () => { clearTimeout(writing); if (view !== 'tour') return; writing = setTimeout(() => { if (view !== 'tour' || T.S.busy) return; const S = T.S, m = S.mode, k = m === 'walk' || m === 'compare' ? '&camera=' + S.room : m === 'plan' ? '&plan' : m === 'city' ? '&oras' : m === 'tower' ? '&turn' : m === 'film' ? '&tur' : ''; try { history.replaceState(history.state, '', `#etaj=${S.floor}&ora=${Math.round(S.n * 100)}${k}`); } catch { /* sandboxed page */ } }, 500); };
const target = () => (byId[H.get('camera')] ? H.get('camera') : H.has('plan') ? 'plan' : H.has('oras') ? 'city' : H.has('turn') ? 'tower' : null);

// ---------- start
async function start() {
  if (!gpu) { fail('noGl'); setLanguage(chosen()); return; }
  E = new Engine(canvas, { hi }); E.low = sizes.start / sizes.most; E.whole = E.city.whole = TEST; if (Q.has('fps')) count = meter(E, () => ({ k: pace.k, screen: devicePixelRatio, half: pace.half, thrift: E.thrift })); T = new Tour(E, canvas, { coarse, calm, test: TEST }); ui = new Ui(T, { leave, coarse }); if (chosen() === 'ro') setLanguage('ro'); else ui.words(); tell();
  // While the picture of the page moves, the preparation gives way. Whoever has asked for the tour waits for nothing else
  E.moving = () => T.town && !asked && !under && !TEST && !document.hidden && !T.story.still;
  E.breathe = (ms = 0) => new Promise((go) => { const end = performance.now() + ms, look = () => { if (!E.moving()) go(); else if (performance.now() < end) setTimeout(look, 30); else requestAnimationFrame(() => setTimeout(go, 0)); }; setTimeout(look, 0); }); addEventListener('scroll', () => { if (part < 1) tell(); }, { passive: true });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('lost'); }); T.on('state', link); T.on('light', link);
  T.story.place = page.place; T.story.room = page.room; T.on('page', page.say); { const e = $('.ray'); T.on('line', (q) => { e.classList.toggle('on', !!q); if (q) { e.style.transform = `translateY(${(q[1] + canvas.offsetTop).toFixed(1)}px)`; e.style.width = (q[0] - e.offsetLeft).toFixed(1) + 'px'; } }); } T.on('mode', () => { E.live = hi || !/^(living|kitchen|hall|bed|bath)/.test(T.S.room); }); T.on('room', (r) => { E.live = hi || r.startsWith('balcony'); });
  const f = parseInt(H.get('etaj')), n = H.has('ora') ? clamp(+H.get('ora') / 100 || 0, 0, 1) : 0.58, to = target(); T.S.floor = clamp(f || 18, FLOOR0, TOP); ui.floor();
  { const o = new ResizeObserver(fit); o.observe(canvas); o.observe($('.hero')); } fit(); addEventListener('pointermove', (e) => { if (view === 'site' && e.pointerType === 'mouse') { T.hero.gx = (e.clientX / innerWidth) * 2 - 1; T.hero.gy = 1 - (e.clientY / innerHeight) * 2; } }, { passive: true });
  if (to || H.has('tur')) { view = body.dataset.view = 'tour'; still(true); body.classList.add('in'); }
  try { await E.loadTower(); } catch (e) { return broken(e); } E.setFloor(T.S.floor); E.setLight(0.58, true); E.city.U.rise.value = 6; T.studio(); T.heroOn = true; body.classList.add('lit'); T.wake(6); if (!TEST) requestAnimationFrame(loop);
  if (to || H.has('tur')) { view = 'site'; return open(to || 'film', { n, jump: !!to }); }
  if (Q.has('wait') || (coarse && lowData())) { idle = true; tell(); lines(1e4); if (!Q.has('wait')) addEventListener('scroll', () => { idle = false; tell(); all().catch(broken); }, { once: true, passive: true }); return; } /* on a slow line the city waits until someone scrolls towards it */ setTimeout(() => all().catch(broken), 60);
}
// behind the rooms of the page nothing is drawn, except for the two pictures in which the scene changes to what the reader sees next
// A graphics card that is slow gives half of its time to the preparation while the picture rests, and most of it while somebody waits for the tour
let next = 0; const share = (from) => { E.reach(E.flag(), true).then(() => { const end = performance.now(), ms = end - from; next = asked ? end + ms * 3 : ms > 40 ? end + ms : 0; }); };
let left = 0, was = -1, under = false; const covered = () => { const p = page.place(); under = p.hidden; if (!p.hidden) { was = -1; return false; } if (p.to !== was) { was = p.to; left = 2; } return left-- <= 0; };
function loop(now) {
  if (dead) return; requestAnimationFrame(loop); if (pace.skip(now, coarse)) return; if (view === 'site' && !T.anims.size && covered()) return pace.pause(now);
  if (part < 1 && now < next && (asked || T.story.still)) return pace.pause(now);
  const t0 = performance.now(), drew = T.frame(now); if (drew && part < 1) share(t0); pace.to(kind()); pace.see(now, drew, drew && T.hot && part === 1 && !document.hidden); T.easy = pace.easy; count?.tick(now, drew); // what is late while the page still loads says nothing about the graphics card
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b && !b.closest('#ui')) open(b.dataset.go); });
start();
if (TEST || LIVE) window.tur = { get E() { return E; }, get T() { return T; }, get ui() { return ui; }, get ready() { return part === 1; }, get view() { return view; }, get pace() { return pace; }, get count() { return count; }, open, close, async adv(ms, draw = true) { T.paint = false; for (let k = 0; k < ms; k += 40) { T.vt += 40; T.frame(T.vt); for (let i = 0; i < 5; i++) await 0; } if (draw) this.pic(); }, pic() { E.w = T.S.mode === 'site' || !T.inApt ? 0 : E.w; let n = 0; while (E.apt.dirty?.size && T.S.mode !== 'site' && (T.inApt || T.S.mode === 'plan') && n++ < 12) T.draw(); T.draw(); E.r.getContext().finish(); } };
