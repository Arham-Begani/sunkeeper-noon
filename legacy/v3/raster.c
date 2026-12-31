// Triangle scan converter. Reciprocal camera depth for the main pass,
// orthographic light depth for movable structures. Coordinates in metres.
#define API __attribute__((visibility("default")))
#define LIMIT (1600*1000)
#define MAP 960
#define NEAR .115f
typedef unsigned int U;
typedef struct {float x,y,z;} V;
typedef struct {V p[3];float rgb,light,style;} Tri;
static Tri mesh[210000];
static U pixels[LIMIT];
static float depth[LIMIT],shadow[MAP*MAP];
static int w,h;
static float Fr,Fg,Fb;
API void tint(float r,float g,float b){Fr=r;Fg=g;Fb=b;}
static inline float grit(float x,float y,float z){
 U a=(U)(int)x*73856093u ^ (U)(int)y*19349663u ^ (U)(int)z*83492791u;
 a=(a^(a>>16))*0x45d9f3bu;
 return (float)(a>>24)*.00392f-.5f;
}
static float lens,X,Y,Z,s,c,a,b,mood;
API U model(){return (U)mesh;}
API U frame(){return (U)pixels;}
API U depths(){return (U)depth;}
static inline float lo(float x,float y){return x<y?x:y;}
static inline float hi(float x,float y){return x>y?x:y;}
static inline int byte(float x){return (int)lo(255,hi(x,0));}
static inline U rgb(float r,float g,float b){return byte(r)|(byte(g)<<8)|(byte(b)<<16)|0xff000000u;}
static inline V blend(V p,V q,float t){return (V){p.x+(q.x-p.x)*t,p.y+(q.y-p.y)*t,p.z+(q.z-p.z)*t};}
API void begin(int W,int H,float f,float x,float y,float z,float sy,float cy,float sp,float cp,float end){
 w=W;h=H;lens=f;X=x;Y=y;Z=z;s=sy;c=cy;a=sp;b=cp;mood=end;
 for(int i=0;i<w*h;i++){pixels[i]=0;depth[i]=0;}
 for(int i=0;i<MAP*MAP;i++)shadow[i]=-500;
}
static inline V proj(V p){
 float iz=1/p.z;
 return (V){w*.5f+lens*p.x*iz,h*.5f-lens*p.y*iz,iz};
}
static inline V sun(V v){
 return (V){MAP*.5f+15*(v.x-X+.72f*v.y),MAP*.5f+15*(v.z-Z-.53f*v.y),v.y};
}
static inline void raster(V p,V q,V r,U color,int style,int cast){
 V t;
 if(p.y>q.y){t=p;p=q;q=t;}if(p.y>r.y){t=p;p=r;r=t;}if(q.y>r.y){t=q;q=r;r=t;}
 int height=cast?MAP:h,width=cast?MAP:w;
 if(r.y<0||p.y>=height||r.y-p.y<.001f)return;
 int row=(int)hi(__builtin_ceilf(p.y),0),stop=(int)lo(__builtin_ceilf(r.y),height);
 float inv=1/(r.y-p.y);
 float stepX=(r.x-p.x)*inv,stepZ=(r.z-p.z)*inv;
 float span=q.x-p.x-(q.y-p.y)*stepX;
 if(__builtin_fabsf(span)<.0001f)return;
 float dz=(q.z-p.z-(q.y-p.y)*stepZ)/span;
 for(int half=0;half<2;half++){
  V start=half?q:p,finish=half?r:q;
  int last=half?stop:(int)lo(__builtin_ceilf(q.y),height);
  if(last<=row)continue;
  float dx=(finish.x-start.x)/(finish.y-start.y);
  for(;row<last;row++){
   float l=p.x+(row-p.y)*stepX,ri=start.x+(row-start.y)*dx;
   int x0=(int)hi(0,__builtin_ceilf(lo(l,ri))),x1=(int)lo(width,__builtin_ceilf(hi(l,ri)));
   float d=p.z+(row-p.y)*stepZ+(x0-l)*dz;
   int offset=row*width;
   if(cast){
    for(int x=x0;x<x1;x++,d+=dz){int k=offset+x;shadow[k]=hi(shadow[k],d);}
   }else{
    for(int x=x0;x<x1;x++,d+=dz){
     int k=offset+x;
     if(d<=depth[k])continue;
     depth[k]=d;pixels[k]=(color&0xffffffu)|((U)(style+1)<<24);
    }
   }
  }
 }
}
API void draw(int start,int n,float tx,float ty,float tz,float si,float co,float scale,int cast){
 for(int j=start;j<start+n;j++){
  Tri tr=mesh[j];V v[3];int style=(int)tr.style;
  if(cast&&style==2)continue;
  int mask=15,front=0;float d=0;
  for(int i=0;i<3;i++){
   V p=tr.p[i];float x=tx+(co*p.x+si*p.z)*scale,y=ty+p.y*scale,z=tz+(co*p.z-si*p.x)*scale;
   if(cast){v[i]=sun((V){x,y,z});continue;}
   x-=X;y-=Y;z-=Z;float f=x*s+z*c;
   V u={x*c-z*s,b*y+a*f,b*f-a*y};v[i]=u;d+=u.z;
   if(u.z>=NEAR)front++;
   mask &= (u.x*lens<-w*.5f*u.z?1:0)|(u.x*lens>w*.5f*u.z?2:0)|(u.y*lens<-h*.5f*u.z?4:0)|(u.y*lens>h*.5f*u.z?8:0);
  }
  if(cast){raster(v[0],v[1],v[2],0,0,1);continue;}
  if(!front||mask||d>555)continue;
  U col=(U)tr.rgb;
  if(front==3){raster(proj(v[0]),proj(v[1]),proj(v[2]),col,style,0);continue;}
  V poly[4];int m=0;
  for(int i=0;i<3;i++){
   V u=v[i],t=v[(i+1)%3];
   if(u.z>=NEAR)poly[m++]=proj(u);
   if((u.z>=NEAR)!=(t.z>=NEAR))poly[m++]=proj(blend(u,t,(NEAR-u.z)/(t.z-u.z)));
  }
  for(int i=1;i+1<m;i++)raster(poly[0],poly[i],poly[i+1],col,style,0);
 }
}
API void shade(float px,float py,float pz,float light){
 float warmth=hi(0,mood),cold=hi(0,-mood);
 for(int y=0,k=0;y<h;y++){
  float up=(h*.5f-y)/lens;
  for(int x=0;x<w;x++,k++){
   U color=pixels[k];if(!color)continue;
   float z=1/depth[k],right=(x-w*.5f)/lens;
   float f=z*(a*up+b),wx=X+f*s+right*z*c,wy=Y+z*(b*up-a),wz=Z+f*c-right*z*s;
   int style=(color>>24)-1;
   float R=color&255,G=(color>>8)&255,B=(color>>16)&255;
   if(style!=2){
    float sh=0;
    float u=(wx-X+.72f*wy)*15+MAP*.5f,v=(wz-Z-.53f*wy)*15+MAP*.5f;
    if(u>1&&v>1&&u<MAP-2&&v<MAP-2&&wy>-9){
     int m=(int)u+MAP*(int)v;float bias=wy+.14f;
     float i=u-(int)u,j=v-(int)v;
     sh=(1-j)*((1-i)*(shadow[m]>bias)+i*(shadow[m+1]>bias))+j*((1-i)*(shadow[m+MAP]>bias)+i*(shadow[m+MAP+1]>bias));
    }
    float dx=wx-px,dy=wy-py,dz=wz-pz;
    float glow=light/(.55f+dx*dx+dy*dy+dz*dz);
    float grain=0,occl=0;
    if(z<22){
     grain=(grit(wx*49,wy*49,wz*49)*12+grit(wx*9,wy*9,wz*9)*6)*(1-z*.045f);
     if(x>5&&x<w-6&&y>5&&y<h-6){
      int off=w*5;
      float bias=depth[k]*1.015f;
      occl=.057f*((depth[k+5]>bias)+(depth[k-5]>bias)+(depth[k+off]>bias)+(depth[k-off]>bias));
     }
    }
    R=R*(1.02f-sh*.51f-occl)+glow*70+grain-4;
    G=G*(1.03f-sh*.405f-occl)+glow*39+grain-3;
    B=B*(1.02f-sh*.22f-occl)+glow*9+grain+sh*13-3;
   }
   float depthFog=hi(0,z-5)*.018f;
   float fog=lo(.98f,1-1/(1+depthFog*depthFog)+hi(0,-wy-3)*.045f);
   if(style==2)fog*=.65f;
   pixels[k]=rgb(R+(Fr+warmth*105-cold*40-R)*fog,G+(Fg+warmth*31-G)*fog,B+(Fb-warmth*45-B)*fog);
  }
 }
}
