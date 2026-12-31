import assert from 'node:assert/strict'
import {World} from '../dist/world.mjs'
for(let i=1;i<=4;i++){
 const g=new World()
 g.enter(i)
 assert.ok(g.b.length>=8)
 let first=g.b.find(q=>q.phase)
 let y=first.y
 g.step({pulse:true})
 for(let t=0;t<100;t++)g.step()
 assert.ok(Math.abs(first.y-y)>3)
 g.checkpoint()
 assert.ok(g.p.ground)
 let h=new World(g.save())
 assert.equal(h.chapter,i)
 assert.equal(h.p.ground,g.p.ground)
}
for(let n=0;n<8;n++){
 let g=new World()
 g.enter(4);g.progress=8|n
 for(let j=0;j<3;j++)if(!(g.progress&(1<<j)))g.trialUse('Turn dial '+(j+1))
 assert.equal(g.progress,15)
 assert.ok(g.done)
}
for(let m of [2,3])for(let mask=0;mask<4;mask++){
 const w=new World()
 w.mode=m;w.last=m===2?'west':'east';w.locks=mask;w.passed=true;w.refresh();w.checkpoint()
 let flag=m===2?1:2
 assert.equal(!!w.deck('thread'+(m===2?-1:1)),!!(mask&flag))
 w.step({use:true});assert.equal(w.locks,mask^flag)
 w.step({use:true});assert.equal(w.locks,mask)
}
const w=new World()
w.enter(2)
w.last='forge';w.checkpoint()
for(let i=0;i<130;i++)w.step()
w.step({pulse:true})
assert.equal(w.progress,0)
while(w.charge<1.15)w.step()
w.step({pulse:true});assert.equal(w.progress,1)
const u=new World()
u.enter(1);u.last='rest';u.checkpoint()
for(let j=0;j<250;j++)u.step({z:-1})
assert.ok(u.falls>0)
u.checkpoint();assert.equal(u.p.ground,'rest')
for(let n=1;n<=4;n++){
 const t=new World();t.enter(n)
 for(const a of t.b.filter(q=>q.w>=10)){
  t.last=a.id
  let h=new World(t.save())
  h.step()
  assert.equal(h.p.ground,a.id)
 }
}
console.log('PASS four shifts, recovery, checkpoint decks, all eight dial states, pin toggles and timed parries')
