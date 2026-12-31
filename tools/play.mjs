// Drives the built game deterministically and takes pictures. Usage: node tools/play.mjs script.mjs
import {createServer} from 'http';import {readFileSync,existsSync,writeFileSync} from 'fs';import {join,extname} from 'path';import pw from 'playwright'
const dist=join(new URL('..',import.meta.url).pathname,'dist'),T={'.html':'text/html','.js':'text/javascript','.json':'application/json'}
export async function launch({w=1280,h=720,touch=false}={}){
 const srv=createServer((q,r)=>{let u=q.url.split('?')[0];if(u==='/')u='/index.html';const f=join(dist,u);if(!existsSync(f)){r.statusCode=404;return r.end()}r.setHeader('content-type',T[extname(f)]||'application/octet-stream');r.end(readFileSync(f))}).listen(0)
 const b=await pw.chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:touch}),errs=[];p.on('console',m=>{const t=m.text();if(m.type()==='error'){errs.push(t);console.log('[err]',t.slice(0,900))}});p.on('pageerror',e=>{errs.push(e.message);console.log('PAGEERR',e.stack?.slice(0,900))})
 await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForFunction(()=>window.SK?.game?.state==='title'&&!SK.game.busy,null,{timeout:120000,polling:200})
 await p.evaluate(()=>{const g=SK.game;g.real=g.frame;g.frame=()=>{};g.stage.gfx.r.debug.checkShaderErrors=true;window.go=async(sec,f=1/30)=>{const n=Math.round(sec/f);for(let i=0;i<n;i++){if(g.nextQ&&!g.cine.on){const q=g.nextQ;g.nextQ=null;await q()}g.busy=false;g.tick(f)}};window.draw=()=>{g.stage.render()}})
 const shot=async n=>{await p.evaluate(()=>draw());await p.screenshot({path:`${process.env.SHOTS||'.'}/${n}.jpg`,type:'jpeg',quality:92})}
 return {p,errs,shot,go:(s,f)=>p.evaluate(([s,f])=>go(s,f),[s,f]),close:async()=>{await b.close();srv.close()}}
}
