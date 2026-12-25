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
// brushed oak. u along the grain (m), v across (m), pu = period along the grain. Out: td 0 light .. 1 dark, po = open pores, kn = knots.
// Oak has narrow yearly rings that begin with a row of wide pores. Cut lengthwise the rows become flames of short dark strokes, one inside the other;
// a third of the boards is cut towards the heart and shows straight lines instead.
static void oak(F u,F v,int id,F pu,F*td,F*po,F*kn){
  int sd=1000+id*31,flat=R(id,1,0,5)<.68f;F dir=R(id,2,0,5)<.5f?-1.f:1.f,vo=(R(id,3,0,5)-.5f)*.10f,w0=.030f+.050f*R(id,4,0,5),slope=.026f+.030f*R(id,5,0,5);
  F heart=w0+slope*(dir>0?u:2.4f-u)+.0050f*P(u*2.f,id*.7f,(int)(pu*2),0,sd)+.0016f*P(u*7.f,id*.7f,(int)(pu*7),0,sd+1);
  F kd=0,kr=0;for(int k=0;k<2;k++)if(R(id,7,k,5)<(k?.22f:.46f)){F ku=.12f+1.7f*R(id,8,k,5),kv=(R(id,9,k,5)-.5f)*.13f,du=u-ku,dv=v-kv,s=.0050f+.0080f*R(id,10,k,5);
   F an=atan2f(dv,du*.6f),d=sqrtf(du*du*.36f+dv*dv)*(1+.30f*P(an*1.3f+3,id*1.9f,0,0,sd+2)+.12f*P(an*4.f,id*2.9f,0,0,sd+3));                // no circle: lobed, drawn out along the board
   F far=sqrtf(du*du*.10f+dv*dv);heart+=.0125f*expf(-far*far/(s*s*9));F kc=ss(s*1.15f,s*.45f,d);kr=fmaxf(kr,ss(s*3.0f,s*.9f,d)*(1-kc));
   F split=ss(.0011f,.0003f,fabsf(dv-.35f*du+.0025f*P(du*120,id,0,0,sd+4)))*ss(s*1.6f,s*.6f,d);kd=fmaxf(kd,fmaxf(kc,split));}
  F a=v+vo+.0075f*fbm(u*1.5f,v*9+id*3.7f,(int)(pu*1.5f+.5f),0,sd+5,3)+.0030f*fbm(u*8,v*46,(int)(pu*8),0,sd+6,3)+.0013f*fbm(u*30,v*240,(int)(pu*30),0,sd+7,2);
  F r=flat?sqrtf(a*a*1.25f+heart*heart):.30f+a*.82f+heart*.16f;F ring=.0036f+.0022f*R(id,11,0,5),q=r/ring;q+=1.2f*P(q*.17f,id*.7f,0,0,sd+8);
  F f=q-floorf(q),yr=R((int)floorf(q),id,4,8),row=(1-ss(.16f,.52f,f))*ss(0,.05f,f),late=ss(.45f,.95f,f)*(1-ss(.97f,1.f,f));
  F st=ss(-.10f,.46f,P(u*34,v*620,(int)(pu*34),0,sd+9)),st2=ss(.05f,.55f,P(u*80,v*950,(int)(pu*80),0,sd+10));    // the strokes themselves, 1 to 3 cm and shorter than a centimetre
  F broad=fbm(u*.75f,v*11,(int)(pu*.75f),0,sd+11,3),cloud=fbm(u*3,v*13,(int)(pu*3),0,sd+12,3),streak=fbm(u*2,v*120,(int)(pu*2),0,sd+13,3);
  F gather=.46f+.54f*ss(-.30f,.40f,P(u*1.5f,v*9,(int)(pu*1.5f+.5f),0,sd+14));                                      // the figure is strong here and faint there
  *po=clampf((row*(.35f+.65f*yr)*(.40f+.60f*st)+.50f*st2*(.25f+.75f*row))*gather,0,1);
  *td=clampf(.34f+.36f*broad+.30f*cloud+.26f*streak+.10f*late*yr+.50f*kr,0,1.2f);*kn=kd;
}
static void floorTex(void){int W=4096,Hh=2048;F Lu=4.0f,Lv=2.0f;int rows=10;F pw=Lv/rows;F*c=malloc(sizeof(F)*W*Hh*3),*h=malloc(sizeof(F)*W*Hh),*ro=malloc(sizeof(F)*W*Hh);
 F lt[3]=RGB(177,141,105),dk[3]=RGB(117,82,53),pc[3]=RGB(76,49,31),kc[3]=RGB(66,42,28);
 #pragma omp parallel for schedule(dynamic,16)
 for(int y=0;y<Hh;y++)for(int x=0;x<W;x++){F u=(x+.5f)/W*Lu,v=(y+.5f)/Hh*Lv;int row=(int)(v/pw);F fv=v-(row+.5f)*pw;
  F j0=R(row,1,1,77)*Lu; F l0=.40f+.2f*R(row,2,1,77); F t=(u-j0)/Lu;t-=floorf(t);int seg=t>l0;F du=fminf(fabsf(t),fminf(fabsf(1-t),fabsf(t-l0)))*Lu;int id=row*2+seg;
  F td,po,kn;F ub=(seg?t-l0:t)*Lu;oak(ub,fv*(R(id,6,6,6)>.5f?1:-1),id,Lu,&td,&po,&kn);
  F*q=c+3*(y*W+x);col(q,lt,dk,clampf(td,0,1.2f));for(int i=0;i<3;i++)q[i]=mixf(mixf(q[i],pc[i],po*.86f),kc[i],kn*.82f);
  F tone=1+(R(id,8,2,5)-.5f)*.24f,warm=(R(id,8,3,5)-.5f)*.060f;q[0]*=tone*(1+warm*.4f);q[1]*=tone;q[2]*=tone*(1-warm);
  F e=fminf(pw*.5f-fabsf(fv),du); F gap=ss(.0016f,.0004f,e),bev=ss(.0045f,.0008f,e);
  for(int i=0;i<3;i++)q[i]*=(1-(.56f+.10f*i)*gap)*(1-(.12f+.04f*i)*bev);
  h[y*W+x]=-.9f*bev-1.2f*gap-.42f*po-.10f*td-.5f*kn+(R(id,1,8,5)-.5f)*.05f;
  ro[y*W+x]=clampf(.40f+.18f*po+.07f*td+.05f*fbm(u*5,v*5,20,10,60,3)+.25f*gap+.12f*kn,0,1);
 }
 wr("floor_c",W,Hh,3,c);nrm("floor_n",W,Hh,h,1.1f);wr("floor_r",W,Hh,1,ro);free(c);free(h);free(ro);}
