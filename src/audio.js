// Music, voices and effects. Voices also drive subtitles, so timing works with the sound off.
import {LINES,NAMES,PEOPLE} from './script.js'
const SX='step0 step1 step2 step3 grass0 grass1 grass2 grass3 jump land dash open close stone throw catch ring ringbig kindle check hurt fell count white fire break burn wraith stitch gate boom pulse chain ui dim wind rush forge hit_wood hit_clay hit_brass hit_stone hit_soft hit_break'.split(' ')
export class Sound{
 constructor(url){this.url=url;this.b={};this.vol={music:.8,sfx:.9,voice:1};this.q=[];this.cur=null;this.dur={};this.onLine=()=>{}}
 async meta(){this.dur=JSON.parse(await (await this.url('vo.json')).text());this.lips=JSON.parse(await (await this.url('lips.json')).text());this.pack=(async()=>{const b=await (await this.url('audio.pack')).arrayBuffer(),n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));return k=>{const e=h[k];return e&&b.slice(4+n+e[0],4+n+e[0]+e[1])}})()}
 unlock(){if(this.c){if(this.c.state==='suspended'&&!this.held)this.c.resume();return}
  try{const c=this.c=new (window.AudioContext||window.webkitAudioContext)();const g=v=>{const n=c.createGain();n.gain.value=v;return n};this.master=g(1);const lim=c.createDynamicsCompressor();lim.threshold.value=-8;lim.ratio.value=8;this.master.connect(lim).connect(c.destination);this.mus=g(this.vol.music);this.duck=g(1);this.sd=g(1);this.sfx=g(this.vol.sfx);this.vo=g(this.vol.voice*1.3);this.mus.connect(this.duck).connect(this.master);this.sfx.connect(this.sd).connect(this.master);this.vo.connect(this.master)
   for(const s of SX)this.get('sx/'+s);if(this.want){const w=this.want;this.want=null;this.music(w.n,w.o)}}catch{this.c=null}}
 get(p){return this.b[p]||=(async()=>{try{const d=p.startsWith('mu/')?await (await this.url(p+'.mp3')).arrayBuffer():(await this.pack)(p);return await this.c.decodeAudioData(d)}catch{return null}})()}
 setVol(k,v){this.vol[k]=v;const n={music:this.mus,sfx:this.sfx,voice:this.vo}[k];if(n)n.gain.setTargetAtTime(k==='voice'?v*1.3:v,this.c.currentTime,.05)}
 async play(n,{v=1,r=1,pan=0,loop=false}={}){if(!this.c||this.c.state!=='running')return null;const b=await this.get('sx/'+n);if(!b)return null;const s=this.c.createBufferSource(),g=this.c.createGain(),p=this.c.createStereoPanner();s.buffer=b;s.loop=loop;s.playbackRate.value=r*(loop?1:.96+Math.random()*.08);g.gain.value=v;p.pan.value=pan;s.connect(g).connect(p).connect(this.sfx);s.start();return {s,g,p}}
 loop(n,v){this.loops||={};if(!this.c)return;const l=this.loops[n];if(l===undefined){if(v<.01)return;this.loops[n]=null;this.play(n,{v:0,loop:true}).then(o=>{o?this.loops[n]=o:delete this.loops[n]})}else if(l)l.g.gain.setTargetAtTime(v,this.c.currentTime,.25)}
 async music(n,{loop=true,fade=1.8}={}){
  if(!this.c){this.want={n,o:{loop,fade}};return}if(this.mn===n&&loop)return;this.mn=n;const t=this.c.currentTime;if(this.m){const o=this.m;o.g.gain.setTargetAtTime(0,t,fade/3);setTimeout(()=>{try{o.s.stop()}catch{}},fade*1600)}this.m=null;if(!n)return
  const b=await this.get('mu/'+n);if(!b||this.mn!==n)return;const s=this.c.createBufferSource(),g=this.c.createGain();s.buffer=b;s.loop=loop;g.gain.value=0;g.gain.setTargetAtTime(1,this.c.currentTime,fade/3);s.connect(g).connect(this.mus);s.start();this.m={s,g,t:this.c.currentTime}
 }
 musicTime(){return this.m&&this.c?this.c.currentTime-this.m.t:-1}
 // ---- voices
 say(ids,{clear=false,gap=.28,then=null}={}){if(clear)this.hush();ids.forEach((id,i)=>this.q.push({id,gap:i?gap:.05,then:i===ids.length-1?then:null}))}
 hush(){const f=[this.cur,...this.q].find(x=>x?.then)?.then;this.q.length=0;if(this.cur){try{this.cur.src?.s.stop()}catch{}this.cur=null;this.onLine(null)}f?.();this.dip(1,1,.3)}
 /** music and effects step back while someone speaks */
 dip(m,x,t){if(!this.duck)return;const n=this.c.currentTime;this.duck.gain.setTargetAtTime(m,n,t);this.sd.gain.setTargetAtTime(x,n,t)}
 /** who is speaking, and the shape of their mouth right now */
 lip(){const c=this.cur;if(!c)return null;const L=this.lips?.[c.id],k=c.e*20+.6,i=k|0,f=k-i,g=s=>((+(s[i]||0))*(1-f)+(+(s[i+1]||0))*f)/9;return {id:c.id,sp:c.sp,o:L?g(L[0]):.4+.4*Math.sin(c.e*19),w:L?g(L[1])*2-1:0}}
 get talking(){return !!this.cur||this.q.length>0}
 update(dt){
  if(this.cur){this.cur.t-=dt;this.cur.e+=dt;if(this.cur.t<=0){const f=this.cur.then;this.cur=null;this.onLine(null);f?.()}return}
  const n=this.q[0];if(!n){if(this.ducked&&this.duck){this.ducked=false;this.dip(1,1,.5)}return}
  n.gap-=dt;if(n.gap>0)return;this.q.shift();const L=LINES[n.id];this.cur={...n,sp:L[0],e:0,t:(this.dur[n.id]||L[1].length*.065+.6)+.1};this.onLine({who:NAMES[L[0]]||PEOPLE[L[0]]?.[0]||'',text:L[1],id:n.id,sp:L[0]})
  if(this.c&&this.c.state==='running'){this.ducked=true;this.dip(.3,.7,.12);const me=this.cur;this.get('vo/'+n.id).then(b=>{if(!b||this.cur!==me)return;const s=this.c.createBufferSource();s.buffer=b;s.connect(this.vo);s.start();me.src={s}})}
  const nx=this.q[0];if(nx&&this.c)this.get('vo/'+nx.id)
 }
 hold(v){this.held=v;if(this.c)v?this.c.suspend():this.c.resume()}
}
