from lib import *
import os
HOLD=[];COL=[]
class joined:
    """merge everything created inside into one object per material"""
    def __enter__(s):s.n=set(bpy.data.objects.keys());return s
    def __exit__(s,*a):
        by={}
        for o in bpy.data.objects:
            if o.name not in s.n and 'sheet' not in o:by.setdefault((o.data.materials[0].name,o['wn']),[]).append(o)
        for L in by.values():
            if len(L)<2:continue
            with bpy.context.temp_override(active_object=L[0],object=L[0],selected_objects=L,selected_editable_objects=L):bpy.ops.object.join()
class group:
    def __init__(s,x=0,y=0,z=0,ry=0):s.M=Matrix.Translation(B(x,y,z))@rot('y',ry)
    def __enter__(s):s.n=set(bpy.data.objects.keys());return s
    def __exit__(s,*a):
        for o in bpy.data.objects:
            if o.name not in s.n:o.data.transform(s.M);o.data.update()
def solid(x0,z0,x1,z1):COL.append([x0,z0,x1,z1])
# ---------- cloth
CACHE=WK+'/apt/cache/';os.makedirs(CACHE,exist_ok=True)
def simcloth(key,o,cols,frames,thick=0,**kw):
    f=CACHE+key+'.npy';me=o.data
    if os.path.exists(f):
        c=np.load(f)
        if c.size==len(me.vertices)*3:me.vertices.foreach_set('co',c.ravel());me.update();return fin(o,thick)
    for c in cols:
        md=c.modifiers.new('col','COLLISION');c.collision.thickness_outer=kw.get('cth',.006);c.collision.cloth_friction=kw.get('fric',60);c.collision.damping=.6
    if 'pinf' in kw:
        vg=o.vertex_groups.new(name='pin');vg.add([v.index for v in me.vertices if kw['pinf'](v.co.x,v.co.z,-v.co.y)],1.,'REPLACE');kw['pin']='pin'
    md=o.modifiers.new('cl','CLOTH');s=md.settings;s.quality=kw.get('q',8);s.mass=kw.get('mass',.25);s.air_damping=kw.get('air',2);s.tension_stiffness=kw.get('ten',15);s.compression_stiffness=kw.get('comp',15);s.shear_stiffness=5;s.bending_stiffness=kw.get('bend',.4);s.tension_damping=8;s.bending_damping=.5
    if 'pressure' in kw:s.use_pressure=True;s.uniform_pressure_force=kw['pressure'];s.shrink_min=kw.get('shrink',0)
    if 'pin' in kw:s.vertex_group_mass=kw['pin']
    md.collision_settings.use_collision=bool(cols);md.collision_settings.distance_min=kw.get('dist',.006);md.collision_settings.use_self_collision=kw.get('self',False);md.collision_settings.friction=kw.get('fr',60);md.collision_settings.self_friction=20;md.collision_settings.self_distance_min=.006;md.collision_settings.collision_quality=3
    S.gravity=(0,0,0) if kw.get('zero') else (0,0,-9.81);S.frame_start=1;S.frame_end=frames;md.point_cache.frame_end=frames
    for fr in range(1,frames+1):S.frame_set(fr)
    ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m2=ev.to_mesh();c=np.empty(len(m2.vertices)*3);m2.vertices.foreach_get('co',c);ev.to_mesh_clear()
    o.modifiers.clear()
    for cc in cols:cc.modifiers.clear()
    S.frame_set(1);np.save(f,c);me.vertices.foreach_set('co',c);me.update();print('sim',key,flush=True);return fin(o,thick)
def fin(o,thick):
    if thick:
        md=o.modifiers.new('s','SOLIDIFY');md.thickness=thick;md.offset=1
        ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m=bpy.data.meshes.new_from_object(ev);o.modifiers.clear();old=o.data;o.data=m
    o.data.shade_smooth();return o
