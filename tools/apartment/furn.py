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
        if c.size==len(me.vertices)*3:
            me.vertices.foreach_set('co',c.ravel());me.update()
            if 'post' in kw:kw['post'](o)
            return fin(o,thick)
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
    S.frame_set(1);np.save(f,c);me.vertices.foreach_set('co',c);me.update();print('sim',key,flush=True)
    if 'post' in kw:kw['post'](o)
    return fin(o,thick)
def fin(o,thick):
    if thick:
        md=o.modifiers.new('s','SOLIDIFY');md.thickness=thick;md.offset=1
        ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m=bpy.data.meshes.new_from_object(ev);o.modifiers.clear();old=o.data;o.data=m
    o.data.shade_smooth();return o
def prune(names,reach=.30,rays=40,rings=2):
    """drops the faces nobody can ever see, such as the underside of a blanket: from there every line of sight ends within a hand's breadth"""
    from mathutils.bvhtree import BVHTree
    V=[];F=[]
    for o in bpy.data.objects:
        if o.type=='MESH':
            b=len(V);M=o.matrix_world;V.extend(M@v.co for v in o.data.vertices);F.extend([i+b for i in p.vertices] for p in o.data.polygons)
    tree=BVHTree.FromPolygons(V,F);D=[Vector((0,0,1))]
    for i in range(1,rays):z=1-.80*i/rays;r=math.sqrt(1-z*z);D.append(Vector((r*math.cos(i*2.399963),r*math.sin(i*2.399963),z)))
    was=now=0
    for o in bpy.data.objects:
        if o.type!='MESH' or o.name.split('.')[0] not in names:continue
        M=o.matrix_world;R=M.to_3x3();bm=bmesh.new();bm.from_mesh(o.data);bm.faces.ensure_lookup_table();seen=set();was+=len(bm.faces)
        for f in bm.faces:
            n=(R@f.normal).normalized();c=M@f.calc_center_median()+n*.0004;q=D[0].rotation_difference(n)
            if any(tree.ray_cast(c,q@d,reach)[0] is None for d in D):seen.add(f.index)
        for _ in range(rings):seen|={g.index for i in seen for v in bm.faces[i].verts for g in v.link_faces}
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.index not in seen],context='FACES');now+=len(bm.faces);bm.to_mesh(o.data);bm.free()
    print('prune faces',was,'->',now,flush=True)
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
def bedpillow(name,seed,w,h,t,m,x,y,z,ry=0,rx=0,rz=0,fl=.052,floor=None,wall=None,lms=.9):
    """bed pillow in a plain case: straight long seams, a flat stitched hem fl wide at both ends, creases that fan out from the seams.
    floor: height of the sheet it lies on, wall: (axis, coordinate, side) of what it leans against; the filling gives way there"""
    nx,ny=46,24;N1=lambda a,b,c:noise.noise(Vector((a+seed*3.7,b+seed*1.9,c)));uf=1-2*fl/w;hd=.010/w*2
    # columns: the hem takes three rows of its own at each end, with the stitching between two of them
    inner=[-uf*math.cos(math.pi*i/(nx-8)) for i in range(nx-7)];inner=[.55*c+.45*(-uf+2*uf*i/(nx-8)) for i,c in enumerate(inner)];U=[-1,-1+(1-uf)*.45,-uf-hd]+inner+[uf+hd,1-(1-uf)*.45,1];nx=len(U)-1
    V=[.55*-math.cos(math.pi*j/ny)+.45*(-1+2*j/ny) for j in range(ny+1)]
    def pt(u,v,side):
        q=max(-1,min(1,u/uf));e=1-abs(q);k=1-abs(v)
        body=(max(0,1-abs(q)**3.2)**.60)*(max(0,1-abs(v)**2.4)**.62)*(1-.10*v+.05*N1(u*1.3,v*1.3,side))
        xx=u*w/2*(1-.046*(1-v*v)*abs(u));yy=v*h/2*(1-.075*max(0,1-q*q)**.62*(1-.7*(v<0)))+.010*N1(u*1.9,0,5)*abs(v)
        zz=side*(.0016+t/2*body)
        if abs(q)<1:
            s=.5*math.copysign(1,q);fan=v*(1+.55*e)+.35*e*N1(u*1.5,v*1.1,side+3)      # from the end seams: long creases, close together at the stitching
            cr=lambda f,c:(1-abs(N1(s*4,fan*f,c+side*2))*2.1)
            zz+=side*(.0135*cr(3.1,11)*math.exp(-((e-.13)/.17)**2)+.0068*cr(6.3,17)*math.exp(-((e-.05)/.085)**2))*min(1,k*5)*min(1,e*14)
            zz+=side*(.0056*(1-abs(N1(u*7.5+.5*v,v*.8,23+side))*2.2)*math.exp(-((k-.10)/.13)**2))*min(1,k*9)*min(1,e*6)                         # short puckers along the long seams
            zz+=side*.0095*(N1(u*2.1+.6*v,v*2.3,31+side))*min(1,k*4)*min(1,e*5)
        else:zz+=(.0055*N1(s_(u)*3,v*2.2,41)+.0025*N1(s_(u)*3,v*6.5,43))*min(1,(abs(u)-uf)/(1-uf)*1.4)-side*.0012*(abs(abs(u)-uf-hd)<1e-6)
        zz-=.020*v*v*(v<0)+.010*u*u                                                                    # rests on its lower edge
        return(xx,yy,zz)
    s_=lambda u:1 if u>0 else -1
    vs=[];F=[[],[]]
    for s,side in enumerate((1,-1)):
        b=len(vs);vs+=[pt(u,v,side) for v in V for u in U]
        for j in range(ny):
            for i in range(nx):
                q=(b+j*(nx+1)+i,b+j*(nx+1)+i+1,b+(j+1)*(nx+1)+i+1,b+(j+1)*(nx+1)+i);F[s].append(q if s==0 else q[::-1])
    me=bpy.data.meshes.new('pil');me.from_pydata(vs,[],F[0]+F[1]);uv=me.uv_layers.new(name='UVMap');tl=MATS[m]['tile']
    for p in me.polygons:
        for li in p.loop_indices:c=vs[me.loops[li].vertex_index];uv.data[li].uv=(c[0]/tl[0],c[1]/tl[1])
    me.transform(Matrix.Translation(B(x,y,z))@rot('y',ry)@rot('x',rx)@rot('z',rz));sp=lambda d,r:d if d>r*4 else r*math.log(1+math.exp(d/r))
    for v in me.vertices:
        if floor is not None:v.co.z=floor+sp(v.co.z-floor,.006)
        if wall:
            i=0 if wall[0]=='x' else 1;c=wall[1] if i==0 else -wall[1];g=wall[2] if i==0 else -wall[2];v.co[i]=c-g*sp((c-v.co[i])*g,.008)
    me.update();o=obj(name,me,m,lms,None,180);o['pil']=(w,h);return o
