// The page around the tour: lists, pictures and the small moving parts of each section.
import { ROOMS } from './data.js';
import { floorY } from './tower.js';
import { url } from './assets.js';
import { t, num, onLanguage } from './i18n.js';
import PIC from './stills.json';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
export const metres = (f) => Math.round(floorY(f));
const VERSUS = ['kitchen_1', 'bathroom1_1', 'living_2', 'bedroom2_1'];

export function site({ open, floor, tall }) {
  const pic = (n, both) => url(`stills/${n}${both && tall.matches ? '-p' : ''}.webp`), swap = []; // pictures that have their own cut for upright screens
  const own = (img, n) => { const f = () => { img.src = pic(n, true); }; f(); swap.push(f); };
  tall.addEventListener('change', () => { for (const f of swap) f(); pins(); });

  // ---- rooms: a list of names, the picture of the active one lies over it
  const index = $('.index'), pics = $('.pics'), items = ROOMS.map((q) => {
    const li = make('li'), b = make('button'); b.type = 'button'; b.dataset.go = q.id; const n = make('span', 'n'), m = make('span', 'm'), im = make('img'); Object.assign(im, { loading: 'lazy', decoding: 'async', alt: '', src: pic('room-' + q.id) }); b.append(n, im, m); li.append(b); index.append(li);
    const big = make('img'); Object.assign(big, { loading: 'lazy', decoding: 'async', alt: '', src: pic('room-' + q.id) }); pics.append(big); return { q, li, n, m, big };
  });
  const show = (i) => items.forEach((o, k) => { o.li.classList.toggle('on', k === i); o.big.classList.toggle('on', k === i); }); show(0);
  items.forEach((o, i) => { o.li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(i); }); o.li.addEventListener('focusin', () => show(i)); });

  // ---- light: one picture cut in three, each strip another hour
  const slices = $('.slices'), hours = ['day', 'sunset', 'night'], N = [0, 0.58, 1], strips = [];
  hours.forEach((h, i) => { const im = make('img'); Object.assign(im, { loading: 'lazy', decoding: 'async', alt: '' }); own(im, 'light-' + i); slices.append(im); });
  hours.forEach((h, i) => { const b = make('button', '', '<span></span>'); b.type = 'button'; slices.append(b); strips.push(b); const on = () => { slices.dataset.on = i; };
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') on(); }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) on(); }); b.addEventListener('click', () => open('living', { n: N[i] })); });
  slices.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') delete slices.dataset.on; });

  // ---- floors: number, tower, line on the chosen floor
  const range = $('.pick input'), beam = $('.beam'), slab = $('.slab img'); slab.src = pic('tower'); beam.setAttribute('viewBox', `0 0 ${PIC.tower.w} ${PIC.tower.h}`); beam.innerHTML = '<path/><line/>';
  const level = (f) => { range.value = f; $('.digits').textContent = f; $('.high').textContent = t('metres', metres(f)); $('.pick .btn').textContent = t('seeFloor', f); const q = PIC.tower.floors[f]; if (!q) return; $('path', beam).setAttribute('d', q.d); const l = $('line', beam); l.setAttribute('x1', q.r[0]); l.setAttribute('y1', q.r[1]); l.setAttribute('x2', PIC.tower.w * 1.6); l.setAttribute('y2', q.r[1]); };
  range.addEventListener('input', () => level(+range.value)); range.addEventListener('change', () => floor(+range.value));

  // ---- reference and scene
  const wipe = $('.wipe'), A = $('.a', wipe), B = $('.b', wipe), tabs = $('.vs-tabs'), bar = $('input', wipe); let shot = VERSUS[0];
  const pair = (n) => { shot = n; A.src = pic(`vs-${n}-a`); B.src = pic(`vs-${n}-b`); $$('button', tabs).forEach((b) => b.setAttribute('aria-pressed', b.dataset.shot === n)); };
  for (const n of VERSUS) { const b = make('button'); b.type = 'button'; b.dataset.shot = n; b.addEventListener('click', () => pair(n)); tabs.append(b); } pair(shot);
  bar.addEventListener('input', () => wipe.style.setProperty('--x', bar.value + '%'));

  // ---- plan: the model without its ceiling, names on the rooms
  const box = $('.pins'), areas = $('.areas'); own($('.model img'), 'plan'); own($('.last img'), 'night');
  const pin = ROOMS.map((q) => { const b = make('button'); b.type = 'button'; b.dataset.go = q.id; box.append(b); const li = make('li', '', '<button type="button"><span></span><span></span></button>'); const c = $('button', li); c.dataset.go = q.id; areas.append(li); return { q, b, c }; });
  function pins() { const P = PIC.plan[tall.matches ? 'p' : 'l']; for (const { q, b } of pin) { const [x, y] = P[q.id] || [50, 50]; b.style.left = x + '%'; b.style.top = y + '%'; } } pins();

  // ---- words
  const size = (q) => (q.id === 'kitchen' ? t('withLiving') : `${num(q.area)} m²${q.shared ? ' ' + t('withKitchen') : ''}`); // the two share one area
  const words = () => {
    for (const o of items) { o.n.textContent = t(o.q.id); o.m.textContent = size(o.q); }
    strips.forEach((b, i) => { b.firstChild.textContent = t(hours[i]); }); level(+range.value);
    $$('button', tabs).forEach((b) => { b.textContent = t(b.dataset.shot.split('_')[0]); }); $('.wipe .l').textContent = t('ref'); $('.wipe .r').textContent = t('live');
    for (const { q, b, c } of pin) { b.textContent = t(q.id); c.firstChild.textContent = t(q.id); c.lastChild.textContent = size(q); }
    A.alt = t('ref'); B.alt = t('live');
  };
  onLanguage(words); words();

  // ---- the button that follows the visitor down the page
  const float = $('.float'), last = $('.last'), seen = () => { const h = innerHeight, on = scrollY > h * 1.15 && last.getBoundingClientRect().top > h * 0.75; float.classList.toggle('on', on); float.tabIndex = on ? 0 : -1; };
  addEventListener('scroll', seen, { passive: true }); seen();
  return { level };
}
