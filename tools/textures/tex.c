// Procedural, tileable material textures.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <stdint.h>
typedef float F;
static uint32_t H(int x,int y,int z,int s){uint32_t h=(uint32_t)x*374761393u+(uint32_t)y*668265263u+(uint32_t)z*2147483647u*3u+(uint32_t)s*1274126177u;h=(h^(h>>13))*1274126177u;h^=h>>16;h*=2246822519u;return h^(h>>15);}
static F R(int x,int y,int z,int s){return (H(x,y,z,s)&0xffffff)/(F)0x1000000;}
static inline F fade(F t){return t*t*t*(t*(t*6-15)+10);}
static inline F mixf(F a,F b,F t){return a+(b-a)*t;}
static inline F clampf(F x,F a,F b){return x<a?a:x>b?b:x;}
static inline F ss(F a,F b,F x){x=clampf((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline int md(int a,int p){if(p<=0)return a;a%=p;return a<0?a+p:a;}
static F g2(int x,int y,int s,F dx,F dy){F a=R(x,y,7,s)*6.2831853f;return cosf(a)*dx+sinf(a)*dy;}
// periodic perlin 2d, px,py = period in cells (0 = none), result ~[-1,1]
static F P(F x,F y,int px,int py,int s){int xi=(int)floorf(x),yi=(int)floorf(y);F fx=x-xi,fy=y-yi,u=fade(fx),v=fade(fy);
 int x0=md(xi,px),x1=md(xi+1,px),y0=md(yi,py),y1=md(yi+1,py);
 return 1.45f*mixf(mixf(g2(x0,y0,s,fx,fy),g2(x1,y0,s,fx-1,fy),u),mixf(g2(x0,y1,s,fx,fy-1),g2(x1,y1,s,fx-1,fy-1),u),v);}
static F fbm(F x,F y,int px,int py,int s,int o){F a=.5f,t=0;for(int i=0;i<o;i++){t+=a*P(x,y,px,py,s+i*17);x*=2;y*=2;px*=2;py*=2;a*=.5f;}return t;}
static void wr(const char*n,int w,int h,int c,F*d){char f[99];sprintf(f,"%s.%s",n,c==3?"ppm":"pgm");FILE*o=fopen(f,"wb");fprintf(o,"P%d %d %d 255\n",c==3?6:5,w,h);uint8_t*b=malloc((size_t)w*h*c);for(size_t i=0;i<(size_t)w*h*c;i++)b[i]=(uint8_t)clampf(d[i]*255+.5f+(R(i&4095,i>>12,3,9)-.5f)*.6f,0,255);fwrite(b,1,(size_t)w*h*c,o);fclose(o);free(b);}
static void nrm(const char*n,int w,int h,F*hh,F k){F*o=malloc(sizeof(F)*w*h*3);for(int y=0;y<h;y++)for(int x=0;x<w;x++){F dx=(hh[y*w+(x+1)%w]-hh[y*w+(x+w-1)%w])*k,dy=(hh[((y+1)%h)*w+x]-hh[((y+h-1)%h)*w+x])*k;F l=1/sqrtf(dx*dx+dy*dy+1);F*q=o+3*(y*w+x);q[0]=-dx*l*.5f+.5f;q[1]=dy*l*.5f+.5f;q[2]=l*.5f+.5f;}wr(n,w,h,3,o);free(o);}
static void col(F*q,const F*a,const F*b,F t){for(int i=0;i<3;i++)q[i]=mixf(a[i],b[i],t);}
#define RGB(r,g,b) {r/255.f,g/255.f,b/255.f}
// wood sample: u along grain (m), v across (m). out: t dark amount, pore
static void wood(F u,F v,int id,F ring,F pu,F*td,F*po,int knots){
  int per=(int)(pu*2+.5f); // period cells for u*2
  F vo=(R(id,1,0,5)-.5f)*.22f, w0=.035f+R(id,2,0,5)*.16f; int sd=1000+id*31;
  F slope=(.040f*P(u*.5f,.5f,per/4,0,sd)+.010f*P(u*2,.5f,per,0,sd+1));
  F vv=v+vo+.010f*fbm(u*1,v*6+id*3.7f,per/2,0,sd+2,4); F ww=w0+slope;
  F kd=0;
  if(knots)for(int k=0;k<2;k++){ if(R(id,9,k,5)>.42f)continue; F ku=R(id,3,k,5)*pu,kv=(R(id,4,k,5)-.5f)*.12f; F du=u-ku; du-=pu*roundf(du/pu); F dv=v-kv; F d=sqrtf(du*du*.12f+dv*dv); F s=.012f+.012f*R(id,5,k,5); F e=expf(-d*d/(s*s*5)); ww+=.045f*e; F core=ss(s*.75f,s*.15f,d*(1+.35f*P(du*60,dv*120,0,0,sd+k)));kd=fmaxf(kd,core);}
  F r=sqrtf(vv*vv+ww*ww);
  r+=.0020f*fbm(u*4,v*60,per*2,0,sd+3,4);
  F q=r/ring; q+= .55f*P(q*.35f,id*.7f,0,0,sd+9); F f=q-floorf(q); F late=ss(.25f,.92f,f)*(1-ss(.94f,1.f,f)); late*=.55f+.45f*R((int)floorf(q),id,4,8);
  F streak=.5f+.5f*fbm(u*3,v*230,per*3/2,0,sd+4,3);
  F broad=.5f+.5f*fbm(u*1.f,v*14,per/2,0,sd+5,3);
  F pr=P(u*26,v*1500,per*13,0,sd+6); F pr2=P(u*50,v*900,per*25,0,sd+7);
  F pore=ss(.22f,.60f,pr)*(.30f+.70f*late)+.6f*ss(.35f,.7f,pr2)*(.3f+.7f*late);
  *td=clampf(.24f*late+.50f*streak+.40f*broad-.12f+kd*.9f,0,1.3f); *po=pore;
}
static void floorTex(void){int W=4096,Hh=2048;F Lu=4.0f,Lv=2.0f;int rows=10;F pw=Lv/rows;F*c=malloc(sizeof(F)*W*Hh*3),*h=malloc(sizeof(F)*W*Hh),*ro=malloc(sizeof(F)*W*Hh);
 F lt[3]=RGB(203,160,115),dk[3]=RGB(136,94,58),pc[3]=RGB(80,50,29);
 #pragma omp parallel for schedule(dynamic,16)
 for(int y=0;y<Hh;y++)for(int x=0;x<W;x++){F u=(x+.5f)/W*Lu,v=(y+.5f)/Hh*Lv;int row=(int)(v/pw);F fv=v-(row+.5f)*pw;
  F j0=R(row,1,1,77)*Lu; F l0=.40f+.2f*R(row,2,1,77); F t=(u-j0)/Lu;t-=floorf(t);int seg=t>l0;F du=fminf(fabsf(t),fminf(fabsf(1-t),fabsf(t-l0)))*Lu;int id=row*2+seg;
  F td,po;wood(u,fv*(R(id,6,6,6)>.5f?1:-1),id,.0052f+.003f*R(id,7,1,5),Lu,&td,&po,1);
  F*q=c+3*(y*W+x);col(q,lt,dk,clampf(td,0,1.2f));for(int i=0;i<3;i++)q[i]=mixf(q[i],pc[i],po*.42f);
  F tone=1+(R(id,8,2,5)-.5f)*.20f,warm=(R(id,8,3,5)-.5f)*.05f;q[0]*=tone*(1+warm*.4f);q[1]*=tone;q[2]*=tone*(1-warm);
  F e=fminf(pw*.5f-fabsf(fv),du); F gap=ss(.0016f,.0004f,e),bev=ss(.0045f,.0008f,e);
  for(int i=0;i<3;i++)q[i]*=(1-.62f*gap)*(1-.10f*bev);
  h[y*W+x]=-.9f*bev-1.2f*gap-.30f*po-.10f*td+(R(id,1,8,5)-.5f)*.05f;
  ro[y*W+x]=clampf(.40f+.16f*po+.07f*td+.05f*fbm(u*5,v*5,20,10,60,3)+.25f*gap,0,1);
 }
 wr("floor_c",W,Hh,3,c);nrm("floor_n",W,Hh,h,1.1f);wr("floor_r",W,Hh,1,ro);free(c);free(h);free(ro);}
static void walnut(void){int W=1024,Hh=2048;F Lu=4.0f,Lv=1.5f;F*c=malloc(sizeof(F)*W*Hh*3);
 F lt[3]=RGB(150,113,86),dk[3]=RGB(66,46,34),pc[3]=RGB(38,25,17);
 #pragma omp parallel for schedule(dynamic,16)
 for(int y=0;y<Hh;y++)for(int x=0;x<W;x++){F u=(y+.5f)/Hh*Lu,v=(x+.5f)/W*Lv;
  // book-matched leaves: every other one is cut through the middle of the log and shows the arches of the yearly rings
  int leaf=(int)(v/.25f);F lv=v-(leaf+.5f)*.25f;F td,po;int fl=leaf&1;wood(u,fl?lv*1.05f:lv+.13f,fl?133:120+leaf/2,fl?.0088f:.0062f,Lu,&td,&po,0);
  F st=.5f+.5f*fbm(u*.5f,v*42,2,63,1500,4),st2=.5f+.5f*fbm(u*2.f,v*190,8,285,1510,3),bd=fbm(u*.25f,v*6,1,9,1530,3);
  td=.62f*td+.26f*st+.30f*st2-.05f+.34f*bd;F*q=c+3*(y*W+x);col(q,lt,dk,clampf(td*1.05f,0,1.25f));for(int i=0;i<3;i++)q[i]=mixf(q[i],pc[i],clampf(po*.40f,0,1));
 }wr("walnut_c",W,Hh,3,c);free(c);}
static F vein(F x,F y,int s,F w){ // long directional cracks
 F wx=.55f*fbm(x*.9f,y*.9f,0,0,s,5)+.10f*fbm(x*6,y*6,0,0,s+7,4),wy=.55f*fbm(x*.9f+7,y*.9f+3,0,0,s+50,5)+.10f*fbm(x*6+4,y*6,0,0,s+57,4);
 F n=P((x+wx)*.55f,(y+wy)*1.9f,0,0,s+90)+.18f*P((x+wx)*2.1f,(y+wy)*4.5f,0,0,s+91);F th=.55f+.9f*(.5f+.5f*P(x*2,y*2,0,0,s+95));F d=fabsf(n)/th;return 1/(1+w*w*d*d);}
// signed distance (m) to the nearest of a family of long cracks that run along x, about fy of them per metre; each has its own offset, bends and jags
static F crack(F x,F y,int s,F fx,F fy,F jag){
 F t=(y+.050f*P(x*fx,y*fy*.35f,0,0,s)+jag*(.017f*fbm(x*7,y*7,0,0,s+7,3)+.0042f*fbm(x*36,y*36,0,0,s+9,3)))*fy;F best=9;
 for(int i=(int)floorf(t)-1;i<=(int)floorf(t)+1;i++){F d=t-(i+.12f+.76f*R(i,1,s,77));if(fabsf(d)<fabsf(best))best=d;}return best/fy;}
static inline F line(F d,F w){return expf(-d*d/(w*w));}
// distance between the two nearest seeds of a cell pattern: zero on the borders, which join up like the veins of a stone
static F cells(F x,F y,int s){int xi=(int)floorf(x),yi=(int)floorf(y);F d1=9,d2=9;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){F px=xi+i+R(xi+i,yi+j,s,81)-x,py=yi+j+R(xi+i,yi+j,s,82)-y,d=sqrtf(px*px+py*py);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}return d2-d1;}
// white marble: k is the grey amount. Veins are long cracks that run along x and never turn back; where one swells its two
// edges part, run on as thin dark threads and meet again, with pale grey stone between them.
static F marble(F X,F Y,int s){
 F cl=clampf(.5f+1.1f*fbm(X*6,Y*17,0,0,s+70,5),0,1),t=clampf(.5f+1.0f*fbm(X*9,Y*9,0,0,s+97,3),0,1),t2=clampf(.5f+1.0f*fbm(X*30,Y*30,0,0,s+98,2),0,1),k=0;
 static const F FY[4]={2.1f,3.7f,5.4f,2.6f},A[4]={0,.17f,-.26f,-.92f},G[4]={1.18f,.74f,.50f,.50f},WD[4]={.024f,.009f,.004f,.003f};
 for(int f=0;f<4;f++){int q=s+300*f;F c=cosf(A[f]),d=sinf(A[f]),x=X*c-Y*d,y=X*d+Y*c;
  F r=(y+.105f*P(x*1.25f,y*.55f,0,0,q)+.036f*fbm(x*4.6f,y*4.6f,0,0,q+20,3)+.0125f*fbm(x*21,y*21,0,0,q+40,3)+.0030f*fbm(x*90,y*90,0,0,q+45,2))*FY[f];
  for(int i=(int)floorf(r)-1;i<=(int)floorf(r)+1;i++){F o=R(i,1,q,77),D=(r-(i+.12f+.76f*o))/FY[f],a=fabsf(D);if(a>.16f)continue;
   F pr=ss(f?.02f:-.16f,f?.34f:.22f,P(x*1.55f+i*7.3f,i*3.17f+.4f,0,0,q+63)+.10f)*(.45f+.55f*R(i,2,q,78)),sw=clampf(.5f+1.15f*fbm(x*4.2f+i*5.1f,y*3.f,0,0,q+62,3),0,1),wd=WD[f]*sw*sw*(.4f+.6f*R(i,3,q,79)),e=fabsf(a-wd),far=D>0?1.f:.30f+.60f*t;
   F thread=line(e,.0010f+.0024f*t2*t)*(.25f+.75f*t2)*far+.42f*expf(-e/.0055f)*cl*(.3f+.7f*t),in=a<wd?1:expf(-(a-wd)/.005f),braid=line(cells(x*22,y*50,q+80),.15f)*t2;
   k+=G[f]*pr*(.60f*thread+in*(.08f+.20f*cl+.26f*braid*t)+(f?.05f:.20f)*expf(-a/(f?.018f:.050f))*cl*(D>0?1.f:.30f));}}
 return clampf(k+.15f*ss(.0f,.62f,fbm(X*2.2f,Y*6.4f,0,0,s+130,5))+.035f*(cl-.5f),0,1);}
static void calacatta(void){int W=2560,Hh=2048;F Lu=3.0f,Lv=2.4f;F*c=malloc(sizeof(F)*W*Hh*3);
 #pragma omp parallel for schedule(dynamic,16)
 for(int y=0;y<Hh;y++)for(int x=0;x<W;x++){F u=(x+.5f)/W*Lu,v=(y+.5f)/Hh*Lv;int tx=(int)(u/.6f),ty=(int)(v/.6f);F fu=u-tx*.6f,fv=v-ty*.6f;int id=ty*5+tx;
  F a=(R(id,1,3,9)<.76f?.72f:-.58f)+(R(id,4,3,9)-.5f)*.44f;F X=fu*cosf(a)-fv*sinf(a)+R(id,2,3,9)*40,Y=fu*sinf(a)+fv*cosf(a)+R(id,3,3,9)*40;
  F k=marble(X,Y,3000);F wh[3]=RGB(230,225,219),gr[3]=RGB(99,88,77);F*q=c+3*(y*W+x);col(q,wh,gr,k);
  F e=fminf(fminf(fu,.6f-fu),fminf(fv,.6f-fv));F g=ss(.0017f,.0007f,e);F gc[3]=RGB(150,143,135);for(int i=0;i<3;i++)q[i]=mixf(q[i],gc[i],g);
 }wr("calacatta_c",W,Hh,3,c);free(c);}
static void blackmarble(void){int W=1024;F*c=malloc(sizeof(F)*W*W*3);
 #pragma omp parallel for
 for(int y=0;y<W;y++)for(int x=0;x<W;x++){F X=x*1.f/W,Y=y*1.f/W;F A=.7f;F X2=X*cosf(A)-Y*sinf(A),Y2=X*sinf(A)+Y*cosf(A);F b=vein(X2*2.6f+4,Y2*2.6f,700,90),b2=vein(X2*5,Y2*5+2,740,120);F m=ss(-.1f,.4f,fbm(X*3,Y*3,0,0,780,3));F k=clampf(b*.70f*(.15f+m)+b2*.35f*m,0,1);F bk[3]=RGB(30,29,30),wt[3]=RGB(196,190,182);F*q=c+3*(y*W+x);col(q,bk,wt,k);F n=.02f*fbm(X*20,Y*20,0,0,800,3);for(int i=0;i<3;i++)q[i]+=n;}
 wr("blackmarble_c",W,W,3,c);free(c);}
static void stone(void){int W=1024;F*c=malloc(sizeof(F)*W*W*3);
 #pragma omp parallel for
 for(int y=0;y<W;y++)for(int x=0;x<W;x++){F X=x*4.f/W,Y=y*4.f/W;F n=fbm(X,Y,4,4,820,7),m=fbm(X*8,Y*8,32,32,850,4);F v=.5f+.62f*n+.18f*m;F a[3]=RGB(52,47,43),b[3]=RGB(98,90,83);F*q=c+3*(y*W+x);col(q,a,b,clampf(v,0,1));}
 wr("darkstone_c",W,W,3,c);free(c);}
static void terrazzo(void){int W=2048;F L=1.2f;F*c=malloc(sizeof(F)*W*W*3);
 F pal[7][3]={RGB(212,208,202),RGB(186,181,174),RGB(150,145,139),RGB(112,108,104),RGB(192,183,170),RGB(228,225,220),RGB(168,159,147)};
 #pragma omp parallel for schedule(dynamic,16)
 for(int y=0;y<W;y++)for(int x=0;x<W;x++){F*q=c+3*(y*W+x);F X=(x+.5f)/W,Y=(y+.5f)/W;F n=fbm(X*6,Y*6,6,6,900,3),n2=fbm(X*160,Y*160,160,160,905,2);F bs[3]=RGB(164,159,152);for(int i=0;i<3;i++)q[i]=bs[i]*(1+.05f*n+.10f*n2);
  int gs[5]={300,190,115,72,50};F pr[5]={.70f,.55f,.46f,.30f,.13f};
  for(int k=0;k<5;k++){int G=gs[k];F gx=X*G,gy=Y*G;gx+=.16f*P(X*G*2,Y*G*2,G*2,G*2,910+k);gy+=.16f*P(X*G*2,Y*G*2,G*2,G*2,920+k);int xi=(int)floorf(gx),yi=(int)floorf(gy);F d1=9,d2=9;int bi=0,bj=0;
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){int cx=md(xi+i,G),cy=md(yi+j,G);F px=xi+i+.12f+.76f*R(cx,cy,k,31)-gx,py=yi+j+.12f+.76f*R(cx,cy,k,32)-gy;F d=sqrtf(px*px+py*py);if(d<d1){d2=d1;d1=d;bi=cx;bj=cy;}else if(d<d2)d2=d;}
   if(R(bi,bj,k,33)<pr[k]){F sz=.10f+.22f*R(bi,bj,k,34);F a=ss(sz,sz+.05f,d2-d1);int p=(int)(R(bi,bj,k,35)*6.99f);F t=.92f+.16f*R(bi,bj,k,36)+.05f*n2;for(int i=0;i<3;i++)q[i]=mixf(q[i],mixf(bs[i],pal[p][i],.78f)*t,a*.9f);}}
  F e=fminf(fminf(fmodf(X*L,.6f),.6f-fmodf(X*L,.6f)),fminf(fmodf(Y*L,.6f),.6f-fmodf(Y*L,.6f)));F g=ss(.0016f,.0006f,e);for(int i=0;i<3;i++)q[i]=mixf(q[i],.50f,g*.6f);
 }wr("terrazzo_c",W,W,3,c);free(c);}
static void balc(void){int W=2048;F L=2.4f;F*c=malloc(sizeof(F)*W*W*3);   // 120 x 60 cm slabs, pale grey stone with flat patches and fine squiggles
 #pragma omp parallel for schedule(dynamic,16)
 for(int y=0;y<W;y++)for(int x=0;x<W;x++){F u=(x+.5f)/W*L,v=(y+.5f)/W*L;int tx=(int)(u/1.2f),ty=(int)(v/.6f);F fu=u-tx*1.2f,fv=v-ty*.6f;int id=ty*2+tx;F a=.16f+(R(id,3,1,41)-.5f)*.5f,X=fu*cosf(a)-fv*sinf(a)+R(id,1,1,41)*50,Y=fu*sinf(a)+fv*cosf(a)+R(id,2,1,41)*50;
  F w=fbm(X*2,Y*2,0,0,1000,4),w2=fbm(X*9,Y*9,0,0,1005,4),px=X+.10f*w+.030f*w2,py=Y+.07f*w+.022f*w2;
  F n=fbm(px*1.6f,py*3.0f,0,0,1020,6),cl=ss(-.10f,.40f,n),n2=fbm(px*3.4f+9,py*6.5f,0,0,1030,5),fl=ss(.03f,.12f,n2)*(.55f+.45f*ss(-.2f,.2f,fbm(X*20,Y*20,0,0,1035,3)))*ss(-.18f,.16f,n+.25f*w);   // cloud, and patches with a definite edge
  F eg=line(n2-.03f,.016f)*ss(-.05f,.25f,w2+.10f),mt=fbm(X*46,Y*58,0,0,1070,3),e=cells(px*6.5f,py*13,1045),m=ss(.06f,.40f,fbm(X*2.6f,Y*3.4f,0,0,1060,3)+.14f);
  F k=.40f*eg*(.4f+.6f*ss(-.2f,.3f,mt))+m*(.42f*line(e,.035f+.05f*fabsf(w2))*ss(-.15f,.25f,fbm(X*11,Y*13,0,0,1065,3))+.10f*expf(-e/.12f)*(.5f+mt));
  F A[3]=RGB(228,226,222),B[3]=RGB(176,172,167),D[3]=RGB(112,106,100);F*q=c+3*(y*W+x);col(q,A,B,clampf(cl*.55f+fl*.40f+.10f*mt,0,1));for(int i=0;i<3;i++)q[i]=mixf(q[i],D[i],clampf(k,0,1));
  F g=ss(.0028f,.0012f,fminf(fminf(fu,1.2f-fu),fminf(fv,.6f-fv)));for(int i=0;i<3;i++)q[i]=mixf(q[i],.40f,g);}
 wr("balcony_c",W,W,3,c);free(c);}
static void weave(void){int W=1024;int T=256;// threads across tile
 F*c=malloc(sizeof(F)*W*W),*h=malloc(sizeof(F)*W*W);
 #pragma omp parallel for
 for(int y=0;y<W;y++)for(int x=0;x<W;x++){F X=(x+.5f)/W*T,Y=(y+.5f)/W*T;X+=.35f*P(X/9,Y/9,0,0,1);X=fmodf(X+T,T);
  F wx=.22f*fbm(y*24.f/W,x*6.f/W,24,6,1100,3),wy=.22f*fbm(x*24.f/W,y*6.f/W,24,6,1130,3);F x2=(x+.5f)/W*T+wx,y2=(y+.5f)/W*T+wy;
  int i=(int)floorf(x2),j=(int)floorf(y2);F fx=x2-i-.5f,fy=y2-j-.5f;i=md(i,T);j=md(j,T);int over=(i+j)&1;
  F hw=sqrtf(clampf(1-4*fx*fx,0,1))*(over?1:.62f)*(over?.75f+.25f*cosf(fy*3.14159f):1),hh=sqrtf(clampf(1-4*fy*fy,0,1))*(over?.62f:1)*(over?1:.75f+.25f*cosf(fx*3.14159f));
  F bw=.80f+.40f*R(i,md((int)(y*7.f/W+R(i,0,0,2)*7),7),0,51),bh=.80f+.40f*R(j,md((int)(x*7.f/W+R(j,0,0,3)*7),7),1,52);
  F H0=hw>hh?hw:hh,B=hw>hh?bw:bh;h[y*W+x]=H0;F fuzz=fbm(x*256.f/W,y*256.f/W,256,256,1160,2);F big=fbm(x*3.f/W,y*3.f/W,3,3,1170,4);
  c[y*W+x]=clampf((.66f+.34f*H0)*(1+.55f*(B-1))*(1+.07f*fuzz)*(1+.06f*big)*.90f,0,1);}
 wr("weave_c",W,W,1,c);nrm("weave_n",W,W,h,.8f);free(c);free(h);}
static void rug1(void){int W=1536,Hh=1360;F*c=malloc(sizeof(F)*W*Hh*3); // worn vintage rug: pale ground, broken dark motif, beige and cool patches, faint border
 #pragma omp parallel for schedule(dynamic,16)
 for(int y=0;y<Hh;y++)for(int x=0;x<W;x++){F X=x*2.65f/W,Y=y*2.35f/Hh;
  F big=fbm(X*1.1f+3,Y*1.5f,0,0,1200,3),band=fbm(X*.7f,Y*9.f,0,0,1210,4),mid=fbm(X*9,Y*15,0,0,1220,4),fine=fbm(X*46,Y*70,0,0,1240,3),gr=R(x/2,y/2,3,71)-.5f,g1=R(x,y,4,72)-.5f;
  F ex=fminf(X,2.65f-X),ey=fminf(Y,2.35f-Y),e=fminf(ex,ey);F line=expf(-powf((e-.17f)/.010f,2))+expf(-powf((e-.335f)/.010f,2))+.45f*ss(.17f,.18f,e)*(1-ss(.325f,.335f,e));
  F mo=sinf(X*2*3.14159f/.265f)*sinf(Y*2*3.14159f/.235f)+.6f*sinf((X+Y)*2*3.14159f/.189f)*sinf((X-Y)*2*3.14159f/.189f);
  F wear=.30f*mid+.34f*fine+.17f*gr+.30f*band+.075f*mo*(e>.335f)+.16f*line;F th=.05f-.40f*big;F dkA=ss(th-.17f,th+.20f,wear),mdA=ss(th-.42f,th+.02f,wear+.10f*fbm(X*14,Y*48,0,0,1270,3));
  F lt[3]=RGB(192,184,174),cool[3]=RGB(182,177,171),be[3]=RGB(184,168,151),md3[3]=RGB(150,140,131),dk[3]=RGB(97,90,85);F*q=c+3*(y*W+x);
  col(q,lt,cool,ss(-.10f,.38f,fbm(X*1.7f+20,Y*2.1f,0,0,1260,4)));F b=.75f*ss(.02f,.42f,fbm(X*1.5f+9,Y*1.9f,0,0,1280,4));for(int i=0;i<3;i++){q[i]=mixf(q[i],be[i],b);q[i]=mixf(q[i],md3[i],.72f*mdA);q[i]=mixf(q[i],dk[i],.82f*dkA);}
  F row=.955f+.045f*sinf(Y*2*3.14159f/.0069f);F k=row*(1+.20f*gr+.12f*g1+.10f*fine);for(int i=0;i<3;i++)q[i]*=k;}
 wr("rug1_c",W,Hh,3,c);free(c);}
static void rug2(void){int W=1024;F L=.8f;F*c=malloc(sizeof(F)*W*W*3),*h=malloc(sizeof(F)*W*W);int NX=52,NY=88;
 #pragma omp parallel for
 for(int y=0;y<W;y++)for(int x=0;x<W;x++){F X=(x+.5f)/W*NX,Y=(y+.5f)/W*NY;int j=(int)Y;X+=(j&1)*.5f;int i=(int)floorf(X);F fx=X-i-.5f,fy=Y-j-.5f;i=md(i,NX);F r=sqrtf(fx*fx*3.2f+fy*fy*4.2f);F b=ss(1.05f,.25f,r);F v=R(i,j,0,61);F fz=fbm(x*200.f/W,y*200.f/W,200,200,1300,2);
  F lt[3]=RGB(206,200,193),dk[3]=RGB(118,114,111);F*q=c+3*(y*W+x);col(q,dk,lt,v*v*.95f);for(int k=0;k<3;k++)q[k]*=(.28f+.80f*b)*(1+.22f*fz);h[y*W+x]=b+.12f*fz;}
 wr("rug2_c",W,W,3,c);nrm("rug2_n",W,W,h,2.2f);free(c);free(h);}
static void plaster(void){int W=512;F*h=malloc(sizeof(F)*W*W);for(int y=0;y<W;y++)for(int x=0;x<W;x++)h[y*W+x]=fbm(x*40.f/W,y*40.f/W,40,40,1400,4)+.6f*fbm(x*9.f/W,y*9.f/W,9,9,1420,3);nrm("plaster_n",W,W,h,.32f);free(h);}
// herringbone wool for the bedroom throw
static void herring(void){int W=768;F L=.12f;F*c=malloc(sizeof(F)*W*W),*h=malloc(sizeof(F)*W*W);
 #pragma omp parallel for
 for(int y=0;y<W;y++)for(int x=0;x<W;x++){F X=(x+.5f)/W*8,Y=(y+.5f)/W*64;int col=(int)X;F fx=X-col;F d=(col&1)?fx:1-fx;F t=Y+d*8+.25f*fbm(x*30.f/W,y*30.f/W,30,30,1600,2);F s=t-floorf(t);F b=ss(.0f,.35f,s)*(1-ss(.65f,1.f,s));F edge=ss(.0f,.07f,fx)*(1-ss(.93f,1.f,fx));F f=fbm(x*300.f/W,y*300.f/W,300,300,1610,2);c[y*W+x]=clampf((.34f+.62f*b*(.55f+.45f*edge))*(1+.35f*f),0,1);h[y*W+x]=b*(.5f+.5f*edge)+.18f*f;}
 (void)L;wr("herring_c",W,W,1,c);nrm("herring_n",W,W,h,1.4f);free(c);free(h);}
// grained leather
static void leather(void){int W=512;F*h=malloc(sizeof(F)*W*W);
 #pragma omp parallel for
 for(int y=0;y<W;y++)for(int x=0;x<W;x++){int G=46;F gx=(x+.5f)/W*G+.35f*P(x*20.f/W,y*20.f/W,20,20,1700),gy=(y+.5f)/W*G+.35f*P(x*20.f/W,y*20.f/W,20,20,1701);int xi=(int)floorf(gx),yi=(int)floorf(gy);F d1=9,d2=9;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){int cx=md(xi+i,G),cy=md(yi+j,G);F px=xi+i+R(cx,cy,1,71)-gx,py=yi+j+R(cx,cy,2,71)-gy;F d=sqrtf(px*px+py*py);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}h[y*W+x]=ss(0.f,.28f,d2-d1)+.2f*fbm(x*12.f/W,y*12.f/W,12,12,1710,3);}
 nrm("leather_n",W,W,h,1.2f);free(h);}
// brushed metal, streaks along x
static void brushed(void){int W=512;F*h=malloc(sizeof(F)*W*W);
 #pragma omp parallel for
 for(int y=0;y<W;y++)for(int x=0;x<W;x++)h[y*W+x]=.36f+.11f*fbm(x*3.f/W,y*220.f/W,3,220,1800,3)+.07f*fbm(x*8.f/W,y*256.f/W,8,256,1810,2);
 wr("brushed_r",W,W,1,h);free(h);}
int main(void){herring();leather();brushed();floorTex();walnut();calacatta();blackmarble();stone();terrazzo();balc();weave();rug1();rug2();plaster();return 0;}
