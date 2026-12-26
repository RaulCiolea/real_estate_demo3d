// The page around the tour: where it stands in its film, which words are on screen, and the wall of rooms.
import { byId } from './data.js';
import { floorY } from './tower.js';
import { url } from './assets.js';
import { t, num, onLanguage } from './i18n.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const make = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
export const metres = (f) => Math.round(floorY(f));

const DOORS = ['living', 'kitchen', 'bedroom1', 'bathroom1', 'bedroom2', 'bathroom2', 'hall', 'balcony1']; // the rooms that have a photo; the bedroom balcony has none
const WORDS = [[-1, 0.12], [0.66, 1.32], [1.7, 2.3], [2.74, 9]]; // from where to where in the film each text stays; the first one leaves before the foot of the tower comes down behind it

export function site() {
  // ---- rooms: every photo is a door. With a mouse the names stand in a list and the photo beside them follows the pointer; everywhere else the photos lie side by side
  const list = $('.doors'), doors = DOORS.map((id) => {
    const li = make('li'), b = make('button'), im = make('span', 'im'), img = Object.assign(make('img'), { loading: 'lazy', decoding: 'async', alt: '', src: url(`photos/${byId[id].ph[0]}.webp`) }), n = make('span', 'n'), m = make('span', 'm');
    b.type = 'button'; b.dataset.go = id; im.append(img); b.append(im, n, m); li.append(b); list.append(li); return { q: byId[id], li, n, m };
  });
  let wait = 0; const show = (li) => { clearTimeout(wait); for (const d of doors) d.li.classList.toggle('on', d.li === li); }; show(doors[0].li);
  list.addEventListener('pointerover', (e) => { const li = e.target.closest('li'); clearTimeout(wait); if (li && e.pointerType === 'mouse' && !li.classList.contains('on')) wait = setTimeout(show, 90, li); }); // a pointer on its way to the photo crosses other names
  list.addEventListener('pointerleave', () => clearTimeout(wait)); list.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) show(e.target.closest('li')); });
  const words = () => { for (const { q, n, m } of doors) { n.textContent = t(q.id); m.textContent = q.id === 'kitchen' ? t('withLiving') : `${num(q.area)} m²`; } }; onLanguage(words); words();

  // ---- the film of the page: 0 to 3 along its first section, 4 where it ends; `hidden` while the rooms cover the scene
  const story = $('.story'), frame = $('.frame'), rooms = $('.rooms'), foot = $('footer'), shade = $('.shade'), gl = $('#gl'), says = $$('.frame .say'), root = document.body.classList, bar = $('.bar'), cta = $('.bar .btn'); let L = null;
  // the button of the header is there while no other one is on screen; the last words go before the page carries them over the plan
  const head = () => { root.toggle('past', scrollY > L.len * 0.1 && scrollY < L.foot - 110); frame.classList.toggle('left', scrollY > L.len + innerHeight * 0.07); };
  const free = () => { const e = says[3], side = e.offsetWidth < innerWidth * 0.6 && innerWidth > innerHeight; return { l: side ? e.offsetLeft + e.offsetWidth : 0, b: side ? 0 : gl.offsetTop + gl.offsetHeight - e.offsetTop, m: side ? 32 : 14 }; }; // what the words about the apartment leave to its plan
  const measure = () => { const y = scrollY, b = rooms.getBoundingClientRect(); L = { len: Math.max(1, story.offsetHeight - frame.offsetHeight), end: b.top + y - bar.offsetHeight, last: b.bottom + y - innerHeight, foot: foot.getBoundingClientRect().top + y - innerHeight, size: foot.offsetHeight, room: free() }; bar.style.setProperty('--cta', (cta.offsetWidth ? cta.offsetWidth + 16 : 0) + 'px'); head(); };
  const place = () => { const y = scrollY; return { to: y > (L.end + L.last) / 2 ? 4 : Math.min(3, Math.max(0, (3 * y) / L.len)), hidden: y >= L.end && y <= L.last, end: Math.min(1, Math.max(0, (y - L.foot) / L.size)) }; };
  const say = (at) => { says.forEach((e, i) => e.classList.toggle('on', at > WORDS[i][0] && at < WORDS[i][1])); shade.classList.toggle('off', at > 2.55 && at < 3.5); }; // the plan stands on black, nothing of it goes dark
  addEventListener('scroll', head, { passive: true }); addEventListener('resize', measure); new ResizeObserver(measure).observe($('#site')); onLanguage(() => requestAnimationFrame(measure)); measure();
  return { place, say, room: () => L.room };
}
