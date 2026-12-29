// Surface detail is drawn by the graphics card at start-up, so nothing has to be downloaded.
// Every texture tiles. rg = bump direction, b = colour variation, a = veins, pores or fibres.
import * as THREE from 'three';
const NOISE = `
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float pn(vec2 p,vec2 r){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
  #define G(o) dot(h2(mod(i+o,r)+.5)*2.-1.,f-o)
  return mix(mix(G(vec2(0,0)),G(vec2(1,0)),u.x),mix(G(vec2(0,1)),G(vec2(1,1)),u.x),u.y);}
float fb(vec2 u,float f,int o){float s=0.,a=.5;for(int i=0;i<o;i++){s+=a*pn(u*f+float(i)*7.,vec2(f));f*=2.;a*=.5;}return s;}
vec3 wo(vec2 u,float f){vec2 p=u*f,i=floor(p),q=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),c=mod(i+o,f),r=o+.5+(h2(c+.5)-.5)*.9-q;float d=dot(r,r);if(d<a){b=a;a=d;id=h1(c+3.);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}
float vein(vec2 u,float f,float w,float k){vec2 z=vec2(fb(u,f,3),fb(u+.37,f,3))*k;return 1.-smoothstep(0.,w,abs(pn((u+z)*f,vec2(f))));}
`;
const KINDS = {
  bone: { k: 2.2, body: `
    float H(vec2 u){vec3 w=wo(u,46.),v=wo(u+.21,92.);float pit=smoothstep(.34,.08,w.x)*step(.62,w.z),pin=smoothstep(.36,.1,v.x)*step(.55,v.z);return fb(u,6.,5)*.9+pn(u*vec2(14.,120.),vec2(14.,120.))*.10-pit*.34-pin*.16;}
    vec2 C(vec2 u){vec3 w=wo(u,46.),v=wo(u+.21,92.);float pit=smoothstep(.36,.06,w.x)*step(.62,w.z)+.6*smoothstep(.36,.1,v.x)*step(.55,v.z);return vec2(.5+fb(u+.4,4.,6)*1.15,clamp(pit,0.,1.));}` },
  fibre: { k: 2.6, body: `
    float L(vec2 u,float f){float w=pn(u*vec2(4.,3.),vec2(4.,3.))*.05;return pn((u+vec2(w,0.))*vec2(f,3.),vec2(f,3.));}
    float H(vec2 u){return abs(L(u,18.))*1.1+L(u,52.)*.45+L(u,128.)*.26+pn(u*vec2(60.,60.),vec2(60.))*.05;}
    vec2 C(vec2 u){float seam=1.-smoothstep(0.,.085,abs(L(u,18.)));float fine=1.-smoothstep(0.,.07,abs(L(u+.3,42.)));return vec2(.5+L(u,30.)*.75+L(u,90.)*.4+fb(u,3.,3)*.5,clamp(seam*.85+fine*.3,0.,1.));}` },
  organ: { k: 1.5, body: `
    float V(vec2 u){float m=vein(u,3.,.030,.30),s=vein(u+.5,7.,.045,.22),t=vein(u+.13,15.,.07,.14);return clamp(max(m,max(s*.72,t*.4*smoothstep(-.2,.3,pn(u*5.,vec2(5.))))),0.,1.);}
    float H(vec2 u){return fb(u,7.,5)*.55+V(u)*.24+pn(u*70.,vec2(70.))*.07;}
    vec2 C(vec2 u){return vec2(.5+fb(u+.2,4.,6)*1.2,V(u));}` },
  cell: { k: 1.7, body: `
    vec2 W(vec2 u){return u+vec2(fb(u,6.,3),fb(u+.4,6.,3))*.05;}
    float H(vec2 u){vec3 a=wo(W(u),13.),b=wo(W(u+.3),44.);return smoothstep(0.,.22,a.y-a.x)*.42+smoothstep(0.,.3,b.y-b.x)*.2+fb(u,20.,3)*.18;}
    vec2 C(vec2 u){vec3 a=wo(W(u),13.),b=wo(W(u+.3),44.);float e=1.-smoothstep(.0,.13,a.y-a.x),f=1.-smoothstep(0.,.2,b.y-b.x);return vec2(.5+(a.z-.5)*.35+fb(u,5.,5)*.9,clamp(e*(.55+.6*pn(u*9.,vec2(9.)))+f*.28,0.,1.));}` },
  skin: { k: 1.25, body: `
    float H(vec2 u){vec3 a=wo(u+vec2(fb(u,20.,2))*.02,58.),b=wo(u+.17,96.);return smoothstep(0.,.3,a.y-a.x)*.34+smoothstep(0.,.35,b.y-b.x)*.2-smoothstep(.25,.05,a.x)*.42*step(.5,a.z)+fb(u,24.,3)*.2;}
    vec2 C(vec2 u){vec3 a=wo(u,58.);float fr=smoothstep(.62,.0,wo(u+.3,24.).x)*step(.82,wo(u+.3,24.).z);return vec2(.5+fb(u,5.,6)*1.25,clamp(smoothstep(.3,.05,a.x)*step(.5,a.z)*.6+fr*.8,0.,1.));}` },
  fur: { raw: 1, body: `
    vec4 F(vec2 u){vec2 q=u+vec2(fb(u,9.,2),fb(u+.4,9.,2))*.012;vec3 w=wo(q,64.),v=wo(q+.37,64.),c=wo(u+vec2(fb(u,5.,3),fb(u+.6,5.,3))*.06,15.);
      float a=(.62+.38*fract(w.z*7.7))*clamp(1.-w.x/.60,0.,1.),b=(.45+.35*fract(v.z*5.3))*clamp(1.-v.x/.56,0.,1.);float cl=clamp(1.-c.x/.85,0.,1.);
      return vec4(max(a,b),a>b?w.z:v.z,cl,.5+fb(u+.2,6.,5)*1.1);}` },
};
export function bakeTextures(renderer, size) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad); const out = {};
  const old = renderer.getRenderTarget();
  for (const [name, t] of Object.entries(KINDS)) {
    const rt = new THREE.WebGLRenderTarget(size, size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
    quad.material = new THREE.ShaderMaterial({ toneMapped: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: t.raw ? `precision highp float;varying vec2 u;${NOISE}${t.body}void main(){gl_FragColor=F(u);}` : `precision highp float;varying vec2 u;${NOISE}${t.body}void main(){float e=1./${size.toFixed(1)},h=H(u);vec2 g=vec2(H(u+vec2(e,0.))-h,H(u+vec2(0.,e))-h)*${(t.k * size / 130).toFixed(3)};vec3 n=normalize(vec3(-g,1.));vec2 c=C(u);gl_FragColor=vec4(n.xy*.5+.5,clamp(c.x,0.,1.),c.y);}` });
    renderer.setRenderTarget(rt); renderer.render(scene, cam); quad.material.dispose(); out[name] = rt.texture;
  }
  renderer.setRenderTarget(old); return out;
}
