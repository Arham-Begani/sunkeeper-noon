import {World,dt,clamp,dist} from './world.mjs'
import {Stage} from './art.mjs'
import {Input,wire} from './input.mjs'
const el=s=>document.querySelector(s),cv=el('canvas'),menu=el('dialog')
const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
let g=new World(),input=new Input(),stage,acc=0,last=0,quality=900,elapsed=0,samples=0
let touch=matchMedia('(pointer:coarse)').matches||innerWidth<=600
const music=new Audio('star.mp3');music.loop=true;music.volume=.19
let muted=false,audio
function unlock(){
 if(muted)return
 if(music.paused)music.play().catch(()=>{})
 try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume()}catch{}
}
function sound(kind){
 if(!audio||muted)return
 const params={gust:[133,1200,.63],pulse:[220,1250,.35],gate:[86,552,1.4],jump:[180,480,.21],dash:[760,58,.19],shift:[45,172,2.15],dock:[111,36,.9],take:[500,940,.4],pin:[410,1400,.7],break:[880,42,.57],hurt:[115,31,.24],reset:[211,420,.8],boss:[61,25,2],end:[186,740,2.7],land:[79,38,.14]}[kind]
 if(!params)return
 let [f,to,len]=params,t=audio.currentTime,os=audio.createOscillator(),amp=audio.createGain()
 os.type=['boss','dash','shift','break'].includes(kind)?'triangle':'sine'
 os.frequency.value=f;os.frequency.exponentialRampToValueAtTime(to,t+len)
 amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(.14,t+.025);amp.gain.exponentialRampToValueAtTime(.0001,t+len)
 os.connect(amp).connect(audio.destination);os.start();os.stop(t+len)
}
function size(){
 let sc=Math.min(1.6,quality/Math.max(innerWidth,innerHeight),Math.sqrt(1300000/innerWidth/innerHeight))
 cv.width=Math.max(1,Math.round(innerWidth*sc));cv.height=Math.max(1,Math.round(innerHeight*sc))
}
function controls(){
 document.body.classList.toggle('touch',touch)
 el('#controls').textContent=touch?'Keyboard controls':'Touch controls'
}
function resetCamera(){input.yaw=0;input.pitch=g.trial?.43:.22;stage.cam=null}
function pause(){
 if(menu.open){menu.close();return}
 journal();menu.showModal();release();music.pause()
}
function restart(){g=new World();settings();release();resetCamera();el('#end').hidden=true;el('#play').hidden=false;menu.close();acc=0}
const release=wire(input,document,pause,unlock)
el('#menu').onclick=pause;el('#resume').onclick=pause
menu.onclose=()=>{release();last=performance.now();unlock()}
el('#again').onclick=restart
el('#restart').onclick=()=>{if(el('#restart').textContent==='Start over?')restart();else text('#restart','Start over?')}
el('#reset').onclick=()=>{if(!g.ending){g.checkpoint();resetCamera()}menu.close()}
el('#controls').onclick=()=>{touch=!touch;controls();menu.close()}
let storeOK=true,saved='',options={detail:0,steady:false,hints:true,quiet:false}
const slot='sunkeeper.sky.3'
try{
 let record=JSON.parse(localStorage.getItem(slot))
 if(record?.options)Object.assign(options,record.options)
 if(record?.run){
  let fresh=new World(record.run)
  if(fresh.deck(fresh.last)){
   g=fresh;g.signal('story','Journey resumed at the last terrace.',2.5)
  }
 }
}catch{storeOK=false}
function save(force=false){
 if(g.shift||!storeOK)return
 let key=[g.chapter,g.last,g.progress,g.locks,g.star,g.mode,g.broken,g.echoes,g.phase,g.ending,g.falls].join()
 if(!force&&key===saved)return
 try{localStorage.setItem(slot,JSON.stringify({options,run:g.ending?null:g.save()}));saved=key}catch{storeOK=false}
}
const fmt=t=>Math.floor(t/60)+'m '+String(Math.floor(t%60)).padStart(2,'0')+'s'
const tips=[
 'Run to the brass crescent. Seat the star and recall it, then jump the broken bridge and enter the garden veil.',
 'Amber and cyan decks trade height. Jump off the amber deck before flipping to cyan. Look left at the first large terrace for a lost kite maker.',
 'Stay near the eye. Flip gravity during the white flash. Both sentries must fall. Look right at the halfway terrace for the bell smith.',
 'Run straight through each updraft. Ring both bells to lift the second fountain. Look beyond the eastern bell for the choir leader.',
 'Parry the eye first. Dial I flips lights 1 and 2. Dial II flips 2 and 3. Dial III flips 3. Light all three. Iri hid a page west of the clock.'
]
const letters=[
 'Nima  ·  Kite maker\nThe first time she wrote, the kite came back black. On the second I used copper wire. You can see it from the market on a clear night.',
 'Orin  ·  Bell smith\nI left a seam in each chain. If you hear the little click between two beats, hit it then. I owe your family that much.',
 'Ama  ·  Choir leader\nThey paid us to drown out the names at sunrise. We sang them instead. Listen to your second jump. That’s the breath we saved for you.',
 'Iri  ·  A page from the ledger\nYou were seven when you signed. I was six. They told you to write your name if you wanted me to come home. I know. I was there.'
]
function journal(){
 text('#here',el('#area').textContent)
 text('#stats',fmt(g.clock)+'  ·  '+g.found+' of 4 voices  ·  '+g.falls+' returns  ·  '+(storeOK?'Local save':'Session only'))
 text('#log','Nine years ago, I took my sister to the Crown. The city woke in daylight. Tonight the last star spoke in her voice.\n\n'+letters.map((l,i)=>g.echoes&(1<<i)?l:['A kite in the gardens','A crack in the foundry','A voice beneath the choir','A page beside the clock'][i]+'   ◇').join('\n\n'))
 text('#hint',g.boss?'Flip gravity to turn the blue bars into open rings. Dash through a ring, then flip again. Jump the waves. Leave red circles, or flip gravity when the inner ring turns white to recover a heart.':g.passed?'Ride the Archive and recall the star. Turn again for the other street. Bind one or both before crossing to the Crown.':tips[g.chapter])
 text('#restart','New journey')
}
function settings(){
 muted=music.muted=options.quiet
 g.steady=options.steady
 text('#motion',options.steady?'Camera · Steady':'Camera · Dynamic')
 text('#guide',options.hints?'Hints on':'Hints off')
 text('#audio',muted?'Sound off':'Sound on')
 text('#video','Detail · '+['Auto','High','Low'][options.detail])
 quality=[900,1440,640][options.detail]
 size();save(true)
}
el('#video').onclick=()=>{options.detail=(options.detail+1)%3;settings()}
el('#motion').onclick=()=>{options.steady=!options.steady;settings()}
el('#guide').onclick=()=>{options.hints=!options.hints;settings()}
el('#audio').onclick=()=>{options.quiet=!options.quiet;settings()}

