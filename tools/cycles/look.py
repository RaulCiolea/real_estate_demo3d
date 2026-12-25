"""The look of the tour, for renderings from Cycles: the same exposure, bloom and tone curve as src/post.js, so that a rendering and the live picture match."""
import numpy as np

LUMA = np.array([.2126, .7152, .0722], np.float32)
A = np.array([[.842479062253094, .0784335999999992, .0792237451477643], [.0423282422610123, .878468636469772, .0791661274605434], [.0423756549057051, .0784336, .879142973793104]], np.float32)
B = np.array([[1.19687900512017, -.0980208811401368, -.0990297440797205], [-.0528968517574562, 1.15190312990417, -.0989611768448433], [-.0529716355144438, -.0980434501171241, 1.15107367264116]], np.float32)

def agx(c, extra=(0., 0.)):
    """linear light (after exposure) to display values 0..1; extra = contrast and colour that the tour adds on the terrace"""
    k, m = 1.1 + extra[0], 1.1 + extra[1]; c = np.clip(np.log2(np.maximum(c @ A.T, 1e-10)), -12.47393, 4.026069); c = (c + 12.47393) / (4.026069 + 12.47393); x2 = c * c; x4 = x2 * x2
    c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + .4298 * x2 + .1191 * c - .00232
    c = np.maximum(c, 0) ** k; l = (c @ LUMA)[..., None]; c = l + m * (c - l); return np.clip(c @ B.T, 0, 1)

def _blur(c, sx, sy, wrap):
    """gaussian blur; sx may differ from line to line (a panorama is stretched towards the ceiling and the floor)"""
    h, w = c.shape[:2]; f = np.fft.rfftfreq(w)[None, :, None]; g = np.exp(-2 * (np.pi * np.broadcast_to(np.minimum(sx, w / 6), (h,))[:, None, None] * f) ** 2)
    if wrap: c = np.fft.irfft(np.fft.rfft(c, axis=1) * g, n=w, axis=1)
    else: c = np.fft.irfft(np.fft.rfft(np.concatenate([c, c[:, ::-1]], 1), axis=1) * np.exp(-2 * (np.pi * np.broadcast_to(sx, (h,))[:, None, None] * np.fft.rfftfreq(2 * w)[None, :, None]) ** 2), n=2 * w, axis=1)[:, :w]
    d = np.concatenate([c, c[::-1]], 0); f = np.fft.rfftfreq(2 * h)[:, None, None]; return np.fft.irfft(np.fft.rfft(d, axis=0) * np.exp(-2 * (np.pi * sy * f) ** 2), n=2 * h, axis=0)[:h].astype(np.float32)

def join(c, w=64):
    """the two ends of a panorama are denoised apart from each other; what differs between them fades out over a few columns"""
    a, b = c[:, :4].mean(1), c[:, -4:].mean(1); d = np.stack([np.convolve(np.pad(b[:, i] - a[:, i], 12, 'edge'), np.ones(25) / 25, 'valid') for i in range(3)], -1); m = .08 * (a + b); d = np.clip(d, -m, m)[:, None] / 2
    k = (np.cos(np.linspace(0, np.pi, w, dtype=np.float32)) * .5 + .5)[None, :, None]; c = c.copy(); c[:, :w] += d * k; c[:, -w:] -= d * k[:, ::-1]; return c

def bloom(c, degree, panorama, strength=.055, threshold=2.8):
    """the small glow around lamps; degree = picture points per degree of view"""
    import cv2
    h, w = c.shape[:2]; k = max(1, int(degree * 360 / 2048)); s = cv2.resize(c, (w // k, h // k), interpolation=cv2.INTER_AREA) if k > 1 else c; m = s.max(-1, keepdims=True); t = np.clip((m - threshold) / (threshold * 1.4), 0, 1); s = np.minimum(s * t * t * (3 - 2 * t), 10); H = s.shape[0]; q = degree / k
    stretch = 1 / np.maximum(np.cos((np.arange(H) + .5) / H * np.pi - np.pi / 2), .02) if panorama else np.ones(H); out = sum(_blur(s, a * q * stretch, a * q, panorama) for a in (.08, .2, .5, 1.1, 2.4))
    return c + strength * (cv2.resize(out, (w, h), interpolation=cv2.INTER_LINEAR) if k > 1 else out)

def grade(rgba, gain, degree, panorama=False, extra=(0., 0.)):
    """rgba: linear, alpha premultiplied, as Cycles writes it. Returns 8-bit RGBA, not premultiplied"""
    import cv2
    a = np.clip(cv2.bilateralFilter(rgba[..., 3].astype(np.float32).copy(), 9, .10, 3.), 0, 1)[..., None]  # the denoiser cleans the colours only; this takes the grain out of the panes and leaves every edge alone
    c = np.maximum(rgba[..., :3], 0) * np.asarray(gain, np.float32); c = join(c) if panorama else c; c = bloom(c, degree, panorama); c = agx(c / np.maximum(a, 1e-3) * (a > 1e-3), extra)
    rng = np.random.default_rng(7); n = rng.random(c.shape[:2] + (1,), np.float32) - .5; return np.concatenate([np.clip(c * 255 + .5 + n * .8, 0, 255), a * 255 + .5], -1).astype(np.uint8)
