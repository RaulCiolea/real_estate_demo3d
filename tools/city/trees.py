import numpy as np,cv2,os,json,sys
W=os.environ['RE_WORK']+'/city/';OUT=os.path.dirname(os.path.abspath(__file__))+'/../../assets/city/';C=int(sys.argv[1])
a=np.fromfile(W+'trees.f32',np.float32).reshape(C*8,C*12,8);al=a[...,3];k=np.maximum(al,1e-4)[...,None];c=a[...,:3]/k;n=a[...,4:7]/k;n/=np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-4)
# grow colour and normal outwards so filtering never picks up the background
def fill(x,m):
    x=x*m[...,None];w=m.astype(np.float32);o=x.copy();ww=w.copy()
    for s in(1.2,3,8,20):
        b=cv2.GaussianBlur(x,(0,0),s);bw=cv2.GaussianBlur(w,(0,0),s)[...,None];f=b/np.maximum(bw,1e-5);h=(ww<.02)&(bw[...,0]>1e-4);o[h]=f[h];ww[h]=1
    return o
m=al>.04;c=fill(c,m);n=fill(n,m);A=np.clip((al-.10)/.72,0,1)
rgb=np.clip(c*2.6,0,1)**(1/2.2);img=np.dstack([rgb[...,::-1],A]);cv2.imwrite(OUT+'trees.webp',(img*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84])
nn=np.dstack([np.zeros_like(A),n[...,1]*.5+.5,n[...,0]*.5+.5]);nn=cv2.resize(nn,(C*12//2,C*8//2),interpolation=cv2.INTER_AREA);cv2.imwrite(OUT+'trees_n.webp',(np.clip(nn,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,80])
bg=np.array([.80,.74,.68]);v=rgb[...,::-1]*A[...,None]+bg*(1-A[...,None]);cv2.imwrite(W+'trees.jpg',(cv2.resize(v,(C*12//2*1,C*8//2),interpolation=cv2.INTER_AREA)*255).astype(np.uint8));print([os.path.getsize(OUT+f)//1024 for f in('trees.webp','trees_n.webp')],'KB',open(W+'trees.json').read())
