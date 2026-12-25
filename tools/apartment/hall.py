from furn import *
D=(('bathroom2',-1.92,-1.08),('bathroom1',.52,1.36))
def architrave(ax,a,b,face,s,m,t=.060,h=2.10,n='arc'):
    """moulded frame around an opening on one wall face; s: outward sign of the face"""
    for w,d0,d1 in((t,0,.010),(t-.014,.010,.016)):
        lo,hi=sorted((face+s*d0,face+s*d1))
        for u0,u1,y0,y1 in((a-w+.012,a+.012,0,h+w-.012),(b-.012,b+w-.012,0,h+w-.012),(a+.012,b-.012,h-.012,h+w-.012)):
            if ax=='z':box(n,u0,y0,lo,u1,y1,hi,m,bev=.0015,lms=.5)
            else:box(n,lo,y0,u0,hi,y1,u1,m,bev=.0015,lms=.5)
def lining(ax,a,b,c0,c1,m,h=2.10,t=.018):
    for u0,u1,y0,y1 in((a,a+t,0,h),(b-t,b,0,h),(a+t,b-t,h-t,h)):
        if ax=='z':box('lin',u0,y0,c0,u1,y1,c1,m,bev=.001,lms=.5)
        else:box('lin',c0,y0,u0,c1,y1,u1,m,bev=.001,lms=.5)
def leaf(n,x,z,ang,w,side,hall='door',room='doorwh',hside=1,h=2.072,grp=None):
    """door leaf hinged at (x,z), extending along local +x. side: which local z faces the hall"""
    n0=set(bpy.data.objects.keys())
    with group(x,0,z,ang):
        for s,m in((side,hall),(-side,room)):
            lo,hi=sorted((s*.0005,s*.020));box(n,0,.008,lo,w,h,hi,m,bev=.0016,lms=.8)
            lever(w-.062,1.04,s*.020,'z+' if s>0 else 'z-',-1 if s>0 else 1,'black')
        for y in(.22,1.05,1.86):cyl(n+'hg',-.004,y,0,.0075,.092,'black',12,.001,lms=.05);box(n+'hp',.0,y,-.0208,.026,y+.092,.0208,'black',bev=0,lms=.05)
        box(n+'st',w-.0008,.95,-.011,w+.0012,1.12,.011,'inox',bev=0,lms=.05)
    if grp:
        for q in set(bpy.data.objects.keys())-n0:bpy.data.objects[q]['grp']=grp
def thermostat(x,y,z,face,text):
    """white wall thermostat, 106 mm square, black glass front with the temperature in lit figures"""
    ang={'z+':0,'x+':90,'z-':180,'x-':-90}[face]
    with group(x,y,z,ang):
        box('thb',-.053,-.053,0,.053,.053,.0145,'plug',bev=.004,seg=3,lms=.4);box('thg',-.0465,-.0465,.0140,.0465,.0465,.0155,'ovglass',bev=.0006,lms=.1)
        c=bpy.data.curves.new('thc','FONT');c.body=text;c.font=bpy.data.fonts.load(os.path.dirname(os.path.abspath(__file__))+'/../../assets/fonts/hanken-grotesk-latin-wght-normal.woff2',check_existing=True);c.size=.056;c.offset=.0004;c.resolution_u=4
        o=bpy.data.objects.new('thc',c);S.collection.objects.link(o);bpy.context.view_layer.update();me=bpy.data.meshes.new_from_object(o);X=[v.co.x for v in me.vertices];Y=[v.co.y for v in me.vertices];dx,dy=(min(X)+max(X))/2,(min(Y)+max(Y))/2
        bpy.data.objects.remove(o);bm=bmesh.new();bm.from_mesh(me)
        for v in bm.verts:v.co=B(v.co.x-dx+.001,v.co.y-dy+.005,.0159)
        frombm(bm,'thd','display',0)
        for u,k in((-.026,0),(.026,1)):     # minus and plus
            box('ths',u-.0040,-.0345,.0155,u+.0040,-.0333,.0159,'display',bev=0,lms=0)
            if k:box('ths',u-.0006,-.0379,.0155,u+.0006,-.0299,.0159,'display',bev=0,lms=0)
