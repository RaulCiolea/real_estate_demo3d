"""Renders the panoramas and the page pictures from scene.blend and prepares them for the site.

    python render.py test                        one small picture, to see that the graphics card is used, with an estimate for the rest
    python render.py panoramas                   9 rooms x 3 hours, 8192 x 4096
    python render.py stills                      the pictures of the page, twice as large as the page needs
    python render.py panoramas --only living kitchen --hours sunset      a part of them

What is finished is skipped, so after an interruption the same line carries on. --cpu allows rendering without a graphics card (slow).
Results: out/assets/pano (panoramas and manifest.json), out/assets/stills (pictures of the page), out/large (the same pictures at full size)."""
import argparse, glob, json, math, os, sys, time
os.environ.setdefault('OPENCV_IO_ENABLE_OPENEXR', '1')
import bpy, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import look

ap = argparse.ArgumentParser(); ap.add_argument('what', choices=['test', 'panoramas', 'stills']); ap.add_argument('--only', nargs='*', default=[]); ap.add_argument('--hours', nargs='*', default=[])
ap.add_argument('--width', type=int, default=8192, help='of the panoramas'); ap.add_argument('--samples', type=int, default=0, help='0: 512 for panoramas, 768 for stills'); ap.add_argument('--scale', type=float, default=2., help='of the stills, against their size on the page')
ap.add_argument('--noise', type=float, default=.01, help='adaptive sampling stops here'); ap.add_argument('--out', default=os.path.join(HERE, 'out')); ap.add_argument('--scene', default=os.path.join(HERE, 'scene.blend')); ap.add_argument('--cpu', action='store_true'); ap.add_argument('--exr', action='store_true', help='keep the linear EXR files too')
o = ap.parse_args(); VIEWS = json.load(open(os.path.join(HERE, 'views.json'))); say = lambda *a: print(*a, flush=True)

def device():
    p = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA'):
        try: p.compute_device_type = kind; p.refresh_devices()
        except Exception: continue
        found = [d for d in p.devices if d.type == kind]
        if found:
            for d in p.devices: d.use = d.type == kind
            return kind, found[0].name
    if not o.cpu: sys.exit('No NVIDIA card found. In Colab choose Runtime > Change runtime type > G4 GPU, then run the cells again. (--cpu renders without one, slowly.)')
    return 'CPU', 'processor'

bpy.ops.wm.open_mainfile(filepath=o.scene); kind, name = device(); say(f'{kind}: {name}, Blender {bpy.app.version_string}')
SC = {s['hour']: s for s in bpy.data.scenes if 'hour' in s}; HOUR = {h['id']: h for h in VIEWS['hours']}; D = bpy.data.objects
for s in SC.values(): s.cycles.device = 'CPU' if kind == 'CPU' else 'GPU'; s.cycles.denoising_use_gpu = kind != 'CPU'
large, pano, page = (os.path.join(o.out, *q) for q in (('large',), ('assets', 'pano'), ('assets', 'stills'))); [os.makedirs(q, exist_ok=True) for q in (large, pano, page)]

def set_up(q):  # doors as they stand in the tour at this spot; what would stand in front of the lens stays out
    for n, d in VIEWS['doors'].items():
        e, k = D[n], q.get('doors', {}).get(n, 0)
        if d.get('slide'): e.location.x = d['slide'] * k
        else: e.rotation_euler.z = d['turn'] * k
    hide = set(q.get('hide', [])); inside = not q.get('terrace')
    for ob in D:
        g = ob.get('grp')
        if g == 'ceiling': ob.visible_camera = not q.get('open', False)  # seen from above the ceiling is left out, but it still keeps the daylight out
        if g and g != 'caps': ob.hide_render = g in hide
        elif g == 'caps': ob.hide_render = not q.get('open', False)
        if ob.type == 'LIGHT' and ob.data.type == 'AREA': ob.hide_render = not inside  # the window portals only help indoors

