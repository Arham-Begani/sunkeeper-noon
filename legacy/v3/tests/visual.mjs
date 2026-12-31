import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
import {World} from '../dist/world.mjs'
import * as engine from '../dist/art.mjs'
assert.ok(engine.Stage,'3D environment required')
const raster=(await WebAssembly.instantiate(fs.readFileSync('dist/raster.wasm'))).instance.exports
const sky=await loadImage('dist/sky.webp')
const cv=createCanvas(1152,648),stage=new engine.Stage(cv,createCanvas,raster,sky)
for(let [name,mode,x,y,z,yaw] of [['start',0,0,0,0,0],['run',1,0,0,9,0],['books',1,0,0,32,0],['left',2,-11,2,42,0],['bell',3,8,2,78,-.5],['back',1,1,0,36,3.1]]){
 let w=new World();w.mode=mode;w.locks=mode>1?3:0;w.refresh();Object.assign(w.p,{x,y,z,face:yaw});w.time=1.3;w.boss=z>73
 let start=performance.now()
 for(let i=0;i<6;i++)stage.render(w,yaw,.27,0)
 console.log(name,Math.round((performance.now()-start)/6),'ms',stage.tris)
 assert.ok(stage.tris>2000)
 fs.writeFileSync(name+'.jpg',cv.toBuffer('image/jpeg',94))
}
for(let i=1;i<=4;i++){
 let w=new World();w.enter(i);w.fade=0
 if(i===2){w.last='forge';w.checkpoint();w.p.z=17}
 if(i===4){w.last='dial';w.checkpoint();w.p.z=46}
 for(let j=0;j<4;j++)stage.render(w,0,.32,0)
 console.log(i,stage.static,stage.m.n,stage.tris)
 fs.writeFileSync('scene'+i+'.jpg',cv.toBuffer('image/jpeg',95))
}
