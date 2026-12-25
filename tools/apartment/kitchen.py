from furn import *
def kitchen():
    """L-shaped kitchen, set out from the two kitchen photographs. Facade run (z=3.64), going in from the living room: tall fridge column, three-drawer unit, oven under hob,
    corner filler. Back run (x=-6.70): sink base, wide base, end panel."""
    ROOM[0]='kitchen';X0,X1=-6.70,-4.28;Z0,Z1=1.68,3.64;m='walnutk';H=2.43
    Zf=3.04;Xf=-6.10;top=.90;wt=.038     # front planes, worktop height and thickness
    a_col,a_dr,a_ov,a_fi=-4.88,-5.28,-5.88,Xf   # unit limits along the facade run
    g0,g1=.835,.862                       # black grip channel below the worktop
    # ---- plinth
    box('kpl1',X0,0,Z0,Xf-.045,.10,Zf+.045,m,bev=0,lms=.5,grain='h');box('kpl2',Xf-.045,0,Zf+.045,a_col,.10,Z1,m,bev=0,lms=.5,grain='h')
    # ---- tall column (integrated fridge) : one plain side towards the living, three stacked doors towards the kitchen
    box('tc',a_col+.018,.10,Zf+.021,X1-.020,H-.004,Z1,'graph',bev=0,lms=.2);box('tcg',a_col,.10,Zf+.0205,a_col+.018,H-.003,Z1-.001,'taupes',bev=0,lms=.9)
    box('tcs',X1-.019,.096,Zf,X1,H-.003,Z1-.001,'taupes',bev=.0014,lms=1.1);box('tcsp',X1-.034,0,Zf+.040,X1-.012,.094,Z1-.001,'taupe',bev=0,lms=.5)
    for y0,y1 in((.10,.812),(.812,1.905),(1.905,H-.002)):panel('tcd','z',Zf,-1,a_col,y0,X1-.0195,y1,'taupe',lms=1.)
    box('tcpl',a_col,0,Zf+.040,X1-.034,.098,Zf+.055,'taupe',bev=0,lms=.4)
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
    # ---- oven: dark steel control panel with two chrome-ringed knobs and a clock, flat bar handle, black glass in a thin steel frame, walnut strip below
    xa,xb=a_ov,a_dr;xc=(xa+xb)/2
    panel('ovb','z',Zf,-1,xa,.105,xb,.232,m)
    box('ovs',xa+.0025,.236,Zf+.004,xb-.0025,.833,Zf+.024,'rubber',bev=0,lms=.1)
    box('ovf',xa+.004,.240,Zf-.003,xb-.004,.700,Zf+.020,'ovsteel',bev=.0018,lms=.6);box('ovg',xa+.010,.246,Zf-.0040,xb-.010,.694,Zf-.0028,'ovglass',bev=.0004,lms=.5)
    box('ovw',xa+.085,.300,Zf-.0043,xb-.085,.585,Zf-.0039,'hob',bev=0,lms=.3)
    for i in range(4):box('ovr',xa+.100,.345+i*.060,Zf-.00445,xb-.100,.3468+i*.060,Zf-.0042,'ovline',bev=0,lms=.05)
    box('ovl',xc-.020,.266,Zf-.0045,xc+.020,.2705,Zf-.0039,'inox',bev=0,lms=.02)
    box('ovp',xa+.004,.706,Zf-.003,xb-.004,.831,Zf+.020,'ovsteel',bev=.0018,lms=.8,grain='h')
    box('ovc',xc-.070,.738,Zf-.0040,xc+.070,.800,Zf-.0028,'ovglass',bev=.0004,lms=.2)
    with joined():                      # clock, 19:24
        def seg(x,y,w,h):box('ovd',x,y,Zf-.0046,x+w,y+h,Zf-.0039,'display',bev=0,lms=0)
        SG={'1':'bc','9':'abcdfg','2':'abged','4':'fgbc'};w_,h_,t_=.0088,.0088,.0014
        for i,ch in enumerate('1924'):    # the panel faces -z, so the digits run towards -x
            x0=xc+.0245-i*.0135-(.004 if i>1 else 0);y0=.7602
            for k in SG[ch]:
                bx={'a':(-w_,2*h_-t_,w_,t_),'g':(-w_,h_-t_/2,w_,t_),'d':(-w_,0,w_,t_),'b':(-w_,h_,t_,h_),'c':(-w_,0,t_,h_),'f':(-t_,h_,t_,h_),'e':(-t_,0,t_,h_)}[k];seg(x0+bx[0],y0+bx[1],bx[2],bx[3])
        for y in(.7648,.7724):seg(xc-.0030,y,.0014,.0014)
    for q in(xa+.092,xb-.092):
        lathe('knr',q,.769,Zf-.003,[(.0275,0),(.0275,.0035),(.0262,.0050),(.0225,.0055)],'chrome',36,.2,40,rot=rot('x',-90))
        lathe('knb',q,.769,Zf-.003,[(.0215,.004),(.0208,.0245),(.0192,.0268),(0,.0268)],'inox',36,.25,40,rot=rot('x',-90));box('knm',q-.0011,.7745,Zf-.0302,q+.0011,.7885,Zf-.0290,'rubber',bev=0,lms=.05)
    box('ovh',xa+.040,.664,Zf-.052,xb-.040,.680,Zf-.041,'steel',bev=.0028,seg=2,lms=.35)
    for q in(xa+.062,xb-.062):box('ovh2',q-.008,.665,Zf-.045,q+.008,.679,Zf-.002,'steel',bev=.0018,lms=.1)
    # ---- filler to the corner, then the back run
    panel('kfi','z',Zf,-1,a_fi,.105,a_ov,g0,m)
    for z0_,z1_,y1_ in((Z0+.002,2.450,.862),(2.450,3.0,.655),(3.0,Z1,.861)):box('kc2',X0,.10,z0_,Xf-.075,y1_,z1_,'rubber',bev=0,lms=.1)   # carcass, left open around the sink bowl
    panel('kbd','x',Xf,1,2.405,.105,Zf-.004,g0,m);panel('kbd','x',Xf,1,Z0+.016,.105,2.405,g0,m);box('kbe',Xf-.034,.105,Z0+.001,Xf-.014,.862,Z0+.015,m,bev=0,lms=.4)
    grip('x',Xf,1,Z0+.016,Zf+.02,g0,g1)
    # ---- worktop in one piece with cut-outs, upstand to the uppers
    sx,sz,shx,shz=X0+.325,2.725,.200,.255                    # bowl centre, half depth, half width
    hx0,hx1=a_ov+.015,a_dr-.015;ov=.012
    L=[(X0,Z0),(Xf+ov,Z0),(Xf+ov,Zf-ov),(a_col-.001,Zf-ov),(a_col-.001,Z1),(X0,Z1)]
    hole=lambda c,q,a,b,r:[(p[0],p[2]) for p in rrect(c,q,a,b,r)]
    slab('wt',L,[hole(sx,sz,shx,shz,.022),hole((hx0+hx1)/2,3.335,(hx1-hx0)/2+.0015,.2565,.006)],top-wt,top,'darkstone',e=.0018,lms=1.3)
    box('sp1',X0,top,Z0,X0+.012,1.50,Z1,'darkstone',bev=0,lms=1.1);box('sp2',X0+.012,top,Z1-.012,a_col,1.50,Z1,'darkstone',bev=0,lms=1.1)
    # ---- undermounted steel bowl, 19 cm deep, falling to a basket strainer; overflow; tall tap with side lever
    basin('snk',sx,sz,shx+.004,shz+.004,.026,top-.012,.185,'steel',drain=(sx-.02,sz),fil=.028,draft=.006,lms=.9,dr=.045,strainer=True)
    for i in range(3):box('sno',X0+.1300,top-.075,sz-.028+i*.022,X0+.1312,top-.066,sz-.014+i*.022,'rubber',bev=0,lms=.05)
    tx,tz=X0+.072,2.725
    lathe('tpb',tx,top,tz,[(0,0),(.0255,0),(.0255,.004),(.0235,.006),(.0205,.007),(.0205,.085),(.0175,.088),(0,.088)],'steel',28,.3,35)
    tube('tp1',[(tx,top+.08,tz),(tx,top+.272,tz)]+arc((tx,top+.272,tz),(tx,top+.300,tz),(tx+.028,top+.300,tz),6)[1:]+[(tx+.20,top+.300,tz)]+arc((tx+.20,top+.300,tz),(tx+.214,top+.300,tz),(tx+.214,top+.286,tz),4)[1:]+[(tx+.214,top+.262,tz)],.0125,'steel',18,.5)
    cyl('tpa',tx+.214,top+.254,tz,.0135,.012,'chrome',18,.001,lms=.1)
    cyl('tpl',tx,top+.066,tz-.017,.0125,.064,'steel',20,.0015,lms=.1,rot=rot('x',-90));tube('tpl2',[(tx,top+.066,tz-.071),(tx,top+.150,tz-.071)],[.0050,.0042],'steel',10,.1)
    slab('snr',[(p[0],p[2]) for p in rrect(sx,sz,shx+.012,shz+.012,.030)],[[(p[0],p[2]) for p in rrect(sx,sz,shx+.001,shz+.001,.024)]],top-.004,top+.0012,'steel',e=.0008,lms=.3)   # thin steel rim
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
    box('hd',-5.872,ub-.024,Uz+.006,-5.388,ub+.001,Z1-.105,'ovsteel',bev=.0015,lms=.5);box('hdg',-5.850,ub-.0252,Uz+.030,-5.410,ub-.0235,Z1-.130,'rubber',bev=0,lms=.2);box('hde',-5.872,ub-.020,Uz+.0045,-5.388,ub-.004,Uz+.0065,'inox',bev=0,lms=.1)
    solid(X0,Z0,Xf+.02,Z1);solid(X0,Zf-.02,X1,Z1)
    # ---- things on the worktop, in the order of the photograph
    x,z=X0+.255,3.350                                         # brushed kettle in the corner, handle towards the sink
    lathe('ktb',x,top,z,[(0,0),(.079,0),(.081,.003),(.081,.013),(.077,.017),(0,.017)],'black',40,.2,35)
    lathe('ket',x,top+.018,z,[(0,0),(.074,0),(.0785,.004),(.0785,.014),(.0770,.030),(.0660,.170),(.0640,.186),(.0610,.190),(.0585,.1905)],'steel',56,.7,38)
    lathe('ktl',x,top+.018,z,[(.0585,.188),(.0560,.1935),(.0300,.1985),(.0125,.1995),(.0125,.2065),(.0150,.2110),(.0110,.2150),(0,.2155)],'steel',44,.3,38);lathe('ktr',x,top+.018,z,[(.0612,.1885),(.0605,.1912),(.0580,.1915)],'black',44,.1,38)
    tube('ksp',[(x+.022,top+.168,z+.050),(x+.032,top+.190,z+.069),(x+.038,top+.204,z+.081)],[.019,.014,.0095],'steel',14,.2)
    tube('kth',smoothpath([(x-.012,top+.203,z-.050),(x-.020,top+.207,z-.082),(x-.026,top+.192,z-.110),(x-.028,top+.150,z-.121),(x-.028,top+.095,z-.119),(x-.022,top+.055,z-.098),(x-.016,top+.046,z-.076)],5),[.0078]*4+[.0098]*22+[.0085]*5,'black',14,.3)
    bx,bz=X0+.170,2.205;bottle(bx,top,bz,.205,.032)
    for y in(.052,.066,.080):lathe('btb',bx,top+y,bz,[(.0327,0),(.0327,.0035)],'rubber',24,.05)
    jx,jz=X0+.180,2.075;P=[(0,0),(.036,0),(.0385,.003)]        # ribbed cream jar, speckled brown jar; both with thin wooden lids
    for i in range(5):P+=[(.0405,.006+i*.0095),(.0405,.0115+i*.0095),(.0380,.0140+i*.0095)]
    lathe('jra',jx,top,jz,P+[(.0385,.0545),(0,.0545)],'stoneware',40,.35,30);cyl('jral',jx,top+.0545,jz,.0400,.0085,'spoon',36,.0018,lms=.2)
    jx,jz=X0+.180,1.965;lathe('jrb',jx,top,jz,[(0,0),(.036,0),(.0395,.004),(.0395,.064),(.0375,.067),(0,.067)],'jarw',40,.35,40);cyl('jrbl',jx,top+.067,jz,.0402,.0090,'spoon',36,.0018,lms=.2)
    ux,uz=X0+.190,1.835;lathe('ut',ux,top,uz,[(0,0),(.052,0),(.0555,.003),(.0565,.010),(.0565,.128),(.0550,.1315),(.0510,.1315),(.0500,.128),(.0490,.012),(0,.012)],'crock',48,.6,35)
    for ex,ez,h,k in((ux-.010,uz+.074,.268,0),(ux-.022,uz+.004,.286,1),(ux-.006,uz-.066,.276,0)):    # two spoons and a slotted turner
        bx,bz=ux+(ux-ex)*.5,uz-(ez-uz)*.35;d=Vector((ex-bx,h-.016,ez-bz)).normalized();M=Vector((0,0,1)).rotation_difference(B(*d)).to_matrix().to_4x4();nk=Vector((bx,top+.016,bz))+d*(h-.095)
        tube('utn',[(bx,top+.016,bz),tuple(nk)],[.0052,.0062],'spoon',12,.15)
        if k:
            for a_,b_ in((-.0265,-.0125),(-.0065,.0065),(.0125,.0265)):lathe('uth',*(nk+d*.012),[(0,0),(.0068,.004),(.0072,.070),(.0050,.078),(0,.079)],'spoon',14,.15,40,sx=.42,rot=M@Matrix.Translation(Vector((0,(a_+b_)/2,0))))
            for y in(.008,.084):lathe('uth',*(nk+d*(y-.002)),[(0,0),(.0265,.002),(.0275,.010),(.0240,.015),(0,.016)],'spoon',20,.15,40,sx=.115,rot=M)
        else:lathe('uth',*(nk-d*.004),[(0,0),(.009,.003),(.0190,.018),(.0262,.042),(.0262,.060),(.0190,.082),(.0085,.093),(0,.095)],'spoon',22,.15,50,sx=.26,rot=M)
    # oak board leaning on the splashback beside the hob
    T=Matrix.Translation(B(-5.075,top+.002,Z1-.075))@rot('x',9);L=[(p[0],p[2]) for p in rrect(0,.125,.098,.125,.022)];slab('cbd',L,[],-.009,.009,'board',e=.003,lms=.5,xf=T@rot('x',-90)@Matrix.Translation(B(0,0,0)));box('cbh',-.021,.247,-.009,.021,.372,.009,'board',bev=.0055,seg=2,lms=.4,xf=T);cyl('cbo',0,.350,.0085,.0075,.0012,'rubber',18,.0002,lms=.02,rot=rot('x',90)) if 0 else None
    for q in(-4.70,-5.50):spot(q,2.42,H,.52)
