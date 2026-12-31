import * as THREE from 'three'
import {U,patch,LEAF,GRASS} from './materials.js'
import {Gfx,LOOK,loadArrays} from './gfx.js'
import {SKY} from './sky.js'
import {District} from './district.js'
import {Assets,needs} from './assets.js'
import {Person,Hero,loadPeople,spiritMat} from './character.js'
import {Fx,buildBoss} from './fx.js'
import {Phys} from './phys.js'
import {REFL} from './fluid.js'
import {Geo} from './geo.js'
import {levels} from '../levels.js'
import {ECHOES} from '../script.js'
import {ACT,ROLE} from '../acting.js'
import {under,archOf} from '../sim.js'
const {sin,cos,PI,abs,min,max,hypot,exp,atan2,ceil,floor}=Math,TAU=2*PI,clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t);return t*t*(3-2*t)}
export const CAST={nima:['nima',1.0],bashir:['elder',1.03],wen:['youth',1.05,{1:[1.2,.8,.7]}],bea:['ama',.95,{1:[1.7,.9,.9]}],sela:['woman',1.04,{1:[.6,1.5,.9]}],jun:['youth',.82,{1:[1.5,.9,.5]}],dav:['youth',1.02,{1:[1.3,.8,.8],2:[.5,.5,.6]}],ruth:['nima',1.0,{1:[1.7,.8,.7],2:[.6,.9,1.2]}],orin:['orin',1.12],
 leni:['iri',.80,{1:[.75,1.05,1.5]}],ama:['ama',1.02],tobias:['elder',1.05,{1:[.7,.8,1.4],2:[1.1,1.4,1.5]}],pol:['youth',1.02,{1:[1.3,.75,1.0]}],ilse:['woman',1.06,{1:[.6,.9,1.3]}],margit:['nima',.98,{1:[1.1,1.0,.9],2:[1.0,1.3,1.1]}],maren:['iri',.86,{1:[1.0,1.25,1.7]}]}
