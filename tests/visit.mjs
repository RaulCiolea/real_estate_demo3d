// Visits the site in real time, the way a person does: opens the page, clicks into the apartment, goes back, enters twice in a row from the end of the page, with the button of
// the header out of the middle of its film, through a photo and with the guided tour, leaves while the city is still lighting up, waits for the night in the living room and enters again at night.
// The other tests move the clock themselves and draw finished pictures; this one also sees what is drawn while the page loads and during the flight.
//   node tests/visit.mjs [screen ...]      SHOTS=folder also saves pictures      PART=room,twice,page,early,night,hurry only some of the visits
// Without a graphics card a visit takes about a minute; the parts do not depend on each other and can run side by side
import fs from 'node:fs'; import { SCREENS, launch, open, report, serve } from './lib.mjs';
const only = process.argv.slice(2), names = only.length ? only : ['laptop', 'phone'], shots = process.env.SHOTS, part = (process.env.PART || 'room,twice,page,early,night,hurry').split(','), site = await serve(), browser = await launch();

// helpers that live in the page
const helpers = () => {
  const { E } = window.tur, C = E.city, count = (window.count = { opening: 0, strange: 0, late: 0 }), late = () => { const T = window.tur.T; if (T.rev || (T.S.busy && T.S.mode !== 'site')) count.late++; }, studio = E.drawStudio, capture = C.capture, probe = E.apt.updateProbe;
  E.drawStudio = function () { studio.call(this); count.opening++; if (C.scene.children.some((o) => o.visible && !C.tower.has(o))) count.strange++; };
  C.capture = function (...a) { late(); return capture.apply(this, a); }; E.apt.updateProbe = function (...a) { late(); return probe.apply(this, a); }; // pictures for the reflections, taken while the camera flies
  // a small copy of the picture on screen, and the same picture after every reflection and the view of the city have been taken again: both must look alike
  window.small = () => { window.tur.T.draw(); const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = 64; x.drawImage(document.querySelector('canvas'), 0, 0, 64, 64); return x.getImageData(0, 0, 64, 64).data; };
  window.stale = () => { const { T } = window.tur, a = window.small(); E.viewStale = true; for (const id in E.apt.probes) E.apt.dirty.add(id); const w = E.whole; E.whole = true; /* all of it here, so that nothing is left over for the flight that follows */ for (let i = 0; i < 40 && E.busy(); i++) T.draw(); E.whole = w; if (E.busy()) throw new Error('the reflections are not finished'); const b = window.small(); let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 36) n++; return +((100 * n * 4) / a.length).toFixed(2); };
};

