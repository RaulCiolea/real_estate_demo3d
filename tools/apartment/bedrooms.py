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
    curtain('b1d1',5.05,5.80,2.275,'drape',seed=11);curtain('b1s1',4.60,5.12,2.345,'sheer',amp=.034,seed=12);curtain('b1d2',2.83,3.36,2.275,'drape',seed=13);curtain('b1s2',3.28,3.72,2.345,'sheer',amp=.034,seed=14)
    # ---- fitted wardrobe by the door: walnut doors, taupe top boxes, black finger recesses
    x=2.552;za,zb=-1.36,.56;n=4;w=(zb-za-.022)/n
    box('w1',2.10,0,za+.019,x-.021,2.697,zb-.001,'rubber',bev=0,lms=.1);box('w1s',2.12,0,za,x+.002,2.697,za+.019,'walnut',bev=.001,lms=.9)
    for i in range(n):
        a=za+.021+i*w
        for y0,y1,m in((.050,2.105,'walnut'),(2.105,2.696,'taupe')):panel('w1d','x',x,1,a,y0,a+w,y1,m,gap=.0016)
        if i%2==0:
            for s in(-1,1):box('w1h',x-.004,.86,a+w+s*.0105-.0065,x+.0012,1.34,a+w+s*.0105+.0065,'rubber',bev=.0004,lms=.1)
    box('w1p',2.40,0,za+.019,x-.045,.049,zb,'walnut',bev=0,lms=.3);solid(2.09,za,x+.02,zb)
    # ---- rug
    X0,X1,ZA,ZB=2.98,5.30,-.92,1.98
    grid('b1rug',34,42,lambda u,v:(X0+(X1-X0)*u,.0145+.0014*noise.noise(Vector((u*9,v*13,6))),ZA+(ZB-ZA)*v),'rug2',1.2,uvscale=(X1-X0,ZB-ZA));box('b1rugb',X0,0,ZA,X1,.0115,ZB,'charfab',bev=.003,lms=.3)
    # ---- winged bed
    zc=.42;hw=.90;xf=3.60;xh=5.66
    soft('b1f',(xf+xh)/2,.172,zc,xh-xf,.300,hw*2+.02,'bedfab',40,r=.034,n=20);piping('b1fp',rrect((xf+xh)/2,zc,(xh-xf)/2+.001,hw+.011,.04,.300,6),'bedfab',.0035,.15)
    for q in((xf+.10,zc-hw+.1),(xf+.10,zc+hw-.1),(xh-.1,zc-hw+.1),(xh-.1,zc+hw-.1)):cyl('b1l',q[0],0,q[1],.030,.030,'black',16,.002,lms=.1)
    for y0,y1,k in((.08,.905,0),(.905,1.13,1)):soft('b1hb',5.735,(y0+y1)/2,zc,.150,y1-y0+.004,hw*2+.06,'bedfab',41+k,r=.034,n=20,puff=.006)
    # wings: one shaped panel each, narrow at the top, running down to the floor, welt along both front edges
    WP=[(5.806,.028),(5.462,.028),(5.458,.045)]+[(p[0],p[1]) for p in smoothpath([(5.458,.06,0),(5.462,.32,0),(5.478,.50,0),(5.508,.70,0),(5.526,.90,0),(5.532,1.045,0),(5.546,1.100,0),(5.585,1.128,0),(5.640,1.134,0)],5)]+[(5.806,1.134)]
    for s in(-1,1):
        zi=zc+s*(hw+.018);zo=zc+s*(hw+.100);RG=[]
        for d,q in((.016,0),(.0048,.0045),(.0,.014),(-.0025,.041),(.0,.068),(.0048,.0775),(.016,.082)):RG.append([(p[0],p[1],zi+s*q) for p in (offs(WP,-d) if sum(WP[i-1][0]*WP[i][1]-WP[i][0]*WP[i-1][1] for i in range(len(WP)))<0 else offs(WP,d))])
        loft('b1w',RG,'bedfab',1.,60)
        for q in(.006,.076):piping('b1wp',[(p[0]-.0005,p[1],zi+s*q) for p in WP[2:-1]],'bedfab',.0034,.1,closed=False)
    mt=cushion('b1m',(xf+xh)/2-.01,.425,zc,xh-xf-.08,.235,hw*2-.08,'cotton',r=.07,puff=.010,n=22,wr=.0015,seed=46);piping('b1mp',rrect((xf+xh)/2-.01,zc,(xh-xf)/2-.038,hw-.038,.07,.515,6),'cotton',.0035,.1)
    solid(xf,zc-hw-.05,5.82,zc+hw+.05)
    BP=dict(m='cotton',ry=-90,floor=.551,wall=('x',5.660,1))
    bedpillow('b1p1',1,.80,.48,.215,x=5.535,y=.768,z=zc-.435,rx=62,rz=1.5,**BP);bedpillow('b1p2',2,.80,.48,.215,x=5.535,y=.768,z=zc+.425,rx=62,rz=-2,**BP)
    for k,q,rr,rt in((3,-.395,5,-2.5),(4,.445,-4,2.5)):bedpillow(f'b1p{k}',k,.78,.46,.225,x=5.315,y=.716,z=zc+q,rx=44,rz=rt,**{**BP,'ry':-90+rr})
    fr=bpy.data.objects['b1f']
    def cut(u,v):      # the cover has round corners at the foot, so that they hang no lower than its sides
        r=(.40/1.555,.40/2.42);a,b=max(0,(r[0]-u)/r[0]),max(0,abs(v-.5)*2-1+2*r[1])/(2*r[1]);k=1 if v>.5 else -1
        return (r[0]-r[0]*a*math.sqrt(1-b*b/2),.5+k*(.5-r[1]+r[1]*b*math.sqrt(1-a*a/2))) if a>0 and b>0 else (u,v)
    du=grid('b1duv',94,96,lambda u_,v_:(lambda u,v:(3.405+1.555*u,.615+.055*noise.noise(Vector((u*3.0,v*4.2,1)))+.028*noise.noise(Vector((u*8,v*10,4)))+(.05*math.exp(-((u-.93)/.07)**2)),zc+(v-.5)*2.42))(*cut(u_,v_)),'cotton',1.15,uvscale=(1.555,2.42))
    simcloth('b1duv5',du,[mt,fr],62,.030,post=lambda o:crumple(o,.0100,4.6,(1.,1.5,1.),3,lambda x,y,z:min(1,max(.25,(x-3.6)*1.2+.35))),bend=.5,mass=.3,ten=12,comp=12,self=False,q=8,pinf=lambda x,y,z:x>4.90 and abs(z-zc)<.7)
    fo=grid('b1fold',28,96,lambda u,v:(4.58+.44*u,.675+.03*math.sin(math.pi*u)+.025*noise.noise(Vector((u*4,v*9,5))),zc+(v-.5)*2.36),'cotton',1.,uvscale=(.44,2.36));simcloth('b1fold5',fo,[du,mt,fr],50,.022,post=lambda o:crumple(o,.0065,5.5,(1.4,.8,1.),5),bend=.5,mass=.3,ten=12,comp=12,pinf=lambda x,y,z:x>4.99 and abs(z-zc)<.6)
    zn=zc-hw   # near long side of the bed
    # wool throw: drawn together in the middle of the bed, spreading towards the near corner at the foot and falling over it
    top=resting([du,fo,mt,fr],.30,.004);V=[(v.co.x,-v.co.y,v.co.z) for o_ in(du,fr) for v in o_.data.vertices];xb=min(p[0] for p in V if abs(p[1]-zc)<.8)-.006;zb=min(p[1] for p in V if 3.62<p[0]<4.5)-.006
    n1=lambda a,b,c:noise.noise(Vector((a,b,c)));sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))));RC,RB=.075,.055;hc=(3.60,-.50);st=(4.42,.70);dv_=Vector((hc[0]-st[0],hc[1]-st[1])).normalized();LT=1.84;Wd=1.32
    def drop(x,z):     # a point of the flat sheet laid over the edge of the bed: position, outward normal, how far down
        x+=.72*dv_[0]/dv_[1]*max(0,zb+RC-z)   # wool hangs straight down from the edge, however it lies on top
        cx_,cz_=max(x,xb+RC),max(z,zb+RC);ex,ez=x-cx_,z-cz_;d=math.hypot(ex,ez);Y=top(max(cx_,3.68),max(cz_,-.40))
        if d<1e-6:return (x,top(max(x,3.68),max(z,-.40)),z),(0,1,0),0
        ex/=d;ez/=d;s0=RC-RB
        if d<s0:return (x,Y,z),(0,1,0),0
        a_=min((d-s0)/RB,math.pi/2);dn=max(0,d-s0-RB*math.pi/2);q=s0+RB*math.sin(a_)+.018*sm(0,.25,dn);return (cx_+ex*q,Y-RB*(1-math.cos(a_))-dn,cz_+ez*q),(ex*math.sin(a_),math.cos(a_),ez*math.sin(a_)),dn
    def th(u,v):
        l=LT*u;q=v-.5;end=max(0,.27-u)/.27;w=.33+.79*sm(.24,.84,u)+(.16 if q>0 else .95)*end**1.2*min(1,abs(q)*6);bend=.085*math.sin(u*3.4+.4)-.09*end**1.3
        sq=q+.05*n1(v*3.1,u*1.7,3.)*(1-abs(2*q));a=w*sq+bend+.02*n1(u*4,v*2,8.);l+=.10*n1(v*2.6,0,5.)*(1-u)+.09*max(0,.16-u)/.16*math.sin(v*6+.6)-.035*u*n1(v*5,1,2.)-.20*u*u*4*q*q
        x=st[0]+dv_[0]*l-dv_[1]*a;z=st[1]+dv_[1]*l+dv_[0]*a;p,n_,dn=drop(x,z)
        R_=Wd/w;A=min(.040,w*math.sqrt(max(R_*R_*.55-1,0)+.02)/(math.pi*4.4));A=max(A,.0190*sm(.30,.50,u))*(1-.30*sm(.36,.70,u)*(1-sm(0,.24,dn)));ph=2*math.pi*(4.3*v+.26*n1(v*2.2,u*1.6,1.)+.10*math.sin(u*5.0))
        h=2*A*(.5+.5*math.cos(ph))**1.35*(.62+.55*(n1(v*4.3,u*1.1,6.)+.35))+.5*A*(.5+.5*math.cos(ph*2.13+1.7+u*3));h+=.0045*n1(x*13,z*13,4.)+.003*abs(n1(x*27,z*27,7.))
        h=max(.0025,h*(.42+.58*sm(0,.17,u)));return (p[0]+n_[0]*h,max(.022,p[1]+n_[1]*h),p[2]+n_[2]*h)
    t=grid('b1throw',160,132,th,'throwd',1.2,uvscale=(LT,Wd));relax(t,2,.5);fin(t,.007)
    tassels(t,160,132,'u1','fringe',.105,.0034,5,per=1,step=2)
    # ---- round nightstands, reading lamps
    for s in(-1,1):
        zz=zc+s*1.245;lathe('ns',5.50,0,zz,[(0,0),(.196,0),(.203,.004),(.203,.012),(.198,.017),(.110,.019),(.107,.024),(.107,.356),(0,.356)],'graphd',56,.7,40);lathe('nst',5.50,.356,zz,[(0,0),(.226,0),(.230,.003),(.230,.111),(.227,.1130),(.222,.1130),(.222,.1170),(.231,.1170),(.234,.1185),(.234,.1300),(.2325,.1320),(0,.1320)],'graphd',72,1.,28)   # drum with a drawer under a thin top
        lx,lz=5.60,zz+s*.03;cyl('lb',lx,.488,lz,.055,.012,'black',30,.003,lms=.3);tube('ls',[(lx,.495,lz),(lx,.735,lz)],.0055,'black',10,.2)
        M=rot('y',s*24)@rot('x',s*50);lathe('lsh',lx-.004,.728,lz,[(.0265,0),(.0300,.0008),(.0300,.105),(.0265,.110),(.0045,.110),(0,.110)],'black',28,.3,40,rot=M);lathe('lsi',lx-.004,.728,lz,[(0,.030),(.012,.028),(.0255,.002),(.0265,0)],'inox',22,.05,50,rot=M);lathe('lgl',lx-.004,.728,lz,[(0,.024),(.010,.022),(.013,.014),(.010,.005),(0,.002)][::-1],'bulb',14,0,rot=M)
        tube('lcb',smoothpath([(lx+.05,.490,lz),(lx+.12,.489,lz+s*.02),(lx+.150,.40,lz+s*.03),(5.805,.30,lz+s*.02)],5),.0022,'rubber',6,.05)
        switch(5.82,.64,zc+s*1.50,'x-',2,'mx' if s<0 else 'so');solid(5.26,zz-.24,5.82,zz+.24)
    book(5.40,.488,zc-1.245-.07,.20,.14,.020,14,m2='book3');lathe('b1c',5.42,.488,zc+1.245+.06,[(0,0),(.030,0),(.033,.003),(.034,.078),(.031,.078),(.030,.050),(0,.050)],'candle',26,.3)
    frame('B1',5.82,1.70,zc-.44,.82,1.10,'x-',atl(2),mt=.0,t=.016);frame('B2',5.82,1.70,zc+.44,.82,1.10,'x-',atl(3),mt=.0,t=.016)
    for x,z in((3.45,-1.75),(4.95,-1.75),(3.45,1.35),(4.95,1.35)):spot(x,z,2.70)
    switch(2.51,1.06,-2.47,'x+',1);switch(2.80,.24,1.95,'x+',2,'so')
