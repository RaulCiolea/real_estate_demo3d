from furn import *
P2=math.pi
def ell(cx,cz,a,b,y,n=64,p=2.4):
    r=[]
    for i in range(n):
        t=2*P2*i/n;c,s=math.cos(t),math.sin(t);r.append((cx+a*math.copysign(abs(c)**(2/p),c),y,cz+b*math.copysign(abs(s)**(2/p),s)))
    return r
def toilet(x,z,ry):
    """wall-hung pan, slim seat and lid, dual flush plate"""
    with group(x,0,z,ry):          # wall at local z=0, projecting towards +z
        def D(w,l,y,n=52,z0=.004,q=.45):
            r=[]
            for i in range(n):
                t=2*P2*i/n;c,s=math.cos(t),math.sin(t);zz=.27+.27*s
                if s<0:zz=.27+.27*math.copysign(abs(s)**q,s)
                r.append((w*math.copysign(abs(c)**(.92 if s>0 else .5),c),y,z0+zz/.54*l))
            return r
        loft('wc',[D(.075,.20,.115),D(.110,.30,.128),D(.140,.395,.170),D(.160,.460,.235),D(.172,.498,.305),D(.178,.512,.365),D(.180,.518,.392),D(.178,.516,.398)],'ceramic',.9,60)
        loft('wcs',[D(.1805,.522,.4015),D(.183,.526,.4035),D(.183,.526,.4120),D(.181,.524,.4135)],'ceramic',.4,40)
        loft('wcl',[D(.1815,.525,.4155),D(.1845,.529,.4180),D(.1845,.529,.4290),D(.179,.520,.4365),D(.150,.480,.4395)],'ceramic',.8,50)
        for s in(-1,1):cyl('wch',s*.075,.404,.030,.012,.016,'chrome',14,.002,lms=.05)
        box('wcp',-.123,.905,0,.123,1.070,.0085,'plug',bev=.003,seg=2,lms=.4)
        for q,r in((-.045,.045),(.058,.030)):tube('wcb',[(q+r*math.cos(i*P2/20),.9875+r*math.sin(i*P2/20),.0090) for i in range(40)],.0011,'chrome',6,.05,closed=True);cyl('wcq',q,.9875,.0082,r-.0016,.0022,'plug',40,.0006,lms=.1,rot=rot('x',90))
def vanity(w,d,wide,tapm,hb,rb):
    """two-drawer wall-hung unit with an integrated ceramic basin; built on a wall at local z=0, centred on x=0"""
    y0,ym,y1,yt=.425,.640,.848,.900;x0,x1=-w/2,w/2
    # carcass: closed below the bowl, thin walls around it so that the full depth of the basin stays open
    box('vc',x0+.006,y0+.004,0,x1-.006,.735,d-.030,'lacquer',bev=0,lms=.5)
    for q in((x0+.006,0,x0+.024,d-.030),(x1-.024,0,x1-.006,d-.030),(x0+.024,0,x1-.024,.012),(x0+.024,d-.046,x1-.024,d-.030)):box('vcw',q[0],.735,q[1],q[2],y1-.004,q[3],'lacquer',bev=0,lms=.3)
    box('vgr',x0+.010,ym-.013,d-.046,x1-.010,ym+.013,d-.0295,'lacquer',bev=0,lms=.4);box('vgr',x0+.010,y1-.016,d-.046,x1-.010,y1,d-.0295,'lacquer',bev=0,lms=.4)
    for a,b in((y0,ym-.009),(ym+.009,y1-.014)):box('vd',x0+.001,a,d-.030,x1-.001,b,d-.010,'lacquer',bev=.0022,seg=2,lms=1.)
    bz=d*.5+.055;loop=[(p[0],p[2]) for p in rrect(0,bz,hb,rb,.050)]
    slab('vt',[(p[0],p[2]) for p in rrect(0,d/2+.0015,w/2+.004,d/2,.010,0,3)],[loop],y1,yt,'ceramic',e=.0045,lms=1.1,sm=60)
    basin('vb',0,bz,hb+.0005,rb+.0005,.050,yt-.0045,.130,'ceramic',drain=(0,bz-.020),fil=.045,draft=.016,lms=1.,dr=.023,dm=tapm if tapm=='black' else 'chrome',fall=.007)
    # overflow slot on the back wall of the bowl, pop-up waste
    cyl('vo',0,yt-.048,bz-rb+.0075,.0125,.0030,'chrome' if tapm!='black' else 'black',22,.0008,lms=.05,rot=rot('x',90));cyl('voi',0,yt-.048,bz-rb+.0085,.0085,.0026,'rubber',18,.0002,lms=.02,rot=rot('x',90))
    cyl('vw',0,yt-.1345-.0062,bz-.020,.0195,.0050,tapm if tapm=='black' else 'chrome',26,.0015,lms=.1)
    # siphon under the unit
    tube('sf',[(0,y0+.02,.16),(0,y0-.055,.16)]+arc((0,y0-.055,.16),(0,y0-.090,.16),(0,y0-.090,.12),5)[1:]+[(0,y0-.090,.0)],.016,'chrome' if tapm!='black' else 'black',14,.1);cyl('sfr',0,y0-.090,.0,.030,.006,'chrome' if tapm!='black' else 'black',20,.001,lms=.05,rot=rot('x',90))
    return yt,bz
