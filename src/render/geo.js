// Masonry. Everything static is appended to one buffer per district with a material layer per vertex.
import * as THREE from 'three'
import {LAYER} from './materials.js'
export const hash=(x,y=0,z=0)=>{let s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)}
export function rng(seed){let s=seed>>>0||1;return ()=>((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0,((s^s>>>14)>>>0)/4294967296))}
const {sin,cos,PI,abs,min,max,hypot,sqrt,atan2,floor}=Math
const tintOf=(h,k=1)=>{const c=new THREE.Color(h);return [min(1,sqrt(c.r*.5)*k),min(1,sqrt(c.g*.5)*k),min(1,sqrt(c.b*.5)*k)]}
export class Geo{
 constructor(){this.p=[];this.n=[];this.l=[];this.c=[];this.i=[];this.m=new THREE.Matrix4();this.stack=[];this.set('stone')}
 set(layer,{scale=.33,top=-1,tint=0xffffff,ao=1}={}){this.lay=[LAYER[layer],scale,top===-1?-1:LAYER[top]];this.tint=tintOf(tint);this.ao=ao;return this}
 push(x=0,y=0,z=0,ry=0,s=1,rx=0,rz=0){this.stack.push(this.m.clone());const t=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),typeof s==='number'?new THREE.Vector3(s,s,s):new THREE.Vector3(...s));this.m.multiply(t);return this}
 pop(){this.m=this.stack.pop();return this}
 vert(x,y,z,nx,ny,nz,k=1,ao=1){
  const e=this.m.elements,l=1
  this.p.push(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14])
  let a=e[0]*nx+e[4]*ny+e[8]*nz,b=e[1]*nx+e[5]*ny+e[9]*nz,c=e[2]*nx+e[6]*ny+e[10]*nz,f=1/(hypot(a,b,c)||1)
  this.n.push(a*f,b*f,c*f);this.l.push(...this.lay);this.c.push(this.tint[0]*k,this.tint[1]*k,this.tint[2]*k,ao*this.ao)
  return this.p.length/3-1
 }
 face(a,b,c,d){this.i.push(a,b,c);if(d!==undefined)this.i.push(a,c,d)}
 /** chamfered block, centre based */
 block(x,y,z,w,h,d,{bev=.045,jit=0,ry=0,k=1,ao=[.72,1]}={}){
  bev=min(bev,w*.3,h*.3,d*.3);const X=w/2,Y=h/2,Z=d/2,s=hash(x,y,z)
  this.push(x,y,z,ry);k*=.86+.28*s
  const j=(a,b,c)=>jit?(hash(a*3.1+x,b*5.3+y,c*7.7+z)-.5)*jit:0
  const V=(sx,sy,sz,ax)=>{
   let px=sx*(ax===0?X:X-bev),py=sy*(ax===1?Y:Y-bev),pz=sz*(ax===2?Z:Z-bev)
   return this.vert(px+j(sx,sy,sz),py+j(sy,sz,sx),pz+j(sz,sx,sy),ax===0?sx:0,ax===1?sy:0,ax===2?sz:0,k,sy>0?ao[1]:ao[0])
  }
  const f={}
  for(const ax of [0,1,2])for(const s of [-1,1])f[ax+','+s]=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>ax===0?V(s,a,b,0):ax===1?V(b,s,a,1):V(a,b,s,2))
  for(const ax of [0,1,2])for(const s of [-1,1]){const q=f[ax+','+s];s>0?this.face(q[0],q[1],q[2],q[3]):this.face(q[3],q[2],q[1],q[0])}
  const at=(ax,s,a,b)=>f[ax+','+s][[[-1,-1],[1,-1],[1,1],[-1,1]].findIndex(q=>q[0]===a&&q[1]===b)]
  const quad=(a,b,c,d)=>{ // orient outwards
   const P=i=>[this.p[i*3],this.p[i*3+1],this.p[i*3+2]],p=P(a),q=P(b),r=P(c),u=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],v=[r[0]-p[0],r[1]-p[1],r[2]-p[2]]
   const nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0]
   nx*this.n[a*3]+ny*this.n[a*3+1]+nz*this.n[a*3+2]>0?this.face(a,b,c,d):d===undefined?this.face(c,b,a):this.face(d,c,b,a)
  }
  for(const sx of [-1,1])for(const sy of [-1,1])quad(at(0,sx,sy,-1),at(0,sx,sy,1),at(1,sy,1,sx),at(1,sy,-1,sx))
  for(const sx of [-1,1])for(const sz of [-1,1])quad(at(0,sx,-1,sz),at(0,sx,1,sz),at(2,sz,sx,1),at(2,sz,sx,-1))
  for(const sy of [-1,1])for(const sz of [-1,1])quad(at(1,sy,sz,-1),at(1,sy,sz,1),at(2,sz,1,sy),at(2,sz,-1,sy))
  for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1])quad(at(0,sx,sy,sz),at(1,sy,sz,sx),at(2,sz,sx,sy))
  this.pop();return this
 }
 /** lathe: profile [[r,y],...] bottom to top */
 lathe(pr,seg=20,{x=0,y=0,z=0,flute=0,k=1,from=0,to=2*PI,ao}={}){
  const base=this.p.length/3,N=pr.length
  for(let i=0;i<N;i++){
   const a=pr[max(0,i-1)],b=pr[min(N-1,i+1)];let ny=-(b[0]-a[0]),nr=b[1]-a[1],f=1/(hypot(ny,nr)||1);ny*=f;nr*=f
   for(let j=0;j<=seg;j++){
    const t=from+(to-from)*j/seg,r=pr[i][0]-(flute&&pr[i][2]?flute*(.5+.5*cos(j*PI)):0),e=ao?ao(i/(N-1)):1
    this.vert(x+r*sin(t),y+pr[i][1],z+r*cos(t),nr*sin(t),ny,nr*cos(t),k,e*(flute&&pr[i][2]&&j%2===0?.62:1))
   }
  }
  for(let i=0;i<N-1;i++)for(let j=0;j<seg;j++){const a=base+i*(seg+1)+j,b=a+1,c=b+seg+1,d=a+seg+1;this.face(a,b,c,d)}
  return this
 }
 tube(pts,r,seg=8,{k=1,close=false,steps=0}={}){
  const cur=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),close),n=steps||max(2,pts.length*5),fr=cur.computeFrenetFrames(n,close),base=this.p.length/3
  for(let i=0;i<=n;i++){const c=cur.getPoint(i/n),R=typeof r==='function'?r(i/n):r
   for(let j=0;j<=seg;j++){const t=j/seg*2*PI,a=fr.normals[i],b=fr.binormals[i],nx=a.x*cos(t)+b.x*sin(t),ny=a.y*cos(t)+b.y*sin(t),nz=a.z*cos(t)+b.z*sin(t);this.vert(c.x+nx*R,c.y+ny*R,c.z+nz*R,nx,ny,nz,k)}}
  for(let i=0;i<n;i++)for(let j=0;j<seg;j++){const a=base+i*(seg+1)+j;this.face(a,a+1,a+seg+2,a+seg+1)}
  return this
 }
 /** ring section swept round an axis (z), rectangular profile */
 ringBox(x,y,z,r,w,d,{seg=48,from=0,to=2*PI,bev=.03,k=1}={}){
  const pr=[[r-w/2,-d/2+bev],[r-w/2,d/2-bev],[r-w/2+bev,d/2],[r+w/2-bev,d/2],[r+w/2,d/2-bev],[r+w/2,-d/2+bev],[r+w/2-bev,-d/2],[r-w/2+bev,-d/2]]
  for(let q=0;q<8;q++){
   const A=pr[q],B=pr[(q+1)%8];let nr=B[1]-A[1],nz=-(B[0]-A[0]);const f=1/hypot(nr,nz);nr*=-f;nz*=-f;const base=this.p.length/3
   for(let i=0;i<=seg;i++){const t=from+(to-from)*i/seg,c=cos(t),s=sin(t);for(const Q of [A,B])this.vert(x+Q[0]*c,y+Q[0]*s,z+Q[1],nr*c,nr*s,nz,k)}
   for(let i=0;i<seg;i++){const a=base+i*2;this.face(a,a+1,a+3,a+2)}
  }
  if(to-from<2*PI-.01)for(const t of [from,to]){const c=cos(t),s=sin(t),g=t===from?1:-1,b=pr.map(Q=>this.vert(x+Q[0]*c,y+Q[0]*s,z+Q[1],s*g,-c*g,0,k));for(let i=1;i<7;i++)t===from?this.face(b[0],b[i+1],b[i]):this.face(b[0],b[i],b[i+1])}
  return this
 }
 build(){
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(this.p),3))
  g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(this.n.map(v=>v*127)),3,true))
  g.setAttribute('aLay',new THREE.BufferAttribute(new Float32Array(this.l),3))
  g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(this.c.map(v=>min(255,max(0,v*255)))),4,true))
  g.setIndex(this.p.length/3>65535?new THREE.BufferAttribute(new Uint32Array(this.i),1):new THREE.BufferAttribute(new Uint16Array(this.i),1))
  return g
 }
}
/** Instanced masonry that falls apart at night */
export class Blocks{
 constructor(){this.box=[];this.drum=[];this.seed=1;this.m=new THREE.Matrix4();this.stack=[]}
 push(x=0,y=0,z=0,ry=0,s=1,rx=0,rz=0){this.stack.push(this.m.clone());this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(s,s,s)));return this}
 pop(){this.m=this.stack.pop();return this}
 add(kind,x,y,z,w,h,d,{ry=0,rx=0,rz=0,layer='stone',scale=.4,top=-1,tint=0xffffff,ruin=null,spread=1,k=1}={}){
  const s=++this.seed,q=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(w,h,d))
  const M=this.m.clone().multiply(q),r=(i)=>hash(s*1.37,i*9.1,i)-.5
  const off=ruin||[r(1)*5.5*spread,(r(2)*4.2-1.1)*spread,r(3)*5.5*spread],t=tintOf(tint,k*(.88+.26*hash(s,3)))
  this[kind].push({M,off:[...off,(r(4)*4.4)||.6],lay:[LAYER[layer],scale,top===-1?-1:LAYER[top],hash(s,8)*7],tint:t});return this
 }
 build(mat,depth){
  const out=[]
  for(const kind of ['box','drum']){
   const a=this[kind];if(!a.length)continue
   const g0=new Geo();if(kind==='box')g0.block(0,0,0,1,1,1,{bev:.055,jit:.035});else g0.lathe([[0,-.5],[.46,-.5],[.5,-.46],[.5,.46],[.46,.5],[0,.5]],20)
   const g=g0.build();g.deleteAttribute('aLay')
   const m=new THREE.InstancedMesh(g,mat,a.length),R=new Float32Array(a.length*4),L=new Float32Array(a.length*4),T=new Float32Array(a.length*3)
   a.forEach((b,i)=>{m.setMatrixAt(i,b.M);R.set(b.off,i*4);L.set(b.lay,i*4);T.set(b.tint,i*3)})
   g.setAttribute('iRuin',new THREE.InstancedBufferAttribute(R,4));g.setAttribute('iLay',new THREE.InstancedBufferAttribute(L,4));g.setAttribute('iTint',new THREE.InstancedBufferAttribute(T,3))
   m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.customDepthMaterial=depth;out.push(m)
  }
  return out
 }
}