def pillow(name,v,sx,sz,press,m,x,y,z,ry=0,rx=0,rz=0):
    o=pillowmesh(v,sx,sz,press,m);o.name=name
    o.data.transform(Matrix.Translation(B(x,y,z))@rot('y',ry)@rot('x',rx)@rot('z',rz));o.data.update();o['pil']=(sx,sz);return o
def curtain(name,x0,x1,z,m,y0=.015,y1=2.6995,amp=.052,seed=0):
    """hanging cloth: fine gathers under the ceiling that run together into fewer, deeper folds of uneven width towards the floor; round ridges, narrow valleys"""
    sheer=m=='sheer';w=x1-x0;n=max(4,round(w/(.050 if sheer else .056)));seg=10 if sheer else 12;ny=16;R=random.Random(seed*7+3);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
    W=[R.uniform(.70,1.32) for _ in range(n)];t=sum(W);E=[0]
    for q in W:E.append(E[-1]+q/t)
    S_=[0]+[R.uniform(-.32,.32)/n for _ in range(n-1)]+[0];V=[1.]                    # how far a valley has wandered at the floor, and how deep it still is there
    for i in range(n-1):V.append(R.uniform(.10,.42) if V[-1]>.6 and R.random()<.55 else R.uniform(.88,1.22))
    V.append(1.);D=amp*1.35
    def f(u,v):
        l=1-v;i=min(n-1,int(u*n+1e-6));q=u*n-i;k=l**1.2;a,b=E[i]+S_[i]*k,E[i+1]+S_[i+1]*k;j=i if q<.5 else i+1
        d=1+(V[j]-1)*ss(.06,.70,l);open_=.36+.64*ss(0,.11,l);dep=d*(1-math.sin(math.pi*min(1,max(0,q)))**.8)
        zz=z+D*open_*(dep-.5)+D*.30*l*noise.noise(Vector(((i+q)*.55,l*1.7,seed+8)))
        xx=w*(a+(b-a)*q)-w*(b-a)*.17*math.sin(2*math.pi*q)*(.45+.55*ss(0,.15,l))*(.4+.6*d)+.012*l*l*noise.noise(Vector((u*4,v*1.6,seed+4)))
        return (x0+xx,y0+v*(y1-y0),zz)
    L=[Vector(f(i/(n*seg),.4)) for i in range(n*seg+1)];arc=sum((q-p).length for p,q in zip(L,L[1:]))
    o=grid(name,n*seg,ny,f,m,lms=.50 if sheer else .60,uvscale=(arc,y1-y0));o['twoside']=1;return o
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
    """framed print. face: 'x-','x+','z-','z+' direction it looks at. art = (u0,v0,u1,v1) in atlas. mt: width of the mat, or (at the sides, above and below)"""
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
        mx,my=mt if isinstance(mt,tuple) else (mt,mt)
        if mx:
            me=bpy.data.meshes.new(name+'m');me.from_pydata([tuple(B(a,b,.010)) for a,b in q],[],[(0,1,2,3)]);boxuv(me,(1,1));obj(name+'m',me,mm,.5);q=[(a-math.copysign(mx,a),b-math.copysign(my,b)) for a,b in q]
        me=bpy.data.meshes.new(name);me.from_pydata([tuple(B(a,b,.012)) for a,b in q],[],[(0,1,2,3)]);uv=me.uv_layers.new(name='UVMap')
        for li,(u,v) in enumerate(((art[0],art[1]),(art[2],art[1]),(art[2],art[3]),(art[0],art[3]))):uv.data[li].uv=(u,v)
        obj(name,me,'art',.5)
