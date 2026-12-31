// Gameplay montage. Cut only between shots, replaying every intermediate simulation step.
import {createRequire} from 'node:module'
import fs from 'node:fs'
import {once} from 'node:events'
import {run} from '../tests/route.mjs'
import {Stage} from '../dist/art.mjs'
import {World} from '../dist/world.mjs'
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
const cv=createCanvas(960,540),c=cv.getContext('2d'),sky=await loadImage('dist/sky.webp')
const r=(await WebAssembly.instantiate(fs.readFileSync('dist/raster.wasm'))).instance.exports
const stage=new Stage(cv,createCanvas,r,sky)
const keys=[]
run(-1,true,false,(g,i)=>keys.push(i))
const g=new World()
let step=0
for(let [at,duration,yaw,pitch,line] of [
 [0,4,.23,.18,'Nine years ago I carried my sister to the sun.'],
 [8.65,4,.13,.34,'Tonight she sent me a kite.'],
 [25.43,4,0,.24,'THE BELL FOUNDRY'],
 [43.94,4,-.05,.18,'THE DROWNED CHOIR'],
 [75.3,3,-.08,.27,'THE CLOCK WITHOUT HANDS'],
 [93.5,3,-.12,.29,''],
 [101.8,4,-.26,.26,'I found her name in the ledger.'],
 [117.62,4,-.35,.21,'And my signature underneath.'],
 [121.7,3,0,.35,''],
 [126,3,.3,.01,'title']
]){
 stage.cam=null
 for(let f=0;f<duration*24;f++){
  let target=Math.round(at*120)+5*(f+1)
  while(step<target)g.step(keys[step++]||{})
  let u=f/24,tilt=at===0?yaw*(1-u/4):at===121.7?-2.42+u*.94:yaw+.075*Math.sin(u*1.6)
  stage.render(g,tilt,pitch,1/24)
  let grad=c.createLinearGradient(0,364,0,540)
  grad.addColorStop(0,'#03071900');grad.addColorStop(1,'#030718ef')
  c.fillStyle=grad;c.fillRect(0,364,960,176)
  c.textAlign='center'
  if(line==='title'){
   c.fillStyle='rgba(5,6,28,'+Math.min(.78,u*1.42)+')';c.fillRect(0,0,960,540)
   c.globalAlpha=Math.min(1,u*2)
   c.fillStyle='#ffe09d';c.font='55px serif';c.fillText('S U N K E E P E R',480,262)
   c.font='21px serif';c.fillText('S T I T C H   T H E   S K Y',480,316)
  }else{
   c.globalAlpha=Math.min(1,u*4,(duration-u)*4)
   c.fillStyle='#fff0cc';c.font='26px serif';c.fillText(line,480,485)
  }
  c.globalAlpha=1
  if(!process.stdout.write(cv.toBuffer('image/jpeg',94)))await once(process.stdout,'drain')
 }
}
if(!g.ending)throw Error('incomplete')
