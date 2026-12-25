// Puts the whole site into one HTML file that opens with a double click, without a server:
//   npm run build && node tools/standalone.mjs [output file]
// Code, styles and fonts are written into the page; pictures, model and maps follow at its end as text and become
// files in memory when the page starts (src/assets.js looks for them there first).
import fs from 'node:fs'; import path from 'node:path';
const root = path.join(import.meta.dirname, '..'), read = (p, e) => fs.readFileSync(path.join(root, p), e), out = process.argv[2] || path.join(root, 'standalone.html');
const type = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', json: 'application/json', glb: 'model/gltf-binary', bin: 'application/octet-stream', woff2: 'font/woff2' };
const list = (d) => fs.readdirSync(path.join(root, 'assets', d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? list(d + e.name + '/') : [d + e.name]));
const files = list('').filter((f) => !/^(readme|fonts|stills)\//.test(f) && !/^(preview|touch-icon)\.|\.(md|txt)$/.test(f));
const css = read('style.css', 'utf8').replace(/url\((assets\/fonts\/[^)]+)\)/g, (_, p) => `url(data:font/woff2;base64,${read(p, 'base64')})`);
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('not found in index.html: ' + a); return s.replace(a, () => b); };
let html = read('index.html', 'utf8').replace(/(app\.js|style\.css)\?v=\w+/g, '$1').replace(/^<link rel="(preload|apple-touch-icon)".*\n/gm, '');
html = swap(html, '<link rel="stylesheet" href="style.css">', `<style>\n${css}</style>`);
const boot = `(() => { const T = ${JSON.stringify(type)}, E = window.__EMBED = {}; for (const s of document.querySelectorAll('script[data-file]')) { const p = s.dataset.file, t = s.textContent, b = Uint8Array.fromBase64 ? Uint8Array.fromBase64(t) : Uint8Array.from(atob(t), (c) => c.charCodeAt(0)); E[p] = URL.createObjectURL(new Blob([b], { type: T[p.split('.').pop()] })); s.remove(); } })();`;
const data = files.map((f) => `<script type="text/plain" data-file="${f}">${read('assets/' + f, 'base64')}</script>`).join('\n');
html = swap(html, '<script src="app.js" defer></script>', `${data}\n<script>${boot}</script>\n<script>${read('app.js', 'utf8').replace(/<\/script/g, '<\\/script')}</script>`);
fs.writeFileSync(out, html); console.log(path.basename(out), (Buffer.byteLength(html) / 1048576).toFixed(1) + ' MB,', files.length, 'files inside');
