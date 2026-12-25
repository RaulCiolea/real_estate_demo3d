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
    """low easy chair: dark olive stained frame with slatted sides and back, rear legs bent at the arm, two welted box cushions"""
    with group(x,0,z,ry):
        W=.328;m='olivewood';Z=(0,0,1)
        for s in(-1,1):
            post('ac',[((s*W,0,.342),.0175,.0185,Z),((s*W,.25,.337),.0200,.0215,Z),((s*W,.450,.332),.0205,.0225,Z),((s*W,.482,.326),.0205,.0230,(0,.42,.9)),((s*W,.500,.304),.0215,.0200,(0,.86,.5)),((s*W,.505,.262),.0250,.0150,(0,1,.05)),((s*W,.497,.050),.0275,.0140,(0,1,.05)),((s*W,.482,-.170),.0260,.0140,(0,1,.08)),((s*W-.004*s,.466,-.316),.0215,.0150,(0,1,.12))],m,.7)   # front leg running into the arm
            post('ac',[((s*(W+.006),0,-.440),.0165,.0170,Z),((s*(W+.003),.18,-.390),.0185,.0230,(0,.2,1)),((s*(W-.002),.365,-.340),.0190,.0285,(0,.1,1)),((s*(W-.008),.470,-.338),.0185,.0280,(0,-.16,1)),((s*(W-.018),.600,-.392),.0170,.0215,(0,-.36,1)),((s*(W-.028),.722,-.450),.0155,.0160,(0,-.42,1))],m,.7)   # rear leg and back stile in one
            beam('ac',(s*W,.232,.320),(s*W,.206,-.380),.024,.054,m,bev=.005)
            for i in range(7):zz=.230-i*.0790;beam('acv',(s*W,.226,zz),(s*W,.494-.0026*i,zz+.001),.0125,.026,m,bev=.0035,lms=.35)
        beam('ac',(-W,.232,.328),(W,.232,.328),.026,.056,m,bev=.005);beam('ac',(-W,.202,-.384),(W,.202,-.384),.024,.048,m,bev=.005)
        P=[(-.303,.706,-.452),(-.15,.713,-.470),(0,.716,-.476),(.15,.713,-.470),(.303,.706,-.452)];loft('ac',[[(p[0],p[1]+v*.022+u*.004,p[2]+u*.012-v*.010) for u,v in((-1,-.8),(-.7,-1),(.7,-1),(1,-.8),(1,.7),(.6,1),(-.6,1),(-1,.7))] for p in smoothpath(P,4)],m,.6,40)   # curved crest rail
        beam('ac',(-.310,.318,-.338),(.310,.318,-.338),.022,.036,m,bev=.005)
        for i in range(8):
            xx=-.2415+i*.069;beam('acs',(xx,.318,-.340),(xx,.704,-.460-.012*(1-(xx/.30)**2)),.024,.012,m,bev=.0035,lms=.35)
        for i in range(5):beam('acu',(-.318,.218,-.235+i*.122),(.318,.218,-.235+i*.122),.045,.010,m,lms=.15,bev=.002)
        boxc(key+'s',0,.300,.024,.610,.142,.622,'olive',r=.026,crown=.018,seed=31,wr=.004,pipe=.0036)
        boxc(key+'b',0,.552,-.290,.590,.130,.430,'olive',r=.026,crown=.022,seed=32,wr=.006,pipe=.0036,xf=rot('x',-108))