PIL={}
def pillowmesh(v,sx,sz,press,m):
    n=26;vs=[];fs=[];idx={}
    rr=random.Random(v)
    for s in (0,1):
        for j in range(n+1):
            for i in range(n+1):
                e=i in(0,n) or j in(0,n)
                if s and e:idx[s,i,j]=idx[0,i,j];continue
                u,w=i/n-.5,j/n-.5;idx[s,i,j]=len(vs);vs.append((u*sx,w*sz,(0 if e else (.012 if s==0 else -.012))+noise.noise(Vector((u*4+v*9,w*4,s*7)))*.006*(0 if e else 1)))
        for j in range(n):
            for i in range(n):
                q=[idx[s,i,j],idx[s,i+1,j],idx[s,i+1,j+1],idx[s,i,j+1]];fs.append(q if s==0 else q[::-1])
    me=bpy.data.meshes.new('pil');me.from_pydata(vs,[],fs);uv=me.uv_layers.new(name='UVMap');t=MATS[m]['tile']
    for p in me.polygons:
        for li in p.loop_indices:
            c=vs[me.loops[li].vertex_index];uv.data[li].uv=(c[0]/t[0],c[1]/t[1])
    o=obj('pil',me,m,.9,None,180);o['pil']=(sx,sz);simcloth(f'pil{v}',o,[],45,zero=True,pressure=press,ten=20,comp=20,bend=.6,shrink=-.02,air=5);return o
def pillow(name,v,sx,sz,press,m,x,y,z,ry=0,rx=0,rz=0,lms=.9):
    o=pillowmesh(v,sx,sz,press,m);o.name=name
    o.data.transform(Matrix.Translation(B(x,y,z))@rot('y',ry)@rot('x',rx)@rot('z',rz));o.data.update();o['pil']=(sx,sz);return o
def curtain(name,x0,x1,z,m,y0=.015,y1=2.66,pitch=.105,amp=.045,seed=0,gather=0):
    """hanging cloth: folds of uneven width and depth, tight under the rail and opening towards the floor"""
    w=x1-x0;folds=max(3,round(w/pitch));nx=folds*16;ny=14;R=random.Random(seed*7+3)
    W=[R.uniform(.62,1.42) for _ in range(folds)];t=sum(W);E=[0]
    for q in W:E.append(E[-1]+q/t)
    A=[R.uniform(.55,1.22)*(q*folds/t)**.5 for q in W];D=[R.uniform(-.24,.24) for _ in W];K=[R.uniform(-.5,.5) for _ in W]
    def f(u,v):
        i=max(0,min(folds-1,next((k for k in range(folds) if u<=E[k+1]),folds-1)));q=(u-E[i])/(E[i+1]-E[i]);l=1-v
        k=i if q<.5 else min(folds-1,i+1);k0=max(0,k-1);b=(q+.5)%1.;b=b*b*(3-2*b);a=(A[k0]*(1-b)+A[k]*b) if 0<k else A[k];d=(D[k0]*(1-b)+D[k]*b) if 0<k else D[k]
        ph=2*math.pi*q;s_=math.sin(ph);c_=math.cos(ph)
        zz=a*amp*(.62+.55*l)*(-c_*.86+.14*math.cos(2*ph+d*4)*l)+.010*l*noise.noise(Vector((u*6,v*2.2,seed+8)))
        xx=(E[i]+(E[i+1]-E[i])*q)*w+w/folds*(.17*math.sin(2*ph)*a*(.7+.5*l)+d*.22*l*(1-c_)*.5)+.016*l*l*noise.noise(Vector((u*4,v*1.6,seed+4)))
        return (x0+xx,y0+v*(y1-y0),z+zz)
    o=grid(name,nx,ny,f,m,lms=.55 if m=='drape' else .35,uvscale=(w*1.75,y1-y0));o['twoside']=1;return o