// walnut veneer: leaves 25 cm wide, by turns cut through the middle of the log (tall arches of the yearly rings) and from its side (straight grain).
// The figure comes from soft bands of colour between 3 mm and 6 cm wide; the pores are no more than a faint, very fine stroke.
static void walnut(void){int W=2048,Hh=2048;F Lu=4.0f,Lv=1.5f;F*c=malloc(sizeof(F)*W*Hh*3);
 F lt[3]=RGB(126,101,79),mdl[3]=RGB(93,70.5f,55),dk[3]=RGB(45.5f,32,25.5f);
 #pragma omp parallel for schedule(dynamic,16)
 for(int y=0;y<Hh;y++)for(int x=0;x<W;x++){F u=(y+.5f)/Hh*Lu,v=(x+.5f)/W*Lv;
  int leaf=(int)(v/.25f),fl=leaf&1,sd=2100+leaf*37;F lv=v-(leaf+.5f)*.25f;
  // distance from the heart of the log: it grows steadily for half the leaf and falls again for the other half, which draws open arches one inside the other
  F ph=2*3.14159265f*(u/Lu+R(leaf,3,0,5)),tri=asinf(.995f*sinf(ph))*.6366f,open=1-ss(.60f,.86f,fabsf(tri));   // where it turns back the rings would close to ovals: there they fade away
  F heart=.120f+.090f*tri+.0045f*P(u*1.25f,leaf*1.7f,5,0,sd+1),vo=(R(leaf,1,0,5)-.5f)*.06f+.022f*P(u*.5f,leaf*2.3f,2,0,sd+2);
  F a=lv+vo+.0085f*fbm(u*1.5f,v*14,6,21,sd+3,3)+.0016f*fbm(u*7,v*80,28,120,sd+4,2)+.0008f*fbm(u*22,v*260,88,390,sd+6,2),r=fl?sqrtf(a*a*1.9f+heart*heart):.18f+a*.55f+.35f*heart;
  F ring=fl?.0084f:.0078f,q=r/ring;q+=1.1f*P(q*.23f,leaf*.7f,0,0,sd+5);F f=q-floorf(q),rr=R((int)floorf(q),leaf,4,8),late=ss(.0f,.66f,f)*(1-ss(.70f,1.f,f))*(.10f+.90f*rr*rr)*(.45f+.9f*ss(-.35f,.45f,P(u*2.2f,q*.6f,9,0,sd+7)));
  F wide=fbm(u*.25f,v*8,1,12,2301,3),band=fbm(u*.5f,v*36,2,54,2310,3),line=fbm(u*.75f,v*150,3,225,2320,3),hair=fbm(u*5.f,v*460,20,690,2330,2);
  F edge=ss(.095f,.125f,fabsf(lv)),t=.42f+.42f*wide+.50f*band+.40f*line+.20f*hair+(late-.17f)*(fl?.30f*open:.24f)*(1-edge);
  F deep=ss(.20f,.52f,fbm(u*.5f,v*54,2,81,2340,3))*ss(-.10f,.35f,P(u*.75f,v*4,3,6,2350));t+=.34f*deep*(fl?ss(.02f,.05f,fabsf(a)):1.f);                    // a few long, almost black streaks
  F pore=ss(.34f,.72f,P(u*60,v*1024,240,1536,2360))*(.35f+.65f*late);
  t=clampf(t,0,1.2f);F*o=c+3*(y*W+x);if(t<.5f)col(o,lt,mdl,t*2);else col(o,mdl,dk,(t-.5f)*1.7f);
  F red=.030f*fbm(u*.5f,v*14,2,21,2370,3);o[0]*=1+red;o[2]*=1-red;for(int i=0;i<3;i++)o[i]*=1-.20f*pore;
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
// the same in metres, so that the lines keep their width when the cells are drawn out in one direction
static F net(F x,F y,F sx,F sy,int s){const F h=.0003f;F e=cells(x*sx,y*sy,s),a=(cells((x+h)*sx,y*sy,s)-e)/h,b=(cells(x*sx,(y+h)*sy,s)-e)/h;return e/fmaxf(sqrtf(a*a+b*b),2.f);}
// white marble: k is the grey amount, dk how much of it is the dark core of a vein. X runs along the veins.
// The stone broke along bands: there the cracks part and meet again as a net of thin threads with grey stone between them; a few long cracks cross the whole slab.
static F marble(F X,F Y,int s,F*dk){
 F wx=.050f*fbm(X*3.1f,Y*3.1f,0,0,s,4),wy=.060f*fbm(X*2.1f,Y*2.1f,0,0,s+11,3)+.0135f*fbm(X*15,Y*15,0,0,s+21,4)+.0042f*fbm(X*70,Y*70,0,0,s+31,3),x=X+wx,y=Y+wy;
 F t=clampf(.5f+1.05f*fbm(X*9,Y*9,0,0,s+97,3),0,1),t2=clampf(.5f+1.05f*fbm(X*34,Y*34,0,0,s+98,2),0,1),cl=clampf(.5f+1.15f*fbm(X*6,Y*17,0,0,s+70,5),0,1);
 F b=fbm(x*1.05f,y*4.1f,0,0,s+41,3),band=ss(-.04f,.32f,b),core=ss(.20f,.46f,b),k=0,d=0;
 F e1=net(x,y,4.0f,12.5f,s+50),e2=net(x,y,9.5f,29.f,s+60),e3=net(x,y,24.f,62.f,s+66);
 F l1=line(e1,.0009f+.0026f*t2*t)+.36f*expf(-e1/.0075f)*cl,l2=line(e2,.0008f+.0014f*t2)+.24f*expf(-e2/.0045f)*cl,l3=line(e3,.0011f)*t2;
 k+=band*(.50f*l1*(.30f+.70f*t)+.42f*l2*ss(.15f,.70f,t)+.10f*cl)+core*(.17f*l3+.12f*cl);d+=core*l1*(.35f+.65f*t2);
 static const F FY[3]={2.1f,3.4f,2.4f},A[3]={0,.24f,-.62f},G[3]={.95f,.44f,.30f};
 for(int f=0;f<3;f++){int q=s+300*f;F c=cosf(A[f]),sn=sinf(A[f]),u=X*c-Y*sn,v=X*sn+Y*c;
  F r=(v+.11f*P(u*1.2f,v*.55f,0,0,q)+.040f*fbm(u*4.4f,v*4.4f,0,0,q+20,3)+.0165f*fbm(u*19,v*19,0,0,q+40,4)+.0042f*fbm(u*95,v*95,0,0,q+45,3))*FY[f];
  for(int i=(int)floorf(r)-1;i<=(int)floorf(r)+1;i++){F o=R(i,1,q,77),D=(r-(i+.12f+.76f*o))/FY[f],a=fabsf(D);if(a>.14f)continue;
   F pr=ss(-.16f,.24f,P(u*1.7f+i*7.3f,i*3.17f+.4f,0,0,q+63)+.06f)*(.40f+.60f*R(i,2,q,78)),sw=clampf(.5f+1.2f*fbm(u*5.f+i*5.1f,v*4.f,0,0,q+62,3),0,1),wd=(f?.0035f:.017f)*sw*sw*(.3f+.7f*R(i,3,q,79)),e=fabsf(a-wd);
   F th=line(e,.0008f+.0024f*t2*t)*(.20f+.80f*t2)*(D>0?1.f:.35f+.65f*t)+.40f*expf(-e/.0048f)*cl*(.25f+.75f*t),in=a<wd?1:expf(-(a-wd)/.004f);
   k+=G[f]*pr*(.52f*th+in*(.06f+.20f*cl+.24f*l3)+(f?.04f:.15f)*expf(-a/(f?.016f:.040f))*cl*(D>0?1.f:.25f));if(!f)d+=pr*in*t2*.8f;}}
 k+=.22f*ss(-.02f,.50f,fbm(X*1.9f,Y*6.0f,0,0,s+130,5))+.045f*(cl-.5f);*dk=clampf(d,0,1);return clampf(k,0,1);}
static void calacatta(void){int W=2560,Hh=2048;F Lu=3.0f,Lv=2.4f;F*c=malloc(sizeof(F)*W*Hh*3);
 #pragma omp parallel for schedule(dynamic,16)
 for(int y=0;y<Hh;y++)for(int x=0;x<W;x++){F u=(x+.5f)/W*Lu,v=(y+.5f)/Hh*Lv;int tx=(int)(u/.6f),ty=(int)(v/.6f);F fu=u-tx*.6f,fv=v-ty*.6f;int id=ty*5+tx;
  F a=(R(id,1,3,9)<.86f?.70f:-.58f)+(R(id,4,3,9)-.5f)*.34f;F X=fu*cosf(a)-fv*sinf(a)+R(id,2,3,9)*40,Y=fu*sinf(a)+fv*cosf(a)+R(id,3,3,9)*40;
  F dk,k=clampf(marble(X,Y,3000,&dk)*1.55f,0,1);F wh[3]=RGB(237,235,232),gr[3]=RGB(130,125,120),bk[3]=RGB(91,87,83);F*q=c+3*(y*W+x);for(int i=0;i<3;i++)gr[i]=mixf(gr[i],bk[i],dk*.8f);col(q,wh,gr,k);
  F e=fminf(fminf(fu,.6f-fu),fminf(fv,.6f-fv));F g=ss(.0017f,.0007f,e);F gc[3]=RGB(150,147,143);for(int i=0;i<3;i++)q[i]=mixf(q[i],gc[i],g);
 }wr("calacatta_c",W,Hh,3,c);free(c);}
static void blackmarble(void){int W=1024;F*c=malloc(sizeof(F)*W*W*3);
 #pragma omp parallel for
 for(int y=0;y<W;y++)for(int x=0;x<W;x++){F X=x*1.f/W,Y=y*1.f/W;F A=.7f;F X2=X*cosf(A)-Y*sinf(A),Y2=X*sinf(A)+Y*cosf(A);F b=vein(X2*2.6f+4,Y2*2.6f,700,90),b2=vein(X2*5,Y2*5+2,740,120);F m=ss(-.1f,.4f,fbm(X*3,Y*3,0,0,780,3));F b3=vein(X2*8+9,Y2*8,760,150);F k=clampf(b*.80f*(.25f+m)+b2*.62f*(.2f+m)+b3*.38f*(.3f+m),0,1);F bk[3]=RGB(24,23,24),wt[3]=RGB(214,209,202);F*q=c+3*(y*W+x);col(q,bk,wt,k);F n=.02f*fbm(X*20,Y*20,0,0,800,3);for(int i=0;i<3;i++)q[i]+=n;}
 wr("blackmarble_c",W,W,3,c);free(c);}
// dark stone of the worktop and the wall behind it: light flecks and a fine grain over soft clouds; a few hair-thin veins that come and go
static void stone(void){int W=2048,Hh=1024;F Lu=2.4f,Lv=1.2f;F*c=malloc(sizeof(F)*W*Hh*3);
 #pragma omp parallel for schedule(dynamic,16)
 for(int y=0;y<Hh;y++)for(int x=0;x<W;x++){F X=(x+.5f)/W*Lu,Y=(y+.5f)/Hh*Lv;
  F wx=.010f*fbm(X*45,Y*45,108,54,861,3),wy=.010f*fbm(X*45,Y*45,108,54,862,3),Xw=X+wx,Yw=Y+wy;                               // bends the noise, which would otherwise show its square raster
  F n=fbm(Xw*2.5f,Yw*2.5f,6,3,820,6),m=fbm(Xw*20,Yw*20,48,24,850,4),g=fbm(Xw*110,Yw*110,264,132,860,3);
  F fl=0;for(int k=0;k<2;k++){F S_=k?260.f:120.f,px=Xw*S_,py=Yw*S_;int xi=(int)floorf(px),yi=(int)floorf(py),px_=(int)(Lu*S_),py_=(int)(Lv*S_);     // flecks, each with its own size and light
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){int cx=md(xi+i,px_),cy=md(yi+j,py_);F on=R(cx,cy,k,871);if(on>.30f)continue;F dx=xi+i+R(cx,cy,k,872)-px,dy=yi+j+R(cx,cy,k,873)-py,w=.16f+.30f*R(cx,cy,k,874);fl+=expf(-(dx*dx+dy*dy)/(w*w))*(.25f+.75f*R(cx,cy,k,875))*(k?.7f:1.f);}}
  F k=0;static const F AN[3]={.52f,-.86f,1.18f},FQ[3]={3.1f,2.0f,1.5f},GN[3]={.26f,.19f,.14f};
  for(int f=0;f<3;f++){F X2=X*cosf(AN[f])-Y*sinf(AN[f])+f*7.3f,Y2=X*sinf(AN[f])+Y*cosf(AN[f])+f*3.1f,d=fabsf(crack(X2,Y2,870+f*40,1.1f,FQ[f],.8f)),on=ss(.02f,.42f,P(X2*1.7f,Y2*2.3f,0,0,873+f)+.12f);k+=GN[f]*on*(line(d,.0006f+.0005f*on)+.16f*expf(-d/.004f))*(.35f+.65f*ss(-.1f,.3f,m));}
  F a[3]=RGB(36,32,28),b[3]=RGB(78,71,63),w[3]=RGB(176,164,146);F*q=c+3*(y*W+x);col(q,a,b,clampf(.34f+.52f*n+.42f*m+.50f*g+.38f*fl*(.5f+.9f*ss(-.3f,.4f,m)),0,1.25f));k=clampf(k,0,.45f);for(int i=0;i<3;i++)q[i]=mixf(q[i],w[i],k);}
 wr("darkstone_c",W,Hh,3,c);free(c);}
static void terrazzo(void){int W=2048;F L=1.2f;F*c=malloc(sizeof(F)*W*W*3);
 F pal[8][3]={RGB(238,235,230),RGB(224,219,211),RGB(206,199,190),RGB(174,167,159),RGB(136,129,122),RGB(222,211,196),RGB(246,244,240),RGB(192,181,168)};
 #pragma omp parallel for schedule(dynamic,16)
 for(int y=0;y<W;y++)for(int x=0;x<W;x++){F*q=c+3*(y*W+x);F X=(x+.5f)/W,Y=(y+.5f)/W;int tx=(int)(X*2),ty=(int)(Y*2),td=ty*2+tx;F n=fbm(X*6,Y*6,6,6,900,3),n2=fbm(X*170,Y*170,170,170,905,2);F tn=1+(R(td,5,1,37)-.5f)*.05f;F bs[3]=RGB(188,183,175);for(int i=0;i<3;i++)q[i]=bs[i]*(1+.06f*n+.12f*n2)*tn;
  int gs[7]={330,200,120,76,50,33,22};F pr[7]={.72f,.56f,.42f,.34f,.26f,.17f,.08f};
  for(int k=0;k<7;k++){int G=gs[k];F gx=X*G,gy=Y*G;gx+=.17f*P(X*G*2,Y*G*2,G*2,G*2,910+k);gy+=.17f*P(X*G*2,Y*G*2,G*2,G*2,920+k);int xi=(int)floorf(gx),yi=(int)floorf(gy);F d1=9,d2=9;int bi=0,bj=0;
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){int cx=md(xi+i,G),cy=md(yi+j,G);F px=xi+i+.10f+.80f*R(cx,cy,k,31)-gx,py=yi+j+.10f+.80f*R(cx,cy,k,32)-gy;F el=.6f+.8f*R(cx,cy,k,38);px*=el;py/=el;F d=sqrtf(px*px+py*py);if(d<d1){d2=d1;d1=d;bi=cx;bj=cy;}else if(d<d2)d2=d;}
   if(R(bi,bj,k,33)<pr[k]){F sz=.12f+.24f*R(bi,bj,k,34);F w=.0011f*G/L*.5f;F a=ss(sz,sz+w+.02f,d2-d1);F h=R(bi,bj,k,35);int p=(int)(h*7.99f);if(k>4&&(p==4||p==3))p=1;F t=.95f+.12f*R(bi,bj,k,36)+.05f*n2+.05f*fbm(X*60+bi,Y*60,0,0,940,3);for(int i=0;i<3;i++)q[i]=mixf(q[i],mixf(bs[i],pal[p][i],.80f)*t,a*.93f);}}
  F e=fminf(fminf(fmodf(X*L,.6f),.6f-fmodf(X*L,.6f)),fminf(fmodf(Y*L,.6f),.6f-fmodf(Y*L,.6f)));F g=ss(.0018f,.0008f,e);for(int i=0;i<3;i++)q[i]=mixf(q[i],.46f,g*.75f);
 }wr("terrazzo_c",W,W,3,c);free(c);}
