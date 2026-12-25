"""quick path-traced check of rooms from the photo viewpoints: preview.py out.jpg camera size samples module[,module]"""
import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import json,time,importlib
import bpy;bpy.ops.wm.read_factory_settings(use_empty=True)
from lib import *;import mats,shell,furn
# name: position, look direction, focal px, reference width/height, principal point
CAMS=dict(
 kitchen_1=((-.02,1.13,1.79),(-1,0,0),1403.5,1400,1050,(817,595),.72),
 oven=((-5.62,1.12,1.95),(.10,-.42,1),700,800,600,(400,300),.05),
 sink=((-5.55,1.40,2.05),(-1,-.42,.30),640,800,600,(400,300),.05),
 kitchen_z=((-3.6,1.62,2.05),(-1,-.42,.12),620,800,600,(400,300),.05),
 kitchen_s=((-5.35,1.62,2.35),(-1,-.95,.34),620,800,600,(400,300),.05),
 kitchen_o=((-5.55,1.30,1.95),(.12,-.35,1),520,800,600,(400,300),.05),
 living_1=((-2.63,1.18,-3.1),(0,0,1),1085,1400,1050,(682,502),2.1),
 living_2=((-.24,1.093,1.68),(-1,0,0),842,1400,1050,(745,537),.52),
 sofa=((-3.2,1.45,.2),(1,-.38,.55),640,1000,750,(500,375),.05),
 bedroom1_1=((2.757,1.25,-2.388),(.329,0,.944),713,1400,1050,(700,520),.05),
 bedf=((2.757,1.25,-2.388),(.36,-.36,1.0),1000,1000,750,(500,375),.05),
 bedc=((2.757,1.25,-2.388),(.60,-.42,1.0),1150,800,600,(400,300),.05),
 bed1=((2.95,1.45,-1.35),(.60,-.45,.95),560,800,600,(400,300),.05),
 bedroom1_2=((3.1,1.5,2.1),(.55,-.15,-1),560,1000,750,(500,375),.05),
 bedroom2_1=((.35,1.065,-2.85),(0,0,1),1088,1400,1050,(810,580),1.73),
 bedroom2_2=((1.2,1.5,2.9),(-.35,-.18,-1),560,1000,750,(500,375),.05),
 bed2=((.55,1.25,-1.0),(.95,-.62,1.0),620,1000,750,(500,375),.05),
 chair=((1.32,1.22,.62),(-.62,-.62,.92),900,800,600,(400,300),.05),
 hall_1=((-4.64,1.20,-1.90),(1,0,0),711,1400,1050,(712,515),1.75),
 hall_2=((2.1,1.45,-2.0),(-1,-.06,-.08),560,1000,750,(500,375),.05),
 bathroom1_1=((1.07,1.094,-2.36),(0,0,-1),735,1400,1050,(685,515),.82),
 bathroom1_2=((.75,1.62,-3.35),(.62,-.42,-1),560,800,600,(400,300),.05),
 basin1=((1.30,1.52,-4.35),(1,-1.02,.42),620,800,600,(400,300),.05),
 basin2=((-1.05,1.55,-4.75),(.42,-1.1,-1),620,800,600,(400,300),.05),
 bathroom2_1=((-.777,1.285,-3.027),(-.349,0,-.937),705,1400,1050,(700,522),.42),
 bathroom2_2=((-1.7,1.62,-3.5),(.55,-.35,-1),560,800,600,(400,300),.05),
 balcony1_1=((-3.87,1.349,5.139),(1,0,0),595,1400,1050,(722,519),.05),
 plan=((-.4,16,.0),(0,-1,0),1000,1000,750,(500,375),.05))
out,cam,size,spp,mods=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),sys.argv[5].split(',')
t=time.time();shell.build()
for m in mods:
    a,_,b=m.partition(':');mod=importlib.import_module(a);getattr(mod,b or a)()
bpy.context.view_layer.update()
for o in bpy.data.objects:
    if cam=='plan' and (re_:=o.get('grp','base'))=='ceiling':o.hide_render=True
    if o.type=='MESH' and o.get('wn'):md=o.modifiers.new('w','WEIGHTED_NORMAL');md.weight=60
n=sum(len(o.data.polygons) for o in bpy.data.objects if o.type=='MESH')
ps,d,f,w,h,pp,clip=CAMS[cam];c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);S.collection.objects.link(co);S.camera=co
d=Vector(d).normalized();up=Vector((0,1,0)) if abs(d.y)<.99 else Vector((0,0,-1));r=d.cross(up).normalized();u=r.cross(d)
M=Matrix((B(*r),B(*u),-B(*d))).transposed().to_4x4();M.translation=B(*ps);co.matrix_world=M
c.sensor_fit='HORIZONTAL';c.sensor_width=36;c.lens=f/w*36;c.shift_x=.5-pp[0]/w;c.shift_y=(pp[1]-h/2)/w;c.clip_start=clip
wd=bpy.data.worlds.new('w');S.world=wd;wd.use_nodes=True;bg=wd.node_tree.nodes['Background'];bg.inputs[0].default_value=(.75,.86,1,1);bg.inputs[1].default_value=float(os.environ.get('BG','2.2'))
L=bpy.data.lights.new('sun','SUN');L.energy=float(os.environ.get('SUN','0'));L.angle=.01;L.color=(1,.93,.82);lo=bpy.data.objects.new('sun',L);S.collection.objects.link(lo);sd=B(-.18,.508,.842).normalized();lo.rotation_mode='QUATERNION';lo.rotation_quaternion=sd.to_track_quat('Z','Y')
for i,(x,y,z,I) in enumerate(furn.SP):
    L=bpy.data.lights.new('s','SPOT');L.energy=float(os.environ.get('SPOT','26'))*I;L.spot_size=math.radians(96);L.spot_blend=.75;L.shadow_soft_size=.03;L.color=(1,.82,.63);o=bpy.data.objects.new('s',L);S.collection.objects.link(o);o.location=B(x,y-.02,z)
S.render.engine='CYCLES';S.cycles.samples=spp;S.cycles.use_denoising=True;S.cycles.denoiser='OPENIMAGEDENOISE';S.cycles.max_bounces=8;S.cycles.diffuse_bounces=5;S.cycles.glossy_bounces=4;S.cycles.transparent_max_bounces=12;S.cycles.sample_clamp_indirect=6;S.cycles.caustics_reflective=False;S.cycles.caustics_refractive=False
S.render.resolution_x=size;S.render.resolution_y=int(size*h/w);S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast' if 0 else 'None';S.view_settings.exposure=float(os.environ.get('EXPO','0.6'))
S.render.image_settings.file_format='JPEG';S.render.image_settings.quality=90;S.render.filepath=os.path.abspath(out)
S.render.threads_mode='AUTO';print('build',round(time.time()-t,1),'polys',n,flush=True);bpy.ops.render.render(write_still=True);print('done',round(time.time()-t,1))
