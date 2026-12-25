// The page around the tour: pictures, lists and the few moving parts of each section.
import { ROOMS, byId } from './data.js';
import { floorY } from './tower.js';
import { url } from './assets.js';
import { t, num, onLanguage } from './i18n.js';
import PIC from './stills.json';
import PLAN from './layout.json';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const make = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
const image = () => Object.assign(make('img'), { loading: 'lazy', decoding: 'async', alt: '' });
export const metres = (f) => Math.round(floorY(f));

// the wall of rooms, three rows: columns out of twelve, height of the row
const ROW = ['min(41vw, 84svh)', 'min(32vw, 74svh)', 'min(29vw, 70svh)'];
const DOORS = [['living', 8, 0], ['kitchen', 4, 0], ['bedroom1', 5, 1], ['bathroom1', 3, 1], ['balcony1', 4, 1], ['bedroom2', 4, 2], ['hall', 4, 2], ['bathroom2', 4, 2], ['balcony2', 12, 2]]; // there is no photo of the bedroom balcony: its entry is only a line of text
const HOURS = [['day', 0, 'enterDay'], ['sunset', 0.58, 'enterSunset'], ['night', 1, 'enterNight']];
const nearest = (n) => HOURS.reduce((a, h) => (Math.abs(h[1] - n) < Math.abs(a[1] - n) ? h : a));

