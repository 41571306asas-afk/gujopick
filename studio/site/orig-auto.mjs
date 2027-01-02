// 원본 견본 자동 구성. 견본의 구조와 움직임은 그대로 두고, 업종 팩의 문구·목록·사진을 편집 자리에 맞춰 넣는다.
// 규칙(tpl.auto)은 originals/auto 에 견본마다 하나씩 있다. t: 원문 → 틀, l: 목록 연결표, i: 사진 자리, hide: 업종과 맞지 않아 숨기는 구역.
import {fill} from './model.mjs'
import {allot,stockAlt} from './photos.mjs'
export const mark=v=>{let h=2166136261;for(const c of JSON.stringify(v))h=Math.imul(h^c.codePointAt(0),16777619);return (h>>>0).toString(36)}
const PIC=v=>v&&typeof v==='object'&&typeof v.src==='string'
const won=n=>n?n.toLocaleString('en-US')+'원':'상담 후 안내'
const one=v=>String(v||'').replace(/\s*\n\s*/g,' ').trim()
// 정해진 길이를 넘으면 문장, 낱말 순서로 자연스러운 곳에서 끊는다.
// 한 문장도 들어가지 않는 자리: 말을 중간에 끊지 않고 짧은 문장으로 끝맺는다. 조금만 넘치면 그대로 둔다.
const polite=w=>{const c=w.charCodeAt(w.length-1)-0xac00,b=c%28;return c<0||c>11171?'':b===0||b===8?w.slice(0,-1)+String.fromCharCode(0xac00+c-b+17)+'니다.':w+'습니다.'} // 두고 → 둡니다, 씻고 → 씻습니다
function finish(one,max){
 if(max<12||!/[다요][.!]?$/.test(one))return ''
 const tol=max>=18?8:max>=14?5:3;if(one.length<=max+tol)return one
 const fit=x=>x&&x.length<=max+tol?x:'';let m
 if(m=/^(.{4,}?(?:남겨|알려|말씀해|적어|보내|골라|문의해|들려)) ?주시면 /.exec(one))if(fit(m[1]+' 주세요.'))return m[1]+' 주세요.'
 if(m=/^(.{5,}?) 있어 /.exec(one))if(fit(m[1]+' 있습니다.'))return m[1]+' 있습니다.'
 if(m=/^(.{5,}?달라)(?:져|질 수) /.exec(one))if(fit(m[1]+'집니다.'))return m[1]+'집니다.'
 if(m=/^(.{4,}?[가-힣])고, /.exec(one)){const x=polite(m[1]);if(fit(x))return x}
 return ''
}
export function cut(v,max){
 const tok=(v.match(/\{[a-zA-Z]+(?:\|[가-힣]{1,2})?\}/g)||[]).join('').length;if(max)max+=tok // {shop} 같은 자리표는 글자 수에 넣지 않고, 중간에서 자르지도 않는다
 if(!max||v.length<=max)return v
 const s=v.match(/[^.!?\n]+[.!?]?\s*/g)||[v];let out='';for(const x of s){if((out+x).trim().length>max)break;out+=x}
 if(out.trim())return out.trim();const whole=finish(s[0].trim(),max);if(whole)return whole;const w=v.slice(0,max+1),at=Math.max(w.lastIndexOf(' '),w.lastIndexOf('\n'));return w.slice(0,at>max*.5?at:max).replace(/\{[^}]*$/,'').replace(/[\s·,]+$/,'')
}
const half=v=>{const a=String(v||'').split(/\s*\n\s*/).filter(Boolean);if(a.length>1)return [a[0],a.slice(1).join(' ')];const w=one(v).split(' ');if(w.length<2)return [one(v),''];let best=1,gap=1e9;for(let i=1;i<w.length;i++){const d=Math.abs(w.slice(0,i).join(' ').length-w.slice(i).join(' ').length);if(d<gap){gap=d;best=i}}return [w.slice(0,best).join(' '),w.slice(best).join(' ')]}
// 업종 팩에서 틀이 쓰는 낱말표를 만든다. 업체 정보({shop} 등)는 그대로 남겨 나중에 채운다.
export function lexicon(p,label){
 const c=p.copy,W={...p.vocab,label:label||p.label,unit:p.unit,place:p.place,guest:p.guest,en:p.en,see:p.see}
 for(const k of ['lead','body','itemsLead','priceNote','inquiryLead','band','quickAsk','quickSee','trust','bannerOne','bannerTwo','sceneOne','sceneTwo','side','headline','grades'])W[k]=c[k]||''
 W.headline1=one(c.headline);W.side1=one(c.side);W.scene1=one(c.sceneOne);W.scene2=one(c.sceneTwo);W.banner1=one(c.bannerOne);W.banner2=one(c.bannerTwo)
 for(const k of ['items','price','steps','staff','inquiry','gallery']){const n='q'+k[0].toUpperCase()+k.slice(1);W[n]=c[k]||W[k];[W[n+'A'],W[n+'B']]=half(W[n])}
 for(const k of ['headline','side','sceneOne','bannerOne','bannerTwo','trust','band'])[W[k+'A'],W[k+'B']]=half(c[k])
 p.heads.forEach(([a,b],i)=>{const n='h'+(i+1);W[n]=[a,b].filter(Boolean).join(' ');W[n+'a']=a;W[n+'b']=b||W.label})
 p.feats.forEach(([a,b],i)=>{W['f'+(i+1)]=a;W['fd'+(i+1)]=b});p.steps.forEach((x,i)=>{W['s'+(i+1)]=x.title;W['sd'+(i+1)]=x.body});p.faq.forEach((x,i)=>{W['q'+(i+1)]=x.title;W['a'+(i+1)]=x.body})
 p.points.forEach((x,i)=>W['p'+(i+1)]=x);p.flow.forEach(([k,a,b],i)=>{W['w'+(i+1)]=k;W['wt'+(i+1)]=a;W['wd'+(i+1)]=b});p.opts.forEach(([a,b,w],i)=>{W['o'+(i+1)]=a;W['od'+(i+1)]=b;W['ow'+(i+1)]=won(w)})
 const G=[...new Set(p.items.map(x=>x.group))];p.items.forEach((x,i)=>{W['i'+(i+1)]=x.name;W['id'+(i+1)]=x.desc;W['iw'+(i+1)]=x.price;W['ig'+(i+1)]=x.group});for(let i=0;i<6;i++){W['g'+(i+1)]=G[i]||p.points[i];W['i'+(i+1)]??=p.items[i%p.items.length].name;W['iw'+(i+1)]??=p.items[i%p.items.length].price;W['id'+(i+1)]??=p.items[i%p.items.length].desc}
 const stay=p.kind==='stay',room=['pension','hotel','camp'].includes(p.id),unit=String(p.unit||'').replace(/^1/,'')||'회',many=/shop|buy|quote|b2b/.test(p.kind)
 Object.assign(W,room?{start:'체크인',end:'체크아웃',night:'박',length:'숙박',n1:'1박 2일',n2:'2박 3일',n3:'3박 4일',n4:'4박 5일'}:{start:stay?'이용 시작':'희망일',end:stay?'이용 종료':'다음 날',night:unit,length:'기간',n1:'1'+unit,n2:'2'+unit,n3:'3'+unit,n4:'4'+unit},{accent:p.accent,cart:p.kind==='shop'||p.kind==='food'?'장바구니':'담은 목록',count:many?'수량':'인원',cu:many?'개':'명',calc:p.kind==='buy'?'예상 매입가':'예상 금액',first:stay?'첫 번째 클릭이':'누른 날짜가',second:stay?', 두 번째 클릭이':', 이어지는 날이',base:stay?'2':'1',max:stay?'6':'10'})
 const hl=String(c.headline).split('\n');W.hl1=hl[0];W.hl2=hl[1]||'';W.hl3=hl[2]||'';p.opts.forEach((x,i)=>W['on'+(i+1)]=String(x[2]||0));p.items.forEach((x,i)=>W['won'+(i+1)]=String(x.won||0));W.before=p.vocab.before||'전';W.after=p.vocab.after||'후'
 W.ni=String(p.items.length);W.ng=String(G.length);W.groups=G.join(' · ');return W
}
const INFO=/\{(shop|shopHead|shopInitial|shopSecond|shopTail|shopA|shopB|owner|registration|phone|email|address|hours|closed|slogan|intro|tel)(\|[가-힣]{1,2})?\}/g
// 업체 정보 자리를 남겨 두고 업종 낱말만 채운다.
export function pour(v,W){const keep=[];const x=String(v).replace(INFO,m=>`\u0001${keep.push(m)-1}\u0002`);const y=fill(x,Object.fromEntries(Object.entries(W).map(([k,s])=>[k,typeof s==='string'?s.replace(INFO,m=>`\u0001${keep.push(m)-1}\u0002`):s])));return y.replace(/보기 (?:먼저 |다시 )?보기/g,'보기').replace(/\u0001(\d+)\u0002/g,(_,i)=>keep[i])}
// 금액이 정해지지 않은 업종에서는 금액을 계산해 준다는 말 대신 상담을 안내한다.
const FREE=[[/^(\S+ )?(예상 )?금액 계산기$/,'상담 신청서'],[/^예상 금액 계산$/,'상담 신청'],[/^(예상 )?금액 (보기|살펴보기|계산하기)$/,'상담 신청하기'],[/로 (계산하기|견적 보기)/g,'로 상담하기'],[/^날짜 골라 금액 보기$/,'날짜 골라 상담하기'],[/^날짜를 고르면,?\n(예상 )?금액이 바로 \S+$/,'편한 날짜를\n알려 주세요'],[/^표에 적으면\n금액이 나옵니다$/,'표에 적으면\n상담을 준비합니다'],[/계산기에 바로 반영됩니다/g,'신청서에 바로 담깁니다'],[/[^.\n]*(금액|총액|합계)[^.\n]*(계산|비교|반영|바뀝|보입|나옵|확인해 보|표시)[^.\n]*\.?/g,'고른 내용으로 상담을 준비합니다.']]
export const noPrice=v=>FREE.reduce((x,[a,b])=>x.replace(a,b),v)
function source(name,p){
 const row=(t,d,x={})=>({t,d,w:'',g:'',won:0,k:'',...x,man:String(Math.max(0,Math.round((x.won||0)/1e4)))})
 const S={items:()=>p.items.map(x=>row(x.name,x.desc,{w:x.price,g:x.group,won:x.won})),feats:()=>p.feats.map(([a,b])=>row(a,b,{g:p.label})),steps:()=>p.steps.map(x=>row(x.title,x.body)),faq:()=>p.faq.map(x=>row(x.title,x.body)),flow:()=>p.flow.map(([k,a,b])=>row(a,b,{k})),opts:()=>p.opts.map(([a,b,w])=>row(a,b,{w:won(w),won:w})),points:()=>p.points.map(x=>row(x,'')),groups:()=>[...new Set(p.items.map(x=>x.group))].map(g=>row(g,p.items.filter(x=>x.group===g).map(x=>x.name).join(', ')))}
 S.mix=()=>[...S.groups(),...S.points()];S.mixed=()=>[...S.feats(),...S.opts()].map((x,i)=>({...x,g:p.points[i]||p.label}));S.gallery=()=>[...S.points()];S.things=()=>[...S.items(),...S.opts().map((x,i)=>({...x,g:p.items[i%p.items.length].group}))]
 return S[name]()
}
// 랩핑은 시공 상품과 무관한 원본의 차종·필름 색상표와 차량 사진을 함께 쓴다.
export const wrapStudio=(tpl,pack)=>tpl.id==='detailing'&&pack?.id==='carwrap'
export function native(tpl,pack,label=''){if(wrapStudio(tpl,pack))return true;const n=tpl.auto?.native;return !!n&&(n.packs||[]).includes(pack.id)&&(!n.words||new RegExp(n.words).test(label))}
// 업종이 같으면 원본 문구와 사진을 그대로 쓴다. 다만 견본 상표, 견본 업체의 실적·연혁·평점·할인·직원·동네 이름처럼 새 업체의 사실일 수 없는 자리는 업종에 맞춘 말로 바꾼다.
const CLAIM=/\d+\s*%\s*(?:성장|증가|달성|만족)|할인|쿠폰|무료|무상|환불|무첨가|방부제|\d+개 항목|특허|인증받|당일|보증|since|평점|별점|만족도|재방문|재계약|누적|1위|수상|한정|경력|텀블러|가장 많|가장 잘|\d+명의|(?:19|20)\d\d(?:년(?!식)|\.|\s|$)|\d+\s*(?:년째|년 동안|년간|명으로)/i
const TOWN=/분당|정자동|성수|연남|합정|홍대|북촌|종로|강남|논현|테헤란|마포|상암|송도|판교|용인|수원|성남|양평|가평|포천|강릉|속초|양양|태안|남해|거제|여수|제주|담양|서울|경기|강원/
const KEEPNUM=/^별점$|연박|묶음|2박 이상|주말|박 ×|객실료|1인 1박|기준 인원|금요일/
const WHOLE=/이벤트|^매장$|소식|지점|디자이너|트레이너|배너|사업|조직|한 팀에서|쇼룸/
// soft: 견본이 가상의 제품을 소개하는 화면이라 제품 이름과 제원은 두고 동네 이름만 바꾼다.
const free=v=>{const x=v.replace(/\s*(?:무료|무상|한정)\s*/g,' ').replace(/\s+/g,' ').trim();return v.length<24&&!/[.!?]/.test(v)&&x!==v&&(x.match(/[가-힣]/g)||[]).length>1&&!odd(x)&&!/[은는이가을를]$|부터$/.test(x)?x:v==='전액 환불'?'문의 후 안내':''}
export const odd=v=>(CLAIM.test(v)||TOWN.test(v))&&!KEEPNUM.test(v)&&!/^(https?:|\/)/.test(v)
const some=v=>typeof v==='string'?odd(v):!!v&&typeof v==='object'&&Object.values(v).some(some)
const lean=v=>v.split(/[.!?]/.test(v)?/(?<=[.!?])\s+/:/(?<=,)\s+/).filter(x=>!odd(x)).join(' ').replace(/,\s*$/,'.').trim() // 사실일 수 없는 문장만 덜어 낸다
export function brand(tpl,pack,label){
 const R=tpl.auto||{},N=R.soft?[]:tpl.words||[],t={},l={},n={},zones=new Set(),A=autoOrig(tpl,pack,{label,force:1});if(!A)return {}
 for(const [k,L] of Object.entries(tpl.l)){
  if(!L.rows.length||L.laptop||(R.keep||[]).includes(k)||R.soft&&!TOWN.test(JSON.stringify(L.rows)))continue;const main=L.main!==undefined,mine=x=>N.some(y=>JSON.stringify(x).includes(y))
  if(A.l[k]&&!main&&(L.fact||WHOLE.test(L.label)&&(some(L.rows)||/디자이너|트레이너/.test(L.label)))){
   const swap=R.l[k]?.[0]!=='items'||!mine(L.rows)
   l[k]=A.l[k].map((r,j)=>{const b=L.rows[r.$??j]||{},o={...r};if(swap)for(const [c,,x] of L.f)if(x.t==='img'&&b[c]!==undefined)o[c]=b[c];if(b.$pic)delete o.$pic;return o});if(L.s>=0&&!/배너/.test(L.label))zones.add(L.s);continue}
  let hit=0;const rows=L.rows.map((r,j)=>{const a=A.l[k]?.[j],o={...r};let bad=0
   for(const c in r){const v=r[c];if(typeof v==='string'&&N.includes(v.replace(/[.·\s]+$/,'').trim())){o[c]=N.reduce((x,y)=>x.split(y).join('{shop}'),v);hit=1;continue}
    if(c[0]==='$'||String(L.main)===c)continue;const f=L.f.find(([x])=>String(x)===c)?.[2];if(f?.t==='text'&&typeof v==='string'&&odd(v)){hit=1;const x=free(v)||lean(v);if(x)o[c]=x;else if(main)o[c]='';else if(v.length<20&&a?.[c]!==undefined&&!/제목|이름/.test(L.f.find(([x])=>String(x)===c)[1]||''))o[c]=a[c];else bad=1}}
   if(bad&&a){const y={...a,$:j};for(const [c,,x] of L.f)if(x.t==='img'&&r[c]!==undefined)y[c]=r[c];if(r.$pic)delete y.$pic;return y}return bad&&!L.fix?null:o}).filter(Boolean)
  if(hit&&rows.length)l[k]=rows
 }
 for(const [k,s] of Object.entries(tpl.t)){if(s.a&&!TOWN.test(s.v)||s.off||s.g)continue;const name=N.some(x=>s.v.includes(x));if(!name&&!(R.soft?TOWN.test(s.v):odd(s.v)||zones.has(s.s)))continue
  const x=R.soft||name||zones.has(s.s)||!/대여|주차/.test(s.v)?'':free(s.v);if(x)t[k]=x;else if(A.t[k]!==undefined)t[k]=A.t[k];else if(name)t[k]=N.reduce((x,y)=>x.split(y).join('{shop}'),s.v)}
 if(wrapStudio(tpl,pack)){
  // 포지의 작업 사례는 0번 세차, 팔레트와 견적은 1번 랩핑을 참조한다.
  // 시공명, 사진, 금액은 같은 행을 옮기고 colors에는 상품을 넣지 않는다.
  const jobs=A.l.jobs||[],wrap=jobs.find(row=>row[0]==='전체 랩핑')
  const wash=tpl.l.jobs?.rows[0]
  if(wrap&&wash)l.jobs=[wash,wrap,...jobs.filter(row=>row!==wrap)].map((row,j)=>({...row,$:j%tpl.l.jobs.rows.length}))
 }
 for(const [k,v] of Object.entries(R.n||{}))if(v===0&&tpl.n[k]&&!(R.keep||[]).includes(k))n[k]=0
 return {t,l,n,hide:[...new Set([...(tpl.off||[]),...(R.own||[])])]}
}
// 다른 업종의 견본 후기를 보이지 않게, 후기 목록은 안내 문구로 비워 둔다. 안내 문구가 남은 채로는 게시되지 않는다.
export const ASK='받은 후기를 여기에 적어 주세요'
// 업종에 맞춰 저절로 채운 말. 고객이 고치지 않은 자리인지 견줄 때 쓴다(pay-hooks.mjs).
export function autoWord(tpl,pack,label,k){
 const R=tpl.auto,s=tpl.t[k];if(!R||!s||!pack)return undefined
 const v=R.t?.[k]??(pack.kind!=='stay'&&R.sv?.[s.v.trim()]||R.v?.[s.v.trim()]);if(v===undefined)return undefined
 const x=pour(v==='-'?'':v,lexicon(pack,label)).trim();return [cut(x,s.m),cut(noPrice(x),s.m)]
}
export function autoOrig(tpl,pack,{label='',force}={}){
 const R=tpl.auto;if(!R||!force&&native(tpl,pack,label))return null
 const W=lexicon(pack,label),A=allot(pack),own=force&&Object.entries(R.l||{}).find(([k,v])=>v[0]==='items'&&tpl.l[k]?.main!==undefined);if(own)W.ni=String(tpl.l[own[0]].rows.length)
 const shot=n=>n?{src:'media:'+n,fx:50,fy:50,z:1}:undefined,t={},l={},i={},n={},m={},alts=[]
 A.keep(pack.items.length)
 // 사진 자리: 첫 화면, 과정, 공간 순서로 채우고 나머지는 갤러리 사진을 쓴다.
 const order=['hero','process','store','scene'];let at=0
 for(const [k,s] of Object.entries(tpl.i)){if(s.g||s.off===1)continue;const want=R.i?.[k]??order[at]??'gallery';at++;if(want==='-')continue;if(want[0]==='='){if(i[want.slice(1)])i[k]=i[want.slice(1)];continue}const x=shot(A.get(want));if(x){i[k]=x;alts.push(stockAlt(x.src.slice(6))||W.label)}}
 for(const [url,want] of Object.entries(R.m||{})){const x=shot(A.get(want));if(x)m[url]=x}
 for(let j=0;j<6;j++)W['alt'+(j+1)]=alts[j]||W.label+' 사진'
 const solo=pack.kind!=='stay',quiet=pack.items.every(x=>!x.won)?noPrice:v=>v
 const twin=j=>pack.shots.i?.[j]||'' // 화면에 나오지 않는 짝 목록은 같은 품목 사진을 함께 쓴다
 const pic1=(v,j)=>shot(v==='@item'?A.item(j):v==='@twin'?twin(j):A.get(v.slice(1)))
 const put=(v,x)=>typeof v==='string'?/^@[a-z]+$/.test(v)?pic1(v,x.j):pour(v,{...W,...x}):Array.isArray(v)?v.map(y=>put(y,x)).filter(y=>y!==''):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,y])=>[k,put(y,x)])):v
 for(const [k,s] of Object.entries(tpl.t)){
  if(s.off||s.g&&s.g[2]!=='#')continue;const v=R.t?.[k]??(solo&&R.sv?.[s.v.trim()]||R.v?.[s.v.trim()]);if(v===undefined)continue
  const x=v==='-'?'':cut(quiet(pour(v,W).trim()),s.m);if(x||v==='-')t[k]=x
 }
 const cast=(v,s)=>s.t==='bool'?v===true||v==='true':s.t==='num'||s.t==='fig'?Number(String(v).replace(/[^\d.-]/g,''))||0:s.t==='text'&&typeof v==='string'?cut(v,s.max):s.t==='nums'?(Array.isArray(v)?v:[v]).map(x=>Number(x)||0):s.t==='strs'?(Array.isArray(v)?v:[v]).filter(Boolean):s.t==='rows'&&Array.isArray(v)?v.map((r,i)=>({$:i,...Object.fromEntries(Object.entries(r).map(([k,y])=>{const f=s.f.find(([c])=>String(c)===k);return [k,f?cast(y,f[2]):y]}))})):v
 for(const [k,[src,map,count,skip=0]] of Object.entries(R.l||{})){
  const L=tpl.l[k];if(!L)continue;const N=L.rows.length
  let rows=src==='='?map.map((x,j)=>({fixed:x,n:j+1})):source(src,pack).slice(skip).map((x,j)=>({...x,n:j+1}))
  let want=L.fix?N:Math.min(count||(src==='items'||src==='='?rows.length:Math.min(rows.length,N||rows.length)),L.max||60);while(rows.length&&rows.length<(L.fix?N:Math.min(want,L.min||1)))rows=rows.concat(source(src==='='||src==='points'?'points':'mixed',pack).slice(0,want-rows.length).map((x,j)=>({...x,...(src==='='?{fixed:null}:{}),n:rows.length+j+1})))
  // 업종 사진이 모자라면 관계없는 사진을 넣지 않고 줄을 줄인다.
  if(!L.fix&&src!=='items'&&src!=='='&&Object.values(map).includes('@gallery')&&!map.year)want=Math.max(Math.min(want,3),Math.min(want,A.left().length))
  l[k]=rows.slice(0,want).map((x,j)=>{
   const o={$:j%Math.max(1,N)},from=x.fixed||(src==='='?map[j%map.length]:map);let pic
   for(const [c,name,s] of L.f){
    let v=from[c]??(s.t==='id'&&name==='사진'?'@gallery':undefined);if(v===undefined)continue
    if(typeof v==='string'&&v[0]==='@'){const q=pic1(v,j);if(!q)continue;pic=q;o[c]=q;continue}
    o[c]=cast(put(v,{...x,n:String(j+1),j}),s)
   }
   if(from.$pic){const q=shot(from.$pic==='@item'?A.item(j):A.get(from.$pic.slice(1)));if(q)o.$pic=pic=q}
   if(pic)for(const [c,name] of L.f)if(/^사진 설명$|^alt$/i.test(name)&&from[c]===undefined)o[c]=x.t||stockAlt(pic.src.slice(6))||W.label
   return o
  })
 }
 for(const [k,L] of Object.entries(tpl.l))if(!l[k]&&/후기/.test(L.label)){const long=L.f.filter(([,,s])=>s.t==='text').sort((a,b)=>String(L.rows[0]?.[b[0]]||'').length-String(L.rows[0]?.[a[0]]||'').length)[0]?.[0];l[k]=L.rows.slice(0,L.fix?L.rows.length:Math.max(3,L.min||0)).map((r,j)=>({$:j,...Object.fromEntries(L.f.map(([c,,s])=>[c,c===long?ASK:s.t==='text'?'고객':r[c]]))}))}
 const x=R.x?Object.fromEntries(Object.entries(R.x).map(([k,v])=>[k,cut(pour(v,W),300)])):null
 // 세차 시안에서만 차종과 세차 항목을 사용한다. 예시 가격은 원 단위까지 유지한다.
 const wash=tpl.id==='detailing'&&pack.id==='carcare'&&l.jobs?.length
 if(wash){
  Object.assign(t,{h47:'차종',h48:'세단 · 쿠페',h49:'중형 SUV',h50:'대형 SUV',h51:'세차 항목',h65:'세차장 안내 ↓',h81:'차종 · 세차 항목 변경 ↑',j6:'예상 작업 시간'})
  // 고정 길이의 원본 색상 목록은 비워 두고, 세차 편집기에는 작업 목록만 노출한다.
  l.colors=tpl.l.colors.rows.map((_,j)=>({$:j,0:''}))
  for(const row of l.jobs){
   const item=pack.items.find(v=>v.name===row[0])
   if(item)row[2]=row[2].map(()=>item.won/10000)
  }
  // 포지 사례의 차종은 대형, 세단, 세단. 세차와 무관한 정비소 옵션은 쓰지 않는다.
  const models=[t.h50,t.h48,t.h48],kinds=[1,2,0]
  for(const row of l.cases||[]){
   const job=l.jobs[kinds[row.$]]||l.jobs[0]
   Object.assign(row,{0:models[row.$]||'차량',5:job[1],6:'작업 예시',7:''})
  }
 }
 const single=pack.kind!=='stay',nums={...(single?R.n0:{}),...R.n}
 for(const [k,v] of Object.entries(nums))if(tpl.n[k])n[k]=typeof v==='string'?Number(pour(v,W).replace(/[^\d.]/g,''))||0:v
 return {t,l,i,n,m,hide:[...new Set([...(tpl.off||[]),...(R.hide||[])])],auto:{id:pack.id,...(wash?{x:{...x,wash:'1'}}:x?{x}:{}),...(single?{one:1}:{}),...(pack.items.every(x=>!x.won)?{free:1}:{}),l:Object.fromEntries(Object.entries(l).filter(([k])=>wash&&k==='jobs'||tpl.l[k].f.some(([,,s])=>s.t==='num')||JSON.stringify(l[k]).includes('원')).map(([k,v])=>[k,1]))}}
}
