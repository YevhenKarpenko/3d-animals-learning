// The photo studio: one soft key light with shadows, a cool rim, coloured walls and glossy softbox reflections.
export const LIGHT = `
uniform vec3 uCam;uniform vec3 uKeyD,uRimD,uBg,uFl;uniform mat3 uRig;uniform float uExp;uniform highp sampler2DShadow uSh;uniform mat4 uShM;uniform vec4 uShP;
const vec3 KEY=vec3(2.60,2.45,2.25);
float ign(){return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));}
float shadow(vec3 W,vec3 G){if(uShP.x<=0.)return 1.;vec4 q=uShM*vec4(W+G*uShP.z,1.);vec3 c=q.xyz*.5+.5;if(any(greaterThan(abs(c-.5),vec3(.498))))return 1.;float a=ign()*6.2832,s=0.;for(int i=0;i<TAPS;i++){float r=sqrt((float(i)+.5)/float(TAPS)),t=float(i)*2.399963+a;s+=texture(uSh,vec3(c.xy+vec2(cos(t),sin(t))*r*uShP.y,c.z));}return mix(1.,s/float(TAPS),uShP.x);}
float sbx(vec3 d,vec3 c,vec3 u,vec2 h,float w){vec3 v=cross(c,u);float z=dot(d,c);vec2 p=abs(vec2(dot(d,u),dot(d,v)))/max(z,.04);vec2 e=smoothstep(h+w,h-w*.6,p);vec2 g=h/(h+w*.42);return step(0.,z)*e.x*e.y*g.x*g.y;}
vec3 env(vec3 d,float r){float w=mix(.035,1.5,r*r+r*.18);vec3 c=mix(uFl*.32,uBg*.40+.03,smoothstep(-.5-r,.25+r,d.y));c=mix(c,vec3(.95,.97,1.),smoothstep(.15-r*.6,1.,d.y)*.55);
  c+=vec3(5.6,5.35,5.0)*sbx(d,normalize(vec3(-.62,.62,.62)),normalize(vec3(.72,0.,.72)),vec2(.36,.30),w);
  c+=vec3(2.6,2.75,3.0)*sbx(d,normalize(vec3(.93,.22,.18)),vec3(-.19,0.,.98),vec2(.10,.75),w);
  c+=vec3(3.4,3.6,3.9)*sbx(d,normalize(vec3(.55,.42,-.78)),normalize(vec3(.8,0.,.56)),vec2(.40,.5),w);
  c+=vec3(1.5)*sbx(d,vec3(0.,1.,0.),vec3(1.,0.,0.),vec2(.55,.8),w);return c;}
vec3 irr(vec3 n){float u=n.y*.5+.5;vec3 c=mix(uFl*.62+.06,vec3(1.04,1.05,1.08),u*u*(3.-2.*u));c=mix(c,uBg*.7+.22,.30*(1.-abs(n.y)));c+=vec3(.42,.45,.52)*max(0.,dot(n,vec3(.88,.22,.18)));return c*.53;}
vec3 mb(vec3 v,vec3 a){vec3 x=2.0404*a-.3324,y=-4.7951*a+.6417,z=2.7552*a+.6903;return max(v,((v*x+y)*v+z)*v);}
float fre(float nv,float r){return .04+(max(1.-r,.04)-.04)*pow(1.-nv,5.);}
vec3 tone(vec3 c){c*=uExp;float s=.76,d=.12,x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p>s){float q=1.-s,n=1.-q*q/(p+q-s);c*=n/p;c=mix(c,vec3(n),1.-1./(d*(p-n)+1.));}return c;}
vec3 srgb(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
vec3 finish(vec3 c){return film(srgb(tone(c)));}
`;
export const LIT = `
#ifdef K_CLOTH
#define SHO 2.
#else
#define SHO 1.
#endif

vec3 lit(Sf s,vec3 N,vec3 G,vec3 V,vec3 W,float ao,float cav,float thin){
  float nv=max(dot(N,V),.03),nl=dot(N,uKeyD),sh=shadow(W,G*SHO);vec3 wr=clamp(s.sss,0.,.7);vec3 k=clamp((vec3(nl)+wr)/(1.+wr),0.,1.);vec3 st=mix(vec3(sh),vec3(1.),wr*.42);
  vec3 A=mb(vec3(ao*mix(1.,cav,.62)),s.c);vec3 rn=uRig*N;vec3 d=s.c*(KEY*k*st*mix(vec3(1.),vec3(cav),.35)+irr(rn)*A);
  float back=max(0.,dot(-G,uRimD)*.6+.4);d+=s.c*vec3(1.6,.42,.22)*thin*back*1.5;
  float so=clamp(pow(nv+ao,exp2(-12.*s.r-1.))-1.+ao,0.,1.)*mix(.35,1.,cav);vec3 R=reflect(-V,N),sp=env(uRig*R,s.r)*fre(nv,s.r)*so;
  vec3 H=normalize(uKeyD+V);float a=max(s.r*s.r,.02),nh=max(dot(N,H),0.),q=nh*nh*(a*a-1.)+1.;sp+=KEY*min(a*a/(q*q)*.012,3.)*max(nl,0.)*sh;
  if(s.coat>.01){vec3 C=normalize(mix(N,G,.45));float cv=max(dot(C,V),.03),f=(.04+.96*pow(1.-cv,5.))*s.coat;vec3 r2=uRig*reflect(-V,C);d*=1.-f*.8;sp+=env(r2,s.cr)*f*so*mix(.55,1.,sh);}
  float rim=pow(1.-nv,2.6)*smoothstep(-.25,.75,dot(G,uRimD));d+=mix(s.c,vec3(1.),.35)*vec3(1.25,1.38,1.6)*rim*mix(.35,1.,ao);return d+sp;}
`;
