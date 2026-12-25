import numpy as np,cv2,os,json
W=os.environ['RE_WORK']+'/city/';OUT=os.path.dirname(os.path.abspath(__file__))+'/../../assets/city/';M={}
P=[]
for n,mx in(('noon',9.),('set',14.),('night',.5)):
    a=np.fromfile(W+n+'.f32',np.float32).reshape(-1,3);H=int((len(a)/4)**.5+.5);a=a.reshape(H,H*4,3);a=np.clip(a,0,mx);C=8. if n!='night' else 80.;M[n]=[mx,C];x=np.log2(1+a*C)/np.log2(1+mx*C);x=cv2.GaussianBlur(np.concatenate([x[:,-8:],x,x[:,:8]],1),(0,0),.6)[:,8:-8];cv2.imwrite(OUT+f'sky_{n}.webp',(x[::-1]*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,90]);cv2.imwrite(OUT+f'sky_{n}_m.webp',(cv2.resize(x,(2048,512),interpolation=cv2.INTER_AREA)[::-1]*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,90]);print(n,a.mean((0,1)),a.max(),os.path.getsize(OUT+f'sky_{n}.webp')//1024,'KB')
    e=cv2.resize(a,(2048,512))*{'noon':.26,'set':.34,'night':9.}[n];t=1-np.exp(-e*1.15);P.append((np.clip(t[::-1],0,1)**(1/2.2)*255).astype(np.uint8)[...,::-1])

# ambient light: second order spherical harmonics of each dome, lower half filled with light bounced off the ground
def sh(a,Eg):
    H,Wd,_=a.shape;v=(np.arange(H)+.5)/H;el=np.pi/2*(.30*v+.70*v*v);de=np.pi/2*(.30+1.4*v)/H;az=(np.arange(Wd)+.5)/Wd*2*np.pi;E,A=np.meshgrid(el,az,indexing='ij');d=np.stack([np.sin(A)*np.cos(E),np.sin(E),-np.cos(A)*np.cos(E)],-1);w=(np.cos(el)*de*2*np.pi/Wd)[:,None]*np.ones((1,Wd))
    def Y(d):
        x,y,z=d[...,0],d[...,1],d[...,2];return np.stack([.282095*np.ones_like(x),.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*z*z-1),1.092548*x*z,.546274*(x*x-y*y)],-1)
    up=np.einsum('ij,ijk->k',w*np.sin(E),a)/np.pi;c=np.einsum('ij,ijn,ijk->nk',w,Y(d),a);g=d.copy();g[...,1]*=-1;gr=(up+Eg)*np.array([.17,.165,.15]);c+=np.einsum('ij,ijn->n',w,Y(g))[:,None]*gr[None]
    A_=np.array([np.pi]+[2.094395]*3+[.785398]*5)/np.pi;return (c*A_[:,None]),up
SUN=dict(noon=(np.array([17.66,14.53,13.49])*np.array([.90,.87,.80])/np.pi,.508),set=(np.array([18.,9.4,4.3])/np.pi,.2756),night=(np.zeros(3),0));Q={}
SHADE=dict(set=[.66,.66,.68])  # deeper shadows in the golden hour, as a camera exposed for the sunlit side shows them
for n in('noon','set','night'):
    a=np.fromfile(W+n+'.f32',np.float32);H=int((len(a)/12)**.5+.5);a=np.clip(a.reshape(H,H*4,3),0,M[n][0]);s,ny=SUN[n];c,up=sh(a.astype(np.float64),s*ny);c=c*np.array(SHADE.get(n,[1,1,1]));Q[n]=dict(k=M[n],sun=[round(float(x),4) for x in s],up=[round(float(x),4) for x in up],sh=[round(float(x),5) for x in c.ravel()])
json.dump(Q,open(os.path.dirname(OUT[:-1])+'/../src/sky.json','w'),separators=(',',':'));print({n:q['up'] for n,q in Q.items()})
cv2.imwrite(W+'sky.jpg',cv2.resize(np.concatenate(P),(1536,1152)))
