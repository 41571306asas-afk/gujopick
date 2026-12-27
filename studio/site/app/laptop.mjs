// 노트북을 펼친 사진 한 장 → 돌려 볼 수 있는 3D 제품. 화면 면과 키보드 면의 네 모서리를 맞추면 두 면을 정면으로 펴서 실제 크기의 형상에 입힌다.
// 계산은 모두 이 브라우저에서 한다. 비용이 드는 외부 서비스는 쓰지 않는다.
import {$,$$,h,dialog,ic} from './kit.mjs'
// 네 점 두 벌 사이의 투영 변환. 결과 칸 → 사진 위치
export function homography(from,to){
 const A=[],b=[];from.forEach(([x,y],i)=>{const [u,v]=to[i];A.push([x,y,1,0,0,0,-u*x,-u*y]);b.push(u);A.push([0,0,0,x,y,1,-v*x,-v*y]);b.push(v)})
 for(let c=0;c<8;c++){let p=c;for(let r=c+1;r<8;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];[b[c],b[p]]=[b[p],b[c]];if(Math.abs(A[c][c])<1e-9)throw Error('네 모서리를 다시 맞춰 주세요.');for(let r=0;r<8;r++)if(r!==c){const f=A[r][c]/A[c][c];for(let k=c;k<8;k++)A[r][k]-=f*A[c][k];b[r]-=f*b[c]}}
 return b.map((v,i)=>v/A[i][i])
}
export function flatten(px,W,H,quad,w,hh){ // px: 사진 RGBA, quad: 왼쪽 위부터 시계 방향, 0~1
 const m=homography([[0,0],[w,0],[w,hh],[0,hh]],quad.map(([x,y])=>[x*W,y*H])),out=new Uint8ClampedArray(w*hh*4)
 // 사진이 결과보다 크면 여러 점을 평균해 글자와 자판이 깨지지 않게 한다.
 const span=Math.hypot(quad[1][0]*W-quad[0][0]*W,quad[1][1]*H-quad[0][1]*H)/w,n=span>1.6?3:span>1.1?2:1
 for(let y=0,o=0;y<hh;y++)for(let x=0;x<w;x++,o+=4){let r=0,g=0,b=0
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const X=x+(i+.5)/n,Y=y+(j+.5)/n,d=m[6]*X+m[7]*Y+1,u=Math.min(W-1.001,Math.max(0,(m[0]*X+m[1]*Y+m[2])/d-.5)),v=Math.min(H-1.001,Math.max(0,(m[3]*X+m[4]*Y+m[5])/d-.5)),a=u|0,c=v|0,s=u-a,t=v-c,p=(c*W+a)*4,q=p+W*4,k=(1-s)*(1-t),l=s*(1-t),e=(1-s)*t,f=s*t
   r+=px[p]*k+px[p+4]*l+px[q]*e+px[q+4]*f;g+=px[p+1]*k+px[p+5]*l+px[q+1]*e+px[q+5]*f;b+=px[p+2]*k+px[p+6]*l+px[q+2]*e+px[q+6]*f}
  const N=n*n;out[o]=r/N;out[o+1]=g/N;out[o+2]=b/N;out[o+3]=255}
 return new ImageData(out,w,hh)
}
const hexOf=a=>'#'+a.map(v=>Math.round(Math.min(255,Math.max(0,v))).toString(16).padStart(2,'0')).join('')
const mean=(d,f)=>{let r=0,g=0,b=0,n=0;for(let y=0;y<d.height;y+=4)for(let x=0;x<d.width;x+=4)if(f(x/d.width,y/d.height)){const i=(y*d.width+x)*4;r+=d.data[i];g+=d.data[i+1];b+=d.data[i+2];n++}return n?[r/n,g/n,b/n]:[60,62,70]}
export const SIZES={'11.6':'11.6형','13.3':'13.3형','14':'14형','15.6':'15.6형','16':'16형','17.3':'17.3형'},RATIO={'16:9':16/9,'16:10':1.6,'3:2':1.5}
export function bodyOf(inch,ratio,thick,side,foot){ // 화면 크기에서 본체 치수(m)와 화면이 차지하는 자리
 const D=inch*.0254,k=Math.hypot(ratio,1),sw=D*ratio/k,sh=D/k,w=sw/(1-2*side),d=sh/(1-side*1.6-foot),r=v=>Math.round(v*1e4)/1e4
 return {w:r(w),d:r(d),th:thick,lt:thick>.017?.0066:.0045,rc:thick>.017?.006:.01,screen:[r(side),r(side*1.6),r(1-side),r(1-foot)]}
}
// 점 여섯 개: 화면 위 두 곳, 접히는 곳 두 곳, 키보드 앞 두 곳. 접히는 곳은 두 면이 함께 쓴다.
const START=[.22,.10,.78,.10,.80,.55,.20,.55,.92,.92,.08,.92]
const NAMES=['화면 왼쪽 위 모서리','화면 오른쪽 위 모서리','접히는 곳 오른쪽 끝','접히는 곳 왼쪽 끝','키보드 앞 오른쪽 모서리','키보드 앞 왼쪽 모서리'],TONE=['a','a','c','c','b','b']
const quads=q=>{const p=i=>[q[i*2],q[i*2+1]],to=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k],[A,B,C,D,E,F]=[0,1,2,3,4,5].map(p);return [[A,B,to(C,B,.006),to(D,A,.006)],[to(D,F,.012),to(C,E,.012),E,F]]}
const convex=Q=>{let s=0;for(let i=0;i<4;i++){const [a,b,c]=[Q[i],Q[(i+1)%4],Q[(i+2)%4]],z=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);if(Math.abs(z)<1e-4||s&&Math.sign(z)!==s)return false;s=Math.sign(z)}return s>0}
const photo=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('사진을 읽지 못했습니다. JPG, PNG, WebP 파일을 골라 주세요.'));i.src=src})
// 결과: {values:{칸:값}, sheets:{deck,lid,thumb:dataURL}, orig:사진 dataURL}
export function laptopMaker({src,quad,size}={}){return new Promise(done=>{
 const S={q:quad?.length===12?[...quad]:[...START],img:null,px:null,W:0,H:0,on:-1,result:null,inch:size?.inch||'15.6',ratio:size?.ratio||'16:9',thick:.0135,side:.018,foot:.085}
 const d=dialog(`<div class="dlg lap"><div class="ph"><h2>사진으로 3D 제품 만들기</h2>${ic('x','닫기','data-close')}</div>
  <div class="lap0"><p>노트북을 100~120도쯤 펼쳐 화면과 키보드가 모두 보이게 찍은 사진을 골라 주세요. 화면을 켜 두면 더 좋습니다.</p><label class="go file">사진 고르기<input type="file" accept="image/jpeg,image/png,image/webp" hidden></label></div>
  <div class="lap1" hidden><p>점을 끌어 노트북 겉테두리에 맞춰 주세요. <b class="a">화면 위 두 모서리</b>, <b class="c">접히는 곳 양 끝</b>, <b class="b">키보드 앞 두 모서리</b>입니다.</p>
   <div class="lapv"><canvas></canvas>${NAMES.map((n,i)=>`<button type="button" class="dot ${TONE[i]}" data-dot="${i}" aria-label="${n}"></button>`).join('')}<canvas class="loupe" width="132" height="132" hidden></canvas></div>
   <div class="lapo"><div><canvas class="pv" data-pv="0"></canvas><small>편 화면</small></div><div><canvas class="pv" data-pv="1"></canvas><small>편 키보드</small></div></div>
   <div class="two"><label>화면 크기<select data-l="inch">${Object.entries(SIZES).map(([k,v])=>`<option value="${k}" ${k===S.inch?'selected':''}>${v}</option>`).join('')}</select></label><label>화면 비율<select data-l="ratio">${Object.keys(RATIO).map(k=>`<option ${k===S.ratio?'selected':''}>${k}</option>`).join('')}</select></label></div>
   <label>두께<select data-l="thick"><option value="0.0100">얇은 편</option><option value="0.0135" selected>보통</option><option value="0.0205">두꺼운 편</option></select></label>
   <label>화면 양옆 테두리<input type="range" min="5" max="60" value="18" data-l="side"></label><label>화면 아래 테두리<input type="range" min="20" max="180" value="85" data-l="foot"></label>
   <p class="err" role="alert" hidden></p><div class="acts"><label class="link file">다른 사진<input type="file" accept="image/jpeg,image/png,image/webp" hidden></label><button type="button" class="go" data-make>이 모양으로 만들기</button></div></div></div>`,'wide')
 const view=$('.lapv',d),cv=$('.lapv>canvas',d),x=cv.getContext('2d'),err=m=>{const p=$('.err',d);p.hidden=!m;p.textContent=m||''}
 const place=()=>{$$('[data-dot]',d).forEach((b,i)=>{b.style.left=S.q[i*2]*100+'%';b.style.top=S.q[i*2+1]*100+'%'})}
 const paint=()=>{x.drawImage(S.img,0,0,cv.width,cv.height);quads(S.q).forEach((Q,s)=>{x.beginPath();Q.forEach(([a,b],i)=>x[i?'lineTo':'moveTo'](a*cv.width,b*cv.height));x.closePath();x.lineWidth=Math.max(2,cv.width/420);x.strokeStyle=s?'#2b7bff':'#ff6a1f';x.fillStyle=s?'rgba(43,123,255,.12)':'rgba(255,106,31,.12)';x.fill();x.stroke()});place()}
 const body=()=>bodyOf(+S.inch,RATIO[S.ratio],+S.thick,S.side,S.foot)
 let t=0;const preview=()=>{clearTimeout(t);t=setTimeout(()=>{const b=body(),Q=quads(S.q);$$('[data-pv]',d).forEach((c,i)=>{c.width=300;c.height=Math.round(300*b.d/b.w);if(!convex(Q[i]))return;const g=c.getContext('2d');g.putImageData(flatten(S.px,S.W,S.H,Q[i],c.width,c.height),0,0);if(!i){const s=b.screen;g.strokeStyle='#ff6a1f';g.lineWidth=2;g.strokeRect(s[0]*300,s[1]*c.height,(s[2]-s[0])*300,(s[3]-s[1])*c.height)}})},90)}
 const loupe=i=>{const l=$('.loupe',d);if(i<0){l.hidden=true;return}l.hidden=false;const g=l.getContext('2d'),X=S.q[i*2],Y=S.q[i*2+1],r=S.W/22;g.fillStyle='#000';g.fillRect(0,0,132,132);g.drawImage(S.img,X*S.img.naturalWidth-r*S.img.naturalWidth/S.W,Y*S.img.naturalHeight-r*S.img.naturalHeight/S.H,2*r*S.img.naturalWidth/S.W,2*r*S.img.naturalHeight/S.H,0,0,132,132);g.strokeStyle={a:'#ff6a1f',b:'#2b7bff',c:'#12a150'}[TONE[i]];g.lineWidth=2;g.beginPath();g.moveTo(66,46);g.lineTo(66,86);g.moveTo(46,66);g.lineTo(86,66);g.stroke();l.style.left=X>.5?'8px':'auto';l.style.right=X>.5?'auto':'8px'}
 async function open(u,keep){
  try{S.img=await photo(u)}catch(e){return err(e.message)}
  const k=Math.min(1,2600/Math.max(S.img.naturalWidth,S.img.naturalHeight));S.W=Math.round(S.img.naturalWidth*k);S.H=Math.round(S.img.naturalHeight*k)
  const c=document.createElement('canvas');c.width=S.W;c.height=S.H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(S.img,0,0,S.W,S.H);S.px=g.getImageData(0,0,S.W,S.H).data
  const o=Math.min(1,2000/Math.max(S.W,S.H)),r=document.createElement('canvas');r.width=Math.round(S.W*o);r.height=Math.round(S.H*o);r.getContext('2d').drawImage(c,0,0,r.width,r.height);S.orig=r.toDataURL('image/jpeg',.88)
  if(!keep)S.q=[...START];cv.width=Math.min(1200,S.W);cv.height=Math.round(cv.width*S.H/S.W);$('.lap0',d).hidden=true;$('.lap1',d).hidden=false;err(S.W<1000?'사진이 작아 글자와 자판이 흐릴 수 있습니다. 가로 1600픽셀 이상을 권장합니다.':'');paint();preview()
 }
 $$('input[type=file]',d).forEach(i=>i.onchange=()=>{const f=i.files[0];i.value='';if(!f)return;if(f.size>25e6)return err('25MB 이하 사진을 골라 주세요.');const u=URL.createObjectURL(f);open(u).finally(()=>URL.revokeObjectURL(u))})
 const move=(i,a,b)=>{S.q[i*2]=Math.min(1,Math.max(0,a));S.q[i*2+1]=Math.min(1,Math.max(0,b));paint();loupe(i);preview()}
 $$('[data-dot]',d).forEach((b,i)=>{
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);const r=view.getBoundingClientRect(),ox=e.clientX-(r.left+S.q[i*2]*r.width),oy=e.clientY-(r.top+S.q[i*2+1]*r.height);loupe(i);b.onpointermove=v=>{const r=view.getBoundingClientRect();move(i,(v.clientX-ox-r.left)/r.width,(v.clientY-oy-r.top)/r.height)}}
  b.onpointerup=b.onpointercancel=()=>{b.onpointermove=null;loupe(-1)}
  b.onkeydown=e=>{const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!k)return;e.preventDefault();const n=e.shiftKey?.01:.002;move(i,S.q[i*2]+k[0]*n,S.q[i*2+1]+k[1]*n)};b.onblur=()=>loupe(-1)
 })
 $$('[data-l]',d).forEach(i=>i.oninput=()=>{const k=i.dataset.l;S[k]=k==='side'||k==='foot'?+i.value/1000:i.value;preview()})
 $('[data-make]',d).onclick=async e=>{
  const Q=quads(S.q);if(!Q.every(convex))return err('네 모서리가 서로 엇갈렸습니다. 왼쪽 위부터 차례대로 맞춰 주세요.')
  err('');const b=e.currentTarget;b.disabled=true;b.textContent='만드는 중';await new Promise(r=>setTimeout(r,30))
  try{
   const B=body(),w=1600,hh=Math.round(w*B.d/B.w),sheet=q=>{const c=document.createElement('canvas');c.width=w;c.height=hh;const im=flatten(S.px,S.W,S.H,q,w,hh);c.getContext('2d').putImageData(im,0,0);return [c,im]},web=(c,q=.86)=>{const u=c.toDataURL('image/webp',q);return /^data:image\/webp/.test(u)?u:c.toDataURL('image/jpeg',q)}
   const [lc,li]=sheet(Q[0]),[dc,di]=sheet(Q[1]),s=B.screen
   const metal=mean(di,(x,y)=>y>.9&&(x<.3||x>.7)||(x<.03||x>.97)&&y>.2),lit=mean(li,(x,y)=>x>s[0]+.03&&x<s[2]-.03&&y>s[1]+.03&&y<s[3]-.03),lum=(lit[0]*.21+lit[1]*.72+lit[2]*.07)/255,top=Math.max(...lit,1),light=(metal[0]+metal[1]+metal[2])/3
   const xs=S.q.filter((_,i)=>!(i%2)).map(v=>v*S.W),ys=S.q.filter((_,i)=>i%2).map(v=>v*S.H),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2,z=Math.min(Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)),S.W,S.H),tc=document.createElement('canvas');tc.width=tc.height=144
   const sc=S.img.naturalWidth/S.W;tc.getContext('2d').drawImage(S.img,Math.min(S.W-z,Math.max(0,cx-z/2))*sc,Math.min(S.H-z,Math.max(0,cy-z/2))*sc,z*sc,z*sc,0,0,144,144)
   S.result={orig:S.orig,sheets:{deck:web(dc),lid:web(lc),thumb:web(tc)},values:{w:B.w,d:B.d,th:B.th,lt:B.lt,rc:B.rc,screen:B.screen,body:hexOf(metal),glow:hexOf(lit.map(v=>v/top*(lum>.12?200:120))),glowPower:lum>.12?.36:.05,bright:Math.round(Math.min(1.7,Math.max(.9,.5/Math.max(lum,.1)))*100)/100,metal:light>150?.6:.3,rough:light>150?.34:.45,quad:S.q.map(v=>Math.round(v*1e4)/1e4)}}
   d.close()
  }catch(x){err(x.message);b.disabled=false;b.textContent='이 모양으로 만들기'}
 }
 d.addEventListener('close',()=>{clearTimeout(t);done(S.result)})
 if(src)open(src,quad?.length===12)
})}
