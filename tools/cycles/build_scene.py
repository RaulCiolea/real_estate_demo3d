"""Builds the Cycles scene of the apartment (scene.blend) for a strong graphics card, for example a G4 in Google Colab.

    RE_WORK=/work/folder python tools/cycles/build_scene.py out/scene.blend

It takes the finished rooms that tools/apartment/build.py left in RE_WORK/apt/apt.blend, together with the full-size textures in RE_WORK/tex, and adds
what a path tracer can do better than a browser: real glass, relief, fabric sheen, lamps with a size, sun and sky as light sources.
Strength and colour of every light are the ones that the tour uses, so a rendering and the live picture of the same spot fit on top of each other.
The file holds three scenes, Midday, Sunset and Night. They share the rooms and the cameras and differ only in sun, sky, lamps and exposure."""
import json, math, os, sys
import bpy, numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__)); WK = os.environ['RE_WORK']; OUT = os.path.abspath(sys.argv[1]); VIEWS = json.load(open(os.path.join(HERE, 'views.json')))
bpy.ops.wm.open_mainfile(filepath=WK + '/apt/apt.blend'); S = bpy.context.scene
plan = lambda x, y, z: Vector((x, -z, y))  # plan axes (x right, y up, z towards the terrace) to Blender's

# ---------------------------------------------------------------- textures: full size, packed into the file
def pack(im):
    import cv2
    src = bpy.path.abspath(im.filepath)
    if not os.path.isfile(src): return  # made by this script and packed already
    name = os.path.splitext(os.path.basename(src))[0]; to = os.path.join(WK, 'cycles', name + '.jpg'); os.makedirs(os.path.dirname(to), exist_ok=True); normal = name.endswith('_n')
    cv2.imwrite(to, cv2.imread(src, cv2.IMREAD_UNCHANGED), [cv2.IMWRITE_JPEG_QUALITY, 82 if normal else 72 if name.endswith('_r') else 87, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444 if normal else cv2.IMWRITE_JPEG_SAMPLING_FACTOR_420])  # the whole file stays below 25 MB, the most that GitHub takes in the browser
    space = im.colorspace_settings.name; im.filepath = to; im.reload(); im.colorspace_settings.name = space; im.pack()

def tone(nt, b):  # how light a fabric is on average: its colour times its texture. A dark cloth shimmers less
    v = b.inputs['Base Color'].default_value[1]; s = b.inputs['Base Color'].links; todo = [s[0].from_node] if s else []
    while todo:
        n = todo.pop()
        if n.type == 'TEX_IMAGE': a = np.empty(len(n.image.pixels), np.float32); n.image.pixels.foreach_get(a); a = a.reshape(-1, 4)[:, 1]; v *= float(np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).mean())
        todo += [l.from_node for i in n.inputs for l in i.links]
        if n.type == 'MIX': v *= max((i.default_value[1] for i in n.inputs if i.type == 'RGBA' and not i.links), default=1.)
    return v
def texture(nt, name, linear=True):
    im = bpy.data.images.get(name) or bpy.data.images.load(f'{WK}/tex/{name}'); im.name = name
    if linear: im.colorspace_settings.name = 'Non-Color'
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; return t

