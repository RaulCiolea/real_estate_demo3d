import bpy,bmesh,math,random,os,numpy as np
from mathutils import Vector,Matrix,noise
from mathutils.geometry import tessellate_polygon
WK=os.environ.get('RE_WORK') or os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','.work'))
T=WK+'/tex/'
S=bpy.context.scene
def B(x,y,z):return Vector((x,-z,y))          # plan coords (x right, y up, z towards balcony) -> blender
ROOM=['living']
MATS={}
def srgb(c):return tuple((v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in (x/255 for x in c))
_img={}
def img(n,nc=False):
    if n not in _img:
        i=bpy.data.images.load(T+n);
        i.colorspace_settings.name='Non-Color' if nc else 'sRGB'
        _img[n]=i
    return _img[n]
# name:(rgb, tex, tile(m), normal, nstrength, rough, metal, extra)
def mat(name,rgb=(255,255,255),tex=None,tile=(1,1),nor=None,ns=1.,rough=.5,metal=0.,emit=None,rtex=None,alpha=1.,trans=None):
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;b=nt.nodes.get('Principled BSDF')
    c=srgb(rgb);b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if tex:
        t=nt.nodes.new('ShaderNodeTexImage');t.image=img(tex)
        if rgb!=(255,255,255):
            mx=nt.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1
            nt.links.new(t.outputs[0],mx.inputs[6]);mx.inputs[7].default_value=(*c,1);nt.links.new(mx.outputs[2],b.inputs['Base Color'])
        else:nt.links.new(t.outputs[0],b.inputs['Base Color'])
    if nor:
        t=nt.nodes.new('ShaderNodeTexImage');t.image=img(nor,True);n=nt.nodes.new('ShaderNodeNormalMap');n.inputs[0].default_value=ns
        nt.links.new(t.outputs[0],n.inputs[1]);nt.links.new(n.outputs[0],b.inputs['Normal'])
    if emit:
        b.inputs['Emission Color'].default_value=(*srgb(emit[0]),1);b.inputs['Emission Strength'].default_value=emit[1]
    if trans is not None:
        out=nt.nodes.get('Material Output');mix=nt.nodes.new('ShaderNodeMixShader');mix.inputs[0].default_value=trans[0]
        tr=nt.nodes.new('ShaderNodeBsdfTransparent');nt.links.new(b.outputs[0],mix.inputs[1]);nt.links.new(tr.outputs[0],mix.inputs[2])
        if len(trans)>1:
            ad=nt.nodes.new('ShaderNodeMixShader');ad.inputs[0].default_value=trans[1];tl=nt.nodes.new('ShaderNodeBsdfTranslucent');tl.inputs[0].default_value=(*c,1)
            nt.links.new(b.outputs[0],ad.inputs[1]);nt.links.new(tl.outputs[0],ad.inputs[2]);nt.links.new(ad.outputs[0],mix.inputs[1])
        nt.links.new(mix.outputs[0],out.inputs[0])
    MATS[name]=dict(rgb=rgb,tex=tex,tile=tile,nor=nor,ns=ns,rough=rough,metal=metal,emit=emit,rtex=rtex,alpha=alpha,trans=trans)
    m['tile']=tile
    return name
def obj(name,me,m,lms=1.,room=None,smooth=None,wn=False):
    o=bpy.data.objects.new(name,me);S.collection.objects.link(o)
    if m and not me.materials:me.materials.append(bpy.data.materials[m])
    o['room']=room or ROOM[0];o['lms']=lms;o['wn']=wn
    if smooth is not None:
        me.shade_smooth()
        if smooth<180:me.set_sharp_from_angle(angle=math.radians(smooth))
    return o
def boxuv(me,tile,off=(0,0),grain=None,offz=0.):
    uv=me.uv_layers.new(name='UVMap') if not me.uv_layers else me.uv_layers[0]
    co=me.vertices
    for p in me.polygons:
        n=p.normal;ax=max(range(3),key=lambda i:abs(n[i]))
        for li in p.loop_indices:
            v=co[me.loops[li].vertex_index].co;x,y,z=v.x,v.z,-v.y
            if ax==2:a,b=x,-z
            elif ax==0:a,b=z,y
            else:a,b=x+offz,y          # offz: where the tiles start on walls that face along z
            if grain=='h':a,b=b,a
            uv.data[li].uv=((a+off[0])/tile[0],(b+off[1])/tile[1])
def frombm(bm,name,m,lms=1.,smooth=None,wn=False,grain=None,uvs=True,room=None,xf=None,look=None):
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if look is not None:   # open shell: turn the whole surface so its visible side faces this point
        L=B(*look);bm.faces.ensure_lookup_table();s=sum((L-f.calc_center_median()).normalized().dot(f.normal)*f.calc_area() for f in bm.faces)
        if s<0:bmesh.ops.reverse_faces(bm,faces=bm.faces[:])
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free()
    if uvs:
        r=random.Random(name);boxuv(me,MATS[m]['tile'],(r.random()*3,r.random()*4 if m=='walnutk' else 0) if 'walnut' in m else (0,0),grain)
    if xf is not None:me.transform(xf);me.update()
    return obj(name,me,m,lms,room,smooth,wn)
def box(name,x0,y0,z0,x1,y1,z1,m,bev=.003,seg=1,lms=1.,grain=None,xf=None,room=None):
    bm=bmesh.new();a,b=B(x0,y0,z0),B(x1,y1,z1);bmesh.ops.create_cube(bm,size=1)
    c=(a+b)/2;d=Vector((abs(b.x-a.x),abs(b.y-a.y),abs(b.z-a.z)))
    for v in bm.verts:v.co=Vector((v.co.x*d.x,v.co.y*d.y,v.co.z*d.z))+c
    if bev and min(d)>bev*2.2:bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=seg,affect='EDGES',profile=.5)
    return frombm(bm,name,m,lms,smooth=180 if bev else None,wn=bool(bev),grain=grain,xf=xf,room=room)
