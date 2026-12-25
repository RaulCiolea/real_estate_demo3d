# second half of gen.py: ground rasters, light map of the ground, trees, lamps, cars (runs in gen.py's namespace)
NC=(30.,20.);NH=320.;NP=4096;SS=2;k,P=ras(*NC,NH,NP,SS);Z=NP*SS
win=shapely.box(NC[0]-NH-20,NC[1]-NH-20,NC[0]+NH+20,NC[1]+NH+20);clip=lambda g:g.intersection(win)
AX=math.radians(19.7);ux=np.array([math.cos(AX),math.sin(AX)]);uy=np.array([math.sin(AX),-math.cos(AX)])   # tower axes: ux along the south facade, uy away from it
LC=np.array([44.8,35.4]);Hx=lambda a,b:LC+ux*a+uy*b
loc=lambda pts:shapely.Polygon([Hx(a,b) for a,b in pts])
im=np.zeros((Z,Z,3),np.uint8);im[:]=(146,142,134)
G1=unary_union([clip(g) for s,c,g in green if g.intersects(win)]) ;PL=unary_union([clip(g) for g in plaza if g.intersects(win)])
near=[s for s in SEG if s['g'].intersects(win)];cr=clip(carr)
def grass(g,col):fill(im,P,g,col)
fill(im,P,cr.buffer(4.2),(158,153,146));fill(im,P,PL,(170,163,153));grass(G1,(92,106,56))
for s,c,g in green:
    if c in('garden','flowerbed') and g.intersects(win):grass(clip(g),(84,100,50))
foot=[s for s in near if s['k'] in('footway','path','steps','pedestrian','cycleway')]
for s in foot:
    if s.get('sc')!='crosswalk':line(im,P,s['g'],3.2 if s['k']!='pedestrian' else 5.5,(172,165,155),k)
# forecourt of the tower: paving, loop, fountain, garage ramps, parking
apron=shapely.Point(LC).buffer(33).union(loc([(-26,-40),(30,-40),(34,10),(-30,10)]));fill(im,P,apron.difference(cr.buffer(.2)).difference(G1),(166,159,149))
fill(im,P,cr.buffer(.28),(186,181,173));fill(im,P,cr,(90,90,92))
loop=shapely.Point(LC).buffer(24.6).difference(shapely.Point(LC).buffer(17.6));fill(im,P,loop.buffer(.25),(186,181,173));fill(im,P,loop,(98,97,97));fill(im,P,shapely.Point(LC).buffer(17.3),(170,164,154))
fo=shapely.Polygon([Hx(14.6*math.cos(t),2.6+12.6*math.sin(t)) for t in np.linspace(0,math.pi,40)]);fill(im,P,fo.buffer(.95),(196,190,180));fill(im,P,fo,(96,172,166))
for y0 in(-4.4,-11.2):fill(im,P,loc([(-14.5,y0-2.6),(14.5,y0-2.6),(14.5,y0+2.6),(-14.5,y0+2.6)]),(182,176,166));fill(im,P,loc([(-13.8,y0-2.1),(13.8,y0-2.1),(13.8,y0+2.1),(-13.8,y0+2.1)]),(74,74,76))
for a in(-1,1):grass(loc([(a*14.9,-14),(a*17.2,-7),(a*17.3,3),(a*15.4,1.5)]),(80,98,48))
# parking bays: along the service roads beside the theatre and around the loop
bays=[];blk=unary_union([b['g'] for b in B if b['g'].intersects(win)]);tnbb=shapely.box(93,-41,209,142)
def bay(p,d,L=5.,w=2.5):
    d=np.array(d)/math.hypot(*d);n=np.array([-d[1],d[0]]);q=[p-n*w/2,p-n*w/2+d*L,p+n*w/2+d*L,p+n*w/2];return shapely.Polygon(q),d
for i in range(26):
    t=math.radians(12+i*6.1)
    if 24<i<0:continue
    v=ux*math.cos(t)+uy*math.sin(t);q,d=bay(LC+v*25.2,v);bays.append((q,d,LC+v*27.8))
