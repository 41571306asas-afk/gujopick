// 계산된 모양에서 디자인 특징만 뽑는다. 상대 사이트의 문구, 사진, 로고, 코드는 결과에 담지 않는다(숫자, 색, 배치, 순서만 남긴다).
import {parseHtml,parseCss,cascade,walk,says,find,color,len,box} from './parse.mjs'
import {stop} from './net.mjs'
const PC=1440,MO=390
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]}
const hsl=h=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,l=(M+m)/2;return {s:d?d/(1-Math.abs(2*l-1)):0,l,h:!d?0:M===r?((g-b)/d+6)%6*60:M===g?((b-r)/d+2)*60:((r-g)/d+4)*60}}
const mid=(a,d)=>{a=a.filter(x=>Number.isFinite(x)).sort((x,y)=>x-y);return a.length?a[a.length>>1]:d},mode=(a,d)=>{const m=new Map();for(const x of a)m.set(x,(m.get(x)||0)+1);return [...m].sort((x,y)=>y[1]-x[1]||y[0]-x[0])[0]?.[0]??d}
const name=e=>(e.id+' '+[...e.cls].join(' ')).toLowerCase(),kids=e=>e.kids.filter(k=>k.tag)
const seen=(e,k='pc')=>e[k]&&!e[k].off
const px=(e,k,p,W)=>e[k]?.L(e[k].s[p],W)
const bgOf=(e,k='pc')=>{const s=e[k].s,c=color(s['background-color'])||(!/url\(/.test(s.background||'')||/#|rgb/.test(s.background||'')?color(s.background):null);return c&&c.a>.55?c.hex:null}
// 구역 전체에 ::before 로 깔아 둔 바탕
const underOf=e=>{for(const k of ['before','after']){const p=e.pc.ps?.[k];if(!p||p.display==='none'||!/absolute|fixed/.test(p.position||'')||!(p.inset||/100/.test(p.width||'')&&(p.height||p.bottom!==undefined)||p.left!==undefined&&p.right!==undefined&&p.bottom!==undefined))continue;const c=color(p['background-color'])||(!/url\(|gradient/.test(p.background||'')?color(p.background):null);if(c&&c.a>.55)return c.hex}return null}
const zoneOf=e=>bgOf(e)||underOf(e)
const tilt=e=>{const m=/rotate\(\s*(-?[\d.]+)deg/.exec(e.pc.s.transform||'')||/^(-?[\d.]+)deg$/.exec(e.pc.s.rotate||'');return m?+m[1]:0}
const picOf=e=>/url\((?!["']?data:image\/svg)/.test(e.pc.s['background-image']||e.pc.s.background||''),grad=e=>/gradient\(/.test(e.pc.s['background-image']||e.pc.s.background||'')
const POP=/(^|[\s_-])(popup|pop|layer_?pop|modal|quick|floating|float_?btn|sky|skip|dim|overlay|loading|preload|cookie|hd_pop|sound_only|spinner|loader|splash|blind|sr-only|a11y|top_?btn|btn_?top|side_?bar_?ban)/
// 글과 사진이 얼마나 들었는지
const mass=e=>{if(e.mass!==undefined)return e.mass;let n=0;if(!seen(e))return e.mass=0;for(const k of e.kids)n+=k.tag?mass(k):Math.min(400,k.text.trim().length);if(/^(img|video|iframe|picture|canvas)$/.test(e.tag))n+=90;if(/^(input|select|textarea|button)$/.test(e.tag))n+=25;if(picOf(e))n+=120;return e.mass=n}
// 높이가 적혀 있지 않은 줄은 안에 든 것으로 어림한다
const INL=/^(inline|contents)$/
const tallOf=(e,d=0)=>{
 if(!seen(e)||/absolute|fixed/.test(e.pc.pos)||d>9)return 0;if(e.pc.h&&e.pc.h<2400)return e.pc.h
 const P=e.pc.pad[0]+e.pc.pad[2],lh=e.pc.s['line-height'],one=(/^[\d.]+$/.test(lh||'')?+lh*e.pc.fs:e.pc.L(lh,e.pc.fs))||e.pc.fs*1.5;if(e.tag==='img'||e.tag==='svg'){const r=ratioOf(e),w=px(e,'pc','width',e.pc.P?.w)||+e.attrs.width||0;return r&&w?w/r:+e.attrs.height||0}
 const L=kids(e).filter(k=>seen(k)&&(mass(k)>0||k.pc.h)&&!/absolute|fixed/.test(k.pc.pos));if(!L.length||L.every(k=>INL.test(k.pc.d)&&k.tag!=='img')){const t=says(e).trim().length,b=find(e,'br')?1:0;return P+(t?one*Math.max(1+b,Math.ceil(t*e.pc.fs*.86/Math.max(80,e.pc.w||1200))):0)}
 const side=cols(e,'pc')>1||L.every(k=>/left|right/.test(k.pc.s.float||'')),H=L.map(k=>{const m=box(k.pc.s,'margin',k.pc,e.pc.w);return tallOf(k,d+1)+Math.max(0,m[0])+Math.max(0,m[2])}),g=px(e,'pc','row-gap')??px(e,'pc','gap')??0
 if(!side)return P+H.reduce((a,b)=>a+b,0)+(/flex|grid/.test(e.pc.d)?g*(L.length-1):0);const n=e.pc.n>0?e.pc.n:L.length;let t=0;for(let i=0;i<H.length;i+=n)t+=Math.max(...H.slice(i,i+n))+(i?g:0);return P+t
}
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
 const isBox=x=>x.pc.box>x.pc.P?.w*.5||x.pc.P?.n===-1,size=mid(P.flatMap(x=>x.slice(0,1)).map(im=>px(im,'pc','width',im.pc.P?.w)||+im.attrs.width).filter(Boolean),0)
 // 사진을 칸 전체에 깔고 글을 얹었는지, 칸 높이가 섞였는지, 글과 답이 좌우로 엇갈리는지, 묶음 전체가 둥근 판 위에 있는지
 const tall=list.map(x=>x.pc.h||Math.max(0,...kids(x).map(k=>k.pc?.h||0))).filter(v=>v>=130),high=mid(tall,0),hs=new Set(tall.map(v=>Math.round(v/16))),cover=list.filter((x,i)=>says(x).trim().length>5&&(picOf(x)||P[i].some(im=>{let a=im;while(a&&a!==x){if(a.pc?.pos==='absolute')return !size||size>190;a=a.up}return false}))).length/list.length
 const talk=list.filter(x=>{const K=(kids(x).length===1?kids(kids(x)[0]):kids(x)).filter(k=>seen(k)&&says(k).trim().length>3);return K.length===2&&K.every(k=>bgOf(k)&&px(k,'pc','border-radius',100)>5)&&bgOf(K[0])!==bgOf(K[1])}).length/list.length
 let pan=null;for(let x=e;x&&x!==sec.up;x=x.up){const v=px(x,'pc','border-radius',100)||0;if(v>=12&&x.pc.box>=700&&bgOf(x)){pan={r:v,bg:bgOf(x)};break}}
 const wide1=list.map(x=>x.pc.box).filter(Boolean),flat=x=>/^(grid|flex)$/.test(x.pc.d)&&!/column/.test(x.pc.s['flex-direction']||'')&&kids(x).some(k=>k.tag==='img'&&seen(k)),sum=wide1.reduce((a,b)=>a+b,0),spin=[e,e.up,e.up?.up].some(q=>q?.pc&&q!==sec.up&&/infinite/.test((q.pc.s.animation||'')+(q.pc.s['animation-iteration-count']||''))),column=/column/.test(e.pc.s['flex-direction']||''),run=/flex/.test(e.pc.d)&&!column&&!/wrap$/.test(e.pc.s['flex-wrap']||'')&&list.length>5&&(wide1[0]<PC*.4&&sum>e.pc.box*1.3||spin||/max-content/.test(e.pc.s.width||''))
 const down=list.length>=5&&c===1&&(()=>{for(let x=e,i=0;x&&x!==sec.up&&i<4;x=x.up,i++){const h=px(x,'pc','max-height',900)||x.pc.h||0;if(/hidden|auto|scroll/.test((x.pc.s.overflow||'')+(x.pc.s['overflow-y']||''))&&h>=150&&h<=720&&(list[0].pc.h||px(kids(list[0])[0]||list[0],'pc','height')||60)*list.length>h*1.05)return true}return false})(),veil=x=>{const v=color(x.pc.s['background-color'])||(!/url\(|gradient/.test(x.pc.s.background||'')?color(x.pc.s.background):null);return v&&v.a>=.03&&v.a<=.55}
 const rail=c===1?null:(()=>{let n=0;for(const x of list)for(const k of ['before','after']){const p=x.pc.ps?.[k];if(!p||p.display==='none'||!/absolute/.test(p.position||''))continue;const h=parseFloat(p.height)||0;if(h>0&&h<=3&&(p['background-color']||p.background)&&(p.width!==undefined&&!/^\d(px)?$/.test(p.width)||p.left!==undefined&&p.right!==undefined)){n++;break}}return n>=list.length*.5})()
 const shape=talk>=.6&&list.length>2?'chat':cover>=.6&&high>=260?'poster':hs.size>1&&list.length>3&&c!==1&&tall.length===list.length?'mix':list.filter(flat).length>=list.length*.6&&size&&size<=130?'line':run||slide?'tape':''
 return {e,list,n:list.length,c,m,img,run,spin,down,rail,slide:slide||run,r,size,shape,pan,high,cw:wide1[0]||0,dark:shape==='mix'&&bgOf(list[0])&&lum(bgOf(list[0]))<.25&&lum(bgOf(list[1])||'#ffffff')>.4,text:mid(list.map(x=>says(x).trim().length),0),radius:mid(card.filter(isBox).map(x=>px(x,'pc','border-radius',100)).filter(v=>v>0),0),shadow:has(x=>x.pc.s['box-shadow']&&x.pc.s['box-shadow']!=='none'),line:has(x=>/\d/.test(x.pc.s.border||x.pc.s['border-width']||'')&&!/^0|none/.test(x.pc.s.border||'')),fill:has(x=>{const b=isBox(x)&&bgOf(x);return b&&b!==(zoneOf(sec)||'#ffffff')||isBox(x)&&veil(x)}),over:0,al:mode(list.map(x=>x.pc.s['text-align']==='center'||kids(x).some(k=>k.pc?.s['text-align']==='center'&&says(k).trim().length>3)?'c':'l'),'l'),ico:list.filter(x=>{const o=[];walk(x,k=>{if(!seen(k))return false;o.push(k)});const a=o.findIndex(k=>k.tag==='img'||k.tag==='svg'),b=o.findIndex(k=>k.kids.some(q=>!q.tag&&q.text.trim().length>1));return a>0&&b>a}).length>=list.length*.6,gap:px(e,'pc','gap',e.pc.w)??px(e,'pc','column-gap',e.pc.w)}
}
const count=(e,f)=>{let n=0;walk(e,k=>{if(!seen(k))return false;if(f(k))n++});return n}
const heads=e=>{const o=[];walk(e,k=>{if(!seen(k))return false;const own=k.kids.filter(x=>!x.tag).map(x=>x.text.trim()).join('');if(own.length>1&&own.length<70||/^h[1-4]$/.test(k.tag)&&says(k).trim())o.push({k,fs:Math.max(k.pc.fs,...kids(k).filter(c=>c.pc&&says(c).trim()).map(c=>c.pc.fs)),m:k.m?.fs,t:says(k).trim(),h:/^h[1-4]$/.test(k.tag)})});return o}
const WORD={inquiry:/상담|문의|신청|견적|예약|접수|contact|inquiry|estimate/i,steps:/절차|과정|순서|진행|방법|step|process|how to/i,faq:/자주|질문|궁금|faq|q&a/i,reviews:/후기|리뷰|review|testimonial/i,visit:/오시는|찾아오|지도|위치|약도|location|map/i,notices:/공지|소식|뉴스|블로그|게시|news|notice|blog/i,gallery:/갤러리|사진|포트폴리오|시공|사례|gallery|portfolio|works/i,story:/소개|인사말|왜|특징|장점|약속|about|why|story/i,price:/가격|요금|비용|시세|price/i,board:/실시간|현황|내역|최근|realtime|live/i}
function describe(sec){
 const H=heads(sec),big=H.slice().sort((a,b)=>(b.fs+(b.h?6:0))-(a.fs+(a.h?6:0)))[0],G=group(sec),n=name(sec),im=pics(sec),inp=count(sec,k=>/^(input|select|textarea)$/.test(k.tag)&&!/hidden|submit|button|image/.test(k.attrs.type||'')),t=says(sec).trim()
 let bg=null,photo=picOf(sec),g=grad(sec),x=sec;for(let i=0;i<3&&!bg&&!photo;i++){if(i&&(px(x,'pc','border-radius',100)||0)>=12)break;bg=bgOf(x)||(x===sec?underOf(x):null);photo=picOf(x);const k=kids(x).filter(c=>seen(c)&&mass(c)>0);if(k.length!==1)break;x=k[0]}
 const first=kids(sec).filter(k=>seen(k)),abs=first.find(k=>/absolute|fixed/.test(k.pc.pos)&&(find(k,'img')||find(k,'video')||k.tag==='img'||k.tag==='video'||picOf(k))&&!says(k).trim());if(abs)photo=true
 const tone=big?color(big.k.pc.s.color)?.hex:null,wide=im.some(i=>(px(i,'pc','width',i.pc.P?.w)||+i.attrs.width||0)>=PC*.72||/100%|100vw/.test(i.pc.s.width||'')&&(i.pc.P?.w||0)>=PC*.72)
 let split=null;const row=(function dig(e,d){if(d>4)return null;const L=kids(e).filter(k=>seen(k)&&mass(k)>0&&k.pc.pos!=='absolute');if(L.length===1)return dig(L[0],d+1);if(L.length===2){const c=cols(e,'pc');const A=L.map(k=>[pics(k).length+(k.tag==='video'?1:0)+count(k,v=>v.tag==='video'),says(k).trim().length]);if(c>=2&&(A[0][0]&&A[1][1]>20&&A[0][1]<A[1][1]*.7||A[1][0]&&A[0][1]>20&&A[1][1]<A[0][1]*.7))return {side:A[0][0]&&A[0][1]<A[1][1]?'l':'r'}}for(const k of L){const r=dig(k,d+1);if(r)return r}return null})(sec,0);split=row
 let plate=null;const dig2=(e,d)=>{for(const k of kids(e)){if(!seen(k)||mass(k)<60)continue;const v=px(k,'pc','border-radius',100)||0;if(v>=14&&k.pc.box>=PC*.6&&!(cols(e,'pc')>1&&kids(e).filter(k=>seen(k)).length>1)&&(bgOf(k)||picOf(k))){const f=kids(k).some(c=>seen(c)&&c.pc.pos==='absolute'&&(c.tag==='img'||pics(c).length)&&!says(c).trim()&&(px(c,'pc','width',k.pc.box)||k.pc.box)>k.pc.box*.7),b=bgOf(k);plate={r:v,bg:b,photo:!!picOf(k)||f,dark:!!b&&lum(b)<.25,im:pics(k).length,h:k.pc.h,k};return true}if(d<2&&dig2(k,d+1))return true}return false};dig2(sec,0)
 const head=H.find(h=>h.h)||big,al=head?.k.pc.s['text-align']==='center'||/center/.test(head?.k.up?.pc?.s['text-align']||'')?'c':head?.k.pc.s['text-align']==='right'?'r':'l'
 const pad=(sec.pc.pad[0]+sec.pc.pad[2])/2||(kids(sec).filter(k=>seen(k)).length===1?(k=>(k.pc.pad[0]+k.pc.pad[2])/2)(kids(sec).filter(k=>seen(k))[0]):0)
 return {e:sec,n,t,H,big,head,G,im,inp,bg,photo,g,tone,wide,split,al,pad,plate,h:sec.pc.h,video:!!count(sec,k=>k.tag==='video'||k.tag==='iframe'&&/youtube|vimeo/.test(k.attrs.src||'')),map:!!count(sec,k=>k.tag==='iframe'&&/map/.test(k.attrs.src||'')||/(^|[_-])(map|daum_map|kakao_?map)($|[_-])/.test(name(k))),fold:count(sec,k=>k.tag==='details'||/accordion|toggle|faq/.test(name(k))),rows:count(sec,k=>k.tag==='tr'),btns:count(sec,k=>k.tag==='a'||k.tag==='button'),slide:!!count(sec,k=>SLIDE.test(name(k)))||SLIDE.test(n),mass:mass(sec)}
}
function kind(d,i,last){
 const w=(d.n+' '+(d.head?.t||'')+' '+d.H.slice(0,3).map(h=>h.t).join(' ')).slice(0,260),is=k=>WORD[k].test(w),G=d.G
 if(d.inp>=3)return 'inquiry';if(d.map)return 'visit';if(G?.shape==='chat')return 'faq';if(d.plate?.photo&&d.plate.dark&&(!G||G.shape!=='poster'))return 'panel'
 if(G?.shape==='poster')return 'items'
 if(d.fold&&G&&G.c===1&&!d.im.length)return 'faq';if(d.plate&&!d.plate.photo&&d.fold&&d.im.length&&G?.c===1)return 'story'
 if(is('faq')&&(d.fold||G))return 'faq';if(is('reviews')&&G)return 'reviews'
 if(G&&(G.n>=7&&G.img<.3&&G.text<90&&(is('board')||d.rows>6)))return 'board';if(d.rows>3&&d.im.length<3)return is('price')?'price':'board'
 if(G&&is('steps')&&G.n>=3&&G.n<9)return 'steps';if(d.video&&(!G||G.n<3))return d.split?'story':'video'
 if(is('notices')&&G&&G.n>=3)return 'notices'
 if(is('gallery')&&d.im.length>1&&G&&(G.size>150||G.img<.4))return 'gallery'
 if(d.split&&(!G||G.n<3||G.img<.4))return 'story'
 if(G&&G.n>=3){if(G.img>=.6&&G.size&&G.size<=130||G.shape==='mix')return 'quick';if(G.img>=.6)return G.text<14&&(!G.size||G.size>150)?'gallery':is('gallery')?'gallery':G.size&&G.size<=110||G.n>=4&&G.n<=8&&G.r&&G.r>.7&&G.r<1.4&&G.size&&G.size<=130?'quick':'items';if(G.text<26&&G.n<=10)return 'quick';return G.n<=8?'steps':'notices'}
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
 let header=null,footer=null;const parts=[],zone=new Map();const isHead=e=>e.tag==='header'||/(^|[\s_-])(header|hd|gnb_?wrap|head|top_?wrap|navbar|site-header)($|[\s_-])/.test(name(e))&&mass(e)<B.mass*.5,isFoot=e=>e.tag==='footer'||/(^|[\s_-])(footer|ft|foot|copyright)($|[\s_-])/.test(name(e))
 ;(function open(e,depth,Z){
  const L=kids(e).filter(k=>seen(k)&&mass(k)>0)
  for(const k of L){
   const nm=name(k);if(isHead(k)&&parts.every(p=>mass(p)<B.mass*.03&&p.tag!=='section')&&!(find(k,'main')||find(k,'footer'))){parts.length=0;header=header&&mass(header)>mass(k)?header:k;continue}if(isFoot(k)&&mass(k)<B.mass*.5){footer=k;continue}
   if(POP.test(' '+nm)&&mass(k)<B.mass*.45&&!(k.tag==='section'&&!/fixed|absolute/.test(k.pc.pos))||/fixed/.test(k.pc.pos)&&mass(k)<B.mass*.4||k.pc.pos==='absolute'&&mass(k)<B.mass*.15&&depth<3)continue
   const C=kids(k).filter(c=>seen(c)&&mass(c)>0),heavy=mass(k)>B.mass*.42&&k.tag!=='section',wrap=/(^|[\s_-])(wrap|wrapper|container|content|contents|main|page|root|app|body|inner|__next|site|sub|layout|elementor|index|latest_?wrap|idx|fullpage|scroll)/.test(' '+nm)||k.tag==='main'||k.tag==='form'&&mass(k)>B.mass*.6
   const side=cols(k,'pc')>1&&C.length>1
   const secs=C.filter(c=>c.tag==='section'&&mass(c)>=22).length>=2,z=zoneOf(k)||Z
   if(depth<12&&C.length&&!side&&(secs||heavy||wrap&&C.length>1&&mass(k)>B.mass*.2&&!repeated(C)||C.length===1&&mass(k)>B.mass*.3)){open(k,depth+1,z);continue}
   if(mass(k)>=22||k.pc.h>150&&picOf(k)){parts.push(k);if(z)zone.set(k,z)}
  }
 })(B,0,null)
 function repeated(C){const s=C.map(sig);return C.length>2&&new Set(s).size===1&&C.every(c=>mass(c)<B.mass*.08)}
 if(!header)header=shown.find(e=>(e.tag==='nav'||isHead(e))&&mass(e)<B.mass*.4)||null
 // 두세 갈래로 나뉘는 길: 비슷한 너비의 짧은 칸 두셋이 나란히 있고 저마다 누를 수 있다
 const cell=k=>{const P=k.up?.pc,n=P?.n;return n>1&&k.pc.box>=(P.w||0)*.98?(P.w-(px(k.up,'pc','gap',P.w)||0)*(n-1))/n:k.pc.box}
 function forks(sec){let r=null;const test=e=>{if(r||!seen(e))return;const L=kids(e).filter(k=>seen(k)&&mass(k)>0);if(L.length>=2&&L.length<=3&&cols(e,'pc')>=2&&L.every(k=>(k.tag==='a'||k.tag==='button'||find(k,'a'))&&bgOf(k)&&cell(k)>=200&&cell(k)<=620&&says(k).trim().length<60&&!pics(k).some(i=>(px(i,'pc','width',i.pc.P?.w)||0)>120)))r={e,n:L.length,r:px(L[0],'pc','border-radius',80)||0,bg:bgOf(L[0]),two:L.some(k=>says(k).trim().length>12)}};test(sec);walk(sec,e=>{if(r)return false;test(e)});return r}
 // 작은 그림(이름표, 아이콘)은 사진으로 치지 않는다
 const large=i=>{const w=px(i,'pc','width',i.pc.P?.w)||+i.attrs.width||0;return !w||w>72}
 function split(d){
  let e=d.e;for(let i=0;i<3;i++){const L=kids(e).filter(k=>seen(k)&&mass(k)>0&&k.pc.pos!=='absolute');if(L.length!==1)break;e=L[0]}
  const L=kids(e).filter(k=>seen(k)&&mass(k)>0&&!/absolute|fixed/.test(k.pc.pos));if(L.length<2||L.length>6||cols(e,'pc')>1||!d.big)return null
  const inn=(a,b)=>{for(let x=b;x;x=x.up)if(x===a)return true;return false},at=L.findIndex(k=>inn(k,d.big.k));if(at!==0&&!(at===1&&mass(L[0])<40))return null
  const T=describe(L[at]);T.im=T.im.filter(large);if(T.im.length||T.photo)return null
  const P=L.slice(at+1).map(k=>{const q=describe(k);q.fork=forks(k);return q}),flow=P.find(q=>q.G&&(q.G.run||q.G.slide)&&q.G.n>=4&&q.G.img>=.6),fork=P.find(q=>q!==flow&&q.fork)
  if(!flow&&!fork)return null;return {text:T,flow,fork,rest:P.filter(q=>q!==flow&&q!==fork&&q.mass>=40)}
 }
 // 첫 화면 글 둘레의 작은 것들: 이름표, 한 낱말만 다른 색, 깜박이는 알림줄
 function heroExtras(st){
  const o={},H=h0.big?.k,all=[];walk(st?.text.e||h0.e,e=>{if(!seen(e))return false;all.push(e)});if(!H)return o;const at=all.indexOf(H),pillar=e=>(bgOf(e)||grad(e))&&(px(e,'pc','border-radius',60)||0)>=4&&says(e).trim().length>3
  o.chip=all.slice(0,Math.max(0,at)).some(e=>pillar(e)&&says(e).trim().length<34&&e.pc.fs<=18)?1:0;o.hl=tinted(H)?1:0
  o.live=all.slice(at+1).some(e=>pillar(e)&&says(e).trim().length<70&&kids(e).length>1&&!shinyish(e)&&(/\d{2,3},\d{3}|실시간|지금|현재|live/i.test(says(e))||kids(e).some(k=>/pulse|live|dot|ping|blink/.test(name(k)))))?1:0;return o
 }
 function shinyish(e){return e.tag==='button'||e.tag==='a'||e.tag==='form'}
 function tinted(H){const c0=color(H.pc.s.color)?.hex;let hit=false;walk(H,k=>{if(!k.pc)return;const c=color(k.pc.s.color)?.hex,t=says(k).trim();if(t&&t.length<says(H).trim().length*.7&&c&&c!==c0&&hsl(c).s>.35&&lum(c)>.02&&lum(c)<.75)hit=true});return hit}
 let D=parts.map(e=>{const d=describe(e);if(!d.bg&&!d.photo)d.bg=zone.get(e)||null;return d}).filter(d=>d.t.length>3||d.im.length||d.photo)
 // 제목만 따로 떨어진 덩어리는 다음 덩어리에 붙인다
 D=D.filter((d,i)=>!(d.mass<70&&!d.photo&&!d.im.length&&!d.inp&&!(d.G?.n>2)&&!forks(d.e)&&D[i+1]))
 if(D.length<2)stop(doc.scripts.length>4&&text<600?'script':'empty')
 // ---- 첫 화면
 const top=D.slice(0,3),heroAt=Math.max(0,top.findIndex(d=>/visual|banner|hero|slide|swiper|(^|[\s_-])(kv|mv|mvisual|main_?v|intro|cover|billboard)/.test(d.n)||d.photo||d.wide||d.video||(d.big?.fs||0)>=34&&d.t.length<400)),h0=D[heroAt],rest=D.filter((_,i)=>i!==heroAt)
 const stack=!h0.photo&&!h0.wide||h0.G?.run?split(h0):null
 if(stack){const u=stack.text;h0.im=u.im;h0.wide=false;h0.photo=false;h0.G=u.G;h0.split=u.split;h0.slide=false;h0.al=u.al;h0.big=u.big||h0.big;h0.video=u.video;if(stack.rest.length)rest.unshift(...stack.rest)}
 const hImg=h0.im.map(i=>[i,ratioOf(i),px(i,'pc','width',i.pc.P?.w)||+i.attrs.width||0]).sort((a,b)=>b[2]-a[2])[0],deep=(e,f,d=0)=>{let v=f(e);if(v||d>4)return v;for(const k of kids(e)){if(!seen(k))continue;v=deep(k,f,d+1);if(v)return v}return 0}
 let hh=deep(h0.e,e=>e.pc.h>=240&&e.pc.h<1400?e.pc.h:0)||(hImg?.[1]&&(h0.wide||h0.photo)?PC/hImg[1]:0)||0;const boxed=h0.e.pc.w<PC-60||deep(h0.e,e=>(e.pc.box<PC-60&&e.pc.box>700&&(picOf(e)||px(e,'pc','border-radius',100)>8&&pics(e).length))?1:0)
 const textHero=!h0.photo&&!h0.wide&&!h0.im.length&&!h0.video,hk=h0.split?'duo':textHero?'text':boxed?'box':'full',slides=/swiper|slick|owl|bxslider|flexslider|carousel|slide/.test(h0.n)||h0.slide&&(h0.G?.n||0)>1
 const fx=heroExtras(stack);const heroTone=h0.photo||h0.wide?(h0.tone&&lum(h0.tone)<.35&&!h0.g?'l':'d'):h0.bg&&lum(h0.bg)<.35?'d':'l'
 // 첫 화면에 얹은 것: 한 줄 입력칸, 떠 있는 카드와 기울기, 다음 구역이 겹쳐 올라오는 높이, 제목 줄 간격
 const inHero=[];walk(h0.e,e=>{if(!seen(e))return false;inHero.push(e)});const onTop=(e,f)=>{for(let x=e;x&&x!==h0.e.up;x=x.up)if(f(x))return x;return null}
 const pill=inHero.find(e=>(e.tag==='form'||kids(e).length>=2)&&kids(e).some(k=>k.tag==='input'&&!/hidden|submit|checkbox|radio/.test(k.attrs.type||''))&&kids(e).some(k=>/^(button|a)$/.test(k.tag)||/submit|image/.test(k.attrs.type||'')))||null
 const badge=inHero.find(e=>{const t=says(e).trim().length,v=px(e,'pc','border-radius',100)||0;return t>7&&t<90&&v>=10&&bgOf(e)&&e.pc.pad[0]+e.pc.pad[1]>=20&&e.pc.pad[1]>8&&e.tag!=='form'&&!(pill&&(e===pill||onTop(e,x=>x===pill)))&&kids(e).length>1&&onTop(e,x=>x!==h0.e&&x.pc.pos==='absolute')}),lean=badge?(()=>{for(let x=badge;x&&x!==h0.e;x=x.up)if(tilt(x))return tilt(x);return 0})():0
 let over=0;const nx=D[heroAt+1]?.e;for(let x=nx,i=0;x&&x!==h0.e.up&&i<4;x=x.up,i++){const v=/^-/.test((x.pc.s['margin-top']||x.pc.s.margin||'').trim())?px(x,'pc','margin-top',PC)??box(x.pc.s,'margin',x.pc,PC)[0]:0;if(v<=-20&&v>=-220)over=Math.max(over,-v)}
 const lineOf=e=>{const v=e?.pc.s['line-height'];return v?/^[\d.]+$/.test(v)?+v:(e.pc.L(v,e.pc.fs)||0)/e.pc.fs:0},shiny=e=>(e.tag==='button'||e.tag==='a'||/(^|[\s_-])(btn|button|bt)($|[\s_-])/.test(name(e))||e.tag==='input'&&/submit|button/.test(e.attrs.type||''))&&bgOf(e)&&(e.pc.pad[1]>=10||e.pc.h>=36)&&says(e).trim().length<20&&(says(e).trim().length>1||e.attrs.value)
 const inFork=e=>stack?.fork&&onTop(e,x=>x===stack.fork.fork.e),heroBtn=(pill&&inHero.find(e=>shiny(e)&&onTop(e,x=>x===pill)))||inHero.find(e=>shiny(e)&&!inFork(e)&&!(badge&&onTop(e,x=>x===badge))&&!onTop(e,x=>x!==h0.e&&x.pc.pos==='absolute'&&x.pc.box<200))||null
 // ---- 위쪽 줄
 const HD={k:'row',h:80,menu:'c',fix:0,top:0,tone:'l',call:0,n:0}
 if(header){
  const L=[];walk(header,e=>{if(!seen(e))return false;L.push(e)});const nav=L.find(e=>e.tag==='nav')||((M=>{const small=e=>{for(let x=e;x&&x!==header;x=x.up)if(/(^|[\s_-])(h-?)?(top|util|tnb|quick|my|cs|sns|lang)[_-]?(menu|nav|link)/.test(name(x)))return true};return M.find(e=>!small(e))||M[0]})(L.filter(e=>/(gnb|menu|nav(?!y))/.test(name(e))&&!/^(a|button|input|label|span|i|img)$/.test(e.tag)&&mass(e)>8))),bars=kids(header).filter(k=>seen(k)&&mass(k)>0),logo=L.find(e=>/logo/.test(name(e)))||L.find(e=>e.tag==='img')
  HD.fix=[header,...L.slice(0,4)].some(e=>/fixed|sticky/.test(e.pc.pos))||/sticky|scroll.{0,80}(fixed|sticky)/i.test(html)&&/(fixed|sticky)/.test(html)?1:0;HD.top=/tnb|top_?bar|util|topmenu/.test(L.map(name).join(' '))?1:0
  const inNav=e=>{for(let x=e;x&&x!==header;x=x.up)if(x===nav)return true},b=bgOf(header)||L.slice(0,6).filter(e=>!inNav(e)&&!/tnb|top_?bar|util/.test(name(e))&&e.pc.box>700).map(e=>bgOf(e)).find(Boolean);const pull=/^-/.test((h0.e.pc.s['margin-top']||'').trim())&&-(px(h0.e,'pc','margin-top',PC)||0)>=40;HD.tone=([header,...L.slice(0,5)].some(e=>/absolute|fixed/.test(e.pc.pos)&&e.pc.box>700)||pull)&&!b&&(h0.photo||h0.wide||h0.video||h0.bg)?'x':b&&lum(b)<.3?'d':'l'
  const hb=L.find(e=>shiny(e)&&!inNav(e));if(hb){HD.btn=bgOf(hb);HD.br=px(hb,'pc','border-radius',44)||0}
  const f=(e,w)=>{let x=0,k=e;while(k&&k!==header){const p=k.up;if(!p?.pc)break;const s=kids(p).filter(c=>seen(c)&&mass(c)>0&&c.pc.pos!=='absolute');if(s.length>1&&cols(p,'pc')>1)return s.indexOf(k)/(s.length-1);if(p.pc.s['text-align']==='center')x=.5;k=p}return x}
  const row=nav&&logo&&(function same(a,b){let k=a;while(k&&k!==header.up){if((function inn(e){return e===b||kids(e).some(inn)})(k))return k;k=k.up}return null})(logo,nav),one=row&&cols(row,'pc')>1
  HD.k=logo&&!one&&nav?(logo.pc.s['text-align']==='center'||logo.up?.pc?.s['text-align']==='center'||/auto/.test(logo.pc.s.margin||'')?'mid':'two'):'row'
  // 로고가 가운데에 떠 있거나 한가운데 칸에 있으면 가운데 로고다. 그 왼쪽에 색 단추가 있으면 함께 적는다
  const mast=logo&&(()=>{for(let x=logo;x&&x!==header;x=x.up)if(/absolute/.test(x.pc?.pos)&&(/^50%$/.test(x.pc.s.left||'')||/translate(X)?\(\s*-50%/.test(x.pc.s.transform||'')||/auto/.test(x.pc.s.margin||'')&&x.pc.s.left!==undefined&&x.pc.s.right!==undefined))return x;return null})()
  if(mast&&!one&&nav&&!(function inn(e){return e===nav||kids(e).some(inn)})(mast.up)){HD.k='mid';HD.mast=1}
  if(HD.k==='mid'&&mast?.up){const L2=kids(mast.up).filter(k=>seen(k)&&k!==mast&&mass(k)>0);if(L2[0]&&count(L2[0],shiny)>=1&&L2.length>1)HD.lq=1}
  const est=tallOf(header),tall=header.pc.h||mid(L.filter(e=>e.pc.h>=44&&e.pc.h<=160&&e.pc.box>700).map(e=>e.pc.h),0);if(HD.k!=='row'&&!HD.mast&&tall&&tall<=112&&!(logo.pc.h>tall*.8&&nav.pc.h>=36&&logo.pc.h+nav.pc.h<=tall+4)){HD.k='row';HD.flat=1}
  if(nav&&one){const s=kids(row).filter(k=>seen(k)&&mass(k)>0),at=s.findIndex(k=>(function inn(e){return e===nav||kids(e).some(inn)})(k));HD.menu=/flex-end|right/.test((row.pc.s['justify-content']||'')+(nav.pc.s['text-align']||''))||at===s.length-1?'r':at===1&&s.length===2?'r':at===1?(/space|center/.test(row.pc.s['justify-content']||'')||/auto/.test(s[1].pc.s['margin-left']||'')||/auto/.test(s[1].pc.s.margin||'')||/center/.test((s[1].pc.s['justify-content']||'')+(s[1].pc.s['text-align']||''))||/absolute/.test(s[1].pc.pos)||!/flex/.test(row.pc.d)?'c':/auto/.test((s[1].pc.s['margin-right']||'')+(s[2].pc.s['margin-left']||''))||/^1|^\d+ 1/.test(s[1].pc.s.flex||'')?'l':'c'):'l'}else HD.menu=HD.flat?(/right/.test((nav.pc.s.float||'')+(nav.up?.pc?.s.float||''))||nav.pc.s.right!==undefined&&nav.pc.s.left===undefined?'r':'c'):nav&&(nav.pc.s['text-align']==='center'||/center|space/.test(nav.pc.s['justify-content']||'')||HD.k==='mid')?'c':'l'
  delete HD.flat;if(HD.k!=='row'&&nav){let k=nav,c=null;while(k&&k!==header&&!c){c=bgOf(k);k=k.up}if(!c)c=L.filter(e=>e.pc.box>700&&(function inn(x){return x===e||kids(x).some(inn)})(nav)).map(e=>bgOf(e)).find(Boolean)||null;if(c&&c!==(bgOf(header)||bgOf(B)||'#ffffff'))HD.nav=c}
  delete HD.mast;HD.h=Math.round(Math.min(190,Math.max(52,header.pc.h||(HD.k!=='row'&&est>=80?est:0)||mid(L.filter(e=>e.pc.h>=44&&e.pc.h<=160).map(e=>e.pc.h),0)||(HD.k==='row'?80:124))));HD.n=nav?Math.min(9,count(nav,e=>e.tag==='a'&&e.up.tag!=='a'&&says(e).trim())):0;HD.call=/tel:|0\d{1,2}-\d{3,4}-\d{4}|1\d{3}-\d{4}/.test(L.map(e=>e.attrs.href||'').join(' ')+says(header))?1:0
 }
 // 화면 아래 가운데에 떠서 따라오는 두 단추
 const fl=all.some(e=>e.pc&&!e.pc.hide&&/fixed/.test(e.pc.pos)&&e.pc.s.bottom!==undefined&&e.pc.s.top===undefined&&mass(e)<B.mass*.1&&(/^50%$/.test(e.pc.s.left||'')||e.pc.s.left!==undefined&&e.pc.s.right!==undefined||/100%/.test(e.pc.s.width||''))&&count(e,k=>(k.tag==='a'||k.tag==='button')&&bgOf(k)&&says(k).trim().length>1&&says(k).trim().length<20)===2)?1:0
 // 마우스를 올렸을 때 떠오르거나 커지는 카드
 const hov=css.flatMap(q=>q.rules).filter(q=>/:hover/.test(q.sel)).flatMap(q=>q.d).filter(([k])=>k==='transform'||k==='scale').map(([,v])=>v),hv=hov.some(v=>/translate(Y|3d)?\([^)]*-\d/.test(v))?'up':hov.some(v=>/scale\(1\.\d/.test(v)||/^1\.\d/.test(v))?'zoom':''
 // 스크롤하면 아래에서 올라오는 움직임: 처음에 비치지 않고 내려가 있는 구역
 const low=all.filter(e=>e.pc&&!e.pc.hide&&e.pc.s.opacity!==undefined&&+e.pc.s.opacity===0&&/translate(Y|3d)?\(/.test(e.pc.s.transform||'')&&mass(e)>20),lift=low.map(e=>{const m=/translateY\(\s*(-?[\d.]+)(px|rem|em|%)|translate(?:3d)?\(\s*[^,]+,\s*(-?[\d.]+)(px|rem|em|%)/.exec(e.pc.s.transform);const v=m?+(m[1]??m[3]):0,u=m?.[2]||m?.[4];return u==='px'?v:u==='%'?v*.6:v*16}).filter(v=>v>4&&v<140),slow=low.map(e=>+(/([\d.]+)s\b/.exec(e.pc.s.transition||'')?.[1]||0)).filter(v=>v>=.2&&v<=2)
 // ---- 크기, 색, 글자
 const wraps=shown.map(e=>e.pc.box).filter(w=>w>=880&&w<=1270).concat(shown.flatMap(e=>{const w=px(e,'pc','max-width',PC);return w>=880&&w<=1800?[w,w,w]:[]})),width=Math.round(mode(wraps.map(w=>Math.round(w/10)*10),1200))
 const accent=new Map(),btnHue=new Map(),add=(c,w)=>{if(!c||c.a<.6)return;const x=hsl(c.hex);if(x.s<.28||x.l<.12||x.l>.86)return;accent.set(c.hex,(accent.get(c.hex)||0)+w)}
 for(const e of shown){const s=e.pc.s,btn=e.tag==='button'||/btn|button/.test(name(e))||e.tag==='a'&&e.pc.pad[1]>9&&bgOf(e);add(color(s['background-color']||(!/url|gradient/.test(s.background||'')?s.background:'')),btn?9:e.pc.box>900?4:2);if(shiny(e)){const c=bgOf(e);if(accent.has(c))btnHue.set(c,(btnHue.get(c)||0)+1)}if(/^(h[1-4]|strong|b|em|span|a)$/.test(e.tag)&&e.kids.some(k=>!k.tag&&k.text.trim())&&s.color!==e.pc.P?.s.color)add(color(s.color),/^h|strong|b|em/.test(e.tag)?1.6:.7);if(/\d/.test(s['border-bottom']||s.border||''))add(color(s['border-bottom']||s['border-color']||s.border),1)}
 const near=(a,b)=>{const d=Math.abs(hsl(a).h-hsl(b).h);return Math.min(d,360-d)<32},fam2=c=>[...accent].reduce((n,[x,w])=>n+(near(x,c)?w:0),0),top2=[...accent].map(([c,w])=>[c,w,fam2(c),btnHue.get(c)||0]).sort((a,b)=>near(a[0],b[0])?b[3]-a[3]||b[1]-a[1]:b[2]-a[2]),A=top2[0]?.[0]||null,A2=top2.find(([c])=>A&&!near(c,A))?.[0]||null
 const page=bgOf(B)||'#ffffff',ink=color(B.pc?.s.color)?.hex||mode(rest.filter(d=>!d.photo&&!(d.bg&&lum(d.bg)<.3)&&d.head).map(d=>color(d.head.k.pc.s.color)?.hex).filter(c=>c&&hsl(c).s<.4&&lum(c)<.12),null)||mode(shown.filter(e=>e.tag==='p').map(e=>color(e.pc.s.color)?.hex).filter(Boolean),'#222222')
 const btns=shown.filter(e=>(e.tag==='button'||/(^|[\s_-])(btn|button|more)/.test(name(e))||e.tag==='a')&&e.pc.pad[1]>=8&&e.pc.pad[1]<=80&&says(e).trim().length<20&&(bgOf(e)||/\d/.test(e.pc.s.border||''))),btnR=mid(btns.map(e=>px(e,'pc','border-radius',50)??0),6),fill=btns.filter(e=>bgOf(e)).length>=btns.length/2
 const hs=rest.map(d=>d.head).filter(h=>h&&h.fs>=17),h2=mid(hs.map(h=>h.fs),30),h2m=mid(hs.map(h=>h.m||h.fs),24),bodyFs=mid(shown.filter(e=>/^(p|li|dd|span|td)$/.test(e.tag)&&e.kids.some(k=>!k.tag&&k.text.trim().length>18)).map(e=>e.pc.fs),16)
 const h1=Math.max(h0.big?.fs||0,h0.H.find(h=>h.h)?.fs||0)||Math.min(60,h2*1.4),fam=(mode(shown.filter(e=>/^h|^p$/.test(e.tag)).map(e=>e.pc.s['font-family']).filter(Boolean),B.pc?.s['font-family']||'')+' '+(hs[0]?.k.pc.s['font-family']||'')).toLowerCase()
 const font=/serif kr|myeongjo|명조|batang|바탕|ridibatang|maruburi|\bserif\b(?!.*sans)/.test(fam.replace(/sans-serif/g,''))?'serif':/jua|주아|bmjua|cafe24|gmarket|tmon|여기어때/.test(fam)?'jua':/gowun|고운|round|nanumsquareround|dodum(?!,)/.test(fam)&&/gowun|round/.test(fam)?'round':/plex/.test(fam)?'plex':'pretendard'
 const gs=rest.map(d=>d.G).filter(Boolean),cards=gs.filter(g=>g.img>.5||g.line||g.shadow||g.fill),bigs=cards.filter(g=>g.high>=200),rad=mid((bigs.length>1?bigs:cards).map(g=>g.radius),0),bgs=rest.map(d=>d.bg).filter(b=>b&&b!==page),lsv=mid(hs.map(h=>{const v=h.k.pc.s['letter-spacing'];const n=v&&h.k.pc.L(v,0);return n?n/h.fs*100:NaN}),-3)
 const aos=shown.map(e=>(e.attrs['data-aos']||'')+' '+(e.cls.has('wow')?name(e):'')).join(' '),an=/zoom/.test(aos)?'zoom':/left|right|slide/.test(aos)&&!/up/.test(aos)?'side':/fade-?(up|down)|up/i.test(aos)?'up':/\baos\b|wow\.(min\.)?js|gsap|scrolltrigger|scrollreveal|scrolla|intersectionobserver/i.test(html+aos)||shown.some(e=>/animate|reveal|fade/.test(name(e)))?'fade':'none'
 const rise=lift.length>=2;const flow=/marquee|rolling|ticker/.test(shown.map(name).join(' '))||shown.some(e=>e.tag==='marquee'),fixedBg=shown.some(e=>e.pc.s['background-attachment']==='fixed')||/parallax/.test(html+shown.map(name).join(' '))
 const mob={drawer:all.some(e=>/ham|burger|menu_?(btn|open|toggle)|btn_?(menu|all)|m_?menu|sitemap|toggle|gnb_?m|mobile/.test(name(e))&&e.m&&!e.m.off),dock:all.some(e=>e.m&&!e.m.off&&/fixed/.test(e.m.pos)&&e.m.L(e.m.s.bottom,0)===0&&mass(e)<400),view:!!(function v(n){for(const k of n.kids||[]){if(k.tag==='meta'&&/viewport/i.test(k.attrs.name||''))return true;if(k.tag&&v(k))return true}})(doc.root)}
 // ---- 본문 순서
 const aspect=e=>{let v=0;const see=k=>{const m=/^([\d.]+)(?:\s*\/\s*([\d.]+))?$/.exec((k.pc?.s['aspect-ratio']||'').trim());if(m&&!v)v=+m[1]/(+m[2]||1)};see(e);walk(e,k=>{if(!seen(k)||v)return false;see(k)});return v}
 const tints=[],boxOf=sec=>{let r=null;walk(sec,e=>{if(!seen(e)||r)return false;const w=Math.min(e.pc.box||0,px(e,'pc','max-width',PC)||PC);if(e!==sec&&w>=600&&w<PC-60&&(picOf(e)||pics(e).length)&&(px(e,'pc','border-radius',100)||0)>=8){const im=pics(e)[0],q=im&&ratioOf(im)||aspect(e);r={w,h:e.pc.h||(q?w/q:0)||160}}});return r}
 const order=[],clampN=(v,a,b)=>Math.min(b,Math.max(a,Math.round(v)))
 for(const d of rest.slice(0,26)){
  const G=d.G,fork=forks(d.e),t=(k=>{
   const steps1=G&&G.n>=3&&G.n<=9&&G.list.every((e,i)=>new RegExp('^(step ?)?0?'+(i+1)+'(\\D|$)','i').test(says(e).trim()));if(steps1&&/^(quick|items|gallery|notices|feats)$/.test(k))return 'steps'
   if(G?.spin&&G.n>=8&&G.text<30||G?.run&&G.n>=14&&G.text<8)return 'words'
   if(G&&G.c===1&&G.n>=5&&G.img>=.6&&(G.down||G.slide&&G.size&&G.size<=130)&&d.G.e.pc.box<900&&/^(quick|items|notices|board|gallery|price)$/.test(k))return 'roll'
   // 글 없이 넓적한 그림만 넘기는 줄은 사진 구역이 아니라 배너다
   if(G&&G.c===1&&G.n<=8&&G.text<3&&d.t.length<20&&/^(gallery|panel|items|quick)$/.test(k)){const b=boxOf(d.e);if(b&&b.h<=360&&b.w/b.h>=2)return 'banner'}
   if(fork?.n===2&&/^(banner|panel|story|quick)$/.test(k)&&(!G||G.n<4&&G.shape!=='line'))return 'twin'
   if(k==='items'&&G?.shape==='tape'&&WORD.board.test(d.n+' '+(d.head?.t||'')))return 'board'
   if(G&&!G.slide&&!/^(mix|line|poster|chat)$/.test(G.shape)&&G.n>=3&&G.n<=9&&G.c>=2&&G.text>=9&&(!G.size||G.size<=130)&&/^(quick|items|steps)$/.test(k)&&(G.fill||G.shadow||G.line)&&!WORD.steps.test(d.n)&&!/\d\s*(만\s*)?원|\d,\d{3}/.test(says(G.list[0])))return 'feats';if(k==='panel'&&d.t.length<40&&(boxOf(d.e)?.h||999)<=360)return 'banner';return k})(kind(d)),x={};let bg=d.bg;if(d.photo&&t!=='panel')x.bg='dark';else if(bg&&bg!==page){const L=lum(bg),S=hsl(bg).s;x.bg=L<.25?'dark':S>.3&&L<.72?'accent':'soft'}
  x.al=d.al==='c'?'c':'l';if(d.pad>8)x.p=clampN(d.pad,16,170)
  if(G&&!/^(story|banner|panel|visit|inquiry)$/.test(t)){x.c=clampN(G.slide&&G.c>6?4:G.c,1,6);x.m=clampN(G.m,1,3);if(t==='items'&&x.c===1)x.c=3;if(G.r>.3&&G.r<4)x.r=G.r>1.65?'16/9':G.r>1.2?'4/3':G.r>.88?'1/1':G.r>.7?'4/5':'3/4';if(G.slide)x.s=1;x.st=G.fill?'fill':G.shadow?'up':G.line?'line':'plain';x.ca=G.al;x.n=G.n}
  if(t==='story'&&d.split)x.f=d.split.side==='l'?1:0
  if(G&&t==='gallery'&&G.img<.5){x.c=3;x.m=1;delete x.st}
  // 바로가기는 짧은 이름이 여럿이면 아이콘 판, 높이가 섞이면 크고 작은 칸, 아이콘 옆에 글이면 줄 카드
  const shape=t==='quick'?(G?.shape==='mix'||G?.shape==='line'?G.shape:G&&G.n>=5&&G.text<16?'icons':''):t==='items'&&G?.shape==='poster'?'poster':t==='board'&&G?.shape==='tape'?'tape':t==='faq'&&G?.shape==='chat'?'chat':t==='steps'&&G?.shape==='line'?'line':'';if(shape)x.k=shape
  if(shape==='poster'&&G.high){const w=(Math.min(width,1200)-(G.gap||20)*(G.c-1))/G.c;x.hi=clampN(G.high/w*100,60,160)}
  const hk1=d.head?.k,above=hk1&&(()=>{const o=[];walk(d.e,e=>{if(!seen(e))return false;o.push(e)});return o.slice(0,o.indexOf(hk1)).some(e=>{const q=says(e).trim().length;return q>1&&q<14&&bgOf(e)&&(px(e,'pc','border-radius',40)||0)>=3&&e.pc.fs<=20&&!kids(e).length})})();if(above&&t!=='quick')x.g=1;if(hk1&&tinted(hk1))x.h=1
  if(G?.dark)x.d=1;if((G?.pan||d.plate)&&/^(quick|steps|faq|gallery|notices|story|panel)$/.test(t)&&shape!=='mix')x.b=1
  if(t==='feats'&&G.ico)x.i=1;if(t==='steps'&&G?.rail)x.l=1
  // 본문 폭 안에 놓인 둥근 배너: 높이와 넘김까지 적는다
  if(t==='banner'){const bn=boxOf(d.e);if(bn){x.b=1;x.bh=clampN(bn.h,90,480);x.bw=clampN(bn.w,480,1440);if(G?.slide||d.slide&&count(d.e,k=>k.tag==='img')>1)x.s=1}}
  if(x.bg==='soft'){const c0=bgs.find(b=>lum(b)>.62),i=tints.indexOf(bg);if(bg!==c0&&lum(bg)>.62){if(i>=0)x.bt=i+1;else if(tints.length<3)x.bt=tints.push(bg)}}
  if(d.head?.fs>=34&&d.head.fs>=h2*1.3)x.t=clampN(d.head.fs,34,110);if(over&&d.e===nx)x.o=clampN(over,20,160)
  order.push({t,x})
 }
 note?.(trace(doc,D,header))
 return {v:1,host:url.hostname.replace(/^www\./,''),
  c:{bg:page,ink,btn:heroBtn&&bgOf(heroBtn)||HD.btn||null,hero:h0.bg||null,...(stack?.fork?{fork:stack.fork.fork.bg}:{}),...(tints.length?{tints}:{}),card:mode(rest.filter(d=>!d.bg||d.bg===page).flatMap(d=>d.G?d.G.list.map(x=>bgOf(x)):[]).filter(c=>c&&c!==page&&lum(c)>.5),null),accent:A,accent2:A2,nav:HD.nav||null,soft:bgs.find(b=>lum(b)>.62)||null,dark:bgs.find(b=>lum(b)<.25)||null,head:header&&(bgOf(header)||null),foot:footer&&(bgOf(footer)||kids(footer).map(k=>k.pc&&bgOf(k)).find(Boolean)||null)},
  w:clampN(width,900,1600),pad:mid(D.map(d=>d.pad).filter(p=>p>8),0),
  t:{font,h1,h1m:h0.big?.m||0,h2,h2m,b:bodyFs,hw:mid(hs.map(h=>h.k.pc.fw),700),ls:lsv,lh:Math.round((lineOf(h0.big?.k)||0)*100)/100},
  r:{card:rad,btn:btnR,box:mode(rest.map(d=>Math.round(d.G?.pan?.r||d.plate?.r||0)).filter(Boolean),0),hero:heroBtn?px(heroBtn,'pc','border-radius',56)||0:null,head:HD.br??null},sh:cards.filter(g=>g.shadow).length>cards.length/3?1:0,ln:cards.filter(g=>g.line).length>cards.length/3?1:0,btn:fill?'fill':'line',gap:mid(gs.map(g=>g.gap),0),
  head:HD,hero:{k:hk,open:(hk==='full'||hk==='box')&&heroTone==='l'&&h0.al==='l'&&!slides?1:0,h:Math.round(hh),al:h0.al,tone:heroTone,slide:slides?1:0,side:h0.split?.side||'r',bg:h0.bg,form:h0.inp>=3?1:0,at:heroAt,pill:pill&&h0.inp<3?1:0,...(stack?.flow?{run:1,cw:Math.round(stack.flow.G.cw||230),}:{}),...(stack?{pad:Math.round(D[heroAt].pad||stack.text.pad||80)}:{}),...(stack?.fork?{fork:1}:{}),...fx,card:badge?1:0,tilt:Math.round(lean*10)/10,over:Math.round(over)},
  an:rise?'up':an,...(rise?{ay:Math.round(mid(lift,32)),ad:mid(slow,.7)}:{}),fl,hv,flow:flow?1:0,par:fixedBg?1:0,m:mob,foot:{k:footer?(count(footer,e=>e.tag==='a')>9||cols(footer,'pc')>2||kids(footer).some(k=>k.pc&&cols(k,'pc')>2)?'cols':footer.pc.s['text-align']==='center'||kids(footer).some(k=>k.pc?.s['text-align']==='center')?'mid':'row'):'row'},
  order,stat:{nodes:shown.length,rules:css.reduce((n,s)=>n+s.rules.length,0),parts:D.length}}
}
