import {clamp,smooth,mix,seals,contains,dist,grounds} from './world.mjs'
const {PI,sin,cos,abs,sqrt,hypot,min,max,floor,atan2}=Math,TAU=2*PI
const stone=0xe9bb89,pale=0xffe6b6,dark=0x554566,slate=0x2c2b4b,teal=0x096574,mint=0x57ffee,brass=0xcc722a,gold=0xffc04f,ember=0xff974a,fire=0xffed99,red=0xff3261
let seed=0
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const mult=(c,k)=>min(255,(c>>16)*k)<<16|min(255,(c>>8&255)*k)<<8|min(255,(c&255)*k)
const point=(x,y,z,r,t)=>[x+r*cos(t),y,z+r*sin(t)]
const add=(p,q,k=1)=>[p[0]+q[0]*k,p[1]+q[1]*k,p[2]+q[2]*k]
const sub=(a,b)=>add(a,b,-1)
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
const unit=v=>{let f=1/(hypot(...v)||1);return v.map(i=>i*f)}
class Builder{
 constructor(wasm){this.buf=new Float32Array(wasm.memory.buffer,wasm.model(),210000*12);this.n=0;this.lights=[]}
 tri(a,b,c,col,e=false,n=null){
  let [x,y,z]=n||unit(cross(sub(b,a),sub(c,a)))
  let sun=clamp(-.54*x+.734*y+.395*z),sky=clamp(y*.48+.52)
  let r=col>>16,g=col>>8&255,h=col&255
  if(!e){
   r=r*(.4+.29*sky+.58*sun)+8
   g=g*(.39+.36*sky+.49*sun)+8
   h=h*(.64+.27*sky+.25*sun)+21
  }
  let packed=min(255,r)|min(255,g)<<8|min(255,h)<<16
  this.buf.set([...a,...b,...c,packed,1,e?2:0],this.n++*12)
 }
 quad(a,b,c,d,f,e=false,n=null){this.tri(a,b,c,f,e,n);this.tri(a,c,d,f,e,n)}
 box(x,y,z,w,h,l,f,e=false,t=0){
  let p=(i,j,k)=>[x+(cos(t)*w*i+sin(t)*l*k)*.5,y+h*j*.5,z+(cos(t)*l*k-sin(t)*w*i)*.5]
  let a=p(-1,-1,-1),b=p(1,-1,-1),c=p(1,-1,1),d=p(-1,-1,1),A=p(-1,1,-1),B=p(1,1,-1),C=p(1,1,1),D=p(-1,1,1)
  this.quad(A,D,C,B,f,e);this.quad(a,b,c,d,f,e);this.quad(a,A,B,b,f,e);this.quad(b,B,C,c,f,e);this.quad(c,C,D,d,f,e);this.quad(d,D,A,a,f,e)
 }
 pole(a,b,r,s,f,k=8,e=false){
  let u=unit(sub(b,a)),v=unit(cross(u,abs(u[1])>.8?[1,0,0]:[0,1,0])),w=cross(u,v)
  let p=(t)=>add(add([0,0,0],v,cos(t)),w,sin(t))
  let left=add(a,v,r),top=add(b,v,s)
  for(let i=1;i<=k;i++){
   let n=p(i*TAU/k),right=add(a,n,r),other=add(b,n,s)
   this.quad(left,right,other,top,f,e);if(i>1&&i<k){this.tri(top,other,add(b,v,s),f,e);this.tri(right,left,add(a,v,r),f,e)}
   top=other;left=right
  }
 }
 cyl(x,y,z,r,s,h,col,k=8,e=false){this.pole([x,y,z],[x,y+h,z],r,s,col,k,e)}
 blob(x,y,z,w,h,d,col,k=8,l=5,e=false){
  let p=(i,j)=>{let t=TAU*i/k,u=PI*j/l;return [x+w*cos(t)*sin(u),y+h*cos(u),z+d*sin(t)*sin(u)]}
  for(let j=0;j<l;j++)for(let i=0;i<k;i++)this.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),col,e)
 }
 ring(x,y,z,r,w,col,vertical=true,e=false,n=48,from=0,len=TAU){
  let p=(t,k)=>vertical?[x+cos(t)*k,y+sin(t)*k,z]:point(x,y,z,k,t)
  for(let j=0;j<n;j++){
   let a=from+len*j/n,b=from+len*(j+1)/n
   this.quad(p(a,r),p(a,r+w),p(b,r+w),p(b,r),col,e,vertical?[0,0,-1]:[0,1,0])
  }
 }
 light(x,y,z,r,col=gold){this.lights.push([x,y,z,r,col])}
 lamp(x,y,z,size=1){
  this.cyl(x,y-.26*size,z,.14*size,.14*size,size*.52,fire,6,true)
  this.cyl(x,y+.25*size,z,.26*size,.035*size,.21*size,brass,6)
  this.cyl(x,y-.38*size,z,.04*size,.19*size,.13*size,gold,6)
  this.light(x,y,z,1.22*size,ember)
 }
}
function pier(m,x,y,z,h,r=.54){
 m.cyl(x,y,z,r,r*.81,h,stone,10)
 for(let [u,v,col] of [[0,1.5,pale],[.25,1.25,brass],[.4,1.19,pale],[h-.35,1.14,brass],[h-.21,1.34,pale]])m.cyl(x,y+u,z,r*v,r*v,.18,col,10)
}
function arch(m,x,y,z,r,h){
 for(let d of [-1,1])pier(m,x+d*r,y,z,h,.16*r)
 for(let i=0;i<17;i++){
  let t=(i+.5)*PI/17
  m.pole([x+r*cos(t-.091),y+h+r*sin(t-.091),z],[x+r*cos(t+.091),y+h+r*sin(t+.091),z],r*.174,r*.174,i===8?gold:i%3?pale:stone,6)
 }
 m.ring(x,y+h,z-.18*r,r*.92,.034*r,gold,true,true,44,0,PI)
}
function tree(m,x,y,z,f=1){
 m.pole([x,y,z],[x-.4*f,y+3*f,z],.38*f,.14*f,0x573044,7)
 for(let k=0;k<7;k++){
  let t=k*2.4,a=point(x,y+(2.4+rand()*2.2)*f,z,(rand()*1.8+.6)*f,t)
  m.pole([x-.2*f,y+1.6*f,z],a,.17*f,.065*f,0x683844,6)
  for(let j=0;j<3;j++){
   let [u,v,w]=point(...a,rand()*1.05*f,rand()*TAU)
   m.blob(u,v+rand()*.8*f,w,1.05*f,(.32+rand()*.55)*f,.92*f,[0xc4421e,0xfe8e18,0xfcb631,0xffde5c][floor(rand()*4)],6,3)
  }
 }
}
function banner(m,x,y,z,h,w,col=teal){
 m.pole([x-w*.65,y,z],[x+w*.65,y,z],.055,.055,gold,6)
 for(let i=0;i<8;i++){
  let a=x-w*.5+i*w/8,b=a+w/8,top=z+.09*sin(i*2),next=z+.09*sin((i+1)*2)
  m.quad([a,y,top],[b,y,next],[b,y-h+abs(i-3)*w*.09,next-.09],[a,y-h+abs(i-4)*w*.09,top-.09],i===0||i===7?gold:mult(col,.94+.18*cos(i*2)),false,[0,0,-1])
 }
 m.ring(x,y-h*.44,z-.21,w*.18,.035,gold,true,true,18)
 for(let i=0;i<8;i++){
  let t=i*PI/4
  m.tri([x+cos(t)*w*.32,y-h*.44+sin(t)*w*.32,z-.21],[x+cos(t-.2)*w*.18,y-h*.44+sin(t-.2)*w*.18,z-.21],[x+cos(t+.2)*w*.18,y-h*.44+sin(t+.2)*w*.18,z-.21],gold,true)
 }
}
function stall(m,x,z){
 for(let a of [-1,1])for(let d of [-1,1])m.cyl(x+a*1.38,0,z+d*1.25,.063,.054,3.35,brass,6)
 for(let i=0;i<8;i++){
  let l=x-1.6+i*.4,r=l+.403,col=i%2?0xf98531:0xffb13e
  for(let d of [-1,1]){
   let a=[l,3.1+abs(x-l)*.3,z],b=[r,3.1+abs(x-r)*.3,z],c=[r,2.62+abs(x-r)*.3,z+1.63*d],e=[l,2.62+abs(x-l)*.3,z+1.63*d]
   m.quad(a,b,c,e,col,false,[0,1,0]);m.tri(c,e,[(l+r)/2,e[1]-.3,e[2]],col)
  }
 }
 m.box(x,.47,z,2.9,.94,2.5,0x87464a);m.box(x,.91,z,3,.1,2.65,brass)
 for(let i=0;i<19;i++)m.blob(x+rand()*2.5-1.25,1.03+rand()*.13,z+rand()*2.2-1.1,.16,.16,.16,i%3?ember:0xcb3140,5,3)
 for(let k of [-1,1])m.lamp(x+k*1.37,2.1,z-1.26)
}
function cradle(m,x,z,col=gold){
 m.cyl(x,0,z,1,.78,.36,brass,16);m.cyl(x,.36,z,.75,.76,.16,col,16)
 for(let i=0;i<22;i++){
  let t=PI*.71+1.58*PI*i/22
  let p=u=>[x+1.24*cos(u),1.77+1.24*sin(u),z]
  m.pole(p(t),p(t+.23),.166,.166,i%3?brass:gold,7)
 }
 m.ring(x,1.77,z-.15,1.14,.043,fire,true,true,40,PI*.71,PI*1.58)
 m.ring(x,1.77,z-.15,.53,.03,col,true,true)
 m.light(x,1.77,z,1.4,col)
 m.ring(x,.022,z,1.5,.055,gold,false,true)
}
function rock(m,x,y,z,w,h,d){
 for(let i=0;i<12;i++){
  let a=i*TAU/12,r=rand()*.38
  m.cyl(x+cos(a)*w*r,y-h*(1-r)*1.2,z+sin(a)*d*r,.03,(.09+rand()*.18)*w,h*(1-r)*1.2,rand()<.5?dark:slate,5)
 }
}
function tower(m,x,y,z,r,h,lit){
 m.cyl(x,y,z,r,r*.84,h,dark,8)
 m.cyl(x,y+h,z,r*1.12,r,.46,stone)
 m.cyl(x,y+h+.46,z,r*.95,.015,r*2.45,teal)
 m.cyl(x,y+h+r*2.45,z,.08,.02,r*1.75,gold,5)
 for(let i=0;i<2;i++)m.box(x+(i-.5)*r*.52,y+h*.73,z-r*.91,r*.13,Math.min(1,h*.094),.1,lit, true)
}
function distant(m,b){
 let {w,l,id}=b
 m.box(0,-.62,0,w,1.24,l,dark)
 m.cyl(0,-10,0,.5,w*.52,9.5,slate,6)
 for(let d of [-1,1]){
  let x=d*(w/2-1.3)
  m.box(x,2.5,1,1.05,5,1.1,stone)
  m.box(x,4.93,1,1.4,.38,1.4,pale)
  if(id==='archive'||id==='west'){
   m.box(x,3.2,0,2.8,6.4,2.2,teal)
   for(let j=0;j<5;j++)m.box(x,1+j,-1.11,2.85,.081,.08,mint,true)
  }else{
   m.blob(x,4.8,2,2,1.5,2,0xe28128,6,3)
  }
 }
 if(id==='crown')m.ring(0,10,12,9,.45,gold,true,true)
}
function horizon(m){
 seed=2395
 for(let i=0;i<22;i++){
  let a=(i+.2)*2.4,r=64+rand()*60,x=sin(a)*r,z=42+cos(a)*r
  if(abs(x)<25&&z<114&&z>-26)continue
  let y=rand()*25-13,w=6+rand()*12
  m.cyl(x,y-13,z,.24,w,13,dark,7);m.cyl(x,y,z,w,w,.82,pale)
  for(let j=0;j<3;j++)tower(m,x+(rand()-.5)*w*1.3,y,z+(rand()-.5)*w*1.2,1+rand()*2.35,3+rand()*21,fire)
 }
 for(let d of [-1,1]){
  for(let i=0;i<7;i++){
   let x=d*(35+rand()*13),z=i*19-12
   m.cyl(x,-18,z,2,5,21,dark,7);tower(m,x,2,z,2.6,rand()*18+5,fire)
   m.box(d*40,1,z,4,1.2,20,stone)
  }
  for(let i=0;i<7;i++)tower(m,d*(3+i*3.3),0,120+rand()*8,1.8+rand()*2,32-i*3.6,fire)
 }
 m.ring(0,21,132,18,.45,fire,true,true,90)
 m.ring(0,21,131,19,.09,gold,true,true,90)
 m.ring(0,21,133,26,.12,gold,true,true,96)
 for(let i=0;i<32;i++)m.pole([cos(i*PI/16)*18,21+sin(i*PI/16)*18,132],[cos(i*PI/16)*20.6,21+sin(i*PI/16)*20.6,132],.16,.06,gold,5,true)
}
function district(m,b){
 let {id,w,l}=b,main=w>10,ice=['west','archive'].includes(id)
 seed=112*id.length+id.charCodeAt(0)
 m.box(0,-.61,0,w,1.04,l,ice?slate:dark)
 m.box(0,-.23,0,w+.06,.12,l+.06,brass)
 let nx=Math.ceil(w/1.55),nz=Math.ceil(l/1.45)
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
  let x=(i+.5)*w/nx-w/2,z=(j+.5)*l/nz-l/2,k=.87+rand()*.16
  m.box(x,-.088,z,w/nx-.014,.176,l/nz-.014,mult(ice?0x538399:id==='crown'?0xad847e:0xd4a27d,k))
  if(rand()<.19)m.tri([x,.006,z],[x+.38,.006,z-.17],[x-.19,.006,z+.18],ice?0x6397aa:0xb5866c,false,[0,1,0])
 }
 for(let d of [-1,1]){
  let a=main?1.82:w*.43
  m.box(a*d,.006,0,.23,.015,l,teal);m.box((a-.16)*d,.018,0,.047,.016,l,gold,true)
  for(let i=0;i<l-1;i+=2.1)m.box(a*d,.02,i-l/2+.54,.16,.017,.16,gold,true,.78)
 }
 if(!main){for(let d of [-1,1])m.box(0,.015,d*(l/2-.13),w,.025,.16,fire,true);return}
 rock(m,0,-.9,0,w,12,l)
 for(let side of [-1,1]){
  let x=side*(w/2-1.3)
  if(id!=='crown'){
   for(let z of [2,-3])pier(m,x,0,z,id==='archive'?8:5)
   banner(m,x,4.68,-3.61,3.42,1.34)
  }
  for(let i=0;i<6;i++){
   let u=side*(w/2-.42),z=(i+.5)*l/6-l/2
   m.box(u,.18,z,.81,.36,l/6-.06,stone)
   if(i%2===0){m.cyl(u,.34,z,.23,.18,1.15,brass);m.lamp(u,1.64,z)}
  }
  if(id==='market'||id==='garden'){
   stall(m,side*(w/2-2.9),0)
   tree(m,x,0,4.8,1.16)
   for(let i=0;i<12;i++){
    let u=side*(3.1+rand()*2.6),z=rand()*2.4+3.1
    m.blob(u,.15,z,.4,.3,.47,0x486348,5,3)
    m.blob(u,.37,z,.11,.14,.11,i%2?pale:gold,4,2)
   }
  }
  if(id==='archive'||id==='west'){
   let u=side*5
   m.box(u,2.71,.35,2.72,5.4,2.1,slate)
   for(let j=0;j<8;j++){
    m.box(u,.67*j+.16,.35,2.84,.09,2.35,brass)
    for(let k=0;k<10;k++)m.box(u-1.15+k*.253,.67*j+.42,-.79,.21,.36+rand()*.22,.29,[0x236875,0xe19954,0x9d3547,0x395877][floor(rand()*4)])
   }
   m.cyl(u,7,.35,1.64,1.2,6,teal);m.cyl(u,6,.35,.12,1.75,2,brass)
   for(let j=0;j<3;j++)m.ring(u,6.64+j*.7,.35,1.85,.16,mint,false,true)
   m.light(u,6,.35,3,mint)
  }
  if(id==='east')tree(m,4*side,0,-1,1.35)
  if(id==='crown'){
   for(let z of [-7,0,7]){
    pier(m,side*13.6,0,z,8+z*.35,.82)
    banner(m,side*13.6,7+z*.35,z-1,4.7,1.8,0x87234a)
   }
  }
 }
 if(id==='market'){
  for(let d of [-1,1]){
   blossoms(m,d*3.99,0,3.84,1.39,0xff6d46)
   blossoms(m,d*3.78,0,-1.67,1.04,0xffc044)
   banner(m,d*3.8,3.5,7.68,2.29,1.18)
   for(let j=0;j<5;j++)m.box(d*(2.34+j*.84),.023,6.85,.42,.032,.42,brass,false,.78)
  }
  lanternString(m,0,6.3,7.7,7.5)
  for(let rad of [2.65,2.77,3.1])m.ring(0,.03,0,rad,.067,brass,false,false,60)
 }
 if(id==='market'){cradle(m,1.55,4);arch(m,0,0,8.45,3.8,3.88)}
 if(id==='garden'){arch(m,0,0,5.2,3.64,3.45);m.box(0,.012,.5,7,.015,.095,red,true)}
 if(id==='archive'){cradle(m,1.68,0,mint);arch(m,0,0,5.8,4.2,5.7)}
 if(id==='west'||id==='east'){
  m.cyl(1.35,0,0,.86,.48,.83,brass)
  m.cyl(1.35,.88,0,.02,.42,.67,mint,5,true)
  m.cyl(1.35,1.55,0,.42,0,.67,mint,5,true);m.light(1.35,1.56,0,1.98,mint)
 }
 if(id==='crown'){
  for(let r of [2.7,3,7.7,8,10.6])m.ring(0,.026,0,r,.09,gold,false,true,72)
  for(let i=0;i<32;i++)m.box(...point(0,.018,0,9.5,i*PI/16),1.88,.034,.08,teal,false,-i*PI/16)
  m.ring(0,10,12,9,.45,brass,true,false,76)
  m.ring(0,10,11.8,8.94,.084,fire,true,true,76)
 }
}
function courier(m,p,time,carrying,dash){
 let walk=p.ground?min(1,hypot(p.vx,p.vz)/6):.48,swing=p.ground?sin(p.swing)*walk:.82
 let up=.045*abs(swing)+.02*sin(time*3),cream=0xffedd3
 for(let d of [-1,1]){
  let knee=[d*.135,.39+max(0,d*swing)*.12,d*swing*.22],foot=[d*.155,.135+max(0,-d*swing)*.23,d*swing*.37]
  m.pole([d*.12,.77,0],knee,.112,.095,dark)
  m.pole(knee,foot,.086,.116,0x4a2331)
  m.blob(...foot,.112,.127,.179,0x321c2c)
  let hand=[d*.38,.84-d*swing*.14+up,d===1?.26:-d*swing*.38]
  m.pole([d*.22,1.19+up,0],hand,.125,.084,stone)
  m.blob(...hand,.098,.1,.1,brass)
 }
 m.cyl(0,.53+up,0,.35,.205,.76,teal,11)
 m.cyl(0,.87+up,0,.315,.31,.115,brass,12)
 m.box(-.32,.77+up,-.092,.21,.25,.28,0x753720)
 m.cyl(0,1.18+up,0,.333,.27,.16,teal,12)
 m.blob(0,1.535+up,0,.363,.406,.355,cream,13,8)
 m.pole([0,1.67+up,0],[0,1.7+up,-.5],.306,.026,cream,10)
 m.blob(0,1.49+up,.21,.276,.28,.198,0x251933,12,6)
 for(let d of [-1,1])m.blob(.103*d,1.51+up,.391,.024,.056,.026,fire,6,4,true)
 let tail=.2+walk*.29+(dash?.42:0)
 function cloth(t,x){
  return [x*(.25+t*.21)+t*t*.117*sin(time*5),1.245-.68*t+up+tail*t*.28+.033*sin(t*6+time*9),-.14-t*tail-.15*(1-x*x)]
 }
 for(let i=0;i<10;i++)for(let j=0;j<7;j++){
  let x=i/5-1,t=j/7
  m.quad(cloth(t,x),cloth(t,x+.2),cloth(t+1/7,x+.2),cloth(t+1/7,x),j===6||!i||i===9?gold:cream,false,[0,.8,-.4])
 }
 let [cx,cy,cz]=cloth(.52,0)
 m.ring(cx,cy,cz-.09,.083,.028,brass,true,true,20)
 for(let i=0;i<8;i++){
  let a=i*PI/4
  m.tri([cx+cos(a)*.195,cy+sin(a)*.195,cz-.141],[cx+cos(a+.22)*.105,cy+sin(a+.22)*.105,cz-.126],[cx+cos(a-.22)*.105,cy+sin(a-.22)*.105,cz-.126],brass,true)
 }
 for(let i=0;i<9;i++){
  const sc=k=>[-.24-.069*k-.13*sin(time*5+k*.7)*k/8,1.24+up+.1*sin(time*6-k*.62)-.034*k,-.21-k*(.11+.052*walk)]
  let u=sc(i),v=sc(i+1)
  m.quad(u,add(u,[.17,.144,0]),add(v,[.17,.144,0]),v,teal,false,[0,1,0])
 }
 if(carrying){
  m.blob(.51,1.16+up,.31,.187,.187,.187,fire,9,5,true)
  m.ring(.51,1.16+up,.31,.224,.018,gold,true,true,26)
  m.light(.51,1.16+up,.31,1.04,ember)
 }
}
function warden(m,t,count,awake,exposed){
 let y=5.45+cos(t*1.6)*.42+(count===7?8:0)
 for(let d of [-1,1]){
  for(let i=0;i<6;i++){
   let x=d*(2.55+i*.94),h=y+2-i*.73+sin(t*2+i*.35)*i*.24
   m.pole([x*.56,y+1,.36],[x,h+2.4,-.1],.39,.08,brass,6)
   m.pole([x,h+2.4,0],[x+d*1.2,h-1.45,.35],.51,.026,i%2?slate:dark,5)
   m.pole([x,h+2,-.41],[x+d,h-.87,-.22],.066,.01,awake?red:gold,4,true)
  }
 }
 m.ring(0,y,0,2.16,.27,brass,true,false)
 m.ring(0,y,-.05,2.45,.055,fire,true,true)
 for(let i=0;i<9;i++){let a=t*.37+i*TAU/9;m.pole([cos(a)*2.36,y+sin(a)*2.36,0],[cos(a)*3.17,y+sin(a)*3.17,0],.15,.007,gold,5)}
 m.blob(0,y,0,1.78,1.92,1.3,0x241832,12,6)
 m.blob(0,y,-1.22,.64,1,.31,awake?red:gold,10,6,true)
 m.blob(0,y,-1.5,.155,.86,.14,fire,7,5,true)
 m.light(0,y,-1.72,2.7,awake?red:gold)
 if(count!==7)seals.forEach(([x,z],i)=>{
  if(count>>i&1)return
  if(!exposed){
   m.pole([x,.22,z-86],[0,y,0],.073,.073,teal,5)
   m.ring(x,1.38,z-86,1.12,.18,mint,true,true,30)
   for(let k=-1;k<=1;k++)m.box(x+k*.53,1.38,z-86,.14,1.8,.15,mint,true)
   return
  }
  m.pole([x,.22,z-86],[0,y,0],.052,.06,gold,5,true)
  m.ring(x,1.38,z-86,1.05,.174,gold,true,true,30)
  m.ring(x,.054,z-86,1.25,.153,fire,false,true,32)
  m.cyl(x,.32,z-86,.006,.42,1,brass,5)
  m.cyl(x,1.32,z-86,.42,.02,1.04,fire,5,true)
  m.light(x,1.38,z-86,2.13,ember)
 })
}
// Each district has a skyline, stone, inlay, fabric, flowers and a fog colour.
const themes=[
 [0xe5ad7d,0x193f58,0x159590,0xff9940,[126,143,206],'#1b177a25'],
 [0xd8ac88,0x244358,0x148884,0xff7376,[135,182,218],'#079dca32'],
 [0x774044,0x2a1d39,0xaf223f,0xff772a,[168,72,100],'#e4323699'],
 [0x458fa2,0x0b2847,0x096881,0x6dffd5,[45,139,181],'#00649cb0'],
 [0x715180,0x251c49,0x603996,0xffad57,[119,85,171],'#612daa8a']
]
function blossoms(m,x,y,z,f,col){
 for(let i=0;i<25;i++){
  let a=i*2.4,r=rand()*f,u=x+r*cos(a),v=z+r*sin(a),h=.13+.27*rand()
  m.tri([u-.13,y,v],[u+.11,y,v],[u+.34*cos(a),y+h*1.6,v+.28*sin(a)],i%2?0x257270:0x499258,false,[0,1,0])
  if(i%3===0)m.blob(u,y+h,v,.116,.11,.116,i%2?pale:col,5,3)
 }
}
function penny(m,x,y,z,size,col){
 m.ring(x,y,z,size,.08*size,col,true,true,32)
 for(let j=0;j<8;j++){
  let a=j*PI/4,pt=(a,k)=>[x+cos(a)*size*k,y+sin(a)*size*k,z]
  m.tri(pt(a,1.53),pt(a-.25,.42),pt(a+.25,.42),col,true)
 }
}
function lanternString(m,x,y,z,w){
 let last=[x-w,y,z]
 for(let i=1;i<=16;i++){
  let u=i/8-1,n=[x+w*u,y-1.3*(1-u*u),z]
  m.pole(last,n,.024,.024,brass,4)
  if(i%2===1)m.lamp(n[0],n[1]-.29,z,.72)
  last=n
 }
}
function palace(m,x,y,z,w,h,col){
 m.box(x,y+h*.5,z,w,h,w,slate)
 for(let side of [-1,1]){
  m.box(x+side*w*.47,y+h*.5,z-w*.5,.4,h,.52,col)
  m.cyl(x+side*w*.45,y+h,z-w*.45,.34,.04,3.3,brass,6)
 }
 for(let j=0;j<4;j++){
  let u=y+h-1.2-j*1.8
  m.box(x,u-.77,z-w*.5,w+.5,.17,.47,col)
  for(let k=-1;k<=1;k++)m.box(x+k*w*.24,u,z-w*.51,.38,1.08,.08,rand()<.55?fire:teal,true)
 }
 m.box(x,y+h,z,w*1.15,.42,w*1.15,col)
 m.blob(x,y+h+.13,z,w*.5,w*.57,w*.5,teal,10,5)
 m.cyl(x,y+h+w*.51,z,.22,.012,w*.74,gold,6)
}
function vista(m,n){
 seed=8318+n
 let [tile,base,cloth,leaf]=themes[n]
 for(let i=0;i<26;i++){
  let x=(i%2?-1:1)*(n===3?49:28)+(rand()-.5)*13,z=(i>>1)*12-14,y=rand()*20-17,k=3+rand()*4
  m.cyl(x,y-20,z,.3,k,20,base,7)
  m.cyl(x,y,z,k,k,.9,tile,9)
  if(n===1||!n){
   palace(m,x,y,z,k,8+rand()*18,tile)
   if(i%3===0)for(let j=0;j<3;j++)m.box(x+j*.56,y-14,z-k,.46,28,.21,mint,true)
  }else if(n===2){
   for(let j=0;j<4;j++){
    let h=11+rand()*26,u=x+rand()*7
    m.cyl(u,y,z,1.95,1.18,h,base,9)
    for(let a of [.5,.94,1])m.cyl(u,y+h*a,z,1.65,1.64,.5,ember,9,true)
    m.cyl(u,y+h,z,1.13,.03,rand()*5+1,fire,7,true)
   }
   m.ring(x,y+6,z,10,.68,brass)
  }else if(n===3){
   for(let j=0;j<5;j++){
    let h=rand()*18+4
    m.pole([x,y,z],[x+rand()*9-4,y+h,z+rand()*5],1.7,.02,j%2?0x45c5c5:0x28427e,6)
   }
   for(let j=0;j<4;j++)m.ring(x,y+j*4,z,k+j,.085,mint,false,true)
  }else{
   for(let j=0;j<4;j++){
    m.box(x+(j-2)*2.5,y+6,z,1.8,rand()*27+9,1.8,base)
   }
   penny(m,x,y+14,z-1.4,5,leaf)
  }
 }
 if(n){
  let z=139
  m.blob(-10,26,z,19,19,3,n===2?0x491533:n===3?0x9ff4ea:n===4?0x291341:0xffdf99,44,22,true)
  m.ring(-10,26,z-1,19.2,.36,fire,true,true,100)
  for(let i=0;i<3;i++)m.ring(-10,26,z,22+i*3,.16,leaf,true,true,100,1.7*i,4.6)
  for(let i=0;i<48;i++){
   let a=TAU*i/48
   m.pole([-10+22*cos(a),26+22*sin(a),z],[-10+cos(a)*(i%4?23:27),26+sin(a)*(i%4?23:27),z],.14,.03,gold,4,true)
  }
 }
}
function floorArt(m,w,l,n){
 let [tile,base,cloth,leaf]=themes[n]
 m.box(0,-.74,0,w,1.35,l,base)
 m.box(0,-.36,0,w+.19,.15,l+.19,brass)
 let nx=Math.ceil(w/1.7),nz=Math.ceil(l/1.7)
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
  let x=(i+.5)*w/nx-w/2,z=(j+.5)*l/nz-l/2
  m.box(x,-.12,z,w/nx-.028,.24,l/nz-.028,mult(tile,.88+rand()*.19))
 }
 let r=min(w,l)*.29
 for(let b of [r,r+.31,r*.64])m.ring(0,.016,0,b,.072,brass,false,false,42)
 for(let i=0;i<16;i++){
  let a=i*PI/8,p=(a,r)=>point(0,.022,0,r,a)
  m.tri(p(a,r*(i%2?.86:1.2)),p(a+.19,r*.4),p(a-.19,r*.4),i%2?cloth:gold,false,[0,1,0])
 }
 for(let d of [-1,1])for(let side of [-1,1]){
  let x=side*(w/2-.25),z=d*(l/2-.25)
  m.box(x,.023,0,.11,.04,l,gold,true)
  m.box(0,.023,z,w,.04,.09,gold,true)
  if(w>=10){
   x-=side*.75;z-=d*.75
   pier(m,x,0,z,4.5,.46)
   m.cyl(x,4.54,z,.66,.04,1.72,cloth,7)
   m.lamp(x,6.42,z)
   if(d===1)banner(m,x,4.28,z-.6,2.8,1.11,cloth)
   if(n===1)blossoms(m,x,0,z,1.9,leaf)
   if(n===3||n===4)for(let j=0;j<3;j++)m.pole([x,0,z],[x+rand()*1.8-1,rand()*3,z+rand()*1.8-1],.29,.005,leaf,5)
   if(n===2)for(let j=0;j<4;j++)m.cyl(x,1+j*.63,z,.55,.55,.12,ember,8,true)
  }
 }
 rock(m,0,-.8,0,w,7,l)
}
function trialMesh(m,q,n){
 seed=428*n+q.id.length
 let {w,l,id}=q
 floorArt(m,w,l,n)
 if(id==='start'&&n===1)lanternString(m,0,5,4.8,5.42)
 if(id==='end')arch(m,0,0,1.6,4.3,3.1)
 if(id.endsWith('Bell')){
  m.ring(0,3,1.4,2,.13,gold)
  m.cyl(0,1.8,1.4,1.34,.64,2.33,brass,14)
  m.cyl(0,1.68,1.4,1.42,1.32,.19,gold,14)
  m.blob(0,1.53,1.4,.32,.34,.32,gold)
 }
}
function portal(m,x,y,z,t,open){
 let col=open?mint:red
 for(let k=0;k<3;k++)m.ring(x,y+2.28,z,2.09+k*.17,.079,col,true,true,36,t*(k===1?-1:1)+k*2,4.8)
 penny(m,x,y+2.28,z,.8,fire)
 m.light(x,y+2.28,z,3.6,col)
 for(let i=0;i<21;i++){
  let a=t*.6+i*2.4,r=1.6+.4*sin(i+t)
  m.blob(x+cos(a)*r,y+2.28+sin(a)*r,z,.06,.06,.06,fire,4,2,true)
 }
}
function trialLive(m,w){
 let {time:t,p,chapter:n,phase}=w
 for(let q of w.b){
  let {x,y,z,id}=q
  if(dist(p,x,z)>48)continue
  if(q.phase){
   let col=q.phase>0?gold:mint
   m.ring(x,y+.055,z,2.29,.15,col,false,true,32)
   for(let d of [-1,1]){
    m.box(x,y-.44,z+2.99*d,6,.245,.12,col,true)
    m.box(x+2.99*d,y-.44,z,.12,.245,6,col,true)
   }
   if(q.phase!==phase&&!(q.id.startsWith("wind")&&q.y<q.base-7)){
    m.ring(x,q.base,z,2.56,.09,col,false,true,32)
    for(let d of [-1,1])m.box(x,q.base,z+d*3,6,.05,.064,col,true)
    penny(m,x,q.base+1.29,z,.53,col)
   }
   if(id.startsWith('wind')&&y>=q.base-.05){
    for(let j=0;j<8;j++){
     let r=(j+t*4)%8
     m.ring(x,y+r,z,2.08-r*.14,.067,mint,false,true,22,t*2+j,4.6)
    }
    m.light(x,y+2,z,3,mint)
   }
  }
  if(id==='echo'&&!(w.echoes>>(n-1)&1)){
   let h=y+1.1+sin(t*2)*.16
   m.cyl(x,h-.71,z,.49,.16,.86,0xaffff3,9,true)
   m.blob(x,h+.38,z,.31,.38,.3,pale)
   m.ring(x,h+.35,z,.76,.05,mint)
   m.light(x,h,z,3,mint)
   m.cyl(x,y+2,z,.042,.014,8,mint,5,true)
  }
  if(id==='end')portal(m,x,y,z+1.44,t,w.done)
  if(id.endsWith('Bell')&&w.progress&(x<0?1:2))m.light(x,y+2,z,4,mint)
  if(id==='dial')for(let j=0;j<3;j++){
   let a=x+6*(j-1),col=w.progress&(1<<j)?mint:0xff6380
   m.ring(a,y+.05,z,1.75,.135,col,false,true)
   m.ring(a,y+2.45,z+.77,1.23,.11,brass)
   for(let k=0;k<=j;k++)m.box(a+(k-j/2)*.39,y+2.45,z+.77,.16,1.33,.19,col,true)
   m.light(a,y+2.45,z+.77,1.7,col)
  }
  if(id.startsWith('forge')&&!(w.progress&(n===4?8:id==='forge'?1:2))){
   let h=y+3.56+sin(t*2)*.31,col=w.charge>=1.05?0xffffff:red
   m.blob(x,h,z,2.08,1.56,1.44,slate,13,7)
   m.ring(x,h,z,2.22,.21,gold,true,true,36,t,4.86)
   for(let d of [-1,1]){
    m.blob(x,h,z+d*1.21,.85,.97,.47,col,9,6,true)
    m.blob(x,h,z+d*1.6,.24,.68,.24,slate)
    for(let k=0;k<4;k++)m.pole([x+d*1.8,h-k*.3,z],[x+d*(4.6-k*.46),h+1-k*.8,z],.42,.052,brass,6)
   }
   if(w.threat?.q===q){
    m.pole([x,h,z],[p.x,p.y+1,p.z],.055,.023,col,5,true)
    m.ring(p.x,p.y+.09,p.z,2.6-clamp(w.charge/1.05)*1.68,.13,col,false,true,38)
    m.light(x,h,z-1.65,w.charge>=1.05?6:2,col)
   }
  }
  if((n===2||n===4)&&(id==='rest'||id==='dial'&&!w.done)){
   let hz=z+3.7+1.25*sin(t*1.9)
   m.box(x,y+.39,hz,q.w*.92,.12,.14,red,true)
   m.box(x,y+.46,hz,q.w*.92,.043,.07,fire,true)
  }
 }
}