def cbox(name,cx,cy,cz,sx,sy,sz,m,**k):return box(name,cx-sx/2,cy-sy/2,cz-sz/2,cx+sx/2,cy+sy/2,cz+sz/2,m,**k)
def beam(name,p0,p1,w,h,m,up=(0,1,0),bev=.004,lms=.6):
    a,b=B(*p0),B(*p1);d=(b-a);L=d.length;d.normalize();u=B(*up);s=d.cross(u)
    if s.length<1e-4:s=d.cross(Vector((1,0,0)))
    s.normalize();u=s.cross(d)
    M=Matrix((s,d,u)).transposed().to_4x4();M.translation=(a+b)/2
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:v.co=Vector((v.co.x*w,v.co.y*L,v.co.z*h))
    if bev:bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=1,affect='EDGES')
    return frombm(bm,name,m,lms,180,True,xf=M)
def lathe(name,cx,cy,cz,prof,m,n=32,lms=.7,sm=35,sx=1,sz=1,rot=None):
    bm=bmesh.new();rings=[]
    for r,y in prof:
        if r<1e-5:rings.append([bm.verts.new(Vector((0,0,y)))])
        else:rings.append([bm.verts.new(Vector((r*math.cos(2*math.pi*i/n)*sx,r*math.sin(2*math.pi*i/n)*sz,y))) for i in range(n)])
    for a,b in zip(rings,rings[1:]):
        for i in range(n):
            j=(i+1)%n
            if len(a)==1 and len(b)==1:continue
            if len(a)==1:bm.faces.new((a[0],b[i],b[j]))
            elif len(b)==1:bm.faces.new((a[i],a[j],b[0]))
            else:bm.faces.new((a[i],a[j],b[j],b[i]))
    M=Matrix.Translation(B(cx,cy,cz))
    if rot is not None:M=M@rot
    return frombm(bm,name,m,lms,sm,xf=M)