async function screen(id) {
  const touch = SCREENS[id][3], bad = [], first = [];
  if (part.includes('hurry')) { // someone scrolls and presses Enter before the apartment has arrived: it waits for it and then goes to the living room as always
    const one = await open(browser, id, site.url + `index.html?test=live&q=${touch ? 'lo' : 'hi'}`), p = one.page; await p.waitForFunction(() => document.body.classList.contains('lit')); await p.evaluate(() => scrollTo({ top: document.querySelector('.story').offsetHeight * 0.3, behavior: 'instant' })); await p.locator('.bar .btn').click(); const early = await p.evaluate(() => [tur.ready, tur.view]); if (early.join() !== 'false,tour') bad.push(`pressed while loading: ${early}`);
    await p.goBack(); await p.waitForFunction(() => tur.view === 'site'); await p.evaluate(() => scrollTo({ top: document.querySelector('.story').offsetHeight * 0.2, behavior: 'instant' })); await p.waitForTimeout(400); await p.locator('.bar .btn').click(); if ((await p.evaluate(() => tur.view)) !== 'tour') bad.push('closed while loading: a second press does nothing');
    await p.waitForFunction(() => tur.T.S.mode === 'walk' && !tur.T.S.busy, null, { polling: 250 }).catch(() => bad.push('pressed while loading: the walk never starts')); const s = await p.evaluate(() => ({ room: tur.T.S.room, n: tur.T.S.n, city: tur.E.n, dim: tur.T.story.dim, words: document.querySelector('.u-hint').textContent })); if (s.room !== 'living' || s.n !== 0.58 || s.city !== 0.58 || s.dim) bad.push(`pressed while loading: ${JSON.stringify(s)}`); first.push(...one.log); await one.ctx.close();
  }
  const { page, ctx, log } = await open(browser, id, site.url + `index.html?test=live&q=${touch ? 'lo' : 'hi'}`), run = (f, a) => page.evaluate(f, a); log.push(...first);
  const shot = async (n) => { if (!shots) return; fs.mkdirSync(`${shots}/${id}`, { recursive: true }); await page.screenshot({ path: `${shots}/${id}/visit-${n}.png` }); }, until = (what, f, timeout = 300000) => page.waitForFunction(f, null, { polling: 250, timeout }).catch(() => bad.push(`waited too long for ${what}`));
  await run(helpers); await until('the first picture', () => document.body.classList.contains('lit')); await page.waitForTimeout(400); await shot('loading'); await until('the apartment', () => tur.ready); await page.waitForTimeout(400); await shot('page');
  const a = await run(() => ({ ...count })); if (!a.opening) bad.push('no opening picture while the page loads'); if (a.strange) bad.push(`${a.strange} of ${a.opening} opening pictures show more than the tower`);

  const arrived = () => until('the living room', () => tur.view === 'tour' && tur.T.S.mode === 'walk' && !tur.T.S.busy && !tur.E.busy()), seen = [];
  const check = async (what) => { await arrived(); await page.waitForTimeout(300); await shot(what); const s = await run(() => window.stale()); seen.push(s + '%'); if (s > 1) bad.push(`${what}: ${s}% of the picture changes when the reflections and the view are taken again`); };
  const home = (what) => until('the page ' + what, () => tur.view === 'site' && tur.T.S.mode === 'site' && !tur.T.S.busy && !tur.T.anims.size);
  // the page stands where it was left, and so does its scene; then up to the top, where the tower stands alone on black
  const back = async (what) => { const y = await run(() => scrollY); await page.goBack(); await home(what); const p = await run(() => ({ y: scrollY, at: tur.T.story.at, to: tur.T.story.goal() })); if (Math.abs(p.y - y) > 1 || Math.abs(p.at - p.to) > 0.01) bad.push(`${what} the page has moved: ${y} px, ${JSON.stringify(p)}`); await shot('back ' + what); await run(() => scrollTo({ top: 0, behavior: 'instant' })); await until('the tower on black ' + what, () => !tur.T.story.away && !tur.T.anims.size && tur.E.studioK === 0); await page.waitForTimeout(300); await shot('page ' + what); const q = await run(() => ({ ...count, black: tur.E.studioK === 0 && tur.E.city.alone, light: tur.T.S.n })); if (!q.black || q.strange) bad.push(`${what} the page does not show the tower alone on black`); if (q.light !== 0.58) bad.push(`${what} the light is ${q.light}, not sunset`); };

  // into the living room and back
  if (part.includes('room')) { await page.locator('.hero [data-go="living"]').click(); await check('living'); await back('after the living room'); }
  // twice in a row from further down the page, the second time while the first visit is still closing
  if (part.includes('twice')) { await page.locator('.last [data-go="living"]').click(); await arrived(); await page.goBack(); await until('the page between two visits', () => tur.view === 'site'); await page.locator('.last [data-go="living"]').click(); await arrived(); if ((await run(() => tur.T.S.room)) !== 'living') bad.push('the second visit does not reach the living room'); await back('after two visits'); }
  // out of the night on the page with the button of the header, which leads to the free walk; then through one of the photos, and with the guided tour from the end of the page
  if (part.includes('page')) {
    await run(() => { const s = document.querySelector('.story'), f = document.querySelector('.frame'); scrollTo({ top: ((s.offsetHeight - f.offsetHeight) * 2) / 3, behavior: 'instant' }); }); await until('the night on the page', () => Math.abs(tur.T.story.at - 2) < 0.02 && !tur.T.anims.size && tur.E.n === 1); await page.waitForTimeout(500); await shot('page at night'); await page.locator('.bar .btn').click(); await arrived(); await shot('entered out of the night'); { const n = await run(() => [tur.T.S.room, tur.T.S.n, tur.E.n]); if (n.join() !== 'living,0.58,0.58') bad.push(`Enter out of the night leads to ${n}`); } await back('after the header');
    await page.locator('.doors [data-go="kitchen"]').click(); await arrived(); { const r = await run(() => tur.T.S.room); if (r !== 'kitchen') bad.push(`the photo of the kitchen leads to ${r}`); } await back('after the kitchen');
    await page.locator('.last [data-go="film"]').click(); await until('the guided tour', () => tur.view === 'tour' && tur.T.S.mode === 'film' && tur.T.film?.t > 1); { const n = await run(() => [tur.T.S.n, tur.E.n]); if (n.join() !== '0.58,0.58') bad.push(`the guided tour starts at hour ${n}`); } await back('after the guided tour');
  }
  // out again while the city is still lighting up
  if (part.includes('early')) { await page.locator('.hero [data-go="film"]').click(); await page.waitForFunction(() => tur.E.studioK > 0.3, null, { polling: 'raf' }); await back('after leaving at once'); }
  // night falls while someone stands in the room; then straight from the page into the night, as a link can ask for
  if (part.includes('night')) {
    await page.locator('.hero [data-go="living"]').click(); await arrived(); await run(() => tur.T.lightTo(1)); await until('the night', () => tur.T.S.n === 1 && !tur.T.anims.size); await check('night'); await back('after the night');
    await run(() => { tur.open('living', { n: 1 }); }); await arrived(); const n = await run(() => tur.T.S.n); if (n < 0.95) bad.push(`entering at night gives hour ${n}`); await check('entered at night');
  }
  const late = await run(() => count.late); if (late) bad.push(`flights stop ${late} times for pictures of the city and the rooms`);
  report(`${id.padEnd(7)} ${SCREENS[id].slice(0, 2).join('x').padEnd(10)} ${a.opening} pictures while loading, stale parts of the picture: ${seen.join(', ')}`, [...new Set([...bad, ...log])]); await ctx.close();
}
for (const n of names) await screen(n); await browser.close(); site.close();
