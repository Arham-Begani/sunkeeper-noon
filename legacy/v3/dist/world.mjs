export const dt=1/120, clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=t=>clamp(t)**2*(3-2*clamp(t))
export const mix=(a,b,t)=>a+(b-a)*t
const {cos,sin,hypot,abs,PI}=Math
export const seals=[[-8,84],[8,84],[0,93]]
export const layouts=[
 [[0,0,0],[-16,2,20],[14,-2,36],[-23,5,60],[23,0,60]],
 [[0,0,0],[0,0,20],[0,0,36],[-20,3,60],[20,0,60]],
 [[0,0,0],[-13,0,22],[-11,2,42],[-11,2,60],[23,5,60]],
 [[0,0,0],[13,0,22],[11,2,42],[-23,5,60],[11,2,60]]
]
export const names=['market','garden','archive','west','east','crown']
const sizes=[[18,18],[15,12],[17,13],[14,12],[14,12],[30,26]]
export function grounds(mode,locks=0){
 let a=layouts[mode].map(v=>v.slice())
 if(locks&1)a[3]=[-11,2,60]
 if(locks&2)a[4]=[11,2,60]
 a.push([0,2,86])
 let b=a.map(([x,y,z],i)=>({id:names[i],x,y,z,w:sizes[i][0],l:sizes[i][1]}))
 function tile(id,x,y,z,w,l){b.push({id,x,y,z,w,l})}
 if(mode===1){
  tile('causeway',0,0,10.5,5.2,3)
  tile('spine',0,0,27.75,4.6,3.5)
 }
 for(let d of [-1,1]){
  let branch=d<0?2:3
  if(mode===branch){
   tile('step'+d,d*11,2,49.6,5,2.2)
   tile('leap'+d,d*11,2.55,52.6,4.3,2.8)
  }
  if(locks&(d<0?1:2))tile('thread'+d,d*11,2,69.5,4.5,7)
 }
 return b
}
export function walls(b){
 let out=[]
 for(let a of b){
  function obstacle(x,z,r,h=6){out.push({x:a.x+x,z:a.z+z,r,base:a.y,h})}
  if(['garden','archive','market','east','west'].includes(a.id)){
   for(let sign of [-1,1]){
    obstacle(sign*(a.w/2-1.3),2,.63)
    obstacle(sign*(a.w/2-1.3),-3,.63)
   }
  }
  if(a.id==='market'||a.id==='garden')for(let k of [-1,1])obstacle(k*(a.w*.5-2.9),.1,1.42,3)
  for(let k of [-1,1]){
   if(a.id==='market')obstacle(k*3.8,8.45,.61)
   if(a.id==='garden')obstacle(k*3.64,5.2,.56)
   if(a.id==='archive')obstacle(k*4.2,5.8,.65)
   if(a.id==='east')obstacle(4*k,-1,.43,3.7)
  }
  if(a.id==='market')obstacle(1.55,4,.67,1.4)
  if(a.id==='archive')obstacle(1.68,0,.63,1.4)
  if(a.id==='west'||a.id==='east')obstacle(1.35,0,.55,1.8)
  if(a.id==='west'||a.id==='archive')for(let k of [-1,1])obstacle(k*5,.1,1.45,4.6)
  if(a.id==='crown')for(let k of [-1,1])for(let z of [-7,0,7])obstacle(k*13.6,z,.84,8)
 }
 return out
}
export const contains=(b,x,z,pad=0)=>abs(b.x-x)<=b.w/2+pad&&abs(b.z-z)<=b.l/2+pad
export const dist=(p,x,z)=>hypot(p.x-x,p.z-z)
// Each entry describes a physical deck. Only neutral islands are checkpoints.
const regions=[
 ['Drift Market'],
 ['The Kite Gardens','“I tied my name to a kite. You were supposed to follow it.”  — Iri',
  ['start',0,0,0,13,12],['amber',0,.5,11,6,6,1],['lapis',4,1,21,6,6,-1],
  ['rest',4,1,32,12,10],['echo',-10,1.5,32,6,7],['drift',0,1,44,6,6,1,2],
  ['rest2',-6,1.5,55,11,10],['blue',-6,2,67,6,6,-1],['end',0,2,79,14,13]],
 ['The Bell Foundry','“We melted the house keys to cast the first bell. They said nobody would need a door again.”',
  ['start',0,0,0,14,12],['blue',0,.5,11,6,6,-1],['forge',0,1,24,16,16],
  ['rail',-5,1.5,38,5,6,1,2],['rest',-6,2,50,11,11],['echo',8,2,50,6,6],
  ['ember',0,2,62,6,6,-1],['forge2',5,2,76,17,16],['end',5,2,96,14,14]],
 ['The Drowned Choir','“Find both bells. I kept a voice in each, in case I forgot how to speak.”  — Iri',
  ['start',0,0,0,13,12],['wind',0,0,11,6,6,1],['rest',0,5,25,16,14],
  ['lune',-15,5,25,6,6,-1],['westBell',-26,5,25,11,12],
  ['sol',15,5,25,6,6,1],['eastBell',26,5,25,11,12],['echo',26,5.5,39,6,6],
  ['wind2',0,5,39,6,6,-1],['rest2',0,10,53,13,11],
  ['rail',4,10,66,6,6,1,3],['end',0,10,79,14,14]],
 ['The Clock Without Hands','“You signed the ledger. I stole the page.”  — Iri',
  ['start',0,0,0,13,12],['rail',0,.5,12,6,6,-1,3],['forge',0,1,25,16,15],
  ['flame',6,1,39,6,6,1],['dial',6,1,53,23,16],['echo',-14,1,53,6,7],
  ['wind',6,1,68,6,6,-1],['rest',1,6,82,13,12],['rail2',-2,6,95,6,6,1,2.6],
  ['end',-3,6,107,14,13]]
]
const memories=[
 'Nima, kite maker  •  “I flew her letters out.”  A fourth heart burns.',
 'Orin, bell smith  •  “I left a crack in the bronze.”  Dash recharges faster.',
 'Ama, choir leader  •  “We sang her name underground.”  Gain a second jump.',
 'Iri, your sister  •  “I kept a copy for every family.”  A fifth heart burns.'
]
const count=n=>n.toString(2).split('1').length-1
const gates=[0,0,3,3,7]
const skills={
 get maxHp(){return 3+(this.echoes&1)+(this.echoes>>3&1)},
 get recharge(){return this.echoes&2?.57:.88},
 get region(){return regions[this.chapter][0]},
 get found(){return count(this.echoes)},
 get trial(){return this.chapter>0},
 get done(){return this.chapter===4?this.progress===15:(this.progress&7)===gates[this.chapter]},
 get charge(){return this.threat?this.time-this.threat.at:-1},
 get shield(){return this.broken===0?-1:count(this.broken)===1?1:-1},
 save(){
  let {eastFirst,chapter,last,mode,locks,progress,echoes,broken,phase,falls,clock,passed,boss,star}=this
  return {eastFirst,chapter,last,mode,locks,progress,echoes,broken,phase,falls,clock,passed,boss,star}
 },
 restore(data){
  Object.assign(this,data)
  if(this.trial)this.loadDecks()
  else this.refresh()
  this.checkpoint()
 },
 enter(n){
  this.progress=n===4&&this.eastFirst?6:0;this.star=-1;this.mode=1;this.phase=1;this.threat=null;this.burst=0;this.chapter=n
  if(n===5){
   this.passed=true;this.chapter=0;this.mode=1;this.refresh();this.last='archive'
   this.signal('gate','Iri crossed out her own sentence. In the margin, two streets are holding up the sky.',6)
  }else{
   this.loadDecks();this.last='start'
   this.signal('gate',regions[n][1],5)
  }
  this.checkpoint();this.fade=.72
 },
 loadDecks(){
  this.b=regions[this.chapter].slice(2).map(([id,x,y,z,w,l,phase=0,sway=0])=>({
   id,x,y:y-(phase&&this.phase!==phase?6:0),z,w,l,phase,sway,base:y,origin:x
  }))
  this.walls=[]
  for(let q of this.b)if(q.w>=10){
   for(let sign of [-1,1])for(let d of [-1,1])this.walls.push({x:q.x+sign*(q.w/2-1),z:q.z+d*(q.l/2-1),base:q.y,r:.55,h:5})
  }
 },
 deck(id){return this.b.find(a=>a.id===id)},
 trialAction(){
  let {p,chapter:n}=this
  if(!p.ground)return ''
  let q=this.deck(p.ground)
  if(q.id==='end'&&dist(p,q.x,q.z)<3.4)return this.done?'Cross the veil':'Gate sealed'
  if(n===3&&q.id.endsWith('Bell')&&dist(p,q.x,q.z)<3.35)return (this.progress&(q.x<0?1:2))?'Bell awake':'Ring bell'
  if(q.id==='dial'&&!this.done){
   for(let i=0;i<3;i++)if(dist(p,q.x+6*(i-1),q.z)<2.65)return 'Turn dial '+(i+1)
  }
  return ''
 },
 trialUse(op){
  if(op==='Cross the veil'){this.enter(this.chapter+1);return}
  if(op==='Gate sealed'){this.signal('story','Return to the marked relics to open this gate.');return}
  if(op==='Ring bell'){
   if(!this.progress)this.eastFirst=this.p.x>0
   this.progress|=this.p.x<0?1:2
   this.signal('pin',this.done?'The harmony lifts the upper fountain.':this.eastFirst?'The eastern bell wakes two lamps in the clock.':'The western bell puts the clock to sleep.')
  }
  if(op.startsWith('Turn dial')){
   let i=Number(op.at(-1))-1
   this.progress^=[3,6,4][i]
   // The third lever toggles the far lamp. Lock when all are lit.
   this.signal('pin',this.done?'The clock starts. The fountain rises.':'I turns the first pair. II turns the last pair. III turns the last light.',3)
  }
 },
 pulse(){
  if(this.burst>0||this.shift||this.star>=0||!this.mode||!this.trial&&!this.boss)return
  this.phase*=-1;this.burst=.52;this.signal('pulse')
  if(this.boss&&this.strike){
   let age=this.battle-this.strike.t
   if(age>1&&age<1.48&&dist(this.p,this.strike.x,this.strike.z)<2.3){
    this.strike.t=this.battle-1.78;this.inv=1;this.cool=0;this.hp=Math.min(this.maxHp,this.hp+1);this.signal('pin','The bell gives back a heartbeat.',1.35)
   }
  }
  if(this.threat&&this.charge>=1.05&&this.charge<1.94){
   let q=this.threat
   this.threat=null;this.nextShot=this.time+1;this.inv=1
   this.progress|=this.chapter===4?8:q.bit;this.hp=Math.min(this.maxHp,this.hp+1)
   this.signal('break',this.chapter===4?'The clock has three lights. Wake them all.':'The hammer falls silent.',2.5)
  }
 },
 trialStep(old){
  let {p,time:t,chapter:n}=this
  for(let q of this.b){
   let x=q.origin+q.sway*sin(t*1.45),y=q.base
   if(q.phase&&q.phase!==this.phase)y-=6
   if((q.id==='wind2'||q.id==='wind'&&n===4)&&!this.done)y-=10
   let dy=clamp(y-q.y,-dt*14,dt*14)
   if(q.id===old){p.x+=x-q.x;p.y+=dy}
   q.x=x;q.y+=dy
  }
  let q=this.deck(old)
  if(q?.id==='echo'&&!(this.echoes>>(n-1)&1)){
   this.echoes|=1<<(n-1);this.hp=this.maxHp;this.signal('pin',memories[n-1],6)
  }
  if(q?.id.startsWith('wind')&&q.y>=q.base-.02&&dist(p,q.x,q.z)<2.45){
   p.vy=19.4;p.ground=null;this.coyote=0;this.cool=0;this.signal('gust')
  }
  let turret=this.b.find(a=>a.id.startsWith('forge')&&!(this.progress&(n===4?8:a.id==='forge'?1:2))&&dist(p,a.x,a.z)<9.8)
  if(!turret)this.threat=null
  else if(!this.threat&&t>this.nextShot)this.threat={at:t,bit:turret.id==='forge'?1:2,q:turret}
  if(this.charge>=1.94){
   this.threat=null;this.hurt();this.nextShot=t+.72
   this.signal('story','Wait until the eye flashes white, then flip gravity.',2)
  }
  if(n===2||n===4){
   for(let a of this.b)if(a.id==='rest'||a.id==='dial'&&!this.done){
    if(abs(p.z-a.z-3.7-1.25*sin(t*1.9))<.18&&abs(p.x-a.x)<a.w*.46&&p.y<a.y+.63&&p.y>=a.y-.06)this.hurt()
   }
  }
 },
 trialTarget(){
  let {p,chapter:n,progress:r}=this
  const go=(id,s)=>{let q=this.deck(id);return [q.x,q.z,s,q.base]}
  if(this.threat)return go(this.threat.q.id,this.charge>=1.05?'Flip gravity NOW to parry':'Wait for the white flash')
  if(n===2&&!(r&1)||n===4&&!(r&8))return go('forge','Parry the bell eye on white')
  if(n===2&&!(r&2))return go('forge2','Find the second bell eye')
  if(n===3&&!this.done){
   if(p.z<18)return go('wind','Run through the updraft • keep moving')
   if((p.x<-10&&r&1)||(p.x>10&&r&2))return go('rest','Return to the central terrace')
   return go(r&1?'eastBell':'westBell','Ring both bells in either order   '+count(r)+' / 2')
  }
  if(n===4&&!this.done)return go('dial','Light all three • '+[1,2,4].map(b=>r&b?'◆':'◇').join('  '))
  if(n===3&&abs(p.x)>10)return go('rest','Return to the central terrace')
  let next=this.b.find(a=>a.z>p.z+2.5&&a.id!=='echo'&&!a.id.endsWith('Bell')&&!['lune','sol'].includes(a.id))
  if(next&&next.id!=='end'){
   if(next.id.startsWith('wind'))return go(next.id,next.phase!==this.phase?'Flip gravity to raise the updraft':'Run through the centre • steer in flight')
   if(next.phase!==0&&next.phase!==this.phase)return go(next.id,'Jump, then flip gravity in the air')
   return go(next.id,n===1?'Jump at the lip • dash to extend':'Cross to the next terrace')
  }
  return go('end','Step through the veil')
 }
}

