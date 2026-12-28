// 주소를 읽지 못한 사이트는 고객이 찍은 화면 사진에서 배치와 색만 읽는다. 사진 속 글, 로고, 사진은 쓰지 않는다.
import {WHY,Stop} from './net.mjs'
WHY.shot='화면 사진에서 배치를 읽지 못했어요. 첫 화면부터 아래까지 길게 찍은 사진을 올려 주세요.'
const no=()=>{throw new Stop('shot',WHY.shot)}
const hx=(r,g,b)=>'#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('')
const sat=(r,g,b)=>{const M=Math.max(r,g,b),m=Math.min(r,g,b),l=(M+m)/510;return M===m?0:(M-m)/255/(1-Math.abs(2*l-1))}
const mid=(a,d)=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[a.length>>1]:d}
export function readShot(px,W,H,full=W){
 if(H<W*.45||H>W*16)no();const phone=full<=900&&H>W*1.5,S=(phone?390:1280)/W,at=(x,y)=>(y*W+x)*3,dist=(i,c)=>Math.abs(px[i]-c[0])+Math.abs(px[i+1]-c[1])+Math.abs(px[i+2]-c[2])
 // 줄마다 바탕색과 빈 줄인지, 사진인지
 const rows=[],sides=[1,3,5].flatMap(n=>[n,W-1-n]);for(let y=0;y<H;y++){
  const c=sides.map(x=>{const i=at(x,y);return [px[i],px[i+1],px[i+2]]}),bg=[0,1,2].map(k=>mid(c.map(v=>v[k]),0)),even=c.every(v=>Math.abs(v[0]-bg[0])+Math.abs(v[1]-bg[1])+Math.abs(v[2]-bg[2])<30);let same=0,l=W,r=0,jump=0
  for(let x=2;x<W-2;x++){const i=at(x,y);if(dist(i,bg)<26)same++;else{if(x<l)l=x;if(x>r)r=x}if(Math.abs(px[i]-px[i-3])+Math.abs(px[i+1]-px[i-2])+Math.abs(px[i+2]-px[i-1])>9)jump++}
  rows.push({bg,even,same:same/(W-4),l,r,jump:jump/W})}
 const key=r=>r.bg.map(v=>Math.round(v/14)).join(),bgs=new Map();for(const r of rows)if(r.even)bgs.set(key(r),(bgs.get(key(r))||0)+1);const main=[...bgs].sort((a,b)=>b[1]-a[1])[0]?.[0];if(!main)no();const page=rows.find(r=>r.even&&key(r)===main).bg
 // 빈 띠로 구역을 나눈다
 const G=Math.max(4,Math.round((phone?26:44)/S)),parts=[];let a=0,empty=0;const push=(s,e)=>{while(s<e&&rows[s].even&&rows[s].same>.985)s++;while(e>s&&rows[e-1].even&&rows[e-1].same>.985)e--;if(e-s>Math.max(3,18/S))parts.push([s,e])}
 for(let y=0;y<H;y++){const r=rows[y],p=rows[y-1],flat=r.even&&r.same>.985;if(y&&(r.even&&p.even?key(r)!==key(p)&&Math.abs(r.bg[0]-p.bg[0])+Math.abs(r.bg[1]-p.bg[1])+Math.abs(r.bg[2]-p.bg[2])>16:r.even!==p.even&&(()=>{let n=0;for(let k=y;k<Math.min(H,y+12);k++)n+=rows[k].even===r.even;return n>10})())){push(a,y);a=y;empty=0;continue}
  if(flat){if(++empty===G){push(a,y-G+1);a=y}}else empty=0}
 push(a,H);if(parts.length<2)no()
 const info=parts.map(([s,e])=>{
  const R=rows.slice(s,e),even=R.filter(r=>r.even).length>R.length*.6,bg=even?mid(R.map(r=>r.bg[0]),255):0,b=even?[bg,mid(R.map(r=>r.bg[1]),255),mid(R.map(r=>r.bg[2]),255)]:null,l=Math.min(...R.map(r=>r.l)),r=Math.max(...R.map(r=>r.r)),busy=R.reduce((n,x)=>n+x.jump,0)/R.length
  let segs=[];if(b){const col=[];for(let x=l;x<=r;x++){let n=0;for(let y=s;y<e;y+=2)if(dist(at(x,y),b)>26)n++;col.push(n>Math.max(1,(e-s)*.02))}let st=-1,gap=0;const min=Math.max(2,Math.round(12/S));col.push(...Array(min+1).fill(false));col.forEach((v,x)=>{if(v){if(st<0)st=x;gap=0}else if(st>=0&&++gap===min){segs.push([st,x-min+1]);st=-1}})}
  const w=segs.map(([p,q])=>q-p),m=mid(w,0),like=w.filter(v=>v>m*.72&&v<m*1.35).length,cols=segs.length>1&&segs.length<=8&&like>=segs.length*.7&&m>W*.08?segs.length:1
  return {s,e,h:(e-s)*S,bg:b,l,r,busy,cols,segs,off:segs.length===2&&cols===1,ctr:Math.abs((l+r)/2-W/2)<W*.04}})
 let i=0;const head=info[0].h<190&&info.length>2?info[i++]:null,hero=info[i++],rest=info.slice(i);if(!hero||!rest.length)no()
 const C=new Map();for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){const p=at(x,y),r=px[p],g=px[p+1],b=px[p+2];if(sat(r,g,b)<.45||Math.max(r,g,b)<60||Math.min(r,g,b)>215)continue;const q=at(Math.min(W-1,x+2),y);if(Math.abs(px[q]-r)+Math.abs(px[q+1]-g)+Math.abs(px[q+2]-b)>6)continue;const k=[r,g,b].map(v=>v>>4).join();const o=C.get(k)||[0,0,0,0];o[0]++;o[1]+=r;o[2]+=g;o[3]+=b;C.set(k,o)}
 const A=[...C.values()].sort((x,y)=>y[0]-x[0])[0],accent=A&&A[0]>30?hx(A[1]/A[0],A[2]/A[0],A[3]/A[0]):null,L=c=>(c[0]*.299+c[1]*.587+c[2]*.114)/255,dark=c=>c&&L(c)<.3
 const wide=rest.filter(x=>x.bg).map(x=>(x.r-x.l)*S),width=Math.max(900,Math.min(1500,mid(wide.filter(v=>v>600),1200))),gaps=rest.map((x,k)=>k?(x.s-rest[k-1].e)*S:NaN).filter(v=>v>10)
 const order=rest.map((x,k)=>{const y={al:x.ctr?'c':'l'};if(x.bg&&x.bg.some((v,j)=>Math.abs(v-page[j])>9))y.bg=dark(x.bg)?'dark':sat(...x.bg)>.35&&L(x.bg)<.8?'accent':'soft'
  if(k===rest.length-1&&(dark(x.bg)||y.bg)&&x.h<420)return null;if(!x.bg)return {t:'panel',x:{al:y.al}};if(x.cols>1){const n=x.cols;y[phone?'m':'c']=n;if(phone)y.c=Math.min(4,n*2);else y.m=n>2?2:1;return {t:x.h<230?'quick':x.busy>.16?(order_(k)?'gallery':'items'):x.h<340?'steps':'items',x:y}}if(x.off){y.f=x.segs[0][1]-x.segs[0][0]<x.segs[1][1]-x.segs[1][0]?0:1;return {t:'story',x:y}}return {t:x.h<200?'banner':x.busy>.2?'gallery':'story',x:x.h>=200&&x.busy>.2?{...y,c:3,m:2}:y}}).filter(Boolean)
 function order_(k){return k%2}
 const foot=rest.at(-1),full2=!hero.bg||hero.r-hero.l>W*.96,hbg=hero.bg||[60,60,60]
 return {v:1,shot:1,host:'',c:{bg:hx(...page),ink:L(page)>.4?'#1b1f24':'#ffffff',accent,head:head?.bg?hx(...head.bg):null,foot:foot.bg?hx(...foot.bg):null,soft:(b=>b&&hx(...b))(rest.find((x,k)=>x.bg&&!dark(x.bg)&&sat(...x.bg)<.35&&x.bg.some((v,j)=>Math.abs(v-page[j])>9))?.bg),dark:(b=>b&&hx(...b))(rest.find(x=>dark(x.bg))?.bg)},
  w:Math.round(width/10)*10,pad:Math.round(mid(gaps,120)/2),t:{font:'pretendard',h1:phone?48:46,h1m:32,h2:32,h2m:25,b:16,hw:700,ls:-3},r:{card:12,btn:10},sh:0,ln:0,btn:'fill',gap:22,
  head:{k:head&&head.h>112?'two':'row',h:head?Math.min(130,Math.max(56,head.h+24)):76,menu:'c',fix:1,top:0,tone:head?.bg?(dark(head.bg)?'d':'l'):'x',n:5},hero:{k:full2?'full':hero.off||hero.cols===2?'duo':hero.busy<.08?'text':'box',h:Math.min(860,Math.max(340,phone?hero.h*1.1:hero.h)),al:hero.ctr&&!hero.off?'c':'l',tone:L(hbg)<.5?'d':'l',side:hero.off&&hero.segs[0][1]-hero.segs[0][0]>hero.segs[1][1]-hero.segs[1][0]?'l':'r',slide:0},
  an:'up',flow:0,par:0,m:{drawer:1,dock:0,view:true},foot:{k:foot.h>240?'cols':'row'},order,stat:{parts:parts.length}}
}
export async function shot(buf){
 const {default:sharp}=await import('sharp'),im=sharp(buf,{limitInputPixels:40000000}).rotate(),meta=await im.metadata().catch(no),w0=meta.autoOrient?.width||meta.width,W=Math.min(640,w0)
 const {data,info}=await im.flatten({background:'#fff'}).resize({width:W}).removeAlpha().raw().toBuffer({resolveWithObject:true}).catch(no);return readShot(data,info.width,info.height,w0)
}
