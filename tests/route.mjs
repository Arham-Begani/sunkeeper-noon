// Plays the whole campaign through the same inputs a player has. No teleporting, no writing to state except scene locks.
import {Sim,dt} from '../src/sim.js'
import {levels} from '../src/levels.js'
import {PEOPLE} from '../src/script.js'
const {hypot,atan2,sin,cos,PI,abs}=Math
export class Bot{
 constructor(n,save,rec){this.s=new Sim(n,save);this.rec=rec;this.log=[];this.s.lock=false}
 fail(m){const p=this.s.p;throw Error(`${this.s.L.name}: ${m} at ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)} on ${p.ground} hp ${this.s.hp} falls ${this.s.falls} [${this.log.slice(-8).join(' ')}] ${this.note||''}`)}
 step(i={}){const s=this.s;s.step(i);this.rec?.(i);for(const e of s.events){this.log.push(e.type+(e.id?':'+e.id:''));if(e.type==='scene')this.scene(e.id)}s.events.length=0;s.lock=false}
 scene(id){const s=this.s;if(id==='wake')s.star.mode='held';if(id==='ledger')s.enterDark();if(id==='openme')s.leaveDark();if(id==='toll')s.startBoss();if(id.startsWith('end'))this.out=true;if(id==='confession')s.trig.push({id:'choice',x:0,z:142.5,r:3.2,scene:'choice',done:false});if(id==='choice')this.out=true}
 wait(t,i={}){for(let k=0;k<t/dt;k++)this.step(i)}
 yaw(x,z){return atan2(x-this.s.p.x,z-this.s.p.z)}
 /** steer to a point; o.jump(p) may ask for a jump, o.dash for a dash, o.hold glides */
 go(X,Z,{r=.9,t=14,jump,dash,hold,open,air,nog}={}){const s=this.s;for(let k=0;k<t/dt;k++){const p=s.p;if(this.out)return;const x=typeof X==='function'?X():X,z=typeof Z==='function'?Z():Z;if(hypot(p.x-x,p.z-z)<r&&(air||p.ground))return;const i={x:0,z:1,yaw:this.yaw(x,z),hold:hold||!p.ground&&(!nog||p.vy>0)};if(jump&&p.ground&&jump(p))i.jump=true;if(dash&&dash(p))i.dash=true;if(open!==undefined&&s.star.open!==open&&s.star.mode==='held'&&(!open||s.star.light>.3))i.pulse=true;this.step(i)}this.fail(`could not reach ${X},${Z}`)}
 day(v){const s=this.s;if(s.star.open!==v){while(v&&s.star.light<.95)this.step({});this.step({pulse:true})}if(v)this.wait(.7);else this.wait(.45)}
 rest(){for(let k=0;k<6/dt&&this.s.star.light<.98;k++)this.step({})}
 wake(id){const q=this.s.people.find(a=>a.id===id);this.go(q.x+(this.s.p.x-q.x)*.0,q.z,{r:1.9,t:16});this.step({use:true});if(!this.s.awake.has(id))this.fail('did not wake '+id);this.s.star.open&&this.day(false);this.rest()}
 echo(id){const s=this.s,q=s.spots.find(a=>a.id===id);if(s.star.open)this.day(false);this.rest();this.go(q.x,q.z,{r:1.4});this.step({pulse:true});this.wait(.8);if(!s.echoes.has(id))this.fail('no echo '+id);for(let k=0;k<30/dt&&s.echo;k++)this.step({});this.day(false);this.rest()}
 ride(){const r=this.s.L.rails[0],s=this.s;this.go(r.at[0],r.at[2],{r:2.2});if(s.star.open)this.day(false);this.step({use:true});for(let k=0;k<40/dt;k++){this.step({x:sin(k*.004)});if(!s.p.ride)break}this.wait(.6);if(s.p.ground!==r.to)this.fail('ride ended on '+s.p.ground)}
 parry(e){const s=this.s,q=s.eyes.find(a=>a.id===e);if(s.star.open)this.day(false);this.rest();for(let k=0;k<9/dt&&!q.dead;k++)this.step(q.t>1.3?{pulse:true}:{});if(!q.dead)this.fail('no parry '+e);if(s.star.open)this.day(false);this.rest()}
 toss(id){const s=this.s,b=s.bells.find(a=>a.id===id)||s.eyes.find(a=>a.id===id);this.rest();const y=this.yaw(b.x,b.z);this.step({yaw:y,toss:true});this.wait(1.4);if(!s.done.has(id))this.fail('throw missed '+id);if(s.star.mode==='away')this.step({toss:true});this.wait(1);if(s.star.open)this.day(false);this.rest()}
}
const lip=(z)=>p=>p.z>z
export const routes=[
 (b,full)=>{ // market
  b.go(0,2.5,{r:1});b.wait(.2);b.go(0,8,{r:1});b.echo('ec1');b.go(0,13,{r:1});b.day(true);b.go(0,30.5,{r:1.2});b.day(false);b.rest();if(full)b.echo('ec2');b.wake('nima')
  if(full){b.go(11,41.6,{r:.8});b.go(13.6,42.6,{jump:p=>p.x>11.6,r:1});b.go(17.4,44.4,{jump:p=>p.x>14.3,r:1});b.go(21.4,45.2,{jump:p=>p.x>18.1,r:1.2});b.go(25,46.8,{r:.8});b.wake('bashir');b.go(20,44.8,{r:1});b.go(17.4,44.4,{jump:p=>p.x<19.0,r:1});b.go(13.6,42.6,{jump:p=>p.x<16.7,r:1});b.go(10.6,41.4,{jump:p=>p.x<12.9,r:1})}
  b.go(0,49,{r:1});b.go(0,60,{jump:lip(51.6),r:1.2,air:1,t:6});b.go(0,70,{r:1.2,air:1,t:6});b.go(0,81.5,{r:1.4,t:9});if(full)b.wake('wen');b.ride();b.go(-46,199,{r:1})},
 (b,full)=>{ // gardens
  if(full)b.wake('bea');b.go(0,12,{r:.8});b.day(false);b.go(0,19.4,{jump:lip(14.6),r:1.2});b.go(3.6,27.4,{jump:lip(22),r:1.2});b.go(2,33,{jump:lip(29.6),r:1.4})
  b.day(true);b.wait(.5);b.day(false);b.rest();if(full)b.echo('ec3');b.go(8,49.4,{r:1});b.wake('sela');b.go(2,60,{r:.8});b.day(true);b.go(2,70,{r:.8});b.step({x:0,z:1,yaw:0,jump:true,hold:true});b.wait(.12,{z:1,yaw:0,hold:true});b.step({pulse:true,z:1,hold:true});b.go(2,75.4,{r:1.2,t:4});b.rest();b.go(2,78,{r:.4});b.step({z:1,yaw:0,jump:true,hold:true});b.wait(.1,{z:1,yaw:0,hold:true});b.step({pulse:true,z:1,yaw:0,hold:true});b.go(2,84,{r:1});b.go(2,91.5,{r:1})
  b.wait(1.4);b.day(false);b.rest();if(full){b.go(2,103,{r:1.5});b.wake('jun');b.echo('ec4');b.go(2,103,{r:1.5})}b.go(-3,114.5,{r:1.4});b.go(-9,122,{jump:p=>hypot(p.x-2,p.z-104)>14.3,r:1.3,air:1,t:6});b.go(-17,132,{r:1.3,air:1,t:7});b.go(-24,141,{r:2,t:12});b.go(-26,147,{r:1});b.ride();b.go(34,288.6,{r:1})},
 (b,full)=>{ // foundry
  if(full)b.wake('dav');b.go(0,7.4,{r:.8});b.day(false);b.go(0,26,{r:1.2});if(full){b.go(6,30,{r:1});}
  b.go(0,31,{r:1.5});b.parry('e1');if(full){b.wake('ruth');b.echo('ec5')}b.go(-6,44,{r:.7});const s=b.s,q=s.plats.find(a=>a.id==='c1')
  for(let k=0;k<60/dt;k++){if(!s.star.open&&s.star.light>.95&&abs(q.ph%1)>.02)b.step({pulse:true});else b.step({});if(q.ph%1>.90||q.ph===0)break}if(s.star.open)b.day(false);b.rest()
  b.note=`crane ${q.x.toFixed(1)},${q.y.toFixed(1)},${q.z.toFixed(1)} ph ${q.ph.toFixed(2)} from ${s.p.x.toFixed(1)},${s.p.z.toFixed(1)} star ${s.star.open} ${s.star.light.toFixed(2)} same ${s===b.s}`;b.go(-6,()=>q.z,{r:.9,nog:1,jump:lip(44.9)});for(let k=0;k<60/dt;k++){if(!s.star.open&&s.star.light>.9)b.step({pulse:true});else b.step({});if(q.z>66)break}b.go(-5.4,72,{r:1.2,jump:p=>p.z>q.z+1.7});if(s.star.open)b.day(false)
  b.go(0,78,{r:1.2});b.go(-5,85,{r:1});b.parry('e2');b.go(5,85,{r:1});b.parry('e3');b.go(0,80,{r:1});b.toss('great');b.wake('orin');if(full)b.echo('ec6');b.go(0,95,{r:1.2,t:10});b.go(0,112,{r:1});b.ride();b.go(40,216.6,{r:1})},
 (b,full)=>{ // choir
  if(full)b.wake('leni');b.go(0,6.6,{r:.7});b.go(-6.5,25,{r:1.4,jump:lip(6.9)});b.rest();b.toss('west');b.go(7,39.4,{r:1.6,jump:p=>hypot(p.x-8,p.z-41)<5.6&&p.ground==='lake',t:16});b.rest();b.toss('east');b.go(0,60,{r:1.4,t:16});b.go(0,70,{r:1.4,jump:lip(64.8)});b.wake('ama');if(full){b.echo('ec7');b.wake('tobias')}b.go(0,84,{r:.8});b.rest();b.day(true);b.go(0,106,{r:1.2});b.day(false);if(full)b.echo('ec8');b.ride();b.go(-52,216.6,{r:1})},
 (b,full)=>{ // archive
  const s=b.s;if(full)b.wake('pol');b.go(0,6,{r:.8});b.day(true);b.go(0,25,{r:1});b.day(false);b.rest();b.go(3.4,35,{r:1.4});b.wake('ilse');if(full)b.echo('ec9');b.go(0,44,{r:.7})
  const on=(id,x,z,gate,lipz)=>{const q=s.plats.find(a=>a.id===id);for(let k=0;k<20/dt;k++){b.step({});if(gate(q))break}b.go(()=>q.x,()=>q.z,{r:1.3,jump:lipz,t:3})}
  const m1=s.plats.find(a=>a.id==='m1'),m2=s.plats.find(a=>a.id==='m2');on('m1',0,0,q=>q.z<50.4&&q.ph%1<.12||q.z<49.7,p=>p.z>44.6);for(let k=0;k<30/dt;k++){b.step({});if(m1.z>55&&m2.x>1.5&&abs(m2.x-m1.x)<4.5)break}b.go(()=>m2.x,()=>m2.z,{r:1.4,t:3,jump:p=>p.z>m1.z+1.5});for(let k=0;k<20/dt;k++){b.step({});if(m2.x<2.5&&m2.x>-2.5)break}b.go(m2.x*.6,73,{r:1.2,t:4,jump:p=>p.z>m2.z+1.5})
  if(full)b.wake('margit');b.go(0,86,{r:.8});b.day(true);b.go(0,101.5,{r:1});b.day(false);b.go(-2.4,111,{r:1});b.go(0,112,{r:.8});b.go(-2.6,117.5,{r:.8});b.go(-1.2,121.8,{r:.7});b.go(-2.5,127.6,{r:1.2,jump:lip(122.4)});b.go(3.5,136,{r:1.2,jump:lip(130)});b.go(-2,144.4,{r:1.2,jump:lip(138.2)});b.go(1.5,152.6,{r:1.2,jump:lip(146.6)});b.go(0,160,{r:1.4,jump:lip(154.8)});b.go(0,165,{r:1});b.go(0,170,{r:.7});b.day(true);b.go(0,199,{r:1});b.go(0,211,{r:1})},
 (b,full)=>{ // crown
  const s=b.s;b.go(0,42,{r:1.4});b.go(0,44,{r:1});b.rest();b.step({yaw:b.yaw(2.9,46.8),toss:true});b.wait(.8);if(!s.star.dish)b.fail('dish missed');b.go(-1.6,49.8,{r:.5});b.go(-2.6,54,{r:.9,jump:p=>p.z>49.9});b.go(-1.3,58.4,{r:.8,jump:p=>p.z>55.2});const lf=s.plats.find(a=>a.id==='lift');for(let k=0;k<20/dt;k++){b.step({});if(lf.ph%1>.93||lf.ph%1<.02)break}b.go(0,()=>lf.z,{r:1,t:4,jump:p=>p.z>59.6});for(let k=0;k<20/dt;k++){b.step({});if(lf.y>19.85)break}b.go(0,72,{r:1});b.wait(1.2);if(s.star.mode!=='held')b.fail('star did not come back');if(s.star.open)b.day(false);if(full)b.echo('ec11');b.go(0,112,{r:1,t:20});b.go(0,116.5,{r:.8});const B=s.boss;if(!B)b.fail('no boss')
  let guard=0;while(B.phase<3&&guard++<120/dt){const c=B.chains[B.phase],p=s.p,st=s.star,d=hypot(c.x-p.x,c.z-p.z);const i={x:0,z:0,yaw:b.yaw(c.x,c.z)};const ring=B.ring.find(r=>{const D=hypot(p.x-B.x,p.z-B.z)-r.r;return D>0&&D<2.4});const strike=B.strikes.find(q=>q.t>.2&&q.t<1.2&&hypot(q.x-p.x,q.z-p.z)<2.9)
   if(ring&&p.ground)i.jump=true;i.hold=!p.ground
   if(B.phase===2&&B.lodged<=0){if(st.mode==='held'&&st.light>.4){i.yaw=b.yaw(B.x,B.z);if(B.white>0&&st.open===false)i.toss=true}if(st.open&&st.mode==='held')i.pulse=true;if(d>4){i.z=1;if(B.white>0&&!i.toss)i.yaw=b.yaw(c.x,c.z)}}
   else{if(d>2.6)i.z=1;const want=B.phase===0;if(B.phase<2&&st.mode==='held'){if(want&&!st.open&&d<8&&st.light>.35)i.pulse=true;if(!want&&st.open)i.pulse=true}if(d<4.4&&s.chainOpen(c)&&s.cool<=0){i.z=1;i.dash=true}}
   if(strike&&!i.dash){const a=atan2(p.x-strike.x,p.z-strike.z);i.yaw=a;i.z=1;i.toss=false}b.step(i)}
  if(B.phase<3)b.fail('boss stuck in phase '+B.phase);b.wait(1);if(full){b.go(4,143,{r:1.5,t:12});b.out=false;b.go(2.4,150,{r:1,t:9});b.wake('maren')}b.go(0,142,{r:1.4,t:12})}
]
export function run(full,from=0,rec){let save={},time=0,out=[];for(let n=from;n<6;n++){const b=new Bot(n,save,rec);b.n=n;routes[n](b,full);const s=b.s;out.push(`${levels[n].name}: ${s.time.toFixed(0)}s, falls ${s.falls}, awake ${s.awake.size}`);save={awake:[...s.awake],echoes:[...s.echoes],falls:s.falls,clock:s.clock,glide:true};time+=s.time;b.last=true}return {out,time,echoes:save.echoes,awake:save.awake,falls:save.falls}}
if(typeof process!=='undefined'&&process.argv?.[1]?.endsWith('route.mjs')){let bad=0;for(const full of [false,true]){try{const r=run(full);const d=r.awake.reduce((a,k)=>a+PEOPLE[k][3],0);console.log(full?'FULL':'QUICK',r.out.join('\n  '),'\n  total',(r.time/60).toFixed(1),'min, days',d);console.log('  echoes',r.echoes.length);if(full&&r.echoes.length!==11)throw Error('expected 11 echoes');if(full&&d!==3286)throw Error('expected 3286, got '+d)}catch(e){bad=1;console.log(full?'FULL':'QUICK','FAIL',e.message)}}process.exitCode=bad}
