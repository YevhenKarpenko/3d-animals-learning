// Shared GLSL. Vertices are packed; each bone or organ has a row of live settings in a small texture (uPart).
export const VERT = `
attribute float aPart;attribute vec2 aNor;attribute vec4 aMisc;
uniform highp sampler2D uPart;uniform vec4 uDec,uAxis,uChest,uGrow,uTail,uHeart,uHead;uniform float uTime;
uniform vec3 uSw;uniform vec4 uSwC;uniform float uSwL;varying float vCut;varying float vTurn;
vec3 octN(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}
vec4 pt(int r){return texelFetch(uPart,ivec2(int(aPart+.5),r),0);}
vec3 rest(){return uDec.xyz+position*uDec.w;}
// Hair lags behind when the animal is turned and swings back afterwards; a light breeze keeps it alive.
vec3 sway(vec3 p){vec3 r=(p-uSwC.xyz)/uSwL;float w=dot(r,vec3(9.,5.,7.));return cross(uSw,r)*(1.+.30*sin(w*2.3+uTime*7.))+uSwC.w*vec3(sin(w+uTime*1.7),.35*sin(w*1.7+uTime*2.3),cos(w*.8+uTime*1.4))*.11;}
// Breathing, a swaying tail and a slow turn of the head.
vec3 live(vec3 p){vec3 d=(p-uChest.xyz)/uChest.w;p+=d*uChest.w*exp(-dot(d,d)*1.3)*uGrow.xyz*uGrow.w;float t=clamp((p.z-uTail.x)*uTail.y,0.,1.4);p.x+=uTail.z*t*t*sin(uTime*1.25-t*1.9);p+=cross(uSw,(p-uSwC.xyz)/uSwL)*t*t*uTail.w;
  bool man=uHead.w>.5;float h=man?clamp((p.y-uHead.x)*uHead.y,0.,1.):clamp((uHead.x-p.z)*uHead.y,0.,1.);h=h*h*(3.-2.*h);float a=uHead.z*h,c=cos(a),s=sin(a),z0=man?-.018:uHead.x;vec2 q=vec2(p.x,p.z-z0);p.x=c*q.x+s*q.y;p.z=z0-s*q.x+c*q.y;vTurn=a;return p;}
vec3 pose(vec3 p){vec4 a=pt(0),c=pt(2),d=pt(3);if(d.w>.5){vec3 q=p-uHeart.xyz;p=uHeart.xyz+q*(1.+uHeart.w*(.050+.022*sin(q.y*uDec.w*0.+dot(q,vec3(60.,90.,40.)))));}p=live(p);return c.xyz+(p-c.xyz)*c.w+a.xyz;}
void cutAt(vec3 p){vCut=dot(p,uAxis.xyz)+uAxis.w;}
`;
export const CUT = `
uniform float uRev;varying float vCut;
float cutNoise(){return sin(gl_FragCoord.y*.11)*.0018+sin(gl_FragCoord.y*.043+1.7)*.0026;}
float cutEdge(){float d=uRev+cutNoise()-vCut;if(uRev<.999&&d<0.)discard;return uRev<.999&&uRev>.001?smoothstep(.016,0.,d):0.;}
`;
export const GRAIN = `
uniform float uGrain;
float gr(vec2 p){p=floor(p);return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))+uGrain*1.618));}
float gw(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031+uGrain*.37);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 film(vec3 c){float l=dot(c,vec3(.3,.6,.1));return c+(gw(gl_FragCoord.xy)-.5)*(.020+.016*(1.-l));}
`;
export const TRI = `
vec3 triW(vec3 n){vec3 w=pow(abs(n),vec3(5.));return w/(w.x+w.y+w.z);}
vec4 tri(sampler2D t,vec3 p,vec3 w,vec3 N,float k,out vec3 o){vec4 x=texture2D(t,p.zy),y=texture2D(t,p.xz),z=texture2D(t,p.xy);
  vec3 a=vec3((x.xy*2.-1.)*k+N.zy,N.x),b=vec3((y.xy*2.-1.)*k+N.xz,N.y),c=vec3((z.xy*2.-1.)*k+N.xy,N.z);o=normalize(a.zyx*w.x+b.xzy*w.y+c*w.z);return x*w.x+y*w.y+z*w.z;}
vec2 triBA(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy).ba*w.x+texture2D(t,p.xz).ba*w.y+texture2D(t,p.xy).ba*w.z;}
vec3 G(vec3 c){return c*c*(.305306*c+.682171)+.012523*c;}
`;
// Colour and finish of every tissue.
export const SURFACE = `
uniform sampler2D tBone,tFibre,tOrgan,tCell,tSkin;uniform float uTex;
#ifdef PAINT
varying vec4 vCol;
#endif
varying vec3 vObj;varying vec3 vN;varying vec4 vMisc;flat varying vec4 vS1;flat varying vec4 vS3;
#ifdef K_MUSCLE
varying vec3 vFib;
mat3 cot(vec3 N,vec3 p,vec2 uv){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(uv),d=dFdy(uv);vec3 bp=cross(b,N),ap=cross(N,a),T=bp*c.x+ap*d.x,B=bp*c.y+ap*d.y;float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));return mat3(T*m,B*m,N);}
#endif
#ifdef K_SKIN
varying vec4 vE0,vE1;varying float vEar;
#endif
struct Sf{vec3 c;float r;float coat;float cr;vec3 sss;vec3 n;};
Sf surf(){Sf s;vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 P=vObj*uTex,w=triW(N);float ao=vMisc.x,cav=vMisc.y,m=vS3.z,seed=vS3.x;s.n=N;s.sss=vec3(0.);s.coat=0.;s.cr=.25;vec3 q;
#ifdef K_BONE
  vec4 t=tri(tBone,P*.9+seed,w,N,.55,q);vec2 big=triBA(tBone,P*.17+seed*3.,w);s.n=q;float age=smoothstep(.35,.85,big.x);
  if(m<.5){vec3 ivory=G(vec3(.945,.895,.79)),warm=G(vec3(.86,.735,.545)),dark=G(vec3(.55,.40,.26));s.c=mix(ivory,warm,clamp(age*.55+(t.z-.5)*.7,0.,1.));s.c=mix(s.c,dark,clamp((1.-cav)*1.05+t.w*.42+(1.-ao)*.25,0.,.82));s.r=.50+t.z*.14+t.w*.2;s.coat=.16;s.cr=.38;s.sss=vec3(.5,.26,.12)*.35;}
  else if(m<1.5){s.c=mix(G(vec3(.985,.97,.925)),G(vec3(.90,.80,.60)),clamp((1.-cav)*1.1+(t.z-.5)*.25,0.,1.));s.r=.2;s.coat=.85;s.cr=.08;s.sss=vec3(.3,.25,.18)*.4;}
  else if(m<22.5&&m>21.5){s.c=mix(G(vec3(.86,.45,.44)),G(vec3(.60,.22,.24)),1.-cav);s.r=.35;s.coat=.8;s.cr=.12;s.sss=vec3(.8,.2,.15)*.5;}
  else{s.c=mix(G(vec3(.80,.875,.90)),G(vec3(.62,.70,.72)),clamp(1.-cav+(t.z-.5)*.6,0.,1.));s.r=.34;s.coat=.55;s.cr=.2;s.sss=vec3(.3,.42,.45)*.5;}
#endif
#ifdef K_MUSCLE
  float b=vMisc.w;vec2 u1=vec2(vFib.x,vFib.z*.13)*uTex*.62+seed,u2=vec2(vFib.y,vFib.z*.13)*uTex*.62+seed;float k=smoothstep(.35,.65,b);vec4 t=mix(texture2D(tFibre,u2),texture2D(tFibre,u1),k);vec2 uv=k>.5?u1:u2;
  s.n=normalize(cot(N,vObj,uv)*vec3((t.xy*2.-1.)*.85,1.));vec2 fas=triBA(tOrgan,P*.35+seed,w);float ten=clamp(vMisc.z+(t.z-.5)*.35*step(.02,vMisc.z)*step(vMisc.z,.98),0.,1.);ten=smoothstep(.25,.8,ten);
  vec3 red=mix(G(vec3(.655,.165,.145)),G(vec3(.36,.050,.058)),clamp((1.-t.z)*1.15-.1,0.,1.));red=mix(red,G(vec3(.85,.52,.45)),clamp(t.w*.50+(fas.x-.5)*.42,0.,.62));red=mix(red,G(vec3(.24,.02,.035)),(1.-cav)*.75);
  vec3 pearl=mix(G(vec3(.93,.885,.80)),G(vec3(.74,.62,.52)),clamp((1.-t.z)*.9+(1.-cav)*.7,0.,1.));s.c=mix(red,pearl,ten);s.r=mix(.40,.32,ten)+t.w*.1;s.coat=mix(.55,.45,ten);s.cr=.24;s.sss=mix(vec3(.75,.10,.06)*.38,vec3(.4,.3,.2)*.3,ten);
#endif
#ifdef K_ORGAN
  float f=1.;vec4 t=tri(tOrgan,P*.62+seed,w,N,.5,q);vec4 c=vec4(0.);if(m>5.5&&m<6.5||m>25.5||(m>6.5&&m<7.5)){vec3 q2;float z=m<6.5?.95:m<7.5?3.2:3.6;c=tri(tCell,P*z+seed,w,N,m>25.5?1.1:.42,q2);q=m<6.5||m>25.5?normalize(q+q2):normalize(q*1.6+q2*.6);}s.n=q;vec3 A,B,V=G(vec3(.55,.10,.13));float vein=t.w,sat=.55;s.r=.34;s.coat=1.;s.cr=.13;s.sss=vec3(.85,.2,.14)*.5;
  if(m<5.5){A=G(vec3(.68,.15,.13));B=G(vec3(.36,.05,.06));float fat=smoothstep(.56,.78,t.z+(1.-cav)*.32);A=mix(A,G(vec3(.94,.76,.46)),fat*.72);sat=.5;}
  else if(m<6.5){A=G(vec3(.955,.68,.655));B=G(vec3(.80,.43,.43));A=mix(A,G(vec3(.45,.26,.31)),c.w*.55);vein*=.55;s.r=.42;s.cr=.2;s.sss=vec3(.9,.35,.28)*.6;}
  else if(m<7.5){A=G(vec3(.56,.175,.13));B=G(vec3(.32,.065,.06));A=mix(A,B,c.w*.35);vein*=.12;s.cr=.08;s.sss=vec3(.6,.1,.05)*.4;}
  else if(m<8.5){A=G(vec3(.93,.66,.56));B=G(vec3(.80,.42,.36));sat=.62;}
  else if(m<9.5){A=G(vec3(.955,.66,.60));B=G(vec3(.80,.40,.36));sat=.7;}
  else if(m<10.5){A=G(vec3(.86,.56,.46));B=G(vec3(.66,.33,.27));sat=.6;}
  else if(m<11.5){A=G(vec3(.60,.20,.17));B=G(vec3(.38,.09,.09));vein*=.35;s.cr=.08;}
  else if(m<12.5){A=G(vec3(.47,.15,.25));B=G(vec3(.26,.06,.14));vein*=.3;s.cr=.1;}
  else if(m<13.5){A=G(vec3(.945,.735,.675));B=G(vec3(.80,.49,.45));vein=max(vein*.7,smoothstep(.75,.25,cav)*.75);V=G(vec3(.60,.13,.15));sat=.75;s.cr=.16;}
  else if(m<14.5){A=G(vec3(.945,.80,.56));B=G(vec3(.85,.56,.38));sat=.6;}
  else if(m<15.5){A=G(vec3(.94,.75,.51));B=G(vec3(.80,.52,.34));sat=.35;s.n=normalize(q*1.4-N*.4);}
  else if(m<16.5){A=G(vec3(.90,.91,.885));B=G(vec3(.82,.47,.45));A=mix(A,B,smoothstep(.9,.45,cav));vein*=.35;}
  else if(m<17.5){A=G(vec3(.80,.46,.40));B=G(vec3(.58,.24,.22));}
  else if(m<18.5){A=G(vec3(.80,.10,.10));B=G(vec3(.50,.03,.05));vein*=.1;}
  else if(m<19.5){A=G(vec3(.22,.34,.72));B=G(vec3(.09,.14,.42));vein*=.1;s.sss=vec3(.1,.2,.7)*.4;}
  else if(m<21.5){A=G(vec3(.46,.60,.20));B=G(vec3(.25,.38,.10));vein*=.5;s.sss=vec3(.3,.5,.1)*.4;}
  else if(m<22.5){A=G(vec3(.86,.45,.45));B=G(vec3(.66,.25,.28));vein*=.3;}
  else{A=G(vec3(.83,.70,.56));B=G(vec3(.60,.43,.33));A=mix(A,B,c.w*.4);vein*=.7;s.r=.5;s.coat=.7;}
  s.c=mix(A,B,clamp((1.-t.z)*.9-.05+(1.-cav)*.75,0.,1.));s.c=mix(s.c,V,vein*sat);
  #ifdef PAINT
  {vec3 k=mix(vCol.rgb,V,vein*sat*.30)*(.74+.52*t.z)*mix(.55,1.,cav);s.c=mix(s.c,k,vCol.a);}
  #endif
#endif
#ifdef K_HORN
  vec4 t=tri(tFibre,P*vec3(.8,.2,.8)+seed,w,N,.5,q);s.n=q;if(m>23.5){vec4 z=tri(tSkin,P*1.2,w,N,.4,q);s.n=q;s.c=mix(G(vec3(.965,.71,.68)),G(vec3(.80,.45,.44)),clamp((1.-z.z)*.8+(1.-cav)*.6,0.,1.));s.r=.5;s.coat=.2;s.sss=vec3(.9,.3,.25)*.6;}
  else{s.c=mix(HORN_A,HORN_B,clamp(t.z*.9+(1.-cav)*.5,0.,1.));s.r=.42;s.coat=.5;s.cr=.25;}
#endif
#ifdef K_CLOTH
  vec3 e=P*30.;vec2 g=abs(N.z)>.6?e.xy:abs(N.x)>.6?e.zy:e.xz;float wv=sin(g.x*6.283)*sin(g.y*6.283),far=smoothstep(.35,.10,length(fwidth(g)));wv*=far;s.n=normalize(N+(vec3(cos(g.x*6.283),cos(g.y*6.283),0.)*.16)*far);s.c=mix(CLOTH_A,CLOTH_B,clamp(.5-wv*.18+(1.-ao)*.5,0.,1.));float band=smoothstep(.0,.0025,abs(vObj.y-.975)-.0125);s.c=mix(vec3(.9),s.c,max(band,0.));float side=smoothstep(.0,.002,abs(vObj.z+.012)-.012);s.c=mix(vec3(.9),s.c,max(side,step(abs(vObj.x),.12)));s.r=.85;
#endif
#ifdef K_SKIN
  vec4 t=tri(tSkin,P*1.35,w,N,.34,q);vec2 big=triBA(tSkin,P*.16,w);s.n=q;float bare=vE0.y,tint=vE0.z;
  #ifdef HUMAN
  float lip=vE0.z,flush=vE1.x,lid=vE1.z;vec3 A=G(vec3(.835,.615,.490)),R=G(vec3(.78,.42,.345));s.c=mix(A,G(vec3(.875,.685,.565)),clamp((big.x-.35)*1.3,0.,1.));s.c=mix(s.c,R,clamp(flush*.40+(.5-big.x)*.26+(1.-cav)*.30,0.,.75));s.c*=.94+.12*t.z;s.c=mix(s.c,G(vec3(.62,.36,.28)),t.w*.16);s.c=mix(s.c,G(vec3(.76,.355,.345)),lip*.85);s.c=mix(s.c,G(vec3(.55,.30,.26)),lid*.45);s.r=mix(.47+t.z*.16,.32,lip);s.coat=.10+lip*.35;s.cr=.32;s.sss=vec3(.62,.21,.13)*.36;
  #elif defined(COLOURED)
  // Bare skin that brings its own colours: scaly hide, wet frog skin or fish scales. tint: wet places such as the mouth.
  vec3 k=vCol.rgb;float wet=tint;
  #ifdef SCALE
  vec2 u=vObj.zy*SCALE;u.y+=u.x*.10;float far=smoothstep(.55,.18,length(fwidth(u)))*(1.-bare)*smoothstep(.15,.45,abs(N.x)+.25);vec2 id=vec2(0.);float d0=9.;vec2 r0=vec2(0.);for(int i=0;i<4;i++){float col=floor(u.x)+float(i)-1.;float sh=mod(col,2.)*.5;float row=floor(u.y-sh+.5);vec2 c=vec2(col,row+sh);vec2 r=u-c;float d=length(vec2(r.x*.80-.10,r.y*1.45));if(d<.92&&r.x<d0){d0=r.x;id=c;r0=r;}}
  float ed=length(vec2(r0.x*.80-.10,r0.y*1.45)),rim=smoothstep(.62,.90,ed),rnd=fract(sin(dot(id,vec2(12.9,78.2)))*43758.5);vec3 bump=vec3(0.,r0.y*.55,r0.x*.40-.10);s.n=normalize(mix(q,normalize(N+bump*.62),far));k*=mix(1.,(.90+.22*rnd)*(1.12-.42*rim),far);k+=vec3(.55,.42,.20)*far*(1.-rim)*.07*rnd;s.r=mix(.40,.26,far);s.coat=1.;s.cr=.10;s.sss=k*.30;
  #elif defined(WET)
  vec3 q2;vec4 ce=tri(tCell,P*2.1,w,N,.30,q2);s.n=normalize(q+q2*.7);k*=.90+.20*t.z;k*=1.-.14*ce.w;s.r=.30;s.coat=1.;s.cr=.11;s.sss=k*.42;
  #else
  vec3 q2,q3;vec4 ce=tri(tCell,P*1.55,w,N,.95,q2),cf=tri(tCell,P*4.6,w,N,.75,q3);s.n=normalize(mix(q2*1.1+q3*.6+q*.3,q,max(bare,wet*.8)));k*=(.84+.34*t.z)*mix(1.-.50*ce.w-.22*cf.w,1.,max(bare,wet));k*=.86+.30*big.x;s.r=.60;s.coat=.16;s.cr=.36;s.sss=k*.12;
  #endif
  k*=mix(.52,1.,cav);s.c=k;s.r=mix(s.r,.24,wet);s.coat=mix(s.coat,.95,wet);s.cr=mix(s.cr,.12,wet);s.sss=mix(s.sss,vec3(.7,.2,.15)*.3,wet*(1.-bare));
  #else
  vec3 pink=G(vec3(.86,.585,.545)),dk=G(vec3(.075,.06,.06));vec3 un=UNDER;
  #ifdef SCALP
  s.c=un;
  #else
  float md=muz(vObj)+(triBA(tOrgan,P*.9,w).x-.5)*uMr.w,mz=1.-smoothstep(.97,1.03,md),ns=0.;bare=max(bare,mz);vec3 bc=mix(pink,dk,smoothstep(.25,.8,tint));
  #ifdef OWN
  bc=vCol.rgb*(.86+.28*t.z);{vec3 q2;vec4 ce=tri(tCell,P*2.2,w,N,.6,q2);s.n=normalize(mix(q,q2,bare*(1.-tint)*.9));bc*=1.-.40*ce.w*(1.-tint);}
  #endif

  if(mz>.01){vec3 q2;vec4 ce=tri(tCell,P*2.5,w,N,.55,q2);s.n=normalize(mix(q,q2,mz*.75));bc*=mix(1.,.80+.32*(1.-ce.w),mz);bc=mix(bc,bc*vec3(.62,.50,.50),smoothstep(.70,1.,md)*.55);ns=(1.-smoothstep(.55,1.1,length(vec2(abs(vObj.x)-uNs.x-(vObj.y-uNs.y)*.35,vObj.y-uNs.y)/uNs.zw)))*mz;float ph=(1.-smoothstep(.0,.0011,abs(vObj.x)))*smoothstep(.1,-.5,(vObj.y-uMz.y)/uMr.y)*step(uNs.x,1.)*mz;bc*=1.-max(ns*.94,ph*.6);}
  s.c=mix(coat(vObj,vE0,vE1,.5,.30)*.62,bc,smoothstep(.15,.6,bare));
  #endif
  s.r=mix(.95,.36,bare);s.coat=bare*mix(.35,.75,tint);s.cr=.2;s.sss=pink*.35*bare*(1.-tint);
  #endif
#endif
return s;}
`;

