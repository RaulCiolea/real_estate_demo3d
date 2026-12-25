from furn import *
P2=math.pi
def rail(pts,room,posts=True):
    ROOM[0]=room
    for (xa,za),(xb,zb) in zip(pts,pts[1:]):
        beam('rb',(xa,.060,za),(xb,.060,zb),.052,.120,'alu',bev=.003,lms=.4);beam('rh',(xa,1.115,za),(xb,1.115,zb),.052,.040,'alu',bev=.005,lms=.6);beam('rg0',(xa,.1215,za),(xb,.1215,zb),.030,.004,'rubber',bev=0,lms=.1)
        L=math.hypot(xb-xa,zb-za);n=max(1,round(L/1.30))
        for i in range(n):
            a,b=(i+.004*1.3/L*n),(i+1-.004*1.3/L*n);P=[(xa+(xb-xa)*t/n,za+(zb-za)*t/n) for t in(a,b)];me=bpy.data.meshes.new('rg');me.from_pydata([tuple(B(*p)) for p in((P[0][0],.10,P[0][1]),(P[1][0],.10,P[1][1]),(P[1][0],1.10,P[1][1]),(P[0][0],1.10,P[0][1]))],[],[(0,1,2,3)]);me.uv_layers.new(name='UVMap');obj('rg',me,'railglass',0)
            for q in P:tube('rge',[(q[0],.12,q[1]),(q[0],1.10,q[1])],.0022,'glassedge',5,.1)
def lounge(x,z,ry,thr):
    """low lounge chair as in the photo: slim dark frame, cord sides, one deep seat cushion and a back cushion with a sewn-in crease"""
    with group(x,0,z,ry):
        W=.325;t=.026;m='black';arm=None
        for s in(-1,1):
            beam('lc',(s*W,0,.385),(s*W,.432,.350),t,.034,m,bev=.005);beam('lc',(s*W,0,-.430),(s*W,.418,-.350),t,.034,m,bev=.005);arm_=beam('lc',(s*W,.440,-.400),(s*W,.455,.392),.050,.020,m,bev=.006);arm=arm_ if s<0 else arm;beam('lc',(s*.292,.205,-.300),(s*.292,.668,-.497),t,.030,m,bev=.005);beam('lc',(s*W,.202,-.372),(s*W,.216,.368),.026,.044,m,bev=.005)
        beam('lc',(-W,.206,.360),(W,.206,.360),.032,.046,m,bev=.004);beam('lc',(-W,.196,-.362),(W,.196,-.362),.040,.026,m,bev=.004);beam('lc',(-.300,.660,-.493),(.300,.660,-.493),.040,.024,m,bev=.005)
        for i in range(6):beam('lcs',(-.305,.212,-.28+i*.114),(.305,.212,-.28+i*.114),.050,.012,m,bev=.002,lms=.15)
        for i in range(4):yy=.30+i*.092;beam('lcb',(-.285,yy,-.3405-.0391*i),(.285,yy,-.3405-.0391*i),.014,.044,m,bev=.002,lms=.15)
        c1=cushion('ls'+str(thr),0,.294,.024,.606,.146,.694,'charfab',r=.046,puff=.022,n=20,wr=.004,seed=71);cl=[c1]
        for k,(y_,z_) in enumerate(((.456,-.306),(.640,-.384))):cl.append(cushion('lb%d'%k+str(thr),0,y_,z_,.592,.212,.138,'charfab',r=.052,puff=.022,n=20,wr=.005,seed=72+k,xf=rot('x',-23)))
        piping('lcp',rrect(0,.024,.304,.348,.046,.349,6),'charfab',.0030,.1)
        with joined():                        # cord sides under the arms
            for s in(-1,1):
                for i in range(29):zz=-.345+i*.0242;tube('lcd',[(s*W,.216,zz),(s*W,.442,zz+.006)],.0036,m,6,.06)
        if thr:                               # throw: over the back, across the seat corner, down the outside of the near arm
            KP=[((.125,.44,-.625),(.215,0,0)),((.125,.70,-.570),(.215,0,0)),((.125,.783,-.470),(.215,0,0)),((.12,.735,-.345),(.215,0,0)),((.09,.54,-.225),(.21,0,.01)),((.02,.440,-.125),(.19,0,.07)),((-.12,.428,-.06),(.09,.0,.17)),((-.245,.462,-.03),(.02,0,.185)),((-.327,.508,-.01),(0,0,.195)),((-.386,.455,.0),(0,0,.195)),((-.398,.125,.02),(0,0,.205))]
            LN=[0]
            for (p,_),(q,_) in zip(KP,KP[1:]):LN.append(LN[-1]+math.dist(p,q))
            def gp(u,v):
                d=v*LN[-1];i=min(next((k for k in range(len(KP)-1) if d<=LN[k+1]),len(KP)-2),len(KP)-2);t=(d-LN[i])/(LN[i+1]-LN[i]);(p,a_),(q,b_)=KP[i],KP[i+1];h=2*u-1+.05*math.sin(v*9);k=.016*math.sin(u*15+v*3)
                return (lerp(p[0],q[0],t)+h*lerp(a_[0],b_[0],t)-(k if v>.72 else 0),lerp(p[1],q[1],t)+h*lerp(a_[1],b_[1],t)+(k if v<=.72 else 0),lerp(p[2],q[2],t)+h*lerp(a_[2],b_[2],t))
            o=grid('gth',38,92,gp,'greenth',.8,uvscale=(.40,LN[-1]));simcloth('gth6',o,cl+[arm],54,.008,bend=.15,mass=.2,pinf=lambda x,y,z:y>.772 or (x<-.312 and y>.495));tassels(o,38,92,'v1','greenth',.055,.0014,8,2)
