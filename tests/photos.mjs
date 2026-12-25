// Puts the live picture next to every reference photo, from the same camera and in the same light, and compares the colour of 30 surfaces:
// the middle colour (median) of the same patch of wall, floor, wood, stone or fabric in both. Shapes and places are compared by eye: SHOTS saves the pairs.
//   node tests/photos.mjs      SHOTS=folder also saves photo and picture side by side; takes a minute without a graphics card
import fs from 'node:fs'; import { SCREENS, launch, open, report, serve } from './lib.mjs';
// surface, its patch in the photo, its patch in the picture: left, top, right, bottom in pixels of 1400 x 1050. The two differ a little, because furniture stands where the plan allows it
const PATCH = {
  living_1: [['doors of the TV console', [1201, 706, 1309, 804], [1091, 706, 1159, 804]], ['top of the TV console', [1086, 630, 1304, 695], [1023, 635, 1186, 695]], ['sofa, side', [184, 739, 347, 847], [154, 739, 339, 836]], ['rug', [521, 902, 673, 945], [447, 869, 589, 923]], ['wall', [1282, 141, 1391, 250], [1100, 130, 1317, 271]], ['ceiling', [467, 119, 923, 184], [447, 119, 882, 184]]],
  living_2: [['TV console from the sofa', [793, 663, 923, 722], [790, 711, 920, 777]], ['sofa, seat', [608, 1005, 869, 1021], [513, 994, 773, 1021]]],
  kitchen_1: [['walnut, wall cabinets', [559, 326, 673, 478], [523, 336, 676, 478]], ['walnut, base cabinets', [543, 695, 663, 804], [540, 695, 665, 804]], ['tall cabinet', [282, 326, 391, 760], [219, 326, 393, 760]], ['oak floor', [478, 913, 760, 1010], [513, 891, 752, 945]]],
  bedroom1_1: [['wall', [184, 250, 478, 293], [143, 184, 556, 250]], ['wardrobe, upper doors', [1211, 271, 1255, 521], [1132, 326, 1154, 543]], ['oak floor', [826, 978, 1086, 1043], [1034, 923, 1078, 1021]]],
  bedroom2_1: [['oak floor', [717, 750, 847, 923], [665, 858, 773, 978]], ['walnut side of the wardrobe', [434, 347, 532, 565], [436, 369, 545, 565]]],
  bathroom1_1: [['terrazzo', [652, 804, 782, 978], [643, 804, 763, 978]], ['marble below the lamps', [505, 239, 619, 358], [502, 233, 621, 353]], ['marble at eye level', [505, 375, 619, 489], [502, 364, 621, 483]], ['vanity', [923, 684, 1038, 760], [926, 695, 1067, 760]], ['tub', [347, 804, 521, 934], [350, 782, 523, 934]]],
  bathroom2_1: [['terrazzo', [717, 858, 847, 978], [784, 891, 915, 1010]], ['marble beside the shower', [750, 413, 869, 510], [784, 402, 904, 521]], ['marble above the toilet', [304, 336, 391, 521], [235, 336, 382, 521]], ['vanity', [880, 673, 1065, 739], [909, 695, 1100, 750]]],
  hall_1: [['walnut, left door', [271, 282, 331, 521], [172, 282, 230, 521]], ['walnut, right door', [343, 304, 386, 521], [243, 315, 286, 521]], ['taupe door', [271, 750, 331, 858], [172, 760, 230, 869]]],
  balcony1_1: [['terrace table', [652, 755, 739, 773], [648, 747, 735, 767]]],
};
SCREENS.photo = [1400, 1050, 1, false]; const shots = process.env.SHOTS, site = await serve(), browser = await launch(), bad = [], all = [];
const { page, log } = await open(browser, 'photo', site.url + 'index.html?test&q=hi#etaj=18&ora=0&camera=living'); await page.addStyleTag({ content: '#ui, #site, .float { display: none !important } :root { --top: 0px !important; --low: 0px !important }' });
await page.waitForFunction(() => window.tur && tur.ready && !tur.T.S.busy);
for (const [name, list] of Object.entries(PATCH)) {
  const { rows, pair } = await page.evaluate(async ([name, list, keep]) => {
    const { E, T } = tur, p = T.startCompare(name); for (let i = 0; i < 40; i++) { T.vt += 40; T.frame(T.vt); await 0; } await p; for (let i = 0; i < 12 && E.apt.dirty.size; i++) T.draw(); T.draw();
    const sheet = (im) => { const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = 1400; c.height = 1050; x.drawImage(im, 0, 0, 1400, 1050); return x; }, live = sheet(E.r.domElement), im = new Image(); im.src = `assets/photos/${name}.webp`; await im.decode(); const photo = sheet(im);
    const mid = (x, [l, t, r, b]) => { const d = x.getImageData(l, t, r - l, b - t).data; return [0, 1, 2].map((c) => { const v = []; for (let i = c; i < d.length; i += 4) v.push(d[i]); return v.sort((a, b) => a - b)[v.length >> 1]; }); };
    const rows = list.map(([what, a, b]) => [what, mid(photo, a), mid(live, b)]); let pair; if (keep) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 2800; c.height = 1050; x.drawImage(photo.canvas, 0, 0); x.drawImage(live.canvas, 1400, 0); pair = c.toDataURL('image/jpeg', 0.9).split(',')[1]; }
    return { rows, pair };
  }, [name, list, !!shots]);
  if (pair) { fs.mkdirSync(shots, { recursive: true }); fs.writeFileSync(`${shots}/photo-${name}.jpg`, Buffer.from(pair, 'base64')); }
  for (const [what, a, b] of rows) { const d = a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / 3; all.push(d); console.log(`${name.padEnd(12)} ${what.padEnd(28)} photo ${a.join(' ').padEnd(12)} tour ${b.join(' ').padEnd(12)} ${d.toFixed(0).padStart(3)}`); if (d > 30) bad.push(`${name}, ${what}: ${d.toFixed(0)} of 255 away from the photo`); }
}
const mean = all.reduce((a, b) => a + b) / all.length; console.log(`${all.length} surfaces, on average ${mean.toFixed(1)} of 255 away from the photo, at most ${Math.max(...all).toFixed(0)}`); if (mean > 12) bad.push(`the rooms are on average ${mean.toFixed(1)} away from the photos`);
report('photos', [...bad, ...log]); await browser.close(); site.close();