def window(x0,x1,z0,z1,room,h=2.42,transom=0,split=.5,handle=1,slide=0):
    ROOM[0]=room;zc=(z0+z1)/2+.03;d=.075;p=.062
    def fr(a,b,c,e,zz,n,pp=p,dd=d):
        box(n+'l',a,b,zz-dd/2,a+pp,e,zz+dd/2,'alu',lms=.4);box(n+'r',c-pp,b,zz-dd/2,c,e,zz+dd/2,'alu',lms=.4);box(n+'b',a+pp,b,zz-dd/2,c-pp,b+pp,zz+dd/2,'alu',lms=.4);box(n+'t',a+pp,e-pp,zz-dd/2,c-pp,e,zz+dd/2,'alu',lms=.4)
    fr(x0,0,x1,h,zc,f'wf_{room}',.05,.11);ht=h-.05
    if transom:
        box(f'wtr_{room}',x0+.05,transom,zc-.05,x1-.05,transom+.06,zc+.05,'alu',lms=.4);xm=x0+(x1-x0)*split;box(f'wtm_{room}',xm-.03,transom+.06,zc-.05,xm+.03,ht,zc+.05,'alu',lms=.4);g('gt'+room,x0+.05,transom+.06,x1-.05,ht,zc);ht=transom
    xm=x0+(x1-x0)*split
    fr(xm+.001,.05,x1-.05,ht,zc+.022,f'wb_{room}');g('gb'+room,xm+.058,.11,x1-.11,ht-.06,zc+.022)
    for q in((xm+.065,.112,x1-.112,ht-.062,0),):   # glazing gasket
        for a_,b_,c_,d_ in((q[0]-.004,q[1]-.004,q[2]+.004,q[1]),(q[0]-.004,q[3],q[2]+.004,q[3]+.004),(q[0]-.004,q[1],q[0],q[3]),(q[2],q[1],q[2]+.004,q[3])):box('gk',a_,b_,zc-.013,c_,d_,zc-.0115,'rubber',bev=0,lms=.05)
    n0=set(bpy.data.objects.keys());o_=0;fr(x0+.05,.05,xm-.001,ht,zc-.022,f'wa_{room}');g('ga'+room,x0+.11,.11,xm-.058,ht-.06,zc-.022)
    if handle:
        hx=xm-.032;box(f'wh_{room}',hx-.013,.98,zc-.068,hx+.013,1.14,zc-.057,'black',bev=.002,lms=.2);box(f'wh2_{room}',hx-.010,1.045,zc-.098,hx+.010,1.075,zc-.066,'black',bev=.002,lms=.1);box(f'wh3_{room}',hx-.010,.925,zc-.110,hx+.010,1.075,zc-.096,'black',bev=.003,seg=2,lms=.2)
    if slide:
        for n in set(bpy.data.objects.keys())-n0:bpy.data.objects[n]['grp']='sash_'+room
    box(f'sill_{room}',x0,0,z0-.0,x1,.012,zc-.055,'alu',lms=.4);box(f'sill2_{room}',x0,0,zc+.055,x1,.014,z1+.02,'alu',lms=.3)
def g(n,x0,y0,x1,y1,z,m='glass'):
    me=bpy.data.meshes.new(n);me.from_pydata([tuple(B(*p)) for p in ((x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z))],[],[(0,1,2,3)]);me.uv_layers.new(name='UVMap');return obj(n,me,m,0)