# ---------------------------------------------------------------- materials
meta = json.load(open(WK + '/apt/mats.json')); principled = lambda m: next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
SHEEN = dict(sofa=.45, pillow=.45, throwb=.6, drapel=.35, drape=.35, olive=.4, linen=.25, bedfab=.4, throwd=.6, throwg=.6, greenth=.6, charfab=.35, towel=.5, rug1=.5, rug2=.5)
COAT = dict(ceramic=(.6, .04), lacquer=(.15, .3), calacatta=(.35, .06), hob=(.6, .02), screen=(.12, .05), amber=(.5, .04), artmat=(1., .04))  # artmat: the mount of a print, behind the same glass as the print
for m in bpy.data.materials:
    if not m.node_tree or m.name not in meta: continue
    d, nt, b = meta[m.name], m.node_tree, principled(m); L = nt.links
    if not b: continue
    if d.get('rtex'):  # the texture varies the roughness around the value of the material
        t = texture(nt, d['rtex'] + '.pgm'); k = nt.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = d['rough'] * 1.6; L.new(t.outputs[0], k.inputs[0]); L.new(k.outputs[0], b.inputs['Roughness'])
    if m.name in SHEEN: b.inputs['Sheen Weight'].default_value = SHEEN[m.name] * min(1, max(.1, 2.2 * tone(nt, b))); b.inputs['Sheen Roughness'].default_value = .45; b.inputs['Specular IOR Level'].default_value = .25
    if m.name == 'screen': b.inputs['Specular IOR Level'].default_value = .2  # anti-reflection coating
    if m.name in COAT: b.inputs['Coat Weight'].default_value, b.inputs['Coat Roughness'].default_value = COAT[m.name]
    if m.name.startswith('walnut'):  # open pores of the veneer, a few hundredths of a millimetre deep
        t = next(n for n in nt.nodes if n.type == 'TEX_IMAGE'); u = nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .35; u.inputs['Distance'].default_value = .0006; L.new(t.outputs[0], u.inputs['Height']); L.new(u.outputs[0], b.inputs['Normal'])
    if m.name == 'rug2':  # worn patches, the same noise at the same place as in src/apartment.js
        fr = lambda v: v - np.floor(v)
        def rh(x, y): a, c = fr(x * .1031), fr(y * .1031); k = a * (c + 33.33) + c * (a + 33.33) + a * (a + 33.33); return fr((a + k + c + k) * (a + k))
        def rn(x, y): i, j = np.floor(x), np.floor(y); f, g = x - i, y - j; f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g); return (rh(i, j) * (1 - f) + rh(i + 1, j) * f) * (1 - g) + (rh(i, j + 1) * (1 - f) + rh(i + 1, j + 1) * f) * g
        x0, z0, lx, lz = 2.5, -3.5, 4., 6.5; X, Z = np.meshgrid(x0 + (np.arange(400) + .5) / 400 * lx, z0 + (np.arange(650) + .5) / 650 * lz); u, v = X * 3.1, Z * 2.3
        n = np.clip((rn(u, v) * .5 + rn(u * 2.3 + 7, v * 2.3 + 7) * .3 + rn(u * 6 + 3, v * 3 + 3) * .2 - .26) / .48, 0, 1); n = (.5 + 1.65 * n * n * (3 - 2 * n)) / 2.15
        im = bpy.data.images.new('rug2_patches', 400, 650, float_buffer=False); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.dstack([n, n, n, np.ones_like(n)]).astype(np.float32).ravel()); im.pack()
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; t.extension = 'EXTEND'; pos = nt.nodes.new('ShaderNodeNewGeometry'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (-x0 / lx, -z0 / lz, 0); mp.inputs['Scale'].default_value = (1 / lx, -1 / lz, 0); L.new(pos.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], t.inputs[0])
        src = b.inputs['Base Color'].links[0].from_socket; k = nt.nodes.new('ShaderNodeVectorMath'); k.operation = 'MULTIPLY'; k2 = nt.nodes.new('ShaderNodeVectorMath'); k2.operation = 'SCALE'; k2.inputs['Scale'].default_value = 2.15; L.new(src, k.inputs[0]); L.new(t.outputs[0], k.inputs[1]); L.new(k.outputs[0], k2.inputs[0]); L.new(k2.outputs[0], b.inputs['Base Color'])
    if m.name == 'sheer':  # as dense as in the tour: the more a fold turns away from the eye, the more threads stand in the way
        def calc(op, *v):
            n = nt.nodes.new('ShaderNodeMath'); n.operation = op
            for i, q in enumerate(v): L.new(q, n.inputs[i]) if hasattr(q, 'links') else setattr(n.inputs[i], 'default_value', q)
            return n.outputs[0]
        geo = nt.nodes.new('ShaderNodeNewGeometry'); dot = nt.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; L.new(geo.outputs['Normal'], dot.inputs[0]); L.new(geo.outputs['Incoming'], dot.inputs[1])
        through = calc('POWER', .56, calc('DIVIDE', 1., calc('MAXIMUM', calc('ABSOLUTE', dot.outputs['Value']), .14)))  # share of the light that passes
        for n in list(nt.nodes):
            for k in (1, 2):
                if n.type == 'MIX_SHADER' and any(l.from_node.type == 'BSDF_TRANSPARENT' for l in n.inputs[k].links): L.new(through if k == 2 else calc('SUBTRACT', 1., through), n.inputs[0])
    if m.name.startswith('leaf'):  # light shines through a leaf
        out = nt.nodes['Material Output']; mix = nt.nodes.new('ShaderNodeMixShader'); tl = nt.nodes.new('ShaderNodeBsdfTranslucent'); c = b.inputs['Base Color'].default_value; tl.inputs[0].default_value = (c[0] * 1.6, c[1] * 1.8, c[2] * .8, 1); mix.inputs[0].default_value = .25; L.new(b.outputs[0], mix.inputs[1]); L.new(tl.outputs[0], mix.inputs[2]); L.new(mix.outputs[0], out.inputs[0])

