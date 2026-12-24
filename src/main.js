// Joins the page and the tour: starts the 3D scene, loads it in two steps, opens and closes the tour.
import { Engine } from './engine.js';
import { Tour, TOP } from './tour.js';
import { FLOOR0 } from './tower.js';
import { Ui } from './ui.js';
import { site } from './site.js';
import { glass } from './glass.js';
import { byId } from './data.js';
import { url } from './assets.js';
import { t, language, setLanguage, onLanguage } from './i18n.js';

const $ = (s) => document.querySelector(s), body = document.body, canvas = $('#gl'), Q = new URLSearchParams(location.search), H = new URLSearchParams(location.hash.slice(1));
const media = (q) => matchMedia(q), coarse = media('(pointer: coarse)').matches, calm = media('(prefers-reduced-motion: reduce)').matches, tall = media('(max-aspect-ratio: 1/1)'), TEST = Q.has('test');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), load = $('.hero-load');

// ---------- words
let saved = null; try { saved = localStorage.getItem('lang'); } catch { /* private window */ }
$('.lang').addEventListener('click', () => setLanguage(language() === 'ro' ? 'en' : 'ro')); onLanguage((l) => { $('.lang').textContent = l === 'ro' ? 'EN' : 'RO'; });

// ---------- can this browser draw the scene, and how well?
const probe = () => { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return null; const o = { tex: g.getParameter(g.MAX_TEXTURE_SIZE) }; g.getExtension('WEBGL_lose_context')?.loseContext(); return o; };
const gpu = probe(), hi = Q.get('q') === 'hi' || (Q.get('q') !== 'lo' && !coarse && (navigator.deviceMemory || 8) >= 4 && (gpu?.tex || 0) >= 8192);
let E, T, ui, view = 'site', dead = '';
const page = site({ tall, open: (what, o) => open(what, o), floor: (f) => T?.setFloor(f) });
const fail = (k) => { dead = k; load.textContent = t(k); body.classList.add('flat'); const im = new Image(); im.className = 'still'; im.alt = ''; im.src = url('stills/tower.webp'); canvas.after(im); if (view === 'tour') close(); };

// ---------- size: the sharpness follows what the graphics card can keep up with
const MAX = Math.min(devicePixelRatio || 1, hi ? 2 : 1.8); const START = Math.min(MAX, hi ? 2 : 1.5, Math.max(1, Math.sqrt(3.6e6 / Math.max(1, innerWidth * innerHeight)))); // a full Retina picture is more than most laptops can redraw sixty times a second
let dpr = START, top = MAX, rose = 0, gaps = [], prev = 0, calmDown = 0;
const fit = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (w && h) { T.resize(w, h, dpr); T.wake(6); if (!TEST) T.frame(performance.now()); } };
function adapt(now, drew) { // called after every frame; only frames that follow each other closely count
  const gap = now - prev; prev = now; if (!drew || !T.hot || document.hidden) { gaps.length = 0; return; } if (gap > 400) return; gaps.push(gap); if (gaps.length < 30) return; const s = [...gaps].sort((a, b) => a - b), m = s[15], q = s[23]; gaps.length = 0; if (now < calmDown) return; // m: the usual frame, q: one in five takes longer than this
  const next = m > 26 ? Math.max(0.6, dpr * (m > 45 ? 0.72 : 0.85)) : q > 26 ? Math.min(dpr, Math.max(1, dpr * 0.88)) : m < 14 && q < 18 && dpr < top ? Math.min(top, dpr * 1.12) : dpr;
  if (Math.abs(next - dpr) > 0.04) { const up = next > dpr; if (up) rose = now; else { if (now - rose < 20000) top = next; /* that was one step too many: do not try it again */ body.classList.remove('lens'); } calmDown = now + (up ? 9000 : 1500); dpr = next; fit(); }
}

// ---------- loading: first the tower, then the city and the apartment
let part = 0, ready = null, asked = false; const STEPS = 62, wait = (on) => ui.wait(on ? part : null);
function progress(n = 1) { part = Math.min(0.99, part + n / STEPS); if (view === 'site') load.textContent = t('load', Math.round(part * 100)); else if (asked) wait(true); if (E.city.alone) { E.city.U.rise.value = part < 0.99 ? 6 + part * 72 : 1e4; T.wake(2); } }
const all = () => ready ||= (async () => { progress(0.5); await E.loadAll((n) => progress(n)); E.setLight(T.S.n, true); T.studio(); await E.warm(); part = 1; E.city.U.rise.value = 1e4; load.textContent = ''; T.wake(3); })();
const lowData = () => { const c = navigator.connection; return !!c && (c.saveData || /2g|3g/.test(c.effectiveType || '')); };

