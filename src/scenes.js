// Cutscenes. Each is a generator: yield seconds, or a function that returns true when it is done.
import * as THREE from 'three'
import {U} from './render/materials.js'
import {LOOK} from './render/gfx.js'
import {SKY} from './render/sky.js'
import {Person} from './render/character.js'
import {PEOPLE} from './script.js'
import {levels,TOTAL} from './levels.js'
const {sin,cos,PI,max,min,hypot,atan2,random}=Math,TAU=2*PI,clamp=(v,a=0,b=1)=>max(a,min(b,v)),ease=t=>{t=clamp(t);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t
export class Cine{
 constructor(G){this.G=G;this.on=false}
 play(name,...a){const f=S[name];if(!f)return;this.name=name;this.on=true;this.skip=false;this.track=null;this.G.sim.lock=true;this.G.beginScene(name);this.run=f(this,this.G,...a);this.w=null;this.lin=0}
 get p(){return this.G.sim.p}
 /** camera move: from/to are [position, look-at]; functions follow things that move */
 shot(from,to,t=5,{fov=[42,42],dof=0,lin=false,hand=.012}={}){this.G.lit=null;this.track={from,to:to||from,t:0,d:t,fov,dof,lin,hand}}
 /** close on a face, drifting in. who: a function that returns a person */
 close(who,{side=.5,d=1.35,to=.88,t=8,fov=29,up=0,lead=.13,low=.02,k=1,dof=.75,key,rim}={}){const G=this.G,o={up,lead,low};this.shot(()=>G.face(who(),{...o,side,d}),()=>G.face(who(),{...o,side:side*.82,d:d*to}),t,{fov:[fov,fov-1.5],dof,hand:.007});G.lit=G.lamp(who(),side,key,rim,k)}
 /** over one person's shoulder, on to another */
 over2(a,b,{side=.34,back=1.0,up=.10,t=9,fov=34,k=1}={}){const G=this.G,f=m=>()=>{const A=a().f.hd,B=b().f.hd,q=atan2(B.x-A.x,B.z-A.z),s=sin(q),c=cos(q);return [[A.x-s*back*m-c*side,A.y+up,A.z-c*back*m+s*side],[mix(A.x,B.x,.96)-c*.02,mix(A.y,B.y,.97)-.03,mix(A.z,B.z,.96)]]};this.shot(f(1.12),f(.96),t,{fov:[fov,fov-2],dof:.6,hand:.007});G.lit=G.lamp(b(),side>0?-.5:.5,undefined,undefined,k)}
 say(...ids){if(this.skip)return ()=>true;this.G.snd.say(ids);return ()=>this.skip||!this.G.snd.talking}
 rel(r,u,f,o=this.p){const s=sin(o.face),c=cos(o.face);return [o.x-c*r+s*f,o.y+u,o.z+s*r+c*f]}
 over(d,f){let t=0;return dt=>{t+=dt;const k=this.skip?1:min(1,t/d);f(k);return k>=1}}
 stop(){this.G.snd.hush();this.skip=true}
 update(dt){
  if(!this.on)return;let guard=0
  for(;;){if(this.w!=null){if(typeof this.w==='number'){this.w-=dt;if(this.w>0&&!this.skip)break}else if(!this.w(dt)&&!(this.skip&&!this.w.must))break;this.w=null;dt=0}const n=this.run.next();if(n.done){this.on=false;this.G.endScene(this.name);return}this.w=n.value??0;if(++guard>400)break}
  const T=this.track;if(T)T.t+=dt
 }
 camera(cam,time){const T=this.track;if(!T)return false;const k=T.lin?clamp(T.t/T.d):ease(T.t/T.d),v=q=>typeof q==='function'?q(time):q,A=v(T.from),B=v(T.to),h=T.hand*this.G.motion,P=[0,1,2].map(i=>mix(A[0][i],B[0][i],k)),L=[0,1,2].map(i=>mix(A[1][i],B[1][i],k))
  P[0]+=h*sin(time*.9)*1.4;P[1]+=h*sin(time*1.3+1);L[0]+=h*sin(time*.7+2)*2;L[1]+=h*cos(time*1.1)*1.6;cam.position.set(...P);cam.lookAt(...L);const f=mix(T.fov[0],T.fov[1],k);if(cam.fov!==f){cam.fov=f;cam.updateProjectionMatrix()}this.G.stage.gfx.focusDist=hypot(P[0]-L[0],P[1]-L[1],P[2]-L[2]);this.G.stage.gfx.dof=T.dof;return true}
}
const setLook=(o)=>{for(const [u,v] of o)u.value.setRGB?u.value.setRGB(...v):u.value=v}
const fadeTo=(c,v,d=1,col=[0,0,0])=>{const a=LOOK.fade.value;LOOK.fadeCol.value.setRGB(...col);const f=c.over(d,k=>LOOK.fade.value=mix(a,v,k));return f}
const must=f=>{f.must=true;return f}
const wait=(p)=>{let ok=false;p.then(()=>ok=true);return must(()=>ok)}
/** two children on a stair */
function climbers(G){
 const st=G.stage,iri=new Person('iri',{scale:.56});iri.u.uStone.value=0;st.sister=iri;G.hero.bare=true;st.gfx.scene.add(iri.root);G.hero.root.scale.setScalar(.76)
 return {iri,step(dt){iri.cling(dt,G.hero)},end(){st.sister=null;G.hero.bare=false;st.gfx.scene.remove(iri.root);G.hero.root.scale.setScalar(1.06)}}
}
const S={
*prologue(c,G,o={}){
 const st=G.stage,U0={sun:U.uSunCol.value.clone(),amb:U.uAmbD.value.clone(),fog:LOOK.fogDay.value.clone(),top:SKY.uDTop.value.clone(),hor:SKY.uDHor.value.clone(),cl:LOOK.cloudDay.value.clone(),L:U.uLightDir.value.clone()}
 const kids=climbers(G),I=kids.iri,H=G.hero,B=st.bossM;G.pose={carry:1,hold:0};G.starVis=0;U.uDayAll.value=1
 U.uLightDir.value.set(-.75,.20,.55).normalize();setLook([[U.uSunCol,[2.9,1.35,.75]],[U.uAmbD,[.34,.36,.52]],[LOOK.fogDay,[.34,.22,.27]],[SKY.uDTop,[.05,.07,.20]],[SKY.uDHor,[.62,.30,.24]],[LOOK.cloudDay,[.34,.24,.32]]]);st.gfx.bakeEnv()
 const p=G.sim.p;p.x=0;p.z=9;p.face=0;p.ground='x';let z=9,V=.92;const climb=()=>{const t=clamp((z-7.6)/(37-7.6));p.z=z;p.y=t*12+.1;p.vz=1.2};G.extra=dt=>{z+=dt*V;climb();kids.step(dt)};climb()
 const wheelTop=new THREE.Vector3(0,46,150);G.look={hero:()=>new THREE.Vector3(p.x,p.y+.2,p.z+3.2),iri:wheelTop,k:.8};H.mood('tired');I.mood('child')
 G.snd.music(o.dark?'quiet':'quiet');LOOK.fade.value=1
 c.shot([[-7.5,1.2,-7],[0,6.5,24]],[[-3.8,2.6,-1.5],[0,5.2,20]],13,{fov:[44,38]});yield fadeTo(c,0,2.4);yield .6
 if(o.dark){H.mood('sad');I.mood('asleep');yield c.say('n1');yield 1.0;c.close(()=>H,{side:-.62,d:1.75,fov:32,t:8,key:[1,.62,.42]});yield .6;yield c.say('n2');yield 2.6;yield fadeTo(c,1,2.2)}
 else{
  yield c.say('p1');yield .4
  // boots on stone, then the two of them
  c.shot(()=>[[p.x+1.75,p.y+.62,p.z-.55],[p.x,p.y+.26,p.z+.2]],()=>[[p.x+1.6,p.y+.72,p.z-.3],[p.x,p.y+.46,p.z+.2]],6,{fov:[34,34],dof:.6});const say=c.say('p2');let q=0;yield dt=>{q+=dt;return say()||q>4.2};c.close(()=>H,{side:.62,d:1.9,to:.9,fov:33,t:8,key:[1,.66,.44]});yield say;yield .5
  c.close(()=>I,{side:1.25,d:2.1,to:.82,fov:29,t:9,up:.05,lead:0,key:[1,.66,.44]});yield .5;yield c.say('p3');I.mood('warm');G.look.iri=()=>H.f.hd;yield 1.5
  // the top of the stairs, and who is waiting there
  z=100;const top=()=>{p.z=z=min(z,118);p.y=30+min(0,(z-108.6)*.4);p.vz=z<118?1.6:0};G.extra=dt=>{z+=dt*1.0;top();kids.step(dt)};top();G.look.iri=wheelTop;I.mood('awe');const wh=st.D.wheel,disc=st.fx.disc();disc.position.set(wh.x,wh.y,wh.z);disc.scale.setScalar(42);st.lv.add(disc);B.visible=true;B.position.set(-6.5,31.2,137);B.rotation.y=-.35;G.bossFree=true
  c.shot(()=>[[p.x+1.5,p.y+.7,p.z-4.4],[p.x-.7,p.y+4.6,p.z+14]],()=>[[p.x+.8,p.y+.9,p.z-3.1],[p.x-.4,p.y+5.6,p.z+14]],7,{fov:[50,45]});yield 1.0;yield c.say('p4');yield .5
  c.close(()=>I,{side:1.05,d:1.9,to:.84,t:4,up:.04,lead:0,key:[1,.70,.40],k:1.2});I.mood('soft');yield 1.2
  yield c.over(1.7,k=>{disc.u.uK.value=k*k*3;LOOK.flash.value=k**5*1.2;U.uSunCol.value.setRGB(2.9+k*6,1.35+k*5,.75+k*3)});B.visible=false;G.bossFree=false
  setLook([[U.uAmbD,[.62,.56,.48]],[LOOK.fogDay,[1.2,.80,.48]]]);SKY.uDTop.value.copy(U0.top);SKY.uDHor.value.copy(U0.hor);LOOK.cloudDay.value.copy(U0.cl);U.uSunCol.value.copy(U0.sun).multiplyScalar(1.05);U.uLightDir.value.set(.3,.62,.6).normalize();st.gfx.bakeEnv();G.hero.show(false);kids.iri.root.visible=false;G.showHero=false
  c.shot([[24,52,70],[0,38,150]],[[36,60,54],[0,36,150]],8,{fov:[56,50]});disc.u.uK.value=1.1;yield c.over(1.2,k=>{LOOK.flash.value=1.2*(1-k)});yield .3;yield c.say('p5');yield 1.6;yield fadeTo(c,1,1.6);st.lv.remove(disc)
 }
 kids.end();G.pose=null;G.extra=null;G.look=null;G.showHero=undefined;G.starVis=undefined;LOOK.flash.value=0;U.uDayAll.value=0;U.uSunCol.value.copy(U0.sun);U.uAmbD.value.copy(U0.amb);LOOK.fogDay.value.copy(U0.fog);SKY.uDTop.value.copy(U0.top);SKY.uDHor.value.copy(U0.hor);LOOK.cloudDay.value.copy(U0.cl);U.uLightDir.value.copy(U0.L);LOOK.fade.value=1;if(B){B.visible=false;G.bossFree=false}
 if(o.dark){G.ending('take');return}
 yield 0;G.snd.say(['p6']);G.next(0,'fall')
},

*fall(c,G){ // the star comes down on the market
 const s=G.sim,st=s.star,p=s.p,H=G.hero,star=()=>G.stage.v1.set(st.x,st.y,st.z);p.x=.4;p.z=-5.4;p.face=.1;st.mode='scene';st.x=30;st.y=150;st.z=420;G.starVis=2.2;G.snd.music('market',{fade:4});G.look={hero:()=>new THREE.Vector3(st.x,st.y,st.z),k:1};H.mood('awe')
 c.shot([[-3.2,1.3,-10.2],[5,16,40]],[[-2.8,1.5,-9.6],[2,10,30]],7,{fov:[58,54]});yield fadeTo(c,0,1.6);yield .2
 G.snd.play('rush',{v:.5});const a=[34,120,330],b=[0,.34,1.6];let cut=0;yield c.over(3.0,k=>{const e=k*k;st.x=mix(a[0],b[0],e);st.y=mix(a[1],b[1],e)+sin(e*PI)*8;st.z=mix(a[2],b[2],e);if(k>.42&&!cut){cut=1;c.close(()=>H,{side:.45,d:1.3,to:.94,t:3,key:[1,.70,.36],k:1.3})}for(let i=0;i<6;i++)G.stage.fx.emit(st.x+random(),st.y+random(),st.z+random(),{size:.5,life:1.4,spread:.8,c:[5,2.6,.9]})})
 G.snd.play('boom');G.shake=.5;G.stage.shock(0,.2,1.6,9);G.stage.fx.emit(0,.4,1.6,{n:140,spread:7,size:.10,life:1.3,g:7,c:[7,3.4,1]});G.starVis=1.2;c.shot([[2.9,.7,4.6],[0,.8,.6]],[[2.0,.75,3.4],[0,.7,.9]],5.5,{fov:[42,37],dof:.4});yield .9;H.mood('fear')
 yield c.over(2.2,k=>{p.z=mix(-5.4,.62,ease(k));p.vz=k<.95?4*(1-k*.6):0;p.x=mix(.4,.12,k)});p.vz=0;p.face=-.08
 // he goes down on one knee for it
 G.pose={hold:0};const ps=G.pose;yield c.over(.9,k=>{ps.kneel=ease(k);ps.reach=ease(k*1.2-.2)});H.mood('plead');yield .35
 const h0=[st.x,st.y,st.z];yield c.over(1.1,k=>{const h=c.rel(.18,.74,.52);st.x=mix(h0[0],h[0],ease(k));st.y=mix(h0[1],h[1],ease(k));st.z=mix(h0[2],h[2],ease(k))});const mv=G.extra;G.extra=dt=>{const h=c.rel(.16,.74+.62*(1-(ps.kneel||0)),.50),q=1-Math.exp(-dt*7);st.x+=(h[0]-st.x)*q;st.y+=(h[1]-st.y)*q;st.z+=(h[2]-st.z)*q}
 c.close(()=>H,{side:-.52,d:1.35,to:.80,t:9,fov:30,lead:.05,key:[1,.72,.38],k:1.1});yield .8;yield c.say('p7');yield 1.1;H.mood('hurt');yield .7;H.mood('soft')
 c.shot(()=>[[st.x+.75,st.y+.10,st.z+.95],[st.x-.05,st.y+.18,st.z-.35]],()=>[[st.x+.6,st.y+.06,st.z+.8],[st.x-.05,st.y+.20,st.z-.35]],4,{fov:[34,31],dof:.7});yield c.say('p8');yield .5;H.mood('warm');yield 1.1
 yield c.over(1.1,k=>{ps.kneel=1-ease(k);ps.reach=1-ease(k)});G.extra=mv||null;yield c.over(.5,k=>{const h=c.rel(.46,1.32,.30);st.x=mix(st.x,h[0],k);st.y=mix(st.y,h[1],k);st.z=mix(st.z,h[2],k)});G.pose=null;G.look=null;st.mode='held';G.starVis=1
 c.shot(()=>[c.rel(1.2,1.4,-5.0),[p.x,p.y+3.6,p.z+16]],()=>[c.rel(.4,2.2,-7.2),[p.x,p.y+5.2,p.z+16]],7,{fov:[50,56]});G.title(true);yield 4.6;G.title(false);yield .6;G.card()
},

*wake(c,G){
 const s=G.sim,st=s.star,p=s.p,H=G.hero;p.vx=p.vz=0;const two=(t=9)=>c.shot(()=>[c.rel(1.35,1.46,1.75),c.rel(.22,1.40,.05)],()=>[c.rel(1.1,1.48,1.5),c.rel(.22,1.42,.05)],t,{fov:[36,33],dof:.6}),lit=(k=1)=>G.lit=G.lamp(H,-.5,[1,.72,.40],undefined,k)
 two();lit();yield c.say('w1');yield .2;c.close(()=>H,{side:.42,d:1.3});yield c.say('w2');yield .5;yield c.say('w3');yield .7;two(6);lit();yield c.say('w4')
 c.shot(()=>[c.rel(-1.3,1.9,-3.6),c.rel(.2,1.7,6)],()=>[c.rel(-1.0,1.9,-3.3),c.rel(.2,1.7,6)],6,{fov:[52,50]});G.prompt('pulse','Open the star');const go=()=>c.skip||G.pressed('pulse');let auto=0;yield dt=>{auto+=dt;return go()||auto>25};G.prompt(null)
 st.big=44;st.free=1;st.open=true;s.emit('open');G.snd.play('stone',{v:.8});c.shot(()=>[c.rel(-1.0,1.9,-3.3),c.rel(.2,1.8,6)],[[-7,8.5,-11],[1,1.5,9]],6.5,{fov:[52,60]});yield 1.2;yield c.say('w5');yield 1.3
 c.shot([[8.6,1.7,-1.6],[5.2,1.5,4]],[[4.2,1.9,-2.8],[8.4,1.6,4.4]],6,{fov:[42,40],dof:.4});yield 1.0;c.close(()=>H,{side:-.45,d:1.35,k:.5});yield c.say('w6');yield .3;two(7);yield c.say('w7');yield 1.0
 st.open=false;st.big=0;s.emit('close');c.shot(()=>[c.rel(1.2,1.5,1.75),c.rel(.22,1.4,0)],null,4,{fov:[36,36],dof:.5});lit(.8);yield 1.2;yield c.say('w8');yield .7;c.close(()=>H,{side:-.38,d:1.3,t:7,lead:.05});yield c.say('w9');yield .3;yield c.say('w10');yield .35
 c.shot(()=>[c.rel(-1.4,2.0,-4.0),[p.x,p.y+9,p.z+60]],()=>[c.rel(-1.0,1.8,-3.2),[p.x,p.y+11,p.z+60]],8,{fov:[48,42]});G.look={hero:new THREE.Vector3(0,30,160)};yield c.say('w11');yield .35;G.look=null;c.close(()=>H,{side:.45,d:1.3,t:6});yield c.say('w12');yield .8;st.big=0;st.free=0;st.light=1;st.R=0;G.hint('open')
},

*letters(c,G){
 const s=G.sim,p=s.p,st=s.star,H=G.hero,I=G.stage.spirit;p.vx=p.vz=0;p.face=.4;G.pose={sit:1,hold:1};st.free=1;st.big=30;st.open=true;s.emit('open');const S1=()=>G.stage.iri(true,{x:p.x+1.05,y:p.y+.0,z:p.z+.1,face:p.face+.15,scale:.66,a:clamp((G.time-t0)/2)});const t0=G.time;G.spirit=dt=>{S1();I.move(dt,{sit:1,hold:0})};const k=G.stage.kites[2]?.o||[p.x,p.y+14,p.z],far=new THREE.Vector3(k[0],k[1]-1,k[2]);G.look={hero:far,iri:far}
 c.shot(()=>[c.rel(-.9,1.25,-4.4),c.rel(-.5,1.35,3)],()=>[c.rel(-.7,1.15,-3.5),c.rel(-.5,1.45,3)],9,{fov:[42,40]});yield 1.6;yield c.say('l1');G.look.iri=undefined;yield .7;c.close(()=>H,{side:.5,d:1.45,t:6,k:.7});yield .4;G.look.hero=new THREE.Vector3(p.x+sin(p.face)*2,p.y,p.z+cos(p.face)*2);yield c.say('l2');yield .7;c.close(()=>I,{side:.42,d:1.6,t:6,k:0});yield .3;yield c.say('l3');yield .8
 c.shot(()=>[c.rel(1.5,1.25,2.3),c.rel(-.4,.95,0)],()=>[c.rel(1.3,1.2,2.0),c.rel(-.4,.95,0)],5,{fov:[36,34],dof:.6});yield 1.4;yield c.say('l4');G.look.hero=undefined;yield .6;c.close(()=>H,{side:-.5,d:1.4,t:8,k:.7});yield .3;const L=c.say('l5');let q=0;yield dt=>{q+=dt;return L()||q>3.4};c.shot(()=>[c.rel(.6,1.0,-2.2),c.rel(-.4,3.2,5)],()=>[c.rel(.6,3.2,-5.8),[k[0],k[1]-1,k[2]]],9,{fov:[42,52]});G.look={hero:far,iri:far};yield L;yield 2.4
 G.pose=null;G.spirit=null;G.look=null;G.stage.iri(false);st.open=false;st.big=0;st.free=0;s.emit('close')
},

*carried(c,G){
 const s=G.sim,p=s.p,H=G.hero,I=G.stage.spirit;p.vx=p.vz=0;p.face=0;G.snd.music('quiet');const t0=G.time;G.spirit=dt=>{const a=clamp((G.time-t0)/1.6);G.stage.iri(true,{x:p.x,y:p.y,z:p.z+2.3,face:PI,scale:.86,a});I.stand(dt,1,1)};G.spirit(.016)
 c.shot(()=>[c.rel(1.5,1.6,-2.4),[p.x-.1,p.y+1.15,p.z+2.3]],()=>[c.rel(1.1,1.55,-1.8),[p.x-.05,p.y+1.2,p.z+2.3]],7,{fov:[40,36],dof:.55});yield 1.2;yield c.say('c1');yield .4;c.close(()=>I,{side:.4,d:1.45,t:7,k:0});yield c.say('c2');yield .5;c.over2(()=>H,()=>I,{side:.36,k:0});yield c.say('c3');yield .4
 c.close(()=>H,{side:.34,d:1.35,to:.72,t:13,fov:29,lead:.03,k:1.1});G.look={hero:undefined};yield 1.0;H.mood('hurt');yield 1.0;yield c.say('c4');G.look={hero:new THREE.Vector3(p.x+.2,p.y+.1,p.z+1.4)};yield 1.4;G.look=null;yield .3;yield c.say('c5');yield 1.6;c.over2(()=>H,()=>I,{side:-.36,back:1.2,k:0});I.mood('sad');yield 2.2;G.spirit=null;G.stage.iri(false);G.snd.music('choir')
},

*ledger(c,G){
 const s=G.sim,p=s.p,H=G.hero;p.x=0;p.z=113.6;p.y=9;p.vx=p.vz=0;p.face=0;const book=new THREE.Vector3(0,10.0,115.0);G.look={hero:book};G.snd.music('quiet');c.shot([[-2.2,11.4,109.8],[0,10.4,115.4]],[[-1.2,11.3,111.2],[0,10.5,115.4]],6,{fov:[42,36],dof:.4});yield 1.2;c.close(()=>H,{side:-.42,d:1.35,t:6});yield .3;yield c.say('g1');yield .3;yield c.say('g2');yield .4
 G.page(1);yield 1;yield c.say('g3');yield .6;G.page(2);yield 1.2;yield c.say('g4');yield 1.4;G.page(0)
 c.close(()=>H,{side:.36,d:1.3,to:.74,t:8,lead:.03,k:1.1});H.mood('grief');yield 1.6;yield c.say('g5');yield 1.6;G.look=null;c.shot(()=>[c.rel(1.1,1.5,1.6),c.rel(.25,1.4,0)],()=>[c.rel(.95,1.5,1.4),c.rel(.25,1.42,0)],6,{fov:[36,34],dof:.6});G.lit=G.lamp(H,-.5,[1,.7,.4]);yield c.say('g6');yield .7;s.enterDark();s.emit('close');G.snd.music(null);yield 1.4;G.hint('dark')
},

*openme(c,G){
 const s=G.sim,p=s.p,st=s.star,H=G.hero;p.vx=p.vz=0;p.face=0;c.shot(()=>[c.rel(1.2,1.5,1.9),c.rel(.2,1.4,0)],()=>[c.rel(1.0,1.5,1.6),c.rel(.2,1.42,0)],6,{fov:[36,33],dof:.6});G.lit=G.lamp(H,-.5,[.5,.66,1],[.42,.58,1],.55);G.look={hero:()=>new THREE.Vector3(...c.rel(.40,1.25,.42))};yield .6;const L=c.say('o1');let q=0;yield dt=>{q+=dt;return L()||q>2.4};c.close(()=>H,{side:.46,d:1.4,to:.80,t:10,key:[.55,.68,1],k:.7});yield L;yield 2.2;yield c.say('o2');H.mood('awe');yield 1.0;yield c.say('o3');yield .2;G.look=null
 s.leaveDark();st.big=70;st.free=1;st.open=true;s.emit('open');G.snd.play('stone');G.snd.music('archive',{fade:.6});for(const w of s.wraiths)G.stage.fx.emit(w.x,w.y+1,w.z,{n:30,spread:2,c:[6,3,1]});c.shot(()=>[c.rel(-1.2,2.2,-4.2),c.rel(0,3.4,14)],()=>[c.rel(-7,7.5,-9),c.rel(0,4.5,20)],7,{fov:[46,60]});yield 5.6;st.big=0;st.free=0;G.hint(null)
},

*climb(c,G){
 const p=G.sim.p,H=G.hero;p.vx=p.vz=0;c.shot([[-7.5,1.4,-8],[0,6.5,24]],[[-3.4,2.4,-4.8],[0,5.4,20]],11,{fov:[48,42]});G.look={hero:new THREE.Vector3(0,40,150)};yield 1.4;yield c.say('k1');yield .5;G.look=null;c.close(()=>H,{side:.48,d:1.4,t:8});yield c.say('k2');yield .4;yield c.say('k3');yield 1.2;G.look={hero:new THREE.Vector3(0,40,150)};H.mood('stern');yield 1.1;G.look=null
},

*toll(c,G){
 const s=G.sim,p=s.p,B=G.stage.bossM,H=G.hero;p.x=0;p.z=116;p.vx=p.vz=0;p.face=0;G.snd.music(null);B.visible=true;B.position.set(0,12,142);B.rotation.y=0;G.bossFree=true;G.look={hero:()=>new THREE.Vector3(B.position.x,B.position.y+4,B.position.z)};H.mood('fear');c.shot([[2.6,32.2,111.4],[0,36,134]],[[2.0,31.6,112],[0,39,134]],9,{fov:[52,56]});yield .6;G.snd.play('ringbig');G.shake=.3;yield c.over(4.4,k=>{B.position.y=mix(10,32,ease(k));B.position.z=mix(148,135,ease(k))});G.snd.music('crown');yield c.say('t1');yield .3;c.close(()=>H,{side:.4,d:1.35,t:5,key:[1,.6,.3]});H.mood('stern');yield 1.1;c.shot([[1.1,31.4,113.2],[0,37.2,134]],[[.9,31.5,113.6],[0,37.4,134]],7,{fov:[44,40],dof:.2});yield c.say('t2');yield .5
 c.shot([[4.6,37.0,124.6],[0,38.4,134.6]],[[3.2,37.2,126.2],[0,38.5,134.6]],12,{fov:[42,36],dof:.3});yield c.say('t3');yield .4;c.close(()=>H,{side:-.42,d:1.3,t:5,key:[1,.6,.3]});H.mood('hurt');yield 1.0;yield c.say('t4');H.mood('angry');yield .5;G.look=null;G.bossFree=false;s.startBoss();G.snd.music('boss',{fade:.4});G.hint('boss0')
},

*confession(c,G){
 const s=G.sim,p=s.p,B=G.stage.bossM,H=G.hero,I=G.stage.spirit;p.vx=p.vz=0;G.bossFree=true;G.snd.music('quiet',{fade:1.2});G.slow=.25;yield .5;G.slow=1;const y0=B.position.y,x0=B.position.x,r0=atan2(sin(B.rotation.y),cos(B.rotation.y));c.shot([[p.x*.4+6,31.6,122],[0,33,134]],[[p.x*.4+5,31.4,123],[-5,32.4,138]],5,{fov:[46,44]});yield c.over(3.6,k=>{B.position.y=mix(y0,27.4,ease(k));B.position.z=mix(134,146,ease(k));B.position.x=mix(x0,-9.5,ease(k));B.rotation.y=mix(r0,-.5,ease(k));B.head.rotation.x=.12+.45*ease(k)});yield .3
 p.x=0;p.z=124;p.y=30;p.face=PI;p.ground='arena';s.star.mode='held';const t0=G.time;let iz=121.6,hug=0;G.spirit=dt=>{const a=clamp((G.time-t0)/2);G.stage.iri(true,{x:.13*hug,y:30,z:iz,face:-.10*hug,scale:.98,a});hug?I.move(dt,{hug,hold:0}):I.stand(dt,1,1)};G.spirit(.016)
 c.shot([[2.6,31.7,125.3],[0,31.2,122.6]],[[2.0,31.65,124.9],[0,31.25,122.4]],8,{fov:[38,35],dof:.5});yield 1.8;c.over2(()=>H,()=>I,{side:.36,k:0});yield c.say('q1');yield .4;yield c.say('q2');yield .3;c.close(()=>H,{side:-.42,d:1.35,t:7});yield c.say('q3');yield .5
 c.close(()=>I,{side:.42,d:1.5,to:.82,t:14,k:0});yield c.say('q4');yield .5;c.over2(()=>I,()=>H,{side:-.36});H.mood('awe');yield 1.0;yield c.say('q5');yield .4;c.close(()=>I,{side:-.40,d:1.45,to:.80,t:14,k:0});yield c.say('q6');yield .8;yield c.say('q7');yield .6;c.close(()=>H,{side:.38,d:1.3,to:.76,t:8,lead:.03,k:1.1});H.mood('grief');yield 1.4;yield c.say('q8');yield .15
 // she closes the distance
 c.shot([[2.8,31.45,123.2],[0,31.2,123.1]],[[2.1,31.45,123.6],[0,31.28,123.75]],7,{fov:[38,33],dof:.5});const st=s.star,h0=[st.x,st.y,st.z];st.mode='scene';yield c.over(1.7,k=>{iz=mix(121.6,123.62,ease(k));const e=ease(k*1.6);st.x=mix(h0[0],-1.15,e);st.y=mix(h0[1],32.05,e);st.z=mix(h0[2],122.9,e);if(k>.5)hug=ease((k-.5)/.5);G.pose={hold:0,hug}});hug=1;G.look={hero:new THREE.Vector3(.5,30.6,122),iri:new THREE.Vector3(-.5,30.9,126)};I.mood('soft');yield c.say('q9');yield .7;c.close(()=>H,{side:-.5,d:1.35,to:.84,t:9,k:.9});yield 1.0;G.look=null;yield c.over(1.2,k=>{hug=1-ease(k);iz=mix(123.62,122.6,ease(k));G.pose={hold:0,hug};const h=c.rel(.46,1.32,.30),e=ease(k);st.x=mix(-1.15,h[0],e);st.y=mix(32.05,h[1],e);st.z=mix(122.9,h[2],e)});hug=0;G.pose=null;st.mode='held';c.over2(()=>H,()=>I,{side:.34,back:.9,k:0});yield .3;yield c.say('q10');yield 1.6;st.mode='held';G.spirit=null;G.stage.iri(false);s.trig.push({id:'choice',x:0,z:142.5,r:3.2,scene:'choice',done:false});s.last='arena';s.lastPos=[0,124];G.hint(null)
},

*choice(c,G){
 const s=G.sim,p=s.p;p.x=0;p.z=143;p.vx=p.vz=0;p.face=0;const n=G.days();c.shot([[-1.3,31.7,137.8],[.4,40,152]],[[-1.0,31.5,138.6],[.4,39,152]],9,{fov:[56,52]});yield 1;G.choose(true);let pick=null;yield must(()=>{pick=G.picked;return !!pick});G.choose(false);c.skip=false
 const st=G.stage,wh=st.D.wheel;
 if(pick==='take'){c.shot([[0,31.3,138],[0,33,150]],[[0,31.3,140],[0,36,152]],6,{fov:[48,40]});G.snd.play('stitch');const disc=st.fx.disc();disc.position.set(wh.x,wh.y,wh.z);disc.scale.setScalar(42);st.lv.add(disc);yield c.over(4.5,k=>{p.z=mix(143,150,k);p.vz=1.4;disc.u.uK.value=k*k*3;LOOK.flash.value=k**5*1.3});p.vz=0;LOOK.fade.value=1;LOOK.fadeCol.value.setRGB(1,1,1);LOOK.flash.value=0;yield .8;yield c.over(.8,k=>LOOK.fadeCol.value.setRGB(1-k,1-k,1-k));G.next(5,'prologue',{dark:true});return}
 // ask the city
 const full=n===TOTAL-1;G.whole=0;p.face=PI;const H=G.hero;G.look={hero:new THREE.Vector3(0,20,60)};H.mood('stern');c.close(()=>H,{side:-.5,d:1.8,to:.8,t:11,fov:33});G.snd.music('quiet',{fade:.5});yield .7;yield c.say('a1');yield .5;yield c.say('a2');yield 1.0;c.shot([[1.6,32.6,147.6],[-4,18,60]],[[1.2,32.8,148.4],[-4,20,60]],6,{fov:[48,46]});yield 2.4
 const L=[],near=[...s.awake].length;const add=(x,y,z,t)=>{const a=random()*TAU,u=random()*2-1,q=Math.sqrt(1-u*u),r=5.2*Math.cbrt(.35+.65*random());L.push({x,y,z,t,tx:wh.x+cos(a)*q*r,ty:wh.y+u*r,tz:wh.z+sin(a)*q*r*.6})};for(let i=0;i<n;i++){const k=i/n,a=random()*TAU,d=i<near?12+random()*8:60+random()*230;add(sin(a)*d,i<near?30.6:-6+random()*34,132+cos(a)*d-(i<near?0:random()*60),i===0?0:1.2+k**.62*25)}
 const M=st.lampsM=st.fx.lamps(L);st.lv.add(M);let T=0;const beat=20;G.extra=dt=>{T+=dt;M.u.uL.value=T;let k=0;for(const l of L)if(T>l.t+1.5)k++;if(!G.whole)G.counter(min(n,k));if(T<27&&random()<dt*9)G.snd.play('catch',{v:.10,r:.8+random()*1.2})}
 G.snd.music('morning',{loop:false,fade:.6});c.shot([[0,33,128],[0,34,150]],[[-9,37,112],[0,40,150]],11,{fov:[46,60]});yield 6;yield c.say('a3');yield .7;const B=st.bossM;c.shot([[-4.4,33.2,137.4],[-9.0,33.6,145.4]],[[-5.0,33.1,138.2],[-9.0,33.7,145.4]],8,{fov:[46,40],dof:.25});yield c.say('a4');yield 1.4;yield c.say('a5');yield .6
 c.shot([[26,52,92],[0,44,150]],[[34,62,78],[0,40,150]],14,{fov:[56,50]});yield 6.5
 G.look=null;if(full){p.x=0;p.z=128;p.face=0;c.shot(()=>[c.rel(1.25,1.52,1.9),c.rel(.2,1.42,0)],()=>[c.rel(1.05,1.52,1.65),c.rel(.2,1.44,0)],8,{fov:[36,33],dof:.6});G.lit=G.lamp(H,-.5,[1,.72,.4]);yield c.say('a6');yield .4;c.close(()=>H,{side:.42,d:1.35,t:8,lead:.05});yield c.say('a7');yield .5;yield c.say('a8');yield .5;yield c.say('a9');yield .4;yield c.say('a10');yield .8}
 // sunrise, on the beat where the whole orchestra arrives
 const h=c.rel(.46,1.32,.3),F={x:h[0],y:h[1],z:h[2]};yield ()=>{const t=G.snd.musicTime();return c.skip||t<0&&T>40||t>50.6}
 c.shot([[-1.4,31.4,133.5],[0,43,150]],[[-1.4,31.4,133],[0,45,150]],4,{fov:[54,58]});yield c.over(2.6,k=>{const e=ease(k);G.sim.star.mode='scene';Object.assign(G.sim.star,{x:mix(F.x,wh.x,e),y:mix(F.y,wh.y,e),z:mix(F.z,wh.z,e)})});if(full){G.whole=1;G.counter(TOTAL);G.snd.play('kindle')}
 const disc=st.sunM=st.fx.disc();disc.position.set(wh.x,wh.y,wh.z);disc.scale.setScalar(46);st.lv.add(disc);const amt=full?1:.55+.4*n/TOTAL,star=G.sim.star;U.uSunCol.value.multiplyScalar(full?1.6:1.15);G.snd.play('open');G.snd.play('stone');G.shake=.35;star.free=1;star.big=400;star.open=true
 c.shot([[-1.4,31.4,133],[0,44,150]],[[-30,58,74],[0,38,150]],10,{fov:[58,56]});yield must(c.over(1.0,k=>{LOOK.flash.value=.55*sin(k*PI);disc.u.uK.value=k*2.4*amt}));let R=0;yield must(c.over(4.5,k=>{star.R=4+k*k*240;U.uDayAll.value=clamp((k-.55)/.45)}));U.uDayAll.value=1;star.open=false;star.big=0;G.starVis=0;M.visible=false
 const Ld=U.uLightDir.value;Ld.set(.12,.42,.9).normalize();st.gfx.bakeEnv();yield 2.5
 c.shot([[0,37,96],[0,33,150]],[[0,44,84],[0,34,150]],8,{fov:[60,54]});yield 5.5
 // the two of them, in the first morning
 const I=new Person('iri',{scale:.99});I.u.uStone.value=0;I.face=0;I.u.uIris.value.setRGB(.34,.14,.022);st.sister=I;st.gfx.scene.add(I.root);p.x=.42;p.z=118;p.y=30;p.face=PI;p.vz=0;I.root.position.set(-.42,30,118.05);I.root.rotation.y=PI;I.mood('awe');G.extra=dt=>{T+=dt;I.stand(dt,3,1);I.wake=1};G.pose={hold:0};G.showSun=1;const sun=new THREE.Vector3(0,60,-60);G.look={hero:sun,iri:sun}
 G.counter(null);c.shot([[1.9,31.5,114.2],[0,31.4,118]],[[1.4,31.5,114.6],[0,31.4,118]],10,{fov:[40,35],dof:.5});yield 2.0;if(!full){c.close(()=>I,{side:.42,d:1.4,k:2.8,key:[1,.86,.68]});yield c.say('s1');yield 1.2}
 G.look={hero:undefined,iri:undefined};c.close(()=>I,{side:-.42,d:1.45,to:.84,t:7,k:2.8,key:[1,.86,.68]});yield .5;yield c.say('z1');yield .4;c.close(()=>G.hero,{side:.42,d:1.35,t:4,k:2.8,key:[1,.86,.68]});G.hero.mood('glad');yield 1.7;I.mood('awe');G.look={hero:sun,iri:sun};c.shot([[0,32.3,122.8],[0,31.2,112]],[[0,31.8,122.0],[0,32.3,108]],22,{fov:[46,50],lin:true});yield .6;yield c.say('z2');yield 1.2
 let sw=0;const E=G.extra,V=[[U.uSunCol,[7.4,3.3,1.25]],[U.uAmbD,[.34,.36,.56]],[LOOK.fogDay,[.98,.52,.30]],[SKY.uDTop,[.10,.20,.52]],[SKY.uDHor,[1.5,.72,.32]],[LOOK.cloudDay,[1.1,.62,.44]]].map(([u,v])=>[u.value,u.value.clone(),new THREE.Color(...v)]);G.extra=dt=>{E(dt);sw+=dt;const a=ease(min(1,sw/13)),z=.13-a*(PI-.52);Ld.set(sin(z),mix(.44,.15,a)+.2*sin(a*PI),cos(z)).normalize();for(const [o,A,B] of V)o.copy(A).lerp(B,a);LOOK.far.value=mix(.00085,.0004,a)};yield 1.2;yield c.say('z3');yield 11.5;yield fadeTo(c,1,3,[1,.93,.82]);st.gfx.scene.remove(I.root);st.sister=null;G.look=null;LOOK.far.value=.00085;G.pose=null;G.extra=null;G.ending(full?'full':'part')
},
*end(c,G,n,ids=[]){
 const s=G.sim,p=s.p,st=s.star;p.vx=p.vz=0;const q=G.stage,sc=[.62,.70,.78,.86,.93][n];const t0=G.time;G.spirit=()=>{q.iri(true,{x:p.x+sin(p.face)*1.9,y:p.y,z:p.z+cos(p.face)*1.9,face:p.face+PI,scale:sc,a:clamp((G.time-t0)/1.2)});q.spirit.stand(.016,0,1)}
 st.free=1;st.open=true;st.big=20;s.emit('open');G.snd.play('gate',{v:.6});G.hero.mood('awe');q.spirit.mood('glad');c.over2(()=>G.hero,()=>q.spirit,{side:.4,back:1.5,t:5,fov:40,k:0});yield 1.7;if(ids.length){c.close(()=>q.spirit,{side:-.42,d:1.5,k:0});yield c.say(...ids);yield .6}else{c.close(()=>q.spirit,{side:-.42,d:1.6,k:0});yield 1.5}c.shot(()=>[c.rel(1.2,1.7,-3.2),c.rel(-.1,1.5,2)],()=>[c.rel(.9,2.5,-5.0),c.rel(-.1,1.9,2)],6,{fov:[44,50]});yield .6
 yield fadeTo(c,1,1.5,[1,.86,.62]);G.spirit=null;q.iri(false);st.big=0;st.free=0;st.open=false;yield c.over(.6,k=>LOOK.fadeCol.value.setRGB(1-k,.86*(1-k),.62*(1-k)));G.next(n+1)
},
*end1(c,G){yield* S.end(c,G,0,['e1a','e1b'])},*end2(c,G){yield* S.end(c,G,1)},*end3(c,G){yield* S.end(c,G,2)},*end4(c,G){yield* S.end(c,G,3)},*end5(c,G){yield* S.end(c,G,4)},
*arrive(c,G){LOOK.fade.value=1;const p=G.sim.p,L=G.sim.L,s=()=>c.rel(-1.0,2.3,-4.8);c.shot(()=>[c.rel(-9,8.5,-13),c.rel(2,4,26)],()=>[c.rel(-5.5,5,-8.5),c.rel(1,3,18)],9.5,{fov:[60,54]});G.card();yield fadeTo(c,0,1.4);yield .5;yield c.say('ch'+(G.sim.n+1));yield .3;c.shot(()=>[c.rel(-3.2,3.2,-6.6),c.rel(0,2.2,12)],()=>[s(),c.rel(0,1.9,9)],2.4,{fov:[56,56]});yield 1.7}
}
