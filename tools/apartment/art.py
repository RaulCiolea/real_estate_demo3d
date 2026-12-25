# original artwork for the frames (drawn from scratch, in the spirit of the reference photos)
import os,math,random,numpy as np
from PIL import Image,ImageDraw,ImageFilter
WK=os.environ['RE_WORK'];Wd,Hd,SS=3072,2048,2
rng=np.random.default_rng(7)
def noise(w,h,s,seed=0):
    r=np.random.default_rng(seed);a=np.zeros((h,w),np.float32);k=1.
    for o in range(5):
        n=max(2,int(s*2**o));g=Image.fromarray((r.random((max(2,int(n*h/w)),n))*255).astype(np.uint8)).resize((w,h),Image.BICUBIC);a+=k*(np.asarray(g,np.float32)/255-.5);k*=.55
    return a
class Tile:
    def __init__(s,w,h,bg,seed=0,tex=.035):
        s.w,s.h=w*SS,h*SS;s.im=np.ones((s.h,s.w,3),np.float32)*np.array(bg,np.float32)/255;s.im*=(1+tex*noise(s.w,s.h,6,seed))[...,None]
    def mask(s,f,soft=.7):
        m=Image.new('L',(s.w,s.h),0);f(ImageDraw.Draw(m));return np.asarray(m.filter(ImageFilter.GaussianBlur(soft)),np.float32)/255
    def fill(s,f,col,seed=1,tex=.12,a=1.,hatch=0,soft=.7):
        m=s.mask(f,soft)*a;c=np.ones_like(s.im)*np.array(col,np.float32)/255;c*=(1+tex*noise(s.w,s.h,9,seed)+tex*.5*noise(s.w,s.h,70,seed+5))[...,None]
        if hatch:
            y=np.arange(s.h)[:,None]+6*noise(s.w,s.h,5,seed+9)*SS;t=.5+.5*np.sin(y*2*np.pi/(hatch*SS));t=(t>.42+.5*noise(s.w,s.h,40,seed+11)).astype(np.float32);m=m*(.25+.75*t)
        s.im=s.im*(1-m[...,None])+c*m[...,None]
    def pt(s,P):return [(x*s.w,y*s.h) for x,y in P]
    def poly(s,P,col,**k):s.fill(lambda d:d.polygon(s.pt(P),fill=255),col,**k)
    def ell(s,cx,cy,rx,ry,col,**k):s.fill(lambda d:d.ellipse([(cx-rx)*s.w,cy*s.h-ry*s.w,(cx+rx)*s.w,cy*s.h+ry*s.w],fill=255),col,**k)
    def curve(s,P,col,w=2.,a=1.,taper=True,seed=0):
        r=random.Random(seed);n=len(P);Q=[]
        for i in range(n-1):
            g=lambda j:np.array(P[min(max(j,0),n-1)],float);p0,p1,p2,p3=g(i-1),g(i),g(i+1),g(i+2)
            for t in np.linspace(0,1,14,endpoint=False):Q.append(.5*((2*p1)+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3))
        Q.append(np.array(P[-1],float));N=len(Q)
        def f(d):
            for i in range(N-1):
                t=i/N;ww=w*SS*((.35+.65*math.sin(math.pi*min(1,t*1.1+.05))) if taper else 1)*(.75+.5*r.random());a,b=Q[i],Q[i+1];d.line([a[0]*s.w,a[1]*s.h,b[0]*s.w,b[1]*s.h],fill=255,width=max(1,int(ww)))
        s.fill(f,col,seed=seed,a=a,soft=.9)
    def out(s,w,h):return Image.fromarray((np.clip(s.im,0,1)*255).astype(np.uint8)).resize((w,h),Image.LANCZOS)
A=Image.new('RGB',(Wd,Hd),(240,236,228));INK=(38,38,39);SAND=(214,202,186);GREY=(168,163,155);PAPER=(236,231,222)
W,H=768,1075
# living left: two overlapping ellipses, charcoal over concrete
t=Tile(W,H,(224,214,200),1);t.ell(.50,.64,.29,.335,(172,163,150),seed=3,tex=.35,hatch=7);t.ell(.50,.42,.355,.355,INK,seed=4,tex=.5)
def cres(d):
    d.ellipse([(.50-.29)*t.w,.64*t.h-.335*t.w,(.50+.29)*t.w,.64*t.h+.335*t.w],fill=255);d.rectangle([0,0,t.w,.0*t.h],fill=0)