export function site({ open, floor, tall, calm }) {
  const photo = (n) => url(`photos/${n}.webp`); $('.home img').src = photo('living_2'); $('.last img').src = photo('balcony1_1');

  // ---- rooms
  const doors = DOORS.map(([id, w, row]) => {
    const li = make('li'), b = make('button'), im = make('span', 'im'), img = image(), n = make('span', 'n'), m = make('span', 'm');
    li.style.setProperty('--w', w); li.style.setProperty('--hh', ROW[row]); b.type = 'button'; b.dataset.go = id; if (byId[id].ph.length) { img.src = photo(byId[id].ph[0]); im.append(img); b.append(im); } b.append(n, m); if (!byId[id].ph.length) li.className = 'plain'; li.append(b); $('.doors').append(li); return { q: byId[id], n, m };
  });

  // ---- light: the hour at which the tour begins
  const pick = $('.hour input'), enter = $('.enter');
  let hour = 0.58, run = 0;
  const light = (n) => { hour = n; pick.value = n * 100; const h = nearest(n); enter.textContent = t(h[2]); $$('.ticks button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.hour === h[1])); pick.setAttribute('aria-valuetext', t(h[0])); };
  const glide = (to) => { const id = ++run, a = hour, t0 = performance.now(), ms = calm ? 1 : 260 + 500 * Math.abs(to - a); const step = (now) => { if (id !== run) return; const k = Math.min(1, (now - t0) / ms); light(a + (to - a) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); };
  pick.addEventListener('input', () => { run++; light(pick.value / 100); }); pick.addEventListener('change', () => glide(nearest(pick.value / 100)[1]));
  $('.ticks').addEventListener('click', (e) => { const b = e.target.closest('[data-hour]'); if (b) glide(+b.dataset.hour); }); enter.addEventListener('click', () => open('living', { n: nearest(hour)[1] }));

  // ---- floors: the tower as a drawing; the line of the chosen floor runs to its name
  const range = $('.pick input'), beam = $('.beam'), slab = $('.slab'), side = $('.level'), X = 120, Y = 420, W = 640, H = 760; let now = 18;
  beam.setAttribute('viewBox', `${X} ${Y} ${W} ${H}`); beam.setAttribute('preserveAspectRatio', 'xMinYMax meet'); beam.innerHTML = Object.entries(PIC.tower.floors).map(([f, q]) => `<path class="f" data-f="${f}" d="${q.d}"/>`).join('') + '<path class="on"/><line/>'; beam.addEventListener('click', (e) => { const f = +e.target.dataset?.f; if (f) { level(f); floor(f); } });
  const ray = () => { const q = PIC.tower.floors[now], a = slab.getBoundingClientRect(), b = side.getBoundingClientRect(), s = Math.min(a.width / W, a.height / H); if (!q || !s) return; const l = $('line', beam), end = b.left > a.right ? b.left - a.left - 16 : a.width; $('.on', beam).setAttribute('d', q.d); l.setAttribute('x1', q.r[0]); l.setAttribute('y1', q.r[1]); l.setAttribute('x2', X + end / s); l.setAttribute('y2', q.r[1]); };
  const level = (f) => { now = f; range.value = f; $('.high b').textContent = t('floor', f); $('.high span').textContent = t('metres', metres(f)); range.setAttribute('aria-valuetext', t('floor', f)); ray(); };
  range.addEventListener('input', () => level(+range.value)); range.addEventListener('change', () => floor(+range.value)); new ResizeObserver(ray).observe(slab);
  // ---- plan: drawn from the same measures as the 3D model, with the names on the rooms
  const box = $('.pins'), areas = $('.areas'), at = [-7.05, -6.1, 13.3, 12.15], r = ([a, b, c, d], cls, id = '') => `<rect class="${cls}" x="${a}" y="${b}" width="${c - a}" height="${d - b}"${id && ` data-go="${id}"`}/>`;
  { const s = $('.model svg'); s.setAttribute('viewBox', at.join(' ')); s.innerHTML = [[-2.1, -5.77, -1.62, -5.68], [-3.03, -2.62, -2.94, -1.66], [2.1, -1.36, 2.52, 0.56]].map((q) => r(q, 'r')).join('') /* niches that belong to no room */ + PLAN.rooms.map(([id, R]) => R.map((q) => r(q, 'r', id)).join('')).join('') + PLAN.fixtures.map((q) => r(q, 'x')).join('') + PLAN.walls.map((q) => r(q, 'w')).join(''); }
  const pin = ROOMS.map((q) => { const b = make('button'), li = make('li'), c = make('button'); b.type = c.type = 'button'; b.dataset.go = c.dataset.go = q.id; c.append(make('span'), make('span')); box.append(b); li.append(c); areas.append(li); return { q, b, c }; });
  const place = () => { const d = tall.matches ? 0.43 : 0, SPOT = { hall: [-0.3, -2.2], bathroom1: [1.12 + d, -4.42], bathroom2: [-1.32 - d, -4.42] }; for (const { q, b } of pin) { const [x, y] = SPOT[q.id] || q.mid; b.style.left = ((x - at[0]) / at[2]) * 100 + '%'; b.style.top = ((y - at[1]) / at[3]) * 100 + '%'; } }; place();
  tall.addEventListener('change', () => { place(); ray(); });

  // ---- words
  const size = (q) => (q.id === 'kitchen' ? t('withLiving') : `${num(q.area)} m²${q.shared ? ' ' + t('withKitchen') : ''}`); // the two share one area
  const words = () => {
    for (const { q, n, m } of doors) { n.textContent = t(q.id); m.textContent = size(q); }
    light(hour); level(now); $('.home img').alt = t('living'); $('.last img').alt = t('balcony1');
    for (const { q, b, c } of pin) { b.textContent = t(q.id === 'balcony2' ? 'balcony2Short' : q.id); b.setAttribute('aria-label', t(q.id)); c.firstChild.textContent = t(q.id); c.lastChild.textContent = size(q); }
  };
  onLanguage(words); words();

  // ---- header: solid once the page moves; it carries the main button only while no other one is on screen
  const top = $('.hero .go'), end = $('.last .go'), root = document.body.classList, frame = $('.bar'), cta = $('.bar .btn');
  const seen = () => { const h = innerHeight, w = cta.offsetWidth; frame.style.setProperty('--cta', (w ? w + 16 : 0) + 'px'); const a = top.getBoundingClientRect(), b = end.getBoundingClientRect(); root.toggle('down', scrollY > 24); root.toggle('past', a.bottom < 64 && (b.top > h || b.bottom < 64)); };
  addEventListener('scroll', seen, { passive: true }); addEventListener('resize', seen); onLanguage(() => requestAnimationFrame(seen)); seen();
  const menu = $('#menu'); $('.open-menu').addEventListener('click', () => menu.showModal()); menu.addEventListener('click', (e) => { if (e.target.closest('a, button')) menu.close(); });
  return { level, light };
}
