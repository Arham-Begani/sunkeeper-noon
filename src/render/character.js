import * as THREE from 'three'
import {U,patch} from './materials.js'
import {Gait,ANKLE} from './gait.js'
import {Face,faceU,FACE,JAW} from './face.js'
const {sin,cos,PI,abs,min,max,hypot,exp,atan2,sqrt}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t
let DATA=null;const CV=new THREE.Vector3(),CQ=new THREE.Quaternion(),CE=new THREE.Euler(),SKIN={},IRIS={any:[.13,.045,.012],tavi:[.20,.075,.018],woman:[.10,.12,.05],elder:[.09,.13,.17],orin:[.11,.06,.03],ama:[.07,.035,.015],toll:[.16,.19,.22]},HAIR={elder:[.55,.50,.42],ama:[.60,.57,.50],toll:[.42,.40,.38],orin:[.10,.085,.075],woman:[.06,.025,.010]}
/** the cast were modelled with one bone from knee to sole: split an ankle out of it so a boot can lie flat on a step */
function ankles(kind,e,h,b){
 if(SKIN[kind])return SKIN[kind];const n=e.n,pos=new Float32Array(b,e.pos,n*3),si=new Uint8Array(b,e.si,n*4).slice(),sw=new Uint8Array(b,e.sw,n*4).slice(),A=[h.bones.indexOf('footL'),h.bones.indexOf('footR')],N=h.bones.length
 for(let i=0;i<n;i++){const y=pos[i*3+1];if(y>ANKLE+.055)continue;const t=clamp((ANKLE+.055-y)/.075);for(let k=0;k<4;k++){const j=A.indexOf(si[i*4+k]);if(j<0||!sw[i*4+k]||si[i*4+k]>=N)continue;const w=sw[i*4+k],m=Math.round(w*t);if(m>=w){si[i*4+k]=N+j;continue}if(!m)continue;let f=-1;for(let q=0;q<4;q++)if(!sw[i*4+q])f=q;if(f<0){if(t>.5)si[i*4+k]=N+j}else{si[i*4+f]=N+j;sw[i*4+f]=m;sw[i*4+k]=w-m}break}}
 return SKIN[kind]={si,sw}}