// a stack of thin layers seen from above: every step of the noise begins with a crisp, ragged edge and fades out towards the next one
static F layer(F n,F e){F f=n-floorf(n);return ss(0,e,f)*(1-f)*(1-.35f*f);}
static void balc(void){int W=2048;F Lu=1.8f,Lv=2.4f;F*c=malloc(sizeof(F)*W*W*3);   // 90 x 60 cm slabs: pale stone in flat overlapping layers that run across the terrace, with loose bands of fine dark grit and squiggles
 #pragma omp parallel for schedule(dynamic,16)
 for(int y=0;y<W;y++)for(int x=0;x<W;x++){F u=(x+.5f)/W*Lu,v=(y+.5f)/W*Lv;int tx=(int)(u/.9f),ty=(int)(v/.6f);F fu=u-tx*.9f,fv=v-ty*.6f;int id=ty*2+tx;F a=(R(id,3,1,41)-.5f)*.5f;
  F X=(fu*cosf(a)-fv*sinf(a)+R(id,1,1,41)*50),Y=(fu*sinf(a)+fv*cosf(a)+R(id,2,1,41)*50)*.56f;           // stretched along the short side
  F w=fbm(X*2.6f,Y*2.6f,0,0,1000,3),wb=fbm(X*2.6f+40,Y*2.6f,0,0,1002,3),w2=fbm(X*11,Y*11,0,0,1005,3),wc=fbm(X*11+40,Y*11,0,0,1007,3),w3=fbm(X*52,Y*46,0,0,1010,3),px=X+.13f*w+.034f*w2+.0085f*w3,py=Y+.13f*wb+.034f*wc+.0085f*w3;
  F n1=fbm(px*2.1f,py*2.6f,0,0,1100,3),n2=fbm(px*4.6f+9,py*5.4f,0,0,1110,3),n3=fbm(px*8.5f+3,py*10.f,0,0,1120,3),mt=fbm(X*60,Y*60,0,0,1070,4),cl=fbm(px*1.7f+30,py*2.f,0,0,1130,3);
  F l1=layer(n1*3.1f+.3f*id,.05f),l2=layer(n2*3.4f+.17f*id,.06f),l3=layer(n3*2.6f,.10f);
  F tone=.42f*l1+.27f*l2+.13f*l3*ss(-.1f,.3f,cl)+.46f*cl+.06f*mt;
  F gp=ss(.175f,.190f,n2+.10f*w)*ss(-.03f,.10f,cl+.5f*w2);tone+=.36f*gp*(.75f+.5f*mt);                      // a few flat grey patches with a definite edge
  F wh=ss(.200f,.215f,-n2+.12f*wb);tone-=.26f*wh;                                                          // and almost white ones
  F ed=line(n1*3.1f+.3f*id-floorf(n1*3.1f+.3f*id+.5f),.085f),ed2=line(n2*3.4f+.17f*id-floorf(n2*3.4f+.17f*id+.5f),.10f),band=clampf(ed*ss(-.05f,.25f,w2+.6f*cl)+.6f*ed2*ss(.0f,.3f,wc)+.55f*gp*ss(.05f,.3f,w2),0,1);   // the grit gathers along the edges
  F s1=fbm(px*24+3,py*22,0,0,1080,4),s2=fbm(X*70,Y*64+5,0,0,1085,3),sq=fmaxf(line(s1,.020f+.05f*fabsf(w3)),.75f*line(s2,.05f))*ss(-.22f,.18f,fbm(X*19,Y*17,0,0,1065,3)),gr=ss(.12f,.34f,fbm(X*150,Y*130,0,0,1095,3));
  F k=clampf(band*(1.05f*sq+.55f*gr+.10f)+.34f*sq*ss(.10f,.32f,w2+.5f*w),0,1);
  F A[3]=RGB(224,222,219),B[3]=RGB(158,155,151),D[3]=RGB(98,94,90);F*q=c+3*(y*W+x);col(q,A,B,clampf(tone,0,1));for(int i=0;i<3;i++)q[i]=mixf(q[i],D[i],k*.80f);
  F g=ss(.0024f,.0010f,fminf(fminf(fu,.9f-fu),fminf(fv,.6f-fv)));for(int i=0;i<3;i++)q[i]=mixf(q[i],.46f,g);}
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
static void rug1(void){int W=1536,Hh=2320;F Lu=2.12f,Lv=3.20f;F*c=malloc(sizeof(F)*W*Hh*3); // distressed rug: pale ground, worn dark patches drawn out across the width, looped pile
 #pragma omp parallel for schedule(dynamic,16)
 for(int y=0;y<Hh;y++)for(int x=0;x<W;x++){F X=(x+.5f)/W*Lu,Y=(y+.5f)/Hh*Lv;
  int NX=(int)(Lu/.0056f),NY=(int)(Lv/.0046f);F gx=X/Lu*NX,gy=Y/Lv*NY;int j=(int)gy;gx+=(j&1)*.5f+.35f*(R(j,0,1,63)-.5f);int i=(int)floorf(gx);F fx=gx-i-.5f,fy=gy-j-.5f,lp=ss(1.02f,.18f,sqrtf(fx*fx*3.1f+fy*fy*3.6f)),lr=R(i,j,2,64),l2=R(i,j,3,65);
  F Xl=(i+.5f)/NX*Lu,Yl=(j+.5f)/NY*Lv; // colour changes from loop to loop, not inside a loop
  F big=fbm(Xl*.95f+3,Yl*1.05f,0,0,1200,3),st=fbm(Xl*1.7f,Yl*8.5f,0,0,1210,4),mid=fbm(Xl*6.5f,Yl*15,0,0,1220,4),fine=fbm(Xl*26,Yl*58,0,0,1240,3);
  F w=.80f*big+.34f*st+.62f*mid+.52f*fine+.26f*(lr-.5f)+.06f,dA=ss(-.30f,.20f,w),dB=ss(.02f,.46f,w),cool=ss(-.05f,.28f,fbm(Xl*1.2f+31,Yl*1.1f,0,0,1260,3)),warm=ss(.0f,.35f,fbm(Xl*1.6f+9,Yl*1.9f,0,0,1280,3));
  F lt[3]=RGB(182,173,161),be[3]=RGB(174,157,137),md3[3]=RGB(121,112,102),dk[3]=RGB(68,60,53),bl[3]=RGB(80,81,84);F*q=c+3*(y*W+x);
  for(int k=0;k<3;k++){F a=mixf(lt[k],be[k],warm*.8f),d=mixf(dk[k],bl[k],cool);a=mixf(a,md3[k],dA*.86f);a=mixf(a,d,dB*.90f);q[k]=a*(.76f+.42f*lp)*(.86f+.30f*l2);}}
 wr("rug1_c",W,Hh,3,c);free(c);}
static void rug2(void){int W=1024;F L=.8f;F*c=malloc(sizeof(F)*W*W*3),*h=malloc(sizeof(F)*W*W);int NX=52,NY=88;
 #pragma omp parallel for
 for(int y=0;y<W;y++)for(int x=0;x<W;x++){F X=(x+.5f)/W*NX,Y=(y+.5f)/W*NY;int j=(int)Y;X+=(j&1)*.5f;int i=(int)floorf(X);F fx=X-i-.5f,fy=Y-j-.5f;i=md(i,NX);F r=sqrtf(fx*fx*3.2f+fy*fy*4.2f);F b=ss(1.05f,.25f,r);F v=R(i,j,0,61);F fz=fbm(x*200.f/W,y*200.f/W,200,200,1300,2);
  F lt[3]=RGB(206,200,193),dk[3]=RGB(118,114,111);F*q=c+3*(y*W+x);col(q,dk,lt,v*v*.95f);for(int k=0;k<3;k++)q[k]*=(.28f+.80f*b)*(1+.22f*fz);h[y*W+x]=b+.12f*fz;}
 wr("rug2_c",W,W,3,c);nrm("rug2_n",W,W,h,2.2f);free(c);free(h);}
static void plaster(void){int W=512;F*h=malloc(sizeof(F)*W*W);for(int y=0;y<W;y++)for(int x=0;x<W;x++)h[y*W+x]=fbm(x*40.f/W,y*40.f/W,40,40,1400,4)+.6f*fbm(x*9.f/W,y*9.f/W,9,9,1420,3);nrm("plaster_n",W,W,h,.32f);free(h);}
static void stucco(void){int W=768;F*c=malloc(sizeof(F)*W*W),*h=malloc(sizeof(F)*W*W);
 #pragma omp parallel for
 for(int y=0;y<W;y++)for(int x=0;x<W;x++){F g=fbm(x*190.f/W,y*190.f/W,190,190,1900,2),m=fbm(x*70.f/W,y*70.f/W,70,70,1910,3),b=fbm(x*5.f/W,y*5.f/W,5,5,1920,3),pit=ss(.16f,.46f,g+.5f*m);c[y*W+x]=clampf(.80f+.05f*b+.10f*m-.30f*pit+.07f*(R(x,y,1,66)-.5f),0,1);h[y*W+x]=-pit+.7f*m;}
 wr("stucco_c",W,W,1,c);nrm("stucco_n",W,W,h,1.1f);free(c);free(h);}
static void crock(void){int W=768,Hh=300;F*c=malloc(sizeof(F)*W*Hh*3); // pale stone with sand-coloured veins, for the utensil jar
 #pragma omp parallel for
 for(int y=0;y<Hh;y++)for(int x=0;x<W;x++){F X=x/(F)W,Y=y/(F)Hh*.39f;F A=.7f,X2=X*cosf(A)-Y*sinf(A),Y2=X*sinf(A)+Y*cosf(A),v=vein(X2*5+3,Y2*7,2100,300)*.9f+vein(X2*9+1,Y2*12+4,2120,360)*.5f,cl=ss(-.1f,.4f,fbm(X*5,Y*9,0,0,2140,4)),g=fbm(X*70,Y*70,0,0,2150,2);F a[3]=RGB(230,224,214),b[3]=RGB(203,188,166),d[3]=RGB(148,120,92);F*q=c+3*(y*W+x);col(q,a,b,clampf(.55f*cl+.12f*g,0,1));for(int i=0;i<3;i++)q[i]=mixf(q[i],d[i],clampf(v*.8f,0,.8f));}
 wr("crock_c",W,Hh,3,c);free(c);}
// herringbone wool for the two blankets: six bands, thin ribs of pale yarn over a dark ground, hairy
static void herring(void){int W=768;F*c=malloc(sizeof(F)*W*W),*h=malloc(sizeof(F)*W*W);
 #pragma omp parallel for
 for(int y=0;y<W;y++)for(int x=0;x<W;x++){F X=(y+.5f)/W*6,Y=(x+.5f)/W*44;int k=(int)X;F fx=X-k,d=(k&1)?fx:1-fx,t=Y+d*8.4f+.20f*fbm(x*30.f/W,y*30.f/W,30,30,1600,2),s=t-floorf(t);
  F b=ss(.0f,.26f,s)*(1-ss(.44f,.74f,s)),edge=ss(.0f,.05f,fx)*(1-ss(.95f,1.f,fx)),knot=.5f+.5f*sinf(6.2832f*(d*8.4f*.5f+.5f*(int)floorf(t))); // the rib is made of single stitches
  F f=fbm(x*256.f/W,y*256.f/W,256,256,1610,2),g=fbm(x*22.f/W,y*22.f/W,22,22,1620,3);
  c[y*W+x]=clampf((.34f+.60f*b*(.80f+.20f*edge)*(.80f+.20f*knot))*(1+.62f*f)*(1+.18f*g),0,1);h[y*W+x]=b*(.75f+.25f*edge)*(.85f+.15f*knot)+.26f*f;}
 wr("herring_c",W,W,1,c);nrm("herring_n",W,W,h,1.7f);free(c);free(h);}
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
// ./tex            all of them
// ./tex walnut     only the ones named
// creases of ironed cotton: sharp short folds, some of them in fans, over a soft swell
static void crease(void){enum{N=150};int W=1024;F*h=malloc(sizeof(F)*W*W);static F c[N][8];uint32_t s=91;
 #define R1 (s=s*1664525u+1013904223u,(F)(s>>8)/16777216.f)
 F px=0,py=0,pa=0;for(int i=0;i<N;i++){int fan=i%4;if(!fan){px=R1;py=R1;pa=R1*6.2832f;}else pa+=.22f+.30f*R1;   // four creases leave one point like a fan
  F L=.09f+.24f*R1*R1+(fan?0:.10f);c[i][0]=px;c[i][1]=py;c[i][2]=cosf(pa);c[i][3]=sinf(pa);c[i][4]=L;c[i][5]=(R1-.5f)*1.6f;c[i][6]=.0040f+.0065f*R1;c[i][7]=(.35f+.65f*R1)*(R1>.4f?1:-1);}
 #pragma omp parallel for
 for(int y=0;y<W;y++)for(int x=0;x<W;x++){F X=(x+.5f)/W,Y=(y+.5f)/W;F wx=.006f*fbm(X*12,Y*12,12,12,1901,3),wy=.006f*fbm(X*12,Y*12,12,12,1902,3);F q=.55f*fbm(X*4,Y*4,4,4,1903,3);
  for(int i=0;i<N;i++){F dx=X+wx-c[i][0],dy=Y+wy-c[i][1];dx-=roundf(dx);dy-=roundf(dy);F a=dx*c[i][2]+dy*c[i][3],L=c[i][4];if(a<-.02f||a>L)continue;F b=-dx*c[i][3]+dy*c[i][2]-c[i][5]*a*a;F t=(a+.02f)/(L+.02f),w=c[i][6]*(.6f+1.5f*t);if(fabsf(b)>w*7)continue;
   F k=powf(sinf(3.14159f*powf(t,.6f)),.8f);F r=b>0?b/w:-b/(w*2.4f),o=1-b*b/(w*w*49);q+=c[i][7]*k*o*o*expf(-sqrtf(r*r+.10f)+.316f)*w*62.f;}
  F m=ss(-.12f,.30f,fbm(X*6,Y*6,6,6,1904,2)),r1=1-fminf(1,fabsf(P(X*17+9*wx*17,Y*17+9*wy*17,17,17,1905))/.42f),r2=1-fminf(1,fabsf(P(X*31+6*wy*31,Y*31+6*wx*31,31,31,1906))/.42f);
  q+=(.150f*r1*r1+.075f*r2*r2)*(.25f+.75f*m);
  h[y*W+x]=q;}
 nrm("crease_n",W,W,h,2.6f);free(h);}
int main(int n,char**v){
#define DO(f) {int on=n<2;for(int i=1;i<n;i++)on|=!strcmp(v[i],#f);if(on)f();}
 DO(crock)DO(stucco)DO(herring)DO(leather)DO(brushed)DO(floorTex)DO(walnut)DO(calacatta)DO(blackmarble)DO(stone)DO(terrazzo)DO(balc)DO(weave)DO(crease)DO(rug1)DO(rug2)DO(plaster)return 0;}