def cyl(name,cx,y0,cz,r,h,m,n=28,bev=.003,**k):return lathe(name,cx,y0,cz,[(0,0),(r-bev,0),(r,bev),(r,h-bev),(r-bev,h),(0,h)],m,n,**k)
def tube(name,pts,r,m,n=8,lms=.4,closed=False,cap=True):
    P=[B(*p) for p in pts];bm=bmesh.new();rs=r if isinstance(r,(list,tuple)) else [r]*len(P)
    def tan(i):
        if closed:return (P[(i+1)%len(P)]-P[i-1]).normalized()
        return (P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized()
    t=tan(0);u=t.orthogonal().normalized();rings=[]
    for i,p in enumerate(P):
        t=tan(i);u=(u-t*u.dot(t)).normalized();v=t.cross(u)
        rings.append([bm.verts.new(p+(u*math.cos(2*math.pi*k/n)+v*math.sin(2*math.pi*k/n))*rs[i]) for k in range(n)])
    R=list(zip(rings,rings[1:]))+([(rings[-1],rings[0])] if closed else [])
    for a,b in R:
        for k in range(n):bm.faces.new((a[k],a[(k+1)%n],b[(k+1)%n],b[k]))
    if cap and not closed:bm.faces.new(rings[0][::-1]);bm.faces.new(rings[-1])
    return frombm(bm,name,m,lms,50)
def arc(p0,p1,p2,n=8):
    a,b,c=map(Vector,(p0,p1,p2));return [tuple(a*(1-t)**2+b*2*t*(1-t)+c*t*t) for t in (i/n for i in range(n+1))]
def loft(name,rings,m,lms=1.,sm=50,cap0=True,cap1=True,sub=0,look=None,grain=None):
    bm=bmesh.new();R=[[bm.verts.new(B(*p)) for p in r] for r in rings];n=len(R[0])
    for a,b in zip(R,R[1:]):
        for i in range(n):bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    if cap0:bm.faces.new(R[0])
    if cap1:bm.faces.new(R[-1])
    return frombm(bm,name,m,lms,sm,look=look,grain=grain)
def cushion(name,cx,cy,cz,sx,sy,sz,m,r=.05,puff=.03,n=14,wr=.004,seed=0,lms=1.,xf=None,sag=0.):
    """soft upholstered block"""
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=2)
    bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=n,use_grid_fill=True)
    h=Vector((sx/2,sz/2,sy/2));rr=min(r,min(h)*.95);sd=Vector((seed*3.1,seed*1.7,seed*.9))
    for v in bm.verts:
        q=v.co.copy()
        # redistribute points towards edges
        q=Vector([math.copysign(abs(a)**.8,a) for a in q]);p=Vector((q.x*h.x,q.y*h.y,q.z*h.z))
        inner=Vector([max(-(h[i]-rr),min(h[i]-rr,p[i])) for i in range(3)]);d=p-inner
        if d.length>1e-6:p=inner+d.normalized()*rr
        b=[max(0,1-(p[i]/h[i])**2) for i in range(3)]
        p.z+=math.copysign(1,p.z)*puff*(b[0]*b[1])**.6*(abs(p.z)/h.z)-sag*b[0]*b[1]*(p.z>0)
        p.x+=math.copysign(1,p.x)*puff*.5*(b[1]*b[2])**.6*(abs(p.x)/h.x);p.y+=math.copysign(1,p.y)*puff*.5*(b[0]*b[2])**.6*(abs(p.y)/h.y)
        w=noise.noise(p*7+sd)*wr+noise.noise(p*18+sd)*wr*.4;p+=p.normalized()*w
        v.co=p+B(cx,cy,cz)
    if xf is not None:
        c=B(cx,cy,cz)
        xf=Matrix.Translation(c)@xf@Matrix.Translation(-c)
    return frombm(bm,name,m,lms,180,xf=xf)
