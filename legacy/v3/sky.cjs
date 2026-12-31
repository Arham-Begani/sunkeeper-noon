// Equirectangular sky painting. Tileable cloud density and two aurora curtains.
const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
let seed=76849;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const W=4608,H=2048,cv=createCanvas(W,H),c=cv.getContext('2d'),im=c.createImageData(W,H)
let lut=Float32Array.from({length:65536},rand)
const {sin,cos,floor,abs,pow,max,min}=Math,lerp=(a,b,t)=>a+t*(b-a),sat=t=>max(0,min(1,t)),smooth=t=>t*t*(3-2*t)
function noise(x,y,size){
 let u=floor(x),v=floor(y),s=smooth(x-u),t=smooth(y-v),a=(u%size)+v*256,b=((u+1)%size)+v*256
 return lerp(lerp(lut[a&65535],lut[b&65535],s),lerp(lut[(a+256)&65535],lut[(b+256)&65535],s),t)
}
for(let x=0;x<W;x++){
 let u=x/W,a=u*6.28318,f=535+76*sin(a*6)+53*cos(a*11)+noise(128*u,5,128)*25
 let g=.45+noise(u*128,1,128)*.48+rand()*.15
 for(let y=0;y<H;y++){
  let v=y/H,h=sat((v-.125)*3.08),j=(y*W+x)*4
  let t=pow(h,2.9),n=0
  for(let i=0,s=16,m=.55;i<8;i++,s*=2,m*=.51)n+=noise(u*s,v*s*.98,s)*m
  let bands=(sat(1-abs(y-f)/195)**2+sat(1-abs(y-f*.83)/95)**3*.4)*g
  let aur=bands*(.65+.4*sin(a*12))*(.6+n*.8)
  let cloud=sat((v-.38)*5+n*.89-.56)
  let c1=sat((n-.27)*1.75),sky=1-sat((v-.47)*2.8)
  let mist=lerp(1,.12,sat((v-.48)*2.25)),r=rand()*4+20*n
  im.data[j]=lerp(4+178*t+12*aur,(34+c1*168+33*sky)*mist,cloud)+r
  im.data[j+1]=lerp(8+158*t+152*aur,(59+c1*152+18*sky)*mist,cloud)+r
  im.data[j+2]=lerp(29+193*pow(h,1.7)+114*aur,55+(67+c1*126)*mist,cloud)+r
  im.data[j+3]=255
 }
}
c.putImageData(im,0,0)
for(let i=0;i<9700;i++){
 let x=rand()*W,y=rand()*920,s=rand()**5*1.45+.28
 c.globalAlpha=rand()*.74+.25;c.fillStyle='#fffbe7';c.fillRect(x,y,s,s)
 if(i%59===0){
  let g=c.createRadialGradient(x,y,0,x,y,14);g.addColorStop(0,'#b6f4ff');g.addColorStop(1,'#63d6ff00');c.fillStyle=g;c.fillRect(x-14,y-14,28,28)
  c.fillStyle='#fff';c.fillRect(x-5,y,11,.9);c.fillRect(x,y-6,.9,12)
 }
}
fs.writeFileSync('dist/sky.webp',cv.toBuffer('image/webp',94))
