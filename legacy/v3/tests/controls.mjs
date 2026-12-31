import assert from 'node:assert/strict'
import * as c from '../dist/input.mjs'
assert.ok(c.Input)
let i=new c.Input()
i.key('KeyW',true);assert.equal(i.poll().z,1)
i.key('KeyW',false);assert.equal(i.poll().z,0)
i.key('Space',true);assert.ok(i.poll().jump);assert.ok(!i.poll().jump)
i.stick(21,-32,40);let k=i.poll();assert.ok(k.z>.6&&k.x>.3)
i.look(120,0);assert.ok(Math.abs(i.poll().yaw)>.35)
i.stop();assert.equal(i.poll().x,0)
console.log('Continuous input, drag, release and single fire passed')