for s in near:
    if s['k']=='service' and 46<s['g'].centroid.x<112 and -5<s['g'].centroid.y<112 and s['g'].distance(shapely.Point(LC))>26:
        L=s['g'].length
        for u in np.arange(4,L-3,2.55):
            p=np.array(s['g'].interpolate(u).coords[0]);q=np.array(s['g'].interpolate(u+.5).coords[0]);t=(q-p)/max(np.hypot(*(q-p)),1e-6);n=np.array([-t[1],t[0]])
            for sd in(-1,1):
                b,d=bay(p+n*sd*3.0,n*sd)
                if b.intersection(cr).area<1.2 and not b.intersects(tnbb) and not b.intersects(blk) and not any(b.intersects(o[0]) and b.intersection(o[0]).area>.4 for o in bays[-80:]):bays.append((b,d,p+n*sd*5.6))
for b,d,c in bays:fill(im,P,b,(104,103,102))
for b,d,c in bays:
    q=np.array(b.exterior.coords);cv2.polylines(im,[P(q[:2]),P(q[2:4])],False,(206,204,198),max(1,int(.11*k)),cv2.LINE_AA,4)
# lane markings, kept clear of junctions
mk=np.zeros((Z,Z),np.uint8);cnt={}
for s in near:
    if s['k'] in RW:
        for q in(s['g'].coords[0],s['g'].coords[-1]):cnt.setdefault((round(q[0]),round(q[1])),[]).append(RW[s['k']])
def dash(g,off,w,on,offl):
    try:o=g.offset_curve(off) if off else g
    except Exception:return
    if o.is_empty:return
    for l in ([o] if o.geom_type=='LineString' else o.geoms):
        if offl==0:cv2.polylines(mk,[P(l.coords)],False,255,max(1,int(round(w*k))),cv2.LINE_AA,4);continue
        u=0
        while u<l.length:
            q=shapely.ops.substring(l,u,min(u+on,l.length))
            if q.geom_type=='LineString':cv2.polylines(mk,[P(q.coords)],False,255,max(1,int(round(w*k))),cv2.LINE_AA,4)
            u+=on+offl
ow=lambda s:s.get('ow')
def merged(cls):
    g={}
    for s in near:
        if s['k'] in cls:g.setdefault((s['k'],s.get('n'),bool(ow(s))),[]).append(s['g'])
    out=[]
    for (c,n,o),L in g.items():
        m=shapely.line_merge(shapely.MultiLineString(L),directed=o);out+=[(c,o,l) for l in ([m] if m.geom_type=='LineString' else m.geoms)]
    return out
for c,o,l in merged(('primary','secondary','tertiary','residential')):
    w=RW[c]
    if l.length<12:continue
    if c=='primary':[dash(l,q,.15,3,4.5) for q in(-3.3,0,3.3)];[dash(l,q,.14,1,0) for q in(-6.25,6.25)]
    elif c=='secondary':
        if o:[dash(l,q,.14,3,4.5) for q in(-1.7,1.7)]
        else:dash(l,-.12,.12,1,0);dash(l,.12,.12,1,0);[dash(l,q,.13,2,4) for q in(-3,3)] if 0 else None
    elif c=='tertiary':dash(l,0,.13,3,4.5)
for (x,y),ws in cnt.items():
    if len(ws)>=3:cv2.circle(mk,tuple(int(v) for v in P([(x,y)])[0]),int((max(ws)*.62+2)*k*16),0,-1,cv2.LINE_8,4)
