// Joins the page and the tour: starts the 3D scene, loads it in two steps, opens and closes the tour.
import { Engine } from './engine.js';
import { Tour, TOP } from './tour.js';
import { FLOOR0 } from './tower.js';
import { Ui } from './ui.js';
import { site } from './site.js';
import { byId } from './data.js';
import { url } from './assets.js';
import { meter } from './meter.js';
import { t, language, setLanguage, onLanguage } from './i18n.js';

const $ = (s) => document.querySelector(s), body = document.body, canvas = $('#gl'), Q = new URLSearchParams(location.search), H = new URLSearchParams(location.hash.slice(1));
const media = (q) => matchMedia(q), coarse = media('(pointer: coarse)').matches, calm = media('(prefers-reduced-motion: reduce)').matches, LIVE = Q.get('test') === 'live', TEST = Q.has('test') && !LIVE; // ?test: time moves only when a test says so; ?test=live: everything as usual, but open to a test
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), load = $('.hero-load');

// ---------- words
let saved = null; try { saved = localStorage.getItem('lang'); } catch { /* private window */ }
$('.lang').addEventListener('click', () => setLanguage(language() === 'ro' ? 'en' : 'ro')); onLanguage((l) => { $('.lang').textContent = l === 'ro' ? 'EN' : 'RO'; tell(); });

// ---------- can this browser draw the scene, and how well?
const probe = () => { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return null; const o = { tex: g.getParameter(g.MAX_TEXTURE_SIZE) }; g.getExtension('WEBGL_lose_context')?.loseContext(); return o; };
const gpu = probe(), hi = Q.get('q') === 'hi' || (Q.get('q') !== 'lo' && !coarse && (navigator.deviceMemory || 8) >= 4 && (gpu?.tex || 0) >= 8192);
let E, T, ui, view = 'site', dead = '', part = 0, idle = false;
const page = site();
const tell = () => { const go = part === 1 || idle; load.textContent = dead ? t(dead) : go ? t('scroll') : t('load', Math.round(part * 100)); body.classList.toggle('done', go && !dead); }; // what is still loading, and then the way on
const fail = (k) => { dead = k; tell(); body.classList.add('flat'); const im = new Image(); im.className = 'still'; im.alt = ''; im.src = url('photos/living_1.webp'); canvas.after(im); if (view === 'tour') close(); };

