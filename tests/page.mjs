// Walks down the page on seven screens and in both languages and checks every place on the way: nothing overlaps, nothing is cut, nothing is too small or too pale.
// The words stand on a live picture, so their contrast is measured on that picture: against the lightest part of what lies behind each line.
//   node tests/page.mjs [screen ...]      SHOTS=folder also saves pictures of the places where the contrast is measured
import fs from 'node:fs'; import { SCREENS, launch, open, report, serve } from './lib.mjs';
const only = process.argv.slice(2), names = only.length ? only : Object.keys(SCREENS), shots = process.env.SHOTS, site = await serve(), browser = await launch();

// helpers that live in the page
const helpers = () => {
  document.head.insertAdjacentHTML('beforeend', '<style>*,*::before,*::after{transition:none!important} .blank, .blank *{color:transparent!important;text-decoration-color:transparent!important} .blank .btn{background:none!important;border-color:transparent!important}</style>');
  const $ = (s) => document.querySelector(s), top = (s) => $(s).getBoundingClientRect().top + scrollY;
  // to a place of the page: 0 to 3 along its film, or one of the sections below; the film then runs until it stands still
  window.to = async (v) => { const len = $('.story').offsetHeight - $('.frame').offsetHeight, y = typeof v === 'string' ? { rooms: top('.rooms') - $('.bar').offsetHeight, last: top('footer') - innerHeight, end: 1e6 }[v] : v < 0 ? -v : (v / 3) * len; scrollTo({ top: y, behavior: 'instant' }); await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok))); const T = tur.T, S = T.story; T.paint = false; for (let i = 0; i < 160; i++) { T.vt += 40; T.frame(T.vt); for (let k = 0; k < 4; k++) await 0; if (i > 2 && !S.cut && !T.anims.size && S.at === S.goal()) break; } T.paint = true; return S.at; };
  const seen = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (r.width <= 1 || r.height <= 1 || s.visibility === 'hidden' || r.bottom <= 0 || r.top >= innerHeight || e.closest('[hidden], dialog:not([open]), #ui, .skip')) return false; let o = 1; for (let p = e; p; p = p.parentElement) o *= +getComputedStyle(p).opacity; return o > 0.05; };
  const name = (e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : ''} "${(e.textContent || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 34)}"`, up = (e, f) => { for (let p = e; p; p = p.parentElement) if (f(getComputedStyle(p), p)) return p; return null; };
  const rgb = (c) => { const m = c.match(/[\d.]+/g).map(Number); return m.length < 4 ? [...m, 1] : m; }, lin = Array.from({ length: 256 }, (_, v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), lum = (r, g, b) => 0.2126 * lin[r | 0] + 0.7152 * lin[g | 0] + 0.0722 * lin[b | 0], ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  window.look = (touch) => {
    const bad = [], W = document.documentElement.clientWidth, texts = [], scene = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    if (document.scrollingElement.scrollWidth > W) bad.push(`page is wider than the screen: ${document.scrollingElement.scrollWidth} > ${W}`);
    // every piece of text as the browser drew it
    for (let n; (n = walk.nextNode());) {
      const e = n.parentElement; if (!n.data.trim() || /SCRIPT|STYLE|OPTION/.test(e.tagName) || !seen(e)) continue; const g = document.createRange(), s = getComputedStyle(e), size = parseFloat(s.fontSize), side = !!up(e, (q) => /auto|scroll/.test(q.overflowX)), flat = up(e, (q) => rgb(q.backgroundColor)[3] > 0.98), ink = rgb(s.color); g.selectNodeContents(n);
      for (const r of g.getClientRects()) { if (r.width < 2 || r.bottom < 0 || r.top > innerHeight) continue; if (!side && (r.left < -0.5 || r.right > W + 0.5)) bad.push(`text leaves the screen: ${name(e)}`); if (r.right < 0 || r.left > W) continue; const q = { x: r.left, y: r.top + r.height * 0.18, w: r.width, h: r.height * 0.64, need: size >= 24 ? 3 : 4.5, name: name(e) }; texts.push({ ...q, e }); if (!flat || flat === document.body || flat === document.documentElement) scene.push({ ...q, ink: lum(...ink) }); }
      if (size < 14) bad.push(`text of ${size} px: ${name(e)}`); if (e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(s.overflowX) && e.clientWidth) bad.push(`text is cut: ${name(e)}`);
      if (flat) { const c = rgb(getComputedStyle(flat).backgroundColor), r = ratio(lum(...ink), lum(...c)); if (r < 4.5) bad.push(`contrast ${r.toFixed(1)}: ${name(e)}`); }
    }
    // letters over letters; the header is a band of its own that everything else passes under
    const band = (e) => !!e.closest('.bar'); for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const a = texts[i], b = texts[j]; if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e) || band(a.e) !== band(b.e)) continue; if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) > Math.max(a.y, b.y)) bad.push(`text over text: ${a.name} and ${b.name}`); }
    // controls: room for a finger, no control under another one, and nothing in front of them that catches the press
    const ctl = [...document.querySelectorAll('a[href], button, input')].filter(seen).map((e) => { const r = e.getBoundingClientRect(); return { e, x: r.left, y: r.top, w: r.width, h: r.height }; });
    if (touch) for (const c of ctl) if (!c.e.closest('.fine p') && (c.w < 40 || c.h < 39.5)) bad.push(`small target ${c.w.toFixed(0)}x${c.h.toFixed(0)}: ${name(c.e)}`);
    for (let i = 0; i < ctl.length; i++) for (let j = i + 1; j < ctl.length; j++) { const a = ctl[i], b = ctl[j]; if (a.e.contains(b.e) || b.e.contains(a.e) || band(a.e) !== band(b.e)) continue; if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 3 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 3) bad.push(`control over control: ${name(a.e)} and ${name(b.e)}`); }
    const under = $('.bar').getBoundingClientRect().bottom; for (const c of ctl) { const x = c.x + c.w / 2, y = c.y + c.h / 2; if (x < 0 || x > W || y > innerHeight - 1 || (!band(c.e) && y < under)) continue; const h = document.elementFromPoint(x, y); if (h !== c.e && !c.e.contains(h)) bad.push(`a press on ${name(c.e)} lands on ${h ? name(h) : 'nothing'}`); }
    for (const e of ctl) if (!((e.e.textContent || '').trim() || e.e.getAttribute('aria-label'))) bad.push(`control without a name: ${e.e.outerHTML.slice(0, 90)}`);
    // pictures: the real photos, loaded, not blown up
    for (const im of document.querySelectorAll('main img')) { if (!/photos\/|^blob:|^data:/.test(im.getAttribute('src'))) bad.push(`not one of the photos: ${im.getAttribute('src')}`); const r = im.getBoundingClientRect(); if (!seen(im) || r.right <= 0 || r.left >= W) continue; if (!im.complete || !im.naturalWidth) { bad.push(`picture missing: ${im.getAttribute('src')}`); continue; } const k = Math.max(r.width / im.naturalWidth, r.height / im.naturalHeight), f = getComputedStyle(im).objectFit; if (k * Math.min(devicePixelRatio, 1.5) > 1.75) bad.push(`picture too small (${im.naturalWidth}x${im.naturalHeight} shown at ${r.width.toFixed(0)}x${r.height.toFixed(0)}): ${im.getAttribute('src')}`); if (f === 'fill' && Math.abs(r.width / r.height / (im.naturalWidth / im.naturalHeight) - 1) > 0.02) bad.push(`picture is stretched: ${im.getAttribute('src')}`); }
    if (document.querySelectorAll('h1').length !== 1) bad.push('the page needs exactly one h1'); return { bad, scene, texts: texts.length, says: [...document.querySelectorAll('.say')].filter(seen).length };
  };
  // the words against a picture of the screen without them
  window.weigh = async (png, scene) => { const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode(); const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), k = im.naturalWidth / innerWidth, o = []; c.width = im.naturalWidth; c.height = im.naturalHeight; x.drawImage(im, 0, 0); for (const q of scene) { const l = Math.max(0, Math.round(q.x * k)), t = Math.max(0, Math.round(q.y * k)), w = Math.min(c.width - l, Math.round(q.w * k)), h = Math.min(c.height - t, Math.round(q.h * k)); if (w < 1 || h < 1) continue; const d = x.getImageData(l, t, w, h).data, v = []; for (let i = 0; i < d.length; i += 4) v.push(lum(d[i], d[i + 1], d[i + 2])); v.sort((a, b) => a - b); o.push({ name: q.name, need: q.need, r: +ratio(q.ink, v[Math.floor((v.length - 1) * 0.98)]).toFixed(2) }); } return o; };
};

async function screen(id) {
  const [, h, , touch] = SCREENS[id], { page, ctx, log } = await open(browser, id, site.url + `index.html?test&q=${touch ? 'lo' : 'hi'}`), bad = [], run = (f, a) => page.evaluate(f, a); await page.waitForFunction(() => window.tur?.ready); await run(helpers);
  const speak = (l) => run((l) => { if (document.documentElement.lang !== l) document.querySelector('.lang').click(); return document.documentElement.lang; }, l); let lines = 0, least = 99, at = '', height = 0;
  // where the words are on screen, from the first moment to the last: the picture behind them, in both languages
  for (const v of [0, 0.28, 0.72, 1, 1.3, 1.72, 2, 2.28, 2.76, 3, 'last', 'end']) {
    const q = {}; for (const l of ['en', 'ro']) { await speak(l); await run((v) => window.to(v), v); q[l] = (await run((t) => window.look(t), touch)).scene; }
    await run(() => { tur.pic(); document.body.classList.add('blank'); }); await page.waitForTimeout(120); const png = (await page.screenshot({ type: 'png' })).toString('base64'); await run(() => document.body.classList.remove('blank'));
    if ([0, 1, 2, 'last'].includes(v)) { const tip = await run(() => { const c = tur.E.cam, m = c.matrixWorldInverse.elements, q = c.projectionMatrix.elements, w = [29.8, 108.8, -86.6, 1], t = (e, a) => [0, 1, 2, 3].map((r) => a.reduce((s, k, i) => s + e[i * 4 + r] * k, 0)), r = t(q, t(m, w)); return 0.5 - r[1] / r[3] / 2; }); if (!(tip > 0.012)) bad.push(`at ${v}: the antenna of the tower is cut off (${tip.toFixed(3)} of the picture)`); }
    for (const l of ['en', 'ro']) for (const w of await run(([p, s]) => window.weigh(p, s), [png, q[l]])) { if (w.r < least) { least = w.r; at = `${w.name} at ${v}`; } if (w.r < w.need) bad.push(`[${l}] at ${v}: contrast ${w.r} on the picture: ${w.name}`); }
    if (shots) { await run(() => tur.pic()); await page.waitForTimeout(120); fs.mkdirSync(`${shots}/${id}`, { recursive: true }); await page.screenshot({ path: `${shots}/${id}/page-${v}.png` }); }
  }
  // all the way down in small steps
  for (const l of ['ro', 'en']) {
    await run(() => window.to(0)); if ((await speak(l)) !== l) bad.push(`the page does not speak ${l}`); height = await run(() => document.scrollingElement.scrollHeight); const met = new Set();
    for (let y = 1; y < height; y += Math.round(h * 0.3)) { await run((v) => window.to(-v), y); await run(() => Promise.all([...document.querySelectorAll('main img')].filter((im) => { const r = im.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; }).map((im) => im.decode().catch(() => {})))); const q = await run((t) => window.look(t), touch); bad.push(...q.bad.map((b) => `[${l}] at ${y} px: ${b}`)); lines = Math.max(lines, q.texts); met.add(q.says); if (q.says > 1) bad.push(`[${l}] at ${y} px: ${q.says} texts at once`); }
    if (!met.has(1)) bad.push(`[${l}] no words on the way down`);
  }
  report(`${id.padEnd(7)} ${SCREENS[id].slice(0, 2).join('x').padEnd(10)} page ${height} px, at most ${lines} lines of text at once, least contrast on the picture ${least} (${at})`, [...new Set([...bad, ...log])]); await ctx.close();
}
for (let i = 0; i < names.length; i += 4) await Promise.all(names.slice(i, i + 4).map(screen));
await browser.close(); site.close();
