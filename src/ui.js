// The interface of the tour: dock, titles, names in the picture, small plan, sheets on phones.
import { ROOMS, byId, SHOTS } from './data.js';
import { MARKS, END } from './film.js';
import { metres } from './site.js';
import { url } from './assets.js';
import { t, num, onLanguage, language, setLanguage } from './i18n.js';
import L from './layout.json';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], body = document.body;
const STOPS = [0, 0.58, 1], HOURS = ['day', 'sunset', 'night'], SHOW = Object.keys(SHOTS).filter((n) => n !== 'kitchen_2'), LINE = ['tower', 'living', 'kitchen', 'bedroom1', 'city'];
const area = (id) => t('area', num(byId[id].area), byId[id].shared);

export class Ui {
  constructor(T, { leave, coarse }) {
    Object.assign(this, { T, leave, coarse, el: $('#ui'), told: new Set(), tag: new Map(), key: '', x: 50 }); this.how = $('#how'); this.build(); this.listen(); this.input(); onLanguage(() => this.words()); this.words();
  }
  build() {
    const r = (q, c, id) => `<rect class="${c}"${id ? ` data-go="${id}"` : ''} x="${q[0]}" y="${q[1]}" width="${(q[2] - q[0]).toFixed(3)}" height="${(q[3] - q[1]).toFixed(3)}"/>`;
    $('.u-map').innerHTML = `<svg viewBox="-7.05 -6.1 13.3 12.15">${L.rooms.map(([id, R]) => R.map((q) => r(q, 'r', id)).join('')).join('')}${L.walls.map((q) => r(q, 'w')).join('')}<g><path class="cone" d="M0 0L-1.5-2.6A3 3 0 0 1 1.5-2.6z"/><circle class="me" r=".27"/></g></svg>`; this.me = $('.u-map g');
    $('.stops').innerHTML = LINE.map((id) => { const m = MARKS.find((q) => q.id === id); return `<button type="button" data-time="${m.t}" style="left:${((m.t / END) * 100).toFixed(2)}%"></button>`; }).join('');
    $('.names.glass').innerHTML = SHOW.map((n) => `<button type="button" data-shot="${n}"></button>`).join('');
  }
  words() {
    $$('.stops button').forEach((b, i) => { b.textContent = t(LINE[i] === 'bedroom1' ? 'bedShort' : LINE[i]); }); $$('.names [data-shot]').forEach((b) => { b.textContent = b.dataset.shot === 'living_2' ? t('both') : t(b.dataset.shot.split('_')[0]); });
    $('.u-cmp .l').textContent = t('ref'); $('.u-cmp .r').textContent = t('live'); for (const [id, b] of this.tag) b.textContent = this.name(id); $('.dir span').textContent = t(this.T.flip > 0 ? 'lookA' : 'lookB'); this.key = ''; this.title(); this.floor(); this.sheet(null);
    if (!document.fullscreenEnabled) $('[data-do="full"]', this.el).hidden = true;
  }
  name(id) { return this.T.S.mode === 'film' ? t('goOn', t(id)) : t(id); }

