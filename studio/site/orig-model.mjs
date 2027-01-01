// 원본 견본으로 만든 고객 문서. gap 은 아직 없는 업체 정보 자리를 채우거나 지우라는 표시로, 새로 만드는 문서에만 붙는다(이미 만든 홈페이지는 그대로 둔다).
// 원본과 달라진 값만 저장하고, 저장 전에 편집 자리 목록과 맞춰 걸러 낸다.
import {cleanInfo,image,fail,fill} from './model.mjs'
import {cleanSize} from './size.mjs'
import {cleanPay,cleanMem} from './pay-clean.mjs'
import {cleanPop,cleanBot,cleanOrd,cleanFace} from './extra.mjs'
import {cleanClip} from './film.mjs'
import {allot,FACE,stockAlt} from './photos.mjs'
import {autoOrig,mark,ASK,brand,wrapStudio} from './orig-auto.mjs'
import {naming} from './orig-names.mjs'
const clean=(v,n)=>String(v??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim().slice(0,n),KEY=/^[\w$가-힣:.-]{1,120}$/,PIC=v=>v&&typeof v==='object'&&typeof v.src==='string'
// {shop} 같은 자리표는 글자 수에 넣지 않는다. 짧은 자리에서 자리표가 잘려 화면에 그대로 보이는 일을 막는다.
// 문장을 끊지 않으려고 조금 넘친 글(orig-auto.mjs 의 finish)은 저장할 때도 자르지 않는다.
const room=(v,n)=>n+(n>=12?8:0)+(String(v??'').match(/\{[a-zA-Z]+(?:\|[가-힣]{1,2})?\}/g)||[]).join('').length
const num=v=>Number.isFinite(+v)&&v!==''&&v!==null?Math.min(1e10,Math.max(-1e6,+v)):undefined
const hex=v=>/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():undefined
export const isOrig=d=>d?.kind==='orig'
// 모양만 정리한다. 견본에 있는 자리인지는 fit 이 확인한다.
export function normalizeOrig(raw,{strict=false}={}){
 if(!raw?.tpl?.id||!raw.tpl.version)fail('홈페이지 문서를 확인하세요.')
 const pairs=(o,f,n)=>{const out={};for(const [k,v] of Object.entries(o||{}).slice(0,n)){if(!KEY.test(k))continue;const x=f(v);if(x!==undefined)out[k]=x}return out}
 let left=60000;const text=v=>{const s=clean(v,2000);left-=s.length;if(left<0)fail('글이 너무 많습니다. 내용을 줄여 주세요.');return s}
 const cell=(v,d=0)=>PIC(v)?image(v)||undefined:typeof v==='string'?text(v):typeof v==='number'?num(v):typeof v==='boolean'?v:Array.isArray(v)&&d<4?v.slice(0,80).map(x=>cell(x,d+1)).filter(x=>x!==undefined):v&&typeof v==='object'&&d<4?pairs(v,x=>cell(x,d+1),60):undefined
 const T=raw.turn,turn=Object.fromEntries(['p','w','c'].map(k=>[k,T?.[k]]).filter(([,n])=>Number.isInteger(n)&&n>0&&n<1000))
 return {v:2,kind:'orig',...(Object.keys(turn).length?{turn}:{}),tpl:{id:clean(raw.tpl.id,40),version:clean(raw.tpl.version,20),title:clean(raw.tpl.title,40)},ind:{id:/^[a-z0-9-]{2,40}$/.test(raw.ind?.id)?raw.ind.id:'general',label:clean(raw.ind?.label,30)||'매장'},info:cleanInfo(raw.info,strict),
  theme:{c:pairs(raw.theme?.c,hex,40),...(hex(raw.theme?.bg)?{bg:hex(raw.theme.bg)}:{}),...cleanFace(raw.theme?.f)},t:pairs(raw.t,v=>typeof v==='string'?text(v):undefined,800),n:pairs(raw.n,num,80),i:pairs(raw.i,v=>image(v)||undefined,120),
  l:pairs(raw.l,v=>Array.isArray(v)?v.slice(0,200).map(r=>cell(r)).filter(r=>r&&typeof r==='object'&&!Array.isArray(r)):undefined,80),hide:[...new Set((Array.isArray(raw.hide)?raw.hide:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<200))],...cleanSize(raw.sz),...cleanOrd(raw.ord),...cleanPop(raw.pop),...cleanBot(raw.bot,image),...cleanClip(raw.clip,image),...cleanPay(raw.pay),...cleanMem(raw.mem),...(raw.facts===true?{facts:true}:{}),...(raw.gap===1?{gap:1}:{}),...(raw.auto&&typeof raw.auto==='object'?{auto:{id:clean(raw.auto.id,40),...(raw.auto.one?{one:1}:{}),...(raw.auto.free?{free:1}:{}),...(raw.auto.x?{x:pairs(raw.auto.x,v=>typeof v==='string'?clean(v,300):undefined,20)}:{}),l:pairs(raw.auto.l,v=>typeof v==='string'?clean(v,12):undefined,80)},m:Object.fromEntries(Object.entries(raw.m||{}).slice(0,80).filter(([k,v])=>/^[\w./:-]{6,120}$/.test(k)&&image(v)).map(([k,v])=>[k,image(v)]))}:{}),form:[],sections:[],data:{},menu:[]}
}
// 견본에 있는 자리만, 정해진 종류의 값으로 남긴다.
export function fit(raw,tpl){
 const doc=normalizeOrig(raw);if(doc.tpl.id!==tpl.id||doc.tpl.version!==tpl.version)fail('견본 정보가 다릅니다. 새로고침해 주세요.')
 const keep=(o,M,f)=>{for(const k of Object.keys(o)){const s=Object.hasOwn(M,k)?M[k]:null,v=s&&f(o[k],s);if(v===undefined||v===null)delete o[k];else o[k]=v}}
 keep(doc.t,tpl.t,(v,s)=>s.g&&s.g[2]!=='#'&&tpl.l[s.g[0]]?undefined:clean(v,room(v,s.m))===s.v?undefined:clean(v,room(v,s.m)));keep(doc.n,tpl.n,(v,s)=>s.g||v===s.v?undefined:v);keep(doc.i,tpl.i,(v,s)=>s.g?undefined:v);keep(doc.theme.c,tpl.c,(v,s)=>v===s.v?undefined:v)
 if(doc.m)keep(doc.m,Object.fromEntries((tpl.auto?Object.keys(tpl.auto.m||{}):Object.keys(doc.m)).map(k=>[k,1])),v=>v)
 doc.hide=doc.hide.filter(n=>tpl.s[n]&&!tpl.s[n].lock).sort((a,b)=>a-b)
 // 견본에서는 고칠 수 없던 사진과 사진 설명도, 자동으로 채운 문서에서는 업종 사진으로 바꾼다.
 const photoCell=(v,n)=>n==='z'&&v==='one'?v:n==='사진'&&PIC(v)?image(v):/^사진 설명$|^alt$/i.test(n)&&typeof v==='string'?clean(v,80):undefined
 const cell=(v,s,b)=>{
  if(s.t==='id')return undefined
  if(s.opts)return s.opts.some(o=>o[0]===v)?v:undefined
  if(s.t==='text')return typeof v==='string'||typeof v==='number'?clean(v,room(v,s.max||200)):undefined
  if(s.t==='date')return /^\d{4}-\d{2}-\d{2}$/.test(v)?v:undefined
  if(s.t==='num')return num(v);if(s.t==='bool')return v===true||v===false?v:undefined;if(s.t==='color')return hex(v)
  if(s.t==='fig'){const x=num(v);return x!==undefined&&x>=s.lo&&x<=s.hi?x:undefined}
  if(s.t==='figs')return Array.isArray(v)&&v.length===s.n&&v.every(x=>typeof x==='number'&&x>=s.lo&&x<=s.hi)?v:undefined
  if(s.t==='nums')return Array.isArray(v)?(b||v).map((x,i)=>num(v[i])??x).slice(0,12):undefined
  if(s.t==='img')return PIC(v)?image(v):typeof v==='string'&&v===b?v:undefined
  if(s.t==='strs')return Array.isArray(v)?v.map(x=>clean(x,room(x,s.max||60))).filter(Boolean).slice(0,40):undefined
  if(s.t==='rows')return Array.isArray(v)?v.map(r=>row(r,s,b?.find(x=>x.$===r.$)??b?.[0])).filter(Boolean).slice(0,80):undefined
  if(s.t==='tuple'||s.t==='obj')return v&&typeof v==='object'?row(v,s,b):undefined
 }
 const row=(r,s,b)=>{if(!r||typeof r!=='object')return null;const o={};if(b&&Number.isInteger(b.$))o.$=Number.isInteger(r.$)?r.$:b.$;for(const [k,n,x] of s.f){const v=x.t==='id'&&doc.auto?photoCell(r[k],n):cell(r[k],x,b?.[k]);if(v!==undefined)o[k]=v}return o}
 for(const k of Object.keys(doc.l)){
  const L=Object.hasOwn(tpl.l,k)?tpl.l[k]:null;if(!L){delete doc.l[k];continue}
  const n=L.rows.length;let c=0;const used=new Set(),out=[]
  for(const r of doc.l[k].slice(0,L.max||200)){
   if(!n){const v=row(r,L);if(v&&Object.keys(v).length)out.push({$:0,...v});continue}
   const at=Number.isInteger(r.$)&&r.$>=0&&r.$<n?r.$:0,b=L.rows[at],v=row(r,L,b);v.$=at
   if(r.$c||used.has(at)){v.$c=++c;if(L.rows[0].$key)v.$key='n'+c}else{used.add(at);if(b.$key)v.$key=b.$key}
   if(L.pic&&PIC(r.$pic))v.$pic=image(r.$pic);out.push(v)
  }
  const fixed=L.fix&&(out.length!==n||out.some((r,i)=>r.$!==i))
  if(fixed||n&&out.length<Math.max(1,L.min||0)||JSON.stringify(out)===JSON.stringify(L.rows))delete doc.l[k];else doc.l[k]=out
 }
 return doc
}
// asis: 견본을 그대로 고쳐 보려는 경우. 업종 글로 갈아 끼우지 않고 상표와 새 업체의 사실일 수 없는 말만 바꾼다.
export function composeOrig(tpl,{label,info={},pack,asis}={}){
 const auto=pack&&!asis?autoOrig(tpl,pack,{label}):null
 const own=pack&&!auto?brand(tpl,pack,label):{},doc=fit({v:2,kind:'orig',tpl:{id:tpl.id,version:tpl.version,title:tpl.title},ind:{id:pack?.id,label:label||tpl.category},info,hide:tpl.off||[],gap:1,...own,...auto},tpl)
 if(pack)faceless(tpl,doc,pack)
 if(auto)doc.auto.l=Object.fromEntries(Object.keys(auto.auto.l).filter(k=>doc.l[k]).map(k=>[k,mark(doc.l[k])]))
 return doc
}
// 견본에 원래 있던 인물 사진은 출처를 확인할 수 없어 고객 홈페이지에 넣지 않는다. 같은 업종의 인물 없는 사진으로 바꾼다.
function faceless(tpl,doc,pack){
 const A=allot(pack);for(const x of JSON.stringify([doc.i,doc.l]).match(/media:[\w-]+/g)||[])A.used.add(x.slice(6))
 // 같은 줄에 적힌 이름과 맞는 사진이 있으면 그것부터 쓴다. (카페라테라고 적힌 자리에 말차라테를 넣지 않는다)
 const all=[...new Set(Object.values(pack.shots).flat().filter(Boolean))],names=s=>String(s).split(/[^가-힣A-Za-z0-9]+/).filter(w=>w.length>2)
 const next=(near=[])=>{const W=near.flatMap(names),hit=W.length&&all.find(n=>!A.used.has(n)&&W.some(w=>stockAlt(n).includes(w))),n=hit||A.get('scene');if(hit)A.used.add(hit);return n?{src:'media:'+n,fx:50,fy:50,z:1}:null}
 const swap=(v,near)=>{if(typeof v==='string'&&FACE.test(v)||PIC(v)&&FACE.test(v.src))return next(near)||v;if(Array.isArray(v))return v.map(x=>swap(x,near));if(!v||typeof v!=='object')return v;const own=Object.values(v).filter(x=>typeof x==='string'&&/[가-힣]/.test(x)&&x.length<=20);return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,swap(x,own.length?own:near)]))}
 for(const [k,s] of Object.entries(tpl.i))if(!doc.i[k]&&!s.g&&FACE.test(s.v||'')){const v=next();if(v)doc.i[k]=v}
 for(const [k,L] of Object.entries(tpl.l)){const rows=doc.l[k]||L.rows;if(!FACE.test(JSON.stringify(rows)))continue;doc.l[k]=doc.l[k]?swap(rows):rows.map((r,j)=>{const near=r.filter?.(x=>typeof x==='string'&&/[가-힣]/.test(x)&&x.length<=20)||[];return {$:j,...Object.fromEntries(L.f.filter(([c])=>r[c]!==undefined).map(([c])=>[c,swap(r[c],near)]))}})}
 Object.assign(doc,fit(doc,tpl))
}
export function imagesOrig(doc){const out=new Set();(function go(v){if(PIC(v)){for(const k of [v.src,v.orig])if(/^img-/.test(k||''))out.add(k)}else if(v&&typeof v==='object')Object.values(v).forEach(go)})([doc.i,doc.l,doc.clip,doc.bot?.look]);return [...out]}
const FACT=/후기|평점|별점|만족도|재방문|누적|\d[\d,]*\s*(명|곳|건|대|회|팀)\s*(이상|이|을|의|\+)|\d+\s*년\s*(동안|째|경력|연속|전통)|경력|수상|1위|최고|최대 할인|\d+\s*%|할인|쿠폰|1\+1|무료|보증|환불|당일|이벤트|한정|since\s*\d/i
// 게시 전 점검. block 게시 불가, facts 사실인지 고객이 확인해야 하는 견본 문구, warn 안내
export function reviewOrig(doc,tpl,{paid=false}={}){
 const block=[],warn=[],facts=[],i=doc.info
 try{cleanInfo(i,true)}catch(e){block.push(e.message)}
 const shown=s=>!(s.s>=0&&doc.hide.includes(s.s)),say=(kind,key,text)=>({kind,key,text:text.replace(/\s+/g,' ').slice(0,60)}),old=(tpl.info?.shop||[])
 // 원본 상호나 영문 이름이 그대로 남은 자리
 const N=naming(tpl,doc),names=[...(tpl.words||[])],hit=v=>names.some(n=>v.includes(n)),left=[]
 for(const [k,s] of Object.entries(tpl.t)){if(s.a||s.off||s.blank||!shown(s)||s.g)continue;const v=doc.t[k]??s.v;if(hit(v))left.push(say('t',k,v));if(doc.t[k]===undefined&&FACT.test(v)&&v.length>5)facts.push(say('t',k,v))}
 for(const [k,L] of Object.entries(tpl.l)){
  if(!shown(L)||!L.rows.length)continue;if(doc.auto?.l[k]&&doc.l[k]&&mark(doc.l[k])===doc.auto.l[k])facts.push({...say('l',k,N.list(k)+' ('+doc.l[k].length+'개) 확인하고 고치기'),list:1});const same=!doc.l[k];if(L.fact&&same){facts.push({...say('l',k,L.label+' '+L.rows.length+'개'),list:1,must:L.mz!==undefined?!doc.hide.includes(L.mz):/후기/.test(L.label)});continue}
  // 원본 색상표를 쓰는 랩핑 시안도 공개 전에 작업별 가격을 확인한다.
  if(!same&&!doc.auto&&k==='jobs'&&wrapStudio(tpl,doc.ind))facts.push({...say('l',k,L.label+' 확인하기'),list:1})
  if(same&&(L.main!==undefined||L.rows.length>2&&L.f.some(([,,s])=>s.t==='num')))facts.push({...say('l',k,L.label+' '+L.rows.length+'개가 견본 내용 그대로입니다'),list:1})
  const now=doc.l[k]||L.rows;for(const [c,,s] of L.f)if(s.t==='text')for(const r of now)if(typeof r[c]==='string'&&hit(r[c])){left.push(say('l',k,r[c]));break}
 }
 if(Object.entries(tpl.l).some(([k,L])=>shown(L)&&doc.l[k]&&JSON.stringify(doc.l[k]).includes(ASK)))block.push('후기 구역에 안내 문구가 그대로 있습니다. 받은 후기를 적거나 그 구역을 숨겨 주세요.')
 if(left.length)(paid?block:warn).push('견본에 있던 이름이 '+left.length+'곳에 남아 있습니다. ('+left.slice(0,3).map(x=>x.text).join(' / ')+')')
 // 법으로 표시해야 하거나 견본 번호로 두면 안 되는 칸
 const need=[];for(const [k,L] of Object.entries(tpl.l))for(const [c,n,s] of L.f)if(s.need||s.bad)for(const r of doc.l[k]||L.rows){const v=r[c],sample=s.t==='img'?!PIC(v):s.bad&&typeof v==='string'&&new RegExp(s.bad).test(v);if(s.need&&(v===undefined||v===null||v==='')||sample)need.push([r[L.main??L.f[0][0]],n])}
 if(need.length)(paid?block:warn).push('꼭 표시해야 하는 항목이 비어 있거나 견본 값입니다. '+need.slice(0,4).map(([a,b])=>a+' '+b).join(', ')+(need.length>4?' 등 '+need.length+'곳':''))
 const fake=facts.filter(x=>x.must);if(fake.length)block.push('견본 후기가 그대로 있습니다. 실제 후기로 바꾸거나 그 구역을 숨겨 주세요.')
 // 바뀐 이름이나 금액이 다른 문구에 옛 값으로 남아 있는지
 for(const [k,s] of Object.entries(tpl.n))if(doc.n[k]!==undefined&&s.v>=1000){const o=s.v.toLocaleString('en-US');for(const [q,x] of Object.entries(tpl.t))if(!x.a&&!x.g&&!x.off&&(doc.t[q]??x.v).includes(o)){warn.push('‘'+(N.num(k)||s.label)+'’ 금액을 바꿨는데 “'+(doc.t[q]??x.v).slice(0,40)+'” 문구에는 '+o+'원이 남아 있습니다.');break}}
 const n=sampleCount(doc,tpl);if(n)warn.push((doc.auto?'업종 예시 사진이 ':'견본 사진이 ')+n+'장 남아 있습니다. 실제 사진으로 바꾸면 더 정확합니다. 남아 있으면 하단에 예시 이미지라고 표시합니다.')
 if(!i.address)warn.push(doc.gap?'주소를 넣으면 오시는 길 안내가 함께 표시됩니다.':'주소가 없어 주소가 들어갈 자리가 비어 있습니다.')
 return {block,warn,facts,left}
}
const STOCK=v=>/^media:/.test(v?.src||'')
export function sampleCount(doc,tpl){let n=0;const shown=s=>!(s.s>=0&&doc.hide.includes(s.s));for(const [k,s] of Object.entries(tpl.i))if(!s.g&&!(s.off===1||s.off&&!doc.auto)&&(!doc.i[k]||STOCK(doc.i[k]))&&shown(s))n++;const go=(r,f)=>{for(const [k,,s] of f)if(s.t==='img'&&s.made!==2&&(!PIC(r[k])||STOCK(r[k])))n++;else if(s.t==='rows')for(const x of r[k]||[])go(x,s.f)};for(const [k,L] of Object.entries(tpl.l))if(shown(L))for(const r of doc.l[k]||L.rows){go(r,L.f);if(L.pic&&(!r.$pic||STOCK(r.$pic)))n++}return n}
export const label=(v,info)=>fill(v,{...info,shop:info.shop||'업체명'})
