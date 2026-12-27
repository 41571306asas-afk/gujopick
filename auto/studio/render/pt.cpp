// CPU path tracer for product films. g++ -O3 -march=native -ffast-math -fopenmp pt.cpp -o pt
#include <immintrin.h>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cmath>
#include <vector>
#include <algorithm>
#include <string>
#include <omp.h>
using namespace std;typedef unsigned u32;
struct V{float x,y,z;V(){}V(float a):x(a),y(a),z(a){}V(float a,float b,float c):x(a),y(b),z(c){}};
static inline V operator+(V a,V b){return V(a.x+b.x,a.y+b.y,a.z+b.z);}static inline V operator-(V a,V b){return V(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V operator*(V a,V b){return V(a.x*b.x,a.y*b.y,a.z*b.z);}static inline V operator*(V a,float s){return V(a.x*s,a.y*s,a.z*s);}
static inline V operator-(V a){return V(-a.x,-a.y,-a.z);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline V cross(V a,V b){return V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline float len(V a){return sqrtf(dot(a,a));}static inline V norm(V a){return a*(1.f/max(len(a),1e-12f));}
static inline float lum(V a){return .2126f*a.x+.7152f*a.y+.0722f*a.z;}static inline float mx(V a){return max(a.x,max(a.y,a.z));}
static inline float clampf(float v,float a,float b){return v<a?a:v>b?b:v;}static inline float sst(float a,float b,float x){float t=clampf((x-a)/(b-a),0,1);return t*t*(3-2*t);}
static inline V mixv(V a,V b,float t){return a+(b-a)*t;}
struct Rng{u32 s;Rng(u32 x):s(x){next();}u32 next(){s=s*747796405u+2891336453u;u32 w=((s>>((s>>28)+4))^s)*277803737u;return (w>>22)^w;}float f(){return (next()>>8)*(1.f/16777216.f);}};
static inline u32 hsh(u32 x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}
// ---------- textures (linear float rgb, mips)
struct Tex{vector<vector<float>>m;vector<int>w,h;bool wrap=true;int ch=3;
 void load(const char*p){FILE*f=fopen(p,"rb");if(!f){fprintf(stderr,"no %s\n",p);exit(1);}int H[4];if(fread(H,4,4,f)!=4)exit(1);w={H[0]};h={H[1]};ch=H[2];wrap=H[3]&1;m.resize(1);m[0].resize((size_t)H[0]*H[1]*ch);if(H[3]&2){if(fread(m[0].data(),4,m[0].size(),f)!=m[0].size())exit(1);}else{vector<unsigned char>b(m[0].size());if(fread(b.data(),1,b.size(),f)!=b.size())exit(1);for(size_t i=0;i<b.size();i++){float v=b[i]/255.f;m[0][i]=(H[3]&4)?v:(v<=.04045f?v/12.92f:powf((v+.055f)/1.055f,2.4f));}}fclose(f);
  while(w.back()>1||h.back()>1){int a=w.back(),b=h.back(),c=max(1,a/2),d=max(1,b/2);vector<float>n((size_t)c*d*ch);auto&s=m.back();for(int y=0;y<d;y++)for(int x=0;x<c;x++)for(int k=0;k<ch;k++){int x0=min(a-1,2*x),x1=min(a-1,2*x+1),y0=min(b-1,2*y),y1=min(b-1,2*y+1);n[(size_t)(y*c+x)*ch+k]=.25f*(s[(size_t)(y0*a+x0)*ch+k]+s[(size_t)(y0*a+x1)*ch+k]+s[(size_t)(y1*a+x0)*ch+k]+s[(size_t)(y1*a+x1)*ch+k]);}m.push_back(move(n));w.push_back(c);h.push_back(d);}}
 V bil(int l,float u,float v)const{int W=w[l],H=h[l];float x=u*W-.5f,y=v*H-.5f;int x0=floorf(x),y0=floorf(y);float fx=x-x0,fy=y-y0;int x1=x0+1,y1=y0+1;
  if(wrap){x0=((x0%W)+W)%W;x1=((x1%W)+W)%W;y0=((y0%H)+H)%H;y1=((y1%H)+H)%H;}else{x0=clamp(x0,0,W-1);x1=clamp(x1,0,W-1);y0=clamp(y0,0,H-1);y1=clamp(y1,0,H-1);}
  const float*d=m[l].data();const float*a=d+(size_t)(y0*W+x0)*ch,*b=d+(size_t)(y0*W+x1)*ch,*c=d+(size_t)(y1*W+x0)*ch,*e=d+(size_t)(y1*W+x1)*ch;float A=(1-fx)*(1-fy),B=fx*(1-fy),C=(1-fx)*fy,D=fx*fy;V r;r.x=a[0]*A+b[0]*B+c[0]*C+e[0]*D;if(ch==1)return V(r.x);r.y=a[1]*A+b[1]*B+c[1]*C+e[1]*D;r.z=ch>2?a[2]*A+b[2]*B+c[2]*C+e[2]*D:0;return r;}
 V at(float u,float v,float texels)const{float l=texels>1?log2f(texels):0;l=min(l,(float)m.size()-1.001f);int i=l;V a=bil(i,u,v);float t=l-i;return t<.02f?a:mixv(a,bil(i+1,u,v),t);}};
vector<Tex>TX;
struct Mat{V alb;float rough,metal,f0;V em;int tex,etex,btex;float bump;int kind;float p0,p1;};vector<Mat>MT;
// ---------- mesh + BVH8
struct Tri{V a,e1,e2;V n0,n1,n2;float uv[6];int mat;V ng;};
struct alignas(64) N8{float lo[3][8],hi[3][8];int c[8];int n[8];};
struct alignas(32) T8{float a[3][8],u[3][8],v[3][8];int id[8];};
struct Mesh{vector<Tri>t;vector<N8>nd;vector<T8>pk;V lo,hi;};vector<Mesh>MS;
struct Box{V a,b;Box():a(1e30f),b(-1e30f){}void g(V p){a=V(min(a.x,p.x),min(a.y,p.y),min(a.z,p.z));b=V(max(b.x,p.x),max(b.y,p.y),max(b.z,p.z));}void g(const Box&o){g(o.a);g(o.b);}float ar()const{V d=b-a;return d.x<0?0:d.x*d.y+d.y*d.z+d.z*d.x;}};
struct B2{Box b;int l,r,s,n;};
struct Bld{Mesh&M;vector<Box>bx;vector<V>ce;vector<int>ix;vector<B2>nd;Bld(Mesh&m):M(m){}
 int rec(int s,int e){int id=nd.size();nd.push_back({});Box b,cb;for(int i=s;i<e;i++){b.g(bx[ix[i]]);cb.g(ce[ix[i]]);}nd[id].b=b;nd[id].s=s;nd[id].n=e-s;nd[id].l=-1;if(e-s<=4)return id;
  float best=1e30f;int ax=-1,bs=0;const int K=16;for(int a=0;a<3;a++){float lo=(&cb.a.x)[a],hi=(&cb.b.x)[a];if(hi-lo<1e-9f)continue;Box bb[K];int c[K]={0};float sc=K/(hi-lo);for(int i=s;i<e;i++){int k=min(K-1,(int)(((&ce[ix[i]].x)[a]-lo)*sc));bb[k].g(bx[ix[i]]);c[k]++;}
   float R[K];Box r;int rc=0;for(int i=K-1;i>0;i--){r.g(bb[i]);rc+=c[i];R[i]=r.ar()*((rc+7)/8);}Box l;int lc=0;for(int i=0;i<K-1;i++){l.g(bb[i]);lc+=c[i];float q=l.ar()*((lc+7)/8)+R[i+1];if(lc&&lc<e-s&&q<best){best=q;ax=a;bs=i;}}}
  int m;if(ax<0){m=(s+e)/2;}else{if(e-s<=8&&best>=b.ar()*((e-s+7)/8))return id;float lo=(&cb.a.x)[ax],hi=(&cb.b.x)[ax],sc=16/(hi-lo);m=partition(ix.begin()+s,ix.begin()+e,[&](int i){return min(15,(int)(((&ce[i].x)[ax]-lo)*sc))<=bs;})-ix.begin();if(m==s||m==e)m=(s+e)/2;}
  int l=rec(s,m),r=rec(m,e);nd[id].l=l;nd[id].r=r;return id;}
 int col(int id){int me=M.nd.size();M.nd.push_back({});vector<int>c;if(nd[id].l<0)c={id};else{c={nd[id].l,nd[id].r};while(c.size()<8){int b=-1;float ba=-1;for(int i=0;i<(int)c.size();i++)if(nd[c[i]].l>=0&&nd[c[i]].b.ar()>ba){ba=nd[c[i]].b.ar();b=i;}if(b<0)break;int k=c[b];c[b]=nd[k].l;c.push_back(nd[k].r);}}
  N8 q;for(int i=0;i<8;i++){q.c[i]=-1;q.n[i]=0;for(int a=0;a<3;a++){q.lo[a][i]=1e30f;q.hi[a][i]=-1e30f;}}
  for(int i=0;i<(int)c.size();i++){B2 z=nd[c[i]];for(int a=0;a<3;a++){q.lo[a][i]=(&z.b.a.x)[a]-1e-6f;q.hi[a][i]=(&z.b.b.x)[a]+1e-6f;}if(z.l<0){q.c[i]=M.pk.size();q.n[i]=(z.n+7)/8;for(int s=0;s<z.n;s+=8){T8 p;for(int k=0;k<8;k++){if(s+k<z.n){int t=ix[z.s+s+k];const Tri&T=M.t[t];for(int a=0;a<3;a++){p.a[a][k]=(&T.a.x)[a];p.u[a][k]=(&T.e1.x)[a];p.v[a][k]=(&T.e2.x)[a];}p.id[k]=t;}else{for(int a=0;a<3;a++)p.a[a][k]=p.u[a][k]=p.v[a][k]=0;p.id[k]=-1;}}M.pk.push_back(p);}}else{q.c[i]=col(c[i]);q.n[i]=0;}}
  M.nd[me]=q;return me;}
 void go(){int n=M.t.size();bx.resize(n);ce.resize(n);ix.resize(n);for(int i=0;i<n;i++){Tri&t=M.t[i];bx[i].g(t.a);bx[i].g(t.a+t.e1);bx[i].g(t.a+t.e2);ce[i]=(bx[i].a+bx[i].b)*.5f;ix[i]=i;}nd.reserve(2*n);rec(0,n);M.lo=nd[0].b.a;M.hi=nd[0].b.b;col(0);}};
struct Hit{float t,u,v;int tri,inst;};
static inline bool trace(const Mesh&M,V o,V d,float tmin,Hit&h,int inst,bool any){V id(1/(fabsf(d.x)<1e-12f?1e-12f:d.x),1/(fabsf(d.y)<1e-12f?1e-12f:d.y),1/(fabsf(d.z)<1e-12f?1e-12f:d.z));
 __m256 ox=_mm256_set1_ps(o.x),oy=_mm256_set1_ps(o.y),oz=_mm256_set1_ps(o.z),ix=_mm256_set1_ps(id.x),iy=_mm256_set1_ps(id.y),iz=_mm256_set1_ps(id.z),dx=_mm256_set1_ps(d.x),dy=_mm256_set1_ps(d.y),dz=_mm256_set1_ps(d.z),T0=_mm256_set1_ps(tmin);
 struct S{int n;float t;}st[96];int sp=0;st[sp++]={0,tmin};bool got=false;
 while(sp){S s=st[--sp];if(s.t>h.t)continue;const N8&N=M.nd[s.n];
  #define SL(a,o_,i_) __m256 a##0=_mm256_mul_ps(_mm256_sub_ps(_mm256_load_ps(N.lo[a]),o_),i_),a##1=_mm256_mul_ps(_mm256_sub_ps(_mm256_load_ps(N.hi[a]),o_),i_)
  __m256 x0=_mm256_mul_ps(_mm256_sub_ps(_mm256_load_ps(N.lo[0]),ox),ix),x1=_mm256_mul_ps(_mm256_sub_ps(_mm256_load_ps(N.hi[0]),ox),ix),y0=_mm256_mul_ps(_mm256_sub_ps(_mm256_load_ps(N.lo[1]),oy),iy),y1=_mm256_mul_ps(_mm256_sub_ps(_mm256_load_ps(N.hi[1]),oy),iy),z0=_mm256_mul_ps(_mm256_sub_ps(_mm256_load_ps(N.lo[2]),oz),iz),z1=_mm256_mul_ps(_mm256_sub_ps(_mm256_load_ps(N.hi[2]),oz),iz);
  __m256 a=_mm256_max_ps(_mm256_max_ps(_mm256_min_ps(x0,x1),_mm256_min_ps(y0,y1)),_mm256_max_ps(_mm256_min_ps(z0,z1),T0)),b=_mm256_min_ps(_mm256_min_ps(_mm256_max_ps(x0,x1),_mm256_max_ps(y0,y1)),_mm256_min_ps(_mm256_max_ps(z0,z1),_mm256_set1_ps(h.t)));
  int m=_mm256_movemask_ps(_mm256_cmp_ps(a,b,_CMP_LE_OQ));if(!m)continue;alignas(32)float ta[8];_mm256_store_ps(ta,a);int b0=sp;
  while(m){int i=__builtin_ctz(m);m&=m-1;if(N.c[i]<0)continue;if(N.n[i]){for(int q=0;q<N.n[i];q++){const T8&P=M.pk[N.c[i]+q];
    __m256 e1x=_mm256_load_ps(P.u[0]),e1y=_mm256_load_ps(P.u[1]),e1z=_mm256_load_ps(P.u[2]),e2x=_mm256_load_ps(P.v[0]),e2y=_mm256_load_ps(P.v[1]),e2z=_mm256_load_ps(P.v[2]);
    __m256 px=_mm256_fmsub_ps(dy,e2z,_mm256_mul_ps(dz,e2y)),py=_mm256_fmsub_ps(dz,e2x,_mm256_mul_ps(dx,e2z)),pz=_mm256_fmsub_ps(dx,e2y,_mm256_mul_ps(dy,e2x));
    __m256 det=_mm256_fmadd_ps(e1x,px,_mm256_fmadd_ps(e1y,py,_mm256_mul_ps(e1z,pz))),inv=_mm256_div_ps(_mm256_set1_ps(1),det);
    __m256 sx=_mm256_sub_ps(ox,_mm256_load_ps(P.a[0])),sy=_mm256_sub_ps(oy,_mm256_load_ps(P.a[1])),sz=_mm256_sub_ps(oz,_mm256_load_ps(P.a[2]));
    __m256 u=_mm256_mul_ps(inv,_mm256_fmadd_ps(sx,px,_mm256_fmadd_ps(sy,py,_mm256_mul_ps(sz,pz))));
    __m256 qx=_mm256_fmsub_ps(sy,e1z,_mm256_mul_ps(sz,e1y)),qy=_mm256_fmsub_ps(sz,e1x,_mm256_mul_ps(sx,e1z)),qz=_mm256_fmsub_ps(sx,e1y,_mm256_mul_ps(sy,e1x));
    __m256 v=_mm256_mul_ps(inv,_mm256_fmadd_ps(dx,qx,_mm256_fmadd_ps(dy,qy,_mm256_mul_ps(dz,qz)))),t=_mm256_mul_ps(inv,_mm256_fmadd_ps(e2x,qx,_mm256_fmadd_ps(e2y,qy,_mm256_mul_ps(e2z,qz))));
    __m256 z=_mm256_setzero_ps(),ok=_mm256_and_ps(_mm256_and_ps(_mm256_cmp_ps(u,z,_CMP_GE_OQ),_mm256_cmp_ps(v,z,_CMP_GE_OQ)),_mm256_and_ps(_mm256_cmp_ps(_mm256_add_ps(u,v),_mm256_set1_ps(1),_CMP_LE_OQ),_mm256_and_ps(_mm256_cmp_ps(t,T0,_CMP_GT_OQ),_mm256_cmp_ps(t,_mm256_set1_ps(h.t),_CMP_LT_OQ))));
    ok=_mm256_and_ps(ok,_mm256_cmp_ps(_mm256_andnot_ps(_mm256_set1_ps(-0.f),det),_mm256_set1_ps(1e-18f),_CMP_GT_OQ));int k=_mm256_movemask_ps(ok);if(k){alignas(32)float tt[8],uu[8],vv[8];_mm256_store_ps(tt,t);_mm256_store_ps(uu,u);_mm256_store_ps(vv,v);while(k){int j=__builtin_ctz(k);k&=k-1;if(P.id[j]>=0&&tt[j]<h.t){h.t=tt[j];h.u=uu[j];h.v=vv[j];h.tri=P.id[j];h.inst=inst;got=true;if(any)return true;}}}}}
   else st[sp++]={N.c[i],ta[i]};}
  if(sp-b0>1)sort(st+b0,st+sp,[](const S&p,const S&q){return p.t>q.t;});}
 return got;}
struct Inst{int mesh;float m[12];float inv[12];V lo,hi;};vector<Inst>IN;
static inline V xp(const float*m,V p){return V(m[0]*p.x+m[1]*p.y+m[2]*p.z+m[3],m[4]*p.x+m[5]*p.y+m[6]*p.z+m[7],m[8]*p.x+m[9]*p.y+m[10]*p.z+m[11]);}
static inline V xv(const float*m,V p){return V(m[0]*p.x+m[1]*p.y+m[2]*p.z,m[4]*p.x+m[5]*p.y+m[6]*p.z,m[8]*p.x+m[9]*p.y+m[10]*p.z);}
static bool slab(V lo,V hi,V o,V d,float t){float a=0,b=t;for(int i=0;i<3;i++){float D=(&d.x)[i],O=(&o.x)[i];if(fabsf(D)<1e-12f){if(O<(&lo.x)[i]||O>(&hi.x)[i])return false;continue;}float q=((&lo.x)[i]-O)/D,r=((&hi.x)[i]-O)/D;if(q>r)swap(q,r);a=max(a,q);b=min(b,r);if(a>b)return false;}return true;}
bool isect(V o,V d,float tmin,Hit&h,bool any){bool g=false;for(int i=0;i<(int)IN.size();i++){Inst&I=IN[i];if(!slab(I.lo,I.hi,o,d,h.t))continue;V a=xp(I.inv,o),b=xv(I.inv,d);if(trace(MS[I.mesh],a,b,tmin,h,i,any)){g=true;if(any)return true;}}return g;}
struct Light{V c,u,v;V e;int tex;int vis;V n;float area;float lod;float pw;};vector<Light>LT;   // u,v are half extents; emits toward n (and back when vis&2)
Tex*ENV=0;V envMul(1);float envRot=0,envLo=-.1f,envHi=.6f;V zen(.004f,.006f,.012f);
int FLOOR=1;float floorY=0,wetness=.6f,timeS=0;int texGrain=-1,texPud=-1,bT[5]={-1,-1,-1,-1,-1};float bS=64;V fogC(0);float fogD=0,fogH=1;
V env(V d,float blur){float el=asinf(clampf(d.y,-1,1)),az=atan2f(d.x,-d.z)/(2*M_PI)+.5f+envRot;V top=zen*(1.f-.6f*clampf(d.y,0,1));if(!ENV)return top;float v=1-(el-envLo)/(envHi-envLo);if(v<0||v>1)return top;float edge=sst(0,.12f,v);V c=ENV->at(az-floorf(az),v,blur*ENV->w[0]/(2*M_PI))*envMul;return mixv(top,c,edge);}
static inline void onb(V n,V&t,V&b){float s=copysignf(1.f,n.z),a=-1/(s+n.z),c=n.x*n.y*a;t=V(1+s*n.x*n.x*a,s*c,-s*n.x);b=V(c,s+n.y*n.y*a,-n.y);}
static inline float ggxD(float nh,float a){float a2=a*a,d=nh*nh*(a2-1)+1;return a2/(M_PI*d*d);}
static inline float g1(float nx,float a){float a2=a*a;return 2*nx/(nx+sqrtf(a2+(1-a2)*nx*nx));}
static inline V fres(V f0,float c){float k=powf(1-clampf(c,0,1),5);return f0+(V(1)-f0)*k;}
struct Sh{V p,n,ng,alb;float a;V f0;float pd;V em;float lodw;};
static inline V vndf(V wo,float a,float r1,float r2){V vh=norm(V(a*wo.x,a*wo.y,wo.z));float l=vh.x*vh.x+vh.y*vh.y;V T1=l>0?V(-vh.y,vh.x,0)*(1/sqrtf(l)):V(1,0,0),T2=cross(vh,T1);float r=sqrtf(r1),ph=2*M_PI*r2,t1=r*cosf(ph),t2=r*sinf(ph),s=.5f*(1+vh.z);t2=(1-s)*sqrtf(max(0.f,1-t1*t1))+s*t2;V nh=T1*t1+T2*t2+vh*sqrtf(max(0.f,1-t1*t1-t2*t2));return norm(V(a*nh.x,a*nh.y,max(1e-6f,nh.z)));}
V evalB(const Sh&s,V wo,V wi,float&pdf){float no=max(1e-4f,dot(s.n,wo)),ni=dot(s.n,wi);pdf=0;if(ni<=0)return V(0);V h=norm(wo+wi);float nh=dot(s.n,h),vh=max(0.f,dot(wo,h));V F=fres(s.f0,vh);float D=ggxD(nh,s.a),G=g1(no,s.a)*g1(ni,s.a);V sp=F*(D*G/(4*no*ni));V df=s.alb*(1-mx(fres(s.f0,no)))*(1/M_PI);pdf=s.pd*ni/M_PI+(1-s.pd)*g1(no,s.a)*D/(4*no);return (sp+df)*ni;}
void shade(const Hit&h,V o,V d,float cone,Sh&s,int&matOut){const Inst&I=IN[h.inst];const Tri&T=MS[I.mesh].t[h.tri];const Mat&m=MT[T.mat];matOut=T.mat;s.p=o+d*h.t;float w=1-h.u-h.v;V n=T.n0*w+T.n1*h.u+T.n2*h.v;n=V(I.inv[0]*n.x+I.inv[4]*n.y+I.inv[8]*n.z,I.inv[1]*n.x+I.inv[5]*n.y+I.inv[9]*n.z,I.inv[2]*n.x+I.inv[6]*n.y+I.inv[10]*n.z);n=norm(n);V g=T.ng;g=norm(V(I.inv[0]*g.x+I.inv[4]*g.y+I.inv[8]*g.z,I.inv[1]*g.x+I.inv[5]*g.y+I.inv[9]*g.z,I.inv[2]*g.x+I.inv[6]*g.y+I.inv[10]*g.z));if(dot(g,d)>0)g=-g;if(dot(n,g)<0)n=-n;
 float u=T.uv[0]*w+T.uv[2]*h.u+T.uv[4]*h.v,v=T.uv[1]*w+T.uv[3]*h.u+T.uv[5]*h.v;float foot=cone/max(.12f,fabsf(dot(n,d)));
 // uv size per metre from the triangle
 float du=fabsf(T.uv[2]-T.uv[0])+fabsf(T.uv[4]-T.uv[0]),el=len(T.e1)+len(T.e2);float upm=el>0?du/el*1.4f:0;
 V c=m.alb;float r=m.rough,met=m.metal;V em=m.em;
 if(m.tex>=0)c=c*TX[m.tex].at(u,v,foot*upm*TX[m.tex].w[0]);
 if(m.etex>=0)em=em*TX[m.etex].at(u,v,foot*upm*TX[m.etex].w[0]);
 if(m.btex>=0){const Tex&B=TX[m.btex];float e=max(1.f/B.w[0],foot*upm*.5f),tx=foot*upm*B.w[0];float a=B.at(u,v,tx).x;float bx=(B.at(u+e,v,tx).x-a)/e*upm,by=(B.at(u,v+e,tx).x-a)/e*upm;V t,b;t=norm(T.e1);t=norm(xv(I.m,V(1,0,0)));b=norm(xv(I.m,V(0,0,1)));n=norm(n-(t*bx+b*by)*m.bump);}
 if(m.kind==1){ // wet asphalt: world space
  float x=s.p.x,z=s.p.z;const Tex&G=TX[texGrain],&P=TX[texPud];float pu=P.at(x*m.p0+.37f,z*m.p0+.11f,foot*m.p0*P.w[0]).x;float p2=P.at(x*m.p0*4.7f+.71f,z*m.p0*4.7f+.43f,foot*m.p0*4.7f*P.w[0]).x;float gg=G.at(x*m.p1*.5f,z*m.p1*.5f,foot*m.p1*.5f*G.w[0]).x;pu=pu*.55f+p2*.33f+(1-gg)*.16f;float wet=.80f+.20f*sst(.60f-.34f*wetness,.74f-.22f*wetness,pu);
  float gs=m.p1,tx=foot*gs*G.w[0],e=max(1.2f/G.w[0],foot*gs*.6f);float g0=G.at(x*gs,z*gs,tx).x,gx=(G.at(x*gs+e,z*gs,tx).x-g0)/e*gs,gz=(G.at(x*gs,z*gs+e,tx).x-g0)/e*gs;
  float k=(1-wet)*(1-wet)*m.bump*1.5f+m.bump*.02f;float rp=.0016f;V nn=norm(V(-gx*k,1,-gz*k));nn.x+=rp*(sinf(x*61+timeS*2.1f+sinf(z*23)*2)+sinf(z*83-x*37+timeS*1.7f));nn.z+=rp*(cosf(z*71-timeS*1.9f+sinf(x*31)*2)+sinf(x*97+z*41-timeS*2.3f));n=norm(nn);c=c*(.55f+.9f*g0)*(1-.45f*wet);r=mixv(V(r),V(.075f),powf(wet,.7f)).x;float var=clampf(foot*30,0,1);r=r+(1-wet)*.10f*var;met=0;}
 if(m.kind==2){ // circuit board: traces, light trails and their baked glow
  float U=s.p.x/bS+.5f,W_=s.p.z/bS+.5f;float tx=foot/bS;float a=TX[bT[0]].at(U,W_,tx*TX[bT[0]].w[0]).x;V k=TX[bT[1]].at(U,W_,tx*TX[bT[1]].w[0]);V ar=TX[bT[2]].bil(0,U,W_);V gl=TX[bT[3]].at(U,W_,1);
  V sm(.0035f,.012f,.016f),cu(.012f,.045f,.050f),sk(.42f,.46f,.44f);c=a<.5f?mixv(sm,cu,a*2):mixv(cu,sk,a*2-1);r=.16f+.16f*a;float e=max(1.f/TX[bT[0]].w[0],tx);float hx=TX[bT[0]].at(U+e,W_,tx*TX[bT[0]].w[0]).x-a,hz=TX[bT[0]].at(U,W_+e,tx*TX[bT[0]].w[0]).x-a;n=norm(V(-hx*m.bump,1,-hz*m.bump));
  const Tex&S=TX[bT[4]];float arc=ar.x*100,lane=ar.y;float ft=foot*.012f*S.w[0];float w1=S.at(arc*.012f-timeS*.55f,lane,ft).x,w2=S.at(-arc*.012f-timeS*.42f,lane+.37f,ft).x,w3=S.at(arc*.016f-timeS*.30f,lane+.11f,ft).x;
  em=V(.60f,.90f,1.05f)*(k.x*(.07f+3.8f*w1))+V(1.10f,.050f,.030f)*(k.y*(.10f+3.4f*w2))+V(1.05f,.27f,.035f)*(k.z*(.16f+1.7f*w3));em=em*m.p0+gl*(c+V(.02f))*m.p1;}
 s.ng=g;if(dot(n,-d)<.02f)n=norm(n+(-d)*(.04f-dot(n,-d)));s.n=n;s.a=max(.0016f,r*r);s.f0=mixv(V(m.f0),c,met);s.alb=c*(1-met);s.em=em;float ps=lum(fres(s.f0,dot(n,-d))),pd=lum(s.alb)*(1-ps);s.pd=met>.99f?0:clampf(pd/(pd+ps+1e-6f),.08f,.92f);if(lum(s.alb)<1e-4f)s.pd=0;}
int hitLight(V o,V d,float&t,float&a,float&b,bool fl){int r=-1;for(int i=0;i<(int)LT.size();i++){Light&l=LT[i];if(fl&&(l.vis&4))continue;float dn=dot(d,l.n);if(dn>=0&&!(l.vis&2))continue;if(fabsf(dn)<1e-7f)continue;float q=dot(l.c-o,l.n)/dn;if(q<1e-5f||q>=t)continue;V p=o+d*q-l.c;float x=dot(p,l.u)/dot(l.u,l.u),y=dot(p,l.v)/dot(l.v,l.v);if(fabsf(x)<=1&&fabsf(y)<=1){t=q;r=i;a=x*.5f+.5f;b=.5f-y*.5f;}}return r;}
static inline V lem(const Light&l,float a,float b,float tx){return l.tex<0?l.e:l.e*TX[l.tex].at(a,b,tx);}
int NB=4;
struct Px{V dif,emi,alb,n;float z;};
Px path(V o,V d,float spread,Rng&g,float*q,int cam){Px P;P.dif=V(0);P.emi=V(0);P.alb=V(0);P.n=V(0);P.z=1e4f;V thr(1);float cone=0,pdfB=0;V L(0);bool prim=true,fl=false;float totLp=0;for(auto&l:LT)totLp+=l.pw;
 for(int b=0;b<=NB;b++){Hit h;h.t=1e9f;h.tri=-1;float t=1e9f,la,lb;bool hs=isect(o,d,1e-5f,h,false);if(hs)t=h.t;float tl=t;int li=hitLight(o,d,tl,la,lb,fl);if(li>=0&&prim&&!(LT[li].vis&1)){li=-1; /* invisible to camera */}
  float dist=li>=0?tl:t;
  if(fogD>0){ // thin ground fog as in-scattered ambient
   float l=min(dist,60.f);float y0=o.y,y1=o.y+d.y*l;float dn=fabsf(y1-y0)<1e-4f?expf(-max(y0,0.f)/fogH):fogH*(expf(-max(y0,0.f)/fogH)-expf(-max(y1,0.f)/fogH))/(y1-y0);float tr=expf(-fogD*l*max(dn,0.f));V f=thr*fogC*(1-tr);if(prim)P.emi=P.emi+f;else L=L+f;thr=thr*tr;}
  if(li>=0){Light&l=LT[li];V e=lem(l,la,lb,l.tex<0?0:(cone+spread*tl)*TX[l.tex].w[0]/(2*len(l.u)));float w=1;if(!prim&&pdfB>0){float pl=(l.pw/totLp)*tl*tl/(l.area*max(1e-4f,fabsf(dot(d,l.n))));w=pdfB/(pdfB+pl);}if(prim){P.emi=P.emi+thr*e;P.z=tl;P.n=l.n;P.alb=V(1);}else L=L+thr*e*w;break;}
  if(!hs){V e=env(d,(prim?0:spread*1.2f));if(prim)P.emi=P.emi+thr*e;else L=L+thr*e;break;}
  cone+=spread*h.t;Sh s;int mi;shade(h,o,d,cone,s,mi);fl=MT[mi].kind==1;V wo=-d;
  if(prim){P.z=h.t;P.n=s.n;P.alb=s.alb+s.f0*.5f;P.emi=P.emi+thr*s.em;}else L=L+thr*s.em;
  if(b==NB)break;
  // next event estimation
  if(!LT.empty()){int ns=prim?2:1;for(int k=0;k<ns;k++){float r=(prim?fmodf(q[8]+k*.5f,1.f):g.f())*totLp;int i=0;while(i<(int)LT.size()-1&&r>=LT[i].pw){r-=LT[i].pw;i++;}Light&l=LT[i];if(fl&&(l.vis&4))continue;float a=prim?fmodf(q[4]+k*.7548f,1.f):g.f(),c=prim?fmodf(q[5]+k*.5698f,1.f):g.f();V p=l.c+l.u*(2*a-1)+l.v*(1-2*c);V w=p-s.p;float D2=dot(w,w),D=sqrtf(D2);w=w*(1/D);float cl=-dot(w,l.n);if(l.vis&2)cl=fabsf(cl);if(cl>1e-4f&&dot(w,s.ng)>0){float pb;V f=evalB(s,wo,w,pb);if(mx(f)>0){Hit z;z.t=D-1e-4f;z.tri=-1;if(!isect(s.p+s.ng*2e-5f,w,1e-5f,z,true)){float pl=(l.pw/totLp)*D2/(l.area*cl);V e=lem(l,a,c,l.tex<0?0:TX[l.tex].w[0]/24.f);V cc=thr*f*e*(1/(pl+pb)/ns);float m=mx(cc);float cp=prim?60.f:12.f;if(m>cp)cc=cc*(cp/m);L=L+cc;}}}}}
  V t1,t2;onb(s.n,t1,t2);V lo(dot(wo,t1),dot(wo,t2),max(1e-4f,dot(wo,s.n)));float r0=prim?q[9]:g.f(),r1=prim?q[6]:g.f(),r2=prim?q[7]:g.f();V wi;bool spec=r0>=s.pd;
  if(spec){V hh=vndf(lo,s.a,r1,r2);V l=hh*(2*dot(lo,hh))-lo;if(l.z<=1e-5f)break;wi=t1*l.x+t2*l.y+s.n*l.z;}else{float r=sqrtf(r1),ph=2*M_PI*r2;wi=t1*(r*cosf(ph))+t2*(r*sinf(ph))+s.n*sqrtf(max(0.f,1-r1));}
  if(dot(wi,s.ng)<=0)break;float pb;V f=evalB(s,wo,wi,pb);if(pb<=0||mx(f)<=0)break;thr=thr*f*(1/pb);float m=mx(thr);if(b>=1){float rr=min(.95f,m);if(g.f()>rr)break;thr=thr*(1/rr);}
  spread=max(spread,spec?s.a*.9f:.45f);pdfB=pb;o=s.p+s.ng*2e-5f;d=wi;prim=false;}
 float m=mx(L);if(m>9)L=L*(9/m);P.dif=L;return P;}
int main(int c,char**v){ // pt scene.txt out.bin   (scene.txt: whitespace separated commands)
 FILE*f=fopen(v[1],"r");if(!f)return 1;char k[64];int W=640,H=360,spp=16;V eye,at;float fov=30,foc=1,ap=0,sx=0,sy=0;string out;int nf=0;
 auto rv=[&](V&a){if(fscanf(f,"%f%f%f",&a.x,&a.y,&a.z)!=3)exit(2);};auto rf=[&](float&a){if(fscanf(f,"%f",&a)!=1)exit(2);};auto ri=[&](int&a){if(fscanf(f,"%d",&a)!=1)exit(2);};
 while(fscanf(f,"%63s",k)==1){string s=k;
  if(s=="size"){ri(W);ri(H);ri(spp);}else if(s=="bounces")ri(NB);
  else if(s=="tex"){char p[256];if(fscanf(f,"%255s",p)!=1)return 2;TX.emplace_back();TX.back().load(p);}
  else if(s=="mat"){Mat m;rv(m.alb);rf(m.rough);rf(m.metal);rf(m.f0);rv(m.em);ri(m.tex);ri(m.etex);ri(m.btex);rf(m.bump);ri(m.kind);rf(m.p0);rf(m.p1);MT.push_back(m);}
  else if(s=="mesh"){char p[256];if(fscanf(f,"%255s",p)!=1)return 2;FILE*g=fopen(p,"rb");int n;if(!g||fread(&n,4,1,g)!=1)return 2;MS.emplace_back();Mesh&M=MS.back();M.t.resize(n);vector<float>b((size_t)n*25);if(fread(b.data(),4,b.size(),g)!=b.size())return 2;fclose(g);for(int i=0;i<n;i++){float*q=&b[(size_t)i*25];Tri&t=M.t[i];V p0(q[0],q[1],q[2]),p1(q[3],q[4],q[5]),p2(q[6],q[7],q[8]);t.a=p0;t.e1=p1-p0;t.e2=p2-p0;t.n0=V(q[9],q[10],q[11]);t.n1=V(q[12],q[13],q[14]);t.n2=V(q[15],q[16],q[17]);memcpy(t.uv,q+18,24);t.mat=(int)q[24];t.ng=norm(cross(t.e1,t.e2));}Bld B(M);B.go();}
  else if(s=="env"){char p[256];if(fscanf(f,"%255s",p)!=1)return 2;ENV=new Tex;ENV->load(p);rv(envMul);rf(envLo);rf(envHi);}
  else if(s=="envrot")rf(envRot);else if(s=="zen")rv(zen);else if(s=="grain")ri(texGrain);else if(s=="pud")ri(texPud);else if(s=="board"){for(int i=0;i<5;i++)ri(bT[i]);rf(bS);}else if(s=="retex"){int i;char p[256];ri(i);if(fscanf(f,"%255s",p)!=1)return 2;TX[i]=Tex();TX[i].load(p);}
  else if(s=="fog"){rv(fogC);rf(fogD);rf(fogH);}else if(s=="wet")rf(wetness);else if(s=="time")rf(timeS);
  else if(s=="clear"){IN.clear();LT.clear();}
  else if(s=="matset"){int i;ri(i);Mat&m=MT[i];rv(m.alb);rf(m.rough);rv(m.em);}
  else if(s=="inst"){Inst I;ri(I.mesh);for(int i=0;i<12;i++)rf(I.m[i]);float*m=I.m;float a=m[0],b=m[1],c_=m[2],d=m[4],e=m[5],g=m[6],h=m[8],i=m[9],j=m[10];float D=a*(e*j-g*i)-b*(d*j-g*h)+c_*(d*i-e*h);D=1/D;float*n=I.inv;n[0]=(e*j-g*i)*D;n[1]=(c_*i-b*j)*D;n[2]=(b*g-c_*e)*D;n[4]=(g*h-d*j)*D;n[5]=(a*j-c_*h)*D;n[6]=(c_*d-a*g)*D;n[8]=(d*i-e*h)*D;n[9]=(b*h-a*i)*D;n[10]=(a*e-b*d)*D;V t(m[3],m[7],m[11]);n[3]=n[7]=n[11]=0;V q=xv(n,t);n[3]=-q.x;n[7]=-q.y;n[11]=-q.z;Box B;Mesh&M=MS[I.mesh];for(int z=0;z<8;z++)B.g(xp(m,V(z&1?M.lo.x:M.hi.x,z&2?M.lo.y:M.hi.y,z&4?M.lo.z:M.hi.z)));I.lo=B.a-V(1e-5f);I.hi=B.b+V(1e-5f);IN.push_back(I);}
  else if(s=="light"){Light l;rv(l.c);rv(l.u);rv(l.v);rv(l.e);ri(l.tex);ri(l.vis);l.n=norm(cross(l.u,l.v));l.area=4*len(l.u)*len(l.v);V e=l.e;if(l.tex>=0){Tex&T=TX[l.tex];e=e*T.bil((int)T.m.size()-1,.5f,.5f);}l.pw=lum(e)*l.area+1e-9f;LT.push_back(l);}
  else if(s=="cam"){rv(eye);rv(at);rf(fov);rf(foc);rf(ap);rf(sx);rf(sy);}
  else if(s=="render"){char p[256];if(fscanf(f,"%255s",p)!=1)return 2;double t0=omp_get_wtime();
   V z=norm(eye-at),x=norm(cross(V(0,1,0),z)),y=cross(z,x);float th=tanf(fov*M_PI/360);float pxs=2*th/H;vector<float>B((size_t)W*H*13);
   #pragma omp parallel for schedule(dynamic,1)
   for(int by=0;by<(H+15)/16;by++)for(int bx=0;bx<(W+15)/16;bx++)for(int j=by*16;j<min(H,by*16+16);j++)for(int i=bx*16;i<min(W,bx*16+16);i++){Rng g(hsh(i*7919+j*104729+nf*15485863));float off[10];for(float&o:off)o=g.f();Px A;A.dif=A.emi=A.alb=A.n=V(0);float zs=0;float m2=0;
     for(int s=0;s<spp;s++){float q[10];static const float al[10]={.7548776662f,.5698402910f,.8191725134f,.6710436067f,.5497004779f,.8566748838f,.7338918566f,.6287067210f,.5385972572f,.8812714616f};for(int a=0;a<10;a++){float t=off[a]+al[a]*s;q[a]=t-floorf(t);}
      // tent-ish pixel filter
      float fx=q[0]*1.3f-.15f,fy=q[1]*1.3f-.15f;float X=((i+fx)/W*2-1)*th*W/H+sx*th*2*W/H,Y=(1-(j+fy)/H*2)*th+sy*th*2;V dir=norm(x*X+y*Y-z);V o=eye;if(ap>0){float r=sqrtf(q[2])*ap,a=2*M_PI*q[3];float tf=foc/dot(dir,-z);V p=eye+dir*tf;o=eye+x*(r*cosf(a))+y*(r*sinf(a));dir=norm(p-o);}
      Px P=path(o,dir,pxs,g,q,1);A.dif=A.dif+P.dif;A.emi=A.emi+P.emi;A.alb=A.alb+P.alb;A.n=A.n+P.n;zs+=1/P.z;m2+=lum(P.dif)*lum(P.dif);}
     float k=1.f/spp;float*b=&B[((size_t)j*W+i)*13];V e=A.dif*k;b[0]=e.x;b[1]=e.y;b[2]=e.z;e=A.emi*k;b[3]=e.x;b[4]=e.y;b[5]=e.z;e=A.alb*k;b[6]=e.x;b[7]=e.y;b[8]=e.z;V n=A.n*k;b[9]=n.x;b[10]=n.y;b[11]=n.z;b[12]=zs*k;}
   // edge-aware a-trous on the demodulated light
   int N=W*H;vector<V>C(N),D(N);vector<float>var(N);
   #pragma omp parallel for
   for(int i=0;i<N;i++){float*b=&B[(size_t)i*13];C[i]=V(b[0]/(b[6]+.02f),b[1]/(b[7]+.02f),b[2]/(b[8]+.02f));}
   auto L=[&](V a){return lum(a);};
   #pragma omp parallel for
   for(int j=0;j<H;j++)for(int i=0;i<W;i++){float a[8];int n=0;for(int y=max(0,j-1);y<=min(H-1,j+1);y++)for(int x=max(0,i-1);x<=min(W-1,i+1);x++)if(x!=i||y!=j)a[n++]=lum(C[y*W+x]);sort(a,a+n);float lim=a[max(0,n-3)]*1.5f+.002f,l=lum(C[j*W+i]);D[j*W+i]=l>lim?C[j*W+i]*(lim/l):C[j*W+i];}
   swap(C,D);
   #pragma omp parallel for
   for(int j=0;j<H;j++)for(int i=0;i<W;i++){float m=0,q=0,w=0;for(int y=max(0,j-3);y<=min(H-1,j+3);y++)for(int x=max(0,i-3);x<=min(W-1,i+3);x++){float l=log1pf(4*L(C[y*W+x]));m+=l;q+=l*l;w++;}m/=w;var[j*W+i]=max(0.f,q/w-m*m);}
   float str=getenv("DN")?atof(getenv("DN")):1.f;int lev=getenv("LV")?atoi(getenv("LV")):4;
   for(int l=0;l<lev;l++){int st=1<<l;
    #pragma omp parallel for schedule(dynamic,8)
    for(int j=0;j<H;j++)for(int i=0;i<W;i++){int I=j*W+i;float*b=&B[(size_t)I*13];V c0=C[I];float l0=log1pf(4*L(c0)),sg=(1.6f*sqrtf(var[I])+.02f)*str/(1+l*.7f);V n0(b[9],b[10],b[11]);V sum=c0*.140625f*1.f;float ws=.140625f;static const float K[3]={.375f,.25f,.0625f};
      for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){if(!x&&!y)continue;int X=i+x*st,Y=j+y*st;if(X<0||Y<0||X>=W||Y>=H)continue;int J=Y*W+X;float*e=&B[(size_t)J*13];float dn=1-(n0.x*e[9]+n0.y*e[10]+n0.z*e[11])/max(1e-3f,sqrtf(dot(n0,n0)*(e[9]*e[9]+e[10]*e[10]+e[11]*e[11])));float dz=fabsf(b[12]-e[12])/(max(b[12],e[12])+1e-6f);float da=fabsf(b[6]-e[6])+fabsf(b[7]-e[7])+fabsf(b[8]-e[8]);da/=(b[6]+b[7]+b[8]+e[6]+e[7]+e[8])*.5f+.02f;float dl=fabsf(l0-log1pf(4*L(C[J])));float w=K[abs(x)]*K[abs(y)]*expf(-dn*60-dz/(.02f*st)*.6f-da*1.6f-dl/sg);sum=sum+C[J]*w;ws+=w;}
      D[I]=sum*(1/ws);}
    swap(C,D);}
   FILE*o=fopen(p,"wb");int hd[2]={W,H};fwrite(hd,4,2,o);vector<float>R((size_t)N*4);
   #pragma omp parallel for
   for(int i=0;i<N;i++){float*b=&B[(size_t)i*13];R[(size_t)i*4]=C[i].x*(b[6]+.02f)+b[3];R[(size_t)i*4+1]=C[i].y*(b[7]+.02f)+b[4];R[(size_t)i*4+2]=C[i].z*(b[8]+.02f)+b[5];R[(size_t)i*4+3]=b[12];}
   fwrite(R.data(),4,R.size(),o);fclose(o);nf++;fprintf(stderr,"%s %.1fs\n",p,omp_get_wtime()-t0);}
 }
 return 0;}
