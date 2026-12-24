from furn import *
P2=math.pi
def seat(name,cx,cy,cz,sx,sy,sz,m='sofa',seed=0,puff=.020,r=.045,n=20,lms=1.1,xf=None,pipe=True,wr=.004):
    """upholstered block with stitched seams"""
    o=cushion(name,cx,cy,cz,sx,sy,sz,m,r=r,puff=puff,n=n,wr=wr,seed=seed,lms=lms,xf=xf)
    if pipe and xf is None:
        for y in(cy+sy/2-.030,cy-sy/2+.030):piping('sm',rrect(cx,cz,sx/2+puff*.18+.0006,sz/2+puff*.18+.0006,r*1.05,y,6),m,.0028,.12)
    return o
def table(x,z,r,h,seed=0):
    """round marble top held by four slim posts that rise past its rim, braced by crossed rods"""
    lathe('ct',x,h-.022,z,[(0,0),(r-.004,0),(r,.004),(r,.018),(r-.004,.022),(0,.022)],'blackmarble',64,1.2)
    tube('ctr',[(x+(r-.05)*math.cos(i*P2/16),h-.027,z+(r-.05)*math.sin(i*P2/16)) for i in range(32)],.0055,'black',8,.1,closed=True)
    q0=.62+seed;L=[(x+(r+.006)*math.cos(q0+k*P2/2),z+(r+.006)*math.sin(q0+k*P2/2)) for k in range(4)]
    for a,b in L:
        tube('ctl',[(a,.004,b),(a,h+.012,b)],.0085,'black',12,.3);lathe('ctc',a,h+.012,b,[(.0085,0),(.0075,.004),(.004,.0062),(0,.0068)],'black',12,.05,60);cyl('ctf',a,0,b,.010,.005,'rubber',12,.001,lms=.05)
        ux,uz=(x-a)/(r+.006),(z-b)/(r+.006);tube('cta',[(a,h-.027,b),(a+ux*.056,h-.027,b+uz*.056)],.0048,'black',8,.05)
    for k in(0,1):
        (a,b),(c,d)=L[k],L[k+2]
        for j,yy in enumerate((.105,.122,.139)):
            lift=.012 if k else 0;tube('ctx',[(a,yy+lift*0,b),(lerp(a,c,.5),yy+lift+.004*k,lerp(b,d,.5)),(c,yy,d)],.0036,'black',8,.12)
    solid(x-r*.8,z-r*.8,x+r*.8,z+r*.8)
def armchair(x,z,ry,key):
    with group(x,0,z,ry):
        W=.345;m='olivewood'
        for s in(-1,1):
            beam('ac',(s*W,0,.335),(s*W,.595,.315),.034,.042,m,bev=.007);beam('ac',(s*W,0,-.435),(s*W,.585,-.300),.034,.046,m,bev=.007)
            P=[(s*W,.575,-.345),(s*W,.598,-.18),(s*W,.612,.05),(s*W,.608,.24),(s*W,.590,.375)]
            loft('aca',[[(p[0]+a*.0285,p[1]+b*.0125,p[2]) for a,b in((-1,-.6),(-.8,-1),(.8,-1),(1,-.6),(1,.6),(.8,1),(-.8,1),(-1,.6))] for p in P],m,.6,35)
            beam('ac',(s*W,.245,-.375),(s*W,.262,.325),.026,.050,m,bev=.005)
            for i in range(5):zz=-.205+i*.102;beam('acv',(s*W,.262,zz),(s*W,.598+.006*math.sin(i),zz+.004),.013,.030,m,bev=.003,lms=.35)
        beam('ac',(-W,.262,.318),(W,.262,.318),.050,.026,m,bev=.005);beam('ac',(-W,.236,-.355),(W,.236,-.355),.050,.026,m,bev=.005)
        b0=Vector((0,.290,-.290));b1=Vector((0,.835,-.500));up=(b1-b0)
        for s in(-1,1):beam('ac',(s*.305,.245,-.272),(s*.305,.838,-.502),.030,.038,m,bev=.006)
        for t,h in((.985,.060),(.07,.044)):p=b0+up*t;beam('ac',(-.305,p.y,p.z),(.305,p.y,p.z),h,.024,m,bev=.007)
        for i in range(7):
            xx=-.234+i*.078;a=b0+up*.08;b=b0+up*.96;beam('acs',(xx,a.y,a.z),(xx,b.y,b.z),.030,.012,m,bev=.003,lms=.35)
        for i in range(5):beam('acu',(-.33,.250,-.24+i*.125),(.33,.250,-.24+i*.125),.045,.010,m,lms=.15,bev=.002)
        cushion(key+'s',0,.334,.035,.640,.140,.640,'olive',r=.050,puff=.020,n=20,wr=.005,seed=31);cushion(key+'b',0,.640,-.290,.620,.520,.138,'olive',r=.055,puff=.030,n=20,wr=.008,seed=32,xf=rot('x',-21))
        piping('acp',rrect(0,.035,.321,.321,.050,.384,6),'olive',.003,.1)
