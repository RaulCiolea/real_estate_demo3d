"""Roof layers for the atlas (bitumen, standing seam sheet, tiles, gravel) and the final webp files."""
import cv2,numpy as np,os
W=os.environ['RE_WORK']+'/city/';OUT=os.path.dirname(os.path.abspath(__file__))+'/../../assets/city/';S=256;r=np.random.default_rng(4)
def ns(sig,sd):
    a=np.random.default_rng(sd).random((S,S)).astype(np.float32);b=np.tile(a,(3,3));b=cv2.GaussianBlur(b,(0,0),sig)[S:2*S,S:2*S];return (b-b.mean())/b.std()
Y,X=np.mgrid[0:S,0:S].astype(np.float32);u=X/S;v=Y/S
def nrm(h,k):
    H=np.tile(h,(3,3));gx=cv2.Sobel(H,cv2.CV_32F,1,0,ksize=3)[S:2*S,S:2*S]*k;gy=cv2.Sobel(H,cv2.CV_32F,0,1,ksize=3)[S:2*S,S:2*S]*k;l=np.sqrt(gx*gx+gy*gy+1);return np.stack([-gx/l*.5+.5,gy/l*.5+.5,np.zeros_like(h)],-1)
T=[]
# bitumen sheets 1 m wide, patched
c=np.full((S,S,3),(138,136,133),np.float32);st=np.floor(u*9);c*=(1+.022*np.random.default_rng(2).normal(size=9)[st.astype(int)%9])[...,None];seam=np.abs((u*9)%1-.02)<.035;h=ns(9,1)*.3+ns(1,5)*.12;c*=(1+.022*ns(14,3)+.016*ns(4,4)+.03*ns(.8,6))[...,None];c[seam]*=.84
for i in range(5):
    x,y,a,b=r.integers(0,S-60),r.integers(0,S-60),r.integers(18,56),r.integers(12,44);c[y:y+b,x:x+a]*=r.choice([.93,1.04,.95])
T.append((c,nrm(h,.25)))
# standing seam sheet: seams run down the slope
c=np.full((S,S,3),(152,155,158),np.float32);k=np.floor(u*10).astype(int)%10;row=np.floor(v*3+.5*(k%2)).astype(int);c*=(1+.013*np.random.default_rng(3).normal(size=(10,5))[k,row])[...,None];fx=(u*10)%1;ridge=np.exp(-((fx-.5)/.055)**2);cr=np.abs((v*3+.5*(k%2))%1-.02)<.014;c*=(1-.012*ns(12,7)-.012*np.abs(ns(3,8)))[...,None];c*=(1-.20*np.exp(-((fx-.60)/.06)**2)+.10*ridge)[...,None];c[cr]*=.86;T.append((c,nrm(ridge*3+ns(6,9)*.10,.55)))
# clay tiles
c=np.full((S,S,3),(176,120,94),np.float32);ro=np.floor(v*18);of=(ro%2)*.5;tx=(u*26+of)%1;ty=(v*18)%1;ti=(np.floor(u*26+of).astype(int)%26,ro.astype(int)%18);c*=(1+.13*np.random.default_rng(5).normal(size=(26,18))[ti])[...,None];bul=np.sin(np.pi*tx);c*=(.80+.24*bul)[...,None]*(1-.36*(ty>.86))[...,None];c*=(1-.10*np.maximum(ns(10,11),0))[...,None];T.append((c,nrm(bul*1.6+(1-ty)*1.5,.6)))
# gravel / concrete
c=np.full((S,S,3),(168,165,159),np.float32);c*=(1+.02*ns(16,12)+.02*ns(3,13)+.06*ns(.7,14))[...,None];T.append((c,nrm(ns(.8,15)*.6,.3)))
A=cv2.imread(W+'fac_a.png');N=cv2.imread(W+'fac_n.png')
for i,(c,n) in enumerate(T):
    q=44+i;y,x=divmod(q,8);A[y*S:(y+1)*S,x*S:(x+1)*S]=np.clip(c,0,255)[...,::-1].astype(np.uint8);N[y*S:(y+1)*S,x*S:(x+1)*S]=np.clip(n*255+.5,0,255)[...,::-1].astype(np.uint8)
cv2.imwrite(OUT+'fac_a.webp',A,[cv2.IMWRITE_WEBP_QUALITY,84]);cv2.imwrite(OUT+'fac_n.webp',N,[cv2.IMWRITE_WEBP_QUALITY,86]);print([os.path.getsize(OUT+f)//1024 for f in('fac_a.webp','fac_n.webp')],'KB')
