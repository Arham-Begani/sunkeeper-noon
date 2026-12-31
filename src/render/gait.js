// Walking on real ground. Feet are planted in the world and stay there, the pelvis rides over them,
// and each leg is solved to reach its foot, so stairs, slopes and stopping all look like weight on the floor.
import * as THREE from 'three'
const {sin,cos,PI,abs,min,max,hypot,exp,atan2,acos,sqrt}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t);return t*t*(3-2*t)},wrap=a=>atan2(sin(a),cos(a))
const V=()=>new THREE.Vector3(),M0=new THREE.Matrix4(),M1=new THREE.Matrix4(),Q0=new THREE.Quaternion(),Q1=new THREE.Quaternion(),Q2=new THREE.Quaternion()
const a0=V(),n0=V(),b0=V(),a1=V(),n1=V(),b1=V(),d=V(),F=V(),f1=V(),T=V(),S1=V(),hj=V(),kn=V(),E=new THREE.Euler()
/** rotation that takes rest direction v0 (with side axis x) to dir (with side axis n) */
function aim(out,v0,dir,n){a0.copy(v0).normalize();n0.set(1,0,0).addScaledVector(a0,-a0.x).normalize();b0.crossVectors(a0,n0);a1.copy(dir).normalize();n1.copy(n).addScaledVector(a1,-n.dot(a1)).normalize();b1.crossVectors(a1,n1);M0.makeBasis(a0,n0,b0);M1.makeBasis(a1,n1,b1);M1.multiply(M0.transpose());return out.setFromRotationMatrix(M1)}
export const ANKLE=.098
export class Gait{
 constructor(P){
  this.P=P;const J=P.J;this.feet=['L','R'].map((k,i)=>({k,s:i?-1:1,off:i?.5:0,x:0,y:0,z:0,yaw:0,pitch:0,up:0,t:1,mode:0,thigh:new THREE.Vector3(J['foot'+k][0]-J['leg'+k][0],J['foot'+k][1]-J['leg'+k][1],J['foot'+k][2]-J['leg'+k][2]),shin:new THREE.Vector3(J['ank'+k][0]-J['foot'+k][0],J['ank'+k][1]-J['foot'+k][1],J['ank'+k][2]-J['foot'+k][2])}))
  this.phase=0;this.w=0;this.n=0;this.hipOff=0;this.sq=0;this.sv=0;this.v=0;this.vx=0;this.vz=0;this.air=0;this.at=null;this.run=0
 }
 get ph(){return (2*PI*this.phase+PI/2)/2.15} // drives the arms in time with the legs
 home(f,o,S,z=0){const c=cos(o.face),s=sin(o.face),w=.098*S*f.s,q=z+f.s*(.025+.21*(o.kneel||0))*S;return [o.x+c*w+s*q,o.z-s*w+c*q]}
 /** o: x,y,z,face of the body, ground(x,z,y)->{h,snap}|null, on: standing on something, carry: how far the floor itself moved */
 track(dt,o){
  const S=this.P.root.scale.x,G=(x,z,y=o.y)=>o.ground(x,z,y)||{h:o.y};dt=max(dt,1e-4)
  if(!this.at||hypot(o.x-this.at[0],o.y-this.at[1],o.z-this.at[2])>1.6){this.at=[o.x,o.y,o.z];this.vx=this.vz=0;for(const f of this.feet){const [x,z]=this.home(f,o,S);Object.assign(f,{x,z,y:G(x,z).h,yaw:o.face,pitch:0,up:0,t:1,mode:0})}}
  const c=o.carry||[0,0,0];if(o.carry)for(const f of this.feet){f.x+=c[0];f.y+=c[1];f.z+=c[2];if(f.p0){f.p0[0]+=c[0];f.p0[1]+=c[1];f.p0[2]+=c[2]}}
  const k=1-exp(-dt*16),vx=(o.x-this.at[0]-c[0])/dt,vz=(o.z-this.at[2]-c[2])/dt;this.vx+=(vx-this.vx)*k;this.vz+=(vz-this.vz)*k;this.at=[o.x,o.y,o.z];const v=this.v=hypot(this.vx,this.vz)
  const was=this.air;this.air=o.on?0:1;if(was&&o.on){this.sv-=min(3.2,(o.fall||4)*.34);for(const f of this.feet){const [x,z]=this.home(f,o,S,v*.05);Object.assign(f,{x,z,y:G(x,z).h,yaw:o.face,pitch:0,up:0,t:1,mode:0})}this.n++}
  this.w+=((o.on?1:0)-this.w)*(1-exp(-dt*(o.on?22:16)))
  // a soft spring in the hips takes landings and sudden stops
  this.sv+=(-this.sq*210-this.sv*19)*dt;this.sq=clamp(this.sq+this.sv*dt,-.20,.05)
  if(!o.on)return
  const u=v/S,run=this.run=clamp((u-1.3)/4.2),here=G(o.x,o.z);let C=S*mix(.90,2.66,clamp((u-.8)/6.1));if(here.D){const q=2*here.D*abs(cos(o.face-here.dir))+1e-3;if(q>.3)C=q*max(1,Math.round(C/q))}
  const duty=mix(.62,.285,run),moving=v>.16,dx=v>1e-3?this.vx/v:0,dz=v>1e-3?this.vz/v:0;if(moving)this.phase=(this.phase+v*dt/C)%1
  for(const f of this.feet){
   if(moving){
    const p=(this.phase+f.off)%1
    if(p<duty){if(f.mode===1){f.mode=0;f.y=f.to[1];f.x=f.to[0];f.z=f.to[2];f.up=0;this.n++;this.last=f}
     const q=p/duty;f.pitch=q<.14?-.24*(1-run)*(1-q/.14):q>.5?((q-.5)/.5)**1.6*mix(.85,.98,run):0
     // a planted foot that is left behind (turning on the spot, being shoved) lets go early
     const [hx,hz]=this.home(f,o,S);if(hypot(f.x-hx,f.z-hz)>max(.62*S,C*duty*.72)){f.x=hx;f.z=hz;f.y=G(hx,hz).h}}
    else{const t=(p-duty)/(1-duty);if(f.mode!==1){f.mode=1;f.p0=[f.x,f.y,f.z];f.y0=f.yaw;f.pp=f.pitch;f.to=null}
     if(!f.to||t<.62){const [hx,hz]=this.home(f,o,S),a=(1-t)*(1-duty)*C+C*duty*.5;let x=hx+dx*a,z=hz+dz*a;const g=G(x,z,o.y+(here.D?(a*.42):0));if(g.snap)[x,z]=g.snap;f.to=[x,g.h,z]}
     const e=t<.5?ease(t*1.05):mix(ease(t),t,.35),up=f.to[1]-f.p0[1];f.x=mix(f.p0[0],f.to[0],e);f.z=mix(f.p0[2],f.to[2],e);f.y=mix(f.p0[1],f.to[1],up>0?ease(t*1.7):ease((t-.25)/.75))
     f.up=S*((.05+.10*run)*sin(PI*t)+run*(here.D?.07:.30)*sin(PI*clamp(t*1.35))**1.3)+max(0,up)*.24*sin(PI*clamp(t*1.25))+(up<0?.05*sin(PI*t):0);f.up=min(f.up,max(0,o.y+.44*S-f.y));f.pitch=t<.45?mix(f.pp,mix(.12,.55,run),ease(t/.45)):mix(mix(.12,.55,run),-.24*(1-run*.6),ease((t-.45)/.5));f.yaw=f.y0+wrap(o.face-f.y0)*ease(t)}
   }else{ // standing: shuffle a foot back under the body only when it has to
    const [hx,hz]=this.home(f,o,S);if(f.mode===1&&f.to&&f.k2===undefined){f.p0=[f.x,f.y+f.up,f.z];f.y0=f.yaw;f.pp=f.pitch;f.k2=0;f.mode=2}
    const O=this.feet[f.s>0?1:0];if(f.mode!==2&&O.mode!==2&&(hypot(f.x-hx,f.z-hz)>.13*S||abs(wrap(f.yaw-o.face))>.5||f.pitch>.05&&!o.kneel)){f.mode=2;f.k2=0;f.p0=[f.x,f.y,f.z];f.y0=f.yaw;f.pp=f.pitch}
    if(f.mode===2){f.k2=min(1,f.k2+dt/.30);const t=f.k2,e=ease(t),g=G(hx,hz);f.x=mix(f.p0[0],hx,e);f.z=mix(f.p0[2],hz,e);f.y=mix(f.p0[1],g.h,e);f.up=.07*S*sin(PI*t);f.yaw=f.y0+wrap(o.face-f.y0)*e;f.pitch=f.pp*(1-e);if(t>=1){f.mode=0;f.k2=undefined;f.up=0;f.yaw=o.face;this.n++}}else{const kp=(o.kneel||0)*(f.s<0?1.05:0);f.pitch+=(kp-f.pitch)*(1-exp(-dt*12));f.up=0}
   }
   if(moving&&f.mode===2){f.mode=0;f.k2=undefined}
  }
 }
 /** after the body has been posed, put the pelvis over the feet and solve the legs */
 solve(dt,o){
  const P=this.P,B=P.B,S=P.root.scale.x,w=this.w;if(w<.01){for(const f of this.feet)B['ank'+f.k].rotation.set(.45*(1-w),0,0);return}
  P.root.updateWorldMatrix(true,false);const hips=B.hips,rest=P.hipY,reach=(this.feet[0].thigh.length()+this.feet[0].shin.length())*S*.997
  const an=f=>{const h=ANKLE*S,l=.115*S,p=f.pitch,y=f.y+f.up+h*cos(p)+(p>0?l*sin(p):0),b=p>0?l*(1-cos(p))+h*sin(p):h*sin(p)*.6;return T.set(f.x+sin(f.yaw)*b*.9,y,f.z+cos(f.yaw)*b*.9)}
  // pelvis: as high as the planted legs allow, a little lower at a run, with the landing spring on top
  let top=o.y+rest*S-S*(.012+.040*this.run)+this.sq*S-S*.022*(1-this.run)*clamp(this.v)*abs(cos(2*PI*this.phase*1))+S*.03*this.run*sin(4*PI*this.phase-.6)-S*.40*(o.kneel||0);const drop=rest-P.J.legL[1]
  hips.position.y=(top-o.y)/S;hips.updateWorldMatrix(false,false)
  for(const f of this.feet){if(f.mode===1&&this.run>.2)continue;const A=an(f);hj.set(P.J['leg'+f.k][0]-P.J.hips[0],-drop,0).applyMatrix4(hips.matrixWorld);const h=hypot(A.x-hj.x,A.z-hj.z),m=A.y+sqrt(max(.02,reach*reach-h*h))+drop*S;top=min(top,m)}
  const want=(top-o.y)/S-(rest),k=1-exp(-dt*(want<this.hipOff?26:11));this.hipOff=clamp(this.hipOff+(want-this.hipOff)*k,-.52,.12);hips.position.y=rest+mix(o.fk??0,this.hipOff,w);hips.updateWorldMatrix(false,false)
  hips.getWorldQuaternion(Q0);const L1=this.feet[0].thigh.length()*S,L2=this.feet[0].shin.length()*S
  for(const f of this.feet){
   const leg=B['leg'+f.k],foot=B['foot'+f.k],ank=B['ank'+f.k],A=an(f);leg.getWorldPosition(hj);d.copy(A).sub(hj);const c=clamp(d.length(),abs(L1-L2)+.02,L1+L2-.003*S);d.normalize()
   const y=o.face+wrap(f.yaw-o.face)*.5+f.s*.07;F.set(sin(y),0,cos(y));n1.crossVectors(F,d).normalize();const N=S1.copy(n1);f1.copy(F).addScaledVector(d,-F.dot(d)).normalize();const ca=clamp((L1*L1+c*c-L2*L2)/(2*L1*c),-1,1),sa=sqrt(1-ca*ca)
   T.copy(d).multiplyScalar(ca).addScaledVector(f1,sa);kn.copy(hj).addScaledVector(T,L1);const nn=[N.x,N.y,N.z]
   aim(Q1,f.thigh,T,N);Q2.copy(Q0).invert().multiply(Q1);leg.quaternion.slerp(Q2,w) // thigh, in the hips' frame
   T.copy(hj).addScaledVector(d,c).sub(kn);N.set(...nn);aim(Q2,f.shin,T,N);const qs=Q2.clone();const q=Q1.clone().invert().multiply(Q2);foot.quaternion.slerp(q,w)
   E.set(f.pitch,f.yaw+f.s*.10,0,'YXZ');Q2.setFromEuler(E);q.copy(qs).invert().multiply(Q2);ank.quaternion.identity().slerp(q,w)
  }
 }
}