def mixer(y,z,tapm,tall):
    """single-lever basin tap"""
    if tall:
        box('mxb',-.0235,y,z-.0235,.0235,y+.006,z+.0235,tapm,bev=.0015,lms=.1);box('mx',-.0185,y+.006,z-.0185,.0185,y+.165,z+.0185,tapm,bev=.0025,seg=2,lms=.4);box('mxs',-.0160,y+.118,z+.012,.0160,y+.138,z+.150,tapm,bev=.0025,seg=2,lms=.4);cyl('mxa',0,y+.1135,z+.132,.0095,.006,'inox',16,.0008,lms=.05);box('mxl',-.0120,y+.168,z-.018,.0120,y+.176,z+.085,tapm,bev=.0022,seg=2,lms=.2);box('mxn',-.0165,y+.165,z-.0165,.0165,y+.1685,z+.0165,'rubber',bev=0,lms=.02)
    else:
        lathe('mx',0,y,z,[(0,0),(.0265,0),(.0265,.003),(.0225,.006),(.0215,.075),(.0220,.095),(.0215,.108),(.0170,.114),(0,.116)],tapm,30,.4,40);tube('mxs',[(0,y+.050,z+.010),(0,y+.066,z+.060),(0,y+.070,z+.112),(0,y+.066,z+.124)],[.0145,.0125,.0110,.0110],tapm,16,.4);cyl('mxa',0,y+.0515,z+.120,.0095,.006,'inox',16,.0008,lms=.05)
        beam('mxl',(0,y+.118,z-.010),(0,y+.140,z+.075),.017,.0075,tapm,bev=.0025,lms=.2)
def litmirror(w,y0,y1,frost=True):
    """mirror 3 cm off the wall with a light line all round its back edge"""
    box('mr',-w/2,y0,.028,w/2,y1,.0335,'mirror',bev=0,lms=0);box('mrb',-w/2+.020,y0+.020,.002,w/2-.020,y1-.020,.0275,'inox',bev=0,lms=.1);e=.012
    for q in((-w/2+e,y0+e,w/2-e,y0+e+.007),(-w/2+e,y1-e-.007,w/2-e,y1-e),(-w/2+e,y0+e+.007,-w/2+e+.007,y1-e-.007),(w/2-e-.007,y0+e+.007,w/2-e,y1-e-.007)):box('mrh',q[0],q[1],.010,q[2],q[3],.026,'halo',bev=0,lms=0)
def towels(x,y,z,w,d,n,ry=0,m='towel'):
    with group(x,y,z,ry):
        for i in range(n):
            cushion('tw',.003*(i%2),.017+i*.031,.002*(i%2),w,.031,d,m,r=.0150,puff=.003,n=12,wr=.0025,seed=i+w*9,lms=.6)
            tube('twf',[(-w/2+.006,.017+i*.031,d/2+.0005),(w/2-.006,.017+i*.031,d/2+.0005)],.0016,m,5,.03)
