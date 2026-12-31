// Plays the built game in a real browser with the same route, through the real loop, menus, saves, level loads and cutscenes.
import {build} from 'esbuild';import {launch} from '../tools/play.mjs'
const js=(await build({stdin:{contents:"export * from './tests/route.mjs'",resolveDir:new URL('..',import.meta.url).pathname},bundle:true,format:'iife',globalName:'ROUTE',write:false})).outputFiles[0].text
const want=process.argv[2]||'full';const {p,errs,close,shot}=await launch();await p.addScriptTag({content:js})
const out=await p.evaluate(async want=>{
 const g=SK.game,{Bot,routes}=ROUTE,log=[],full=want==='full',H=1/120;g.stage.render=()=>{};let vis=0
 const pump=async()=>{let k=0;while(g.cine.on||g.nextQ){if(g.nextQ&&!g.cine.on){const f=g.nextQ;g.nextQ=null;await f();continue}if(g.choosing){g.pick(want==='take'?'take':'ask')}else g.cine.stop();g.prompt(null);g.presses.add('pulse');g.tick(1/60);if(++k>20000)throw Error('scene stuck '+g.cine.name);if(g.state==='end')return}}
 class Live extends Bot{constructor(n){super(n,{});this.s=g.sim}step(i={}){this.s=g.sim;g.input.poll=()=>({x:0,z:0,yaw:0,...i});g.focus&&g.snd.hush();const n=g.sim.n;if(g.cine.on||g.nextQ)throw {scene:1};g.tick(H);for(let k=0;k<9000&&g.sim.echo;k++){g.input.poll=()=>({x:0,z:0,yaw:0});g.tick(1/60)}if(g.sim.echo)throw Error('echo stuck '+g.sim.echo.id);if(g.cine.on)throw {scene:1};this.log.push('')}}
 g.begin();await new Promise(r=>setTimeout(r,300));while(document.querySelector('#load').className!=='off')await new Promise(r=>setTimeout(r,100));await pump()
 for(let n=0;n<6;n++){
  if(g.sim.n!==n)throw Error('expected level '+n+' got '+g.sim.n);const b=new Live(n);const real=b.step.bind(b)
  // scenes interrupt the route: finish them and go on
  let left=false;const go=b.go.bind(b);b.step=i=>{try{real(i)}catch(e){if(!e.scene)throw e;b.pending=true}}
  // run the route as a list of awaited pieces by letting scenes complete synchronously
  const syncPump=()=>{let k=0;while(g.cine.on){if(g.choosing)g.pick(want==='take'?'take':'ask');else g.cine.stop();g.prompt(null);g.presses.add('pulse');g.busy=false;g.tick(1/60);if(++k>40000)throw Error('scene stuck '+g.cine.name)}if(g.nextQ||g.state==='end')left=true}
  const S=b.step;b.step=i=>{if(left){b.out=true;return}if(g.cine.on)syncPump();if(left){b.out=true;return}S(i);if(g.cine.on)syncPump();if(left)b.out=true}
  const names=['wake','ride','parry','toss','day','rest','wait','echo'];for(const k of names){const f=b[k].bind(b);b[k]=(...a)=>{if(left)return;return f(...a)}}const fail=b.fail.bind(b);b.fail=m=>{if(!left)fail(m)}
  routes[n](b,full);const s=g.sim;log.push(`${s.L.name}: ${Math.round(s.time)}s, falls ${s.falls}, awake ${s.awake.size}, days ${g.days()}`);if(n<5){if(!g.nextQ)throw Error('no exit from '+s.L.name);await pump()}else{for(let k=0;k<6000&&g.state!=='end';k++){if(g.nextQ){await pump()}else if(g.cine.on)syncPump();else g.tick(1/60)}}
 }
 return {log,state:g.state,title:document.querySelector('#fin h2').textContent,ends:SK.store.ends,echoes:g.sim.echoes.size,small:document.querySelector('#fin small').textContent}
},want).catch(e=>({fail:String(e).slice(0,700)}))
console.log(want,JSON.stringify(out,null,1),'console errors',errs.length);await close();process.exitCode=out.fail||errs.length?1:0
