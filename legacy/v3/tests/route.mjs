import {World,dist} from '../dist/world.mjs'
import assert from 'node:assert/strict'
export function run(side=-1,both=false,alt=false,each=()=>{},digital=false,voices=both){
 const g=new World()
 function tick(input={},n=1){
  for(let i=0;i<n;i++){
   let v=i?{...input,jump:false,dash:false,pulse:false,use:false,alt:false}:input
   g.step(v);each(g,v)
  }
 }
 function use(){assert.ok(g.action(),JSON.stringify(g.p));tick({use:true},50)}
 function walk(x,z,options={}){
  for(let i=0;i<900;i++){
   let d=dist(g.p,x,z)
   if(d<.34)break
   let k={x:(x-g.p.x)/d,z:(z-g.p.z)/d}
   if(digital){k.x=Math.round(k.x);k.z=Math.round(k.z)}
   if(options.jump&&g.p.z>=options.jump){k.jump=true;options.jump=0}
   if(options.back&&g.p.z<=options.back){k.jump=true;options.back=0}
   if(options.dash&&d<(digital?2.75:4)&&g.cool<=0){k.dash=true;options.dash=false}
   tick(k)
   assert.ok(!g.falls,'Fall or defeat near '+[x,z,g.time,g.last])
   assert.ok(i<899,'Blocked '+JSON.stringify([g.p,x,z]))
  }
  tick({},35)
 }
 tick({},105);walk(0,3.3);use();tick({},235);use()
 walk(0,19,{jump:10.1});walk(0,22.8,{jump:20})
 walk(0,23.6);use()
 function cross(id){
  let a=g.deck(id),p=g.p
  let launching=false,boosted=false,flip=false,landed=false
  let home=g.deck(p.ground)
  if(!home)throw Error('Air start '+id+' '+JSON.stringify(p))
  for(let j=0;j<590;j++){
   let dx=a.x-p.x,dz=a.z-p.z,d=Math.hypot(dx,dz)
   let v={x:dx/d,z:dz/d}
   if(d<.4&&(p.ground===id||id.startsWith('wind'))){landed=true;break}
   if(digital){v.x=Math.round(v.x);v.z=Math.round(v.z)}
   if(p.ground===home.id&&!launching){
    let edge=Math.min((home.w*.5-Math.sign(dx)*(p.x-home.x))/Math.abs(dx/d||.0001),(home.l*.5-Math.sign(dz)*(p.z-home.z))/Math.abs(dz/d||.0001))
    if(edge<1.1||home.id.startsWith('wind')){v.jump=!home.id.startsWith('wind');launching=true}
   }
   if(a.phase&&g.phase!==a.phase&&g.burst<=0&&(!home.phase||!p.ground))v.pulse=true
   if(!p.ground&&!boosted&&p.vy<3&&p.vy>-.8&&d>4.4&&g.cool<=0&&!home.id.startsWith('wind')){
    v.dash=true;boosted=true
   }
   tick(v)
   if(g.falls||j===589)throw Error(JSON.stringify([g.chapter,id,p,g.last,g.phase,a,g.time]))
  }
  if(!id.startsWith('wind'))tick({},44)
 }
 function wind(id,dest){
  let a=g.deck(id)
  if(g.phase!==a.phase)tick({pulse:true},70)
  cross(id)
  walk(g.deck(dest).x,g.deck(dest).z)
 }
 function parry(){
  for(let i=0;i<400&&g.charge<1.25;i++)tick()
  assert.ok(g.charge>=1.05);tick({pulse:true},80)
 }
 function treasure(){if(voices){let back=g.last;cross('echo');cross(back)}}
 cross('amber');cross('lapis');cross('rest');treasure();cross('drift');cross('rest2');cross('blue');cross('end');use()
 cross('blue');cross('forge');parry();cross('rail');cross('rest');treasure();cross('ember');cross('forge2');parry();cross('end');use()
 wind('wind','rest')
 function bells(id,name){
  cross(id);cross(name);use()
  if(name==='eastBell')treasure()
  cross(id);cross('rest')
 }
 if(side<0){bells('lune','westBell');bells('sol','eastBell')}
 else{bells('sol','eastBell');bells('lune','westBell')}
 wind('wind2','rest2');cross('rail');cross('end');use()
 cross('rail');cross('forge');parry();cross('flame');cross('dial');treasure()
 walk(0,53);use();if(g.eastFirst){walk(6,53);use()}walk(12,53);use();walk(6,53)
 wind('wind','rest');cross('rail2');cross('end');use()
 assert.equal(g.echoes,voices?15:0)

 function turn(){use();tick({},237);use()}
 turn()
 if(side===1)turn()
 let D=side*11
 walk(D,59.4,{jump:50.1});use()
 if(both){
  walk(D,42.2,{back:57.3});turn()
  D*=-1
  walk(D,59.4,{jump:50.1});use()
 }
 walk(D,78)
 for(let [x,z] of [[Math.sign(D)*8,84],[0,93],[-Math.sign(D)*8,84]]){
  if(g.shield!==g.phase)tick({pulse:true},12)
  walk(x,z,{dash:true})
 }
 assert.equal(g.broken,7)
 walk(0,86);tick({use:true,alt},500)
 assert.equal(g.ending,alt?-1:1);assert.equal(g.locks,both?3:side===1?2:1)
 return g
}
if(process.argv[1]?.endsWith('route.mjs')){
 for(let d of [-1,1])for(let b of [false,true]){
  const g=run(d,b,d===1)
  console.log('Cleared',d,b,g.time,g.hp,g.falls)
 }
}
if(process.argv[1]?.endsWith('route.mjs')){
 const g=run(-1,true,false,()=>{},false,false)
 assert.equal(g.locks,3)
 assert.equal(g.echoes,0)
 assert.equal(g.ending,1)
 console.log('Cleared both streets without voices',g.time)
}
