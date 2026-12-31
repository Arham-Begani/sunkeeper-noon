const {chromium}=require('playwright')
const {pathToFileURL}=require('url')
const game=pathToFileURL(require('path').resolve('SUNKEEPER-Stitch-the-Sky.html')).href
async function main(){
 const {run}=await import('./route.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']})
 try{
 for(let touch of [true,false]){
  let rows=[]
  run(touch?1:-1,!touch,touch,(w,i)=>{
   let x=i.x||0,z=i.z||0
   let op=['jump','dash','pulse','use','alt'].filter(k=>i[k]&&(k!=='use'||!i.alt))
   let last=rows.at(-1)
   if(!last||op.length||last[0]===14||Math.abs(x-last[1])>.001||Math.abs(z-last[2])>.001)rows.push([1,x,z,op])
   else last[0]++
  },!touch)
  const page=await browser.newPage({hasTouch:touch,viewport:touch?{width:390,height:844}:{width:1152,height:648}})
  let errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());else if(msg.type()==='log')console.log(msg.text())})
  await page.addInitScript(()=>{window.requestAnimationFrame=fn=>window.nextFrame=fn;performance.now=()=>5000})
  await page.goto(game)
  await page.waitForFunction(()=>!!window.nextFrame,null,{polling:100,timeout:25000})
  await page.evaluate(()=>{
   window.$=s=>document.querySelector(s)
   window.clock=performance.now()+.5
   window.turn=(n=0)=>{clock+=n*1000/120;window.nextFrame(clock)}
   turn()
  })
  await page.mouse.move(250,300);await page.mouse.down();await page.mouse.move(320,350);await page.mouse.move(250,300);await page.mouse.up()
  await page.evaluate(()=>{document.querySelector('#menu').click();document.querySelector('#reset').click()})
  await page.waitForTimeout(100)
  await page.evaluate(()=>{clock=performance.now()+.5;turn()})
  await page.screenshot({path:'open'+touch+'.jpg'})
  let status=await page.evaluate(({rows,touch})=>{
   let down=[],id=42,N=0
   let stick=$('#stick'),r=stick.getBoundingClientRect()
   const ptr=(el,type,x,y,id)=>el.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:id,clientX:x,clientY:y,bubbles:true,cancelable:true}))
   const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
   let prev=''
   for(let [n,x,z,ops] of rows){
    if(touch){
     ptr(stick,N?'pointermove':'pointerdown',r.left+r.width*(.5+.32*x),r.top+r.height*(.5-.32*z),id)
     for(let op of ops){
      let b=$('[data-move='+op+']')
      if(!b.getBoundingClientRect().width)throw Error('Invisible '+op+' at '+N+' '+$('#goal').textContent+' '+$('#metres').textContent+' '+$('#talk').textContent)
      ptr(b,'pointerdown',1,1,id+1);ptr(b,'pointerup',1,1,id+1)
     }
    }else{
     let keys=[x<0?'KeyA':x>0?'KeyD':'',z<0?'KeyS':z>0?'KeyW':'',...ops.map(op=>({jump:'Space',dash:'ShiftLeft',use:'KeyE',alt:'KeyF',pulse:'KeyQ'})[op])].filter(Boolean)
     down.forEach(k=>{if(!keys.includes(k))key(k,false)})
     keys.forEach(k=>{if(!down.includes(k))key(k,true)});down=keys
    }
    turn(n);N+=n
    if(prev!==$('#area').textContent){prev=$('#area').textContent;console.log(prev+' '+N)}
   }
   if(touch)ptr(stick,'pointerup',0,0,id)
   if($('#end').hidden)throw Error('Missing ending '+$('#goal').textContent+' '+$('#talk').textContent)
   return $('#end h2').textContent
  },{rows,touch})
  console.log('Ending',status)
  if(status!==(touch?'Nine more years':'The city of names'))throw Error(status)
  await page.screenshot({path:'ending'+touch+'.jpg'})
  await page.evaluate(()=>{$('#again').click();turn(10);if(!$('#end').hidden||$('#area').textContent!=='Drift Market')throw Error('Restart')})
  if(errors.length)throw Error(errors)
  console.log('PASS',touch?'Touch':'Desktop',rows.length,'frames + restart')
  await page.close()
 }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