export async function loadPeople(url){const h=JSON.parse(await (await url('people.json')).text()),b=await (await url('people.bin')).arrayBuffer();DATA={h,b}}
function bodyMat(){
 const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8});m.userData.uWake={value:0};Object.assign(m.userData,faceU());m.userData.uStone={value:1};m.userData.uGhost={value:0}
 return patch(m,{uniforms:{uWake:1,uEye:1,uBrow:1,uMouth:1,uTear:1,uIris:1,uHair:1,uFreck:1,uStone:1,uGhost:1},keep:1,
  vert:'attribute vec4 ext;attribute vec2 fuv;varying vec3 vRest;varying float vMat;varying vec2 vFu;uniform vec4 uMouth;',begin:'vRest=position;vMat=ext.x*255.;vFu=fuv;'+JAW,
  frag:'precision highp sampler2DArray;uniform sampler2DArray uTexN;uniform float uWake,uStone,uGhost;varying vec3 vRest;varying float vMat;varying vec2 vFu;float life;'+FACE,
  color:/* glsl */`{
   float id=floor(vMat+.5);life=mix(1.,max(vDay,uWake),uStone);float ao=vColor.a;
   vec3 c=vColor.rgb;c=c*c;diffuseColor.rgb=c;
   vec3 n=normalize(vWN);bool cl=id>.5&&id<3.5;
   if(id<.5){ // skin
     roughnessFactor=.50;if(vFu.x>=0.){float wet=0.;drawFace(vFu,diffuseColor.rgb,roughnessFactor,wet);}
     vec3 vd=normalize(cameraPosition-vW);totalEmissiveRadiance+=c*vec3(1.2,.35,.18)*pow(1.-max(0.,dot(vd,n)),2.5)*.10*life;
   }else if(cl){vec3 q=vRest*(id>2.5?5.:7.5);vec3 t=abs(n);vec3 w=t.x>t.z?texture(uTexN,vec3(q.zy,14.)).xyz:texture(uTexN,vec3(q.xy,14.)).xyz;w.xy=w.xy*2.-1.;
     normal=normalize(normal+(viewMatrix*vec4(t.x>t.z?vec3(0.,w.y,w.x):vec3(w.x,w.y,0.),0.)).xyz*(id>2.5?.35:.75));roughnessFactor=id>2.5?.55:.92;
     vec3 vd=normalize(cameraPosition-vW);diffuseColor.rgb*=1.+.55*pow(1.-max(0.,dot(vd,n)),3.);
   }else if(id>4.5){metalnessFactor=.95;roughnessFactor=.32;}
   else{roughnessFactor=.62;float st=texture2D(uNoise,vec2(atan(vRest.x,vRest.z)*2.2,vRest.y*.35)).b;diffuseColor.rgb*=.6+.8*st;}
   diffuseColor.rgb*=mix(.55,1.,ao);
   // stilled: the colour has gone out of them, and there is frost on their shoulders
   vec3 g=vec3(dot(diffuseColor.rgb,vec3(.35,.5,.15)));vec3 st=mix(g,diffuseColor.rgb,.22)*vec3(.62,.74,.92)+.02;float nz=texture2D(uNoise,vRest.xy*1.3+vRest.z).r;
   st=mix(st,vec3(.66,.76,.90),smoothstep(.35,.8,n.y*.8+nz*.5-.12)*.75);diffuseColor.rgb=mix(st,diffuseColor.rgb,life);roughnessFactor=mix(.6,roughnessFactor,life);
   float edge=life*(1.-life)*4.;totalEmissiveRadiance+=vec3(3.,1.5,.4)*edge*.4;
   if(uGhost>.5){ // someone the light remembers: they gather out of sparks, and keep a gold edge
     float k=(uGhost-1.)*1.35-.18,q=texture2D(uNoise,vRest.xy*2.1+vRest.z*1.7).r;if(q>k)discard;totalEmissiveRadiance+=vec3(5.,2.4,.6)*smoothstep(.12,0.,k-q);
     totalEmissiveRadiance+=vec3(1.7,.82,.24)*pow(1.-max(0.,dot(normalize(cameraPosition-vW),n)),2.4);diffuseColor.rgb*=vec3(1.12,1.02,.90);}}`,
  ao:'{float aoS=.35+.65*vColor.a;iblIrradiance*=aoS;radiance*=aoS;}'})
}
export class Person{
 constructor(kind,{scale=1,spirit=null,tint=null}={}){
  const {h,b}=DATA,e=h.people[kind];this.kind=kind;const g=new THREE.BufferGeometry(),n=e.n
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(b,e.pos,n*3),3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b,e.nor,n*4),4,true))
  g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(b,e.col,n*4),4,true));g.setAttribute('ext',new THREE.BufferAttribute(new Uint8Array(b,e.ext,n*4),4,true));g.setAttribute('fuv',new THREE.BufferAttribute(new Float32Array(b,e.uv,n*2),2))
  const K=ankles(kind,e,h,b);g.setAttribute('skinIndex',new THREE.BufferAttribute(K.si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(K.sw,4,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(b,e.idx,e.i),1))
  if(tint){const c=new Uint8Array(b,e.col,n*4).slice(),x=new Uint8Array(b,e.ext,n*4);for(let i=0;i<n;i++){const t=tint[x[i*4]];if(t)for(let k=0;k<3;k++)c[i*4+k]=min(255,c[i*4+k]*t[k])}g.setAttribute('color',new THREE.BufferAttribute(c,4,true))}
  this.B={};const list=[],bones=[...h.bones,'ankL','ankR'];bones.forEach((k,i)=>{const o=new THREE.Bone();o.name=k;this.B[k]=o;list.push(o)})
  const J=Object.fromEntries(h.bones.map((k,i)=>[k,h.joints[i]])),par={ankL:'footL',ankR:'footR',chest:'hips',head:'chest',armL:'chest',armR:'chest',handL:'armL',handR:'armR',legL:'hips',legR:'hips',footL:'legL',footR:'legR'};for(const k of 'LR')J['ank'+k]=[J['foot'+k][0],ANKLE,.004];this.J=J
  for(const k of bones){const p=par[k],a=J[k],q=p?J[p]:[0,0,0];this.B[k].position.set(a[0]-q[0],a[1]-q[1],a[2]-q[2]);if(p)this.B[p].add(this.B[k])}
  this.mat=spirit||bodyMat();this.mesh=new THREE.SkinnedMesh(g,this.mat);this.root=new THREE.Group();this.mesh.add(this.B.hips);this.root.add(this.mesh);this.mesh.updateMatrixWorld(true);this.mesh.bind(new THREE.Skeleton(list));this.mesh.castShadow=!spirit;this.mesh.receiveShadow=!spirit;this.mesh.frustumCulled=false
  this.root.scale.setScalar(scale);this.hipY=J.hips[1];this.t=Math.random()*9;this.u=this.mat.userData;this.pose={};this.hipFK=0;this.f=new Face(this);const hr=HAIR[kind];if(hr)this.u.uHair.value.setRGB(...hr);this.u.uFreck.value=kind==='tavi'||kind==='iri'?1:0;this.face=0
 }
 set wake(v){this.u.uWake.value=v}get wake(){return this.u.uWake.value}
 set face(v){this.f.mood(v===1?'asleep':'calm');if(v===1){this.f.m=this.f.to.slice();this.f.step(0)}this.u.uIris.value.setRGB(...(v===2?[.62,.27,.035]:IRIS[this.kind]||IRIS.any))}
 /** lines, brows and eyes: see MOODS in face.js */
 mood(n){this.f.mood(n)}
 say(o,w){this.f.open=o;this.f.wide=w}
 lookAt(v,k=1){this.f.at=v;this.f.amt=k}
 get walker(){return this._g||=new Gait(this)}
 rot(k,x=0,y=0,z=0,r=1){const q=this.pose[k]||(this.pose[k]=[0,0,0]);q[0]+=(x-q[0])*r;q[1]+=(y-q[1])*r;q[2]+=(z-q[2])*r;this.B[k].rotation.set(q[0],q[1],q[2],'YXZ')}
 /** Poses from motion: s = speed 0..1, air, etc. */
 move(dt,{s=0,gait=0,air=0,vy=0,glide=0,ride=0,dash=0,hold=1,open=0,look=0,lookUp=0,carry=0,sit=0,slope=0,kneel=0,reach=0,bow=0,hug=0}={}){
  this.t+=dt;const r=1-exp(-dt*14),t=this.t,ph=gait*2.15,a=s*(1-air),br=sin(t*1.7)*.02
  let hip=[0,0,0],y=this.hipY-abs(sin(ph))*-.045*a-.03*a
  const L=[-sin(ph)*.78*a,0,.02],R=[sin(ph)*.78*a,0,-.02],kl=max(0,cos(ph+.5))*1.15*a+.12*a,kr=max(0,-cos(ph+.5))*1.15*a+.12*a
  if(air&&!glide&&!ride){L[0]=-.55;R[0]=.25;L[3]=.95;R[3]=.55}
  let fl=L[3]??kl,fr=R[3]??kr
  if(glide||ride){const w=sin(t*2.2)*.09;L[0]=.42+w+(ride?.15:0);R[0]=.30-w+(ride?.25:0);fl=.42;fr=.6}
  if(dash){L[0]=-.9;R[0]=.7;fl=.5;fr=.5}
  if(sit){L[0]=R[0]=-1.45;fl=fr=1.4;y-=.36}
  this.rot('legL',...L.slice(0,3),r);this.rot('legR',...R.slice(0,3),r);this.rot('footL',fl,0,0,r);this.rot('footR',fr,0,0,r)
  const lean=.20*a+(dash?.55:0)+(glide?.42:0)+(ride?.3:0)+(carry?.28:0)+(air?0:slope*.34)+kneel*.30+bow
  this.rot('hips',lean*.45,sin(ph)*.13*a,0,r);this.rot('chest',lean*.6+br,-sin(ph)*.22*a,0,r);this.rot('head',-lean*.7+lookUp-br,look,0,r*.6)
  if(glide||ride&&!hold){this.rot('armL',-2.75,0,.12,r);this.rot('handL',-.35,0,0,r);this.rot('armR',-2.75,0,-.12,r);this.rot('handR',-.35,0,0,r)}
  else if(ride){this.rot('armR',-2.7,0,-.1,r);this.rot('handR',-.2,0,0,r);this.rot('armL',.4,0,.25,r);this.rot('handL',-.4,0,0,r)}
  else if(carry){this.rot('armL',.55,0,-.35,r);this.rot('handL',.9,0,-.5,r);this.rot('armR',.55,0,.35,r);this.rot('handR',.9,0,.5,r)}
  else if(hug){this.rot('armL',-1.30*hug,-.10*hug,-.40+.42*hug,r);this.rot('handL',.05*hug,-1.25*hug,.35*hug,r);this.rot('armR',-1.05*hug,.10*hug,.40-.42*hug,r);this.rot('handR',.05*hug,1.25*hug,-.35*hug,r)}
  else{const talk=(1-a)*this.f.nod
   this.rot('armL',sin(ph)*.72*a+.05+(air?-.5:0)-reach*1.0-talk*(.42+.22*sin(t*1.9)),reach*.25,-.40+(air?.55:0)+br+reach*.2,r);this.rot('handL',-.30-.55*a-talk*(.75+.3*sin(t*2.6))+reach*.2,0,talk*.35,r)
   if(reach)this.rot('armR',-1.0*reach,-.2*reach,.12,r),this.rot('handR',-.15,0,.1,r);else if(hold)this.rot('armR',-.62-.16*sin(ph)*a-open*.62,.0,.32,r),this.rot('handR',-.95-open*.05,0,.1,r);else this.rot('armR',-sin(ph)*.72*a+.05,0,.40-br,r),this.rot('handR',-.3-.55*a,0,0,r)
  }
  this.hipFK+=(y-this.hipY-this.hipFK)*r;this.B.hips.position.y=this.hipY+this.hipFK;this.f.step(dt)
 }
 /** a small child on someone's back: her body follows their chest, a little late, the way a sleepy child does */
 cling(dt,on){
  const B=on.B.chest,o=this.root,k=1-exp(-dt*13),far=!this.cl;this.cl=true;B.updateWorldMatrix(true,false);CV.set(.105,-.535,-.215).applyMatrix4(B.matrixWorld);B.getWorldQuaternion(CQ);CE.setFromQuaternion(CQ,'YXZ');const q=o.position;if(far)q.copy(CV);q.x+=(CV.x-q.x)*.8;q.z+=(CV.z-q.z)*.8;q.y+=(CV.y-q.y)*.5;this.lag=(this.lag??CE.z)+(CE.z-(this.lag??CE.z))*k;o.rotation.set(CE.x*.8+.10,CE.y,this.lag*.8,'YXZ');this.t+=dt
  this.rot('legL',-1.05,0,.40);this.rot('legR',-1.05,0,-.40);this.rot('footL',.95);this.rot('footR',.95);this.B.ankL.rotation.x=this.B.ankR.rotation.x=.35;this.rot('armL',-.98,0,-.30);this.rot('armR',-.98,0,.44);this.rot('handL',-.30,0,-1.0);this.rot('handR',-.30,0,1.0);this.rot('head',-.12+.05*sin(this.t*.7),this.turn??.80+.10*sin(this.t*.4),-.10,1-exp(-dt*4));this.f.step(dt)}
 /** Townsfolk: a held moment, or an idle */
 stand(dt,style=0,live=0,look=0){
  this.t+=dt*live;if(this.f.open>.02)this.tk=1.6;else this.tk=max(0,(this.tk||0)-dt);const t=this.t,r=1-exp(-dt*(live?6:60)),b=sin(t*1.5)*.02,talk=this.tk>0&&live>.5?this.f.nod:0;if(this.tk>0&&live>.5&&(style%6===4||style%6===5))style=3
  const P=[[-.5,-.9,-.35,-.8],[.05,-.3,-1.35,-.7],[-.95,-1.1,-.95,-1.1],[.1,-.4,.1,-.4],[-2.3,-.4,.05,-.3],[-.35,-1.6,-.35,-1.6]][style%6]
  const g=live*(.12*sin(t*2.1)+.08*sin(t*3.3))-talk*(.35+.25*sin(t*2.7));this.rot('armL',P[0]+g,0,style===5?-.75:-.36,r);this.rot('handL',P[1]+g*.7,0,style===5?-.6:0,r);this.rot('armR',P[2]-g*.6,0,style===5?.75:.36,r);this.rot('handR',P[3],0,style===5?.6:0,r)
  this.rot('chest',.03+b,.05*sin(t*.7),0,r);this.rot('head',.05+.03*sin(t*1.1),look,.05*sin(t*.9),r);this.rot('legL',-.06,0,.03,r);this.rot('legR',.05,0,-.03,r);if(live)this.f.step(dt)
 }
 world(k,x=0,y=0,z=0){const v=new THREE.Vector3(x,y,z);this.B[k].updateWorldMatrix(true,false);return v.applyMatrix4(this.B[k].matrixWorld)}
}
function capeTex(){
 const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.fillStyle='#d9c9a8';g.fillRect(0,0,1024,1024)
 for(let i=0;i<14000;i++){g.fillStyle=`rgba(${Math.random()<.5?'90,60,30':'255,248,230'},${Math.random()*.05})`;const v=Math.random()<.5;g.fillRect(Math.random()*1024,Math.random()*1024,v?2:14+Math.random()*30,v?14+Math.random()*30:2)}
 g.strokeStyle='#b07a2c';g.lineWidth=16;g.strokeRect(26,-40,972,1034);g.lineWidth=5;g.strokeRect(54,-40,916,1006)
 for(let i=0;i<24;i++){g.fillStyle='#b07a2c';const x=80+i*37.6;g.beginPath();g.moveTo(x,930);g.lineTo(x+12,945);g.lineTo(x,960);g.lineTo(x-12,945);g.fill()}
 // a sun, drawn the way a seven-year-old draws one
 g.save();g.translate(512,520);g.strokeStyle='#a9691f';g.lineCap='round';g.lineWidth=19;g.beginPath();for(let i=0;i<=40;i++){const a=i/40*6.55,r=112+7*sin(a*3+1)+3*cos(a*5);g.lineTo(cos(a)*r,sin(a)*r)}g.stroke()
 for(let i=0;i<11;i++){const a=i/11*6.283+.1*sin(i*5),r=158+8*sin(i*3),l=66+20*sin(i*7+1);g.beginPath();g.moveTo(cos(a)*r,sin(a)*r);g.quadraticCurveTo(cos(a+.03)*(r+l*.5),sin(a+.03)*(r+l*.5),cos(a+.05*sin(i*3))*(r+l),sin(a+.05*sin(i*3))*(r+l));g.stroke()}g.restore()
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t
}
export function sunMark(g,x,y,s,col='#3a2412'){g.save();g.translate(x,y);g.scale(s,s);g.strokeStyle=col;g.lineCap='round';g.lineWidth=.15;g.beginPath();for(let i=0;i<=40;i++){const a=i/40*6.55,r=1+.06*sin(a*3+1)+.03*cos(a*5);g.lineTo(cos(a)*r,sin(a)*r)}g.stroke();for(let i=0;i<11;i++){const a=i/11*6.283+.1*sin(i*5),r=1.41,l=.6+.18*sin(i*7+1);g.beginPath();g.moveTo(cos(a)*r,sin(a)*r);g.lineTo(cos(a+.05*sin(i*3))*(r+l),sin(a+.05*sin(i*3))*(r+l));g.stroke()}g.restore()}
/** Verlet cloth hung from the shoulders */
class Cloth{
 constructor(nx,ny,rest,mat){
  this.nx=nx;this.ny=ny;this.rest=rest;this.p=new Float32Array(nx*ny*3);this.o=new Float32Array(nx*ny*3);const g=new THREE.BufferGeometry(),uv=[],I=[]
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)uv.push(i/(nx-1),1-j/(ny-1));for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i;I.push(a,a+1,a+nx,a+1,a+nx+1,a+nx)}
  g.setAttribute('position',new THREE.BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(nx*ny*3),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(I);this.mesh=new THREE.Mesh(g,mat);this.mesh.frustumCulled=false;this.mesh.castShadow=this.mesh.receiveShadow=true;this.ready=false;this.acc=0
 }
 step(dt,anchor,ctx){
  const {nx,ny,p,o,rest}=this;const pins=[];for(let i=0;i<nx;i++)pins.push(anchor(i/(nx-1)))
  const far=this.ready&&hypot(p[0]-pins[0].x,p[1]-pins[0].y,p[2]-pins[0].z)>2.5
  if(!this.ready||far){for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=(j*nx+i)*3,q=pins[i];p[k]=o[k]=q.x-ctx.f.x*j*.03;p[k+1]=o[k+1]=q.y-j*rest[1];p[k+2]=o[k+2]=q.z-ctx.f.z*j*.03}this.ready=true}
  this.acc=min(this.acc+dt,.05);const h=1/90
  while(this.acc>=h){this.acc-=h
   for(let j=1;j<ny;j++)for(let i=0;i<nx;i++){const k=(j*nx+i)*3,w=ctx.wind(p[k],p[k+1],p[k+2],i,j);for(let a=0;a<3;a++){const v=(p[k+a]-o[k+a])*.972;o[k+a]=p[k+a];p[k+a]+=v+w[a]*h*h}}
   for(let i=0;i<nx;i++){const k=i*3,q=pins[i];p[k]=q.x;p[k+1]=q.y;p[k+2]=q.z}
   for(let it=0;it<5;it++){
    const con=(a,b,L)=>{const A=a*3,B=b*3,x=p[B]-p[A],y=p[B+1]-p[A+1],z=p[B+2]-p[A+2],d=sqrt(x*x+y*y+z*z)||1e-5,m=(d-L)/d*.5,wa=a<nx?0:b<nx?2:1,wb=b<nx?0:a<nx?2:1;p[A]+=x*m*wa;p[A+1]+=y*m*wa;p[A+2]+=z*m*wa;p[B]-=x*m*wb;p[B+1]-=y*m*wb;p[B+2]-=z*m*wb}
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*nx+i,w=rest[0]*(1+j/(ny-1)*rest[2]);if(i<nx-1&&j)con(a,a+1,w);if(j<ny-1)con(a,a+nx,rest[1]);if(j<ny-2&&it%2)con(a,a+2*nx,rest[1]*2)}
    ctx.hit?.(p,nx,ny)
   }
  }
  const g=this.mesh.geometry;g.attributes.position.needsUpdate=true;g.computeVertexNormals()
 }
}
export class Hero extends Person{
 constructor(scene){
  super('tavi',{scale:1.06});this.u.uStone.value=0
  const m=new THREE.MeshStandardMaterial({map:capeTex(),side:THREE.DoubleSide,roughness:.86});patch(m,{trans:.7,keep:1,color:'if(!gl_FrontFacing){diffuseColor.rgb=vec3(.012,.115,.13)*(.7+.6*texture2D(uNoise,vMapUv*6.).r);}'})
  this.cape=new Cloth(11,13,[.056,.060,.95],m)
  const s=new THREE.MeshStandardMaterial({color:0x14707a,side:THREE.DoubleSide,roughness:.9});patch(s,{trans:.9,keep:1,color:'diffuseColor.rgb*=.75+.5*texture2D(uNoise,vW.xz*2.).r;if(vUv2.y<.10)diffuseColor.rgb=vec3(.55,.32,.08);',vert:'varying vec2 vUv2;',begin:'vUv2=uv;',frag:'varying vec2 vUv2;'})
  this.scarf=new Cloth(3,15,[.062,.082,.2],s);scene.add(this.root,this.cape.mesh,this.scarf.mesh);this.vis=true
  this.late=1;this.v=new THREE.Vector3();this.prev=new THREE.Vector3()
 }
 show(v){this.root.visible=v;this.cape.mesh.visible=this.scarf.mesh.visible=v&&!this.bare}
 drape(dt,vel,gust=1,face=0){
  this.root.updateMatrixWorld(true);const s=this.root.scale.x,f=new THREE.Vector3(sin(face),0,cos(face)),time=U.uTime.value
  const wind=(k)=>(x,y,z,i,j)=>{const n=sin(time*2.3+x*1.9+j*.5)+.6*sin(time*4.1+z*2.7+i*.9);return [-vel.x*2.3*k+gust*(1.1+n*.9)*k*.8,-8.6-vel.y*1.0*k+n*.9,-vel.z*2.3*k+gust*(.5+n*.7)*k*.8]}
  const c=[this.world('hips',0,.12,0),this.world('hips',0,-.12,0),this.world('legL',0,-.28,0),this.world('legR',0,-.28,0),this.world('chest',0,.08,0),this.world('footL',0,-.2,0),this.world('footR',0,-.2,0)],R=[.185,.20,.135,.135,.175,.1,.1].map(r=>r*s),gy=this.root.position.y+.03
  const hit=(p,nx,ny)=>{for(let i=nx*2;i<nx*ny;i++){const k=i*3;for(let a=0;a<c.length;a++){const x=p[k]-c[a].x,y=p[k+1]-c[a].y,z=p[k+2]-c[a].z,d=x*x+y*y+z*z;if(d<R[a]*R[a]){const q=R[a]/sqrt(d||1e-6);p[k]=c[a].x+x*q;p[k+1]=c[a].y+y*q;p[k+2]=c[a].z+z*q}}if(this.ground&&p[k+1]<gy)p[k+1]=gy}}
  this.cape.step(dt,u=>{const a=(u-.5)*2;return this.world('chest',a*.215,.098-.035*a*a,-.118-.075*(1-a*a)+.09*abs(a)**3)},{f,wind:wind(1),hit})
  this.scarf.step(dt,u=>this.world('chest',.055+u*.075,.20,-.135),{f,wind:(w=>(x,y,z,i,j)=>{const a=w(x,y,z,i,j);a[1]+=4.2;a[0]+=2.6*cos(time*1.7+j*.4);return a})(wind(1.7)),hit:null})
 }
}
export function spiritMat(){ // Iri, before she is only a girl again
 const F=faceU();return Object.assign(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...U,...F,uA:{value:1},tDepth:{value:null},uRes:{value:new THREE.Vector2()}},
  vertexShader:`#include <common>
  #include <skinning_pars_vertex>
  attribute vec2 fuv;attribute vec4 ext;uniform vec4 uMouth;varying vec2 vF;uniform float uTime;varying vec3 vN;varying vec3 vP;varying vec3 vR;void main(){vR=position;vF=fuv;
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  ${JAW}
  #include <skinning_vertex>
  vec4 w=modelMatrix*vec4(transformed,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*objectNormal);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`${FACE}varying vec2 vF;uniform float uTime,uA;uniform sampler2D uNoise,tDepth;uniform vec2 uRes;varying vec3 vN;varying vec3 vP;varying vec3 vR;void main(){if(texture2D(tDepth,gl_FragCoord.xy/uRes).r<gl_FragCoord.z-.0004)discard;vec3 v=normalize(cameraPosition-vP);float f=1.-abs(dot(v,normalize(vN)));float n=texture2D(uNoise,vR.xy*.9+vec2(0.,-uTime*.09)).r;float s=smoothstep(.45,.75,texture2D(uNoise,vR.xy*4.+vec2(uTime*.05,-uTime*.22)).g);float d=smoothstep(1.02-uA*1.25,1.2-uA*1.05,n+.1);vec3 c=mix(vec3(1.,.55,.18),vec3(1.,.88,.62),f);float ink=0.;if(vF.x>=0.){vec3 q=vec3(.62);float r0=0.,w0=0.;drawFace(vF,q,r0,w0);ink=clamp(1.-dot(q,vec3(.333))/.62,0.,1.);c=mix(c,vec3(1.,.72,.30)*1.6,w0*(1.-ink)*.6);}gl_FragColor=vec4(c*(pow(f,1.5)*2.4+.42+s*.9*f)*(1.-ink*.92)*d*uA,1.);}`}),{userData:{uWake:{value:0},...F}})
}
