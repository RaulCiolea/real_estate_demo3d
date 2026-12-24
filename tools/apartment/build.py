import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import json,time
import bpy;bpy.ops.wm.read_factory_settings(use_empty=True)
from lib import *;import mats,shell,furn,kitchen,living,hall,bedrooms,baths,balcony
t=time.time();col=shell.build();print('shell',time.time()-t,flush=True);[f() for f in(kitchen.kitchen,living.living,hall.hall,bedrooms.bedroom1,bedrooms.bedroom2,baths.bath1,baths.bath2,balcony.balcony)];print('rooms',time.time()-t,flush=True)
n=sum(len(p.vertices)-2 for o in bpy.data.objects for p in o.data.polygons);print('tris',n,len(bpy.data.objects))
big=sorted(((sum(len(p.vertices)-2 for p in o.data.polygons),o.name) for o in bpy.data.objects),reverse=True)[:14];print(big)
json.dump(dict(walls=col,fixtures=furn.COL,spots=furn.SP),open(WK+'/apt/col.json','w'))
json.dump({k:{a:b for a,b in v.items()} for k,v in MATS.items()},open(WK+'/apt/mats.json','w'))
bpy.ops.wm.save_as_mainfile(filepath=WK+'/apt/apt.blend');print('saved',time.time()-t)
