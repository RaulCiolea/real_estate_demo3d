from furn import *
P2=math.pi
def tuft(name,c,w,d,t,m,btn,xf=None):
    """button-tufted leather pad: rounded square, crowned, with creases between the buttons"""
    nx=44;ny=44;cx,cy,cz=c
    def hgt(u,v):
        e=max(0,1-abs(u)**5)*max(0,1-abs(v)**5);h=e**.42*(.72+.28*(1-u*u)*(1-v*v))
        x=u*w/2;y=v*d/2;q=0
        for bx,by in btn:q+=.42*math.exp(-((x-bx)**2+(y-by)**2)/.00022)+.10*math.exp(-((x-bx)**2+(y-by)**2)/.0022)
        for a in range(len(btn)):
            for b in range(a+1,len(btn)):
                (ax_,ay),(bx,by)=btn[a],btn[b];L2=(bx-ax_)**2+(by-ay)**2;k=max(0,min(1,((x-ax_)*(bx-ax_)+(y-ay)*(by-ay))/L2));dd=(x-ax_-k*(bx-ax_))**2+(y-ay-k*(by-ay))**2
                if min(abs(bx-ax_),abs(by-ay))<.02:q+=.10*math.exp(-dd/.00007)
        return h-q*e
    def P(sg):
        def f(a,b):
            u,v=2*a-1,2*b-1;r=1-.055*(abs(u)**6*abs(v)**6)*2.2;x=u*w/2*r;y=v*d/2*r;h=hgt(u,v) if sg>0 else (max(0,1-abs(u)**7)*max(0,1-abs(v)**7))**.45*.55
            p=Vector((x,sg*h*t/2,y)) if xf is None else None
            if xf is None:return (cx+x,cy+sg*h*t/2,cz+y)
            q=xf@B(x,sg*h*t/2,y);return (cx+q.x,cy+q.z,cz-q.y)
        return f
    grid(name,nx,ny,P(1),m,1.,uvscale=(w,d),flip=True);grid(name+'k',18,18,P(-1),m,.5,uvscale=(w,d),flip=False)
    pts=[P(1)(.5+.5*a,.5+.5*b) for a,b in [(-1+2*i/20,-1) for i in range(20)]+[(1,-1+2*i/20) for i in range(20)]+[(1-2*i/20,1) for i in range(20)]+[(-1,1-2*i/20) for i in range(20)]]
    piping(name+'p',pts,m,.0036,.15)
    for bx,by in btn:
        q=B(bx,(hgt(bx*2/w,by*2/d))*t/2+.0015,by);q=xf@q if xf is not None else q;lathe(name+'b',cx+q.x,cy+q.z,cz-q.y,[(0,.0035),(.0050,.0028),(.0072,.0005),(.0074,-.002)],m,14,.1,60,rot=xf)
