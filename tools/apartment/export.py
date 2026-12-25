import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import time,json,re
import bpy,numpy as np;WK=os.environ['RE_WORK'];bpy.ops.wm.open_mainfile(filepath=WK+'/apt/apt.blend')
t=time.time();out=[];S=bpy.context.scene;vl=bpy.context.view_layer
def uvarea(tri):a,b,c=tri[:,0],tri[:,1],tri[:,2];return np.abs((b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]))/2
ALL=list(bpy.data.objects)
for o in ALL:S.collection.objects.unlink(o)   # unwrap one object at a time in an otherwise empty scene: many times faster
for o in ALL:
    if o.type!='MESH':continue
    S.collection.objects.link(o)
    me=o.data;lms=float(o.get('lms',1));m=me.materials[0].name
    if o.get('wn'):
        md=o.modifiers.new('w','WEIGHTED_NORMAL');md.weight=60;md.keep_sharp=False;ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m2=bpy.data.meshes.new_from_object(ev);o.modifiers.clear();o.data=m2;me=m2
    sheet='sheet' in o or 'pil' in o or o.name.startswith(('pil','p1','p2','p3','p4','b1p','b2p'))and 'pil' in o
    nl=len(me.loops)
    if lms>0 and not sheet:
        uv=me.uv_layers.new(name='LM');me.uv_layers.active=uv
        for q in vl.objects.selected:q.select_set(False)
        o.select_set(True);vl.objects.active=o;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(66) if 0 else 1.152,island_margin=.0,scale_to_bounds=False,correct_aspect=False);bpy.ops.object.mode_set(mode='OBJECT');me=o.data
    me.calc_loop_triangles();nt=len(me.loop_triangles);L=np.empty(nt*3,np.int32);me.loop_triangles.foreach_get('loops',L);PI=np.empty(nt,np.int32);me.loop_triangles.foreach_get('polygon_index',PI)
    vi=np.empty(nl,np.int32);me.loops.foreach_get('vertex_index',vi);co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3)
    cn=np.empty(nl*3,np.float32);me.corner_normals.foreach_get('vector',cn);cn=cn.reshape(-1,3)
    u0=np.zeros(nl*2,np.float32);me.uv_layers[0].data.foreach_get('uv',u0);u0=u0.reshape(-1,2)
    P=co[vi[L]].reshape(-1,3,3);N=cn[L].reshape(-1,3,3);U=u0[L].reshape(-1,3,2);VI=vi[L].reshape(-1,3)
    A=np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1)/2
    if lms<=0:LM=np.zeros_like(U)
    elif sheet:
        T=np.array(me.materials[0]['tile']);LM=U*T;sz=LM.reshape(-1,2).max(0)-LM.reshape(-1,2).min(0);np_=len(me.polygons)
        if 'pil' in o:half=PI>=np_//2;LM[half]+=np.array([sz[0]+.03,0])
        elif not o.get('twoside') and len(me.vertices)>0:
            # solidified: faces order orig, shell, rim
            w=o['sheet'];qo=None
            rim=None;import math as _m
            # detect counts: orig faces F where verts index < V/2
            V=len(me.vertices)//2;a=(VI>=V).any(1);LM[a]+=np.array([sz[0]+.03,0])
        LM=LM*lms
    else:
        u2=np.empty(nl*2,np.float32);me.uv_layers['LM'].data.foreach_get('uv',u2);LM=u2.reshape(-1,2)[L].reshape(-1,3,2).copy();ua=uvarea(LM).sum();k=np.sqrt(A.sum()/max(ua,1e-12))*lms;LM*=k
    ok=A>1e-10
    # blender -> plan/three coords (x,y up,z): x=X, y=Z, z=-Y
    cv=lambda a:np.stack([a[...,0],a[...,2],-a[...,1]],-1)
    out.append(dict(name=o.name,room=o['room'],grp='ceiling' if re.match(r'(sp|spl|spc|bsp|bspl|bspc|rail|b1r|b2r|vent1|vents)(\.\d+)?$',o.name) else o.get('grp','base'),mat=m,lms=lms,two=int(o.get('twoside',0)),P=cv(P)[ok],N=cv(N)[ok],U=U[ok],LM=LM[ok],VI=VI[ok]))
    S.collection.objects.unlink(o)
import pickle;pickle.dump(out,open(WK+'/apt/geo.pkl','wb'));print('objs',len(out),'tris',sum(len(q['P']) for q in out),time.time()-t)
