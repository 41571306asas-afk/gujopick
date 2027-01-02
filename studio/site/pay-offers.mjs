// 홈페이지에서 바로 결제하는 상품과 금액. 화면이 보낸 금액은 믿지 않고, 공개된 홈페이지 문서에서 다시 구한다. 서버와 편집기가 함께 쓴다.
import {values} from './orig-render.mjs'
const DAY=86400000,num=v=>{const n=typeof v==='number'?v:Number(String(v??'').replace(/[^\d.-]/g,''));return Number.isFinite(n)?Math.round(n):0}
export const norm=v=>String(v??'').replace(/[\u200b\u00ad]/g,'').replace(/\s+/g,' ').trim()
const no=(msg,code=409)=>{throw Object.assign(Error(msg),{status:code})},need=(ok,msg,code)=>{if(!ok)no(msg,code)}
const won=n=>Number(n).toLocaleString('ko-KR')+'원'

// ---- 견본별 상품 자리
const mall={type:'cart',list:v=>v.rows('ITEMS').map(x=>({n:x.n,p:x.p,k:x.k})),free:'FREE.v',fee:'FREE.s'}
const wearPrice=i=>i.s?Math.round(i.p*(1-i.s/100)/100)*100:i.p,wearPic=k=>typeof k==='string'?/^(data:|https?:|\/)/.test(k)?k:'/wear/p/'+k+'.webp':k
const wear=(more=()=>[])=>({type:'cart',one:0,free:'STORE.free',list:v=>[...v.rows('STORE.items').map(x=>({n:x.n,p:wearPrice(x),k:wearPic(x.v?.[0]?.[2])})),...more(v)]})
const hero=(tn,k)=>v=>[{n:v.t(tn),p:v.n('STORE.hero.p'),k}]
const pass=(list,k='PASS')=>({type:'pass',list:list||(v=>v.rows(k).map(x=>({n:x.n,p:x.p})))})
const night=(per,label,won)=>({label,won,per})
// 숙소: 방 하나의 며칠 치 요금. day 는 하룻밤 값, extra 는 기준 인원을 넘는 한 사람의 하룻밤 값, opts 는 화면의 추가 옵션 순서와 같다.
const stay=o=>({type:'stay',rooms:v=>v.rows('ROOMS'),day:(r,wk)=>r.price,extra:()=>0,opts:()=>[],off:()=>0,...o})
const plusPct=(r,wk,p)=>r.price+(wk?Math.round(r.price*p/100):0)
export const SPEC={
 table:mall,grocer:mall,closet:mall,scene:mall,
 fashion:wear(v=>['T','B'].flatMap(k=>v.rows(k).map(x=>({n:x[0],p:x[1]})))),
 'wear-hood':wear(hero('j2','/wear/p/t_navy.webp')),'wear-tailor':wear(hero('j2','/wear/p/b_chino.webp')),'wear-knit':wear(),'wear-used':{...wear(),one:1},
 'wear-denim':wear(v=>v.rows('CT').flatMap((x,i)=>[{n:x[0],p:x[2],k:'/wear/p/df'+i+'.webp'},{n:v.t('j77'),p:x[2],o:x[0],k:'/wear/p/df'+i+'.webp'}])),
 flower:{type:'cart',when:1,pickup:1,fee:'BASE.s',list:v=>[{n:v.t('j1'),p:v.n('BASE.p'),base:1},...v.rows('FLOWERS').map(x=>({n:x.n,p:x.p,k:x.k,part:1})),...v.rows('MADE').map(x=>({n:x.n,p:x.p,k:x.k}))],
  rule(L,all){const parts=L.filter(x=>x.part),base=L.filter(x=>x.base),need1=all.some(x=>x.base);need(parts.reduce((n,x)=>n+x.q,0)<=12,'한 다발에 열두 송이까지 꽂을 수 있습니다.');need(!parts.length||!need1||base.length===1&&base[0].q===1,'다발 구성을 다시 확인해 주세요.');return []}},
 engrave:{type:'cart',list:v=>v.rows('ITEMS').map(x=>({n:x.n,p:x.p,k:x.k})),rule:L=>L.filter(x=>x.q>=30).map(x=>({label:'30개부터 10% 할인',won:Math.round(x.p*x.q*.9)-x.p*x.q}))},
 classes:{type:'pass',list:mall.list},
 night:{type:'pass',list:mall.list,rule(L){need(L.every(x=>x.q===1),'강의는 하나씩 담을 수 있습니다.');const r=L.length>2?20:L.length>1?10:0,s=L.reduce((n,x)=>n+x.p,0);return r?[{label:L.length+'개 묶음 '+r+'% 할인',won:Math.round(s*(100-r)/10000)*100-s}]:[]}},
 ember:pass(),plates:pass(),reps:pass(),onair:pass(),
 floors:pass(v=>v.rows('PLAN').flatMap(x=>v.rows('TERM').map(t=>({n:x.n,o:t.n,p:Math.round(x.p*(100-(t.r||0))/100000)*1000*Math.max(1,parseInt(t.n)||1)})))),
 'pension-01':stay({extra:v=>v.n('EXTRA'),opts:v=>v.rows('G10').map(x=>night(x.$===1?'night':'once',x.c1,x.c0))}),
 'pension-02':stay({day:(r,wk)=>wk?r.weekend:r.weekday,extra:v=>v.n('extra'),opts:v=>v.rows('OPTIONS').map(x=>night(x.perNight?'night':'once',x.name,x.price))}),
 'pension-03':stay({day:(r,wk)=>wk?r.weekend:r.weekday,extra:v=>v.n('extra'),off:v=>v.n('off'),opts:v=>[night('guest','아침상',v.n('breakfast')),night('night','바비큐',v.n('bbq')),night('once','차 자리',v.n('tea'))]}),
 'pension-04':stay({day:(r,wk,v)=>wk?Math.round(r.price*(1+v.n('weekend')/100)):r.price,off:v=>v.n('off'),guests:0,opts:v=>v.rows('OPTS').map(x=>night(x.perNight?'night':'once',x.label,x.price))}),
 'pension-05':stay({extra:v=>v.n('EXTRA_PER_PERSON'),opts:v=>v.rows('G4').map(x=>night('once',x.c1,x.c0))}),
 'pension-06':stay({extra:v=>v.n('EXTRA')}),
 'pension-07':stay({day:(r,wk,v)=>r.price+(wk?v.n('WEEKEND'):0),extra:v=>v.n('EXTRA_GUEST'),opts:v=>[night('once','와인 한 병',v.n('m1')),night('once','늦은 저녁 코스',v.n('m2')),night('once','늦은 체크아웃',v.n('m3'))]}),
 'pension-08':stay({day:(r,wk,v)=>r.price+(wk?v.n('WEEKEND'):0),extra:v=>v.n('EXTRA_GUEST'),opts:v=>[night('night','주차',v.n('m1')),night('once','얼리 체크인',v.n('m2')),night('once','모니터 대여',v.n('m3'))]}),
 'pension-09':stay({day:(r,wk,v)=>plusPct(r,wk,v.n('weekend')),extra:v=>v.n('EXTRA'),opts:v=>[night('night','조식 바구니',v.n('bf')),night('once','바비큐',v.n('bbq')),night('night','온수풀',v.n('pool'))]}),
 'pension-10':stay({day:(r,wk,v)=>plusPct(r,wk,v.n('weekend')),extra:v=>v.n('EXTRA'),opts:v=>[night('night','플로팅 조식',v.n('bf')),night('once','셰프 다이닝',v.n('chef')),night('once','스파',v.n('spa')),night('once','레이트 체크아웃',v.n('late'))]}),
 // 날짜를 화면에서 고르지 않는 숙소: 결제 화면에서 날짜를 먼저 고른다
 ...Object.fromEntries(['curtain','keyrack','lightup'].map(id=>[id,stay({rooms:v=>v.rows('ROOM').map(r=>({name:r.n,price:r.p,img:r.k})),guests:0})])),
 stay:stay({rooms:v=>[{name:'독채',base:99,max:99}],whole:1,guests:0,day:(r,wk,v)=>v.n(wk?'weekend':'weekday')})
}
// 금액이 적혀 있지만 결제하지 않고 문의나 예약으로 받는 디자인. 새 디자인에 금액이 있으면 SPEC 이나 여기 중 한 곳에 꼭 적는다(shop/samples.mjs 가 빌드에서 확인한다).
export const ASK={
 tutor:'수업료는 상담 뒤 정함',chalk:'수업료는 상담 뒤 정함',line:'수업료는 상담 뒤 정함',spine:'시간 예약',gym:'상담 뒤 등록',
 works:'견적',crew:'견적',wipe:'견적',dusk:'견적',robot:'견적',assemble:'견적',castup:'견적',cutcut:'견적',redline:'견적',snap:'날짜 상담',formal:'견적',voids:'날짜 상담',inkroom:'날짜 상담',trio:'날짜 상담',oneroof:'상담 신청',spin:'수거한 뒤 금액 확정',
 tint:'시간 예약',tone:'시간 예약',candle:'시간 예약',drop:'시간 예약',teeth:'진료',cupful:'매장 메뉴와 창업 상담',sunlit:'분양 상담',bike:'매매 상담','dealer-3d':'매매 상담',supercar:'매매 상담','supercar-device':'매매 상담'
}
// 기본 디자인: 상품 목록에 적은 금액 그대로 판다. 옵션별 금액이 있으면 옵션마다 한 상품이다.
const flatWon=v=>{const m=/^\s*(?:₩\s*)?([\d,]+)\s*원?\s*$/.exec(String(v||''));return m?num(m[1]):0}
export const grades=x=>String(x.grades||'').split('\n').map(l=>l.trim()).filter(Boolean).slice(0,8).map(l=>/^(.+?)\s*[::]\s*(.+)$/.exec(l)||/^(.+?)\s+([\d,.]+\s*원)$/.exec(l)).filter(Boolean).map(m=>({o:norm(m[1]),p:flatWon(m[2])})).filter(x=>x.p>0)
const BLOCK={type:'cart',block:1,list(v){return v.items.flatMap(x=>{const G=grades(x);return G.length?G.map(g=>({n:x.name,o:g.o,p:g.p,k:x.image})):[{n:x.name,p:flatWon(x.price),k:x.image}]})}}