export class World{
 constructor(saved){
  this.eastFirst=false;this.chapter=0;this.phase=1;this.progress=0;this.echoes=0;this.passed=false;this.clock=0
  this.burst=0;this.threat=null;this.nextShot=0;this.air=false;this.fade=0

  this.mode=0;this.star=-1;this.shift=null;this.locks=0;this.time=0;this.falls=0;this.last='market'
  this.p={x:0,y:0,z:0,vx:0,vz:0,vy:0,ground:'market',face:0,swing:0}
  this.coyote=.1;this.buffer=0;this.boost=0;this.cool=0;this.inv=0;this.hp=3
  this.boss=false;this.battle=0;this.broken=0;this.wave=-1;this.strike=null;this.ending=0;this.outro=0
  this.events=[];this.message='';this.hold=0;this.flash=0;this.trail=[];this.refresh();if(saved)this.restore(saved)
 }
 refresh(){this.b=grounds(this.mode,this.locks);this.walls=walls(this.b)}
 signal(type,msg='',seconds=4){this.events.push(type);if(msg){this.message=msg;this.hold=seconds}}
 checkpoint(){
  let b=this.b.find(a=>a.id===this.last)||this.b[0]
  this.threat=null;this.nextShot=this.time+.7;this.air=false;this.coyote=this.buffer=0
  let dx=b.id==='crown'?(this.mode===2?-9:9):0
  Object.assign(this.p,{x:b.x+dx,y:b.y,z:b.z+(b.id==='crown'?-10:b.id==='market'?0:-2.4),vx:0,vz:0,vy:0,ground:b.id,face:0})
  this.boost=0;this.cool=0;this.inv=2;this.hp=this.maxHp;this.strike=null;this.battle=0;this.wave=-1;this.trail=[]
 }
 target(){
  let m=this.mode,p=this.p
  if(this.trial)return this.trialTarget()
  if(this.star>=0){let b=this.b[this.star];return [b.x,b.z+(this.star===0?4:0),'Recall the star']}
  if(!m)return [0,4,'Seat the last star in the brass crescent']
  if(this.broken===7)return [0,86,'Go to the heart of the Crown']
  if(this.boss){
   let next=seals.filter((_,i)=>!(this.broken>>i&1)).sort((a,b)=>dist(p,...a)-dist(p,...b))[0]
   return [...next,this.phase===this.shield?'Dash through a lit chain':'Flip gravity to expose the chains']
  }
  if(m===1&&!this.passed)return [0,24,p.z<13?'Jump the broken bridge':'Enter the garden veil']
  if(m===1)return [0,36,p.z<13?'Jump the broken bridge':'Reach the Inverted Archive']
  let d=m===2?-1:1,bit=m===2?1:2
  if(!(this.locks&bit))return [d*11,60,'Bind the street at its blue heart']
  if(p.z<73)return [d*11,79,'Cross to the Crown or return for the other street']
  return [0,86,'Approach the bell']
 }
 action(){
  let p=this.p
  if(this.shift||this.ending)return ''
  if(this.trial)return this.trialAction()
  if(this.star>=0)return 'Recall star'
  if(!this.passed&&p.ground==='garden'&&dist(p,0,24)<3.65)return 'Enter the veil'
  if(!p.ground)return ''
  if(!this.mode&&dist(p,0,4)<3.15)return 'Seat star'
  let ar=this.b[2]
  if(this.passed&&this.mode&&dist(p,ar.x,ar.z)<3.4&&p.ground==='archive')return this.mode===2?'Turn east':'Turn west'
  for(let d of [-1,1]){
   if(this.mode===(d<0?2:3)&&dist(p,d*11,60)<3.4&&p.ground===(d<0?'west':'east'))return this.locks&(d<0?1:2)?'Release pin':'Pin street'
  }
  if(this.broken===7&&dist(p,0,86)<3.8)return 'Free Iri'
  return ''
 }
 use(alt=false){
  const action=this.action()
  if(!action)return
  if(this.trial){this.trialUse(action);return}
  if(action==='Enter the veil'){this.enter(1);return}
  if(this.star>=0){this.star=-1;this.signal('take');return}
  if(action==='Free Iri'){
   this.ending=alt?-1:1;this.signal('end');this.hold=0;return
  }
  if(action.includes('pin')||action==='Pin street'){
   let bit=this.mode===2?1:2
   this.locks^=bit;this.refresh();if(this.locks&bit)this.hp=this.maxHp
   this.signal('pin',!(this.locks&bit)?'The street drifts free.':this.locks===3?'Two streets remember her. There is enough light to save them all.':bit===1?'Iri once sang here. The bell stole a note every morning.':'The ledger lists a thousand sunkeepers. Every name is a child.',5)
   return
  }
  let next=this.mode===0?1:this.mode===2?3:2
  this.star=this.mode===0?0:2
  this.shift={from:this.b,to:grounds(next,this.locks),next,t:0}
  this.signal('shift',!this.mode?'“You came back for me.”  The voice is your sister’s.':'“They called it sunrise. I felt it taking another year.”')
 }
 hurt(){
  if(this.inv>0||this.boost>0)return
  this.hp--;this.inv=1.55;this.flash=.35;this.signal('hurt')
  if(!this.hp){this.falls++;this.checkpoint();this.signal('reset','The star pulls you back. Broken chains stay broken.',2)}
 }
 step(input={}){
  this.time+=dt;this.hold-=dt;this.flash=Math.max(0,this.flash-dt)
  if(this.ending){this.outro+=dt;return}
  this.clock+=dt;this.burst-=dt;this.fade-=dt
  if(input.use)this.use(input.alt)
  if(input.pulse)this.pulse()
  if(this.ending)return
  let p=this.p,old=p.ground
  if(this.shift){
   let sh=this.shift
   sh.t=clamp(sh.t+dt/2.15)
   let t=smooth(sh.t),before=this.b.find(b=>b.id===old)
   this.b=sh.from.slice(0,6).map((b,i)=>{
    let a=sh.to[i]
    return {...b,x:mix(b.x,a.x,t),y:mix(b.y,a.y,t),z:mix(b.z,a.z,t)}
   })
   let after=this.b.find(b=>b.id===old)
   if(after&&before){p.x+=after.x-before.x;p.y+=after.y-before.y;p.z+=after.z-before.z}
   this.walls=walls(this.b)
   if(sh.t===1){this.mode=sh.next;this.shift=null;this.refresh();this.signal('dock')}
  }
  if(this.trial)this.trialStep(old)
  if(input.reset){this.checkpoint();return}
  this.inv-=dt;this.cool-=dt;this.boost-=dt
  let yaw=input.yaw||0,ix=input.x||0,iz=input.z||0,f=Math.max(1,hypot(ix,iz))
  let x=(ix*cos(yaw)+iz*sin(yaw))/f,z=(iz*cos(yaw)-ix*sin(yaw))/f
  if(input.jump)this.buffer=.15
  if(old&&!p.ground)old=null
  if(old){this.coyote=.115;this.air=!!(this.echoes&4)}
  if(this.buffer>0&&(this.coyote>0||this.air)&&!this.shift){
   if(this.coyote<=0)this.air=false
   p.vy=9.35;p.ground=null;this.coyote=this.buffer=0;this.signal('jump')
  }
  this.buffer-=dt;this.coyote-=dt
  if(hypot(x,z)>.05&&this.boost<=0)p.face=Math.atan2(x,z)
  if(input.dash&&this.cool<=0&&!this.shift){
   this.boost=.195;this.cool=this.recharge;this.inv=Math.max(this.inv,.27);this.signal('dash')
  }
  if(this.boost>0){
   p.vx=sin(p.face)*21;p.vz=cos(p.face)*21;p.vy=0
   this.trail.push([p.x,p.y+.88,p.z,this.time])
  }else{
   let s=old?.165:.086
   p.vx=mix(p.vx,x*7.5,s);p.vz=mix(p.vz,z*7.5,s);p.vy-=dt*23.5
  }
  this.trail=this.trail.filter(v=>this.time-v[3]<.38)
  p.x+=p.vx*dt;p.z+=p.vz*dt
  for(let o of this.walls){
   let d=dist(p,o.x,o.z)
   if(d<o.r+.39&&p.y<o.base+o.h&&p.y>o.base-1.6){
    let ang=Math.atan2(p.x-o.x,p.z-o.z)
    p.x=o.x+sin(ang)*(o.r+.39);p.z=o.z+cos(ang)*(o.r+.39)
   }
  }
  let y0=p.y;p.y+=p.vy*dt;p.ground=null
  for(let a of this.b)if(contains(a,p.x,p.z,.11)&&p.y<=a.y&&y0>=a.y-.065&&p.vy<=0){
   const lost=(this.mode===0&&a.id!=='market')||(this.mode>=2&&['garden','market'].includes(a.id))||
    (a.id==='east'&&this.mode!==3&&!(this.locks&2))||(a.id==='west'&&this.mode!==2&&!(this.locks&1))
   if(this.trial){
    if(a.y<a.base-3){this.falls++;this.checkpoint();this.signal('reset','Jump first, then flip gravity while airborne.',2.4);return}
    if(a.w>=10&&a.id!==this.last){
     this.last=a.id;this.hp=Math.min(this.maxHp,this.hp+1)
     if(a.id==='rest'&&this.chapter===2)this.signal('story','Orin’s hammer rings out from the right.',4)
     if(a.id==='eastBell')this.signal('story','Ama hid her last note on the terrace beyond the bell.',4)
     if(a.id==='rest'&&this.chapter===1)this.signal('story','A lost voice glows to the left. Jump and dash to reach it.',4)
     if(a.id==='dial')this.signal('story','I turns the first pair. II turns the last pair. III turns the last light.',5)
    }
   }else if(a.id==='archive'&&!this.passed){this.checkpoint();this.signal('story','Open the veil in the garden arch.');return}
   else if(lost||(a.id==='crown'&&!this.locks)){
    this.checkpoint();this.signal('reset',lost?'The star cannot hold that district yet.':'The Crown rejects an unbound star. Pin the blue heart first.');return
   }
   p.ground=a.id;p.y=a.y;p.vy=0
   if(!old&&y0-p.y>.042)this.signal('land')
   if(!this.trial&&names.includes(a.id)&&a.id!==this.last){
    this.last=a.id
    if(a.id==='garden')this.signal('story','The fruit is still warm. The market has been empty for nine years.')
    if(a.id==='archive')this.signal('story','The book opens to your own handwriting. “I gave my sister to the sun.”',5)
    if(a.id==='crown'&&!this.boss){this.boss=true;this.signal('boss','THE TOLLKEEPER    •    “Your debt is one living heart.”',4)}
   }
   break
  }
  p.swing+=hypot(p.vx,p.vz)*dt*1.9
  if(p.y<(this.trial?this.deck(this.last).base-6:-8)){this.falls++;this.checkpoint();this.signal('reset','Caught by the last star.',1.4)}
  if(this.trial)return
  if(this.mode>=2&&p.z>54&&p.z<58&&Math.abs(p.x-(this.mode===2?-11:11))<5&&p.y<2.74){
   if(Math.abs(p.z-(56+1.18*sin(this.time*2.3)))<.26)this.hurt()
  }
  if(this.star<0&&p.z>17&&p.z<24&&p.y<.72&&abs(p.z-20.5)<.46&&abs(p.x-4*sin(this.time*2.2))<1.45)this.hurt()
  if(this.boss&&this.broken!==7){
   this.battle+=dt
   let t=this.battle
   this.wave=(t%4.4)*5-5
   if(count(this.broken)===2&&abs(dist(p,0,86)-(17-this.wave))<.39&&p.y<2.62&&p.z>=73)this.hurt()
   if(abs(dist(p,0,86)-this.wave)<.44&&p.y<2.62&&p.z>=73)this.hurt()
   if(t>2&&(!this.strike||t-this.strike.t>3.45-count(this.broken)*.43))this.strike={t,x:p.x,z:p.z}
   let u=this.strike
   if(u&&t-u.t>1.38&&t-u.t<1.73&&dist(p,u.x,u.z)<2.15&&p.z>=73)this.hurt()
   if(this.phase===this.shield&&this.boost>0&&p.y>=1.95&&p.y<5)seals.forEach(([x,z],i)=>{
    if(!(this.broken&(1<<i))&&dist(p,x,z)<1.85){
     this.broken|=1<<i;this.hp=Math.min(this.maxHp,this.hp+1);this.inv=1.15
     this.signal('break',this.broken===7?'“I don’t want another morning. I want my brother.”':'A year returns to Iri.',3.5)
    }
   })
  }else this.wave=-1
 }
}

Object.defineProperties(World.prototype,Object.getOwnPropertyDescriptors(skills))
