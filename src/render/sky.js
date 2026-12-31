import * as THREE from 'three'
import {U} from './materials.js'
export const SKY={
 uTop:{value:new THREE.Color(.012,.022,.07)},uMid:{value:new THREE.Color(.04,.07,.19)},uHor:{value:new THREE.Color(.16,.2,.38)},
 uAur:{value:new THREE.Color(.05,.5,.4)},uAurAmt:{value:.6},uNeb:{value:new THREE.Color(.32,.16,.5)},uStars:{value:1},
 uDTop:{value:new THREE.Color(.16,.36,.78)},uDHor:{value:new THREE.Color(1.5,1.12,.72)},uMoonDir:{value:new THREE.Vector3(.4,.5,.8).normalize()},uMoonSize:{value:.045},uSunDisc:{value:0},
 uCrownDir:{value:new THREE.Vector3(0,.12,1).normalize()},uCrown:{value:0}
}
const FRAG=/* glsl */`
varying vec3 vD;uniform vec3 uTop,uMid,uHor,uAur,uNeb,uDTop,uDHor,uMoonDir,uLightDir,uSunCol,uCrownDir;uniform float uAurAmt,uStars,uMoonSize,uTime,uDayAll,uSunDisc,uCrown;uniform sampler2D uNoise;
float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
vec2 oct(vec3 d){d/=abs(d.x)+abs(d.y)+abs(d.z);return d.y>=0.?d.xz:(1.-abs(d.zx))*vec2(d.x>=0.?1.:-1.,d.z>=0.?1.:-1.);}
vec3 stars(vec3 d){
  vec3 c=vec3(0);
  for(int l=0;l<3;l++){
    float s=130.+float(l)*110.;vec3 p=d*s,i=floor(p);float r=h(i+float(l)*17.);
    if(r>.972){vec3 o=vec3(h(i+3.1),h(i+7.7),h(i+5.3))-.5;float k=length(fract(p)-.5-o*.55);
      float m=pow((r-.972)/.028,6.);float tw=.7+.3*sin(uTime*(1.+r*3.)+r*900.);
      c+=mix(vec3(1.,.82,.62),vec3(.68,.82,1.),h(i+1.7))*smoothstep(.22,.0,k)*(.10+m*2.6)*tw;}
  }return c;
}
void main(){
  vec3 d=normalize(vD);float y=d.y;
  vec2 q=oct(d);
  vec3 c=mix(uHor,uMid,smoothstep(-.02,.24,y));c=mix(c,uTop,smoothstep(.14,.75,y));
  // milky way
  vec3 gal=normalize(vec3(.55,.42,-.35));float b=dot(d,gal);
  float n=texture2D(uNoise,q*.9).r*.55+texture2D(uNoise,q*2.3+.3).g*.3+texture2D(uNoise,q*5.1).b*.2;
  float band=exp(-b*b*13.);float dust=smoothstep(.38,.72,texture2D(uNoise,q*1.6+.13).b+.25*texture2D(uNoise,q*6.).r-.1);
  c+=band*(uNeb*.20+vec3(.09,.10,.16))*pow(n+.18,2.6)*2.4*(1.-dust*.75*exp(-b*b*50.));
  float vis=smoothstep(-.02,.25,y)*uStars;
  c+=stars(d)*vis*(1.+band*1.4);
  // aurora: curtains sampled up the view ray
  if(uAurAmt>.01&&y>.02){
    vec3 a=vec3(0);
    for(int i=0;i<14;i++){
      float f=(float(i)+fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583)))))/14.;float hgt=.75+f*.75;vec2 u=d.xz/(y+.18)*hgt*.16+vec2(uTime*.0016,.2);
      float w=texture2D(uNoise,u+vec2(0,uTime*.0011)).r;float w2=texture2D(uNoise,u*2.7+vec2(uTime*.004,0)).g;
      float r=exp(-pow((w-.5+.10*(w2-.5))*26.,2.));
      a+=r*mix(uAur,uAur.gbr*vec3(.7,.35,1.1),f)*exp(-f*2.6)*(.6+.8*w2);
    }
    c+=a*uAurAmt*.13*smoothstep(.03,.25,y)*smoothstep(1.,.45,y);
  }
  // moon
  float md=dot(d,uMoonDir),ma=acos(clamp(md,-1.,1.));
  if(ma<uMoonSize*1.02){vec3 rt=normalize(cross(vec3(0,1,0),uMoonDir)),up=cross(uMoonDir,rt);vec2 m=vec2(dot(d,rt),dot(d,up))/uMoonSize;
    float z=sqrt(max(0.,1.-dot(m,m)));float cr=texture2D(uNoise,m*.21+.4).r*.7+texture2D(uNoise,m*.6).g*.4;
    float edge=smoothstep(1.02,.97,ma/uMoonSize);c=mix(c,vec3(2.3,2.35,2.5)*(.35+.85*smoothstep(.3,.75,cr))*(.55+.45*z),edge);}
  c+=vec3(.42,.52,.85)*(.20*exp(-ma*9.)+.05*exp(-ma*2.6));
  // the crown's pale light, far off
  float cd=acos(clamp(dot(d,uCrownDir),-1.,1.));c+=vec3(1.,.72,.40)*uCrown*(.6*exp(-cd*16.)+.16*exp(-cd*4.));
  // high cloud
  if(y>0.){vec2 u=d.xz/(y+.12)*.055+uTime*.0004;float k=texture2D(uNoise,u).r*.6+texture2D(uNoise,u*3.1).g*.28+texture2D(uNoise,u*8.).b*.14;
    float cv=smoothstep(.54,.82,k)*smoothstep(.0,.22,y)*.55;c=mix(c,uHor*1.1+vec3(.42,.52,.85)*.25*exp(-ma*3.),cv);}
  // day
  if(uDayAll>.001){
    vec3 s=mix(uDHor,uDTop,smoothstep(-.05,.5,y));float sd=max(0.,dot(d,uLightDir));
    s+=vec3(1.,.55,.22)*(pow(sd,6.)*.7+pow(sd,60.)*1.5);s+=uSunDisc*vec3(60.,38.,18.)*smoothstep(.9990,.9996,sd);
    vec2 u=d.xz/(max(y,0.)+.14)*.06+uTime*.0008;float k=texture2D(uNoise,u).r*.6+texture2D(uNoise,u*3.1).g*.28+texture2D(uNoise,u*8.).b*.14;
    s=mix(s,vec3(1.7,1.35,1.05)*(1.+pow(sd,5.)),smoothstep(.52,.85,k)*smoothstep(0.,.25,y)*.75);
    c=mix(c,s,uDayAll);
  }
  gl_FragColor=vec4(c,1.);
}`
export function makeSky(){
 const m=new THREE.ShaderMaterial({uniforms:{...U,...SKY},vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;}',fragmentShader:FRAG,side:THREE.BackSide,depthWrite:false,depthTest:true})
 const s=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),m);s.frustumCulled=false;s.renderOrder=1000;return s
}
export function noiseTex(){
 const N=256,d=new Uint8Array(N*N*4),r=[];let s=99;const R=()=>(s=(s*16807)%2147483647)/2147483647
 for(let k=0;k<4;k++){const a=[];for(let o=0;o<6;o++){const f=4<<o,g=new Float32Array(f*f);for(let i=0;i<g.length;i++)g[i]=R();a.push([f,g])}r.push(a)}
 const sm=t=>t*t*(3-2*t)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)for(let k=0;k<4;k++){let v=0,w=0
  r[k].forEach(([f,g],o)=>{const u=x/N*f,t=y/N*f,i=Math.floor(u),j=Math.floor(t),a=sm(u-i),b=sm(t-j),G=(p,q)=>g[(q%f)*f+p%f],am=k===3&&o<3?0:.5**o*(k===2?.8**-o:1);v+=am*((G(i,j)*(1-a)+G(i+1,j)*a)*(1-b)+(G(i,j+1)*(1-a)+G(i+1,j+1)*a)*b);w+=am})
  d[(y*N+x)*4+k]=Math.min(255,Math.max(0,((v/w-.5)*1.55+.5)*255))}
 const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t
}
/** Tileable Perlin/Worley volume for the cloud sea */
export function cloudVol(){
 const N=48,d=new Uint8Array(N*N*N*2);let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647
 const wor=f=>{const P=new Float32Array(f*f*f*3);for(let i=0;i<P.length;i++)P[i]=R();return (x,y,z)=>{const u=x*f,v=y*f,w=z*f,i=Math.floor(u),j=Math.floor(v),k=Math.floor(w);let m=9;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++){const q=((((k+c+f)%f)*f+(j+b+f)%f)*f+(i+a+f)%f)*3,dx=i+a+P[q]-u,dy=j+b+P[q+1]-v,dz=k+c+P[q+2]-w;m=Math.min(m,dx*dx+dy*dy+dz*dz)}return 1-Math.sqrt(m)}}
 const val=f=>{const g=new Float32Array(f*f*f);for(let i=0;i<g.length;i++)g[i]=R();const sm=t=>t*t*(3-2*t),G=(i,j,k)=>g[((k%f)*f+j%f)*f+i%f];return (x,y,z)=>{const u=x*f,v=y*f,w=z*f,i=Math.floor(u),j=Math.floor(v),k=Math.floor(w),a=sm(u-i),b=sm(v-j),c=sm(w-k),L=(p,q,t)=>p+(q-p)*t;return L(L(L(G(i,j,k),G(i+1,j,k),a),L(G(i,j+1,k),G(i+1,j+1,k),a),b),L(L(G(i,j,k+1),G(i+1,j,k+1),a),L(G(i,j+1,k+1),G(i+1,j+1,k+1),a),b),c)}}
 const w1=wor(4),w2=wor(8),w3=wor(14),v1=val(4),v2=val(8),v3=val(16)
 for(let k=0;k<N;k++)for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i/N,y=j/N,z=k/N,o=((k*N+j)*N+i)*2
  const W=w1(x,y,z)*.62+w2(x,y,z)*.28+w3(x,y,z)*.1,V=v1(x,y,z)*.55+v2(x,y,z)*.3+v3(x,y,z)*.15
  d[o]=255*Math.min(1,Math.max(0,(W*.72+V*.45-.22)*1.25));d[o+1]=255*Math.min(1,Math.max(0,w2(x,y,z)*.6+w3(x,y,z)*.4))}
 const t=new THREE.Data3DTexture(d,N,N,N);t.format=THREE.RGFormat;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t
}
