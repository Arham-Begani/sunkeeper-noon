import * as THREE from 'three'
import {patch} from './materials.js'
// Night: water holds still. One material for ice, crusted bronze and ink.
export const REFL={tex:{value:null},mat:{value:new THREE.Matrix4()},on:{value:0}}
const LOOKS={ice:0,lake:1,bronze:2,ink:3}
export function fluidMat(look){
 const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.2,metalness:0,side:THREE.DoubleSide});m.userData.uLook={value:LOOKS[look]};m.userData.tRef=REFL.tex;m.userData.uRefM=REFL.mat;m.userData.uRefOn=REFL.on
 return patch(m,{uniforms:{uLook:1,tRef:1,uRefM:1,uRefOn:1},noRim:look==='lake'?0:0,keep:1,frag:'uniform float uLook,uRefOn;uniform sampler2D tRef;uniform mat4 uRefM;vec3 fN;float fR;vec3 fE;',color:/* glsl */`
 {vec3 p=vW;vec3 wn=normalize(vWN);bool wall=abs(wn.y)<.5;vec2 u=wall?vec2(atan(wn.x,wn.z)*2.6,p.y*.18):p.xz*.16;
  float fl=uTime*(wall?.55:.035);vec4 a=texture2D(uNoise,u+vec2(0.,wall?fl:0.)*1.),b=texture2D(uNoise,u*3.7+vec2(fl*.7,fl)),still=texture2D(uNoise,u*2.3),fine=texture2D(uNoise,u*9.);
  vec3 ice=mix(vec3(.09,.20,.30),vec3(.42,.60,.72),smoothstep(.3,.75,still.r));
  float cr=smoothstep(.022,.0,abs(texture2D(uNoise,u*1.1+.2*still.gb).r-.5))+.6*smoothstep(.016,.0,abs(texture2D(uNoise,u*2.4+.1*still.rg).g-.5));
  ice+=cr*vec3(.38,.46,.5)*.55;ice=mix(ice,vec3(.80,.88,.95),smoothstep(.55,.8,fine.r*.4+still.b*.6)*.5);
  vec3 wat=mix(vec3(.015,.08,.10),vec3(.05,.20,.21),a.g);float foam=wall?smoothstep(.5,.72,b.r*.6+a.b*.5):smoothstep(.70,.85,b.r*.6+a.b*.45);wat=mix(wat,vec3(.85,.9,.9),foam*(wall?.85:.4));
  float rI=mix(.10,.5,smoothstep(.4,.7,still.b)),rW=.06;fE=vec3(0);
  float bump=mix(still.r*.35+fine.g*.10,b.r*.35+a.r*.5,vDay);
  if(uLook>1.5&&uLook<2.5){float c=smoothstep(.05,.0,abs(texture2D(uNoise,u*.8+.15*still.gb).r-.5)-.004);
    ice=vec3(.045,.03,.028)+still.r*.05;fE=vec3(5.,1.0,.12)*c*(.35+.4*sin(uTime*.7+still.g*9.))*(1.-vDay);
    float hot=smoothstep(.25,.8,a.r*.6+b.g*.5);wat=vec3(.1,.02,.0);fE+=mix(vec3(.9,.10,.01),vec3(5.2,1.9,.32),hot*hot)*vDay;rI=.55;rW=.4;}
  if(uLook>2.5){ice=vec3(.006,.007,.012)+vec3(.9,.6,.2)*smoothstep(.78,.86,fine.r*.6+still.r*.45)*.5;wat=vec3(.004,.005,.012);rI=.07;}
  if(uLook>.5&&uLook<1.5){ice=mix(vec3(.03,.10,.13),vec3(.20,.36,.42),smoothstep(.35,.8,still.r))+cr*vec3(.16,.24,.26);wat=mix(vec3(.005,.03,.04),vec3(.015,.06,.07),a.g);rI=mix(.07,.34,smoothstep(.45,.7,still.b));}
  diffuseColor.rgb=mix(ice,wat,vDay);roughnessFactor=mix(rI,rW,vDay);
  vec3 dp1=dFdx(p),dp2=dFdy(p);float h1=dFdx(bump),h2=dFdy(bump);vec3 r1=cross(dp2,wn),r2=cross(wn,dp1);float det=dot(dp1,r1);
  vec3 g=sign(det)*(h1*r1+h2*r2);fN=normalize(abs(det)*wn-g*mix(uLook>.5&&uLook<1.5?.10:.5,.6,vDay)/(1.+length(cameraPosition-p)*.09));normal=normalize((viewMatrix*vec4(fN,0.)).xyz);
  if(uRefOn>.5&&uLook>.5&&uLook<1.5){vec4 rp=uRefM*vec4(p,1.);vec2 ru=rp.xy/rp.w+fN.xz*mix(.05,.09,vDay);vec3 vd=normalize(cameraPosition-p);float fr=.05+.95*pow(1.-max(0.,dot(vd,fN)),4.);
    fE+=texture2D(tRef,ru).rgb*fr*mix(.85,1.,vDay)*(1.-smoothstep(.1,.4,roughnessFactor)*.6);}
  totalEmissiveRadiance+=fE;}`})
}
