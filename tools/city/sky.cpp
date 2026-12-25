// Sky dome with ray-marched clouds: single scattering atmosphere, cumulus layer, cirrus veil. Writes <name>.f32
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <algorithm>
#include <cstdint>
#include <cstring>
using namespace std;typedef float F;const F PI=3.14159265f;
struct V{F x,y,z;V(F a=0,F b=0,F c=0):x(a),y(b),z(c){}V operator+(V o)const{return{x+o.x,y+o.y,z+o.z};}V operator-(V o)const{return{x-o.x,y-o.y,z-o.z};}V operator*(F k)const{return{x*k,y*k,z*k};}V operator*(V o)const{return{x*o.x,y*o.y,z*o.z};}};
static F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static V norm(V a){return a*(1/sqrtf(dot(a,a)));}static V vexp(V a){return{expf(a.x),expf(a.y),expf(a.z)};}static V mixv(V a,V b,F t){return a*(1-t)+b*t;}static F ss(F a,F b,F x){x=min(1.f,max(0.f,(x-a)/(b-a)));return x*x*(3-2*x);}
static inline uint32_t hh(int x,int y,int z){uint32_t h=x*374761393u+y*668265263u+z*2147483647u*3u+z*1274126177u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static F gr(int x,int y,int z,F a,F b,F c){uint32_t h=hh(x,y,z)&15;F u=h<8?a:b,v=h<4?b:(h==12||h==14?a:c);return((h&1)?-u:u)+((h&2)?-v:v);}
static F pn(V p){int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);F a=p.x-x,b=p.y-y,c=p.z-z;auto q=[](F t){return t*t*t*(t*(t*6-15)+10);};F u=q(a),v=q(b),w=q(c);auto L=[](F a,F b,F t){return a+(b-a)*t;};
 return L(L(L(gr(x,y,z,a,b,c),gr(x+1,y,z,a-1,b,c),u),L(gr(x,y+1,z,a,b-1,c),gr(x+1,y+1,z,a-1,b-1,c),u),v),L(L(gr(x,y,z+1,a,b,c-1),gr(x+1,y,z+1,a-1,b,c-1),u),L(gr(x,y+1,z+1,a,b-1,c-1),gr(x+1,y+1,z+1,a-1,b-1,c-1),u),v),w);}
static F wor(V p){int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);F m=9;for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){uint32_t h=hh(x+i,y+j,z+k);F a=x+i+(h&1023)/1023.f-p.x,b=y+j+((h>>10)&1023)/1023.f-p.y,c=z+k+((h>>20)&1023)/1023.f-p.z;m=min(m,a*a+b*b+c*c);}return 1-min(1.f,sqrtf(m));}
static F fbm(V p,int n){F s=0,a=.5f;for(int i=0;i<n;i++){s+=a*pn(p);p=p*2.03f+V(17.1f,9.2f,3.7f);a*=.5f;}return s;}
// ---- atmosphere
static V bR(5.8e-6f,13.5e-6f,33.1e-6f),bO(.65e-6f*3,1.88e-6f*3,.085e-6f*3);static F bM=9e-6f,gM=.78f;const F Re=6371e3f,Ra=6431e3f;
static F shell(V o,V d,F R){F b=dot(o,d),c=dot(o,o)-R*R,D=b*b-c;return D<0?-1:-b+sqrtf(D);}
static V sunT(V p,V s){F L=shell(p,s,Ra);F b=dot(p,s);F D=b*b-(dot(p,p)-Re*Re);if(D>0&&-b-sqrtf(D)>0)return V();int n=10;F dt=L/n;V od;for(int i=0;i<n;i++){V q=p+s*(dt*(i+.5f));F h=sqrtf(dot(q,q))-Re;F r=expf(-h/8000)*dt,m=expf(-h/1200)*dt,o=max(0.f,1-fabsf(h-25000)/15000)*dt;od=od+bR*r+V(bM,bM,bM)*(1.1f*m)+bO*o;}return vexp(od*-1);}
static V atmo(V d,V s,F&hz){V o(0,Re+90,0);F L=shell(o,d,Ra);F b=dot(o,d),D=b*b-(dot(o,o)-Re*Re);if(D>0&&-b-sqrtf(D)>0)L=-b-sqrtf(D);int n=40;V od,Lr,Lm,Ms;F mu=dot(d,s),pr=3/(16*PI)*(1+mu*mu),g=gM,pm=3/(8*PI)*((1-g*g)*(1+mu*mu))/((2+g*g)*powf(1+g*g-2*g*mu,1.5f));F t0=0;
 for(int i=0;i<n;i++){F t1=L*powf((i+1.f)/n,2.2f),dt=t1-t0;V q=o+d*((t0+t1)/2);t0=t1;F h=sqrtf(dot(q,q))-Re;F r=expf(-h/8000)*dt,m=expf(-h/1200)*dt,oz=max(0.f,1-fabsf(h-25000)/15000)*dt;V e=bR*r+V(bM,bM,bM)*(1.1f*m)+bO*oz;od=od+e*.5f;V T=vexp(od*-1);od=od+e*.5f;V S=T*sunT(q,s);Lr=Lr+S*r;Lm=Lm+S*m;V amb=vexp(bR*-9000.f)*(.045f+.16f*ss(-.12f,.35f,s.y));Ms=Ms+T*(bR*r+V(bM,bM,bM)*m)*amb;}
 hz=expf(-(od.x+od.y+od.z)/3);return(Lr*bR*pr+Lm*(bM*pm)+Ms)*20.f;}
