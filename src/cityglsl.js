// the wave of light that uncovers the city: it runs outwards from the tower and comes last to what stands around the camera
const WAVE = 'float wave(vec3 p){ return clamp((rev-distance(p.xz,vec2(30.,-82.))-260.*(1.-smoothstep(40.,110.,distance(p.xz,camP.xz))))/(rev*.35+18.),0.,1.); }';
// what the light has not reached yet is drawn behind everything else, so that it never stands black in front of the tower
const SEEN = WAVE + ' vec4 seen(vec4 q, vec3 p){ if(wave(p)<=0.) q.z=q.w; return q; }';
// Shader code shared by every material of the city: sky, ambient light, two shadow cascades, street light, haze.
export const COMMON = /* glsl */`
uniform vec3 sunDir, sunCol, SH[9]; uniform sampler2D skyA, skyB, giT; uniform vec2 skyX; uniform vec4 skyK; uniform float skyMix, night, hazeK, lampI, time, fade, rev, foot; uniform vec4 giB; uniform vec3 camP, gain;
uniform highp sampler2DShadow sh0, sh1; uniform mat4 shM0, shM1; uniform vec2 shPx;
const vec3 LAMP=vec3(1.,.70,.42);
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
vec3 dec(vec3 c, vec2 k){ return (exp2(c*log2(1.+k.x*k.y))-1.)/k.y; }
vec2 skyUV(vec3 d){ float e=asin(clamp(d.y,0.,1.))/1.5707963; return vec2(atan(d.x,-d.z)/6.2831853, clamp((-.3+sqrt(.09+2.8*e))/1.4,.004,.996)); }
vec3 skyRad(vec3 d, float lod){ vec2 u=skyUV(d); vec3 a=dec(textureLod(skyA,u,lod).rgb,skyK.xy); if(skyMix<.002) return a; vec3 b=dec(textureLod(skyB,u,lod).rgb,skyK.zw); return mix(a,b,skyMix); }
vec3 amb(vec3 n){ return max(SH[0]*.282095+SH[1]*(.488603*n.y)+SH[2]*(.488603*n.z)+SH[3]*(.488603*n.x)+SH[4]*(1.092548*n.x*n.y)+SH[5]*(1.092548*n.y*n.z)+SH[6]*(.315392*(3.*n.z*n.z-1.))+SH[7]*(1.092548*n.x*n.z)+SH[8]*(.546274*(n.x*n.x-n.y*n.y)),vec3(0.)); }
// the sky as a camera sees it that is set for a shaded terrace: brighter and paler at midday
vec3 dome(vec3 d, float lod){ vec3 c=skyRad(d,lod); return mix(c,vec3(dot(c,vec3(.3,.6,.1))),skyX.y)*skyX.x; }
vec3 haze(vec3 c, vec3 p){ if(hazeK<=0.) return c; vec3 v=p-camP; float d=length(v); vec3 r=v/max(d,1e-3); float hy=exp(-max(p.y*.5+camP.y*.5,0.)/900.); float k=1.-exp(-pow(d*hazeK*hy,1.18)); return mix(c, dome(normalize(vec3(r.x,.035,r.z)),5.), k); }
float shade(vec3 p, vec3 n){ if(sunCol.r<.01) return 0.;
  vec3 q=(shM0*vec4(p+n*.22,1.)).xyz; float e=max(abs(q.x-.5),abs(q.y-.5)); 
  if(e<.49&&q.z<1.){ float s=0.; vec2 o=shPx.x*vec2(1.); s+=texture(sh0,vec3(q.xy+o*vec2(-.9,-.4),q.z-.0004)); s+=texture(sh0,vec3(q.xy+o*vec2(.4,-.9),q.z-.0004)); s+=texture(sh0,vec3(q.xy+o*vec2(.9,.4),q.z-.0004)); s+=texture(sh0,vec3(q.xy+o*vec2(-.4,.9),q.z-.0004)); return s*.25; }
  q=(shM1*vec4(p+n*1.2,1.)).xyz; e=max(abs(q.x-.5),abs(q.y-.5)); if(e<.495&&q.z<1.){ vec2 o=shPx.y*vec2(1.); float s=texture(sh1,vec3(q.xy+o*vec2(-.6,-.3),q.z-.0008))+texture(sh1,vec3(q.xy+o*vec2(.6,.3),q.z-.0008)); return s*.5; }
  return 1.; }
vec3 gi(vec2 xz){ vec2 u=(xz-giB.xy)*giB.zw+.5; if(max(abs(u.x-.5),abs(u.y-.5))>.499) return vec3(.78,.10,.25); return texture(giT,u).rgb; }
// light of the street lamps reaching a point, and the share of sky it sees
vec2 street(vec3 p, vec3 n){ vec3 g=gi(p.xz+n.xz*2.2); float H=max(g.b*48.,4.); float up=smoothstep(0.,1.,clamp(p.y/H,0.,1.)); float ao=mix(mix(.35,1.,g.r),1.,up); return vec2(ao, pow(g.g,1.35)*1.55*exp(-max(p.y,0.)/8.5)*(.55+.45*clamp(1.-n.y,0.,1.))); }
float ln(float x, float w){ float f=max(fwidth(x),1e-5); float a=x+w*.5-.5*f, b=a+f; return clamp(((floor(b)*w+min(fract(b),w))-(floor(a)*w+min(fract(a),w)))/f,0.,1.); }
vec3 lit(vec3 alb, vec3 p, vec3 N, vec3 G, float ao, vec2 st, float sh){ return alb*(sunCol*max(dot(N,sunDir),0.)*sh + amb(N)*ao*st.x + LAMP*lampI*(st.y*1.15+.018)*mix(.6,1.,ao)); }
// what a pane mirrors: the sky, or the buildings across the street; from close by (nearK) only a soft horizon is left of them
float nearK=0.;
vec3 mirror(vec3 r, float lod){ float az=atan(r.x,-r.z)*7.; float sk=mix(.05+.10*vn(vec2(az*1.3,3.))+.07*step(.5,vn(vec2(az*4.,9.))),.12,nearK), sw=mix(.012,.10,nearK); vec3 s=skyRad(vec3(r.x,max(r.y,.004),r.z),lod); vec3 b=(sunCol*.10+amb(vec3(-r.x,.2,-r.z))*.34)*vec3(1.,.97,.92)+LAMP*lampI*.05; return mix(b,s,smoothstep(sk-sw,sk+sw,r.y)); }
// last step of every surface: haze, exposure, the wave of light, and in the opening scene the foot of the tower that goes into the black
${WAVE}
vec4 done(vec3 c, vec3 p, float a){ float k=1.-foot*(1.-smoothstep(5.,34.,p.y)); return vec4(haze(c,p)*gain*wave(p)*k,a*k); }
`;
export const V0 = /* glsl */`
varying vec3 vP; varying vec3 vN; uniform float rev; uniform vec3 camP; ${SEEN}
mat4 M(){
#ifdef USE_INSTANCING
 return modelMatrix*instanceMatrix;
#else
 return modelMatrix;
#endif
}`;
// ---------------------------------------------------------------- map buildings
export const BLD = {
  vs: V0 + /* glsl */`attribute vec4 data; varying vec2 vU; flat varying vec4 vD; void main(){ mat4 m=M(); vec4 w=m*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(m)*normal); vU=uv; vD=data; gl_Position=seen(projectionMatrix*viewMatrix*w,vP); }`,
  fs: COMMON + /* glsl */`varying vec3 vP; varying vec3 vN; varying vec2 vU; flat varying vec4 vD; uniform highp sampler2DArray facA, facN; uniform vec3 wT[16], rT[8];
  void main(){ vec3 N=normalize(vN); vec2 uv=vU, dx=dFdx(uv), dy=dFdy(uv); float layer=vD.x, seed=vD.w; vec2 cell=floor(uv+1e-4); bool roof=layer>43.5; bool blank=layer>35.5&&!roof;
    if(!roof&&!blank&&vD.y>.5){ float st=floor(layer*.25+.01); float k=cell.y<.5?2.:(cell.y>vD.y-1.5&&vD.y>2.5?3.:(h21(cell+seed*1.7)<.34?1.:0.)); layer=st*4.+k; }
    vec4 a=textureGrad(facA,vec3(uv,layer),dx,dy); vec3 b=textureGrad(facN,vec3(uv,layer),dx,dy).rgb; vec3 T=abs(N.y)>.99?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),N)); vec3 Bt=cross(N,T); float nk=roof?.28:.9; vec3 n=normalize(N+T*(b.r*2.-1.)*nk+Bt*(b.g*2.-1.)*nk);
    float glass=roof?0.:smoothstep(.72,.95,b.b), fixedC=roof?0.:1.-abs(clamp(b.b,0.,1.)*2.-1.); float dist=distance(vP,camP);
    vec3 tint=roof?rT[int(vD.z+.5)]:mix(wT[int(vD.z+.5)],vec3(1.),clamp(fixedC*1.2+glass,0.,1.)); float gr=.93+.10*vn(vP.xz*.21+vP.y*.17+seed)-.10*(roof?0.:smoothstep(3.,0.,vP.y)*vn(vec2(dot(vP.xz,T.xz)*1.3,vP.y)));
    vec3 alb=a.rgb*tint*gr; vec2 st=street(vP,N); float ao=roof?1.:1.; float sh=dot(N,sunDir)>-.02?shade(vP,N):0.; vec3 c=lit(alb,vP,n,N,ao,st,sh);
    if(glass>.01){ vec3 V=normalize(vP-camP), R=reflect(V,normalize(N+T*(h21(cell+seed)-.5)*.035+Bt*(h21(cell*1.7+seed)-.5)*.03)); float F=.07+.93*pow(1.-clamp(-dot(V,N),0.,1.),5.); vec3 g=alb*amb(N)*st.x*.55+mirror(R,1.)*F*(.35+.65*st.x);
      float s=max(dot(R,sunDir),0.); g+=sunCol*sh*pow(s,900.)*60.*F; float h=h21(cell*vec2(1.31,2.17)+seed*3.1), bs=h11(seed*91.7+3.), g0=cell.y<.5?.62:mix(.07,.40,bs*bs); float on=step(h,g0)*night; if(on>0.){ float t=h21(cell*3.3+seed); vec3 wc=mix(vec3(1.,.60,.27),vec3(1.,.80,.56),t); if(t>.88) wc=vec3(.72,.86,1.); if(cell.y<.5) wc=mix(wc,vec3(1.,.86,.68),.5); g+=wc*(.25+1.6*pow(max(a.r,max(a.g,a.b)),.7))*on*(.10+.80*pow(h21(cell*5.1+seed),1.6)); } c=mix(c,g,glass); }
    gl_FragColor=done(c,vP,1.); }`
};
// ---------------------------------------------------------------- modelled solids: tower, theatre, cars, lamps, roof plant
export const SOL = {
  vs: V0 + /* glsl */`attribute vec4 color; attribute vec4 mat; varying vec2 vU; varying vec4 vC; flat varying vec4 vM; flat varying float vF; varying vec3 vI; uniform float uSel, uOpen;
#ifdef TINTED
 attribute vec4 iCol; // colour, and 0 for a parked car, whose lamps stay off
#endif
  void main(){ mat4 m=M(); vec3 q=position; vF=-1.;
#ifdef FLOORS
   vF=floor((instanceMatrix[3].y-15.)/3.16+4.5); if(uOpen>.5&&abs(vF-uSel)<.5&&mat.w>.5) q=vec3(0.,-500.,0.);
#endif
   vec4 w=m*vec4(q,1.); vP=w.xyz; vN=normalize(mat3(m)*normal); vU=uv; vC=color; vM=mat;
#ifdef TINTED
   if(abs(mat.x-5.)<.5&&mat.y<1.5||abs(mat.x-15.)<.5) vC.rgb*=iCol.rgb;
   if(iCol.w<.5) vF=-2.;
#endif
   vI=vec3(0.); gl_Position=seen(projectionMatrix*viewMatrix*w,vP); }`,
  fs: COMMON + /* glsl */`varying vec3 vP; varying vec3 vN; varying vec2 vU; varying vec4 vC; flat varying vec4 vM; flat varying float vF; uniform float uSel, uHov, uGlow, uHome, uLed; uniform vec3 ledC;
  // a room behind the glass: parallax box, curtains, lamps
  vec3 room(vec2 u, float w, float y, float hgt, float dep, vec3 V, vec3 T, vec3 N, vec2 id, float on, out float cur){ y=clamp(y,.01,hgt-.01); u.x=clamp(u.x,0.,w); float h=h21(id), h2=h21(id*1.7+3.1); float vt=dot(V,T), vn_=max(-dot(V,N),.05); float tb=dep/vn_, ts=(vt>0.?(w-u.x):u.x)/max(abs(vt),1e-3), tv=(V.y>0.?(hgt-y):y)/max(abs(V.y),1e-3); float t=min(tb,min(ts,tv)); vec3 q=vec3(u.x+vt*t,y+V.y*t,vn_*t); vec3 al=t==tb?vec3(.52,.47,.40):t==ts?vec3(.56,.52,.46):(V.y>0.?vec3(.72,.71,.68):vec3(.20,.15,.11));
    if(t==tb){ float bx=step(.55,q.y)*step(q.y,1.9)*step(abs(q.x-w*.5),.7); al=mix(al,vec3(.30,.26,.22)*(.6+.8*h),bx); } vec3 day=al*amb(N)*(.34*exp(-q.z*.42)+.025); vec3 wc=mix(vec3(1.,.62,.30),vec3(1.,.78,.52),h2); float l=.35+1.5*exp(-length(q-vec3(w*(.2+.6*h2),1.2,dep*.8))*.9)+.8*exp(-length(q-vec3(w*.5,hgt,dep*.45))*.7); vec3 c=day+al*wc*l*on*1.25;
    float cw=w*(.09+.30*h*h), e=min(u.x,w-u.x); cur=1.-smoothstep(cw-.03,cw,e); if(h2>.80) cur=1.; float fo=.80+.20*sin(u.x*46.+2.*sin(u.x*9.+h*9.)); vec3 cc=vec3(.74,.71,.66)*fo; c=mix(c,cc*(amb(N)*.42+wc*on*.55),cur*.88); return c; }
  // the nearest of the points scattered over a grid: distance, a number of its own, direction to it
  vec4 tuft(vec2 g){ vec2 id=floor(g); vec4 o=vec4(9.); for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ vec2 q=id+vec2(i,j), r=q+vec2(h21(q),h21(q+19.7))-g; float d=dot(r,r); if(d<o.x) o=vec4(d,h21(q+5.3),r); } o.x=sqrt(o.x); return o; }
  void main(){ vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; vec3 V=normalize(vP-camP); nearK=smoothstep(50.,14.,distance(vP,camP)); int kd=int(vM.x+.5); float ao=vC.a; vec3 alb=pow(vC.rgb,vec3(2.2)); vec2 st=street(vP,N); if(vP.y>16.) st.x=1.; vec3 e=vec3(0.); vec3 T=abs(N.y)>.9?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),N)); vec3 B=N; float gl=0., spec=0.;
    if(kd==1){ float su=vM.y*.1, sv=vM.z*.1; if(vM.w>1.5&&su<.01){ alb*=1.-.25*ln(vU.x/1.0,.03)-.10*ln(vU.y,.05); } else { vec2 id=vec2(su>0.?floor(vU.x/su):0.,sv>0.?floor(vU.y/sv):floor(vP.y/3.16)); alb*=.965+.07*h21(id+3.); float j=0.; if(su>0.) j=max(j,ln(vU.x/su,.028/su)); if(sv>0.) j=max(j,ln(vU.y/sv,.028/sv)); alb*=1.-.55*j; if(su>.9&&su<1.6) alb*=1.-.045*ln(vU.x/su*4.+.5,.12); alb*=.95+.09*vn(vec2(vU.x*.9,vU.y*.16)); } }
    else if(kd==0&&vM.y>.5){ alb*=.90+.16*vn(vP.xz*.55)+.05*vn(vP.xz*4.); }
    else if(kd==7){ // planted roof: small round cushions of sedum in dry greens and rust, dark earth between them
      vec2 p=vP.xz; float dv=distance(vP,camP), n1=smoothstep(52.,10.,dv), n2=smoothstep(20.,5.,dv), m=vn(p*.34)*.50+vn(p*1.3)*.28+vn(p*4.7+5.)*.22; p+=vec2(vn(p*14.),vn(p*14.+4.))*.05;
      vec4 a=tuft(p*12.5), b=tuft(p*33.+3.); float ha=smoothstep(.80,.05,a.x), hb=smoothstep(.85,.10,b.x);
      alb=mix(vec3(.094,.112,.044),vec3(.200,.140,.076),smoothstep(.40,.72,m+(a.y-.5)*.26*n1)); alb*=mix(1.,(.52+.74*ha)*(.80+.40*a.y),n1)*mix(1.,(.55+.74*hb)*(.74+.52*b.y),n2);
      B=normalize(vec3(-a.z*n1*.62-b.z*n2*.45,1.,-a.w*n1*.62-b.w*n2*.45)); }
    else if(kd==6){ if(vM.y<.5){ vec2 g=vec2(vU.x/1.45,(vU.y-4.2)/1.16), id=floor(g); float ck=mod(id.x+id.y,2.), r=h21(id); vec3 w=vec3(.80,.79,.76), rd=vec3(.36,.075,.065), gy=vec3(.32,.33,.35); alb=ck>.5?w:(r<.58?rd:gy); float win=(1.-ck)*0.+ck*step(.42,r); vec2 f=fract(g); float fr=step(.12,f.x)*step(f.x,.88)*step(.16,f.y)*step(f.y,.86); gl=win*fr*clamp(1.6-fwidth(g.x)*2.2,.25,1.); alb*=1.-.45*max(ln(g.x,.05),ln(g.y,.05)); } else { vec2 g=vec2(vU.x/3.1,vU.y/3.5); vec2 f=fract(g); gl=step(.22,f.x)*step(f.x,.78)*step(.30,f.y)*step(f.y,.80); alb*=1.-.3*ln(g.y,.02); } }
    else if(kd==5){ spec=vM.y>1.5?.9:.55; }
#ifdef CAR
    float sh=dot(N,sunDir)>-.02?shade(vP+sunDir*2.4,N):0.; // looked up beside the car, its own shadow would show the grid of the shadow map
#else
    float sh=dot(N,sunDir)>-.02?shade(vP,N):0.;
#endif
    vec3 c=lit(alb,vP,B,N,ao,st,sh); vec3 R=reflect(V,N);
#ifdef TOWER
    if(night>.01&&kd<3){ float so=smoothstep(.05,.5,dot(N.xz,vec2(.337,.941))), g=0.;
#ifdef FLOORS
      float yr=vP.y-15.-(vF-4.)*3.16, dn=1.22-yr; g=so*(dn>-.05?exp(-max(dn,0.)*1.7):.30*exp(dn*1.4)); g+=.16*step(N.y,-.5)*exp(-abs(yr+.6)*2.);
#else
      vec2 q=vP.xz; g=so*.85*exp(-min(min(distance(q,vec2(12.5,-63.6)),distance(q,vec2(53.1,-77.6))),min(distance(q,vec2(21.4,-60.1)),distance(q,vec2(48.2,-69.7)))+(vP.y<68.7?40.:0.))*.95); g+=so*step(68.,vP.y)*.8*(exp(-abs(vP.y-90.6)*.9)+step(abs(vP.x-34.8),13.35)*exp(-abs(vP.y-81.)*1.1)); g*=step(vP.y,91.);
#endif
      c+=alb*ledC*g*night*night*uLed; }
#endif
    if(spec>0.){ float F=.05+.95*pow(1.-clamp(-dot(V,N),0.,1.),5.); 
#ifdef CAR
      vec3 mr=mix(sunCol*.10+amb(vec3(-R.x,.2,-R.z))*.34,skyRad(vec3(R.x,max(R.y,.004),R.z),2.),smoothstep(-.05,.32,R.y)); // a soft horizon, curved paint has no skyline in it
#else
      vec3 mr=mirror(R,2.);
#endif
      c+=mr*F*spec*ao+sunCol*sh*pow(max(dot(R,sunDir),0.),260.)*9.*F; }
    if(kd==6&&gl>.01){ vec2 id=floor(vec2(vU.x/1.45,vU.y/1.16)); float on=step(h21(id+7.),.13)*night; vec3 g=vec3(.02)*amb(N)+mirror(R,2.)*.10+vec3(1.,.72,.42)*on*(.3+.7*h21(id)); c=mix(c,g,gl); }
    if(kd==2){ float F=.055+.945*pow(1.-clamp(-dot(V,N),0.,1.),5.); vec3 g=vec3(0.), fr=vec3(.60,.60,.58); float fm=0.; float kf=vM.w; float w=1.5,on=0.,cur=0.;
      if(kf<1.5){ w=vM.z*.1; float r=h21(vec2(vF*3.7+1.3,vM.y)); on=step(r,.115)*night; bool home=uHome>.5&&kf>.5&&abs(vF-uSel)<.5; if(home) on=.75+.35*night; /* somebody is at home in the chosen apartment */ g=room(vU,w,vU.y,2.62,5.2,V,T,N,vec2(home?18.:vF,vM.y),on,cur); float q=vU.x/w; fm=max(max(ln(q,.075/w),ln(q-.28,.05/w)),max(ln(q-.72,.05/w),1.-smoothstep(1.2,1.22,vU.y))); if(vM.z<23.) fm=max(ln(q,.09/w),0.); }
      else if(kf<4.5){ w=1.55; vec2 id=vec2(floor(vU.x/w),vM.y); on=night*(vM.y>200.5?.85:step(h21(id),.18)); g=room(vec2(mod(vU.x,w*4.),0.),w*4.,vU.y-(vM.y>200.5?75.4:68.8),5.4,9.,V,T,N,floor(id*vec2(.25,1.)),on*.9,cur); if(vM.y<208.5&&vM.y>200.5) g=mix(g,g*vec3(.86,1.06,.98),.5); fm=max(ln(vU.x/w,.10/w),ln((vU.y-68.8)/3.1,.10/3.1)); fr=vec3(.74); }
      else if(kf<5.5){ w=vM.z*.1; on=night*step(h21(vec2(vM.y,1.)),.34); g=room(vU,2.04,vU.y,3.9,6.,V,T,N,vec2(vM.y,5.),on,cur); fm=max(max(ln(vU.x/2.04,.10),ln((vU.y-1.15)/9.,.0145)),1.-step(.10,vU.y)*step(vU.y,3.80)); fr=vec3(.80); }
      else { bool rear=kf>6.5; w=rear?1.6:1.9; vec2 id=vec2(floor(vU.x/w),floor(vP.y/3.6)); on=night*(rear?step(h21(id+vM.y),.22):.75+.25*h21(id)); g=room(vec2(mod(vU.x,w*3.),0.),w*3.,mod(vP.y,3.6)+.1,3.7,rear?5.:9.,V,T,N,floor(id*vec2(.334,1.))+vM.y,on*(rear?.8:1.1),cur); fm=max(ln(vU.x/w,.07/w),ln(vP.y/3.6,.10/3.6)); fr=vec3(.10,.10,.105); }
      vec3 g2=g*ao*1.7+mirror(normalize(R+T*(h21(vec2(vM.y,floor(vU.x/1.2)))-.5)*.02),1.)*F*mix(.55,1.,ao)*vec3(.90,.97,1.02)+sunCol*sh*pow(max(dot(normalize(R+T*(h21(vec2(vM.y+vF*3.,floor(vU.x/1.2)))-.5)*.10+vec3(0.,h21(vec2(vF,vM.y+floor(vU.x/1.2)))-.5,0.)*.10),sunDir),0.),520.)*9.*F; c=mix(g2,lit(fr,vP,N,N,ao*1.2,st,sh),clamp(fm,0.,1.)); }
    float hot=0.;
    if(kd==3){ vec3 d=alb*.0+vec3(.42,.40,.36)*(amb(N)*.8+sunCol*max(dot(N,sunDir),0.)*sh); c=mix(d,ledC*2.6,clamp(night*1.15,0.,1.)*smoothstep(14.,70.,distance(vP,camP))); if(vM.y>1.5) c=max(c,ledC*(1.4+1.6*night)); }
    if(kd==4){ float f=clamp(night*1.1+.22*step(.5,vM.y),0.,1.); c=mix(c*(1.+.15*vM.y),vec3(1.,.93,.80)*(vM.y>.5?2.2:1.5),f); }
    if(kd==9){ float on=vF<-1.5?0.:night; if(vM.y>2.5&&vM.y<3.5) c+=vec3(1.,.06,.03)*6.*max(on,.15)*(.55+.45*sin(time*2.6)); else if(vM.y>3.5) c+=alb*LAMP*night*1.05*(.6+.4*step(.86,h21(floor(vP.xz*.5)))); else c+=vec3(1.,.78,.52)*on*(vM.y>1.5?9.:7.); }
    if(kd==10&&vF>-1.5) c+=vec3(1.,.05,.02)*(night*2.2);
    if(kd==8){ vec2 q=vP.xz; vec2 dd=vec2(vn(q*1.3+time*.7)-vn(q*1.3+vec2(.2,0.)+time*.7),vn(q*1.7-time*.6)-vn(q*1.7+vec2(0.,.2)-time*.6)); vec3 n=normalize(vec3(dd.x*.55,1.,dd.y*.55)); vec3 r=reflect(V,n); float F=.03+.97*pow(1.-clamp(-dot(V,n),0.,1.),5.); c=vec3(.055,.20,.21)*(amb(N)*1.3+sunCol*max(sunDir.y,0.)*sh*.9)+vec3(.150,.142,.098)*night*(.12+.55*pow(vn(q*.62+3.),2.))+mirror(r,1.)*F+sunCol*sh*pow(max(dot(r,sunDir),0.),240.)*4.; }
#ifdef FLOORS
    float hv=1.-step(.5,abs(vF-uHov)), sl=(1.-step(.5,abs(vF-uSel)))*uGlow; float g=max(hv,sl); if(g>0.){ vec3 gold=vec3(1.,.70,.36); float lm=dot(c,vec3(.3,.5,.2)); c+=gold*g*(kd==2?mix(.42,.95,night)*(.6+.4*vU.y):(kd==3?3.4:.10+.10*night))+gold*lm*g*.55; }
#endif
    gl_FragColor=done(c,vP,1.); }`
};
// ---------------------------------------------------------------- ground
export const GND = {
  vs: V0 + /* glsl */`void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=vec3(0.,1.,0.); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fs: COMMON + /* glsl */`varying vec3 vP; varying vec3 vN; uniform sampler2D nearT, farT; uniform vec4 nearB, farB;
  void main(){ vec2 q=vP.xz; vec2 u=(q-nearB.xy)*nearB.zw+.5, f=(q-farB.xy)*farB.zw+.5; float e=max(abs(u.x-.5),abs(u.y-.5)), g=max(abs(f.x-.5),abs(f.y-.5)); vec3 al=texture(farT,f).rgb, an=texture(nearT,u).rgb; vec3 a=mix(an,al,smoothstep(.485,.498,e)); float far=smoothstep(.40,.497,g); vec3 wild=mix(vec3(.21,.20,.17),vec3(.13,.16,.075),smoothstep(.42,.60,vn(q*.004)))*(.75+.5*vn(q*.03)); a=mix(a,wild,far);
    float d=distance(vP,camP); float nd=1.-smoothstep(60.,320.,d); float grass=smoothstep(.0,.03,a.g-max(a.r,a.b)*1.02); float lum=dot(a,vec3(.33)); float road=1.-smoothstep(.13,.20,lum); 
    if(nd>0.){ float n1=vn(q*7.)*.5+vn(q*23.)*.5; a*=1.+(n1-.5)*nd*mix(.16,.75,grass); a*=1.+(vn(q*.8)-.5)*nd*.12; float pv=(1.-grass)*(1.-road)*nd*smoothstep(.22,.30,lum); vec2 pr=vec2(q.x*.941+q.y*.337,-q.x*.337+q.y*.941)/.62; a*=1.-.16*pv*max(ln(pr.x+.5*mod(floor(pr.y),2.),.03),ln(pr.y,.03)); }
    vec3 N=vec3(0.,1.,0.); vec3 g3=gi(q); float sh=shade(vP,N); vec3 c=a*(sunCol*max(sunDir.y,0.)*sh+amb(N)*mix(.30,1.,g3.r)+LAMP*lampI*(pow(g3.g,1.55)*2.5+.0045));
    vec3 V=normalize(vP-camP); float F=pow(1.-clamp(-V.y,0.,1.),5.); c+=road*F*.30*skyRad(normalize(vec3(V.x,.12,V.z)),4.)*g3.r; gl_FragColor=done(c,vP,1.); }`
};
// ---------------------------------------------------------------- trees: atlas views blended by heading and height
export const TRE = {
  vs: /* glsl */`attribute vec4 iA; attribute vec4 iB; uniform vec4 kR; uniform float isH; varying vec2 vU; varying vec3 vP,vR,vUp,vF3; flat varying vec4 vS; flat varying vec3 vW; varying float vL; flat varying vec4 vT; ` + `uniform mat4 shM0, shM1; uniform vec3 sunDir, camP; uniform highp sampler2DShadow sh0, sh1; uniform float rev; ${SEEN}
  void main(){ float k=iA.w, h=iA.z, R=(k<.5?kR.x:k<1.5?kR.y:k<2.5?kR.z:kR.w)*h; vec3 c=vec3(iA.x,h*.5,iA.y); vec3 f=normalize(camP-c); vec3 r=normalize(vec3(f.z,0.,-f.x)), u=cross(f,r); vec3 p=c+(r*position.x+u*position.y)*2.*R; vP=p; vR=r; vUp=u; vF3=f; vU=position.xy+.5; float el=degrees(asin(clamp(f.y,-1.,1.))); float az=(atan(f.x,f.z)+iB.x)/6.2831853*8.; az=mod(az,8.); float e=el<32.?clamp((el-6.)/26.,0.,1.):1.+clamp((el-32.)/32.,0.,1.); vS=vec4(k,floor(az),floor(e),smoothstep(1.2,2.,distance(camP,c)/R)); /* a crown the camera is about to fly through dissolves */ vW=vec3(fract(az),fract(e),h); if(e>=2.) {vS.z=1.; vW.y=1.;} vT=vec4(iB.yzw,k);
    vec3 o=vec3(c.x,h*.62,c.z)+sunDir*R*.95+r*position.x*R; vec3 q=(shM0*vec4(o,1.)).xyz; if(max(abs(q.x-.5),abs(q.y-.5))<.49) vL=textureLod(sh0,vec3(q.xy,q.z-.0005),0.); else { q=(shM1*vec4(o,1.)).xyz; vL=max(abs(q.x-.5),abs(q.y-.5))<.49?textureLod(sh1,vec3(q.xy,q.z-.0008),0.):1.; }
    gl_Position=vS.w<=0.?vec4(2.,2.,2.,1.):seen(projectionMatrix*viewMatrix*vec4(p,1.),c); }`,
  fs: COMMON + /* glsl */`varying vec2 vU; varying vec3 vP,vR,vUp,vF3; flat varying vec4 vS; flat varying vec3 vW; varying float vL; flat varying vec4 vT; uniform sampler2D trA, trN; uniform float hiT;
  vec2 cu(float k,float e,float a){ float i=k*24.+e*8.+mod(a,8.); vec2 c=vec2(mod(i,12.),floor(i/12.)); return vec2((c.x+clamp(vU.x,.004,.996))/12.,1.-(c.y+1.-clamp(vU.y,.004,.996))/8.); }
  void main(){ float k=vS.x; vec2 u0=cu(k,vS.z,vS.y),u1=cu(k,vS.z,vS.y+1.); float w=smoothstep(.25,.75,vW.x); vec4 a=mix(texture(trA,u0),texture(trA,u1),w); vec4 n=mix(texture(trN,u0),texture(trN,u1),w); if(hiT>.5&&vW.y>.01){ vec2 v0=cu(k,vS.z+1.,vS.y),v1=cu(k,vS.z+1.,vS.y+1.); float y=smoothstep(.25,.75,vW.y); a=mix(a,mix(texture(trA,v0),texture(trA,v1),w),y); n=mix(n,mix(texture(trN,v0),texture(trN,v1),w),y); }
    float al=a.a; al=clamp((al-.42)/max(fwidth(al),.02)+.5,0.,1.)*vS.w; if(al<.04) discard; vec2 q=n.xy*2.-1.; vec3 N=normalize(vR*q.x+vUp*q.y+vF3*sqrt(max(0.,1.-dot(q,q)))); vec3 alb=a.rgb/2.6; float l=dot(alb,vec3(.3,.6,.1)); float leaf=smoothstep(.0,.03,alb.g-alb.r*.9); vec3 au=l*mix(vec3(2.3,1.25,.22),vec3(1.75,1.35,.40),vT.y); alb=mix(alb,au,vT.x*leaf)*(.80+.42*vT.z);
    vec2 st=street(vec3(vP.x,max(vP.y*.6,0.),vP.z),vec3(0.)); float nl=dot(N,sunDir); float dif=clamp(nl*.72+.28,0.,1.); vec3 c=alb*(sunCol*dif*vL*1.12+amb(normalize(N+vec3(0.,.35,0.)))*mix(.55,1.,st.x)*1.05+LAMP*lampI*(st.y*1.5+.012)*(.55-.45*N.y)); c+=alb*vec3(1.25,1.35,.45)*sunCol*vL*pow(clamp(dot(-vF3,sunDir)*.5+.5,0.,1.),4.)*.55*(1.-clamp(nl,0.,1.));
    gl_FragColor=done(c,vP,al); }`
};
export const SKYM = {
  vs: 'varying vec3 vP; void main(){ vP=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
  fs: COMMON + /* glsl */`varying vec3 vP; uniform float disc; void main(){ vec3 d=normalize(vP); vec3 c=dome(vec3(d.x,max(d.y,.002),d.z),0.); if(night>.25&&d.y>.04){ vec3 q=d*230.,id=floor(q); float h=fract(sin(dot(id,vec3(12.98,78.23,37.72)))*43758.5); c+=step(.9982,h)*smoothstep(.5,.1,length(fract(q)-.5))*vec3(.8,.9,1.)*.10*(night-.25)*smoothstep(.05,.4,d.y); } if(d.y<0.){ vec3 g=amb(vec3(0.,1.,0.))*.20+sunCol*max(sunDir.y,0.)*.17+LAMP*lampI*.012; c=mix(c,mix(g,c,.75),smoothstep(0.,-.10,d.y)); } float up=max(fade*fade,clamp(fade*5.-max(d.y,0.)*6.,0.,1.)); gl_FragColor=vec4(c*gain*up,disc); }` // the sky lights up from the horizon
};
export const DEP = { vs: `void main(){ vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
 p=instanceMatrix*p;
#endif
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*p; }`, fs: 'void main(){ gl_FragColor=vec4(1.); }' };
