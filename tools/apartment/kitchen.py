from furn import *
def kitchen():
    """L-shaped kitchen, set out from the two kitchen photographs. Facade run (z=3.64), going in from the living room: tall fridge column, three-drawer unit, oven under hob,
    corner filler. Back run (x=-6.70): sink base, wide base, end panel."""
    ROOM[0]='kitchen';X0,X1=-6.70,-4.28;Z0,Z1=1.68,3.64;m='walnutk';H=2.43
    Zf=3.04;Xf=-6.10;top=.90;wt=.022     # front planes, worktop height and thickness
    a_col,a_dr,a_ov,a_fi=-4.88,-5.28,-5.88,Xf   # unit limits along the facade run
    g0,g1=.835,.862                       # black grip channel below the worktop
    # ---- plinth
    box('kpl1',X0,0,Z0,Xf-.045,.10,Zf+.045,m,bev=0,lms=.5);box('kpl2',Xf-.045,0,Zf+.045,a_col,.10,Z1,m,bev=0,lms=.5)
    # ---- tall column (integrated fridge) : one plain side towards the living, three stacked doors towards the kitchen
    box('tc',a_col+.002,.10,Zf+.021,X1-.020,H-.004,Z1,'graph',bev=0,lms=.2)
    box('tcs',X1-.019,0,Zf,X1,H-.003,Z1-.001,'taupe',bev=.0014,lms=1.1)
    for y0,y1 in((.10,.812),(.812,1.905),(1.905,H-.002)):panel('tcd','z',Zf,-1,a_col,y0,X1-.0195,y1,'taupe',lms=1.)
    box('tcpl',a_col,0,Zf+.040,X1-.02,.098,Zf+.055,'taupe',bev=0,lms=.4)
    with joined():
        for i in range(9):box('tcv',a_col+.13+i*.039,.030,Zf+.036,a_col+.152+i*.039,.072,Zf+.0405,'rubber',bev=0,lms=.05)
    # ---- drawer unit between column and oven: shallow, middle, deep; grip channels above the top and the bottom drawer
    box('kc1',a_ov+.002,.10,Zf+.075,a_col-.002,.862,Z1,'rubber',bev=0,lms=.1)
    xa,xb=a_dr,a_col
    for y0,y1 in((.105,.445),(.470,.655),(.655,g0)):panel('kdr','z',Zf,-1,xa,y0,xb,y1,m)
    def grip(ax,c,s,a0,a1,y0,y1):
        d=.030
        lo,hi=(c-s*d,c-s*(d-.0015));lo,hi=min(lo,hi),max(lo,hi)
        if ax=='z':box('grp',a0,y0,lo,a1,y1,hi,'rubber',bev=0,lms=.15);box('grl',a0,y0,min(c-s*.002,c-s*d),a1,y0+.0015,max(c-s*.002,c-s*d),'blackmetal',bev=0,lms=.15)
        else:box('grp',lo,y0,a0,hi,y1,a1,'rubber',bev=0,lms=.15);box('grl',min(c-s*.002,c-s*d),y0,a0,max(c-s*.002,c-s*d),y0+.0015,a1,'blackmetal',bev=0,lms=.15)
    grip('z',Zf,-1,xa+.001,xb-.001,.4455,.4695);grip('z',Zf,-1,a_fi,xb-.001,g0,g1)
    # ---- oven: steel control panel with two knobs and a clock, bar handle, black glass, walnut strip below
    xa,xb=a_ov,a_dr;xc=(xa+xb)/2
    panel('ovb','z',Zf,-1,xa,.105,xb,.238,m)
    box('ovf',xa+.003,.243,Zf+.002,xb-.003,.708,Zf+.022,'ovglass',bev=.002,lms=.6)
    for q in((xa+.003,.243,xb-.003,.247),(xa+.003,.704,xb-.003,.708)):box('ovt',q[0],q[1],Zf+.0005,q[2],q[3],Zf+.003,'inox',bev=0,lms=.1)
    box('ovw',xa+.095,.315,Zf+.0012,xb-.095,.600,Zf+.0022,'hob',bev=0,lms=.3)
    box('ovp',xa+.003,.713,Zf-.001,xb-.003,.832,Zf+.020,'steel',bev=.0018,lms=.8,grain='h')
    box('ovc',xc-.062,.748,Zf-.0018,xc+.062,.798,Zf-.0008,'ovglass',bev=0,lms=.2);box('ovd',xc-.024,.764,Zf-.0022,xc+.024,.782,Zf-.0017,'display',bev=0,lms=0)
    for q in(xa+.115,xb-.115):
        lathe('knb',q,.773,Zf-.001,[(.0235,0),(.0235,.003),(.0190,.004),(.0182,.021),(.0165,.0235),(0,.0235)],'inox',28,.25,40,rot=rot('x',-90));box('knm',q-.0012,.778,Zf-.0252,q+.0012,.790,Zf-.0240,'rubber',bev=0,lms=.05)
    tube('ovh',[(xa+.035,.668,Zf-.040),(xb-.035,.668,Zf-.040)],.0075,'steel',14,.35)
    for q in(xa+.065,xb-.065):tube('ovh2',[(q,.668,Zf+.004),(q,.668,Zf-.040)],.0055,'steel',10,.1)
    # ---- filler to the corner, then the back run
    panel('kfi','z',Zf,-1,a_fi,.105,a_ov,g0,m)
    for z0_,z1_,y1_ in((Z0+.002,2.450,.862),(2.450,3.0,.655),(3.0,Z1,.862)):box('kc2',X0,.10,z0_,Xf-.075,y1_,z1_,'rubber',bev=0,lms=.1)   # carcass, left open around the sink bowl
    panel('kbd','x',Xf,1,2.41,.105,Zf,g0,m);panel('kbd','x',Xf,1,Z0+.075,.105,2.41,g0,m);panel('kbe','x',Xf,1,Z0+.001,.105,Z0+.075,.862,m)
    grip('x',Xf,1,Z0+.075,Zf+.02,g0,g1)
    # ---- worktop in one piece with cut-outs, upstand to the uppers
    sx,sz,shx,shz=X0+.325,2.725,.200,.255                    # bowl centre, half depth, half width
    hx0,hx1=a_ov+.015,a_dr-.015;ov=.012
    L=[(X0,Z0),(Xf+ov,Z0),(Xf+ov,Zf-ov),(a_col-.001,Zf-ov),(a_col-.001,Z1),(X0,Z1)]
    hole=lambda c,q,a,b,r:[(p[0],p[2]) for p in rrect(c,q,a,b,r)]
    slab('wt',L,[hole(sx,sz,shx,shz,.022),hole((hx0+hx1)/2,3.335,(hx1-hx0)/2+.0015,.2565,.006)],top-wt,top,'darkstone',e=.0018,lms=1.3)
    for q in((X0,Z0,Xf-.03,2.450),(X0,3.0,Xf-.03,Z1),(X0,2.450,X0+.112,3.0),(Xf-.066,2.450,Xf-.03,3.0)):box('wts',q[0],.862,q[1],q[2],top-wt,q[3],'rubber',bev=0,lms=.05)
    box('sp1',X0,top,Z0,X0+.012,1.50,Z1,'darkstone',bev=0,lms=1.1);box('sp2',X0+.012,top,Z1-.012,a_col,1.50,Z1,'darkstone',bev=0,lms=1.1)
    # ---- undermounted steel bowl, 19 cm deep, falling to a basket strainer; overflow; tall tap with side lever
    basin('snk',sx,sz,shx+.004,shz+.004,.026,top-wt,.185,'steel',drain=(sx-.02,sz),fil=.028,draft=.006,lms=.9,dr=.045,strainer=True)
    for i in range(3):box('sno',X0+.1300,top-.075,sz-.028+i*.022,X0+.1312,top-.066,sz-.014+i*.022,'rubber',bev=0,lms=.05)
    tx,tz=X0+.072,2.725
    lathe('tpb',tx,top,tz,[(0,0),(.0255,0),(.0255,.004),(.0235,.006),(.0205,.007),(.0205,.085),(.0175,.088),(0,.088)],'inox',28,.3,35)
    tube('tp1',[(tx,top+.08,tz),(tx,top+.315,tz)]+arc((tx,top+.315,tz),(tx,top+.345,tz),(tx+.030,top+.345,tz),6)[1:]+[(tx+.20,top+.345,tz)]+arc((tx+.20,top+.345,tz),(tx+.214,top+.345,tz),(tx+.214,top+.331,tz),4)[1:]+[(tx+.214,top+.305,tz)],.0125,'inox',18,.5)
    cyl('tpa',tx+.214,top+.297,tz,.0135,.012,'chrome',18,.001,lms=.1)
    cyl('tpl',tx,top+.052,tz-.018,.0135,.034,'inox',18,.0015,lms=.1,rot=rot('x',-90));tube('tpl2',[(tx,top+.054,tz-.046),(tx+.004,top+.100,tz-.066)],[.0052,.0042],'inox',10,.1)
    # ---- hob, flush, with cooking zones and touch strip
    box('hob',hx0,top-.006,3.080,hx1,top+.0006,3.590,'hob',bev=.0006,lms=.7)
    for x,z,r in((hx0+.155,3.215,.078),(hx0+.155,3.455,.098),(hx1-.155,3.215,.098),(hx1-.155,3.455,.078)):tube('hbz',[(x+r*math.cos(i*math.pi/18),top+.0007,z+r*math.sin(i*math.pi/18)) for i in range(36)],.0007,'hobmark',4,.05,closed=True)
    for i in range(5):cyl('hbt',(hx0+hx1)/2-.06+i*.03,top+.0006,3.108,.0035,.0004,'hobmark',10,.0001,lms=.05)
    # ---- upper cabinets to the ceiling; LED profile recessed in their underside
    D=.355;Ux=X0+D;Uz=Z1-D;ub=1.50
    box('ku',X0+.002,ub+.018,Z0+.002,Ux-.021,H-.004,Z1,'rubber',bev=0,lms=.05);box('ku2',Ux-.03,ub+.018,Uz+.021,a_col-.002,H-.004,Z1,'rubber',bev=0,lms=.05)
    for a,b in((Z0+.001,2.385),(2.385,2.965),(2.965,Uz)):panel('kud','x',Ux,1,a,ub-.012,b,H-.003,m)
    for a,b in((Ux,-5.88),(-5.88,-5.38),(-5.38,a_col-.001)):panel('kue','z',Uz,-1,a,ub-.012,b,H-.003,m)
    box('kub',X0+.012,ub,Z0+.002,Ux-.021,ub+.018,Z1-.012,m,bev=0,lms=.6);box('kub2',Ux-.021,ub,Uz+.021,a_col-.002,ub+.018,Z1-.012,m,bev=0,lms=.6)
    box('ledp',X0+.050,ub-.0012,Z0+.03,X0+.068,ub+.0004,Z1-.062,'inox',bev=0,lms=.05);box('ledp',X0+.068,ub-.0012,Z1-.080,a_col-.02,ub+.0004,Z1-.062,'inox',bev=0,lms=.05)
    box('led1',X0+.054,ub-.0022,Z0+.035,X0+.064,ub-.0010,Z1-.066,'led',bev=0,lms=0);box('led2',X0+.066,ub-.0022,Z1-.076,a_col-.025,ub-.0010,Z1-.066,'led',bev=0,lms=0)
    solid(X0,Z0,Xf+.02,Z1);solid(X0,Zf-.02,X1,Z1)
    # ---- things on the worktop
    x,z=X0+.24,3.37                                           # kettle in the corner
    lathe('ktb',x,top,z,[(0,0),(.080,0),(.082,.004),(.082,.016),(.076,.020),(0,.020)],'black',36,.2,35)
    lathe('ket',x,top+.021,z,[(0,0),(.072,0),(.076,.004),(.0765,.020),(.066,.150),(.0635,.172),(.0615,.180),(.052,.188),(.020,.195),(.0105,.197),(.0105,.208),(.0135,.213),(.010,.218),(0,.218)],'steel',40,.7,38)
    tube('ksp',[(x+.050,top+.150,z-.030),(x+.076,top+.176,z-.046),(x+.090,top+.194,z-.055)],[.016,.012,.0085],'steel',12,.2)
    tube('kth',smoothpath([(x-.030,top+.198,z+.018),(x-.075,top+.206,z+.045),(x-.104,top+.170,z+.062),(x-.100,top+.095,z+.060),(x-.066,top+.052,z+.040)],5),[.0085]*21,'black',12,.3)
    bottle(X0+.165,top,2.235,.185,.031);jar(X0+.17,top,2.130,.040,.052,'stoneware','board');jar(X0+.165,top,2.030,.038,.074,'jar','board')
    lathe('ut',X0+.185,top,1.865,[(0,0),(.050,0),(.054,.004),(.054,.128),(.052,.131),(.049,.128),(.049,.010),(0,.010)],'stoneware',34,.6,35)
    r=random.Random(5)
    for i in range(6):
        a=i*1.05+.2;bx,bz=X0+.185+.018*math.cos(a),1.865+.018*math.sin(a);ex,ez=X0+.185+.052*math.cos(a),1.865+.052*math.sin(a);h=top+.235+.03*r.random();tube('utn',[(bx,top+.012,bz),(ex,h,ez)],[.0045,.0055],'board',8,.15);d=Vector((ex-bx,h-top-.012,ez-bz)).normalized()
        P=[(0,0),(.012,.008),(.0185,.028),(.0185,.050),(.012,.068),(0,.074)] if i%2 else [(0,0),(.010,.004),(.015,.02),(.017,.07),(.010,.075),(0,.075)]
        M=Vector((0,0,1)).rotation_difference(B(*d)).to_matrix().to_4x4();lathe('uth',ex,h-.004,ez,P,'board',16,.15,40,sx=.30,sz=1.15,rot=M)
    for q in(-4.70,-5.50):spot(q,2.42,H)
    switch(X0+.012,1.20,1.86,'x+',2,'so','black');switch(a_dr+.2,1.20,Z1-.012,'z-',2,'so','black')
