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
# gallery: 16 small ink studies
w,h=384,486
def study(k):
    r=random.Random(200+k);t=Tile(w,h,(236,232,225) if k%5 else (222,217,209),40+k,.05);n=k%8
    if n==0:   # branch with leaves
        t.curve([(.1,.72),(.35,.55),(.6,.48),(.92,.30)],INK,3,seed=k)
        for i in range(22):q=r.random();x,y=.1+.82*q,.72-.42*q+.02;a=r.uniform(-1.9,1.9);t.curve([(x,y),(x+.05*math.cos(a),y+.045*math.sin(a)-.02),(x+.10*math.cos(a),y+.09*math.sin(a)-.03)],INK,2.4,a=.8,seed=k*50+i)
    elif n==1: # gnarled trunk
        for i in range(34):x=.25+.5*i/33;t.curve([(x+r.uniform(-.04,.04),.95),(x+.10*math.sin(i*.5),.65),(.5+(x-.5)*.6+.06*math.sin(i),.38),(.5+(x-.5)*1.7,.06+.1*r.random())],INK,1.6,a=.55,seed=k*50+i)
    elif n==2: # moonrise over dark hill
        t.ell(.66,.30,.17,.17,(150,146,140),seed=k,tex=.3)
        for i in range(5):t.poly([(0,.62+i*.07),(.25,.52+i*.08),(.5,.60+i*.07),(.78,.50+i*.09),(1,.60+i*.07),(1,1),(0,1)],tuple(int(v-26*i) for v in (150,147,143)),seed=k*9+i,tex=.4,a=.8)
    elif n==3: # mountain strokes
        for i in range(46):
            x=r.uniform(.12,.88);y0=.30+.55*abs(x-.5)+.05*r.random();t.curve([(x,y0),(x+r.uniform(-.06,.06),y0+.12),(x+r.uniform(-.12,.12),y0+.24)],INK,2.2,a=.6,seed=k*70+i)
    elif n==4: # loose figure line
        for j in range(3):t.curve([(r.uniform(.25,.75),r.uniform(.08,.92)) for _ in range(7)],INK,2.6 if j else 4.5,a=.85,seed=k*31+j)
        t.ell(r.uniform(.35,.65),r.uniform(.25,.6),.05,.06,(24,24,25),seed=k)
    elif n==5: # reeds
        for i in range(30):x=.18+.64*r.random();t.curve([(x,.94),(x+.02,.6),(x+r.uniform(-.14,.14),.16+.3*r.random())],INK,1.7,a=.7,seed=k*90+i)
    elif n==6: # curling wave
        for i in range(26):o=i*.012;t.curve([(.08,.78-o),(.30,.70-o*1.4),(.52,.44-o),(.74,.34+o),(.80,.50+o*.6),(.66,.56+o*.4)],INK,1.5,a=.6,seed=k*40+i)
    else:      # soft gradient photograph
        yy=np.linspace(0,1,t.h)[:,None];g=np.clip(.78-.62*np.clip((yy-.35)/.5,0,1)+.35*noise(t.w,t.h,4,k),.05,.95);t.im[:]=g[...,None]*np.array([1,.985,.96]);t.ell(.30,.62,.42,.5,(40,39,39),seed=k,tex=.5,a=.7,soft=26)
    return t.out(w,h)
for k in range(16):A.paste(study(k),((k%8)*w,1075+(k//8)*h))
A.save(WK+'/tex/art_c.png');A.resize((1536,1024)).save(WK+'/art_preview.jpg',quality=85)