def living():
    ROOM[0]='living';solid(-3.45,3.95,-3.40,4.12);solid(-2.24,3.95,-.95,4.12)
    window(-3.45,-.95,3.90,4.17,'living',split=.5,slide=1)
    curtain('drL',-1.17,-.75,3.745,'drape',seed=1,amp=.050,y1=2.6995);curtain('shL',-1.56,-1.10,3.80,'sheer',pitch=.080,amp=.026,seed=2,y1=2.6995)
    curtain('drR',-3.62,-3.10,3.745,'drape',seed=3,amp=.050,y1=2.6995);curtain('shR',-3.20,-2.76,3.80,'sheer',pitch=.080,amp=.026,seed=4,y1=2.6995)
    # trench convector grille along the glass
    box('cvf',-3.42,0,3.625,-.98,.004,3.632,'blackmetal',bev=0,lms=.2);box('cvf',-3.42,0,3.848,-.98,.004,3.855,'blackmetal',bev=0,lms=.2);box('cvb',-3.42,-.004,3.632,-.98,.0008,3.848,'rubber',bev=0,lms=.2)
    with joined():
        for i in range(122):x=-3.415+i*.02;box('cvs',x,.0008,3.632,x+.007,.0036,3.848,'grille',bev=0,lms=.15)
    # rug
    X0,X1,ZA,ZB=-3.30,-1.18,-.34,2.86
    grid('rug',30,40,lambda u,v:(X0+(X1-X0)*u,.0125+.0012*noise.noise(Vector((u*9,v*13,2))),ZA+(ZB-ZA)*v),'rug1',1.2,uvscale=(1,1))
    box('rugb',X0,0,ZA,X1,.0098,ZB,'charfab',bev=.003,lms=.3);piping('rugp',rrect((X0+X1)/2,(ZA+ZB)/2,(X1-X0)/2,(ZB-ZA)/2,.012,.0085,3),'charfab',.0055,.2)
    # ---- corner sofa along the picture wall, chaise at the window
    z0,z1=.08,3.16;m='sofa'
    box('sfb',-1.69,.115,z0+.19,-.745,.30,2.17,m,bev=.02,seg=3);box('sfc',-2.245,.115,2.165,-.745,.30,z1-.02,m,bev=.02,seg=3)
    seat('sfback',-.835,.415,(z0+z1)/2+.09,.175,.60,z1-z0-.20,m,3,puff=0,r=.045,n=16,wr=.0015,pipe=False)
    seat('sfarm',-1.225,.367,z0+.105,.975,.515,.205,m,4,puff=.003,r=.030,n=20,wr=.0015,pipe=False);seat('sfarm2',-1.130,.367,z1-.090,.785,.515,.180,m,5,puff=.003,r=.030,n=20,wr=.0015,pipe=False)
    for x_ in(-1.225,):piping('sfp',[(x_+a,.615,z0+.012) for a in(-.455,.455)],m,.0026,.1,closed=False)
    for i,(a,b,xf) in enumerate(((z0+.215,1.225,-1.715),(1.225,2.165,-1.715),(2.165,z1-.185,-2.265))):
        seat(f'sfs{i}',(xf-.965)/2,.378,(a+b)/2,-.965-xf,.180,b-a-.006,m,10+i,puff=.020,n=24,lms=1.2)
    for i,(a,b) in enumerate(((z0+.225,1.22),(1.225,2.12),(2.125,z1-.19))):
        cushion(f'sfk{i}',-1.03,.655,(a+b)/2,.205,.440,b-a,m,r=.060,puff=.032,n=22,wr=.006,seed=20+i,xf=rot('z',-10),lms=1.1)
    for x,z in((-1.60,z0+.10),(-.84,z0+.10),(-.84,z1-.10),(-2.17,2.26),(-2.17,z1-.12),(-1.60,2.05)):
        box('sfl',x-.032,0,z-.006,x+.032,.118,z+.006,'black',bev=.001,lms=.15);box('sfl',x-.006,0,z-.032,x+.006,.118,z+.032,'black',bev=.001,lms=.15)
    pillow('p1',1,.47,.47,5,'pillow',-1.235,.700,.56,ry=86,rx=-66,rz=4);pillow('p2',2,.44,.44,5,'pillow',-1.375,.665,.88,ry=72,rx=-58,rz=-7)
    pillow('p3',3,.47,.47,5,'pillow',-1.255,.695,2.05,ry=96,rx=-66,rz=-4);pillow('p4',1,.44,.44,5,'pillow',-1.300,.685,2.52,ry=116,rx=-62,rz=6)
    solid(-1.72,z0,-.74,z1);solid(-2.27,2.16,-1.6,z1)
    cols=[bpy.data.objects[n] for n in('sfs2','sfs1','sfc','sfb')];a=math.radians(14);cx,cz=-1.86,2.46
    def th(u,v):
        p,q=(u-.5)*1.25,(v-.5)*.70;return (cx+p*math.sin(a)*.9+q*math.cos(a)*(.60+.35*abs(u-.5)),.53+.02*math.sin(v*17+u*3)+.014*math.sin(v*41),cz-p*math.cos(a)+q*math.sin(a))
    o=grid('sfthrow',66,42,th,'throwb',1.1,uvscale=(1.25,.70));simcloth('sfthrow2',o,cols,60,.007,bend=.12,mass=.2,self=True,pinf=lambda x,y,z:abs(x+1.88)<.10 and abs(z-2.55)<.05)
    for s_ in('u0','u1'):tassels(o,66,42,s_,'fringel',.075,.0013,3)
    armchair(-2.82,.31,29,'ac')
    solid(-3.22,-.12,-2.42,.72)
    table(-2.30,1.27,.335,.355);table(-2.45,1.815,.205,.430,.35)
    # tray, candle, bowl, book on the large table
    slab('tray',[(p[0],p[2]) for p in rrect(-2.452,1.190,.060,.128,.059)],[],.3555,.3635,'board',e=.003,lms=.4);tube('trayr',rrect(-2.452,1.190,.059,.127,.058,.369,8),.0052,'board',8,.2,closed=True)
    lathe('cndg',-2.455,.364,1.248,[(0,0),(.036,0),(.0395,.004),(.0405,.086),(.0375,.086),(.0368,.056),(0,.056)],'candle',32,.5);cyl('cndw',-2.455,.42,1.248,.0012,.014,'rubber',6,.0002,lms=.02)
    lathe('bowl',-2.450,.364,1.132,[(0,0),(.028,0),(.046,.016),(.0475,.022),(.044,.021),(.028,.006),(0,.005)],'stoneware',32,.4)
    book(-2.215,.3555,1.325,.27,.205,.032,104,m2='artmat')
    with group(-2.215,.3878,1.325,104):   # picture on the cover
        me=bpy.data.meshes.new('bkpic');me.from_pydata([tuple(B(*p)) for p in((-.055,0,.085),(.115,0,.085),(.115,0,-.055),(-.055,0,-.055))],[],[(0,1,2,3)]);uv=me.uv_layers.new(name='UVMap');a=atl(9)
        for li,q in enumerate(((a[0],a[1]),(a[2],a[1]),(a[2],a[3]),(a[0],a[3]))):uv.data[li].uv=q
        obj('bkpic',me,'art',.4)
    # ---- media wall: floating console with three doors, 60 inch screen
    za,zb=-.36,1.51;y0,y1=.255,.660
    box('tvc',-4.28,y0,za+.004,-3.886,y1-.020,zb-.004,'graph',bev=.002,lms=.8);box('tvt',-4.28,y1-.018,za,-3.858,y1,zb,'graph',bev=.0018,lms=1.1);box('tvg',-3.90,y1-.030,za+.01,-3.884,y1-.018,zb-.01,'rubber',bev=0,lms=.05)
    for i in range(3):panel('tvd','x',-3.862,1,za+(zb-za)*i/3,y0,za+(zb-za)*(i+1)/3,y1-.030,'graph',t=.021,gap=.0018,lms=1.)
    a,b,c,d=-.125,.790,1.215,1.548
    box('tvm',-4.28,1.00,.30,-4.252,1.34,.79,'black',bev=0,lms=.1);box('tvs',-4.252,b,a,-4.226,d,c,'black',bev=.003,lms=.4)
    q=g('tvscr',0,0,1,1,0,'screen');q.data.vertices.foreach_set('co',[v for p in((-4.2255,b+.012,c-.006),(-4.2255,b+.012,a+.006),(-4.2255,d-.006,a+.006),(-4.2255,d-.006,c-.006)) for v in B(*p)]);q['lms']=.5
    box('tvl',-4.2256,b+.0035,.520,-4.2250,b+.0080,.570,'inox',bev=0,lms=.02);box('tvr',-4.236,b-.006,.51,-4.228,b,.58,'black',bev=.001,lms=.05)
    solid(-4.28,za-.02,-3.84,zb+.02)
    frame('L1',-.72,1.53,.72,.74,1.02,'x-',atl(0),mt=.062);frame('L2',-.72,1.53,1.58,.74,1.02,'x-',atl(1),mt=.062)
    for z in(.81,2.87):
        for x in(-1.47,-3.53):spot(x,z,2.70)
    switch(-.72,1.06,-.98,'x-',2);switch(-.72,.24,3.36,'x-',2,'so');switch(-4.28,.24,1.60,'x+',1,'so')