addEventListener('resize',size)
function text(s,t){let e=el(s);if(e.textContent!==t)e.textContent=t}
function hud(){
 let p=g.p,t=g.time,z=p.z,action=g.action()
 text('#vital','◆ '.repeat(g.hp)+'◇ '.repeat(g.maxHp-g.hp))
 el('#charge').style.transform='scaleX('+clamp(1-g.cool/g.recharge)+')'
 let phase=el('#phase')
 phase.hidden=!(g.trial||g.boss)
 let labelPhase=(g.phase===1?'☀  AMBER':'☾  CYAN')+'<span>'+g.found+' / 4 VOICES</span>'
 if(phase.innerHTML!==labelPhase)phase.innerHTML=labelPhase
 phase.style.color=g.phase===1?'#ffdf8c':'#8cfff9'
 el('#flip').hidden=phase.hidden
 el('#flip').style.opacity=g.burst>0?.5:1
 if(g.ending){
  el('#play').hidden=true
  if(g.outro>1.9){
   el('#end').hidden=false
   let full=g.echoes===15&&g.locks===3&&g.ending>0
   text('#record',fmt(g.clock)+'  ·  '+g.found+' / 4 voices  ·  '+g.falls+' returns')
   text('#end h2',full?'The city of names':g.ending<0?'Nine more years':g.locks===3?'A sky of our own':'The last morning')
   text('#end p',full?'Iri reads the stolen page aloud. A thousand families answer, and their kites take the weight of the sky. In the morning you walk her to the market. She spends your last coin on a pear.':g.ending<0?'You seal the star. Warm light fills the streets. In the ledger, beneath Iri’s name, a blank line waits for another child.':g.locks===3?'The two streets hold each other aloft. The Crown has no need of a prisoner. Iri takes your hand, and the first sunrise you ever shared begins.':'Iri steps out of the flame. One street holds. The other sinks into cloud. “We’ll build a bridge,” she says. “Tomorrow.”')
  }
  return
 }
 let [x,d,label,height]=g.target(),range=dist(p,x,d)
 if(g.mode>=2&&z>52&&z<57.5)label='Jump the red beam or dash through it'
 let region=z<28?'Drift Market':z<53?'Inverted Archive':z<73?(p.x<0?'Street of Songs':'Street of Names'):'Hollow Crown'
 if(g.boss&&g.broken!==7)region='The Tollkeeper   '+[1,2,4].map(i=>g.broken&i?'◇':'◆').join(' ')
 if(g.trial)region=g.region
 if(!g.trial&&!g.passed&&g.mode===1&&z>=14&&g.star<0)label='Enter the veil beneath the garden arch'
 if(g.trial||g.boss){
  label=label.replace('Flip gravity',touch?'Gravity':'Q').replace('flip gravity',touch?'tap Gravity':'press Q')
  if(g.charge>=1.05)label=touch?'Tap Gravity NOW to parry':'Press Q NOW to parry'
 }
 text('#area',region)
 if(!g.trial&&g.star===-1&&g.mode===1&&z>10&&z<14)label='Jump the gap • dash in midair'
 if(g.mode>=2&&z>=45&&z<52&&g.star<0)label='Jump onto the raised slab'
 if(g.star===-1&&g.mode>=2&&g.locks===3&&z<73)label='Both streets are safe. Run to the Crown.'
 if(g.shift)label='The districts are moving'
 if(g.boss&&g.broken!==7&&g.strike&&g.battle-g.strike.t>1&&g.battle-g.strike.t<1.38&&dist(p,g.strike.x,g.strike.z)<2.3)label=touch?'Tap Gravity to parry':'Q to parry'
 if(!g.mode&&t<8&&touch)label='Move with the left stick • drag to look'
 text('#goal',options.hints||g.charge>=0?label:'')
 text('#talk',g.hold>0?g.message:!g.mode&&t<9?'“Please, don’t let them light me again.”   — Iri':'')
 el('#use').hidden=!action
 text('#use',(touch?'':'E   ·   ')+action)
 el('#alt').hidden=action!=='Free Iri'
 text('#alt',touch?'Keep the sun':'F  ·  Keep the sun')
 let mark=el('#mark')
 mark.hidden=!options.hints||!!g.shift||range<3.5||!!action&&g.star>=0
 if(!mark.hidden){
  let rel=Math.atan2(x-p.x,d-p.z)-input.yaw
  let q=stage.project(x,(height??(d>40?2:0))+2.7,d)
  let u=q?q[0]/cv.width:Math.sin(rel)<0?0:1,v=q?q[1]/cv.height:.5
  mark.style.left=clamp(u,.065,.935)*100+'%'
  mark.style.top=clamp(v,innerWidth<610?.24:.19,.76)*100+'%'
  text('#gem',u<.065?'‹':u>.935?'›':'◇');text('#metres',Math.ceil(range)+' m')
 }
}
function frame(now){
 let dur=Math.min(.125,(now-last)/1000);last=now
 if(!menu.open&&!document.hidden){
  acc+=Math.max(0,dur)
  while(acc>=dt){
   let k=input.poll()
   if(k.reset)resetCamera()
   g.step(k);acc-=dt
  }
  for(let event of g.events){if(event==='reset'||event==='gate')resetCamera();sound(event)}
  g.events.length=0;save()
  stage.render(g,input.yaw,input.pitch,dur)
  hud()
  elapsed+=dur;samples++
  if(samples>=25&&!options.detail){
   let old=quality
   if(elapsed>1.04)quality=Math.max(512,quality-144)
   else if(elapsed<.52)quality=Math.min(1220,quality+88)
   if(quality!==old){size();stage.render(g,input.yaw,input.pitch,0)}
   samples=0;elapsed=0
  }
 }
 requestAnimationFrame(frame)
}
async function boot(){
 controls();settings();input.pitch=g.trial?.43:.22
 let sky=new Image;sky.src='./sky.webp'
 let [mod]=await Promise.all([fetch('./raster.wasm').then(r=>r.arrayBuffer()).then(src=>WebAssembly.instantiate(src)),sky.decode()])
 stage=new Stage(cv,make,mod.instance.exports,sky)
 last=performance.now();requestAnimationFrame(frame)
}
boot().catch(err=>{text('#goal','Could not load the city. Reload in a browser with WebAssembly enabled.');console.error(err)})
