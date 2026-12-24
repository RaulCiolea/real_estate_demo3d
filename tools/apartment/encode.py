import numpy as np,cv2,json,sys
from math import ceil
import os;WK=os.environ['RE_WORK'];os.chdir(WK+'/apt')
W=int(round((__import__('os').path.getsize('lm_sky.f32')/12)**.5));out=os.path.dirname(os.path.abspath(__file__))+'/../../assets/light/';__import__('os').makedirs(out,exist_ok=True);meta={}
C=40.
for s in('sky','day','set','lamp'):
    a=np.fromfile(f'lm_{s}.f32',np.float32).reshape(W,W,3);a=np.maximum(a,0);nz=a.max(-1);p=float(np.percentile(nz[nz>0],99.97));meta[s]=p
    for size in((W,'h'),(2048,'m')) if W>2048 else ((W,'h'),(W//1,'m')):
        b=a if size[0]==W else cv2.resize(a,(size[0],size[0]),interpolation=cv2.INTER_AREA)
        x=np.log2(1+np.minimum(b,p)*C)/np.log2(1+p*C);x=(x*255+.5+(np.random.rand(*x.shape[:2],1).astype(np.float32)-.5)*.0).clip(0,255).astype(np.uint8)
        cv2.imwrite(f'{out}{s}_{size[1]}.webp',x[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,90 if size[1]=='h' else 88])
    print(s,p,nz[nz>0].mean())
json.dump(dict(size=W,c=C,max=meta),open(out+'meta.json','w'))
