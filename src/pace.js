// How sharp and how often the scene is drawn. The sharp picture comes first: a device that cannot draw it sixty times a second draws it thirty times, evenly, before it draws it soft,
// and there is a limit below which no device goes. A step down has to prove itself: when fewer pixels bring no more pictures, the pixels were not what took the time, and they come back.
// Every sharpness here counts pixels for one pixel of the page.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// canvas: what the browser shows. Of the scene on it, most: where it can get to; start: where it begins; floor: the least at the full rate; least: what a weak device draws at an even thirty
const CLASS = {
  phone: { canvas: 3, most: 2.5, start: 2, floor: 1.75, least: 1.4 }, tablet: { canvas: 2, most: 2, start: 1.75, floor: 1.5, least: 1.2 },
  strong: { canvas: 2, most: 2, start: 1.75, floor: 1.5, least: 1 }, plain: { canvas: 2, most: 1.75, start: 1.5, floor: 1.25, least: 1 },
};
export function limits(dpr, kind) { const q = { ...CLASS[kind] }; for (const id in q) q[id] = Math.min(dpr, q[id]); q.floor = Math.min(q.floor, Math.max(1, dpr * 0.8)); q.least = Math.min(q.least, Math.max(0.8, dpr * 0.6)); return q; }

export class Pace {
  // set(k): the scene is to be drawn with k from now on; lean(on): the lighter way to draw rooms, on a laptop; fixed: nothing changes by itself, for tests
  constructor(q, { set, lean = null, fixed = false }) { Object.assign(this, q, { set, lean, fixed, kinds: {}, s: null, prev: 0, flow: false, easy: false }); this.clear(); }
  clear() { this.gaps = []; this.time = 0; }
  get k() { return this.fixed ? this.most : this.s?.k ?? this.start; }
  get half() { return !!this.s?.half; }

  // Page, rooms, outside and plan cost the graphics card different amounts, so each kind of place keeps its own state
  to(kind) {
    if (this.s?.kind === kind) return; if (this.s?.trial && !this.s.trial.good) { this.s.k = this.s.trial.k; this.s.trial = null; } // steps down that could not be judged are taken back
    const s = (this.s = this.kinds[kind] ||= { kind, k: this.start, half: false, lean: kind === 'in' && this.lean ? true : null, patience: 4, up: null, trial: null, deaf: 0, again: 0, delay: 20000, later: 0, pause: 30000 });
    s.good = 0; s.up = null; s.look = false; this.anew(); if (this.fixed) return; this.lean?.(!!s.lean); this.set(s.k);
  }
  anew() { this.s.seen = this.s.late = 0; this.clear(); }
  use(k) { this.s.k = k; this.anew(); this.set(k); }

  // is this beat of the screen left out? Every other one at an even thirty; and no phone has to draw a hundred and twenty pictures a second
  skip(now, touch) { const gap = now - this.prev; return this.half ? gap < 24 : touch && gap < 9.5; }
  pause(now) { this.prev = now; this.flow = false; }

  // after every beat; hot: the scene moves and has been drawn. Only pictures that follow each other closely tell how fast a device is
  see(now, drew, hot) {
    const gap = now - this.prev, first = !this.flow; if (drew) this.prev = now; this.flow = hot; if (!hot || first || gap > 1500) return this.clear(); // the time since the last movement is no slow picture
    const L = this.gaps, due = this.half ? 33.4 : 16.7; L.push(gap); this.time += gap; if (L.length < 30 && (L.length < 8 || this.time < 900)) return;
    L.sort((a, b) => a - b); const late = Math.max(L[L.length >> 1], L.reduce((a, b) => a + Math.min(b, due * 2), 0) / L.length) / due; this.clear(); // a long stop, when the browser had other work, weighs no more than one late picture
    this.easy = !this.half && late < 1.05; if (!this.fixed) this.judge(now, late);
  }
  // late: 1 on time, 1.5 every second picture came a beat too late, 2 all of them. One window of thirty pictures proves nothing, the average of three does
  judge(now, late) {
    const s = this.s, fresh = s.up && now - s.up.at < 3000; s.late = s.seen++ ? s.late + (late - s.late) * 0.4 : late; if (late > 1.1) s.good = 0; else if (late < 1.05 || s.k < this.start) s.good++;
    if (s.look && s.late > 1.22) return this.thirty(now); if (fresh && late > 1.1) return this.back(now); if (s.seen < (late > 1.5 ? 2 : 3)) return; s.look = false;
    if (s.late > (s.half ? 1.2 : 1.1)) this.slower(now); else this.faster(now);
  }
  slower(now) {
    const s = this.s, low = s.half ? this.least : this.floor, room = s.k > low + 0.01 && now > s.deaf;
    if (s.trial && s.late > s.trial.late * (1 - 0.4 * (1 - (s.k / s.trial.k) ** 2))) { const { k } = s.trial; s.trial = null; s.deaf = now + 60000; return this.use(k); } // fewer pixels brought next to nothing, compared with the first step down
    if (room) { s.trial ||= { k: s.k, late: s.late }; return this.use(Math.max(low, s.k * clamp(Math.sqrt(0.95 / s.late), 0.75, 0.93))); }
    if (s.lean === false) this.leaner(now, true); else if (!s.half && s.late > 1.22) this.thirty(now);
  }
  faster(now) {
    const s = this.s; if (s.trial) s.trial.good = true; if (s.half && now > s.again && s.good) { s.half = false; s.look = true; s.good = 0; return this.anew(); } // what was in the way may be over: a short look at the full rate, each time after a longer wait
    if (s.good < s.patience) return; s.good = 0; const top = s.half ? this.start : this.most, up = { at: now, k: s.k };
    if (s.k < top - 0.01) { this.use(Math.min(top, s.k * 1.08)); s.up = up; if (s.trial && s.k >= s.trial.k) s.trial = null; } else if (s.lean && !s.half && now > s.later) { this.leaner(now, false); s.up = { ...up, lean: true }; }
  }
  back(now) { const s = this.s, u = s.up; s.up = null; s.patience = Math.min(64, s.patience * 2); if (u.lean) this.leaner(now, true); else this.use(u.k); } // the last step up was one too many
  leaner(now, on) { const s = this.s; s.lean = on; if (on) { s.later = now + s.pause; s.pause *= 3; } this.lean(on); this.anew(); }
  thirty(now) { const s = this.s; s.half = true; s.look = false; s.trial = null; s.again = now + s.delay; s.delay = Math.min(160000, s.delay * 2); this.use(clamp(s.k * Math.sqrt(2 / Math.max(1, s.late)), this.least, this.start)); } // twice the time for one picture
}
