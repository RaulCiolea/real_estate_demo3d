"""Facade bays modelled in Blender and rendered straight on into a texture atlas.
Every style has four tiles: typical floor, variant (balcony / loggia), ground floor, top floor.
Atlas A = colour with contact shading, atlas B = normal x, normal y, material (0 tintable wall, .5 fixed colour, 1 glass)."""
import bpy,os,sys,math,random,numpy as np
WK=os.environ['RE_WORK']+'/city';S=256
def srgb(c):c=np.array(c[:3])/255.;return tuple(np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4))
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
M={}
def mat(n,rgb,k=0.):
    """k: 0 wall that takes the building tint, .5 fixed colour, 1 glass"""
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');e=t.nodes.new('ShaderNodeEmission');mx=t.nodes.new('ShaderNodeMix');mx.data_type='RGBA';ao=t.nodes.new('ShaderNodeAmbientOcclusion');ao.inputs['Distance'].default_value=.75;ao.samples=12
    g=t.nodes.new('ShaderNodeNewGeometry');s=t.nodes.new('ShaderNodeSeparateXYZ');c=t.nodes.new('ShaderNodeCombineXYZ');t.links.new(g.outputs['Normal'],s.inputs[0])
    def ma(op,a,b,l=None):
        q=t.nodes.new('ShaderNodeMath');q.operation=op;q.inputs[1].default_value=b;t.links.new(a,q.inputs[0]);return q.outputs[0]
    t.links.new(ma('ADD',ma('MULTIPLY',s.outputs[0],.5),.5),c.inputs[0]);t.links.new(ma('ADD',ma('MULTIPLY',s.outputs[2],.5),.5),c.inputs[1]);c.inputs[2].default_value=k
    pw=ma('POWER',ao.outputs['AO'],1.0 if k<1 else .55);mc=t.nodes.new('ShaderNodeMix');mc.data_type='RGBA';mc.blend_type='MULTIPLY';mc.inputs['Factor'].default_value=1;mc.inputs[6].default_value=(*srgb(rgb),1);t.links.new(pw,mc.inputs[7])
    v=t.nodes.new('ShaderNodeValue');v.name='sw';v.outputs[0].default_value=0
    t.links.new(v.outputs[0],mx.inputs['Factor']);t.links.new(mc.outputs[2],mx.inputs[6]);t.links.new(c.outputs[0],mx.inputs[7]);t.links.new(mx.outputs[2],e.inputs[0]);t.links.new(e.outputs[0],o.inputs[0]);M[n]=m
for n,c,k in (('w',(214,210,202),0),('w2',(196,191,182),0),('trim',(228,225,218),0),('stone',(188,182,172),0),('rust',(176,170,160),0),('conc',(168,166,162),.5),('dark',(58,56,54),.5),('frame',(236,236,234),.5),('framed',(62,58,54),.5),('frameb',(118,84,58),.5),('gl',(46,54,60),1),('gl2',(58,68,76),1),('cur',(122,118,110),1),('iron',(44,44,46),.5),('sign1',(168,52,44),.5),('sign2',(44,72,112),.5),('sign3',(222,196,84),.5),('awn',(72,96,82),.5),('ac',(226,226,222),.5),('panel',(150,146,140),.5),('panr',(150,98,78),.5),('door',(96,70,52),.5),('grey',(132,130,128),.5),('metal',(158,162,166),.5),('white',(236,234,228),0)):mat(n,c,k)
OB=[]
def box(x0,x1,z0,z1,y0,y1,m):
    """y grows into the wall; negative y stands proud of the facade plane"""
    v=[(x,y,z) for z in(z0,z1) for y in(y0,y1) for x in(x0,x1)];f=[(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6),(4,5,7,6),(0,2,3,1)]
    me=bpy.data.meshes.new('b');me.from_pydata(v,[],f);o=bpy.data.objects.new('b',me);me.materials.append(M[m]);sc.collection.objects.link(o);OB.append(o)