  // ---------- what the tour tells us
  listen() {
    const T = this.T, el = this.el;
    T.on('mode', (m) => { el.dataset.mode = m; if (this.hk && this.hk !== m) this.hint(null); $('.u-end').hidden = true; $('.u-cmp').hidden = m !== 'compare'; for (const b of $$('.d-modes [data-go]')) b.setAttribute('aria-pressed', { walk: 'apartment', compare: 'apartment' }[m] === b.dataset.go || m === b.dataset.go); if (m === 'site' || m === 'compare') this.sheet(null); this.here(); if (m !== 'film') { this.hello(''); el.dataset.film = T.film ? 'held' : ''; } this.title(); if (m === 'tower' || m === 'city' || m === 'plan') this.hint(m); });
    T.on('state', () => { el.classList.toggle('busy', !!T.S.busy); this.title(); if (T.S.mode === 'compare') this.compare(); });
    T.on('room', () => { this.title(); this.here(); for (const e of $$('.u-map .r')) e.classList.toggle('on', e.dataset.go === T.S.room); });
    T.on('arrive', () => { if (T.S.mode === 'walk') this.hint('walk'); });
    T.on('light', (n) => { if (!this.sliding) $('.d-light input').value = n * 100; $$('[data-n]', el).forEach((b) => b.setAttribute('aria-pressed', Math.abs(+b.dataset.n - n) < 0.02)); });
    T.on('floor', () => this.floor()); T.on('hover', () => this.title());
    T.on('film', (F) => { const s = !F ? (T.film ? 'held' : '') : F.held ? 'held' : 'play'; el.dataset.film = s; $('[data-do="play"]', el).setAttribute('aria-label', t(s === 'play' ? 'pause' : T.film ? 'resume' : 'play')); if (F && !F.held && this.coarse === false) this.hint('film', 7000); });
    T.on('filmtime', (F) => { const p = F.t / END; if (!this.scrub) $('.d-time input').value = F.t; const e = $('.d-time'); e.style.setProperty('--k', p); $('.ring').style.setProperty('--p', (p * 100).toFixed(1)); });
    T.on('mark', (m) => { this.title(); this.hello(m.id === 'welcome' ? t('welcome', T.S.floor) : ''); $$('.stops button').forEach((b, i) => b.classList.toggle('on', LINE[i] === m.id)); $$('.u-map .r').forEach((e) => e.classList.toggle('on', e.dataset.go === T.S.room)); });
    T.on('end', () => { $('.u-end').hidden = false; }); T.on('grab', (on) => { body.classList.toggle('drag', on); if (on) { $('.u-end').hidden = true; this.sheet(null); this.hint(null); } });
    T.on('point', (on) => { if (on !== this.pt) { this.pt = on; body.classList.toggle('point', on); } }); T.on('step', () => this.hint(null)); T.on('draw', () => this.follow());
  }
  floor() { const f = this.T.S.floor; $('.d-floor b').textContent = f; this.title(); $$('[data-floor]', this.el).forEach((b) => b.setAttribute('aria-pressed', +b.dataset.floor === f)); const c = $('.u-call'); $('b', c).textContent = t('floor', f); $('span', c).textContent = t('metres', metres(f)); }
  title() {
    const T = this.T, S = T.S, m = S.mode, id = m === 'film' ? T.film?.mark?.id : null; let h = '', p = '';
    if (m === 'walk' || (m === 'film' && byId[id])) { const r = m === 'walk' ? S.room : id; h = t(r); p = area(r); } else if (m === 'tower') { const f = S.hover && S.hover !== S.floor ? S.hover : 0; h = f ? t('floor', f) : t('tower'); p = f ? t('metres', metres(f)) : t('towerSub', S.floor); } else if (m === 'plan') { h = t('plan'); p = t('planSub'); } else if (m === 'city' || id === 'city') { h = t('city'); p = t('citySub'); }
    const key = h + '|' + p; if (key === this.key) return; const e = $('.u-title'), put = () => { $('h2', e).textContent = h; $('p', e).textContent = p; e.classList.remove('swap'); }; const first = !this.key || (m === 'tower' && S.hover); this.key = key; clearTimeout(this.tt); if (first) put(); else { e.classList.add('swap'); this.tt = setTimeout(put, 170); }
  }
  hello(s) { const e = $('.u-hello'); if (s) e.textContent = s; e.classList.toggle('on', !!s); }
  hint(k, ms = 6000) { const e = $('.u-hint'); if (k && this.told.has(k)) return; clearTimeout(this.ht); this.hk = k; if (!k) return e.classList.remove('on'); this.told.add(k); const K = 'hint' + k[0].toUpperCase() + k.slice(1); this.ht = setTimeout(() => { e.textContent = t(this.coarse && k !== 'film' && k !== 'plan' ? K + 'Touch' : K); e.classList.add('on'); this.ht = setTimeout(() => e.classList.remove('on'), ms); }, 700); }
  wait(p) { const e = $('.u-hello'); if (p === null) return this.hello(''); e.classList.add('wait', 'on'); e.textContent = t('load', Math.round(p * 100)); }