def bedroom1():
    ROOM[0]='bedroom1';solid(2.95,2.55,3.0,2.8);solid(4.02,2.55,5.15,2.8);window(2.95,5.15,2.44,2.90,'bedroom1',split=.5,slide=1)
    curtain('b1d1',5.05,5.80,2.275,'drape',seed=11,amp=.050,y1=2.6995);curtain('b1s1',4.60,5.12,2.335,'sheer',pitch=.080,amp=.026,seed=12,y1=2.6995);curtain('b1d2',2.83,3.36,2.275,'drape',seed=13,amp=.048,y1=2.6995);curtain('b1s2',3.28,3.72,2.335,'sheer',pitch=.080,amp=.026,seed=14,y1=2.6995)
    # ---- fitted wardrobe by the door: walnut doors, taupe top boxes, black finger recesses
    x=2.700;za,zb=-1.36,.56;n=4;w=(zb-za-.022)/n
    box('w1',2.10,0,za+.019,x-.021,2.697,zb-.001,'rubber',bev=0,lms=.1);box('w1s',2.51,0,za,x+.002,2.697,za+.019,'walnut',bev=.001,lms=.9)
    for i in range(n):
        a=za+.021+i*w
        for y0,y1,m in((.050,2.105,'walnut'),(2.105,2.696,'taupe')):panel('w1d','x',x,1,a,y0,a+w,y1,m,gap=.0016)
        if i%2==0:
            for s in(-1,1):box('w1h',x-.004,.86,a+w+s*.0105-.0065,x+.0012,1.34,a+w+s*.0105+.0065,'rubber',bev=.0004,lms=.1)
    box('w1p',2.51,0,za+.019,x-.045,.049,zb,'walnut',bev=0,lms=.3);solid(2.09,za,x+.02,zb)
    # ---- rug
    X0,X1,ZA,ZB=2.98,5.30,-.92,1.98
    grid('b1rug',34,42,lambda u,v:(X0+(X1-X0)*u,.0145+.0014*noise.noise(Vector((u*9,v*13,6))),ZA+(ZB-ZA)*v),'rug2',1.2,uvscale=(X1-X0,ZB-ZA));box('b1rugb',X0,0,ZA,X1,.0115,ZB,'charfab',bev=.003,lms=.3)
    # ---- winged bed
    zc=.42;hw=.90;xf=3.60;xh=5.66
    soft('b1f',(xf+xh)/2,.195,zc,xh-xf,.255,hw*2+.02,'bedfab',40,r=.040,n=18);piping('b1fp',rrect((xf+xh)/2,zc,(xh-xf)/2+.001,hw+.011,.04,.300,6),'bedfab',.0035,.15)
    for q in((xf+.10,zc-hw+.1),(xf+.10,zc+hw-.1),(xh-.1,zc-hw+.1),(xh-.1,zc+hw-.1)):cyl('b1l',q[0],0,q[1],.022,.072,'black',16,.002,lms=.1)
    for y0,y1,k in((.08,.905,0),(.905,1.13,1)):soft('b1hb',5.735,(y0+y1)/2,zc,.150,y1-y0+.004,hw*2+.06,'bedfab',41+k,r=.034,n=20,puff=.006)
    for s in(-1,1):
        soft('b1w',5.640,.605,zc+s*(hw+.062),.340,1.05,.082,'bedfab',44+s,r=.030,n=16)
        piping('b1wp',smoothpath([(5.475,.10,zc+s*(hw+.022)),(5.472,.60,zc+s*(hw+.022)),(5.474,1.05,zc+s*(hw+.022)),(5.505,1.122,zc+s*(hw+.022)),(5.60,1.128,zc+s*(hw+.022))],5),'bedfab',.0035,.1,closed=False)
    mt=cushion('b1m',(xf+xh)/2-.01,.425,zc,xh-xf-.08,.235,hw*2-.08,'linen',r=.07,puff=.010,n=22,wr=.0015,seed=46);piping('b1mp',rrect((xf+xh)/2-.01,zc,(xh-xf)/2-.038,hw-.038,.07,.515,6),'linen',.0035,.1)
    solid(xf,zc-hw-.05,5.82,zc+hw+.05)
    pillow('b1p1',4,.74,.50,6,'linen',5.40,.735,zc-.45,ry=-90,rx=56,rz=2);pillow('b1p2',5,.74,.50,6,'linen',5.40,.735,zc+.45,ry=-90,rx=56,rz=-3);pillow('b1p3',5,.68,.46,6,'linen',5.115,.675,zc-.40,ry=-84,rx=40,rz=-4);pillow('b1p4',4,.68,.46,6,'linen',5.125,.675,zc+.43,ry=-95,rx=40,rz=4)
    fr=bpy.data.objects['b1f']
    du=grid('b1duv',84,96,lambda u,v:(3.585+1.375*u,.615+.055*noise.noise(Vector((u*3.0,v*4.2,1)))+.028*noise.noise(Vector((u*8,v*10,4)))+(.05*math.exp(-((u-.93)/.07)**2)),zc+(v-.5)*2.42),'linen',1.15,uvscale=(1.375,2.42))
    simcloth('b1duv3',du,[mt,fr],62,.030,bend=.5,mass=.3,ten=12,comp=12,self=False,q=8,pinf=lambda x,y,z:x>4.90 and abs(z-zc)<.7)
    fo=grid('b1fold',28,96,lambda u,v:(4.58+.44*u,.675+.03*math.sin(math.pi*u)+.025*noise.noise(Vector((u*4,v*9,5))),zc+(v-.5)*2.36),'linen',1.,uvscale=(.44,2.36));simcloth('b1fold3',fo,[du,mt,fr],50,.022,bend=.5,mass=.3,ten=12,comp=12,pinf=lambda x,y,z:x>4.99 and abs(z-zc)<.6)
    zn=zc-hw   # near long side of the bed
    def th(u,v):
        l=1.52*u;q=(v-.5)*(.50+.26*u);c,s=.33,.944;a=.050-.014*u;return (4.27-l*c+q*s,.80+a*math.sin(v*2*math.pi*4.5+1.1*math.sin(u*3.1))+.012*math.sin(v*61+u*5),zn+.92-l*s-q*c)
    t=grid('b1throw',88,68,th,'throwd',1.2,uvscale=(1.52,1.15));simcloth('b1throw3',t,[du,fr,mt,fo],84,.009,bend=.1,mass=.22,self=True,pinf=lambda x,y,z:abs(x-4.15)<.09 and abs(z-(zn+.62))<.05)
    for s_ in('u0','u1'):tassels(t,88,68,s_,'fringe',.085,.0014,5)
    # ---- round nightstands, reading lamps
    for s in(-1,1):
        zz=zc+s*1.245;lathe('ns',5.50,0,zz,[(0,0),(.170,0),(.178,.006),(.176,.018),(.120,.040),(.062,.085),(.052,.17),(.058,.27),(.095,.345),(.150,.382),(0,.382)],'graph',48,.7,55);lathe('nst',5.50,.382,zz,[(0,0),(.226,0),(.236,.008),(.238,.050),(.236,.098),(.228,.106),(0,.106)],'graph',56,1.,40);lathe('nsg',5.50,.438,zz,[(.2388,-.0015),(.2370,0),(.2388,.0015)],'rubber',56,.05)
        lx,lz=5.60,zz+s*.03;cyl('lb',lx,.488,lz,.055,.012,'black',30,.003,lms=.3);tube('ls',[(lx,.495,lz),(lx,.735,lz)],.0055,'black',10,.2)
        M=rot('z',52);lathe('lsh',lx-.004,.728,lz,[(.0265,0),(.0300,.0008),(.0300,.105),(.0265,.110),(.0045,.110),(0,.110)],'black',28,.3,40,rot=M);lathe('lsi',lx-.004,.728,lz,[(0,.030),(.012,.028),(.0255,.002),(.0265,0)],'inox',22,.05,50,rot=M);lathe('lgl',lx-.004,.728,lz,[(0,.024),(.010,.022),(.013,.014),(.010,.005),(0,.002)][::-1],'bulb',14,0,rot=M)
        tube('lcb',smoothpath([(lx+.05,.490,lz),(lx+.12,.489,lz+s*.02),(lx+.150,.40,lz+s*.03),(5.805,.30,lz+s*.02)],5),.0022,'rubber',6,.05)
        switch(5.82,.64,zc+s*1.50,'x-',2 if s<0 else 1,'so' if s<0 else 'sw');solid(5.26,zz-.24,5.82,zz+.24)
    book(5.40,.488,zc-1.245-.07,.20,.14,.020,14,m2='book3');lathe('b1c',5.42,.488,zc+1.245+.06,[(0,0),(.030,0),(.033,.003),(.034,.078),(.031,.078),(.030,.050),(0,.050)],'candle',26,.3)
    frame('B1',5.82,1.70,zc-.44,.82,1.10,'x-',atl(2),mt=.0,t=.016);frame('B2',5.82,1.70,zc+.44,.82,1.10,'x-',atl(3),mt=.0,t=.016)
    for x,z in((3.45,-1.75),(4.95,-1.75),(3.45,1.35),(4.95,1.35)):spot(x,z,2.70)
    switch(2.51,1.06,-1.425,'x+',1);switch(2.80,.24,1.95,'x+',2,'so')