def atl(k):  # atlas cells (v up): four large prints on top, sixteen small studies below
    if k<4:return (k*.25+.0015,1-1075/2048+.002,k*.25+.2485,.998)
    k-=4;c,r=k%8,k//8;v1=1-(1075+486*r)/2048;return (c*.125+.001,v1-486/2048+.002,c*.125+.124,v1-.002)
SP=[]
def spot(x,z,y,I=1.):
    """downlight in the ceiling; I is its strength next to the others"""
    lathe('sp',x,y,z,[(.046,0),(.0465,-.0035),(.044,-.005),(.0375,-.0045),(.0355,-.001)],'trim',28,.2);lathe('spc',x,y,z,[(.0265,-.0005),(.030,-.0006),(.0355,-.001)],'inox',24,.05);lathe('spl',x,y-.0006,z,[(0,0),(.0265,0)],'spot',20,0);SP.append((x,y,z,I))
def book(x,y,z,w,d,h,ry,m1='paper',m2='artmat'):
    with group(x,y,z,ry):box('bk',-w/2+.004,.003,-d/2+.004,w/2-.004,h-.003,d/2-.004,m1,bev=0,lms=.3);box('bk1',-w/2,0,-d/2,w/2,.003,d/2,m2,bev=0,lms=.3);box('bk2',-w/2,h-.003,-d/2,w/2,h,d/2,m2,bev=0,lms=.4);box('bk3',-w/2-.002,0,-d/2,-w/2+.002,h,d/2,m2,bev=0,lms=.3)
def bottle(x,y,z,h=.16,r=.032,m='amber'):
    lathe('btl',x,y,z,[(0,0),(r-.003,0),(r,.004),(r,h*.62),(r*.9,h*.70),(r*.42,h*.78),(r*.4,h*.86),(0,h*.86)],m,20,.3,40);lathe('btlab',x,y+h*.16,z,[(r+.0006,0),(r+.0006,h*.34)],'paper',20,.2);cyl('btp',x,y+h*.86,z,r*.45,h*.07,'black',12,.001,lms=.1);tube('btn',[(x,y+h*.92,z),(x,y+h*1.05,z),(x,y+h*1.05,z+.03)],.004,'black',6,.1)
