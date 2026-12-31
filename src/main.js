import {Sim,dt as DT,clamp,mix} from './sim.js'
import {levels,TOTAL} from './levels.js'
import {Stage} from './render/stage.js'
import {U} from './render/materials.js'
import {LOOK,guess} from './render/gfx.js'
import {sunMark} from './render/character.js'
import {Sound} from './audio.js'
import {Input} from './input.js'
import {Cine} from './scenes.js'
import {TALK,PEOPLE,ECHOES,GIFTS,STORY,objective} from './script.js'
import {STOPS,TOURED} from './tour.js'
const $=s=>document.querySelector(s),F=globalThis.SUNKEEPER_FILES,{sin,cos,PI,hypot,max,min,exp}=Math
const url=async p=>{if(F){const b=atob(F[p]),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new Blob([a],{type:p.endsWith('.webp')?'image/webp':p.endsWith('.mp3')?'audio/mpeg':'application/octet-stream'})}const r=await fetch('assets/'+p);if(!r.ok)throw Error(p);return r.blob()}
const KEY='sunkeeper.noon';let store={opt:{q:'auto',music:.8,sfx:.9,voice:1,sens:1,motion:1,subs:1,fps:0,easy:0},run:null,best:0,ends:[]};try{const s=JSON.parse(localStorage.getItem(KEY));if(s)store={...store,...s,opt:{...store.opt,...s.opt}}}catch{}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(store))}catch{}}
const PAD={Q:'Star',F:'Throw',Shift:'Dash',Space:'Jump',E:'Wake'},onTouch=()=>document.body.classList.contains('touch'),K=(k,t)=>`<kbd>${onTouch()?PAD[k]||k:k}</kbd> ${t}`
const HINTS={easy:()=>'Finding it hard? Settings has a story mode: the star never runs out, and hits cost nothing.',echo:()=>`Stand on the gold ring. ${K('Q','plays back that day.')}`,dish:()=>`${K('F','throws the star into the dish.')} The day opens at its twin.`,tour:()=>{const q=STOPS[game.tour.i].k;return `${K(q[0],q[1])} <small>${onTouch()?'Menu':'<kbd>Enter</kbd>'} skips ahead.</small>`},open:()=>`${K('Q','opens the star.')} Broken stone only holds while it's open.`,dark:()=>'The star is shut. Keep moving. The ink will hold you.',boss0:()=>`Open the star near a glowing chain, then ${K('Shift','through it.')}`,boss1:()=>`This one only shows in the dark. Shut the star, then ${K('Shift','through it.')}`,boss2:()=>`When his eyes go white, ${K('F','throws the star')} at him. Then break the last chain.`,glide:()=>`Hold ${K('Space','in the air to glide.')} Follow the wind.`,throw:()=>`${K('F','throws the star.')} The day goes with it.`,parry:()=>`When the eye turns white, ${K('Q','')}`,wraith:()=>'Daylight burns them. So does a dash.',move:()=>onTouch()?'Left thumb walks. Drag anywhere else to look.':`${K('W','')}<kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> to walk. Mouse to look. ${K('Space','jumps.')}`,ice:()=>`Shut the star with ${K('Q','')} before you step on ice.`,swim:()=>'Open water. Keep the star shut on the ice, or throw it far away.'}
class Game{
 constructor(){
  this.time=0;this.acc=0;this.shake=0;this.slow=1;this.motion=store.opt.motion;this.state='load';this.snd=new Sound(url);this.stage=null;this.sim=new Sim(0);this.cine=new Cine(this);this.camD=5.2;this.camP=null
  this.snd.onLine=l=>{const s=$('#sub');if(!l||!store.opt.subs){s.classList.remove('on');return}s.className='on '+(l.sp.startsWith('iri')?'iri':l.sp==='toll'?'toll':'');s.children[0].textContent=l.who;s.children[1].textContent=l.text}
  this.input=new Input($('#cv'),document,{menu:()=>this.pause(),any:e=>{this.snd.unlock();if(e.code&&this.cine.on&&this.state==='play'){this.showSkip();if(e.code==='Enter')this.skipScene()}else if(e.code==='Enter'&&this.sim.echo&&this.state==='play')this.sim.endEcho();else if(e.code==='Enter'&&this.focus&&this.state==='play')this.skipScene();else if(e.code==='Enter'&&this.tour&&this.state==='play'&&this.tour.t>1)this.tourNext();if(this.choosing&&(e.code==='KeyE'||e.code==='KeyF'))this.pick(e.code==='KeyE'?'ask':'take');if(e.code)this.presses?.add({KeyQ:'pulse',KeyE:'use',KeyF:'toss',Space:'jump'}[e.code]);else if(e.target?.closest?.('[data-do]'))this.presses?.add(e.target.closest('[data-do]').dataset.do);else if(this.wantP)this.presses?.add(this.wantP);if(e.pointerType==='touch'&&!this.touch)this.setTouch(true)}});this.input.onMenu=()=>this.pause();this.presses=new Set
  this.applyOpt();this.dom()
 }
 get hero(){return this.stage.hero}
 setTouch(v){this.touch=v;document.body.classList.toggle('touch',v)}
 applyOpt(){const o=store.opt;this.snd.vol={music:o.music,sfx:o.sfx,voice:o.voice};this.motion=o.motion;this.input.sens=o.sens;this.fps=o.fps;$('#fps').hidden=!o.fps}
 dom(){
  const r=$('#ring');let h='';for(let i=0;i<9;i++)h+=`<path transform="rotate(${i*40})" d="M0-15 5.6-24 0-37-5.6-24Z"/>`;r.innerHTML=h+'<circle r="8.5" fill="#ffd98a"/>';this.petals=[...r.querySelectorAll('path')];this.hpE=[...$('#hp').children]
  const s=$('#load svg');let q='<circle r="1"/>';for(let i=0;i<11;i++){const a=i/11*6.283+.1*sin(i*5),l=.6+.18*sin(i*7+1);q+=`<path d="M${cos(a)*1.41} ${sin(a)*1.41}L${cos(a)*(1.41+l)} ${sin(a)*(1.41+l)}"/>`}s.innerHTML=q;this.rays=[...s.querySelectorAll('path')]
  $('#skip').onclick=()=>this.skipScene();$('#mb').onclick=()=>this.pause();for(const b of document.querySelectorAll('[data-pick]'))b.onclick=()=>this.pick(b.dataset.pick);$('#act').onclick=()=>{this.input.edge.use=true}
  $('#again').onclick=()=>{$('#fin').classList.remove('on');this.toTitle()};$('#last').onclick=()=>{$('#fin').classList.remove('on');if(this.toured){this.toured=false;this.begin()}else this.start(5)};this.setTouch(this.input.touch)
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(this.state==='play'&&!this.cine.on)this.pause(true);this.snd.hold(true)}else if(this.state!=='pause')this.snd.hold(false)})
 }
 progress(k,t){this.rays.forEach((r,i)=>r.classList.toggle('on',i<k*11+.01));if(t!==undefined)$('#load p').textContent=t}
 // ---- boot
 async boot(){
  let q=store.opt.q;if(q==='auto')q=this.auto=this.input.touch?'low':guess();this.stage=new Stage($('#cv'),q,url);this.stage.onHit=(k,v,x,z)=>{const p=this.sim.p,d=hypot(x-p.x,z-p.z);if(d>22||this.state==='title')return;const a=Math.atan2(x-p.x,z-p.z)-this.input.yaw;this.snd.play('hit_'+k,{v:v*max(.1,1-d/24),r:.85+Math.random()*.35,pan:clamp(-sin(a)*min(1,d/6),-.8,.8)})};let n=0;const step=()=>this.progress(min(1,++n/44));this.progress(0,'Nine years is 3,287 days.');await Promise.all([this.stage.boot(step),this.snd.meta()]);await document.fonts?.load?.('20px Marcellus').catch(()=>{});await this.toTitle(step);this.last=performance.now();requestAnimationFrame(t=>this.frame(t))
 }
 async load(n,save,step){this.cine.on=false;const s=this.sim=new Sim(n,save);s.easy=!!store.opt.easy;this.fell0=s.falls;await this.stage.setLevel(n,s,step);this.input.yaw=s.p.face;this.input.pitch=.18;this.camP=null;U.uDayAll.value=0;LOOK.flash.value=0;LOOK.hurt.value=0;this.showSun=0;this.hintN=null;this.shown=new Set;s.awake.size&&this.counterNow();return s}
 async toTitle(step){
  this.state='title';this.busy=true;this.tour=null;this.toured=false;this.ui(false);this.snd.hush();this.counter(null);if(this.stage.n!==0||this.sim.star.mode!=='held'){LOOK.fade.value=1;await this.load(0,{},step)}else this.sim=new Sim(0),this.stage.sim=this.sim;const s=this.sim;s.star.mode='held';s.lock=true;s.p.x=-.75;s.p.z=4.9;s.p.y=0;s.p.face=.12;s.star.free=1;this.titleT=0;for(let i=0;i<40;i++)this.stage.update(1/30,{guide:false})
  LOOK.fade.value=0;$('#load').classList.add('off');$('#menu').classList.remove('off');this.busy=false;this.snd.music('market');this.bench=[];this.list($('#ml'),[store.run&&['Continue',()=>this.resume()],['New journey',()=>this.begin()],['Short tour',()=>this.tourGo(0)],store.best>0&&['Districts',()=>this.panel('districts')],['Settings',()=>this.panel('settings')]])
 }
 list(el,a){el.replaceChildren(...a.filter(Boolean).map(([t,f])=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{this.snd.unlock();this.snd.play('ui',{v:.6});f()};return b}));}
 async cover(t,f,story){this.busy=true;const E=$('#load'),t0=performance.now();E.classList.remove('off');this.progress(.1,t);E.classList.toggle('tale',!!story);$('#tale').textContent=story||'';$('#any').hidden=true;await new Promise(r=>setTimeout(r,60));await f();
  if(story){this.progress(1);$('#any').textContent=this.touch?'Tap to carry on':'Press any key';$('#any').hidden=false;await new Promise(r=>{const g=()=>{for(const q of ['keydown','pointerdown'])removeEventListener(q,g,true);clearTimeout(w);r()},w=setTimeout(g,max(0,2500+story.length*48-(performance.now()-t0)));for(const q of ['keydown','pointerdown'])addEventListener(q,g,true)});this.input.clear()}
  this.progress(1);for(let i=0;i<30;i++)this.stage.update(1/30,{guide:false});this.stage.render();$('#load').classList.add('off');this.busy=false;this.acc=0;this.last=performance.now()}
 begin(){this.tour=null;this.awake=[];this.falls=0;this.clock=0;this.ui(true);$('#menu').classList.add('off');this.cover('The city was called Noon.',async()=>{await this.load(5,{});this.state='play';this.cine.play('prologue');this.showSkip()})}
 async resume(){await this.start(store.run.n,store.run)}
 async start(n,save){this.tour=null;this.snd.hush();$('#menu').classList.add('off');$('#panel').hidden=true;this.ui(true);await this.cover(levels[n].name,async()=>{await this.load(n,save||{awake:store.run?.awake||[],falls:store.run?.falls,clock:store.run?.clock,echoes:store.run?.echoes,glide:n>0});this.state='play';LOOK.fade.value=0;if(!save){if(n===0){this.sim.star.mode='held';this.cine.play('fall')}else this.cine.play('arrive')}this.snd.music(levels[n].music)},save&&STORY[n][1]);this.persist()}
 next(n,scene,arg){const s=this.sim.save();if(scene==='prologue')this.ran={awake:s.awake.length,echoes:s.echoes.length,clock:s.clock,falls:s.falls};this.hush=1;this.nextQ=async()=>{LOOK.fade.value=1;this.busy=true;await this.load(n,scene==='prologue'||scene==='fall'?{}:{awake:s.awake,falls:s.falls,clock:s.clock,echoes:s.echoes,glide:n>0});this.busy=false;this.acc=0;this.last=performance.now();for(let i=0;i<20;i++)this.stage.update(1/30,{guide:false});this.snd.music(levels[n].music);this.state='play';this.cine.play(scene||'arrive',arg);if(!scene){store.best=max(store.best,n);this.persist()}}}
 persist(){if(this.tour||this.state!=='play'||this.sim.boss?.on)return;store.run=this.sim.save();store.best=max(store.best,this.sim.n);keep()}
 // ---- the short tour
 async tourGo(i){
  const q=STOPS[i];this.snd.hush();this.hint(null);$('#panel').hidden=true;$('#menu').classList.add('off');this.ui(true)
  if(!q){const f=$('#fin');this.counter(null);this.ui(false);this.tour=null;this.toured=true;f.className='lt';f.children[0].textContent='That was the short way up';f.children[1].textContent='The full story is six districts, sixteen people to wake, and three endings that depend on how many of them you woke.';f.children[2].textContent='';$('#last').hidden=false;$('#last').textContent='Start the story';this.input.free();this.state='end';requestAnimationFrame(()=>f.classList.add('on'));return}
  this.state='play';this.cine.on=false;document.body.classList.remove('cine')
  await this.cover(q.name,async()=>{if(!this.tour||this.sim.n!==q.n)await this.load(q.n,TOURED);const s=this.sim;s.lock=false;s.hp=s.maxHp;q.set(s);s.events.length=0;s.goal=()=>({x:q.to[0],y:s.top(...q.to)+1.8,z:q.to[1],k:'go'});if(q.boss){const M=this.stage.bossM;M.visible=true;M.position.set(s.boss.x,31.4,s.boss.z)}this.tour={i,t:0,won:0,rode:false};this.camP=null;this.focus=null;this.input.clear();this.input.yaw=s.p.face;this.input.pitch=.14;LOOK.fade.value=0;this.counter(null);this.snd.music(q.boss?'boss':levels[q.n].music)})
  this.hint('tour');if(q.say)this.snd.say(q.say)
 }
 tourNext(){const T=this.tour;if(!T||this.busy)return;this.tourGo(T.i+1)}
 tourStep(d){
  const T=this.tour,q=STOPS[T.i];T.t+=d;if(!T.won&&q.ok(this.sim,T)){T.won=1e-6;this.hint(null);this.snd.play('check',{v:.7})}
  if(T.won&&(T.won+=d)>(q.hold||1.2))this.tourNext()
 }
 // ---- scenes talk to these
 beginScene(){document.body.classList.add('cine');this.input.clear();this.skipT=0;$('#skip').classList.remove('on')}
 endScene(n){document.body.classList.remove('cine');this.sim.lock=!!this.nextQ;this.camP=null;this.input.clear();const p=this.sim.p;if(!this.nextQ){this.input.yaw=p.face;this.input.pitch=.18;this.stage.gfx.dof=0;this.persist()}this.pose=null;this.spirit=null;this.look=null;this.lit=null;this.stage.hero.mood('calm');this.stage.iri(false);this.starVis=undefined;$('#skip').classList.remove('on');if(n==='fall')this.hint('move');if(n==='wake')this.hint('open')}
 showSkip(){if(this.choosing||this.wantP)return;$('#skip').classList.add('on');$('#skip').innerHTML=this.touch?'Skip scene':'<kbd>Enter</kbd> Skip scene';clearTimeout(this.sk);this.sk=setTimeout(()=>$('#skip').classList.remove('on'),2600)}
 skipScene(){if(this.focus&&!this.cine.on){this.snd.hush();return}if(this.sim.echo){this.sim.endEcho();return}if(this.cine.on&&!this.choosing&&!$('#fin').classList.contains('on')){this.cine.stop();this.prompt(null)}}
 pressed(k){if(this.presses.has(k)){this.presses.clear();return true}return false}
 prompt(k,t){this.wantP=k;this.presses.clear();const e=$('#hint');if(!k){e.classList.remove('on');e.style.opacity='';return}e.innerHTML=this.touch?`Tap anywhere to ${t.toLowerCase()}`:K('Q',t);e.classList.add('on');e.style.opacity=1}
 hint(k){this.hintN=k;this.hintT=k==='tour'?1e9:k?9:0;const e=$('#hint');if(!k){e.classList.remove('on');return}e.innerHTML=HINTS[k]();e.classList.add('on')}
 once(k){if(this.shown.has(k))return;this.shown.add(k);this.hint(k)}
 title(v){$('#ttl').classList.toggle('on',v)}
 card(){const L=this.sim.L,c=$('#card');c.children[0].textContent=L.name;c.children[1].textContent=['Iri, aged six','Iri, aged eight','Iri, aged ten','Iri, aged twelve','Iri, aged fourteen','Iri, aged fifteen'][this.sim.n];c.classList.add('on');clearTimeout(this.ct);this.ct=setTimeout(()=>c.classList.remove('on'),4600)}
 /** what someone gave you, or what an echo told you */
 gift(t,x,d=7){const e=$('#gift');e.children[0].textContent=t;e.children[1].textContent=x;e.classList.add('on');clearTimeout(this.gt);this.gt=setTimeout(()=>e.classList.remove('on'),d*1000)}
 days(){let n=0;for(const k of this.sim.awake)n+=PEOPLE[k]?.[3]||0;return n}
 counterNow(){this.counter(this.days(),true)}
 counter(v,small){const e=$('#days');e.hidden=v===null;if(v===null)return;e.classList.toggle('big',!small);const t=v.toLocaleString('en-US');if(e.firstChild.textContent!==t)e.firstChild.textContent=t}
 choose(v){this.choosing=v;this.picked=null;$('#choose').hidden=!v;if(v){this.input.free();document.querySelector('[data-pick=ask]').focus({preventScroll:true})}}
 pick(k){if(this.choosing)this.picked=k}
 page(k){const e=$('#pg');e.classList.toggle('on',k>0);if(k!==1)  {if(k===2)this.drawMark=0;return}
  const c=e.firstChild,g=c.getContext('2d');const gr=g.createLinearGradient(0,0,900,1180);gr.addColorStop(0,'#eedfbd');gr.addColorStop(.6,'#e2cd9f');gr.addColorStop(1,'#c9ae7c');g.fillStyle=gr;g.fillRect(0,0,900,1180);for(let i=0;i<5200;i++){g.fillStyle=`rgba(${Math.random()<.6?'110,74,30':'255,246,220'},${Math.random()*.06})`;g.fillRect(Math.random()*900,Math.random()*1180,1+Math.random()*3,1+Math.random()*22)}
  g.fillStyle='#4a3018';g.font='54px Marcellus';g.textAlign='center';g.fillText('The Crown of Noon',450,140);g.strokeStyle='#4a301877';g.lineWidth=2;g.beginPath();g.moveTo(130,172);g.lineTo(770,172);g.stroke();g.font='italic 36px Alegreya';g.textAlign='left';['The undersigned gives into the keeping','of the Crown one child, named below,','for a term of nine years,','being three thousand two hundred','and eighty-seven days of light.','','Name of the child:   Iri','Age:   six','','In return:   bread, for one winter.'].forEach((l,i)=>g.fillText(l,130,250+i*58));g.beginPath();g.moveTo(130,1040);g.lineTo(770,1040);g.stroke();g.font='26px Alegreya';g.fillText('Signed, or marked, by the bearer',130,1080);this.pageG=g}
 ending(k){
  const n=this.days(),s=this.sim,r=k==='take'&&this.ran||{awake:s.awake.size,echoes:s.echoes.size,clock:s.clock,falls:s.falls},T=Math.floor(r.clock/60),f=$('#fin');const D={full:['Afternoon','Three thousand, two hundred and eighty-seven people gave one day each. The sun came up, and then it did something nobody in Noon had ever seen. It moved. You spent the last coin on pears.','lt'],part:['A Short Day',`${n.toLocaleString('en-US')} people gave a day. It was enough for a few hours of morning, and nobody had to be carried up the stairs. Tomorrow you will knock on more doors.`,'lt'],take:['Noon, Again','You gave them nine more years. It was warm by breakfast. Your sister stood at the foot of the stairs until they asked her to move, and then she started telling people a story that wasn’t true.','dk']}[k]
  store.ends=[...new Set([...(store.ends||[]),k])];store.run=null;keep();this.counter(null);this.ui(false);f.className=D[2];f.children[0].textContent=D[0];f.children[1].textContent=D[1];f.children[2].textContent=`${r.awake} of 16 people woken · ${r.echoes} of 11 echoes found · ${T} min · ${r.falls} fall${r.falls===1?'':'s'}`;$('#last').hidden=k==='full';$('#last').textContent='Return to the Crown';this.toured=false;this.input.free();this.state='end';requestAnimationFrame(()=>f.classList.add('on'));if(k==='take')this.snd.music('quiet')
 }
 ui(v){$('#ui').classList.toggle('off',!v)}
 // ---- pause & panels
 pause(force){if(this.busy)return;if(this.state==='pause'){if(force)return;this.close();return}if(this.state!=='play'||this.choosing)return;this.state='pause';this.snd.hold(true);this.panel('story')}
 close(){$('#panel').hidden=true;if(this.state==='pause'){this.state='play';this.snd.hold(false);this.last=performance.now();this.input.clear();$('#cv').focus()}else if(this.state==='title')$('#menu').classList.remove('off')}
 panel(tab){
  this.input.free();const P=$('#panel'),B=$('#body'),t=this.state==='title';P.hidden=false;if(t)$('#menu').classList.add('off');P.querySelector('h2').textContent=t?'Sunkeeper':'Paused';$('#where').textContent=t?'':this.sim.L.name
  this.list($('#pl'),[[t?'Back':'Resume',()=>this.close()],['Story',()=>this.panel('story')],!t&&['People',()=>this.panel('people')],this.tour&&['Next stop',()=>{this.close();this.tourNext()}],!t&&['Last safe ground',()=>{this.sim.respawn();this.close()}],store.best>0&&['Districts',()=>this.panel('districts')],['Settings',()=>this.panel('settings')],['Controls',()=>this.panel('controls')],!t&&['Leave to title',()=>{this.persist();this.close();this.cine.on=false;document.body.classList.remove('cine');this.endScene('');this.toTitle()}]])
  const el=(h)=>{const s=document.createElement('section');s.innerHTML=h;return s};B.replaceChildren()
  if(tab==='people'){const s=this.sim,n=this.days();B.append(el(`<h3>${n?n.toLocaleString('en-US')+' days promised':'No days promised yet'}</h3><p style="margin:0 0 14px;color:#fbeed3b0;max-width:56ch">Nine years of light is 3,287 days. Wake the Stilled, and each will give up one day and bring their neighbours.</p>`));const d=document.createElement('section');d.className='led';d.innerHTML=levels.flatMap(L=>L.people.map(p=>[L,p.id])).map(([L,k])=>{const q=PEOPLE[k];return s.awake.has(k)?`<div><b>${q[0]}</b><b>${q[3]}</b><span>${q[1]}</span><span>${L.name}</span><i>${q[2]}</i></div>`:`<div class="no"><b>Someone in ${L.name.replace('The','the')}</b><b></b></div>`}).join('');B.append(d)}
  if(tab==='story'){const n=t?store.best:this.sim.n,got=t?new Set(store.run?.echoes||[]):this.sim.echoes,g=t||this.tour?'':objective(this.sim)
   B.append(el(`${g?`<h3>What to do now</h3><div class="st"><p>${g}</p></div>`:''}<h3>The story so far</h3>${STORY.slice(0,n+1).map(([a,b])=>`<div class="st"><b>${a}</b><p>${b}</p></div>`).join('')}`));const d=el(`<h3>Echoes, ${got.size} of 11</h3><p style="margin:0 0 14px;color:#fbeed3b0;max-width:56ch">Open the star on a gold ring and the light plays back what happened there. Each echo adds a second of light.</p><div class="led"></div>`);d.lastChild.innerHTML=Object.entries(ECHOES).filter(([k,e])=>e.n<=n||got.has(k)).map(([k,e])=>got.has(k)?`<div><b>${e.name}</b><span>${levels[e.n].name}</span><i>${e.note}</i></div>`:`<div class="no"><b>Not found yet</b><span>${levels[e.n].name}</span></div>`).join('');B.append(d)}
  if(tab==='districts'){const s=el('<h3>Districts</h3><div class="list"></div>');this.list(s.querySelector('.list'),levels.slice(0,store.best+1).map((L,i)=>[L.name,()=>{const w=store.run||{};this.close();this.state='play';this.start(i,null)}]));B.append(s)}
  if(tab==='controls')B.append(el(`<h3>Controls</h3><div class="keys">${[['W A S D','Walk'],['Mouse','Look. Arrow keys work too.'],['Space','Jump. Hold in the air to glide.'],['Shift','Dash'],['Q','Open or shut the star. Right mouse button also works.'],['F','Throw the star, or call it back. Left mouse button also works.'],['E','Wake someone, seat the star'],['Esc','Pause'],['H','Hide the interface for screenshots']].map(([a,b])=>`<kbd>${a}</kbd><span>${b}</span>`).join('')}</div><p style="color:#fbeed3b0">A gamepad works: A jump, B dash, X use, Y star, right trigger throw.</p>`))
  if(tab==='settings'){const s=el('<h3>Settings</h3><div class="set"></div>'),g=s.querySelector('.set'),o=store.opt;const seg=(lab,k,opts,f)=>{const l=document.createElement('span');l.textContent=lab;const d=document.createElement('div');d.className='seg';for(const [v,t] of opts){const b=document.createElement('button');b.textContent=t;b.setAttribute('aria-pressed',o[k]===v);b.onclick=async()=>{o[k]=v;keep();for(const x of d.children)x.setAttribute('aria-pressed',x===b);await f?.(v)};d.append(b)}g.append(l,d)},rng=(lab,k,a,b,f)=>{const l=document.createElement('label');l.textContent=lab;const i=document.createElement('input');i.type='range';i.min=a;i.max=b;i.step=.05;i.value=o[k];i.id='r-'+k;l.htmlFor=i.id;i.oninput=()=>{o[k]=+i.value;keep();f(+i.value)};g.append(l,i)}
   seg('Graphics','q',[['auto','Auto'],['low','Low'],['medium','Medium'],['high','High'],['ultra','Ultra']],async v=>{this.busy=true;await this.stage.setQuality(v==='auto'?(this.auto||guess()):v);this.stage.gfx.dyn=1;this.bench=[];this.busy=false});rng('Music','music',0,1,v=>this.snd.setVol('music',v));rng('Voices','voice',0,1,v=>this.snd.setVol('voice',v));rng('Effects','sfx',0,1,v=>this.snd.setVol('sfx',v));rng('Look speed','sens',.3,2.2,v=>this.input.sens=v);seg('Frame rate','fps',[[1,'Show'],[0,'Hide']],v=>{this.fps=v;$('#fps').hidden=!v});seg('Story mode','easy',[[1,'On'],[0,'Off']],v=>this.sim.easy=!!v);seg('Subtitles','subs',[[1,'On'],[0,'Off']]);seg('Camera sway','motion',[[1,'On'],[0,'Off']],v=>this.motion=v);const e=document.createElement('p');e.style.cssText='margin:18px 0 0;color:#fbeed3b0;max-width:56ch';e.textContent='In story mode the star never runs out, hits cost no hearts, and a Collector’s eye stays open for longer.';s.append(e);B.append(s)}
 }
 // ---- events from the simulation
 handle(e){
  const S=this.snd,f=this.stage.fx,p=this.sim.p,s=this.sim,st=s.star,pan=(x,z)=>{const a=Math.atan2(x-p.x,z-p.z)-this.input.yaw;return clamp(-sin(a)*min(1,hypot(x-p.x,z-p.z)/6),-.8,.8)}
  switch(e.type){
  case 'jump':S.play('jump',{v:.7});break
  case 'land':S.play('land',{v:clamp(e.v/16,.2,.9)});if(e.v>10)this.stage.shock(p.x,p.y,p.z,2.6,.30);if(e.v>7)f.emit(p.x,p.y+.08,p.z,{n:14,spread:2.2,size:.16,life:.6,drag:4,puff:1,c:[.16,.17,.2]});break
  case 'dash':S.play('dash',{v:.8});this.fovK=1;f.emit(p.x,p.y+.9,p.z,{n:26,r:.4,spread:1,size:.05,life:.7,c:[4,2.2,.8]});break
  case 'open':S.play('open',{v:e.far?.6:.9});if(!this.cine.on)S.play('stone',{v:.55});f.emit(st.x,st.y,st.z,{n:60,spread:6,size:.05,life:1,drag:2,c:[6,3,1]});this.pulse=1;this.stage.shock(st.x,p.y+.2,st.z,e.far?5:4.6,e.far?.75:.42);break
  case 'close':S.play('close',{v:.7});break;case 'dim':S.play('dim');break;case 'blind':S.play('dim');break
  case 'throw':S.play('throw');break;case 'recall':S.play('throw',{v:.5,r:1.3});break;case 'catch':S.play('catch',{v:.7});break
  case 'clink':S.play('white',{v:.4,r:.7});break
  case 'ring':S.play(e.big?'ringbig':'ring',{v:1});this.stage.shock(e.x,s.top(e.x,e.z),e.z,e.big?14:9,e.big?.6:.35);this.shake=max(this.shake,e.big?.6:.2);f.emit(e.x,e.y,e.z,{n:80,spread:7,size:.06,life:1.4,drag:1.6,c:[6,3.2,1]});if(this.sim.L.key==='choir'&&s.bells.filter(b=>b.rung).length===1)this.hint(null);break
  case 'gate':S.play('gate');f.emit(e.x,e.y+2,e.z,{n:70,r:3,spread:2,size:.07,life:1.6,c:[6,2,.5]});break
  case 'kindle':{S.play('kindle');f.emit(e.x,e.y+1.2,e.z,{n:70,r:.5,v:[0,1.6,0],spread:1.4,size:.05,life:1.8,c:[6,3.2,1]});this.counterNow();S.hush();this.focus={id:e.id,t:0};S.say(TALK[e.id],{then:()=>{this.focus=null;if(e.id==='nima')this.once('glide');const g=GIFTS[e.id];if(g){this.gift(...g);S.play('check',{v:.7});if(e.id==='sela')s.hp=s.maxHp}}});this.persist();break}
  case 'say':if(e.id==='bridge'){}S.say(TALK[e.id]||[]);({bridge:'open',glide:'glide',ice:'ice',swap:'ice',eye:'parry',wraith:'wraith',lake:'throw',bell:'throw',melt:'ice',dishA:'dish',dishB:'dish'})[e.id]&&this.once({bridge:'open',glide:'glide',ice:'ice',swap:'ice',eye:'parry',wraith:'wraith',lake:'throw',bell:'throw',melt:'ice',dishA:'dish',dishB:'dish'}[e.id]);this.persist();break
  case 'dish':S.play('ringbig',{v:.8});S.play('stone',{v:.5});this.shake=.25;this.hint(null);f.emit(e.x,e.y,e.z,{n:120,r:.6,v:[0,2.5,0],spread:3,size:.07,life:1.5,c:[7,3.8,1.2]});break
  case 'echo':{S.play('kindle',{v:.8});this.hint(null);this.stage.echoStart(s.spots.find(q=>q.id===e.id));f.emit(e.x,e.y+.1,e.z,{n:90,r:1.6,v:[0,1.8,0],spread:.6,size:.05,life:2,c:[6,3.2,1.1]});s.echo.dur=1e9;S.say(ECHOES[e.id].lines,{clear:true,gap:.4,then:()=>{if(s.echo?.id===e.id)s.echo.dur=s.echo.t+.9}});break}
  case 'echoend':S.hush();this.stage.echoEnd();S.play('check',{v:.6});this.gift(ECHOES[e.id].name,ECHOES[e.id].note,9);if(this.tour)this.tour.echo=true;this.persist();break
  case 'scene':S.hush();this.cine.play(e.id);break
  case 'stitch':S.play('stitch');if(s.n===0)S.say(['ride1']);break
  case 'rideend':this.fovK=0;if(this.tour)this.tour.rode=true;S.play('land',{v:.4});this.persist();break
  case 'check':S.play('check',{v:.7});this.persist();break
  case 'hurt':S.play('hurt');this.shake=.4;LOOK.hurt.value=1;break
  case 'down':case 'respawn':this.camP=null;LOOK.cold.value=1;break
  case 'fell':S.play('fell');if(!s.easy&&s.falls-this.fell0>=4)this.once('easy');LOOK.cold.value=1;if(s.L.key==='choir'&&s.falls>1)this.hint('swim');break
  case 'eyestart':S.play('count',{v:.8,pan:0});break;case 'eyewhite':S.play('white',{pan:pan(e.x,e.z)});break
  case 'eyefire':S.play('fire');f.emit(e.x,e.y,e.z,{n:20,spread:4,c:[8,2,1]});break
  case 'eyebreak':S.play('break');this.stage.shock(e.x,e.y-1.5,e.z,8,.8);this.shake=.4;this.slowT=.35;f.emit(e.x,e.y,e.z,{n:160,r:.8,spread:8,size:.08,life:1.6,g:6,c:[7,3,.8]});break
  case 'wraith':S.play('wraith',{pan:pan(e.x,e.z)});break;case 'burn':S.play('burn',{pan:pan(e.x,e.z)});f.emit(e.x,e.y,e.z,{n:70,r:.6,v:[0,1.5,0],spread:1.6,size:.09,life:1.2,c:[7,2.6,.6]});break
  case 'strike':S.play('white',{v:.25,r:.5});break;case 'boom':S.play('boom');this.shake=.45;this.stage.shock(e.x,e.y,e.z,6,1.1);f.emit(e.x,e.y+.2,e.z,{n:70,r:1.5,v:[0,4,0],spread:4,size:.13,life:.8,g:9,c:[8,3,.8]});break
  case 'ring1':S.play('pulse');break;case 'heart':S.play('ringbig');this.shake=.6;this.hint(null);break
  case 'chain':S.play('chain');this.stage.shock(e.x,e.y-1,e.z,14,1);this.shake=.7;this.slowT=.5;f.emit(e.x,e.y,e.z,{n:220,r:.6,spread:9,size:.09,life:1.8,g:7,c:[8,4,1.2]});if(e.n<3){S.say(TALK['boss'+e.n],{clear:true});if(!this.tour)this.hint('boss'+e.n)}break
  }
 }
 // ---- frame
 frame(now){
  requestAnimationFrame(t=>this.frame(t));let d=min(.1,max(0,(now-this.last)/1000));this.last=now;if(document.hidden)return
  if(this.nextQ&&!this.cine.on){const f=this.nextQ;this.nextQ=null;f();return}
  if(this.busy||!this.stage?.D)return
  this.measure(d);if(this.state==='pause'){return}
  this.tick(d);this.stage.render()
 }
 measure(d){
  const b=this.bench||(this.bench=[]);b.push(d);if(b.length<50)return;b.sort((x,y)=>x-y);const m=b[30];this.bench=[];const g=this.stage.gfx,auto=store.opt.q==='auto'
  if(m>.0245){if(g.dyn>.66)g.dyn=max(.64,g.dyn-(m>.04?.18:.09));else if(auto&&this.state==='title'&&g.q!=='low'){const q=this.auto=g.q==='high'?'medium':'low';this.busy=true;this.stage.setQuality(q).then(()=>{g.dyn=1;this.busy=false})}}else if(m<.0172&&g.dyn<1&&(this.upT=(this.upT||0)+1)>3){this.upT=0;g.dyn=min(1,g.dyn+.06)}
  if(this.fps){const e=$('#fps');e.textContent=Math.round(1/m)+' fps · '+g.w+'×'+g.h+' · '+g.q}
 }
 tick(d){
  if(this.slowT>0){this.slowT-=d;d*=.35}d*=this.slow;this.time+=d;const s=this.sim,p=s.p,S=this.stage,I=this.input
  if(this.state==='title'){this.titleT+=d;S.update(d,{guide:false,pillar:false,shadowAt:null});const a=.25*sin(this.titleT*.05)-.55,c=S.cam;c.position.set(-1.2+sin(a)*6.4*0+this.titleT*0-.6*sin(this.titleT*.06),1.75+.12*sin(this.titleT*.11),-.8+.4*sin(this.titleT*.05));c.lookAt(1.5,2.35,9);if(c.fov!==52){c.fov=52;c.updateProjectionMatrix()}S.gfx.dof=.25;S.gfx.focusDist=6;const st=s.star,w=Math.floor(this.titleT/9)%2===1;if(w!==st.open&&this.titleT>4){st.open=w;st.big=w?26:0}this.acc+=d;while(this.acc>=DT){s.step({});this.acc-=DT}s.events.length=0;this.snd.update(d);return}
  if(this.state!=='play'&&this.state!=='end')return
  this.cine.update(d);const cine=this.cine.on
  const k=I.poll(d);if(this.focus&&!cine){k.x=k.z=0;k.jump=k.dash=k.toss=k.pulse=false;if(k.use&&this.focus.t>.4)this.snd.hush()}
  if(s.echo&&!cine)this.watch(k,d);else this.ecAge=(this.ecAge||0)+d;document.body.classList.toggle('echo',!!s.echo||!!this.focus&&this.focus.t>.25);if(this.focus&&!this.focus.sk&&this.focus.t>.25){this.focus.sk=1;$('#skip').innerHTML=this.touch?'Skip':'<kbd>E</kbd> Skip'}
  this.acc+=d;let first=true;while(this.acc>=DT){s.step(first?k:{x:k.x,z:k.z,yaw:k.yaw,hold:k.hold});first=false;this.acc-=DT}if(first){for(const q of ['jump','dash','toss','pulse','use'])if(k[q])I.edge[q]=true}
  const ev=s.events;s.events=[];for(const e of ev)this.handle(e);if(s.lock&&!cine&&!this.cine.on&&!this.nextQ)s.lock=false
  this.extra?.(d);this.spirit?.(d);this.snd.update(d)
  const L=this.sim.L.key,hi=clamp((p.y-3)/20);this.snd.loop('wind',(L==='archive'?.35:.5)+.4*hi+(p.glide?.5:0));this.snd.loop('rush',p.ride?.5:p.glide?.25:0);this.snd.loop('forge',L==='foundry'?.5:0)
  if(this.showHero!==false){const n=this.stage.hero.walker.n,r=p.ground&&!p.ride;if(r&&n!==this.stepN){this.stepN=n;const q=s.plats.find(a=>a.id===p.ground);this.snd.play((q?.look==='grass'?'grass':'step')+(n&3),{v:cine?.3:.5});if(q?.look==='grass'||L==='crown')this.stage.puff(L==='crown')}}
  if(this.focus)this.focus.t+=d;LOOK.hurt.value*=exp(-d*3.2);LOOK.cold.value*=exp(-d*2.4);LOOK.cold.value=max(LOOK.cold.value,s.blind&&!cine?.65:0)
  S.update(d,{pose:this.pose,starVis:this.starVis,starK:cine&&this.cine.track?.dof>.45||s.echo?.42:1,guide:!cine,showHero:this.showHero,bossFree:this.bossFree,still:cine,voice:this.snd.lip(),look:this.look,cineL:this.lit,face:0,pillar:!cine})
  if(this.showSun&&S.sunM){const q=U.uLightDir.value;S.sunM.position.set(p.x+q.x*150,30+q.y*150,118+q.z*150)}
  if(cine)this.cine.camera(S.cam,this.time);else this.camera(d);if(this.shake>.01&&this.motion){const a=this.shake*.09;S.cam.position.x+=(Math.random()-.5)*a;S.cam.position.y+=(Math.random()-.5)*a;this.shake*=exp(-d*6)}
  if(this.drawMark!==undefined&&this.pageG){this.drawMark+=d;const g=this.pageG,t=clamp(this.drawMark/2.2);g.save();g.beginPath();g.moveTo(450,960);g.arc(450,960,150,-1.6,-1.6+t*6.4);g.closePath();g.clip();sunMark(g,450,962,40);g.restore();if(t>=1)this.drawMark=undefined}
  this.hud(d);if(this.tour)this.tourStep(d)
 }
 /** a camera that has come close to a face: side is how far round, d how far away */
 face(P,{side=.55,d=1.3,up=.0,lead=.13,low=.02}={}){const f=P.f,h=f.hd,a=f.yw+side,S=Math.max(.8,P.root.scale.x),D=d*S;return [[h.x+sin(a)*D,h.y+up,h.z+cos(a)*D],[h.x+sin(f.yw)*lead*D,h.y-low,h.z+cos(f.yw)*lead*D]]}
 /** a warm key from the camera's side and a cold edge from behind */
 lamp(P,side=.55,key=[1,.74,.48],rim=[.42,.58,1],k=1){return {at:()=>{const h=P.f.hd;return [h.x,h.y,h.z]},get face(){return P.f.yw},l:[[-1.25*Math.sign(side||1),.55,1.15,key,3.4*k],[1.0*Math.sign(side||1),.75,-1.15,rim,5.2*k]]}}
 /** a place on the little stage an echo is played on: x across, z the way it faces */
 onStage(q,x,z){const c=cos(q.ry),n=sin(q.ry);return [q.x+x*c+z*n,q.z-x*n+z*c]}
 /** step back to where you can see, and look */
 watch(k,d){
  const s=this.sim,p=s.p,q=s.echo.q,E=ECHOES[q.id],[x,z]=this.onStage(q,...(E.hero||[-.75,-2.0])),D=hypot(x-p.x,z-p.z);this.ecAge=0;k.x=k.z=0;k.jump=k.dash=k.toss=k.use=false;if(s.echo.t<.5)k.pulse=false
  if(D>.35&&s.echo.t<1.8){k.z=min(1,D*.7);k.yaw=Math.atan2(x-p.x,z-p.z)}else{let a=Math.atan2(q.x-p.x,q.z+.4*cos(q.ry)-p.z)-p.face;a=Math.atan2(sin(a),cos(a));p.face+=a*min(1,d*6)}
  if(s.echo.t<.1){const e=$('#skip');e.innerHTML=this.touch?'Skip':'<kbd>Enter</kbd> Skip'}
 }
 camera(d){
  const s=this.sim,p=s.p,I=this.input,c=this.stage.cam,R=p.ride;let D=5.0*(I.zoom||1),fov=56,h=1.62
  if(R){D=6.6;fov=72;I.idle=min(I.idle,2);if(R.t>-.5){let a=p.face-I.yaw;a=Math.atan2(sin(a),cos(a));I.yaw+=a*min(1,d*2.4);I.pitch=mix(I.pitch,.12,min(1,d*1.6))}}else if(p.glide){D=6.4;fov=66}else if(I.idle>1.6&&hypot(p.vx,p.vz)>4){let a=p.face-I.yaw;a=Math.atan2(sin(a),cos(a));if(Math.abs(a)<2.4)I.yaw+=a*min(1,d*.75)}
  if(s.boss?.on){D=7.4;fov=62}if(s.star.open&&s.star.mode==='held'){D+=.5;fov+=3}this.fovK=(this.fovK||0)*exp(-d*3.4);fov+=this.fovK*9*this.motion
  let ty=I.yaw,tp=I.pitch,tx=p.x,tz=p.z,tyy=p.y+h
  if(this.focus){const q=s.people.find(a=>a.id===this.focus.id);const mx=(p.x+q.x)/2,mz=(p.z+q.z)/2,a=Math.atan2(q.x-p.x,q.z-p.z)-.95;tx=mx+(q.x-mx)*.35;tz=mz+(q.z-mz)*.35;tyy=q.y+1.32;D=3.1;fov=40;ty=a;tp=.06
   // after their first words, come in close
   const P=this.stage.people.find(a=>a.id===this.focus.id),v=this.snd.cur,F=this.focus;if(v&&v.id!==F.l){F.l=v.id;F.n=(F.n||0)+1;F.c=0}F.c=(F.c||0)+d;const near=P&&F.n>1;if(near!==F.near){F.near=near;this.camP=null}if(near){const sd=F.n%2?-.5:.55;F.shot=this.face(P,{side:sd*(1-.02*F.c),d:1.45-.05*F.c,up:.02});this.lit=this.lamp(P,sd)}else this.lit=null}else if(!s.echo&&this.lit&&!this.cine.on)this.lit=null
  const cp=cos(tp),off=this.focus?0:.42,rx=-cos(ty)*off,rz=sin(ty)*off,G=[tx+rx,tyy,tz+rz];let dir=[-sin(ty)*cp,sin(tp),-cos(ty)*cp]
  // keep the boom out of masonry
  let k=D;for(let i=3;i<=12;i++){const q=D*i/12,x=G[0]+dir[0]*q,y=G[1]+dir[1]*q,z=G[2]+dir[2]*q;let hit=false;for(const o of s.walls){if(o.person)continue;if(o.w){const C=cos(o.ry),S=sin(o.ry),X=x-o.x,Z=z-o.z;if(Math.abs(X*C-Z*S)<o.w/2+.25&&Math.abs(X*S+Z*C)<o.l/2+.25&&y<s.top(o.x,o.z)+(o.h>8?7:o.h))hit=true}else if(o.r>.3&&hypot(x-o.x,z-o.z)<o.r+.22&&y<s.top(o.x,o.z)+o.h)hit=true;if(hit)break}if(hit){k=max(1.1,D*(i-1)/12);break}}
  const T=[G[0]+dir[0]*k,G[1]+dir[1]*k,G[2]+dir[2]*k];for(const q of s.plats){if(q.t==='bridge'||q.t==='ice')continue;const y=s.top===undefined?null:null}const gy=this.ground(T[0],T[2],p.y);if(gy!==null&&T[1]<gy+.35)T[1]=gy+.35
  if(s.L.key==='crown'&&p.y>28){const q=hypot(T[0],T[2]-132);if(q>25){T[0]*=25/q;T[2]=132+(T[2]-132)*25/q;T[1]+=min(2.6,(q-25)*.4)}if(T[2]>147.4){T[1]+=min(1.6,(T[2]-147.4)*.4);T[2]=147.4}} // the towers stand just past the rail
  const Z=s.echo;if(Z){const q=Z.q,E=ECHOES[q.id],C=E.cam||[3.1,1.2,.75],m=1.16-.2*min(1,Z.t/9),a=this.onStage(q,C[0]*m,C[2]*m),b=this.onStage(q,-.15,.2);T[0]=a[0];T[1]=q.y+C[1];T[2]=a[1];G[0]=b[0];G[1]=q.y+.92;G[2]=b[1];fov=40;this.lit=null
   // cut to whoever is talking, but never on the first beat and never for less than a breath
   const v=this.snd.cur,W=v&&Z.t>2.4?this.stage.who(v.sp):null,K=this.ecC||={};if(Z.t<.2){K.P=null;K.t=9;K.q=0}K.t+=d;K.q=v?0:K.q+d;if((W?W!==K.P&&K.t>1.3:K.P&&K.q>.75)&&W!==this.stage.hero){K.P=W;K.t=0;K.n=(K.n||0)+1;const L=this.stage.ec.list,o=W&&L.find(P=>P!==W);if(W){const f=W.f,w=o?Math.atan2(sin(Math.atan2(o.f.hd.x-f.hd.x,o.f.hd.z-f.hd.z)-f.yw),cos(Math.atan2(o.f.hd.x-f.hd.x,o.f.hd.z-f.hd.z)-f.yw)):0;K.side=W.ps==='ride'?1.2:W.ps==='carry'?.5:(w>0?-1:1)*.62}this.camP=null}
   if(K.P&&this.stage.ec.list.includes(K.P)){const [A,B]=this.face(K.P,{side:K.side*(1-.03*K.t),d:1.75-.07*K.t,up:.03});for(let i=0;i<3;i++){T[i]=A[i];G[i]=B[i]}fov=31;this.lit=this.lamp(K.P,K.side,[1,.78,.5],[1,.72,.35],.8);this.stage.gfx.focusDist=1.6;K.near=1}else K.near=0}
  else if(this.lit)this.lit=null
  if(this.focus?.near){const [A,B]=this.focus.shot;for(let i=0;i<3;i++){T[i]=A[i];G[i]=B[i]}fov=30}
  if(!this.camP||hypot(this.camP[0]-T[0],this.camP[1]-T[1],this.camP[2]-T[2])>30){this.camP=[...T];this.camL=[...G];this.camF=fov}
  const sl=Z?3.6:this.ecAge<1?3.6+this.ecAge*12:0,e=1-exp(-d*(sl||(this.focus?5:R?9:16))),e2=1-exp(-d*(sl||(this.focus?5:14)));for(let i=0;i<3;i++){this.camP[i]+=(T[i]-this.camP[i])*e;this.camL[i]+=(G[i]-this.camL[i])*e2}this.camF+=(fov-this.camF)*(1-exp(-d*4.5));c.position.set(...this.camP);c.lookAt(this.camL[0],this.camL[1],this.camL[2]);if(Math.abs(c.fov-this.camF)>.02){c.fov=this.camF;c.updateProjectionMatrix()}
  this.stage.gfx.dof=this.focus?this.focus.near?.65:min(.6,this.focus.t*.6):Z?this.ecC?.near?.6:min(.3,Z.t*.2):0;this.stage.gfx.focusDist=Z&&this.ecC?.near||this.focus?.near?hypot(T[0]-G[0],T[1]-G[1],T[2]-G[2]):this.focus||Z?3.1:k
 }
 ground(x,z,y){let b=null;for(const q of this.sim.plats){if(q.t==='bridge'||q.t==='ice')continue;let h=null;if(q.r?hypot(x-q.x,z-q.z)<q.r:q.w&&!q.a&&Math.abs(x-q.x)<q.w/2&&Math.abs(z-q.z)<q.l/2)h=q.h?this.sim.top(x,z):q.y;if(h!==null&&h<y+4&&(b===null||h>b))b=h}return b}
 hud(d){
  const s=this.sim,st=s.star,p=s.p,n=Math.ceil(st.light*9);this.petals.forEach((e,i)=>e.classList.toggle('on',i<n));this.hpE[3].hidden=s.maxHp<4;$('#ring').classList.toggle('open',st.open);$('#ring').classList.toggle('blind',s.blind);this.hpE.forEach((e,i)=>e.classList.toggle('on',i<s.hp))
  const a=this.focus||this.cine.on?null:s.near(),A=$('#act');A.hidden=!a;if(a){const t=a.k==='kindle'?`Wake ${a.id==='maren'?'her':'them'}`:'Seat the star';const h=`<kbd>E</kbd> ${t}`;if(A.innerHTML!==h)A.innerHTML=h}
  {const e=$('#goal'),o=this.tour||this.cine.on?'':objective(s);if(o!==this.goalT){this.goalT=o;if(o)e.textContent=o;e.classList.toggle('on',!!o);e.classList.add('new');this.goalN=6}if(this.goalN>0&&(this.goalN-=d)<=0)e.classList.remove('new')}
  if(!s.star.open&&!this.cine.on&&!this.tour&&!s.blind){const q=s.spots.find(q=>!s.echoes.has(q.id)&&hypot(q.x-p.x,q.z-p.z)<4.5&&Math.abs(q.y-p.y)<2);if(q&&this.nearE!==q.id&&(s.echoes.size<2||q.id==='ec1')){this.nearE=q.id;this.hint('echo')}else if(!q)this.nearE=null}
  if(this.hintT>0){this.hintT-=d;if(this.hintT<=0&&!['dark','boss0','boss1','boss2'].includes(this.hintN))$('#hint').classList.remove('on')}
  const c=this.stage.cam,proj=(x,y,z)=>{const v=c.position.clone().set(x,y,z).project(c);return [v.x,v.y,v.z]};const g=this.cine.on||this.focus||s.blind||s.echo?null:s.goal(),M=$('#mark');if(g){let [x,y,z]=proj(g.x,g.y+.5,g.z);const D=hypot(g.x-p.x,g.z-p.z);if(z>1){x=-x;y=-.8}const vis=D>6;M.style.opacity=vis?.95:0;x=clamp(x,-.92,.92);y=clamp(y,-.72,.84);M.style.transform=`translate(${(x*.5+.5)*innerWidth}px,${(.5-y*.5)*innerHeight}px)`;const t=Math.round(D)+' m';if(M.lastChild.textContent!==t)M.lastChild.textContent=t}else M.style.opacity=0
  const e=s.eyes.find(e=>!e.dead&&e.t>=0),R=$('#ring3');R.hidden=!e||this.cine.on;if(e){const [x,y,z]=proj(e.x,e.y,e.z),w=e.t>=1.05;R.hidden=z>1;R.style.transform=`translate(${(x*.5+.5)*innerWidth}px,${(.5-y*.5)*innerHeight}px)`;const q=$('#arc');q.setAttribute('stroke-dasharray',`${clamp(e.t/1.05)*100} 100`);q.setAttribute('stroke',w?'#fff':'#ff7a3c');q.setAttribute('stroke-width',w?9:5)}
 }
}
addEventListener('keydown',e=>{if(e.code==='KeyH'&&!e.repeat)$('#ui').classList.toggle('off')})
addEventListener('resize',()=>game.stage&&(game.stage.gfx.w=0))
const game=new Game;globalThis.SK={game,U,LOOK,store}
if(!globalThis.SK_TEST)game.boot().catch(e=>{console.error(e);game.progress(0,'The city would not load. This game needs a browser with WebGL 2.')})
