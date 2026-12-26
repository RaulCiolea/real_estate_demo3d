// The control of sharpness and rate (src/pace.js) on imagined devices, five minutes of movement each: does the picture stay sharp, and does a device that is only disturbed keep its full rate?
// A picture takes `cpu + gpu * k * k` milliseconds, k pixels for one pixel of the page, and appears with the next beat of the screen. `trouble` is what has nothing to do with the number of pixels:
// a share of pictures that come a beat late, and now and then a long stop, as while a page loads or scrolls.
//   node tests/pace.mjs
import { Pace, limits } from '../src/pace.js'; import { report } from './lib.mjs';
const rnd = ((a) => () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; })(7);
function run(o) {
  const q = limits(o.dpr, o.class), hz = o.hz || 60, beat = 1000 / hz, touch = /phone|tablet/.test(o.class), log = { least: 9, sum: 0, n: 0, half: 0, time: 0, changes: 0, flips: 0, soft: 0 }; let lean = false;
  const p = new Pace(q, { set() { log.changes++; }, lean: o.class === 'strong' ? (on) => { lean = on; } : null }); p.to(o.kind || 'out'); log.changes = 0;
  let now = 0, free = 0, busy = 0, was = false; const end = (o.secs || 300) * 1000; // free: when the graphics card is done with the last picture; busy: other work of the browser after it
  while (now < end) {
    now += beat; if (busy) { const t = busy; busy = 0; if (o.cpu + t > (p.half ? 2 : 1) * beat) { now += Math.ceil((o.cpu + t) / beat - 1) * beat; if (p.half) now -= beat; } } const moving = !o.pauses || now % 1600 < 1000; if (p.skip(now, touch)) continue; if (free > now + beat * 0.98) continue; // the last two pictures are still on their way: this beat shows nothing new
    const t = o.cpu + (lean ? 0 : o.city || 0) + o.gpu * p.k * p.k * (o.heat && now > o.heat * 1000 ? 1.6 : 1); free = Math.max(now, free) + t; busy = 0; if (o.late && rnd() < o.late) busy = 12 + rnd() * 12; if (o.stops && rnd() < o.stops) busy = 60 + rnd() * 240;
    const drawn = p.prev; if (moving) p.see(now, true, true); else { p.see(now, false, false); continue; } const gap = now - drawn; if (gap < 1000) { log.time += gap; log.half += p.half ? gap : 0; log.sum += p.k * gap; log.n++; if (p.k < 0.98 * q.start) log.soft += gap; } log.least = Math.min(log.least, p.k); if (p.half !== was) { was = p.half; log.flips++; }
  }
  return { ...log, mean: log.sum / log.time, fps: (1000 * log.n) / log.time, half: log.half / log.time, soft: log.soft / log.time, end: p.k, q, lean };
}
const strong = { class: 'phone', dpr: 3, cpu: 2, gpu: 0.8 }, checks = [
  ['strong phone', strong, (r) => r.least >= 2 && r.end >= 2.49 && r.fps > 59 && !r.half],
  ['strong phone, every 20th picture late', { ...strong, late: 0.05 }, (r) => r.least >= 1.75 && r.mean > 2.1 && !r.half],
  ['strong phone, every 8th picture late and long stops', { ...strong, late: 0.12, stops: 0.01 }, (r) => r.least >= 1.75 && r.mean > 1.9 && !r.half],
  ['strong phone, every third picture late', { ...strong, late: 0.34, stops: 0.01 }, (r) => r.least >= 1.75 && r.mean > 1.9],
  ['strong phone that saves power, 30 pictures a second', { ...strong, hz: 30 }, (r) => r.least >= 1.75 && r.mean > 1.95 && r.soft < 0.02],
  ['strong phone, 120 Hz', { ...strong, hz: 120 }, (r) => r.least >= 2 && r.end >= 2.49 && r.fps > 58 && !r.half],
  ['strong phone, short movements', { ...strong, late: 0.05, pauses: true }, (r) => r.least >= 1.75 && r.mean > 1.95 && !r.half],
  ['strong phone that grows hot', { ...strong, gpu: 1.9, heat: 100 }, (r) => r.least >= 1.75 && r.mean > 1.9 && r.fps > 55],
  ['phone of six years ago', { class: 'phone', dpr: 3, cpu: 4, gpu: 3.2 }, (r) => r.least >= 1.75 && r.fps > 55],
  ['middling phone', { class: 'phone', dpr: 2.6, cpu: 6, gpu: 5 }, (r) => r.least >= 1.75 && r.mean > 1.9 && r.half > 0.8 && r.fps > 28],
  ['weak phone', { class: 'phone', dpr: 2, cpu: 10, gpu: 10 }, (r) => r.least >= 1.2 && r.mean > 1.35 && r.fps > 25],
  ['very weak phone', { class: 'phone', dpr: 3, cpu: 14, gpu: 22 }, (r) => r.least >= 1.4],
  ['tablet', { class: 'tablet', dpr: 2, cpu: 3, gpu: 2.5 }, (r) => r.least >= 1.5 && r.end > 1.95 && r.fps > 58],
  ['strong laptop, fine screen, indoors', { class: 'strong', dpr: 2, cpu: 2, city: 1, gpu: 1.2, kind: 'in' }, (r) => r.least >= 1.75 && r.end > 1.99 && !r.lean && r.fps > 59],
  ['laptop, plain screen, a bit slow, indoors', { class: 'strong', dpr: 1, cpu: 4, city: 5, gpu: 9, kind: 'in' }, (r) => r.least >= 1 && r.fps > 54],
  ['laptop, plain screen, slow, indoors', { class: 'strong', dpr: 1, cpu: 5, city: 4, gpu: 17, kind: 'in' }, (r) => r.least >= 1 && r.half > 0.8 && r.fps > 28],
  ['laptop with a weak card, fine screen', { class: 'strong', dpr: 2, cpu: 5, city: 4, gpu: 6 }, (r) => r.least >= 1.5 && r.fps > 28],
];
for (const [name, o, ok] of checks) { const r = run(o); report(`${name.padEnd(54)} sharpness: least ${r.least.toFixed(2)}, average ${r.mean.toFixed(2)}, at the end ${r.end.toFixed(2)}; ${r.fps.toFixed(0)} pictures a second, ${(r.half * 100).toFixed(0)} % at an even thirty, ${r.changes} changes, ${r.flips} of the rate`, ok(r) ? [] : ['not what was expected']); }