// ---- clouds
static F cover,cb,ct,dens;static V drift;
static F scl=1500;
static F cloud(V p,bool lo){F h=(p.y-cb)/(ct-cb);if(h<0||h>1)return 0;V q=(p+drift)*(1/scl);F c=fbm(V(q.x*.30f,3.3f,q.z*.30f),3)*1.7f+.5f;F wx=.35f*pn(q*2.1f+V(3,1,7));F base=.58f*wor(q*1.05f+V(wx,0,wx))+.42f*(fbm(q*1.6f,4)+.5f);F tp=.35f+.65f*ss(.3f,.75f,c);F ty=ss(0,.07f,h)*ss(tp,tp*.25f,h);F d=base*ty*1.12f-(1-cover*(.30f+1.15f*c));if(d<=0)return 0;F e=lo?.55f:wor(q*4.1f+V(0,wx,0))*.50f+wor(q*9.7f)*.30f+wor(q*23.f)*.20f;d-=(1-e)*.42f*(1-.5f*h)*(1.15f-min(1.f,d*2.2f));if(d<=0)return 0;return min(1.f,d*4.2f)*dens;}
int main(int ac,char**av){const char*nm=av[1];V s=norm(V(atof(av[2]),atof(av[3]),atof(av[4])));cover=atof(av[5]);int mode=atoi(av[6]);cb=1500;ct=2900;dens=mode==0?.034f:.042f;if(mode==1){cb=2300;ct=3300;scl=1150;}if(mode==2)scl=1700;if(mode==0&&ac>12)scl=atof(av[12]);drift=V(atof(av[7]),0,atof(av[8]));if(mode==1){bM=1.7e-5f;gM=.74f;}if(ac>10)dens*=atof(av[10]);F veil=ac>11?atof(av[11]):1.f;int W=ac>9?atoi(av[9]):2048,H=W/4;if(mode==0){bM=5.5e-6f;}vector<F>im((size_t)W*H*3);
 V o(0,60,0);V sc=mode==2?V(.10f,.13f,.20f):sunT(V(0,Re+2200,0),s)*20.f;V sh=mode==2?V():sunT(V(0,Re+9500,0),s)*20.f;V amT=mode==2?V(.010f,.013f,.024f):V(),amB;{F h;if(mode<2){for(int i=0;i<8;i++){F a=i*PI/4;amT=amT+atmo(norm(V(cosf(a),1.2f,sinf(a))),s,h)*(1/8.f);amB=amB+atmo(norm(V(cosf(a),.08f,sinf(a))),s,h)*(1/8.f);}}}
 if(mode==2)amB=V(.075f,.052f,.040f);
 #pragma omp parallel for schedule(dynamic,4)
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){F v=(y+.5f)/H,az=(x+.5f)/W*2*PI,el=PI/2*(.30f*v+.70f*v*v);V d(sinf(az)*cosf(el),sinf(el),-cosf(az)*cosf(el));F hz=1;V sky;
  if(mode<2)sky=atmo(d,s,hz);else{F e=max(0.f,d.y);V z(.0045f,.0070f,.0155f),g(.060f,.041f,.034f),b(.020f,.017f,.026f);sky=z+g*expf(-e*13)+b*expf(-e*3.2f);}
  // cirrus: fibres combed by the wind, lit by the sun of their own height
  {F t=9000/max(d.y,.05f);V p=o+d*t;V q=(p+drift*.5f)*(1/11000.f);F ca=.80f,sa=.60f;V e(q.x*ca-q.z*sa,0,q.x*sa+q.z*ca);F bx=.9f*pn(e*.55f+V(2,7,1)),bz=.35f*pn(e*.8f+V(5,5,5));int oc=d.y>.25f?7:d.y>.12f?6:5;
   F body=fbm(V(e.x*.50f+bx,1.7f,e.z*1.25f+bz),4)+.5f,fib=fbm(V(e.x*.9f+bz*2,4.1f,e.z*8.5f+bx*3+.8f*pn(e*2.3f)),oc)+.5f;F n=body*(.62f+.76f*fib);F a=ss(.40f,.98f,n);a=a*(mode==1?.80f:.55f)*veil*(mode==1?ss(.022f,.15f,d.y):ss(.05f,.26f,d.y));
   F mu=dot(d,s);F ph=.55f+1.9f*powf(max(0.f,mu),6)+.25f*mu*mu;V c=mode==2?V(.018f,.017f,.024f):sh*(mode==1?.155f*ph:.060f*ph)+amT*(mode==1?.75f:.70f);if(mode==1)c=c*V(1.02f,.96f,.80f);sky=mixv(sky,c,min(.92f,a)*(mode==2?.5f:1.f));}
  if(d.y>.012f){F t0=(cb-o.y)/d.y,t1=(ct-o.y)/d.y;t1=min(t1,60000.f);if(t0<60000){int n=min(150,(int)(64/max(.42f,d.y))) ;F dt=(t1-t0)/n;uint32_t r=hh(x,y,7);F t=t0+dt*((r&1023)/1024.f);F T=1;V L;F wd=0,ws=0;F mu=dot(d,s);auto hg=[&](F g){return(1-g*g)/(4*PI*powf(1+g*g-2*g*mu,1.5f));};F ph=mode==2?.09f:.72f*hg(.62f)+.28f*hg(-.18f)+.028f;
    for(int i=0;i<n&&T>.012f;i++,t+=dt){V p=o+d*t;F q=cloud(p,false);if(q<=0)continue;F od=0;F st=55;V pl=p;for(int k=0;k<6;k++){pl=pl+s*st;od+=cloud(pl,k>2)*st;st*=1.55f;}F h=(p.y-cb)/(ct-cb);F at=.72f*expf(-od*1.0f)+.22f*expf(-od*.24f)+.06f*expf(-od*.05f);F pw=1-.62f*expf(-q*110);V S=sc*(at*ph*pw*2.3f)+mixv(amB,amT,.25f+.75f*h)*(.16f+.40f*h)*(mode==2?.95f:mode==0?2.5f:1.15f);F e=q;F a=1-expf(-e*dt);L=L+S*(T*a);wd+=T*a*t;ws+=T*a;T*=1-a;}
    if(ws>0){F D=wd/ws;F fg=expf(-D/(mode==1?21000.f:27000.f));V hzc=sky;L=L*fg+hzc*(ws*(1-fg));sky=sky*T+L;}}}
  F*P=&im[((size_t)y*W+x)*3];P[0]=sky.x;P[1]=sky.y;P[2]=sky.z;}
 FILE*f=fopen(nm,"wb");fwrite(im.data(),4,im.size(),f);fclose(f);printf("%s sun %.2f %.2f %.2f\n",nm,sc.x,sc.y,sc.z);}