def fold(x,y,z,w,d,n=2,m='towel',ry=0): # kept for older scenes
    with group(x,y,z,ry):
        for i in range(n):cushion('tw',.003*(i%2),.018+i*.034,0,w,.034,d,m,r=.016,puff=.004,n=7,wr=.003,seed=i+w*9,lms=.4)
def palm(x,y,z,s=1.,seed=1,n=17,L=.95,rise=(38,84),droop=(.55,1.05),lim=None):
    """potted palm; rise = how steeply the fronds stand (degrees), lim = (x0,z0,x1,z1) that no leaf may leave (walls, glass)"""
    r=random.Random(seed);bm=bmesh.new();bm2=bmesh.new()
    for k in range(n):
        a=k*2.399+r.uniform(-.25,.25);el=math.radians(r.uniform(*rise));ln=L*s*r.uniform(.72,1.08);dr=r.uniform(*droop);N=22
        while True:
            P=[];p=Vector((x+.02*math.cos(a),y,z+.02*math.sin(a)));e=el
            for i in range(N+1):P.append(p.copy());p=p+Vector((math.cos(a)*math.cos(e),math.sin(e),math.sin(a)*math.cos(e)))*(ln/N);e-=dr*2.1/N*(i/N+.25)
            if lim is None or ln<.25 or all(lim[0]+.05<q.x<lim[2]-.05 and lim[1]+.05<q.z<lim[3]-.05 for q in P):break
            ln*=.95;dr*=.95;el=min(el+.03,1.52)
        side=Vector((-math.sin(a),0,math.cos(a)));bmx=bm if k%3 else bm2
        for i in range(N):
            c0,c1=P[i],P[i+1];t=(i+.5)/N;wv=.0035*s*(1-t*.8);q=[bm2.verts.new(B(*(c0+side*wv))),bm2.verts.new(B(*(c0-side*wv))),bm2.verts.new(B(*(c1-side*wv))),bm2.verts.new(B(*(c1+side*wv)))];bm2.faces.new(q)
        for i in range(int(N*.42),N*2):
            t=i/(N*2);j=min(int(t*N),N-1);c=P[j].lerp(P[j+1],t*N-j);T=(P[j+1]-P[j]).normalized();up=side.cross(T).normalized()
            if up.y<0:up=-up
            lw=.0118*s*(1-.40*t);ll=ln*.29*math.sin(math.pi*min(1,.10+t*.88))**.62*r.uniform(.85,1.1)
            for sg in(-1,1):
                D=(side*sg*.70+T*.72+up*.24).normalized();w=T*lw;m1=c+D*ll*.5+up*.0;m2=c+D*ll-Vector((0,ll*.32,0));
                if lim:
                    for q in(m1,m2):q.x=min(max(q.x,lim[0]),lim[2]);q.z=min(max(q.z,lim[1]),lim[3])
                vv=[c-w*.5,c+w*.5,m1+w*.9,m1-w*.9]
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
            if kind=='sw' or kind=='mx' and i:box('swr',c-.0275,-.0275,.007,c+.0275,.0275,.0105,m,bev=.0018,seg=2,lms=.3)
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
        n=5 if r>.003 else 3;w=2*math.pi/n;rg=[[bm.verts.new(P[k]+(u*math.cos(w*a)+v*math.sin(w*a))*r*(1.7,1.4,.9)[k]) for a in range(n)] for k in range(3)]
        for a,b in zip(rg,rg[1:]):
            for k in range(n):bm.faces.new((a[k],a[(k+1)%n],b[(k+1)%n],b[k]))
    frombm(bm,'frg',m,.05,180)
