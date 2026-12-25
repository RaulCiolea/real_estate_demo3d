from lib import *
H=2.70
FOOT=[(-2.50,-5.97,2.51,-2.97),(-3.25,-5.12,2.51,-1.42),(2.30,-3.34,6.13,2.90),(-4.59,-1.42,2.34,4.17),(-6.95,1.40,-4.28,4.17),(5.30,2.43,6.13,4.43),(1.83,2.42,2.64,4.36)]
ROOMS={ # id:(rects,ceiling h)
 'living':([(-4.28,-1.07,-.72,3.90),(-2.93,-1.42,-.72,-1.07)],H),'kitchen':([(-6.70,1.68,-4.28,3.64)],2.43),
 'hall':([(-2.93,-2.97,2.31,-1.42),(-2.93,-3.65,-2.215,-2.97)],2.56),'bedroom1':([(2.51,-2.99,5.82,2.44)],H),
 'bedroom2':([(-.47,-1.20,2.07,3.15),(-.47,3.15,1.83,3.90)],H),'bathroom1':([(0,-5.67,2.24,-3.17)],2.5),'bathroom2':([(-2.21,-5.67,-.44,-3.17),(-2.56,-4.72,-2.21,-3.81)],2.5)}
OPEN=[(-1.92,-3.17,-1.08,-2.97,0,2.1,'hall'),(.52,-3.17,1.36,-2.97,0,2.1,'hall'),(2.31,-2.30,2.51,-1.50,0,2.1,'hall'),(-.36,-1.42,.44,-1.20,0,2.1,'hall'),
 (-3.45,3.90,-.95,4.17,0,2.42,'living'),(0,3.90,1.62,4.17,0,2.42,'bedroom2'),(2.95,2.44,5.15,2.90,0,2.42,'bedroom1'),
 (-3.02,-2.62,-2.93,-1.66,0,2.12,'hall'),
 (-2.10,-5.77,-1.62,-5.67,.985,1.270,'bathroom2'), # shower niche (back wall)
 (2.09,-1.36,2.51,.56,0,H,'bedroom1')]            # built-in wardrobe recess
LONG=('living','kitchen','bedroom2')     # floor boards run towards the window, elsewhere along x
SOLID=[(2.51,.56,2.80,2.44,0,H),       # bedroom 1: wall in front of the wardrobe line, towards the window
 (1.96,-5.67,2.24,-4.70,0,H),            # bathroom 1: boxed-out cistern wall
 (-2.93,-1.42,-.72,-1.18,2.56,H)]        # beam between hall and living
