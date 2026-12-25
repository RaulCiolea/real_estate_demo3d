// Shared by the tests: a small web server for the site folder, a browser, and the screens that are checked.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
export const root = path.join(import.meta.dirname, '..');
// name: width, height, sharpness, touch screen
export const SCREENS = { laptop: [1440, 900, 1, false], wide: [1920, 1080, 1, false], small: [1180, 720, 1, false], phone: [390, 844, 2, true], mini: [360, 640, 2, true], tablet: [820, 1180, 1.5, true], side: [844, 390, 2, true] };
// any other size can be named on the command line as well: 932x430x2x1 is width, height, sharpness, touch
for (const a of process.argv.slice(2)) if (/^\d+x\d+/.test(a)) { const [w, h, d, t] = a.split('x').map(Number); SCREENS[a] = [w, h, d || 1, !!t]; }
let pw; for (const at of [import.meta.url, '/opt/node22/lib/node_modules/']) { try { pw = createRequire(at)('playwright'); break; } catch { /* look in the next place */ } }
if (!pw) { console.error('Playwright is missing: npm install --no-save playwright && npx playwright install chromium'); process.exit(1); }
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.txt': 'text/plain' };
export async function serve(dir = root) {
  const s = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); return { url: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() };
}
export const launch = () => pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
// a page on one of the screens; everything the browser complains about ends up in log
export async function open(browser, screen, url, o = {}) {
  const [width, height, deviceScaleFactor, touch] = SCREENS[screen], ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, isMobile: touch, hasTouch: touch, ...o }), page = await ctx.newPage(), log = []; page.setDefaultTimeout(300000);
  page.on('pageerror', (e) => log.push('error: ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|software WebGL|fallback|GL Driver/i.test(m.text()))) log.push(m.type() + ': ' + m.text().slice(0, 220)); }); page.on('response', (r) => { if (r.status() >= 400) log.push(r.status() + ' ' + r.url()); });
  await page.goto(url); return { page, ctx, log };
}
export const report = (name, bad) => { console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name}`); for (const b of bad.slice(0, 14)) console.log('       ' + b); if (bad.length > 14) console.log(`       and ${bad.length - 14} more`); if (bad.length) process.exitCode = 1; };