// A nose is a smooth shape in space, so its edge stays clean at any zoom.
export const NOSE = `
uniform vec4 uMz,uMr,uNs;
float muz(vec3 P){vec3 q=(P-uMz.xyz)/uMr.xyz;q.x/=1.+uMz.w*clamp(q.y,-1.,1.);return length(q);}
`;
export const WORLD = `
uniform mat4 modelMatrix;varying float vTurn;varying vec3 vW;
vec3 wn(vec3 n){float c=cos(vTurn),s=sin(vTurn);return normalize(mat3(modelMatrix)*vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z));}
`;
// ---------- opaque tissue ----------
export const TISSUE_V = `
#ifdef PAINT
attribute vec4 aCol;varying vec4 vCol;
#endif
#ifdef K_MUSCLE
attribute vec4 aFib;uniform float uFibL;varying vec3 vFib;
#endif
#ifdef K_SKIN
attribute vec4 aE0,aE1,aFlow;varying vec4 vE0,vE1;varying float vEar;
#endif
varying vec3 vObj,vN,vW;varying vec4 vMisc;flat varying vec4 vS1,vS3;flat varying float vVis;
void main(){vec3 p=rest();vObj=p;vN=octN(aNor);vMisc=aMisc;vS1=pt(1);vS3=pt(3);vVis=pt(0).w;cutAt(p);
#ifdef PAINT
vCol=vec4(pow(aCol.rgb,vec3(2.2)),aCol.a);
#endif
#ifdef K_MUSCLE
vFib=aFib.xyz*uFibL;
#endif
#ifdef K_SKIN
vE0=aE0;vE1=aE1;vEar=aFlow.z;
#endif
vec4 w=modelMatrix*vec4(pose(p),1.);vW=w.xyz;gl_Position=vVis<.004?vec4(0.,0.,-9.,1.):projectionMatrix*viewMatrix*w;}
`;
export const TISSUE_F = `
uniform float uDim;flat varying float vVis;
void main(){if(vVis<.996&&ign()>vVis)discard;float e=cutEdge();Sf s=surf();vec3 g=normalize(vN);if(!gl_FrontFacing)g=-g;vec3 N=wn(s.n),G=wn(g),V=normalize(uCam-vW);float thin=0.;
#ifdef K_SKIN
thin=exp(-vMisc.z*THIN);
#ifndef HUMAN
thin*=vEar;
#endif
#endif
float glow=vS3.y;s.c=mix(s.c,vS1.rgb*(.16+dot(s.c,vec3(.3,.6,.1))*1.9),vS1.a);vec3 c=lit(s,N,G,V,vW,vMisc.x,vMisc.y,thin);
c=mix(c*uDim,c*1.12,min(glow*2.,1.));float r=pow(1.-max(dot(N,V),0.),2.);c+=vec3(1.,.86,.36)*glow*(r*.62+.02);c+=vec3(.45,.95,1.)*e*2.6;gl_FragColor=vec4(finish(c),1.);}
`;
// The chosen part shines through whatever covers it.
export const GHOST_F = `
varying vec3 vN;flat varying vec4 vS3;flat varying float vVis;
void main(){float g=vS3.y;if(g<.02||vVis<.3)discard;vec3 N=wn(normalize(vN)),V=normalize(uCam-vW);float r=pow(1.-abs(dot(N,V)),2.2);gl_FragColor=vec4(vec3(1.,.84,.34)*(r*.40+.012)*g,1.);}
`;
// ---------- glass body ----------
export const GLASS_F = `
varying vec3 vN;varying vec4 vMisc;uniform float uGlass;
void main(){float e=cutEdge();vec3 n=normalize(vN);vec3 G=wn(n),V=normalize(uCam-vW);float ao=vMisc.x,cav=vMisc.y;
#ifdef BACK
G=-G;float nv=max(dot(G,V),0.);vec3 deep=vec3(.0035,.026,.235),mid=vec3(.012,.115,.66);vec3 c=mix(mid,deep,smoothstep(0.,.95,nv))*(.62+.75*irr(uRig*G))*mix(.55,1.,ao);c+=env(uRig*reflect(-V,G),.22)*.05;c+=vec3(.45,.95,1.)*e*1.5;float a=.86*uGlass;gl_FragColor=vec4(finish(c)*a,a);
#else
float nv=abs(dot(G,V)),f=pow(1.-nv,3.);vec3 R=uRig*reflect(-V,G);vec3 rim=mix(vec3(.03,.26,.95),vec3(.42,.78,1.),smoothstep(.25,.95,f));vec3 sp=env(R,.10)*(.035+.6*pow(1.-nv,5.));vec3 c=rim*(f*1.15+.10)+sp*1.15+vec3(.45,.95,1.)*e*2.4;float a=clamp(.13+f*.62+dot(sp,vec3(.25)),0.,.95)*uGlass;gl_FragColor=vec4(finish(c/max(a/uGlass,.18))*a,a);
#endif
}
`;
// ---------- fur, drawn as many thin shells ----------
export const FUR_V = NOSE + `
attribute vec4 aE0,aE1;attribute vec2 aFlow;uniform float uFurL,uShells,uLay,uUp;varying vec3 vObj,vN,vT,vW;varying vec4 vE0,vE1;varying vec3 vK;
#ifdef PAINT
attribute vec4 aCol;varying vec4 vCol;
#endif
uniform float uNearF;void main(){
#ifdef PAINT
vCol=vec4(pow(aCol.rgb,vec3(2.2)),aCol.a);
#endif
float h=(uShells-float(gl_InstanceID))/uShells;h=mix(mix(.46,.90,h),h,uNearF);vec3 p=rest(),N=octN(aNor),F=octN(aFlow);F=normalize(F-N*dot(F,N)+N*1e-4);float len=aE0.x*uFurL*mix(.20,1.,smoothstep(1.,7.5,muz(p)));vObj=p;vN=N;vE0=aE0;vE1=aE1;cutAt(p);
vec3 q=live(p);float c=cos(vTurn),s=sin(vTurn);float lay=uLay*mix(.18,1.,smoothstep(.50,.93,aMisc.y));vec3 dir=N*uUp+F*lay*h+vec3(0.,-.16*h,0.);vT=N*uUp+F*lay*2.*h+vec3(0.,-.32*h,0.);vec3 o=dir*h*len;{vec3 g=sway(p);float ol=length(o);o+=g*len*h*h*1.15;o*=min(1.,ol*1.10/max(length(o),1e-6));o+=N*max(0.,.20*h*len-dot(o,N));vT+=g*1.5*h;}q+=vec3(c*o.x+s*o.z,o.y,-s*o.x+c*o.z);
vK=vec3(h,aMisc.x,len);vec4 w=modelMatrix*vec4(q,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}
`;
export const COAT = `
vec3 coat(vec3 P,vec4 a,vec4 b,float rnd,float h){
#ifdef TABBY
float n=texture2D(tOrgan,P.zy*uTex*.17).b-.5,m=texture2D(tOrgan,P.xz*uTex*.21+.3).b-.5;float d=b.y*FARL+n*.034+m*.026,sn=sin(d*TABBY+sin(d*61.+n*9.)*.9);float st=smoothstep(.05,.75,sn)*b.z*(.45+.55*smoothstep(.25,.7,b.w));st=max(st,b.z*smoothstep(.93,.99,b.w)*.55);
#endif
#ifdef PAINT
vec3 k=vCol.rgb;
#ifdef TABBY
float sat=smoothstep(.35,.7,1.-k.b/max(k.r,1e-3));k=mix(k*(1.+.18*sat),k*vec3(.44,.33,.27),st*.80*sat);
#endif
return mix(k*vec3(.60,.53,.50),k*1.16+.006,clamp(h*1.05-.05,0.,1.))*mix(.70+.62*rnd,.88+.24*rnd,smoothstep(.15,.6,k.g));
#else
vec3 c=mix(ROOT,TIP,clamp(h*1.05-.05,0.,1.));
#ifdef TABBY
c=mix(c,mix(DARK0,DARK1,h),st*.88);
#endif
c=mix(c,mix(DARK0,DARK1,h),clamp(b.x+(rnd-.5)*.55*smoothstep(0.,.35,b.x)*smoothstep(1.,.6,b.x),0.,1.));float w=clamp(a.w*1.15+(rnd-.5)*.7*smoothstep(0.,.3,a.w)*smoothstep(1.,.7,a.w),0.,1.);c=mix(c,mix(WHITE*vec3(.72,.66,.62),WHITE,h),w);return c*(.80+.42*rnd);
#endif
}
`;
export const FUR_F = NOSE + `
uniform sampler2D tFur,tOrgan;uniform float uTex,uHair,uDim;varying vec3 vObj,vN,vT,vK;varying vec4 vE0,vE1;
#ifdef PAINT
varying vec4 vCol;
#endif
//COAT
void main(){if(vE0.x<.02||muz(vObj)<1.)discard;float e=cutEdge();float h=vK.x;vec3 n=normalize(vN),w=abs(n);vec3 P=vObj*uHair;float ax=w.x>w.y&&w.x>w.z?0.:w.y>w.z?1.:2.;vec3 gx=dFdx(P),gy=dFdy(P);vec2 u=ax<.5?P.zy:ax<1.5?P.xz:P.xy,ux=ax<.5?gx.zy:ax<1.5?gx.xz:gx.xy,uy=ax<.5?gy.zy:ax<1.5?gy.xz:gy.xy;vec4 t=texture2D(tFur,u),q=texture2D(tFur,u*.19+.37);if(fwidth(ax)>0.){t=textureGrad(tFur,u,ux,uy);q=textureGrad(tFur,u*.19+.37,ux*.19,uy*.19);}float cl=clamp(q.a*1.5-.25,0.,1.),H=t.r*(.72+.5*cl);float fade=smoothstep(.10,.50,length(abs(ux)+abs(uy))*24.);H=mix(H,.50+.36*cl,fade);
float fw=fwidth(ax)>0.?.05:fwidth(H);float al=clamp((H-h)/(fw<9.?max(fw*1.1,.05):.05)+.55,0.,1.);al=mix(al,step(h,H),smoothstep(.25,.75,fade));if(!(al>.06))discard;
vec3 T=wn(vT),N=wn(n),V=normalize(uCam-vW);vec3 c=coat(vObj,vE0,vE1,mix(t.g,.5,fade*.8),h);float sh=shadow(vW,N),ao=vK.y,occ=mix(.26,1.,pow(h,.85))*mix(.80,1.06,cl);occ=pow(occ,1.-.72*dot(c,vec3(.3,.6,.1)));
float tl=dot(T,uKeyD),nl=dot(N,uKeyD),dk=sqrt(max(0.,1.-tl*tl))*smoothstep(-.35,.65,nl);vec3 d=c*(KEY*dk*sh*.92+irr(uRig*normalize(N+T*.4))*mb(vec3(ao),c))*occ;
float th=dot(T,normalize(uKeyD+V)),k=sqrt(max(0.,1.-th*th));d+=(vec3(.055)*pow(k,60.)+c*.30*pow(max(0.,sqrt(max(0.,1.-(th+.12)*(th+.12)))),18.))*GLOSS*smoothstep(-.1,.5,nl)*sh*h*(.5+t.g);
float rm=pow(1.-max(dot(N,V),0.),2.2);d+=(c*.8+.12)*vec3(1.2,1.32,1.55)*rm*smoothstep(-.3,.7,dot(N,uRimD))*h*1.15;d+=vec3(.45,.95,1.)*e*2.6;gl_FragColor=vec4(finish(d*uDim),al);}
`;
// ---------- mane, tail, whiskers, lashes ----------
export const HAIR_V = `
attribute vec2 aT;attribute vec4 aS;uniform float uHairW,uPx;uniform vec3 uCam0;varying vec3 vW,vTg;varying vec4 vS;flat varying float vKind;
void main(){vec3 p=rest();cutAt(p);vKind=aPart;vS=aS;{float u=aS.y;p+=sway(p)*u*u*uSwL*(vKind==2.||vKind==4.?.085:vKind==1.?.012:0.);}vec4 w=modelMatrix*vec4(live(p),1.);vec3 V=uCam0-w.xyz;float dist=length(V);V/=dist;float c=cos(vTurn),s=sin(vTurn);vec3 T=octN(aT);T=normalize(mat3(modelMatrix)*vec3(c*T.x+s*T.z,T.y,-s*T.x+c*T.z));vec3 S=normalize(cross(T,V)+1e-5);float u=aS.y,wd=aS.z*uHairW*(vKind==2.||vKind==4.?smoothstep(-.02,.10,u)*(1.-.75*u*u):1.-.8*u)*length(modelMatrix[0].xyz);float mn=uPx*dist*.55;vS.z=clamp(wd/mn,0.,1.);wd=max(wd,mn);vTg=T;vW=w.xyz+S*aS.x*wd*.5;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}
`;
export const HAIR_F = `
uniform sampler2D tFibre;uniform float uDim;varying vec3 vTg;varying vec4 vS;flat varying float vKind;
void main(){float e=cutEdge(),u=vS.y,r=vS.w;vec3 T=normalize(vTg),V=normalize(uCam-vW),L=uKeyD;vec3 c;float al=vS.z;if(vKind==2.||vKind==4.){float j=texture2D(tFibre,vec2(vS.x*.11+r*3.,u*.22+r*5.)).b-.5;T=normalize(T+cross(T,V)*(r-.5)*.45+V*(j*.9+(fract(r*7.)-.5)*.35));}
if(vKind==1.)c=vec3(.93,.92,.90);else if(vKind==3.)c=vec3(.018,.012,.010);else{vec4 t=texture2D(tFibre,vec2(vS.x*.055+r*7.,u*.35+r));float edge=1.-smoothstep(.55,1.,abs(vS.x));al*=smoothstep(.20,.5,t.b+edge*.55-.28*u)*(.35+edge);c=(vKind==4.?vec3(.80,.74,.66):mix(MANE0,MANE1,u*.6+r*.4))*(.65+t.b*.8);}
if(al<.05)discard;float tl=dot(T,L),d=sqrt(max(0.,1.-tl*tl)),sh=shadow(vW,V),th=dot(T,normalize(L+V)),k=sqrt(max(0.,1.-th*th)),k2=sqrt(max(0.,1.-(th-.10)*(th-.10)));vec3 o=c*(KEY*d*(.35+.65*sh)*.8+irr(uRig*normalize(V+vec3(0.,.6,0.))))*(vKind==2.||vKind==4.?mix(.45,1.,smoothstep(0.,.35,u)):1.);
o+=(vec3(.20)*pow(k,120.)+(c*1.6+.02)*pow(k2,30.))*sh*(vKind==3.?.15:.85);o+=vec3(.45,.95,1.)*e*2.;gl_FragColor=vec4(finish(o*uDim),al);}
`;
// ---------- eyes ----------
export const EYE_V = `
attribute vec3 aL;uniform mat3 uFrame;uniform vec3 uCam0;varying vec3 vL,vV,vN,vW;
void main(){vec3 p=position;cutAt(p);vL=aL;vN=normalize(uFrame*aL);vec4 w=modelMatrix*vec4(live(p),1.);vW=w.xyz;vec3 v=normalize((inverse(modelMatrix)*vec4(uCam0,1.)).xyz-live(p));float c=cos(vTurn),s=sin(vTurn);v=vec3(c*v.x-s*v.z,v.y,s*v.x+c*v.z);vV=v*uFrame;gl_Position=projectionMatrix*viewMatrix*w;}
`;
export const EYE_F = `
uniform sampler2D tFibre,tOrgan;uniform vec2 uGaze;uniform float uPupil,uDim,uNight;uniform vec3 uShine;varying vec3 vL,vV,vN;
void main(){float e=cutEdge();vec3 p=normalize(vL),v=normalize(vV);mat2 a=mat2(cos(uGaze.x),-sin(uGaze.x),sin(uGaze.x),cos(uGaze.x)),b=mat2(cos(uGaze.y),-sin(uGaze.y),sin(uGaze.y),cos(uGaze.y));p.xz=a*p.xz;v.xz=a*v.xz;p.yz=b*p.yz;v.yz=b*v.yz;
float ri=IRIS,zi=sqrt(1.-ri*ri)*.93;vec3 r=refract(-v,p,.752);vec2 q=p.xy+r.xy*max((zi-p.z)/min(r.z,-.05),0.);float d=length(q)/ri,ds=length(p.xy)/ri,an=atan(q.y,q.x)/6.28318;
vec4 t=texture2D(tOrgan,vL.xy*.7+.2);vec3 sc=mix(SCL0,SCL1,smoothstep(.95,1.5,length(vL.xy)/ri*.8)*.7+(1.-t.b)*.2);sc=mix(sc,vec3(.55,.08,.07),t.a*.30*step(.02,p.z));
float f1=texture2D(tFibre,vec2(an*2.,d*.18)).b,f2=texture2D(tFibre,vec2(an*5.+.3,d*.10+.4)).b;vec3 ir=mix(IR_IN,IR_OUT,smoothstep(.35,.95,d+(f1-.5)*.35));ir*=.55+f1*.75+f2*.35;ir=mix(ir,IR_IN*1.25,smoothstep(.62,.40,d+(f2-.5)*.3)*.5);ir*=1.-smoothstep(.80,1.02,d)*.82;
vec2 k=q/ri;float pu=PUPIL;ir=mix(ir,vec3(.004),1.-smoothstep(-.05,.05,pu));ir*=1.+.9*max(0.,dot(normalize(vec3(k,.6)),vec3(.45,-.6,.3)))*(1.-smoothstep(.9,1.,d));
float io=1.-smoothstep(.97,1.05,ds);vec3 c=mix(sc,ir,io);vec3 N=wn(vN),V=normalize(uCam-vW);float lid=smoothstep(-.95,.25,-vL.y*1.0+.30)*smoothstep(1.02,.62,length(vL.xy));lid=mix(.28,1.,clamp(lid,0.,1.));float sh=shadow(vW,N);
vec3 ii=irr(uRig*N);ii=mix(vec3(dot(ii,vec3(.3,.6,.1))),ii,.25);c=c*(KEY*max(dot(N,uKeyD)*.6+.4,0.)*mix(.55,1.,sh)*.8+ii)*lid;float nv=max(dot(N,V),.03);vec3 ev=env(uRig*reflect(-V,N),.035);ev=mix(vec3(dot(ev,vec3(.3,.6,.1))),ev,.35);c+=ev*(.04+.60*pow(1.-nv,5.))*mix(.5,1.,lid)*1.35;c+=vec3(.45,.95,1.)*e*2.;
// At night the mirror layer behind the retina throws the light back.
if(uNight>0.)c+=uShine*uNight*(1.-smoothstep(-.10,.16,pu))*io*smoothstep(.05,.85,v.z)*(.75+.25*f1)/uExp;gl_FragColor=vec4(finish(c*uDim),1.);}
`;
// ---------- helper passes: shadows and finding what was touched ----------
export const AUX_V = `
#ifdef K_SKIN
attribute vec4 aE0;uniform float uPuff;
#endif
uniform float uBatch;varying float vY;flat varying vec4 vId;
void main(){vec3 p=rest();cutAt(p);vec4 a=pt(0);
#ifdef K_SKIN
vec3 q=live(p+octN(aNor)*aE0.x*uPuff);
#else
vec3 q=pose(p);
#endif
vId=vec4(mod(aPart,256.),floor(aPart/256.),uBatch,255.)/255.;vec4 w=modelMatrix*vec4(q,1.);vY=w.y;gl_Position=a.w<.45?vec4(0.,0.,-9.,1.):projectionMatrix*viewMatrix*w;}
`;
export const AUX_F = `
uniform float uMode;uniform float uFade;varying float vY;flat varying vec4 vId;
void main(){float d=uRev-vCut;if(uRev<.999&&d<0.)discard;gl_FragColor=uMode<.5?vec4(1.):uMode<1.5?vec4(exp(-max(vY,0.)*uFade),0.,0.,1.):vId;}
`;