def soap(x,y,z,h=.17,r=.031):bottle(x,y,z,h,r)
def holder(x,y,z,face,m='black'):
    ang={'z+':0,'x+':90,'z-':180,'x-':-90}[face]
    with group(x,y,z,ang):
        cyl('phb',-.062,0,0,.0215,.007,m,24,.001,lms=.1,rot=rot('x',90));tube('ph',[(-.062,0,.006),(-.062,0,.046)]+arc((-.062,0,.046),(-.062,0,.058),(-.050,0,.058),5)[1:]+[(.070,0,.058)],.0070,m,12,.2)
        lathe('phr',.004,-.013,.058,[(.0195,-.050),(.0545,-.050),(.0555,-.048),(.0555,.048),(.0545,.050),(.0195,.050),(.0195,-.050)],'ceramic',40,.4,40,rot=rot('z',90));lathe('phc',.004,-.013,.058,[(.0195,-.0502),(.0195,.0502)],'board',24,.05,40,rot=rot('z',90))
        g_=grid('phs',4,6,lambda u,v:(-.046+.100*u,-.013-.115*v,.058+.0555+.004*math.sin(v*4)),'ceramic',.3,uvscale=(.1,.115));g_['twoside']=1
def brush(x,z,m='black'):
    cyl('brb',x,0,z,.046,.135,m,30,.003,lms=.3);tube('br',[(x,.12,z),(x,.395,z)],.0060,m,12,.15);lathe('brk',x,.395,z,[(0,0),(.0085,.002),(.0095,.012),(.0060,.020),(0,.021)],m,14,.05);cyl('brl',x,.135,z,.030,.004,m,22,.001,lms=.05)
