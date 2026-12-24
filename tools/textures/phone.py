# Half-size copies (name_m.webp) of the largest surfaces, for phones: less to download and about 120 MB less graphics memory.
# Run it after tex.c, tools/apartment/texout.py or tools/city/trees.py have written new files:  python tools/textures/phone.py
import cv2, numpy as np, os
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets')
for name, q in [('tex/art_c', 84), ('tex/floor_c', 82), ('tex/floor_n', 84), ('tex/floor_r', 82), ('tex/balcony_c', 80), ('tex/terrazzo_c', 80), ('city/trees', 82)]:
    im = cv2.imread(f'{A}/{name}.webp', cv2.IMREAD_UNCHANGED).astype(np.float32); h, w = im.shape[:2]
    if name.endswith('_c') or name == 'city/trees': im[..., :3] = (im[..., :3] / 255) ** 2.2  # colours are averaged as light
    if im.shape[2] == 4: im[..., :3] *= im[..., 3:] / 255
    im = cv2.resize(im, (w // 2, h // 2), interpolation=cv2.INTER_AREA)
    if im.shape[2] == 4: im[..., :3] /= np.maximum(im[..., 3:] / 255, 1 / 255)
    if name.endswith('_c') or name == 'city/trees': im[..., :3] = np.clip(im[..., :3], 0, 1) ** (1 / 2.2) * 255
    if name.endswith('_n'): v = im[..., :3] / 127.5 - 1; im[..., :3] = (v / np.maximum(np.linalg.norm(v, axis=2, keepdims=True), 1e-3) + 1) * 127.5
    out = f'{A}/{name}_m.webp'; cv2.imwrite(out, np.clip(im + .5, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q]); print(name, (w // 2, h // 2), os.path.getsize(f'{A}/{name}.webp') // 1024, '->', os.path.getsize(out) // 1024, 'KB')
