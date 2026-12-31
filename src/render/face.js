// Faces are drawn in the shader, in centimetres on the front of the head, so they can blink, look, frown and talk.
import * as THREE from 'three'
const {sin,cos,PI,abs,min,max,exp,atan2,hypot,random}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v))
export const faceU=()=>({uEye:{value:new THREE.Vector4(0,0,1,0)},uBrow:{value:new THREE.Vector3()},uMouth:{value:new THREE.Vector4()},uTear:{value:0},uIris:{value:new THREE.Color(.13,.045,.012)},uHair:{value:new THREE.Color(.022,.011,.008)},uFreck:{value:0}})
/** eye: look x, look y, lids open, squint. brow: raise, inner ends up, knit. mouth: open, wide, smile, teeth */
export const FACE=/* glsl */`
uniform vec4 uEye,uMouth;uniform vec3 uBrow,uIris,uHair;uniform float uTear,uFreck;
float fh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
void drawFace(vec2 uv,inout vec3 c,inout float ro,inout float wet){
 vec2 p=(uv-.5)*vec2(24.,28.),fw=fwidth(p);float w=clamp(max(fw.x,fw.y)*.8,.03,.6);vec3 skin=c;float sx=p.x<0.?-1.:1.;vec2 q=vec2(p.x*sx,p.y);
 // blood under the skin, freckles
 float bl=exp(-dot((q-vec2(5.4,-2.9))/vec2(2.7,2.1),(q-vec2(5.4,-2.9))/vec2(2.7,2.1)));c=mix(c,c*vec3(1.22,.66,.55),bl*(.55+.35*max(0.,uMouth.z)+.25*uTear));
 c=mix(c,c*vec3(1.12,.74,.64),exp(-dot((p-vec2(0.,-2.2))/vec2(1.3,1.),(p-vec2(0.,-2.2))/vec2(1.3,1.)))*.45);
 if(uFreck>0.){vec2 g=p*1.55,ig=floor(g);float h=fh(ig);vec2 o=vec2(fh(ig+3.1),fh(ig+7.7))*.6+.2;float d=length(fract(g)-o)-.10-.09*h;float z=smoothstep(5.2,2.6,length((q-vec2(3.2,-2.5))*vec2(.8,1.5)));c=mix(c,c*vec3(.62,.44,.36),smoothstep(w,-w,d)*step(.50,h)*z*uFreck*.62);}
 // eyes
 vec2 e=vec2(q.x-4.37,p.y-.5);float open=uEye.z,k=clamp(1.-pow(abs(e.x)/2.1,2.),0.,1.);
 float lo=-.86*pow(k,.8)+uEye.w*.42*k,up=mix(lo+.02,1.13*pow(k,.62)-uEye.w*.22*k,open)+.09*e.x;lo+=.06*e.x;
 float in_=smoothstep(-w,w,up-e.y)*smoothstep(-w,w,e.y-lo)*step(abs(e.x),2.1);
 // the hollow the eye sits in
 c*=1.-.20*exp(-dot(e/vec2(2.7,1.7),e/vec2(2.7,1.7)));
 if(in_>0.){vec2 g=vec2(uEye.x*.72*sx,uEye.y*.52-.02);float r=length((e-g)*vec2(1.,.95));vec3 ew=vec3(.80,.74,.67)*mix(.42,1.,smoothstep(0.,.85,up-e.y))*(1.-.22*smoothstep(1.2,2.1,abs(e.x)));ew=mix(ew,vec3(.62,.23,.17),smoothstep(-1.45,-2.0,e.x)*.7+uTear*.16);
  float a=atan(e.y-g.y,e.x-g.x);vec3 ir=uIris*(.55+1.9*smoothstep(1.05,.30,r)*(.72+.28*sin(a*23.+sin(a*7.)*2.))*(1.15-.5*smoothstep(-.6,.9,e.y-g.y)));ir=mix(ir,uIris*.10,smoothstep(.80,1.06,r));ir=mix(vec3(.004,.002,.002),ir,smoothstep(.44-w*.5,.44+w*.5,r));
  ew=mix(ew,ir,smoothstep(1.10+w*.6,1.10-w*.6,r));vec2 hl=vec2(e.x*sx,e.y)-vec2(g.x*sx,g.y)*.55;float s=smoothstep(.27+w*.4,.27-w*.4,length(hl-vec2(.40,.46)))+.55*smoothstep(.13+w*.4,.13-w*.4,length(hl-vec2(-.42,-.40)));ew+=s*vec3(1.,.95,.86)*open;
  ew=mix(ew,vec3(.9,.86,.8),uTear*smoothstep(.34,.05,abs(e.y-lo-.10))*.75);c=mix(c,ew,in_);ro=mix(ro,.12,in_);wet=max(wet,in_);}
 {float d=abs(e.y-up)-.13*pow(k,.35)-.05*smoothstep(0.,2.,e.x),m=smoothstep(w,-w,d)*step(abs(e.x),2.1);c=mix(c,vec3(.012,.006,.005),m*.96); // lashes
  float wing=length(max(abs(vec2(e.x-2.2,e.y-.30-(e.x-2.2)*.5*(open-.35)))-vec2(.34,.0),0.))-.07;c=mix(c,vec3(.012,.006,.005),smoothstep(w,-w,wing)*.85);
  c=mix(c,skin*.42,smoothstep(w+.05,-w,abs(e.y-lo)-.035)*step(abs(e.x),1.9)*.6*k);
  float cr=abs(e.y-(mix(.45,1.13*pow(k,.62),open)+.42+.09*e.x))-.05;c=mix(c,skin*.55,smoothstep(w+.12,-w,cr)*k*.55);
  c=mix(c,skin*.62,smoothstep(.5,0.,abs(e.y-(-1.35+.10*e.x)))*k*(.12+.35*uEye.w+.2*uTear));}
 // brows
 {float t=clamp((q.x-2.35)/4.7,0.,1.),y=3.02+uBrow.x*.85+uBrow.y*1.05*(1.-t)*(1.-t)-uBrow.z*.95*(1.-t)+.78*sin(t*2.7)-.55*t*t,x=q.x+uBrow.z*.35;float th=mix(.50,.15,t*t)*smoothstep(2.15,2.6,x)*smoothstep(7.35,6.4,x),d=abs(p.y-y)-th;float hr=.96;c=mix(c,uHair,smoothstep(w+.09,-w-.02,d)*hr*step(2.1,x)*step(x,7.4)*.93);
  c=mix(c,skin*.6,uBrow.z*.5*smoothstep(.16,0.,abs(abs(p.x)-.62-.05*p.y))*smoothstep(1.6,.4,abs(p.y-3.4)));}
 // nose
 {vec2 n=(q-vec2(.86,-2.82))/vec2(.34,.22);c=mix(c,skin*.20,smoothstep(1.15,.6,length(n))*.75);}
 // mouth
 {float O=uMouth.x,W=2.35*(1.+.24*uMouth.y+.10*max(0.,uMouth.z)-.20*O*(1.-uMouth.y)),u=p.x/W,m=clamp(1.-u*u,0.,1.),y0=-6.15+uMouth.z*.62*(u*u-.35)-.12*cos(u*6.)*m;
  float a=y0+O*.42*pow(m,.6),b=y0-O*1.15*pow(m,.55),lipU=a+(.44+.10*cos(p.x*2.6))*pow(m,.55),lipL=b-.60*pow(m,.6);vec3 lip=skin*vec3(.90,.42,.38);
  float l=smoothstep(-w,w,lipU-p.y)*smoothstep(-w,w,p.y-lipL)*step(abs(u),1.);c=mix(c,lip*(1.+.18*smoothstep(.25,0.,abs(p.y-b+.28))),l*.82);ro=mix(ro,.38,l);
  if(O>.02){float i=smoothstep(-w,w,a-p.y)*smoothstep(-w,w,p.y-b)*step(abs(u),1.);vec3 v=vec3(.035,.006,.006);v=mix(v,vec3(.34,.07,.06),smoothstep(.55,.05,length((p-vec2(0.,b-.05))/vec2(W*.75,O*1.0+.01))));v=mix(v,vec3(.56,.51,.44)*(1.-.6*abs(u)),smoothstep(w,-w,p.y*-1.+a-.12-.30*min(1.,O*1.6))*smoothstep(.96,.80,abs(u))*uMouth.w*smoothstep(.40,.80,O)*.8);c=mix(c,v,i);}
  c=mix(c,vec3(.05,.012,.010),smoothstep(w+.03,-w,abs(p.y-a)-.05)*step(abs(u),1.)*.85);
  vec2 cn=vec2(q.x-W*1.02,p.y-(y0+uMouth.z*.1));c=mix(c,skin*.40,smoothstep(.42,0.,length(cn))*(.35+.4*max(0.,uMouth.z)));
  c=mix(c,skin*.68,smoothstep(.30,0.,abs(q.x-3.05-.55*cos((p.y+4.6)*.6)-.2*uMouth.z))*smoothstep(1.9,.4,abs(p.y+4.7))*max(0.,uMouth.z)*.55);
  c=mix(c,skin*.72,smoothstep(.55,0.,abs(p.y-(lipL-.35)))*smoothstep(1.5,.2,abs(p.x))*.35);}
 if(uTear>.3){float t=(uTear-.3)/.7,x=q.x-3.75-.35*sin(p.y*.8+sx),d=abs(x)-.11,g=smoothstep(w+.03,-w,d)*smoothstep(-.4,-.8,p.y)*smoothstep(-.8-6.2*t,-.2-6.2*t,p.y);c=mix(c,skin*1.25+.05,g*.6);ro=mix(ro,.08,g);wet=max(wet,g*.6);}
}`
/** the jaw drops with the mouth: skin and beard, never the collar */
export const JAW=/* glsl */`{vec3 h=position-vec3(0.,1.43,0.);float id=floor(ext.x*255.+.5);bool sk=id<.5,hr=abs(id-4.)<.5;if((sk||hr)&&h.y>-.32){
 float j=smoothstep(-.056,-.080,h.y)*smoothstep(.020,.075,h.z);if(sk)j*=smoothstep(-.152,-.125,h.y);transformed.y-=uMouth.x*.0135*j;transformed.z-=uMouth.x*.004*j;
 vec2 g=(vec2(abs(h.x),h.y)-vec2(.052,-.030))/vec2(.026,.024);transformed+=normal*exp(-dot(g,g))*smoothstep(.04,.08,h.z)*max(0.,uMouth.z)*.0045;}}`