def sheetedge(o,nx,ny,side):
    """points along one border of a simulated sheet with outward directions. side: u0,u1,v0,v1"""
    co=o.data.vertices;P=lambda i,j:(lambda q:Vector((q.x,q.z,-q.y)))(co[j*(nx+1)+i].co);R=[]
    for k in range((ny if side[0]=='u' else nx)+1):
        i,j={'u0':(0,k),'u1':(nx,k),'v0':(k,0),'v1':(k,ny)}[side];i2,j2={'u0':(3,k),'u1':(nx-3,k),'v0':(k,3),'v1':(k,ny-3)}[side];p=P(i,j);R.append((tuple(p),tuple(p-P(i2,j2))))
    return R
def tassels(o,nx,ny,side,m,L=.07,r=.0012,seed=1,per=3,step=1):
    e=sheetedge(o,nx,ny,side)[::step];E=[]
    for (p,d),(q,_) in zip(e,e[1:]):
        for t in range(per):E.append((tuple(Vector(p).lerp(Vector(q),t/per)),d))
    fringe(E,m,L,r,seed)
def soft(name,cx,cy,cz,sx,sy,sz,m,seed=0,puff=.0,r=.03,n=16,lms=1.,wr=.0015,xf=None):return cushion(name,cx,cy,cz,sx,sy,sz,m,r=r,puff=puff,n=n,wr=wr,seed=seed,lms=lms,xf=xf)
def boxc(name,cx,cy,cz,sx,sy,sz,m,r=.026,crown=.016,side=.006,ex=.42,n=20,wr=.003,seed=0,lms=1.,xf=None,pipe=.003,sag=0,pm=None):
    """box cushion: flat borders, softly crowned top and bottom, welt sewn along both edges"""
    h=Vector((sx/2,sz/2,sy/2));rr=min(r,min(h)*.95);sd=Vector((seed*3.1,seed*1.7,seed*.9))
    def disp(p):
        b=[max(0,1-(p[i]/h[i])**2) for i in range(3)];q=p.copy()
        q.z+=math.copysign(1,p.z)*crown*(b[0]*b[1])**ex*(abs(p.z)/h.z)-sag*b[0]*b[1]*(p.z>0)
        q.x+=math.copysign(1,p.x)*side*(b[1]*b[2])**.6*(abs(p.x)/h.x);q.y+=math.copysign(1,p.y)*side*(b[0]*b[2])**.6*(abs(p.y)/h.y)
        return q+p.normalized()*(noise.noise(p*6+sd)*wr+noise.noise(p*17+sd)*wr*.35)
    def rnd(p):
        i=Vector([max(-(h[k]-rr),min(h[k]-rr,p[k])) for k in range(3)]);d=p-i
        return i+d.normalized()*rr if d.length>1e-6 else p
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=2);bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=n,use_grid_fill=True)
    for v in bm.verts:
        q=Vector([math.copysign(abs(a)**.72,a) for a in v.co]);v.co=disp(rnd(Vector((q.x*h.x,q.y*h.y,q.z*h.z))))
    M=Matrix.Translation(B(cx,cy,cz))@(xf if xf is not None else Matrix.Identity(4))
    o=frombm(bm,name,m,lms,180,xf=M)
    if pipe:
        k=rr*.293
        for sg in(1,-1):
            L=[]
            for a,_,b in rrect(0,0,h.x-k,h.y-k,rr*.75,0,5):L.append((a,b))
            D=[]
            for (a,b),(c,d) in zip(L,L[1:]+L[:1]):
                w=max(1,int(math.hypot(c-a,d-b)/.05))
                for t in range(w):D.append((a+(c-a)*t/w,b+(d-b)*t/w))
            P=[M@(disp(Vector((a,b,sg*(h.z-k))))) for a,b in D];tube(name+'w',[(q.x,q.z,-q.y) for q in P],pipe,pm or m,6,.12,closed=True)
    return o
def post(name,P,m,lms=.6,sm=40,bev=.22):
    """shaped wooden member: list of (centre, half width along x, half depth along the second axis, second axis)"""
    R=[]
    for c,a,b,ax in P:
        ax=Vector(ax).normalized();c=Vector(c);q=[(-1,-1+bev),(-1+bev,-1),(1-bev,-1),(1,-1+bev),(1,1-bev),(1-bev,1),(-1+bev,1),(-1,1-bev)]
        R.append([tuple(c+Vector((u*a,0,0))+ax*(v*b)) for u,v in q])
    return loft(name,R,m,lms,sm)