def bath1():
    ROOM[0]='bathroom1'
    # ---- freestanding tub: double skin, 42 cm deep, rolled rim, sloped back
    cx,cz,a,b=.495,-4.60,.375,.80;R=[]
    for y,s,t in((.0,.70,.80),(.004,.735,.830),(.020,.775,.860),(.06,.812,.884),(.14,.852,.908),(.28,.905,.940),(.42,.950,.968),(.53,.985,.992),(.565,.995,.998),(.578,.996,.999),(.585,.985,.993),(.586,.965,.983),(.580,.945,.973),(.560,.930,.965),(.46,.905,.950),(.34,.870,.920),(.23,.815,.870),(.175,.740,.800),(.152,.600,.680),(.146,.350,.420),(.144,.080,.050)):
        R.append([(x,y+(.034*abs((z-cz)/b)**2.4 if y>.4 else .010*abs((z-cz)/b)**2*(y>.14)),z) for x,_,z in ell(cx,cz,a*s,b*t,y,72,2.55)])
    loft('tub',R,'ceramic',1.2,70);lathe('tubd',cx,.1455,cz,[(0,.007),(.024,.006),(.031,.003),(.033,0)],'chrome',28,.1,40);solid(.08,-5.45,.90,-3.78)
    with group(cx-.345,.455,cz,90):box('tubo',-.045,-.011,-.003,.045,.011,.006,'chrome',bev=.0025,seg=2,lms=.05);box('tubs',-.034,-.004,.0055,.034,.004,.0066,'rubber',bev=0,lms=.02)
    # ---- floor-standing filler with hand shower
    fx,fz=.27,-3.60;m='black'
    cyl('ft',fx,0,fz,.070,.010,m,36,.002,lms=.3);box('ft1',fx-.0200,.010,fz-.0200,fx+.0200,.985,fz+.0200,m,bev=.003,seg=2,lms=.6)
    box('ftb',fx-.0235,.800,fz-.0235,fx+.0235,.900,fz+.0235,m,bev=.003,seg=2,lms=.3);box('ft2',fx-.0150,.945,fz-.250,fx+.0150,.965,fz-.015,m,bev=.0025,seg=2,lms=.4);cyl('ft3',fx,.932,fz-.232,.0105,.014,'inox',18,.001,lms=.05)
    cyl('ftk',fx+.023,.850,fz,.0170,.030,m,22,.0015,lms=.1,rot=rot('z',-90));tube('ftl',[(fx+.052,.850,fz),(fx+.056,.920,fz)],[.0050,.0044],m,10,.1)
    tube('ftr',[(fx-.022,.850,fz),(fx-.060,.850,fz)],.0085,m,12,.1);box('fth0',fx-.082,.835,fz-.016,fx-.052,.866,fz+.016,m,bev=.003,seg=2,lms=.1);tube('fth',[(fx-.067,.745,fz),(fx-.067,.990,fz)],[.0100,.0115],m,16,.3);cyl('fthd',fx-.067,.985,fz,.0175,.115,m,22,.002,lms=.2)
    tube('ftho',smoothpath([(fx-.067,.750,fz),(fx-.074,.62,fz+.010),(fx-.110,.36,fz+.040),(fx-.075,.180,fz+.060),(fx+.015,.200,fz+.058),(fx+.050,.42,fz+.040),(fx+.030,.70,fz+.026),(fx+.004,.812,fz+.022)],7),.0062,'inox' if 0 else m,10,.25);solid(fx-.12,fz-.12,fx+.10,fz+.10)
    tb=bpy.data.objects['tub'];tw=grid('tubtw',34,64,lambda u,v:(.56+.80*v,.672+.020*math.sin(u*17+.6)*(.45+.55*v),-4.31+(.235+.035*v)*(u-.5)+.05*v),'towel',.9,uvscale=(.36,.80));simcloth('tubtw3',tw,[tb],66,.010,bend=.9,mass=.35,ten=20,comp=20,self=True)
    # ---- vanity on the right-hand wall, black tap, back-lit mirror
    zc=-4.075
    with group(2.24,0,zc,-90):
        yt,bz=vanity(1.16,.470,True,'black',.335,.150);mixer(yt,.052,'black',True)
        with group(0,0,0,0):litmirror(.98,1.11,2.22)
        soap(-.300,yt,.075,.185,.033);towels(.440,yt,.250,.205,.150,3,6)
    solid(1.76,-4.66,2.24,-3.49)
    # ---- toilet on the boxed-out wall, paper and brush by the back wall
    toilet(1.96,-5.215,-90);solid(1.40,-5.42,1.96,-5.0);holder(1.12,.760,-5.67,'z+');brush(1.80,-5.575)
    for x,z in((.60,-5.02),(1.52,-5.02),(.95,-3.78),(1.72,-3.95)):spot(x,z,2.5)