// ---------- size: the canvas keeps its sharpness, the scene is drawn with a share k of it, and k follows what the graphics card can keep up with
// Page, rooms, outside and plan cost the card different amounts, so each kind of place keeps its own state. Indoors a laptop starts with the lighter picture (E.thrift)
const MAX = Math.min(devicePixelRatio || 1, hi ? 2 : 1.8), share = (x) => Math.min(1, x / MAX), START = share(hi ? 1.6 : 1.4), LOW = share(hi ? 1 : 0.85), LEAST = share(0.7), kinds = {};
const pace = (kind) => kinds[kind] ||= { kind, k: TEST ? 1 : START, thrift: !TEST && hi && kind === 'in', least: LOW, half: false, good: 0, slow: 0, vain: 0, before: 0, patience: 6, raised: -1e9, again: 0, delay: 20000, kept: 0, later: 0, pause: 30000 }; let s = pace('page'), gaps = [], prev = 0, flow = false, count = null;
const fit = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (w && h) { T.hero.free = $('.hero').offsetTop - canvas.offsetTop; T.resize(w, h, MAX, s.k); T.wake(6); if (!TEST) T.frame(performance.now()); } };
// Called after every frame; only frames that follow each other closely count. When they come too late, in this order: less sharp, down to one pixel of the page; indoors the city behind
// the windows as a picture while the camera moves; less sharp still, but only in motion; and at last an even 30 instead of an uneven 45. Each step is taken back when there is room again
function adapt(now, drew) {
  const kind = view === 'site' && E.city.alone ? 'page' : T.S.mode === 'plan' || E.apt.cut ? 'plan' : E.isIn ? 'in' : 'out', set = (k) => { s.k = k; E.sharp(k); T.wake(2); }; if (kind !== s.kind) { s = pace(kind); s.slow = s.vain = s.before = s.good = 0; E.thrift = s.thrift; if (E.k !== s.k) set(s.k); gaps.length = 0; }
  const gap = now - prev, on = drew && T.hot && !document.hidden, first = !flow; if (drew) prev = now; flow = on; if (!on || first || gap > 1500) { gaps.length = 0; return; } /* the time since the last movement is no slow picture */
  if (gaps.push(gap) < 20 && (gaps.length < 4 || gaps.reduce((a, b) => a + b, 0) < 900)) return;
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length, worst = Math.max(...gaps), due = s.half ? 33.4 : 16.7; gaps.length = 0; T.easy = !s.half && mean < 17.6;
  if (mean > due * 1.1) { // two late pictures in twenty are too many
    s.good = 0; s.slow++; if (now - s.raised < 2500) s.patience = Math.min(64, s.patience * 2); s.vain = s.before && mean > s.before * 0.95 ? s.vain + 1 : 0; s.before = mean;
    if (s.k > s.least + 0.01 && s.vain < 3) return set(Math.max(s.least, s.k * clamp(Math.sqrt((due * 0.95) / mean), 0.75, 0.93)));
    if (s.slow < 3 || part < 1) return; s.slow = s.vain = s.before = 0; // one stumble, or the work of loading, is no reason for the bigger steps
    if (hi && kind === 'in' && !s.thrift) { s.thrift = E.thrift = true; s.later = now + s.pause; s.pause *= 3; } else if (s.least > LEAST) s.least = LEAST; else if (!s.half) { s.half = true; s.again = now + s.delay; s.delay *= 2; if (s.kept > s.k) set(s.kept); }
  } else {
    s.before = s.vain = s.kept = s.slow = 0; s.good = mean < due * 1.05 && worst < due * 1.7 ? s.good + 1 : 0;
    if (s.half && s.good && now > s.again) { s.half = false; s.good = 0; s.slow = 2; s.kept = s.k; if (s.k > s.least) set(s.least); } // what was in the way may be over: one short look at the full rate, each time after a longer wait
    else if (s.good < s.patience) return; else if (s.k < (kind === 'page' ? START : 1)) { s.good = 0; s.raised = now; set(Math.min(1, s.k * 1.08)); }
    else if (s.thrift && !s.half && now > s.later) { s.good = 0; s.raised = now; s.thrift = E.thrift = false; }
  }
}

// ---------- loading: first the tower, then the city and the apartment
let ready = null, asked = false; const STEPS = 38, /* 35 files and buildings, the rest is for the graphics card */ wait = (on) => ui.wait(on ? part : null);
function progress(n = 1) { part = Math.min(0.99, part + n / STEPS); tell(); if (view !== 'site' && asked) wait(true); if (E.city.alone) lines(part < 0.99 ? 6 + part * 72 : 1e4); }
// the lines of the tower light up floor by floor while the apartment loads; the line of the eighteenth floor then runs on over the page
const lines = (h) => { E.city.U.rise.value = h; if (E.city.alone && !T.rev) E.setStudio(0); T.wake(2); };
const all = () => ready ||= (async () => { progress(0.5); await E.loadAll((n) => progress(n)); E.setLight(T.S.n, true); T.studio(); await E.warm(); await E.rehearse(); await T.prepare(); part = 1; T.ready = true; lines(1e4); tell(); T.wake(3); })();
const lowData = () => { const c = navigator.connection; return !!c && (c.saveData || /2g|3g/.test(c.effectiveType || '')); };