m1=t.mask(cres);m2=t.mask(lambda d:d.ellipse([(.50-.355)*t.w,.42*t.h-.355*t.w,(.50+.355)*t.w,.42*t.h+.355*t.w],fill=255));xx=np.linspace(0,1,t.w)[None,:];m=(m1*m2*(xx>.52))[...,None];t.im=t.im*(1-m)+m*np.array([186,177,164])/255*(1+.2*noise(t.w,t.h,60,8))[...,None]
A.paste(t.out(W,H),(0,0))
# living right: disc, hatched bowl, arch
t=Tile(W,H,(226,217,204),2);t.ell(.50,.175,.125,.125,INK,seed=5,tex=.4)
t.fill(lambda d:d.pieslice([.26*t.w,.355*t.h-.24*t.w,.74*t.w,.355*t.h+.24*t.w],0,180,fill=255),(120,113,104),seed=6,tex=.3,hatch=9)
def arch(d):
    d.pieslice([.20*t.w,.70*t.h-.30*t.w,.80*t.w,.70*t.h+.30*t.w],180,360,fill=255);d.rectangle([.20*t.w,.70*t.h,.80*t.w,.88*t.h],fill=255);d.pieslice([.335*t.w,.70*t.h-.165*t.w,.665*t.w,.70*t.h+.165*t.w],180,360,fill=0);d.rectangle([.335*t.w,.70*t.h,.665*t.w,.90*t.h],fill=0)
t.fill(arch,(52,51,51),seed=7,tex=.4);t.ell(.50,.775,.085,.115,(150,142,131),seed=9,tex=.3,hatch=8);A.paste(t.out(W,H),(W,0))
# bedroom pair: collage of torn paper
t=Tile(W,H,(231,228,224),3);t.poly([(.12,0),(.72,0),(.70,.18),(.60,.27),(.58,.42),(.42,.47),(.24,.46),(.20,.30),(.13,.16)],(186,180,174),seed=12,tex=.22);t.poly([(.72,0),(1,0),(1,.30),(.90,.20),(.69,.14)],(30,31,33),seed=13,tex=.4);t.poly([(.30,.47),(.43,.47),(.41,.60),(.42,.70),(.32,.71),(.33,.58)],(18,18,19),seed=14,tex=.3);t.poly([(.55,.70),(.60,.72),(.38,.99),(.32,.99)],(26,26,27),seed=15,tex=.3);t.poly([(.58,.42),(1,.52),(1,1),(.90,1),(.84,.80),(.66,.60)],(222,218,213),seed=16,tex=.2);A.paste(t.out(W,H),(2*W,0))
t=Tile(W,H,(232,230,227),4);t.poly([(0,.0),(.14,0),(.08,.14),(.04,.26),(0,.28)],(34,34,36),seed=17,tex=.4);t.poly([(.14,0),(.66,.05),(.52,.24),(.44,.44),(.26,.66),(.14,.50),(.06,.28)],(176,171,167),seed=18,tex=.22);t.poly([(.60,.32),(.63,.30),(1,.49),(1,.53)],(28,28,29),seed=19,tex=.3);t.poly([(.56,.45),(.68,.42),(.73,.60),(.60,.66)],(96,116,138),seed=20,tex=.3);t.poly([(.70,.90),(.80,.80),(1,.76),(1,1),(.68,1)],(52,50,50),seed=21,tex=.4);t.poly([(.02,.74),(.20,.70),(.26,.90),(.16,1),(.02,1)],(206,200,193),seed=22,tex=.2);A.paste(t.out(W,H),(3*W,0))
# gallery: 16 ink and charcoal studies, painted bristle by bristle with a drying brush
import cv2
w,h=384,486;K=3;PW,PH=w*K//2,h*K//2
def spline(P,n=26):
    m=len(P);Q=[]
    for i in range(m-1):
        g=lambda j:np.array(P[min(max(j,0),m-1)],float);p0,p1,p2,p3=g(i-1),g(i),g(i+1),g(i+2)
        for t in np.linspace(0,1,n,endpoint=False):Q.append(.5*((2*p1)+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3))
    return np.array(Q+[np.array(P[-1],float)])
