import * as THREE from 'three'
import {U,SHADOW} from './materials.js'
import {COMMON} from './glsl.js'
import {SKY,makeSky,noiseTex,cloudVol} from './sky.js'
const V2=THREE.Vector2,tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3))
const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),scn=new THREE.Scene(),quad=new THREE.Mesh(tri);quad.frustumCulled=false;scn.add(quad)
const VS='varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}'
const pass=(fs,uniforms,extra={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms,depthTest:false,depthWrite:false,...extra})
export const LOOK={
 fogCol:{value:new THREE.Color(.10,.15,.32)},fogDay:{value:new THREE.Color(1.0,.72,.42)},fogD:{value:.010},fogH:{value:16},fogY:{value:-6},far:{value:.00085},
 cloudTop:{value:-14},cloudCol:{value:new THREE.Color(.20,.27,.52)},cloudDark:{value:new THREE.Color(.018,.03,.085)},cloudDay:{value:new THREE.Color(1.5,1.12,.82)},cloudGlow:{value:new THREE.Color(0,0,0)},cover:{value:.5},shafts:{value:1},
 expo:{value:1},lift:{value:new THREE.Color(.004,.006,.014)},gain:{value:new THREE.Color(1,1,1)},sat:{value:1.08},vig:{value:.36},bloom:{value:.075},grain:{value:.02},fade:{value:0},fadeCol:{value:new THREE.Color(0,0,0)},flash:{value:0},hurt:{value:0},cold:{value:0}
}
const DEPTH=/* glsl */`uniform sampler2D tDepth;uniform mat4 uIP,uIV;uniform vec3 uCam;uniform vec2 uRes;uniform float uNear,uFar;
float lin(float d){return uNear*uFar/(uFar-d*(uFar-uNear));}`
const ATMO=/* glsl */`
precision highp sampler3D;varying vec2 vUv;${COMMON}${DEPTH}
uniform sampler3D tVol;uniform sampler2D tShadow;uniform mat4 uSM;uniform vec3 fogCol,fogDay,cloudCol,cloudDark,cloudDay,cloudGlow,uMoonDir;uniform float fogD,fogH,fogY,far,cloudTop,cover,shafts,uSteps,uCSteps,uJit;
${THREE.ShaderChunk.packing}
float shad(vec3 p){vec4 s=uSM*vec4(p,1.);s.xyz/=s.w;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;return step(s.z-.004,unpackRGBAToDepth(texture2D(tShadow,s.xy)));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float cden(vec3 p,float lod){
  vec3 q=p*vec3(.0062,.0085,.0062);q.xz+=uTime*.0011;
  float b=texture(tVol,q).r*.78+texture(tVol,q*2.7+.31).r*.22;
  float big=(texture2D(uNoise,p.xz*.0013+uTime*.0002).r-.45)*34.+(texture2D(uNoise,p.xz*.0052+uTime*.0004+.3).g-.45)*24.;
  float t=(cloudTop+big-p.y)/15.;
  float d=b-mix(.92,.12,clamp(t,0.,1.))+cover*.2-.1;
  if(d>0.&&lod<.5)d-=(1.-texture(tVol,p*.034+vec3(uTime*.004,0.,0.)).g)*.24*(1.-clamp(t,0.,.7));
  return clamp(d*3.6,0.,1.)*step(-.35,t);
}
void main(){
  float z=texture2D(tDepth,vUv).r;vec4 v=uIP*vec4(vUv*2.-1.,z*2.-1.,1.);v.xyz/=v.w;float tS=length(v.xyz);bool sky=z>=.99999;if(sky)tS=4000.;
  vec3 d=normalize((uIV*vec4(v.xyz,0.)).xyz),o=uCam;float j=fract(ign(gl_FragCoord.xy)+uJit*.618);
  vec3 acc=vec3(0);float T=1.;
  // near air: shafts, star glow, the lit volume of the day sphere
  float tN=min(tS,75.),st=tN/uSteps;float mu=dot(d,uLightDir);
  float ph=.30+2.2*pow(max(0.,mu),9.)+.5*pow(max(0.,mu),2.);
  for(float i=0.;i<uSteps;i++){
    float t=(i+j)*st;vec3 p=o+d*t;
    float dn=fogD*(exp(-max(0.,p.y-fogY)/fogH))*(.55+.9*texture2D(uNoise,p.xz*.011+vec2(uTime*.003,p.y*.02)).r);
    float dm=dayMask(p);float s=shad(p);
    vec3 L=mix(uMoonCol*(.06+.75*s*ph*shafts)*.34+fogCol*.85,uSunCol*(.02+.55*s*ph*shafts)*.30+fogDay*.16,dm);
    dn*=mix(1.,.95,dm);
    vec3 q=p-uStar;float a=1./(1.+dot(q,q)*.55);
    acc+=T*L*dn*st;acc+=T*uStarCol*uStarI*a*.028*min(st,1.2)*(1.+dn*10.);
    acc+=T*vec3(1.,.5,.15)*dayRim(p)*.010*st*step(.2,uDayR);
    T*=exp(-dn*st);
  }
  // closed form star halo, so it never steps
  {vec3 q=o-uStar;float b=dot(q,d),c=dot(q,q),s=1./sqrt(max(.04,c-b*b));float l=s*(atan((min(tS,300.)+b)*s)-atan(b*s));acc+=uStarCol*uStarI*l*.010;}
  // clouds
  float tC0=1e9,tC1=0.;float top=cloudTop+17.,bot=cloudTop-24.;
  if(abs(d.y)>1e-4){float a=(top-o.y)/d.y,b=(bot-o.y)/d.y;tC0=max(min(a,b),0.);tC1=max(a,b);}else if(o.y<top&&o.y>bot){tC0=0.;tC1=2500.;}
  tC1=min(tC1,min(tS,2600.));float hazeT=min(tS,tC0<tC1?tC0:tS);
  vec3 sc=vec3(0);float ct=1.,tm=0.,tw=0.;
  if(tC1>tC0){
    float dt=max(1.6,(min(tC1,tC0+700.)-tC0)/uCSteps);float t=tC0+dt*j;
    for(float i=0.;i<uCSteps;i++){
      if(t>tC1||ct<.03)break;vec3 p=o+d*t;float k=cden(p,t>260.?1.:0.);
      if(k>.01){
        
        #if LT > 2
        float s=cden(p+uLightDir*4.,1.)*.8+cden(p+uLightDir*11.,1.)*1.2+cden(p+uLightDir*24.,1.)*1.3;
        #else
        float s=cden(p+uLightDir*5.,1.)*1.2+cden(p+uLightDir*17.,1.)*2.0;
        #endif
        float hgt=clamp((p.y-cloudTop+20.)/30.,0.,1.);
        float bz=exp(-s*1.5);float pw=.45+1.6*pow(max(0.,mu),5.);
        vec3 nite=mix(cloudDark,cloudCol,hgt*hgt*.22+bz*1.05*pw*(.25+.75*hgt))+cloudGlow*(1.-hgt)*(.5+.6*texture2D(uNoise,p.xz*.006).g);
        vec3 dayc=cloudDay*(.32+.45*hgt)+uSunCol*.16*bz*pw;
        vec3 c=mix(nite,dayc,dayMask(p));
        vec3 q=p-uStar;c+=uStarCol*uStarI*1.4/(1.+dot(q,q)*.02);
        float a=1.-exp(-k*dt*.22);sc+=ct*a*c;tm+=ct*a*t;tw+=ct*a;ct*=1.-a;
      }
      t+=dt;dt*=1.035;
    }
    if(tw>0.){float ha=1.-exp(-tm/tw*far*1.0);sc=mix(sc,mix(fogCol,fogDay,uDayAll)*(1.-ct),ha);}
  }
  // far haze on solid things
  float fh=sky?0.:1.-exp(-max(0.,tS-30.)*far*(1.+1.5*exp(-max(0.,o.y+d.y*tS-cloudTop)/22.)));
  vec3 hz=mix(fogCol,fogDay,uDayAll);
  acc+=T*(hz*fh*ct);T*=1.-fh;
  acc+=T*sc/max(1.,1.);T*=ct;
  gl_FragColor=vec4(acc,T);
}`
const AO=/* glsl */`varying vec2 vUv;${DEPTH}uniform float uJit;
vec3 pos(vec2 u){float z=texture2D(tDepth,u).r;vec4 v=uIP*vec4(u*2.-1.,z*2.-1.,1.);return v.xyz/v.w;}
void main(){
  float z=texture2D(tDepth,vUv).r;if(z>=.99999){gl_FragColor=vec4(1.);return;}
  vec3 p=pos(vUv);vec2 e=1./uRes;
  vec3 r=pos(vUv+vec2(e.x,0.))-p,l=p-pos(vUv-vec2(e.x,0.)),u=pos(vUv+vec2(0.,e.y))-p,b=p-pos(vUv-vec2(0.,e.y));
  vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(b.z)?u:b));
  float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831,o=0.,R=clamp(.9/-p.z,.004,.14);
  for(int i=0;i<12;i++){float k=(float(i)+.5)/12.;float t=a+float(i)*2.39996;vec2 q=vUv+vec2(cos(t),sin(t)*uRes.x/uRes.y)*R*k;
    vec3 w=pos(q)-p;float d2=dot(w,w);float f=max(0.,1.-d2/1.4);o+=max(0.,dot(w,n)-.012*-p.z*.12-.01)*f*f/(d2+.004)*sqrt(d2+.0001);}
  float ao=clamp(1.-o/12.*2.6,0.,1.);gl_FragColor=vec4(ao,-p.z*.002,0.,1.);
}`
const BLUR=/* glsl */`varying vec2 vUv;uniform sampler2D t;uniform vec2 e;void main(){vec4 c=texture2D(t,vUv);float s=c.r*1.5,w=1.5;for(int i=-3;i<=3;i++){if(i==0)continue;vec4 q=texture2D(t,vUv+e*float(i));float k=exp(-abs(q.g-c.g)*900./(1.+c.g*60.));s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`
const COMB=/* glsl */`varying vec2 vUv;${DEPTH}uniform sampler2D tCol,tAtm,tAO;uniform vec2 eA;uniform float uAO;
void main(){
  vec4 c=texture2D(tCol,vUv);float z=lin(texture2D(tDepth,vUv).r);
  vec4 a=vec4(0);float w=0.;
  for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*eA;float q=lin(texture2D(tDepth,vUv+o).r);float k=(i==4?1.6:1.)*exp(-abs(q-z)/(.4+z*.06))+1e-4;a+=texture2D(tAtm,vUv+o)*k;w+=k;}
  a/=w;float ao=uAO>.5?texture2D(tAO,vUv).r:1.;float l=dot(c.rgb,vec3(.3,.5,.2));ao=mix(ao,1.,smoothstep(.25,2.2,l)*.8);
  gl_FragColor=vec4(min(c.rgb*ao,vec3(60.))*a.a+a.rgb,1.);
}`
const DOWN=/* glsl */`varying vec2 vUv;uniform sampler2D t;uniform vec2 e;uniform float first;
vec3 s(vec2 o){vec3 c=texture2D(t,vUv+o*e).rgb;if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.55,1.6,l)*1.;c/=1.+l*.06;}return c;}
void main(){vec3 c=s(vec2(0.))*.125;c+=(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125;c+=(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)))*.0625;c+=(s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2)))*.03125;gl_FragColor=vec4(max(c,0.),1.);}`
const UP=/* glsl */`varying vec2 vUv;uniform sampler2D t,b;uniform vec2 e;uniform float k;void main(){vec3 c=vec3(0);for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.);float w=(o.x==0.?2.:1.)*(o.y==0.?2.:1.)/16.;c+=texture2D(t,vUv+o*e).rgb*w;}gl_FragColor=vec4(texture2D(b,vUv).rgb+c*k,1.);}`
const DOF=/* glsl */`varying vec2 vUv;${DEPTH}uniform sampler2D t;uniform float uFocus,uAper;float coc(float z){return clamp(abs(1./uFocus-1./z)*uAper,0.,.016);}
void main(){float z=lin(texture2D(tDepth,vUv).r),r=coc(z);vec3 c=texture2D(t,vUv).rgb;float w=1.;float asp=uRes.x/uRes.y;float a0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.28;
for(int i=1;i<40;i++){float k=sqrt(float(i)/40.),a=float(i)*2.39996+a0;vec2 o=vec2(cos(a),sin(a)*asp)*k*.016;float q=lin(texture2D(tDepth,vUv+o).r),R=coc(q);if(q>z)R=min(R,r*1.2);float m=smoothstep(k*.016-.0015,k*.016+.0015,R);vec3 s=texture2D(t,vUv+o).rgb;s=min(s,vec3(14.));c+=s*m;w+=m;}gl_FragColor=vec4(c/w,1.);}`
const FINAL=/* glsl */`varying vec2 vUv;uniform sampler2D t,tB;uniform vec3 lift,gain,fadeCol;uniform vec2 uRes;uniform float expo,sat,vig,bloom,grain,fade,flash,hurt,cold,uTime,fx;
vec3 aces(vec3 x){const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
vec3 get(vec2 u){return texture2D(t,u).rgb;}
void main(){
  vec2 q=vUv-.5;float r2=dot(q,q);vec3 c;
  if(fx>.5){vec2 e=1./uRes;vec3 L=vec3(.3,.59,.11);vec3 m=get(vUv);float a=dot(get(vUv+vec2(-1,-1)*e),L),b=dot(get(vUv+vec2(1,-1)*e),L),d=dot(get(vUv+vec2(-1,1)*e),L),f=dot(get(vUv+vec2(1,1)*e),L),n=dot(m,L);
    a/=1.+a;b/=1.+b;d/=1.+d;f/=1.+f;n/=1.+n;vec2 dir=vec2(-((a+b)-(d+f)),(a+d)-(b+f));float red=max((a+b+d+f)*.03125,.0078);float mn=1./(min(abs(dir.x),abs(dir.y))+red);dir=clamp(dir*mn,-8.,8.)*e;
    vec3 A=.5*(get(vUv+dir*(1./3.-.5))+get(vUv+dir*(2./3.-.5)));vec3 B=A*.5+.25*(get(vUv-dir*.5)+get(vUv+dir*.5));float l=dot(B,L);l/=1.+l;c=(l<min(n,min(min(a,b),min(d,f)))||l>max(n,max(max(a,b),max(d,f))))?A:B;vec3 av=(get(vUv+vec2(1.,0.)*e)+get(vUv-vec2(1.,0.)*e)+get(vUv+vec2(0.,1.)*e)+get(vUv-vec2(0.,1.)*e))*.25;vec3 hi=m-av;c=max(vec3(0.),c+clamp(hi,-.35*c-.02,.35*c+.02)*.55);}
  else c=vec3(get(vUv+q*r2*.006).r,get(vUv).g,get(vUv-q*r2*.006).b);
  vec3 bl=texture2D(tB,vUv).rgb;c+=bl*bloom;
  c*=expo;c=c*gain+lift;
  c=pow(max(c,0.)/.18,vec3(1.14))*.18;float l=dot(c,vec3(.27,.6,.13));c=max(vec3(0),mix(vec3(l),c,sat));
  c=mix(c,vec3(l)*vec3(.62,.82,1.25),cold*.6);
  c*=1.-vig*smoothstep(.08,.62,r2)*1.25;c=mix(c,c*vec3(1.3,.35,.25)+vec3(.05,0,0),hurt*smoothstep(.05,.45,r2));
  c=aces(c*1.35);c=pow(c,vec3(1./2.2));
  c+=flash;c=mix(c,fadeCol,fade);
  c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*grain;
  gl_FragColor=vec4(c,1.);
}`
export const QUALITY={
 low:{scale:.9,max:1024,msaa:0,shadow:1024,taps:4,atm:4,steps:6,csteps:15,ltaps:2,ao:false,grass:.34,lights:2,reflect:.3,tex:512,half:true,far:62,weather:.5},
 medium:{scale:1,max:1280,msaa:0,shadow:1536,taps:4,atm:3,steps:8,csteps:20,ltaps:3,ao:true,grass:.6,lights:4,reflect:.45,tex:1024,half:true,far:85,weather:.8},
 high:{scale:1,max:1920,msaa:4,shadow:3072,taps:10,atm:2,steps:12,csteps:30,ltaps:3,ao:true,grass:.9,lights:7,reflect:.6,tex:1024,half:false,far:140,weather:1},
 ultra:{scale:1.25,max:2560,msaa:4,shadow:4096,taps:14,atm:2,steps:18,csteps:48,ltaps:3,ao:true,grass:1.3,lights:9,reflect:.75,tex:1024,half:false,far:220,weather:1}}
