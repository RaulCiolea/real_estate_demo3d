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
    with group(x,0,z,ry):
        W=.355;t=.028;m='black';arm=None
        for s in(-1,1):
            beam('lc',(s*W,0,.350),(s*W,.525,.305),t,.036,m,bev=.005);beam('lc',(s*W,0,-.400),(s*W,.505,-.325),t,.036,m,bev=.005);arm_=beam('lc',(s*W,.530,-.375),(s*W,.545,.345),.052,.022,m,bev=.006);arm=arm_ if s<0 else arm;beam('lc',(s*.320,.245,-.300),(s*.320,.780,-.515),t,.032,m,bev=.005);beam('lc',(s*W,.245,-.350),(s*W,.262,.325),.026,.044,m,bev=.005)
        beam('lc',(-W,.250,.315),(W,.250,.315),.044,.026,m,bev=.004);beam('lc',(-W,.235,-.335),(W,.235,-.335),.044,.026,m,bev=.004);beam('lc',(-.33,.772,-.510),(.33,.772,-.510),.044,.024,m,bev=.005)
        for i in range(6):beam('lcs',(-.335,.252,-.27+i*.108),(.335,.252,-.27+i*.108),.050,.012,m,bev=.002,lms=.15)
        for i in range(5):yy=.36+i*.090;beam('lcb',(-.31,yy,-.345-.0402*i*1.0),(.31,yy,-.345-.0402*i*1.0),.014,.046,m,bev=.002,lms=.15)
        c1=cushion('ls'+str(thr),0,.345,.005,.650,.165,.660,'charfab',r=.055,puff=.026,n=20,wr=.004,seed=71);c2=cushion('lb'+str(thr),0,.640,-.300,.630,.540,.165,'charfab',r=.060,puff=.042,n=20,wr=.006,seed=72,xf=rot('x',-21));piping('lcp',rrect(0,.005,.327,.332,.055,.405,6),'charfab',.0032,.1)
        with joined():                        # cord sides under the arms
            for s in(-1,1):
                for i in range(25):zz=-.322+i*.0258;tube('lcd',[(s*W,.258,zz),(s*W,.532,zz+.006)],.0038,m,6,.06)
        if thr:                               # throw: over the back, across the seat corner, down the outside of the near arm
            KP=[((.13,.56,-.62),(.21,0,0)),((.13,.92,-.59),(.21,0,0)),((.13,.992,-.49),(.21,0,0)),((.12,.955,-.38),(.21,0,0)),((.07,.66,-.24),(.20,0,.01)),((.00,.525,-.15),(.18,0,.08)),((-.14,.505,-.07),(.09,.0,.17)),((-.27,.555,-.03),(.02,0,.19)),((-.36,.602,-.01),(0,0,.20)),((-.418,.545,.0),(0,0,.20)),((-.430,.13,.02),(0,0,.21))]
            LN=[0]
            for (p,_),(q,_) in zip(KP,KP[1:]):LN.append(LN[-1]+math.dist(p,q))
            def gp(u,v):
                d=v*LN[-1];i=min(next((k for k in range(len(KP)-1) if d<=LN[k+1]),len(KP)-2),len(KP)-2);t=(d-LN[i])/(LN[i+1]-LN[i]);(p,a_),(q,b_)=KP[i],KP[i+1];h=2*u-1+.05*math.sin(v*9);k=.016*math.sin(u*15+v*3)
                return (lerp(p[0],q[0],t)+h*lerp(a_[0],b_[0],t)-(k if v>.72 else 0),lerp(p[1],q[1],t)+h*lerp(a_[1],b_[1],t)+(k if v<=.72 else 0),lerp(p[2],q[2],t)+h*lerp(a_[2],b_[2],t))
            o=grid('gth',38,92,gp,'greenth',.8,uvscale=(.42,LN[-1]));simcloth('gth3',o,[c1,c2,arm],54,.008,bend=.15,mass=.2,pinf=lambda x,y,z:y>.984 or (x<-.345 and y>.590));tassels(o,38,92,'v1','greenth',.055,.0014,8,2)