def resting(objs,fall=.45,dy=.012):
    """height function of the surfaces a cloth is laid on, so that it starts at rest instead of dropping from above"""
    from mathutils.bvhtree import BVHTree
    T=[BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons]) for o in objs]
    def h(x,z):
        y=[q[0].z for t in T if (q:=t.ray_cast(B(x,3,z),Vector((0,0,-1))))[0] is not None];return (max(y) if y else fall)+dy
    return h
def crumple(o,amp=.005,scale=6.,ani=(1,1,1),seed=0,keep=None):
    """creases of used linen: ridged noise along the normals, applied after the simulation"""
    me=o.data;n=[v.normal.copy() for v in me.vertices];sd=Vector((seed*2.7,seed*1.3,seed*.7))
    for v,q in zip(me.vertices,n):
        p=Vector((v.co.x*ani[0],v.co.y*ani[2],v.co.z*ani[1]))*scale;w=noise.noise(p*.35+sd)*.9;a=1-abs(noise.noise(p+sd+Vector((w,w,w))));b=1-abs(noise.noise(p*2.1+sd*1.7+Vector((w,0,w))));k=keep(v.co.x,v.co.z,-v.co.y) if keep else 1.
        v.co+=q*amp*k*((a**5-.35)*1.1+(b**4-.35)*.35)
    me.update();return o
def clear(o,others,d=.007,it=9):
    """keeps a blanket above what it lies on: creases added after the simulation must not let the layer below show through.
    Every correction is spread over the neighbouring points, so that no spikes appear"""
    from mathutils.bvhtree import BVHTree
    me=o.data;F=[tuple(p.vertices) for p in me.polygons];N=[set() for _ in me.vertices]
    for e in me.edges:N[e.vertices[0]].add(e.vertices[1]);N[e.vertices[1]].add(e.vertices[0])
    U=[(BVHTree.FromPolygons([v.co.copy() for v in q.data.vertices],[tuple(p.vertices) for p in q.data.polygons]),[(v.co.copy(),v.normal.copy()) for v in q.data.vertices]) for q in others]
    for step in range(it):
        W=np.zeros((len(me.vertices),3));n=0
        def ask(j,q,k):
            if k>np.linalg.norm(W[j]):W[j]=np.array(q)*k
        for t,_v in U:                       # its points out of the layer below
            for v in me.vertices:
                l,q,_i,_d=t.find_nearest(v.co,.05)
                if l is not None and abs(q.dot(v.normal))>.35 and (k:=(v.co-l).dot(q))<d and (v.co-l-q*k).length<.010:ask(v.index,q,min(d-k,.03));n+=1
        T=BVHTree.FromPolygons([v.co.copy() for v in me.vertices],F)
        for _t,V in U:                       # points of the layer below that stick out between them
            for p,q in V:
                l,m,i,h=T.ray_cast(p-q*.028,q,.028+d*.7)
                if l is not None and abs(q.dot(m))>.35 and (k:=.028+d*.7-h)>2e-4:
                    for j in F[i]:ask(j,q,min(k,.03))
                    n+=1
        if not n:break
        for _ in range(3):                   # spread to the neighbours, never less than what was asked for
            X=np.array([W[list(q)].mean(0) if q else W[j] for j,q in enumerate(N)]);w,x=np.linalg.norm(W,axis=1),np.linalg.norm(X,axis=1);W=np.where((x*.85>w)[:,None],X*.85,W)
        for v in me.vertices:v.co+=Vector(W[v.index])
        me.update()
    print('clear',o.name,'rounds',step+1,'left',n,flush=True);return o
def relax(o,it=2,f=.5):
    """softens a sheet: moves every point towards the middle of its neighbours"""
    bm=bmesh.new();bm.from_mesh(o.data)
    for _ in range(it):
        N=[v.co.lerp(sum((e.other_vert(v).co for e in v.link_edges),Vector())/len(v.link_edges),f*(.0 if v.is_boundary else 1)) for v in bm.verts]
        for v,n in zip(bm.verts,N):v.co=n
    bm.to_mesh(o.data);bm.free();o.data.update();return o