// ---- 업종별 기본값
// 온라인 결제를 켤 수 없는 업종: 법으로 통신판매가 막혀 있거나 진료, 장례처럼 미리 받을 금액을 정할 수 없는 곳
export const SHUT=new Set(['wineshop','vape','glasses','pharmacy','clinic','dental','koreanmed','skinclinic','eyeclinic','orthoclinic','kidsclinic','womensclinic','entclinic','vet','petadopt','smallpet','funeral','postnatal','nursing','gasstation'])
// 켤 수는 있지만 처음에는 꺼 두는 업종: 값이 크거나 택배로 보내기 어려운 상품
const LATER=new Set(['usedcar','moto','campervan','kickboard','bridal','hanbok','aquarium','brewery','ranch','vending','phonestore','curtain'])
const LODGE=new Set(['pension','hotel','camp','petpension','sharehouse','temple'])
export const SHIP={fee:3000,free:50000},RULE={
 cart:'받은 날부터 7일 안에 교환하거나 반품할 수 있습니다. 단순 변심이면 왕복 배송비를 부담합니다. 상품이 다르거나 하자가 있으면 배송비 없이 처리합니다. 이미 쓰거나 훼손한 상품은 제외됩니다.',
 stay:'이용 7일 전까지 취소하면 전액, 3일 전까지는 50%를 돌려드립니다. 그 뒤에는 환불이 어렵습니다.',
 pass:'결제하고 7일 안에 이용하지 않았다면 전액을 돌려드립니다. 이용을 시작한 뒤에는 남은 만큼 계산해 돌려드립니다.',
 deposit:'예약한 날 하루 전까지 취소하면 예약금 전액을 돌려드립니다. 당일에 취소하거나 연락 없이 오지 않으면 돌려드리지 않습니다. 예약금은 이용 금액에서 뺍니다.',
 class:'수업을 시작하기 전에는 전액, 전체 수업의 1/3이 지나기 전에는 2/3, 절반이 지나기 전에는 1/2을 돌려드립니다. 절반이 지난 뒤에는 돌려드리지 않습니다.'}