/** A sensible first guess from the graphics chip. Resolution then adapts while you play. */
export function guess(){try{const c=document.createElement('canvas').getContext('webgl2'),e=c.getExtension('WEBGL_debug_renderer_info'),g=(e?c.getParameter(e.UNMASKED_RENDERER_WEBGL):'').toLowerCase();c.getExtension('WEBGL_lose_context')?.loseContext()
 if(/rtx|radeon rx [67-9]|apple m[2-9]|arc\b.*[ab][3-7]\d\d/.test(g))return 'high';if(/gtx|radeon rx|radeon pro|iris|xe graphics|arc|apple m1|radeon\(tm\) (graphics|7|8)|vega/.test(g))return 'medium';return /intel|uhd|hd graphics|mali|adreno|powervr|swiftshader|llvmpipe|basic render/.test(g)?'low':'medium'}catch{return 'medium'}}
export class Gfx{
 constructor(canvas,quality='high'){
  this.r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false,depth:false})
  this.r.outputColorSpace=THREE.LinearSRGBColorSpace;this.r.toneMapping=THREE.NoToneMapping;this.r.autoClear=false;this.r.info.autoReset=false
  this.r.shadowMap.enabled=true;this.r.shadowMap.type=THREE.PCFShadowMap
  this.canvas=canvas;this.dyn=1;this.scene=new THREE.Scene();this.fx=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(55,1,.12,3000)
  U.uNoise.value=noiseTex();this.sky=makeSky();this.scene.add(this.sky)
  this.sun=new THREE.DirectionalLight(0xffffff,1);this.sun.castShadow=true;this.scene.add(this.sun,this.sun.target)
  const s=this.sun.shadow;s.camera.near=1;s.camera.far=190;s.bias=-.0006;s.normalBias=.045;s.radius=2.2
  this.span=38;this.frame=0;this.focus=new THREE.Vector3();this.dof=0;this.focusDist=8
  const D={tDepth:{value:null},uIP:{value:new THREE.Matrix4()},uIV:{value:new THREE.Matrix4()},uCam:{value:new THREE.Vector3()},uRes:{value:new V2()},uNear:{value:.12},uFar:{value:3000},uJit:{value:0}};this.D=D
  this.mAtm=pass(ATMO,{...U,...LOOK,...D,tVol:{value:cloudVol()},tShadow:{value:null},uSM:{value:new THREE.Matrix4()},uSteps:{value:12},uCSteps:{value:30},uMoonDir:SKY.uMoonDir})
  this.aoD={...D,uRes:{value:new V2()}};this.mAO=pass(AO,this.aoD);this.mBlur=pass(BLUR,{t:{value:null},e:{value:new V2()}})
  this.mComb=pass(COMB,{...D,tCol:{value:null},tAtm:{value:null},tAO:{value:null},eA:{value:new V2()},uAO:{value:1}})
  this.mDown=pass(DOWN,{t:{value:null},e:{value:new V2()},first:{value:0}});this.mUp=pass(UP,{t:{value:null},b:{value:null},e:{value:new V2()},k:{value:.9}})
  this.mDof=pass(DOF,{...D,t:{value:null},uFocus:{value:8},uAper:{value:.02}})
  this.mFin=pass(FINAL,{...LOOK,uTime:U.uTime,uRes:D.uRes,t:{value:null},tB:{value:null},fx:{value:0}})
  this.setQuality(quality)
 }
 setQuality(q){this.q=q;this.Q=QUALITY[q];SHADOW.value=this.Q.taps;const lt=this.Q.ltaps;if(this.mAtm.defines?.LT!==lt){this.mAtm.defines={LT:lt};this.mAtm.needsUpdate=true}const s=this.sun.shadow;s.mapSize.set(this.Q.shadow,this.Q.shadow);if(s.map){s.map.dispose();s.map=null}this.mAtm.uniforms.uSteps.value=this.Q.steps;this.mAtm.uniforms.uCSteps.value=this.Q.csteps;this.w=0;this.resize()}
 resize(W=this.canvas.clientWidth||innerWidth,H=this.canvas.clientHeight||innerHeight){
  const Q=this.Q,k=Math.min(Q.scale*Math.min(globalThis.devicePixelRatio||1,1.5),Q.max/Math.max(W,H))*this.dyn,w=Math.max(2,Math.round(W*k)),h=Math.max(2,Math.round(H*k))
  if(w===this.w&&h===this.h)return;this.w=w;this.h=h;this.r.setSize(w,h,false);this.camera.aspect=W/H;this.camera.updateProjectionMatrix()
  for(const t of this.rts||[])t.dispose()
  const mk=(w,h,o={})=>new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:THREE.HalfFloatType,depthBuffer:false,...o})
  const dt=new THREE.DepthTexture(w,h,THREE.UnsignedIntType)
  this.main=mk(w,h,{samples:Q.msaa,depthBuffer:true,depthTexture:dt});this.a=mk(w,h);this.b=mk(w,h)
  this.atm=mk(w/Q.atm,h/Q.atm);this.ao1=mk(w/2,h/2);this.ao2=mk(w/2,h/2)
  this.bl=[];let x=w/2,y=h/2;for(let i=0;i<6&&x>4&&y>4;i++,x/=2,y/=2)this.bl.push([mk(x,y),mk(x,y)])
  this.rts=[this.main,this.a,this.b,this.atm,this.ao1,this.ao2,...this.bl.flat()]
  this.D.uRes.value.set(w,h);this.aoD.uRes.value.set(w/2,h/2)
 }
 blit(m,rt){quad.material=m;this.r.setRenderTarget(rt);this.r.render(scn,cam)}
 placeLight(f){
  const L=U.uLightDir.value,s=this.sun.shadow,c=s.camera,sp=this.span
  // snap to texels so shadows don't crawl
  const right=new THREE.Vector3(0,1,0).cross(L).normalize(),up=L.clone().cross(right),tx=2*sp/this.Q.shadow
  const a=Math.round(f.dot(right)/tx)*tx,b=Math.round(f.dot(up)/tx)*tx,d=f.dot(L);const p=right.multiplyScalar(a).add(up.multiplyScalar(b)).add(L.clone().multiplyScalar(d))
  this.sun.target.position.copy(p);this.sun.position.copy(p).addScaledVector(L,95);if(c.right!==sp){c.left=c.bottom=-sp;c.right=c.top=sp;c.updateProjectionMatrix()}
  this.sun.updateMatrixWorld();this.sun.target.updateMatrixWorld()
 }
 render(before){
  const r=this.r,D=this.D,c=this.camera;r.info.reset();this.frame++;c.updateMatrixWorld();this.placeLight(this.focus)
  D.uIP.value.copy(c.projectionMatrixInverse);D.uIV.value.copy(c.matrixWorld);D.uCam.value.copy(c.position);D.uNear.value=c.near;D.uFar.value=c.far;D.uJit.value=0
  if(before)before(r)
  r.shadowMap.autoUpdate=!this.Q.half||this.frame%2===0||this.cut;this.cut=false
  r.setRenderTarget(this.main);r.clear();r.render(this.scene,c)
  D.tDepth.value=this.main.depthTexture
  const m=this.mAtm.uniforms;if(this.sun.shadow.map){m.tShadow.value=this.sun.shadow.map.texture;m.uSM.value.copy(this.sun.shadow.matrix)}
  this.blit(this.mAtm,this.atm)
  if(this.Q.ao){this.blit(this.mAO,this.ao1);const b=this.mBlur.uniforms;b.t.value=this.ao1.texture;b.e.value.set(1/this.ao1.width,0);this.blit(this.mBlur,this.ao2);b.t.value=this.ao2.texture;b.e.value.set(0,1/this.ao1.height);this.blit(this.mBlur,this.ao1)}
  const k=this.mComb.uniforms;k.tCol.value=this.main.texture;k.tAtm.value=this.atm.texture;k.tAO.value=this.ao1.texture;k.uAO.value=+this.Q.ao;k.eA.value.set(1/this.atm.width,1/this.atm.height);this.blit(this.mComb,this.a)
  r.setRenderTarget(this.a);r.shadowMap.autoUpdate=false;r.render(this.fx,c)
  let cur=this.a;if(this.dof>.01){const d=this.mDof.uniforms;d.t.value=cur.texture;d.uFocus.value=this.focusDist;d.uAper.value=.055*this.dof;this.blit(this.mDof,this.b);cur=this.b}
  let src=cur,n=this.bl.length;const d=this.mDown.uniforms
  for(let i=0;i<n;i++){d.t.value=src.texture;d.e.value.set(1/src.width,1/src.height);d.first.value=+(i===0);this.blit(this.mDown,this.bl[i][0]);src=this.bl[i][0]}
  let up=this.bl[n-1][0];const u=this.mUp.uniforms
  for(let i=n-2;i>=0;i--){u.t.value=up.texture;u.b.value=this.bl[i][0].texture;u.e.value.set(1/up.width,1/up.height);u.k.value=.95;this.blit(this.mUp,this.bl[i][1]);up=this.bl[i][1]}
  const f=this.mFin.uniforms;f.t.value=cur.texture;f.tB.value=up.texture;f.fx.value=+(this.Q.msaa===0);this.blit(this.mFin,null)
 }
 bakeEnv(){}
}
/** Upload the scanned material set as two texture arrays */
export async function loadArrays(gfx,url,onStep=()=>{}){
 const S=gfx.Q.tex,gl=gfx.r.getContext(),n=16,out=[]
 for(const [k,name] of [['c','uTexC'],['n','uTexN']]){
  const t=new THREE.DataArrayTexture(null,S,S,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=false
  const tx=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tx);const L=Math.log2(S)+1;gl.texStorage3D(gl.TEXTURE_2D_ARRAY,L,gl.RGBA8,S,S,n)
  const imgs=await Promise.all([...Array(n)].map(async(_,i)=>{const b=await url(`tex/${k}${String(i).padStart(2,'0')}.webp`);const im=await createImageBitmap(b,{resizeWidth:S,resizeHeight:S,imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});onStep();return im}))
  gfx.r.state.reset();gl.bindTexture(gl.TEXTURE_2D_ARRAY,tx);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)
  imgs.forEach((im,i)=>{gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,S,S,1,gl.RGBA,gl.UNSIGNED_BYTE,im);im.close()})
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.REPEAT)
  const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D_ARRAY,an.TEXTURE_MAX_ANISOTROPY_EXT,4)
  const pr=gfx.r.properties.get(t);pr.__webglTexture=tx;pr.__webglInit=true;pr.__version=t.version;U[name].value=t;gfx.r.state.reset();out.push(t)
 }
 return out
}