// ---------- eyelids: a thin cap that slides over the eyeball ----------
export const LID_V = `
attribute vec3 aL;uniform mat3 uFrame;uniform vec3 uEye;uniform float uEyeR,uShut,uLow;varying vec3 vN,vW;varying vec2 vLd;
void main(){float t=aL.y,lat=aL.x,lo=uLow>.5?1.:0.;float edge=lo>.5?mix(-1.02,-.30,uShut):mix(REST,-.30,uShut);float curve=lat*lat*mix(.20,.05,uShut);edge=lo>.5?edge+curve*.6:edge-curve;float a=lo>.5?mix(-2.2,edge,t):mix(2.2,edge,t);float cl=sqrt(max(1.-lat*lat,.0));float r=uEyeR*(1.035+.030*smoothstep(.80,1.,t));vec3 n=vec3(lat,sin(a)*cl,cos(a)*cl);vec3 p=uEye+uFrame*n*r;cutAt(p);vN=uFrame*n;vLd=vec2(t,lat);vec4 w=modelMatrix*vec4(live(p),1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}
`;
export const LID_F = `
uniform float uDim;varying vec3 vN;varying vec2 vLd;
void main(){float e=cutEdge();vec3 N=wn(normalize(vN)),V=normalize(uCam-vW);vec3 c=mix(LID,LASH,smoothstep(.90,.985,vLd.x));float cr=.5+.5*sin(vLd.x*46.);c*=.88+.12*cr;float sh=shadow(vW,N);vec3 k=clamp((vec3(dot(N,uKeyD))+vec3(.35,.1,.06))/1.2,0.,1.);vec3 d=c*(KEY*k*mix(.6,1.,sh)+irr(uRig*N))*mix(.62,1.,smoothstep(.2,.9,vLd.x));d+=env(uRig*reflect(-V,N),.5)*(.008+.10*dot(c,vec3(.33)));d+=vec3(.45,.95,1.)*e*2.;gl_FragColor=vec4(finish(d*uDim),1.);}
`;
