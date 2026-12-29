// Bake the looping fire volume and lit soot clouds into one RGBA atlas.
// g++ -O3 -std=c++17 -fopenmp scripts/fire.cpp -o /tmp/bake-fire
// /tmp/bake-fire | ffmpeg -y -v error -f rawvideo -pix_fmt rgba -s 864x1184 -i - -frames:v 1 -c:v libwebp -quality 83 -compression_level 6 assets/fire.webp
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
using namespace std;
constexpr int W=864,H=1184;
constexpr float tau=6.28318530718f;
unsigned char pixels[H][W][4];
float field[64][64][64];
float sq(float a){return a*a;}
float unit(float a){return clamp(a,0.f,1.f);}
float ease(float x){return x*x*(3-2*x);}
float smooth(float a,float b,float x){return ease(unit((x-a)/(b-a)));}
float mix(float a,float b,float f){return a+(b-a)*f;}
// Repeat the vertical lattice after one complete traversal of the atlas.
float noise(float x,float y,float z,int period=64){
 int ix=floorf(x),iy=floorf(y),iz=floorf(z);
 float u=ease(x-ix),v=ease(y-iy),w=ease(z-iz);
 auto row=[&](int a,int b){
  auto& r=field[b&63][(a+128*period)%period];
  return mix(r[ix&63],r[(ix+1)&63],u);
 };
 return mix(mix(row(iy,iz),row(iy+1,iz),v),mix(row(iy,iz+1),row(iy+1,iz+1),v),w);
}
struct Pixel{
 float r=0,g=0,b=0,a=0;
 void add(float opacity,float red,float green,float blue){
  float f=(1-a)*opacity;r+=f*red;g+=f*green;b+=f*blue;a+=f;
 }
 void write(int x,int y,float edge=1)const{
  if(a<.003f)return;
  auto byte=[](float f){return (unsigned char)roundf(unit(f)*255);};
  auto& p=pixels[y][x];p[0]=byte(r/a);p[1]=byte(g/a);p[2]=byte(b/a);p[3]=byte(a*edge);
 }
};
void fire(int frame){
 const float time=frame/72.f,angle=tau*time;
 for(int j=0;j<136;j++){
  float y=(124-j)/114.f;
  float edge=smooth(-.085f,.047f,y)*smooth(1.075f,.87f,y);
  if(edge<=0)continue;
  float h=max(y,0.f);
  // Buoyant gas accelerates and bends as it rises. Each scale travels at
  // a slightly different speed so that the tips stretch and shear apart.
  float flow=1.44f*h/(1+.53f*h);
  float q=flow-4*time,lift=flow-5*time;
  float bend=h*(.067f*sinf(3*angle-5*h)+.039f*sinf(5*angle-7*h+.4f));
  float sway=.039f*sinf(4*angle-10*h)+.017f*sinf(7*angle-12*h);
  for(int i=0;i<96;i++){
   float x=(i-47.5f)/114.f;
   Pixel p;
   for(int k=0;k<32&&p.a<.998f;k++){
    float z=(k-15.5f)*.014f;
    float X=x-bend-sway;
    float n=noise(X*6+4,4*q,z*6+11,16);
    float m=noise(X*7+6,3*q,z*7+26,12);
    float curl=noise(X*12+n,7*lift+.5f*m,z*10+8,35);
    float rip=noise(X*21+n*2.7f+m,11*q+curl,z*18+17,44);
    float fine=noise(X*46+m*3+curl,16*q+1.6f*rip,z*39+12,64);
    float A=X+(.09f+.09f*h)*n+.067f*curl+.028f*rip+.013f*fine;
    float B=z+.116f*m-.039f*curl+.022f*rip;
    // Fuel vents produce several interacting sheets of flame. Hot regions
    // are opaque at their base, with a thin translucent combustion front.
    float d=sqrtf(sq(A/.19f)+sq(B/.14f));
    float l=sqrtf(sq((A+.139f+.04f*sinf(h*14-3*angle))/.092f)+sq((B-.04f)/.08f));
    float r=sqrtf(sq((A-.145f)/.10f)+sq((B+.047f)/.08f));
    float fuel=max({1.02f-d-h*1.35f,.83f-l-h*1.51f,.91f-r-h*1.7f});
    float eddy=noise(12*X+curl,6*q+n,12*z+9,24);
    float heat=fuel+(.26f+h*.27f)*eddy+.23f*rip+.095f*fine+.10f*m-.1f*h;
    if(heat<=-.055f)continue;
    float opacity=smooth(-.055f,.19f,heat)*(.27f+.39f*smooth(.04f,.47f,heat));
    float temp=unit((heat+.04f)*1.12f+.18f*eddy-.12f*h+.16f);
    float red=.84f+.16f*smooth(.02f,.21f,temp);
    float green=.105f+.895f*smooth(.03f,.74f,temp);
    float blue=.014f+.81f*smooth(.40f,1.f,temp);
    p.add(opacity,red,green,blue);
   }
   float root=smooth(-.089f,.047f,y-.56f*x*x+.031f*noise(13*x,6*q,5,24));
   p.write(frame%9*96+i,frame/9*136+j,root*edge*smooth(.414f,.295f,abs(x)));
  }
 }
}
float density(float x,float y,float z,int seed){
 float t=seed*6.16f;
 float a=noise(x*2+t,y*2,z*2+9);
 float b=noise(x*3+16,y*3+t,z*3);
 float c=noise(x*4.6f+a,y*4.6f+b,z*4.6f+t);
 float d=noise(x*9+b+c,y*9+t,z*9-a);
 float f=noise(x*18+3*a,y*18+c,z*18+t);
 float r=sqrtf(sq(x+.21f*a)+sq(y+.25f*b)+sq(z+.18f*c));
 return unit((.63f-r+.185f*c+.09f*d+.047f*f)*2.6f);
}
void cloud(int seed){
 for(int j=0;j<96;j++)for(int i=0;i<96;i++){
  float x=(i-47.5f)/47.5f,y=(j-47.5f)/47.5f;
  Pixel p;
  for(int k=0;k<48&&p.a<.994f;k++){
   float z=k/24.f-1;
   float mass=density(x,y,z,seed);
   if(mass<=0)continue;
   float sun=0;
   for(float h=.065f;h<1;h+=.13f)sun+=density(x-.45f*h,y-.84f*h,z-.34f*h,seed);
   float lum=.075f+.32f*expf(-sun*1.18f)+.025f*(1+y);
   float tint=seed<6?0:seed==6?.3f:.49f;
   p.add(1-expf(-mass*.59f),lum*1.01f+tint,lum+tint,lum*.98f+tint);
  }
  p.write(seed*96+i,1088+j,smooth(1,.75f,hypotf(x,y)));
 }
}
int main(){
 uint32_t s=572913;
 for(auto& slab:field)for(auto& row:slab)for(float& f:row){
  s^=s<<13;s^=s>>17;s^=s<<5;f=(s>>8)/8388608.f-1;
 }
 #pragma omp parallel for schedule(dynamic)
 for(int i=0;i<80;i++)if(i<72)fire(i);else cloud(i-72);
 return fwrite(pixels,1,sizeof pixels,stdout)!=sizeof pixels;
}
