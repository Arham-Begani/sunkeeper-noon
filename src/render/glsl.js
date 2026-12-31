// Shared shader code. The day sphere lives here: every surface asks how much of nine years ago is around it.
export const COMMON=/* glsl */`
uniform float uTime,uDayR,uDayAll,uStarI,uFrost;
uniform vec3 uStar,uDayC,uStarCol,uMoonCol,uSunCol,uAmbN,uAmbD,uLightDir;
uniform sampler2D uNoise;
float n2(vec2 p){return texture2D(uNoise,p).r;}
float dayDist(vec3 p){
  float d=length(p-uDayC);
  float w=(texture2D(uNoise,p.xz*.043+p.y*.031).g-.5)*2.6;
  return uDayR-d+w*min(1.,uDayR*.25);
}
float dayMask(vec3 p){return max(uDayAll,smoothstep(0.,1.1,dayDist(p)));}
float dayRim(vec3 p){float e=dayDist(p);return uDayR<.2?0.:(exp(-e*e*30.)*1.3+exp(-abs(e)*2.6)*.10)*(1.-uDayAll);}
`
// Blocks remember their place: unassembled at night, whole by day.
export const RESTORE=/* glsl */`
attribute vec4 iRuin;
mat3 spin(vec3 a,float t){float s=sin(t),c=cos(t),k=1.-c;return mat3(k*a.x*a.x+c,k*a.x*a.y+s*a.z,k*a.x*a.z-s*a.y,k*a.x*a.y-s*a.z,k*a.y*a.y+c,k*a.y*a.z+s*a.x,k*a.x*a.z+s*a.y,k*a.y*a.z-s*a.x,k*a.z*a.z+c);}
float assembled(vec3 c){
  float r=fract(iRuin.w*7.31);
  return max(uDayAll,smoothstep(0.,1.,(uDayR-length(c-uDayC)+1.6-r*2.2)/3.));
}
vec4 restore(vec3 p,mat4 im,out mat3 rot,out float k){
  vec3 c=im[3].xyz;k=assembled(c);
  float mv=step(.02,dot(abs(iRuin.xyz),vec3(1.)));
  float u=(1.-k)*mv;u=u*u*(3.-2.*u);
  vec3 ax=normalize(vec3(sin(iRuin.w*3.1),cos(iRuin.w*5.7),sin(iRuin.w*1.3+1.)));
  rot=spin(ax,u*(iRuin.w+sin(uTime*.3+iRuin.w*9.)*.25));
  vec3 w=mat3(im)*p;
  vec3 o=iRuin.xyz*u;o.y+=sin(uTime*.55+iRuin.w*11.)*.28*u;
  o+=cross(ax,iRuin.xyz)*sin(u*3.1416)*.45;
  return vec4(c+rot*w*(1.-.12*u)+o,1.);
}`
export const NOISE3=/* glsl */`
float h31(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
`
