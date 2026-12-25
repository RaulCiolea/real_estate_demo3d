import pickle,numpy as np,sys,struct,json,os,re
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
WK=os.environ['RE_WORK'];os.chdir(WK+'/apt')
W=int(sys.argv[1]) if len(sys.argv)>1 else 4096
G=pickle.load(open('geo.pkl','rb'));mats=json.load(open('mats.json'))
lit=[g for g in G if g['lms']>0]
LM=np.concatenate([g['LM'] for g in lit]).astype(np.float64);VI=np.concatenate([g['VI'] for g in lit]).astype(np.int64);ob=np.concatenate([np.full(len(g['P']),i) for i,g in enumerate(lit)])
n=len(LM);k=np.stack([np.repeat(ob,3),VI.ravel(),np.round(LM.reshape(-1,2)[:,0]*2e4).astype(np.int64),np.round(LM.reshape(-1,2)[:,1]*2e4).astype(np.int64)],1)
_,inv=np.unique(k,axis=0,return_inverse=True);inv=inv.ravel();nn=inv.max()+1
tri=np.repeat(np.arange(n),3);C=coo_matrix((np.ones(n*3),(tri,n+inv)),shape=(n+nn,n+nn));nc,lab=connected_components(C,False);lab=lab[:n];_,lab=np.unique(lab,return_inverse=True);nc=lab.max()+1
lo=np.full((nc,2),1e9);hi=-lo
for c in range(3):np.minimum.at(lo,lab,LM[:,c]);np.maximum.at(hi,lab,LM[:,c])
sz=hi-lo;rot=sz[:,1]>sz[:,0];s2=np.where(rot[:,None],sz[:,::-1],sz)
print('islands',nc,'area m2',(sz[:,0]*sz[:,1]).sum())
def pack(sc):
    w=np.maximum(np.ceil(s2*sc),3).astype(int)+4   # gutter
    o=np.lexsort((-w[:,0],-w[:,1]));pos=np.zeros((nc,2),int);x=y=0;sh=0
    # skyline
    sky=[(0,0,W)]
    if w[:,0].max()>W:return None
    import bisect
    # shelf with best-fit rows
    rows=[];Y=0
    for i in o:
        a,b=w[i];best=None
        for r in rows:
            if W-r[0]>=a and r[2]>=b and (best is None or r[2]<best[2]):best=r
        if best is None:
            best=[0,Y,b];Y+=b
            if Y>W:return None
            rows.append(best)
        # stack small items vertically inside a row column
        pos[i]=(best[0],best[1])
        best[0]+=a
    return pos,w,Y
lo_,hi_=20.,400.
for _ in range(16):
    m=(lo_+hi_)/2;r=pack(m)
    if r:lo_=m;best=r
    else:hi_=m
sc=lo_;pos,w,Y=best;print('texels/m',sc,'fill',(np.prod(w-4,axis=1)).sum()/W/W)
l=LM-lo[lab][:,None,:]
l=np.where(rot[lab][:,None,None],np.stack([l[...,1],sz[lab][:,1:2]*0+l[...,0]],-1) if 0 else l[...,::-1],l)
st=np.maximum(1.,2.6/np.maximum(s2*sc,1e-6));uv=(l*sc*st[lab][:,None,:]+pos[lab][:,None,:]+2.)/W
P=np.concatenate([g['P'] for g in lit]);N=np.concatenate([g['N'] for g in lit]);U=np.concatenate([g['U'] for g in lit])
i=0
for g in lit:q=len(g['P']);g['L2']=uv[i:i+q].astype(np.float32);g['isl']=lab[i:i+q];i+=q
pickle.dump(G,open('geo2.pkl','wb'))
# ---- baker input
import cv2
avg={}
def albedo(m):
    if m in avg:return avg[m]
    d=mats[m];c=np.array(d['rgb'])/255.;c=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
    if d['tex'] and m!='art':
        t=cv2.imread(WK+'/tex/'+d['tex']);t=cv2.resize(t,(256,256),interpolation=cv2.INTER_AREA)[...,::-1]/255.;t=np.where(t<=.04045,t/12.92,((t+.055)/1.055)**2.4);c=c*t.reshape(-1,3).mean(0)
    if m=='mirror':c=np.array([.75]*3)
    if d['metal']>.9:c=c*.8
    avg[m]=np.clip(c,0,.88);return avg[m]
rec=[]
f=open('bake.bin','wb');allg=[g for g in G if g['mat'] not in('cap',)]
nt=sum(len(g['P']) for g in allg);f.write(struct.pack('<ii',nt,W))
kind={'glass':2,'railglass':2,'smoke':2,'sheer':1,'led':3,'halo':3,'bulb':3,'display':4,'spot':4,'mirror':5}
# area lights: one cluster per lamp; power in the same unit as a downlight (1.0), colour
CL={};POW={('kitchen','led'):(2.2,(1,.75,.47)),('bathroom1','halo'):(5.4,(1,.71,.39)),('bathroom2','halo'):(3.8,(1,.71,.39)),('bedroom1','bulb'):(.34,(1,.72,.44)),('bedroom2','bulb'):(.30,(1,.76,.50))}
for g in G:
    if kind.get(g['mat'])==3:
        c=g['P'].reshape(-1,3).mean(0);k=(g['room'],g['mat'],round(float(c[2]),1) if g['mat']=='bulb' else 0);g['cl']=CL.setdefault(k,len(CL))
with open('clusters.txt','w') as cf:
    for k,i in CL.items():
        P=np.concatenate([g['P'] for g in G if g.get('cl')==i]).reshape(-1,3);c=(P.min(0)+P.max(0))/2;p,col=POW[k[:2]];cf.write(f"{c[0]:.4f} {c[1]:.4f} {c[2]:.4f} {p} {col[0]} {col[1]} {col[2]}\n")
for g in allg:
    q=len(g['P']);a=np.zeros((q,32),np.float32);a[:,0:9]=g['P'].reshape(q,9);a[:,9:18]=g['N'].reshape(q,9)
    if 'L2' in g:a[:,18:24]=g['L2'].reshape(q,6)
    a[:,24:27]=albedo(g['mat']);a[:,27]=6 if g.get('grp')=='door_bedroom1' and kind.get(g['mat'],0)==0 else kind.get(g['mat'],0)   # 6: casts no shadow, because the leaf moves
    a[:,28]=g['room'].startswith('balc') or g['room']=='ext';a[:,29]=g['two'];a[:,30]='L2' in g;a[:,31]=g['cl'] if 'cl' in g else g['isl'] if 'isl' in g else -1
    f.write(a.tobytes())
f.close();print(nt,{m:np.round(v,2).tolist() for m,v in avg.items() if m in('oak','paint','sofa','walnut')})
