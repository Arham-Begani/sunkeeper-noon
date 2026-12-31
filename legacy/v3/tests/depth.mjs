import fs from 'node:fs'
import assert from 'node:assert/strict'
assert.ok(fs.existsSync('dist/raster.wasm'),'Compiled 3D renderer required')
const {instance:{exports:r}}=await WebAssembly.instantiate(fs.readFileSync('dist/raster.wasm'))
let buf=new Float32Array(r.memory.buffer,r.model(),54)
function tri(i,d,color){buf.set([-1,0,d,1,0,d,0,2,d,color,1,0],i*12)}
tri(0,3,255);tri(1,5,65280)
r.begin(320,180,150,0,1,0,0,1,0,1,0)
r.draw(0,2,0,0,0,0,1,1,0)
let sample=new Uint32Array(r.memory.buffer,r.frame(),320*180)
assert.ok((sample[90*320+160]&255)>210,'Near red surface must occlude distant green')
tri(0,-3,255);r.begin(320,180,150,0,1,0,0,1,0,1,0);r.draw(0,2,0,0,0,0,1,1,0)
assert.ok((sample[90*320+160]>>8&255)>210,'Behind-camera geometry culled')
console.log('Depth and camera tests passed')