  // names in the picture follow the camera
  follow() {
    const T = this.T, box = $('.u-tags'), W = T.w, H = T.h, tour = T.S.mode !== 'site', list = tour ? T.tags() : [], on = new Set(), put = []; let call = null; const film = T.S.mode === 'film';
    for (const q of list.sort((a, b) => a.d - b.d)) {
      if (q.id === 'floor') { call = q; continue; } if (!film && (q.y > H - 118 || q.y < 66)) continue; let b = this.tag.get(q.id); if (!b) { b = document.createElement('button'); b.type = 'button'; b.dataset.tag = q.id; b.textContent = this.name(q.id); box.append(b); this.tag.set(q.id, b); }
      const s = this.name(q.id), plan = T.S.mode === 'plan'; if (b.textContent !== s) b.textContent = s; b.classList.toggle('big', film); b.classList.toggle('mid', plan); const w = b.offsetWidth || 120;
      if (plan) { const x = q.x - w / 2, k = [0, -9, 9, -18, 18, -27, 27].find((d) => !put.some((o) => x < o[0] + o[2] && x + w > o[0] && Math.abs(q.y - 22 + d - o[1]) < 17)) ?? 0; put.push([x, q.y - 22 + k, w]); b.style.transform = `translate(${x.toFixed(1)}px,${(q.y - 22 + k).toFixed(1)}px)`; on.add(q.id); continue; }
      const x = Math.min(W - w - 8, Math.max(8, q.x - 18)), y = Math.min(H - (film ? 190 : 140), Math.max(film ? 90 : 60, q.y - 22)); if (put.some((o) => x < o[0] + o[2] + 8 && x + w + 8 > o[0] && Math.abs(y - o[1]) < 34)) continue; put.push([x, y, w]); b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; on.add(q.id);
    }
    for (const [id, b] of this.tag) { const v = on.has(id); if (b.classList.contains('on') !== v) { b.classList.toggle('on', v); b.tabIndex = v ? 0 : -1; } }
    const c = $('.u-call'); c.classList.toggle('on', !!call); if (call && this.coarse !== false) { const e = Math.max($('b', c).offsetWidth, $('span', c).offsetWidth) / 2 + 12; c.style.setProperty('--s', (Math.min(W - e, Math.max(e, call.x)) - call.x).toFixed(1) + 'px'); } /* on a phone the words stay on the screen */ if (call) c.style.transform = `translate(${call.x.toFixed(1)}px,${call.y.toFixed(1)}px)`;
    if (T.S.mode === 'walk') { const a = T.W; this.me.setAttribute('transform', `translate(${a.x.toFixed(2)} ${a.z.toFixed(2)}) rotate(${((-a.yaw * 180) / Math.PI).toFixed(1)})`); }
  }

  // ---------- reference image over the scene
  compare() {
    if (!this.T.rect) return;
    const T = this.T, [x, y, w, h] = T.rect, [a, b, c, d] = T.photo, f = $('.u-cmp .frame'), im = $('img', f), px = (e, o) => { for (const k in o) e.style[k] = o[k] + 'px'; }; px(f, { left: x, top: y, width: w, height: h }); f.classList.toggle('alone', y > 2); /* above and below the picture the lens would look through floor and ceiling */ px(im, { left: a, top: b, width: c, height: d }); const s = url(`photos/${T.cmp}.webp`); if (im.src !== s) im.src = s; im.alt = t('ref');
    const low = Math.max(14, 104 - (T.h - y - h)); px($('.u-cmp .l'), { left: x + 18, bottom: T.h - y - h + low }); px($('.u-cmp .r'), { right: T.w - x - w + 18, bottom: T.h - y - h + low }); $$('.names [data-shot]').forEach((b) => { const v = b.dataset.shot === T.cmp; b.setAttribute('aria-pressed', v); if (v) b.scrollIntoView({ block: 'nearest', inline: 'center' }); }); this.wipe(this.x);
  }
  wipe(v) { this.x = +v; if (!this.T.rect) return; const [x, , w] = this.T.rect; const k = Math.min(1, Math.max(0, ((v / 100) * this.T.w - x) / w)); $('.u-cmp .pic').style.clipPath = `inset(0 ${(1 - k) * 100}% 0 0)`; $('.u-cmp .bar').style.transform = `translateX(${k * w}px)`; }
  refs() { const T = this.T; if (T.S.mode === 'compare') return T.endCompare(); const q = byId[T.S.room]?.ph[0]; T.startCompare(q === 'kitchen_2' ? 'living_2' : q || 'living_2'); }

