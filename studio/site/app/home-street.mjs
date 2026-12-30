// 메인 첫 화면의 저녁 골목. 구조픽 시안을 불 켜진 가게로 세우고 그 사이를 천천히 걷는다.
// 외부 라이브러리 없이 WebGL2로 그린다. 젖은 바닥에 비친 가게는 바닥의 점마다 반사 방향을 구해 실제 시안 화면을 다시 읽어 그린다.
const W=3,H=W*854/1200,CY=.42+H/2,SW=3,SH=.7266,SY=CY+H/2+.42,BW=.50,BH=1.0,BY=4.02,D=4.35,YAW=.25,BACK=5.2,MAXN=14
const SKY=`
vec3 sky(vec3 r){float h=clamp(r.y,0.,1.);vec3 c=mix(vec3(.78,.42,.27),vec3(.42,.33,.42),smoothstep(0.,.055,h));c=mix(c,vec3(.115,.19,.40),smoothstep(.03,.20,h));c=mix(c,vec3(.022,.050,.135),smoothstep(.14,.60,h));return c*.66;}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.5+noise(p*2.03+7.1)*.27+noise(p*4.1+3.7)*.15+noise(p*8.3)*.08;}
`
const VS=`#version 300 es
in vec2 a;uniform vec3 C,U,V;uniform vec2 hs;uniform mat4 M;out vec3 P;out vec2 q;
void main(){q=a;P=C+U*(a.x*hs.x)+V*(a.y*hs.y);gl_Position=M*vec4(P,1.);}`
const FS=(HW,floor)=>`#version 300 es
#define FLOOR ${floor?1:0}
precision highp float;precision highp int;precision highp sampler2DArray;
in vec3 P;in vec2 q;out vec4 o;
vec4 pk(vec3 c,float a){return vec4(sqrt(clamp(c,0.,4.)*.25),a);} // 10비트에 담으려고 제곱근으로 줄여 적는다
uniform vec3 E,C,U,V;uniform vec2 hs;uniform int mode,me,lo,hi;uniform float t,lit,tint,kind,off;
uniform sampler2DArray win,sgn,bld;
uniform vec3 Lp[${MAXN}],Lu[${MAXN}],Ln[${MAXN}],Lc[${MAXN}],Bp[${MAXN}],Bc[${MAXN}];uniform vec4 Li[${MAXN}]; // Li: 층, 켜짐, 간판 켜짐, 옆. 가까운 순서로 줄 세워 lo~hi 만 본다
${SKY}
const float PI=3.14159;
vec3 fog(vec3 c,vec3 p){float d=length(p-E);vec3 r=(p-E)/d;float f=1.-exp(-pow(d*.043,2.1));return mix(c,sky(normalize(vec3(r.x,max(r.y,0.)*.8+.02,r.z)))*.86,clamp(f,0.,1.));}
vec3 lights(vec3 p,vec3 n,int skip){vec3 e=vec3(0);
 for(int i=lo;i<hi;i++){if(i==skip)continue;vec3 d=Lp[i]+Ln[i]*.1-p;float r2=dot(d,d);vec3 l=d*inversesqrt(r2);float a=max(dot(Ln[i],-l),0.),b=max(dot(n,l),0.);e+=Lc[i]*Li[i].y*(a*b*${(W*H).toFixed(2)}/(PI*r2+1.6));
  vec3 g=Bp[i]-p;float s2=dot(g,g);e+=Bc[i]*Li[i].z*max(dot(n,g*inversesqrt(s2))*.8+.2,0.)*.42/(s2+.22);}
 return e;}
#if FLOOR==1
// 바닥에 비친 가게. 가장 가까운 화면 하나를 고르고, 거칠수록 더 흐린 그림을 읽는다.
vec3 mirror(vec3 p,vec3 r,float rough,out float hit){vec3 c=vec3(0);hit=0.;float best=1e9,e=.01+rough*.16;
 for(int i=lo;i<hi;i++){float dn=dot(r,Ln[i]);if(dn<-.02){float k=dot(Lp[i]-p,Ln[i])/dn;if(k>0.&&k<best){vec3 h=p+r*k-Lp[i];vec2 uv=vec2(dot(h,Lu[i])/${(W/2).toFixed(3)},h.y/${(H/2).toFixed(3)});
   vec2 m=smoothstep(1.+e,1.-e,abs(uv));float w=m.x*m.y;if(w>.001){float lod=rough*(4.2+min(k*.35,1.6));c=mix(c,textureLod(win,vec3(uv*vec2(.5,-.5)+.5,Li[i].x),lod).rgb*Li[i].y*1.05,w);hit=max(hit,w);best=k;}
   vec2 sv=vec2(dot(h,Lu[i])/${(SW/2).toFixed(3)},(h.y-${(SY-CY).toFixed(3)})/${(SH/2).toFixed(3)});m=smoothstep(1.+e*3.,1.-e*3.,abs(sv));w=m.x*m.y;if(w>.001){vec4 s=textureLod(sgn,vec3(sv*vec2(.5,-.5)+.5,Li[i].x),rough*3.5);c+=s.rgb*Li[i].z*2.2*w;}}}
  if(r.z<-.02){float k=(Bp[i].z-p.z)/r.z;if(k>0.&&k<best){vec3 h=p+r*k-Bp[i];vec2 uv=vec2(h.x/${(BW/2).toFixed(3)},h.y/${(BH/2).toFixed(3)});vec2 m=smoothstep(1.+e*2.,1.-e*2.,abs(uv));float w=m.x*m.y;if(w>.001){vec4 s=textureLod(bld,vec3(uv*vec2(.5,-.5)+.5,Li[i].x),rough*3.);c=mix(c,s.rgb*Li[i].z*1.5,w*s.a);hit=max(hit,w);}}}
 }return c;}
#endif
void main(){
#if FLOOR==0
 if(mode==5){vec3 r=normalize(P-E);vec3 c=sky(r);float cl=fbm(r.xy/max(r.y+.18,.05)*vec2(.8,1.7)+t*.004);c+=vec3(.05,.045,.06)*smoothstep(.48,.86,cl)*smoothstep(.02,.3,r.y);o=pk(c,1.);return;}
#else
 { // 비 갠 뒤의 보도블럭
  vec2 g=P.xz;float d=length(P-E),near=exp(-d*.13);
  vec2 z=g/vec2(.60,.30);z.x+=mod(floor(z.y),2.)*.5;vec2 id=floor(z),f=fract(z),fw=max(fwidth(g/vec2(.60,.30)),1e-4);
  vec2 jt=min(f,1.-f)*vec2(.60,.30);float aw=clamp(fw.y*.30,.0015,.05);float seam=(1.-smoothstep(.006,.006+aw,min(jt.x,jt.y)))*clamp(1.25-fw.y*1.6,0.,1.);
  vec2 tl=(vec2(hash(id),hash(id+17.3))-.5);float pn=fbm(g*vec2(.55,.34)+11.);float pud=smoothstep(.50,.63,pn);pud=max(pud,smoothstep(.20,.04,abs(abs(P.x)-${(HW-.5).toFixed(2)}))*.8);
  float gr=noise(g*58.),gr2=noise(g*19.+5.);
  float rough=mix(.40+.34*hash(id+5.1)+.10*gr2,.07,pud);
  vec2 rip=tl*vec2(.030,.042)*(1.-pud*.92)+vec2(noise(g*6.+t*.35)-.5,noise(g*6.+31.-t*.3)-.5)*.007*pud+vec2(gr-.5,gr2-.5)*vec2(.014,.026)*(1.-pud)*near;
  vec3 n=normalize(vec3(rip.x,1.,rip.y)),v=normalize(E-P);vec3 r=reflect(-v,n);r.y=abs(r.y);
  float hit;vec3 m=mirror(P,r,rough,hit);
  float k=(${HW.toFixed(2)}-abs(P.x)*sign(r.x*P.x+1e-5))/max(abs(r.x),1e-3),wy=P.y+r.y*k;vec3 sk=sky(r)*smoothstep(3.-rough*4.,8.+rough*8.,wy)*.8+vec3(.006,.008,.014);
  m=mix(sk,m,hit);
  float fr=.045+.955*pow(clamp(1.-dot(n,v),0.,1.),5.);float spec=mix(fr*.85+.10,fr*.9+.34,pud);
  vec3 alb=vec3(.062,.064,.070)*(.60+.55*hash(id+2.7))*(.75+.35*gr*near+.25*gr2)*mix(1.,.40,pud);
  vec3 c=alb*(lights(P,vec3(0,1,0),-1)*1.5+vec3(.10,.15,.28))+m*spec*(1.-seam*(1.-pud*.75)*.5);c*=1.-seam*(1.-pud*.6)*.32;
  float curb=smoothstep(.03,.0,abs(abs(P.x)-${(HW-.31).toFixed(2)}));c*=1.-curb*.6;
  o=pk(fog(c,P),1.);}
#endif
#if FLOOR==0
 vec3 N=normalize(cross(U,V));
 if(mode==1){ // 가게 창 = 시안 화면
  vec2 uv=q*vec2(.5,-.5)+.5;vec3 c=texture(win,vec3(uv,float(me))).rgb;vec2 px=hs*(1.-abs(q));float ed=smoothstep(0.,.10,min(px.x,px.y));
  vec3 dark=vec3(.012,.016,.026)+lights(P,N,me)*.02;c=mix(dark,c*(.86+.06*ed),lit);
  vec3 v=normalize(E-P),r=reflect(-v,N);c+=sky(vec3(r.x,abs(r.y),r.z))*.05*(1.-lit*.75);
  o=pk(fog(c,P),.334);return;} // 알파는 번짐의 세기. 창 속 글자는 또렷하게 둔다
 if(mode==2){vec4 s=texture(sgn,vec3(q*vec2(.5,-.5)+.5,float(me)));vec3 c=s.rgb/max(s.a,.004)*lit*1.9+vec3(.03)*(1.-lit);o=vec4(pk(fog(c,P),1.).rgb*s.a,s.a);return;}
 if(mode==3){vec4 s=texture(bld,vec3(q*vec2(.5,-.5)+.5,float(me)));vec3 c=mix(s.rgb*(vec3(.05)+lights(P,N,me)*.25),s.rgb*1.35,lit);o=vec4(pk(fog(c,P),1.).rgb*s.a,s.a);return;}
 vec2 w=q*hs; // 벽면(미터). w.y=0 이 판 가운데
 vec2 b=vec2(w.x,P.y);vec3 alb;float mo=0.;
 if(mode==6){alb=vec3(.030,.031,.034);}
 else if(kind<.5){float sc=1.;vec2 z=b/vec2(.205,.066);z.x+=step(1.,mod(z.y,2.))*.5;vec2 f=fract(z),fw=fwidth(z);vec2 j=smoothstep(vec2(.06,.14)+fw,vec2(.02,.05),min(f,1.-f)*vec2(1.,1.));float fade=clamp(1.2-max(fw.x,fw.y)*1.6,0.,1.);mo=max(j.x,j.y)*fade;float br=hash(floor(z)+tint*7.);alb=mix(vec3(.135,.085,.070),vec3(.200,.122,.096),br)*(.8+.35*tint)*(.75+.5*fbm(b*2.3));alb=mix(alb,vec3(.115,.10,.09),mo*.55);}
 else if(kind<1.5){float f=fbm(b*1.7+tint*9.);alb=mix(vec3(.15,.155,.165),vec3(.23,.235,.24),f);vec2 z=b/vec2(1.45,1.2);vec2 f2=min(fract(z),1.-fract(z))*vec2(1.45,1.2);mo=smoothstep(.014,.004,min(f2.x,f2.y));alb*=1.-mo*.6;}
 else if(kind<2.5){float x=b.x/.12;float s=abs(fract(x)-.5)*2.;float fd=clamp(1.3-fwidth(x)*2.,0.,1.);alb=vec3(.085,.09,.10)*(1.-.55*fd*smoothstep(.55,.95,s));}
 else{float f=fbm(b*3.+tint*5.);alb=mix(vec3(.30,.285,.26),vec3(.36,.345,.32),f);}
 vec3 e=lights(P,N,me)+vec3(.060,.095,.19)*(.45+.55*clamp(P.y/7.,0.,1.));
 // 제 창에서 새어 나온 빛과 처마 밑 조명
 if(mode==0&&off>.5){o=pk(fog(alb*e*(1.-mo*.25),P),1.);return;}
 if(mode==0){vec2 dq=max(abs(vec2(w.x,P.y-${CY.toFixed(3)}))-vec2(${(W/2).toFixed(3)},${(H/2).toFixed(3)}),0.);e+=Lc[me]*Li[me].y*exp(-length(dq)*3.6)*.30;
  for(int k=0;k<3;k++){vec2 d=vec2(w.x-float(k-1)*1.12,4.35-P.y);if(d.y>0.){float a=d.x/(d.y+.12);e+=vec3(1.,.76,.52)*Li[me].z*exp(-a*a*4.2)*.80/(d.y*d.y*1.2+.42);}}
  float base=smoothstep(.0,.34,P.y);alb*=mix(.45,1.,base);float slab=smoothstep(.03,.0,abs(P.y-4.5));e*=1.-slab*.6;
  // 위층 창
  vec2 uw=vec2(abs(w.x)-1.02,P.y-5.75);vec2 fr=abs(uw)-vec2(.52,.62);float in1=smoothstep(.01,-.01,max(fr.x,fr.y));float bar=smoothstep(.02,.008,min(abs(uw.x),abs(uw.y-.18)));float on2=step(.55,fract(tint*7.31+step(0.,w.x)*.47));vec3 gl=mix(vec3(.03,.05,.095),vec3(1.,.63,.34)*(.34+.30*smoothstep(.6,-.6,uw.y))*(.75+.25*step(.18,abs(uw.x)-.1)),on2);
  vec3 c0=alb*e*(1.-mo*.25);c0=mix(c0,gl*(1.-bar*.85),in1);o=pk(fog(c0,P),1.);return;}
 o=pk(fog(alb*e,P),1.);
#endif
}`
const QV=`#version 300 es
in vec2 a;out vec2 u;void main(){u=a*.5+.5;gl_Position=vec4(a,0,1);}`
const DOWN=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D s;uniform vec2 px;uniform float th;
vec3 g(vec2 p){vec4 c=texture(s,p);return th>0.?c.rgb*c.rgb*4.*c.a*c.a:c.rgb;}
void main(){vec3 c=g(u)*4.;c+=g(u-px)+g(u+px)+g(u+vec2(px.x,-px.y))+g(u-vec2(px.x,-px.y));c/=8.;if(any(isnan(c))||any(isinf(c)))c=vec3(0);if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.4,th*1.5,l);}o=vec4(min(c,vec3(6.)),1);}`
const UP=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D s;uniform vec2 px;
void main(){vec3 c=texture(s,u+vec2(-px.x*2.,0)).rgb+texture(s,u+vec2(px.x*2.,0)).rgb+texture(s,u+vec2(0,px.y*2.)).rgb+texture(s,u-vec2(0,px.y*2.)).rgb;c+=(texture(s,u+px).rgb+texture(s,u-px).rgb+texture(s,u+vec2(px.x,-px.y)).rgb+texture(s,u-vec2(px.x,-px.y)).rgb)*2.;o=vec4(c/12.,1);}`
const FIN=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D s,b;uniform float t,shade;
vec3 tone(vec3 c){vec3 h=max(c-.72,0.);return min(c,.72)+.28*(1.-exp(-h*2.1));}
vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
void main(){vec3 c=texture(s,u).rgb;c=c*c*4.+texture(b,u).rgb*.13;c*=1.16;c=max(c-.004,0.);float top=smoothstep(.42,1.,u.y);c*=1.-shade*top*.62;vec2 v=u-.5;c*=1.-dot(v,v)*.42;c=enc(tone(c));
 float n=fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5453);o=vec4(c+(n-.5)*.014,1);}`
const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,mix=(a,b,k)=>a+(b-a)*k,mod=(a,n)=>((a%n)+n)%n
const lin=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)

/** shops: [{sign,trade,src,board:[글자색,굵기],blade:[바탕,글자],kind}] */
export async function street(canvas,shops,opt={}){
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!opt.keep});if(!gl)return null
 const N=shops.length,L=N*D/2,small=opt.small,hdr=gl.getExtension('EXT_color_buffer_float'),aniso=gl.getExtension('EXT_texture_filter_anisotropic')
 const par=gl.getExtension('KHR_parallel_shader_compile'),HW=small?2.2:3.05
 const begin=(v,f)=>{const p=gl.createProgram(),sh=[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].map(([k,s])=>{const h=gl.createShader(k);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);return h});gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);return {p,sh}}
 const wait=async({p,sh})=>{if(par)while(!gl.getProgramParameter(p,par.COMPLETION_STATUS_KHR))await new Promise(r=>setTimeout(r,30));if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(sh.map(h=>gl.getShaderInfoLog(h)).join('')+gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name.replace('[0]','');u[n]=gl.getUniformLocation(p,n)}return {p,u}}
 let main,ground,down,up,fin;try{[main,ground,down,up,fin]=await Promise.all([begin(VS,FS(HW,false)),begin(VS,FS(HW,true)),begin(QV,DOWN),begin(QV,UP),begin(QV,FIN)].map(wait))}catch(e){console.warn(e);return null}
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
 // 그림: 가게 창, 간판, 돌출 간판. 마지막 한 층(N)은 손님이 적은 업종 자리다.
 const TW=small?640:1024,TH=Math.round(TW*854/1200)
 const arr=(unit,w,h)=>{const x=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D_ARRAY,x);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.floor(Math.log2(Math.max(w,h)))+1,gl.SRGB8_ALPHA8,w,h,N+1);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,v);if(aniso)gl.texParameterf(gl.TEXTURE_2D_ARRAY,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);return x}
 arr(0,TW,TH);arr(1,1024,248);arr(2,256,512)
 const put=(unit,layer,cv)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,unit>0);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,layer,cv.width,cv.height,1,gl.RGBA,gl.UNSIGNED_BYTE,cv)},mips=unit=>{gl.activeTexture(gl.TEXTURE0+unit);gl.generateMipmap(gl.TEXTURE_2D_ARRAY)}
 const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
 const F=opt.font||'Pretendard, sans-serif'
 function board(text,[color,weight=800,track=0]){const c=sheet(1024,248),x=c.getContext('2d');let s=132;x.textAlign='center';x.textBaseline='middle';const set=()=>{x.font=`${weight} ${s}px ${F}`;x.letterSpacing=track*s+'px'};set();while(x.measureText(text).width>900&&s>40){s-=4;set()}
  x.shadowColor=color;x.fillStyle=color;x.globalAlpha=.34;x.shadowBlur=34;x.fillText(text,512+track*s/2,130);x.globalAlpha=1;x.shadowBlur=0;x.fillText(text,512+track*s/2,130);return c}
 function blade(text,[bg,fg,round]){const c=sheet(256,512),x=c.getContext('2d'),m=8;x.fillStyle=bg;x.beginPath();x.roundRect(m,m,256-m*2,512-m*2,round??18);x.fill();const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#ffffff2e');g.addColorStop(.5,'#ffffff00');g.addColorStop(1,'#00000026');x.fillStyle=g;x.fill()
  const ch=[...text.replace(/\s/g,'')].slice(0,6),s=Math.min(158,430/ch.length);x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';x.font=`800 ${s*.94}px ${F}`;ch.forEach((k,i)=>x.fillText(k,128,262+(i-(ch.length-1)/2)*s));return c}
 const rgb=h=>[1,3,5].map(i=>lin(parseInt(h.slice(i,i+2),16)/255))
 const S=shops.map((x,i)=>({...x,i,layer:i,side:i%2?-1:1,s:i*D/2,avg:[.2,.2,.2],on:0,sign:0,b:1,want:0,at:0,kind:x.kind??i%4,name:x.sign}))
 for(const x of S){put(1,x.i,board(x.name,x.board));put(2,x.i,blade(x.trade,x.blade));x.bc=rgb(x.blade[0])}
 mips(1);mips(2)
 const average=cv=>{const c=sheet(8,6),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(cv,0,0,8,6);const d=x.getImageData(0,0,8,6).data,a=[0,0,0];for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)a[k]+=lin(d[i+k]/255)/48;return a}
 let clock=0,last=0,alive=true,play=true,shown=false
 const light=(x,delay=0)=>{x.want=1;x.at=clock+delay}
 // 크기 맞추기는 브라우저가 뒤에서 한다. 올릴 준비가 된 함수를 돌려준다.
 const load=async x=>{try{const r=await fetch(x.src);if(!r.ok)throw 0;const m=await createImageBitmap(await r.blob(),{resizeWidth:TW,resizeHeight:TH,resizeQuality:'high'});x.avg=average(m);return ()=>{put(0,x.layer,m);m.close()}}catch{return null}}
 // 화면 크기와 그림판
 let vw=0,vh=0,scale=1,ms,sceneT,sceneF,depth,color,chain=[];const PACK=[gl.RGB10_A2,gl.RGBA,gl.UNSIGNED_INT_2_10_10_10_REV],SOFT=hdr?[gl.R11F_G11F_B10F,gl.RGB,gl.HALF_FLOAT]:[gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE]
 const tex=(w,h,[fmt,form,typ])=>{const x=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,fmt,w,h,0,form,typ,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,x,0);return {x,f,w,h}}
 const drop=()=>{for(const c of [sceneT,...chain])if(c){gl.deleteTexture(c.x);gl.deleteFramebuffer(c.f)}if(ms){gl.deleteFramebuffer(ms);gl.deleteRenderbuffer(color);gl.deleteRenderbuffer(depth)}chain=[]}
 function size(){const r=canvas.getBoundingClientRect();if(!r.width)return;vw=r.width;vh=r.height;const w=Math.max(2,Math.round(vw*scale)),h=Math.max(2,Math.round(vh*scale));if(canvas.width===w&&canvas.height===h&&ms)return;canvas.width=w;canvas.height=h;drop()
  ms=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,ms);const n=Math.min(4,gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGB10_A2,gl.SAMPLES)[0]||0);color=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,color);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.RGB10_A2,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,color);depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
  sceneT=tex(w,h,PACK);let a=w,b=h;for(let i=0;i<6;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);chain.push(tex(a,b,SOFT))}}
 // 카메라. walk 는 걷는 위치, foc 은 한 가게 앞에 선 자세다.
 const PH=.55,cam={x:0,y:1.55,z:0,yaw:0,ox:0,oy:0,f:1};let walk=opt.start??0,speed=opt.still?0:opt.speed??.42,foc=null,k=0,dir=0,t0=0,from=null,px=0,py=0,tx=0,push=0,ready=null
 const base=()=>{const f=vw/vh<1?1/Math.tan(PH):1/Math.tan(.385);return {x:px*.34,y:1.55,z:-(walk+push),yaw:-px*.045,ox:0,oy:vw/vh<1?(opt.phoneY??-.36):(opt.pcY??-.41),f}}
 const geo=x=>{const rel=mod(x.s-(walk+push)+BACK,L)-BACK,s=walk+push+rel,c=Math.cos(YAW),n=Math.sin(YAW),dl=D*Math.tan(YAW),len=D/c,U=x.side>0?[n,0,c]:[n,0,-c],Nn=[x.side>0?-c:c,0,n],mx=x.side*(HW+dl/2);return {rel,U,N:Nn,len,mid:[mx,0,-(s+D/2)],far:[x.side*HW,0,-(s+D)]}}
 const add=(a,b,m)=>[a[0]+b[0]*m,a[1]+b[1]*m,a[2]+b[2]*m]
 function stand(x){const g=geo(x),r=opt.frame(vw,vh),f=vw/vh<1?1/Math.tan(PH):1/Math.tan(.385),w=r.w/vw*2,asp=vw/vh,dist=W*f/asp/w;const c=add(add(g.mid,g.N,.075),[0,1,0],CY),p=add(c,g.N,dist);
  return {x:p[0],y:1.55,z:p[2],yaw:Math.atan2(g.N[0],g.N[2]),ox:(r.x+r.w/2)/vw*2-1,oy:1-(r.y+r.w*H/W/2)/vh*2-(CY-1.55)*f/dist,f}}
 function matrix(c){const a=vw/vh,n=.12,F2=90,co=Math.cos(c.yaw),si=Math.sin(c.yaw);
  // 보기: 앞쪽은 -z, yaw>0 이면 왼쪽을 본다
  const V=[co,0,si,0, 0,1,0,0, -si,0,co,0, -(co*c.x-si*c.z),-c.y,-(si*c.x+co*c.z),1]
  const P=[c.f/a,0,0,0, 0,c.f,0,0, -c.ox,-c.oy,-(F2+n)/(F2-n),-1, 0,0,-2*F2*n/(F2-n),0],M=new Float32Array(16)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let q=0;q<4;q++)s+=P[q*4+j]*V[i*4+q];M[i*4+j]=s}return M}
 let M=null
 let u=null;const quad=(C,U,V,hx,hy)=>{gl.uniform3fv(u.C,C);gl.uniform3fv(u.U,U);gl.uniform3fv(u.V,V);gl.uniform2f(u.hs,hx,hy);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
 const Y=[0,1,0]
 function draw(){
  size();if(!vw)return;const b=base();if(from){const e=ease(k),a=from,z=foc?stand(foc):b;let dy=z.yaw-a.yaw;for(const q of ['x','y','z','ox','oy','f'])cam[q]=mix(a[q],z[q],e);cam.yaw=a.yaw+dy*e}else Object.assign(cam,b)
  M=matrix(cam);gl.bindFramebuffer(gl.FRAMEBUFFER,ms);gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  // 앞에서 뒤로 그려 가려진 곳은 계산하지 않고, 자리마다 가까운 가게의 빛만 더한다
  const G=S.map(x=>({x,g:geo(x)})).sort((a,z)=>a.g.rel-z.g.rel),pack=f=>{const a=new Float32Array(MAXN*3);G.forEach((o,i)=>a.set(f(o),i*3));return a},bp=({x,g})=>[g.far[0]-x.side*(BW/2+.12),BY,g.far[2]+.06]
  const V3={Lp:pack(({g})=>add(add(g.mid,g.N,.075),Y,CY)),Lu:pack(({g})=>g.U),Ln:pack(({g})=>g.N),Lc:pack(({x})=>x.avg.map(v=>v*2.6+.02)),Bc:pack(({x})=>x.bc),Bp:pack(bp)},li=new Float32Array(MAXN*4);G.forEach(({x},i)=>li.set([x.layer,x.on,x.sign,x.side],i*4))
  const use=q=>{gl.useProgram(q.p);u=q.u;gl.uniform1i(u.win,0);gl.uniform1i(u.sgn,1);gl.uniform1i(u.bld,2);gl.uniformMatrix4fv(u.M,false,M);gl.uniform3f(u.E,cam.x,cam.y,cam.z);gl.uniform1f(u.t,clock);gl.uniform1f(u.off,0);for(const k in V3)gl.uniform3fv(u[k],V3[k]);gl.uniform4fv(u.Li,li)}
  const span=(a,b)=>{let lo=0,hi=N;while(lo<N-1&&G[lo].g.rel<a)lo++;while(hi>lo+1&&G[hi-1].g.rel>b)hi--;gl.uniform1i(u.lo,lo);gl.uniform1i(u.hi,hi)}
  // 맞은편 가게 벽 뒤에 서서 볼 때는 그 벽을 걷어 낸다
  const here=walk+push,seen=G.map((o,i)=>({...o,i})).filter(({g})=>(cam.x-g.mid[0])*g.N[0]+(cam.z-g.mid[2])*g.N[2]>.02)
  use(main);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true)
  for(const {x,g,i} of seen){span(g.rel-6.6,g.rel+6.6);gl.uniform1i(u.me,i);gl.uniform1f(u.tint,((x.i*37)%10)/10);gl.uniform1f(u.kind,x.kind);const c=bp({x,g}),bs=x.b,top=7.2+((x.i*53)%7)*.42
   gl.uniform1i(u.mode,6);quad([g.far[0]-x.side*.06,BY+.3,c[2]],[1,0,0],Y,.07*bs,.018*bs);quad([g.far[0]-x.side*.06,BY-.3,c[2]],[1,0,0],Y,.07*bs,.018*bs);quad([c[0]-x.side*BW/2*.94*bs,BY,c[2]-.06],x.side>0?[0,0,1]:[0,0,-1],Y,.06*bs,BH/2*.95*bs)
   gl.uniform1i(u.me,x.layer);gl.uniform1i(u.mode,1);gl.uniform1f(u.lit,x.on);quad(add(add(g.mid,g.N,.075),Y,CY),g.U,Y,W/2,H/2);gl.uniform1i(u.me,i)
   gl.uniform1i(u.mode,6);quad(add(add(g.mid,g.N,.04),Y,CY),g.U,Y,W/2+.07,H/2+.07)
   gl.uniform1i(u.mode,0);quad(add(g.mid,Y,top/2),g.U,Y,g.len/2,top/2);const d=Math.tan(YAW)*D;gl.uniform1f(u.off,1);quad([x.side*(HW+d/2),top/2,g.far[2]+D],[-1,0,0],Y,d/2,top/2);gl.uniform1f(u.off,0)}
  use(ground);for(let r=-6;r<54;){const n=r<18?4:12;span(r-5.5,r+n+11);quad([0,0,-(here+r+n/2)],[1,0,0],[0,0,-1],9,n/2);r+=n}
  use(main);gl.uniform1i(u.lo,0);gl.uniform1i(u.hi,0);gl.uniform1i(u.mode,5);gl.depthMask(false)
  {const fw=[-Math.sin(cam.yaw),0,-Math.cos(cam.yaw)],rt=[Math.cos(cam.yaw),0,-Math.sin(cam.yaw)];quad([cam.x+fw[0]*60,cam.y,cam.z+fw[2]*60],rt,Y,140,88)}
  seen.reverse()
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
  for(const {x,g} of seen){span(g.rel-6.6,g.rel+6.6);gl.uniform1i(u.me,x.layer);gl.uniform1f(u.lit,x.sign);gl.uniform1i(u.mode,2);quad(add(add(g.mid,g.N,.05),Y,SY),g.U,Y,SW/2,SH/2);gl.uniform1i(u.mode,3);quad(bp({x,g}),[1,0,0],Y,BW/2*x.b,BH/2*x.b)}
  gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST)
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,sceneT.f);gl.blitFramebuffer(0,0,canvas.width,canvas.height,0,0,canvas.width,canvas.height,gl.COLOR_BUFFER_BIT,gl.NEAREST)
  const pass=(p,src,dst,th)=>{gl.useProgram(p.p);gl.bindFramebuffer(gl.FRAMEBUFFER,dst.f);gl.viewport(0,0,dst.w,dst.h);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,src.x);gl.uniform1i(p.u.s,3);gl.uniform2f(p.u.px,.5/dst.w,.5/dst.h);if(p.u.th)gl.uniform1f(p.u.th,th||0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  pass(down,sceneT,chain[0],.62);for(let i=1;i<chain.length;i++)pass(down,chain[i-1],chain[i]);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=chain.length-1;i>0;i--)pass(up,chain[i],chain[i-1]);gl.disable(gl.BLEND)
  gl.useProgram(fin.p);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,sceneT.x);gl.uniform1i(fin.u.s,3);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,chain[0].x);gl.uniform1i(fin.u.b,4);gl.uniform1f(fin.u.t,clock%10);gl.uniform1f(fin.u.shade,opt.shade??1);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
 }
 function step(dt){clock+=dt;px+=(tx-px)*Math.min(1,dt*3);if(!foc&&!from)walk+=speed*dt;else if(from&&!foc)walk+=speed*dt*k
  if(from){k=opt.still?1:Math.min(1,k+dt/(foc?1.9:1.5));if(k>=1){if(!foc)from=null;else if(ready){const r=ready;ready=null;r()}}}
  for(const x of S){x.b+=((x===foc?0:1)-x.b)*Math.min(1,dt*2.4);const tgt=x.want&&clock>=x.at?1:0,age=clock-x.at;let v=tgt;if(tgt&&age<.7)v=age<.06?.8:age<.13?.1:age<.2?.65:age<.26?.2:Math.min(1,.5+age);x.sign+=(v-x.sign)*Math.min(1,dt*26);const w=tgt&&age>.28?1:0;x.on+=((x.dark?0:w)-x.on)*Math.min(1,dt*4.2)}}
 // 느린 기기에서는 그림판을 줄여 부드러움을 지킨다. 판단은 다 불러온 뒤 가운데 값으로 하고, 넉넉하면 다시 또렷하게 올린다.
 const cap=opt.scale??Math.min(devicePixelRatio||1,small?1.75:1.5);scale=cap;let gaps=[],lazy=false,calm=0,rise=0
 function tick(now){if(!alive)return;requestAnimationFrame(tick);if(!play||document.hidden){last=now;gaps=[];return}const raw=now-last;last=now;step(Math.min(.05,raw/1000||.016));if(lazy&&!from&&S.every(x=>!x.want||clock-x.at>1.2))return;draw();if(!shown){shown=true;opt.first?.()}
  if(!loaded||from)return;calm+=raw;if(calm<900)return;gaps.push(raw);if(gaps.length<50)return
  const m=gaps.sort((a,b)=>a-b)[25];gaps=[];if(m>24){rise=-6;if(scale>cap*.68)scale=Math.max(cap*.67,scale*.85);else if(m>70){lazy=true;speed=0}}else if(m<18&&scale<cap&&++rise>2){scale=Math.min(cap,scale*1.12);rise=0}}
 const near=[...S].sort((a,b)=>geo(a).rel-geo(b).rel).filter(x=>geo(x).rel>-3);for(const x of S)if(!near.includes(x))near.push(x)
 const beat=()=>opt.manual?null:new Promise(r=>requestAnimationFrame(r))
 let loaded=false;const done=(async()=>{const all=near.map(load);for(let i=0;i<near.length;i+=5){const got=await Promise.all(all.slice(i,i+5));for(const up of got)if(up){up();await beat()}mips(0);got.forEach((up,j)=>up&&light(near[i+j],opt.instant?-9:.10*j));await beat()}loaded=true})()
 if(!opt.manual)requestAnimationFrame(t=>{last=t;tick(t)})
 const api={S,done,draw,step,geo,
  aim(nx){tx=nx},push(m){push=m},run(v){play=v},stop(){alive=false;gl.getExtension('WEBGL_lose_context')?.loseContext()},
  get focused(){return foc},
  ahead(){return [...S].filter(x=>x!==foc).map(x=>({x,r:geo(x).rel})).filter(o=>o.r>3.2).sort((a,b)=>a.r-b.r)[0].x},
  focus(x){return new Promise(ok=>{from={...cam};k=0;foc=x;ready=ok})},
  leave(){if(!foc)return;from={...cam};k=0;foc=null;ready=null},
  // 손님이 적은 업종으로 간판을 갈아 단다. 창은 꺼 두고, 실제 시안이 준비되면 그 위에 겹쳐 올린다.
  dress(x,text,color){put(1,N,board(text,['#ffffff',800]));put(2,N,blade(text,['#1a2030','#ffffff']));mips(1);mips(2);x.keep??={layer:x.layer,avg:x.avg,bc:x.bc};x.layer=N;x.dark=true;x.bc=[.25,.3,.4];x.avg=rgb(color||'#6b5a48').map(v=>v*1.6+.05);x.at=clock+.9;x.sign=0},
  glow(x,color){x.avg=rgb(color).map(v=>v*1.8+.06);const c=sheet(TW,TH),g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,TW,TH);const l=g.createRadialGradient(TW/2,TH/2,20,TW/2,TH/2,TW*.6);l.addColorStop(0,'#ffffff66');l.addColorStop(1,'#ffffff00');g.fillStyle=l;g.fillRect(0,0,TW,TH);put(0,N,c);mips(0);x.dark=false},
  undress(x){if(x?.keep){Object.assign(x,x.keep);delete x.keep;x.dark=false}},
  rect(x){const g=geo(x),c=add(add(g.mid,g.N,.075),Y,CY),pt=(a,b)=>{const p=add(add(c,g.U,a*W/2),Y,b*H/2),o=[0,1,2,3].map(j=>M[j]*p[0]+M[4+j]*p[1]+M[8+j]*p[2]+M[12+j]);return o[3]<=.05?null:[(o[0]/o[3]+1)/2*vw,(1-o[1]/o[3])/2*vh]};return [pt(-1,1),pt(1,1),pt(1,-1),pt(-1,-1)]},
  hit(x,y){let best=null,r=1e9;for(const s of S){const g=geo(s);if(g.rel<-1.5||g.rel>20)continue;const q=api.rect(s);if(q.some(v=>!v))continue;let inn=true;for(let i=0;i<4;i++){const [ax,ay]=q[i],[bx,by]=q[(i+1)%4];if((bx-ax)*(y-ay)-(by-ay)*(x-ax)<0)inn=false}if(inn&&g.rel<r){r=g.rel;best=s}}return best}}
 return api
}