def rot(ax,deg):return Matrix.Rotation(math.radians(deg),4,{'x':'X','y':'Z','z':'Y'}[ax]) if ax!='z' else Matrix.Rotation(-math.radians(deg),4,'Y')
def grid(name,nx,ny,f,m,lms=1.,sm=180,uvscale=None,closed=False,flip=None):
    """parametric sheet f(u,v)->plan xyz; uv in metres/tile"""
    vs=[tuple(B(*f(i/nx,j/ny))) for j in range(ny+1) for i in range(nx+1)]
    fs=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)]
    a,b,c=(Vector(vs[k]) for k in fs[len(fs)//2][:3])
    if flip if flip is not None else ((b-a).cross(c-a)).normalized().z<-.3:fs=[q[::-1] for q in fs]
    me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);uv=me.uv_layers.new(name='UVMap');t=MATS[m]['tile'];W,Hh=uvscale or (1,1)
    for p in me.polygons:
        for li in p.loop_indices:
            k=me.loops[li].vertex_index;uv.data[li].uv=((k%(nx+1))/nx*W/t[0],(k//(nx+1))/ny*Hh/t[1])
    o=obj(name,me,m,lms,None,sm);o['sheet']=(W,Hh);return o

def rrect(cx,cz,hx,hz,r,y=0,n=7):
    """closed loop of a rounded rectangle in the horizontal plane, 4*(n+1) points"""
    P=[]
    for sx,sz,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
        for i in range(n+1):
            a=math.radians(a0+90*i/n);P.append((cx+sx*(hx-r)+r*math.cos(a),y,cz+sz*(hz-r)+r*math.sin(a)))
    return P
def offs(L,d):
    """offset a counter-clockwise (x,z) loop to its left by d"""
    n=len(L);R=[]
    for i in range(n):
        a,b,c=Vector(L[i-1]),Vector(L[i]),Vector(L[(i+1)%n]);e,f=(b-a),(c-b)
        if e.length<1e-7:e=f
        if f.length<1e-7:f=e
        e.normalize();f.normalize();m=Vector((-e.y-f.y,e.x+f.x));l=m.length
        if l<1e-6:m=Vector((-e.y,e.x))
        else:m/=l
        k=max(.35,m.dot(Vector((-e.y,e.x))));R.append(tuple(b+m*(d/k)))
    return R
def slab(name,outer,holes,y0,y1,m,e=.0025,lms=1.,grain=None,xf=None,sm=30,bottom=True,room=None):
    """horizontal plate with holes and eased edges; loops are (x,z) lists"""
    area=lambda L:sum(L[i-1][0]*L[i][1]-L[i][0]*L[i-1][1] for i in range(len(L)))
    fixl=lambda L:[tuple(q) for q in (L if area(L)>0 else L[::-1])]
    bm=bmesh.new();loops=[(fixl(outer),1)]+[(fixl(h),-1) for h in holes];V=lambda L,y:[bm.verts.new(B(x,y,z)) for x,z in L]
    top=[];bot=[]
    for L,s in loops:
        a=V(offs(L,s*e),y1);b=V(L,y1-e);c=V(L,y0+(e if bottom else 0));r=[a,b,c];top.append(a)
        if bottom:d=V(offs(L,s*e),y0);r.append(d);bot.append(d)
        for p,q in zip(r,r[1:]):
            for i in range(len(p)):bm.faces.new((p[i],p[(i+1)%len(p)],q[(i+1)%len(p)],q[i]))
    for LL in([top,bot] if bottom else [top]):
        fl=[v for l in LL for v in l]
        for t in tessellate_polygon([[v.co for v in l] for l in LL]):
            try:bm.faces.new([fl[i] for i in t])
            except ValueError:pass
    return frombm(bm,name,m,lms,sm,True,grain,xf=xf,room=room)
def rect(x0,z0,x1,z1):return [(x0,z0),(x1,z0),(x1,z1),(x0,z1)]
def lerp(a,b,t):return a+(b-a)*t
def basin(name,cx,cz,hx,hz,r,ytop,depth,m,drain=None,fil=.035,draft=.010,lms=1.,n=7,dr=.021,dm='chrome',lip=0,fall=.010,strainer=False):
    """sink bowl with vertical walls, filleted bottom falling to a drain"""
    dx,dz=drain or (cx,cz);R=[];yb=ytop-depth
    if lip:R+= [rrect(cx,cz,hx+lip,hz+lip,r+lip,ytop,n),rrect(cx,cz,hx+.002,hz+.002,r+.002,ytop-.0004,n)]
    R.append(rrect(cx,cz,hx,hz,r,ytop-(.002 if lip else 0),n))
    for t in(.35,.7,1.):R.append(rrect(cx,cz,hx-draft*t,hz-draft*t,r,lerp(ytop,yb+fil,t),n))
    for k in range(1,6):
        a=k/5*math.pi/2;d=draft+fil*(1-math.cos(a));R.append(rrect(cx,cz,hx-d,hz-d,max(.006,r-(d-draft)*.55),yb+fil-fil*math.sin(a),n))
    last=R[-1];N=len(last);circ=[(dx+dr*math.cos(math.atan2(p[2]-cz,p[0]-cx)),yb-fall,dz+dr*math.sin(math.atan2(p[2]-cz,p[0]-cx))) for p in last]
    for t in(.25,.5,.75,1.):R.append([(lerp(a[0],b[0],t),lerp(a[1],b[1],t**1.2),lerp(a[2],b[2],t)) for a,b in zip(last,circ)])
    loft(name,R,m,lms,55,False,False,look=(cx,ytop+.4,cz))
    y=yb-fall;lathe(name+'d',dx,y,dz,[(0,-.012),(dr*.45,-.012),(dr*.62,-.010),(dr*.78,.0005),(dr*1.04,.0022),(dr*1.12,.0006)],dm,28,.15,30)
    if strainer:
        lathe(name+'s',dx,y+.0005,dz,[(0,.004),(dr*.5,.0035),(dr*.68,.001),(dr*.7,-.003)],dm,24,.1,30)
        for i in range(8):a=i*math.pi/4;cyl(name+'h',dx+dr*.86*math.cos(a),y+.0008,dz+dr*.86*math.sin(a),dr*.07,.0012,'black',8,.0002,lms=.05)
def hollow(name,x0,y0,z0,x1,y1,z1,m,t=.012,open_='z-',lms=.8,bev=0):
    """box open on one side (cabinet carcass, niche), wall thickness t"""
    ax='xyz'.index(open_[0]);s=open_[1];lo=[x0,y0,z0];hi=[x1,y1,z1]
    for a in range(3):
        for e in(0,1):
            if a==ax and ((s=='-' and e==0) or (s=='+' and e==1)):continue
            p=list(lo);q=list(hi)
            if e==0:q[a]=lo[a]+t
            else:p[a]=hi[a]-t
            for b in range(3):          # keep panels from overlapping
                if b<a and not(b==ax):p[b]+=t;q[b]-=t
                if b<a and b==ax:
                    if s=='-':q[b]-=t
                    else:p[b]+=t
            box(name,*p,*q,m,bev=bev,lms=lms)
def piping(name,pts,m,r=.004,lms=.25,closed=True,n=6):return tube(name,pts,r,m,n,lms,closed)
def smoothpath(P,k=6,closed=False):
    """Catmull-Rom through points"""
    n=len(P);R=[]
    for i in range(n if closed else n-1):
        g=(lambda j:Vector(P[j%n])) if closed else (lambda j:Vector(P[min(max(j,0),n-1)]))
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for j in range(k):
            t=j/k;R.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    if not closed:R.append(tuple(P[-1]))
    return R