// ---------- into the tour and back
let from = null, opening = false;
const still = (on) => { for (const e of [$('#site'), $('.bar')]) e.inert = on; $('#ui').inert = !on; };
async function open(what, { n, jump } = {}) {
  if (opening) return; if (dead) return scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); // the reason stands under the title
  opening = true; from = document.activeElement; const { hidden } = page.place();
  view = body.dataset.view = 'tour'; still(true); $('.lang').blur(); canvas.focus({ preventScroll: true }); try { if (!history.state?.tour) history.pushState({ tour: 1 }, ''); } catch { /* sandboxed page */ }
  if (part < 1) { asked = true; wait(true); try { await all(); } catch (e) { return broken(e); } asked = false; wait(false); }
  await T.out; /* the visit before this one may still be closing */ if (n !== undefined && Math.abs(n - T.S.n) > 0.001) T.setLight(n, true); if (!jump) { await T.rewind(hidden); await T.prepare(); } // the tour begins at the tower on black; for another hour the reflections are taken before the flight, not during it
  if (view !== 'tour') { opening = false; return; } setTimeout(() => { if (view === 'tour') body.classList.add('in'); }, 900); opening = false; if (jump) { body.classList.add('in'); T.jump(what); } else T.start(what);
}
async function close() {
  if (view !== 'tour') return; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); ui.sheet(null); ui.hint(null); wait(false); body.classList.remove('in', 'drag', 'point'); const p = dead ? null : T.leave(); view = 'gone'; setTimeout(() => { view = body.dataset.view = 'site'; still(false); (from?.isConnected ? from : canvas).focus?.({ preventScroll: true }); }, calm || !p ? 0 : 300); await p;
}
const leave = () => { if (history.state?.tour) history.back(); else close(); };
addEventListener('popstate', () => { if (view === 'tour' && !history.state?.tour) close(); });
const broken = (e) => { console.error(e); opening = false; fail(location.protocol === 'file:' && !window.__EMBED ? 'loadFile' : 'loadFail'); };

// links that open the tour at a place: #etaj=18&ora=58&camera=living, #etaj=12&plan, #tur
let writing = 0; const link = () => { clearTimeout(writing); if (view !== 'tour') return; writing = setTimeout(() => { if (view !== 'tour' || T.S.busy) return; const S = T.S, m = S.mode, k = m === 'walk' || m === 'compare' ? '&camera=' + S.room : m === 'plan' ? '&plan' : m === 'city' ? '&oras' : m === 'tower' ? '&turn' : m === 'film' ? '&tur' : ''; try { history.replaceState(history.state, '', `#etaj=${S.floor}&ora=${Math.round(S.n * 100)}${k}`); } catch { /* sandboxed page */ } }, 500); };
const target = () => (byId[H.get('camera')] ? H.get('camera') : H.has('plan') ? 'plan' : H.has('oras') ? 'city' : H.has('turn') ? 'tower' : null);

// ---------- start
async function start() {
  if (!gpu) { fail('noGl'); setLanguage(saved || 'ro'); return; }
  E = new Engine(canvas, { hi }); E.low = LOW; E.whole = E.city.whole = TEST; if (Q.has('fps')) count = meter(E, () => ({ k: s.k, dpr: MAX, half: s.half, thrift: s.thrift })); T = new Tour(E, canvas, { coarse, calm, test: TEST }); ui = new Ui(T, { leave, coarse }); if (saved === 'en') setLanguage('en'); else ui.words();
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
let left = 0, was = -1; const covered = () => { const p = page.place(); if (!p.hidden) { was = -1; return false; } if (p.to !== was) { was = p.to; left = 2; } return left-- <= 0; };
function loop(now) {
  if (dead) return; requestAnimationFrame(loop); if (s.half && now - prev < 24) return; if (view === 'site' && !T.anims.size && covered()) { prev = now; return; } const drew = T.frame(now); adapt(now, drew); count?.tick(now, drew);
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b && !b.closest('#ui')) open(b.dataset.go); });
start();
if (TEST || LIVE) window.tur = { get E() { return E; }, get T() { return T; }, get ui() { return ui; }, get ready() { return part === 1; }, get view() { return view; }, get k() { return s.k; }, get pace() { return s; }, get count() { return count; }, open, close, async adv(ms, draw = true) { T.paint = false; for (let k = 0; k < ms; k += 40) { T.vt += 40; T.frame(T.vt); for (let i = 0; i < 5; i++) await 0; } if (draw) this.pic(); }, pic() { E.w = T.S.mode === 'site' || !T.inApt ? 0 : E.w; let n = 0; while (E.apt.dirty?.size && T.S.mode !== 'site' && (T.inApt || T.S.mode === 'plan') && n++ < 12) T.draw(); T.draw(); E.r.getContext().finish(); } };
