// Lightmap baker: direct light per light set + shared multi-bounce final gather (Embree), denoised with OIDN.
#include <embree4/rtcore.h>
#include <OpenImageDenoise/oidn.hpp>
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <cstring>
#include <algorithm>
#include <atomic>
#include <omp.h>
#include <string>
using namespace std;typedef float F;
struct V{F x,y,z;V(F a=0,F b=0,F c=0):x(a),y(b),z(c){}V operator+(V o)const{return{x+o.x,y+o.y,z+o.z};}V operator-(V o)const{return{x-o.x,y-o.y,z-o.z};}V operator*(F k)const{return{x*k,y*k,z*k};}V operator*(V o)const{return{x*o.x,y*o.y,z*o.z};}void operator+=(V o){x+=o.x;y+=o.y;z+=o.z;}};
static F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}static F len(V a){return sqrtf(dot(a,a));}static V norm(V a){return a*(1/max(len(a),1e-12f));}
struct T{V p[3],n[3];F uv[6];V alb;F kind,ext,two,lit,isl;};
struct Rng{uint32_t s;Rng(uint32_t a):s(a*747796405u+2891336453u){next();next();}uint32_t next(){s^=s<<13;s^=s>>17;s^=s<<5;return s;}F f(){return (next()>>8)*(1.f/16777216);}};
static F fr(F x){return x-floorf(x);}static F r2a(int i,F o){return fr(o+i*.7548776662f);}static F r2b(int i,F o){return fr(o+i*.5698402910f);}
static V sky(V d){F t=d.y*.5f+.5f;struct{F p;V c;}k[]={{0,{.20,.19,.175}},{.485,{.30,.29,.27}},{.515,{.98,1.,1.03}},{.62,{.80,.92,1.08}},{1,{.50,.68,1.}}};for(int i=0;i<4;i++)if(t<=k[i+1].p){F a=(t-k[i].p)/(k[i+1].p-k[i].p);return k[i].c*(1-a)+k[i+1].c*a;}return k[4].c;}
struct Slot{int t;F u,v;};
int W;vector<T>tr;RTCScene opq,flt;vector<int>oid,fid;
static bool occ(V o,V d,F tmax){RTCRay r;r.org_x=o.x;r.org_y=o.y;r.org_z=o.z;r.dir_x=d.x;r.dir_y=d.y;r.dir_z=d.z;r.tnear=0;r.tfar=tmax;r.mask=-1;r.time=0;r.flags=0;rtcOccluded1(opq,&r);return r.tfar<0;}
static F trans(V o,V d,F tmax){F k=1;F t0=0;for(int i=0;i<6;i++){RTCRayHit r;memset(&r,0,sizeof r);r.ray.org_x=o.x;r.ray.org_y=o.y;r.ray.org_z=o.z;r.ray.dir_x=d.x;r.ray.dir_y=d.y;r.ray.dir_z=d.z;r.ray.tnear=t0;r.ray.tfar=tmax;r.ray.mask=-1;r.hit.geomID=RTC_INVALID_GEOMETRY_ID;rtcIntersect1(flt,&r);if(r.hit.geomID==RTC_INVALID_GEOMETRY_ID)break;k*=tr[fid[r.hit.primID]].kind==1?.62f:.42f;t0=r.ray.tfar+1e-3f;}return k;}
static thread_local F tHit;
static int isect(V o,V d,F&u,F&v){RTCRayHit r;memset(&r,0,sizeof r);r.ray.org_x=o.x;r.ray.org_y=o.y;r.ray.org_z=o.z;r.ray.dir_x=d.x;r.ray.dir_y=d.y;r.ray.dir_z=d.z;r.ray.tnear=0;r.ray.tfar=1e9;r.ray.mask=-1;r.hit.geomID=RTC_INVALID_GEOMETRY_ID;rtcIntersect1(opq,&r);if(r.hit.geomID==RTC_INVALID_GEOMETRY_ID)return -1;u=r.hit.u;v=r.hit.v;tHit=r.ray.tfar;return oid[r.hit.primID];}
static RTCScene mk(RTCDevice D,vector<int>&id){RTCScene s=rtcNewScene(D);rtcSetSceneBuildQuality(s,RTC_BUILD_QUALITY_HIGH);rtcSetSceneFlags(s,RTC_SCENE_FLAG_ROBUST);RTCGeometry g=rtcNewGeometry(D,RTC_GEOMETRY_TYPE_TRIANGLE);F*vb=(F*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,max<size_t>(1,id.size()*3));unsigned*ib=(unsigned*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,max<size_t>(1,id.size()));for(size_t i=0;i<id.size();i++)for(int k=0;k<3;k++){memcpy(vb+(i*3+k)*3,&tr[id[i]].p[k],12);ib[i*3+k]=i*3+k;}rtcCommitGeometry(g);rtcAttachGeometry(s,g);rtcCommitScene(s);return s;}
struct Portal{F x0,x1,y0,y1,z;};struct Spot{V p;F I;};struct Cl{vector<int>t;vector<F>cdf;F area;V c;F r,e;V col;F pw;};
int main(int ac,char**av){int Q=ac>1?atoi(av[1]):128;int sub=ac>2?atoi(av[2]):1;
 FILE*f=fopen("bake.bin","rb");int n;fread(&n,4,1,f);fread(&W,4,1,f);tr.resize(n);for(auto&t:tr){F a[32];fread(a,4,32,f);for(int k=0;k<3;k++){t.p[k]=V(a[k*3],a[k*3+1],a[k*3+2]);t.n[k]=V(a[9+k*3],a[10+k*3],a[11+k*3]);}memcpy(t.uv,a+18,24);t.alb=V(a[24],a[25],a[26]);t.kind=a[27];t.ext=a[28];t.two=a[29];t.lit=a[30];t.isl=a[31];}fclose(f);
 W/=sub;RTCDevice D=rtcNewDevice(nullptr);vector<Cl>cls;{FILE*g=fopen("clusters.txt","r");F a[7];while(fscanf(g,"%f %f %f %f %f %f %f",a,a+1,a+2,a+3,a+4,a+5,a+6)==7){Cl c;c.area=0;c.r=0;c.c=V(a[0],a[1],a[2]);c.pw=a[3];c.col=V(a[4],a[5],a[6]);cls.push_back(c);}fclose(g);}
 for(int i=0;i<n;i++){int k=tr[i].kind;if(k==0||k==3||k==4||k==5)oid.push_back(i);else if(k==1||(k==2&&fabsf(tr[i].p[0].z+4.70f)<.05f))fid.push_back(i);if(k==3){Cl*b=&cls[(int)tr[i].isl];b->t.push_back(i);b->area+=len(cross(tr[i].p[1]-tr[i].p[0],tr[i].p[2]-tr[i].p[0]))/2;b->cdf.push_back(b->area);}}
 opq=mk(D,oid);flt=mk(D,fid);
 for(auto&c:cls){c.e=c.pw/max(c.area,1e-7f);printf("cluster %.2f %.2f %.2f area %.4f\n",c.c.x,c.c.y,c.c.z,c.area);}
 Portal po[3]={{-3.40,-1.0,.05,2.38,3.98},{.05,1.57,.05,2.38,3.98},{3.0,5.1,.05,2.38,2.60}};vector<Spot>sp;{FILE*g=fopen("spots.txt","r");F a,b,c,k;while(fscanf(g,"%f %f %f %f",&a,&b,&c,&k)==4){bool out=c>3.95f||(a>2.6f&&c>2.6f);sp.push_back({V(a,b-.012f,c),(out?.62f:1.f)*k});}fclose(g);}
 size_t N=(size_t)W*W;vector<Slot>sl(N*4);vector<uint8_t>cn(N,0);
 // raster
 for(int i=0;i<n;i++){T&t=tr[i];if(!t.lit)continue;F x[3],y[3];for(int k=0;k<3;k++){x[k]=t.uv[k*2]*W;y[k]=t.uv[k*2+1]*W;}F A=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0]);int X0=max(0.f,floorf(min({x[0],x[1],x[2]})-.5f)),X1=min((F)W-1,ceilf(max({x[0],x[1],x[2]})+.5f)),Y0=max(0.f,floorf(min({y[0],y[1],y[2]})-.5f)),Y1=min((F)W-1,ceilf(max({y[0],y[1],y[2]})+.5f));
  static const F ox[4]={.25,.75,.25,.75},oy[4]={.25,.25,.75,.75};if(fabsf(A)<1e-9f)A=1e-9f;
  for(int Y=Y0;Y<=Y1;Y++)for(int X=X0;X<=X1;X++){size_t q=(size_t)Y*W+X;for(int s=0;s<4&&cn[q]<4;s++){F px=X+ox[s],py=Y+oy[s];F u=((px-x[0])*(y[2]-y[0])-(x[2]-x[0])*(py-y[0]))/A,v=((x[1]-x[0])*(py-y[0])-(px-x[0])*(y[1]-y[0]))/A;if(u>=-1e-4f&&v>=-1e-4f&&u+v<=1.0001f)sl[q*4+cn[q]++]={i,u,v};}}}
 // second pass: conservative texels (centre within ~0.75 texel of a triangle) for uncovered texels
 vector<uint8_t>c0=cn;vector<F>bd(N,1.2f);
 for(int i=0;i<n;i++){T&t=tr[i];if(!t.lit)continue;F x[3],y[3];for(int k=0;k<3;k++){x[k]=t.uv[k*2]*W;y[k]=t.uv[k*2+1]*W;}int X0=max(0.f,floorf(min({x[0],x[1],x[2]})-1)),X1=min((F)W-1,ceilf(max({x[0],x[1],x[2]})+1)),Y0=max(0.f,floorf(min({y[0],y[1],y[2]})-1)),Y1=min((F)W-1,ceilf(max({y[0],y[1],y[2]})+1));
  if((size_t)(X1-X0)*(Y1-Y0)>4000000u*2)continue;
  for(int Y=Y0;Y<=Y1;Y++)for(int X=X0;X<=X1;X++){size_t q=(size_t)Y*W+X;if(c0[q])continue;F px=X+.5f,py=Y+.5f;for(int e=0;e<3;e++){int a=e,b=(e+1)%3;F dx=x[b]-x[a],dy=y[b]-y[a],l=dx*dx+dy*dy;F s=l>1e-12f?min(1.f,max(0.f,((px-x[a])*dx+(py-y[a])*dy)/l)):0;F d=hypotf(px-x[a]-s*dx,py-y[a]-s*dy);if(d<bd[q]){bd[q]=d;F w[3]={0,0,0};w[a]=1-s;w[b]=s;sl[q*4]={i,w[1],w[2]};cn[q]=1;}}}}
 vector<int>act;for(size_t q=0;q<N;q++)if(cn[q])act.push_back(q);printf("texels %zu of %zu\n",act.size(),N);fflush(stdout);
 const int S=4;vector<F>dir((size_t)act.size()*S*3,0.f);double t0=omp_get_wtime();
 auto pt=[&](int q,int s,V&p,V&ng,V&ns,T*&t){Slot&k=sl[(size_t)q*4+s%cn[q]];t=&tr[k.t];F u=min(max(k.u,.004f),.996f),v=min(max(k.v,.004f),.996f);if(u+v>.998f){F r=.998f/(u+v);u*=r;v*=r;}F w=1-u-v;p=t->p[0]*w+t->p[1]*u+t->p[2]*v;ng=norm(cross(t->p[1]-t->p[0],t->p[2]-t->p[0]));ns=norm(t->n[0]*w+t->n[1]*u+t->n[2]*v);if(dot(ng,ns)<0)ng=ng*-1;p+=ng*.0012f;};
 V sund[2]={norm(V(-.18,.508,.842)),norm(V(-.5825,.2756,.7647))};F suna[2]={.012f,.016f};
 #pragma omp parallel for schedule(dynamic,2048)
 for(size_t a=0;a<act.size();a++){int q=act[a];Rng r(q);F o1=r.f(),o2=r.f();F*out=&dir[a*S*3];V p,ng,ns;T*t;pt(q,0,p,ng,ns,t);int sides=t->two?2:1;F sk=1.f/sides;
  for(int sd=0;sd<sides;sd++){
   #define PT(s) pt(q,s,p,ng,ns,t);if(sd){p=p-ng*.0024f;ng=ng*-1;ns=ns*-1;}
   if(!t->ext)for(auto&P:po){V acc;F A=(P.x1-P.x0)*(P.y1-P.y0);int M=Q/2,vis=0,i=0;for(;i<M;i++){if(i==10&&!vis)break;PT(i);V w(P.x0+(P.x1-P.x0)*r2a(i,o1),P.y0+(P.y1-P.y0)*r2b(i,o2),P.z);V d=w-p;F l=len(d);if(l<.02f)continue;d=d*(1/l);F c=dot(ns,d),cp=d.z;if(c<=0||cp<=0||dot(ng,d)<=0)continue;if(occ(p,d,1e9))continue;vis++;acc+=sky(d)*(c*cp*A/max(l*l,.02f)*trans(p,d,50));}acc=acc*(sk/(3.14159265f*i));out[0]+=acc.x;out[1]+=acc.y;out[2]+=acc.z;}
   for(int k=0;k<2;k++){F acc=0;int M=16;int i=0,vis=0;for(;i<M;i++){PT(i);if(i==6&&!vis)break;F ang=6.2831853f*r2a(i,o1),rr=suna[k]*sqrtf(r2b(i,o2));V b1=norm(cross(sund[k],V(0,1,.1f))),b2=cross(sund[k],b1);V d=norm(sund[k]+b1*(rr*cosf(ang))+b2*(rr*sinf(ang)));F c=dot(ns,d);if(c<=0||dot(ng,d)<=0)continue;if(occ(p,d,1e9))continue;vis++;acc+=c*trans(p,d,60);}out[3+k*3]+=acc*sk/i;out[4+k*3]+=acc*sk/i;out[5+k*3]+=acc*sk/i;}
   V L;for(size_t j=0;j<sp.size();j++){V c0=sp[j].p;V dd=c0-p;F d2=dot(dd,dd);if(d2>49)continue;F acc=0;int vis=0,i=0;for(;i<4;i++){if(i==2&&!vis)break;PT(i+j);F an=6.2831853f*r2a(i+j*5,o1),rr=.034f*sqrtf(r2b(i+j*5,o2));V d=c0+V(rr*cosf(an),0,rr*sinf(an))-p;F l=len(d);d=d*(1/l);F c=dot(ns,d);if(c<=0||dot(ng,d)<=0||d.y<=.2f)continue;if(occ(p,d,l-.004f))continue;vis++;F cs=d.y;F g=min(1.f,max(0.f,(cs-.42f)/(.93f-.42f)));g=g*g*(3-2*g);g=.10f*cs+.90f*g;acc+=c*g/max(l*l,.01f);}L+=V(1,.80f,.60f)*(acc*sk*sp[j].I/i);}
   for(auto&c:cls){V dd=c.c-p;if(dot(dd,dd)>30)continue;V acc;int M=20,vis=0,i=0;for(;i<M;i++){if(i==6&&!vis)break;PT(i);F z=r2a(i,o1)*c.area;int e=lower_bound(c.cdf.begin(),c.cdf.end(),z)-c.cdf.begin();e=min<int>(e,c.t.size()-1);T&g=tr[c.t[e]];F u=r2b(i,o2),v=r.f();if(u+v>1){u=1-u;v=1-v;}V w=g.p[0]*(1-u-v)+g.p[1]*u+g.p[2]*v;V d=w-p;F l=len(d);d=d*(1/l);F cc=dot(ns,d);if(cc<=0||dot(ng,d)<=0)continue;F ce=fabsf(dot(norm(cross(g.p[1]-g.p[0],g.p[2]-g.p[0])),d));if(occ(p,d,l-.006f))continue;vis++;acc+=c.col*(cc*ce*c.area*c.e/max(l*l,.0012f));}L+=acc*(sk/i*(1/3.14159f));}
   out[9]+=L.x;out[10]+=L.y;out[11]+=L.z;}
 }
 printf("direct %.0fs\n",omp_get_wtime()-t0);fflush(stdout);
 // bounce: lookup texture at half res
 int H=W/2;vector<F>rad((size_t)H*H*S*3,0.f);vector<F>ind((size_t)act.size()*S*3,0.f);vector<uint32_t>ix(N,~0u);vector<uint8_t>bad(act.size(),0);for(size_t a=0;a<act.size();a++)ix[act[a]]=a;
 auto build=[&](){vector<F>w((size_t)H*H,0);fill(rad.begin(),rad.end(),0.f);
  #pragma omp parallel for schedule(static)
  for(int y=0;y<H;y++)for(int x=0;x<H;x++){size_t h=(size_t)y*H+x;for(int j=0;j<2;j++)for(int i=0;i<2;i++){uint32_t a=ix[(size_t)(y*2+j)*W+x*2+i];if(a==~0u||bad[a])continue;w[h]++;V al=tr[sl[(size_t)act[a]*4].t].alb;for(int s=0;s<S;s++){F*d=&dir[(size_t)a*S*3+s*3],*e=&ind[(size_t)a*S*3+s*3];rad[h*S*3+s*3]+=al.x*(d[0]+e[0]);rad[h*S*3+s*3+1]+=al.y*(d[1]+e[1]);rad[h*S*3+s*3+2]+=al.z*(d[2]+e[2]);}}if(w[h]>0)for(int k=0;k<S*3;k++)rad[h*S*3+k]/=w[h];}};
 auto gather=[&](int R,int step,int seed){
  #pragma omp parallel for schedule(dynamic,1024)
  for(size_t a=0;a<act.size();a++){int q=act[a];int X=q%W,Y=q/W;if(step>1&&((X%step)||(Y%step))&&cn[q]<9){ // reuse representative if it is active & same tri normal
     size_t r0=(size_t)(Y/step*step)*W+X/step*step;if(ix[r0]!=~0u)continue;}
   Rng r(q*3+seed);F o1=r.f(),o2=r.f();F acc[12]={0};int bk=0;V p,ng,ns;T*t;for(int i=0;i<R;i++){pt(q,i,p,ng,ns,t);if(t->two&&(i&1)){p=p-ng*.0024f;ng=ng*-1;ns=ns*-1;}F an=6.2831853f*r2a(i,o1),z=r2b(i,o2);F rr=sqrtf(z),zz=sqrtf(1-z);V b1=norm(cross(ns,fabsf(ns.y)<.9f?V(0,1,0):V(1,0,0))),b2=cross(ns,b1);V d=b1*(rr*cosf(an))+b2*(rr*sinf(an))+ns*zz;if(dot(d,ng)<=0)continue;F u,v;int h=isect(p,d,u,v);if(h>=0&&tr[h].kind==5){V hp=p+d*tHit;V mn=norm(cross(tr[h].p[1]-tr[h].p[0],tr[h].p[2]-tr[h].p[0]));if(dot(mn,d)>0)mn=mn*-1;V d2=d-mn*(2*dot(d,mn));h=isect(hp+mn*.002f,d2,u,v);d=d2;if(h>=0&&tr[h].kind==5)continue;}if(h>=0&&!tr[h].two&&dot(cross(tr[h].p[1]-tr[h].p[0],tr[h].p[2]-tr[h].p[0]),d)>0){bk++;continue;}if(h<0){if(t->ext){V s=sky(d);acc[0]+=s.x;acc[1]+=s.y;acc[2]+=s.z;}continue;}T&g=tr[h];if(!g.lit)continue;F w=1-u-v;int hx=min(H-1,max(0,(int)((g.uv[0]*w+g.uv[2]*u+g.uv[4]*v)*H))),hy=min(H-1,max(0,(int)((g.uv[1]*w+g.uv[3]*u+g.uv[5]*v)*H)));F*L=&rad[((size_t)hy*H+hx)*S*3];for(int k=0;k<12;k++)acc[k]+=L[k];}
   bad[a]=bk>R*.04f;F q2=1.f/max(1,R-bk);for(int k=0;k<12;k++)ind[a*12+k]=acc[k]*q2;}
  if(step>1){
   #pragma omp parallel for
   for(size_t a=0;a<act.size();a++){int q=act[a];int X=q%W,Y=q/W;if((X%step)||(Y%step)){size_t r0=(size_t)(Y/step*step)*W+X/step*step;if(ix[r0]!=~0u)memcpy(&ind[a*12],&ind[(size_t)ix[r0]*12],48);}}}
  printf("gather %d/%d %.0fs\n",R,step,omp_get_wtime()-t0);fflush(stdout);};
 for(int b=0;b<4;b++){build();gather(48,4,b*77+1);}
 build();gather(Q,1,999);
 // write + denoise
 vector<F>().swap(rad);oidn::DeviceRef od=oidn::newDevice(oidn::DeviceType::CPU);od.commit();const char*nm[4]={"sky","day","set","lamp"};
 for(int s=0;s<S;s++){oidn::BufferRef ib=od.newBuffer(N*12),ob=od.newBuffer(N*12);F*I=(F*)ib.getData();memset(I,0,N*12);for(size_t a=0;a<act.size();a++)if(!bad[a])for(int k=0;k<3;k++)I[(size_t)act[a]*3+k]=max(0.f,dir[a*12+s*3+k]+ind[a*12+s*3+k]);
  // dilate gutter
  vector<uint8_t>m(N,0);size_t nb=0;for(size_t a=0;a<act.size();a++){m[act[a]]=!bad[a];nb+=bad[a];}if(!s)printf("hidden texels %zu\n",nb);for(int it=0;it<10;it++){vector<uint8_t>m2=m;
   #pragma omp parallel for
   for(int y=1;y<W-1;y++)for(int x=1;x<W-1;x++){size_t q=(size_t)y*W+x;if(m[q])continue;F c[3]={0},w=0;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){size_t e=q+j*W+i;if(m[e]&&(!cn[q]||(cn[e]&&tr[sl[q*4].t].isl==tr[sl[e*4].t].isl))){for(int k=0;k<3;k++)c[k]+=I[e*3+k];w++;}}if(w>0){for(int k=0;k<3;k++)I[q*3+k]=c[k]/w;m2[q]=1;}}
   m=m2;}
  oidn::FilterRef fl=od.newFilter("RTLightmap");fl.setImage("color",ib,oidn::Format::Float3,W,W);fl.setImage("output",ob,oidn::Format::Float3,W,W);fl.set("maxMemoryMB",1800);fl.commit();fl.execute();const char*e;if(od.getError(e)!=oidn::Error::None)printf("oidn %s\n",e);
  string fn=string("lm_")+nm[s]+".f32";FILE*g=fopen(fn.c_str(),"wb");fwrite(ob.getData(),12,N,g);fclose(g);printf("%s %.0fs\n",nm[s],omp_get_wtime()-t0);fflush(stdout);}
}
