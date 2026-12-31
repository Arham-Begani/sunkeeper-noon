// Loose things. Rigid bodies on the real ground: they tumble, roll, stack, fall through a bridge that goes out,
// break, and go back to where they were when the daylight that remembers them comes round again.
// Nothing in here changes the simulation, so the story plays the same with it or without it.
import * as THREE from 'three'
import {under} from '../sim.js'
import {patch,U} from './materials.js'
import {COMMON} from './glsl.js'
const {sin,cos,PI,abs,min,max,hypot,exp,atan2,sqrt,floor}=Math,TAU=2*PI,clamp=(v,a=0,b=1)=>max(a,min(b,v)),ease=t=>{t=clamp(t);return t*t*(3-2*t)}
const V=(x,y,z)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion(),t0=V(),t1=V(),t2=V(),t3=V(),t4=V(),qi=Q(),M4=new THREE.Matrix4(),S3=V(),E0=new THREE.Euler()
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
// model, scale, shape, density, bounce, grip, sound, breaks at
const KIND={crate:['wooden_crate_01',1.75,'box',.22,.12,.62,'wood'],barrel:['wine_barrel_01',.92,'can',.35,.14,.45,'wood'],vase:['antique_ceramic_vase_01',1.45,'can',.7,.10,.5,'clay',4.2],brass:['brass_vase_01',1.25,'can',.9,.32,.4,'brass'],basket:['wicker_basket_01',1.9,'can',.18,.2,.6,'soft'],pear:['food_pears_asian_01',1.7,'ball',.8,.28,.5,'soft'],pom:['food_pomegranate_01',1.6,'ball',.8,.28,.5,'soft'],book:['book_encyclopedia_set_01',1.35,'box',.6,.06,.7,'soft'],stone:['rock_moss_set_01',.17,'box',1.6,.1,.7,'stone']}
const MIX={market:['crate2','barrel','vase2','fruit','brass','fruit','crate2','vase2'],gardens:['fruit','vase2','stone3','vase2','fruit'],foundry:['crate2','barrel2','brass','stone3','crate2'],choir:['vase2','brass2','stone3','vase2'],archive:['books','brass','books','stone3','books'],crown:['stone3','vase2','brass','stone3']}
export class Phys{
 constructor(L,sim,assets,scene,fx,D){
  this.L=L;this.sim=sim;this.a=assets;this.fx=fx;this.b=[];this.g=new THREE.Group();scene.add(this.g);this.acc=0;this.rr=0;this.hit=()=>{};this.pools=[];const R=rng(L.key.length*131+L.key.charCodeAt(0)*7);this.R=R
  const ok=(x,z,pad)=>{for(const w of sim.walls){if(w.w){if(hypot(w.x-x,w.z-z)<max(w.w,w.l)/2+pad)return false}else if(hypot(w.x-x,w.z-z)<w.r+pad)return false}for(const q of [...sim.spots,...sim.dishes,...sim.bells])if(hypot(q.x-x,q.z-z)<2.4+pad)return false;for(const [ex,ez] of L.extras||[])if(hypot(ex-x,ez-z)<.8+pad)return false;for(const r of L.rails||[])if(hypot(r.at[0]-x,r.at[2]-z)<2.6)return false;return hypot(L.spawn[0]-x,L.spawn[1]-z)>1.6}
  const mix=MIX[L.key];let n=0
  for(const q of L.plats){if(q.t!=='isle')continue;const A=q.r?PI*q.r*q.r:q.w*q.l,c=clamp(Math.round(A/(L.key==='gardens'?125:72)),1,L.key==='gardens'?5:8);for(let i=0,tries=0;i<c&&tries<60;tries++){let x,z;if(q.r){const t=R()*TAU,r=q.r*(.22+.62*sqrt(R()));x=q.x+sin(t)*r;z=q.z+cos(t)*r}else{x=q.x+(R()-.5)*q.w*.78;z=q.z+(R()-.5)*q.l*.78}if(!ok(x,z,.75))continue;if(this.b.some(b=>hypot(b.p.x-x,b.p.z-z)<2.6))continue;this.cluster(mix[(n++)%mix.length],x,z,R);i++}}
  this.group();this.lanterns(D,scene)
 }
 cluster(k,x,z,R){
  const y=(a,b)=>{const g=this.ground(a,b,1e3,1e4);return g===null?null:g};const put=(kind,a,b,up=0,ry=R()*TAU,o={})=>{const h=y(a,b);if(h!==null)this.add(kind,a,h+up,b,ry,o)}
  if(k==='crate2'){const ry=R()*3;put('crate',x,z,0,ry);const H=this.b.at(-1);if(!H)return;put('crate',x+cos(ry)*H.h.x*2.12,z-sin(ry)*H.h.x*2.12,0,ry+.12);if(R()<.75)put('crate',x+cos(ry)*H.h.x*1.0,z-sin(ry)*H.h.x*1.0,H.h.y*2+.005,ry+.35)}
  if(k==='barrel'||k==='barrel2'){put('barrel',x,z);if(k==='barrel2')put('barrel',x+.95,z+.25)}
  if(k==='vase2'){put('vase',x,z);put('vase',x+.55,z+.35);if(R()<.5)put('vase',x-.2,z+.62)}
  if(k==='brass'||k==='brass2'){put('brass',x,z);if(k==='brass2')put('brass',x+.6,z+.2)}
  if(k==='fruit'){put('basket',x,z);const f=R()<.5?'pear':'pom';for(let i=0;i<6;i++){const t=i*1.05+R();put(f,x+sin(t)*(.42+R()*.4),z+cos(t)*(.42+R()*.4))}}
  if(k==='books'){let up=0;for(let i=0;i<4;i++){put('book',x+(R()-.5)*.07,z+(R()-.5)*.07,up,R()*.9);const b=this.b.at(-1);if(b)up+=b.h.y*2+.004}put('book',x+.7,z+.3)}
  if(k==='stone3')for(let i=0;i<5;i++)put('stone',x+(R()-.5)*1.5,z+(R()-.5)*1.5,0,R()*6,{sub:floor(R()*6),s:.7+R()*.8})
 }
 add(kind,x,y,z,ry,{sub=-1,s:sk=1}={}){
  const [name,s0,shape,den,e,mu,snd,brk]=KIND[kind],m=this.a.m[name];if(!m)return null;const src=sub>=0&&m.sub?m.sub[sub%m.sub.length]:kind==='book'&&m.sub?.length>1?m.sub[floor(this.R()*m.sub.length)]:m,s=s0*sk
  if(!src.size){const B=new THREE.Box3();for(const p of src.parts){p.g.computeBoundingBox();B.union(p.g.boundingBox)}src.size=B.getSize(V())}
  const h=V(src.size.x*s/2,src.size.y*s/2,src.size.z*s/2),mass=max(.3,8*h.x*h.y*h.z*den*60),b={kind,src,s,shape,h,m:mass,im:1/mass,e,mu,snd,brk,p:V(x,y+h.y,z),q:Q().setFromEuler(E0.set(0,ry,0)),v:V(),w:V(),sleep:true,idle:9,r:shape==='ball'?h.y:h.length()}
  const X=h.x*h.x*4,Y=h.y*h.y*4,Z=h.z*h.z*4;b.ii=shape==='ball'?V(1,1,1).multiplyScalar(2.5/(mass*h.y*h.y)):V(12/(mass*(Y+Z)),12/(mass*(X+Z)),12/(mass*(X+Y)))
  b.pts=[];if(shape==='box')for(const i of [-1,1])for(const j of [-1,1])for(const k of [-1,1])b.pts.push(V(i*h.x*.97,j*h.y,k*h.z*.97));else if(shape==='can'){for(const j of [-1,0,1])for(let i=0;i<8;i++){const a=i*PI/4,f=j===0?1:.86;b.pts.push(V(sin(a)*h.x*f,j*h.y,cos(a)*h.z*f))}}else b.pts=null
  b.home={p:b.p.clone(),q:b.q.clone()};this.b.push(b);return b
 }
 /** one instanced mesh for every part of every model */
 group(){
  const by=new Map();for(const b of this.b){if(!by.has(b.src))by.set(b.src,[]);by.get(b.src).push(b)}
  for(const [src,l] of by){const ms=src.parts.map(p=>{const i=new THREE.InstancedMesh(p.g,p.mat,l.length);i.castShadow=i.receiveShadow=true;i.frustumCulled=false;this.g.add(i);return i});l.forEach((b,i)=>{b.ms=ms;b.i=i;this.place(b)});this.pools.push(ms)}
 }
 place(b){M4.compose(b.p,b.q,S3.setScalar(b.gone?1e-5:b.s));const e=M4.elements,y=b.src.size.y/2;e[12]-=e[4]*y;e[13]-=e[5]*y;e[14]-=e[6]*y;for(const m of b.ms){m.setMatrixAt(b.i,M4);m.instanceMatrix.needsUpdate=true}}
 dispose(scene){scene.remove(this.g);for(const l of this.pools)for(const m of l)m.dispose()}
 // ---- the world
 ground(x,z,y,up=.6){let h=null;for(const q of this.sim.plats){const g=under(q,x,z,0);if(g===null||g>y+up||h!==null&&g<=h)continue;if(!this.sim.solid(q,x,g,z))continue;h=g}return h}
 wake(b){if(b.gone)return;b.sleep=false;b.idle=0}
 /** a blow that spreads out from a point */
 shock(x,y,z,r=7,k=1){
  for(const b of this.b){if(b.gone||b.rw)continue;const d=t0.copy(b.p).sub(t1.set(x,y,z)),D=d.length();if(D>r)continue;const f=(1-D/r)**1.2*k;if(f<.04)continue;this.wake(b);d.y=0;const L=d.length()||1,lift=min(1,1.4/(1+b.m*.05)),a=6.2*f*(.55+.45*lift);b.v.x+=d.x/L*a;b.v.z+=d.z/L*a;b.v.y+=(3.8*f+1.1*f*this.R())*(.5+.5*lift);b.w.x+=d.z/L*5*f+(this.R()-.5)*4*f;b.w.z+=-d.x/L*5*f+(this.R()-.5)*4*f;if(b.brk&&f>.52)this.shatter(b,d.x/L*a,d.z/L*a)}
  for(const l of this.lan||[]){const dx=l.x-x,dz=l.z-z,D=hypot(dx,l.y-y,dz);if(D<r*1.8){const f=(1-D/(r*1.8))*k*3.2,L=hypot(dx,dz)||1;l.va+=dx/L*f;l.vb+=dz/L*f}}
 }
 // ---- breaking, and mending
 cells(src){
  if(src.cells)return src.cells;const out=[];for(const p of src.parts){const g=p.g.index?p.g.toNonIndexed():p.g,P=g.attributes.position,N=g.attributes.normal,T=g.attributes.uv,H=src.size.y,C=new Map();for(let i=0;i<P.count;i+=3){const x=(P.getX(i)+P.getX(i+1)+P.getX(i+2))/3,y=(P.getY(i)+P.getY(i+1)+P.getY(i+2))/3,z=(P.getZ(i)+P.getZ(i+1)+P.getZ(i+2))/3,b=min(2,floor(y/H*3+.35*sin(atan2(x,z)*3))),k=max(0,b)*8+floor(((atan2(x,z)+PI)/TAU*5+max(0,b)*.5+.25*sin(y/H*19))%5);if(!C.has(k))C.set(k,[]);C.get(k).push(i)}
   const m=new THREE.MeshStandardMaterial({map:p.mat.map,normalMap:p.mat.normalMap,roughnessMap:p.mat.roughnessMap,metalnessMap:p.mat.metalnessMap,roughness:p.mat.roughness,metalness:p.mat.metalness,side:THREE.DoubleSide});patch(m,{})
   for(const l of C.values()){if(l.length<3)continue;const n=l.length*3,a=new Float32Array(n*3),b=new Float32Array(n*3),c=new Float32Array(n*2),o=V();l.forEach((i,j)=>{for(let k=0;k<3;k++){const q=j*3+k;a.set([P.getX(i+k),P.getY(i+k),P.getZ(i+k)],q*3);b.set([N.getX(i+k),N.getY(i+k),N.getZ(i+k)],q*3);c.set([T.getX(i+k),T.getY(i+k)],q*2);o.add(t4.set(P.getX(i+k),P.getY(i+k),P.getZ(i+k)))}});o.multiplyScalar(1/n);for(let q=0;q<n;q++){a[q*3]-=o.x;a[q*3+1]-=o.y;a[q*3+2]-=o.z}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(a,3));G.setAttribute('normal',new THREE.BufferAttribute(b,3));G.setAttribute('uv',new THREE.BufferAttribute(c,2));G.computeBoundingBox();const z=G.boundingBox.getSize(V());out.push({G,m,o,z})}}
  return src.cells=out}
 shatter(b,vx=0,vz=0){
  if(b.gone||!b.brk)return;b.gone=true;b.bits=[];const C=this.cells(b.src);this.hit('break',1,b.p.x,b.p.z);this.fx.emit(b.p.x,b.p.y,b.p.z,{n:14,spread:1.6,size:.12,life:.7,drag:3,puff:1,c:[.22,.2,.2]})
  for(const c of C){const M=new THREE.Mesh(c.G,c.m);M.scale.setScalar(b.s);M.castShadow=true;M.frustumCulled=false;this.g.add(M);const p=t0.copy(c.o);p.y-=b.src.size.y/2;p.multiplyScalar(b.s).applyQuaternion(b.q);const h=V(max(.02,c.z.x*b.s/2),max(.02,c.z.y*b.s/2),max(.02,c.z.z*b.s/2)),R=this.R
   const f={kind:'bit',M,of:b,shape:'box',h,m:.4,im:2.5,e:.18,mu:.6,snd:null,p:b.p.clone().add(p),q:b.q.clone(),v:V(b.v.x*.6+vx*.6+p.x*7+(R()-.5)*1.5,b.v.y*.5+1.2+R()*2.2,b.v.z*.6+vz*.6+p.z*7+(R()-.5)*1.5),w:V((R()-.5)*16,(R()-.5)*16,(R()-.5)*16),sleep:false,idle:0,r:h.length()}
   const X=h.x*h.x*4,Y=h.y*h.y*4,Z=h.z*h.z*4;f.ii=V(1,1,1).multiplyScalar(12/(.4*max(.004,(X+Y+Z)*.66)));f.pts=[];for(const i of [-1,1])for(const j of [-1,1])for(const k of [-1,1])f.pts.push(V(i*h.x*.8,j*h.y*.8,k*h.z*.8));const hp=t1.copy(c.o);hp.y-=b.src.size.y/2;hp.multiplyScalar(b.s).applyQuaternion(b.home.q).add(b.home.p);f.home={p:hp.clone(),q:b.home.q.clone()};b.bits.push(f);this.b.push(f)}
  this.place(b)
 }
 mend(b){for(const f of b.bits)this.g.remove(f.M);this.b=this.b.filter(f=>f.of!==b);b.bits=null;b.gone=false;b.p.copy(b.home.p);b.q.copy(b.home.q);b.v.set(0,0,0);b.w.set(0,0,0);b.sleep=true;b.idle=0;this.place(b)}
 // ---- one step
 step(h,P){
  const B=this.b,C=[]
  for(const b of B){if(b.sleep||b.rw||b.gone)continue
   b.v.y-=17*h;const a=exp(-h*(b.shape==='ball'?.35:.25));b.v.multiplyScalar(a);b.w.multiplyScalar(exp(-h*(b.shape==='ball'?.9:.7)));const wl=b.w.length();if(wl>18)b.w.multiplyScalar(18/wl)
   b.p.addScaledVector(b.v,h);qi.set(b.w.x*h/2,b.w.y*h/2,b.w.z*h/2,0).multiply(b.q);b.q.set(b.q.x+qi.x,b.q.y+qi.y,b.q.z+qi.z,b.q.w+qi.w).normalize();b.air=true
   if(b.pts)for(const o of b.pts){const x=o.clone().applyQuaternion(b.q),X=b.p.x+x.x,Y=b.p.y+x.y,Z=b.p.z+x.z,g=this.ground(X,Z,Y,.55);if(g!==null&&Y<g)C.push(this.con(b,null,x,this.slope(X,Z,g),g-Y))}
   else{const g=this.ground(b.p.x,b.p.z,b.p.y,.3);if(g!==null&&b.p.y-b.h.y<g)C.push(this.con(b,null,V(0,-b.h.y,0),this.slope(b.p.x,b.p.z,g),g-b.p.y+b.h.y))}
   for(const w of this.sim.walls){if(w.person&&false)continue;const top=this.sim.top(w.x,w.z)+w.h;if(b.p.y>top)continue;let nx=0,nz=0,d=0;if(w.w){const c=cos(w.ry),s=sin(w.ry),X=b.p.x-w.x,Z=b.p.z-w.z,lx=X*c-Z*s,lz=X*s+Z*c,ex=w.w/2+b.h.x*.9,ez=w.l/2+b.h.x*.9;if(abs(lx)<ex&&abs(lz)<ez){const px=ex-abs(lx),pz=ez-abs(lz);let ax=0,az=0;if(px<pz){ax=Math.sign(lx)||1;d=px}else{az=Math.sign(lz)||1;d=pz}nx=ax*c+az*s;nz=-ax*s+az*c}}else{const X=b.p.x-w.x,Z=b.p.z-w.z,D=hypot(X,Z)||1e-3,m=w.r+b.h.x*.9;if(D<m){d=m-D;nx=X/D;nz=Z/D}}if(d>0)C.push(this.con(b,null,V(-nx*b.h.x*.8,0,-nz*b.h.x*.8),V(nx,0,nz),min(d,.08)))}
   for(const o of B){if(o===b||o.gone||o.rw||(o.sleep?false:o.id>b.id&&false))continue;if(b.kind==='bit'&&o.kind==='bit')continue;const R=b.r+o.r;if(abs(o.p.x-b.p.x)>R||abs(o.p.y-b.p.y)>R||abs(o.p.z-b.p.z)>R)continue;this.pair(b,o,C)}
   if(P)this.player(b,P,C)
  }
  if(P)for(const b of B)if(b.sleep&&!b.gone&&!b.rw&&abs(b.p.x-P.x)<b.r+.5&&abs(b.p.z-P.z)<b.r+.5&&b.p.y+b.h.y>P.y&&b.p.y-b.h.y<P.y+1.7){const n=C.length;this.player(b,P,C);if(C.length>n)this.wake(b)}
  for(let it=0;it<7;it++)for(const c of C)this.solve(c,h,it)
  for(const c of C){if(c.j*c.b.im>1.3&&c.vn<-1.0){const v=-c.vn;if(!c.b.said||c.b.said<=0){c.b.said=.16;if(c.b.snd)this.hit(c.b.snd,clamp((v-.8)/6,.08,1),c.b.p.x,c.b.p.z)}}if(c.b.brk&&-c.vn>c.b.brk)this.shatter(c.b);if(c.o?.brk&&-c.vn>c.o.brk)this.shatter(c.o)}
  for(const b of B){if(b.sleep||b.rw||b.gone)continue;b.said=(b.said||0)-h;if(b.v.lengthSq()+b.w.lengthSq()*b.r*b.r*.4<.045)b.idle+=h;else b.idle=0;if(b.idle>.45){b.sleep=true;b.v.set(0,0,0);b.w.set(0,0,0)}if(b.p.y<b.home.p.y-34){b.sleep=true;b.lost=true}}
 }
 slope(x,z,g){const a=this.ground(x+.12,z,g,.1),b=this.ground(x-.12,z,g,.1),c=this.ground(x,z+.12,g,.1),d=this.ground(x,z-.12,g,.1);if(a===null||b===null||c===null||d===null||abs(a-b)>.2||abs(c-d)>.2)return V(0,1,0);return V((b-a)/.24,1,(d-c)/.24).normalize()}
 con(b,o,r,n,d,ro){const c={b,o,r,n,d,ro,j:0,jx:0,jy:0};c.vn=this.rel(c).dot(n);const t=t2.set(abs(n.x)<.9?1:0,abs(n.x)<.9?0:1,0);c.t1=V().crossVectors(n,t).normalize();c.t2=V().crossVectors(n,c.t1);c.k=this.mass(c,n);c.k1=this.mass(c,c.t1);c.k2=this.mass(c,c.t2);if(o&&o.sleep&&c.vn<-.35)this.wake(o);return c}
 rel(c){const v=V().crossVectors(c.b.w,c.r).add(c.b.v);if(c.o&&!c.o.sleep){v.sub(c.o.v);v.sub(t3.crossVectors(c.o.w,c.ro))}if(c.vp)v.sub(c.vp);return v}
 inv(b,v){qi.copy(b.q).invert();v.applyQuaternion(qi);v.multiply(b.ii);return v.applyQuaternion(b.q)}
 mass(c,n){const f=(b,r)=>{const x=t4.crossVectors(r,n);return b.im+this.inv(b,x).cross(r).dot(n)};return 1/(f(c.b,c.r)+(c.o&&!c.o.sleep?f(c.o,c.ro):0))}
 push(c,n,j){const b=c.b;b.v.addScaledVector(n,j*b.im);b.w.add(this.inv(b,t4.crossVectors(c.r,n).multiplyScalar(j)));const o=c.o;if(o&&!o.sleep){o.v.addScaledVector(n,-j*o.im);o.w.sub(this.inv(o,t4.crossVectors(c.ro,n).multiplyScalar(j)))}}
 solve(c,h){
  const e=c.vn<-1.2?(c.b.e+(c.o?c.o.e:c.b.e))/2:0,bias=min(c.vp?3.2:2.0,max(0,c.d-.006)*.22/h*.5);let v=this.rel(c),j=(-(v.dot(c.n))+max(bias,-e*c.vn))*c.k,a=c.j;c.j=max(0,a+j);this.push(c,c.n,c.j-a)
  const mu=c.vp?.25:c.b.mu*c.j;v=this.rel(c);for(const [t,k,q] of [[c.t1,c.k1,'jx'],[c.t2,c.k2,'jy']]){const J=-v.dot(t)*k,a=c[q],m=c.vp?.25*c.j:mu;c[q]=clamp(a+J,-m,m);this.push(c,t,c[q]-a)}
  if(!c.b.pts&&!c.vp&&c.n.y>.7){c.b.w.multiplyScalar(.9975);c.b.v.multiplyScalar(.9992)}
 }
 pair(b,o,C){
  const probe=(A,B,r,sgn)=>{ // a point of A inside B
   const x=t0.copy(A.p).add(r).sub(B.p);qi.copy(B.q).invert();x.applyQuaternion(qi);if(!B.pts){const L=t0.copy(A.p).add(r).sub(B.p),d=L.length();if(d<B.h.y){const n=L.multiplyScalar(1/(d||1)).clone();add(A,B,r,n,B.h.y-d)}return}
   const hx=B.h.x*(B.shape==='can'?.9:1),hz=B.h.z*(B.shape==='can'?.9:1),dx=hx-abs(x.x),dy=B.h.y-abs(x.y),dz=hz-abs(x.z);if(dx<=0||dy<=0||dz<=0)return;const n=V();let d;if(dy<dx&&dy<dz){n.y=Math.sign(x.y)||1;d=dy}else if(dx<dz){n.x=Math.sign(x.x)||1;d=dx}else{n.z=Math.sign(x.z)||1;d=dz}n.applyQuaternion(B.q);add(A,B,r,n,min(d,.1))}
  const add=(A,B,r,n,d)=>{const ro=A.p.clone().add(r).sub(B.p);if(A===b)C.push(this.con(A,B,r.clone(),n,d,ro));else{if(b.sleep)return;C.push(this.con(b,A,ro,n.negate(),d,r.clone()))}}
  if(!b.pts){if(!o.pts){const L=t0.copy(b.p).sub(o.p),d=L.length();if(d<b.h.y+o.h.y){const n=L.multiplyScalar(1/(d||1)).clone();add(b,o,n.clone().multiplyScalar(-b.h.y),n,b.h.y+o.h.y-d)}return}
   const x=t0.copy(b.p).sub(o.p);qi.copy(o.q).invert();x.applyQuaternion(qi);const c=V(clamp(x.x,-o.h.x,o.h.x),clamp(x.y,-o.h.y,o.h.y),clamp(x.z,-o.h.z,o.h.z)),n=x.clone().sub(c),d=n.length();if(d<b.h.y&&d>1e-4){n.multiplyScalar(1/d).applyQuaternion(o.q);add(b,o,n.clone().multiplyScalar(-b.h.y),n,b.h.y-d)}return}
  for(const p of b.pts)probe(b,o,p.clone().applyQuaternion(b.q));if(o.pts&&o.sleep)for(const p of o.pts)probe(o,b,p.clone().applyQuaternion(o.q))
 }
 player(b,P,C){
  const y=clamp(b.p.y,P.y+.25,P.y+1.45),x=t0.set(P.x-b.p.x,y-b.p.y,P.z-b.p.z);qi.copy(b.q).invert();x.applyQuaternion(qi);let c;if(b.pts)c=V(clamp(x.x,-b.h.x,b.h.x),clamp(x.y,-b.h.y,b.h.y),clamp(x.z,-b.h.z,b.h.z));else c=x.clone().setLength(min(x.length(),b.h.y));c.applyQuaternion(b.q);const wx=b.p.x+c.x-P.x,wz=b.p.z+c.z-P.z;let d=hypot(wx,wz),nx=wx,nz=wz;if(d<.02){nx=b.p.x-P.x;nz=b.p.z-P.z;d=0}const L=hypot(nx,nz)||1,R=.33;if(d>=R)return
  const n=V(nx/L,P.dash?.25:.06,nz/L).normalize(),k={b,o:null,r:c,n,d:R-d,j:0,jx:0,jy:0,vp:V(P.vx*(P.dash?1.25:1.02),0,P.vz*(P.dash?1.25:1.02))};k.vn=this.rel(k).dot(n);k.t1=V().crossVectors(n,V(0,1,0)).normalize();k.t2=V().crossVectors(n,k.t1);k.k=this.mass(k,n);k.k1=this.mass(k,k.t1);k.k2=this.mass(k,k.t2);C.push(k);if(P.dash&&b.brk)this.shatter(b,P.vx*.5,P.vz*.5)
 }
 update(dt,P){
  this.dt=dt
  const s=this.sim,st=s.star,cam=P||{x:0,z:0};this.acc=min(this.acc+dt,.05);const h=1/120;let any=false
  while(this.acc>=h){this.acc-=h;this.step(h,P)}
  // a floor can go away under something that is asleep
  for(let i=0;i<3&&this.b.length;i++){this.rr=(this.rr+1)%this.b.length;const b=this.b[this.rr];if(b.sleep&&!b.gone&&!b.lost&&!b.rw&&hypot(b.p.x-cam.x,b.p.z-cam.z)<70){const g=this.ground(b.p.x,b.p.z,b.p.y-b.h.y,.4);if(g===null||g<b.p.y-b.h.length()-.12&&b.idle<8)this.wake(b)}}
  // the light puts things back
  for(const b of this.b){
   if(b.gone){if(b.bits.every(f=>f.rw&&f.rw.t>=1))this.mend(b);else if(b.bits.every(f=>f.sleep||f.rw)&&!b.bits[0].rw&&this.back(b,P))for(const f of b.bits)this.rewind(f,.1+this.R()*.35);continue}
   if(b.kind!=='bit'&&!b.rw&&b.sleep&&(b.p.distanceToSquared(b.home.p)>.12||b.lost)&&this.back(b,P))this.rewind(b,this.R()*.5)
   if(b.rw){const r=b.rw;r.w-=dt;if(r.w>0)continue;r.t=min(1,r.t+dt/r.d);const e=ease(r.t);b.p.lerpVectors(r.p,b.home.p,e);b.p.y+=sin(e*PI)*r.up;b.q.copy(r.q).slerp(b.home.q,ease(r.t*1.15));if(this.R()<dt*30)this.fx.emit(b.p.x,b.p.y,b.p.z,{r:b.r*.7,spread:.25,v:[0,.3,0],size:.04,life:.8,c:[5,2.6,.8]});if(r.t>=1&&b.kind!=='bit'){b.rw=null;b.sleep=true;b.idle=0;b.lost=false;b.v.set(0,0,0);b.w.set(0,0,0)}}
   if(!b.sleep||b.rw||b.dirty){b.dirty=!b.sleep||!!b.rw;if(b.M){b.M.position.copy(b.p);b.M.quaternion.copy(b.q)}else this.place(b)}
  }
  this.swing(dt,P)
 }
 back(b,P){const s=this.sim.star,q=b.home.p;return s.open&&this.sim.day(q.x,q.y,q.z,1)&&(b.idle>.9||b.lost||b.gone)&&(!P||hypot(P.x-q.x,P.z-q.z)>1.3)&&((b.calm=(b.calm||0)+this.dt)>.8)}
 rewind(b,w){b.calm=0;b.sleep=true;const far=b.p.distanceTo(b.home.p);b.rw={t:0,w,d:clamp(.7+far*.05,.8,1.7),p:b.lost?b.home.p.clone().add(V(0,-9,0)):b.p.clone(),q:b.q.clone(),up:clamp(far*.18,.12,1.3)}}
 // ---- lanterns on their hooks
 lanterns(D,scene){
  const H=D.hangs||[],m=this.a.m.brass_diya_lantern;this.lan=[];if(!H.length||!m)return;this.lm=m.parts.map(p=>{const i=new THREE.InstancedMesh(p.g,p.mat,H.length);i.castShadow=true;i.frustumCulled=false;this.g.add(i);return i});this.pools.push(this.lm)
  const g=new THREE.SphereGeometry(1,8,6),A=new Float32Array(H.length*4),GM=new THREE.ShaderMaterial({uniforms:{...U},vertexShader:COMMON+'attribute vec4 aGlow;varying vec4 g;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);float d=dayMask((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz);float fl=.86+.14*sin(uTime*(5.+fract(aGlow.w*77.)*6.)+aGlow.w*99.);g=vec4(aGlow.rgb*fl*max(d,floor(aGlow.w+.001)),1.);gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying vec4 g;void main(){gl_FragColor=vec4(g.rgb+vec3(.012,.012,.016),1.);}'})
  H.forEach((q,i)=>A.set([9,4.4,1.4,(q.on?1:0)+((i*.618)%1)*.98],i*4));g.setAttribute('aGlow',new THREE.InstancedBufferAttribute(A,4));this.lb=new THREE.InstancedMesh(g,GM,H.length);this.lb.frustumCulled=false;this.g.add(this.lb);this.pools.push([this.lb])
  this.lan=H.map((q,i)=>({...q,i,a:0,b:0,va:0,vb:0,ph:i*2.3}));for(const l of this.lan)this.hang(l)
 }
 hang(l){
  const L=1.55*l.s*2.4;E0.set(-l.b,0,l.a);qi.setFromEuler(E0);const o=t0.set(0,-L,0).applyQuaternion(qi);M4.compose(t1.set(l.x+o.x,l.y+o.y,l.z+o.z),qi,S3.setScalar(l.s*8.2));for(const m of this.lm){m.setMatrixAt(l.i,M4);m.instanceMatrix.needsUpdate=true}
  const c=t0.set(0,-1.2*l.s*2.3,0).applyQuaternion(qi);M4.compose(t1.set(l.x+c.x,l.y+c.y,l.z+c.z),qi,S3.setScalar(l.s*.27));this.lb.setMatrixAt(l.i,M4);this.lb.instanceMatrix.needsUpdate=true;if(l.lamp){l.lamp.x=l.x+c.x*1.3;l.lamp.z=l.z+c.z*1.3}}
 swing(dt,P){
  const t=U.uTime.value;for(const l of this.lan){if(P&&hypot(l.x-P.x,l.z-P.z)>46)continue;const w=.5*sin(t*.9+l.x*.3)+.35*sin(t*2.1+l.ph),k=15/(l.s*4);if(P){const d=hypot(l.x-P.x,l.z-P.z),v=hypot(P.vx,P.vz);if(d<1.7&&v>5){l.va+=P.vx*dt*1.1;l.vb+=P.vz*dt*1.1}}
   l.va+=(-k*sin(l.a)-1.1*l.va+w*.9)*dt;l.vb+=(-k*sin(l.b)-1.1*l.vb+w*.45)*dt;l.a=clamp(l.a+l.va*dt,-1.1,1.1);l.b=clamp(l.b+l.vb*dt,-1.1,1.1);this.hang(l)}}
}
