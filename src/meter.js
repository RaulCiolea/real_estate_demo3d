// ?fps in the address: how fast the tour really runs on this device. The upper line follows the last two seconds, the rest counts from the start or from the last press on the panel
export function meter(E, look) {
  const box = document.body.appendChild(document.createElement('pre')), g = E.r.getContext(), info = g.getExtension('WEBGL_debug_renderer_info'), name = info ? g.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'GPU', bins = new Uint32Array(1000), last = new Float32Array(120); let n = 0, sum = 0, max = 0, late = 0, worse = 0, shown = 0, prev = 0, i = 0;
  box.style.cssText = 'position:fixed;z-index:99;left:8px;top:64px;margin:0;padding:8px 10px;background:#000;color:#f3efe7;font:14px/1.45 ui-monospace,monospace;white-space:pre-wrap;max-width:min(92vw,460px);cursor:pointer'; box.className = 'fps';
  const reset = () => { bins.fill(0); last.fill(0); n = sum = max = late = worse = i = 0; }; box.addEventListener('click', reset);
  const at = (q) => { let c = 0; for (let b = 0; b < bins.length; b++) if ((c += bins[b]) >= q * n) return (b + 1) / 4; return 0; };
  const read = () => ({ frames: n, fps: n ? (1000 * n) / sum : 0, p50: at(0.5), p95: at(0.95), p99: at(0.99), max, late, worse, calls: E.r.info.render.calls, triangles: E.r.info.render.triangles, width: E.pw, height: E.ph, gpu: name, ...look() });
  return { reset, read, tick(now, drew) { // only frames that follow one another count: a picture at rest is not a slow one
    const gap = now - prev; prev = now; if (drew && gap < 1500) { n++; sum += gap; max = Math.max(max, gap); late += gap > 25; worse += gap > 50; bins[Math.min(bins.length - 1, Math.floor(gap * 4))]++; last[i++ % last.length] = gap; }
    if (now - shown < 500) return; shown = now; const L = last.filter((v) => v), m = read(), f = (v, d = 1) => v.toFixed(d); if (n) box.textContent = `${f(L.length / (L.reduce((a, b) => a + b, 0) / 1000), 0)} FPS\navg ${f(m.fps)} FPS, p95 ${f(m.p95)} ms, p99 ${f(m.p99)} ms, longest ${f(m.max, 0)} ms\n> 25 ms: ${late}, > 50 ms: ${worse}, of ${n} frames\n${m.calls} draw calls, ${f(m.triangles / 1e6, 2)} M triangles\n${m.width} x ${m.height}, sharpness ${f(m.k, 2)} of ${f(m.screen, 1)}${m.half ? ', steady 30' : ''}${m.thrift ? ', view as a picture while moving' : ''}\n${name}`;
  } };
}