def pane(name, tint, k, rough=0.):  # a sheet of glass without thickness: straight through, plus the reflection of its two surfaces at that angle; k as in src/apartment.js
    m = bpy.data.materials.get(name)
    if not m: return
    nt = m.node_tree; nt.nodes.clear(); N, L = nt.nodes, nt.links; out = N.new('ShaderNodeOutputMaterial'); mix = N.new('ShaderNodeMixShader'); f = N.new('ShaderNodeFresnel'); geo = N.new('ShaderNodeNewGeometry')
    ior = N.new('ShaderNodeMapRange'); ior.inputs['To Min'].default_value = 1.5; ior.inputs['To Max'].default_value = 1 / 1.5; L.new(geo.outputs['Backfacing'], ior.inputs['Value']); L.new(ior.outputs[0], f.inputs[0])  # from behind, the node would think it looks out of a solid block
    def calc(op, a, b): n = N.new('ShaderNodeMath'); n.operation = op; [L.new(v, n.inputs[i]) if hasattr(v, 'links') else setattr(n.inputs[i], 'default_value', v) for i, v in enumerate((a, b))]; return n.outputs[0]
    F = f.outputs[0]; two = calc('DIVIDE', calc('MULTIPLY', F, 2 * k), calc('ADD', F, 1.)); t = N.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (*tint, 1); g = N.new('ShaderNodeBsdfAnisotropic') if hasattr(bpy.types, 'ShaderNodeBsdfAnisotropic') else N.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = rough
    L.new(two, mix.inputs[0]); L.new(t.outputs[0], mix.inputs[1]); L.new(g.outputs[0], mix.inputs[2]); L.new(mix.outputs[0], out.inputs[0])
pane('glass', (.965, .98, .975), .85); pane('railglass', (.92, .955, .95), .85); pane('smoke', (.175, .17, .165), .5)

# ---------------------------------------------------------------- lamps. Their power is a property of the scene, so three scenes can share them
def lamps(nt):  # value of the scene property "lamps"
    a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_type = 'VIEW_LAYER'; a.attribute_name = 'lamps'; return a.outputs['Fac']
def area(o):  # surface of a mesh in the scene, square metres
    return sum(p.area for p in o.data.polygons)
TINT = (.90, .965, 1.07)  # the tour shows lamp light a little less yellow than it was computed
POWER = {('kitchen', 'led'): (2.2, (1, .75, .47)), ('bathroom1', 'halo'): (5.4, (1, .71, .39)), ('bathroom2', 'halo'): (3.8, (1, .71, .39)), ('bedroom1', 'bulb'): (.34, (1, .72, .44)), ('bedroom2', 'bulb'): (.30, (1, .76, .50))}
glow = {}
for o in bpy.data.objects:
    if o.type == 'MESH' and (o.get('room'), o.data.materials[0].name) in POWER: glow.setdefault((o['room'], o.data.materials[0].name, round(-o.matrix_world.translation.y + sum(v.co.y for v in o.data.vertices) / len(o.data.vertices) * -1, 1) if o.data.materials[0].name == 'bulb' else 0), []).append(o)
for (room, name, z), L_ in glow.items():
    power, col = POWER[room, name]; A = sum(area(o) for o in L_); m = bpy.data.materials.new(f'{name}_{room}_{z}'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*(a * b for a, b in zip(col, TINT)), 1)
    k = nt.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = power / A; nt.links.new(lamps(nt), k.inputs[0]); nt.links.new(k.outputs[0], e.inputs[1]); out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], out.inputs[0])
    for o in L_: o.data.materials[0] = m
for name, col, k_ in (('spot', (1, .85, .66), 14.), ('display', (.72, .84, 1), .35)):  # the lens of a downlight and the clock of the oven: seen, but not needed as light sources
    m = bpy.data.materials.get(name)
    if m:
        nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1); k = nt.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = k_; nt.links.new(lamps(nt), k.inputs[0]); nt.links.new(k.outputs[0], e.inputs[1]); out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], out.inputs[0]); m.cycles.emission_sampling = 'NONE'

def group(name):
    c = bpy.data.collections.new(name); S.collection.children.link(c); return c