for q in(-3.0,0,3.0):pass
[cv2.polylines(mk,[P([LC+ (ux*math.cos(t)+uy*math.sin(t))*21.1 for t in(a,a+.055)])],False,235,max(1,int(.14*k)),cv2.LINE_AA,4) for a in np.arange(-.35,3.5,.13)]
zeb=0
for s in near:
    if s['k']=='footway' and s.get('sc')=='crosswalk':
        g=s['g'];u=.4;zeb+=1
        while u<g.length-.3:
            p=np.array(g.interpolate(u).coords[0]);q=np.array(g.interpolate(min(u+.3,g.length)).coords[0]);t=(q-p)/max(np.hypot(*(q-p)),1e-6);n=np.array([-t[1],t[0]])*1.75
            if cr.contains(shapely.Point(p)):cv2.fillPoly(mk,[P([p-t*.24-n,p+t*.24-n,p+t*.24+n,p-t*.24+n])],255,cv2.LINE_AA,4)
            u+=1.0
nz=lambda n,s,sd:cv2.resize(cv2.GaussianBlur(np.random.default_rng(sd).random((n,n)).astype(np.float32),(0,0),s),(Z,Z),interpolation=cv2.INTER_CUBIC)
def norm(a):a=a-a.mean();return a/a.std()
wear=norm(nz(1024,3,1));wear2=norm(nz(512,1.2,2));m=(mk.astype(np.float32)/255)*(.80+.10*np.clip(wear2,-2,1))
F=im.astype(np.float32);F=F*(1-m[...,None])+np.array([214,212,206],np.float32)*m[...,None];del m,mk
sat=(im[...,1].astype(np.int16)-np.maximum(im[...,0],im[...,2]))>6;gs=1+np.where(sat,.060,.020)*wear+np.where(sat,.040,.016)*wear2;F*=gs[...,None];g2=norm(nz(2048,1.5,3))
F[...,0]*=np.where(sat,1+.13*wear2+.05*g2,1);F[...,1]*=np.where(sat,1+.07*wear2+.05*g2,1);F[...,2]*=np.where(sat,1-.05*wear2,1)
# manholes, patches and tyre wear on the asphalt
del wear,wear2,g2,gs,sat
rr=np.random.default_rng(3);im=np.clip(F,0,255).astype(np.uint8);del F
rs=[s for s in near if s['k'] in RW and s['k']!='pedestrian'];hot=shapely.Point(LC).buffer(27)
for s in rs:
    L=s['g'].length
    for u in rr.uniform(0,L,int(L/26)):
        p=np.array(s['g'].interpolate(u).coords[0])+rr.uniform(-1.5,1.5,2)
        if hot.contains(shapely.Point(p)):continue
        cv2.circle(im,tuple(int(v) for v in P([p])[0]),int(.36*k*16),(66,65,64),-1,cv2.LINE_AA,4)
    if rr.random()<.5 and not hot.intersects(s['g']):
        u=rr.uniform(0,L);p=np.array(s['g'].interpolate(u).coords[0]);q=np.array(s['g'].interpolate(min(L,u+rr.uniform(2,9))).coords[0]);sh=int(rr.choice([76,80,104]));cv2.line(im,tuple(int(v) for v in P([p])[0]),tuple(int(v) for v in P([q])[0]),(sh,sh,sh+1),int(rr.uniform(1,2.2)*k),cv2.LINE_AA,4)
