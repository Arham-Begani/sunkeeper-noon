import {clamp} from './world.mjs'
export class Input{
 constructor(){this.yaw=0;this.pitch=.175;this.stop()}
 stop(){this.keys=new Set;this.edges={};this.x=this.z=0}
 key(code,on){
  if(!on){this.keys.delete(code);return}
  if(this.keys.has(code))return
  this.keys.add(code)
  let name={Space:'jump',ShiftLeft:'dash',ShiftRight:'dash',KeyQ:'pulse',KeyE:'use',KeyF:'alt',KeyR:'reset'}[code]
  if(name)this.trigger(name)
 }
 trigger(name){if(name==='alt')this.edges.use=true;this.edges[name]=true}
 look(dx,dy){this.yaw+=dx*.0052;this.pitch=clamp(this.pitch+dy*.004,-.38,.97)}
 stick(dx,dy,r){
  let len=Math.hypot(dx,dy),k=len<r*.1?0:1/Math.max(r,len)
  this.x=dx*k;this.z=-dy*k
 }
 poll(){
  const k=x=>+this.keys.has(x)
  this.yaw+=(k('ArrowRight')-k('ArrowLeft'))*.019
  this.pitch=clamp(this.pitch+(k('ArrowDown')-k('ArrowUp'))*.012,-.38,.97)
  const result={...this.edges,yaw:this.yaw,x:this.x+k('KeyD')-k('KeyA'),z:this.z+k('KeyW')-k('KeyS')}
  this.edges={}
  return result
 }
}
export function wire(input,root,menu,unlock){
 let el=id=>root.querySelector(id),stick=el('#stick'),cam=el('canvas')
 let turn,move,prev
 const release=()=>{input.stop();move=turn=null;el('#thumb').style.transform=''}
 addEventListener('blur',release)
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
  if(e.code==='Escape'){e.preventDefault();menu();release();return}
  if(el('dialog').open)return
  if(e.code==='Space'&&document.activeElement.tagName==='BUTTON')document.activeElement.blur()
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault()
  unlock();input.key(e.code,true)
 })
 addEventListener('keyup',e=>input.key(e.code,false))
 const grip=(e,el)=>{e.preventDefault();unlock();try{el.setPointerCapture(e.pointerId)}catch{}}
 cam.onpointerdown=e=>{grip(e,cam);turn=e.pointerId;prev=[e.clientX,e.clientY]}
 cam.onpointermove=e=>{
  if(turn!==e.pointerId)return
  input.look(e.clientX-prev[0],e.clientY-prev[1]);prev=[e.clientX,e.clientY]
 }
 cam.onpointerup=cam.onpointercancel=cam.onlostpointercapture=e=>{if(e.pointerId===turn)turn=null}
 stick.onpointerdown=e=>{grip(e,stick);move=e.pointerId;stick.onpointermove(e)}
 stick.onpointermove=e=>{
  if(move!==e.pointerId)return
  let b=stick.getBoundingClientRect(),r=b.width*.32
  input.stick(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2,r)
  el('#thumb').style.transform='translate('+r*input.x+'px,'+(-r*input.z)+'px)'
 }
 stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
  if(move!==e.pointerId)return
  move=null;input.stick(0,0,1);el('#thumb').style.transform=''
 }
 for(let b of root.querySelectorAll('[data-move]')){
  b.onpointerdown=e=>{grip(e,b);input.trigger(b.dataset.move)}
  b.onclick=e=>{if(e.detail===0){unlock();input.trigger(b.dataset.move)}}
 }
 return release
}
