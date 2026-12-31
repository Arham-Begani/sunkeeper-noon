import * as THREE from 'three'
import {COMMON,RESTORE} from './glsl.js'
export const U={}
const def=(k,v)=>U[k]={value:v}
def('uTime',0);def('uDayR',0);def('uDayAll',0);def('uStarI',1);def('uFrost',0)
def('uStar',new THREE.Vector3(0,-999,0));def('uDayC',new THREE.Vector3(0,-999,0));def('uStarCol',new THREE.Color(1,.72,.36))
def('uMoonCol',new THREE.Color(.35,.48,.85));def('uSunCol',new THREE.Color(5,3.7,2.3))
def('uAmbN',new THREE.Color(.2,.28,.5));def('uAmbD',new THREE.Color(1,.95,.9));def('uLightDir',new THREE.Vector3(.4,.7,-.5).normalize())
def('uNoise',null);def('uTexC',null);def('uTexN',null);def('uSwap',0)
export const LAYER={stone:0,wall:1,cliff:2,grass:3,path:4,plaza:5,cobble:6,wood:7,roof:8,metal:9,forge:10,marble:11,snow:12,moss:13,cloth:14,tile:15}
const lights=THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color=mix(uMoonCol,uSunCol,vDay);')
// The sky is a formula, so reflections and ambient are too: no cube map fetches.
const ENV=/* glsl */`
float skyLum(vec3 d,float r){float y=d.y;float v=mix(.42,.86,smoothstep(-.55-.5*r,.10+.5*r,y));v=mix(v,.60,smoothstep(.05,.8,y)*(1.-r*.5));
 vec2 h=normalize(d.xz+1e-4),l=normalize(uLightDir.xz+1e-4);float w=mix(7.,1.8,r),e=(y-.04)*w;v+=mix(1.5,.35,r)*exp(-e*e)*(.35+.65*smoothstep(-.4,1.,dot(h,l)));
 v+=mix(6.,.45,sqrt(r))*pow(max(0.,dot(d,uLightDir)),mix(60.,3.,sqrt(r)));return v;}`