  // ---------- sheets: floors on a laptop, everything on a phone
  // an open list follows the camera, it does not close when the camera arrives
  here() { if (this.open !== 'rooms') return; const S = this.T.S; $$('.sheet [data-go]').forEach((b) => { const v = b.dataset.go; b.setAttribute('aria-pressed', S.mode === v || (S.mode === 'walk' && S.room === v)); }); }
  sheet(k) {
    const e = $('.sheet'), T = this.T, S = T.S; if (!k || this.open === k) { this.open = null; e.hidden = true; } else {
      this.open = k; const li = (go, a, b, on, c = '') => `<button type="button" data-go="${go}" aria-pressed="${!!on}" class="${c}">${a}${b ? `<small>${b}</small>` : ''}</button>`;
      if (k === 'floor') e.innerHTML = `<div class="fl">${Array.from({ length: 17 }, (_, i) => `<button type="button" data-floor="${i + 4}" aria-pressed="${i + 4 === S.floor}">${i + 4}</button>`).join('')}</div><p>${t('floorOf', S.floor, metres(S.floor))}</p>`;
      else if (k === 'rooms') e.innerHTML = `<div class="ls">${ROOMS.map((q) => li(q.id, t(q.id), q.id === 'kitchen' ? t('withLiving') : num(q.area) + ' m²', S.mode === 'walk' && S.room === q.id)).join('')}${['tower', 'city', 'plan'].map((v) => li(v, t(v), '', S.mode === v)).join('')}</div>`;
      else if (k === 'light') e.innerHTML = `<div class="three">${HOURS.map((h, i) => `<button type="button" data-n="${STOPS[i]}" aria-pressed="${Math.abs(S.n - STOPS[i]) < 0.02}">${t(h)}</button>`).join('')}</div>`;
      else e.innerHTML = `<div class="ls"><button type="button" class="w" data-do="refs">${t('refsLong')}</button><button type="button" data-do="help">${t('how')}</button><button type="button" data-do="lang">${language() === 'ro' ? 'English' : 'Română'}</button>${document.fullscreenEnabled ? `<button type="button" class="w" data-do="full">${t(document.fullscreenElement ? 'unfull' : 'full')}</button>` : ''}<button type="button" class="w" data-do="leave">${t('home')}</button></div>`;
      e.hidden = false; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = '';
    }
    this.el.classList.toggle('sheeted', !!this.open); $$('.d-tabs [data-sheet]').forEach((b) => b.setAttribute('aria-expanded', b.dataset.sheet === this.open)); $('.d-floor .now').setAttribute('aria-expanded', this.open === 'floor');
  }