def drum(x,z):
    """low round table: thin steel top on a cage of cord"""
    r=.325;cyl('dr',x,.256,z,r-.006,.012,'graph',72,.0025,lms=1.)
    for y,q in((.022,r-.010),(.244,r)):tube('drq',[(x+q*math.cos(i*P2/32),y,z+q*math.sin(i*P2/32)) for i in range(64)],.0095,'black',10,.15,closed=True)
    for i in range(4):a=i*P2/2+.7;cyl('drb',x+(r-.012)*math.cos(a),0,z+(r-.012)*math.sin(a),.012,.014,'rubber',12,.001,lms=.03)
    with joined():      # cord wound from ring to ring
        for i in range(100):a=i*P2/50;tube('drr',[(x+(r-.004)*math.cos(a),.020,z+(r-.004)*math.sin(a)),(x+(r+.004)*math.cos(a),.150,z+(r+.004)*math.sin(a)),(x+(r+.004)*math.cos(a),.244,z+(r+.004)*math.sin(a))],.0046,'black',5,.08,cap=False)
    solid(x-.29,z-.29,x+.29,z+.29)
def planter(x,z,r,h,seed,s,n,L,box_=None):
    lathe('pot',x,0,z,[(0,0),(r*.66,0),(r*.76,.012),(r*.90,h*.18),(r*.985,h*.46),(r*.990,h*.468)],'greige',48,.7,40);lathe('pot2',x,0,z,[(r*.990,h*.468),(r*1.0,h*.476),(r,h*.94),(r*.985,h),(r*.90,h),(r*.885,h*.94),(0,h*.94)],'pot',48,.7,40);cyl('soil',x,h*.900,z,r*.885,.010,'soil',30,.002,lms=.2)
    R=random.Random(seed)
    with joined():
        for i in range(46):a,q=R.random()*7,r*.82*math.sqrt(R.random());lathe('peb',x+q*math.cos(a),h*.905,z+q*math.sin(a),[(0,0),(.010,.002),(.012,.007),(.007,.012),(0,.013)],'stoneware',7,.03,60,sx=R.uniform(.8,1.5),sz=R.uniform(.7,1.2))
    palm(x,h*.92,z,s,seed,n,L,(36,88),(.45,1.0),box_);solid(x-r*.55,z-r*.55,x+r*.55,z+r*.55)