def frame(name,cx,cy,cz,w,h,face,art,t=.018,mt=.035,d=.025,round_=False,mm='artmat'):
    """framed print. face: 'x-','x+','z-','z+' direction it looks at. art = (u0,v0,u1,v1) in atlas"""
    ang={'z+':0,'x+':90,'z-':180,'x-':-90}[face]
    with group(cx,cy,cz,ang):
        if round_:
            N=36;el=lambda a,b,z:[(a*math.cos(2*math.pi*i/N),b*math.sin(2*math.pi*i/N),z) for i in range(N)]
            loft(name+'f',[el(w/2-t,h/2-t,.004),el(w/2-t,h/2-t,d),el(w/2,h/2,d),el(w/2,h/2,0)],'black',.25,30,False,False)
            p=el(w/2-t,h/2-t,.012);me=bpy.data.meshes.new(name);me.from_pydata([tuple(B(*q)) for q in p],[],[tuple(range(N))]);uv=me.uv_layers.new(name='UVMap')
            for li in range(N):q=p[me.loops[li].vertex_index];uv.data[li].uv=(art[0]+(q[0]/w+.5)*(art[2]-art[0]),art[1]+(q[1]/h+.5)*(art[3]-art[1]))
            obj(name,me,'art',.5);return
        for a,b,c,e in ((-w/2,-h/2,-w/2+t,h/2),(w/2-t,-h/2,w/2,h/2),(-w/2+t,-h/2,w/2-t,-h/2+t),(-w/2+t,h/2-t,w/2-t,h/2)):box(name+'f',a,b,0,c,e,d,'black',bev=.0015,lms=.25)
        q=[(-w/2+t,-h/2+t),(w/2-t,-h/2+t),(w/2-t,h/2-t),(-w/2+t,h/2-t)]
        if mt:
            me=bpy.data.meshes.new(name+'m');me.from_pydata([tuple(B(a,b,.010)) for a,b in q],[],[(0,1,2,3)]);boxuv(me,(1,1));obj(name+'m',me,mm,.5);q=[(a-math.copysign(mt,a),b-math.copysign(mt,b)) for a,b in q]
        me=bpy.data.meshes.new(name);me.from_pydata([tuple(B(a,b,.012)) for a,b in q],[],[(0,1,2,3)]);uv=me.uv_layers.new(name='UVMap')
        for li,(u,v) in enumerate(((art[0],art[1]),(art[2],art[1]),(art[2],art[3]),(art[0],art[3]))):uv.data[li].uv=(u,v)
        obj(name,me,'art',.5)
def atl(k):  # atlas cells (v up): four large prints on top, sixteen small studies below
    if k<4:return (k*.25+.0015,1-1075/2048+.002,k*.25+.2485,.998)
    k-=4;c,r=k%8,k//8;v1=1-(1075+486*r)/2048;return (c*.125+.001,v1-486/2048+.002,c*.125+.124,v1-.002)
SP=[]
def spot(x,z,y,room=None):
    if room:ROOM[0]=room
    lathe('sp',x,y,z,[(.046,0),(.0465,-.0035),(.044,-.005),(.0375,-.0045),(.0355,-.001)],'trim',28,.2);lathe('spc',x,y,z,[(.0265,-.0005),(.030,-.0006),(.0355,-.001)],'inox',24,.05);lathe('spl',x,y-.0006,z,[(0,0),(.0265,0)],'spot',20,0);SP.append((x,y,z))
def book(x,y,z,w,d,h,ry,m1='paper',m2='artmat'):
    with group(x,y,z,ry):box('bk',-w/2+.004,.003,-d/2+.004,w/2-.004,h-.003,d/2-.004,m1,bev=0,lms=.3);box('bk1',-w/2,0,-d/2,w/2,.003,d/2,m2,bev=0,lms=.3);box('bk2',-w/2,h-.003,-d/2,w/2,h,d/2,m2,bev=0,lms=.4);box('bk3',-w/2-.002,0,-d/2,-w/2+.002,h,d/2,m2,bev=0,lms=.3)
def bottle(x,y,z,h=.16,r=.032,m='amber'):
    lathe('btl',x,y,z,[(0,0),(r-.003,0),(r,.004),(r,h*.62),(r*.9,h*.70),(r*.42,h*.78),(r*.4,h*.86),(0,h*.86)],m,20,.3,40);lathe('btlab',x,y+h*.16,z,[(r+.0006,0),(r+.0006,h*.34)],'paper',20,.2);cyl('btp',x,y+h*.86,z,r*.45,h*.07,'black',12,.001,lms=.1);tube('btn',[(x,y+h*.92,z),(x,y+h*1.05,z),(x,y+h*1.05,z+.03)],.004,'black',6,.1)
def fold(x,y,z,w,d,n=2,m='towel',ry=0):
    with group(x,y,z,ry):
        for i in range(n):cushion('tw',.003*(i%2),.018+i*.034,0,w,.034,d,m,r=.016,puff=.004,n=7,wr=.003,seed=i+w*9,lms=.4)