def bedroom2():
    ROOM[0]='bedroom2';window(0,1.62,3.90,4.17,'bedroom2',split=.63,transom=1.98);solid(0,3.95,1.62,4.12)
    curtain('b2d',1.34,1.81,3.745,'drape',seed=21,amp=.050,y1=2.6995);curtain('b2s',1.00,1.40,3.80,'sheer',pitch=.080,amp=.026,seed=22,y1=2.6995)
    # ---- wardrobe: walnut gable towards the bed, taupe doors with vertical walnut pulls
    x=1.470;za,zb=1.66,3.12
    box('w2',x+.021,.045,za+.021,2.07,2.62,zb-.020,'rubber',bev=0,lms=.1)
    for y0,y1 in((0,1.985),(1.988,2.64)):box('w2g',x,y0,za,2.068,y1,za+.020,'walnut',bev=.001,lms=1.);box('w2g',x,y0,zb-.019,2.068,y1,zb,'walnut',bev=.001,lms=.5)
    box('w2t',x,2.622,za+.020,2.068,2.64,zb-.019,'walnut',bev=.001,lms=.4);box('w2f',x+.018,2.6405,za+.018,2.07,2.6995,zb-.001,'rubber',bev=0,lms=.1);box('w2p',x+.045,0,za+.02,2.06,.045,zb-.02,'walnut',bev=0,lms=.3)
    zm=(za+zb)/2
    for a,b in((za+.020,zm),(zm,zb-.019)):
        for y0,y1 in((.046,1.985),(1.988,2.620)):panel('w2d','x',x,-1,a,y0,b,y1,'taupe',gap=.0016)
    for s in(-1,1):box('w2h',x-.020,.92,zm+s*.030-.0075,x-.002,1.36,zm+s*.030+.0075,'walnut',bev=.003,seg=2,lms=.3)
    solid(x-.02,za,2.07,3.15)
    # ---- single bed with its head against the wardrobe gable
    x0,x1,z0,z1=1.035,2.005,-.50,1.555;xc=(x0+x1)/2
    soft('b2f',xc,.190,(z0+z1)/2,x1-x0,.250,z1-z0,'charfab',50,r=.030);piping('b2fp',rrect(xc,(z0+z1)/2,(x1-x0)/2+.001,(z1-z0)/2+.001,.03,.292,5),'charfab',.0032,.1);soft('b2h',xc,.500,z1+.050,x1-x0+.02,.900,.095,'charfab',51,r=.036,n=18,puff=.006);piping('b2hp',[(p[0],.500+p[2],z1+.0035) for p in rrect(xc,0,(x1-x0)/2-.012,.434,.030,0,6)],'charfab',.0032,.1)
    for q in((x0+.07,z0+.07),(x1-.07,z0+.07)):cyl('b2l',q[0],0,q[1],.018,.070,'black',14,.002,lms=.1)
    mt=cushion('b2m',xc,.420,(z0+z1)/2-.01,x1-x0-.06,.235,z1-z0-.06,'linen',r=.07,puff=.012,n=22,wr=.0015,seed=52);fr=bpy.data.objects['b2f']
    pillow('b2p1',4,.70,.46,6,'linen',xc+.02,.700,1.33,ry=180,rx=56,rz=2);pillow('b2p2',5,.66,.44,6,'linen',xc-.03,.640,1.08,ry=177,rx=34,rz=-4)
    du=grid('b2duv',56,76,lambda u,v:(xc+(u-.5)*1.36,.600+.042*noise.noise(Vector((u*3,v*4.5,3)))+.022*noise.noise(Vector((u*9,v*10,6)))+.04*math.exp(-((v-.95)/.05)**2),-.51+1.40*v),'linen',1.1,uvscale=(1.36,1.40));simcloth('b2duv2',du,[mt,fr],62,.025,bend=.5,mass=.3,ten=12,comp=12,pinf=lambda x,y,z:z>.84 and abs(x-xc)<.35)
    t=grid('b2thr',70,50,lambda u,v:(xc-.03+(u-.5)*1.72,.700+.012*math.sin(u*9+v*13)+.01*noise.noise(Vector((u*7,v*7,8))),-.16+.76*v+.10*u),'throwg',1.1,uvscale=(1.72,.76));simcloth('b2thr2',t,[du,mt,fr],78,.009,bend=.3,mass=.25,self=True);tassels(t,70,50,'u0','fringeg',.075,.0013,9)
    solid(x0,z0,x1,z1+.1)
    # ---- desk: black top with two drawers, steel frame, low pedestal
    dx0,dx1,dz0,dz1=-.455,.145,.98,2.38
    box('dt',dx0,.722,dz0,dx1,.744,dz1,'black',bev=.002,lms=1.1);box('dd',dx0+.02,.612,dz0+.030,dx1-.020,.722,dz1-.030,'black',bev=.002,lms=.5);zm=(dz0+dz1)/2
    for a,b in((dz0+.034,zm),(zm,dz1-.034)):panel('dl','x',dx1-.0035,1,a,.616,b,.716,'black',t=.016,gap=.0018,lms=.4);box('dlk',dx1-.0036,.699,(a+b)/2-.036,dx1+.0004,.7165,(a+b)/2+.036,'rubber',bev=.0,lms=.05)
    for z in(dz0+.014,dz1-.014):
        for x_ in(dx0+.014,dx1-.014):box('dg',x_-.0125,0,z-.0125,x_+.0125,.722,z+.0125,'black',bev=.0015,lms=.3)
        box('dg2',dx0+.026,.105,z-.010,dx1-.026,.125,z+.010,'black',bev=.001,lms=.2)
    box('dp',dx0+.05,.02,dz1-.46,dx1-.075,.560,dz1-.07,'black',bev=.002,lms=.5)
    for i in range(3):y0=.035+i*.174;panel('dpd','x',dx1-.055,1,dz1-.458,y0,dz1-.072,y0+.172,'black',t=.018,gap=.0016,lms=.4)
    solid(dx0,dz0,dx1,dz1)
    with group(-.17,.744,1.72,90):    # laptop turned to the chair
        box('lp',-.156,.002,-.110,.156,.0125,.110,'steel',bev=.003,seg=2,lms=.5);box('lpk',-.136,.0126,-.078,.136,.0130,.022,'rubber',bev=0,lms=.2)
        with joined():
            for r_,c_ in ((r_,c_) for r_ in range(5) for c_ in range(13)):box('lpq',-.133+c_*.0206,.0130,-.075+r_*.0195,-.133+c_*.0206+.0172,.0143,-.075+r_*.0195+.0162,'black',bev=0,lms=.04)
        box('lpt',-.050,.0126,.034,.050,.0128,.096,'inox',bev=0,lms=.05)
        T=Matrix.Translation(B(0,.013,-.110))@rot('x',-19);box('lps',-.156,0,-.0045,.156,.212,.0025,'steel',bev=.002,lms=.3,xf=T);box('lpq',-.1525,.004,.0027,.1525,.208,.0031,'screen',bev=0,lms=.2,xf=T)
    lx,lz=-.31,2.14;cyl('dlb',lx,.744,lz,.078,.014,'taupe',34,.004,lms=.3);tube('dla',[(lx,.755,lz),(lx-.045,1.035,lz-.02)],.0062,'taupe',10,.2);tube('dla',[(lx-.045,1.035,lz-.02),(lx+.120,1.180,lz-.12)],.0062,'taupe',10,.2)
    for q in((lx-.045,1.035,lz-.02),(lx+.120,1.180,lz-.12)):cyl('dlj',q[0],q[1]-.011,q[2],.0115,.022,'inox',14,.002,lms=.05,rot=rot('x',90))
    M=rot('x',24)@rot('z',-28);lathe('dls',lx+.125,1.170,lz-.125,[(0,.050),(.018,.049),(.023,.036),(.026,.020),(.060,-.062),(.0625,-.067),(.0600,-.066),(.024,.014),(0,.020)],'taupe',34,.4,40,rot=M);lathe('dlg',lx+.125,1.170,lz-.125,[(0,-.044),(.014,-.040),(.021,-.024),(.014,-.004),(0,0)],'bulb',16,0,60,rot=M)
    lathe('cup',-.34,.744,1.14,[(0,0),(.037,0),(.040,.003),(.040,.098),(.038,.100),(.036,.098),(.036,.006),(0,.006)],'stoneware',30,.3)
    for i in range(5):a=i*1.35;tube('pen',[(-.34+.012*math.cos(a),.752,1.14+.012*math.sin(a)),(-.34+.034*math.cos(a),.905+.012*(i%3),1.14+.034*math.sin(a))],[.0034,.0034,.0010] if 0 else .0033,['black','board','inox','rubber','amber'][i],8,.05)
    box('dwb',-.37,.744,1.245,-.30,.792,1.300,'board',bev=.002,lms=.2)
    book(-.10,.744,1.29,.150,.215,.014,10,m2='book3');tube('pen',[(-.16,.763,1.26),(-.05,.763,1.33)],.0036,'black',8,.05)
    # ---- leather swivel chair
    with group(.60,0,1.62,-104):
        for i in range(5):
            a=i*2*P2/5+.3;c,s_=math.cos(a),math.sin(a);tube('oc',smoothpath([(.02*c,.112,.02*s_),(.12*c,.108,.12*s_),(.22*c,.090,.22*s_),(.295*c,.070,.295*s_)],4),[.021]*5+[.017]*5+[.0135]*3,'black',10,.3)
            for q in(-1,1):lathe('ocw',.30*c-q*.013*s_,.030,.30*s_+q*.013*c,[(0,-.009),(.024,-.009),(.029,-.005),(.029,.005),(.024,.009),(0,.009)],'black',18,.1,rot=rot('y',-math.degrees(a))@rot('x',90))
            cyl('och',.30*c,.040,.30*s_,.011,.034,'black',12,.001,lms=.05)
        cyl('ocp0',0,.100,0,.030,.14,'black',20,.002,lms=.2);cyl('ocp',0,.24,0,.0165,.17,'chrome',20,.001,lms=.2);box('ocm',-.10,.400,-.11,.10,.428,.11,'black',bev=.008,seg=2,lms=.2);tube('oclv',[(.10,.41,.02),(.235,.405,.03)],[.0045,.0075],'black',8,.05)
        tuft('ocs',(0,.466,.015),.475,.465,.108,'leather',[(-.105,-.095),(.105,-.095),(-.105,.085),(.105,.085)])
        tuft('ocb',(0,.752,-.262),.445,.335,.080,'leather',[(-.100,.060),(.100,.060),(-.100,-.065),(.100,-.065)],xf=rot('x',82))
        for s in(-1,1):tube('ocr',smoothpath([(s*.085,.418,-.10),(s*.085,.425,-.24),(s*.085,.50,-.302),(s*.085,.657,-.336)],5),.0095,'black',10,.2)
        L=[(.175,.432,.075),(.250,.440,.090),(.284,.500,.108),(.290,.585,.118),(.290,.645,.075),(.290,.655,-.04),(.288,.657,-.17),(.262,.659,-.268),(.180,.661,-.330),(.085,.662,-.340)]
        tube('oca',smoothpath(L+[(0,.662,-.341)]+[(-x,y,z) for x,y,z in L[::-1]],5),.0115,'black',12,.3)
        for s in(-1,1):tube('ocap',smoothpath([(s*.2905,.632,.112),(s*.2905,.655,.085),(s*.291,.664,.02),(s*.291,.667,-.08),(s*.289,.667,-.175)],5),.0185,'leather',14,.4)
    # ---- gallery wall
    G=[(-.42,1.86,.32,.24,0),(-.10,2.06,.17,.24,0),(.20,1.86,.22,.30,1),(-.06,1.70,.24,.34,0),(.50,1.80,.24,.36,0),(-.46,1.40,.34,.54,0),(.22,1.56,.22,.22,0),(.05,1.32,.40,.32,0),(.60,1.42,.30,.30,0),(.42,1.21,.13,.12,0),(-.46,1.02,.20,.22,0),(-.08,.97,.32,.42,0),(.27,1.04,.20,.26,1)]
    K=[0,3,5,6,1,2,8,14,11,4,7,12,13]
    for i,(z,y,w,h,rd) in enumerate(G):frame(f'gw{i}',2.07,y,z+.10,w,h,'x-',atl(4+K[i]),t=.014,mt=(.040 if w>.26 else .026) if not rd and w>.15 else .012,round_=bool(rd),mm='black' if i==8 else 'artmat')
    for x_,z in((.35,-.35),(1.35,-.35),(.35,2.55),(1.10,2.55)):spot(x_,z,2.70)
    switch(-.47,.24,2.62,'x+',2,'so');switch(.56,1.06,-1.20,'z+',1)
