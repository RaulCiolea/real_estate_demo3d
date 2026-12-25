// Checks the page itself on seven screens and in both languages: nothing overlaps, nothing is cut, nothing is too small or too pale.
//   node tests/page.mjs [screen ...]      SHOTS=folder also saves pictures of every screenful
import fs from 'node:fs'; import { SCREENS, launch, open, report, serve } from './lib.mjs';
const only = process.argv.slice(2), names = only.length ? only : Object.keys(SCREENS), shots = process.env.SHOTS, site = await serve(), browser = await launch();

// runs in the page
const look = (touch) => {
  const bad = [], W = document.documentElement.clientWidth, seen = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.02 && !e.closest('[hidden], dialog:not([open]), #ui, .skip'); };
  const name = (e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : ''} "${(e.textContent || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 34)}"`;
  if (document.scrollingElement.scrollWidth > W) bad.push(`page is wider than the screen: ${document.scrollingElement.scrollWidth} > ${W}`);
  // every piece of text as the browser drew it
  const texts = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), y0 = scrollY;
  for (let n; (n = walk.nextNode());) {
    const e = n.parentElement; if (!n.data.trim() || !seen(e) || /SCRIPT|STYLE|OPTION/.test(e.tagName)) continue; const g = document.createRange(); g.selectNodeContents(n); const s = getComputedStyle(e);
    for (const r of g.getClientRects()) { if (r.width < 2) continue; const q = { e, x: r.left, y: r.top + y0, w: r.width, h: r.height, s }; texts.push(q); if (r.left < -0.5 || r.right > W + 0.5) { let p = e, scroll = false; while ((p = p.parentElement)) if (/auto|scroll/.test(getComputedStyle(p).overflowX)) scroll = true; if (!scroll) bad.push(`text leaves the screen: ${name(e)}`); } }
    const fs = parseFloat(s.fontSize); if (fs < 14) bad.push(`text of ${fs} px: ${name(e)}`); if (e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(s.overflowX) && e.clientWidth) bad.push(`text is cut: ${name(e)}`);
  }
  // letters over letters; line boxes are higher than the letters, so the empty part above and below does not count
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const a = texts[i], b = texts[j]; if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue; const fix = (q) => { let p = q.e; while (p && getComputedStyle(p).position !== 'fixed') p = p.parentElement; return !!p; }; if (a.x + a.w - 1 < b.x || b.x + b.w - 1 < a.x) continue; const ah = a.h * 0.18, bh = b.h * 0.18; if (a.y + a.h - ah <= b.y + bh || b.y + b.h - bh <= a.y + ah) continue; if (fix(a) !== fix(b)) continue; bad.push(`text over text: ${name(a.e)} and ${name(b.e)}`); }
  // controls: room for a finger, and no control under another one
  const ctl = [...document.querySelectorAll('a[href], button, input')].filter(seen).map((e) => { let r = e.getBoundingClientRect(); const b = getComputedStyle(e, '::before'); let g = 0; if (b.content !== 'none' && b.position === 'absolute' && parseFloat(b.top) < 0) g = -parseFloat(b.top); return { e, x: r.left - g, y: r.top - g + y0, w: r.width + 2 * g, h: r.height + 2 * g }; });
  if (touch) for (const c of ctl) { const line = c.e.closest('.fine p'); if (!line && (c.w < 40 || c.h < (c.e.closest('.pins') ? 37 : 43.5))) bad.push(`small target ${c.w.toFixed(0)}x${c.h.toFixed(0)}: ${name(c.e)}`); }
  for (let i = 0; i < ctl.length; i++) for (let j = i + 1; j < ctl.length; j++) { const a = ctl[i], b = ctl[j]; if (a.e.contains(b.e) || b.e.contains(a.e) || !!a.e.closest('.bar') !== !!b.e.closest('.bar')) continue; const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); if (ox > 3 && oy > 3 && !a.e.closest('.pins')) bad.push(`control over control: ${name(a.e)} and ${name(b.e)}`); }
  // names on the plan: the visible chips may not touch
  const pins = [...document.querySelectorAll('.pins button')].map((e) => ({ e, r: e.getBoundingClientRect() })); for (let i = 0; i < pins.length; i++) { for (let j = i + 1; j < pins.length; j++) { const a = pins[i].r, b = pins[j].r; if (a.right > b.left && b.right > a.left && a.bottom > b.top && b.bottom > a.top) bad.push(`names on the plan touch: ${name(pins[i].e)} and ${name(pins[j].e)}`); } const r = pins[i].r; if (r.left < 0 || r.right > W) bad.push(`name on the plan is cut: ${name(pins[i].e)}`); }
  // contrast of text on its own flat background
  const rgb = (c) => { const m = c.match(/[\d.]+/g).map(Number); return m.length < 4 ? [...m, 1] : m; }, lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  for (const e of new Set(texts.map((q) => q.e))) { let p = e, bg = [0, 0, 0, 1]; while (p) { const c = rgb(getComputedStyle(p).backgroundColor); if (c[3] > 0.98) { bg = c; break; } p = p.parentElement; } const a = lum(rgb(getComputedStyle(e).color)), b = lum(bg), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (r < 4.5) bad.push(`contrast ${r.toFixed(1)}: ${name(e)}`); }
  // pictures: loaded, not blown up, with words for those who cannot see them where the picture says something
  for (const im of document.querySelectorAll('main img')) { if (!seen(im)) continue; if (!im.complete || !im.naturalWidth) { bad.push(`picture missing: ${im.getAttribute('src')}`); continue; } const r = im.getBoundingClientRect(), k = Math.max(r.width / im.naturalWidth, r.height / im.naturalHeight), cover = getComputedStyle(im).objectFit; if (k * Math.min(devicePixelRatio, 1.5) > 1.75) bad.push(`picture too small (${im.naturalWidth}x${im.naturalHeight} shown at ${r.width.toFixed(0)}x${r.height.toFixed(0)}): ${im.getAttribute('src')}`); if (cover === 'fill' && Math.abs(r.width / r.height / (im.naturalWidth / im.naturalHeight) - 1) > 0.02) bad.push(`picture is stretched: ${im.getAttribute('src')}`); }
  // pictures reach the edges of the place that is meant for them; the names on the plan count in shares of its picture, so box and picture need the same proportions
  for (const li of document.querySelectorAll('.doors li:not(.plain)')) if (li.querySelector('.im').getBoundingClientRect().width < li.getBoundingClientRect().width - 1) bad.push(`picture narrower than its column: ${name(li)}`);
  for (const im of document.querySelectorAll('main img')) if (!/photos\/|^blob:|^data:/.test(im.getAttribute('src'))) bad.push(`not one of the photos: ${im.getAttribute('src')}`);
  if (document.querySelectorAll('h1').length !== 1) bad.push('the page needs exactly one h1'); for (const e of ctl) { const s = (e.e.textContent || '').trim() || e.e.getAttribute('aria-label') || e.e.getAttribute('aria-labelledby'); if (!s) bad.push(`control without a name: ${e.e.outerHTML.slice(0, 90)}`); }
  return { bad, height: document.scrollingElement.scrollHeight, texts: texts.length, controls: ctl.length };
};

async function screen(id) {
  const [, h, , touch] = SCREENS[id], { page, ctx, log } = await open(browser, id, site.url + `index.html?test&wait&q=${touch ? 'lo' : 'hi'}`), bad = []; await page.waitForFunction(() => document.body.classList.contains('drawn')); await page.evaluate(async () => { const T = window.tur.T; for (let i = 0; i < 40; i++) { T.vt += 50; T.frame(T.vt); await 0; } T.draw(); });
  let info; for (const lang of ['ro', 'en']) {
    if (lang === 'en') { await page.evaluate(() => { scrollTo({ top: 0, behavior: 'instant' }); document.querySelector('.lang').click(); }); await page.waitForTimeout(150); }
    const H = await page.evaluate(() => document.scrollingElement.scrollHeight); let i = 0; for (let y = 0; y < H; y += Math.round(h * 0.9)) { await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y); await page.waitForTimeout(140); if (shots && lang === 'ro') { await page.waitForTimeout(250); fs.mkdirSync(`${shots}/${id}`, { recursive: true }); await page.screenshot({ path: `${shots}/${id}/${String(i++).padStart(2, '0')}.png` }); } }
    await page.evaluate(() => Promise.all([...document.querySelectorAll('main img')].map((im) => im.decode().catch(() => {})))); info = await page.evaluate(look, touch); bad.push(...info.bad.map((b) => `[${lang}] ${b}`));
  }
  report(`${id.padEnd(7)} ${SCREENS[id].slice(0, 2).join('x').padEnd(10)} page ${info.height} px, ${info.texts} lines of text, ${info.controls} controls`, [...new Set([...bad, ...log])]); await ctx.close();
}
for (let i = 0; i < names.length; i += 3) await Promise.all(names.slice(i, i + 3).map(screen));
await browser.close(); site.close();
