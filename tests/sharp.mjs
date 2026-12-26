// The first impression: somebody opens the site and scrolls at once. Everything happens in real time, from the first moment of loading; the other tests wait until all is loaded and draw every
// picture with all its pixels, so they would notice neither a stop nor a blurred picture.
//   laptop, phone  the drawing itself is left out, so whatever comes late has other reasons: unpacking pictures, preparing the graphics card, the browser. While the film of the page is
//                  wound there and back, every picture has to come on time and to keep its pixels; no memory for pictures is allocated anew; the first picture waits for the city and the
//                  night for the apartment; nothing may hold up the scrolling itself
//   weak           a phone without any graphics card: even there the picture must not fall below the least that still looks clear, and at rest it is sharp
//   programs       with drawing: every program of the graphics card is asked for ahead, none at the moment it is needed; that would stop the picture
//   language       in which language the site opens
//   node tests/sharp.mjs [laptop] [phone] [weak] [programs] [language]
import { launch, report, serve } from './lib.mjs';
const only = process.argv.slice(2), want = (n) => !only.length || only.includes(n), site = await serve(), browser = await launch(), PHONE = { viewport: { width: 402, height: 714 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const visit = async (q, o, before) => { const ctx = await browser.newContext(o), page = await ctx.newPage(), log = []; page.setDefaultTimeout(100000); page.on('pageerror', (e) => log.push('error: ' + e.message)); if (before) await page.addInitScript(before); return { ctx, page, log, go: () => page.goto(site.url + 'index.html' + q) }; };

// Writes down every picture the browser shows: when, pixels for one of the page, where the film is, what is loaded and what stands on screen
const watch = (blind) => {
  window.seen = []; window.sizes = window.unasked = 0; const $ = (s) => document.querySelector(s);
  const hook = () => {
    const E = window.tur?.E; if (!E) return setTimeout(hook, 0); const r = E.r, g = r.getContext(), size = E.post.size, ask = r.compile, link = g.linkProgram; let asking = 0; if (blind) r.render = () => {};
    E.post.size = function (...a) { window.sizes++; return size.apply(this, a); }; r.compile = function (...a) { asking++; try { return ask.apply(this, a); } finally { asking--; } }; g.linkProgram = function (p) { if (!asking) window.unasked++; return link.call(this, p); };
  }; hook();
  const look = (now) => { requestAnimationFrame(look); const { E, T, view, pace } = window.tur || {}; if (!T || !E.W) return; const on = [...document.querySelectorAll('.frame .say')].findIndex((e) => e.classList.contains('on')); window.seen.push({ now: Math.round(now * 10) / 10, k: +(E.pw / E.W).toFixed(2), canvas: +(E.cw / E.W).toFixed(2), at: T.story.at, view, on, city: !!T.town, home: !!T.ready, line: $('.hero-load').textContent, half: pace.half }); }; requestAnimationFrame(look);
};
const scroll = (page, to, ms) => page.evaluate(([to, ms]) => new Promise((ok) => { const s = document.querySelector('.story'), y0 = scrollY, y1 = (to / 3) * (s.offsetHeight - document.querySelector('.frame').offsetHeight), t0 = performance.now(), f = () => { const k = Math.min(1, (performance.now() - t0) / ms); scrollTo({ top: y0 + (y1 - y0) * k, behavior: 'instant' }); if (k < 1) requestAnimationFrame(f); else ok(); }; f(); }), [to, ms]);
const facts = (page) => page.evaluate(() => ({ seen: window.seen, sizes: window.sizes, q: (({ canvas, most, start, floor, least }) => ({ canvas, most, start, floor, least }))(window.tur.pace) }));
const least = (L) => Math.min(...L.map((q) => q.k)), rests = (page) => page.waitForFunction(() => { const T = window.tur.T; return T.story.at === T.story.goal() && T.story.light >= 1; }, null, { polling: 100 });
// what the browser would have to ask the scripts of the site about before every bit of scrolling
const holds = async (page) => {
  const c = await page.context().newCDPSession(page), out = [], own = new Set(); c.on('Debugger.scriptParsed', (q) => { if (q.url.startsWith(site.url)) own.add(q.scriptId); }); await c.send('Debugger.enable'); for (const [name, what] of [['window', 'window'], ['document', 'document']]) { const { result } = await c.send('Runtime.evaluate', { expression: what }), { listeners } = await c.send('DOMDebugger.getEventListeners', { objectId: result.objectId, depth: name === 'window' ? 1 : -1 });
    for (const l of listeners) if (own.has(l.scriptId) && !l.passive && /^(wheel|mousewheel|touchstart|touchmove)$/.test(l.type)) out.push(`${l.type} in ${name}`); } await c.detach(); return out;
};

for (const [name, q, screen, mbit] of [['laptop', '?test=live&q=hi', { viewport: { width: 1440, height: 900 } }, 100], ['phone', '?test=live&q=lo', PHONE, 50]]) if (want(name)) {
  const bad = [], { ctx, page, log, go } = await visit(q, screen, `(${watch})(true)`), net = await ctx.newCDPSession(page); await net.send('Network.enable'); await net.send('Network.emulateNetworkConditions', { offline: false, latency: 30, downloadThroughput: mbit * 125e3, uploadThroughput: 1e6 });
  await go(); await page.waitForFunction(() => document.body.classList.contains('lit')); const held = await holds(page); if (held.length) bad.push('scrolling has to wait for ' + held.join(', ')); await page.waitForTimeout(100); const size0 = await page.evaluate(() => window.sizes);
  for (const [to, ms] of [[0.5, 900], [1.2, 900], [2, 1200], [3, 1200], [0.3, 2500], [3, 2500]]) { await scroll(page, to, ms); await page.waitForTimeout(150); } await page.waitForFunction(() => window.tur.ready); await rests(page);
  for (let i = 0; i < 2; i++) { await scroll(page, 0.2, 3500); await scroll(page, 3, 3500); } await rests(page); const a = await facts(page), S = a.seen, start = a.q.start - 0.01;
  const first = S.filter((q) => !q.home), gaps = S.slice(1).map((q, i) => ({ ms: q.now - S[i].now, runs: Math.abs(q.at - S[i].at) > 0.0005, home: q.home })), run = gaps.filter((q) => q.runs), late = run.filter((q) => q.ms > 34), worst = Math.round(Math.max(...run.map((q) => q.ms)));
  if (late.length > run.length * 0.01 || worst > 70) bad.push(`while the film moves ${late.length} of ${run.length} pictures come late, the worst after ${worst} ms`); { const w = Math.round(Math.max(...gaps.map((q) => q.ms))); if (w > 160) bad.push(`somewhere the page stands still for ${w} ms`); }
  if (a.sizes !== size0) bad.push(`${a.sizes - size0} times new memory for the pictures while the page moved`); if (S.some((q) => q.canvas !== a.q.canvas)) bad.push('the canvas does not have the pixels of the screen'); if (least(S) < start) bad.push(`the picture falls to ${least(S)}, below ${a.q.start}, although drawing takes no time`);
  const most = Math.max(...S.map((q) => q.k)); if (most < Math.min(a.q.most, a.q.start * 1.1) - 0.01) bad.push(`with time to spare it is still drawn with ${most} at most`);
  const early = first.filter((q) => !q.city), mid = first.filter((q) => q.city); if (!early.length || early.some((q) => q.at > 0.01 || q.on !== 0 || !/\d/.test(q.line))) bad.push('without the city the page does not wait at its first picture, with its words and the share that is loaded'); if (!mid.length || mid.some((q) => q.at > 2.11)) bad.push('without the apartment the film goes on beyond the night'); if (S.at(-1).at < 2.99 || S.at(-1).on !== 3) bad.push(`the film ends at ${S.at(-1).at}`);
  report(`${name.padEnd(9)} first scroll: ${run.length} pictures while the film moves, ${late.length} late, the longest after ${worst} ms; at least ${least(S)}, at most ${most} pixels for one of the page, canvas ${a.q.canvas}`, [...bad, ...log]); await ctx.close();
}

if (want('weak')) { // drawing in software: a few pictures a second, although the screen is small
  const bad = [], { ctx, page, log, go } = await visit('?test=live&q=lo', { ...PHONE, viewport: { width: 216, height: 384 } }, `(${watch})(false)`); await go(); await page.waitForFunction(() => window.tur?.ready, null, { polling: 250 });
  await scroll(page, 1, 9000); await scroll(page, 2, 9000); const a = await facts(page), low = least(a.seen); if (low < a.q.least - 0.01) bad.push(`the picture falls to ${low}, the least is ${a.q.least}`);
  await page.waitForFunction(() => { const T = window.tur.T; return T.story.still && T.E.rest; }, null, { polling: 250 }).catch(() => bad.push('the scene does not come to rest')); const rest = await page.evaluate(() => window.tur.E.pw / window.tur.E.W); if (rest < a.q.start - 0.01) bad.push(`at rest it stays at ${rest.toFixed(2)}`);
  report(`weak      moving at least ${low}, at rest ${rest.toFixed(2)} pixels for one of the page${a.seen.at(-1).half ? ', at an even half of the rate' : ''}`, [...bad, ...log]); await ctx.close();
}

if (want('programs')) await Promise.all([['laptop', '?test&q=hi', { viewport: { width: 480, height: 300 } }], ['phone', '?test&q=lo', { ...PHONE, viewport: { width: 300, height: 480 }, deviceScaleFactor: 1 }]].map(async ([name, q, screen]) => {
  const bad = [], { ctx, page, log, go } = await visit(q, screen, `(${watch})(false)`); await go(); await page.waitForFunction(() => window.tur?.ready, null, { polling: 250 }); const count = () => page.evaluate(() => [window.unasked, window.tur.E.r.info.programs.length]), [u, n] = await count(); if (u) bad.push(`${u} programs are made while the page waits for them`);
  await page.evaluate(async () => { for (const to of [0.5, 1, 2, 3, 2.5, 4]) { window.tur.T.story.place = () => ({ to, hidden: false, end: 0 }); await window.tur.adv(1500); } }); const [, m] = await count(); if (m !== n) bad.push(`the film of the page needs ${m - n} more`);
  report(`programs  ${name}: ${n}, all asked for ahead`, [...bad, ...log]); await ctx.close();
}));

if (want('language')) { // English for everyone, also for those who had read the older Romanian page; Romanian for whoever has asked for it
  const bad = [], { ctx, page, log, go } = await visit('?test&wait', { ...PHONE, locale: 'ro-RO' }, () => { try { if (!localStorage.getItem('was')) { localStorage.setItem('was', 1); localStorage.setItem('lang', 'ro'); } } catch { /* no storage */ } }); await go();
  const says = () => page.evaluate(() => [document.documentElement.lang, ...['h1', '.lang', '.sum h2', '.doors .n'].map((s) => document.querySelector(s).textContent.replace(/\s+/g, ' ').trim())].join(' | ')), en = 'en | Bucharest, from the 18th floor | RO | 88.45 m² | Living room', ro = 'ro | București, de la etajul 18 | EN | 88,45 m² | Living', is = async (what, s) => { const q = await says(); if (q !== s) bad.push(`${what}: ${q}`); }, lit = () => page.waitForFunction(() => document.body.classList.contains('lit')), again = async () => { await page.reload(); await lit(); };
  await lit(); await is('first visit', en); await page.locator('.lang').click(); await is('after the button', ro); await again(); await is('the next visit', ro); await page.locator('.lang').click(); await is('back to English', en); await again(); await is('and after that', en);
  report('language  English first, Romanian on the button, and the choice is kept', [...bad, ...log]); await ctx.close();
}
await browser.close(); site.close();