def bedroom2():
    ROOM[0]='bedroom2';window(0,1.62,3.90,4.17,'bedroom2',split=.45,transom=1.98);solid(0,3.95,1.62,4.12)
    curtain('b2d',1.32,1.81,3.745,'drapel',seed=21);curtain('b2s',.975,1.40,3.81,'sheer',amp=.034,seed=22)
    # ---- wardrobe: walnut gable towards the bed, taupe doors with vertical walnut pulls
    x=1.470;za,zb=1.66,3.12
    box('w2',x+.021,.045,za+.021,2.07,2.66,zb-.020,'rubber',bev=0,lms=.1)
    for y0,y1 in((0,1.985),(1.988,2.6985)):box('w2g',x,y0,za,2.068,y1,za+.020,'walnut',bev=.001,lms=1.);box('w2g',x,y0,zb-.019,2.068,y1,zb,'walnut',bev=.001,lms=.5)
    box('w2t',x+.002,2.664,za+.020,2.068,2.6985,zb-.019,'walnut',bev=.001,lms=.4);box('w2p',x+.045,0,za+.02,2.06,.045,zb-.02,'walnut',bev=0,lms=.3)
    zm=(za+zb)/2
    for a,b in((za+.020,zm),(zm,zb-.019)):
        for y0,y1 in((.046,1.985),(1.988,2.662)):panel('w2d','x',x,-1,a,y0,b,y1,'taupe',gap=.0016)
    for s in(-1,1):box('w2h',x-.020,.92,zm+s*.030-.0075,x-.002,1.36,zm+s*.030+.0075,'walnut',bev=.003,seg=2,lms=.3)
    solid(x-.02,za,2.07,3.15)
    # ---- single bed with its head against the wardrobe gable
    x0,x1,z0,z1=1.035,2.005,-.660,1.555;xc=(x0+x1)/2
    soft('b2f',xc,.170,(z0+z1)/2,x1-x0,.210,z1-z0,'charfab',50,r=.030);piping('b2fp',rrect(xc,(z0+z1)/2,(x1-x0)/2+.001,(z1-z0)/2+.001,.03,.252,5),'charfab',.0032,.1);soft('b2h',xc,.500,z1+.050,x1-x0+.02,.900,.095,'charfab',51,r=.036,n=18,puff=.006);piping('b2hp',[(p[0],.500+p[2],z1+.0035) for p in rrect(xc,0,(x1-x0)/2-.012,.434,.030,0,6)],'charfab',.0032,.1)
    for q in((x0+.07,z0+.07),(x1-.07,z0+.07)):cyl('b2l',q[0],0,q[1],.018,.070,'black',14,.002,lms=.1)
    mt=cushion('b2m',xc,.365,(z0+z1)/2-.01,x1-x0-.07,.215,z1-z0-.07,'cotton',r=.07,puff=.006,n=16,wr=.0010,seed=52);fr=bpy.data.objects['b2f']
    bedpillow('b2p1',5,.72,.46,.195,'cotton',xc+.015,.700,z1-.115,ry=180,rx=64,rz=1.5,floor=.489,wall=('z',z1+.002,1));bedpillow('b2p2',6,.72,.45,.215,'cotton',xc-.012,.655,z1-.320,ry=178,rx=45,rz=-1.5,floor=.489,wall=('z',z1+.002,1))
    # ---- white cotton cover drawn tight over the mattress and tucked into the frame: rounded edges, creases that fan out from the tuck, a few faint ones on top
    ct,cb,cw,cl=.492,.232,x1-x0-.044,z1-z0-.044;zq=(z0+z1)/2-.004;SD=ct-cb;RR=.062
    n1=lambda a,b,c:noise.noise(Vector((a,b,c)));sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
    ridge=lambda n,w:max(0,1-abs(n)/w)**1.6
    def cv(u,v):
        sx,sz=(u-.5)*(cw+2*SD),(v-.5)*(cl+2*SD);ex,ez=abs(sx)-cw/2,abs(sz)-cl/2;e=max(ex,ez,0)                                    # flat sheet, folded down over the four edges
        x,z=min(max(sx,-cw/2),cw/2),min(max(sz,-cl/2),cl/2)
        P_=Vector((x,ct-e,z));C=Vector((min(max(x,-cw/2+RR),cw/2-RR),min(P_.y,ct-RR),min(max(z,-cl/2+RR),cl/2-RR)));d=P_-C
        nn=d.normalized() if d.length>1e-6 else Vector((0,1,0))
        if d.length>RR:P_=C+nn*RR
        y=P_.y;h_=max(0,y-cb);side=1-sm(ct-.075,ct-.002,y);hem=sm(.236,.300,y);t=(z if abs(x)/cw>=abs(z)/cl else x)
        big=ridge(n1(t*3.3+h_*4.6,h_*1.5+t*.4,2.+(x>0)),.085)+.8*ridge(n1(t*4.1-h_*5.4,h_*1.8,6.+(z>0)),.075);fine=ridge(n1(t*9+h_*7,h_*3.,11.),.16)
        flat=ridge(n1(x*2.2+z*.9,z*1.7-x*.6,9.),.055)*.8+ridge(n1(x*4.6-z*1.6,z*3.2+x*.8,4.),.07)*.5
        dome=.010*max(0,1-(x/(cw/2))**2)**.6*max(0,1-(z/(cl/2))**2)**.6
        q=(.0110*big*(1-.55*sm(.33,.47,y))+.0045*fine*(1-sm(.28,.42,y))-.0020)*side*hem+.0060*flat*(1-side)+.0035*n1(x*5,z*5,y*5)*hem
        P_+=nn*q;return (xc+P_.x,P_.y+dome*(1-side),zq+P_.z)
    du=grid('b2duv',112,196,cv,'cotton',1.1,uvscale=(cw+2*SD,cl+2*SD),flip=True)
    # ---- wool blanket laid across the bed near its foot, as in the photo: doubled hems, one deep fold turned towards the foot and a softer one behind it;
    # its fringed end hangs down on the side of the room
    top=resting([du,mt,fr],.25,.0);xs=x0+.009;RB=.062+(xc-cw/2-xs);xk=xs+RB;xf_=xc+cw/2+.010-.060
    NU,NV=132,96
    env={}
    def lay(x,z):         # height the wool rests at: it bridges the small creases of the cover
        i,j=round(x/.02),round(z/.02)
        if (i,j) not in env:env[i,j]=max(top(min(max((i+a)*.02,x0+.06),x1-.06),(j+b)*.02) for a in(-1,0,1) for b in(-1,0,1))
        return env[i,j]
    def lays(x,z):
        i,j=math.floor(x/.02),math.floor(z/.02);a,b=x/.02-i,z/.02-j
        return (lay(i*.02,j*.02)*(1-a)+lay(i*.02+.02,j*.02)*a)*(1-b)+(lay(i*.02,j*.02+.02)*(1-a)+lay(i*.02+.02,j*.02+.02)*a)*b
    def section(u):       # cut through the blanket from its front hem to its rear hem: (place along the bed, height above it)
        zf=-.545+.016*math.sin(u*4.1+.5)+.012*n1(u*5,0,7.);zr=.455+.022*math.sin(u*3.3+2)+.014*n1(u*4,0,3.);h=.0065
        zB=-.150-.150*sm(.42,.88,u)+.016*math.sin(u*7+1);p=(.050+.012*math.sin(u*9+2))*(.75+.25*sm(0,.25,u))*(1-.45*sm(.90,1,u))        # front of the deep fold, how far the cloth goes back under it
        zC=.130+.050*math.sin(u*4.2+.4)-.040*u;hc=.019*(.55+.45*sm(.05,.45,u))*(1-.3*sm(.8,1,u));k=1-.35*sm(.86,1,u)
        P=[(zf+.030,.0015),(zf+.010,.0020),(zf+.000,.0060),(zf+.004,.0120),(zf+.022,.0150),(zf+.055,.0125),(zf+.10,h+.002),(zB-.09,h),(zB-.02,h-.001),(zB+p*.55,h),(zB+p,h+.0055),(zB+p*.62,h+.0115),(zB+.014,h+.0125*k),
           (zB-.004,h+.0185*k),(zB+.001,h+.0290*k),(zB+.020,h+.0355*k),(zB+.052,h+.0320*k),(zB+.095,h+.0215*k),(zB+.140,h+.0130*k),(zC-.050,h+.0085),(zC-.022,h+.0095+hc*.30),(zC-.004,h+.0080+hc*.85),(zC+.018,h+.0070+hc),(zC+.050,h+.0050+hc*.62),(zC+.095,h+.004),
           (zr-.075,h+.001),(zr-.030,h+.006),(zr-.006,h+.005),(zr,h),(zr-.012,.0020)]
        R=np.array(smoothpath([(a,b,0) for a,b in P],5))[:,:2];l=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(R,axis=0),axis=1))]);q=np.linspace(0,l[-1],NV+1);return np.stack([np.interp(q,l,R[:,0]),np.interp(q,l,R[:,1])],1)
    SEC=[section(i/NU) for i in range(NU+1)]
    def tv(u,v):
        z,h=SEC[round(u*NU)][round(v*NV)];h=float(h);z=float(z)
        far=.09;hang=.262-.040*v+.012*n1(v*3.2,1.,4.);total=far+.060*P2/2+(xf_-xk)+RB*P2/2+hang;l=u*total
        h+=.0020*(1+n1(u*4.4,v*6.,1.))+.0010*abs(n1(u*19,v*15,3.));z+=.004*n1(u*7,v*3.,5.)
        a0=far;a1=a0+.060*P2/2;a2=a1+(xf_-xk);a3=a2+RB*P2/2
        if l<a0:return (xf_+.060+h*.4,lays(xf_,z)-.060-(a0-l),z)
        if l<a1:t=(a1-l)/.060;return (xf_+(.060+h*.6)*math.sin(t),lays(xf_,z)-.060+(.060+h)*math.cos(t),z)
        if l<a2:x=xf_-(l-a1);return (x,lays(x,z)+h,z)
        if l<a3:t=(l-a2)/RB;return (xk-(RB+h)*math.sin(t),lays(xk,z)-RB+(RB+h)*math.cos(t),z)
        d=l-a3;fl=sm(0,.24,d);return (xs-h*(1+.30*fl)-.034*fl-.0075*fl*(1+math.sin(v*17+1.3*n1(v*4,2.,2.))),lays(xk,z)-RB-d,z+.010*fl*math.sin(v*13+.8))
    t=grid('b2thr',NU,NV,tv,'throwg',1.1,uvscale=(1.50,1.13));relax(t,1,.35);clear(t,[du,fr],.0045);fin(t,.0060);tassels(t,NU,NV,'u1','fringeg',.082,.0034,9,per=1,step=2)
    solid(x0,z0,x1,z1+.1)
    # ---- desk: black top with two drawers, steel frame, low pedestal
    dx0,dx1,dz0,dz1=-.455,.145,.98,2.58
    box('dt',dx0,.722,dz0,dx1,.744,dz1,'black',bev=.002,lms=1.1);box('dd',dx0+.006,.596,dz0+.006,dx1-.018,.7215,dz1-.006,'black',bev=.002,lms=.5);zm=(dz0+dz1)/2
    for a,b in((dz0+.008,zm),(zm,dz1-.008)):panel('dl','x',dx1-.0035,1,a,.599,b,.717,'black',t=.016,gap=.0018,lms=.4);box('dlk',dx1-.0036,.699,(a+b)/2-.036,dx1+.0004,.7165,(a+b)/2+.036,'rubber',bev=.0,lms=.05)
    for z in(dz0+.014,dz1-.014):
        for x_ in(dx0+.014,dx1-.014):box('dg',x_-.0125,0,z-.0125,x_+.0125,.597,z+.0125,'black',bev=.0015,lms=.3)
        box('dg2',dx0+.026,.105,z-.010,dx1-.026,.125,z+.010,'black',bev=.001,lms=.2)
    box('dp',dx1-.415,.02,dz1-.46,dx1-.040,.560,dz1-.07,'black',bev=.002,lms=.5)
    for i in range(3):y0=.035+i*.174;panel('dpd','x',dx1-.020,1,dz1-.458,y0,dz1-.072,y0+.172,'black',t=.018,gap=.0016,lms=.4)
    solid(dx0,dz0,dx1,dz1)
    with group(-.17,.744,1.80,97):    # laptop turned to the chair
        box('lp',-.156,.002,-.110,.156,.0125,.110,'steel',bev=.003,seg=2,lms=.5);box('lpk',-.136,.0126,-.078,.136,.0130,.022,'rubber',bev=0,lms=.2)
        with joined():
            for r_,c_ in ((r_,c_) for r_ in range(5) for c_ in range(13)):box('lpq',-.133+c_*.0206,.0130,-.075+r_*.0195,-.133+c_*.0206+.0172,.0143,-.075+r_*.0195+.0162,'black',bev=0,lms=.04)
        box('lpt',-.050,.0126,.034,.050,.0128,.096,'inox',bev=0,lms=.05)
        T=Matrix.Translation(B(0,.013,-.110))@rot('x',-19);box('lps',-.156,0,-.0045,.156,.212,.0025,'steel',bev=.002,lms=.3,xf=T);box('lpq',-.1525,.004,.0027,.1525,.208,.0031,'screen',bev=0,lms=.2,xf=T)
    # reading lamp: straight stem, short arm that swivels on its top, bell-shaped shade
    lx,lz,jy=-.250,2.36,1.050;cyl('dlb',lx,.744,lz,.072,.016,'black',36,.004,lms=.3);tube('dla',[(lx,.756,lz),(lx,jy+.012,lz)],.0058,'graph',12,.2)
    tube('dla',[(lx+.066,jy+.088,lz-.020),(lx-.040,jy-.054,lz+.012)],.0045,'graph',10,.2);cyl('dlj',lx,jy-.004,lz-.014,.0115,.028,'inox',16,.002,lms=.05,rot=rot('x',90));cyl('dlw',lx-.036,jy-.062,lz+.011,.0085,.020,'graph',14,.002,lms=.05)
    M=rot('x',16)@rot('z',-20);sx_,sy_,sz_=lx+.076,jy+.074,lz-.024
    lathe('dls',sx_,sy_,sz_,[(0,.052),(.013,.052),(.0145,.050),(.0145,.034),(.021,.031),(.031,.020),(.039,.002),(.0465,-.022),(.0555,-.052),(.0585,-.063),(.0570,-.0625),(.0445,-.020),(.036,.002),(.026,.018),(0,.022)],'taupe',44,.4,40,rot=M);lathe('dlg',sx_,sy_,sz_,[(0,-.040),(.014,-.036),(.021,-.020),(.014,.000),(0,.004)],'bulb',16,0,60,rot=M)
    lathe('cup',-.34,.744,1.25,[(0,0),(.037,0),(.040,.003),(.040,.098),(.038,.100),(.036,.098),(.036,.006),(0,.006)],'stoneware',30,.3)
    for i in range(5):a=i*1.35;tube('pen',[(-.34+.012*math.cos(a),.752,1.25+.012*math.sin(a)),(-.34+.034*math.cos(a),.905+.012*(i%3),1.25+.034*math.sin(a))],[.0034,.0034,.0010] if 0 else .0033,['black','board','inox','rubber','amber'][i],8,.05)
    box('dwb',-.325,.744,1.405,-.270,.792,1.455,'board',bev=.002,lms=.2)
    with group(-.030,.744,1.285,4):   # spiral notebook with a pen on it; a flat black box with a small wire knot at the far end
        box('nb',-.112,.0005,-.080,.112,.0115,.080,'paper',bev=.001,lms=.4);box('nbc',-.114,.0117,-.082,.114,.0129,.082,'paper',bev=0,lms=.4)
        with joined():
            for i in range(20):x=-.104+i*.01095;tube('nbs',[(x,.0140,-.0745),(x,.0168,-.0800),(x,.0120,-.0868),(x,.0050,-.0868),(x,.0004,-.0800)],.0008,'black',4,.02,cap=False)
        tube('pen',[(-.070,.0172,-.012),(.058,.0172,.026)],.0040,'black',10,.05)
    with group(-.020,.744,2.330,-6):
        box('dkb',-.085,0,-.060,.085,.019,.060,'black',bev=.0025,seg=2,lms=.3)
        for i in range(3):a=i*P2/1.5+.4;tube('knot',[(.024*math.cos(t)*math.cos(a)-.004*math.sin(a),.045+.024*math.sin(t),.024*math.cos(t)*math.sin(a)+.004*math.cos(a)) for t in(k*P2/11 for k in range(22))],.0019,'board',6,.05,closed=True)
    # ---- leather swivel chair
    with group(.352,0,1.74,-107):
        for i in range(5):
            a=i*2*P2/5+.3;c,s_=math.cos(a),math.sin(a);box('oc',.020,-.0105,-.0165,.306,.0105,.0165,'black',bev=.003,seg=2,lms=.3,xf=Matrix.Translation(B(0,.114,0))@rot('y',-math.degrees(a))@rot('z',-8.5))
            for q in(-1,1):lathe('ocw',.30*c-q*.013*s_,.030,.30*s_+q*.013*c,[(0,-.009),(.024,-.009),(.029,-.005),(.029,.005),(.024,.009),(0,.009)],'black',18,.1,rot=rot('y',-math.degrees(a))@rot('x',90))
            cyl('och',.30*c,.040,.30*s_,.011,.034,'black',12,.001,lms=.05)
        cyl('ocp0',0,.092,0,.0285,.185,'black',24,.003,lms=.2);cyl('ocp',0,.276,0,.0165,.13,'black',20,.001,lms=.2);box('ocm',-.10,.400,-.11,.10,.428,.11,'black',bev=.008,seg=2,lms=.2);tube('oclv',[(.10,.41,.02),(.235,.405,.03)],[.0045,.0075],'black',8,.05)
        tuft('ocs',(0,.466,.015),.475,.465,.108,'leather',[(-.105,-.095),(.105,-.095),(-.105,.085),(.105,.085)])
        tuft('ocb',(0,.752,-.262),.445,.335,.080,'leather',[(-.100,.060),(.100,.060),(-.100,-.065),(.100,-.065)],xf=rot('x',82))
        for s in(-1,1):tube('ocr',smoothpath([(s*.085,.418,-.10),(s*.085,.425,-.24),(s*.085,.50,-.302),(s*.085,.657,-.336)],5),.0095,'black',10,.2)
        L=[(.175,.432,.075),(.250,.440,.090),(.284,.500,.108),(.290,.585,.118),(.290,.645,.075),(.290,.655,-.04),(.288,.657,-.17),(.262,.659,-.268),(.180,.661,-.330),(.085,.662,-.340)]
        tube('oca',smoothpath(L+[(0,.662,-.341)]+[(-x,y,z) for x,y,z in L[::-1]],5),.0115,'black',12,.3)
        for s in(-1,1):tube('ocap',smoothpath([(s*.2905,.632,.112),(s*.2905,.655,.085),(s*.291,.664,.02),(s*.291,.667,-.08),(s*.289,.667,-.175)],5),.0185,'leather',14,.4)
    # ---- gallery wall
    # centre along the wall, height, width, height, mat at the sides, above and below, print; None: round frame without a mat
    G=[(.261,1.789,.310,.203,.028,.028,0),(.535,1.948,.120,.181,.012,.022,3),(.896,1.882,.235,.238,None,None,5),(.618,1.680,.264,.300,.042,.042,6),(1.209,1.830,.279,.363,.055,.055,1),(.239,1.393,.432,.510,.050,.050,2),(.912,1.640,.206,.194,.030,.030,8),(.780,1.325,.532,.335,.075,.045,9),(1.327,1.457,.468,.320,.067,.052,11),(1.158,1.189,.150,.118,.012,.012,4),(.137,.986,.270,.204,.028,.028,7),(.522,.878,.393,.455,.050,.050,12),(.887,1.009,.235,.238,None,None,13)]
    for i,(z,y,w,h,mx,my,k) in enumerate(G):frame(f'gw{i}',2.07,y,z,w,h,'x-',atl(4+k),t=.017 if w>.25 else .0135,mt=0 if mx is None else (mx,my),round_=mx is None,mm='black' if i==8 else 'artmat')
    for x_,z in((.35,-.35),(1.35,-.35),(.35,2.55),(1.10,2.55)):spot(x_,z,2.70)
    switch(-.47,.24,1.98,'x+',2,'so');switch(.60,1.06,-1.20,'z+',1)