const DUM=['elder','woman','youth','nima','orin','ama','woman','youth','elder','iri']
export class Stage{
 constructor(canvas,quality,url){this.url=url;this.v1=new THREE.Vector3();this.gfx=new Gfx(canvas,quality);this.assets=new Assets(url);this.cam=this.gfx.camera;this.t=0;this.age=9;this.focusL=new THREE.Vector3()}
 async boot(step){
  await Promise.all([loadArrays(this.gfx,this.url,step),loadPeople(this.url)]);this.fx=new Fx(this.gfx);this.fx.D.uRes=this.gfx.D.uRes
  this.fx.world=patch(new THREE.MeshStandardMaterial({vertexColors:true}),{array:1});this.clothM=patch(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide}),{array:1,wave:1,trans:.5})
  this.hero=new Hero(this.gfx.scene);this.iriM=spiritMat();this.iriM.uniforms.tDepth=this.gfx.D.tDepth;this.iriM.uniforms.uRes=this.gfx.D.uRes;this.spirit=new Person('iri',{spirit:this.iriM});this.spirit.root.visible=false;this.gfx.fx.add(this.spirit.root);const sd=this.spiritD=new THREE.SkinnedMesh(this.spirit.mesh.geometry,new THREE.MeshBasicMaterial({colorWrite:false}));sd.bind(this.spirit.mesh.skeleton,this.spirit.mesh.bindMatrix);sd.matrixAutoUpdate=false;sd.frustumCulled=false;sd.visible=false;this.gfx.scene.add(sd)
  this.pl=[];this.setLights()
  // glider
  const G=new Geo(),q=[[0,1.05],[1.5,.1],[0,-1.0],[-1.5,.1]];G.set('cloth',{scale:.8,tint:0xd8662c});G.lay[2]=-1.15;const v=q.map(([x,z])=>G.vert(x,0,z,0,1,0)),c=G.vert(0,.26,.1,0,1,0);for(let i=0;i<4;i++)G.face(c,v[(i+1)%4],v[i]);const g=new THREE.Group(),K=new THREE.Mesh(G.build(),this.clothM);K.castShadow=true;g.add(K)
  const F=new Geo();F.set('wood',{scale:.8,tint:0xffd9a8});F.tube([[0,.24,1.05],[0,.27,0],[0,.02,-1]],.022,6);F.tube([[-1.5,.1,.1],[0,.26,.1],[1.5,.1,.1]],.022,6);F.tube([[-.3,-.42,.05],[0,-.42,.05],[.3,-.42,.05]],.022,6);F.tube([[-.28,-.42,.05],[0,.22,.1]],.012,5);F.tube([[.28,-.42,.05],[0,.22,.1]],.012,5);const FM=new THREE.Mesh(F.build(),this.fx.world);FM.castShadow=true;g.add(FM);this.glider=g;g.scale.setScalar(.001);this.gfx.scene.add(g)
 }
 setLights(){for(const l of this.pl)this.gfx.scene.remove(l);this.pl=[];for(let i=0;i<this.gfx.Q.lights;i++){const l=new THREE.PointLight(0xffffff,0,17,1.7);this.pl.push(l);this.gfx.scene.add(l)}}
 async setQuality(q){if(q===this.gfx.q)return;const tex=this.gfx.Q.tex;this.gfx.setQuality(q);this.setLights();if(this.gfx.Q.tex!==tex)await loadArrays(this.gfx,this.url);if(this.L)await this.setLevel(this.n,this.sim)}
 look(L){
  const l=L.look,S=(t,v)=>t.value.setRGB?t.value.setRGB(...v):0
  U.uLightDir.value.set(...l.light).normalize();S(U.uMoonCol,l.moon);S(U.uSunCol,l.sun);S(U.uAmbN,l.ambN);S(U.uAmbD,l.ambD);U.uFrost.value=l.frost||0
  S(LOOK.fogCol,l.fog);S(LOOK.fogDay,l.fogDay);LOOK.fogD.value=l.fogD;LOOK.cloudTop.value=l.cloudTop;S(LOOK.cloudCol,l.cloud);S(LOOK.cloudDark,l.cloudDark);S(LOOK.cloudGlow,l.glow);LOOK.expo.value=this.expo=l.expo;LOOK.fogY.value=l.fogY??-6
  S(SKY.uTop,l.top);S(SKY.uMid,l.mid);S(SKY.uHor,l.hor);S(SKY.uAur,l.aur);SKY.uAurAmt.value=l.aurAmt;S(SKY.uNeb,l.neb);SKY.uMoonSize.value=l.moonSize||.05;SKY.uMoonDir.value.set(...(l.moonDir||[l.light[0],max(.3,l.light[1]*.6),l.light[2]])).normalize()
  const c=L.crown,y=c[1]*.3;SKY.uCrownDir.value.set(c[0],max(20,y),c[2]).normalize();SKY.uCrown.value=L.key==='crown'?.0:.5;S(LEAF.a,l.leafA);S(LEAF.b,l.leafB);S(GRASS.a,l.grassA);S(GRASS.b,l.grassB);this.gfx.bakeEnv()
 }
 async setLevel(n,sim,step=()=>{}){
  this.clear();this.n=n;this.sim=sim;const L=this.L=levels[n],gf=this.gfx;await this.assets.load(needs(L.key),step);this.look(L)
  const D=this.D=new District(L,gf,this.assets,gf.Q);gf.scene.add(D.g);this.lv=new THREE.Group();gf.fx.add(this.lv);this.sv=new THREE.Group();gf.scene.add(this.sv)
  this.people=L.people.map((q,i)=>{const [k,s,t]=CAST[q.id],P=new Person(k,{scale:s,tint:t});P.root.position.set(q.x,sim.top(q.x,q.z),q.z);P.root.rotation.y=q.face;P.style=i+n;P.id=q.id;P.home=q.face;this.sv.add(P.root);P.stand(1,P.style,0);P.face=1;return P})
  this.extras=(L.extras||[]).map(([x,z],i)=>{const P=new Person(DUM[i%10],{scale:.94+.1*((i*7)%5)/5,tint:{1:[.7+.6*((i*3)%4)/3,.8+.4*((i*5)%3)/2,.7+.7*((i*2)%5)/4]}});P.root.position.set(x,sim.top(x,z),z);P.root.rotation.y=i*2.1;P.style=i;this.sv.add(P.root);P.stand(1,i,0);P.face=1;return P})
  this.eyes=(sim.eyes||[]).map(e=>{const m=this.fx.eye();m.position.set(e.x,e.y,e.z);m.scale.setScalar(e.dead?.001:1);this.sv.add(m);const b=this.fx.beam();b.visible=false;this.lv.add(b);return {m,b,k:e.dead?0:1}})
  this.bells=(sim.bells||[]).map(b=>{const G=new Geo();D.geo=G;D.bellGeo(0,0,0,b.big?2.3:1.25);const M=new THREE.Mesh(G.build(),this.fx.world);M.castShadow=true;M.frustumCulled=false;M.position.set(b.x,b.y+(b.big?2:.8),b.z);this.sv.add(M);const F=new Geo();F.set(L.key==='foundry'?'metal':'stone',{tint:L.key==='foundry'?0x6f6a70:0xd6e4e0,scale:.4});const w=b.big?4:2.1,h=b.y-sim.top(b.x,b.z,-1)+(b.big?2.5:1.2),y=b.y+(b.big?2.5:1.2);for(const s of [-1,1])F.block(b.x+s*w,y-h/2-.6,b.z,.7,h+1.2,.8);F.block(b.x,y+.1,b.z,w*2+1.2,.6,.9);const FM=new THREE.Mesh(F.build(),this.fx.world);FM.castShadow=true;this.sv.add(FM);return M})
  this.gates=sim.gates.map(g=>{const M=this.fx.gate(g.w,6);M.position.set(g.x,g.y+3,g.z);this.lv.add(M);M.u.uO.value=g.open?1:0;return M})
  // echoes and dishes
  this.spots=sim.spots.map(q=>{const M=this.fx.spot();M.position.set(q.x,q.y+.06,q.z);M.scale.setScalar(1.7);{const h=(a,b)=>{const y=sim.top(q.x+a,q.z+b);return Math.abs(y-q.y)<2?y:q.y},n=new THREE.Vector3(h(-1.2,0)-h(1.2,0),2.4,h(0,-1.2)-h(0,1.2)).normalize();M.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),n);if(n.y<.999)M.position.y+=.16}this.lv.add(M);return M});this.echoEnd(true)
  this.dishes=sim.dishes.map(d=>{const G=new Geo();for(const [x,y,z,b] of [[d.x,d.y,d.z,1],[...d.to,0]]){const h=b?1.75:2.2;G.set(L.key==='crown'?'marble':'stone',{scale:.5});G.push(x,y-h,z).lathe([[.85,0],[.8,.18],[.42,.34],[.30,.9],[.36,h-.62],[.5,h-.5],[0,h-.48]],24).pop();G.set('metal',{tint:0xd79a4a,scale:.5});G.push(x,y-.5,z).lathe([[.2,0],[.7,.16],[1.12,.5],[1.3,.86],[1.36,.86],[1.17,.46],[.72,.08],[.2,-.08]],36).pop();G.push(x,y-.5,z).lathe([[1.28,.84],[1.1,.52],[.68,.2],[0,.06]],36).pop()}const M=new THREE.Mesh(G.build(),this.fx.world);M.castShadow=true;M.frustumCulled=false;this.sv.add(M);const a=[d.x,d.y+.2,d.z],b=[d.to[0],d.to[1]+.2,d.to[2]],m=[(a[0]+b[0])/2,Math.max(a[1],b[1])+3.2,(a[2]+b[2])/2],T=this.fx.thread([a,[mix(a[0],m[0],.5),mix(a[1],m[1],.8),mix(a[2],m[2],.5)],m,[mix(b[0],m[0],.5),mix(b[1],m[1],.8),mix(b[2],m[2],.5)],b]);T.visible=false;this.lv.add(T);return {T,k:0}})
  for(const w of L.winds||[])this.lv.add(this.fx.wind(w));for(const f of L.falls||[])this.lv.add(this.fx.fall(...f))
  this.rails=(L.rails||[]).map(r=>{const t=this.fx.thread([[r.at[0],r.at[1]+2.25,r.at[2]],...r.pts]);this.lv.add(t);return t})
  this.kites=D.kites.map(([x,y,z,s,r],i)=>{const G=D.cl=new Geo(),g=new THREE.Group();D.kite(0,0,0,0,1.9*s,[0xc4562a,0x1c7f86,0xe0a03a,0x7c2f3f][i%4],.25);const M=new THREE.Mesh(G.build(),this.clothM);M.castShadow=true;M.frustumCulled=false;g.add(M);g.position.set(x,y,z);g.r=r;g.o=[x,y,z];this.sv.add(g);const c=[[x,y-1,z],[x*.7+0,y*.55,z+1],[x*.55,sim.top(x*.55,z+2)+.1,z+2]],T=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c.map(p=>new THREE.Vector3(...p))),20,.012,4),new THREE.MeshBasicMaterial({color:0x30343c}));this.sv.add(T);return g})
  this.phys=new Phys(L,sim,this.assets,gf.scene,this.fx,D);this.phys.hit=(k,v,x,z)=>this.onHit?.(k,v,x,z)
  this.wr=new Map();const gm=this.fx.weather(L.look.snow?'snow':L.look.ember?'ember':L.look.pages?'page':L.key==='choir'?'dust':'petal')
  this.goalP=this.fx.pillar(30,.55);this.goalP.visible=false;this.lv.add(this.goalP);this.rings=[];this.strikes=[]
  this.reflect(L.look.water!==undefined);if(L.key==='choir')this.choir()
  if(L.key==='crown'){this.bossM=buildBoss(this.fx,this.assets,this.fx.world,this.clothM);this.bossM.position.set(0,30.2,150);this.bossM.visible=false;this.sv.add(this.bossM);this.chainsUp()}
  this.gfx.r.shadowMap.needsUpdate=true
 }
 clear(){if(!this.D)return;this.echoEnd(true);this.phys?.dispose(this.gfx.scene);this.phys=null;const gf=this.gfx;gf.scene.remove(this.D.g,this.sv);gf.fx.remove(this.lv);this.D.dispose();for(const g of [this.sv,this.lv])g.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh)o.geometry.dispose()});this.bossM=null;this.wr?.clear();this.chains=null;this.lampsM=null;this.sunM=null;this.D=null}
 reflect(on){REFL.on.value=+on;if(!on){this.rt?.dispose();this.rt=null;return}const k=this.gfx.Q.reflect;this.rt=new THREE.WebGLRenderTarget(max(2,this.gfx.w*k|0),max(2,this.gfx.h*k|0),{type:THREE.HalfFloatType});REFL.tex.value=this.rt.texture;this.rc=new THREE.PerspectiveCamera()}
 drawReflection(r){
  const h=this.L.look.water,c=this.cam,m=this.rc;if(c.position.y<h)return;m.fov=c.fov;m.aspect=c.aspect;m.near=c.near;m.far=this.gfx.Q.half?170:600;const d=new THREE.Vector3();c.getWorldDirection(d);m.position.set(c.position.x,2*h-c.position.y,c.position.z);m.up.set(0,1,0);m.lookAt(m.position.x+d.x,m.position.y-d.y,m.position.z+d.z);m.updateProjectionMatrix();m.updateMatrixWorld()
  // oblique near plane so nothing under the water shows
  const pl=new THREE.Plane(new THREE.Vector3(0,1,0),-h).applyMatrix4(m.matrixWorldInverse),q=new THREE.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),P=m.projectionMatrix.elements,v=new THREE.Vector4((Math.sign(q.x)+P[8])/P[0],(Math.sign(q.y)+P[9])/P[5],-1,(1+P[10])/P[14]);q.multiplyScalar(2/q.dot(v));P[2]=q.x;P[6]=q.y;P[10]=q.z+1;P[14]=q.w
  REFL.mat.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse)
  const lake=this.D.lake;if(lake)lake.visible=false;const on=REFL.on.value;REFL.on.value=0;r.setRenderTarget(this.rt);r.clear();r.render(this.gfx.scene,m);REFL.on.value=on;if(lake)lake.visible=true
 }
 choir(){for(let i=0;i<9;i++){const P=new Person(['ama','woman','elder','youth'][i%4],{scale:.98});const a=(i-4)*.17;P.root.position.set(sin(a)*13,1.05,84.4-cos(a)*2);P.root.rotation.y=PI;P.style=5;P.face=1;this.sv.add(P.root);P.stand(1,5,0);this.extras.push(P)}}
 chainsUp(){this.chains=[];const b=this.L.boss;for(const a of [-.9,.9,PI]){const g=new THREE.Group(),x=b.x+sin(a+PI)*14,z=b.z+cos(a+PI)*14;const G=new Geo();G.set('metal',{tint:0xc9974a,scale:.4});G.push(x,30,z).lathe([[1.1,0],[1.0,.12],[.5,.2],[.42,.7],[.6,.8],[0,.86]],24).pop();const D=this.D,k=D.geo;D.geo=G;D.chain([x,30.8,z],[b.x+(x-b.x)*.12,37.5,b.z+(z-b.z)*.12],.15,1.2);D.geo=k;const M=new THREE.Mesh(G.build(),this.fx.world);M.castShadow=true;M.frustumCulled=false;g.add(M);const p=this.fx.pillar(5,1.15,[1,.6,.2]);p.position.set(x,30.05,z);this.lv.add(p);g.p=p;g.visible=p.visible=false;this.sv.add(g);this.chains.push(g)}}
 // ---- echoes: the people of that day, made of the light that remembers them
 echoStart(q){
  this.echoEnd(true);const E=ECHOES[q.id],c=cos(q.ry),s=sin(q.ry);this.ec={q,t:0,out:0,list:E.cast.map(([kind,scale,x,z,face,pose],i)=>{const P=new Person(kind,{scale});P.u.uStone.value=0;P.u.uGhost.value=1;P.sc=scale;P.ps=pose;P.at=[q.x+x*c+z*s,q.y,q.z-x*s+z*c];P.root.position.set(...P.at);P.root.rotation.y=face+q.ry;P.t=i*2.3;this.gfx.scene.add(P.root);if(typeof pose==='number')P.stand(1,pose,1);return P})}
 }
 echoEnd(now){if(!this.ec)return;if(!now){this.ec.out=this.ec.out||1e-4;return}for(const P of this.ec.list){this.gfx.scene.remove(P.root);P.mesh.geometry.dispose();P.mat.dispose()}this.ec=null}
 echoStep(dt){
  const s=this.sim;s.spots.forEach((q,i)=>{const M=this.spots[i],on=!s.echoes.has(q.id)&&!s.blind&&!s.lock;M.u.uK.value=mix(M.u.uK.value,on?1:0,1-exp(-dt*4));M.visible=M.u.uK.value>.02;if(on&&hypot(q.x-s.p.x,q.z-s.p.z)<34&&Math.random()<dt*7){const a=Math.random()*TAU;this.fx.emit(q.x+cos(a)*1.4,q.y+.1,q.z+sin(a)*1.4,{v:[0,.55,0],spread:.12,size:.045,life:2.2,c:[4,2.2,.8]})}})
  s.dishes.forEach((d,i)=>{const D=this.dishes[i],on=s.star.dish===d||s.star.dish?.id===d.id;D.k=mix(D.k,on?1:0,1-exp(-dt*(on?3:9)));D.T.visible=D.k>.03;if(D.T.visible)D.T.grow(D.k);if(on&&Math.random()<dt*16)this.fx.emit(...d.to,{r:.5,v:[0,.5,0],spread:.6,size:.05,life:1.1,c:[5,2.8,1]})})
  const E=this.ec;if(!E)return;E.t+=dt;if(E.out)E.out+=dt;const a=clamp(E.t/.9)*clamp(1-E.out/.8);if(E.out>.8){this.echoEnd(true);return}
  for(const P of E.list){P.u.uGhost.value=1+a;P.mesh.castShadow=a>.6;if(a<1&&Math.random()<dt*50)this.fx.emit(P.root.position.x,P.root.position.y+Math.random()*1.5*P.sc,P.root.position.z,{r:.25,v:[0,.7,0],spread:.4,size:.045,life:1.1,c:[6,3,1]});const f=P.root.rotation.y
   if(P.ps==='carry'){const k=E.t*.55-2.2;P.root.position.set(P.at[0]+sin(f)*k,P.at[1],P.at[2]+cos(f)*k);const q=P.root.position,G=P.walker,O={x:q.x,y:q.y,z:q.z,face:f,on:true,ground:(x,z,y)=>this.tread(x,z,y)};G.track(dt,O);P.move(dt,{s:.32,gait:G.ph,carry:1,hold:0});O.fk=P.hipFK;G.solve(dt,O);P.late=1;P.f.place(dt);this.ecBack=P}
   else if(P.ps==='ride'){if(this.ecBack)P.cling(dt,this.ecBack)}
   else P.stand(dt,P.ps,1,0)}
 }
 /** what a foot would stand on: real treads on stairs, the surface everywhere else. snap keeps a boot off the edge of a step */
 tread(x,z,y){
  let b=null;for(const q of this.sim.plats){let h=under(q,x,z,.1);if(h===null)continue;let R=null
   if(q.t==='stair'||q.stair){const dx=q.b[0]-q.a[0],dz=q.b[2]-q.a[2],dy=q.b[1]-q.a[1],L=hypot(dx,dz),ux=dx/L,uz=dz/L,n=q.t==='stair'?ceil(dy/.2):ceil(L/.82),D=L/n,u=(x-q.a[0])*ux+(z-q.a[2])*uz,i=clamp(floor(u/D),0,n-1),lo=q.t==='stair'?.55:.5,c=D*(i+.5),m=max(0,D/2-.15),k=clamp(u,c-m,c+m)-u;h=q.a[1]+dy*(i+lo)/n+(q.arch?archOf(q,(i+.5)/n):0);R={D:D<.6?D:0,dir:atan2(dx,dz),snap:[x+ux*k,z+uz*k]}}
   if(h<y+.75&&h>y-1.1&&(b===null||h>b.h))b={h,...R}}
  return b}
 // ---- acting
 /** whose face a voice comes out of. The star has none, so it brightens instead. */
 who(sp){
  if(!sp)return null;if(sp==='tavi')return this.hero;if(this.ec)return this.ec.list.find(P=>P.kind===ROLE[sp])||(ROLE[sp]?null:this.ec.list[0]);if(sp.startsWith('iri'))return this.sister||(this.spirit.root.visible?this.spirit:null);return this.people.find(P=>P.id===sp)||null}
 head(P){return P.world('head',0,.16,0)}
 act(dt,v,o){
  const H=this.hero,s=this.sim,p=s.p,W=v&&this.who(v.sp),A=v&&ACT[v.id];if(this.spk&&this.spk!==W)this.spk.say(0,0);this.spk=W
  if(W)W.say(clamp(v.o*1.08),v.w*.55);const star=v&&!W&&v.sp.startsWith('iri');this.glow=mix(this.glow||0,star?.35+v.o:0,1-exp(-dt*(star?22:6)));this.toll=mix(this.toll||0,v?.sp==='toll'&&!W?v.o:0,1-exp(-dt*20))
  if(v&&v.id!==this.lineId){this.lineId=v.id;if(A){W?.mood(A[0]);if(W!==H&&!this.ec)H.mood(A[1]||'calm');if(W===H){const L=this.sister||(this.spirit.root.visible?this.spirit:null);if(A[1])L?.mood(A[1])}if(this.ec)for(const P of this.ec.list)if(P!==W&&A[1])P.mood(A[1])}}
  if(!v){this.quiet=(this.quiet||0)+dt;if(this.quiet>5&&this.lineId&&!o.still){this.lineId=null;H.mood('calm')}}else this.quiet=0
  // eyes: on whoever matters
  const iri=this.sister||(this.spirit.root.visible?this.spirit:null);let at=null;const L=o.look||{}
  if(L.hero!==undefined)at=L.hero;else if(o.still)at=iri?this.head(iri):s.star.mode==='held'&&!s.blind?this.v1.set(s.star.x,s.star.y,s.star.z):null
  else if(W&&W!==H)at=this.head(W);else{let d=5.2;for(const P of this.people){const q=P.root.position,k=hypot(q.x-p.x,q.z-p.z);if(k<d&&P.root.visible&&abs(q.y-p.y)<2){d=k;at=P}}if(at)at=this.head(at);else if(v&&star)at=this.v1.set(s.star.x,s.star.y,s.star.z)}
  H.lookAt(at,L.k??(o.still?1:.8));iri?.lookAt(L.iri!==undefined?L.iri:this.head(H))
  if(this.ec)for(const P of this.ec.list){const T=P===W?this.ec.list.find(Q=>Q!==P):W&&this.ec.list.includes(W)?W:this.ec.list.find(Q=>Q!==P);P.lookAt(T&&P.ps!=='ride'?this.head(T):null,.9)}
 }
 /** film lights: a warm key and a cold rim on whoever the camera is close to. [right, up, forward, colour, strength] from the subject */
 cineLights(c){if(!c)return;const t=typeof c.at==='function'?c.at():c.at,s=sin(c.face??this.sim.p.face),k=cos(c.face??this.sim.p.face);c.l.forEach(([r,u,f,col,i],n)=>{const P=this.pl[n];if(!P)return;P.position.set(t[0]-k*r+s*f,t[1]+u,t[2]+s*r+k*f);P.color.setRGB(...col);P.intensity=i*(c.k??1)})}
 // ---- per frame
 update(dt,o={}){
  const s=this.sim,gf=this.gfx,p=s.p,st=s.star;this.t+=dt;U.uTime.value+=dt
  U.uStar.value.set(st.x,st.y,st.z);U.uDayC.value.set(st.cx??st.x,st.cy??st.y,st.cz??st.z);U.uDayR.value=st.R;const sv=(o.starVis??(st.mode==='none'?0:1))*(o.starK??1)*(1+(this.glow||0)*.9);U.uStarI.value=sv*(st.open?1.7:s.blind?.12:.72)*(.96+.04*sin(this.t*7))
  this.fx.updateStar(st,this.cam,sv*(s.blind?.25:1));if(sv>.5&&!s.blind&&Math.random()<dt*(st.open?26:9))this.fx.emit(st.x,st.y,st.z,{r:.12,v:[0,.25,0],spread:.22,size:.035,life:1.1,c:[4,2,.6]})
 // hero
  if(o.hero!==false){const H=this.hero,sp=hypot(p.vx,p.vz),R=p.ride;H.root.position.set(p.x,p.y,p.z);H.root.rotation.set(0,p.face,0);if(p.lean)H.root.rotation.z=-p.lean*.3;H.ground=!!p.ground;H.face=o.face??0
   const W=H.walker,mv=p.ground&&s.plats.find(q=>q.id===p.ground&&q.t==='mover'),cr=mv&&this.mv===mv.id?[mv.x-this.mp[0],mv.y-this.mp[1],mv.z-this.mp[2]]:null;this.mv=mv?.id;if(mv)this.mp=[mv.x,mv.y,mv.z];const walk=!!p.ground&&!R&&!p.glide&&!o.pose?.sit
   W.track(dt,{x:p.x,y:p.y,z:p.z,face:p.face,on:walk&&s.boost<=0,kneel:o.pose?.kneel||0,ground:(x,z,y)=>this.tread(x,z,y),carry:cr,fall:this.fallV||0});this.fallV=p.ground?0:-p.vy;const uv=walk?W.v:sp,cy=(p.y-(this.lastY??p.y))/dt;this.lastY=p.y;this.slope=mix(this.slope||0,walk&&W.v>.3?clamp(cy/W.v,-.7,.7):0,1-exp(-dt*6))
   H.move(dt,{s:uv<.2?0:.16+.84*clamp(uv/7.4),slope:this.slope,gait:walk?W.ph:p.gait,air:p.ground?0:1,vy:p.vy,glide:p.glide?1:0,ride:R&&R.t>-.8?1:0,dash:s.boost>0,hold:st.mode==='held'?1:0,open:st.open&&st.mode==='held'?1:0,...o.pose})
   W.solve(dt,{x:p.x,y:p.y,z:p.z,face:p.face,fk:H.hipFK,kneel:o.pose?.kneel||0});H.f.place(dt)
   const v=o.vel||{x:p.vx,y:p.vy,z:p.vz};H.drape(max(dt,.001),v,this.n===5?1.5:p.glide||R?.6:.8,H.root.rotation.y);H.show(o.showHero??!(s.inv>0&&s.flash>0&&(this.t*20|0)%2))
   const g=p.glide?1:0,G=this.glider,k=mix(G.scale.x,g*.92+.001,1-exp(-dt*12));G.scale.setScalar(k);G.visible=k>.02;G.position.set(p.x,p.y+2.42,p.z);G.rotation.set(.10+.05*sin(this.t*3),p.face,.06*sin(this.t*2.3),'YXZ')}
  // platforms that move
  for(const q of s.plats)if(q.t==='mover')this.D.movers[q.id].position.set(q.x,q.y,q.z)
  // townsfolk wake inside the day
  for(const P of [...this.people,...this.extras]){const q=P.root.position,aw=P.id&&s.awake.has(P.id),d=aw||s.day(q.x,q.y+1,q.z,.2)||U.uDayAll.value>.5?1:0;P.wake=mix(P.wake,d,1-exp(-dt*(d?3:2)));P.live=mix(P.live||0,d,1-exp(-dt*3));const lv=P.live>.5;if(lv!==P.lv){P.lv=lv;P.face=lv?0:1}P.lookAt(aw&&hypot(p.x-q.x,p.z-q.z)<9?this.head(this.hero):null);if(P.id==='maren')P.root.visible=s.done.has('bossdone')||!s.boss;P.stand(dt,P.style,P.live,0)}
  s.eyes.forEach((e,i)=>{const E=this.eyes[i];E.k=mix(E.k,e.dead?0:1,1-exp(-dt*5));E.m.visible=E.k>.02;if(!E.m.visible){E.b.visible=false;return}E.m.scale.setScalar(E.k);const a=atan2(p.x-e.x,p.z-e.z),far=hypot(p.x-e.x,p.z-e.z);E.m.position.y=e.y+.18*sin(this.t*1.3+i);E.m.rotation.set(clamp(atan2(e.y-p.y-1,far),-.2,.9),a,0,'YXZ');E.m.rings.rotation.z=this.t*(.3+(e.t>0?2.2:0));E.m.wings.rotation.x=.12*sin(this.t*2.4);const c=e.t<0?0:clamp(e.t/1.05),w=e.t>=1.05?1:0;E.m.ball.uC.value=c;E.m.ball.uW.value=mix(E.m.ball.uW.value,w,.4);E.b.visible=e.t>=0;if(e.t>=0){const A=new THREE.Vector3(e.x,E.m.position.y,e.z),B=new THREE.Vector3(p.x,p.y+1,p.z);E.b.position.copy(A);E.b.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),B.clone().sub(A).normalize());E.b.scale.set(1,A.distanceTo(B),1);E.b.u.uK.value=.4+c*.8;E.b.u.uW.value=w}})
  s.bells.forEach((b,i)=>{const M=this.bells[i],t=s.time-b.t;M.rotation.x=b.t>0&&t<9?sin(t*(b.big?2.6:4))*.34*exp(-t*.42):.015*sin(this.t+i)})
  s.gates.forEach((g,i)=>{const M=this.gates[i];M.u.uO.value=mix(M.u.uO.value,g.open?1:0,1-exp(-dt*2));M.visible=M.u.uO.value<.97})
  for(const w of s.wraiths){let M=this.wr.get(w);if(w.dead||!w.on){if(M){M.visible=false}continue}if(!M){M=this.fx.wraith();this.lv.add(M);this.wr.set(w,M)}M.visible=true;M.position.set(w.x,w.y+.08+.12*sin(this.t*1.6+w.hx),w.z);M.rotation.y=atan2(p.x-w.x,p.z-w.z);M.material.uniforms.uHp.value=clamp(w.hp)}
  for(const k of this.kites){k.position.set(k.o[0]+sin(this.t*.4+k.r*9)*1.6,k.o[1]+sin(this.t*.6+k.r*5)*.9,k.o[2]+cos(this.t*.33+k.r*7)*1.2);k.rotation.set(-.35+.12*sin(this.t*.7+k.r),PI+.5*sin(this.t*.3+k.r*8),.22*sin(this.t*.5+k.r*4))}
  // threads
  (this.L.rails||[]).forEach((r,i)=>{const on=p.ride?.r===r;if(on){this.rails[i].visible=true;this.rails[i].grow(ease(clamp((p.ride.t+1.9)/1.7)));this.railOn=i}})
  // guide
  const g=o.guide===false?null:s.goal();if(g&&s.star.mode==='held'&&!s.blind&&!s.lock){this.gt=(this.gt||0)-dt;if(this.gt<=0){this.gt=.16;this.gi=((this.gi||0)+1)%13;const u=(this.gi+1)/13,d=hypot(g.x-p.x,g.z-p.z),k=min(1,9/d)*u;this.fx.emit(mix(st.x,g.x,k),mix(st.y,min(g.y,p.y+3),k)+sin(u*3.1)*.7,mix(st.z,g.z,k),{size:.06,life:.9,spread:.05,c:[3.5,2,.8]})}}
  this.goalP.visible=!!g&&!s.lock&&(o.pillar??true);if(g){this.goalP.position.set(g.x,g.y-2.2,g.z);this.goalP.u.uK.value=clamp((hypot(g.x-p.x,g.z-p.z)-9)/10)*.09}
  if(this.bossM)this.bossUpdate(dt,o)
  for(const f of this.D.fires||[])if(Math.random()<dt*22&&hypot(f[0]-this.cam.position.x,f[2]-this.cam.position.z)<45)this.fx.emit(...f,{r:.28,v:[.2,2.1,0],spread:.35,size:.26,life:.7,c:[2.6,.75,.12],puff:1})
  if(this.D.wheel&&U.uDayAll.value<.1&&Math.random()<dt*5){const w=this.D.wheel;this.fx.emit(w.x+(Math.random()-.5)*8,w.y+(Math.random()-.5)*8,w.z,{v:[0,-.6,0],size:.12,life:3,spread:.2,c:[1.2,.8,.4]})}
  for(const m of this.D.grassM||[]){const c=m.userData.c;m.visible=hypot(c[0]-this.cam.position.x,c[1]-this.cam.position.z)-c[2]<gf.Q.far}
  this.phys?.update(dt,o.hero===false?null:{x:p.x,y:p.y,z:p.z,vx:p.vx,vz:p.vz,dash:s.boost>0})
  if(s.boss?.on)for(const r of s.boss.ring)for(const b of this.phys?.b||[])if(!b.gone&&!b.rw&&b.p.y>29&&abs(hypot(b.p.x-s.boss.x,b.p.z-s.boss.z)-r.r)<.35&&b.v.y<1){this.phys.wake(b);b.v.y+=3.4;b.w.x+=2;b.v.x+=(b.p.x-s.boss.x)*.12;b.v.z+=(b.p.z-s.boss.z)*.12}
  this.act(dt,o.voice,o);this.echoStep(dt);this.fx.stepParticles(dt);this.lights(dt);this.cineLights(o.cineL);{const S=this.spirit;if(S.root.visible){S.root.updateMatrixWorld(true);this.spiritD.matrix.copy(S.mesh.matrixWorld);this.spiritD.matrixWorldNeedsUpdate=true}}gf.focus.copy(o.shadowAt||this.focusL.set(p.x,p.y,p.z))
 }
 bossUpdate(dt,o){
  const M=this.bossM,b=this.sim.boss,p=this.sim.p;if(!M.visible)return;const on=b?.on,k=b?b.phase:0
  if(!o.bossFree){const T=b?[b.x,31.2+.4*sin(this.t*.8),b.z]:[0,32,140];M.position.x+=(T[0]-M.position.x)*min(1,dt*1.5);M.position.y+=(T[1]-M.position.y)*min(1,dt*1.5);M.position.z+=(T[2]-M.position.z)*min(1,dt*1.5);let a=atan2(p.x-M.position.x,p.z-M.position.z)+PI-M.rotation.y;a=atan2(sin(a),cos(a));M.rotation.y+=a*min(1,dt*1.3)}
  M.halo.rotation.z=-this.t*(.12+.12*k);M.head.rotation.x=.12+.05*sin(this.t*.9);M.pans.forEach((q,i)=>{q.rotation.z=.10*sin(this.t*1.1+i*2);q.position.y=4.1+(i?1:-1)*.35*sin(this.t*.6)})
  const w=b?.white>0?1:0,l=b?.lodged>0?1:0;for(const e of M.eyes){e.material.color.setRGB(...(w?[30,28,25]:l?[14,7,2]:[9,3,.6]));e.scale.setScalar((w?2.1:1)*(1+.35*(this.toll||0)));e.scale.y*=(w?1:.55)*(1+.5*(this.toll||0));e.material.color.multiplyScalar(1+1.6*(this.toll||0))}
  this.chains.forEach((c,i)=>{const q=b?.chains[i];c.visible=!!b&&(on||k<3)&&!q.cut;const op=on&&this.sim.chainOpen(q);c.p.visible=c.visible&&i===k;c.p.u.uC.value.setRGB(...(op?[1.6,1.0,.35]:k===1?[.2,.6,1.2]:[.9,.16,.08]));c.p.u.uK.value=op?1.5:.55})
  const need=b?.ring.length||0;while(this.rings.length<need){const d=this.fx.decal('ring');this.lv.add(d);this.rings.push(d)}this.rings.forEach((d,i)=>{const r=b?.ring[i];d.visible=!!r;if(r){d.position.set(b.x,30.25,b.z);d.scale.setScalar(r.r/.93);d.u.uT.value=r.r}})
  const n=b?.strikes.length||0;while(this.strikes.length<n){const d=this.fx.decal('strike');this.lv.add(d);this.strikes.push(d)}this.strikes.forEach((d,i)=>{const r=b?.strikes[i];d.visible=!!r;if(r){d.position.set(r.x,30.12,r.z);d.scale.setScalar(2.25);d.u.uT.value=r.t}})
 }
 lights(){
  const c=this.focusL,A=this.D.lights,d=U.uDayAll.value,all=[];for(const l of A){const k=hypot(l.x-c.x,l.y-c.y,l.z-c.z),on=l.always?1:this.sim.day(l.x,l.y,l.z,.2)?1:d;if(k<34&&on>.05)all.push([k-l.i*2,l,on])}
  all.sort((a,b)=>a[0]-b[0]);this.pl.forEach((P,i)=>{const q=all[i];if(!q){P.intensity=0;return}const [k,l,on]=q;P.position.set(l.x,l.y,l.z);P.color.setRGB(...l.c);P.intensity=l.i*13*on*clamp((34-k)/10)*(1-.75*d)})
 }
 render(o={}){this.gfx.resize();const r=this.rt&&(!this.gfx.Q.half||this.gfx.frame%2===1||!this.rcOK)?r=>{this.rcOK=1;this.drawReflection(r)}:null;this.gfx.render(r)}
 /** a little snow or dust off a boot */
 puff(snow){const f=this.hero.walker.last;if(!f)return;this.fx.emit(f.x,f.y+.05,f.z,{n:snow?5:3,r:.06,v:[0,.35,0],spread:.35,size:snow?.06:.05,life:.55,drag:4,puff:1,c:snow?[.55,.6,.72]:[.16,.18,.14]})}
 /** something hits the ground hard: loose things jump */
 shock(x,y,z,r=8,k=1){this.phys?.shock(x,y,z,r,k)}
 burst(x,y,z,o){this.fx.emit(x,y,z,o)}
 iri(v,{x,y,z,face=0,scale=.8,a=1}={}){const S=this.spirit;S.root.visible=v;if(v){S.root.position.set(x,y,z);S.root.rotation.y=face;S.root.scale.setScalar(scale);this.iriM.uniforms.uA.value=a}this.spiritD.visible=v&&a>.6;if(v){S.root.updateMatrixWorld(true);this.spiritD.matrix.copy(S.mesh.matrixWorld);this.spiritD.matrixWorldNeedsUpdate=true}}
}