def can(x,z,y=2.70):
    cyl('bsp',x,y-.100,z,.055,.100,'trim',36,.002,lms=.3);lathe('bspc',x,y-.1006,z,[(.034,0),(.0465,.0004)],'rubber',28,.05);lathe('bspl',x,y-.1004,z,[(0,0),(.034,0)],'spot',20,0);SP.append((x,y-.101,z,1.))
def balcony():
    # the soffit goes on to the edge of the slab, behind a fine drip groove
    for r,q in(('balcony1',(-4.55,5.927,2.42,6.022)),('balcony1',(-4.55,4.17,-4.387,5.921)),('balcony1',(2.307,4.424,2.42,5.921)),('balcony2',(2.42,4.327,5.36,4.422)),('balcony2',(5.307,2.50,5.36,4.321))):
        ROOM[0]=r;o=box('sofe',q[0],2.700,q[1],q[2],2.7345,q[3],'stucco',bev=0,lms=.6);o['grp']='ceiling'
    rail([(-4.35,4.19),(-4.35,5.88),(2.27,5.88),(2.27,4.38)],'balcony1');rail([(2.66,4.29),(5.28,4.29)],'balcony2')
    # pale coping on the edge of the slab, outside the glass
    for r,q in(('balcony1',(-4.47,5.909,2.39,6.020)),('balcony1',(-4.47,4.19,-4.379,5.909)),('balcony1',(2.299,4.424,2.39,5.909)),('balcony2',(2.66,4.319,5.36,4.420)),('balcony2',(5.309,2.90,5.36,4.319))):ROOM[0]=r;box('cop',q[0],-.030,q[1],q[2],.058,q[3],'coping',bev=.002,lms=.5)
    COL.extend([[-4.4,4.17,-4.3,5.95],[-4.4,5.82,2.32,5.95],[2.22,4.17,2.32,5.95],[2.64,4.23,5.3,4.35]])
    ROOM[0]='balcony1'
    for r,z,a,b in(('balcony1',4.175,-4.33,2.24),('balcony2',2.905,2.66,5.28)):   # stone skirting under the render
        ROOM[0]=r
        for q in((a,-3.47),(-.93,-.02),(1.64,b)) if r=='balcony1' else((a,2.93),(5.17,b)):box('bsk',q[0],0,z-.004,q[1],.085,z+.010,'balcony',bev=.0015,lms=.4)
    ROOM[0]='balcony1'
    lounge(-.455,5.222,-48,True);solid(-.90,4.82,-.03,5.66);drum(-1.21,5.01);planter(.27,4.68,.185,.400,35,1.05,26,1.20,(-1.2,4.215,2.2,5.80))
    can(-3.70,5.06);can(-1.68,5.06);can(.34,5.06)
    ROOM[0]='balcony2'
    lounge(4.52,3.52,-152,False);solid(4.12,3.12,4.92,3.92)
    x,z=3.62,3.40;cyl('dr3',x,.430,z,.215,.020,'graph',52,.004,lms=.8);tube('dr4',[(x,.01,z),(x,.43,z)],.0150,'black',14,.2);cyl('dr5',x,0,z,.155,.010,'black',44,.003,lms=.2);solid(x-.2,z-.2,x+.2,z+.2)
    planter(2.99,3.94,.155,.310,77,.80,19,.80,(2.72,2.95,5.2,4.22));can(3.95,3.55)
    # floor drains
    for r,x,z in(('balcony1',-3.95,5.62),('balcony2',4.95,4.10)):
        ROOM[0]=r;box('bdr',x-.05,.0004,z-.05,x+.05,.0024,z+.05,'inox',bev=0,lms=.1)
        for i in range(5):box('bds',x-.038,.0022,z-.034+i*.0155,x+.038,.0032,z-.027+i*.0155,'rubber',bev=0,lms=.02)
