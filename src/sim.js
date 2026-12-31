// Fixed-step simulation. No rendering in here, so the whole game can be played by a test.
import {levels} from './levels.js'
import {ECHOES} from './script.js'
export const dt=1/120
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t);return t*t*(3-2*t)}
const {sin,cos,hypot,abs,atan2,PI,exp}=Math
export const RADIUS=15.5
const G=23.5,RUN=7.4,JUMP=9.35
export function heightOn(q,x,z){
 let y=q.y;if(q.h)for(const [a,b,r,h] of q.h){const d=((x-q.x-a)**2+(z-q.z-b)**2)/(r*r);if(d<1)y+=h*(1-d)*(1-d)}
 return y
}
export const archOf=(q,t)=>(q.arch||0)*4*t*(1-t)
/** Height of a platform under a point, or null */
export function under(q,x,z,pad=.12){
 if(q.a){
  const dx=q.b[0]-q.a[0],dz=q.b[2]-q.a[2],L=hypot(dx,dz),t=((x-q.a[0])*dx+(z-q.a[2])*dz)/(L*L),s=abs((x-q.a[0])*dz-(z-q.a[2])*dx)/L
  if(t<-pad/L||t>1+pad/L||s>q.w/2+pad)return null
  return mix(q.a[1],q.b[1],clamp(t))+archOf(q,clamp(t))
 }
 if(q.r)return hypot(x-q.x,z-q.z)<q.r+pad?heightOn(q,x,z):null
 return abs(x-q.x)<q.w/2+pad&&abs(z-q.z)<q.l/2+pad?heightOn(q,x,z):null
}
const SOLID={tree:.55,lamp:.22,column:.62,statue:.95,crates:1,barrels:1.1,fountain:1.9,cradle:.75,anvil:.8,brazier:.5,crucible:1.5,candles:.42,rocks:1.3,clock:.5,lectern:.6,chimney:2.6,bench:.6,table:.75,deskset:.9,kiterack:.5}
const BOX={stall:[3,1.9],shelf:[2.4,.8],house:[1,1],bellrack:[4.4,.9],pew:[4.4,1.2]}
export function blockers(L){
 const out=[]
 for(const [k,x,z,o={}] of L.props){
  if(typeof z!=='number'||typeof o==='number')continue
  if(SOLID[k])out.push({x,z,r:SOLID[k]*(k==='tree'?(o.s||1)*1.3:1),h:k==='cradle'?1.3:9})
  if(BOX[k]){const [w,l]=k==='house'?[o.w,o.w*.8]:BOX[k];out.push({x,z,w,l,ry:o.ry||0,h:9})}
  if(k==='arch')for(const s of [-1,1])out.push({x:x+s*o.r,z,r:.55,h:9})
  if(k==='organ')out.push({x:x-6,z,w:7,l:2,ry:0,h:12},{x:x+6,z,w:7,l:2,ry:0,h:12})
 }
 for(const q of L.people)out.push({x:q.x,z:q.z,r:.42,h:2,person:q.id})
 return out
}
export class Sim{
 constructor(n=0,save={}){this.time=0;this.falls=save.falls||0;this.clock=save.clock||0;this.awake=new Set(save.awake||[]);this.echoes=new Set(save.echoes||[]);this.hasGlide=n>0||!!save.glide;this.events=[];this.load(n,save.at)}
 /** the people you wake give something back */
 get maxHp(){return this.awake.has('sela')?4:3}
 get eyeOpen(){return this.easy?3.4:this.awake.has('orin')?2.5:1.95}
 get lightFor(){return this.easy?1e9:12+this.echoes.size}
 emit(type,o={}){this.events.push({type,...o})}
 load(n,at){
  const L=this.L=levels[n];this.n=n;this.plats=L.plats.map(q=>({...q,ox:q.x,oy:q.y,oz:q.z,ph:0}))
  if(L.path)for(const [x,z0,z1,w] of L.path)this.plats.push({t:'path',id:'path',a:[x,L.plats.find(q=>q.id==='nave').y,z0],b:[x,L.plats.find(q=>q.id==='out').y,z1],w})
  this.walls=blockers(L);this.people=L.people.map(q=>({...q,y:this.top(q.x,q.z)}));this.eyes=(L.eyes||[]).map(e=>({...e,y:this.top(e.x,e.z)+e.up,dead:false,t:-1,cd:1}));this.bells=(L.bells||[]).map(b=>({...b,y:this.top(b.x,b.z,-1)+b.up,rung:false,t:-9}))
  this.wraiths=(L.wraiths||[]).map(w=>({...w,hx:w.x,hz:w.z,y:0,hp:1,on:!w.late,seen:0}));this.dishes=(L.dishes||[]).map(d=>({...d,y:this.top(d.x,d.z,-1)+1.75}));this.spots=(L.echoes||[]).map(e=>({...e,y:this.top(e.x,e.z)}));this.echo=null;this.gates=(L.gates||[]).map(g=>({...g,open:false,y:this.top(g.x,g.z)}));this.trig=L.triggers.map(t=>({...t,done:false}))
  this.done=new Set();this.star={cx:0,cy:-99,cz:0,dish:null,x:0,y:-99,z:0,mode:n===0?'none':'held',open:false,R:0,light:1,wait:0,v:0};this.blind=false;this.lock=false
  this.boss=null;const s=L.spawn;this.p={x:s[0],y:this.top(s[0],s[1]),z:s[1],vx:0,vy:0,vz:0,face:s[2]||0,ground:L.plats[0].id,gait:0,glide:false,ride:null,lean:0}
  this.last=L.plats[0].id;this.lastPos=[s[0],s[1]];this.hp=this.maxHp;this.coyote=0;this.buffer=0;this.boost=0;this.cool=0;this.inv=1;this.flash=0;this.air=0
  if(at&&at.id&&this.plats.find(q=>q.id===at.id)){this.last=at.id;this.lastPos=at.pos;(at.done||[]).forEach(d=>{this.done.add(d);const t=this.trig.find(t=>t.id===d);if(t)t.done=true;const e=this.eyes.find(e=>e.id===d);if(e)e.dead=true;const b=this.bells.find(e=>e.id===d);if(b)b.rung=true});if(n===0&&this.done.has('wake'))this.star.mode='held';if(this.done.has('ledger')&&!this.done.has('openme'))this.enterDark();this.respawn(true)}
  this.checkGates(true)
 }
 save(){return {n:this.n,falls:this.falls,clock:this.clock,awake:[...this.awake],echoes:[...this.echoes],glide:this.hasGlide,at:{id:this.last,pos:this.lastPos,done:[...this.done]}}}
 top(x,z){let y=null;for(const q of this.plats||this.L.plats){if(q.t==='ice')continue;const h=under(q,x,z,1.4);if(h!==null&&(y===null||h>y))y=h}return y??0}
 day(x,y,z,m=.55){const s=this.star;return s.R-hypot(x-s.cx,y-s.cy,z-s.cz)>m}
 solid(q,x,y,z){return q.when==='day'&&q.t==='bridge'?this.day(x,y,z):q.when==='night'?!this.day(x,y,z,-.2):true}
 floor(x,z,y0,y1){ // highest surface crossed going from y0 down to y1
  let best=null,h=-1e9;for(const q of this.plats){const y=under(q,x,z);if(y===null||y<y1-.001||y>y0+.32)continue;if(y>h&&this.solid(q,x,y,z)){h=y;best=q}}return best&&{q:best,y:h}
 }
 // ---- the star
 toggle(){
  const s=this.star;if(s.mode==='none'||s.mode==='rail')return
  if(this.blind){this.emit('blind');return}
  if(s.open){s.open=false;this.emit('close');return}
  if(s.light<.12){this.emit('dim');return}
  s.open=true;s.wait=.45;this.emit('open')
  for(const e of this.eyes)if(!e.dead&&e.t>=1.05&&e.t<this.eyeOpen&&hypot(e.x-s.x,e.z-s.z)<e.range+3)this.breakEye(e)
 }
 breakEye(e){e.dead=true;e.t=-1;this.done.add(e.id);this.hp=Math.min(this.maxHp,this.hp+1);this.inv=1;this.emit('eyebreak',{x:e.x,y:e.y,z:e.z,id:e.id});this.checkGates()}
 aim(yaw){
  const p=this.p;let best=null,bs=1e9
  const c=[...this.bells.filter(b=>!b.rung).map(b=>({x:b.x,y:b.y-.6,z:b.z,bell:b})),...this.eyes.filter(e=>!e.dead).map(e=>({x:e.x,y:e.y,z:e.z,eye:e}))]
  for(const d of this.dishes)c.push({x:d.x,y:d.y,z:d.z,dish:d})
  if(this.boss?.phase===2&&this.boss.on)c.push({x:this.boss.x,y:this.boss.y+6.2,z:this.boss.z,heart:1})
  for(const a of c){const d=hypot(a.x-p.x,a.z-p.z);if(d>30)continue;let w=atan2(a.x-p.x,a.z-p.z)-yaw;w=abs(atan2(sin(w),cos(w)));if(w>.62&&d>7)continue;const s=d*(1+w*2.4);if(s<bs){bs=s;best=a}}
  return best
 }
 throwStar(yaw){
  const s=this.star,p=this.p;if(s.mode==='away'||s.mode==='fly'){s.mode='back';this.emit('recall');return}
  if(s.mode!=='held'||this.blind){if(this.blind)this.emit('blind');return}
  if(s.light<.12){this.emit('dim');return}
  const a=this.aim(yaw);let to;if(a)to=[a.x,a.y,a.z];else{const d=17,x=p.x+sin(yaw)*d,z=p.z+cos(yaw)*d;to=[x,Math.max(p.y+1.8,this.top(x,z)+1.8<p.y+6?this.top(x,z)+1.8:p.y+1.8),z]}
  s.mode='fly';s.to=to;s.hit=a;s.wait=.5;this.emit('throw')
 }
 land(){
  const s=this.star,a=s.hit;s.mode='away';if(!s.open){s.open=true;this.emit('open',{far:1})}
  if(a?.bell&&!a.bell.rung){a.bell.rung=true;a.bell.t=this.time;this.done.add(a.bell.id);this.emit('ring',{x:a.x,y:a.y,z:a.z,big:a.bell.big,id:a.bell.id});this.checkGates()}
  if(a?.eye&&!a.eye.dead){if(a.eye.t>=.9||a.eye.t<0)this.breakEye(a.eye);else this.emit('clink')}
  if(a?.heart&&this.boss)this.bossHeart()
  if(a?.dish){s.dish=a.dish;s.R=0;this.emit('dish',{id:a.dish.id,x:a.x,y:a.y,z:a.z})}
 }
 checkGates(quiet){for(const g of this.gates)if(!g.open&&g.until.every(k=>this.done.has(k))){g.open=true;if(!quiet)this.emit('gate',{x:g.x,y:g.y,z:g.z})}}
 enterDark(){this.blind=true;this.star.open=false;for(const w of this.wraiths)if(w.late)w.on=true}
 leaveDark(){this.blind=false;this.star.light=1;for(const w of this.wraiths)w.on=false}
 // ---- interaction
 near(){
  const p=this.p,s=this.star;if(p.ride||this.lock)return null
  for(const q of this.people)if(!this.awake.has(q.id)&&(!q.late||this.done.has('bossdone'))&&hypot(q.x-p.x,q.z-p.z)<2.5&&abs(q.y-p.y)<1.6)return s.mode==='held'&&!this.blind?{k:'kindle',id:q.id,q}:null
  for(const r of this.L.rails||[])if(hypot(r.at[0]-p.x,r.at[2]-p.z)<2.6&&abs(r.at[1]-p.y)<1.2&&s.mode==='held')return {k:'stitch',r}
  return null
 }
 use(){
  const a=this.near();if(!a)return
  if(a.k==='kindle'){this.awake.add(a.id);this.done.add(a.id);if(a.id==='nima')this.hasGlide=true;const s=this.star;if(!s.open){s.open=true;this.emit('open')}s.light=1;this.hp=this.maxHp;const q=a.q,p=this.p;p.face=atan2(q.x-p.x,q.z-p.z);p.vx=p.vz=0;this.mark();this.emit('kindle',{id:a.id,x:q.x,y:q.y,z:q.z})}
  if(a.k==='stitch'){const s=this.star;s.mode='rail';s.open=false;s.x=a.r.at[0];s.y=a.r.at[1]+2;s.z=a.r.at[2];this.p.ride={r:a.r,t:-2.1,s:0,len:0,v:6};this.p.vx=this.p.vz=0;this.emit('stitch',{r:a.r})}
 }
 mark(){this.lastPos=[this.p.x,this.p.z]}
 curve(r,u){ // Catmull-Rom through the rail
  const P=r.pts,n=P.length-1,f=clamp(u)*n,i=Math.min(n-1,f|0),t=f-i,g=k=>P[clamp(k,0,n)],a=g(i-1),b=g(i),c=g(i+1),d=g(i+2)
  return [0,1,2].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t))
 }
 hurt(dx=0,dz=0){
  if(this.inv>0||this.boost>0||this.lock)return;if(!this.easy)this.hp--;this.inv=1.5;this.flash=.4;this.p.vx+=dx*7;this.p.vz+=dz*7;this.emit('hurt')
  if(this.hp<=0){this.falls++;this.respawn();this.emit('down')}
 }
 respawn(quiet){
  const q=this.plats.find(a=>a.id===this.last),p=this.p,s=this.star;let [x,z]=this.lastPos;let y=under(q,x,z,0);if(y===null){x=q.x;z=q.z;y=heightOn(q,x,z)}
  Object.assign(p,{x,y,z,vx:0,vy:0,vz:0,ground:q.id,ride:null,glide:false});this.hp=this.maxHp;s.dish=null;this.endEcho();this.inv=1.6;this.boost=0;if(s.mode!=='none')s.mode='held';s.open=false;s.light=1;s.R=0
  for(const e of this.eyes){e.t=-1;e.cd=1.2}for(const w of this.wraiths){w.x=w.hx;w.z=w.hz;w.hp=1;if(w.dead&&!w.spawned)w.dead=false}
  if(this.boss){this.boss.ring=[];this.boss.strikes=[];this.boss.next=2;this.wraiths=this.wraiths.filter(w=>!w.spawned)}
  if(!quiet)this.emit('respawn')
 }
 step(i={}){
  this.time+=dt;const p=this.p,s=this.star;this.flash=Math.max(0,this.flash-dt);if(!this.lock)this.clock+=dt
  if(this.lock)i={yaw:i.yaw}
  if(i.pulse)this.toggle();if(i.toss)this.throwStar(i.yaw||0);if(i.use)this.use()
  this.stepStar(i);this.stepPlats();
  if(p.ride)this.stepRide(i);else this.stepBody(i)
  if(!this.echo)this.stepFoes();if(this.boss)this.stepBoss();this.stepEcho()
  for(const t of this.trig)if(!t.done&&!this.lock&&!p.ride&&hypot(p.x-t.x,p.z-t.z)<t.r&&(!t.need||this.done.has(t.need))&&abs(p.y-this.top(t.x,t.z))<5&&p.ground){t.done=true;this.done.add(t.id);this.mark();this.emit(t.scene?'scene':'say',{id:t.scene||t.say})}
 }
 /** Open the star on a gold ring and the day plays back. The light holds until it is over. */
 stepEcho(){
  const s=this.star,p=this.p,E=this.echo
  if(E){E.t+=dt;this.inv=Math.max(this.inv,.6);if(E.t>E.dur||!s.open||s.mode!=='held')this.endEcho();return}
  if(!s.open||s.mode!=='held'||s.R<6||!p.ground||this.lock||p.ride||this.boss?.on||this.blind)return
  for(const q of this.spots)if(!this.echoes.has(q.id)&&hypot(q.x-p.x,q.z-p.z)<3.6&&abs(q.y-p.y)<1.5){this.echoes.add(q.id);this.done.add(q.id);this.hp=this.maxHp;s.light=1;s.free=1;this.echo={id:q.id,q,t:0,dur:ECHOES[q.id].lines.length*3};for(const e of this.eyes)if(e.t>0)e.t=-1;this.mark();this.emit('echo',{id:q.id,x:q.x,y:q.y,z:q.z});return}
 }
 endEcho(){if(!this.echo)return;const id=this.echo.id;this.echo=null;this.star.free=0;this.star.light=1;this.emit('echoend',{id})}
 stepStar(i){
  const s=this.star,p=this.p,hx=p.x+cos(p.face)*-.46+sin(p.face)*.30,hz=p.z-sin(p.face)*-.46+cos(p.face)*.30,hy=p.y+1.32+.05*sin(this.time*2.2)
  if(s.mode==='held'){const k=1-exp(-dt*15);if(hypot(s.x-hx,s.y-hy,s.z-hz)>6){s.x=hx;s.y=hy;s.z=hz}s.x+=(hx-s.x)*k;s.y+=(hy-s.y)*k;s.z+=(hz-s.z)*k}
  if(s.mode==='fly'||s.mode==='back'){
   const to=s.mode==='fly'?s.to:[hx,hy,hz],dx=to[0]-s.x,dy=to[1]-s.y,dz=to[2]-s.z,d=hypot(dx,dy,dz),v=(s.mode==='fly'?36:46)*dt
   if(d<=v+.05){s.x=to[0];s.y=to[1];s.z=to[2];if(s.mode==='fly')this.land();else{s.mode='held';this.emit('catch')}}else{s.x+=dx/d*v;s.y+=dy/d*v;s.z+=dz/d*v}
  }
  if(s.mode==='away'&&hypot(s.x-p.x,s.z-p.z)>44){s.mode='back';this.emit('recall')}
  if(s.dish&&(s.mode!=='away'||this.p.ground===s.dish.end)){if(s.mode==='away'){s.mode='back';this.emit('recall')}s.dish=null;s.R=0}
  if(s.dish)[s.cx,s.cy,s.cz]=s.dish.to;else{s.cx=s.x;s.cy=s.y;s.cz=s.z}
  if(s.open){s.light-=dt/(s.free||s.dish?1e9:this.lightFor);if(s.light<=0){s.light=0;s.open=false;this.emit('close',{empty:1});if(s.mode==='away')s.mode='back'}s.wait=.35}
  else if(s.mode!=='none'){s.wait-=dt;if(s.wait<=0)s.light=Math.min(1,s.light+dt/(this.awake.has('ilse')?1.5:3))}
  const T=s.open?(s.big||s.dish?.r||RADIUS):0;s.R=s.R<T?Math.min(T,s.R+dt*(s.big?15:30)):Math.max(T,s.R-dt*38)
 }
 stepPlats(){
  const p=this.p
  for(const q of this.plats)if(q.t==='mover'){
   if(q.when!=='day'||this.star.R>1&&this.day(q.x,q.y,q.z,-9))q.ph+=dt/q.period
   const k=.5-.5*cos(q.ph*2*PI),x=mix(q.ox,q.to[0],k),y=mix(q.oy,q.to[1],k),z=mix(q.oz,q.to[2],k)
   if(p.ground===q.id){p.x+=x-q.x;p.y+=y-q.y;p.z+=z-q.z}q.x=x;q.y=y;q.z=z
  }
 }
 stepRide(i){
  const p=this.p,R=p.ride,s=this.star;R.t+=dt
  if(!R.len){let a=this.curve(R.r,0);for(let k=1;k<=80;k++){const b=this.curve(R.r,k/80);R.len+=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);a=b}}
  if(R.t<0){const a=this.curve(R.r,0),k=ease((R.t+.8)/.8);if(R.t>-.8){p.x=mix(p.x,a[0],k*.08);p.y=mix(p.y,a[1]-1.35,k*.08);p.z=mix(p.z,a[2],k*.08)}p.ground=null;p.vy=0;return}
  const u=R.s/R.len,a=this.curve(R.r,u),b=this.curve(R.r,u+.012),dy=b[1]-a[1],h=hypot(b[0]-a[0],b[2]-a[2])||.001
  R.v=mix(R.v,clamp(17-dy/h*9,12,25),dt*1.5);R.s+=R.v*dt
  p.face=atan2(b[0]-a[0],b[2]-a[2]);p.lean=mix(p.lean,clamp(i.x||0,-1,1),dt*5);const sx=cos(p.face)*p.lean*1.1,sz=-sin(p.face)*p.lean*1.1
  p.x=a[0]+sx;p.y=a[1]-1.35+abs(p.lean)*.25;p.z=a[2]+sz;p.vx=sin(p.face)*R.v;p.vz=cos(p.face)*R.v;p.vy=0
  s.x=b[0];s.y=b[1]+.1;s.z=b[2]
  if(u>=1){p.ride=null;p.lean=0;s.mode='held';p.vx*=.3;p.vz*=.3;p.vy=1;this.last=R.r.to;const q=this.plats.find(a=>a.id===R.r.to);this.lastPos=[q.x,q.z];this.emit('rideend')}
 }
 stepBody(i){
  const p=this.p,yaw=i.yaw||0,ix=i.x||0,iz=i.z||0,f=Math.max(1,hypot(ix,iz)),x=(ix*cos(yaw)*-1+iz*sin(yaw))/f,z=(iz*cos(yaw)+ix*sin(yaw))/f
  this.inv-=dt;this.cool-=dt;this.boost-=dt;const on=!!p.ground
  if(on)this.coyote=.12
  if(i.jump)this.buffer=.14
  if(this.buffer>0&&this.coyote>0){p.vy=JUMP;p.ground=null;this.coyote=this.buffer=0;this.emit('jump')}
  this.buffer-=dt;this.coyote-=dt
  const mv=hypot(x,z)
  if(mv>.05&&this.boost<=0){let a=atan2(x,z)-p.face;a=atan2(sin(a),cos(a));p.face+=a*(1-exp(-dt*(p.glide?5:14)))}
  if(i.dash&&this.cool<=0){if(mv>.05)p.face=atan2(x,z);this.boost=.2;this.cool=.85;this.inv=Math.max(this.inv,.28);p.glide=false;this.emit('dash')}
  let wind=null;for(const w of this.L.winds||[])if(hypot(p.x-w.x,p.z-w.z)<w.r&&p.y>w.y&&p.y<w.y+w.h)wind=w
  if(this.boost>0){p.vx=sin(p.face)*21;p.vz=cos(p.face)*21;p.vy=0}
  else{
   const was=p.glide;p.glide=this.hasGlide&&!p.ground&&!!i.hold&&(p.vy<1.5||wind)&&this.air>.12
   if(p.glide&&!was)this.emit('glide')
   const k=on?1-exp(-dt*16):1-exp(-dt*(p.glide?2.6:8)),v=p.glide?9.2:RUN
   p.vx=mix(p.vx,x*v,k);p.vz=mix(p.vz,z*v,k)
   p.vy-=dt*G*(p.vy<0&&!p.glide?1.12:1);if(!i.hold&&p.vy>4&&this.air>.05&&!wind)p.vy-=dt*20
   if(p.glide){p.vy=Math.max(p.vy,-2.1);if(wind)p.vy=Math.min(p.vy+dt*52,9.5)}
  }
  p.x+=p.vx*dt;p.z+=p.vz*dt;this.collide()
  const y0=p.y;p.y+=p.vy*dt;let g=null
  if(p.vy<=.01){const c=this.floor(p.x,p.z,on?y0+.42:y0,on?p.y-.42:p.y);if(c)g=c}
  if(g){
   if(!on&&p.vy<-3)this.emit('land',{v:-p.vy});p.y=g.y;p.vy=0;p.ground=g.q.id;p.glide=false;this.air=0
   const q=g.q;if(q.t==='isle'){const n=q.r?hypot(p.x-q.x,p.z-q.z)<q.r-1.4:abs(p.x-q.x)<q.w/2-1.3&&abs(p.z-q.z)<q.l/2-1.3;if(n&&(q.id!==this.last)){this.last=q.id;this.mark();this.emit('check',{id:q.id})}}
  }else{if(on){const q=this.plats.find(a=>a.id===p.ground);if(q&&q.when&&q.t!=='mover')this.emit('drop')}p.ground=null;this.air+=dt}
  p.gait+=hypot(p.vx,p.vz)*dt
  const base=this.plats.find(a=>a.id===this.last);if(p.y<(base.y??base.a[1])-(this.L.look.water?1.8:15)){this.falls++;this.respawn();this.emit('fell')}
 }
 collide(){
  const p=this.p
  for(const o of this.walls){
   if(o.person&&o.person==='maren'&&!this.done.has('bossdone'))continue
   if(o.w){const c=cos(o.ry),s=sin(o.ry),dx=p.x-o.x,dz=p.z-o.z;let u=dx*c-dz*s,v=dx*s+dz*c;const a=o.w/2+.36,b=o.l/2+.36;if(abs(u)<a&&abs(v)<b){if(a-abs(u)<b-abs(v))u=Math.sign(u)*a;else v=Math.sign(v)*b;p.x=o.x+u*c+v*s;p.z=o.z-u*s+v*c}continue}
   const d=hypot(p.x-o.x,p.z-o.z),r=o.r+.36;if(d<r&&d>1e-4){const y=this.top(o.x,o.z);if(p.y>y+o.h||p.y<y-3)continue;p.x=o.x+(p.x-o.x)/d*r;p.z=o.z+(p.z-o.z)/d*r}
  }
  for(const g of this.gates)if(!g.open&&abs(p.x-g.x)<g.w/2+3&&abs(p.z-g.z)<.6)p.z=g.z+(p.z<g.z?-.6:.6)
  if(this.boss?.on){const b=this.boss,d=hypot(p.x-b.x,p.z-b.z);if(d>b.r){p.x=b.x+(p.x-b.x)/d*b.r;p.z=b.z+(p.z-b.z)/d*b.r}if(d<3.4){p.x=b.x+(p.x-b.x)/d*3.4;p.z=b.z+(p.z-b.z)/d*3.4}}
 }
 stepFoes(){
  const p=this.p,s=this.star
  for(const e of this.eyes){
   if(e.dead)continue;const d=hypot(p.x-e.x,p.z-e.z);e.cd-=dt
   if(e.t<0){if(d<e.range&&abs(p.y-this.top(e.x,e.z))<4&&e.cd<=0&&!this.lock&&!p.ride){e.t=0;this.emit('eyestart',{id:e.id})}}
   else{const w=e.t;e.t+=dt;if(d>e.range+4){e.t=-1;e.cd=.6;continue}if(w<1.05&&e.t>=1.05)this.emit('eyewhite',{x:e.x,y:e.y,z:e.z});if(e.t>=this.eyeOpen){e.t=-1;e.cd=1.1;this.emit('eyefire',{x:e.x,y:e.y,z:e.z});this.hurt((p.x-e.x)/d*.6,(p.z-e.z)/d*.6)}}
  }
  for(const w of this.wraiths){
   if(w.dead||!w.on)continue;const dx=p.x-w.x,dz=p.z-w.z,d=hypot(dx,dz)||1,y=this.top(w.x,w.z);w.y=mix(w.y||y,p.y>y-2&&d<14?Math.max(y,p.y):y,dt*2)
   if(this.day(w.x,w.y+1,w.z,.2)){w.hp-=dt/.45;if(w.hp<=0){w.dead=true;this.emit('burn',{x:w.x,y:w.y+1.2,z:w.z})}continue}
   w.hp=Math.min(1,w.hp+dt);const r=w.late?26:w.spawned?60:11.5
   if(d<r&&!this.lock&&!p.ride&&abs(p.y-w.y)<5){if(!w.seen){w.seen=1;this.emit('wraith',{x:w.x,y:w.y,z:w.z})}const v=(w.late?4.3:3.7)*(this.awake.has('ama')&&!w.late?.5:1)*dt;w.x+=dx/d*v;w.z+=dz/d*v;if(d<1.05&&abs(p.y-w.y)<1.5){if(this.boost>0){w.hp=0;w.dead=true;this.emit('burn',{x:w.x,y:w.y+1.2,z:w.z})}else this.hurt(dx/d,dz/d)}}
   else{const hx=w.hx-w.x+sin(this.time*.5+w.hx)*2,hz=w.hz-w.z+cos(this.time*.4+w.hz)*2;w.x+=hx*dt*.5;w.z+=hz*dt*.5}
  }
 }
 // ---- the Tollkeeper
 startBoss(){const b=this.L.boss;this.boss={on:true,x:b.x,z:b.z,y:30,r:b.r,phase:0,t:0,next:4.2,ring:[],strikes:[],white:-1,lodged:0,chains:[-.9,.9,PI].map((a,i)=>({x:b.x+sin(a+PI)*14,z:b.z+cos(a+PI)*14,cut:false,i}))};this.last='arena';this.lastPos=[0,115];this.emit('boss')}
 chainOpen(c){const b=this.boss;if(c.cut||c.i!==b.phase)return false;return b.phase===0?this.day(c.x,b.y+1.4,c.z,.3):b.phase===1?!this.day(c.x,b.y+1.4,c.z,-.5):b.lodged>0}
 bossHeart(){const b=this.boss;if(b.white>0&&b.phase===2){b.lodged=7;b.white=-1;this.star.light=1;this.emit('heart')}else{this.star.mode='back';this.emit('clink')}}
 stepBoss(){
  const b=this.boss,p=this.p;if(!b.on||this.lock)return;b.t+=dt;b.lodged-=dt
  if(b.phase===2&&b.lodged<=0){const c=b.t%4.6;const w=c>2.4&&c<4.1;if(w&&b.white<=0)this.emit('eyewhite',{x:b.x,y:b.y+6.2,z:b.z});b.white=w?1:-1}
  b.next-=dt;if(b.next<=0){const k=b.phase;b.n=(b.n||0)+1;if(b.n%2)b.ring.push({r:3});else b.strikes.push({x:p.x+p.vx*.35,z:p.z+p.vz*.35,t:0});if(k===2&&b.n%2===0)b.strikes.push({x:p.x-p.vx*.5+sin(b.t*9)*4,z:p.z-p.vz*.5+cos(b.t*9)*4,t:-.3});b.next=[2.3,1.95,1.7][k];this.emit(b.n%2?'ring1':'strike')}
  for(const r of b.ring){r.r+=dt*8.4;if(abs(hypot(p.x-b.x,p.z-b.z)-r.r)<.42&&p.y<b.y+.75)this.hurt()}b.ring=b.ring.filter(r=>r.r<b.r+3)
  for(const s of b.strikes){const w=s.t;s.t+=dt;if(w<1.15&&s.t>=1.15){this.emit('boom',{x:s.x,y:b.y,z:s.z});if(hypot(p.x-s.x,p.z-s.z)<2.15&&p.y<b.y+2.4)this.hurt()}}b.strikes=b.strikes.filter(s=>s.t<1.7)
  if(b.phase>0&&(b.wt=(b.wt||5)-dt)<=0){b.wt=9;if(this.wraiths.filter(w=>w.spawned&&!w.dead).length<2){const a=b.t*1.7;this.wraiths.push({x:b.x+sin(a)*18,z:b.z+cos(a)*18,hx:b.x,hz:b.z+10,y:b.y,hp:1,on:true,spawned:true,seen:0})}}
  if(this.boost>0)for(const c of b.chains)if(this.chainOpen(c)&&hypot(p.x-c.x,p.z-c.z)<1.9){c.cut=true;b.phase++;b.lodged=0;b.next=2.8;b.ring=[];b.strikes=[];this.hp=this.maxHp;this.inv=1.5;if(this.star.mode==='away')this.star.mode='back';this.emit('chain',{x:c.x,y:b.y+1.4,z:c.z,n:b.phase});if(b.phase===3){b.on=false;this.done.add('bossdone');for(const w of this.wraiths)w.dead=true;this.emit('scene',{id:'confession'})}}
 }
 goal(){ // where the guide light points
  const p=this.p,L=this.L;if(p.ride)return null
  if(this.boss?.on){const c=this.boss.chains[this.boss.phase];return this.boss.phase===2&&this.boss.lodged<=0?{x:this.boss.x,y:this.boss.y+6.2,z:this.boss.z,k:'heart'}:c&&{x:c.x,y:this.boss.y+1.6,z:c.z,k:'chain'}}
  const e1=this.spots.find(q=>q.id==='ec1');if(e1&&this.done.has('wake')&&!this.echoes.has('ec1')&&p.z<15)return {x:e1.x,y:e1.y+1.8,z:e1.z,k:'echo'}
  for(const d of this.dishes)if(this.star.mode==='held'&&this.last===d.on)return {x:d.x,y:d.y,z:d.z,k:'dish'}
  for(const g of this.gates)if(!g.open&&p.z>g.z-34&&p.z<g.z){const b=[...this.eyes,...this.bells].filter(b=>g.until.includes(b.id)&&!this.done.has(b.id)).sort((a,b)=>hypot(a.x-p.x,a.z-p.z)-hypot(b.x-p.x,b.z-p.z))[0];if(b)return {x:b.x,y:b.y,z:b.z,k:'gate'}}
  const e=this.eyes.find(e=>!e.dead&&hypot(e.x-p.x,e.z-p.z)<e.range);if(e)return {x:e.x,y:e.y,z:e.z,k:'eye'}
  const need=this.people.find(q=>q.need&&!this.awake.has(q.id)&&(!q.late||this.done.has('bossdone')));if(need&&this.last===this.owner(need))return {x:need.x,y:need.y+2.2,z:need.z,k:'person'}
  for(const t of this.trig)if(!t.done&&t.scene){const r=(L.rails||[]).find(r=>r.at[2]>p.z-14&&hypot(r.at[0]-t.x,r.at[2]-t.z)<hypot(p.x-t.x,p.z-t.z)&&p.z<r.at[2]+4);if(t.id==='exit'&&r)return {x:r.at[0],y:r.at[1]+2.4,z:r.at[2],k:'cradle'};return {x:t.x,y:this.top(t.x,t.z)+1.8,z:t.z,k:'go'}}
  return null
 }
 owner(q){const o=this.plats.find(a=>a.t==='isle'&&under(a,q.x,q.z)!==null);return o?.id}
}