def drum(x,z):
    """round table: steel top on a cage of vertical rods"""
    cyl('dr',x,.372,z,.300,.024,'graph',64,.005,lms=1.);cyl('dr2',x,.0,z,.270,.016,'black',56,.003,lms=.2)
    for y in(.030,.360):tube('drq',[(x+.272*math.cos(i*P2/24),y,z+.272*math.sin(i*P2/24)) for i in range(48)],.0065,'black',8,.1,closed=True)
    with joined():
        for i in range(52):a=i*P2/26;tube('drr',[(x+.271*math.cos(a),.030,z+.271*math.sin(a)),(x+.271*math.cos(a+.06),.360,z+.271*math.sin(a+.06))],.0050,'black',6,.08)
    solid(x-.28,z-.28,x+.28,z+.28)
def planter(x,z,r,h,seed,s,n,L):
    lathe('pot',x,0,z,[(0,0),(r*.66,0),(r*.76,.012),(r*.90,h*.18),(r*.985,h*.46),(r*.990,h*.468)],'greige',48,.7,40);lathe('pot2',x,0,z,[(r*.990,h*.468),(r*1.0,h*.476),(r,h*.94),(r*.985,h),(r*.90,h),(r*.885,h*.94),(0,h*.94)],'pot',48,.7,40);cyl('soil',x,h*.900,z,r*.885,.010,'soil',30,.002,lms=.2)
    R=random.Random(seed)
    with joined():
        for i in range(46):a,q=R.random()*7,r*.82*math.sqrt(R.random());lathe('peb',x+q*math.cos(a),h*.905,z+q*math.sin(a),[(0,0),(.010,.002),(.012,.007),(.007,.012),(0,.013)],'stoneware',7,.03,60,sx=R.uniform(.8,1.5),sz=R.uniform(.7,1.2))
    palm(x,h*.92,z,s,seed,n,L);solid(x-r*.55,z-r*.55,x+r*.55,z+r*.55)
def can(x,z,y=2.70):
    cyl('bsp',x,y-.105,z,.048,.105,'trim',36,.002,lms=.3);lathe('bspc',x,y-.105,z,[(.030,.010),(.038,.0016),(.042,0)],'rubber',28,.05);lathe('bspl',x,y-.0965,z,[(0,0),(.030,0)],'spot',20,0);SP.append((x,y-.106,z))
def balcony():
    rail([(-4.35,4.19),(-4.35,5.88),(2.27,5.88),(2.27,4.38)],'balcony1');rail([(2.66,4.29),(5.28,4.29)],'balcony2')
    COL.extend([[-4.4,4.17,-4.3,5.95],[-4.4,5.82,2.32,5.95],[2.22,4.17,2.32,5.95],[2.64,4.23,5.3,4.35]])
    ROOM[0]='balcony1'
    for r,z,a,b in(('balcony1',4.175,-4.33,2.24),('balcony2',2.905,2.66,5.28)):   # stone skirting under the render
        ROOM[0]=r
        for q in((a,-3.47),(-.93,-.02),(1.64,b)) if r=='balcony1' else((a,2.93),(5.17,b)):box('bsk',q[0],0,z-.004,q[1],.085,z+.010,'balcony',bev=.0015,lms=.4)
    ROOM[0]='balcony1'
    lounge(-.42,5.07,-34,True);solid(-.85,4.66,.02,5.48);drum(-1.34,5.05);planter(.40,4.64,.205,.400,33,1.05,27,1.06)
    can(-2.75,4.98);can(-.35,4.98);can(1.55,4.98)
    ROOM[0]='balcony2'
    lounge(4.52,3.52,-152,False);solid(4.12,3.12,4.92,3.92)
    x,z=3.62,3.40;cyl('dr3',x,.430,z,.215,.020,'graph',52,.004,lms=.8);tube('dr4',[(x,.01,z),(x,.43,z)],.0150,'black',14,.2);cyl('dr5',x,0,z,.155,.010,'black',44,.003,lms=.2);solid(x-.2,z-.2,x+.2,z+.2)
    planter(2.96,3.98,.155,.310,77,.80,19,.80);can(3.95,3.55)
    # floor drains
    for r,x,z in(('balcony1',-3.95,5.62),('balcony2',4.95,4.10)):
        ROOM[0]=r;box('bdr',x-.05,.0004,z-.05,x+.05,.0024,z+.05,'inox',bev=0,lms=.1)
        for i in range(5):box('bds',x-.038,.0022,z-.034+i*.0155,x+.038,.0032,z-.027+i*.0155,'rubber',bev=0,lms=.02)
