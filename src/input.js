import {clamp} from './sim.js'
const MAP={Space:'jump',ShiftLeft:'dash',ShiftRight:'dash',KeyQ:'pulse',KeyE:'use',KeyF:'toss',KeyR:'reset'}
export class Input{
 constructor(cv,root,{menu,any}){
  this.keys=new Set;this.edge={};this.yaw=0;this.pitch=.2;this.sx=this.sz=0;this.sens=1;this.idle=9;this.touch=matchMedia('(pointer:coarse)').matches;this.hold=false;let prev=null,drag=null
  const look=(dx,dy)=>{this.yaw-=dx*.0026*this.sens;this.pitch=clamp(this.pitch+dy*.0021*this.sens,-.55,1.05);this.idle=0}
  addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;any(e);if(e.code==='Escape'||e.code==='Tab'){e.preventDefault();if(!e.repeat)menu();return}if(this.off)return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.repeat)return;this.keys.add(e.code);const k=MAP[e.code];if(k)this.edge[k]=true;this.pad=false})
  addEventListener('keyup',e=>this.keys.delete(e.code));addEventListener('blur',()=>{this.keys.clear();this.sx=this.sz=0;this.hold=false})
  cv.addEventListener('contextmenu',e=>e.preventDefault())
  cv.addEventListener('pointerdown',e=>{any(e);if(this.off)return;if(e.pointerType==='touch'){if(drag===null){drag=e.pointerId;prev=[e.clientX,e.clientY]}return}
   if(document.pointerLockElement===cv){if(e.button===0)this.edge.toss=true;if(e.button===2)this.edge.pulse=true;return}
   try{const p=cv.requestPointerLock?.();p?.catch?.(()=>{this.noLock=true})}catch{this.noLock=true}drag=e.pointerId;prev=[e.clientX,e.clientY];this.moved=0;this.btn=e.button})
  addEventListener('pointermove',e=>{if(this.off)return;if(document.pointerLockElement===cv){look(clamp(e.movementX,-160,160),clamp(e.movementY,-160,160));return}if(drag===e.pointerId&&prev){const dx=e.clientX-prev[0],dy=e.clientY-prev[1];look(dx*(e.pointerType==='touch'?2.1:1.5),dy*(e.pointerType==='touch'?1.8:1.4));prev=[e.clientX,e.clientY]}})
  const up=e=>{if(e.pointerId===drag){drag=null;prev=null}};addEventListener('pointerup',up);addEventListener('pointercancel',up)
  cv.addEventListener('wheel',e=>{this.zoom=clamp((this.zoom||1)+Math.sign(e.deltaY)*.08,.7,1.5)},{passive:true})
  // touch pad
  const st=root.querySelector('#stick'),th=root.querySelector('#thumb');let id=null;const mv=e=>{const b=st.getBoundingClientRect(),r=b.width*.36;let x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;const l=Math.hypot(x,y),k=Math.min(1,r/(l||1));x*=k;y*=k;this.sx=x/r;this.sz=-y/r;th.style.transform=`translate(${x}px,${y}px)`}
  st.addEventListener('pointerdown',e=>{e.preventDefault();any(e);id=e.pointerId;st.setPointerCapture(id);mv(e)});st.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e)});const sr=e=>{if(e.pointerId!==id)return;id=null;this.sx=this.sz=0;th.style.transform=''};st.addEventListener('pointerup',sr);st.addEventListener('pointercancel',sr)
  for(const b of root.querySelectorAll('[data-do]')){b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();any(e);this.edge[b.dataset.do]=true;if(b.dataset.do==='jump')this.hold=true});const r=()=>{if(b.dataset.do==='jump')this.hold=false};b.addEventListener('pointerup',r);b.addEventListener('pointercancel',r);b.addEventListener('pointerleave',r)}
 }
 free(){if(document.pointerLockElement)document.exitPointerLock()}
 clear(){this.edge={};this.keys.clear();this.sx=this.sz=0;this.hold=false}
 poll(dt){
  const k=c=>this.keys.has(c)?1:0;let x=this.sx+k('KeyD')-k('KeyA'),z=this.sz+k('KeyW')-k('KeyS');const ax=k('ArrowRight')-k('ArrowLeft'),ay=k('ArrowDown')-k('ArrowUp');this.yaw-=ax*dt*2.3;this.pitch=clamp(this.pitch+ay*dt*1.3,-.55,1.05);if(ax||ay)this.idle=0;let hold=k('Space')||this.hold;this.idle+=dt
  const g=navigator.getGamepads?.()[0];if(g){const d=v=>Math.abs(v)<.16?0:v,b=i=>g.buttons[i]?.pressed;x+=d(g.axes[0]);z-=d(g.axes[1]);const rx=d(g.axes[2]||0),ry=d(g.axes[3]||0);this.yaw-=rx*dt*2.9*this.sens;this.pitch=clamp(this.pitch+ry*dt*1.8,-.55,1.05);if(rx||ry)this.idle=0;const m={0:'jump',1:'dash',2:'use',3:'pulse',7:'toss',6:'pulse',5:'dash'};this.gp||={};for(const i in m){const on=b(i);if(on&&!this.gp[i]){this.edge[m[i]]=true;this.pad=true}this.gp[i]=on}hold=hold||b(0);const s=b(9);if(s&&!this.gp.s)this.onMenu?.();this.gp.s=s}
  const o={x,z,yaw:this.yaw,hold:!!hold,...this.edge};this.edge={};return o
 }
}
