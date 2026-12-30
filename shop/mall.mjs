// 고객 쇼핑몰의 상품 화면(/mall/홈페이지, /mall/홈페이지/상품). 대표 사진, 옵션, 상세 내용, 후기를 모든 디자인이 함께 쓴다.
// 이름, 가격, 대표 사진은 홈페이지 디자인에 적힌 것을 그대로 쓰고, 여기서는 상세 사진과 글, 옵션, 정가, 더한 상품만 따로 둔다. 저장하면 다시 게시하지 않아도 바로 보인다.
import {read,change,readSite} from '../studio/database.mjs'
import {check,digest} from '../studio/workflow.mjs'
import {live} from '../studio/trial.mjs'
import {expired} from '../studio/ops.mjs'
import {goods,norm,spec,policy,grades,SELL,sellOf,moreOf} from '../studio/site/pay-offers.mjs'
import {values,render} from '../studio/site/orig-render.mjs'
import {original,originals} from '../studio/site/originals.mjs'
import * as O from './orders.mjs'
import {put as putPic,picId} from './pics.mjs'
import * as reviews from './reviews.mjs'
import * as perks from './perks.mjs'
import {refundName} from '../studio/site/policy-bar.mjs'
import {DEMO,demoReviews} from './mall-demo.mjs'
const doc=(k,v)=>'doc-'+digest(k+'|'+v),now=()=>new Date().toISOString()
export const mallKey=site=>doc('mall',site),itemKey=(site,n)=>doc('item',site+'|'+n)
export const mallOf=async site=>(await read(mallKey(site))).value||{}
const text=(v,n)=>String(v??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim().slice(0,n),line=(v,n)=>text(v,n*2).replace(/\s+/g,' ').slice(0,n)
// 주소에 쓰는 상품 이름. 화면(payBoot)도 같은 방법으로 만든다
export const slug=n=>norm(n).replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,60)||'item'