def hall():
    ROOM[0]='hall'
    # ---- fitted wardrobe: taupe below and above, walnut in the middle, black finger recess, walnut gables
    x0,x1,z=-2.93,-2.20,-2.955;xm=(x0+x1)/2;t=.018
    box('hw',x0,0,-3.64,x1-.030,2.555,z-.021,'rubber',bev=0,lms=.1)        # behind the doors it stays clear of the bathroom on the other side of the wall
    for a,b in((x0+t,xm),(xm,x1-t)):
        for y0,y1,m in((.083,.715,'taupe'),(.715,2.085,'walnut'),(2.085,2.553,'taupe')):panel('hwd','z',z,1,a,y0,b,y1,m,gap=.0016)
    for a,d in((x0,.60),(x1-t,.150)):box('hwg',a,0,z-d,a+t,2.556,z+.004,'walnut',bev=.001,lms=.5)
    box('hwp',x0+t,0,z-.0205,x1-t,.080,z-.014,'walnut',bev=0,lms=.4,grain='h')
    for s in(-1,1):box('hwh',xm+s*.0095-.0065,.80,z-.004,xm+s*.0095+.0065,1.24,z+.0012,'rubber',bev=.0004,lms=.1)
    solid(x0,-3.65,x1,z)
    # ---- entrance door: flush charcoal leaf, steel peephole, long-plate handle and security lock
    box('ed',-3.02,.010,-2.605,-2.958,2.105,-1.675,'door',bev=.003,lms=1.)
    architrave('x',-2.62,-1.66,-2.93,1,'door',.062,2.12,'edf')
    for a,b,y0,y1 in((-2.62,-2.600,0,2.12),(-1.680,-1.66,0,2.12),(-2.60,-1.68,2.100,2.12)):box('edl',-3.02,y0,a,-2.93,y1,b,'door',bev=.001,lms=.4)
    lever(-2.958,1.04,-1.755,'x+',1,'black',key=False)
    box('edk',-2.958,.83,-1.785,-2.949,.93,-1.725,'black',bev=.0015,lms=.1);cyl('edc',-2.949,.88,-1.755,.0125,.006,'inox',18,.001,lms=.05,rot=rot('z',-90))
    lathe('peep',-2.958,1.50,-2.14,[(.0175,0),(.0175,.004),(.013,.007),(.0085,.0075),(.0075,.005),(0,.005)],'inox',24,.1,rot=rot('z',-90))
    box('eds',-3.0,0,-2.60,-2.945,.014,-1.68,'inox',bev=.002,lms=.2)
    # ---- interior doors: charcoal towards the hall, light towards the rooms
    for r,a,b in D:
        ROOM[0]='hall';lining('z',a,b,-3.055,-2.97,'door');architrave('z',a,b,-2.97,1,'door')
        ROOM[0]=r;lining('z',a,b,-3.17,-3.055,'doorlt');architrave('z',a,b,-3.17,-1,'doorlt')
        ROOM[0]='hall';leaf('dl_'+r,a+.020,-2.990,0,b-a-.043,1,'door','doorlt',grp='door_'+r)
    lining('x',-2.30,-1.50,2.31,2.42,'door');architrave('x',-2.30,-1.50,2.31,-1,'door');lining('z',-.36,.44,-1.42,-1.30,'door');architrave('z',-.36,.44,-1.42,-1,'door')
    ROOM[0]='bedroom1';lining('x',-2.30,-1.50,2.42,2.51,'doorlt');architrave('x',-2.30,-1.50,2.51,1,'doorlt');leaf('dl1',2.540,-1.528,-79,.755,-1,'door','doorwh',grp='door_bedroom1')
    for i in range(6):   # leaf pushed open against the wardrobe
        a,b=.755*i/6,.755*(i+1)/6;solid(2.500,-1.528+.982*a,2.560+.191*b,-1.528+.982*b)
    
    ROOM[0]='bedroom2';lining('z',-.36,.44,-1.30,-1.20,'doorlt');architrave('z',-.36,.44,-1.20,1,'doorlt');leaf('dl2',-.338,-1.178,-86,.755,-1,'doorwh','door');solid(-.47,-1.20,-.318,-.42)
    ROOM[0]='hall'
    for x in(-1.9,-.3,1.3):spot(x,-2.2,2.56)
    # 1.06 m above the floor like the handles, 8 to 14 cm clear of the frames, on the side where the door opens; the entrance group and the thermostat share one axis
    switch(-.95,1.06,-2.97,'z+',1);switch(-2.93,1.06,-1.36,'x+',3);switch(1.56,1.06,-2.97,'z+',2);switch(-1.0+1.35,.24,-2.97,'z+',1,'so')
    thermostat(-2.93,1.50,-1.36,'x+','23°')
    # slim threshold where the boards change direction
    box('thr',-2.93,0,-1.432,-.72,.0026,-1.408,'thresh',bev=.0008,lms=.3)
