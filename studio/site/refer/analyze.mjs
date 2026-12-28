// 계산된 모양에서 디자인 특징만 뽑는다. 상대 사이트의 문구, 사진, 로고, 코드는 결과에 담지 않는다(숫자, 색, 배치, 순서만 남긴다).
import {parseHtml,parseCss,cascade,walk,says,find,color,len} from './parse.mjs'
import {stop} from './net.mjs'
const PC=1440,MO=390
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]}
const hsl=h=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,l=(M+m)/2;return {s:d?d/(1-Math.abs(2*l-1)):0,l,h:!d?0:M===r?((g-b)/d+6)%6*60:M===g?((b-r)/d+2)*60:((r-g)/d+4)*60}}
const mid=(a,d)=>{a=a.filter(x=>Number.isFinite(x)).sort((x,y)=>x-y);return a.length?a[a.length>>1]:d},mode=(a,d)=>{const m=new Map();for(const x of a)m.set(x,(m.get(x)||0)+1);return [...m].sort((x,y)=>y[1]-x[1]||y[0]-x[0])[0]?.[0]??d}
const name=e=>(e.id+' '+[...e.cls].join(' ')).toLowerCase(),kids=e=>e.kids.filter(k=>k.tag)
const seen=(e,k='pc')=>e[k]&&!e[k].off
const px=(e,k,p,W)=>e[k]?.L(e[k].s[p],W)
const bgOf=(e,k='pc')=>{const s=e[k].s,c=color(s['background-color'])||(!/url\(/.test(s.background||'')||/#|rgb/.test(s.background||'')?color(s.background):null);return c&&c.a>.55?c.hex:null}
const picOf=e=>/url\((?!["']?data:image\/svg)/.test(e.pc.s['background-image']||e.pc.s.background||''),grad=e=>/gradient\(/.test(e.pc.s['background-image']||e.pc.s.background||'')
const POP=/(^|[\s_-])(popup|pop|layer_?pop|modal|quick|floating|float_?btn|sky|skip|dim|overlay|loading|preload|cookie|hd_pop|sound_only|blind|sr-only|a11y|top_?btn|btn_?top|side_?bar_?ban)/
// 글과 사진이 얼마나 들었는지
const mass=e=>{if(e.mass!==undefined)return e.mass;let n=0;if(!seen(e))return e.mass=0;for(const k of e.kids)n+=k.tag?mass(k):Math.min(400,k.text.trim().length);if(/^(img|video|iframe|picture|canvas)$/.test(e.tag))n+=90;if(/^(input|select|textarea|button)$/.test(e.tag))n+=25;if(picOf(e))n+=120;return e.mass=n}
export function sheetsOf(doc,css){const out=[];for(const s of css)out.push({media:s.media,rules:s.rules});return out}
export async function load(get,start){
 let page=await get(start),hop=0
 for(;;){
  if(page.mitigated||page.status===403||page.status===429||page.status===503)stop('blocked');if(page.status===401)stop('login');if(page.status===404||page.status===410)stop('missing');if(page.status>=400)stop('down')
  if(page.type&&!/html|xml|text\/plain/.test(page.type))stop('type')
  if(/(^|\/)(login|signin|member\/login|auth)(\.|\/|$)/i.test(page.url.pathname)||/just a moment|cf-challenge|captcha/i.test(page.text.slice(0,6000))&&page.text.length<60000)stop(/login|signin|auth/i.test(page.url.pathname)?'login':'blocked')
  const doc=parseHtml(page.text);let to=''
  walk(doc.root,e=>{if(e.tag==='meta'&&/refresh/i.test(e.attrs['http-equiv']||'')){const m=/url\s*=\s*['"]?([^'"]+)/i.exec(e.attrs.content||'');if(m&&parseFloat(e.attrs.content)<6)to=m[1]}if(e.tag==='frame'&&!to&&e.attrs.src&&!/^about:/.test(e.attrs.src))to=e.attrs.src})
  const plain=says(doc.body).trim();if(!to&&plain.length<60&&!find(doc.body,'img')){const m=/location(?:\.href)?\s*=\s*['"]([^'"]+)['"]|location\.replace\(\s*['"]([^'"]+)['"]/.exec(doc.scripts.map(s=>s.code).join('\n'));if(m)to=m[1]||m[2]
   else{let f='';walk(doc.body,e=>{if(e.tag==='iframe'&&e.attrs.src&&!f)f=e.attrs.src});if(f&&/^(\/|\.|[\w-]+\.(php|html?))/.test(f))to=f}}
  if(!to||hop++>2)return {page,doc}
  let u;try{u=new URL(to,page.url)}catch{return {page,doc}}if(u.href===page.url.href)return {page,doc};page=await get(u)
 }
}
export async function styles(get,doc,url,left){
 const out=[];let n=0;const read=async(u,media,depth=0)=>{if(n++>14||left()<1200)return;let r;try{r=await get(new URL(u,url),{accept:'text/css,*/*;q=0.1',max:1200000})}catch(e){if(['slow'].includes(e.code))return;return}if(r.status!==200||/html/.test(r.type)&&/<html/i.test(r.text))return;const c=parseCss(r.text,r.url);if(depth<2)for(const i of c.imports)await read(i.url,i.media||media,depth+1);out.push({media,rules:c.rules,keys:c.keys||0})}
 for(const s of doc.styles){if(s.css!==undefined){const c=parseCss(s.css,url);for(const i of c.imports)await read(i.url,i.media);out.push({media:s.media,rules:c.rules,keys:c.keys||0})}else if(!/fonts\.googleapis|font-awesome|fontawesome|xeicon/i.test(s.href))await read(s.href,s.media)}
 return out
}
const SLIDE=/(swiper|slick|owl|bx-?slider|bxslider|flexslider|splide|carousel|slider|slide|rolling|glide)/
// 한 줄에 몇 칸인지
function cols(e,k,n){
 const x=e[k],list=kids(e).filter(c=>seen(c,k)&&c[k].pos!=='absolute');if(!x||!list.length)return 1
 if(x.n>0)return Math.min(x.n,8)
 const g=x.L(x.s.gap||x.s['column-gap'],x.w)||0,w=mid(list.map(c=>{const b=c[k].s['flex-basis'],f=c[k].s.flex||'';const v=c[k].L(b&&b!=='auto'?b:/%|px/.test(f)?f.split(/\s+/).at(-1):c[k].s.width,x.w)??c[k].L(c[k].s['max-width'],x.w);const m=len(c[k].s['margin-right'],{pct:x.w,em:16,rem:16})||0;return v?v+(k==='pc'||m?m:0):NaN}))
 if(x.n===-1||list.some(c=>/left|right/.test(c[k].s.float||'')||/inline-block|table-cell/.test(c[k].d))){
  if(w)return Math.max(1,Math.min(8,Math.floor((x.w+g+2)/(w+g))));if(x.n===-1)return /wrap/.test(x.s['flex-wrap']||x.s['flex-flow']||'')&&!/nowrap/.test(x.s['flex-wrap']||'')?Math.min(4,list.length):Math.min(8,list.length)
  return Math.min(4,list.length)}
 if(e.tag==='tr')return list.length;if(e.tag==='tbody'||e.tag==='table')return 1
 return 1
}
const sig=e=>e.tag+(e.cls.size?'.'+[...e.cls].filter(c=>!/\d|active|on$|first|last|current|even|odd|aos|wow|delay/.test(c)).sort().join('.'):'')
function ratioOf(im){const w=+im.attrs.width||px(im,'pc','width',im.pc?.P?.w),h=+im.attrs.height||px(im,'pc','height');return w&&h&&h<2000?w/h:0}
const pics=e=>{const o=[];walk(e,k=>{if(!seen(k))return false;if(k.tag==='img'||picOf(k)&&k!==e)o.push(k)});return o}
// 같은 모양이 되풀이되는 묶음 가운데 가장 큰 것
function group(sec){
 let best=null,top=0;const test=e=>{
  if(!seen(e))return;const L=kids(e).filter(c=>seen(c)&&mass(c)>0&&!/^(br|hr|script|option)$/.test(c.tag));if(L.length<2)return;const m=new Map();for(const c of L){const k=sig(c);if(!m.has(k))m.set(k,[]);m.get(k).push(c)}
  const [k,R]=[...m].sort((a,b)=>b[1].length-a[1].length)[0]||[];if(!R||R.length<2||R.length<L.length*.6)return
  const w=R.reduce((n,c)=>n+Math.min(260,mass(c)),0)*(R.length>2?1.15:.7);if(w>top){top=w;best={e,list:R}}}
 test(sec);walk(sec,e=>{if(!seen(e))return false;if(/^(select|nav|p|table)$/.test(e.tag)&&e.tag!=='table')return false;test(e)});if(!best)return null
 const {e,list}=best,P=list.map(c=>pics(c)),img=P.filter(x=>x.length).length/list.length;let c=cols(e,'pc'),m=cols(e,'m');if(c===1&&list.length===1)c=1
 const slide=SLIDE.test(name(e)+' '+name(e.up||e)+' '+name(e.up?.up||e)+' '+[...list[0].cls].join(' '));const r=mid(P.flatMap(x=>x.slice(0,1)).map(ratioOf).filter(Boolean),0)
 const card=list.map(x=>[x,...kids(x),...kids(x).flatMap(kids)]).flat().filter(x=>x.pc),has=(f)=>card.filter(f).length>=Math.max(2,list.length*.5)
 const isBox=x=>x.pc.box>x.pc.P?.w*.5,size=mid(P.flatMap(x=>x.slice(0,1)).map(im=>px(im,'pc','width',im.pc.P?.w)||+im.attrs.width).filter(Boolean),0)
 return {e,n:list.length,c,m,img,slide,r,size,text:mid(list.map(x=>says(x).trim().length),0),radius:mid(card.filter(isBox).map(x=>px(x,'pc','border-radius',100)).filter(v=>v>0),0),shadow:has(x=>x.pc.s['box-shadow']&&x.pc.s['box-shadow']!=='none'),line:has(x=>/\d/.test(x.pc.s.border||x.pc.s['border-width']||'')&&!/^0|none/.test(x.pc.s.border||'')),fill:has(x=>{const b=isBox(x)&&bgOf(x);return b&&b!=='#ffffff'}),over:0,al:mode(list.map(x=>x.pc.s['text-align']==='center'||kids(x).some(k=>k.pc?.s['text-align']==='center')?'c':'l'),'l'),gap:px(e,'pc','gap',e.pc.w)??px(e,'pc','column-gap',e.pc.w)}
}
const count=(e,f)=>{let n=0;walk(e,k=>{if(!seen(k))return false;if(f(k))n++});return n}
const heads=e=>{const o=[];walk(e,k=>{if(!seen(k))return false;const own=k.kids.filter(x=>!x.tag).map(x=>x.text.trim()).join('');if(own.length>1&&own.length<70||/^h[1-4]$/.test(k.tag)&&says(k).trim())o.push({k,fs:Math.max(k.pc.fs,...kids(k).filter(c=>c.pc&&says(c).trim()).map(c=>c.pc.fs)),m:k.m?.fs,t:says(k).trim(),h:/^h[1-4]$/.test(k.tag)})});return o}
const WORD={inquiry:/상담|문의|신청|견적|예약|접수|contact|inquiry|estimate/i,steps:/절차|과정|순서|진행|방법|step|process|how to/i,faq:/자주|질문|궁금|faq|q&a/i,reviews:/후기|리뷰|review|testimonial/i,visit:/오시는|찾아오|지도|위치|약도|location|map/i,notices:/공지|소식|뉴스|블로그|게시|news|notice|blog/i,gallery:/갤러리|사진|포트폴리오|시공|사례|gallery|portfolio|works/i,story:/소개|인사말|왜|특징|장점|약속|about|why|story/i,price:/가격|요금|비용|시세|price/i,board:/실시간|현황|내역|최근|realtime|live/i}
function describe(sec){
 const H=heads(sec),big=H.slice().sort((a,b)=>(b.fs+(b.h?6:0))-(a.fs+(a.h?6:0)))[0],G=group(sec),n=name(sec),im=pics(sec),inp=count(sec,k=>/^(input|select|textarea)$/.test(k.tag)&&!/hidden|submit|button|image/.test(k.attrs.type||'')),t=says(sec).trim()
 let bg=null,photo=picOf(sec),g=grad(sec),x=sec;for(let i=0;i<3&&!bg&&!photo;i++){bg=bgOf(x);photo=picOf(x);const k=kids(x).filter(c=>seen(c)&&mass(c)>0);if(k.length!==1)break;x=k[0]}
 const first=kids(sec).filter(seen),abs=first.find(k=>/absolute|fixed/.test(k.pc.pos)&&(find(k,'img')||find(k,'video')||k.tag==='img'||k.tag==='video'||picOf(k))&&!says(k).trim());if(abs)photo=true
 const tone=big?color(big.k.pc.s.color)?.hex:null,wide=im.some(i=>(px(i,'pc','width',i.pc.P?.w)||+i.attrs.width||0)>=PC*.72||/100%|100vw/.test(i.pc.s.width||'')&&(i.pc.P?.w||0)>=PC*.72)
 let split=null;const row=(function dig(e,d){if(d>4)return null;const L=kids(e).filter(k=>seen(k)&&mass(k)>0&&k.pc.pos!=='absolute');if(L.length===1)return dig(L[0],d+1);if(L.length===2){const c=cols(e,'pc');const A=L.map(k=>[pics(k).length,says(k).trim().length]);if(c>=2&&(A[0][0]&&A[1][1]>20&&A[0][1]<A[1][1]*.7||A[1][0]&&A[0][1]>20&&A[1][1]<A[0][1]*.7))return {side:A[0][0]&&A[0][1]<A[1][1]?'l':'r'}}for(const k of L){const r=dig(k,d+1);if(r)return r}return null})(sec,0);split=row
 const head=H.find(h=>h.h)||big,al=head?.k.pc.s['text-align']==='center'||/center/.test(head?.k.up?.pc?.s['text-align']||'')?'c':head?.k.pc.s['text-align']==='right'?'r':'l'
 const pad=(sec.pc.pad[0]+sec.pc.pad[2])/2||(kids(sec).filter(seen).length===1?(k=>(k.pc.pad[0]+k.pc.pad[2])/2)(kids(sec).filter(seen)[0]):0)
 return {e:sec,n,t,H,big,head,G,im,inp,bg,photo,g,tone,wide,split,al,pad,h:sec.pc.h,video:!!count(sec,k=>k.tag==='video'||k.tag==='iframe'&&/youtube|vimeo/.test(k.attrs.src||'')),map:!!count(sec,k=>k.tag==='iframe'&&/map/.test(k.attrs.src||'')||/(^|[_-])(map|daum_map|kakao_?map)($|[_-])/.test(name(k))),fold:count(sec,k=>k.tag==='details'||/accordion|toggle|faq/.test(name(k))),rows:count(sec,k=>k.tag==='tr'),btns:count(sec,k=>k.tag==='a'||k.tag==='button'),slide:!!count(sec,k=>SLIDE.test(name(k)))||SLIDE.test(n),mass:mass(sec)}
}
function kind(d,i,last){
 const w=(d.n+' '+(d.head?.t||'')+' '+d.H.slice(0,3).map(h=>h.t).join(' ')).slice(0,260),is=k=>WORD[k].test(w),G=d.G
 if(d.inp>=3)return 'inquiry';if(d.map)return 'visit';if(is('faq')&&(d.fold||G))return 'faq';if(is('reviews')&&G)return 'reviews'
 if(G&&(G.n>=7&&G.img<.3&&G.text<90&&(is('board')||d.rows>6)))return 'board';if(d.rows>3&&d.im.length<3)return is('price')?'price':'board'
 if(G&&is('steps')&&G.n>=3&&G.n<9)return 'steps';if(d.video&&!G)return 'video'
 if(is('notices')&&G&&G.n>=3)return 'notices'
 if(d.split&&(!G||G.n<3||G.img<.4))return 'story'
 if(G&&G.n>=3){if(G.img>=.6)return G.text<14&&(!G.size||G.size>150)?'gallery':is('gallery')?'gallery':G.size&&G.size<=110||G.n>=4&&G.n<=8&&G.r&&G.r>.7&&G.r<1.4&&G.size&&G.size<=130?'quick':'items';if(G.text<26&&G.n<=10)return 'quick';return G.n<=8?'steps':'notices'}
 if(is('visit'))return 'visit'
 if((d.photo||d.wide)&&d.t.length<240)return 'panel';if(d.t.length<170)return 'banner';return 'story'
}
// 읽은 자리를 글로 남긴다. 프리뷰에서 실제 사이트를 맞춰 볼 때만 쓴다.
export function trace(doc,D,header){
 const line=(e,d)=>' '.repeat(d)+e.tag+(e.id?'#'+e.id:'')+[...e.cls].slice(0,3).map(c=>'.'+c).join('')+(e.pc?` ${e.pc.hide?'숨김 ':''}${e.pc.d}/${e.pc.pos}${e.pc.s.float?'/'+e.pc.s.float:''} w${Math.round(e.pc.box)} h${Math.round(e.pc.h||0)} ${bgOf(e)||''} ${e.pc.s.color||''}`:''),out=[]
 ;(function go(e,d){if(out.length>60||d>8)return;out.push(line(e,d));for(const k of kids(e))go(k,d+1)})(header||doc.body,0)
 return {head:out,parts:D.map(d=>`${line(d.e,0)} | ${kind(d)} 글${d.mass} 사진${d.im.length}${d.photo?' 배경사진':''}${d.wide?' 넓은사진':''}${d.G?` 칸${d.G.c}x${d.G.n}${d.G.slide?' 넘김':''}`:''} "${says(d.e).trim().replace(/\s+/g,' ').slice(0,46)}"`)}
}
export function measure(doc,css,url,note){
 cascade(doc,css,PC);cascade(doc,css,MO);const B=doc.body;mass(B)
 const html=doc.scripts.map(s=>s.src+' '+s.code.slice(0,4000)).join('\n'),all=[];walk(B,e=>{all.push(e)})
 const text=says(B).trim().length,shown=all.filter(e=>seen(e))
 if(all.some(e=>e.tag==='input'&&/password/i.test(e.attrs.type||'')&&seen(e))&&text<700)stop('login')
 if(B.mass<260||shown.length<18){if(doc.scripts.length>1||/__next|id="(root|app)"|webpack|vite/i.test(html+all.slice(0,6).map(name).join(' ')))stop('script');stop('empty')}
 // ---- 위, 아래, 본문 덩어리
 let header=null,footer=null;const parts=[];const isHead=e=>e.tag==='header'||/(^|[\s_-])(header|hd|gnb_?wrap|head|top_?wrap|navbar|site-header)($|[\s_-])/.test(name(e))&&mass(e)<B.mass*.5,isFoot=e=>e.tag==='footer'||/(^|[\s_-])(footer|ft|foot|copyright)($|[\s_-])/.test(name(e))
 ;(function open(e,depth){
  const L=kids(e).filter(k=>seen(k)&&mass(k)>0)
  for(const k of L){
   const nm=name(k);if(isHead(k)&&!parts.length&&!(find(k,'main')||find(k,'footer'))){header=header&&mass(header)>mass(k)?header:k;continue}if(isFoot(k)&&mass(k)<B.mass*.5){footer=k;continue}
   if(POP.test(' '+nm)&&mass(k)<B.mass*.45||/fixed/.test(k.pc.pos)&&mass(k)<B.mass*.4||k.pc.pos==='absolute'&&mass(k)<B.mass*.15&&depth<3)continue
   const C=kids(k).filter(c=>seen(c)&&mass(c)>0),heavy=mass(k)>B.mass*.42&&k.tag!=='section',wrap=/(^|[\s_-])(wrap|wrapper|container|content|contents|main|page|root|app|body|inner|__next|site|sub|layout|elementor|index|latest_?wrap|idx|fullpage|scroll)/.test(' '+nm)||k.tag==='main'||k.tag==='form'&&mass(k)>B.mass*.6
   const side=cols(k,'pc')>1&&C.length>1
   if(depth<12&&C.length&&!side&&(heavy||wrap&&C.length>1&&mass(k)>B.mass*.2&&!repeated(C)||C.length===1&&mass(k)>B.mass*.3)){open(k,depth+1);continue}
   if(mass(k)>=22||k.pc.h>150&&picOf(k))parts.push(k)
  }
 })(B,0)
 function repeated(C){const s=C.map(sig);return C.length>2&&new Set(s).size===1&&C.every(c=>mass(c)<B.mass*.08)}
 if(!header)header=shown.find(e=>(e.tag==='nav'||isHead(e))&&mass(e)<B.mass*.4)||null
 let D=parts.map(describe).filter(d=>d.t.length>3||d.im.length||d.photo)
 // 제목만 따로 떨어진 덩어리는 다음 덩어리에 붙인다
 D=D.filter((d,i)=>!(d.mass<70&&!d.photo&&!d.im.length&&!d.inp&&!(d.G?.n>2)&&D[i+1]))
 if(D.length<2)stop(doc.scripts.length>4&&text<600?'script':'empty')
 // ---- 첫 화면
 const top=D.slice(0,3),heroAt=Math.max(0,top.findIndex(d=>/visual|banner|hero|slide|swiper|(^|[\s_-])(kv|mv|mvisual|main_?v|intro|cover|billboard)/.test(d.n)||d.photo||d.wide||d.video||(d.big?.fs||0)>=34&&d.t.length<400)),h0=D[heroAt],rest=D.filter((_,i)=>i!==heroAt)
 const hImg=h0.im.map(i=>[i,ratioOf(i),px(i,'pc','width',i.pc.P?.w)||+i.attrs.width||0]).sort((a,b)=>b[2]-a[2])[0],deep=(e,f,d=0)=>{let v=f(e);if(v||d>4)return v;for(const k of kids(e)){if(!seen(k))continue;v=deep(k,f,d+1);if(v)return v}return 0}
 let hh=deep(h0.e,e=>e.pc.h>=240&&e.pc.h<1400?e.pc.h:0)||(hImg?.[1]&&(h0.wide||h0.photo)?PC/hImg[1]:0)||0;const boxed=h0.e.pc.w<PC-60||deep(h0.e,e=>(e.pc.box<PC-60&&e.pc.box>700&&(picOf(e)||px(e,'pc','border-radius',100)>8&&pics(e).length))?1:0)
 const textHero=!h0.photo&&!h0.wide&&!h0.im.length&&!h0.video,hk=h0.split?'duo':textHero?'text':boxed?'box':'full',slides=/swiper|slick|owl|bxslider|flexslider|carousel|slide/.test(h0.n)||h0.slide&&(h0.G?.n||0)>1
 const heroTone=h0.photo||h0.wide?(h0.tone&&lum(h0.tone)<.35&&!h0.g?'l':'d'):h0.bg&&lum(h0.bg)<.35?'d':'l'
 // ---- 위쪽 줄
 const HD={k:'row',h:80,menu:'c',fix:0,top:0,tone:'l',call:0,n:0}
 if(header){
  const L=[];walk(header,e=>{if(!seen(e))return false;L.push(e)});const nav=L.find(e=>e.tag==='nav')||L.find(e=>/(gnb|menu|nav)/.test(name(e))&&mass(e)>8),bars=kids(header).filter(k=>seen(k)&&mass(k)>0),logo=L.find(e=>/logo/.test(name(e)))||L.find(e=>e.tag==='img')
  HD.fix=[header,...L.slice(0,4)].some(e=>/fixed|sticky/.test(e.pc.pos))||/sticky|scroll.{0,80}(fixed|sticky)/i.test(html)&&/(fixed|sticky)/.test(html)?1:0;HD.top=/tnb|top_?bar|util|topmenu/.test(L.map(name).join(' '))?1:0
  const inNav=e=>{for(let x=e;x&&x!==header;x=x.up)if(x===nav)return true},b=bgOf(header)||L.slice(0,6).filter(e=>!inNav(e)&&!/tnb|top_?bar|util/.test(name(e))&&e.pc.box>700).map(e=>bgOf(e)).find(Boolean);HD.tone=[header,...L.slice(0,5)].some(e=>/absolute|fixed/.test(e.pc.pos)&&e.pc.box>700)&&!b&&(h0.photo||h0.wide||h0.video)?'x':b&&lum(b)<.3?'d':'l'
  const f=(e,w)=>{let x=0,k=e;while(k&&k!==header){const p=k.up;if(!p?.pc)break;const s=kids(p).filter(c=>seen(c)&&mass(c)>0&&c.pc.pos!=='absolute');if(s.length>1&&cols(p,'pc')>1)return s.indexOf(k)/(s.length-1);if(p.pc.s['text-align']==='center')x=.5;k=p}return x}
  const row=nav&&logo&&(function same(a,b){let k=a;while(k&&k!==header.up){if((function inn(e){return e===b||kids(e).some(inn)})(k))return k;k=k.up}return null})(logo,nav),one=row&&cols(row,'pc')>1
  HD.k=logo&&!one&&nav?(logo.pc.s['text-align']==='center'||logo.up?.pc?.s['text-align']==='center'||/auto/.test(logo.pc.s.margin||'')?'mid':'two'):'row'
  const tall=header.pc.h||mid(L.filter(e=>e.pc.h>=44&&e.pc.h<=160&&e.pc.box>700).map(e=>e.pc.h),0);if(HD.k!=='row'&&tall&&tall<=112&&!(logo.pc.h>tall*.8&&nav.pc.h>=36&&logo.pc.h+nav.pc.h<=tall+4)){HD.k='row';HD.flat=1}
  if(nav&&one){const s=kids(row).filter(k=>seen(k)&&mass(k)>0),at=s.findIndex(k=>(function inn(e){return e===nav||kids(e).some(inn)})(k));HD.menu=/flex-end|right/.test((row.pc.s['justify-content']||'')+(nav.pc.s['text-align']||''))||at===s.length-1?'r':at===1&&s.length===2?'r':at===1?'c':'l'}else HD.menu=HD.flat?(/right/.test((nav.pc.s.float||'')+(nav.up?.pc?.s.float||''))||nav.pc.s.right!==undefined&&nav.pc.s.left===undefined?'r':'c'):nav&&(nav.pc.s['text-align']==='center'||/center|space/.test(nav.pc.s['justify-content']||'')||HD.k==='mid')?'c':'l'
  delete HD.flat;if(HD.k!=='row'&&nav){let k=nav,c=null;while(k&&k!==header&&!c){c=bgOf(k);k=k.up}if(!c)c=L.filter(e=>e.pc.box>700&&(function inn(x){return x===e||kids(x).some(inn)})(nav)).map(e=>bgOf(e)).find(Boolean)||null;if(c&&c!==(bgOf(header)||bgOf(B)||'#ffffff'))HD.nav=c}
  HD.h=Math.round(Math.min(150,Math.max(52,header.pc.h||mid(L.filter(e=>e.pc.h>=44&&e.pc.h<=160).map(e=>e.pc.h),0)||(HD.k==='row'?80:124))));HD.n=nav?Math.min(9,count(nav,e=>e.tag==='a'&&e.up.tag!=='a'&&says(e).trim())):0;HD.call=/tel:|0\d{1,2}-\d{3,4}-\d{4}|1\d{3}-\d{4}/.test(L.map(e=>e.attrs.href||'').join(' ')+says(header))?1:0
 }
 // ---- 크기, 색, 글자
 const wraps=shown.map(e=>e.pc.box).filter(w=>w>=880&&w<=1270).concat(shown.map(e=>px(e,'pc','max-width',PC)).filter(w=>w>=880&&w<=1800)),width=Math.round(mode(wraps.map(w=>Math.round(w/10)*10),1200))
 const accent=new Map(),add=(c,w)=>{if(!c||c.a<.6)return;const x=hsl(c.hex);if(x.s<.28||x.l<.12||x.l>.86)return;accent.set(c.hex,(accent.get(c.hex)||0)+w)}
 for(const e of shown){const s=e.pc.s,btn=e.tag==='button'||/btn|button/.test(name(e))||e.tag==='a'&&e.pc.pad[1]>9&&bgOf(e);add(color(s['background-color']||(!/url|gradient/.test(s.background||'')?s.background:'')),btn?9:e.pc.box>900?4:2);if(/^(h[1-4]|strong|b|em|span|a)$/.test(e.tag)&&e.kids.some(k=>!k.tag&&k.text.trim())&&s.color!==e.pc.P?.s.color)add(color(s.color),/^h|strong|b|em/.test(e.tag)?1.6:.7);if(/\d/.test(s['border-bottom']||s.border||''))add(color(s['border-bottom']||s['border-color']||s.border),1)}
 const top2=[...accent].sort((a,b)=>b[1]-a[1]),A=top2[0]?.[0]||null,near=(a,b)=>{const d=Math.abs(hsl(a).h-hsl(b).h);return Math.min(d,360-d)<32},A2=top2.find(([c])=>A&&!near(c,A))?.[0]||null
 const page=bgOf(B)||'#ffffff',ink=color(B.pc?.s.color)?.hex||mode(shown.filter(e=>e.tag==='p').map(e=>color(e.pc.s.color)?.hex).filter(Boolean),'#222222')
 const btns=shown.filter(e=>(e.tag==='button'||/(^|[\s_-])(btn|button|more)/.test(name(e))||e.tag==='a')&&e.pc.pad[1]>=8&&e.pc.pad[1]<=80&&says(e).trim().length<20&&(bgOf(e)||/\d/.test(e.pc.s.border||''))),btnR=mid(btns.map(e=>px(e,'pc','border-radius',50)??0),6),fill=btns.filter(e=>bgOf(e)).length>=btns.length/2
 const hs=rest.map(d=>d.head).filter(h=>h&&h.fs>=17),h2=mid(hs.map(h=>h.fs),30),h2m=mid(hs.map(h=>h.m||h.fs),24),bodyFs=mid(shown.filter(e=>/^(p|li|dd|span|td)$/.test(e.tag)&&e.kids.some(k=>!k.tag&&k.text.trim().length>18)).map(e=>e.pc.fs),16)
 const h1=Math.max(h0.big?.fs||0,h0.H.find(h=>h.h)?.fs||0)||Math.min(60,h2*1.4),fam=(mode(shown.filter(e=>/^h|^p$/.test(e.tag)).map(e=>e.pc.s['font-family']).filter(Boolean),B.pc?.s['font-family']||'')+' '+(hs[0]?.k.pc.s['font-family']||'')).toLowerCase()
 const font=/serif kr|myeongjo|명조|batang|바탕|ridibatang|maruburi|\bserif\b(?!.*sans)/.test(fam.replace(/sans-serif/g,''))?'serif':/jua|주아|bmjua|cafe24|gmarket|tmon|여기어때/.test(fam)?'jua':/gowun|고운|round|nanumsquareround|dodum(?!,)/.test(fam)&&/gowun|round/.test(fam)?'round':/plex/.test(fam)?'plex':'pretendard'
 const gs=rest.map(d=>d.G).filter(Boolean),cards=gs.filter(g=>g.img>.5||g.line||g.shadow||g.fill),rad=mid(cards.map(g=>g.radius),0),bgs=rest.map(d=>d.bg).filter(b=>b&&b!==page),lsv=mid(hs.map(h=>{const v=h.k.pc.s['letter-spacing'];const n=v&&h.k.pc.L(v,0);return n?n/h.fs*100:NaN}),-3)
 const aos=shown.map(e=>(e.attrs['data-aos']||'')+' '+(e.cls.has('wow')?name(e):'')).join(' '),an=/zoom/.test(aos)?'zoom':/left|right|slide/.test(aos)&&!/up/.test(aos)?'side':/fade-?(up|down)|up/i.test(aos)?'up':/\baos\b|wow\.(min\.)?js|gsap|scrolltrigger|scrollreveal|scrolla|intersectionobserver/i.test(html+aos)||shown.some(e=>/animate|reveal|fade/.test(name(e)))?'fade':'none'
 const flow=/marquee|rolling|ticker/.test(shown.map(name).join(' '))||shown.some(e=>e.tag==='marquee'),fixedBg=shown.some(e=>e.pc.s['background-attachment']==='fixed')||/parallax/.test(html+shown.map(name).join(' '))
 const mob={drawer:all.some(e=>/ham|burger|menu_?(btn|open|toggle)|btn_?(menu|all)|m_?menu|sitemap|toggle|gnb_?m|mobile/.test(name(e))&&e.m&&!e.m.off),dock:all.some(e=>e.m&&!e.m.off&&/fixed/.test(e.m.pos)&&e.m.L(e.m.s.bottom,0)===0&&mass(e)<400),view:!!(function v(n){for(const k of n.kids||[]){if(k.tag==='meta'&&/viewport/i.test(k.attrs.name||''))return true;if(k.tag&&v(k))return true}})(doc.root)}
 // ---- 본문 순서
 const order=[],clampN=(v,a,b)=>Math.min(b,Math.max(a,Math.round(v)))
 for(const d of rest.slice(0,26)){
  const t=kind(d),G=d.G,x={};let bg=d.bg;if(d.photo&&t!=='panel')x.bg='dark';else if(bg&&bg!==page){const L=lum(bg),S=hsl(bg).s;x.bg=L<.25?'dark':S>.3&&L<.72?'accent':'soft'}
  x.al=d.al==='c'?'c':'l';if(d.pad>8)x.p=clampN(d.pad,16,170)
  if(G&&!/^(story|banner|panel|visit|inquiry)$/.test(t)){x.c=clampN(G.slide&&G.c>6?4:G.c,1,6);x.m=clampN(G.m,1,3);if(t==='items'&&x.c===1)x.c=3;if(G.r>.3&&G.r<4)x.r=G.r>1.65?'16/9':G.r>1.2?'4/3':G.r>.88?'1/1':G.r>.7?'4/5':'3/4';if(G.slide)x.s=1;x.st=G.fill?'fill':G.shadow?'up':G.line?'line':'plain';x.ca=G.al;x.n=G.n}
  if(t==='story'&&d.split)x.f=d.split.side==='r'?1:0
  order.push({t,x})
 }
 note?.(trace(doc,D,header))
 return {v:1,host:url.hostname.replace(/^www\./,''),
  c:{bg:page,ink,accent:A,accent2:A2,nav:HD.nav||null,soft:bgs.find(b=>lum(b)>.62)||null,dark:bgs.find(b=>lum(b)<.25)||null,head:header&&(bgOf(header)||null),foot:footer&&(bgOf(footer)||kids(footer).map(k=>k.pc&&bgOf(k)).find(Boolean)||null)},
  w:clampN(width,900,1600),pad:mid(D.map(d=>d.pad).filter(p=>p>8),0),
  t:{font,h1,h1m:h0.big?.m||0,h2,h2m,b:bodyFs,hw:mid(hs.map(h=>h.k.pc.fw),700),ls:lsv,lh:0},
  r:{card:rad,btn:btnR},sh:cards.filter(g=>g.shadow).length>cards.length/3?1:0,ln:cards.filter(g=>g.line).length>cards.length/3?1:0,btn:fill?'fill':'line',gap:mid(gs.map(g=>g.gap),0),
  head:HD,hero:{k:hk,h:Math.round(hh),al:h0.al,tone:heroTone,slide:slides?1:0,side:h0.split?.side||'r',bg:h0.bg,form:h0.inp>=3?1:0,at:heroAt},
  an,flow:flow?1:0,par:fixedBg?1:0,m:mob,foot:{k:footer?(count(footer,e=>e.tag==='a')>9||cols(footer,'pc')>2||kids(footer).some(k=>k.pc&&cols(k,'pc')>2)?'cols':footer.pc.s['text-align']==='center'||kids(footer).some(k=>k.pc?.s['text-align']==='center')?'mid':'row'):'row'},
  order,stat:{nodes:shown.length,rules:css.reduce((n,s)=>n+s.rules.length,0),parts:D.length}}
}
