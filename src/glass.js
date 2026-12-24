// Liquid glass for the dock: a displacement map shaped like a thick rounded lens bends what lies behind its rim.
// Only Chromium can run an SVG filter on the backdrop; every other browser keeps the plain blurred glass of style.css.
const can = () => { const b = navigator.userAgentData?.brands; return !!b?.some((q) => /Chromium/.test(q.brand)) && !matchMedia('(pointer: coarse)').matches && CSS.supports('backdrop-filter', 'url(#a)'); };

function map(w, h, r, rim) {
  const c = document.createElement('canvas'), k = 0.5, W = (c.width = Math.max(2, Math.round(w * k))), H = (c.height = Math.max(2, Math.round(h * k))), x = c.getContext('2d'), I = x.createImageData(W, H), D = I.data;
  for (let j = 0, p = 0; j < H; j++) for (let i = 0; i < W; i++, p += 4) {
    const a = (i + 0.5) / k - w / 2, b = (j + 0.5) / k - h / 2, qx = Math.abs(a) - (w / 2 - r), qy = Math.abs(b) - (h / 2 - r), l = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)), d = r - l - Math.min(Math.max(qx, qy), 0); // distance to the edge
    let nx = 0, ny = 0; if (qx > 0 && qy > 0) { nx = (Math.sign(a) * qx) / l; ny = (Math.sign(b) * qy) / l; } else if (qx > qy) nx = Math.sign(a); else ny = Math.sign(b);
    const t = Math.min(1, Math.max(0, d / rim)), s = (1 - Math.sqrt(1 - (1 - t) ** 2)) * (d < 0 ? 0 : 1); // quarter-round bevel: strongest at the very edge
    D[p] = 128 - nx * s * 127; D[p + 1] = 128 - ny * s * 127; D[p + 2] = 128; D[p + 3] = 255;
  }
  x.putImageData(I, 0, 0); return c.toDataURL();
}

export function glass(el) {
  if (!can()) return; const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('width', 0); s.setAttribute('height', 0); s.style.position = 'absolute'; s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<filter id="lens" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB" filterUnits="objectBoundingBox" primitiveUnits="userSpaceOnUse"><feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/><feImage x="0" y="0" result="m" preserveAspectRatio="none"/><feDisplacementMap in="b" in2="m" scale="58" xChannelSelector="R" yChannelSelector="G"/></filter>';
  document.body.appendChild(s); const im = s.querySelector('feImage'); let last = '';
  new ResizeObserver(() => { const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight), key = w + 'x' + h; if (!w || !h || key === last) return; last = key; im.setAttribute('width', w); im.setAttribute('height', h); im.setAttribute('href', map(w, h, h / 2, 21)); document.body.classList.add('lens'); }).observe(el);
}
