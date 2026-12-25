"""City around the tower, from Overture Maps (OpenStreetMap contributors, ODbL).
in : RE_WORK/ov/{b,seg,land,use}.parquet      out: assets/city/{city.bin,city.json,near.webp,far.webp,gi.webp}
Frame: x east, y up, z south, metres, origin 44.4366 N 26.1019 E."""
import os,sys,math,json,random,struct,time
import numpy as np,shapely,shapely.wkb as WKB,cv2,pyarrow.parquet as pq
from shapely import STRtree
from shapely.ops import unary_union
from scipy import ndimage as ndi
W=os.environ['RE_WORK'];OV=os.environ.get('OV',W+'/ov');OUT=os.path.dirname(os.path.abspath(__file__))+'/../../assets/city';os.makedirs(OUT,exist_ok=True);T0=time.time()
LON,LAT=26.1019,44.4366;KX=111320*math.cos(math.radians(LAT));KY=111132.92-559.82*math.cos(2*math.radians(LAT))+1.175*math.cos(4*math.radians(LAT))
T=lambda b:shapely.transform(WKB.loads(b),lambda a:np.stack([(a[:,0]-LON)*KX,(a[:,1]-LAT)*KY],1))
polys=lambda g:[g] if g.geom_type=='Polygon' else [p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon']
R=random.Random(5);nr=np.random.default_rng(5);HOT=(30.,82.)
STY=['bloc','balcon','modern','deco','belle','stone','casa','sticla','banda','blank','uni'];FH=[2.8,2.85,3.3,3.4,4.2,3.9,3.7,3.6,3.4,3.2,5.0];S={n:i for i,n in enumerate(STY)}
# ------------------------------------------------ buildings
B=[]
OVR={ # hand-set neighbours, checked against photographs: index in the extract -> style, floors, roof, facade tint, roof tint
 7612:('uni',3,2,3,1),7483:('deco',10,0,2,0),7481:('modern',8,0,4,0),7474:('deco',7,0,2,0),7475:('deco',8,0,5,0),7485:('modern',10,0,1,0),7486:('modern',10,0,6,0),7494:('modern',10,0,1,0),7495:('bloc',8,0,3,0),7487:('deco',9,0,0,0),7488:('blank',3,0,1,0),
 7498:('stone',4,1,5,3),7507:('belle',4,2,7,4),7615:('uni',2,1,8,2),7614:('banda',5,0,1,0),7617:('uni',2,1,8,2),7616:('stone',2,0,1,0),8980:('uni',3,2,5,1),7480:('modern',11,0,0,0),7479:('modern',8,0,2,0),8987:('modern',6,0,6,0),9015:('sticla',8,0,0,0),7500:('belle',3,1,9,3)}
SKIP={7484,8981,7508,7509,7506,7482,7510}
for i,r in enumerate(pq.read_table(OV+'/b.parquet').to_pylist()):
    if i in SKIP or r['is_underground']:continue
    for p in polys(T(r['geometry'])):
        p=p.simplify(.35)
        if p.area<14 or not p.is_valid:continue
        c=p.centroid;d=math.hypot(c.x-HOT[0],c.y-HOT[1])
        if d>2650:continue
        q=p.minimum_rotated_rectangle.exterior.coords;a,b=sorted((math.dist(q[0],q[1]),math.dist(q[1],q[2])))
        B.append(dict(i=i,g=p,c=(c.x,c.y),d=d,A=p.area,a=a,b=b,f=r['num_floors'],h=r['height'],k=r['class'],s=r['subtype'],rs=r['roof_shape'],n=(r['names'] or {}).get('primary') if r['names'] else None))
known=[b for b in B if b['f']];kt=np.array([b['c'] for b in known]);ka=np.array([b['A'] for b in known]);kf=np.array([b['f'] for b in known])
def guess(b):
    A,el=b['A'],b['b']/max(b['a'],1)
    d2=((kt-np.array(b['c']))**2).sum(1);w=np.exp(-d2/2/90**2)*np.exp(-(np.log(ka/A))**2/1.2);loc=(w*np.minimum(kf,12)).sum()/w.sum() if w.sum()>.25 else None
    if b['k'] in('house','detached','semidetached_house','garage','service','shed','outbuilding') :return R.choice([1,2,2,2,3]) if A>70 else 1
    if A<45:return 1
    if loc and R.random()<.65:f=loc+R.uniform(-1,1)
    elif A<220:f=R.choice([1,2,2,2,3])
    elif el>2.6 and 9<b['a']<17 and A>420:f=R.choice([5,8,8,9,10,11] if b['d']>700 else [5,7,8,9,10])
    elif A<520:f=R.choice([2,3,3,4,5,6]) if b['d']<1100 else R.choice([2,2,3,4,5])
    elif A<2600:f=R.choice([4,5,6,7,8]) if b['d']<1100 else R.choice([3,4,5,5,8])
    else:f=R.choice([2,3,4,5])
    return int(max(1,min(12,round(f))))
for b in B:
    if b['k'] in('church','chapel','cathedral','synagogue'):b.update(st=S['belle'],f=2,rf=1,ft=1,rt=2,H=11.);continue
    f=int(b['f']) if b['f'] else guess(b);A,k,d=b['A'],b['k'],b['d'];core=d<1000;x=R.random();res=k in('apartments','residential',None,'dormitory')
    if b['i'] in OVR:st,f,rf,ft,rt=OVR[b['i']];st=S[st]
    else:
        if k in('office','commercial','retail') and f>=4:st=S['sticla'] if x<.45 else S['banda']
        elif k in('university','school','hospital','government','public','civic','college') and f<=5:st=S['stone'] if x<.6 else S['belle']
        elif f>=7:st=S[('modern' if x<.34 else 'deco' if x<.58 else 'bloc' if x<.8 else 'balcon')] if core else S['bloc' if x<.5 else 'balcon' if x<.86 else 'modern']
        elif f>=4:st=S[('modern' if x<.38 else 'deco' if x<.58 else 'belle' if x<.76 else 'stone' if x<.9 else 'banda')] if core else S['bloc' if x<.34 else 'balcon' if x<.55 else 'modern' if x<.85 else 'deco']
        elif A<60:st=S['blank'] if x<.6 else S['casa']
        elif A>1800:st=S['banda' if x<.6 else 'stone']
        else:st=S[('belle' if x<.42 else 'casa' if x<.86 else 'modern')] if d<1500 else S['casa' if x<.72 else 'modern']
        y=R.random();rf=1 if (st in(S['casa'],S['belle']) and y<.80) or (st==S['stone'] and y<.45) or (f<=3 and y<.55 and A<900) else 2 if st in(S['belle'],S['stone'],S['deco'],S['modern']) and f<=7 and y>.86 and A<1600 else 0
        if b['rs'] in('hipped','gabled','pyramidal'):rf=1
        elif b['rs']=='mansard':rf=2
        elif b['rs']=='flat':rf=0
        ft=R.choice([0,0,1,1,2,2,3,3,4,5,5,6,7,8,9,10,11,12,13,14,15]);rt=R.choice([0,0,1,1,2,2,3,4,4,5,6,7])
    b.update(st=st,f=f,rf=rf,ft=ft,rt=rt);b['H']=f*FH[st]
    if b['h'] and b['i'] not in OVR and 3<b['h']<95:b['H']=float(b['h']);b['f']=max(1,round(b['H']/FH[st]))
    if st==S['uni']:b['H']=f*5.0
B=[b for b in B if b['H']>1];print('buildings',len(B),round(time.time()-T0,1))
# party walls: an edge that touches a neighbour is dropped, or blank above the neighbour's roof
tree=STRtree([b['g'] for b in B]);TILE=300.;CH={}
for bi,b in enumerate(B):
    rings=[b['g'].exterior]+[r for r in b['g'].interiors if shapely.Polygon(r).area>14];b['R']=[]
    for ri,r in enumerate(rings):
        r=shapely.Polygon(r).exterior;c=np.array(r.coords)[:-1]
        ccw=shapely.LinearRing(c).is_ccw
        if ccw!=(ri==0):c=c[::-1]          # outer ring counter-clockwise (x east, y north), holes clockwise
        n=len(c);e=np.roll(c,-1,0)-c;L=np.hypot(e[:,0],e[:,1]);nx=np.stack([e[:,1],-e[:,0]],1)/np.maximum(L,1e-6)[:,None];fl=[]
        if b['d']<1700:
            m=(c+np.roll(c,-1,0))/2;pt=shapely.points(np.concatenate([m+nx*.9,c+e*.22+nx*.9,c+e*.78+nx*.9]));q=tree.query(pt,predicate='within');hh=np.zeros((3,n))
            for a,j in zip(*q):
                if j!=bi:hh[a//n,a%n]=max(hh[a//n,a%n],B[j]['H'])
            h0=hh.min(0)
            for k in range(n):fl.append(0 if h0[k]<1 or L[k]<1 else 255 if h0[k]>=b['H']-.3 else min(254,int(round(h0[k]*4))))
        else:fl=[0]*n
        b['R'].append((c,fl))
    k=(int(math.floor(b['c'][0]/TILE)),int(math.floor(b['c'][1]/TILE)));CH.setdefault(k,[]).append(b)
buf=bytearray();chunks=[]
for k,L in sorted(CH.items(),key=lambda q:math.hypot((q[0][0]+.5)*TILE-HOT[0],(q[0][1]+.5)*TILE-HOT[1])):
    o=len(buf);L.sort(key=lambda b:b['d'])
    for b in L:
        buf+=struct.pack('<BBBBBBHH',len(b['R']),b['st'],min(b['f'],40),b['rf'],b['ft'],b['rt'],int(b['H']*10),R.randrange(65536))
        for c,fl in b['R']:
            buf+=struct.pack('<H',len(c));buf+=np.round(np.stack([c[:,0],-c[:,1]],1)*10).clip(-32767,32767).astype('<i2').tobytes();buf+=bytes(fl)
        if len(buf)%2:buf+=b'\0'
    chunks.append([o,len(L),round(min(b['d'] for b in L))])
print('chunks',len(chunks),'bytes',len(buf),round(time.time()-T0,1))
# ------------------------------------------------ streets
RW=dict(primary=13.2,secondary=10.5,tertiary=8.2,residential=6.2,living_street=5.2,service=4.6,unknown=4.4,unclassified=6,pedestrian=5.,track=3.5);SEG=[]
for r in pq.read_table(OV+'/seg.parquet').to_pylist():
    if r['subtype']!='road':
        if r['subtype']=='rail' and r['class']=='tram':
            g=T(r['geometry'])
            if g.geom_type=='LineString':SEG.append(dict(g=g,k='tram',sc=None))
        continue
    fl=str(r['road_flags'] or '');
    if 'is_tunnel' in fl:continue
    g=T(r['geometry'])
    if g.geom_type=='LineString' and g.length>1:SEG.append(dict(g=g,k=r['class'],sc=r['subclass'],n=(r['names'] or {}).get('primary') if r['names'] else None,ow='backward' in str(r['access_restrictions'] or '')))
road=[s for s in SEG if s['k'] in RW]
carr=unary_union([s['g'].buffer(RW[s['k']]/2,cap_style='round',join_style='round',quad_segs=4) for s in road if s['k']!='pedestrian' and s['g'].distance(shapely.Point(HOT))<2700])
use=[(r['subtype'],r['class'],T(r['geometry'])) for r in pq.read_table(OV+'/use.parquet').to_pylist()]
green=[(s,c,g) for s,c,g in use if s in('park','managed','horticulture') and c!='dog_park'];plaza=[g for s,c,g in use if s=='pedestrian']
land=pq.read_table(OV+'/land.parquet').to_pylist();trees=[T(r['geometry']) for r in land if r['class']=='tree'];wood=[T(r['geometry']) for r in land if r['class'] in('wood','forest')]
print('streets',len(road),'green',len(green),round(time.time()-T0,1))
def ras(cx,cy,half,px,ss=1):
    k=px*ss/(2*half);return k,lambda c:np.round(np.stack([(np.asarray(c)[:,0]-cx+half)*k,(cy+half-np.asarray(c)[:,1])*k],1)*16).astype(np.int32)
def fill(im,P,g,v):
    for p in polys(g) if g.geom_type!='GeometryCollection' else [q for h in g.geoms for q in polys(h)]:
        cv2.fillPoly(im,[P(p.exterior.coords)]+[P(r.coords) for r in p.interiors],v,cv2.LINE_AA,4)
def line(im,P,g,w,v,k):
    cv2.polylines(im,[P(g.coords)],False,v,max(1,int(round(w*k))),cv2.LINE_AA,4)
allb=[b['g'] for b in B];exec(open(os.path.dirname(os.path.abspath(__file__))+'/ground.py').read())