// ---------- into the tour and back
let from = null, opening = false;
const still = (on) => { for (const e of [$('#site'), $('.hero-front')]) e.inert = on; $('#ui').inert = !on; };
async function open(what, { n, jump } = {}) {
  if (opening) return; if (dead) return scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); // the reason stands under the title
  opening = true; from = document.activeElement; const el = $('.pick input'); if (what !== 'film' || scrollY > innerHeight) T.setFloor(jump ? T.S.floor : +el.value);
  view = body.dataset.view = 'tour'; still(true); $('.lang').blur(); canvas.focus({ preventScroll: true }); try { if (!history.state?.tour) history.pushState({ tour: 1 }, ''); } catch { /* sandboxed page */ }
  if (part < 1) { asked = true; wait(true); try { await all(); } catch (e) { return broken(e); } asked = false; wait(false); }
  if (view !== 'tour') { opening = false; return; } if (n !== undefined) T.setLight(n, true); setTimeout(() => { if (view === 'tour') body.classList.add('in'); }, 900); opening = false; if (jump) { body.classList.add('in'); T.jump(what); } else T.start(what);
}
async function close() {
  if (view === 'site') return; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); ui.sheet(null); ui.hint(null); wait(false); body.classList.remove('in', 'drag', 'point'); const p = dead ? null : T.leave(); view = 'gone'; setTimeout(() => { view = body.dataset.view = 'site'; still(false); page.level(T ? T.S.floor : 18); (from?.isConnected ? from : canvas).focus?.({ preventScroll: true }); }, calm || !p ? 0 : 300); await p;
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
  E = new Engine(canvas, { hi }); E.spread = !TEST; T = new Tour(E, canvas, { coarse, calm, test: TEST }); ui = new Ui(T, { leave, coarse }); if (saved === 'en') setLanguage('en'); else ui.words();
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('lost'); }); T.on('state', link); T.on('light', link); T.on('mode', () => { E.live = hi || !/^(living|kitchen|hall|bed|bath)/.test(T.S.room); }); T.on('room', (r) => { E.live = hi || r.startsWith('balcony'); });
  const f = parseInt(H.get('etaj')), n = H.has('ora') ? clamp(+H.get('ora') / 100 || 0, 0, 1) : 0.58, to = target(); T.S.floor = clamp(f || 18, FLOOR0, TOP); page.level(T.S.floor); ui.floor();
  new ResizeObserver(fit).observe(canvas); fit(); addEventListener('pointermove', (e) => { if (view === 'site' && e.pointerType === 'mouse') { T.hero.gx = (e.clientX / innerWidth) * 2 - 1; T.hero.gy = 1 - (e.clientY / innerHeight) * 2; } }, { passive: true });
  if (to || H.has('tur')) { view = body.dataset.view = 'tour'; still(true); body.classList.add('in'); }
  try { await E.loadTower(); } catch (e) { return broken(e); } E.setFloor(T.S.floor); E.setLight(0.58, true); T.studio(); E.city.U.rise.value = 6; T.heroOn = true; body.classList.add('lit'); T.wake(6); if (!TEST) requestAnimationFrame(loop);
  if (to || H.has('tur')) { view = 'site'; return open(to || 'film', { n, jump: !!to }); }
  if (Q.has('wait') || (coarse && lowData())) { load.textContent = ''; return; } setTimeout(() => all().catch(broken), 60);
}
function loop(now) {
  if (dead) return; requestAnimationFrame(loop); if (view === 'site' && scrollY > innerHeight * 1.02) { prev = now; return; } adapt(now, T.frame(now));
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b && !b.closest('#ui')) open(b.dataset.go); });
glass($('.dock')); start();
if (TEST) window.tur = { get E() { return E; }, get T() { return T; }, get ui() { return ui; }, get ready() { return part === 1; }, get view() { return view; }, open, close, async adv(ms, draw = true) { T.paint = false; for (let k = 0; k < ms; k += 40) { T.vt += 40; T.frame(T.vt); for (let i = 0; i < 5; i++) await 0; } if (draw) this.pic(); }, pic() { E.w = T.S.mode === 'site' || !T.inApt ? 0 : E.w; let n = 0; while (E.apt.dirty?.size && T.S.mode !== 'site' && (T.inApt || T.S.mode === 'plan') && n++ < 12) T.draw(); T.draw(); E.r.getContext().finish(); } };