def render(scene, camera, w, h, samples, noise):
    r, y = scene.render, scene.cycles; scene.camera = D[camera]; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100; y.samples = samples; y.adaptive_threshold = noise; y.adaptive_min_samples = min(64, max(4, samples // 4)); r.filepath = os.path.join(o.out, 'frame.exr')
    f = r.image_settings; f.file_format = 'OPEN_EXR'; f.color_depth = '16'; f.color_mode = 'RGBA'; f.exr_codec = 'ZIP'; t = time.time(); bpy.context.window.scene = scene if bpy.context.window else scene; bpy.ops.render.render(write_still=True, scene=scene.name); t = time.time() - t
    im = bpy.data.images.load(r.filepath, check_existing=False); a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)[::-1].copy(), t

def gain(q, hour): return q.get('gain') or HOUR[hour]['gain'][q['room']]
def extra(q, hour): return HOUR[hour]['terrace'] if q.get('terrace') else (0., 0.)  # contrast and colour outdoors
def keep(name):
    if o.exr: os.replace(os.path.join(o.out, 'frame.exr'), os.path.join(large, name + '.exr'))

def panorama(q, hour):
    n = f"{q['room']}_{hour}"; to = os.path.join(pano, n + '.webp')
    if os.path.exists(to): return say(f'{n}: done before'), 0
    set_up(q); a, t = render(SC[hour], 'pano ' + q['room'], o.width, o.width // 2, o.samples or 512, o.noise); g = Image.fromarray(look.grade(a, gain(q, hour), o.width / 360, True, extra(q, hour)), 'RGBA'); g.resize((o.width // 2, o.width // 4), Image.LANCZOS).save(os.path.join(pano, n + '_m.webp'), quality=86, method=6, exact=True); g.save(to, quality=90, method=4, exact=True); keep(n); say(f'{n}: {t:.0f} s, {os.path.getsize(to) / 1e6:.1f} MB'); manifest(); return None, t
def manifest():  # tells the tour which panoramas exist; it shows them as soon as the visitor stands still at one of these spots
    v = {}
    for q in VIEWS['panoramas']:
        hours = [h for h in HOUR if os.path.exists(os.path.join(pano, f"{q['room']}_{h}.webp"))]
        if hours: v[q['room']] = dict(p=q['p'], yaw=q['yaw'], hours=[int(h) for h in hours], doors={k: q['doors'][k] for k in q['sees']})
    json.dump(dict(views=v), open(os.path.join(pano, 'manifest.json'), 'w'), indent=1)

def over_city(name, g):  # the city behind the windows comes from the tour
    b = os.path.join(HERE, 'backdrop', name + '.webp'); back = Image.open(b).convert('RGBA').resize(g.size, Image.LANCZOS) if os.path.exists(b) else Image.new('RGBA', g.size, (0, 0, 0, 255)); back.alpha_composite(g); return back.convert('RGB')
def still(q):
    n = q['name']; to = os.path.join(page, n + '.webp')
    if os.path.exists(to): return say(f'{n}: done before'), 0
    set_up(q); w, h = round(q['w'] * o.scale), round(q['h'] * o.scale); a, t = render(SC[q['hour']], 'still ' + n, w, h, o.samples or 768, o.noise * .6); fov = 2 * math.degrees(math.atan(.5 / q['f'])); g = Image.fromarray(look.grade(a, gain(q, q['hour']), w / fov, False, extra(q, q['hour'])), 'RGBA')
    g = over_city(n, g)
    g.save(os.path.join(large, n + '.jpg'), quality=95, subsampling=0); g.resize((q['w'], q['h']), Image.LANCZOS).save(to, quality=86, method=6); keep(n); say(f'{n}: {t:.0f} s'); return None, t

if o.what == 'test':
    q = next(v for v in VIEWS['stills'] if v['name'] == 'home'); set_up(q); w, h = 1200, 982; n = o.samples or 128; render(SC['58'], 'still home', 64, 52, 1, 1.); a, t = render(SC['58'], 'still home', w, h, n, o.noise)  # the first picture only loads scene and kernels
    over_city('home', Image.fromarray(look.grade(a, gain(q, '58'), w / 72), 'RGBA')).save(os.path.join(o.out, 'test.jpg'), quality=92); rate = w * h * n / t; say(f'test: {t:.0f} s, {rate / 1e6:.0f} million samples a second')
    P = sum(1 for _ in VIEWS['panoramas']) * 3 * 8192 * 4096 * 512; T = sum(v['w'] * v['h'] * 4 * 768 for v in VIEWS['stills']); say(f'at this speed: panoramas {P / rate / 60:.0f} minutes, stills {T / rate / 60:.0f} minutes, at most; plain areas stop earlier')
else:
    jobs = [(panorama, (q, h)) for h in HOUR for q in VIEWS['panoramas'] if (not o.only or q['room'] in o.only) and (not o.hours or HOUR[h]['name'].lower() in [x.lower() for x in o.hours])] if o.what == 'panoramas' else [(still, (q,)) for q in sorted(VIEWS['stills'], key=lambda q: q['hour']) if not o.only or any(q['name'].startswith(x) for x in o.only)]
    spent = 0; done = 0; t0 = time.time()
    for i, (f, a) in enumerate(jobs):
        t = f(*a)[1]
        if t: spent += time.time() - t0; done += 1; say(f'   {i + 1} of {len(jobs)}, about {spent / done * (len(jobs) - i - 1) / 60:.0f} minutes left')
        t0 = time.time()
    say('finished')