im=cv2.resize(im,(NP,NP),interpolation=cv2.INTER_AREA);cv2.imwrite(OUT+'/near.webp',im[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,82]);cv2.imwrite(OUT+'/near_m.webp',cv2.resize(im,(2048,2048),interpolation=cv2.INTER_AREA)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,82]);print('near',os.path.getsize(OUT+'/near.webp')//1024,'KB zebra',zeb,'bays',len(bays),round(time.time()-T0,1))
# ---- far ground
FH_=1600.;FP=2048;k2,P2=ras(*NC,FH_,FP,2);fa=np.zeros((FP*2,FP*2,3),np.uint8);fa[:]=(140,136,126)
fill(fa,P2,carr.buffer(3.5),(154,149,141))
for g in wood:fill(fa,P2,g,(78,92,48))
for s,c,g in green:fill(fa,P2,g,(88,102,54))
for g in plaza:fill(fa,P2,g,(166,160,150))
fill(fa,P2,carr,(92,92,94))
q=np.random.default_rng(9);n1=cv2.resize(cv2.GaussianBlur(q.random((512,512)).astype(np.float32),(0,0),1.5),(FP*2,FP*2),interpolation=cv2.INTER_CUBIC);n1=(n1-n1.mean())/n1.std();free=np.abs(fa[...,0].astype(int)-140)<2
# back yards: patches of grass between the buildings
yard=free&(n1>.15);fa[yard]=(96,106,64);fa=np.clip(fa*(1+.05*n1[...,None]),0,255).astype(np.uint8);fa=cv2.resize(fa,(FP,FP),interpolation=cv2.INTER_AREA);cv2.imwrite(OUT+'/far.webp',fa[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,80]);print('far',os.path.getsize(OUT+'/far.webp')//1024,'KB',round(time.time()-T0,1))
# ------------------------------------------------ height map, sky visibility, lamp light
GH=800.;GP=1600;k3,P3=ras(*NC,GH,GP);hm=np.zeros((GP,GP),np.float32)
for b in sorted(B,key=lambda b:b['H']):
    if abs(b['c'][0]-NC[0])<GH+60 and abs(b['c'][1]-NC[1])<GH+60:cv2.fillPoly(hm,[P3(b['g'].exterior.coords)]+[P3(r.coords) for r in b['g'].interiors],float(b['H']),cv2.LINE_8,4)
TOW=shapely.Polygon([(9.4,102.2),(17.2,105.4),(30.4,109.9),(33.9,98.5),(38.8,93.6),(45.3,91),(49.4,90.7),(53.1,77.6),(48.2,69.7),(36.9,72.4),(24.6,65.9),(21.4,60.1),(12.5,63.6),(7,75.7),(14,90.6)]);cv2.fillPoly(hm,[P3(TOW.exterior.coords)],88.,cv2.LINE_8,4)
TNB=shapely.Polygon([(109,126),(152,142),(209,-9),(170,-32),(116,-41),(97,-6),(95,15),(139,42)]);cv2.fillPoly(hm,[P3(TNB.exterior.coords)],26.,cv2.LINE_8,4)
vis=np.zeros_like(hm);NA=20
for a in range(NA):
    t=2*math.pi*a/NA;hz=np.zeros_like(hm)
    for s in(1.5,3,5,7.5,11,16,22,30,42,58,80,110):
        M=np.float32([[1,0,-math.cos(t)*s],[0,1,-math.sin(t)*s]]);h=cv2.warpAffine(hm,M,(GP,GP),flags=cv2.INTER_LINEAR);hz=np.maximum(hz,h/s)
    vis+=1/(1+hz*hz)
vis/=NA;occm=hm>0
# spread values under the buildings so that wall lookups near the edge stay clean
def spread(a,valid,it=6):
    w=valid.astype(np.float32);v=a*w
    for r in(2,4,8,16):
        bw=cv2.blur(w,(r*2+1,)*2);bv=cv2.blur(v,(r*2+1,)*2);f=(w<=0)&(bw>1e-4);v[f]=(bv/np.maximum(bw,1e-6))[f];w[f]=1
    return v
vis=spread(vis,~occm);can=cv2.blur(hm,(45,45))
lam=[]
for s in road:
    if s['k'] in('pedestrian','track') or s['g'].distance(shapely.Point(NC))>1100:continue
    st={'primary':30,'secondary':30,'tertiary':30,'residential':34,'service':44}.get(s['k'],40);off=RW[s['k']]/2+.7;L=s['g'].length;j=0;u=st*.3
    while u<L:
        p=np.array(s['g'].interpolate(u).coords[0]);q=np.array(s['g'].interpolate(min(u+.5,L)).coords[0]);t=(q-p)/max(np.hypot(*(q-p)),1e-6);n=np.array([-t[1],t[0]])
        for sd in((1,-1) if s['k']=='primary' else ((1,) if j%2 else (-1,))):
            c=p+n*sd*off;x,y=P3([c])[0]//16
            if 0<=x<GP and 0<=y<GP and hm[y,x]>0:continue
            if any((c[0]-o[0])**2+(c[1]-o[1])**2<13**2 for o in lam[-60:]):continue
            lam.append((c[0],c[1],math.atan2(-n[1]*sd,-n[0]*sd),2 if s['k']=='primary' else 1 if s['k'] in('secondary','tertiary') else 0))
        u+=st;j+=1
for s,c,g in green:      # park lanterns along the paths
    if c=='park' and g.distance(shapely.Point(NC))<700:
        for f in SEG:
            if f['k'] in('footway','path') and f['g'].within(g):
                for u in np.arange(6,f['g'].length,22):p=f['g'].interpolate(u);lam.append((p.x+1.2,p.y+1.2,0.,3))
imp=np.zeros_like(hm)
for x,y,_,t in lam:
    a,b=P3([(x,y)])[0]//16
    if 0<=a<GP and 0<=b<GP:imp[b,a]+=(.55,.8,1.35,.5)[t]
yy,xx=np.mgrid[-48:49,-48:49];hh=8.5;ker=(hh**2/(hh*hh+xx*xx+yy*yy))**1.55;lampm=cv2.filter2D(imp,-1,ker.astype(np.float32));lampm=spread(lampm,~occm);lampm=1-np.exp(-lampm*.62)
gi=np.stack([np.clip(vis,0,1),np.clip(lampm,0,1),np.clip(can/48,0,1)],-1);gi=cv2.resize(gi,(1024,1024),interpolation=cv2.INTER_AREA);cv2.imwrite(OUT+'/gi.webp',(gi*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,90]);print('gi',os.path.getsize(OUT+'/gi.webp')//1024,'KB lamps',len(lam),round(time.time()-T0,1))
# ------------------------------------------------ trees
OH=2300.;OP=4600;k4,P4=ras(*NC,OH,OP);occ=np.zeros((OP,OP),np.uint8)
for b in B:fill(occ,P4,b['g'].buffer(1.6),255)
fill(occ,P4,TOW.buffer(3),255);fill(occ,P4,TNB.buffer(5),255);fill(occ,P4,carr.buffer(.8),200);fill(occ,P4,apron.buffer(4),160)
def free4(x,y,lim=100):
    a,b=(int((x-NC[0]+OH)*k4),int((NC[1]+OH-y)*k4));return 0<=a<OP and 0<=b<OP and occ[b,a]<lim
TR=[];hs={}
def put(x,y,kd,h,dmin):
    key=(int(x//4),int(y//4))
    for i in(-1,0,1):
        for j in(-1,0,1):
            for (a,b,d) in hs.get((key[0]+i,key[1]+j),()):
                if (a-x)**2+(b-y)**2<max(d,dmin)**2:return False
    hs.setdefault(key,[]).append((x,y,dmin));TR.append((x,y,kd,h));return True
def kind():
    x=R.random();return 0 if x<.60 else 1 if x<.84 else 2 if x<.94 else 3
for g in trees:
    if free4(g.x,g.y,220):put(g.x,g.y,kind(),R.uniform(7,14),2.5)
def scatter(g,area,hr,ks=None):
    for p in polys(g):
        x0,y0,x1,y1=p.bounds;pr=shapely.prepared.prep(p)
        for _ in range(int(p.area/area)):
            x,y=R.uniform(x0,x1),R.uniform(y0,y1)
            for t in range(6):
                if pr.contains(shapely.Point(x,y)):break
                x,y=R.uniform(x0,x1),R.uniform(y0,y1)
            else:continue
            if free4(x,y):kd=(ks or kind)();put(x,y,kd,R.uniform(*hr)*(1.15 if kd==2 else 1),3.4)
# the park in front of the tower: conifers and tall trees at the tower end, open lawn in the middle, shrubs by the paths
import shapely.prepared
tp=[g for s,c,g in green if c=='park' and abs(g.centroid.x-73)<25 and abs(g.centroid.y+35)<25];PK=tp[0] if tp else None
if PK is not None:
    for _ in range(900):
        x,y=R.uniform(28,119),R.uniform(-85,14);p=shapely.Point(x,y)
        if not PK.contains(p) or not free4(x,y,190):continue
        c=PK.centroid;v=(np.array([x,y])-np.array([c.x,c.y]));a,b=float(v@ux),float(v@uy)      # b grows to the south
        if b<-26 and R.random()<.30:put(x,y,R.choice([2,2,0,0,1]),R.uniform(8,15),4.2)
        elif b>26 and R.random()<.13:put(x,y,R.choice([0,0,1,3]),R.uniform(6,12),5.0)
        elif abs(b)<=26 and R.random()<.035:put(x,y,R.choice([3,3,0]),R.uniform(2,8),6)
for s,c,g in green:
    d=g.distance(shapely.Point(HOT))
    if d>2100 or (PK is not None and g.intersection(PK).area>.3*g.area):continue
    scatter(g,{'park':85,'garden':95,'grass':150,'flowerbed':200}.get(c,120)*(1 if d<1200 else 1.8),(6,14))
for g in wood:
    if g.geom_type!='LineString':scatter(g,70,(8,15))
for s in road:
    d=s['g'].distance(shapely.Point(HOT))
    if d>1500 or s['k'] in('service','track','unknown') and R.random()<.8:continue
    off=RW[s['k']]/2+1.9;L=s['g'].length;dens={'primary':.62,'secondary':.55,'tertiary':.5,'residential':.42}.get(s['k'],.25)
    for sd in(-1,1):
        if R.random()>dens+.15:continue
        u=R.uniform(2,9)
        while u<L-3:
            p=np.array(s['g'].interpolate(u).coords[0]);q=np.array(s['g'].interpolate(min(u+.5,L)).coords[0]);t=(q-p)/max(np.hypot(*(q-p)),1e-6);c=p+np.array([-t[1],t[0]])*sd*off
            if free4(*c,150) and math.hypot(c[0]-LC[0],c[1]-LC[1])>34:put(c[0],c[1],0 if R.random()<.7 else 1,R.uniform(6.5,12),5)
            u+=R.uniform(8,12)
yd=np.argwhere(occ[::3,::3]<1);R2=np.random.default_rng(8);R2.shuffle(yd);want=11000 if 1 else 0;n0=len(TR)
for b,a in yd[:want*4]:
    x=NC[0]-OH+a*3/k4+R2.uniform(-1,1);y=NC[1]+OH-b*3/k4+R2.uniform(-1,1);d=math.hypot(x-HOT[0],y-HOT[1])
    if d>2000 or R2.random()>(.85 if d<700 else .5):continue
    if abs(x-NC[0])<320 and abs(y-NC[1])<320 and PL.contains(shapely.Point(x,y)):continue
    if d<75:continue
    put(x,y,kind(),R.uniform(5,12.5),4.6)
    if len(TR)-n0>want:break
TR.sort(key=lambda t:math.hypot(t[0]-HOT[0],t[1]-HOT[1]));print('trees',len(TR),round(time.time()-T0,1))
# ------------------------------------------------ cars
PK_=[]   # parked: x,y,heading
for b,d,c in bays:
    if R.random()<.66:PK_.append((c[0],c[1],math.atan2(d[1],d[0])+(math.pi if R.random()<.3 else 0)))
for s in road:
    if s['k'] not in('residential','tertiary','service','living_street','unknown') or s['g'].distance(shapely.Point(HOT))>620:continue
    if s['g'].distance(shapely.Point(LC))<34:continue
    L=s['g'].length;off=RW[s['k']]/2-.6
    for sd in(-1,1):
        if R.random()<.32:continue
        u=9.
        while u<L-9:
            if R.random()<.66:
                p=np.array(s['g'].interpolate(u).coords[0]);q=np.array(s['g'].interpolate(u+.5).coords[0]);t=(q-p)/max(np.hypot(*(q-p)),1e-6);c=p+np.array([-t[1],t[0]])*sd*(off+.5)
                if free4(*c,254) and all((c[0]-o[0])**2+(c[1]-o[1])**2>4.6**2 for o in PK_[-60:]):PK_.append((c[0],c[1],math.atan2(t[1],t[0])+(math.pi if (sd>0) else 0)))
            u+=5.6
ways=[]
g={}
for s in road:
    if s['k'] in('primary','secondary','tertiary') and s['g'].distance(shapely.Point(HOT))<1150:g.setdefault((s['k'],s.get('n'),bool(ow(s))),[]).append(s['g'])
for (c,n,o),L in g.items():
    m=shapely.line_merge(shapely.MultiLineString(L),directed=o)
    for l in ([m] if m.geom_type=='LineString' else m.geoms):
        if l.length<90:continue
        lanes=[(-4.95,1),(-1.65,1),(1.65,1),(4.95,1)] if (c=='primary' and o) else [(-1.7,1),(1.7,1)] if o else [(-1.75 if c!='primary' else -3.3,1),(1.75 if c!='primary' else 3.3,-1)]
        for q,dr in lanes:
            try:z=l.offset_curve(q)
            except Exception:continue
            if z.is_empty or z.geom_type!='LineString':continue
            z=z.simplify(.25);cc=np.array(z.coords)
            if dr<0:cc=cc[::-1]
            ways.append((cc,{'primary':2,'secondary':1,'tertiary':0}[c]))
print('parked',len(PK_),'ways',len(ways),'km',round(sum(np.hypot(*np.diff(w[0],axis=0).T).sum() for w in ways)/1000,1))
sec={}
def add(n,by):
    if len(buf)%4:buf.extend(b'\0'*(-len(buf)%4))
    sec[n]=[len(buf),len(by)];buf.extend(by)
I=lambda v:np.round(np.asarray(v)*10).clip(-32767,32767).astype('<i2')
a=np.array(TR);t=np.zeros(len(a),dtype=[('x','<i2'),('z','<i2'),('k','u1'),('h','u1')]);t['x']=I(a[:,0]);t['z']=I(-a[:,1]);t['k']=a[:,2];t['h']=np.round(a[:,3]*10).clip(0,255);add('trees',t.tobytes())
a=np.array(lam);t=np.zeros(len(a),dtype=[('x','<i2'),('z','<i2'),('r','i1'),('k','u1')]);t['x']=I(a[:,0]);t['z']=I(-a[:,1]);t['r']=np.round(((a[:,2]+math.pi)%(2*math.pi)-math.pi)/math.pi*127);t['k']=a[:,3];o=np.argsort((a[:,0]-HOT[0])**2+(a[:,1]-HOT[1])**2);add('lamps',t[o].tobytes())
a=np.array(PK_);t=np.zeros(len(a),dtype=[('x','<i2'),('z','<i2'),('r','i1'),('k','u1')]);t['x']=I(a[:,0]);t['z']=I(-a[:,1]);t['r']=np.round(((a[:,2]+math.pi)%(2*math.pi)-math.pi)/math.pi*127);t['k']=[R.randrange(256) for _ in PK_];o=np.argsort((a[:,0]-HOT[0])**2+(a[:,1]-HOT[1])**2);add('parked',t[o].tobytes())
w=bytearray()
for c,kk in ways:w+=struct.pack('<HH',len(c),kk);w+=I(np.stack([c[:,0],-c[:,1]],1)).tobytes()
add('ways',bytes(w))
open(OUT+'/city.bin','wb').write(bytes(buf));fac=json.load(open(W+'/city/fac.json'))
json.dump(dict(tile=TILE,chunks=chunks,sec=sec,near=[*NC,NH],far=[*NC,FH_],gi=[*NC,GH],sty=[[f['w'],f['h']] for f in fac]),open(OUT+'/city.json','w'),separators=(',',':'));print('bin',len(buf)//1024,'KB',round(time.time()-T0,1))