// 사장님이 관리페이지에서 직접 넣은 결제 항목(shop/mall.mjs). 금액이 없는 디자인도 이것으로 결제를 받는다. 디자인에 원래 있는 상품에는 더해진다.
export const SELL={deposit:{name:'예약금',label:'예약금 결제',type:'pass',day:1},class:{name:'수강료',label:'수강료 결제',type:'pass'},pass:{name:'이용권',label:'이용권 결제',type:'pass'},goods:{name:'상품',label:'상품 보기',type:'cart'}}
const added=(sell,why)=>{const K=sell?.on&&sell.n>0&&SELL[sell.k];return K?{can:true,on:true,own:1,type:K.type,one:0,day:K.day||0,ship:K.type==='cart'&&sell.ship!==false,pickup:K.type==='cart'&&sell.pickup===true,fee:sell.fee??SHIP.fee,free:sell.free??SHIP.free,far:sell.far??0,rule:sell.rule||RULE[sell.k]||RULE[K.type],keys:{}}:{can:false,on:false,type:'',why}}
export const spec=(tpl,doc)=>doc?.kind==='orig'?SPEC[tpl?.id||doc.tpl.id]||null:doc?.sections?BLOCK:null
const cache=new WeakMap()
function view(tpl,doc){let v=cache.get(doc);if(!v){v=doc.kind==='orig'?values(tpl,doc):{items:doc.data.items};cache.set(doc,v)}return v}
export function goods(tpl,doc){const S=spec(tpl,doc);if(!S)return [];const v=view(tpl,doc);return (S.type==='stay'?S.rooms(v).map(r=>({n:norm(r.name),p:S.day(r,false,v),base:r.base,max:r.max})):S.list(v).map(x=>({...x,n:norm(x.n),o:x.o===undefined?undefined:norm(x.o),p:num(x.p)}))).filter(x=>x.n&&x.p>0)}
// pack: 업종 정보(trade.mjs). 견본을 업종 바꾸지 않고 그대로 쓰면 없을 수 있다.
export function policy(tpl,doc,pack,sell=null){
 const S=spec(tpl,doc),P=doc?.pay||{},id=pack?.id||'',kind=pack?.kind||'',out={can:false,on:false,type:S?.type||''}
 if(SHUT.has(id))return {...out,shut:1,why:S?'law':'design'}
 if(!S)return added(sell,'design')
 if(doc.auto?.free||!goods(tpl,doc).length)return S.type==='stay'?{...out,why:'price'}:added(sell,'price')
 if(S.type==='stay'&&(doc.auto?.one||id&&!LODGE.has(id)))return {...out,why:'design'}
 const own=!S.block&&!doc.auto // 견본의 상품을 그대로 쓰는 홈페이지는 처음부터 파는 화면이다
 const ships=S.type==='cart'&&(S.block?kind==='shop':own||!kind||['shop','food'].includes(kind)||!pack)
 const first=LATER.has(id)?false:S.block?kind==='shop':S.type==='pass'?own||!kind||kind==='class':S.type==='stay'||own?true:!['buy','quote','b2b'].includes(kind)
 // 업종을 바꿔 만든 홈페이지는 견본의 배송비가 0으로 지워져 있다. 판매자가 정하기 전에는 기본 배송비로 본다.
 const v=view(tpl,doc),was=k=>typeof k==='string'&&v.n?num(v.n(k))||undefined:undefined
 return {can:true,on:P.on??first,type:S.type,one:S.one||0,when:S.when||0,ship:S.type==='cart'&&(P.ship??ships),pickup:S.type==='cart'&&(P.pickup??!!S.pickup),
  fee:P.fee??was(S.fee)??(typeof S.fee==='number'?S.fee:SHIP.fee),free:P.free??was(S.free)??(S.fee&&!S.free?0:SHIP.free),far:P.far??0,rule:P.rule||RULE[S.type],keys:{fee:typeof S.fee==='string'?S.fee:'',free:typeof S.free==='string'?S.free:'',nofree:!!(S.fee&&!S.free)}}
}
// 손님 회원가입: 정하지 않았으면 온라인 결제를 켠 홈페이지에서만 받는다
export const memOf=(doc,P)=>doc?.mem?.on??!!(P?.can&&P.on)
// ---- 금액 계산
const isDay=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v
export const today=(at=Date.now())=>new Date(at+9*3600000).toISOString().slice(0,10)
// 제주와 섬 지역 우편번호
export const isFar=zip=>/^63\d{3}$/.test(zip)||[[22386,22388],[23004,23010],[23100,23116],[23124,23136],[31708,31708],[32133,32133],[33411,33411],[40200,40240],[46768,46771],[52570,52571],[53031,53033],[53089,53104],[54000,54000],[56347,56349],[57068,57069],[58760,58762],[58800,58810],[58816,58818],[58826,58826],[58832,58832],[58839,58841],[58843,58866],[58953,58958],[59102,59103],[59106,59106],[59127,59127],[59137,59145],[59149,59170],[59421,59421],[59531,59531],[59551,59551],[59563,59563],[59568,59568],[59650,59650],[59766,59766],[59781,59790]].some(([a,b])=>+zip>=a&&+zip<=b)
// cart: {g:[[이름,옵션,수량,화면 금액]], s:{r,a,b,g,o}, how:'ship'|'pickup', zip}
// mall: 관리페이지에서 넣은 상품 정보 {sell, goods:{이름:{opts,off}}, more:[더한 상품]}
export const sellOf=mall=>mall?.sell?{...mall.sell,n:(mall.more||[]).filter(x=>!x.off).length}:null
export const moreOf=mall=>(mall?.more||[]).filter(x=>!x.off&&x.p>0).map(x=>({n:x.n,p:x.p,k:x.pics?.[0]?'pic-'+x.pics[0]:'',more:1}))
export function price(tpl,doc,pack,cart,now=Date.now(),mall=null){
 const P=policy(tpl,doc,pack,sellOf(mall)),S=P.own?{type:P.type,list:()=>[]}:spec(tpl,doc);need(P.can&&P.on,'지금은 온라인 결제를 받지 않는 상품입니다. 판매자에게 문의해 주세요.')
 return S.type==='stay'?room(S,view(tpl,doc),cart.s,P,now):basket(S,[...(P.own?[]:goods(tpl,doc)),...moreOf(mall)],cart,P,mall?.goods||{})
}
// 옵션 묶음마다 고른 값을 찾아 더할 금액을 구한다. 값은 쉼표로 이어 보낸다
export function optWon(opts,o,n){
 const got=String(o||'').split(/\s*,\s*/).filter(Boolean);let sum=0
 for(const g of opts||[]){if(g.free)continue;const v=g.v.find(v=>got.includes(v.t));need(v,'‘'+n+'’의 '+g.n+'을(를) 골라 주세요. 상품 화면에서 다시 담으면 됩니다.');need(!v.off,'‘'+n+'’ '+v.t+'은(는) 품절됐습니다.');sum+=v.p||0}
 return sum
}
function basket(S,all,cart,P,extra={}){
 const g=cart.g;need(Array.isArray(g)&&g.length>0&&g.length<=30,'담은 상품을 확인해 주세요.')
 const lines=[]
 for(const row of g){
  need(Array.isArray(row),'담은 상품을 확인해 주세요.');const n=norm(row[0]).slice(0,120),o=norm(row[1]).slice(0,120),q=row[2],p=num(row[3])
  need(n&&Number.isInteger(q)&&q>=1&&q<=(S.type==='pass'?10:999),'수량을 확인해 주세요.')
  const hit=all.filter(x=>x.n===n&&(x.o===undefined||o===x.o||o.startsWith(x.o+',')))
  need(hit.length,'‘'+n+'’ 상품을 찾을 수 없습니다. 홈페이지를 새로고침한 뒤 다시 담아 주세요.')
  need(!extra[n]?.off,'‘'+n+'’은(는) 지금 팔지 않는 상품입니다. 장바구니에서 빼 주세요.');const plus=optWon(extra[n]?.opts,o,n)
  // 같은 이름에 금액이 여럿이면 화면에서 본 금액과 같은 것만 인정한다
  const named=hit.filter(x=>x.o!==undefined),x=(named.length?named:hit).find(x=>x.p===p-plus);need(x,'‘'+n+'’ 가격이 바뀌었습니다. 홈페이지를 새로고침한 뒤 다시 담아 주세요.')
  const same=lines.find(l=>l.n===n&&l.o===o);if(same)same.q+=q;else lines.push({n,o,q,p:x.p+plus,k:x.k||'',...(x.part?{part:1}:{}),...(x.base?{base:1}:{})})
 }
 if(P.one)need(lines.every(l=>l.q===1),'한 점뿐인 상품입니다. 수량을 하나로 바꿔 주세요.')
 const deals=S.rule?S.rule(lines,all):[],sum=lines.reduce((n,l)=>n+l.p*l.q,0)+deals.reduce((n,d)=>n+d.won,0)
 const how=S.type!=='cart'||!P.ship&&!P.pickup?'none':cart.how==='pickup'&&P.pickup||!P.ship?'pickup':'ship'
 const base=how!=='ship'||P.free>0&&sum>=P.free?0:P.fee,far=how==='ship'&&P.far&&isFar(String(cart.zip||''))?P.far:0
 need(sum>=100&&sum+base+far<=50000000,'결제할 수 있는 금액이 아닙니다. 판매자에게 문의해 주세요.')
 return {type:S.type,how,lines:lines.map(({part,base,...l})=>l),deals,sum,ship:base,far,total:sum+base+far}
}
function room(S,v,s,P,now){
 need(s&&isDay(s.a)&&isDay(s.b)&&s.b>s.a,'들어오는 날과 나가는 날을 확인해 주세요.')
 const n=Math.round((Date.parse(s.b)-Date.parse(s.a))/DAY);need(n<=30,'한 번에 30박까지 예약할 수 있습니다.')
 need(s.a>=today(now),'이미 지난 날짜입니다.');need(Date.parse(s.a)-Date.parse(today(now))<=366*DAY,'1년 안의 날짜만 예약할 수 있습니다.')
 const r=S.whole?S.rooms(v)[0]:S.rooms(v).find(r=>norm(r.name)===norm(s.r));need(r,'객실을 다시 골라 주세요.')
 let sum=0,wk=0;for(let i=0;i<n;i++){const d=new Date(Date.parse(s.a)+i*DAY).getUTCDay(),w=d===5||d===6;if(w)wk++;sum+=num(S.day(r,w,v))}
 need(sum>0,'이 객실은 금액이 정해지지 않았습니다. 전화로 문의해 주세요.')
 const lines=[{n:norm(r.name),o:n+'박'+(wk&&wk<n?' (금·토 '+wk+'박)':''),q:1,p:sum,k:r['G4.c0']||r['G3.c0']||r['G2.c0']||r['G1.c0']||r['G3.c1']||r['G3.c12']||r.img||''}],deals=[]
 const g=S.guests===0?0:s.g;if(S.guests!==0){need(Number.isInteger(g)&&g>=1&&g<=(r.max||30),'인원을 확인해 주세요. 이 객실은 최대 '+r.max+'명입니다.');const over=Math.max(0,g-(r.base||g)),e=num(S.extra(v));if(over&&e)lines.push({n:'인원 추가 '+over+'명',o:n+'박',q:1,p:over*e*n,k:''})}
 const O=S.opts(v);for(const i of [...new Set(Array.isArray(s.o)?s.o:[])]){const o=O[i];need(o,'추가 옵션을 다시 골라 주세요.');const m=o.per==='night'?n:o.per==='guest'?n*g:1;lines.push({n:norm(o.label),o:o.per==='night'?n+'박':o.per==='guest'?g+'명 '+n+'박':'',q:1,p:num(o.won)*m,k:''})}
 const off=num(S.off(v));if(off&&n>=2)deals.push({label:'2박 이상 '+off+'% 할인',won:-Math.round(sum*off/100)})
 const total=lines.reduce((a,l)=>a+l.p,0)+deals.reduce((a,d)=>a+d.won,0);need(total>=100&&total<=50000000,'결제할 수 있는 금액이 아닙니다. 전화로 문의해 주세요.')
 return {type:'stay',how:'none',lines,deals,sum:total,ship:0,far:0,total,stay:{room:norm(r.name),a:s.a,b:s.b,nights:n,guests:g||0}}
}
export {won}