def poly(pts,y0,y1,m):
    n=len(pts);v=[(x,y0,z) for x,z in pts]+[(x,y1,z) for x,z in pts];f=[tuple(range(n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    me=bpy.data.meshes.new('p');me.from_pydata(v,[],f);o=bpy.data.objects.new('p',me);me.materials.append(M[m]);sc.collection.objects.link(o);OB.append(o)
def wall(W,H,ops,m='w',d=.32):
    """wall with rectangular openings (x0,x1,z0,z1)"""
    xs=sorted({0,W,*[v for o in ops for v in o[:2]]});zs=sorted({0,H,*[v for o in ops for v in o[2:4]]})
    for a,b in zip(xs,xs[1:]):
        for c,e in zip(zs,zs[1:]):
            if not any(o[0]<=a and o[1]>=b and o[2]<=c and o[3]>=e for o in ops):box(a,b,c,e,0,d,m)
def win(x0,x1,z0,z1,nx=2,tr=0,fr='frame',gl='gl',d=.20,t=.055,sill=True,cur=0):
    """window: outer frame, mullions, optional transom, glass, sill"""
    box(x0,x1,z0,z1,d+.05,d+.07,gl)
    if cur:
        for a,b in((x0,x0+(x1-x0)*cur),(x1-(x1-x0)*cur,x1)):box(a,b,z0,z1,d+.042,d+.05,'cur')
    for a,b,c,e in((x0,x0+t,z0,z1),(x1-t,x1,z0,z1),(x0,x1,z0,z0+t),(x0,x1,z1-t,z1)):box(a,b,c,e,d-.02,d+.05,fr)
    for i in range(1,nx):q=x0+(x1-x0)*i/nx;box(q-t*.6,q+t*.6,z0,z1,d-.01,d+.05,fr)
    if tr:box(x0,x1,z0+(z1-z0)*tr-t*.5,z0+(z1-z0)*tr+t*.5,d-.01,d+.05,fr)
    if sill:box(x0-.06,x1+.06,z0-.06,z0,-.06,d,'metal')
def rail(x0,x1,z0,z1,y,step=.11,m='iron',b=.014):
    n=max(1,int((x1-x0)/step))
    for i in range(n+1):q=x0+(x1-x0)*i/n;box(q-b/2,q+b/2,z0,z1,y,y+b,m)
    for z in(z0,z1):box(x0,x1,z-.02,z+.02,y-.01,y+.03,m)
def arch(x0,x1,z0,zs,y0,y1,m,W,H,mw='w',n=14):
    """solid wall piece above an arched opening; zs = spring line"""
    r=(x1-x0)/2;c=(x0+x1)/2;P=[(x0,zs)]+[(c-r*math.cos(math.pi*i/n),zs+r*math.sin(math.pi*i/n)) for i in range(1,n)]+[(x1,zs)]
    for (a,b),(e,f) in zip(P,P[1:]):poly([(a,b),(e,f),(e,H),(a,H)],y0,y1,mw)
def ring(cx,zs,r0,r1,y0,y1,m,n=14):
    for i in range(n):
        a,b=math.pi*i/n,math.pi*(i+1)/n;poly([(cx-r0*math.cos(a),zs+r0*math.sin(a)),(cx-r1*math.cos(a),zs+r1*math.sin(a)),(cx-r1*math.cos(b),zs+r1*math.sin(b)),(cx-r0*math.cos(b),zs+r0*math.sin(b))],y0,y1,m)
def shop(W,H,sg,fr='framed',z1=2.75,fas=True):
    wall(W,H,[(.22,W-.22,.0,z1)],'w2');box(.22,W-.22,0,z1,.36,.38,'gl2')
    for i in range(4):q=.22+(W-.44)*i/3;box(q-.035,q+.035,0,z1,.26,.36,fr)
    box(.22,W-.22,0,.32,.24,.36,'grey');box(.22,W-.22,2.20,2.26,.26,.36,fr)
    if fas:box(.12,W-.12,z1+.02,z1+.55,-.10,.05,sg)
ST={}
def style(n,W,H):
    def d(f):ST[n]=(W,H,f);return f
    return d
@style('bloc',3.4,2.8)
def _(k,W,H):
    if k==2:shop(W,H,'sign2',z1=2.35);return
    if k==1:      # loggia, closed in by the owners in different ways
        wall(W,H,[(.18,W-.18,.0,H-.18)],'w',.18);box(.18,W-.18,0,H,1.05,1.1,'w2');box(.18,W-.18,0,1.02,-.02,.05,'panel');box(.18,W-.18,1.02,1.07,-.03,.08,'metal')
        for i in range(5):q=.18+(W-.36)*i/4;box(q-.03,q+.03,1.07,H-.18,.0,.05,'frame')
        box(.18,W-.18,1.75,1.79,.0,.05,'frame');box(.18,W-.18,1.07,H-.18,.05,.07,'gl');box(.18+(W-.36)*.5,W-.18,1.07,H-.18,.042,.05,'cur')
    else:wall(W,H,[(.75,W-.75,.88,2.30)]);win(.75,W-.75,.88,2.30,3,0,'frame',cur=.18);box(.10,.62,.95,1.42,-.30,0,'ac');box(.18,.54,1.02,1.35,-.31,-.29,'grey')
    box(0,W,H-.05,H,-.012,0,'w2');box(0,.035,0,H,-.01,0,'w2')
    if k==3:box(0,W,H-.22,H,-.28,.1,'conc')
@style('balcon',3.7,2.85)
def _(k,W,H):
    if k==2:shop(W,H,'sign1',z1=2.40);return
    wall(W,H,[(.35,1.25,.05,2.28),(1.55,W-.40,.88,2.28)],'w');win(.35,1.25,.05,2.28,1,.36,'frame',sill=False);win(1.55,W-.40,.88,2.28,2,0,'frame',cur=.2)
    if k!=1:
        box(0,W,-.02,.13,-1.25,0,'conc');box(0,W,.13,1.05,-1.25,-1.19,'panel' if k==0 else 'panr');box(0,W,1.05,1.11,-1.28,-1.15,'metal');box(W-.05,W+.05,.13,H-.1,-1.2,0,'conc')
    else:
        box(0,W,-.02,.13,-1.25,0,'conc');box(0,W,.13,.95,-1.25,-1.19,'panr')
        for i in range(5):q=W*i/4;box(q-.035,q+.035,.95,H-.12,-1.24,-1.18,'frame')
        box(0,W,.95,H-.12,-1.19,-1.17,'gl');box(0,W,1.65,1.70,-1.24,-1.18,'frame')
    box(0,W,H-.10,H,-1.25,0,'conc')
@style('modern',3.8,3.3)
def _(k,W,H):
    if k==2:shop(W,H,'sign3',z1=2.70);box(0,W,3.18,3.30,-.35,.1,'trim');return
    if k==1:
        wall(W,H,[(.45,W-.45,.06,2.55)]);win(.45,W-.45,.06,2.55,4,.36,'frameb',sill=False,cur=.12);box(.10,W-.10,-.02,.12,-1.05,0,'trim');box(.10,W-.10,.12,.62,-1.05,-.96,'w');rail(.10,W-.10,.66,1.02,-1.02,.4,'iron',.03);box(.1,W-.1,.80,.83,-1.03,-1.0,'iron')
    else:wall(W,H,[(.45,W-.45,.85,2.55)]);win(.45,W-.45,.85,2.55,4,.68,'frameb',cur=.14);box(.32,W-.32,.70,.78,-.07,0,'trim');box(.32,W-.32,2.60,2.70,-.09,0,'trim')
    if k==3:box(0,W,H-.30,H,-.55,.1,'trim');box(0,W,H-.42,H-.30,-.20,.1,'trim')
@style('deco',3.3,3.4)
def _(k,W,H):
    if k==2:wall(W,H,[(.45,W-.45,.35,2.9)],'stone');win(.45,W-.45,.35,2.9,3,.74,'framed',cur=.0);box(0,W,3.2,3.4,-.14,.1,'trim');box(0,W,0,.35,-.05,.1,'rust');return
    wall(W,H,[(.62,W-.62,.70,2.75)]);win(.62,W-.62,.70,2.75,3,.70,'framed',cur=.16)
    for a in(0,W-.42):box(a,a+.42,0,H,-.22,0,'trim')
    for i in range(4):q=.72+i*(W-1.44)/3;box(q-.06,q+.06,.10,.55,-.05,0,'trim')
    if k==1:box(.42,W-.42,.02,.12,-.70,0,'trim');rail(.42,W-.42,.14,.98,-.68,.12)
    if k==3:box(0,W,H-.45,H,-.42,.1,'trim');box(0,W,H-.62,H-.45,-.28,.1,'w')
@style('belle',3.1,4.2)
def _(k,W,H):
    c=W/2
    if k==2:
        r=.92;wall(W,2.15,[(c-r,c+r,0,2.15)],'rust');arch(c-r,c+r,0,2.15,0,.32,'rust',W,H,'rust');box(0,c-r,2.15,H,0,.32,'rust');box(c+r,W,2.15,H,0,.32,'rust');ring(c,2.15,r,r+.22,-.09,.05,'trim');box(c-r,c+r,0,3.1,.30,.32,'gl2');box(c-r,c+r,2.10,2.18,.22,.32,'frameb');box(c-.03,c+.03,0,3.05,.22,.32,'frameb');box(c-r,c+r,0,.5,.2,.32,'door')
        for i in range(8):z=.42*i;box(0,c-r-.24,z,z+.04,-.001,.004,'dark');box(c+r+.24,W,z,z+.04,-.001,.004,'dark')
        box(0,W,3.86,4.2,-.26,.1,'trim');box(c-.14,c+.14,3.0,3.45,-.17,0,'trim');return
    w=.62;z0,z1=(.95,3.10) if k!=3 else(.90,2.75);wall(W,H,[(c-w,c+w,z0,z1)]);win(c-w,c+w,z0,z1,2,.70,'frameb',cur=.22,t=.07)
    for a in(c-w-.20,c+w):box(a,a+.20,z0-.1,z1+.02,-.10,0,'trim')
    box(c-w-.24,c+w+.24,z1+.02,z1+.24,-.13,0,'trim')
    if k==0:poly([(c-w-.32,z1+.30),(c+w+.32,z1+.30),(c,z1+.72)],-.20,0,'trim');box(c-w-.34,c+w+.34,z1+.22,z1+.32,-.24,0,'trim');box(c-w,c+w,.22,.80,-.06,0,'trim')
    if k==1:
        ring(c,z1+.10,w+.02,w+.24,-.14,0,'trim');box(c-w-.45,c+w+.45,.10,.26,-.80,0,'trim');rail(c-w-.42,c+w+.42,.28,1.02,-.78,.10)
        for s in(-1,1):box(c+s*(w+.3)-.08,c+s*(w+.3)+.08,-.25,.10,-.45,0,'trim')
    for a in(0,W-.20):box(a,a+.20,0,H,-.12,0,'trim')
    box(0,W,0,.10,-.10,0,'trim')
    if k==3:
        box(0,W,H-.30,H,-.70,.1,'trim');box(0,W,H-.46,H-.30,-.42,.1,'trim');box(0,W,H-.95,H-.88,-.10,.1,'trim')
        for i in range(6):q=.12+i*(W-.24)/5;box(q-.09,q+.09,H-.62,H-.46,-.36,0,'trim')
@style('stone',3.9,3.9)
def _(k,W,H):
    if k==2:
        wall(W,H,[(.75,W-.75,.55,3.15)],'rust');win(.75,W-.75,.55,3.15,3,.68,'framed',cur=.0)
        for i in range(7):z=.55*i+.02;box(0,.72,z,z+.045,-.001,.004,'dark');box(W-.72,W,z,z+.045,-.001,.004,'dark')
        box(0,W,3.6,3.9,-.20,.1,'trim');return
    for a,b in((.55,1.75),(W-1.75,W-.55)):pass
    wall(W,H,[(.62,1.78,.80,3.10),(W-1.78,W-.62,.80,3.10)],'stone')
    for a in(.62,W-1.78):win(a,a+1.16,.80,3.10,2,.70,'framed',cur=.2)
    for a in(0,W-.30):box(a,a+.30,0,H,-.20,0,'trim')
    box(.5,W-.5,3.18,3.34,-.10,0,'trim')
    if k==1:box(.4,W-.4,.20,.34,-.75,0,'trim');rail(.4,W-.4,.36,1.05,-.73,.12)
    if k==3:box(0,W,H-.40,H,-.60,.1,'trim');box(0,W,H-.60,H-.40,-.32,.1,'trim')
@style('casa',2.9,3.7)
def _(k,W,H):
    c=W/2;w=.55;wall(W,H,[(c-w,c+w,1.0,3.0)]);win(c-w,c+w,1.0,3.0,2,.72,'frameb' if k!=1 else 'frame',cur=.25,t=.07)
    for a in(c-w-.17,c+w):box(a,a+.17,.92,3.02,-.07,0,'trim')
    box(c-w-.22,c+w+.22,3.02,3.18,-.12,0,'trim')
    if k in(0,1):box(c-w-.30,c+w+.30,3.18,3.26,-.18,0,'trim')
    if k==2:box(0,W,0,.70,-.07,0,'grey');box(c-.35,c+.35,.22,.42,-.075,-.06,'dark')
    if k==3:box(0,W,H-.22,H,-.45,.1,'trim');box(0,W,H-.36,H-.22,-.24,.1,'trim')
@style('sticla',3.0,3.6)
def _(k,W,H):
    if k==2:
        box(0,W,0,H,.12,.14,'gl2')
        for i in range(3):q=W*i/2;box(q-.04,q+.04,0,H,-.05,.12,'metal')
        box(0,W,3.0,3.6,-.02,.10,'dark');box(0,W,0,.08,-.02,.1,'dark');return
    box(0,W,.0,H,.05,.07,'gl' if k!=1 else 'gl2');box(0,W,0,.72,.03,.05,'framed' if k!=1 else 'gl2')
    for i in range(3):q=W*i/2;box(q-.03,q+.03,0,H,-.12,.05,'metal')
    for z in(.72,H-.02):box(0,W,z-.02,z+.03,-.03,.05,'metal')
    if k==3:box(0,W,H-.9,H,-.16,.1,'metal')
@style('banda',3.6,3.4)
def _(k,W,H):
    if k==2:shop(W,H,'sign2','metal',2.9,False);box(0,W,2.95,3.4,-.12,.05,'grey');return
    wall(W,H,[(0,W,1.0,2.70)],'conc');box(0,W,1.0,2.70,.24,.26,'gl' if k!=1 else 'gl2')
    for i in range(4):q=W*i/3;box(q-.04,q+.04,1.0,2.70,.14,.24,'framed')
    box(0,W,.95,1.0,-.05,.2,'metal');box(0,W,2.08,2.12,.16,.24,'framed')
    for q in(0,W/2):box(q,q+.02,0,1.0,-.003,.01,'dark');box(q,q+.02,2.7,H,-.003,.01,'dark')
    if k==1:box(.3,1.5,1.0,2.7,.225,.235,'cur')
    if k==3:box(0,W,H-.5,H,-.12,.1,'conc')
@style('blank',3.6,3.2)
def _(k,W,H):
    box(0,W,0,H,0,.1,'w2')
    if k==2:box(0,W,0,.9,-.03,0,'grey')
    if k==1:box(1.4,2.1,1.1,2.2,-.001,.0,'dark');win(1.4,2.1,1.1,2.2,1,0,'frame',d=.02)
@style('uni',3.9,5.0)
def _(k,W,H):
    c=W/2;r=1.0
    if k==2:
        zs=2.7;wall(W,zs,[(c-r,c+r,.9,zs)],'rust');arch(c-r,c+r,0,zs,0,.4,'rust',W,H,'rust');box(0,c-r,zs,H,0,.4,'rust');box(c+r,W,zs,H,0,.4,'rust');box(c-r,c+r,.9,zs+r,.36,.4,'gl');ring(c,zs,r,r+.26,-.10,.05,'trim')
        for q in(c-.36,c+.36):box(q-.04,q+.04,.9,zs+.95,.28,.36,'frameb')
        box(c-r,c+r,zs-.05,zs+.05,.28,.36,'frameb')
        for i in range(11):z=.46*i;box(0,c-r-.28,z,z+.05,-.001,.004,'dark');box(c+r+.28,W,z,z+.05,-.001,.004,'dark')
        box(0,W,4.6,5.0,-.3,.1,'trim');return
    z1=3.5 if k!=3 else 2.9;wall(W,H,[(c-.85,c+.85,.95,z1)]);win(c-.85,c+.85,.95,z1,3,.70,'frameb',cur=.0,t=.08)
    for a in(c-1.12,c+.85):box(a,a+.27,.7,z1+.05,-.14,0,'trim')
    box(c-1.2,c+1.2,z1+.05,z1+.32,-.18,0,'trim')
    if k!=3:poly([(c-1.28,z1+.42),(c+1.28,z1+.42),(c,z1+.98)],-.28,0,'trim');box(c-1.3,c+1.3,z1+.32,z1+.44,-.32,0,'trim')
    for a in(0,W-.32):box(a,a+.32,0,H,-.26,0,'trim')
    box(0,W,0,.16,-.12,0,'trim')
    if k==3:
        box(0,W,H-.42,H,-.95,.1,'trim');box(0,W,H-.70,H-.42,-.50,.1,'trim')
        for i in range(7):q=.12+i*(W-.24)/6;box(q-.10,q+.10,H-.94,H-.70,-.42,0,'trim')
# ---- render
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=False;sc.cycles.max_bounces=0;sc.render.film_transparent=False;sc.view_settings.view_transform='Standard';sc.render.image_settings.file_format='PNG';sc.render.threads_mode='FIXED';sc.render.threads=int(os.environ.get('THR','4'))
cam=bpy.data.cameras.new('c');cam.type='ORTHO';co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;co.rotation_euler=(math.pi/2,0,0)
names=list(ST);cols=8;rows=math.ceil(len(names)*4/cols);A=np.zeros((rows*S,cols*S,3),np.uint8);N=np.zeros_like(A)
import cv2,json
meta=[]
for si,n in enumerate(names):
    W,H,f=ST[n];meta.append(dict(n=n,w=W,h=H))
    for k in range(4):
        for o in OB:bpy.data.objects.remove(o)
        OB.clear();f(k,W,H);base=list(OB)
        # neighbours left and right, above and below, for correct contact shading at the borders
        for dx,dz in((-W,0),(W,0),(0,H),(0,-H)):
            for o in base:
                q=o.copy();q.location=(dx,0,dz);sc.collection.objects.link(q);OB.append(q)
        co.location=(W/2,-20,H/2);cam.ortho_scale=max(W,H);sc.render.resolution_x=S*2 if 0 else S;sc.render.resolution_y=S;sc.render.pixel_aspect_x=1;sc.render.pixel_aspect_y=1
        # non-square bays: render at a square crop per axis through pixel aspect
        if W>=H:sc.render.pixel_aspect_y=1;sc.render.pixel_aspect_x=W/H;cam.ortho_scale=W
        else:sc.render.pixel_aspect_x=1;sc.render.pixel_aspect_y=H/W;cam.ortho_scale=H
        cam.sensor_fit='HORIZONTAL' if W>=H else 'VERTICAL'
        for p,(sw,cs) in enumerate(((0,'Standard'),(1,'Raw'))):
            for m in M.values():m.node_tree.nodes['sw'].outputs[0].default_value=sw
            sc.view_settings.view_transform=cs;fn=f'{WK}/f_{p}.png';sc.render.filepath=fn;bpy.ops.render.render(write_still=True);im=cv2.imread(fn)
            i=si*4+k;y,x=divmod(i,cols);(A if p==0 else N)[y*S:(y+1)*S,x*S:(x+1)*S]=im
cv2.imwrite(WK+'/fac_a.png',A);cv2.imwrite(WK+'/fac_n.png',N);json.dump(meta,open(WK+'/fac.json','w'));print('OKFAC',len(names),A.shape)