  // ---------- what the visitor does
  go(what) { const T = this.T; this.sheet(null); $('.u-end').hidden = true; if (what === 'apartment') { if (T.S.mode === 'walk') return; if (T.S.mode === 'compare') return T.endCompare(); what = T.S.room || 'living'; } if (what === 'film') { T.film = null; return T.play(); } T.endCompare(); return T.start(what); }
  play() { const T = this.T; this.sheet(null); if (T.S.mode === 'film' && !T.film.held) T.hold(); else T.play(); }
  do(k) {
    const T = this.T; if (k === 'leave') return T.S.mode === 'compare' ? T.endCompare() : this.leave(); if (k === 'play') return this.play(); if (k === 'next') return T.skip(); if (k === 'less' || k === 'more') return T.setFloor(T.S.floor + (k === 'more' ? 1 : -1)); if (k === 'floors') return this.sheet('floor'); if (k === 'refs') { this.sheet(null); return this.refs(); }
    if (k === 'help') { this.sheet(null); if (T.S.mode === 'film') T.hold(); return this.how.showModal(); } if (k === 'lang') return setLanguage(language() === 'ro' ? 'en' : 'ro'); if (k === 'full') { this.sheet(null); return document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); }
  }
  input() {
    const T = this.T, el = this.el;
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-go],[data-do],[data-n],[data-sheet],[data-floor],[data-shot],[data-tag],[data-time]'); if (!b) return; const d = b.dataset; if (d.tag && e.isTrusted && performance.now() - (T.lifted ?? -1e4) < 400) return; /* the tour has dealt with it */ if (e.detail && !b.closest('.sheet')) b.blur(); /* pressed with the mouse: the keys go back to the tour */ if (d.go) this.go(d.go); else if (d.do) this.do(d.do); else if (d.n) { T.lightTo(+d.n); if (this.open === 'light') $$('.sheet [data-n]').forEach((q) => q.setAttribute('aria-pressed', q === b)); } else if (d.sheet) this.sheet(d.sheet); else if (d.floor) { T.setFloor(+d.floor); $('.sheet p').textContent = t('floorOf', T.S.floor, metres(T.S.floor)); } else if (d.shot) T.startCompare(d.shot); else if (d.tag) { if (T.S.mode === 'film') T.skip(); else this.go(d.tag); } else if (d.time) T.seek(+d.time + 0.4); });
    const tags = $('.u-tags'); tags.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-tag]'); if (b && !e.button) { e.preventDefault(); T.down(e, b); } }); tags.addEventListener('wheel', (e) => { e.preventDefault(); T.cv.dispatchEvent(new WheelEvent('wheel', e)); }, { passive: false });
    const light = $('.d-light input'); light.addEventListener('input', () => { this.sliding = true; T.setLight(light.value / 100, false); }); light.addEventListener('change', () => { this.sliding = false; const v = light.value / 100; T.lightTo(STOPS.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a))); });
    const time = $('.d-time input'); time.addEventListener('input', () => { this.scrub = true; T.seek(+time.value); }); time.addEventListener('change', () => { this.scrub = false; });
    $('.u-cmp input').addEventListener('input', (e) => this.wipe(e.target.value));
    // thumb stick
    const s = $('.u-stick'), k = $('i', s); let id = null; const move = (e) => { const b = s.getBoundingClientRect(), R = b.width / 2; let x = (e.clientX - b.left - R) / (R * 0.72), y = (e.clientY - b.top - R) / (R * 0.72); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } k.style.transform = `translate(${x * R * 0.55}px,${y * R * 0.55}px)`; T.joystick(Math.abs(x) < 0.12 ? 0 : x, Math.abs(y) < 0.12 ? 0 : y); }, up = (e) => { if (e.pointerId !== id) return; id = null; k.style.transform = ''; T.joystick(0, 0); };
    s.addEventListener('pointerdown', (e) => { id = e.pointerId; try { s.setPointerCapture(id); } catch { /* synthetic event */ } this.hint(null); move(e); }); s.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); }); s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
    // keys
    const inside = () => body.dataset.view === 'tour' && !this.how.open;
    addEventListener('keydown', (e) => {
      if (!inside() || e.ctrlKey || e.metaKey || e.altKey) return; const f = e.target, slider = f.tagName === 'INPUT', press = f.tagName === 'BUTTON'; if (e.code === 'Escape') { e.preventDefault(); if (this.open) this.sheet(null); else if (T.S.mode === 'compare') T.endCompare(); else this.leave(); return; }
      if (e.repeat) { if (/^(Key[WASDQE]|Arrow)/.test(e.code) && !slider) e.preventDefault(); return; } if (e.code === 'Space' && !press) { e.preventDefault(); return this.play(); } if (e.code === 'KeyM') return this.go(T.S.mode === 'plan' ? 'apartment' : 'plan'); if (e.code === 'KeyF') return this.do('full'); if (e.code === 'KeyL') { const i = STOPS.findIndex((v) => Math.abs(v - T.S.n) < 0.02); return T.lightTo(STOPS[(i + 1) % 3]); }
      if (!slider && T.press(e.code, true)) e.preventDefault();
    });
    addEventListener('keyup', (e) => T.press(e.code, false)); addEventListener('blur', () => { T.keysDown.clear(); T.joystick(0, 0); });
    // help
    $('#how .x').addEventListener('click', () => this.how.close()); this.how.addEventListener('click', (e) => { if (e.target === this.how) this.how.close(); });
    $('.dir .btn').addEventListener('click', () => { T.flip = -T.flip; $('.dir span').textContent = t(T.flip > 0 ? 'lookA' : 'lookB'); try { localStorage.setItem('flip', T.flip); } catch { /* private window */ } }); try { if (localStorage.getItem('flip') === '-1') T.flip = -1; } catch { /* private window */ }
  }
}