def palm(x,y,z,s=1.,seed=1,n=17,L=.95):
    r=random.Random(seed);bm=bmesh.new();bm2=bmesh.new()
    for k in range(n):
        a=k*2.399+r.uniform(-.25,.25);el=math.radians(r.uniform(38,84));ln=L*s*r.uniform(.72,1.08);dr=r.uniform(.55,1.05)
        P=[];p=Vector((x+.02*math.cos(a),y,z+.02*math.sin(a)));e=el;N=22
        for i in range(N+1):P.append(p.copy());p=p+Vector((math.cos(a)*math.cos(e),math.sin(e),math.sin(a)*math.cos(e)))*(ln/N);e-=dr*2.1/N*(i/N+.25)
        side=Vector((-math.sin(a),0,math.cos(a)));bmx=bm if k%3 else bm2
        for i in range(N):
            c0,c1=P[i],P[i+1];t=(i+.5)/N;wv=.0035*s*(1-t*.8);q=[bm2.verts.new(B(*(c0+side*wv))),bm2.verts.new(B(*(c0-side*wv))),bm2.verts.new(B(*(c1-side*wv))),bm2.verts.new(B(*(c1+side*wv)))];bm2.faces.new(q)
        for i in range(5,N*2):
            t=i/(N*2);j=min(int(t*N),N-1);c=P[j].lerp(P[j+1],t*N-j);T=(P[j+1]-P[j]).normalized();up=side.cross(T).normalized()
            if up.y<0:up=-up
            lw=.0145*s*(1-.45*t);ll=ln*.40*math.sin(math.pi*min(1,.18+t*.82))**.8*r.uniform(.85,1.1)
            for sg in(-1,1):
                D=(side*sg*.80+T*.62+up*.20).normalized();w=T*lw;m1=c+D*ll*.5+up*.0;m2=c+D*ll-Vector((0,ll*.32,0));vv=[c-w*.5,c+w*.5,m1+w*.9,m1-w*.9]
                f=[bmx.verts.new(B(*q)) for q in vv];tip=bmx.verts.new(B(*m2));bmx.faces.new(f);bmx.faces.new((f[3],f[2],tip))
    for b_,m in((bm,'leaf'),(bm2,'leaf2')):
        me=bpy.data.meshes.new('palm');b_.to_mesh(me);b_.free();boxuv(me,(1,1));o=obj('palm_'+m,me,m,.12,None,180);o['twoside']=1

def panel(n,ax,c,s,a0,y0,a1,y1,m,t=.019,gap=.0015,bev=.0014,lms=1.):
    """cabinet front. ax: axis of the normal, c: outer face position, s: outward sign"""
    a0,a1,y0,y1=a0+gap,a1-gap,y0+gap,y1-gap;lo,hi=(c-t,c) if s>0 else (c,c+t)
    if ax=='x':return box(n,lo,y0,a0,hi,y1,a1,m,bev=bev,lms=lms)
    return box(n,a0,y0,lo,a1,y1,hi,m,bev=bev,lms=lms)
def switch(x,y,z,face,k=1,kind='sw',m='plug'):
    """rocker switches or shuko sockets in a frame; (x,y,z) is the centre on the wall"""
    ang={'z+':0,'x+':90,'z-':180,'x-':-90}[face];w=.071
    with group(x,y,z,ang):
        L=w*k+.010;box('swf',-L/2,-.0405,0,L/2,.0405,.007,m,bev=.002,seg=2,lms=.3)
        for i in range(k):
            c=-w*(k-1)/2+i*w
            if kind=='sw':box('swr',c-.0275,-.0275,.007,c+.0275,.0275,.0105,m,bev=.0018,seg=2,lms=.3)
            else:
                lathe('sok',c,0,.0072,[(.0275,0),(.0275,.0018),(.0225,.0018),(.0205,-.004),(0,-.004)],m,28,.2,rot=rot('x',90))
                for q in(-.0095,.0095):cyl('soh',c+q,0,.0036,.0026,.001,'rubber',8,.0002,lms=.05,rot=rot('x',90))
