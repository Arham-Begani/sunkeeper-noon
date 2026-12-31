import * as THREE from 'three'
import {Geo,Blocks,hash,rng} from './geo.js'
import {U,patch,depthFor,LAYER} from './materials.js'
import {COMMON} from './glsl.js'
import {Placer} from './assets.js'
import {fluidMat} from './fluid.js'
import {heightOn,under,archOf} from '../sim.js'
const {sin,cos,PI,abs,min,max,hypot,sqrt,atan2,floor,ceil}=Math,TAU=2*PI
const GOLD=0xffd890,BRASS=0xf0bd72,TEAL=0x1c7f86,CREAM=0xf3e2c0,RUST=0xc4562a,LIME=0xf4e6cc,IRON=0x6f6a70
let MAT=null
function mats(){
 if(MAT)return MAT
 const std=o=>new THREE.MeshStandardMaterial({vertexColors:true,...o})
 MAT={world:patch(std({side:THREE.FrontSide}),{array:1}),block:patch(std({}),{array:1,restore:1}),blockD:depthFor({restore:1}),
  cloth:patch(std({side:THREE.DoubleSide}),{array:1,wave:1,trans:.8}),
  grass:patch(new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.62}),{grass:1,trans:1.1,noRim:0}),
  glow:new THREE.ShaderMaterial({uniforms:{...U},vertexShader:COMMON+`attribute vec4 aGlow;varying vec4 g;varying vec3 vP;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);float d=dayMask(w.xyz);float fl=.86+.14*sin(uTime*(5.+fract(aGlow.w*77.)*6.)+aGlow.w*99.);g=vec4(aGlow.rgb*fl*max(d,floor(aGlow.w+.001)),1.);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:'varying vec4 g;varying vec3 vP;void main(){gl_FragColor=vec4(g.rgb+vec3(.012,.012,.016),1.);}'})}
 return MAT
}
// value noise for terrain shapes
const vn=(x,y,z)=>{const i=floor(x),j=floor(y),k=floor(z),s=t=>t*t*(3-2*t),a=s(x-i),b=s(y-j),c=s(z-k),L=(p,q,t)=>p+(q-p)*t,h=(u,v,w)=>hash(i+u,j+v,k+w);return L(L(L(h(0,0,0),h(1,0,0),a),L(h(0,1,0),h(1,1,0),a),b),L(L(h(0,0,1),h(1,0,1),a),L(h(0,1,1),h(1,1,1),a),b),c)}
const fbm=(x,y,z)=>vn(x,y,z)*.55+vn(x*2.1,y*2.1,z*2.1)*.29+vn(x*4.3,y*4.3,z*4.3)*.16
const FLOOR={cobble:['cobble',.42,'moss',0xf0dcc0],plaza:['plaza',.30,'moss',0xf6e8cf],grass:['grass',.34,-1,0xffffff],wood:['wood',.42,-1,0xffe0b8],forge:['forge',.27,-1,0xffffff],tile:['tile',.24,-1,0xcfe6e6],library:['plaza',.34,-1,0xe4d3bc],marble:['marble',.22,'snow',0xffffff]}
export class District{
 constructor(L,gfx,assets,quality){
  this.L=L;this.g=new THREE.Group();this.fxg=new THREE.Group();this.lights=[];this.movers={};this.anim=[];this.assets=assets;this.gfx=gfx;this.Q=quality
  this.B={};this.at(0);this.cl=new Geo();this.glow=[];this.pl=new Placer(assets);this.gates={};this.bells={};this.eyes={};this.kites=[];this.hangs=[]
  this.R=rng(L.key.length*977+L.key.charCodeAt(1));this.cols=[]
  for(const q of L.plats){this.at(q.z??(q.a[2]+q.b[2])/2);this.plat(q)}
  for(const w of L.path||[]){this.at(w[1]);const y=L.plats.find(q=>q.id==='nave').y,n=ceil((w[2]-w[1])/1.2);for(let i=0;i<n;i++)for(let k=-2;k<=2;k++)this.geo.set('forge',{scale:.27}).block(w[0]+k*w[3]/5,y-.22,w[1]+(i+.5)*(w[2]-w[1])/n,w[3]/5-.03,.44,(w[2]-w[1])/n-.03);for(const s of [-1,1])this.chain([w[0]+s*2.5,y+.2,w[1]],[w[0]+s*2.5,y+.2,w[2]],.09,1.2)}
  for(const p of L.props){this.at(typeof p[2]==='number'?p[2]:0);this.prop(...p)}
  this.skyline();this.grassAll();this.finish()
 }
 at(z){const k=floor((z+20)/46),b=this.B[k]||(this.B[k]={geo:new Geo(),bl:new Blocks()});b.bl.seed+=k*977;this.geo=b.geo;this.bl=b.bl}
 y(x,z){let y=null;for(const q of this.L.plats){if(q.t==='ice'||q.t==='bridge')continue;const h=under(q,x,z,2.5);if(h!==null&&(y===null||h>y))y=h}return y??0}
 lamp(x,y,z,i=1,always=1,c=[1,.55,.22]){this.lights.push({x,y,z,i,always,c})}
 bulb(x,y,z,r,c=[7,3.4,1.1],always=1,sy=1){this.glow.push([x,y,z,r,c,(always?1:0)+hash(x,y,z)*.98,sy])}
 // ---- ground
 plat(q){
  if(q.t==='isle')this.isle(q);else if(q.t==='bridge')this.bridge(q);else if(q.t==='ice')this.ice(q)
  else if(q.t==='stair')this.stair(q)
  else{ // stepping stones and moving decks get their own node
   const g=new Geo(),lib=this.L.key==='archive',forge=this.L.key==='foundry',n=ceil(q.w/1.1),m=ceil(q.l/1.1)
   const [ly,sc,,tn]=FLOOR[lib?'library':forge?'forge':'plaza'];g.set(ly,{scale:sc,tint:tn});for(let i=0;i<n;i++)for(let j=0;j<m;j++)g.block((i+.5)*q.w/n-q.w/2,-.17,(j+.5)*q.l/m-q.l/2,q.w/n-.03,.34,q.l/m-.03,{jit:.02})
   g.set(forge?'metal':'stone',{tint:forge?BRASS:LIME});g.block(0,-.46,0,q.w*.94,.26,q.l*.94,{ao:[.4,.8]});for(let i=0;i<9;i++){const a=i*2.4,r=q.w*.32*sqrt(i/9);g.set('cliff',{scale:.3}).block(cos(a)*r,-.95-hash(i,q.z)*.7,sin(a)*r,.9,1.1+hash(i)*1.2,.9,{jit:.4,ry:a})}
   if(forge)for(const s of [-1,1])for(const t of [-1,1])g.set('metal',{tint:IRON}).tube([[s*q.w*.45,0,t*q.l*.45],[s*q.w*.3,3,t*q.l*.3],[0,6,0]],.05,6)
   if(forge)g.set('metal',{tint:IRON}).tube([[0,6,0],[0,14,0],[0,40,0]],.09,6)
   const M=new THREE.Mesh(g.build(),mats().world);M.castShadow=M.receiveShadow=true;M.position.set(q.x,q.y,q.z);this.g.add(M);this.movers[q.id]=M
   if(lib){for(let i=0;i<5;i++){const S=this.assets.m.book_encyclopedia_set_01;if(!S?.sub)break;const s=S.sub[i*3%S.sub.length],b=new THREE.Mesh(s.parts[0].g,s.parts[0].mat);b.scale.setScalar(3);b.rotation.set(PI/2,0,i*1.3);b.position.set((hash(i,1)-.5)*q.w,-1.2-hash(i)*.8,(hash(i,2)-.5)*q.l);M.add(b)}}
  }
 }
 outline(q){return q.r?t=>q.r*(1.035+.05*(fbm(sin(t)*2+q.x,cos(t)*2+q.z,3)-.5)*2):t=>{const e=.35,a=q.w/2+e,b=q.l/2+e;return min(a/(abs(sin(t))+1e-6),b/(abs(cos(t))+1e-6))}}
 isle(q){
  const G=this.geo,O=this.outline(q),[ly,sc,top,tn]=FLOOR[q.look],N=q.r?88:96,M=q.look==='grass'?16:7,R=q.r||max(q.w,q.l)/2
  G.set(ly,{scale:sc,top,tint:tn});const base=G.p.length/3
  const ang=j=>{const t=j/N*TAU;if(q.r)return t;const u=j/N*4,s=floor(u),f=u-s,c=[[-1,1],[1,1],[1,-1],[-1,-1]],A=c[s%4],B=c[(s+1)%4],X=(A[0]+(B[0]-A[0])*f)*q.w/2,Z=(A[1]+(B[1]-A[1])*f)*q.l/2;return atan2(X,Z)}
  for(let i=0;i<=M;i++)for(let j=0;j<=N;j++){const t=ang(j),r=O(t)*i/M,x=q.x+sin(t)*r,z=q.z+cos(t)*r,y=heightOn(q,x,z),e=.25,nx=-(heightOn(q,x+e,z)-heightOn(q,x-e,z))/(2*e),nz=-(heightOn(q,x,z+e)-heightOn(q,x,z-e))/(2*e);G.vert(x,y,z,nx,1,nz,1,i===M?.75:1)}
  for(let i=0;i<M;i++)for(let j=0;j<N;j++){const a=base+i*(N+1)+j;G.face(a,a+N+1,a+N+2,a+1)}
  // cliff
  const H=q.r?q.r*1.15+5:min(q.w,q.l)*.85+5,K=20,b2=G.p.length/3,P=[]
  G.set('cliff',{scale:.13,top:q.look==='grass'?'moss':q.look==='marble'?'snow':-1,tint:q.look==='forge'?0x9a8884:q.look==='marble'?0xffffff:0xe8dccb})
  for(let i=0;i<=K;i++)for(let j=0;j<=N;j++){
   const f=i/K,t=ang(j%N),sx=sin(t),cz=cos(t),o=O(t),n1=fbm(sx*3+q.x,f*3.2,cz*3+q.z),n2=fbm(sx*8+q.x,f*7,cz*8+q.z)
   const spike=.55+.9*fbm(sx*2.4+q.z,1.5,cz*2.4+q.x);let r=o*(1+.10*sin(f*PI)*(1-f))*max(.0,1-f**1.35*(1.02-.1*n1))+(n1-.5)*o*.34*sin(min(1,f*4)*PI/2)*(1-f*.6)+(n2-.5)*1.5*min(1,f*5)
   r=max(i===K?0:.05,r);const y=q.y-.02-(f**1.15)*H*spike-(f>0&&f<.12?.2:0);P.push([q.x+sx*r,i?y:heightOn(q,q.x+sx*o,q.z+cz*o),q.z+cz*r])
  }
  const at=(i,j)=>P[min(K,max(0,i))*(N+1)+((j%N)+N)%N]
  for(let i=0;i<=K;i++)for(let j=0;j<=N;j++){const p=P[i*(N+1)+j],a=at(i+1,j),b=at(i-1,j),c=at(i,j+1),d=at(i,j-1),u=[c[0]-d[0],c[1]-d[1],c[2]-d[2]],v=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];G.vert(...p,u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]+1e-6,1,max(.35,1-i/K*.8))}
  for(let i=0;i<K;i++)for(let j=0;j<N;j++){const a=b2+i*(N+1)+j;G.face(a,a+N+1,a+N+2,a+1)}
  this.rim(q,O)
 }
 open(x,z,m=2.6){ // is this spot in the way of a path?
  for(const q of this.L.plats){if(q.a){for(const e of [q.a,q.b])if(hypot(e[0]-x,e[2]-z)<q.w/2+1.1)return true}else if(q.t!=='isle'){if(q.r?hypot(q.x-x,q.z-z)<q.r+2.6:abs(q.x-x)<(q.w||0)/2+2.4&&abs(q.z-z)<(q.l||0)/2+2.4)return true;if(q.to&&hypot(q.to[0]-x,q.to[2]-z)<5)return true}}
  for(const w of this.L.winds||[])if(hypot(w.x-x,w.z-z)<12)return true
  for(const r of this.L.rails||[])if(hypot(r.at[0]-x,r.at[2]-z)<4.4||hypot(r.pts.at(-1)[0]-x,r.pts.at(-1)[2]-z)<5)return true
  for(const w of this.L.path||[])if(abs(w[0]-x)<w[3]/2+.6&&z>w[1]-2&&z<w[2]+2)return true
  return false
 }
 rim(q,O){
  const G=this.geo,fine=q.look==='marble',iron=q.look==='forge',lib=q.look==='library'
  if(q.look==='grass'){const n=q.r*2.2|0;for(let i=0;i<n;i++){const t=hash(i,q.x)*TAU,r=O(t)*(.93+.07*hash(i,2)),x=q.x+sin(t)*r,z=q.z+cos(t)*r;if(this.open(x,z))continue;this.pl.put('rock_moss_set_01',x,heightOn(q,x,z)-.3-.3*hash(i,5),z,{ry:hash(i,3)*TAU,s:.45+.8*hash(i,4)**2,sub:i%6})}return}
  const pts=[],len=q.r?TAU*q.r:2*(q.w+q.l),n=floor(len/1.15);for(let i=0;i<n;i++){const u=i/n;if(q.r){const t=u*TAU;pts.push([q.x+sin(t)*(q.r+.05),q.z+cos(t)*(q.r+.05),t])}else{let d=u*len;const w=q.w,l=q.l;if(d<w)pts.push([q.x-w/2+d,q.z+l/2,0]);else if((d-=w)<l)pts.push([q.x+w/2,q.z+l/2-d,PI/2]);else if((d-=l)<w)pts.push([q.x+w/2-d,q.z-l/2,PI]);else pts.push([q.x-w/2,q.z-l/2+d-w,-PI/2])}}
  const lay=fine?'marble':iron?'metal':'stone',tint=fine?0xffffff:iron?IRON:lib?0xc9a27a:LIME
  G.set(lay,{scale:.42,top:fine?'snow':-1,tint});pts.forEach(([x,z,t],i)=>{const op=this.open(x,z,2.4);G.block(x,q.y+(op?-.17:-.05),z,1.1,op?.36:.52,.72,{ry:t,jit:.05,bev:.06})
   if(op)return;const brk=!fine&&!iron&&hash(i>>2,q.z)<.30
   if(i%4===0){G.block(x,q.y+.62,z,.42,.95,.42,{ry:t,jit:.03});G.block(x,q.y+1.14,z,.52,.14,.52,{ry:t});if(i%8===0&&!brk){this.bulbPost(x,q.y+1.2,z,iron);G.set(lay,{scale:.42,top:fine?'snow':-1,tint})}}
   else if(!brk&&!iron)G.push(x,q.y+.21,z).lathe([[.07,0],[.13,.1],[.075,.3],[.06,.5],[.1,.62],[.11,.66]],8).pop()
   if(!brk&&i%4===2){if(iron)G.push(0,0,0);const a=pts[(i-2+n)%n],b=pts[(i+2)%n];if(!this.open(a[0],a[1])&&!this.open(b[0],b[1])&&hypot(a[0]-b[0],a[1]-b[1])<5.2){if(iron){this.chain([a[0],q.y+1,a[1]],[b[0],q.y+1,b[1]],.05,.35);G.set(lay,{scale:.42,tint})}else G.block(x,q.y+.95,z,4.3*(q.r?1:1)*1.02,.2,.46,{ry:t,jit:.02})}if(iron)G.pop()}
  })
 }
 bulbPost(x,y,z,iron){const G=this.geo;G.set('metal',{tint:iron?IRON:BRASS});G.push(x,y,z).lathe([[.02,0],[.16,.02],[.05,.1],[.05,.16],[.15,.2],[.17,.24]],10).pop();G.push(x,y+.62,z).lathe([[.2,0],[.17,.05],[.06,.16],[.02,.24],[0,.25]],10).pop();for(let i=0;i<4;i++){const a=i*PI/2+.4;G.block(x+cos(a)*.14,y+.43,z+sin(a)*.14,.02,.4,.02,{bev:.004})}const on=hash(x,z)<.55;this.bulb(x,y+.42,z,.105,[8,4,1.4],on);this.lamp(x,y+.5,z,on?.8:.5,on)}
 bridge(q){
  const B=this.bl,dx=q.b[0]-q.a[0],dy=q.b[1]-q.a[1],dz=q.b[2]-q.a[2],L=hypot(dx,dz),n=ceil(L/.82),ry=atan2(dx,dz),w=q.w,fine=this.L.key==='crown',lay=fine?'marble':this.L.key==='archive'?'wood':'stone',tint=fine?0xffffff:this.L.key==='archive'?0xffc890:LIME
  const px=cos(ry),pz=-sin(ry);const cols=fine?4:3
  for(let i=0;i<n;i++){
   const t=(i+.5)/n,x=q.a[0]+dx*t,z=q.a[2]+dz*t,st=q.stair?floor(t*n/1)/n+.5/n:t,y=q.a[1]+dy*st+archOf(q,t),slope=q.stair?0:-atan2(dy+(archOf(q,t+.01)-archOf(q,t-.01))*50,L)
   for(let k=0;k<cols;k++){const o=(k+.5)*w/cols-w/2;B.add('box',x+px*o,y-.15,z+pz*o,w/cols-.03,.30,L/n-.02+(q.stair?.1:0),{ry,rx:slope,layer:lay,scale:.42,top:fine?'snow':-1,tint})}
   if(i%2===0)for(const s of [-1,1]){const o=s*(w/2+.10);B.add('box',x+px*o,y+.12,z+pz*o,.34,.42,L/n*2-.04,{ry,rx:slope,layer:fine?'marble':'stone',tint:LIME});if(i%6===0)B.add('box',x+px*o,y+.62,z+pz*o,.36,.7,.36,{ry,layer:fine?'marble':'stone',tint:LIME})}
   const u=sin(t*PI),d=.55+1.5*(1-u);for(const s of [-1,0,1])B.add('box',x+px*s*w*.31,y-.32-d*.5*(1+.3*u),z+pz*s*w*.31,w*.29,.42,L/n*1.02,{ry,rx:slope-(t-.5)*1.1,layer:fine?'marble':'stone',tint:0xe2cfae})
  }
  for(const [e,d] of [[q.a,1],[q.b,-1]])for(let k=0;k<4;k++){const o=(hash(k,e[2])-.5)*w;this.geo.set('stone',{tint:LIME}).block(e[0]+px*o+sin(ry)*d*(.1+hash(k)*.5),e[1]-.42-hash(k,3)*.3,e[2]+pz*o+cos(ry)*d*(.1+hash(k)*.5),.9,.6,.8,{ry:ry+hash(k)*.5,jit:.12})}
 }
 stair(q){
  const G=this.geo,dy=q.b[1]-q.a[1],dz=q.b[2]-q.a[2],n=ceil(dy/.2),D=dz/n
  for(let i=0;i<n;i++){const y=q.a[1]+dy*(i+.55)/n,z=q.a[2]+D*(i+.5);G.set('marble',{scale:.25,top:'snow'});for(let k=0;k<4;k++)G.block(q.x||q.a[0]+(k+.5)*q.w/4-q.w/2,y-1.1,z,q.w/4-.012,2.2,D+.09,{bev:.025});if(i%5===0)for(const s of [-1,1]){G.block(q.a[0]+s*(q.w/2+.5),y+.15,z+D*2,1,1.5,D*5-.02,{});if(i%15===0){G.set('marble',{scale:.25,top:'snow'});G.block(q.a[0]+s*(q.w/2+.5),y+1.6,z+D*2,.8,1.6,.8);G.block(q.a[0]+s*(q.w/2+.5),y+2.45,z+D*2,1.05,.2,1.05);this.bulbPost(q.a[0]+s*(q.w/2+.5),y+2.55,z+D*2)}}}
  G.set('cliff',{scale:.13,top:'snow',tint:0xffffff});const m=8;for(let i=0;i<m;i++){const t=(i+.5)/m,h=5+6*sin(t*PI);G.block(q.a[0],q.a[1]+dy*t-h/2-dy/m/2-1.15,q.a[2]+dz*t,q.w+1.2,h,dz/m+.8,{jit:1.1,bev:.4,ao:[.3,.8]})}
 }
 ice(q){
  const look=q.look,m=fluidMat(look),g=q.r?new THREE.CircleGeometry(1,56):new THREE.PlaneGeometry(1,1,1,1);g.rotateX(-PI/2)
  const M=new THREE.Mesh(g,m);M.position.set(q.x,q.y+(look==='lake'?0:.0),q.z);M.receiveShadow=true;if(q.r)M.scale.set(q.r*1.04,1,q.r*1.04);else M.scale.set(q.w,1,q.l);this.g.add(M);if(look==='lake'){this.lake=M;return}
  // body below the surface: a frozen fall, or a crusted river
  const R=q.r||0,N=72,K=18,P=[],I=[],NN=[],H=q.fall?22:q.r?1.2:1.4;for(let i=0;i<=K;i++)for(let j=0;j<=N;j++){const f=i/K,t=j/N*TAU,rf=q.fall?R*(1.04-.30*f**.6-.22*f)+(fbm(sin(t)*4+q.x,f*.8,cos(t)*4)-.5)*R*.6*min(1,f*6):R*1.04*(1-.5*f*f);let x=sin(t)*rf,z=cos(t)*rf;if(!R){const a=q.w/2,b=q.l/2,r=min(a/(abs(sin(t))+1e-6),b/(abs(cos(t))+1e-6))*(1-.1*f);x=sin(t)*r;z=cos(t)*r}P.push(x,-f*H*(q.fall?.5+.8*fbm(sin(t)*5,2,cos(t)*5):1),z);NN.push(sin(t),.12,cos(t))}
  for(let i=0;i<K;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j;I.push(a,a+N+1,a+N+2,a,a+N+2,a+1)}
  const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(P,3));b.setAttribute('normal',new THREE.Float32BufferAttribute(NN,3));b.setIndex(I);const S=new THREE.Mesh(b,m);S.position.copy(M.position);S.castShadow=true;this.g.add(S)
  if(look!=='ink')for(let i=0;i<9;i++){const t=i/9*TAU+hash(i,q.z),r=(R||min(q.w,q.l)/2)*1.02;if(look==='ice')this.pl.put('rock_moss_set_01',q.x+sin(t)*r,q.y-.55,q.z+cos(t)*r,{ry:t*3,s:.35+.35*hash(i),sub:i%6})}
  if(look==='bronze'){for(const s of [-1,1])for(let i=0;i<q.l/1.5;i++)this.geo.set('forge',{scale:.27}).block(q.x+s*(q.w/2+.45),q.y-.1,q.z-q.l/2+i*1.5+.75,1,1.1,1.46,{jit:.08});for(let i=0;i<4;i++)this.lamp(q.x,q.y+1.2,q.z-q.l/2+i*4+2,2.4,0,[1,.34,.07])}
 }
 // ---- props
 chain(a,b,r=.07,sag=1){const G=this.geo,L=hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),n=ceil(L/(r*4.6));G.set('metal',{tint:IRON});for(let i=0;i<n;i++){const t=(i+.5)/n,x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t,y=a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),sl=atan2((b[1]-a[1])/n-sag*4*(1-2*t)/n,L/n);G.push(x,y,z,atan2(b[0]-a[0],b[2]-a[2])+PI/2,1,0,-sl);if(i%2)G.push(0,0,0,0,1,PI/2);const e=[];for(let k=0;k<8;k++){const u=k/8*TAU;e.push([cos(u)*r*2.9,sin(u)*r*1.7,0])}G.tube(e,r*.55,4,{close:true,steps:10});if(i%2)G.pop();G.pop()}}
 cloth(f,nu,nv,tint,hang,{emblem=0,two=0,layer='cloth'}={}){
  const G=this.cl;G.set(layer,{scale:1.1,tint});G.lay[2]=-1;const base=G.p.length/3,e=.01
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv,p=f(u,v),a=f(u+e,v),b=f(u,v+e),x=[a[0]-p[0],a[1]-p[1],a[2]-p[2]],y=[b[0]-p[0],b[1]-p[1],b[2]-p[2]];G.lay[2]=-1-hang(u,v);if(two)G.tint=(floor(u*two)%2?[.62,.52,.36]:this._t(tint));G.vert(...p,x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0])}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=base+i*(nv+1)+j;G.face(a,a+nv+1,a+nv+2,a+1)}
  if(emblem){G.set('metal',{tint:GOLD});const c=[.5,emblem.v??.45],R=emblem.r||.3,as=emblem.a||1;const P=(r,t)=>{const u=c[0]+cos(t)*r,v=c[1]+sin(t)*r*as,p=f(u,v),a=f(u+e,v),b=f(u,v+e),x=[a[0]-p[0],a[1]-p[1],a[2]-p[2]],y=[b[0]-p[0],b[1]-p[1],b[2]-p[2]];let n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=1/(hypot(...n)||1);n=n.map(k=>k*l*(emblem.f||1));G.lay[2]=-1-hang(u,v);return [p[0]+n[0]*.02,p[1]+n[1]*.02,p[2]+n[2]*.02,...n]}
   const V=(r,t)=>G.vert(...P(r,t)),F=(a,b,c)=>{G.face(a,b,c);G.face(c,b,a)};for(let k=0;k<12;k++){const t=k/12*TAU,l=k%2?.78:1;F(V(R*l,t),V(R*.52,t-.16),V(R*.52,t+.16))}for(let k=0;k<20;k++){const t=k/20*TAU,d=TAU/20;const a=V(R*.36,t),b=V(R*.46,t),c=V(R*.46,t+d),g=V(R*.36,t+d);F(a,b,c);F(a,c,g)}}
 }
 _t(h){const c=new THREE.Color(h);return [sqrt(c.r*.5),sqrt(c.g*.5),sqrt(c.b*.5)]}
 banner(x,y,z,ry,w,h,tint=TEAL,f=1){const c=cos(ry),s=sin(ry);this.geo.set('metal',{tint:BRASS}).tube([[x-c*w*.62,y+.05,z+s*w*.62],[x,y+.05,z],[x+c*w*.62,y+.05,z-s*w*.62]],.04,6);this.cloth((u,v)=>{const a=(u-.5)*w,b=v*h*(1-.16*abs(u-.5)*2*(v>.8?(v-.8)*5:0))+(v>.7?(.5-abs(u-.5))*(v-.7)*h*.5:0),d=.05*sin(u*9+v*3)*v;return [x+c*a+s*d,y-b,z-s*a+c*d]},8,12,tint,(u,v)=>v*v*1.6,{emblem:{v:.42,r:.34,a:w/h,f}})}
 column(x,y,z,h,{broken,iron,fine,r=.46}={}){
  const G=this.geo,B=this.bl,L=iron?'metal':fine?'marble':'stone',t=iron?IRON:fine?0xffffff:LIME,top=fine?'snow':-1;G.set(L,{scale:.42,tint:t,top})
  G.block(x,y+.16,z,r*2.7,.32,r*2.7);G.push(x,y+.32,z).lathe([[r*1.28,0],[r*1.34,.07],[r*1.26,.15],[r*1.08,.19],[r*1.16,.27],[r*1.02,.34]],22).pop()
  const body=broken?h*.55:h;G.push(x,y+.64,z).lathe([[r,0,1],[r*.99,body*.3,1],[r*.93,body*.7,1],[r*.87,max(.2,body-1.2),1]],40,{flute:.055}).pop()
  if(broken){for(let i=0;i<4;i++)B.add('drum',x,y+.64+body-1+i*.62,z,r*1.85,.6,r*1.85,{layer:L,tint:t,scale:.42});B.add('box',x,y+.64+body+1.7,z,r*2.7,.3,r*2.7,{layer:L,tint:t});return}
  G.push(x,y+body-.62,z).lathe([[r*.9,0],[r*1.0,.06],[r*.92,.12],[r*1.05,.3],[r*1.42,.52],[r*1.46,.6]],22).pop();G.block(x,y+body+.12,z,r*3,.24,r*3)
 }
 arch(x,y,z,r,h,{ry=0,ruin=0,iron,fine,plain}={}){
  const B=this.bl,L=iron?'metal':fine?'marble':'stone',t=iron?IRON:LIME,G=this.geo,c=cos(ry),s=sin(ry),W=(u,v,w=0)=>[x+c*u+s*w,y+v,z-s*u+c*w]
  for(const k of [-1,1]){const p=W(k*r,0);this.column(p[0],p[1],p[2],h,{iron,fine,r:.42})}
  const n=15,R=r+.05;for(let i=0;i<n;i++){const a=(i+.5)/n*PI,stay=ruin?hash(i,x+z)>.7&&false:(a<.95||a>PI-.95),p=W(cos(a)*(R+.34),h+.26+sin(a)*(R+.34));for(const d of [-.24,.24]){const q=W(cos(a)*(R+.34),h+.26+sin(a)*(R+.34),d);B.add('box',q[0],q[1],q[2],.70,PI*(R+.36)/n*1.0,.46,{ry,rz:a,layer:L,tint:i===7?GOLD:t,scale:.42,ruin:stay?[0,0,0]:null,spread:.8})}}
  for(let i=0;i<n-2;i++){const u=(i-(n-3)/2)*(2*r+2.2)/(n-2),q=W(u,h+R+1.12);B.add('box',q[0],q[1],q[2],(2*r+2.2)/(n-2)-.02,.34,1.25,{ry,layer:L,tint:t,ruin:abs(u)>r*.9&&!ruin?[0,0,0]:null})}
  if(!plain)for(const k of [-1,1]){const p=W(k*(r+.02),h-.35,-.62);this.banner(p[0],p[1],p[2],ry,.95,min(2.6,h*.62),fine?0x7e2036:iron?0x8a2f1c:TEAL,-1)}
  this.glowRing(x,y+h+.26,z,ry,r-.02)
 }
 glowRing(x,y,z,ry,r){const c=cos(ry),s=sin(ry);for(let i=1;i<14;i++){const a=i/14*PI;this.bulb(x+c*cos(a)*r,y+sin(a)*r,z-s*cos(a)*r,.035,[6,3,1],0)}}
 prop(k,x,z,o={}){
  const G=this.geo,B=this.bl,P=this.pl,y=typeof z==='number'?this.y(x,z):0,R=rng((x*31+z*17+99)|0),ry=o.ry||0,c=cos(ry),s=sin(ry),W=(a,b,d=0)=>[x+c*a+s*d,y+b,z-s*a+c*d]
  switch(k){
  case 'tree':P.put('tree',x,y-.15,z,{ry:R()*TAU,s:.52*(o.s||1)});for(let i=0;i<5;i++){const a=R()*TAU,r=.9+R()*1.6;P.put('fern_02',x+cos(a)*r,this.y(x+cos(a)*r,z+sin(a)*r),z+sin(a)*r,{ry:R()*6,s:.9+R()*.8,sub:i})}break
  case 'lamp':{G.set('metal',{tint:0x4c5a5c});G.push(x,y,z).lathe([[.24,0],[.22,.12],[.12,.2],[.1,.5],[.065,.6],[.055,2.7],[.09,2.75],[.05,2.85]],10).pop();const a=atan2(-x,1);G.tube([[x,y+2.8,z],[x+.25,y+3.15,z],[x+.62,y+3.1,z],[x+.7,y+2.86,z]],.032,6);this.hang(x+.7,y+2.86,z,.3,hash(x,z)<.8);break}
  case 'stall':{
   const col=[RUST,0xe0a03a,0x2c7a74][o.c||0];G.set('wood',{scale:.6,tint:0xffd9a8});for(const a of [-1.45,1.45])for(const d of [-.95,.95]){const p=W(a,1.3+(d>0?.18:0),d);G.block(p[0],p[1],p[2],.11,2.6+(d>0?.36:0),.11,{ry})}
   {const p=W(0,.88,.35);G.block(p[0],p[1],p[2],2.9,.09,1.15,{ry});const q=W(0,.42,.88);G.block(q[0],q[1],q[2],2.8,.8,.06,{ry})}
   this.cloth((u,v)=>{const a=(u-.5)*3.7,d=(v-.5)*2.9,sag=.22*sin(u*PI)*sin(v*PI)+(v>.9?(v-.9)*4.5:0)+.03*sin(u*24)*(v>.9?1:0),p=W(a,3.02-sag-(.5-v)*-.42*-1,d+(v>.9?-.16*(v-.9)*10*.6:0));return p},14,10,col,(u,v)=>.2+(v>.9?1:0),{two:7})
   const it=['food_pears_asian_01','food_pomegranate_01'];for(let i=0;i<3;i++){const p=W(-.95+i*.95,.93,.35);P.put('wicker_basket_01',p[0],p[1],p[2],{ry:ry+R(),s:1.7});for(let j=0;j<7;j++){const q=W(-.95+i*.95+(R()-.5)*.36,1.02+R()*.12,.35+(R()-.5)*.26);P.put(it[(i+(o.c||0))%2],q[0],q[1],q[2],{ry:R()*6,s:i%2?1.25:1.0})}}
   P.put(['antique_ceramic_vase_01','brass_vase_01'][(o.c||0)%2],...W(1.3,0,1.35),{s:1.5});P.put('wooden_crate_01',...W(-1.5,0,1.35),{ry:ry+.3,s:1.1})
   for(const a of [-1.1,0,1.1]){const p=W(a,2.55,1.1);this.hang(p[0],p[1],p[2],.2,a===0)}break}
  case 'house':this.house(x,y,z,o,R);break
  case 'fountain':{
   G.set('stone',{tint:LIME,scale:.42});G.push(x,y,z).lathe([[1.95,0],[2,.1],[1.85,.16],[1.8,.5],[1.95,.6],[1.95,.72],[1.68,.72],[1.62,.4],[0,.38]],40).pop();G.push(x,y+.38,z).lathe([[.4,0],[.24,.2],[.2,.9],[.3,1.05],[.95,1.3],[1.0,1.4],[.85,1.36],[.1,1.3],[.12,1.8],[.36,1.95],[.38,2.02],[0,2]],28).pop()
   const m=fluidMat('ice');for(const [r,h] of [[1.66,.60],[.88,1.735]]){const M=new THREE.Mesh(new THREE.CircleGeometry(r,40).rotateX(-PI/2),m);M.position.set(x,y+h,z);this.g.add(M)}{const g=new THREE.CylinderGeometry(.93,1.0,1.15,40,8,true),M=new THREE.Mesh(g,m);M.position.set(x,y+1.18,z);this.g.add(M)}
   for(let i=0;i<8;i++)P.put('periwinkle_plant',x+cos(i)*2.3,y,z+sin(i)*2.3,{ry:i,s:1.1,sub:i});break}
  case 'crates':for(let i=0;i<4;i++){const p=W((i%2)*1.05-.5,i<2?0:i===2?.42:0,i===3?.8:(R()-.5)*.2);P.put('wooden_crate_01',p[0],p[1],p[2],{ry:ry+(R()-.5)*.4,s:1.25})}P.put('wicker_basket_01',...W(-.5,.44,.05),{s:1.6,ry:R()*3});break
  case 'barrels':for(let i=0;i<4;i++){const p=W([-.5,.45,0,.95][i],i===2?.92:0,[0,.1,.05,.8][i]);P.put('wine_barrel_01',p[0],p[1],p[2],{ry:R()*6,s:1.05})}break
  case 'kiterack':for(const a of [-1.6,1.6]){const p=W(a,1.4);G.set('wood',{scale:.6,tint:0xffd9a8}).block(p[0],p[1],p[2],.12,2.8,.12,{ry})}{const p=W(0,2.75);G.block(p[0],p[1],p[2],3.7,.1,.1,{ry})}for(let i=0;i<4;i++){const p=W(-1.3+i*.87,1.9,.05);this.kite(p[0],p[1],p[2],ry,.62,[RUST,TEAL,0xe0a03a,0x7c2f3f][i],0)}break
  case 'bigkite':this.kites.push([x,y+(o.up||12),z,o.s||1,R()]);break
  case 'table':P.put('wooden_table_02',x,y,z,{s:1.25,ry});P.put('brass_vase_01',x,y+1,z,{s:.6});for(let i=0;i<4;i++)P.put('food_pomegranate_01',x+.3+R()*.2,y+1,z+R()*.3-.15,{s:1.1});break
  case 'ship':P.put('dutch_ship_large_01',x,y0(this,o),z,{ry,s:o.s||1});break
  case 'cradle':this.cradle(x,y,z);break
  case 'column':this.column(x,y,z,o.h||6,o);break
  case 'arch':this.arch(x,y,z,o.r,o.h,o);break
  case 'bench':G.set('stone',{tint:LIME});G.block(...W(0,.44),1.9,.14,.55,{ry,jit:.02});for(const a of [-.7,.7])G.block(...W(a,.2),.24,.4,.46,{ry});break
  case 'rocks':P.put('namaqualand_boulder_02',x,y-.25,z,{ry:R()*6,s:1.5});P.put('boulder_01',x+1.5,this.y(x+1.5,z+.6)-.2,z+.6,{ry:R()*6,s:.8});for(let i=0;i<5;i++){const a=R()*6;P.put('fern_02',x+cos(a)*2,this.y(x+cos(a)*2,z+sin(a)*2),z+sin(a)*2,{s:1.3,ry:a,sub:i})}break
  case 'statue':{let h=0;if(o.ped!==undefined||o.k==='horse_statue_01'){G.set(this.L.key==='crown'?'marble':'stone',{tint:LIME,top:this.L.key==='crown'?'snow':-1});G.block(x,y+.2,z,1.9,.4,1.9);G.block(x,y+.85,z,1.45,.95,1.45);G.block(x,y+1.4,z,1.7,.18,1.7);h=1.48}P.put(o.k,x,y+h,z,{ry:o.ry??PI,s:o.s||1});break}
  case 'chimney':{const h=o.h||20;G.set('wall',{scale:.32,tint:0x9a6a58});G.push(x,y-7,z).lathe([[2.7,0],[2.5,5],[2.4,7.2],[2.0,8],[1.55,h*.9],[1.5,h]],24).pop();G.set('metal',{tint:IRON});for(const f of [.4,.62,.84])G.push(x,y-7+h*f,z).lathe([[2.16-f*.6,0],[2.28-f*.6,.1],[2.28-f*.6,.36],[2.16-f*.6,.46]],24).pop();this.bulb(x,y-7+h+.1,z,1.2,[9,2.3,.35],1,.3);this.lamp(x,y-6+h,z,3,1,[1,.3,.06]);this.smoke=(this.smoke||[]).concat([[x,y-7+h,z]]);break}
  case 'anvil':G.set('metal',{tint:IRON});G.block(x,y+.7,z,.9,.32,.42,{bev:.06});G.block(x,y+.4,z,.42,.3,.32);G.block(x,y+.12,z,.7,.26,.5);P.put('wine_barrel_01',x+1.2,y,z+.3,{s:.8});break
  case 'brazier':G.set('metal',{tint:this.L.key==='crown'?BRASS:IRON});G.push(x,y,z).lathe([[.42,0],[.36,.06],[.1,.14],[.08,.95],[.2,1.05],[.52,1.3],[.6,1.5],[.52,1.48],[0,1.38]],16).pop();for(let i=0;i<7;i++){const a=i*.9;this.bulb(x+cos(a)*.24,y+1.48+.05*(i%2),z+sin(a)*.24,.15,[9,3,.6])}this.lamp(x,y+2,z,2.2,1,[1,.42,.12]);this.fires=(this.fires||[]).concat([[x,y+1.55,z]]);break
  case 'crucible':G.set('metal',{tint:IRON});G.push(x,y+.6,z).lathe([[.9,0],[1.35,.3],[1.5,1.1],[1.62,1.9],[1.7,2],[1.55,2.02],[1.45,1.8],[0,1.75]],28).pop();for(const a of [-1,1])G.block(x+a*1.75,y+1.3,z,.25,2.6,.4);{const M=new THREE.Mesh(new THREE.CircleGeometry(1.5,32).rotateX(-PI/2),fluidMat('bronze'));M.position.set(x,y+2.45,z);this.g.add(M)}this.lamp(x,y+3.2,z,2.4,0,[1,.36,.08]);break
  case 'bellrack':G.set('metal',{tint:IRON});for(const a of [-2,2])G.block(...W(a,1.5),.2,3,.24,{ry});G.block(...W(0,3),4.4,.22,.26,{ry});for(let i=0;i<4;i++)this.bellGeo(...W(-1.4+i*.95,2.85),.34+.06*(i%3));break
  case 'candles':P.put('brass_candleholders',x,y,z,{ry:R()*6,s:1.7});for(let i=0;i<6;i++)this.bulb(x+(R()-.5)*1.5,y+1.05+R()*.45,z+(R()-.5)*.35,.035,[12,6,2],1,1.7);this.lamp(x,y+1.7,z,1.3,1,[1,.58,.25]);break
  case 'shelf':for(const u of [-.68,.68])P.put('wooden_bookshelf_worn',...W(u,0),{ry,s:[1,1.25,1]});for(let l=0;l<4;l++)for(let i=0;i<4;i++)if(R()<.86)P.put('book_encyclopedia_set_01',...W(-1.0+i*.67,.17+l*.6,-.02),{ry,s:[1.12,1.2+R()*.4,1.2]});if(R()<.6){const p=W(-.8+R()*1.6,2.64);P.put('brass_diya_lantern',p[0],p[1],p[2],{s:1.6})}break
  case 'deskset':P.put('wooden_table_02',x,y,z,{ry,s:1.5});P.put('book_encyclopedia_set_01',...W(.3,1.2,.1),{ry:ry+.4,s:1});P.put('brass_candleholders',...W(-.5,1.2,0),{s:.6,ry});this.bulb(...W(-.5,1.72,0),.03,[12,6,2],1,1.7);this.lamp(...W(-.5,2.1,0),1);break
  case 'clock':P.put('vintage_grandfather_clock_01',x,y,z,{ry,s:1.45});break
  case 'lectern':G.set('stone',{tint:LIME});G.block(x,y+.12,z,1.6,.24,1.3);G.push(x,y+.24,z).lathe([[.42,0],[.2,.16],[.17,.8],[.4,1]],20).pop();G.set('wood',{scale:.6,tint:0xffc890}).push(x,y+1.42,z,0,1,-.42).block(0,0,0,1.5,.08,1.0).pop();G.set('cloth',{scale:.6,tint:0xf7ecd2}).push(x,y+1.5,z,0,1,-.42);for(const a of [-1,1])G.push(a*.32,.02,0,0,1,0,a*-.10).block(0,0,0,.62,.07,.82,{bev:.02}).pop();G.pop();this.lamp(x,y+2.2,z-.8,1.5,1,[1,.62,.3]);break
  case 'pew':for(const d of [0,2.2]){G.set('wood',{scale:.6,tint:0xd9a878});G.block(x,y+.5,z+d-1,4.2,.08,.5);G.block(x,y+.9,z+d-.72,4.2,.75,.07);for(const a of [-2,0,2])G.block(x+a,y+.45,z+d-.95,.08,.9,.6)}break
  case 'organ':this.organ(x,y,z);break
  case 'cathedral':this.cathedral(x,z);break
  case 'crownring':this.crownRing(x,30,z);break
  }
  function y0(){return (o.y??0)}
 }
 /** lanterns swing on their hooks: see phys.js */
 hang(x,y,z,s=.24,on=1){this.lamp(x,y-.7,z,on?1.15:.9,on);this.hangs.push({x,y,z,s,on,lamp:this.lights.at(-1)})}
 kite(x,y,z,ry,s,tint,hang=.6,tail=1){const c=cos(ry),q=sin(ry);this.cloth((u,v)=>{const w=(v<.36?v/.36:(1-v)/.64)*.72*s,a=(u-.5)*2*w,d=.16*s*(1-(2*u-1)**2);return [x+c*a+q*d,y+(.5-v)*2.1*s,z-q*a+c*d]},8,10,tint,()=>hang,{emblem:{v:.38,r:.26,a:.7}});if(tail)this.cloth((u,v)=>{const w=.09*s;return [x+c*((u-.5)*w+.18*s*sin(v*9)),y-1.05*s-v*2.6*s,z-q*((u-.5)*w+.18*s*sin(v*9))]},1,16,CREAM,(u,v)=>v*3)}
 cradle(x,y,z){
  const G=this.geo;G.set('stone',{tint:LIME,scale:.42});G.block(x,y+.14,z,3,.28,3,{jit:.03});G.block(x,y+.4,z,2.2,.28,2.2,{jit:.03});G.set('metal',{tint:BRASS});G.push(x,y+.54,z).lathe([[.72,0],[.62,.1],[.34,.18],[.3,.42],[.5,.55],[.56,.62],[.0,.62]],24).pop()
  const a=PI*.5+.5;G.ringBox(x,y+2.25,z,1.25,.34,.42,{from:a,to:a+TAU-1.0,seg:60});G.set('metal',{tint:GOLD});G.ringBox(x,y+2.25,z,1.25,.10,.52,{from:a,to:a+TAU-1.0,seg:60});G.ringBox(x,y+2.25,z,.98,.05,.24,{from:a+.1,to:a+TAU-1.1,seg:60})
  for(let i=0;i<13;i++){const t=a+.2+i*(TAU-1.4)/12;G.push(x+cos(t)*1.25,y+2.25+sin(t)*1.25,z,0,1,0,t).block(0,0,0,.42,.10,.56,{bev:.02}).pop()}
  this.cr={x,y:y+2.25,z};for(let i=0;i<22;i++){const t=a+.08+i*(TAU-1.16)/21;this.bulb(x+cos(t)*1.05,y+2.25+sin(t)*1.05,z-.02,.032,[5,2.8,1],1)}this.lamp(x,y+2.2,z,1.3,1)
 }
 bellGeo(x,y,z,s,tint=BRASS){const G=this.geo;G.set('metal',{tint,scale:.5});G.push(x,y,z,0,s).lathe([[.95,-2.0],[1.02,-1.98],[1.0,-1.86],[.86,-1.62],[.70,-1.2],[.62,-.75],[.60,-.42],[.52,-.2],[.3,-.08],[.0,-.05]],40).pop();G.push(x,y,z,0,s).lathe([[.94,-2.0],[.8,-1.62],[.62,-1.1],[.55,-.5],[0,-.3]].reverse(),30).pop();for(const h of [-1.8,-1.5,-.62])G.push(x,y+h*s,z,0,s).lathe([[h===-.62?.61:h===-1.5?.82:.98,-.03],[h===-.62?.66:h===-1.5?.87:1.03,0],[h===-.62?.61:h===-1.5?.80:.95,.03]],40).pop();G.push(x,y-1.9*s,z,0,s).lathe([[0,-.3],[.16,-.2],[.17,-.05],[.05,.1],[.03,1.4]],12).pop();G.tube([[x-.1*s,y-.05*s,z],[x-.1*s,y+.2*s,z],[x+.1*s,y+.2*s,z],[x+.1*s,y-.05*s,z]],.05*s,6)}
 house(x,y,z,o,R){
  const G=this.geo,B=this.bl,w=o.w,h=o.h,d=w*.8,ry=o.ry||0,c=cos(ry),s=sin(ry),W=(a,b,e=0)=>[x+c*a+s*e,y+b,z-s*a+c*e],split=h*.52,cols=[0xf2d9b0,0xe8c6a0,0xf4e4c8],tint=cols[floor(R()*3)]
  G.set('stone',{scale:.30,tint});G.block(...W(0,split/2-1.5),w,split+3,d,{ry,bev:.05,ao:[.7,1]});G.set('stone',{tint:LIME});for(const a of [-1,1])for(const e of [-1,1])for(let i=0;i<split/.55;i++)G.block(...W(a*(w/2-.12+(i%2)*.05),i*.55+.27,e*(d/2-.12+((i+1)%2)*.05)),i%2?.62:.5,.52,i%2?.5:.62,{ry,jit:.02});G.block(...W(0,split+.05),w+.4,.26,d+.4,{ry})
  // upper storey in blocks
  const nh=floor((h-split)/.62);for(let i=0;i<nh;i++)for(const [L,ax] of [[w,0],[d,1]])for(const e of [-1,1]){const n=floor(L/1.05);for(let k=0;k<n;k++){const u=(k+.5+(i%2?.0:0))*L/n-L/2,win=i>=1&&i<nh-1&&(k%3===1);if(win)continue;const p=ax?W(e*(w/2-.2),split+.5+i*.62,u):W(u,split+.5+i*.62,e*(d/2-.2)),stay=hash(k,i,e+ax*7+x)>.34+i*.13;B.add('box',p[0],p[1],p[2],L/n-.02,.6,.4,{ry:ry+(ax?PI/2:0),layer:'stone',scale:.3,tint,ruin:stay?[0,0,0]:null,spread:.9})}}
  // roof
  const rh=w*.42,ns=9;for(const e of [-1,1])for(let i=0;i<ns;i++)for(let k=0;k<4;k++){const f=(k+.5)/4,p=W((i+.5)*(w+.9)/ns-(w+.9)/2,h+.25+rh*(1-f),e*(d/2+.45)*f);B.add('box',p[0],p[1],p[2],(w+.9)/ns*1.01,.12,hypot(d/2+.45,rh)/4*1.08,{ry,rx:e*atan2(rh,d/2+.45),layer:'roof',scale:.5,tint:TEAL,ruin:hash(i,k,e*3+z)>.55?[0,0,0]:null,spread:1.1})}
  for(const e of [-1,1])for(let i=0;i<5;i++){const f=(i+.5)/5,p=W(e*(w/2-.15),h+.2+rh*(1-f)*.0+rh*f*.95,0);B.add('box',p[0],p[1],p[2],.36,rh/5,(d+.3)*(1-f),{ry,layer:'stone',scale:.3,tint})}
  // windows and door on each long side
  for(const e of [-1,1])for(let k=0;k<floor(w/2.4);k++){const u=(k+.5)*w/floor(w/2.4)-w/2;for(const [v,on] of [[split*.42,hash(k,e,x)<.55],[split+(h-split)*.5,0]]){if(v<split&&k===floor(w/4.8)&&e===1){G.set('wood',{scale:.5,tint:0xc98f5a});G.block(...W(u,1.15,e*(d/2+.02)),1.25,2.3,.14,{ry});G.set('stone',{tint:LIME});for(const a of [-1,1])G.block(...W(u+a*.8,1.2,e*(d/2+.06)),.32,2.4,.28,{ry});G.block(...W(u,2.5,e*(d/2+.08)),2,.34,.34,{ry});continue}
    G.set('stone',{tint:LIME});for(const a of [-1,1])G.block(...W(u+a*.5,v,e*(d/2+.03)),.16,1.4,.2,{ry});G.block(...W(u,v+.78,e*(d/2+.05)),1.3,.18,.26,{ry});G.block(...W(u,v-.76,e*(d/2+.08)),1.35,.14,.36,{ry});G.set('wood',{scale:.6,tint:0x8a6a4a});G.block(...W(u,v,e*(d/2+.05)),.06,1.36,.06,{ry});G.block(...W(u,v+.1,e*(d/2+.05)),.9,.06,.06,{ry});this.pane(...W(u,v,e*(d/2+.012)),ry+(e<0?PI:0),.86,1.36,on)}}
  if(w>7)this.banner(...W(-w*.32,h*.8,d/2+.25),ry,1.1,3,R()<.5?TEAL:RUST)
 }
 pane(x,y,z,ry,w,h,on){(this.panes||=[]).push([x,y,z,ry,w,h,(on?1:0)+hash(x,y,z)*.98])}
 organ(x,y,z){const G=this.geo;G.set('wood',{scale:.5,tint:0xb0744a});G.block(x-5.4,y+1.4,z,5.6,2.8,1.7);G.block(x+5.4,y+1.4,z,5.6,2.8,1.7);G.set('metal',{tint:GOLD,scale:.6});for(let i=0;i<34;i++){const u=(i-16.5)*.5;if(abs(u)<2.6)continue;const h=3.6+2.8*abs(sin(i*.62))+(8.3-abs(u))*.25;G.push(x+u,y+2.8,z).lathe([[.05,0],[.19,.5],[.19,h],[.15,h]],12).pop()}for(const a of [-1,1]){this.lamp(x+a*5,y+4,z-2,1.6,1)}}
 cathedral(x,z){
  const G=this.geo,B=this.bl,y=-.42,t=0xd6e4e0;const col=(X,Z,h)=>{G.set('stone',{scale:.35,tint:t});G.block(X,y+.3,Z,2,.9,2);for(let k=0;k<4;k++){const a=k*PI/2+PI/4;G.push(X+cos(a)*.42,y+.7,Z+sin(a)*.42).lathe([[.42,0],[.36,.2],[.33,h*.5],[.33,h]],12).pop()}G.block(X,y+h+.85,Z,1.9,.4,1.9)}
  const zs=[-26,-17.3,-8.7,0,8.7,17.3,26],h=12.5
  for(const s of [-1,1])for(const v of zs){col(x+s*13,z+v,h);
   if(v<26){const n=11,r=4.35;for(let i=0;i<n;i++){const a=(i+.5)/n*PI,u=cos(a),pt=sin(a)**.8;B.add('box',x+s*13,y+h+1+pt*r*1.15,z+v+4.35+u*r,1.0,PI*r/n*1.25,.9,{rx:PI/2-atan2(cos(a)*1.0,sin(a))*-1+0,layer:'stone',scale:.35,tint:t,ruin:hash(i,v,s)>.5||i<2||i>8?[0,0,0]:null,spread:1.2})}}
   // outer wall with tall windows
   G.set('wall',{scale:.28,tint:t});const X=x+s*26.6;G.block(X,y+5,z+v,2.2,15,2.6,{bev:.1});G.block(X+s*1.4,y+3,z+v,2,11,1.5,{bev:.1});if(v<26){G.block(X,y+.4,z+v+4.35,1.4,3,6.2,{bev:.05});for(let i=0;i<9;i++){const a=(i+.5)/9*PI;B.add('box',X,y+9.4+sin(a)*3.1,z+v+4.35+cos(a)*3.0,1.2,1.25,.9,{rx:-(a-PI/2)*-1,layer:'stone',tint:t,scale:.35,ruin:hash(i,v,s*5)>.45?[0,0,0]:null})}
    this.stained(X-s*.1,y+2,z+v+4.35,-s*PI/2,5.4,10.2,hash(v,s)<.6)}
  }
  // ribs across the nave
  for(const v of zs){const n=23,r=13;for(let i=0;i<n;i++){const a=(i+.5)/n*PI,p=[x+cos(a)*r,y+h+1+sin(a)**.75*9.5,z+v];B.add('box',p[0],p[1],p[2],.95,PI*r/n*1.02,.8,{rz:atan2(cos(a)*r,-sin(a)*9.5)*-1+PI,layer:'stone',tint:t,scale:.35,ruin:i<4||i>18||hash(i,v)>.74?[0,0,0]:null,spread:1.6})}}
  for(let i=0;i<5;i++){const s=i%2?1:-1;G.set('stone',{tint:t,scale:.35});G.push(x+s*(4+hash(i)*5),y-.2,z-20+i*10,hash(i)*3,1,.2,.35).block(0,0,0,2.4,1.2,1.6,{jit:.4}).pop()}
  this.lamp(x,y+7,z,1.6,0,[.5,.9,1]);
 }
 stained(x,y,z,ry,w,h,on){(this.glass||=[]).push([x,y,z,ry,w,h,(on?1:0)+hash(z,x)*.98])}
 crownRing(x,y,z){
  const G=this.geo,B=this.bl;G.set('marble',{scale:.2,top:'snow'});for(let i=0;i<9;i++){G.set('marble',{scale:.2,top:'snow'});const a=(i/8-.5)*2.7,r=27,X=x+sin(a)*r,Z=z-18+cos(a)*r,h=13+hash(i)*5-abs(i-4)*.8;G.block(X,y+h/2-4,Z,3.6,h+8,2.6,{ry:a,bev:.12});G.block(X,y+h+.2,Z,4.2,.5,3.2,{ry:a});G.push(X,y+h+.4,Z,a).lathe([[1.5,0],[1.1,1],[.35,5],[0,8.5]],8).pop();this.banner(X-sin(a)*1.45,y+h-1,Z-cos(a)*1.45,a+PI,2,7,0x7e2036)
   if(i<8){const n=9;for(let k=0;k<n;k++){const b=((i+.5+((k+.5)/n-.5))/8-.5)*2.7,u=(k+.5)/n*PI;B.add('box',x+sin(b)*r,y+7+sin(u)*2.6,z-18+cos(b)*r,1.25,1.0,1.8,{ry:b,rz:-(u-PI/2),layer:'marble',scale:.22,top:'snow',ruin:hash(k,i)>.4?[0,0,0]:null})}}}
  // the wheel that held the sun
  G.set('metal',{tint:GOLD,scale:.3});const cy=y+17;G.ringBox(x,cy,z+4,13,1.1,1.3,{seg:120,bev:.12});G.ringBox(x,cy,z+4,10.6,.35,.7,{seg:110});G.ringBox(x,cy,z+4,15.4,.3,.5,{seg:120});for(let i=0;i<24;i++){const a=i/24*TAU;G.push(x+cos(a)*13.6,cy+sin(a)*13.6,z+4,0,1,0,a).block(1,0,0,i%3?1.8:4.2,.42,.5,{bev:.08}).pop()}for(let i=0;i<8;i++){const a=i/8*TAU+.2;G.push(x+cos(a)*5.4,cy+sin(a)*5.4,z+4,0,1,0,a).block(0,0,0,10.4,.28,.36).pop()}
  this.wheel={x,y:cy,z:z+4};this.lamp(x,y+3,z-8,2.4,1,[1,.7,.4])
 }
 skyline(){
  const G=new Geo(),L=this.L,R=rng(L.key.charCodeAt(0)*71+L.key.length),last=L.plats.at(-1),zc=(last.z??0)/2,win=[];const mar=L.key==='crown'||L.key==='choir'||L.key==='archive'
  const W4=(x,y,z,a,w,h)=>{const v=new THREE.Vector3(x,y,z).applyMatrix4(G.m),d=new THREE.Vector3(sin(a),0,cos(a)).transformDirection(G.m);win.push([v.x,v.y,v.z,atan2(d.x,d.z),w,h,R()<.45?1:0])}
  const isleFar=(x,y,z,r,scale=1)=>{
   const N=26,K=9,base=G.p.length/3;G.set('cliff',{scale:.05,top:L.key==='gardens'?'moss':mar?'snow':-1,tint:0xffffff});const pr=[];for(let i=0;i<=K;i++)for(let j=0;j<=N;j++){const f=i/K,t=j%N/N*TAU,n=fbm(sin(t)*2+x,f*2.5,cos(t)*2+z);let rr=r*(1-f**1.3)*(.8+n*.5);if(i===0)rr=0;if(i===1)rr=r*(.86+n*.3);pr.push([x+sin(t)*rr,y-(i<2?0:f**1.1*r*(1+n)),z+cos(t)*rr])}
   const at=(i,j)=>pr[min(K,max(0,i))*(N+1)+((j%N)+N)%N];for(let i=0;i<=K;i++)for(let j=0;j<=N;j++){const p=at(i,j),a=at(i+1,j),b=at(i-1,j),c=at(i,j+1),d=at(i,j-1),u=[c[0]-d[0],c[1]-d[1],c[2]-d[2]],v=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];i<2?G.vert(...p,0,1,0):G.vert(...p,u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]+1e-6)}for(let i=0;i<K;i++)for(let j=0;j<N;j++){const a=base+i*(N+1)+j;G.face(a,a+N+1,a+N+2,a+1)}
  }
  const tower=(x,y,z,r,h,o={})=>{const rd=R()<.5,t=o.t||[0xf4e6cc,0xe6d2b4,0xf8f0e2][floor(R()*3)];G.set(mar?'marble':'wall',{scale:.12,tint:t});if(rd)G.push(x,y,z).lathe([[r*1.12,-2],[r*1.05,h*.06],[r,h*.07],[r*.93,h*.86],[r*1.16,h*.9],[r*1.16,h*.98],[r*.98,h]],14).pop();else{G.block(x,y+h/2-1,z,r*1.9,h+2,r*1.9,{bev:.15,ry:.3});G.block(x,y+h*.94,z,r*2.25,h*.05,r*2.25,{ry:.3})}
   G.set('roof',{scale:.16,tint:o.gold?GOLD:TEAL});const rh=r*(1.6+R()*1.8);if(o.gold)G.set('metal',{tint:GOLD,scale:.2});if(rd)G.push(x,y+h,z).lathe([[r*1.22,0],[r*.95,rh*.18],[r*.42,rh*.6],[.05,rh]],14).pop();else G.push(x,y+h*.965,z,.3+PI/4).lathe([[r*1.62,0],[r*.8,rh*.4],[.05,rh]],4).pop()
   const n=o.n??floor(h/3);for(let i=0;i<n;i++){const a=R()*TAU,v=y+h*(.15+.68*R()),q=r*(rd?.985:1.0);if(rd)W4(x+sin(a)*q,v,z+cos(a)*q,a,.3+r*.07,.7+r*.12);else{const e=floor(R()*4)*PI/2+.3;W4(x+sin(e)*r*.96+cos(e)*(R()-.5)*r*1.2,v,z+cos(e)*r*.96-sin(e)*(R()-.5)*r*1.2,e,.3+r*.07,.7+r*.12)}}}
  const clear=(x,z,r)=>{for(const q of L.plats){const X=q.x??(q.a[0]+q.b[0])/2,Z=q.z??(q.a[2]+q.b[2])/2;if(hypot(X-x,Z-z)<r+26)return false}for(const ra of L.rails||[])for(const p of ra.pts)if(hypot(p[0]-x,p[2]-z)<r+10)return false;return true}
  let n=0,tr=0;const want=15;while(n<want&&tr++<400){const a=R()*TAU,near=n<6,d=near?84+R()*60:140+R()*240,x=sin(a)*d*(near?1:1.2),z=zc+cos(a)*d*1.15,r=near?7+R()*8:14+R()*24,y=(R()-.45)*(near?26:60)-4;if(!clear(x,z,r))continue;isleFar(x,y,z,r);const k=near?2+R()*3:4+R()*7;for(let i=0;i<k;i++){const b=R()*TAU,q=r*.62*sqrt(R());tower(x+sin(b)*q,y,z+cos(b)*q,1+R()*(near?1.2:2.8),(near?5:9)+R()*(near?9:26))}
   if(R()<.5){const b=R()*TAU,q=r*.7;G.set('stone',{scale:.12,tint:LIME});for(let i=0;i<4;i++){const X=x+sin(b)*(q+i*6),Z=z+cos(b)*(q+i*6);G.block(X,y+3,Z,1.2,10,1.6,{ry:b});G.block(X+sin(b)*3,y+8,Z+cos(b)*3,2,1,6.3,{ry:b})}}n++}
  if(L.key==='archive'){const spots=[[-19,30,8,9],[18,34,26,10],[-20,38,48,11],[20,40,68,10],[-19,42,92,11],[19,45,118,11],[-20,46,140,10],[18,50,170,12],[0,56,52,13],[0,58,130,13],[-34,34,24,12],[36,40,96,13],[-38,44,120,14],[34,50,150,12]]
   for(const [x,y,z,r] of spots){G.push(x,y,z,R()*6,1,PI);isleFar(0,0,0,r);const n=4+R()*4;for(let i=0;i<n;i++){const b=R()*TAU,q=r*.6*sqrt(R());tower(sin(b)*q,0,cos(b)*q,1.1+R()*1.3,7+R()*12,{n:9,t:0xd9c4a4})}G.pop()}
   for(let i=0;i<70;i++){const s=i%2?1:-1,z=-10+R()*225,x=s*(11.5+R()*9),y=4+R()*24+z*.07;this.pl.put('wooden_bookshelf_worn',x,y+2.4,z,{ry:R()*6,s:1.4,rx:PI+(R()-.5)*.5,rz:(R()-.5)*.5});if(i%2)this.pl.put('book_encyclopedia_set_01',x,y+.6,z,{ry:R()*6,s:1.5,rx:R()*6})}
   for(let i=0;i<9;i++){const z=6+i*24,x=(i%2?1:-1)*(3+R()*4),y=13+z*.07+R()*3;this.pl.put('Chandelier_03',x,y,z,{s:3.4});G.set('metal',{tint:BRASS}).tube([[x,y+3.4,z],[x,y+14,z],[x,y+30,z]],.04,5);for(let k=0;k<16;k++){const a=k*.785,q=k%2?1.0:.62;this.bulb(x+cos(a)*q,y+1.0+(k%2)*.28,z+sin(a)*q,.06,[9,4.6,1.6],1,1.6)}this.lamp(x,y,z,2.6,1,[1,.6,.28])}}
  // the crown itself, always on the horizon
  if(L.key!=='crown'){const [x,y,z]=L.crown,k=L.key==='archive'?1.25:1.5;isleFar(x,y-60,z,95*k);for(let i=0;i<34;i++){const a=i*2.4,q=80*k*sqrt(i/34);tower(x+sin(a)*q,y-60,z+cos(a)*q,5+R()*4,(38+R()*30)*(1.25-q/(95*k)*.8)*k,{n:5,gold:i<6})}tower(x,y-60,z,11,150*k,{n:18,gold:1});G.set('metal',{tint:GOLD,scale:.03});G.ringBox(x,y+26*k,z-6,58*k,5,6,{seg:90,bev:.6});G.ringBox(x,y+26*k,z-6,70*k,1.2,2,{seg:90,bev:.2});G.ringBox(x,y+26*k,z-6,50*k,1.4,2,{seg:90,bev:.2})}
  else for(let i=0;i<26;i++){const a=(i/25-.5)*4.6,d=52+R()*36,x=sin(a)*d,z=132+cos(a)*d;if(z<70&&abs(x)<24)continue;isleFar(x,18+R()*8,z,8+R()*5);tower(x,18+R()*6,z,2.4+R()*2,26+R()*34,{gold:R()<.4,n:8})}
  const M=new THREE.Mesh(G.build(),mats().world);M.frustumCulled=false;M.castShadow=false;M.receiveShadow=false;this.g.add(M)
  this.farWin=win
 }
 grassAll(){
  const L=this.L,k=this.Q.grass,A=[],B=[],R=this.R,vis=[];const lots=[];const add=(x,y,z,h,w=.05)=>{A.push(x,y,z,R()*TAU);B.push(h*(.7+.6*R()),.15+R()*.55,w*(.7+.6*R()),R())},flush=q=>{if(A.length)lots.push([A.splice(0),B.splice(0),q])}
  const block=(x,z)=>{for(const [n,a,b,o] of L.props)if((n==='rocks'||n==='tree'||n==='arch'||n==='bench')&&hypot(a-x,b-z)<(n==='tree'?.8:n==='arch'?0:1.3))return true;for(const p of L.people)if(hypot(p.x-x,p.z-z)<.45)return true;return false}
  for(const q of L.plats)if(q.t==='isle'){
   if(q.look==='grass'){const n=q.r*q.r*96*k|0;for(let i=0;i<n;i++){const t=R()*TAU,r=q.r*sqrt(R())*1.0,x=q.x+sin(t)*r,z=q.z+cos(t)*r;const pa=fbm(x*.09+5,1,z*.09);if(pa<.34&&R()<.6||block(x,z))continue;add(x,heightOn(q,x,z)-.03,z,.26+.52*pa+(r>q.r*.85?.12:0),.042)}
    const m=q.r*2.1|0;for(let i=0;i<m;i++){const t=R()*TAU,r=q.r*sqrt(R())*.95,x=q.x+sin(t)*r,z=q.z+cos(t)*r;if(block(x,z)||abs(x-q.x)<1.6&&R()<.7)continue;const f=['periwinkle_plant','flower_gazania','flower_gazania','fern_02'][floor(R()*4)];this.pl.put(f,x,heightOn(q,x,z)-.03,z,{ry:R()*TAU,s:f==='fern_02'?1.1+R():1.5+R(),sub:floor(R()*8)})}}
   else if(L.key!=='foundry'&&L.key!=='crown'&&L.key!=='archive'){const len=q.r?TAU*q.r:2*(q.w+q.l),n=len*5*k|0;for(let i=0;i<n;i++){let x,z;if(q.r){const t=R()*TAU,r=q.r-.35-R()**2*1.2;x=q.x+sin(t)*r;z=q.z+cos(t)*r}else{const s=R()<.5?-1:1;if(R()<q.w/(q.w+q.l)){x=q.x+(R()-.5)*q.w;z=q.z+s*(q.l/2-.35-R()**2)}else{x=q.x+s*(q.w/2-.35-R()**2);z=q.z+(R()-.5)*q.l}}if(vn(x*.7,2,z*.7)<.52||this.open(x,z))continue;add(x,q.y-.02,z,.24+.2*R(),.035)}
    for(let i=0;i<len*.10;i++){const t=R()*TAU;if(!q.r)break;const r=q.r-.8-R()*.5,x=q.x+sin(t)*r,z=q.z+cos(t)*r;if(this.open(x,z)||vn(x*.7,2,z*.7)<.5)continue;this.pl.put(R()<.5?'fern_02':'periwinkle_plant',x,q.y,z,{s:1.2+R()*.6,ry:R()*6,sub:floor(R()*6)})}}
   flush(q)
  }
  this.grassM=[];for(const [A,B,q] of lots){
  const g=new THREE.InstancedBufferGeometry(),P=[],NN=[],I=[];const S=3,BL=[[0,0,0,1],[.11,.05,1.3,.82],[-.07,.12,2.7,.9],[-.10,-.09,4.1,.74],[.06,-.13,5.2,.86]];for(const [bx,bz,ba,bh] of BL){const b0=P.length/3;for(let i=0;i<S;i++){const t=i/S,w=(1-t*.66);P.push(-w*.5,t*bh,t,w*.5,t*bh,t);NN.push(bx,ba,bz,bx,ba,bz)}P.push(0,bh,1);NN.push(bx,ba,bz);for(let i=0;i<S-1;i++){const a=b0+i*2;I.push(a,a+1,a+3,a,a+3,a+2)}I.push(b0+S*2-2,b0+S*2-1,b0+S*2)}
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(NN,3));g.setIndex(I)
  g.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(A),4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(B),4));g.instanceCount=A.length/4
  const m=new THREE.Mesh(g,mats().grass);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(q.x,q.y,q.z),(q.r||max(q.w,q.l)*.75)+1.5);m.receiveShadow=true;m.userData.c=[q.x,q.z,q.r||max(q.w,q.l)/2];this.g.add(m);this.grassM.push(m)}
 }
 finish(){
  const m=mats(),add=(g,mat,sh=true)=>{const M=new THREE.Mesh(g,mat);M.castShadow=sh;M.receiveShadow=true;M.frustumCulled=false;this.g.add(M);return M}
  for(const k in this.B){const b=this.B[k];if(b.geo.p.length){const M=add(b.geo.build(),m.world);M.geometry.computeBoundingSphere();M.frustumCulled=true}for(const x of b.bl.build(m.block,m.blockD)){x.computeBoundingSphere();x.boundingSphere.radius+=9;x.frustumCulled=true;this.g.add(x)}}if(this.cl.p.length)add(this.cl.build(),m.cloth);this.pl.build(this.g)
  // emissive bits
  const P=[],C=[],I=[];for(const [x,y,z,r,c,w,sy] of this.glow){const b=P.length/3,n=8,k=5;for(let j=0;j<=k;j++)for(let i=0;i<n;i++){const t=i/n*TAU,u=j/k*PI;P.push(x+r*cos(t)*sin(u),y+r*sy*cos(u),z+r*sin(t)*sin(u));C.push(...c,w)}for(let j=0;j<k;j++)for(let i=0;i<n;i++){const a=b+j*n+i,d=b+j*n+(i+1)%n;I.push(a,d,d+n,a,d+n,a+n)}}
  const pane=(x,y,z,ry,w,h,f,c,arch)=>{const b=P.length/3,cs=cos(ry),s=sin(ry);const N=arch?9:1,q=[];if(arch){q.push([-w/2,0],[w/2,0],[w/2,h*.62]);for(let i=1;i<N;i++){const a=i/N*PI;q.push([cos(a)*w/2,h*.62+sin(a)**.8*h*.38])}q.push([-w/2,h*.62])}else q.push([-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]);for(const [u,v] of q){P.push(x+cs*u,y+v,z-s*u);C.push(...c,f)}for(let i=1;i<q.length-1;i++)I.push(b,b+i,b+i+1)}
  for(const [x,y,z,ry,w,h,f] of this.panes||[])pane(x,y,z,ry,w,h,f,[2.6,1.35,.5]);for(const [x,y,z,ry,w,h,o] of this.farWin||[])pane(x,y,z,ry,w,h,o?1.5:.5,[5,2.7,1.1])
  if(P.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aGlow',new THREE.Float32BufferAttribute(C,4));g.setIndex(I);m.glow.side=THREE.DoubleSide;add(g,m.glow,false)}
  if(this.glass)this.stainedMesh()
  this.g.traverse(o=>{if(o.isMesh){o.matrixAutoUpdate=!Object.values(this.movers).includes(o)?false:true;o.updateMatrix()}});for(const k in this.movers)this.movers[k].matrixAutoUpdate=true
 }
 stainedMesh(){
  const P=[],V=[],F=[],I=[];for(const [x,y,z,ry,w,h,f] of this.glass){const b=P.length/3,c=cos(ry),s=sin(ry),q=[[-1,0],[1,0],[1,.64]];for(let i=1;i<12;i++){const a=i/12*PI;q.push([cos(a),.64+sin(a)**.8*.36])}q.push([-1,.64]);for(const [u,v] of q){P.push(x+c*u*w/2,y+v*h,z-s*u*w/2);V.push(u*w/2,v*h);F.push(f)}for(let i=1;i<q.length-1;i++)I.push(b,b+i,b+i+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(V,2));g.setAttribute('f',new THREE.Float32BufferAttribute(F,1));g.setIndex(I)
  const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U},vertexShader:'attribute float f;varying float vF;varying vec2 vU;varying vec3 vP;void main(){vU=uv;vF=f;vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
   fragmentShader:COMMON+`varying float vF;varying vec2 vU;varying vec3 vP;vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
   void main(){vec2 p=vU*vec2(1.3,1.0)*1.25+floor(fract(vF)*9.)*7.;vec2 i=floor(p),f=fract(p);float a=9.,b=9.;vec2 id;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);vec2 o=h2(i+g);float d=length(g+o-f);if(d<a){b=a;a=d;id=i+g;}else if(d<b)b=d;}
   float lead=smoothstep(.03,.075,b-a);float k=h2(id).x;vec3 c=k<.3?vec3(.05,.42,.75):k<.52?vec3(.04,.55,.45):k<.7?vec3(.95,.62,.16):k<.86?vec3(.72,.10,.16):vec3(.75,.85,.9);
   vec2 q=vU-vec2(0.,7.);float r=length(q);if(r<1.65){float t=atan(q.y,q.x);c=mix(vec3(1.,.7,.2),vec3(.8,.25,.08),step(.5,fract(t*12./6.2831)))*1.3;lead*=smoothstep(.02,.06,abs(r-1.6))*smoothstep(.02,.06,abs(r-.8));if(r<.8)c=vec3(1.2,.95,.5);}
   float d=dayMask(vP);float bars=smoothstep(.02,.05,abs(vU.x))*smoothstep(.02,.05,abs(abs(vU.x)-1.35));float n=.7+.6*texture2D(uNoise,vU*.2).r;
   vec3 night=c*vec3(.35,.6,.85)*.55*n;vec3 day=c*vec3(3.4,2.7,1.9)*n;gl_FragColor=vec4(mix(night,day,d)*lead*bars+.002,1.);}`});const M=new THREE.Mesh(g,m);M.frustumCulled=false;this.g.add(M)
 }
 dispose(){this.g.traverse(o=>{if(o.isMesh&&!Object.values(this.assets.m).some(a=>a.parts.some(p=>p.g===o.geometry)))o.geometry?.dispose?.()})}
}
