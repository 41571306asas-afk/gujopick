// 네일 견본(samples/tint)과 똑같은 손톱 찾기 코드. 편집기의 손톱 자리 맞추기에서 쓴다. 고칠 때는 두 곳을 함께 바꾼다(originals/test.mjs 가 확인한다).
// 사진에서 손톱 찾기. 사진 속 살색을 먼저 배우고, 살에 이어진 손톱 모양 윤곽을 찾는다. 계산은 모두 보는 사람의 기기에서 하고 사진은 어디로도 보내지 않는다.
export const NAIL=(()=>{
const load=(im,max,cut)=>{const w0=im.naturalWidth||im.width,h0=im.naturalHeight||im.height,[a,b,w,h]=cut?cut.map(v=>v*w0):[0,0,w0,h0],k=Math.min(cut?2:1,max/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(im,a,b,w,h,0,0,c.width,c.height);return {c,W:c.width,H:c.height,d:x.getImageData(0,0,c.width,c.height).data}};
const K={te:20.676,cut:0.463,side:0.426,tip:0.316,f:0.463,gap:0.867,fr:0.332,len:0.445,di:0.165,dO:0.195,pm:0.714,ta:19.763,va:1.147,in:1.475,co:0.524,so:0.849,to:1.056,tt:13.725,yw:0.4,sk:2.176,sb:0.668,sv:3.83};
const lim=(v,a,b)=>v<a?a:v>b?b:v;
// 밝기와 색차, 살색 확률, 배경에 흔한 색인지, 그늘진 틈인지를 화소마다 적어 둔다
function learn(P){const {W,H,d}=P,n=W*H,f=()=>new Float32Array(n),Y=f(),A=f(),B=f(),R=f(),G=f(),S=f(),F=f(),D=f(),m=new Uint8Array(n),s=new Uint8Array(n);
 for(let i=0,j=0;i<n;i++,j+=4){const r=d[j],g=d[j+1],b=d[j+2],t=r+g+b+3,y=.3*r+.59*g+.11*b;Y[i]=y;A[i]=r-y;B[i]=b-y;R[i]=r/t;G[i]=g/t;m[i]=y>45&&R[i]>.36&&R[i]<.53&&G[i]>.255&&G[i]<.345&&r>g&&r>b&&r-y>y*.115?1:0}
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(m[i]&&m[i-1]&&m[i+1]&&m[i-W]&&m[i+W]&&Math.abs(Y[i-1]-Y[i+1])+Math.abs(Y[i-W]-Y[i+W])<26)s[i]=1}
 const lab=new Int32Array(n),st=new Int32Array(n),many=[0];let best=0,bi=0,id=0;for(let i=0;i<n;i++)if(s[i]&&!lab[i]){id++;let t=0,c=0;st[t++]=i;lab[i]=id;while(t){const p=st[--t];c++;for(const q of [p-1,p+1,p-W,p+W])if(s[q]&&!lab[q]){lab[q]=id;st[t++]=q}}many.push(c);if(c>best){best=c;bi=id}}const bb=[W,H,0,0];for(let i=0;i<n;i++)if(bi&&many[lab[i]]>best*.14){const x=i%W,y=i/W|0;if(x<bb[0])bb[0]=x;if(x>bb[2])bb[2]=x;if(y<bb[1])bb[1]=y;if(y>bb[3])bb[3]=y}
 const sk=[0,0,0];let c=0,r0=0,g0=0,rr=0,gg=0,rg=0,y0=0;for(let i=0;i<n;i++)if(bi&&lab[i]===bi){c++;r0+=R[i];g0+=G[i];rr+=R[i]*R[i];gg+=G[i]*G[i];rg+=R[i]*G[i];y0+=Y[i];sk[0]+=d[i*4];sk[1]+=d[i*4+1];sk[2]+=d[i*4+2]}
 if(!c){c=1;r0=.42;g0=.31;rr=r0*r0;gg=g0*g0;rg=r0*g0;y0=150}
 r0/=c;g0/=c;y0/=c;const vr=rr/c-r0*r0+.00022,vg=gg/c-g0*g0+.00007,cv=(rg/c-r0*g0)*.8,Q=vr*vg-cv*cv,h=new Float32Array(4096),h2=new Float32Array(4096),key=i=>Math.min(15,Y[i]>>4)<<8|lim((A[i]+96)/12|0,0,15)<<4|lim((B[i]+96)/12|0,0,15);
 for(let i=0;i<n;i++){const a=R[i]-r0,b=G[i]-g0;S[i]=Math.exp(-(vg*a*a-2*cv*a*b+vr*b*b)/Q/K.sv)*(Y[i]<y0*.32?.2:1);if(S[i]<.35)h[key(i)]++;
  D[i]=lim((y0*.62-Y[i])/(y0*.2),0,1)*lim((R[i]-.355)/.03,0,1)} // 어둡고 붉은 곳은 칠한 손톱이 아니라 손가락 사이 그늘이다
 for(let k=0;k<4096;k++){let v=0;for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++){const p=(k>>8)+x,q=(k>>4&15)+y,w=(k&15)+z;if(p>=0&&q>=0&&w>=0&&p<16&&q<16&&w<16)v+=h[p<<8|q<<4|w]*(x||y||z?.5:1)}h2[k]=v/n}
 for(let i=0;i<n;i++)F[i]=S[i]>.35?0:lim((h2[key(i)]-.02)/.1,0,1);
 return Object.assign(P,{Y,A,B,S,F,D,y0,skin:sk.map(v=>v/c),bb:bb.map(v=>v/W)})}
// 윤곽 하나: x y 가운데, t 손끝 방향, w 반너비, h 반길이, p 끝이 좁아지는 정도(0보다 작으면 각진 끝)
const half=(v,p)=>(v<0?Math.sqrt(Math.max(0,1-Math.pow(-v,2.5))):Math.sqrt(Math.max(0,1-Math.pow(v,p<0?18:3.2+4.8*(1-p)))))*(1-Math.max(0,v+.35)*.34*Math.max(0,p));
const RING=[];for(const v of [-.95,-.8,-.55,-.28,0,.28,.52,.72,.88])for(const g of [-1,1])RING.push([v,g]);
const IN=[];for(const v of [-.78,-.5,-.15,.2,.5,.78])for(const u of [-.68,0,.68])IN.push([u,v]);
const BK=[];for(const v of [.4,.9,1.6])for(const u of [-.45,0,.45])BK.push([u,v]);
const iy=new Float32Array(18),ia=new Float32Array(18),ib=new Float32Array(18);
function score(P,o){const {W,H,Y,A,B,S,F,D}=P,c=Math.cos(o.t),s=Math.sin(o.t),{w,h,p}=o,r=w/h,at=(u,v)=>{const X=Math.round(o.x+c*v*h-s*u*w),Q=Math.round(o.y+s*v*h+c*u*w);return X<0||Q<0||X>=W||Q>=H?-1:Q*W+X};
 // 이 손톱이 달린 손가락의 살색
 let f=0,y0=0,a0=0,b0=0,n0=0;for(const [u,v] of BK){const i=at(u,-1-v*r);if(i<0){f+=.35;continue}f+=S[i];y0+=Y[i];a0+=A[i];b0+=B[i];n0++}f/=9;if(f<.38||n0<5)return 0;y0/=n0;a0/=n0;b0/=n0;
 let sd=0;for(const [u,v] of BK){const i=at(u,-1-v*r);if(i>=0)sd+=K.yw*K.yw*(Y[i]-y0)**2+1.6*((A[i]-a0)**2+(B[i]-b0)**2)}sd=Math.sqrt(sd/n0);const T=K.ta+K.va*sd,far=i=>Math.tanh(Math.sqrt(K.yw*K.yw*(Y[i]-y0)**2+1.6*((A[i]-a0)**2+(B[i]-b0)**2))/T);
 // 안쪽은 살과 달라야 한다
 let din=0,fr=0,gp=0,ni=0,si=0;for(const [u,v] of IN){const i=at(u*half(v,p),v);if(i<0)continue;const q=far(i);din+=v<-.6?q*1.4:q;fr+=F[i];gp+=D[i];si+=S[i];iy[ni]=Y[i];ia[ni]=A[i];ib[ni]=B[i];ni++}if(ni<12)return 0;din/=ni*1.067;fr/=ni;gp/=ni;si/=ni;if(din<.1)return 0;const less=lim(K.sb+(f-si)*K.sk,.08,1);if(less<.09)return 0;
 const e=[0,0,0,0],n=[0,0,0,0];let co=0,cn=0,so=0,sn=0,to=0,tn=0,lo=0;
 const near=b=>{let m=1e9;for(let i=0;i<ni;i++){const q=K.yw*K.yw*(Y[b]-iy[i])**2+1.6*((A[b]-ia[i])**2+(B[b]-ib[i])**2);if(q<m)m=q}return Math.tanh(Math.sqrt(m)/K.tt)};
 const edge=(k,a,b,v)=>{if(a<0||b<0){lo++;return}const y=(Y[a]-Y[b])*.62,m=A[a]-A[b],q=B[a]-B[b];e[k]+=Math.pow(Math.tanh(Math.sqrt(y*y+(m*m+q*q)*1.6)/K.te),K.pm);n[k]++;if(k===0){co+=1-far(b);cn++}else if(v<.1){so+=Math.max(1-far(b),near(b)*.8);sn++}else{to+=near(b);tn++}};
 for(const [v,g] of RING){const q=half(v,p),nu=Math.max(.35,1-Math.abs(v)*.6),nv=v*.9*r,L=Math.hypot(nu,nv),du=g*nu/L,dv=nv/L*r;edge(v<-.4?0:v>.6?3:g<0?1:2,at(g*q-du*K.di,v-dv*K.di),at(g*q+du*K.dO,v+dv*K.dO),v)}
 for(const u of [-.3,0,.3])edge(0,at(u,-.97+K.di*r),at(u,-1-K.dO*r),-1);for(const u of [-.3,0,.3])edge(3,at(u,.97-K.di*r),at(u,1+K.dO*r),1);
 if(lo>7||!cn||!n[1]||!n[2])return 0;for(let i=0;i<4;i++)e[i]=n[i]?Math.pow(e[i]/n[i],1/K.pm):.45;co/=cn;so=sn?so/sn:.5;to=tn?to/tn:.6;
 return Math.pow(e[0]+.01,K.cut)*Math.pow(Math.min(e[1],e[2])*.65+Math.max(e[1],e[2])*.35+.01,K.side)*Math.pow(e[3]+.01,K.tip)*Math.pow(din,K.in)*Math.pow(co+.02,K.co)*Math.pow(so+.02,K.so)*Math.pow(to+.02,K.to)*Math.pow(f,K.f)*less*(1-K.fr*fr)*(1-K.gap*gp)*Math.pow(lim(h/w,1,2),K.len)}
const WIG=[['b',.3],['b',-.22],['e',.35],['e',-.22],['e',.8],['x',.45],['x',-.45],['y',.45],['y',-.45],['t',.28],['t',-.28],['w',.2],['w',-.2],['p',.4],['p',-.4]];
const move=(b,k,d)=>{const q={...b};if(k==='b'||k==='e'){const g=d*b.h,m=k==='e'?1:-1;q.h+=g/2;q.x+=m*Math.cos(b.t)*g/2;q.y+=m*Math.sin(b.t)*g/2}else if(k==='x'||k==='y')q[k]+=d*b.w;else if(k==='w')q.w*=1+d;else q[k]+=d;q.p=lim(q.p,0,1);return q};
function climb(P,o,n,free){let b={...o,s:score(P,o)},z=1;for(let i=0;i<n;i++){let up=false;for(const [k,d] of WIG){if(free&&!free.includes(k))continue;const q=move(b,k,d*z);if(q.h/q.w<1.04||q.h/q.w>2.75)continue;const s=score(P,q);if(s>b.s){b={...q,s};up=true}}if(!up){z*=.5;if(z<.1)break}}return b}
const hit=(o,x,y,g=1)=>{const c=Math.cos(o.t),s=Math.sin(o.t),X=x-o.x,Q=y-o.y;return Math.hypot((c*X+s*Q)/(o.h*g),(c*Q-s*X)/(o.w*g))<1};
const pack=(P,o)=>({x:o.x/P.W,y:o.y/P.W,t:o.t,w:o.w/P.W,h:o.h/P.W,p:o.p,s:o.s});
const probe=(P,C,x,y,w)=>{let b=null;for(let a=0;a<16;a++)for(const r of [1.3,1.8]){const o={x,y,t:a*Math.PI/8,w,h:w*r,p:.4},s=score(P,o);if(s>(b?b.s:.03))b={...o,s}}if(b)C.push(b)};
function* grow(P,C,top,steps,ok){ C.sort((a,b)=>b.s-a.s);const out=[];let z=0;for(const c of C.slice(0,top)){if(!(++z%12))yield;if(out.some(o=>hit(o,c.x,c.y,.8)&&o.s>c.s*1.3))continue;const b=climb(P,c,steps);if(!ok||ok(b))out.push(b)}return out.sort((a,b)=>b.s-a.s)}
// 사진 전체에서 찾기
function* find(P,max=8){const {W,H}=P,M=Math.max(W,H),C=[];for(const k of [.019,.026,.036,.05,.069,.095]){const w=k*M,g=Math.max(3,w*.6);for(let y=g;y<H-g/2;y+=g){for(let x=g;x<W-g/2;x+=g)probe(P,C,x,y,w);yield}}
 const keep=[];for(const o of yield* grow(P,C,300,10)){if(keep.some(k=>Math.hypot(k.x-o.x,k.y-o.y)<(k.w+o.w)*.95||hit(k,o.x,o.y,1.15)||hit(o,k.x,k.y,1.15)))continue;keep.push(o);if(keep.length>=24)break}
 // 한 손의 손톱은 크기가 비슷하고 모여 있다. 가장 잘 맞는 무리만 남긴다
 const turn=(a,b)=>Math.abs(Math.atan2(Math.sin(a.t-b.t),Math.cos(a.t-b.t)));let pick=keep.slice(0,1),top=0;
 for(const a of keep){const near=keep.filter(b=>a===b||(q=>q>.6&&q<1.66)(Math.sqrt(b.w*b.h/(a.w*a.h)))&&turn(a,b)<.95&&Math.hypot(a.x-b.x,a.y-b.y)<11*Math.sqrt(a.w*a.h)&&b.s>a.s*.5),v=near.slice(0,5).reduce((n,b)=>n+b.s,0);if(v>top){top=v;pick=near}}
 const cut=(pick[0]?.s||0)*.6;return pick.filter(o=>o.s>=cut).slice(0,max).map(o=>pack(P,o))}
// 손톱 하나를 눌렀을 때
function tap(P,x,y){const {W,H}=P,M=Math.max(W,H),X=x*W,Q=y*W,C=[];for(const k of [.018,.024,.032,.043,.057,.076,.1,.135])for(const a of [-1,0,1])for(const b of [-1,0,1])probe(P,C,X+a*k*M*.55,Q+b*k*M*.55,k*M);
 const L=run(grow(P,C,30,14,o=>hit(o,X,Q,.95)));return L[0]&&L[0].s>.02?pack(P,L[0]):null}
// 손톱 뿌리에서 손끝까지 그었을 때. 길이와 방향은 그은 대로 두고 너비만 맞춘다
function drag(P,a,b){const {W}=P,x0=a[0]*W,y0=a[1]*W,x1=b[0]*W,y1=b[1]*W,h=Math.hypot(x1-x0,y1-y0)/2,o={x:(x0+x1)/2,y:(y0+y1)/2,t:Math.atan2(y1-y0,x1-x0),h,p:.4};let k=null;for(let r=1.05;r<2.6;r*=1.09)for(const p of [0,.4,.8]){const q={...o,w:h/r,p},s=score(P,q)*(1-.25*Math.abs(Math.log(r/1.6)));if(!k||s>k.s)k={...q,s}}const z=climb(P,k,8,['x','y','w','p','t']);return pack(P,Math.hypot(z.x-o.x,z.y-o.y)<k.w*.8?z:k)}
const run=g=>{let s;while(!(s=g.next()).done);return s.value};
// 사진에서 필요한 곳만 크게 잘라 다시 본다. 손이 작게 나온 사진에서도 손톱이 같은 크기로 보이게 하려는 것이다
const crop=(c,x,y,w,h)=>{const H=c.height/c.width;w=Math.min(1,w);h=Math.min(H,h);x=lim(x,0,1-w);y=lim(y,0,H-h);const P=learn(load(c,560,[x,y,w,h]));return {P,to:o=>o&&{...o,x:x+o.x*w,y:y+o.y*w,w:o.w*w,h:o.h*w},at:(a,b)=>[(a-x)/w,(b-y)/w]}};
// 사진 전체에서 찾기. 화면이 멈추지 않도록 조금씩 나눠 계산한다. 가장 잘 맞은 점수가 낮으면 sure 가 거짓이다
const look=async(c,A)=>{const [x0,y0,x1,y1]=A.bb,m=Math.max(x1-x0,y1-y0)*.13+.03,q=x1>x0?crop(c,x0-m,y0-m,x1-x0+2*m,y1-y0+2*m):crop(c,0,0,1,9),g=find(q.P);let s,t=performance.now();while(!(s=g.next()).done)if(performance.now()-t>24){await new Promise(r=>setTimeout(r));t=performance.now()}const n=s.value;return {n:n.map(q.to),sure:n.length>1&&n[0].s>=.66&&n[1].s>.4||n.length>2&&n[0].s>=.61&&n[1].s>=.55}};
const touch=(c,x,y)=>{const q=crop(c,x-.24,y-.24,.48,.48);return q.to(tap(q.P,...q.at(x,y)))};
const line=(c,a,b)=>{const L=Math.max(.16,Math.hypot(b[0]-a[0],b[1]-a[1])*4),q=crop(c,(a[0]+b[0]-L)/2,(a[1]+b[1]-L)/2,L,L);return q.to(drag(q.P,q.at(...a),q.at(...b)))};
const path=(x,o,f)=>{const c=Math.cos(o.t),s=Math.sin(o.t),q=(u,v)=>x.lineTo(...f(o.x+c*v*o.h-s*u*o.w,o.y+s*v*o.h+c*u*o.w));x.beginPath();for(let v=-1;v<1.01;v+=.08)q(half(v,o.p),v);for(let v=1;v>-1.01;v-=.08)q(-half(v,o.p),v);x.closePath()};
return {load,learn,look,find:P=>run(find(P)),touch,line,half,hit,path}})();