rooms = group('Apartment'); light = group('Lamps'); portals = group('Window portals'); eyes = group('Cameras')
for o in list(S.collection.objects):
    S.collection.objects.unlink(o); rooms.objects.link(o)
    if o.type == 'MESH' and o.get('wn'): w = o.modifiers.new('Weighted normals', 'WEIGHTED_NORMAL'); w.weight = 60
    if o.get('grp') == 'caps': o.hide_render = o.hide_viewport = True  # cut surfaces, only for the plan without a ceiling
    if o.type == 'MESH' and o.data.materials and o.data.materials[0].name in ('glass', 'railglass'): o.visible_shadow = True

def spot(i, x, y, z, I, size, blend, part, kind):
    l = bpy.data.lights.new(f'{kind} {i}', 'SPOT'); l.energy = 1; l.spot_size = size; l.spot_blend = blend; l.shadow_soft_size = .034; l.use_nodes = True; nt = l.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (1 * TINT[0], .80 * TINT[1], .60 * TINT[2], 1)
    k = nt.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = 4 * math.pi ** 2 * I * part; nt.links.new(lamps(nt), k.inputs[0]); nt.links.new(k.outputs[0], e.inputs[1]); out = nt.nodes.new('ShaderNodeOutputLight'); nt.links.new(e.outputs[0], out.inputs[0])
    o = bpy.data.objects.new(l.name, l); light.objects.link(o); o.location = plan(x, y - .02, z); o.visible_camera = False; o.visible_glossy = False
for i, (x, y, z, I) in enumerate(json.load(open(WK + '/apt/col.json'))['spots']):
    if z > 3.95 or (x > 2.6 and z > 2.6): I *= .62  # the lamps of the two terraces are dimmer
    spot(i, x, y, z, I, 2 * math.acos(.42), .51 / .58, .9, 'Downlight'); spot(i, x, y, z, I, math.pi * .995, 1, .1, 'Halo')
for i, (x0, x1, z) in enumerate(((-3.40, -1.0, 3.98), (.05, 1.57, 3.98), (3.0, 5.1, 2.60))):  # tells Cycles where daylight comes in
    l = bpy.data.lights.new(f'Portal {i}', 'AREA'); l.shape = 'RECTANGLE'; l.size = x1 - x0; l.size_y = 2.33; l.cycles.is_portal = True; o = bpy.data.objects.new(l.name, l); portals.objects.link(o); o.location = plan((x0 + x1) / 2, 1.215, z); o.rotation_euler = (math.radians(-90), 0, 0)

# ---------------------------------------------------------------- doors turn around their hinges, terrace doors slide
def pivot(name, at):
    e = bpy.data.objects.new(name, None); e.empty_display_size = .15; e.location = plan(at[0], 0, at[1]); rooms.objects.link(e); bpy.context.view_layer.update()
    for o in list(rooms.objects):
        if o.get('grp') == name: m = o.matrix_world.copy(); o.parent = e; o.matrix_parent_inverse = e.matrix_world.inverted(); o.matrix_world = m
    return e
for name, d in VIEWS['doors'].items():
    e = pivot(name, d.get('hinge', [0, 0]))
    if name.startswith('door_bath'): e.scale = (1.0103, 1, 1.0053); e.location.x -= .0026  # the leaves fill their frames, as in the tour (FIT in src/apartment.js)
    e['slide'] = d.get('slide', 0.); e['turn'] = d.get('turn', 0.)

# ---------------------------------------------------------------- cameras: one panorama per room, and the pictures of the page
def camera(name, p):
    c = bpy.data.cameras.new(name); o = bpy.data.objects.new(name, c); eyes.objects.link(o); o.location = plan(*p); c.clip_start = .02; c.clip_end = 400; return c, o
for q in VIEWS['panoramas']:
    c, o = camera('pano ' + q['room'], q['p']); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; o.rotation_euler = (math.radians(90), 0, -q['yaw']); o['view'] = json.dumps(q)
for q in VIEWS['stills']:
    c, o = camera('still ' + q['name'], q['p']); d = (plan(*q['t']) - plan(*q['p'])).normalized() if 't' in q else plan(*q['d']).normalized(); up = Vector((0, 0, 1)); r = d.cross(up).normalized(); u = r.cross(d); m = Matrix((r, u, -d)).transposed().to_4x4(); m.translation = plan(*q['p']); o.matrix_world = m
    c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36; f = q['f']; c.lens = f * 36; c.shift_x = .5 - q['c'][0]; c.shift_y = q['c'][1]; c.clip_start = q.get('near', .02); o['view'] = json.dumps(q)

