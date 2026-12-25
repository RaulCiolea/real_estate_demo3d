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
        loft('wcs',[D(.1800,.520,.4010),D(.1825,.524,.4022),D(.1825,.524,.4085),D(.1805,.522,.4095)],'ceramic',.4,40)
        loft('wcl',[D(.1810,.523,.4112),D(.1840,.528,.4130),D(.1842,.528,.4225),D(.1815,.524,.4252),D(.1700,.508,.4262)],'ceramic',.8,40)
        for s in(-1,1):cyl('wch',s*.075,.404,.030,.012,.016,'chrome',14,.002,lms=.05)
        box('wcp',-.123,.905,0,.123,1.070,.0085,'plug',bev=.003,seg=2,lms=.4)
        for q,r in((-.045,.045),(.058,.030)):tube('wcb',[(q+r*math.cos(i*P2/20),.9875+r*math.sin(i*P2/20),.0090) for i in range(40)],.0011,'chrome',6,.05,closed=True);cyl('wcq',q,.9875,.0082,r-.0016,.0022,'plug',40,.0006,lms=.1,rot=rot('x',90))
def vanity(w,d,wide,tapm,hb,rb,bx=0.):
    """two-drawer wall-hung unit with an integrated ceramic basin; built on a wall at local z=0, centred on x=0; bx moves the bowl sideways"""
    y0,ym,y1,yt=(.315,.562,.825,.845) if wide else (.410,.622,.834,.930);x0,x1=-w/2,w/2;yb=yt-.165
    # carcass: closed below the bowl, thin walls around it so that the full depth of the basin stays open
    box('vc',x0+.006,y0+.004,0,x1-.006,yb,d-.030,'lacquer',bev=0,lms=.5)
    for q in((x0+.006,0,x0+.024,d-.030),(x1-.024,0,x1-.006,d-.030),(x0+.024,0,x1-.024,.012),(x0+.024,d-.046,x1-.024,d-.030)):box('vcw',q[0],yb,q[1],q[2],y1-.004,q[3],'lacquer',bev=0,lms=.3)
    box('vgr',x0+.010,ym-.013,d-.046,x1-.010,ym+.013,d-.0295,'lacquer',bev=0,lms=.4);box('vgr',x0+.010,y1-.016,d-.046,x1-.010,y1,d-.0295,'lacquer',bev=0,lms=.4)
    for a,b in((y0,ym-.009),(ym+.009,y1-.014)):box('vd',x0+.001,a,d-.030,x1-.001,b,d-.010,'lacquer',bev=.0022,seg=2,lms=1.)
    bz=d*.5+.055;loop=[(p[0],p[2]) for p in rrect(bx,bz,hb,rb,.050)]
    slab('vt',[(p[0],p[2]) for p in rrect(0,d/2+.0015,w/2+.004,d/2,.010,0,3)],[loop],y1,yt,'ceramic',e=.0045,lms=1.1,sm=60)
    basin('vb',bx,bz,hb+.0005,rb+.0005,.050,yt-.0045,.130,'ceramic',drain=(bx,bz-.020),fil=.045,draft=.016,lms=1.,dr=.023,dm=tapm if tapm=='black' else 'chrome',fall=.007)
    # overflow slot on the back wall of the bowl, pop-up waste
    cyl('vo',bx,yt-.048,bz-rb+.0075,.0125,.0030,'chrome' if tapm!='black' else 'black',22,.0008,lms=.05,rot=rot('x',90));cyl('voi',bx,yt-.048,bz-rb+.0085,.0085,.0026,'rubber',18,.0002,lms=.02,rot=rot('x',90))
    cyl('vw',bx,yt-.1345-.0062,bz-.020,.0195,.0050,tapm if tapm=='black' else 'chrome',26,.0015,lms=.1)
    # siphon under the unit
    tube('sf',[(bx,y0+.02,.16),(bx,y0-.055,.16)]+arc((bx,y0-.055,.16),(bx,y0-.090,.16),(bx,y0-.090,.12),5)[1:]+[(bx,y0-.090,.0)],.016,'chrome' if tapm!='black' else 'black',14,.1);cyl('sfr',bx,y0-.090,.0,.030,.006,'chrome' if tapm!='black' else 'black',20,.001,lms=.05,rot=rot('x',90))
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
    """folded hand towels: thin layers with a rounded fold towards the room"""
    with group(x,y,z,ry):
        yy=0;R=random.Random(int(w*1e4)+n)
        for i in range(n):
            dx=R.uniform(-.004,.004);dz=R.uniform(-.003,.003);t=.0125
            for k in(0,1):boxc('tw',dx,yy+t/2+k*(t+.0004),dz-(.004 if k else 0),w-(.004 if k else 0),t,d-(.006 if k else 0),m,r=.0058,crown=.0022,side=.001,n=14,wr=.0016,seed=i*3+k+w*9,lms=.6,pipe=0)
            tube('twf',[(dx-w/2+.006,yy+t+.0002,dz+d/2-.0035),(dx,yy+t+.0002,dz+d/2-.0028),(dx+w/2-.006,yy+t+.0002,dz+d/2-.0035)],[.0118]*3,m,14,.2)   # the fold
            yy+=2*t+.0016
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
    cx,cz,a,b=.495,-4.58,.375,.80;R=[]
    for y,s,t in((.0,.70,.690),(.004,.735,.722),(.020,.775,.757),(.06,.812,.792),(.14,.852,.835),(.28,.905,.896),(.42,.950,.946),(.53,.985,.985),(.565,.995,.997),(.578,.996,.999),(.585,.985,.993),(.586,.965,.983),(.580,.945,.973),(.560,.930,.965),(.46,.905,.918),(.34,.870,.866),(.23,.815,.800),(.175,.740,.725),(.152,.600,.610),(.146,.350,.380),(.144,.080,.050)):
        R.append([(x,y+(.034*abs((z-cz)/b)**2.4 if y>.4 else .010*abs((z-cz)/b)**2*(y>.14)),z) for x,_,z in ell(cx,cz,a*s,b*t,y,72,2.55)])
    loft('tub',R,'ceramic',1.2,70);lathe('tubd',cx,.1455,cz,[(0,.007),(.024,.006),(.031,.003),(.033,0)],'chrome',28,.1,40);solid(.08,-5.45,.90,-3.78)
    with group(cx-.345,.455,cz,90):box('tubo',-.040,-.020,-.003,.040,.020,.0062,'chrome',bev=.0028,seg=2,lms=.05);box('tubs',-.026,-.0055,.0057,.026,.0055,.0068,'rubber',bev=0,lms=.02)
    # ---- floor-standing filler with hand shower
    m='black';fx,fz=.165,-3.880
    with group(fx,0,fz,38):          # square column, short curved spout towards the tub, hand shower on the same side, levers on the other
        cyl('ft',0,0,0,.072,.014,m,44,.0025,lms=.3);cyl('ftc',0,.014,0,.034,.012,m,32,.002,lms=.1);box('ft1',-.0215,.026,-.0215,.0215,.895,.0215,m,bev=.0035,seg=2,lms=.6)
        box('ft1t',-.0235,.895,-.0225,.0235,.901,.0225,'rubber',bev=0,lms=.02);box('ftop',-.0225,.901,-.0205,.0720,.9110,.0205,m,bev=.0025,seg=2,lms=.3)   # diverter plate on top
        tube('ft2',smoothpath([(.018,.860,0),(.075,.867,0),(.130,.868,0),(.160,.860,0),(.173,.840,0),(.175,.826,0)],5),[.0125]*4+[.0118]*22,m,18,.4);cyl('ft3',.175,.8235,0,.0088,.003,'inox',16,.0006,lms=.03)
        cyl('ftk',-.021,.702,0,.0200,.040,m,28,.002,lms=.2,rot=rot('z',90));box('ftl',-.074,.600,-.0105,-.060,.710,.0105,m,bev=.003,seg=2,lms=.2)
        cyl('ftk2',-.021,.772,0,.0125,.022,m,22,.0012,lms=.1,rot=rot('z',90));tube('ftl2',[(-.036,.772,0),(-.037,.806,0)],[.0042,.0036],m,10,.05)
        tube('fth0',[(.020,.756,0),(.074,.756,0)],.0085,m,14,.1);box('fthh',.056,.739,-.0150,.090,.773,.0150,m,bev=.004,seg=2,lms=.1)
        box('fth',.0615,.720,-.0105,.0835,1.000,.0105,m,bev=.0045,seg=2,lms=.4);box('fths',.0838,.885,-.0070,.0846,.988,.0070,'rubber',bev=0,lms=.02);cyl('fthn',.0725,.700,0,.0085,.022,m,16,.001,lms=.05)
        tube('ftho',smoothpath([(.0725,.702,0),(.070,.62,.004),(.048,.48,.014),(.036,.32,.026),(.052,.165,.032),(.078,.120,.030),(.100,.17,.024),(.098,.32,.016),(.070,.50,.006),(.040,.64,.020),(.022,.684,.018)],7),.0060,m,12,.25)
    solid(fx-.10,fz-.10,fx+.12,fz+.10)
    # bath towel folded lengthwise over the rim: a long layer and a shorter one on top, pleats opening towards the hem
    PR=[(.0,.70,.690),(.02,.775,.757),(.06,.812,.792),(.14,.852,.835),(.28,.905,.896),(.42,.950,.946),(.53,.985,.985),(.565,.995,.997),(.60,1.,1.)]
    def tubx(y,z):
        ss=np.interp(y,[q[0] for q in PR],[q[1] for q in PR]);tt=np.interp(y,[q[0] for q in PR],[q[2] for q in PR]);return cx+a*ss*max(0,1-abs((z-cz)/(b*tt))**2.55)**(1/2.55)
    for lay,(y_in,y_out,wd) in enumerate(((.44,.175,1.),(.47,.365,.93))):
        zt=-4.300;yr=.590+.034*abs((zt-cz)/b)**2.4
        def tp(u,v):
            z=zt+(v-.5)*wd*(.165+.095*u*u)+.012*math.sin(u*2.4);L0=yr-y_in;L1=yr-y_out;d=u*(L0+.05+L1);g_=.0075+lay*.0115
            if d<L0:y=y_in+d;xx=tubx(.58,z)-.030-(yr-y)*.16;nx,ny=-1,0
            elif d<L0+.05:
                t=(d-L0)/.05;an=math.pi*(1-t);xx=tubx(.58,z)-.0135+.0165*math.cos(an);y=yr+.0125*math.sin(an);nx,ny=math.cos(an),math.sin(an)
            else:y=yr-(d-L0-.05);xx=tubx(y,z)+.001;nx,ny=1,0
            k=max(0,(d-L0-.03)/(L1+.02));am=.0035+.0135*k**.8;fo=am*(1+math.sin(v*2*math.pi*2.4+.8+lay*.9+.6*math.sin(u*3)))+.0035*k*math.sin(v*17+u*6)
            return (xx+nx*(g_+fo),y+ny*g_+(.010*k*math.sin(v*5+lay*2) if k>.6 else 0),z)
        fin(grid('tubtw',64,40,tp,'towel',.9,uvscale=(.72,.30)),.0085)
    # ---- vanity on the right-hand wall, black tap, back-lit mirror
    zc=-4.155
    with group(2.24,0,zc,-90):
        yt,bz=vanity(1.07,.500,True,'black',.330,.155,-.140)
        with group(-.140,0,0,0):mixer(yt,.052,'black',True)
        with group(-.120,0,0,0):litmirror(.666,1.050,2.200)
        soap(-.405,yt,.075,.185,.033);cushion('sbar',-.482,yt+.0105,.095,.074,.021,.050,'soapw',r=.0095,puff=.002,n=10,wr=.0008,seed=4,lms=.3);towels(.395,yt,.235,.250,.180,2,5)
    solid(1.73,-4.70,2.24,-3.60)
    # ---- toilet on the boxed-out wall, paper and brush by the back wall
    toilet(1.96,-5.215,-90);solid(1.40,-5.42,1.96,-5.0);holder(1.460,.640,-5.67,'z+');brush(1.80,-5.575)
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
    box('drn',-2.164,.0004,-5.585,-2.092,.0016,-4.855,'rubber',bev=0,lms=.2)
    for q in((-2.164,-5.585,-2.1605,-4.855),(-2.0955,-5.585,-2.092,-4.855),(-2.1605,-5.585,-2.0955,-5.5815),(-2.1605,-4.8585,-2.0955,-4.855)):box('drf',q[0],.0016,q[1],q[2],.0030,q[3],'graph',bev=0,lms=.1)
    box('dri',-2.154,.0016,-5.575,-2.102,.0030,-4.865,'terrazzo',bev=0,lms=.4)
    solid(-2.21,-5.67,xr,-4.70);bottle(-1.965,.985,-5.715,.175,.029);cushion('nsp',-1.830,.999,-5.712,.088,.026,.056,'board',r=.010,puff=.003,n=10,wr=.001,seed=5,lms=.4)
    # ---- vanity under a back-lit mirror
    with group(-.795,0,Z,0):
        yt,bz=vanity(.620,.450,False,'chrome',.215,.140);mixer(yt,.050,'chrome',False);litmirror(.55,1.215,2.075);soap(.225,yt,.075,.165,.030);towels(-.205,yt,.100,.175,.110,2,-4)
    solid(-1.11,Z,-.46,Z+.46)
    for x,z in((-1.72,-5.18),(-.82,-4.75),(-1.45,-3.72),(-2.30,-4.26)):spot(x,z,2.5)
    switch(-.44,1.10,-5.05,'x-',2,'so')
