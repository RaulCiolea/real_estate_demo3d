// Writes a short fingerprint of app.js and style.css into index.html (npm run build does it).
// Browsers keep files for some minutes: without it a visitor could get the new page with the old code just after a release.
import fs from 'node:fs'; import { createHash } from 'node:crypto';
const at = (f) => new URL('../' + f, import.meta.url); let html = fs.readFileSync(at('index.html'), 'utf8');
for (const f of ['app.js', 'style.css']) {
  const was = new RegExp(`"${f.replace('.', '\\.')}(\\?v=\\w+)?"`); if (!was.test(html)) throw new Error('not found in index.html: ' + f);
  html = html.replace(was, `"${f}?v=${createHash('sha256').update(fs.readFileSync(at(f))).digest('hex').slice(0, 8)}"`);
}
fs.writeFileSync(at('index.html'), html);