// ---- 디자인에 이미 적혀 있는 상품 정보(설명, 분류, 할인 전 가격, 색, 사이즈)
const HUE=[['검정','#141414'],['먹색','#2a2c30'],['회색','#8a8d92'],['연회색','#c9ccd0'],['흰색','#f8f8f6'],['크림','#efe8dc'],['베이지','#cbb89f'],['갈색','#7a5a43'],['카키','#5c5a42'],['초록','#3f6b4c'],['민트','#8fcdbb'],['하늘','#6fb8d6'],['파랑','#2f5fa8'],['남색','#1c2a4a'],['보라','#6c4f96'],['분홍','#eab6c4'],['빨강','#b3302a'],['주황','#e07a2c'],['노랑','#efc94c']]
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))
const hue=h=>{if(!/^#[0-9a-f]{6}$/i.test(h||''))return '';const a=rgb(h);return HUE.map(([n,x])=>[n,rgb(x).reduce((s,v,i)=>s+(v-a[i])**2,0)]).sort((x,y)=>x[1]-y[1])[0][0]}
const colors=L=>{const seen={};return L.map(c=>{const n=hue(c);if(!n)return null;seen[n]=(seen[n]||0)+1;return {t:seen[n]>1?n+' '+seen[n]:n,c}}).filter(Boolean)}
const ALT={t_mocha:['t_mocha2'],b_green:['b_greenside'],b_blackset:['b_blackpants'],t_blackset:['t_sit'],b_jean:['b_jeanside'],t_knit:['t_walk'],b_walk:['b_knit'],t_green:['t_jean'],df0:['ds0'],df1:['ds1','db_jean'],df2:['ds2'],w_cream:['t_cream','dt_cream','b_cream'],w_sit:['t_blackset','b_blackset','db_blackpants'],w_gray:['t_gray','dt_gray','b_gray']}
const wearPics=k=>{if(typeof k!=='string'||!/^[a-z]+\w*$/.test(k)||/^img-/.test(k))return [k];const a=[k];if(/^[tb]_/.test(k)){a.push('d'+k);if(ALT[k])a.push(...ALT[k]);a.push('w_'+k.slice(2))}else if(ALT[k])a.push(...ALT[k]);return a.map(x=>'/wear/p/'+x+'.webp')}
const SIZE={top:['M','L','XL','2XL'],pant:['28','30','32','34','36'],set:['M','L','XL']},CUT={top:[['cm','총장','어깨','가슴','소매'],['M',68,54,59,58],['L',70,56,62,59.5],['XL',72,58,65,61],['2XL',74,60,68,62]],pant:[['cm','허리','허벅지','밑단','기장'],['28',37,31,23,100],['30',39.5,32.5,24,102],['32',42,34,25,103],['34',44.5,35.5,26,104],['36',47,37,27,105]]};CUT.set=CUT.top
const plain=v=>v.rows('ITEMS').map(x=>({n:x.n,p:x.p,k:x.k,d:x.d,cat:x.c,was:x.o>x.p?x.o:0}))
// 견본의 옷 종류 값은 편집 자료에 남지 않아 분류와 이름으로 정한다. 사장님이 옵션을 따로 넣으면 그것을 쓴다
const sizeOf=x=>{const s=(x.c||'')+' '+x.n;return /셋업|세트/.test(s)?'set':/가방|모자|신발|양말|벨트|머플러|목도리|장갑|잡화/.test(s)?'':/바지|팬츠|데님|치노|슬랙스|하의|진(\s|$)|스커트|치마/.test(s)?'pant':'top'}
const wear=one=>v=>v.rows('STORE.items').map(x=>{const z=one?'':sizeOf(x),zs=SIZE[z]||[],C=(x.v||[]).map(c=>({t:norm(c[0]),c:c[1],k:wearPics(c[2])[0]}));return {n:x.n,p:x.s?Math.round(x.p*(1-x.s/100)/100)*100:x.p,was:x.s?x.p:0,k:wearPics(x.v?.[0]?.[2])[0],pics:(x.v||[]).flatMap(c=>wearPics(c[2])),d:x.d,m:x.m,cat:x.c,tag:x.t,opts:[...(C.length?[{n:'색',v:C}]:[]),...(zs.length?[{n:'사이즈',v:zs.map(t=>({t}))}]:one&&x.o?[{n:'사이즈',v:[{t:norm(x.o)}]}]:[])],cut:CUT[z]||null}})
const RICH={table:plain,grocer:plain,
 closet:v=>v.rows('ITEMS').map(x=>({n:x.n,p:x.p,k:x.k,d:x.d,cat:x.c,opts:[...(x.s?.length?[{n:'색',v:colors(x.s)}]:[]),...(x.z?.length?[{n:'사이즈',v:x.z.map(t=>({t:norm(t)}))}]:[])]})),
 scene:v=>v.rows('ITEMS').map(x=>({n:x.n,p:x.p,k:x.k,d:x.d})),
 engrave:v=>v.rows('ITEMS').map(x=>({n:x.n,p:x.p,k:x.k,d:x.d,bg:x.c,opts:[{n:'새길 말',free:12},{n:'글씨체',v:v.rows('FONTS').map(f=>({t:norm(f.n)}))}]})),
 flower:v=>v.rows('MADE').map(x=>({n:x.n,p:x.p,k:x.k,d:x.d}))}
for(const id of ['fashion','wear-hood','wear-tailor','wear-knit','wear-used','wear-denim'])RICH[id]=wear(id==='wear-used')
// 문서에 적힌 상품을 이름마다 하나로 모은다. 금액이 다른 옵션은 첫 옵션 묶음이 된다
function base(S){
 const {tpl,doc:d}=S,id=d.kind==='orig'?(tpl?.id||d.tpl.id):'',P=spec(tpl,d);if(!P||P.type==='stay'||S.policy.own)return []
 if(RICH[id])return RICH[id](values(tpl,d)).map(x=>({...x,n:norm(x.n)})).filter(x=>x.n&&x.p>0)
 const by=new Map(),info=d.sections?new Map((d.data?.items||[]).map(x=>[norm(x.name),x])):new Map()
 for(const x of goods(tpl,d)){let g=by.get(x.n);if(!g){const i=info.get(x.n);by.set(x.n,g={n:x.n,p:x.p,k:x.k,d:i?.desc||'',cat:i?.group||'',all:[]})}g.p=Math.min(g.p,x.p);if(x.o!==undefined)g.all.push(x)}
 return [...by.values()].map(({all,...g})=>all.length?{...g,opts:[{n:'옵션',lead:1,v:all.map(x=>({t:x.o,p:x.p-g.p}))}]}:g)
}
const isPic=v=>/^[a-f0-9]{32}$/.test(v||'')
// 화면에 보일 상품 전체. 판매를 멈춘 상품은 뺀다(사장님 화면에서는 all)
export function catalog(S,shop={},all=false){
 const M=S.mall||{},E=M.goods||{},pic=k=>O.picture(S,isPic(k)?'pic-'+k:k),seen={},P=S.policy
 const L=[...base(S),...(M.more||[]).filter(x=>all||!x.off).map(x=>({n:x.n,p:x.p,more:x.id,off:x.off,cat:x.cat,d:x.d,k:''}))]
 return L.map(x=>{
  const e=x.more?(M.more.find(y=>y.id===x.more)||{}):E[x.n]||{},own=(e.pics||[]).map(pic).filter(Boolean),design=[x.k,...(x.pics||[])].map(pic).filter(Boolean),pics=[...new Set(x.more?own:[...design.slice(0,1),...own,...(own.length?[]:design.slice(1))])].slice(0,12)
  let s=slug(x.n);if(seen[s])s+='-'+(++seen[s]);else seen[s]=1
  const lead=(x.opts||[]).filter(o=>o.lead),made=(x.opts||[]).flatMap(o=>o.v||[]),opts=[...lead,...(e.opts?.length?e.opts.map(o=>o.free?o:{...o,v:o.v.map(v=>{const d=made.find(y=>y.t===v.t);return d?{...v,...(d.c?{c:d.c}:{}),...(d.k?{k:d.k}:{})}:v})}):(x.opts||[]).filter(o=>!o.lead))].map(o=>o.free?o:{...o,v:o.v.map(v=>({...v,...(v.k?{k:pic(v.k)}:{})}))}).filter(o=>o.free||o.v.length)
  return {s,n:x.n,p:x.p,was:e.was>x.p?e.was:x.was>x.p?x.was:0,k:pics[0]||'',pics,d:e.d||x.d||'',m:x.m||'',cat:norm(e.cat||x.cat||''),tag:x.tag||'',opts,many:lead.length>0&&lead[0].v.some(v=>v.p),cut:x.cut||null,...(x.bg?{bg:x.bg}:{}),left:O.stockOf(shop,P,x.n),...(x.more?{more:x.more}:{}),off:!!(x.more?x.off:e.off),day:x.more?P.day||0:0,set:!!(e.pics?.length||e.opts?.length||e.has)}
 }).filter(x=>all||!x.off)
}
// 주문서와 주문 내역의 사진. 색을 골랐으면 그 색 사진을 쓴다. 상품 화면에 없는 사진은 쓰지 않는다
export function linePics(S,lines){
 if(S.hub)return lines // 웹플랫폼 거래는 거래에 적힌 사진을 그대로 쓴다
 const L=S.policy.type==='stay'?[]:catalog(S,{},true)
 return lines.map(l=>{const x=L.find(x=>x.n===l.n),got=String(l.o||'').split(/\s*,\s*/),v=x?.opts.flatMap(o=>o.v||[]).find(v=>v.k&&got.includes(v.t)&&x.pics.includes(v.k));return {...l,k:v?.k||O.picture(S,l.k)||x?.k||''}})
}
// 홈페이지 색. 디자인이 쓰는 값을 그대로 읽어 단추와 상호에 쓴다
const lum=h=>{const c=rgb(h).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2]},ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)}
const hex=v=>{v=String(v||'').trim();if(/^#[0-9a-f]{3}$/i.test(v))v='#'+[...v.slice(1)].map(c=>c+c).join('');return /^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():''}
export function look(S){
 const {tpl,doc:d}=S;let css='';try{css=d.kind==='orig'?render(tpl,d,{image:()=>'',sample:true}):''}catch{}
 const v=k=>hex((new RegExp('--'+k+':\\s*(#[0-9a-fA-F]{3,6})').exec(css)||[])[1]),font=/--(?:sf|s):"([^"]+)"/.exec(css)?.[1]||''
 let key=v('sa')||v('ac')||v('hot')||v('pop')||v('stage')||hex(d.look?.accent||d.theme?.accent||d.accent)||'#1f2329'
 if(ratio(key,'#ffffff')<1.25)key='#1f2329'
 return {key,on:ratio(key,'#ffffff')>=4.5||ratio(key,'#ffffff')>=ratio(key,'#14171c')?'#ffffff':'#14171c',font:['Gowun Batang','Black Han Sans'].includes(font)?font:''}
}
// 견본: 저장된 홈페이지 없이 디자인만으로 만든다
const SAMPLE=/^sample-([a-z0-9-]+)$/
const HOMES={fashion:'wear/mono.html','wear-hood':'wear/hood.html','wear-knit':'wear/knit.html','wear-tailor':'wear/tailor.html','wear-used':'wear/used.html','wear-denim':'wear/denim.html'}
export function sample(id){
 check(originals().some(x=>x.id===id),'견본을 찾을 수 없습니다.',404);const tpl=original(id),d={kind:'orig',tpl:{id},info:{},t:{},n:{},l:{},hide:[],ind:{}},mall=DEMO[id]?.mall||{},name=(tpl.info?.shop||[]).find(x=>/[가-힣]/.test(x))||tpl.title
 const S={demo:id,o:{site:'',images:{}},key:'sample-'+id,tpl,doc:{...d,info:{shop:name,owner:'홍길동',registration:'0000000000',address:'서울시 예시구 견본로 1',phone:'020000000'}},pack:null,mall};S.policy=policy(tpl,d,null,sellOf(mall));check(S.policy.on&&S.policy.type!=='stay','견본을 찾을 수 없습니다.',404);S.home='/'+(HOMES[id]||'samples/'+id+'/index.html');return S
}
async function find(key){
 const m=SAMPLE.exec(key||'');if(m)return sample(m[1])
 check(/^[-a-f0-9]{36}$/.test(key||''),'홈페이지를 찾을 수 없습니다.',404);const o=await readSite({key});check(o?.site&&!expired(o)&&live(o),'지금은 공개하지 않는 홈페이지입니다.',410);return O.load(o,key)
}
const card=x=>({s:x.s,n:x.n,p:x.p,was:x.was,k:x.k,cat:x.cat,tag:x.tag,left:x.left,many:x.many,pick:x.opts.length>0||!!x.day,...(x.bg?{bg:x.bg}:{}),...(x.c?{c:x.c,r:x.r}:{})})
// 상품 화면에 필요한 자료 한 벌. item 이 없으면 전체 상품
export async function page(key,item){
 const S=await find(key),site=S.o.site,P=S.policy;check(P.on&&P.type!=='stay','온라인으로 파는 상품이 없습니다.',404)
 const [shop,perk,stats]=S.demo?[{},DEMO[S.demo]?.perk||perks.SAMPLE,demoReviews(S.demo).stats]:await Promise.all([O.shopDoc(site),perks.ruleOf(site),reviews.statsOf(site)])
 const L=catalog(S,shop).map(x=>{const r=stats[x.n];return r?.c?{...x,c:r.c,r:Math.round(r.s/r.c*10)/10}:x});check(L.length,'지금 파는 상품이 없습니다.',404)
 const X=item?L.find(x=>x.s===item)||(S.demo?L[0]:null):null;check(!item||X,'지금은 팔지 않는 상품입니다.',404)
 const o={key:S.key,demo:S.demo||'',shop:S.doc.info.shop||'',home:S.home||O.homeOf(S),look:look(S),type:P.type,sell:P.own?S.mall.sell.k:'',name:P.own?SELL[S.mall.sell.k].name:'',ship:P.ship,pickup:P.pickup,when:P.when||0,fee:P.ship?P.fee:0,free:P.ship?P.free:0,far:P.far||0,rule:P.rule,pol:refundName(P.type,P.own?S.mall.sell.k:''),one:P.one||0,mem:!!S.demo||S.mem,
  seller:O.seller(S),cats:[...new Set(L.map(x=>x.cat).filter(Boolean))].slice(0,20),list:L.map(card).slice(0,300),perk:perks.shown(perk)}
 if(X){
  const [detail,rv]=S.demo?[DEMO[S.demo]?.item?.(X)||{blocks:[]},demoReviews(S.demo).page(X.n)]:await Promise.all([read(itemKey(site,X.n)).then(r=>r.value||{}),reviews.page(site,X.n,{})])
  o.item={...X,blocks:(detail.blocks||[]).map(b=>b.t==='i'?{t:'i',v:/^\//.test(b.v)?b.v:O.picture(S,'pic-'+b.v),...(b.w?{w:b.w,h:b.h}:{})}:b).filter(b=>b.v||b.t==='l'),info:detail.info||[]};o.reviews=rv
 }
 return {S,o}
}
const h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),won=n=>Number(n).toLocaleString('ko-KR')+'원',js=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/\u2028|\u2029/g,'')
const BASE=()=>O.BASE
// 주소를 열었을 때 나가는 화면. 검색과 공유에 필요한 제목, 설명, 사진은 서버가 넣고 나머지는 mall.js 가 그린다
export async function html(req,res){
 const item=req.query.item&&req.query.item!=='cart'?String(req.query.item):'',cart=req.query.item==='cart';let r
 res.setHeader('Content-Type','text/html; charset=utf-8')
 try{r=await page(String(req.query.mall||''),item)}catch(e){if(!e.status)console.error('mall',String(e.message).slice(0,90));res.setHeader('X-Robots-Tag','noindex');return res.status(e.status||503).send(shell({title:'상품을 찾을 수 없습니다',body:`<div class="none"><h1>${h(e.status?e.message:'잠시 후 다시 열어 주세요.')}</h1><p><a class="btn" href="${/^[-a-f0-9]{36}$/.test(req.query.mall||'')?'/mall/'+req.query.mall:'/'}">${item?'전체 상품 보기':'처음으로'}</a></p></div>`}))}
 const {S,o}=r,X=o.item,pub=!S.demo&&!!S.o.paid&&!S.o.test&&!cart,url=BASE()+'/mall/'+o.key+(X?'/'+encodeURIComponent(X.s):''),pic=X?.k||o.list[0]?.k||'',abs=pic?(/^https?:/.test(pic)?pic:BASE()+pic):''
 const title=X?X.n+' | '+o.shop:(cart?'장바구니':o.type==='pass'?o.name||'이용권':'전체 상품')+' | '+o.shop,desc=X?(X.d||X.n)+' · '+won(X.p):o.shop+'에서 파는 '+o.list.slice(0,4).map(x=>x.n).join(', ')
 if(pub)res.setHeader('X-Robots-Tag','index, follow')
 res.setHeader('Cache-Control',S.demo?'public, max-age=60, s-maxage=600':cart?'private, no-store':'public, max-age=0, s-maxage=20, stale-while-revalidate=60')
 const ld=X&&pub?{'@context':'https://schema.org','@type':'Product',name:X.n,...(X.d?{description:X.d}:{}),...(abs?{image:X.pics.slice(0,6).map(k=>/^https?:/.test(k)?k:BASE()+k)}:{}),offers:{'@type':'Offer',url,priceCurrency:'KRW',price:X.p,availability:'https://schema.org/'+(X.left===0?'OutOfStock':'InStock'),seller:{'@type':'Organization',name:o.shop}},...(X.c?{aggregateRating:{'@type':'AggregateRating',ratingValue:X.r,reviewCount:X.c}}:{})}:null
 return res.status(200).send(shell({title,desc,url,img:abs,pub,look:o.look,ld,data:o,body:X?`<article class="pre"><h1>${h(X.n)}</h1>${X.k?`<img src="${h(X.k)}" alt="${h(X.n)}">`:''}<p>${won(X.p)}</p><p>${h(X.d)}</p>${X.blocks.filter(b=>b.t!=='i'&&b.v).map(b=>`<p>${h(b.v)}</p>`).join('')}</article>`:`<div class="pre"><h1>${h(o.shop)}</h1><ul>${o.list.slice(0,60).map(x=>`<li><a href="/mall/${h(o.key)}/${encodeURIComponent(x.s)}">${h(x.n)} ${won(x.p)}</a></li>`).join('')}</ul></div>`}))
}
const shell=({title,desc='',url='',img='',pub,look:l,ld,data,body})=>`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${h(title)}</title>${desc?`<meta name="description" content="${h(desc.slice(0,150))}">`:''}<meta name="robots" content="${pub?'index,follow':'noindex,nofollow'}">${pub?`<link rel="canonical" href="${h(url)}">`:''}<meta property="og:type" content="website"><meta property="og:title" content="${h(title)}">${desc?`<meta property="og:description" content="${h(desc.slice(0,150))}">`:''}${img?`<meta property="og:image" content="${h(img)}">`:''}${url?`<meta property="og:url" content="${h(url)}">`:''}<meta name="referrer" content="strict-origin-when-cross-origin"><meta name="theme-color" content="#ffffff"><link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">${l?.font?`<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/${l.font==='Gowun Batang'?'gowun-batang/700':'black-han-sans/index'}.css">`:''}<link rel="stylesheet" href="/mall.css">${l?`<style>:root{--key:${l.key};--on:${l.on}${l.font?`;--logo:"${l.font}"`:''}}</style>`:''}${ld?`<script type="application/ld+json">${js(ld)}</script>`:''}</head><body><div id="app">${body}</div>${data?`<script type="application/json" id="data">${js(data)}</script><script type="module" src="/mall.js"></script>`:''}</body></html>`

// ---- 사장님이 상품을 고치는 자리
const optsOf=L=>{
 check(Array.isArray(L)&&L.length<=4,'옵션은 네 묶음까지 넣을 수 있습니다.',400);const names=new Set()
 return L.map(g=>{const n=line(String(g.n??'').replaceAll(',',' '),20);check(n&&!names.has(n),'옵션 이름을 겹치지 않게 적어 주세요.',400);names.add(n);if(g.free)return {n,free:Math.min(60,Math.max(1,Number(g.free)||20))}
  const seen=new Set(),v=(g.v||[]).slice(0,40).map(x=>({t:line(String(x.t??'').replaceAll(',',' '),40),p:Number.isSafeInteger(x.p)&&x.p>0&&x.p<=10000000?x.p:0,...(x.off?{off:1}:{})})).filter(x=>x.t&&!seen.has(x.t)&&seen.add(x.t));check(v.length,'‘'+n+'’ 옵션의 값을 하나 이상 적어 주세요.',400);return {n,v}})
}
const picsOf=(L,max)=>{check(Array.isArray(L)&&L.length<=max&&L.every(isPic),'사진은 '+max+'장까지 넣을 수 있습니다.',400);return [...new Set(L)]}
const flagOf=async(svc,M)=>{ // 홈페이지를 여는 화면이 주문 한 줄만 읽고도 결제 단추를 알 수 있게 짧게 적어 둔다
 const s=sellOf(M),sell=s?.on&&s.n?{on:true,k:s.k,n:s.n,label:s.label||SELL[s.k].label,...(s.ship===false?{ship:false}:{}),...(s.pickup?{pickup:true}:{}),...['fee','free','far'].reduce((o,k)=>s[k]===undefined?o:{...o,[k]:s[k]},{})}:null,pick=Object.entries(M.goods||{}).filter(([,x])=>x.opts?.length&&!x.off).map(([n])=>n).slice(0,200),want=JSON.stringify([sell,pick]);if(JSON.stringify([svc.sell||null,svc.pick||[]])===want)return
 await change(s=>{const o=s.orders.find(x=>x.kind==='service'&&x.receipt===svc.receipt);if(!o)return {value:s};if(sell)o.sell=sell;else delete o.sell;if(pick.length)o.pick=pick;else delete o.pick;return {value:s}})
}
const put=(site,fn)=>change(v=>{v=v||{};fn(v);check(JSON.stringify(v).length<900000,'상품이 너무 많습니다.',409);v.at=now();return {value:v}},mallKey(site)).then(r=>r.value)
export async function sellerItem(svc,b){
 const site=svc.site
 if(b.act==='open'){
  const S=await O.load(svc),x=catalog(S,await O.shopDoc(site),true).find(x=>x.n===norm(b.n)||x.more&&x.more===b.id);check(x,'상품을 찾을 수 없습니다.',404);const d=(await read(itemKey(site,x.n))).value||{},e=x.more?S.mall.more.find(y=>y.id===x.more):S.mall.goods?.[x.n]||{}
  return {item:{...x,own:{was:e.was||0,d:e.d||'',cat:e.cat||'',pics:e.pics||[],opts:e.opts||[]}},blocks:d.blocks||[],info:d.info||[]}
 }
 if(b.act==='pic')return putPic(site,b.src,{by:'seller',cap:svc.paid?3000:80})
 if(b.act==='sell'){ // 무엇을 받을지: 예약금, 수강료, 이용권, 상품
  const k=String(b.k||'');check(SELL[k],'무엇을 받을지 골라 주세요.',400);const won_=(v,max)=>v===undefined?undefined:(check(Number.isInteger(v)&&v>=0&&v<=max,'금액을 확인해 주세요.',400),v)
  const M=await put(site,v=>{v.sell={...(v.sell||{}),k,on:b.on!==false,label:line(b.label,12)||SELL[k].label,rule:text(b.rule,600)||undefined,...(k==='goods'?{ship:b.ship!==false,pickup:b.pickup===true,fee:won_(b.fee,1000000),free:won_(b.free,100000000),far:won_(b.far,1000000)}:{})}});await flagOf(svc,M);return {}
 }
 if(b.act==='bring'){ // 홈페이지에 적어 둔 금액을 그대로 가져온다
  const S=await O.load(svc),L=suggest(S);check(L.length,'홈페이지에서 금액을 찾지 못했습니다. 직접 넣어 주세요.',409);const M=await put(site,v=>{v.more??=[];for(const x of L)if(!v.more.some(y=>y.n===x.n)&&v.more.length<200)v.more.push({id:'g'+picId().slice(0,10),...x,at:now()})});await flagOf(svc,M);return {}
 }
 if(b.act==='remove'){
  let n='';const M=await put(site,v=>{const x=(v.more||[]).find(x=>x.id===b.id);check(x,'상품을 찾을 수 없습니다.',404);n=x.n;v.more=v.more.filter(x=>x.id!==b.id)});await change(()=>({value:{gone:now()}}),itemKey(site,n));await flagOf(svc,M);return {}
 }
 if(b.act==='off'){const M=await put(site,v=>{if(b.id){const x=(v.more||[]).find(x=>x.id===b.id);check(x,'상품을 찾을 수 없습니다.',404);x.off=b.off===true}else{const n=norm(b.n).slice(0,120),x=(v.goods??={})[n]??={};if(b.off===true)x.off=1;else delete x.off}});await flagOf(svc,M);return {}}
 if(b.act==='save'){
  const S=await O.load(svc),had=new Set(base(S).map(x=>x.n)),isMore=!!b.more,n=norm(b.n).slice(0,60);check(n,'상품 이름을 적어 주세요.',400)
  const own={was:Number.isSafeInteger(b.was)&&b.was>0&&b.was<=100000000?b.was:0,d:line(b.d,90),cat:line(b.cat,20),pics:picsOf(b.pics||[],12),opts:optsOf(b.opts||[])}
  const blocks=(Array.isArray(b.blocks)?b.blocks:[]).slice(0,120).map(x=>x.t==='i'?(isPic(x.v)?{t:'i',v:x.v,...(x.w>0&&x.h>0?{w:Math.min(9999,x.w|0),h:Math.min(99999,x.h|0)}:{})}:null):x.t==='l'?{t:'l'}:['h','p'].includes(x.t)&&text(x.v,3000)?{t:x.t,v:x.t==='h'?line(x.v,80):text(x.v,3000)}:null).filter(Boolean),info=(Array.isArray(b.info)?b.info:[]).slice(0,24).map(([k,v])=>[line(k,30),text(v,200)]).filter(x=>x[0]&&x[1])
  let was='';const M=await put(site,v=>{
   if(isMore){const p=Number(b.p);check(Number.isSafeInteger(p)&&p>=100&&p<=50000000,'가격을 100원부터 5,000만 원 사이로 적어 주세요.',400);v.more??=[];check(!had.has(n)&&!v.more.some(x=>x.n===n&&x.id!==b.more),'같은 이름의 상품이 있습니다. 이름을 다르게 적어 주세요.',409);let x=v.more.find(x=>x.id===b.more);if(!x){check(v.more.length<300,'상품은 300개까지 더할 수 있습니다.',409);v.more.push(x={id:'g'+picId().slice(0,10),at:now()})}was=x.n&&x.n!==n?x.n:'';Object.assign(x,{n,p,...own,has:blocks.length||info.length?1:0});if(!v.sell)v.sell={k:S.policy.type==='pass'?'pass':'goods',on:true,label:SELL[S.policy.type==='pass'?'pass':'goods'].label}}
   else{check(had.has(n),'상품을 찾을 수 없습니다. 새로고침해 주세요.',404);const x=(v.goods??={})[n]??={};Object.assign(x,own,{has:blocks.length||info.length?1:0})}
  })
  await change(()=>({value:{blocks,info,at:now()}}),itemKey(site,n));if(was)await change(()=>({value:{gone:now()}}),itemKey(site,was));await flagOf(svc,M);return {}
 }
 if(b.act==='move'){ // 홈페이지에서 상품 이름을 바꾸면 상세 내용이 옛 이름에 남는다. 새 이름으로 옮긴다
  const S=await O.load(svc),from=norm(b.from),to=norm(b.to);check(lostOf(S).includes(from)&&base(S).some(x=>x.n===to),'옮길 상품을 다시 골라 주세요.',409);const d=(await read(itemKey(site,from))).value
  await put(site,v=>{v.goods[to]={...v.goods[from]};delete v.goods[from]});if(d&&!d.gone){await change(()=>({value:d}),itemKey(site,to));await change(()=>({value:{gone:now()}}),itemKey(site,from))}await reviews.rename(site,from,to);return {}
 }
 check(false,'지원하지 않는 작업입니다.',400)
}
const lostOf=S=>{const now_=new Set(base(S).map(x=>x.n));return Object.entries(S.mall.goods||{}).filter(([n,x])=>!now_.has(n)&&(x.pics?.length||x.opts?.length||x.has)).map(([n])=>n)}
// 금액이 적혀 있지만 결제에 잇지 않은 디자인에서 가져올 수 있는 항목
const SUGGEST={tutor:['class',v=>v.rows('GRADE').map(x=>({n:x.n+' 과외 한 시간',p:x.p}))],chalk:['class',v=>v.rows('CLASS').map(x=>({n:x.n,p:x.p,d:[x.t,x.s].filter(Boolean).join(', '),cat:x.g}))],line:['class',v=>v.rows('CLASS').map(x=>({n:x.n,p:x.p,d:x.d}))],spine:['pass',v=>v.rows('CLASS').map(x=>({n:x.n,p:x.p,d:x.d}))],tone:['deposit',v=>v.rows('MENU').map(x=>({n:x.n,p:x.p,d:x.d}))],drop:['deposit',v=>v.rows('CARE').map(x=>({n:x.n,p:x.p,d:x.d}))],tint:['deposit',v=>v.rows('PRICE').map(x=>({n:x.n,p:x.p,d:x.d}))]}
export const suggestKind=S=>SUGGEST[S.tpl?.id]?.[0]||({class:'class'})[S.pack?.kind]||'deposit'
export function suggest(S){
 const g=SUGGEST[S.tpl?.id];let L=[];try{L=g?g[1](values(S.tpl,S.doc)):S.doc.sections?S.doc.data.items.flatMap(x=>{const G=grades(x),p=Number(String(x.price||'').replace(/[^\d]/g,''))||0;return G.length?G.map(y=>({n:x.name+' '+y.o,p:y.p,d:x.desc})):/^\s*₩?\s*[\d,]+\s*원?\s*$/.test(String(x.price||''))?[{n:x.name,p,d:x.desc}]:[]}):[]}catch{}
 return L.map(x=>({n:norm(x.n).slice(0,60),p:Math.round(Number(x.p)||0),d:line(x.d,90),...(x.cat?{cat:line(x.cat,20)}:{}),pics:[],opts:[]})).filter(x=>x.n&&x.p>=100).slice(0,40)
}
// 사장님 화면의 상품 목록과 판매 설정
export async function sellerView(svc){
 const S=await O.load(svc),shop=await O.shopDoc(svc.site),st=await reviews.statsOf(svc.site),L=catalog(S,shop,true)
 return {key:S.key,list:L.map(x=>({n:x.n,p:x.p,was:x.was,k:x.k,cat:x.cat,left:x.left,off:x.off,more:x.more||'',many:x.many,set:x.set,c:st[x.n]?.c||0})),sell:S.mall.sell||null,own:!!S.policy.own,type:S.policy.type,can:!S.policy.shut&&S.policy.type!=='stay',bring:S.policy.own||!S.policy.can?suggest(S).filter(x=>!(S.mall.more||[]).some(y=>y.n===x.n)).length:0,kind:suggestKind(S),lost:lostOf(S),rule:S.policy.rule||''}
}