def living():
    ROOM[0]='living';solid(-3.45,3.95,-3.40,4.12);solid(-2.24,3.95,-.95,4.12)
    window(-3.45,-.95,3.90,4.17,'living',split=.5,slide=1)
    curtain('drL',-1.21,-.75,3.745,'drape',seed=1);curtain('shL',-1.66,-1.14,3.81,'sheer',amp=.034,seed=2)
    curtain('drR',-4.255,-3.52,3.745,'drape',seed=3);curtain('shR',-3.60,-2.98,3.81,'sheer',amp=.034,seed=4)
    # trench convector grille along the glass
    box('cvf',-3.42,0,3.625,-.98,.004,3.632,'blackmetal',bev=0,lms=.2);box('cvf',-3.42,0,3.848,-.98,.004,3.855,'blackmetal',bev=0,lms=.2);box('cvb',-3.42,-.004,3.632,-.98,.0008,3.848,'rubber',bev=0,lms=.2)
    with joined():
        for i in range(122):x=-3.415+i*.02;box('cvs',x,.0008,3.632,x+.007,.0036,3.848,'grille',bev=0,lms=.15)
    # rug
    X0,X1,ZA,ZB=-3.29,-1.17,-.20,3.00
    def pile(u,v):
        e=min(u*2.12,(1-u)*2.12,v*3.2,(1-v)*3.2);return (X0+(X1-X0)*u+.0025*noise.noise(Vector((v*22,3,0)))*(1 if u in(0,1) else 0),.0128*min(1,.55+e/.02)+.0014*noise.noise(Vector((u*9,v*13,2))),ZA+(ZB-ZA)*v+.0025*noise.noise(Vector((u*15,7,0)))*(1 if v in(0,1) else 0))
    grid('rug',44,64,pile,'rug1',1.3,uvscale=(1,1));box('rugb',X0+.004,0,ZA+.004,X1-.004,.0058,ZB-.004,'rugedge',bev=.002,lms=.3)
    # ---- corner sofa along the picture wall, chaise at the window
    z0,z1=.08,3.16;m='sofa'
    box('sfb',-1.69,.098,z0+.19,-.745,.246,2.17,m,bev=.018,seg=3);box('sfc',-2.245,.098,2.165,-.745,.246,z1-.196,m,bev=.018,seg=3)
    seat('sfback',-.830,.372,(z0+z1)/2+.09,.165,.548,z1-z0-.20,m,3,puff=0,r=.040,n=16,wr=.0015,pipe=False)
    seat('sfarm',-1.225,.334,z0+.110,.975,.472,.220,m,4,puff=.004,r=.038,n=22,wr=.0018,pipe=False);seat('sfarm2',-1.130,.334,z1-.095,.785,.472,.190,m,5,puff=.004,r=.038,n=22,wr=.0018,pipe=False)
    for y_ in(.5565,):
        for zz in(z0+.0105,z0+.2095):piping('sfp',[(-1.225+a,y_,zz) for a in(-.462,-.2,.0,.2,.462)],m,.0022,.1,closed=False)
    for i,(a,b,xf) in enumerate(((z0+.226,1.225,-1.722),(1.225,2.165,-1.722),(2.165,z1-.192,-2.272))):
        boxc(f'sfs{i}',(xf-.950)/2,.340,(a+b)/2,-.950-xf,.176,b-a-.005,m,r=.034,crown=.020,side=.010,n=26,wr=.005,seed=10+i,lms=1.2,pipe=.0030)
    for i,(a,b) in enumerate(((z0+.232,1.22),(1.225,2.12),(2.125,z1-.196))):
        boxc(f'sfk{i}',-1.020,.602,(a+b)/2,.405,.178,b-a-.006,m,r=.040,crown=.026,side=.012,n=24,wr=.007,seed=20+i,xf=rot('z',79),lms=1.1,pipe=.0030)
    for x,z in((-1.660,z0+.045),(-.790,z0+.045),(-.790,z1-.045),(-2.205,2.215),(-2.205,z1-.236),(-1.660,2.020)):   # slim blade legs under a flat steel frame
        loft('sfl',[[(x+a*w,y,z+c*.006) for a,c in((-1,-1),(1,-1),(1,1),(-1,1))] for y,w in((0,.0095),(.092,.0165))],'black',.15,30);cyl('sfg',x,0,z,.010,.003,'rubber',12,.0005,lms=.03)
    for q in((-1.690,z0+.033,-.760,z0+.057),(-1.690,z1-.057,-.760,z1-.033),(-1.690,z0+.057,-1.666,2.190),(-.784,z0+.057,-.760,z1-.057),(-2.217,2.190,-2.193,z1-.224),(-2.217,2.190,-1.666,2.214),(-2.217,z1-.248,-.784,z1-.224)):box('sfm',q[0],.088,q[1],q[2],.099,q[3],'black',bev=.0012,lms=.1)
    pillow('p1',1,.46,.46,5,'pillow',-1.250,.640,.555,ry=86,rx=-64,rz=4);pillow('p2',2,.43,.43,5,'pillow',-1.385,.605,.87,ry=72,rx=-56,rz=-7)
    pillow('p3',3,.46,.46,5,'pillow',-1.270,.636,2.05,ry=96,rx=-64,rz=-4);pillow('p4',1,.43,.43,5,'pillow',-1.310,.622,2.50,ry=116,rx=-60,rz=6)
    solid(-1.72,z0,-.74,z1);solid(-2.27,2.16,-1.6,z1-.18)
    for o_ in bpy.data.objects:      # back rest and pillows can be left out for the reference cameras that stand behind them
        g_={'sfback':'sofaback','sfk0':'sofaback','sfk1':'sofaback','sfk2':'sofaback','sfk0w':'sofaback','sfk1w':'sofaback','sfk2w':'sofaback','p1':'sofapil','p2':'sofapil','p3':'sofapil','p4':'sofapil'}.get(o_.name.split('.')[0])
        if g_:o_['grp']=g_
    cols=[bpy.data.objects[n] for n in('sfs2','sfs1','sfc','sfb')];a=math.radians(5);cx,cz=-2.055,2.375
    top=resting(cols,.20)
    def th(u,v):       # folded throw across the chaise, one end hanging over its near edge
        p,q=(u-.5)*1.12,(v-.5)*.74;x=cx+p*math.sin(a)+q*(.60+.30*abs(u-.5));z=cz-p*math.cos(a)+q*.05
        return (x,top(x,z)+.016*(1+math.sin(v*17+u*3))+.006*math.sin(v*41),z)
    o=grid('sfthrow',72,48,th,'throwb',1.1,uvscale=(1.12,.74));simcloth('sfthrow6',o,cols,60,.007,bend=.12,mass=.2,self=True,pinf=lambda x,y,z:z>2.80,post=lambda o:crumple(o,.004,8,(1,1,.5),2))
    for s_ in('u0','u1'):tassels(o,72,48,s_,'fringel',.075,.0013,3)
    armchair(-3.02,.17,36,'ac')
    solid(-3.38,-.19,-2.66,.53)
    table(-2.215,1.15,.345,.355);table(-2.430,1.715,.205,.430,.35)
    # tray, candle, bowl, book on the large table
    slab('tray',[(p[0],p[2]) for p in rrect(-2.367,1.070,.060,.128,.059)],[],.3555,.3635,'board',e=.003,lms=.4);tube('trayr',rrect(-2.367,1.070,.059,.127,.058,.369,8),.0052,'board',8,.2,closed=True)
    lathe('cndg',-2.370,.364,1.128,[(0,0),(.036,0),(.0395,.004),(.0405,.086),(.0375,.086),(.0368,.056),(0,.056)],'candle',32,.5);cyl('cndw',-2.370,.42,1.128,.0012,.014,'rubber',6,.0002,lms=.02)
    lathe('bowl',-2.365,.364,1.012,[(0,0),(.028,0),(.046,.016),(.0475,.022),(.044,.021),(.028,.006),(0,.005)],'stoneware',32,.4)
    book(-2.130,.3555,1.205,.27,.205,.032,104,m2='artmat')
    with group(-2.130,.3878,1.205,104):   # picture on the cover
        me=bpy.data.meshes.new('bkpic');me.from_pydata([tuple(B(*p)) for p in((-.055,0,.085),(.115,0,.085),(.115,0,-.055),(-.055,0,-.055))],[],[(0,1,2,3)]);uv=me.uv_layers.new(name='UVMap');a=atl(9)
        for li,q in enumerate(((a[0],a[1]),(a[2],a[1]),(a[2],a[3]),(a[0],a[3]))):uv.data[li].uv=q
        obj('bkpic',me,'art',.4)
    # ---- media wall: floating console with three doors, 60 inch screen
    za,zb=-.36,1.51;y0,y1=.255,.660
    box('tvc',-4.28,y0+.002,za+.004,-3.884,y1-.022,zb-.004,'rubber',bev=0,lms=.2)
    for zz in(za,zb-.019):box('tvc',-4.28,y0,zz,-3.884,y1-.0195,zz+.019,'graph',bev=.001,lms=.8)
    box('tvc',-4.28,y0,za+.019,-3.884,y0+.019,zb-.019,'graph',bev=.001,lms=.5);box('tvt',-4.28,y1-.019,za-.002,-3.860,y1,zb+.002,'graph',bev=.0014,lms=1.2)
    for i in range(3):panel('tvd','x',-3.862,1,za+(zb-za)*i/3,y0,za+(zb-za)*(i+1)/3,y1-.0285,'graph',t=.020,gap=.0014,lms=1.1)
    a,b,c,d=-.125,.790,1.215,1.548
    box('tvm',-4.28,1.00,.30,-4.252,1.34,.79,'black',bev=0,lms=.1);box('tvs',-4.252,b,a,-4.226,d,c,'black',bev=.003,lms=.4)
    q=g('tvscr',0,0,1,1,0,'screen');q.data.vertices.foreach_set('co',[v for p in((-4.2255,b+.012,c-.006),(-4.2255,b+.012,a+.006),(-4.2255,d-.006,a+.006),(-4.2255,d-.006,c-.006)) for v in B(*p)]);q['lms']=.5
    box('tvl',-4.2256,b+.0035,.520,-4.2250,b+.0080,.570,'inox',bev=0,lms=.02);box('tvr',-4.236,b-.006,.51,-4.228,b,.58,'black',bev=.001,lms=.05)
    solid(-4.28,za-.02,-3.84,zb+.02)
    frame('L1',-.72,1.53,1.05,.80,1.02,'x-',atl(0),mt=.062);frame('L2',-.72,1.53,1.98,.80,1.02,'x-',atl(1),mt=.062)
    for z in(.81,2.87):
        for x in(-1.47,-3.53):spot(x,z,2.70)
    switch(-.72,1.06,-1.20,'x-',2);switch(-.72,.24,3.36,'x-',2,'so')