def bath2():
    ROOM[0]='bathroom2';Z=-5.67
    toilet(-2.56,-4.265,90);solid(-2.56,-4.5,-2.01,-4.05);holder(-2.36,.72,-3.81,'z-','chrome');brush(-2.46,-4.61,'inox')
    # ---- shower: smoked glass, black wall profile, stabiliser bar, corner clamps
    zg=-4.72;xr=-1.40;g('shg',-2.195,.014,xr,2.060,zg,'smoke')
    box('shp',-2.21,0,zg-.011,-2.188,2.062,zg+.011,'black',bev=.001,lms=.2);box('she',xr-.0025,.014,zg-.0042,xr+.0005,2.060,zg+.0042,'rubber',bev=0,lms=.1);box('sht',-2.19,2.0585,zg-.0042,xr,2.0610,zg+.0042,'rubber',bev=0,lms=.05)
    for y in(.0,2.040):box('shc',xr-.055,y,zg-.0140,xr+.004,y+.040,zg+.0140,'black',bev=.0015,lms=.1)
    tube('shb',[(xr-.020,2.055,zg),(xr-.020,2.055,Z)],.0085,'inox',14,.2);cyl('shbf',xr-.020,2.055,Z,.019,.008,'black',20,.001,lms=.05,rot=rot('x',90))
    m='chrome';sx,sz=-2.21,-5.20
    cyl('saf',sx,2.115,sz,.027,.010,m,26,.001,lms=.1,rot=rot('z',-90));tube('sa',[(sx+.006,2.115,sz),(sx+.340,2.115,sz)]+arc((sx+.340,2.115,sz),(sx+.375,2.115,sz),(sx+.375,2.085,sz),6)[1:],.0105,m,16,.3);lathe('sab',sx+.375,2.060,sz,[(0,0),(.013,0),(.016,.010),(.011,.026),(0,.027)],m,18,.05)
    lathe('sh',sx+.375,2.042,sz,[(0,0),(.122,0),(.125,.003),(.125,.0075),(.060,.0135),(.020,.019),(0,.019)],m,56,.5,40)
    with joined():
        for i,k,rr in((i,k,rr) for k,rr in enumerate((.022,.045,.068,.091,.112)) for i in range(6*(k+1))):a=i*2*P2/(6*(k+1));cyl('shn',sx+.375+rr*math.cos(a),2.0400,sz+rr*math.sin(a),.0024,.0024,'rubber',6,.0002,lms=.01)
    # concealed mixer with a round plate, hand shower resting in a wall holder beside it
    ry=-5.375;cyl('smp',sx,1.100,sz,.066,.0085,m,40,.0015,lms=.3,rot=rot('z',-90));cyl('smk',sx+.008,1.100,sz,.0215,.040,m,28,.002,lms=.2,rot=rot('z',-90));tube('sml',[(sx+.036,1.100,sz),(sx+.050,1.040,sz+.004)],[.0062,.0052],m,12,.1)
    cyl('hs3',sx,1.115,ry,.024,.007,m,24,.001,lms=.1,rot=rot('z',-90));tube('hs2',[(sx+.005,1.115,ry),(sx+.046,1.115,ry)],.0085,m,12,.1);box('hsc',sx+.036,1.098,ry-.015,sx+.074,1.132,ry+.015,m,bev=.003,seg=2,lms=.1)
    M=rot('z',-62);tube('hsw',[(sx+.052,1.020,ry),(sx+.066,1.240,ry)],[.0095,.0120],m,14,.25);lathe('hsh',sx+.080,1.262,ry,[(0,-.012),(.046,-.012),(.051,-.007),(.049,.004),(.032,.013),(0,.016)],m,36,.3,45,rot=M);lathe('hsn',sx+.080,1.262,ry,[(0,-.0126),(.041,-.0126)][::-1] if 0 else [(0,-.0126),(.041,-.0126)],'rubber',28,.1,45,rot=M)
    cyl('smo',sx,.985,ry,.021,.022,m,22,.0015,lms=.1,rot=rot('z',-90))
    tube('hsp',smoothpath([(sx+.052,1.024,ry),(sx+.060,.90,ry-.012),(sx+.074,.62,ry-.040),(sx+.082,.470,ry-.004),(sx+.074,.58,ry+.036),(sx+.040,.84,ry+.020),(sx+.022,.984,ry)],7),.0062,m,10,.25)
    # linear drain along the side wall, frame with a tile insert
    box('drn',-2.158,.0004,-5.58,-2.106,.0022,-4.86,'graph',bev=0,lms=.3)
    box('drs',-2.1545,.0018,-5.576,-2.1095,.0028,-4.864,'rubber',bev=0,lms=.05)
    solid(-2.21,-5.67,xr,-4.70);bottle(-1.965,.985,-5.715,.175,.029);cushion('nsp',-1.830,.999,-5.712,.088,.026,.056,'board',r=.010,puff=.003,n=10,wr=.001,seed=5,lms=.4)
    # ---- vanity under a back-lit mirror
    with group(-.795,0,Z,0):
        yt,bz=vanity(.620,.450,False,'chrome',.215,.140);mixer(yt,.050,'chrome',False);litmirror(.60,1.16,2.02);soap(.225,yt,.075,.165,.030);towels(-.215,yt,.110,.150,.105,2,-4)
    solid(-1.11,Z,-.46,Z+.46)
    for x,z in((-1.72,-5.18),(-.82,-4.75),(-1.45,-3.72),(-2.30,-4.26)):spot(x,z,2.5)
    switch(-.44,1.10,-5.05,'x-',2,'so')