class Ink:
    def __init__(s,seed):s.r=np.random.default_rng(seed);s.seed=seed;s.d=np.zeros((PH,PW),np.float32)
    def add(s,m):s.d=1-(1-s.d)*(1-np.clip(m,0,1))
    def brush(s,P,wd,dry=.5,a=.9,taper=(.25,.5)):
        """one loaded brush stroke: P in page units, wd width in page widths, dry 0 wet .. 1 almost empty"""
        Q=spline(P)*[PW,PH];N=len(Q);T=np.gradient(Q,axis=0);T/=np.linalg.norm(T,axis=1)[:,None]+1e-6;Nn=np.stack([-T[:,1],T[:,0]],1);u=np.linspace(0,1,N);W=wd*PW/2
        prof=np.minimum(1,.25+u/max(taper[0],1e-3))*np.minimum(1,.12+(1-u)/max(taper[1],1e-3));nb=max(2,int(W*2/1.15));m=np.zeros((PH,PW),np.uint8)
        load=np.interp(np.linspace(0,1,nb),np.linspace(0,1,max(3,nb//5)),s.r.random(max(3,nb//5)))*.65+s.r.random(nb)*.35
        for j in range(nb):
            t=2*(j+.5)/nb-1;w1=np.interp(u,np.linspace(0,1,14),s.r.normal(0,1,14))*.10+np.interp(u,np.linspace(0,1,40),s.r.random(40))*.30
            ink=load[j]+.55-dry*(.35+.9*u)-.25*abs(t)**3-w1;X=(Q+Nn*(t*W*prof)[:,None]*(1+.06*np.sin(u*9+j*.3))[:,None]);on=ink>0
            for i in range(N-1):
                if on[i]:cv2.line(m,(int(X[i,0]*16),int(X[i,1]*16)),(int(X[i+1,0]*16),int(X[i+1,1]*16)),int(min(255,90+330*ink[i])),1 if W<3 else 2,cv2.LINE_AA,4)
        s.add(cv2.GaussianBlur(m,(0,0),.7).astype(np.float32)/255*a)
    def line(s,P,wd=1.4,a=.8):
        Q=spline(P)*[PW,PH];m=np.zeros((PH,PW),np.uint8);N=len(Q);k=np.interp(np.linspace(0,1,N),np.linspace(0,1,9),s.r.uniform(.45,1.15,9))
        for i in range(N-1):cv2.line(m,(int(Q[i,0]*16),int(Q[i,1]*16)),(int(Q[i+1,0]*16),int(Q[i+1,1]*16)),int(255*min(1,k[i])),max(1,int(round(wd*k[i]*1.4))),cv2.LINE_AA,4)
        s.add(cv2.GaussianBlur(m,(0,0),.55).astype(np.float32)/255*a)
    def wash(s,cx,cy,rx,ry,a=.4,ang=0,rough=.5,edge=.35,k=0):
        """pool of thinned ink: cloudy inside, darker where it dried at the rim"""
        y,x=np.mgrid[0:PH,0:PW];X=x/PW-cx;Y=(y/PH-cy);c,q=math.cos(ang),math.sin(ang);d=np.sqrt(((X*c+Y*q)/rx)**2+((-X*q+Y*c)/ry)**2)+rough*noise(PW,PH,4,s.seed*7+k)+rough*.35*noise(PW,PH,22,s.seed*7+k+1)
        m=1/(1+np.exp((d-1)*28));cl=.55+.8*noise(PW,PH,5,s.seed*7+k+2)+.25*noise(PW,PH,60,s.seed*7+k+3);s.add(np.clip(m*(a*cl+edge*a*np.exp(-((d-.97)/.045)**2)),0,.97))
    def drops(s,n,x0,y0,x1,y1,r=2.2,a=.9):
        m=np.zeros((PH,PW),np.uint8)
        for _ in range(n):cv2.circle(m,(int(s.r.uniform(x0,x1)*PW*16),int(s.r.uniform(y0,y1)*PH*16)),int(r*16*s.r.random()**3+8),255,-1,cv2.LINE_AA,4)
        s.add(m.astype(np.float32)/255*a)
    def out(s,paper=(237,233,226),ink=(27,27,29)):
        g=noise(PW,PH,90,s.seed+3)*.05+noise(PW,PH,7,s.seed+4)*.035;d=np.clip(s.d*(1+.9*noise(PW,PH,120,s.seed+5)*(s.d<.8)),0,1)[...,None]
        im=np.array(paper,np.float32)/255*(1+g[...,None])*(1-d)+np.array(ink,np.float32)/255*d;return Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)).resize((w,h),Image.LANCZOS)
ASPECT={0:1.89,1:.63,2:.79,3:.63,4:1.46,5:.99,6:.81,7:1.55,8:1.11,9:1.65,11:1.65,12:.81,13:.99}   # width : height of the opening in the frame where the study hangs (bedrooms.py)
def study(k):
    global PW,PH;q=ASPECT.get(k,w/h);PH=round(math.sqrt(w*h/q)*K/2);PW=round(PH*q)   # drawn undistorted, then squeezed into its cell
    I=Ink(300+k);r=random.Random(900+k);u=r.uniform;n=k%8;v=k//8
    if n==0:    # hanging branch, leaves as single dabs
        P=[(.08,.30+.1*v),(.34,.36),(.62,.33+.08*v),(.93,.44)];Q=spline(P);I.brush(P,.018,.25,.95,(.1,.8))
        for i in range(19+6*v):
            p=Q[int(u(.06,.98)*(len(Q)-1))];s_=u(.05,.11);an=u(.9,2.2);I.brush([tuple(p),(p[0]+s_*.5*math.cos(an)+.01,p[1]+s_*.45*math.sin(an)),(p[0]+s_*math.cos(an),p[1]+s_*.8*math.sin(an))],u(.012,.026),u(.15,.55),u(.6,.95),(.35,.7))
        I.drops(16,.1,.25,.9,.7,1.8)
    elif n==1:  # bent figure in five sweeping strokes
        I.brush([(.24,.86),(.20,.55),(.36,.26),(.60,.20),(.74,.34)],.15,.62,.82);I.brush([(.70,.30),(.62,.48),(.72,.66),(.62,.90)],.105,.70,.85);I.brush([(.34,.42),(.48,.58),(.44,.88)],.06,.55,.8)
        I.wash(.50,.88,.34,.05,.62,0,.35,.3);[I.line([(u(.2,.4),u(.2,.5)),(u(.4,.7),u(.3,.6)),(u(.5,.8),u(.6,.95))],1.2,.7) for _ in range(5)]
    elif n==2:  # charcoal: a dark mass opened by one pale curve
        I.wash(.22,.50,.44,.62,.92,.15,.45,.2);I.wash(.86,.80,.30,.36,.70,-.3,.5,.2,20)
        for i in range(7):q=i*.045;I.brush([(.62-q,-.02),(.42-q*.7,.26),(.60-q*.4,.55),(.46-q,1.02)],.055,.78,.75)
        y,x=np.mgrid[0:PH,0:PW];c=.50+.12*np.sin(y/PH*5.2+.6);I.d*=1-.86*np.exp(-((x/PW-c)/.060)**2)
    elif n==3:  # mountain drawn with the side of a dry brush
        R=[(.05,.72),(.20,.55),(.34,.60),(.47,.34),(.58,.42),(.70,.30),(.82,.50),(.96,.68)];I.line(R,1.8,.9)
        for i in range(30):
            q=u(.06,.94);yy=np.interp(q,[p[0] for p in R],[p[1] for p in R]);l=u(.05,.20);I.brush([(q,yy+.004),(q+u(-.03,.05),yy+l*.5),(q+u(-.02,.10),yy+l)],u(.010,.040),u(.55,.95),u(.5,.95),(.1,.8))
        I.wash(.50,.80,.46,.045,.30,0,.6,.2)
    elif n==4:  # one line that keeps turning
        P=[(u(.22,.78),u(.10,.90)) for _ in range(9)];I.brush([(.36,.12),(.70,.22),(.52,.50),(.26,.62),(.40,.88),(.72,.80),(.66,.46),(.34,.30)] if v else [(.62,.10),(.32,.24),(.42,.52),(.72,.40),(.66,.72),(.30,.84),(.46,.94)],.020,.12,.95,(.05,.3));I.line(P,1.3,.75);I.line([(p[0]*.9+.06,p[1]*.94+.02) for p in P[::-1]],1.1,.6)
        I.wash(.62 if v else .40,.30 if v else .74,.085,.055,.95,.5,.5,.1);I.drops(9,.2,.2,.8,.9,3.)
    elif n==5:  # winter reeds
        for i in range(34):x=u(.14,.86);t=u(.10,.42);b=u(-.16,.16);I.line([(x,.97),(x+b*.18,.66),(x+b*.55,t+.12),(x+b,t)],u(.9,1.9),u(.5,.9))
        for i in range(9):x=u(.2,.8);y_=u(.22,.6);I.brush([(x,y_),(x+u(-.05,.05),y_-.04),(x+u(-.09,.09),y_-.07)],.020,.3,.9,(.3,.7))
        I.wash(.5,.97,.55,.07,.55,0,.6,.2)
    elif n==6:  # bark: long upright strokes with almost no ink left
        for i in range(15):x=.26+.48*i/14;I.brush([(x+u(-.02,.02),.05+u(0,.06)),(x+.05*math.sin(i*.7),.36),(x+.04*math.cos(i*.9),.66),(x+u(-.03,.03),.93-u(0,.10))],u(.03,.085),u(.72,1.02),u(.65,.95),(.05,.4))
        I.wash(.50,.55,.20,.40,.26,0,.6,.1)
    else:       # shore at dusk, layered washes
        for i,(yy,a_) in enumerate(((.42,.20),(.54,.34),(.66,.55),(.82,.86))):I.wash(.5+.12*(-1)**i,yy+.20,.86,.20,a_,.05*(-1)**i,.34,.28,i*10)
        I.brush([(.10,.40),(.40,.385),(.72,.41)],.018,.6,.7);I.drops(14,.3,.12,.8,.34,1.5)
    return I.out((224,219,211) if k in(7,2) else (237,233,226))
for k in range(16):A.paste(study(k),((k%8)*w,1075+(k//8)*h))
A.save(WK+'/tex/art_c.png');A.resize((1536,1024)).save(WK+'/art_preview.jpg',quality=85)