OUT=[('balcony1',-4.38,4.17,2.30,5.92),('balcony2',2.64,2.90,5.30,4.32)]
NOSKIRT=[('hall',-2.93,-3.65,-2.20,-3.0),('bedroom1',2.09,-1.36,2.52,.55),('kitchen',-6.7,1.68,-4.3,3.64)]
def tiles(me,T=.625):
    """lays the bathroom tiles as a tiler would: centred on every wall so that both edge cuts are as wide as possible,
    and starting from the column of the picture whose veins reach the edges, so no slice looks like a bare strip"""
    import cv2;L=cv2.imread(os.environ['RE_WORK']+'/tex/calacatta_c.ppm')[::-1,:,1].astype(np.float32);h,w=L.shape
    n=20;c=L[:h//(4*n)*(4*n),:w//(5*n)*(5*n)].reshape(4*n,h//(4*n),5*n,w//(5*n)).std((1,3))   # contrast of the veins on a grid of 3 cm, joints left out
    c[::n]=c[n-1::n]=0;c[:,::n]=c[:,n-1::n]=0
    P={};uv=me.uv_layers[0]
    for p in me.polygons:
        q=p.normal;ax=max(range(3),key=lambda i:abs(q[i]))
        if ax==2:continue
        A=[-me.vertices[i].co.y if ax==0 else me.vertices[i].co.x for i in p.vertices];P.setdefault((ax,q[ax]>0,round(me.vertices[p.vertices[0]].co[ax],3)),[]).append((min(A),max(A),p))
    last=-1
    for key in sorted(P):
        S=[]
        for a,b,p in sorted(P[key],key=lambda q:q[:2]):
            if S and a<=S[-1][1]+1e-4:S[-1][1]=max(S[-1][1],b);S[-1][2].append(p)
            else:S.append([a,b,[p]])
        for a,b,ps in S:
            W=b-a;cut=lambda f:W/2-max([d for d in (f+i*T for i in range(9)) if d<W/2-1e-4],default=-W/2)   # f: distance of the first joint from the middle
            f=max((0.,T/2),key=cut);best=None
            for k in range(5):
                x=[int((((t*T/n-W/2+(0 if f==0 else T/2))/T+k)*n)%(5*n)) for t in range(int(W/T*n))];e=6 if len(x)>12 else max(1,len(x)//2)
                s=min(c[r*n:(r+1)*n,g].mean() for r in range(4) for g in (x[:e],x[-e:]))*(.75 if k==last else 1)
                if best is None or s>best[0]:best=(s,k)
            k=last=best[1]
            for p in ps:
                for li in p.loop_indices:
                    v=me.vertices[me.loops[li].vertex_index].co;uv.data[li].uv=((((-v.y if key[0]==0 else v.x)-(a+b)/2)/T+(0 if f==0 else .5)+k)/5,v.z/2.5)
            print('tiles',key,'%.2f..%.2f'%(a,b),'edge cut %.3f'%min(cut(f),W),'column',k,'veins at the edges %.4f'%best[0])
def build():
    X=sorted({round(v,4) for r in FOOT for v in (r[0],r[2])}|{v for R,_ in ROOMS.values() for r in R for v in (r[0],r[2])}|{v for r in OPEN+SOLID for v in (r[0],r[2])}|{v for r in OUT for v in (r[1],r[3])}|{-7.3,7.3})
    Z=sorted({v for r in FOOT for v in (r[1],r[3])}|{v for R,_ in ROOMS.values() for r in R for v in (r[1],r[3])}|{v for r in OPEN+SOLID for v in (r[1],r[3])}|{v for r in OUT for v in (r[2],r[4])}|{-6.4,6.4})
    Y=sorted({-.35,-.22,0,H,2.98,3.2}|{h for _,h in ROOMS.values()}|{v for r in OPEN+SOLID for v in (r[4],r[5])})
    nx,ny,nz=len(X)-1,len(Y)-1,len(Z)-1
    cx=[(a+b)/2 for a,b in zip(X,X[1:])];cy=[(a+b)/2 for a,b in zip(Y,Y[1:])];cz=[(a+b)/2 for a,b in zip(Z,Z[1:])]
    sol=np.zeros((nx,ny,nz),bool);rm=np.full((nx,ny,nz),'',object)
    ins=lambda x,z,r:r[0]<x<r[2] and r[1]<z<r[3]
    for i,x in enumerate(cx):
        for k,z in enumerate(cz):
            foot=any(ins(x,z,r) for r in FOOT);bal=next((o[0] for o in OUT if ins(x,z,o[1:])),None)
            for j,y in enumerate(cy):
                if y<-.22 or y>2.98:continue
                s=foot or (bal and not foot and (y<0 or y>H));r=''
                if foot and 0<y<H:
                    for n,(R,h) in ROOMS.items():
                        if any(ins(x,z,q) for q in R) and y<h:s=False;r=n
                    for q in SOLID:
                        if ins(x,z,q) and q[4]<y<q[5]:s=True
                    for q in OPEN:
                        if ins(x,z,q) and q[4]<y<q[5]:s=False;r=q[6]
                elif bal and not foot and 0<y<H:r=bal
                sol[i,j,k]=s;rm[i,j,k]=r
    # faces between solid and empty
    F={}
    def add(key,a,b,cell):F.setdefault(key,{})[(a,b)]=cell
    dims=(nx,ny,nz);L=(X,Y,Z)
    for ax in range(3):
        u,v=[(2,1),(0,2),(0,1)][ax]
        for idx in np.ndindex(*dims):
            if not sol[idx]:continue
            for sgn in (-1,1):
                nb=list(idx);nb[ax]+=sgn
                if not(0<=nb[ax]<dims[ax]) or sol[tuple(nb)]:continue
                r=rm[tuple(nb)];plane=idx[ax]+(sgn>0)
                if r=='' :
                    m,room,kind='stucco','ext','ext'
                    if ax==1:m,kind='cap',('extb' if sgn<0 else 'extt')
                else:
                    room=r;kind='in'
                    if ax==1 and sgn>0:m={'bathroom1':'terrazzo','bathroom2':'terrazzo','balcony1':'balcony','balcony2':'balcony'}.get(r,'oak') if Y[plane]==0 else 'paint'
                    elif ax==1:m='stucco' if r.startswith('balc') else ('ceil');kind='ceil' if m=='ceil' else 'bceil'
                    else:m='calacatta' if r.startswith('bath') else 'stucco' if r.startswith('balc') else 'paint'
                    if ax!=1 and r=='kitchen' and False:pass
                F.setdefault((ax,sgn,plane,m,room,kind),set()).add((idx[u],idx[v]))
    whole={}
    for (ax,sgn,pl,m,room,kind),cells in F.items():
        u,v=[(2,1),(0,2),(0,1)][ax]
        for a,b in sorted(cells):
            P=[]
            for s,t in ((L[u][a],L[v][b]),(L[u][a+1],L[v][b]),(L[u][a+1],L[v][b+1]),(L[u][a],L[v][b+1])):
                p=[0,0,0];p[ax]=L[ax][pl];p[u]=s;p[v]=t;P.append(tuple(p))
            if (Vector(P[1])-Vector(P[0])).cross(Vector(P[2])-Vector(P[0]))[ax]*sgn<0:P=P[::-1]
            whole.setdefault((room,m,kind),[]).append(P)
    parts={}
    for (ax,sgn,pl,m,room,kind),cells in F.items():
        u,v=[(2,1),(0,2),(0,1)][ax];cells=set(cells)
        while cells:
            a,b=min(cells);a1=a
            while (a1+1,b) in cells:a1+=1
            b1=b
            while all((q,b1+1) in cells for q in range(a,a1+1)):b1+=1
            for q in range(a,a1+1):
                for w in range(b,b1+1):cells.discard((q,w))
            U0,U1,V0,V1=L[u][a],L[u][a1+1],L[v][b],L[v][b1+1];P=[]
            for s,t in ((U0,V0),(U1,V0),(U1,V1),(U0,V1)):
                p=[0,0,0];p[ax]=L[ax][pl];p[u]=s;p[v]=t;P.append(p)
            nn=(Vector(P[1])-Vector(P[0])).cross(Vector(P[2])-Vector(P[0]))
            if nn[ax]*sgn<0:P=P[::-1]
            parts.setdefault((room,m,kind),[]).append(P)
    objs=[]
    for (room,m,kind),qs in whole.items():
        me=bpy.data.meshes.new('shell');vs=[];fs=[];ix={}
        for q in qs:
            f=[]
            for p in q:
                k=tuple(round(c,4) for c in p)
                if k not in ix:ix[k]=len(vs);vs.append(tuple(B(*p)))
                f.append(ix[k])
            fs.append(tuple(f))
        me.from_pydata(vs,[],fs);me.update();boxuv(me,MATS[m]['tile'],grain='h' if m=='oak' and room in LONG else None)
        if m=='calacatta':tiles(me)
        if room=='ext' and kind=='extt':continue
        lm=.35 if room=='ext' else (.8 if kind in('ceil','bceil') else 1.25 if m in('oak','terrazzo') else 1.)
        o=obj(f'{kind}_{room}_{m}',me,m,lm,room);o['grp']={'ceil':'ceiling','bceil':'ceiling','extb':'ext','ext':'ext'}.get(kind,'base');objs.append(o)
    # wall caps for the doll-house view
    capq=[]
    j=max(j for j in range(ny) if Y[j]<H-1e-6)
    for i in range(nx):
        for k in range(nz):
            x,z=cx[i],cz[k]
            if any(ins(x,z,r) for r in FOOT) and not any(ins(x,z,q) for R,_ in ROOMS.values() for q in R) or any(ins(x,z,q) for q in SOLID[:2]):capq.append((X[i],Z[k],X[i+1],Z[k+1]))
    vs=[];fs=[]
    for a,b,c,d in capq:n=len(vs);vs+=[tuple(B(*p)) for p in ((a,H-.004,b),(a,H-.004,d),(c,H-.004,d),(c,H-.004,b))];fs.append((n,n+1,n+2,n+3))
    me=bpy.data.meshes.new('caps');me.from_pydata(vs,[],fs);boxuv(me,(1,1));o=obj('caps',me,'cap',0,'ext');o['grp']='caps'
    # skirting along painted walls that touch the floor
    for (room,m,kind),qs in list(parts.items()):
        if m!='paint' or room not in('living','hall','bedroom1','bedroom2'):continue
        ROOM[0]=room;n=0
        for q in qs:
            ys=[p[1] for p in q]
            if min(ys)!=0 or max(ys)==0:continue
            xs=[p[0] for p in q];zs=[p[2] for p in q];nn=(Vector(q[1])-Vector(q[0])).cross(Vector(q[2])-Vector(q[0]));t=.012
            x0,x1,z0,z1=min(xs),max(xs),min(zs),max(zs)
            if any(abs((x0+x1)/2-(o[0]+o[2])/2)<(o[2]-o[0])/2+.001 and abs((z0+z1)/2-(o[1]+o[3])/2)<(o[3]-o[1])/2+.001 for o in OPEN):continue
            if any(r==room and a-.02<=(x0+x1)/2<=c+.02 and b-.02<=(z0+z1)/2<=d+.02 for r,a,b,c,d in NOSKIRT):continue
            if x1-x0<1e-6:x0,x1=(x0,x0+t) if nn[0]>0 else (x0-t,x0)
            else:z0,z1=(z0,z0+t) if nn[2]>0 else (z0-t,z0)
            box(f'skirt_{room}_{n}',x0,0,z0,x1,.092,z1,'trim',bev=.003,lms=.5);n+=1
    # colliders (2d) : solid cells at y~1
    jj=next(j for j in range(ny) if Y[j]<=1.0<Y[j+1]);col=[]
    for i in range(nx):
        for k in range(nz):
            if sol[i,jj,k]:col.append([X[i],Z[k],X[i+1],Z[k+1]])
    return col