//        brow: raise inner knit | lids squint | smile wide | tear | pitch of the head
export const MOODS={calm:[0,0,0,1,0,.10,0,0,0],soft:[.1,.25,0,.92,.1,.35,.1,0,.03],warm:[.25,.15,0,.96,.35,.8,.3,0,0],glad:[.55,.1,0,1,.45,1.1,.6,0,-.04],sad:[-.05,1,.1,.80,0,-.55,-.2,.25,.10],grief:[0,1.15,.35,.62,.35,-.9,.1,1,.16],hurt:[.1,.9,.45,.86,.25,-.65,.1,.55,.04],angry:[-.45,-.2,1,.92,.45,-.5,.2,0,.05],stern:[-.3,-.1,.6,.90,.25,-.25,0,0,.02],fear:[1,.9,.2,1.18,0,-.35,.1,.1,-.02],awe:[1,.45,0,1.16,0,.15,-.1,.15,-.10],wry:[.35,-.1,.1,.86,.3,.55,.2,0,.02],tired:[-.1,.45,0,.62,.1,-.15,0,0,.09],asleep:[0,.1,0,0,0,.1,0,0,.1],child:[.45,.2,0,1.08,.05,.6,.15,0,-.03],plead:[.45,1.05,.15,1.05,.1,-.35,.1,.45,-.03],proud:[.3,0,0,.92,.2,.55,.1,0,-.06]}
/** what a face is doing, eased toward what it means to do */
export class Face{
 constructor(P){this.P=P;this.u=P.u;this.m=MOODS.calm.slice();this.to=MOODS.calm;this.t=0;this.seed=random()*99;this.next=1+random()*3;this.bl=0;this.sx=0;this.sy=0;this.jx=0;this.jy=0;this.nj=.5;this.gx=0;this.gy=0;this.hy=0;this.hp=0;this.open=0;this.wide=0;this.o=0;this.w=0;this.at=null;this.amt=1;this.nod=0;this.hd=new THREE.Vector3();this.yw=0;this.hs=0}
 /** where a camera should think the head is: steady, without every nod */
 place(dt){const P=this.P,c=P.B.head;c.updateWorldMatrix(true,false);X.set(0,.15,.02).applyMatrix4(c.matrixWorld);const ry=P.root.rotation.y,tn=abs(atan2(sin(ry-(this.ry??ry)),cos(ry-(this.ry??ry))))>.8;this.ry=ry;const q=this.hs&&!tn&&this.hd.distanceTo(X)<.8?1-exp(-dt*7):1;this.hs=1;this.hd.lerp(X,q);const b=P.root.rotation.y+this.hy*.92,z=atan2(sin(b-this.yw),cos(b-this.yw));this.yw+=z*(q===1?1:1-exp(-dt*3))}
 mood(n){this.to=MOODS[n]||MOODS.calm}
 step(dt){
  const P=this.P,u=this.u,k=1-exp(-dt*5.5);this.t+=dt;for(let i=0;i<9;i++)this.m[i]+=(this.to[i]-this.m[i])*k;const m=this.m
  if((this.next-=dt)<0){this.bl=1;this.next=(random()<.16?.22:1.8+random()*3.6)*(m[3]<.75?.7:1)}
  let lid=m[3];if(this.bl>0){this.bl=max(0,this.bl-dt/.17);const q=1-this.bl;lid*=1-sin(PI*min(1,q*1.0))**.7}
  if((this.nj-=dt)<0){this.nj=.35+random()*1.7;this.jx=(random()-.5)*.24;this.jy=(random()-.5)*.14}
  // look at something: the eyes go first, the head follows
  let ty=0,tp=0;if(this.at){const c=P.B.chest;c.updateWorldMatrix(true,false);V.copy(typeof this.at==='function'?this.at():this.at);P.B.head.getWorldPosition(H);H.y+=.17*P.root.scale.x;V.sub(H);c.matrixWorld.decompose(X,Q,Y);Q.invert();V.applyQuaternion(Q);ty=clamp(atan2(V.x,V.z),-1.25,1.25);if(abs(atan2(V.x,V.z))>2.3)ty=0;tp=clamp(-atan2(V.y,hypot(V.x,V.z)),-.7,.6)}
  if(!P.late)this.place(dt)
  const hk=1-exp(-dt*3.6),ek=1-exp(-dt*17);this.hy+=(ty*.74*this.amt-this.hy)*hk;this.hp+=(tp*.6*this.amt-this.hp)*hk;this.gx+=(clamp((ty-this.hy)*1.9,-1,1)+this.jx-this.gx)*ek;this.gy+=(clamp(-(tp-this.hp)*1.9,-1,.9)+this.jy-this.gy)*ek
  const ok=1-exp(-dt*(this.open>this.o?34:22));this.o+=(this.open-this.o)*ok;this.w+=(this.wide-this.w)*(1-exp(-dt*18));this.nod+=(this.o-this.nod)*(1-exp(-dt*5))
  const r=P.B.head.rotation;r.y+=this.hy;r.x+=this.hp+m[8]+this.nod*.055*sin(this.t*2.3+this.seed);r.z+=.03*sin(this.t*.8+this.seed)
  u.uEye.value.set(this.gx,this.gy,max(0,lid+this.gy*.10),m[4]);u.uBrow.value.set(m[0]+this.nod*.35*sin(this.t*1.7+this.seed),m[1],m[2]);u.uMouth.value.set(this.o,m[6]*(1-this.o*.5)+this.w,m[5]*(1-this.o*.35),.35+.65*clamp(.6+this.w));u.uTear.value=m[7]
 }
}
const V=new THREE.Vector3(),H=new THREE.Vector3(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Q=new THREE.Quaternion()
