// Plays the short tour in a real browser with plain inputs, and checks that it saves nothing and can be skipped through.
import {launch} from '../tools/play.mjs'
const {p,errs,close,shot}=await launch({w:1280,h:720}),pics=process.env.SHOTS
const go=async()=>p.evaluate(async()=>{
 const g=SK.game,H=1/60,{hypot,atan2}=Math;const w=ms=>new Promise(r=>setTimeout(r,ms)),ready=async()=>{for(let i=0;i<400&&g.busy;i++)await w(50)}
 await ready();const T=g.tour;if(!T)return {state:g.state,title:document.querySelector('#fin h2').textContent,last:document.querySelector('#last').textContent,run:SK.store.run,best:SK.store.best}
 const s=g.sim,P=s.p,i0=T.i;let t=0,f={};const to=(x,z)=>atan2(x-P.x,z-P.z),inp={x:0,z:0,yaw:0};const real=g.input.poll
 const plan=[
  ()=>{if(!s.star.open&&P.z>12.6&&P.z<30&&!f.o){f.o=1;return {pulse:true}}return P.z<12.8||s.star.R>12||f.o&&P.z>28?{z:1,yaw:to(0,34)}:{}},
  ()=>hypot(P.x,P.z-35.6)>1.4&&!f.e?{z:1,yaw:to(0,35.6)}:f.e?{}:(f.e=1,{pulse:true}),
  ()=>P.ride?{yaw:P.face}:hypot(P.x,P.z-92.6)>1.9?{z:1,yaw:to(0,92.6)}:{use:true},
  ()=>{const o={z:1,yaw:to(2,97),hold:P.vy>0};if(P.z>69.7&&!f.a){f.a=1;o.jump=true}if(P.z>71.1&&!P.ground&&!f.b){f.b=1;o.pulse=true}if(P.z>78.1&&!f.c){f.c=1;o.jump=true}if(P.z>79&&!P.ground&&!f.d){f.d=1;o.pulse=true}return o},
  ()=>{if(hypot(P.x+2.6,P.z-30.4)>.8&&!f.t)return {z:1,yaw:to(-2.6,30.4)};if(!f.t){f.t=1;return {yaw:to(-22,34),toss:true}}return {}},
  ()=>{const b=s.boss,c=b.chains[0];if(c.cut)return {};const D=hypot(P.x-b.x,P.z-b.z),d=hypot(c.x-P.x,c.z-P.z),o={z:1,yaw:to(c.x,c.z),hold:P.vy>0};if(P.ground&&b.ring.some(r=>D-r.r>.2&&D-r.r<1.7))o.jump=true;if(d<9.5&&!s.star.open&&s.star.free<=0)o.pulse=true;if(d<4.3&&s.chainOpen(c))o.dash=true;return o}
 ][i0]
 while(g.tour&&g.tour.i===i0&&!g.busy){g.input.poll=()=>({x:0,z:0,yaw:P.face,...plan()});g.tick(H);t+=H;if(t>70){g.input.poll=real;return {fail:'stop '+i0+' not finished',at:[P.x,P.y,P.z].map(v=>+v.toFixed(1)),star:s.star.mode,hp:s.hp}}if(((t*60)|0)%240===0)await w(0)}
 g.input.poll=real;return {stop:i0,seconds:+t.toFixed(1),falls:s.falls,hint:document.querySelector('#hint').textContent}
})
await p.evaluate(()=>{const g=SK.game;g._r=g.stage.render;[...document.querySelectorAll('#ml button')].find(b=>/tour/i.test(b.textContent)).click()})
let total=0,out;for(let i=0;i<8;i++){if(pics){await p.evaluate(async()=>{for(let i=0;i<400&&SK.game.busy;i++)await new Promise(r=>setTimeout(r,50));if(SK.game.tour)await go(.6)});await shot('tour'+i)}out=await go();console.log(JSON.stringify(out));if(out.fail||out.state)break;total+=out.seconds}
console.log('played in',total.toFixed(0),'s · console errors',errs.length)
const bad=out.fail||errs.length||out.state!=='end'||out.run||out.best
// and skipping: Enter five times gets to the end panel, whose button starts the story
const sk=await p.evaluate(async()=>{const g=SK.game,w=ms=>new Promise(r=>setTimeout(r,ms));document.querySelector('#again').click();for(let i=0;i<200&&(g.busy||g.state!=='title');i++)await w(50);[...document.querySelectorAll('#ml button')].find(b=>/tour/i.test(b.textContent)).click();for(let k=0;k<6;k++){await w(150);for(let i=0;i<400&&g.busy;i++)await w(50);for(let i=0;i<75;i++)g.tick(1/60);dispatchEvent(new KeyboardEvent('keydown',{code:'Enter',bubbles:true}));document.dispatchEvent(new KeyboardEvent('keydown',{code:'Enter',bubbles:true}))}await w(200);const a=g.state;document.querySelector('#last').click();await w(300);for(let i=0;i<400&&g.busy;i++)await w(50);return [a,g.state,g.cine.name,!!g.tour]})
console.log('skip through:',sk.join(' '));await close();process.exitCode=bad||sk[0]!=='end'||sk[2]!=='prologue'||sk[3]?1:0