def lever(x,y,z,face,dirn,m='black',rosette=True,key=True):
    """door handle: square rosette, neck and flat lever. dirn +1/-1 along the face's right"""
    ang={'z+':0,'x+':90,'z-':180,'x-':-90}[face]
    with group(x,y,z,ang):
        box('lvr',-.026,-.026,0,.026,.026,.008,m,bev=.0015,lms=.15);cyl('lvn',0,0,.008,.0095,.034,m,16,.001,lms=.1,rot=rot('x',90))
        a,b=(-.012,.128) if dirn>0 else (-.128,.012);box('lvl',a,-.0095,.040,b,.0095,.051,m,bev=.003,seg=2,lms=.2)
        if key:box('lvk',-.026,-.106,0,.026,-.054,.008,m,bev=.0015,lms=.15);cyl('lvc',0,-.080,.008,.0085,.003,'inox',14,.0005,lms=.05,rot=rot('x',90))
def jar(x,y,z,r,h,m,lid='board',mouth=.86):
    lathe('jr',x,y,z,[(0,0),(r-.004,0),(r,.005),(r,h*.80),(r*mouth,h*.90),(r*mouth,h*.93),(0,h*.93)],m,24,.35,40);cyl('jrl',x,y+h*.93,z,r*mouth*1.05,h*.10,lid,20,.002,lms=.2)
def fringe(pts_dirs,m,L=.07,r=.0011,seed=1,fall=.02):
    """tassels, all in one mesh: list of (point, outward dir)"""
    R=random.Random(seed);bm=bmesh.new()
    for p,d in pts_dirs:
        p=Vector(p);d=Vector(d).normalized();l=L*R.uniform(.8,1.15);j=Vector((R.uniform(-.1,.1),0,R.uniform(-.1,.1)))
        Q=[p-d*.006,p+d*l*.5+j*l*.5,p+(d*.8+j)*l+Vector((0,-fall*R.uniform(.5,1.2),0))];P=[B(*q) for q in Q];t=(P[2]-P[0]).normalized();u=t.orthogonal().normalized();v=t.cross(u)
        rg=[[bm.verts.new(P[k]+(u*math.cos(2.0944*a)+v*math.sin(2.0944*a))*r*(1.7,1.4,.9)[k]) for a in range(3)] for k in range(3)]
        for a,b in zip(rg,rg[1:]):
            for k in range(3):bm.faces.new((a[k],a[(k+1)%3],b[(k+1)%3],b[k]))
    frombm(bm,'frg',m,.05,180)
def sheetedge(o,nx,ny,side):
    """points along one border of a simulated sheet with outward directions. side: u0,u1,v0,v1"""
    co=o.data.vertices;P=lambda i,j:(lambda q:Vector((q.x,q.z,-q.y)))(co[j*(nx+1)+i].co);R=[]
    for k in range((ny if side[0]=='u' else nx)+1):
        i,j={'u0':(0,k),'u1':(nx,k),'v0':(k,0),'v1':(k,ny)}[side];i2,j2={'u0':(3,k),'u1':(nx-3,k),'v0':(k,3),'v1':(k,ny-3)}[side];p=P(i,j);R.append((tuple(p),tuple(p-P(i2,j2))))
    return R
def tassels(o,nx,ny,side,m,L=.07,r=.0012,seed=1,per=3):
    e=sheetedge(o,nx,ny,side);E=[]
    for (p,d),(q,_) in zip(e,e[1:]):
        for t in range(per):E.append((tuple(Vector(p).lerp(Vector(q),t/per)),d))
    fringe(E,m,L,r,seed)
def soft(name,cx,cy,cz,sx,sy,sz,m,seed=0,puff=.0,r=.03,n=16,lms=1.,wr=.0015,xf=None):return cushion(name,cx,cy,cz,sx,sy,sz,m,r=r,puff=puff,n=n,wr=wr,seed=seed,lms=lms,xf=xf)