# ---------------------------------------------------------------- how Cycles works
r, y = S.render, S.cycles; r.engine = 'CYCLES'; y.samples = 512; y.use_adaptive_sampling = True; y.adaptive_threshold = .01; y.adaptive_min_samples = 64; y.use_light_tree = True
y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'; y.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; y.denoising_prefilter = 'ACCURATE'; y.denoising_quality = 'HIGH'; y.denoising_use_gpu = True
y.max_bounces = 16; y.diffuse_bounces = 10; y.glossy_bounces = 6; y.transmission_bounces = 8; y.transparent_max_bounces = 24; y.sample_clamp_indirect = 8; y.caustics_reflective = y.caustics_refractive = False; y.blur_glossy = .4
r.film_transparent = True; y.film_transparent_glass = True; y.pixel_filter_type = 'BLACKMAN_HARRIS'; y.filter_width = 1.5; r.resolution_x, r.resolution_y, r.resolution_percentage = 8192, 4096, 100; r.use_persistent_data = True; y.use_auto_tile = False
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'None'; S.display_settings.display_device = 'sRGB'; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '16'; r.image_settings.color_mode = 'RGBA'; r.image_settings.exr_codec = 'ZIP'; S.unit_settings.system = 'METRIC'

# ---------------------------------------------------------------- three hours of the day
STOPS = ((0, .20, .19, .175), (.485, .30, .29, .27), (.515, .98, 1., 1.03), (.62, .80, .92, 1.08), (1, .50, .68, 1.))  # brightness of the sky from straight down to straight up
def sky(name, col, k):
    w = bpy.data.worlds.new(name); w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); N, L = nt.nodes, nt.links; c = N.new('ShaderNodeTexCoord'); s = N.new('ShaderNodeSeparateXYZ'); a = N.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = a.inputs[2].default_value = .5; g = N.new('ShaderNodeValToRGB'); e = g.color_ramp.elements
    while len(e) > 1: e.remove(e[-1])
    e[0].position = 0; e[0].color = (*STOPS[0][1:], 1)
    for p, *q in STOPS[1:]: x = e.new(p); x.color = (*q, 1)
    m = N.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = 'MULTIPLY'; m.inputs[0].default_value = 1; m.inputs[7].default_value = (*col, 1); b = N.new('ShaderNodeBackground'); b.inputs[1].default_value = k; o = N.new('ShaderNodeOutputWorld')
    L.new(c.outputs['Generated'], s.inputs[0]); L.new(s.outputs[2], a.inputs[0]); L.new(a.outputs[0], g.inputs[0]); L.new(g.outputs[0], m.inputs[6]); L.new(m.outputs[2], b.inputs[0]); L.new(b.outputs[0], o.inputs[0]); w.cycles.sampling_method = 'MANUAL'; w.cycles.sample_map_resolution = 512; return w
scenes = []
for h in VIEWS['hours']:
    sc = S.copy() if scenes else S; sc.use_fake_user = True; scenes.append((sc, h))  # without a user a copied scene would not be saved
for sc, h in scenes:
    sc.name = h['name']; sc.world = sky('Sky ' + h['name'], h['sky'], h['skyI']); sc['lamps'] = float(h['lamp']); sc['hour'] = h['id']; sc['views'] = json.dumps(dict(hour=h)); sc.view_settings.exposure = math.log2(h['gain']['living'][1])
    if h['sunI'] > 0:
        l = bpy.data.lights.new('Sun ' + h['name'], 'SUN'); l.energy = math.pi * h['sunI']; l.color = h['sun']; l.angle = 2 * h['radius']; o = bpy.data.objects.new(l.name, l); sc.collection.objects.link(o); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = plan(*h['dir']).normalized().to_track_quat('Z', 'Y')
    sc.camera = bpy.data.objects['still home']; sc.render.resolution_x, sc.render.resolution_y = 1600, 1309
bpy.context.window.scene = next(sc for sc, h in scenes if h['name'] == 'Sunset') if bpy.context.window else None
used = [im for im in bpy.data.images if im.users and im.source == 'FILE']
for im in used: pack(im)
for im in [i for i in bpy.data.images if not i.users]: bpy.data.images.remove(im)
os.makedirs(os.path.dirname(OUT), exist_ok=True); bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
print('saved', OUT, round(os.path.getsize(OUT) / 1e6, 1), 'MB,', len(rooms.objects), 'objects,', len(light.objects), 'lights,', len(eyes.objects), 'cameras')