export class Stage{
 constructor(cv,make,r,sky){
  this.cv=cv;this.ctx=cv.getContext('2d');this.r=r;this.sky=sky
  this.layer=make(cv.width,cv.height);this.lc=this.layer.getContext('2d')
  this.pixels=new Uint8ClampedArray(r.memory.buffer,r.frame(),1600000*4)
  this.depth=new Float32Array(r.memory.buffer,r.depths(),1600000)
  let m=this.m=new Builder(r)
  this.cache={}
  this.horizon=this.build(m=>{horizon(m);vista(m,0)})
  for(let i=0;i<4;i++)for(let b of grounds(i,3))this.cache[b.id]??=this.build(m=>district(m,b))
  this.lod={}
  for(let b of grounds(1).slice(0,6))this.lod[b.id]=this.build(m=>distant(m,b))
  this.baseN=this.static=m.n;this.chapter=0
  seed=572
  this.motes=Array.from({length:215},()=>[rand()*52-26,rand()*16,rand()*128,rand()*TAU])
 }
 build(fn){
  let m=this.m,n=m.n;m.lights=[];fn(m)
  return {start:n,count:m.n-n,lights:m.lights}
 }
 render(w,yaw,pitch,dt){
  let {p,time:t}=w,r=this.r,cv=this.cv,c=this.ctx,W=cv.width,H=cv.height
  let n=w.chapter
  if(n!==this.chapter){
   let m=this.m;m.n=this.baseN;this.decks={}
   if(n){
    this.skyline=this.build(m=>vista(m,n))
    for(let q of w.b)this.decks[q.id]=this.build(m=>trialMesh(m,q,n))
   }
   this.chapter=n;this.cam=null;this.static=m.n
  }
  r.tint(...themes[n][4])
  let end=smooth(w.outro/3),s=sin(yaw),k=cos(yaw),a=sin(pitch),b=cos(pitch)
  let boom=(n?7.6:5.85)+(!w.steady&&w.boost>0?.65:0)+(w.shift&&!w.steady?sin(w.shift.t*PI)*2.8:0)+end*5.5
  let F=min(H*.86,W*.93)
  let cy=1.36+p.y
  for(let ob of w.walls){
   if(ob.h<1.85)continue
   let u=(p.x-ob.x)*s+(p.z-ob.z)*k,v=(p.x-ob.x)*k-(p.z-ob.z)*s
   if(u>.48&&abs(v)<ob.r+.32&&cy+u*a<ob.base+ob.h+.25)boom=min(boom,max(1.19,(u-ob.r-.44)/b))
  }
  let goal=[p.x-s*b*boom,cy+a*boom,p.z-k*b*boom]
  if(!this.cam||!dt||hypot(...sub(this.cam,goal))>8)this.cam=goal
  this.cam=this.cam.map((v,i)=>mix(v,goal[i],1-Math.exp(-dt*20)))
  const [X,Y,Z]=this.cam
  r.begin(W,H,F,X,Y,Z,s,k,a,b,end*w.ending)
  this.project=(x,y,z)=>{
   x-=X;y-=Y;z-=Z
   let f=x*s+z*k,d=b*f-a*y
   if(d<.18)return null
   return [W*.5+(x*k-z*s)*F/d,H*.5-(y*b+a*f)*F/d,d]
  }
  let meshes=[],m=this.m;m.n=this.static
  const put=(mesh,x,y,z,theta=0,scale=1,cast=true)=>meshes.push({mesh,x,y,z,sn:sin(theta),cs:cos(theta),scale,cast})
  put(n?this.skyline:this.horizon,0,0,0,0,1,false)
  for(let q of w.b){
   let range=dist(p,q.x,q.z)
   if(range>100||((q.x-X)*s+(q.z-Z)*k < -Math.max(q.w,q.l)*.78))continue
   let lift=end*(w.ending<0?3:((q.id==="west"&&!(w.locks&1))||(q.id==="east"&&!(w.locks&2)))?-24:8+sin(q.z)*3)
   if(q.id==='crown')lift=0
   put(n?this.decks[q.id]:range>34&&this.lod[q.id]?this.lod[q.id]:this.cache[q.id],q.x,q.y+lift,q.z)
  }
  put(this.build(m=>courier(m,p,t,w.star<0&&!w.ending,w.boost>0)),p.x,p.y,p.z,p.face)
  if(!n&&p.z>43&&end<.65)put(this.build(m=>warden(m,t,w.broken,w.boss&&w.broken!==7,w.phase===w.shield)),0,2,86)
  put(this.build(m=>{
   if(!p.ground){
    for(let q of w.b)if(q.y<=p.y+.1&&contains(q,p.x,p.z)){
     m.ring(p.x,q.y+.072,p.z,.43,.078,fire,false,true,22)
     m.ring(p.x,q.y+.074,p.z,.63,.021,fire,false,true,22)
    }
   }
   if(w.burst>0)m.ring(p.x,p.y+.4,p.z,.55+(.52-w.burst)*9,.078,w.phase===1?gold:mint,false,true)
   if(n){trialLive(m,w);return}
   if(w.mode===1&&!w.passed)portal(m,0,0,24.8,t,true)
   // The same moving plane drives the hazard and the collision test.
   if(w.mode>=2&&!w.shift){
    let hx=w.mode===2?-11:11,hz=56+1.18*sin(t*2.3)
    for(let side of [-1,1]){
     m.cyl(hx+5*side,2,hz,.24,.083,.84,brass,6)
     m.light(hx+5*side,2.45,hz,1.35,red)
    }
    m.box(hx,2.43,hz,10.1,.12,.14,red,true)
    m.box(hx,2.49,hz,10.1,.055,.06,0xffb2a6,true)
   }
   if(!w.mode&&!w.shift){
    let q=.48+.52*sin(t*2)
    for(let i=0;i<22;i++){
     let d=4+i*.92,rad=.032+.019*q
     m.box(0,.19+.6*sin(i*.145),d,rad,rad,.54,fire,true)
    }
    for(let d of [14,26])m.box(0,.06,d,15,.036,.045,gold,true)
    for(let x of [-7.5,7.5])m.box(x,.06,20,.055,.036,12,gold,true)
   }
   if(w.ending>0&&w.echoes===15&&w.locks===3){
    for(let i=0;i<16;i++){
     let x=13*cos(i*TAU/16),z=86+11*sin(i*TAU/16),y=2+end*(3+i%5)
     m.lamp(x,y,z,1.7);m.light(x,y,z,3,mint)
     m.pole([x,y,z],[0,10,86],.04,.01,fire,4,true)
    }
   }
   if(w.ending>0){
    let y=2.04+3.8*(1-end)
    m.cyl(1.72,y,87,.57,.17,1.36,0x35aeae,11)
    m.blob(1.72,y+1.47,87,.33,.42,.35,pale,12,7)
    m.blob(1.72,y+1.46,86.79,.27,.28,.2,slate,10,6)
    for(let i of [-1,1])m.blob(1.72+i*.09,y+1.48,86.59,.03,.05,.025,fire,6,3,true)
    m.ring(1.72,y+1.6,87.2,.55,.035,fire,true,true)
    m.light(1.72,y+.77,87,1.44,mint)
   }
   let garden=w.b[1]
   let x=garden.x+4*sin(t*2.2)
   m.blob(x,garden.y+.44,garden.z+.5,.73,.45,.55,slate,8,4)
   m.ring(x,garden.y+.44,garden.z+.5,1.34,.085,red,false,true)
   m.light(x,garden.y+.42,garden.z+.34,1.36,red)
   if(w.star>=0){
    let q=w.b[w.star],u=q.x+(w.star===0?1.55:1.68),z=q.z+(w.star===0?4:0)
    m.blob(u,q.y+1.77,z,.36,.36,.36,fire,12,6,true);m.light(u,q.y+1.77,z,4,ember)
   }
   if(w.boss&&w.broken!==7){
    if([3,5,6].includes(w.broken)&&17-w.wave>0)m.ring(0,2.25,86,17-w.wave,.42,red,false,true,92)
    if(w.wave>0)m.ring(0,2.22,86,w.wave,.42,red,false,true,92)
    let h=w.strike
    if(h){
     let v=w.battle-h.t
     if(v<1.75){
      m.ring(h.x,2.05,h.z,2.02,.15,red,false,true)
      if(v<1.38)m.ring(h.x,2.07,h.z,2*v/1.38,.13,v>1?0xffffff:red,false,true)
      else{m.cyl(h.x,2,h.z,1.83,.32,15,red,10,true);m.light(h.x,3,h.z,6,red)}
     }
    }
   }
   if(w.broken===7){
    m.blob(0,3.5+sin(t)*.2+end*6,86,.38,.38,.38,fire,12,7,true)
    m.light(0,3.5+sin(t)*.2+end*6,86,3+end*19,w.ending<0?mint:gold)
   }
   for(let d of [-1,1])if(w.locks&(d<0?1:2))m.ring(11*d,2.1,60,5.8,.19,mint,false,true)
  }),0,0,0)
  for(let cast of [1,0])for(let q of meshes)if(!cast||q.cast&&hypot(q.x-p.x,q.z-p.z)<23)r.draw(q.mesh.start,q.mesh.count,q.x,q.y,q.z,q.sn,q.cs,q.scale,cast)
  this.tris=meshes.reduce((n,q)=>n+q.mesh.count,0)
  r.shade(p.x+.51*cos(p.face)+.31*sin(p.face),p.y+1.16,p.z+.31*cos(p.face)-.51*sin(p.face),w.star<0?1.34:0)
  if(this.layer.width!==W||this.layer.height!==H||!this.im){
   this.layer.width=W;this.layer.height=H;this.im=this.lc.createImageData(W,H)
  }
  this.im.data.set(this.pixels.subarray(0,W*H*4));this.lc.putImageData(this.im,0,0)
  let pano=F*TAU,skyH=max(H*1.78,pano*.352),x0=W/2-pano*(.5+yaw/TAU),y0=H/2-skyH*.45-F*pitch
  while(x0>0)x0-=pano
  while(x0<-pano)x0+=pano
  c.fillStyle='#142049';c.fillRect(0,0,W,H)
  for(let l=x0;l<W;l+=pano){
   let left=max(l,0),width=min(l+pano,W)-left
   if(width>0)c.drawImage(this.sky,(left-l)/pano*this.sky.width,clamp(-y0,0,skyH-H)*this.sky.height/skyH,width*this.sky.width/pano,H*this.sky.height/skyH,left,0,width+1,H)
  }
  c.fillStyle=themes[n][5];c.globalCompositeOperation=n===2||n===3||n===4?'multiply':'source-over';c.fillRect(0,0,W,H)
  c.globalCompositeOperation='source-over'
  c.drawImage(this.layer,0,0)
  const vis=(x,y,z,eps=.34)=>x>=0&&y>=0&&x<W&&y<H&&1/(this.depth[floor(x)+W*floor(y)]||.00001)>z-eps
  if(p.ground){
   let pos=this.project(p.x,p.y+.025,p.z)
   if(pos&&vis(...pos,.44)){
    c.fillStyle='#170b2644';c.beginPath();c.ellipse(pos[0],pos[1],F*.36/pos[2],F*.105/pos[2],0,0,TAU);c.fill()
   }
  }
  c.globalCompositeOperation='lighter'
  const glow=(x,y,r,col,power=.6)=>{
   let f=c.createRadialGradient(x,y,0,x,y,r),code='#'+col.toString(16).padStart(6,'0')
   f.addColorStop(0,code+'eb');f.addColorStop(.27,code+'73');f.addColorStop(1,code+'00')
   c.globalAlpha=power;c.fillStyle=f;c.fillRect(x-r,y-r,2*r,2*r)
  }
  for(let q of meshes)for(let [u,v,h,radius,col] of q.mesh.lights){
   let pt=this.project(q.x+u*q.cs+h*q.sn,q.y+v,q.z+h*q.cs-u*q.sn)
   if(!pt||!vis(...pt,.56))continue
   let [x,y,z]=pt;glow(x,y,F*radius/z,col,.66)
  }
  for(let [x,y,z,tm] of w.trail){
   let pt=this.project(x,y,z);if(pt)glow(pt[0],pt[1],F*.48/pt[2],mint,(.38-t+tm)*.5)
  }
  for(let [x,y,z,u] of this.motes){
   let q=this.project(x+sin(t+u),((y+t*.58)%16)-3,z)
   if(!q||!vis(...q))continue
   let r=clamp(F*.038/q[2],.7,3.6);c.globalAlpha=.6+.37*sin(u+t*2)
   c.fillStyle=u<4?'#ffd380':'#bafffa';c.fillRect(q[0],q[1],r,r)
  }
  if(w.shift){
   let q=sin(w.shift.t*PI)
   for(let i=0;i<5;i++){
    let o=w.b[i],pt=this.project(o.x,o.y+1,o.z)
    if(pt)glow(pt[0],pt[1],F*4/pt[2],gold,q*.3)
    if(pt&&pt[2]>2&&i<5){
     let sz=F*w.b[i].w*.63/pt[2]
     c.globalAlpha=q*.89;c.strokeStyle='#ffbc43';c.lineWidth=1.5;c.beginPath()
     c.ellipse(pt[0],pt[1]+sz*.1,sz,sz*.18,0,0,TAU);c.stroke()
    }
   }
  }
  c.globalCompositeOperation='source-over';c.globalAlpha=1
  let grad=c.createRadialGradient(W/2,H*.49,H*.24,W/2,H*.49,hypot(W,H)*.54)
  grad.addColorStop(0,'#0b062000');grad.addColorStop(1,'#09042388');c.fillStyle=grad;c.fillRect(0,0,W,H)
  if(w.fade>0){c.fillStyle='rgba(255,241,182,'+clamp(w.fade*1.6)+')';c.fillRect(0,0,W,H)}
  if(w.flash>0){c.fillStyle='rgba(255,35,61,'+w.flash+')';c.fillRect(0,0,W,H)}
  if(end){c.fillStyle=w.ending>0?'#ffb347':'#2e86fe';c.globalAlpha=end*.26;c.fillRect(0,0,W,H);c.globalAlpha=1}
 }
}