const maps=`
{vec3 nW=inverseTransformDirection(geometryNormal,viewMatrix),rW=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);
iblIrradiance+=vec3(skyLum(nW,1.)*PI*.98);radiance+=vec3(skyLum(normalize(mix(rW,nW,material.roughness*material.roughness)),material.roughness));}`
export const SHADOW={value:4}
const shadowPars=THREE.ShaderChunk.shadowmap_pars_fragment.replace(/float getShadow\([^{]*\{[\s\S]*?\n\t\}\n/,`
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		shadowCoord.xyz /= shadowCoord.w; shadowCoord.z += shadowBias;
		if(shadowCoord.x<.003||shadowCoord.x>.997||shadowCoord.y<.003||shadowCoord.y>.997||shadowCoord.z>1.)return 1.;
		vec2 t=shadowRadius/shadowMapSize;float a=6.2831*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec2 c=vec2(cos(a),sin(a));float s=0.;
		#if SHTAPS > 4
		for(int i=0;i<SHTAPS;i++){float k=sqrt((float(i)+.5)/float(SHTAPS))*1.5,b=float(i)*2.39996;vec2 o=vec2(cos(b),sin(b))*k;s+=step(shadowCoord.z,unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(o.x*c.x-o.y*c.y,o.x*c.y+o.y*c.x)*t)));}
		return s/float(SHTAPS);
		#else
		vec2 p=c*t,q=vec2(-c.y,c.x)*t;
		s=step(shadowCoord.z,unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+p*1.1)))+step(shadowCoord.z,unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy-p*.55)))+step(shadowCoord.z,unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+q*.85)))+step(shadowCoord.z,unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy-q*1.25)));
		return s*.25;
		#endif
	}
`)
if(!shadowPars.includes('SHTAPS'))console.error('shadow patch failed')
const STAR=/* glsl */`
{ // the star as a soft area light
  vec3 toL=uStar-vW;float dl=length(toL);
  directLight.direction=normalize((viewMatrix*vec4(toL,0.)).xyz);
  float near=1./(1.+dl*dl*.22);
  directLight.color=uStarCol*uStarI*(near*6.+.40*exp(-dl*.11))*(1.-.72*vDay);
  directLight.visible=true;
  RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
}`
const VERT=/* glsl */`
varying vec3 vW;varying vec3 vWN;varying vec3 vObj;varying vec3 vObjN;
`
/** Turn a standard material into one that lives in both times.
 *  opt.array: use the scanned material arrays, chosen per vertex/instance
 *  opt.restore: instanced blocks that assemble by day
 *  opt.leaf / opt.grass / opt.cloth: wind and growth
 *  opt.black: scanned foliage on black, alpha from colour */
export function patch(mat,opt={}){
 const key=JSON.stringify(opt)
 mat.customProgramCacheKey=()=>key+mat.type+SHADOW.value
 mat.onBeforeCompile=sh=>{
  for(const k in U)sh.uniforms[k]=U[k]
  if(opt.uniforms)for(const k in opt.uniforms)sh.uniforms[k]=mat.userData[k]
  let v=sh.vertexShader,f=sh.fragmentShader
  v=v.replace('#include <common>','#include <common>\n'+COMMON+VERT+(opt.restore?RESTORE+'attribute vec4 iLay;attribute vec3 iTint;':'')+
   (opt.array&&!opt.restore?'attribute vec3 aLay;':'')+(opt.array?'varying vec4 vLay;varying vec4 vTint;':'')+
   (opt.leaf?'attribute vec4 aCard;varying float vLeaf;':'')+(opt.grass?'attribute vec4 iA;attribute vec4 iB;varying vec4 vG;':'')+
   (opt.wave?'uniform float uWave;':'')+(opt.vert||''))
  let begin='#include <begin_vertex>\n'
  if(opt.array)begin+=opt.restore?'vLay=vec4(iLay);vTint=vec4(iTint,color.a);':'vLay=vec4(aLay,fract(position.x*.0));vTint=color;'
  if(opt.leaf)begin+=`
   vec3 ctr=(modelMatrix*vec4(0,0,0,1)).xyz;
   #ifdef USE_INSTANCING
   ctr=(modelMatrix*instanceMatrix*vec4(aCard.xyz,1.)).xyz;
   #endif
   float ld=dayMask(ctr);vLeaf=ld;
   float grow=max(smoothstep(aCard.w*.7,aCard.w*.7+.3,ld),step(aCard.w,.34)*.72);
   transformed=mix(aCard.xyz,transformed,grow);
   float ph=uTime*1.3+ctr.x*.4+ctr.z*.3+aCard.w*9.;
   transformed+=vec3(sin(ph),.4*sin(ph*1.7),cos(ph*.8))*.10*(1.+ld);`
  if(opt.wave)begin+=`
   {vec3 c0=(modelMatrix*vec4(position,1.)).xyz;
   #ifdef USE_INSTANCING
   c0=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
   #endif
   float hang=max(0.,-aLay.z-1.);float ph=uTime*2.1+c0.x*.7+c0.y*1.3+c0.z*.6;
   transformed+=normal*(sin(ph)+.5*sin(ph*2.3+1.))*uWave*hang;transformed.x+=sin(ph*.6)*uWave*.5*hang;}`
  v=v.replace('#include <begin_vertex>',begin+(opt.begin||''))
  if(opt.grass){
   v=v.replace('#include <beginnormal_vertex>',`
    vec3 gp=iA.xyz;float gd=dayMask(gp);float gh=iB.x*mix(.52,1.,gd)*(.75+.5*n2(gp.xz*.07))*(position.y/max(position.z,.001)+step(position.z,.001));
    float gt=position.z;vec2 gdir=vec2(sin(iA.w+normal.y),cos(iA.w+normal.y));gp.xz+=normal.xz*(1.+iB.w);
    float gust=texture2D(uNoise,gp.xz*.012-vec2(uTime*.035,uTime*.021)).b;
    float bend=iB.y+(gust-.42)*1.5+.12*sin(uTime*2.6+gp.x*2.+gp.z*1.7);bend*=mix(.8,1.,gd);
    vec2 push=gp.xz-uStar.xz;float pl=length(push);push=push/max(pl,.01)*smoothstep(1.3,.2,pl)*step(abs(gp.y-uStar.y+1.),1.7);
    vec3 objectNormal=normalize(vec3(gdir.x*.45,1.,gdir.y*.45));
    vec3 side=vec3(gdir.y,0.,-gdir.x);`)
   v=v.replace('#include <begin_vertex>','').replace('#include <project_vertex>',`
    vec3 transformed=gp+side*position.x*iB.z*(1.-gt*.0)*mix(.8,1.,gd);
    transformed.y+=gh*gt*(1.-.28*bend*bend*gt);
    transformed.xz+=(gdir*bend*gh*.75+push*.6)*gt*gt;
    vG=vec4(gt,gd,iB.w,gust);
    vec4 wpos=vec4(transformed,1.);vec4 mvPosition=viewMatrix*wpos;gl_Position=projectionMatrix*mvPosition;
    vW=transformed;vWN=objectNormal;vObj=transformed;vObjN=objectNormal;`)
   v=v.replace('#include <worldpos_vertex>','vec4 worldPosition=vec4(transformed,1.);')
  }else{
   const proj=opt.restore?`
    mat3 rr;float kk;vec4 wpos=restore(transformed,instanceMatrix,rr,kk);
    vec3 wnn=normalize(rr*mat3(instanceMatrix)*(objectNormal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));
    vec3 scl=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vObj=transformed*scl+iLay.w*vec3(13.1,7.7,3.3);vObjN=normalize(objectNormal);vWN=wnn;`:`
    mat4 mm=modelMatrix;
    #ifdef USE_INSTANCING
    mm=modelMatrix*instanceMatrix;
    #endif
    vec4 wpos=mm*vec4(transformed,1.);
    vWN=normalize(mat3(mm)*objectNormal);vObj=wpos.xyz;vObjN=vWN;`
   v=v.replace('#include <project_vertex>',proj+`
    vec4 mvPosition=viewMatrix*wpos;gl_Position=projectionMatrix*mvPosition;vW=wpos.xyz;`)
   v=v.replace('#include <worldpos_vertex>','vec4 worldPosition=wpos;')
   if(opt.restore)v=v.replace('#include <shadowmap_vertex>',THREE.ShaderChunk.shadowmap_vertex.replace('inverseTransformDirection( transformedNormal, viewMatrix )','vWN'))
  }
  // fragment
  f='#define SHTAPS '+SHADOW.value+'\n'+f.replace('#include <shadowmap_pars_fragment>',shadowPars)
  f=f.replace('#include <common>','#include <common>\n'+COMMON+VERT+'float vDay;'+ENV+(opt.array?ARRAY:'')+(opt.leaf?'varying float vLeaf;':'')+(opt.grass?'varying vec4 vG;':'')+(opt.frag||''))
  f=f.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nvDay=dayMask(vW);')
  let after=''
  if(opt.array){
   f=f.replace('#include <map_fragment>','vec3 sN;float sR,sM;vec3 sE;vec4 sC=surface(sN,sR,sM,sE);diffuseColor.rgb=sC.rgb;').replace('#include <color_fragment>','')
   f=f.replace('#include <roughnessmap_fragment>','float roughnessFactor=sR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=sM;')
   f=f.replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(sN,0.)).xyz);')
   after+='totalEmissiveRadiance+=sE;'
  }else{
   if(opt.black)f=f.replace('#include <map_fragment>',`#include <map_fragment>
    float lum=max(sampledDiffuseColor.r,max(sampledDiffuseColor.g,sampledDiffuseColor.b));
    diffuseColor.a=smoothstep(.015,.12,lum);diffuseColor.rgb/=max(.45,smoothstep(.0,.16,lum));`)
   if(opt.grass)f=f.replace('#include <map_fragment>',`
    vec3 gTip=mix(uGrassA,uGrassB,vG.z),gRoot=gTip*vec3(.22,.30,.22);
    vec3 gNight=mix(vec3(.018,.035,.035),vec3(.10,.17,.17),vG.x)*(.7+.6*vG.z);
    diffuseColor.rgb=mix(gNight,mix(gRoot,gTip,vG.x*vG.x*.6+vG.x*.4),vG.y);
    diffuseColor.rgb*=.8+.5*vG.w;`)
   after+=opt.keep?'':`
    {float g=dot(diffuseColor.rgb,vec3(.3,.55,.15));
    vec3 ruin=mix(vec3(g),diffuseColor.rgb,${opt.grass?'1.':'.5'})*vec3(.78,.88,1.);
    diffuseColor.rgb=mix(ruin,diffuseColor.rgb,vDay);}`
   if(opt.leaf)after+=`{vec3 h=mix(uLeafA,uLeafB,fract(vLeaf*.0+vCardR));float l=dot(diffuseColor.rgb,vec3(.4,.5,.1))*3.2;diffuseColor.rgb=mix(h*l,h*l*vec3(.35,.45,.62),1.-vDay);}`
  }
  if(opt.color)after+=opt.color
  f=f.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+after+(opt.noRim?'':'totalEmissiveRadiance+=dayRim(vW)*vec3(5.,1.9,.38)*.6;'))
  f=f.replace('#include <lights_fragment_begin>',lights+STAR)
  f=f.replace('#include <lights_fragment_maps>',maps+`
   {vec3 amb=mix(uAmbN,uAmbD,vDay);iblIrradiance*=amb;radiance*=amb;}`+(opt.array?'float aoS=vTint.a;iblIrradiance*=aoS;radiance*=aoS*aoS;':'')+(opt.ao||''))
  if(opt.trans)f=f.replace('#include <aomap_fragment>',`#include <aomap_fragment>
   {vec3 ld=uLightDir;vec3 vd=normalize(cameraPosition-vW);float back=pow(max(0.,dot(-vd,ld)),3.);
   vec3 lc=mix(uMoonCol,uSunCol,vDay);
   #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS>0
   lc*=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
   #endif
   reflectedLight.directDiffuse+=diffuseColor.rgb*lc*(back*.9+.10)*${opt.trans.toFixed(2)};}`)
  if(opt.frag2)f=f.replace('#include <opaque_fragment>',opt.frag2+'\n#include <opaque_fragment>')
  sh.vertexShader=v;sh.fragmentShader=f
  if(opt.leaf){sh.uniforms.uLeafA=LEAF.a;sh.uniforms.uLeafB=LEAF.b
   sh.vertexShader=sh.vertexShader.replace('void main() {','varying float vCardR;void main() {vCardR=fract(aCard.w*17.3);')
   sh.fragmentShader=sh.fragmentShader.replace('void main() {','uniform vec3 uLeafA,uLeafB;varying float vCardR;\nvoid main() {')}
  if(opt.grass){sh.uniforms.uGrassA=GRASS.a;sh.uniforms.uGrassB=GRASS.b;sh.fragmentShader=sh.fragmentShader.replace('void main() {','uniform vec3 uGrassA,uGrassB;\nvoid main() {')}
  if(opt.wave)sh.uniforms.uWave=mat.userData.uWave||{value:.06}
  mat.userData.shader=sh
 }
 return mat
}
export const LEAF={a:{value:new THREE.Color(.95,.52,.12)},b:{value:new THREE.Color(1,.78,.25)}}
export const GRASS={a:{value:new THREE.Color(.16,.30,.06)},b:{value:new THREE.Color(.42,.50,.12)}}
const ARRAY=/* glsl */`
precision highp sampler2DArray;
uniform sampler2DArray uTexC,uTexN;varying vec4 vLay;varying vec4 vTint;
struct Smp{vec3 c;vec3 n;float r;};
Smp tap(float layer,float s,vec3 p,vec3 n,vec3 dx,vec3 dy){
  vec3 a=abs(n);a=pow(a,vec3(5.));a/=a.x+a.y+a.z;
  Smp o;o.c=vec3(0);o.n=vec3(0);o.r=0.;float w=0.;
  if(a.x>.14){vec2 u=p.zy*s;vec4 g=vec4(dx.zy,dy.zy)*s;vec3 m=textureGrad(uTexN,vec3(u,layer),g.xy,g.zw).xyz;
    vec3 c=textureGrad(uTexC,vec3(u,layer),g.xy,g.zw).rgb;o.c+=c*a.x;m.xy=m.xy*2.-1.;o.n+=vec3(0,m.y,m.x)*a.x;o.r+=m.z*a.x;w+=a.x;}
  if(a.y>.14){vec2 u=p.xz*s;vec4 g=vec4(dx.xz,dy.xz)*s;vec3 m=textureGrad(uTexN,vec3(u,layer),g.xy,g.zw).xyz;
    vec3 c=textureGrad(uTexC,vec3(u,layer),g.xy,g.zw).rgb;o.c+=c*a.y;m.xy=m.xy*2.-1.;o.n+=vec3(m.x,0,m.y)*a.y;o.r+=m.z*a.y;w+=a.y;}
  if(a.z>.14){vec2 u=p.xy*s;vec4 g=vec4(dx.xy,dy.xy)*s;vec3 m=textureGrad(uTexN,vec3(u,layer),g.xy,g.zw).xyz;
    vec3 c=textureGrad(uTexC,vec3(u,layer),g.xy,g.zw).rgb;o.c+=c*a.z;m.xy=m.xy*2.-1.;o.n+=vec3(m.x,m.y,0)*a.z;o.r+=m.z*a.z;w+=a.z;}
  o.c/=w;o.n/=w;o.r/=w;return o;
}
vec4 surface(out vec3 N,out float R,out float M,out vec3 E){
  vec3 p=vObj,n=normalize(vObjN),wn=normalize(vWN);if(!gl_FrontFacing){n=-n;wn=-wn;}
  vec3 dx=dFdx(p),dy=dFdy(p);
  float L=floor(vLay.x+.5),s=vLay.y,top=floor(vLay.z+.5);
  Smp a=tap(L,s,p,n,dx,dy);
  vec3 tint=vTint.rgb*vTint.rgb*2.;
  vec3 c=pow(a.c,vec3(2.2));
  vec4 nz=texture2D(uNoise,p.xz*.07+p.y*.05),n1=texture2D(uNoise,vec2(p.x+p.z,p.y)*.021);
  c*=.72+.56*n1.g;                                       // large scale stains
  float metal=step(8.5,L)*step(L,9.5);
  M=metal*.94;R=a.r;
  if(metal>.5){c=mix(vec3(dot(c,vec3(.33)))*2.4,c*2.,.35);R=clamp(.22+a.r*.45,.16,.85);}
  c*=tint;
  float day=vDay;
  // night: damp, mossed, cold. day: swept and warm.
  float up=clamp(wn.y,0.,1.);
  if(top>=0.){
    float cov=smoothstep(.62,.80,nz.r*.85+n1.r*.35-.02)*smoothstep(.3,.7,up);
    if(top>11.5&&top<12.5)cov=smoothstep(.35,.6,up*.8+nz.r*.35);
    float amt=top>11.5&&top<12.5?1.:mix(.85,.12,day);if(L>1.5&&L<2.5)amt=smoothstep(.2,.6,up);
    if(cov*amt>.02){Smp b=tap(top,top>11.5&&top<12.5?.35:.55,p,n,dx,dy);vec3 bc=pow(b.c,vec3(2.2));
      cov*=amt;c=mix(c,bc,cov);a.n=mix(a.n,b.n,cov);R=mix(R,b.r,cov);M*=1.-cov;}
  }else if(metal<.5){
    float moss=smoothstep(.52,.75,nz.g*.7+(1.-vTint.a)*.5+up*.12)*(1.-day*.8)*.7;
    c=mix(c,c*vec3(.42,.52,.36),moss);
  }
  float g=dot(c,vec3(.3,.55,.15));
  vec3 cold=mix(vec3(g),c,.62)*vec3(.80,.90,1.04)*.88;
  c=mix(cold,c*vec3(1.05,1.,.95),day);
  float wet=(1.-day)*smoothstep(.35,.7,n1.b+up*.18);
  R=mix(R,R*.55,wet*.6);c*=1.-.28*wet;
  // frost on ledges at night
  float fr=uFrost*(1.-day)*step(L,13.5)*smoothstep(.45,.9,up*.7+nz.b*.5);c=mix(c,vec3(.62,.72,.85),fr*.65);R=mix(R,.45,fr);
  float k=metal>.5?.7:1.15;
  N=normalize(n+a.n*k);
  // back into world space for things that move
  if(abs(dot(n,wn))<.9995){vec3 ax=cross(n,wn);float sn=length(ax),cs=dot(n,wn);if(sn>1e-4){ax/=sn;N=N*cs+cross(ax,N)*sn+ax*dot(ax,N)*(1.-cs);}else N=wn;}
  E=vec3(0);
  if(L>9.5&&L<10.5){float cr=smoothstep(.09,.2,a.c.r-a.c.b);E+=vec3(6.,1.5,.25)*cr*(.06+day*1.5)*(.6+.8*n1.r);}
  if(vTint.a>1.5)E+=c;
  R=clamp(R,.05,1.);
  return vec4(c,1.);
}
`
/** Shadow pass for anything that moves in the vertex shader */
export function depthFor(opt){
 const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:opt.side??THREE.FrontSide,alphaTest:opt.black?.5:0,map:opt.map||null})
 m.customProgramCacheKey=()=>'depth'+JSON.stringify({...opt,map:!!opt.map})
 m.onBeforeCompile=sh=>{
  for(const k in U)sh.uniforms[k]=U[k]
  let v=sh.vertexShader
  if(opt.restore){
   v=v.replace('#include <common>','#include <common>\n'+COMMON+RESTORE)
   v=v.replace('#include <project_vertex>','mat3 rr;float kk;vec4 wpos=restore(transformed,instanceMatrix,rr,kk);vec4 mvPosition=viewMatrix*wpos;gl_Position=projectionMatrix*mvPosition;')
  }
  if(opt.leaf){
   v=v.replace('#include <common>','#include <common>\n'+COMMON+'attribute vec4 aCard;')
   v=v.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 ctr=(modelMatrix*instanceMatrix*vec4(aCard.xyz,1.)).xyz;float ld=dayMask(ctr);
    transformed=mix(aCard.xyz,transformed,max(smoothstep(aCard.w*.7,aCard.w*.7+.3,ld),step(aCard.w,.34)*.72));`)
  }
  sh.vertexShader=v
  if(opt.black)sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.a=smoothstep(.015,.12,max(sampledDiffuseColor.r,max(sampledDiffuseColor.g,sampledDiffuseColor.b)));')
 }
 return m
}
