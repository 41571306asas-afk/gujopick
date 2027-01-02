// 고객 홈페이지에서 들어온 주문. 주문 한 건이 문서 한 줄이고, 달마다 목록 한 줄(판매자 화면, 정산 계산용)을 따로 둔다.
// 상태: wait 결제 전 → paid 결제 완료 → ready 준비 중 → sent 배송 중 → done 배송 완료 → closed 구매 확정, cancelled 취소. asked 는 카드 결제가 열리기 전에 받은 주문, bank 는 무통장입금을 기다리는 주문이다.
import {randomBytes,randomUUID} from 'node:crypto'
import {read,change,preview} from '../studio/database.mjs'
import {check,digest} from '../studio/workflow.mjs'
import {live} from '../studio/trial.mjs'
import {expired} from '../studio/ops.mjs'
import {tradeOf} from '../studio/site/trade.mjs'
import {industries} from '../templates/registry.mjs'
import {isOrig} from '../studio/site/orig-model.mjs'
import {pinned} from '../studio/site/originals.mjs'
import {tell} from '../studio/site/alerts.mjs'
import {mode as payMode} from '../pay/payple.mjs'
import {policy,price,goods,norm,today,isFar,sellOf,moreOf,RULE} from '../studio/site/pay-offers.mjs'
import {sealed,memOn} from '../studio/site/pay-clean.mjs'
import * as T from './terms.mjs'
import * as perks from './perks.mjs'
import {writable,mineOf} from './reviews.mjs'
import {linePics} from './mall.mjs'
import {split,direct,month,kday,plus,isFriday,DEAL} from './fees.mjs'
import {KIND} from '../pay/payapp.mjs'
import {mail,isMail} from './mail.mjs'
import {homeUrl} from '../studio/site/address.mjs'
const now=()=>new Date().toISOString(),won=n=>Number(n).toLocaleString('ko-KR')+'원'
const id_=(k,v)=>'doc-'+digest(k+'|'+v),orderKey=id=>id_('order',id),shopKey=site=>id_('shop',site),monthKey=(site,m)=>id_('orders',site+'|'+m),SHOPS=id_('shops','all'),OPEN=id_('shop-open','all'),CONF=id_('shop-config','all')
const text=(v,n)=>String(v??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim().slice(0,n),digits=v=>String(v??'').replace(/\D/g,'')
export const orderId=v=>/^S\d{6}-[A-Z0-9]{7}$/.test(String(v||''))
const newId=()=>'S'+kday().slice(2).replaceAll('-','')+'-'+[...randomBytes(7)].map(b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%31]).join('')
export const LABEL={wait:'결제 전',asked:'결제 전 주문',bank:'입금 대기',paid:'결제 완료',ready:'준비 중',sent:'배송 중',done:'배송 완료',closed:'구매 확정',cancelled:'취소됨'}
const label=o=>o.type==='stay'&&o.state==='ready'?'예약 확정':o.type==='stay'&&o.state==='closed'?'이용 완료':o.type==='pass'&&o.state==='closed'?'확정됨':o.how==='pickup'&&o.state==='done'?'전달 완료':LABEL[o.state]

// ---- 웹플랫폼(hub/). 입점사마다 정산을 따로 하므로 입점사 하나를 판매자 하나로 본다. 거래의 순서와 취소는 플랫폼이 정하고 여기서는 돈만 맡는다
const HUB=()=>import('../hub/pay.mjs')
const hubSay=async(o,what,x={})=>o.hub?(await HUB()).said(o,what,x):null
// ---- 홈페이지 찾기
export async function shopBy(key){
 if(/^hub-[a-f0-9]{32}$/.test(key))return (await HUB()).shopOf(key)
 check(typeof key==='string'&&/^[-a-f0-9]{36}$/.test(key),'홈페이지를 찾을 수 없습니다.',404)
 const o=(await read()).value.orders.find(x=>x.kind==='service'&&x.site&&(x.trial?.key===key||x.publicKey===key))
 check(o&&!expired(o)&&live(o),'지금은 공개하지 않는 홈페이지입니다.',410);return load(o,key)
}
export async function load(o,key){
 const row=(await read(id_('site',o.site))).value,doc=sealed(row?.live?.doc);check(doc,'공개한 홈페이지가 없습니다.',404)
 const tpl=isOrig(doc)?await pinned(doc.tpl.id,doc.tpl.version):null,pack=tradeOf(doc.ind)||industries.find(p=>p.id===doc.ind.id)||null
 const mall=(await read(id_('mall',o.site))).value||{},sell=sellOf(mall) // 관리페이지에서 넣은 상품 정보
 return {o,key:key||o.publicKey||o.trial?.key,doc,tpl,pack,mall,mem:memOn(doc,sell?.n?sell:null),policy:policy(tpl,doc,pack,sell)}
}
// 손님이 돌아갈 사장님 홈페이지 주소. 자기 도메인을 연결했으면 그 주소로 보낸다
export const homeOf=S=>S.home?S.home:homeUrl(S.o)||'/site/'+S.key
export const shopDoc=async site=>(await read(shopKey(site))).value||{}
const setShop=(site,fn)=>change(v=>{v=v&&!v.gone?v:{};const r=fn(v)||{};return {...r,value:r.value||v}},shopKey(site))
// 판매자가 수수료와 정산 조건에 동의했는지. 동의 전에는 돈을 받는 수단을 열지 않고 수수료도 매기지 않는다
export const agreed=shop=>!!shop.deal?.at
// 실제 카드 결제를 받을 수 있는지. 안 되면 주문만 먼저 받는다.
export function gate(S,shop){
 const m=payMode()
 if(m==='off')return {mode:'off',why:'soon'}
 if(m==='live'&&(!S.o.paid||S.o.test))return {mode:'off',why:'trial'}
 if(m==='live'&&!shop.account?.no)return {mode:'off',why:'account'}
 if(m==='live'&&!agreed(shop))return {mode:'off',why:'deal'}
 return {mode:m,why:''}
}
// 손님에게 보일 결제 수단. 새 수단을 붙이면 여기에 더한다.
// 무통장입금과 휴대폰결제는 돈이 판매자에게 바로 들어가므로 누구나 하루 열 수 있는 무료 공개 홈페이지에서는 받지 않고, 구조픽 수수료가 밀리면 잠근다.
const settled=S=>!!(preview||S.o.paid&&!S.o.test)
export const late=(shop,d=kday())=>(shop.dues||[]).some(x=>x.state==='unpaid'&&x.until<d)
export const cashOk=(S,shop)=>!!(shop.deposit?.on&&shop.deposit.no&&agreed(shop)&&settled(S)&&!late(shop))
// 휴대폰결제는 구조픽 운영자가 열어 준 곳에서만 쓴다. 모두에게 열거나(설정의 phone) 홈페이지 하나만 연다(allow). 닫혀 있으면 손님과 판매자 화면 어디에도 보이지 않는다
export const phoneOpen=async shop=>shop.phone?.allow===true||(await config()).phone===true
export const phoneOk=(S,shop)=>!!(S.cell&&shop.phone?.on&&shop.phone.ok&&agreed(shop)&&settled(S)&&!late(shop))
export const paysOf=(S,shop,g=gate(S,shop))=>[...(g.mode==='off'?[]:['card','kakao','naver']),...(phoneOk(S,shop)?['phone']:[]),...(cashOk(S,shop)?['bank']:[])]
export const picture=(S,k)=>{const v=k&&typeof k==='object'?k.src:k;if(typeof v!=='string')return '';if(/^pic-[a-f0-9]{32}$/.test(v))return '/api/shop?pic='+v.slice(4);if(/^img-/.test(v)){const s=v.slice(4,24);return S.o.images?.[s]?'/api/projects?trial='+S.key+'&asset='+s:''}if(/^media:/.test(v))return '/tpl/media/'+v.slice(6)+'.webp';return /^https:\/\/images\.(unsplash|pexels)\.com\//.test(v)||/^\/(?!\/)/.test(v)?v:''}
export const seller=S=>{const i=S.doc.info;return {name:i.shop||'',owner:i.owner||'',reg:i.registration||'',mail:i.mailorder||'',phone:i.phone||'',address:i.address||'',email:i.email||'',...(S.hub?{broker:S.hub.name}:{})}}
// 약관과 정책에 들어갈 이 홈페이지의 사실
export const factsOf=S=>{const x=seller(S),P=S.policy;return {shop:x.name,owner:x.owner,reg:x.reg,mail:x.mail,phone:x.phone.replace(/^(02|0\d\d)-?(\d{3,4})-?(\d{4})$/,'$1-$2-$3'),address:x.address,email:x.email,type:P.type||'cart',on:!!(P.can&&P.on),ship:!!P.ship,pickup:!!P.pickup,fee:P.fee,free:P.free,far:P.far,rule:P.rule||'',ruleBase:RULE[P.type]||'',mem:S.mem,sell:P.own?S.mall?.sell?.k||'':'',day:P.own?P.day||0:0,open:S.o.trial?.start?kday(S.o.trial.start):''}}
export async function legal(key){if(/^hub-/.test(key||''))return (await HUB()).legalOf(key);if(!key)return {...T.legalOf(T.SAMPLE,null),sample:true};const S=await shopBy(key);return {...T.legalOf(factsOf(S),await shopDoc(S.o.site)),url:homeOf(S)}}
// 사장님이 고치는 화면. busy: 손님이 이미 주문하거나 가입해서, 바꾸기 전에 알려야 하는 홈페이지
export async function termsBoard(svc,busy){const S=await load(svc),F=factsOf(S),v=await shopDoc(svc.site),d=kday();return {today:d,soon:busy||(v.months||[]).length?plus(d,7):d,key:S.key,info:T.infoOf(F),docs:T.legalOf(F,v).docs.map(x=>({...x,base:T.baseOf(x.k,F)}))}}
export async function termsSave(svc,b){const F=factsOf(await load(svc));await setShop(svc.site,v=>{T.saveTerms(v,String(b.k||''),b,F)})}
const cost=async(S,b,zip)=>S.hub?(await HUB()).cost(S,b):price(S.tpl,S.doc,S.pack,{g:b.g,s:b.s,how:b.how,zip},Date.now(),S.mall)
export const stamp=async S=>T.stampOf(factsOf(S),await shopDoc(S.o.site))

// ---- 재고와 예약 날짜
export const stockOf=(shop,P,n)=>shop.stock?.[n]??(P.one?1:null)
function reserve(shop,P,o){
 if(o.type==='stay'){
  const hit=(shop.blocks||[]).find(b=>(!b.room||b.room===o.stay.room)&&b.a<o.stay.b&&b.b>o.stay.a&&b.id!==o.id);check(!hit,'고른 날짜에 이미 예약이 있습니다. 다른 날짜나 객실을 골라 주세요.',409)
  shop.blocks=[...(shop.blocks||[]).filter(b=>b.b>=plus(today(),-1)&&b.id!==o.id),{room:o.stay.room,a:o.stay.a,b:o.stay.b,id:o.id}];return
 }
 const need={};for(const l of o.lines)need[l.n]=(need[l.n]||0)+l.q
 for(const [n,q] of Object.entries(need)){const left=stockOf(shop,P,n);if(left===null)continue;check(left>=q,left>0?'‘'+n+'’은(는) '+left+'개 남았습니다. 수량을 줄여 주세요.':'‘'+n+'’은(는) 품절됐습니다.',409)}
 for(const [n,q] of Object.entries(need)){const left=stockOf(shop,P,n);if(left!==null)(shop.stock??={})[n]=left-q}
}
function release(shop,o){
 if(o.type==='stay'){shop.blocks=(shop.blocks||[]).filter(b=>b.id!==o.id);return}
 for(const l of o.lines)if(Number.isInteger(shop.stock?.[l.n]))shop.stock[l.n]+=l.q
}
const free=(shop,P,o)=>reserve(structuredClone(shop),P,o)

// ---- 주문서
// 배송 조회 주소. 2026-12-30에 하나씩 열어 확인했다. CU 편의점택배는 번호로 바로 여는 주소가 없어 네이버 검색으로 연다
const TRACE={'CJ대한통운':'https://trace.cjlogistics.com/next/tracking.html?wblNo=','우체국택배':'https://service.epost.go.kr/trace.RetrieveDomRigiTraceList.comm?displayHeader=N&sid1=','한진택배':'https://www.hanjin.com/kor/CMS/DeliveryMgr/WaybillResult.do?mCode=MN038&schLang=KR&wblnumText2=','롯데택배':'https://www.lotteglogis.com/home/reservation/tracking/linkView?InvNo=','로젠택배':'https://www.ilogen.com/web/personal/trace/','경동택배':'https://kdexp.com/service/delivery/etc/delivery.do?barcode=','대신택배':'https://www.ds3211.co.kr/freight/internalFreightSearch.ht?billno=','GS25 편의점택배':'https://www.cvsnet.co.kr/invoice/tracking.do?invoice_no='}
export const traceOf=t=>{const no=String(t?.no||'').replace(/-/g,'');return !/^[0-9A-Za-z]{8,}$/.test(no)||['직접 배달','기타'].includes(t.co)?'':TRACE[t.co]?TRACE[t.co]+no:'https://search.naver.com/search.naver?query='+encodeURIComponent(t.co+' '+no)}
// 예약금처럼 날짜를 정하고 결제하는 항목의 희망 날짜와 시간
const visitOf=(S,q,b)=>{const need=S.policy.own&&S.policy.day;if(!need)return {};const d=String(b.day||''),t=String(b.time||'');check(/^\d{4}-\d\d-\d\d$/.test(d)&&d>=today()&&d<=plus(today(),180)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t),'오실 날짜와 시간을 골라 주세요.',400);return {visit:{d,t}}}
export async function quote(b,member=null){
 const S=await shopBy(b.key),shop=await shopDoc(S.o.site),q0=await cost(S,b,text(b.zip,5)),mine=await perks.choices(S.o.site,member,q0),q=await perks.apply(S.o.site,member,q0,b),g=gate(S,shop);S.cell=await phoneOpen(shop)
 let sold='';try{free(shop,S.policy,{...q,id:''})}catch(e){if(!e.status)throw e;sold=e.message}
 return {...q,lines:linePics(S,q.lines),sold,mode:g.mode,why:g.why,pays:paysOf(S,shop,g),seller:seller(S),rule:S.policy.rule,ways:{ship:S.policy.ship,pickup:S.policy.pickup},far:q.far,farFee:S.policy.far,free:S.policy.free,url:S.hub?q0.home:homeOf(S),mem:S.mem,pol:S.hub?'취소·환불':T.titleOf('refund',factsOf(S)),site:S.o.site,day:S.policy.own?S.policy.day:0,perks:mine}
}
const METHOD={card:'신용카드',kakao:'카카오페이',naver:'네이버페이',bank:'무통장입금',phone:'휴대폰결제'}
const wayName=p=>p.kind&&p.kind!==2?KIND[p.kind]||'페이앱 결제':METHOD[p.method]||'카드'
// 휴대폰결제는 통신사 요금에 합쳐지므로 결제한 달이 지나면 취소할 수 없다
export const stale=o=>o.pay?.method==='phone'&&(o.pay.kind||2)===2&&month(o.pay.at)!==month(now())
export const STALE='휴대폰결제는 결제한 달이 지나면 취소할 수 없습니다. 손님 계좌로 돌려준 뒤 ‘이미 돌려줬습니다’로 적어 주세요.'
const backTo=o=>o.pay?.method==='bank'||stale(o)
export async function place(b,member=null){
 check(b.agree===true,'주문 화면을 새로고침한 뒤 다시 주문해 주세요.',400)
 const S=await shopBy(b.key),zip=text(b.to?.zip,5),site=S.o.site,q=await perks.apply(site,member,await cost(S,b,zip),b),visit=visitOf(S,q,b)
 check(q.total===b.total,'금액이 바뀌었습니다. 새로고침한 뒤 다시 확인해 주세요.',409)
 const buyer={n:text(b.buyer?.n,30),p:digits(b.buyer?.p).slice(0,12)};check(buyer.n&&/^0\d{8,10}$/.test(buyer.p),'주문하는 분의 이름과 휴대폰 번호를 확인해 주세요.',400)
 let to=null
 if(q.how==='ship'){to={n:text(b.to?.n,30)||buyer.n,p:digits(b.to?.p).slice(0,12)||buyer.p,zip,a:text(b.to?.a,120),d:text(b.to?.d,80),memo:text(b.to?.memo,80)};check(/^\d{5}$/.test(zip)&&to.a.length>4,'받는 주소를 확인해 주세요.',400);check(/^0\d{8,10}$/.test(to.p),'받는 분의 연락처를 확인해 주세요.',400)}
 const shop=await shopDoc(site),g=gate(S,shop),at=now(),m=month(at),rows=Object.values((await read(monthKey(site,m))).value?.rows||{})
 check(rows.filter(r=>Date.now()-Date.parse(r.at)<3600000&&['wait','asked','bank'].includes(r.state)).length<60,'주문이 몰리고 있습니다. 잠시 후 다시 시도해 주세요.',429)
 const bank=b.method==='bank';if(bank)check(cashOk(S,shop),'지금은 무통장입금을 받지 않습니다. 다른 결제 수단을 골라 주세요.',409)
 const phone=b.method==='phone';if(phone){S.cell=await phoneOpen(shop);check(phoneOk(S,shop),'지금은 휴대폰결제를 받지 않습니다. 다른 결제 수단을 골라 주세요.',409);check(/^01/.test(buyer.p)&&q.total>=1000,'휴대폰결제는 010으로 시작하는 번호로, 1,000원부터 됩니다. 다른 결제 수단을 골라 주세요.',409)}
 const email=text(b.email,120).toLowerCase()||member?.email||'';check(!email||isMail(email),'이메일 주소를 확인해 주세요. 비워 둬도 됩니다.',400)
 const cash=bank?digits(b.cash).slice(0,14):'';check(!cash||/^\d{10,11}$/.test(cash),'현금영수증 번호는 휴대폰 번호나 사업자등록번호로 적어 주세요.',400)
 const token=randomBytes(18).toString('base64url'),o={id:newId(),site,svc:S.o.receipt,key:S.key,terms:T.stampOf(factsOf(S),shop),pol:S.hub?'취소·환불':T.titleOf('refund',factsOf(S)),...(S.hub?{hub:q.hub,home:q.home}:homeUrl(S.o)?{home:homeOf(S)}:{}),uid:S.o.uid,test:!!S.o.test||g.mode==='mock'||g.mode==='test',at,...q,lines:linePics(S,q.lines),one:S.policy.one||0,rule:S.policy.rule,seller:seller(S),buyer,...(email?{email}:{}),...(member?{mid:member.id}:{}),...(S.mem?{mem:1}:{}),...visit,...(member?{perk:{...(q.perk||{}),...await perks.plan(site,member)}}:{}),to,ask:text(b.ask,300),when:text(b.when,60),hash:digest(token),state:bank?'bank':phone?'wait':g.mode==='off'?'asked':'wait',...(bank?{bank:{bank:shop.deposit.bank,no:shop.deposit.no,name:shop.deposit.name,payer:text(b.payer,30)||buyer.n,until:plus(kday(),q.type==='stay'?1:2)},...(cash?{cash}:{})}:{}),refunds:[],refunded:0,log:[{at,by:'손님',t:bank?'주문 (무통장입금)':phone?'주문서 작성 (휴대폰결제)':g.mode==='off'?'주문 접수 (결제 전)':'주문서 작성'}]}
 if(S.hub)await (await HUB()).claim(o,q.token) // 다른 창에서 먼저 낸 주문이 있으면 여기서 막힌다
 free(shop,S.policy,o)
 if(bank){await perks.take(o);try{await setShop(site,s=>{reserve(s,S.policy,o)})}catch(e){await perks.back(o);throw e}} // 입금을 기다리는 동안 다른 손님에게 팔리지 않게 잡아 둔다
 try{await change(v=>{check(!v,'다시 시도해 주세요.',409);return {value:o}},orderKey(o.id))}catch(e){if(bank){await setShop(site,s=>release(s,o));await perks.back(o)}throw e}
 await index(o)
 await change(v=>{v=v||{sites:{}};v.sites[site]={uid:o.uid,shop:o.seller.name,owner:o.seller.owner,reg:o.seller.reg,at};return {value:v}},SHOPS)
 if(o.state==='asked')await alert(o,'새 주문이 들어왔습니다',o.seller.name+' · '+won(o.total)+' · 결제 전')
 if(bank){await alert(o,'무통장입금 주문이 들어왔습니다',o.bank.payer+' · '+won(o.total)+' · 통장을 확인하고 입금 확인을 눌러 주세요');await tellBuyer(o,'bank')}
 if(o.state==='asked')await tellBuyer(o,'asked')
 await hubSay(o,'open')
 return {id:o.id,token,mode:bank?'bank':phone?'phone':g.mode,why:g.why}
}
export async function get(id){check(orderId(id),'주문 번호를 확인해 주세요.',404);const v=(await read(orderKey(id))).value;check(v?.id,'주문을 찾을 수 없습니다.',404);return v}
export const touch=(id,fn)=>edit(id,v=>{fn(v);return {value:v}})
const edit=(id,fn)=>change(v=>{check(v?.id,'주문을 찾을 수 없습니다.',404);return fn(v)||{}},orderKey(id))
const note=(o,by,t)=>{o.log.push({at:now(),by,t});if(o.log.length>120)o.log.splice(1,o.log.length-120)}
// 판매자 목록과 정산에 쓰는 한 줄. 언제든 주문 문서에서 다시 만들 수 있다.
const rowOf=o=>({id:o.id,at:o.at,state:o.state,type:o.type,how:o.how,total:o.total,refunded:o.refunded||0,n:o.lines[0]?.n||'',c:o.lines.length,g:o.lines.slice(0,12).map(l=>[l.n,l.q,l.p*l.q]),who:o.buyer?.n||'',p:o.buyer?.p||'',...(o.mid?{u:o.mid}:{}),...(o.claim?{claim:1}:{}),...(o.pay?{paid:o.pay.at,fee:o.fee,out:o.out||0,closeAt:o.closeAt||'',w:o.pay.method}:{}),...(o.refunds?.length?{back:o.refunds.map(({at,amount,fee=0,vat=0,pg=0})=>({at,won:amount,fee,vat,pg}))}:{}),...(o.bills?.length?{bill:o.bills.at(-1)}:{}),...(o.state==='bank'?{until:o.bank.until}:{}),...(['bank','phone'].includes(o.pay?.method)?{b:1}:{}),...(o.visit?{v:o.visit}:{}),...(o.stay?{a:o.stay.a,b:o.stay.b,room:o.stay.room}:{})})
async function index(o){if(o.hub)await (await HUB()).share(o,index,edit,orderKey);const m=month(o.at);await change(v=>{v=v?.rows?v:{rows:{}};v.rows[o.id]=rowOf(o);return {value:v}},monthKey(o.site,m));await setShop(o.site,s=>{if(!(s.months??=[]).includes(m))s.months=[...s.months,m].sort()})}
export async function rows(site,m){return Object.values((await read(monthKey(site,m))).value?.rows||{})}
export const BASE=preview?'https://'+(process.env.VERCEL_BRANCH_URL||process.env.VERCEL_URL||'gujo.me'):'https://gujo.me'
// 사장님께 알린다. 휴대폰 알림이 한 대에도 닿지 않으면 가입한 이메일로 보낸다
async function notify(uid,site,m){
 const n=await Promise.race([tell(uid,m),new Promise(r=>setTimeout(()=>r(0),4000))]).catch(()=>0);if(n)return
 const o=(await read()).value.orders.find(x=>x.kind==='site'&&x.receipt===site&&x.uid===uid);if(o?.email)await mail({to:o.email,shop:'구조픽',subject:m.title+(o.shop?' · '+o.shop:''),lines:[m.title+'.',m.body,'휴대폰으로 바로 알림을 받으려면 홈페이지 수정 화면의 운영 메뉴에서 알림을 켜 주세요.'],link:BASE+m.url,label:'열어 보기'})
}
const alert=(o,title,body)=>o.hub?Promise.resolve():notify(o.uid,o.site,{title,body,url:'/maker.html#/desk/'+o.site+'/orders'}).catch(()=>{})
// 손님께 보내는 이메일. 주문할 때 이메일을 적은 손님에게만 보낸다. 링크를 열면 주문 번호와 휴대폰 번호로 다시 확인한다
const goodsOf=o=>(o.lines[0]?.n||'')+(o.lines.length>1?' 외 '+(o.lines.length-1)+'건':'')
export function tellBuyer(o,kind,x={}){
 if(!o.email)return
 const s=o.seller,call=s.phone?'문의: '+s.name+' '+s.phone:'문의: '+s.name,day=d=>Number(d.slice(5,7))+'월 '+Number(d.slice(8))+'일',stay=o.type==='stay',what=stay?'예약':'주문'
 const [subject,...lines]={
  bank:['입금 안내',goodsOf(o)+' '+what+'을 접수했습니다.',won(o.total)+'을 '+day(o.bank?.until||'2000-01-01')+'까지 입금해 주세요.','계좌: '+[o.bank?.bank,o.bank?.no,o.bank?.name].join(' '),'입금하는 분: '+o.bank?.payer],
  asked:[what+' 접수',goodsOf(o)+' '+what+'을 접수했습니다. 아직 결제되지 않았습니다.','판매자가 결제 방법을 안내해 드립니다.'],
  paid:['결제 완료',goodsOf(o)+' '+what+'이 결제됐습니다.','결제 금액: '+won(o.total),...(stay?['이용 날짜: '+day(o.stay.a)+' ~ '+day(o.stay.b)]:[])],
  sent:['배송 시작',goodsOf(o)+'을 보냈습니다.','택배사: '+o.track?.co,...(o.track?.no?['송장 번호: '+o.track.no]:[])],
  back:['환불 안내',won(x.won||0)+'을 돌려드렸습니다.',...(o.pay?.method==='bank'||x.hand?['적어 주신 계좌를 확인해 주세요.']:o.pay?.method==='phone'?['휴대폰 요금에서 빠집니다.']:['카드사에 따라 3~5일 안에 취소됩니다.'])],
  lapsed:['주문 취소','입금 기한이 지나 '+goodsOf(o)+' '+what+'이 취소됐습니다.','이미 입금했다면 판매자에게 연락해 주세요.'],
  keep:['취소·반품 요청 답변','취소나 반품 요청을 판매자가 받지 않았습니다.','이유: '+(x.why||'')]
 }[kind]
 return mail({to:o.email,shop:s.name,subject:s.name+' '+subject+' · '+o.id,lines:[o.buyer.n+' 님, '+lines[0],...lines.slice(1),'주문 번호: '+o.id,call],link:o.home&&o.hub?o.home:BASE+'/buy.html?o='+o.id,label:what+' 보기',reply:s.email}).catch(()=>false)
}
// 손님에게 보이는 주문. 다른 손님의 정보와 판매자 정산은 싣지 않는다.
export function forBuyer(o){
 const g=o.state==='wait'||o.state==='asked',seen=g&&!!o.phone?.back&&Date.now()-Date.parse(o.phone.back)<600000,busy=!!o.paying||seen // seen: 휴대폰결제를 마치고 돌아왔고 페이앱 알림을 기다린다
 return {id:o.id,at:o.at,state:o.state,label:label(o),type:o.type,how:o.how,lines:o.lines,deals:o.deals,sum:o.sum,ship:o.ship,far:o.far,total:o.total,refunded:o.refunded||0,stay:o.stay||null,when:o.when||'',ask:o.ask||'',buyer:o.buyer,to:o.to,seller:o.seller,rule:o.rule,pol:o.pol||'',paying:busy,bank:o.state==='bank'?o.bank:null,lapsed:!!o.lapsed,cash:o.cash||'',pay:o.pay?{name:o.pay.name,num:o.pay.num,method:wayName(o.pay),way:o.pay.method,at:o.pay.at,receipt:o.pay.receipt}:null,track:o.track||null,claim:o.claim?{at:o.claim.at,reason:o.claim.reason}:null,refunds:o.refunds.map(r=>({at:r.at,amount:r.amount})),
  can:{pay:g&&!busy,cancel:!o.hub&&!g&&!o.claim&&['paid','ready','sent','done'].includes(o.state),drop:(g||o.state==='bank')&&!busy,back:!g&&backTo(o),confirm:!o.hub&&['sent','done'].includes(o.state)&&!o.claim},closeAt:o.closeAt||'',fail:o.fail||'',url:o.home||'/site/'+o.key,test:o.test,email:o.email||'',key:o.key,mem:!!o.mem,own:!!o.mid,visit:o.visit||null,trace:traceOf(o.track),...(o.hub?{hub:o.hub.n}:{}),write:!o.hub&&writable(o),earn:o.perk?.earn&&o.state!=='cancelled'?Math.floor(Math.max(0,o.total-(o.refunded||0)-(o.ship||0)-(o.far||0))*o.perk.earn/100):0}
}
export const reviewsIn=o=>mineOf(o)
// 회원의 주문 목록에 보이는 한 줄
// 보낸 뒤의 요청은 반품, 보내기 전의 요청은 취소라고 부른다. 화면(studio/site/app/shop.mjs)도 같은 말을 쓴다
const askWord=o=>['sent','done'].includes(o.state)?'반품':'취소'
export const brief=o=>({id:o.id,at:o.at,label:o.claim?askWord(o)+' 요청 중':label(o),state:o.state,n:goodsOf(o),k:o.lines[0]?.k||'',total:o.total,refunded:o.refunded||0,track:o.track?{co:o.track.co,no:o.track.no,url:traceOf(o.track)}:null,...(writable(o)&&o.lines.some((l,i)=>!o.reviews?.[i])?{write:1}:{}),...(o.visit?{visit:o.visit}:{}),...(o.stay?{a:o.stay.a,b:o.stay.b}:{})})
// 주문을 볼 수 있는 열쇠를 새로 하나 준다. 주문의 주인임을 확인한 뒤에만 부른다
export async function reopen(id){const token=randomBytes(18).toString('base64url');await edit(id,v=>{v.also=[...(v.also||[]).slice(-4),digest(token)]});return token}
export async function bind(id,mid){const {value}=await edit(id,v=>{check(!v.mid||v.mid===mid,'이미 다른 회원의 주문에 들어 있습니다.',409);v.mid=mid;return {value:v}});await index(value)}
export const opens=(o,token)=>typeof token==='string'&&token.length<80&&digest(token)===o.hash
export async function find(id,phone){const o=await get(id).catch(()=>null);check(o&&digits(phone).length>8&&[o.buyer.p,o.to?.p].includes(digits(phone)),'주문 번호와 휴대폰 번호가 맞지 않습니다. 다시 확인해 주세요.',404);return {id,token:await reopen(id)}}
export const allowed=(o,token)=>opens(o,token)||typeof token==='string'&&(o.also||[]).includes(digest(token))

// ---- 결제 기록(pay/engine.mjs)이 부르는 자리. ledger.mjs 와 같은 이름의 일을 주문 문서에 한다.
const openList=(oid,on)=>change(v=>{v=v||{oids:{}};if(on)v.oids[oid]=now();else delete v.oids[oid];return {value:v}},OPEN)
export function book(p){return {
 async lock(){
  const o=await get(p.order);check(['wait','asked'].includes(o.state)&&o.total===p.amount&&(!o.paying||o.paying.oid===p.oid),'주문 금액이나 상태가 바뀌었습니다. 결제하지 않았습니다.',409)
  await openList(p.oid,true)
  await setShop(o.site,s=>{if(s.held?.[p.oid])return;reserve(s,{one:o.one},o);(s.held??={})[p.oid]=o.id})
  try{await perks.take(o);await edit(o.id,v=>{check(['wait','asked'].includes(v.state)&&(!v.paying||v.paying.oid===p.oid),'이미 결제하고 있습니다.',409);v.paying={oid:p.oid,at:now()};delete v.fail})}catch(e){await letGo(o,p.oid);if(!(await get(o.id)).paying)await perks.back(o);throw e}
 },
 async unlock(r){const o=await get(p.order);await letGo(o,p.oid);if(!o.pay)await perks.back(o);const {value}=await edit(o.id,v=>{if(v.paying?.oid===p.oid)delete v.paying;if(r?.msg)v.fail=text(r.msg,120);return {value:v}});await index(value);await openList(p.oid,false)},
 async settle(){
  const o=await get(p.order);if(o.pay?.oid===p.oid){await openList(p.oid,false);return}
  check(['wait','asked'].includes(o.state)&&o.total===p.amount,'주문 상태가 바뀌었습니다.',409);await hubSay(o,'paid',{way:p.method||'card'})
  const at=p.paid.paidAt||now(),base=await baseOf(o),C=await config(),own=p.method==='phone'?{rate:0,direct:1,free:C.direct===false||!agreed(await shopDoc(o.site))}:{rate:C.pg||0}
  const {value}=await edit(o.id,v=>{check(['wait','asked'].includes(v.state),'주문 상태가 바뀌었습니다.',409);v.pay={oid:p.oid,method:p.method||'card',name:p.paid.card,num:p.paid.num,no:p.paid.no,receipt:p.paid.receipt,at,...(p.paid.kind?{kind:p.paid.kind}:{})};v.state='paid';delete v.paying;delete v.fail;v.fee=cut({base,...own,hub:v.hub},v.total);v.out=0;endOf(v,at);note(v,'자동','결제 완료 · '+(p.method==='phone'?wayName(v.pay)+' · ':'')+won(v.total));return {value:v}})
  await setShop(o.site,s=>{if(s.held)delete s.held[p.oid]});await index(value);await openList(p.oid,false)
  await alert(value,value.type==='stay'?'새 예약이 결제됐습니다':'새 주문이 결제됐습니다',value.seller.name+' · '+(value.lines[0]?.n||'')+(value.lines.length>1?' 외 '+(value.lines.length-1)+'건':'')+' · '+won(value.total));await tellBuyer(value,'paid')
 },
 async refund(r){await applyRefund(p.order,r,p.method==='phone'?'휴대폰결제 취소':'카드 취소')},
 async warn(msg){const {value}=await edit(p.order,v=>{if(!v.log.some(l=>l.t===msg))note(v,'자동',msg);v.warn=msg;return {value:v}});await alert(value,'주문 확인이 필요합니다',msg)}
}}
// 돌려준 금액을 적는다. 카드는 페이플, 휴대폰결제는 페이앱 취소가 끝난 뒤, 무통장입금은 판매자가 손님 계좌로 보낸 뒤에 부른다. 줄어든 수수료도 함께 적어 세무 자료에 쓴다
async function applyRefund(id,r,how='카드 취소',by='자동'){
 const {value,full,done}=await edit(id,v=>{
  const amount=Math.min(r.amount,v.total-(v.refunded||0));if(v.refunds.some(x=>x.ref===r.ref)||amount<=0)return {value:v}
  const was=v.fee;v.refunded=(v.refunded||0)+amount;v.fee=cut(was,v.total-v.refunded);v.refunds.push({ref:r.ref,amount,at:r.at,fee:was.fee-v.fee.fee,vat:was.vat-v.fee.vat,pg:was.pg-v.fee.pg})
  const all=v.refunded>=v.total,back=all&&!['sent','done','closed'].includes(v.state);if(all){v.state='cancelled';delete v.closeAt}delete v.claim;note(v,by,how+' · '+won(amount));return {value:v,full:back,done:amount}})
 if(full)await setShop(value.site,s=>release(s,value));if(value.state==='cancelled')await perks.back(value);await index(value);if(done)await hubSay(value,'back',{won:done,hand:by==='판매자'});if(done)await tellBuyer(value,'back',{won:done,hand:by==='판매자'})
}
const cut=({hub:h,...x},net)=>{const r=cut0(x,net);if(!h)return r;const c=x.direct?0:Math.round(Math.max(0,net-(h.s||0))*h.r/100);return {...r,hub:h,cut:c,due:r.due-c}} // 플랫폼 사장의 몫(cut)은 입점사 정산에서 빼 사장 정산에 더한다
const cut0=({base,rate,direct:d,free:f},net)=>({base,rate,...(d?{direct:1}:{}),...(f?{free:1}:{}),...(f?{fee:0,vat:0,pg:0,due:0}:d?direct(base,net):split(base,net,rate))})
const baseOf=async o=>(await rows(o.site,month(o.at))).filter(r=>r.paid&&r.id!==o.id).reduce((n,r)=>n+r.total-r.refunded,0)
const endOf=(v,at)=>{if(v.type==='pass')v.closeAt=[plus(kday(at),8),v.visit?plus(v.visit.d,1):''].sort().at(-1);if(v.type==='stay')v.closeAt=plus(v.stay.b,1)}
async function letGo(o,oid){await setShop(o.site,s=>{if(!s.held?.[oid])return;release(s,o);delete s.held[oid]})}
export const pending=async()=>Object.keys((await read(OPEN)).value?.oids||{})

// ---- 손님이 하는 일
export async function buyerAct(o,act,b,refund){
 if(o.hub)check(act==='drop','이 거래는 플랫폼의 거래 화면에서 취소하거나 마칠 수 있습니다.',409)
 if(act==='drop'){const {value,held}=await edit(o.id,v=>{check(['wait','asked','bank'].includes(v.state)&&!v.paying,'결제를 확인하고 있어 취소할 수 없습니다.',409);const held=v.state==='bank';v.state='cancelled';note(v,'손님','주문 취소');return {value:v,held}});if(held){await setShop(value.site,s=>release(s,value));await perks.back(value)}await hubSay(value,'gone',{why:'손님이 주문을 취소했어요'});return index(value)}
 if(act==='confirm'){const {value}=await edit(o.id,v=>{check(['sent','done'].includes(v.state)&&!v.claim,'지금은 구매를 확정할 수 없습니다.',409);v.state='closed';v.closed=now();delete v.closeAt;note(v,'손님','구매 확정');return {value:v}});await index(value);return perks.earn(value)}
 if(act==='cancel'){
  const reason=text(b.reason,200);check(reason,'취소하는 이유를 적어 주세요.',400)
  // 판매자가 준비를 시작하기 전에는 바로 카드 취소까지 한다. 숙소는 취소 규정이 있어 판매자가 확인한다.
  const cash=backTo(o),back=cash?{bank:text(b.back?.bank,20),no:digits(b.back?.no).slice(0,20),name:text(b.back?.name,30)}:null;if(cash)check(back.bank&&back.no.length>=8&&back.name,'돌려받을 계좌의 은행, 계좌번호, 예금주를 적어 주세요.',400)
  if(o.state==='paid'&&o.type==='cart'&&!cash){await edit(o.id,v=>{check(v.state==='paid'&&!v.claim,'주문 상태가 바뀌었습니다. 새로고침해 주세요.',409);note(v,'손님','취소 · '+reason)});try{await refund(o.pay.oid,o.total-(o.refunded||0));await alert(o,'주문이 취소됐습니다',o.id+' · '+won(o.total));return}catch(e){if(o.pay.method!=='phone'||!e.status)throw e}} // 페이앱에서 바로 취소되지 않으면 판매자에게 넘긴다
  const {value,off}=await edit(o.id,v=>{if(v.state==='cancelled'&&o.pay?.method==='phone')return {value:v,off:true};check(['paid','ready','sent','done'].includes(v.state)&&!v.claim,'지금은 취소를 요청할 수 없습니다. 판매자에게 연락해 주세요.',409);v.claim={at:now(),reason,...(back?{back}:{})};note(v,'손님',(['sent','done'].includes(v.state)?'반품 요청 · ':'취소 요청 · ')+reason);return {value:v}})
  if(off)return;await index(value);return alert(value,askWord(value)+' 요청이 들어왔습니다',o.id+' · '+reason.slice(0,40))
 }
 check(false,'지원하지 않는 요청입니다.',400)
}

// ---- 판매자가 하는 일
const SHIPPERS=['CJ대한통운','우체국택배','한진택배','롯데택배','로젠택배','경동택배','대신택배','GS25 편의점택배','CU 편의점택배','직접 배달','기타']
export async function sellerAct(o,act,b,refund){
 const step=(from,fn)=>edit(o.id,v=>{check(from.includes(v.state),'주문 상태가 바뀌었습니다. 새로고침해 주세요.',409);fn(v);return {value:v}}).then(async r=>{await index(r.value);if(act==='sent')await tellBuyer(r.value,'sent');if(act==='keep')await tellBuyer(r.value,'keep',{why:text(b.reason,200)})})
 if(act==='deposit'&&o.hub)await hubSay(o,'paid',{way:'bank'})
 if(act==='deposit'){ // 입금 확인. 기한이 지나 저절로 취소된 주문도 늦게 들어온 돈을 확인하면 되살린다
  check(o.bank&&!o.pay&&(o.state==='bank'||o.state==='cancelled'&&o.lapsed),'입금을 기다리는 주문이 아닙니다.',409)
  const at=now(),base=await baseOf(o),free=(await config()).direct===false||!agreed(await shopDoc(o.site)),again=o.state==='cancelled';if(again){await perks.take(o);try{await setShop(o.site,s=>{reserve(s,{one:o.one},o)})}catch(e){await perks.back(o);throw e}}
  try{const {value}=await edit(o.id,v=>{check(v.state===o.state&&!v.pay,'주문 상태가 바뀌었습니다. 새로고침해 주세요.',409);v.pay={oid:'',method:'bank',name:v.bank.bank,num:'',at};v.state='paid';delete v.lapsed;v.fee=cut({base,rate:0,direct:1,free,hub:v.hub},v.total);v.out=0;endOf(v,at);note(v,'판매자','입금 확인 · '+v.bank.payer+' · '+won(v.total));return {value:v}});await index(value);await tellBuyer(value,'paid');return}
  catch(e){if(again){await setShop(o.site,s=>release(s,o));await perks.back(o)}throw e}
 }
 if(act==='ready')return step(['paid'],v=>{v.state='ready';note(v,'판매자',v.type==='stay'?'예약 확정':'주문 확인')})
 if(act==='sent'){
  check(o.how==='ship','배송하는 주문이 아닙니다.',409);const co=text(b.co,20),no=text(b.no,30).replace(/[^0-9A-Za-z-]/g,'');check(SHIPPERS.includes(co)&&(no.length>=6||['직접 배달','기타'].includes(co)),'택배사와 송장 번호를 확인해 주세요.',400)
  return step(['paid','ready','sent'],v=>{check(!v.claim,'손님의 '+askWord(v)+' 요청을 먼저 처리해 주세요.',409);const again=v.state==='sent';v.state='sent';v.track={co,no,at:now()};v.closeAt=plus(kday(),10);note(v,'판매자',(again?'송장 수정 · ':'배송 시작 · ')+co+' '+no)})
 }
 if(act==='done')return step(o.how==='ship'?['sent']:['paid','ready'],v=>{check(o.how!=='none','배송이 없는 주문입니다.',409);v.state='done';v.closeAt=plus(kday(),8);note(v,'판매자',v.how==='pickup'?'전달 완료':'배송 완료')})
 if(act==='keep')return step(['paid','ready','sent','done'],v=>{check(v.claim,'처리할 요청이 없습니다.',409);const why=text(b.reason,200);check(why,'손님에게 보일 이유를 적어 주세요.',400);delete v.claim;note(v,'판매자','요청을 받지 않음 · '+why)})
 if(act==='refund'){
  const left=o.total-(o.refunded||0),amount=Number(b.amount);check(o.pay&&!['closed','cancelled'].includes(o.state),o.state==='closed'?'구매가 확정된 주문입니다. 환불이 필요하면 구조픽에 문의해 주세요.':'결제한 주문이 아닙니다.',409);check(Number.isSafeInteger(amount)&&amount>0&&amount<=left,'환불할 금액을 확인해 주세요. '+won(left)+'까지 돌려줄 수 있습니다.',400)
  if(o.pay.method==='bank'||o.pay.method==='phone'&&b.sent===true)return applyRefund(o.id,{ref:'D'+randomUUID(),amount,at:now()},(o.pay.method==='bank'?'계좌로 환불':'직접 환불')+(b.reason?' ('+text(b.reason,120)+')':''),'판매자')
  await edit(o.id,v=>note(v,'판매자','환불 '+won(amount)+(b.reason?' · '+text(b.reason,120):'')));return refund(o.pay.oid,amount)
 }
 if(act==='drop'){await step(['asked','wait','bank'],v=>{check(!v.paying,'결제를 확인하고 있습니다.',409);v.state='cancelled';note(v,'판매자','주문 취소')});if(o.state==='bank'){await setShop(o.site,s=>release(s,o));await perks.back(o)}return}
 check(false,'지원하지 않는 작업입니다.',400)
}
export const forSeller=o=>({...forBuyer(o),way:o.pay?.method||'',stale:stale(o)?STALE:'',payer:o.bank?.payer||'',...(o.claim?.back?{claim:{at:o.claim.at,reason:o.claim.reason,back:o.claim.back}}:{}),fee:o.fee||null,out:o.out||0,log:o.log,warn:o.warn||'',shippers:SHIPPERS})
export const phoneState=(site,fn)=>setShop(site,s=>{fn(s.phone??={})})
// 판매자 설정: 정산 계좌, 재고, 막아 둔 날짜
export async function setup(site,b,who='',verify=null){
 if(b.deal===true&&who)await setShop(site,s=>{if(s.deal?.v!==DEAL)s.deal={v:DEAL,at:now(),uid:who}})
 if(b.account||b.deposit&&b.deposit.on!==false||b.phone?.on)check(agreed(await shopDoc(site)),'판매 수수료와 정산 조건에 동의해 주세요.',400)
 if(b.account){let a={bank:text(b.account.bank,20),no:digits(b.account.no).slice(0,20),name:text(b.account.name,30)};check(a.bank&&a.no.length>=8&&a.name,'은행, 계좌번호, 예금주를 확인해 주세요.',400);if(verify)a=await verify(a,b.account);await setShop(site,s=>{s.account={...a,at:now()}})}
 if(b.deposit){ // 손님이 무통장입금할 판매자 계좌
  const d={on:b.deposit.on!==false,bank:text(b.deposit.bank,20),no:digits(b.deposit.no).slice(0,20),name:text(b.deposit.name,30)},fresh=!!(d.bank||d.no||d.name);if(fresh)check(d.bank&&d.no.length>=8&&d.name,'은행, 계좌번호, 예금주를 확인해 주세요.',400)
  await setShop(site,s=>{check(fresh||s.deposit?.no,'입금 받을 계좌를 먼저 넣어 주세요.',400);s.deposit={...(fresh?d:s.deposit),on:d.on,at:now()}})
 }
 if(b.phone){check(await phoneOpen(await shopDoc(site)),'지금은 쓸 수 없는 기능입니다.',409);await setShop(site,s=>{check(s.phone?.ok,'페이앱을 먼저 연결해 주세요.',400);s.phone.on=b.phone.on===true})}
 if(b.stock)await setShop(site,s=>{const n=norm(b.stock.n).slice(0,120),q=b.stock.q;check(n,'상품을 확인해 주세요.',400);if(q===null)delete (s.stock??={})[n];else{check(Number.isInteger(q)&&q>=0&&q<=99999,'재고 수량을 확인해 주세요.',400);(s.stock??={})[n]=q}})
 if(b.block){const {room,a,b:e}=b.block;check(/^\d{4}-\d\d-\d\d$/.test(a)&&/^\d{4}-\d\d-\d\d$/.test(e)&&e>a,'막을 날짜를 확인해 주세요.',400);await setShop(site,s=>{const L=s.blocks||[];check(L.length<400,'막아 둔 날짜가 너무 많습니다.',409);check(!L.some(x=>x.id?.[0]==='S'&&(!room||x.room===room)&&x.a<e&&x.b>a),'이미 예약이 있는 날짜입니다.',409);s.blocks=[...L,{room:text(room,60),a,b:e,id:'B'+randomUUID().slice(0,8)}]})}
 if(b.unblock)await setShop(site,s=>{s.blocks=(s.blocks||[]).filter(x=>x.id!==b.unblock||x.id[0]!=='B')})
 return {}
}
export const shown=shop=>shop.deposit?.no?{on:shop.deposit.on,...hide(shop.deposit)}:null
// 연동 값은 싣지 않는다. id 는 페이앱 아이디 앞 세 글자만
export const phoneShown=(shop,open)=>{const p=shop.phone;if(!open||!p?.ok&&!p?.next)return null;const m=v=>v?v.slice(0,3)+'***':'';return {on:!!p.on,ok:!!p.ok,id:m(p.id),wait:p.next?{id:m(p.next.id),at:p.next.at}:null}}
export const hide=a=>a?.no?{bank:a.bank,name:a.name,no:'*'.repeat(Math.max(0,a.no.length-4))+a.no.slice(-4)}:null
export async function board(o,m){
 const S=await load(o).catch(()=>null),shop=await shopDoc(o.site),months=(shop.months||[]).slice().reverse(),cur=months.includes(m)?m:months[0]||month(now()),L=(await rows(o.site,cur)).filter(r=>r.state!=='wait').sort((a,b)=>b.at.localeCompare(a.at))
 const all=[];for(const k of months.slice(0,14))all.push(...(k===cur?L:await rows(o.site,k)))
 const g=S?gate(S,shop):{mode:'off',why:'soon'},P=S?.policy||{},open=await phoneOpen(shop);if(S)S.cell=open
 return {shop:o.shop,months,thisMonth:month(now()),month:cur,rows:L,todo:all.filter(r=>['paid','asked','bank'].includes(r.state)||r.claim).length,mode:g.mode,why:g.why,policy:P,mem:!!S?.mem,account:hide(shop.account),checked:!!shop.account?.key,deposit:shown(shop),deal:shop.deal?.at||'',phoneOpen:open,phone:phoneShown(shop,open),dues:duesShown(shop),late:late(shop),tel:/^01/.test(digits(S?.doc.info.phone))?digits(S.doc.info.phone):'',pays:S?paysOf(S,shop,g):[],bankFee:(await config()).direct!==false,stock:P.type==='cart'?[...new Set([...(P.own?[]:goods(S.tpl,S.doc)),...moreOf(S.mall)].map(x=>x.n))].map(n=>({n,q:stockOf(shop,P,n)})):[],rooms:P.type==='stay'?goods(S.tpl,S.doc).map(x=>x.n):[],blocks:(shop.blocks||[]).filter(b=>b.b>=today()).sort((a,b)=>a.a.localeCompare(b.a)),money:{...money(all),paid:all.reduce((n,r)=>n+(r.out||0),0)+(shop.dues||[]).reduce((n,x)=>n+(x.state==='cut'?0:x.won),0)},bills:(await bills()).filter(x=>x.site===o.site).slice(0,20),pg:(await config()).pg||0}
}
// 내 홈페이지 목록에 보일 할 일 수. 결제를 켰거나 주문이 있던 홈페이지만 돌려준다
export async function counts(uid){
 const out={};for(const o of (await read()).value.orders.filter(x=>x.kind==='service'&&x.site&&x.uid===uid&&!expired(x)).slice(-20)){
  const shop=await shopDoc(o.site),S=shop.months?.length?null:await load(o).catch(()=>null);if(!shop.months?.length&&!S?.policy.on&&!S?.mem)continue
  let n=0;for(const m of (shop.months||[]).slice(-3))n+=(await rows(o.site,m)).filter(r=>['paid','asked','bank'].includes(r.state)||r.claim).length
  out[o.site]={todo:n}
 }
 return out
}
// 정산 예정: 구매 확정 전, 이번 금요일에 받을 금액, 이미 받은 금액
// 돈을 바로 받은 주문은 판매자가 배송을 적지 않아도 두 주가 지나면 수수료를 매긴다
const old=(r,t)=>r.b&&r.type==='cart'&&r.state!=='cancelled'&&!r.claim&&t-Date.parse(r.paid)>14*86400000
const due=r=>r.paid?r.fee.due-(r.out||0):0,ripe=(r,t=Date.now())=>r.paid&&(r.state==='closed'||(r.out||0)!==0||old(r,t))&&due(r)!==0
const money=L=>({gross:L.filter(r=>r.paid).reduce((n,r)=>n+r.total-r.refunded,0),bank:L.filter(r=>r.paid&&r.b).reduce((n,r)=>n+r.total-r.refunded,0),hold:L.filter(r=>r.paid&&!r.b&&!ripe(r)&&r.state!=='cancelled'&&!(r.out||0)).reduce((n,r)=>n+r.fee.due,0),ready:L.filter(r=>ripe(r)).reduce((n,r)=>n+due(r),0)})

// ---- 정산. 매주 금요일 구매가 확정된 주문을 판매자별로 모은다. 송금은 대표가 하고 '지급 완료'를 누른다.
const SETTLES=id_('settles','all'),batchKey=d=>id_('settle',d)
export const config=async()=>(await read(CONF)).value||{}
// auto: 금요일 정산을 페이플로 저절로 보낼지, phone: 휴대폰결제를 모든 홈페이지에 열지, pg: 카드사 요율, direct: 무통장입금 주문에도 구조픽 수수료를 받을지. 바꾼 뒤의 주문부터 적용한다
export async function setConfig(b){const pg=Number(b.pg);if(b.pg!==undefined)check(Number.isInteger(pg)&&pg>=0&&pg<=1000,'PG 수수료율을 확인해 주세요.',400);await change(v=>({value:{...(v||{}),...(b.pg===undefined?{}:{pg}),...(typeof b.direct==='boolean'?{direct:b.direct}:{}),...(typeof b.phone==='boolean'?{phone:b.phone}:{}),...(typeof b.auto==='boolean'?{auto:b.auto}:{}),at:now()}}),CONF);return config()}
async function bills(){const out=[];for(const d of ((await read(SETTLES)).value?.dates||[]).slice(-26).reverse())for(const r of (await read(batchKey(d))).value?.rows||[])out.push({date:d,...r,account:hide(r.account)});return out}
const soon=(m,uid,site)=>notify(uid,site,m).catch(()=>{})
const setDue=(site,id,fn)=>setShop(site,s=>{const x=(s.dues||[]).find(x=>x.id===id);check(x,'청구한 수수료를 찾을 수 없습니다.',404);fn(x)})
// 판매자마다 이번에 정산할 주문을 모은다. 밀린 수수료 청구서가 있고 보낼 돈이 더 많으면 청구서째로 뺀다
async function ripeRows({t=Date.now(),date=''}={}){
 const sites=(await read(SHOPS)).value?.sites||{},out=[]
 for(const [site,x] of Object.entries(sites)){const shop=await shopDoc(site),L=[];for(const m of (shop.months||[]).slice(-14))L.push(...(await rows(site,m)).filter(r=>ripe(r,t)));if(!L.length)continue
  const s=k=>L.reduce((n,r)=>n+(r.out?0:r.fee[k]),0);let net=L.reduce((n,r)=>n+due(r),0);const cuts=[];for(const d of shop.dues||[])if((d.state==='unpaid'||d.state==='cut'&&date&&d.batch===date)&&net-d.won>0){net-=d.won;cuts.push({id:d.id,won:d.won})}
  out.push({site,seq:shop.billSeq||0,uid:x.uid,shop:x.shop,account:shop.account||null,orders:L.map(r=>({id:r.id,won:due(r)})),own:-L.filter(r=>r.b).reduce((n,r)=>n+due(r),0),gross:L.reduce((n,r)=>n+(r.out||r.b?0:r.total-r.refunded),0),bank:L.reduce((n,r)=>n+(r.b&&!r.out?r.total-r.refunded:0),0),fee:s('fee'),vat:s('vat'),pg:s('pg'),...(cuts.length?{cuts}:{}),net})}
 return out
}
// 주문마다 정산했거나 청구한 금액을 적는다. 중간에 멈췄더라도 다시 부르면 남은 주문만 이어서 적는다
async function stampOrders(L,tag,t){for(const x of L){const o=await get(x.id).catch(()=>null);if(!o||o.bills?.includes(tag))continue;const {value}=await edit(x.id,v=>{if(v.bills?.includes(tag))return {value:v};(v.bills??=[]).push(tag);v.out=(v.out||0)+x.won;note(v,'자동',t(x.won));return {value:v}});await index(value)}}
export async function closeWeek(date=kday(),t=Date.now()){
 const old=(await read(batchKey(date))).value
 if(!old){
  const L=(await ripeRows({t,date})).filter(r=>r.net>0);if(!L.length)return {date,rows:0}
  for(const r of L)for(const c of [...(r.cuts||[])])try{await setDue(r.site,c.id,x=>{check(x.state==='unpaid'||x.state==='cut'&&x.batch===date,'이미 낸 수수료입니다.',409);x.state='cut';x.batch=date;x.paidAt=now()})}catch(e){if(!e.status)throw e;r.net+=c.won;r.cuts=r.cuts.filter(y=>y!==c)} // 방금 카드로 냈으면 빼지 않는다
  await change(v=>v?{value:v}:{value:{date,at:now(),rows:L.map(r=>({...r,state:r.account?'지급 대기':'계좌 없음'}))}},batchKey(date));await change(v=>{v=v||{dates:[]};if(!v.dates.includes(date))v.dates=[...v.dates,date].sort();return {value:v}},SETTLES)}
 const B=(await read(batchKey(date))).value;for(const r of B.rows)await stampOrders(r.orders,date,w=>'정산 '+won(w)+' · '+date)
 return {date,rows:B.rows.length,net:B.rows.reduce((n,r)=>n+r.net,0)}
}

// ---- 수수료 청구. over 는 정산해 보낸 뒤 카드가 취소돼 돌려받을 금액이다. 무통장입금과 휴대폰결제는 돈이 판매자에게 바로 들어가 뺄 데가 없을 수 있다. 매달 1일에 못 뺀 수수료를 청구하고, 열흘 안에 내지 않으면 두 결제 수단을 잠근다.
export const DUE_MIN=1000 // 이보다 적으면 다음 달로 넘긴다
export async function billDues(d=kday(),t=Date.now()){
 const out={billed:0,won:0},sites=(await read(SHOPS)).value?.sites||{}
 for(const r of (await ripeRows({t})).filter(r=>-r.net>=DUE_MIN)){
  const id='F'+d.slice(2).replaceAll('-','')+'-'+digest(r.site+'|'+d+'|'+r.seq).slice(0,5).toUpperCase(),w=-r.net,vat=Math.round(r.own/11),x={id,upto:plus(d,-1),won:w,fee:r.own-vat,vat,...(w!==r.own?{over:w-r.own}:{}),n:r.orders.length,at:now(),until:plus(d,9),state:'unpaid',mark:r.orders};let fresh=false
  await setShop(r.site,s=>{fresh=(s.billSeq||0)===r.seq&&!(s.dues||[]).some(y=>y.mark);if(!fresh)return;s.billSeq=r.seq+1;s.dues=[...(s.dues||[]).slice(-35),x]});if(!fresh)continue
  out.billed++;out.won+=w;await soon({title:'이번 달에 낼 수수료가 있습니다',body:(r.shop||'홈페이지')+' · '+won(w)+' · '+Number(x.until.slice(5,7))+'월 '+Number(x.until.slice(8))+'일까지',url:'/maker.html#/desk/'+r.site+'/money'},r.uid,r.site)
 }
 for(const site of Object.keys(sites))for(const x of (await shopDoc(site)).dues||[])if(x.mark){await stampOrders(x.mark,x.id,w=>'수수료 '+won(-w)+' 청구 · '+x.id);await setDue(site,x.id,y=>{delete y.mark})}
 return out
}
async function remind(d){
 for(const [site,x] of Object.entries((await read(SHOPS)).value?.sites||{})){const doc=await shopDoc(site);if(!(doc.dues||[]).some(y=>y.state==='unpaid'))continue;const what=await phoneOpen(doc)?'무통장입금과 휴대폰결제':'무통장입금',is=what.endsWith('제')?'가':'이';for(const y of doc.dues)if(y.state==='unpaid'){
  const say=(title,body)=>soon({title,body:(x.shop||'홈페이지')+' · '+won(y.won)+' · '+body,url:'/maker.html#/desk/'+site+'/money'},x.uid,site)
  if(y.until===plus(d,2))await say('수수료 내는 날이 이틀 남았습니다','지나면 '+what+is+' 잠깁니다');if(y.until===plus(d,-1))await say(what+is+' 잠겼습니다','밀린 수수료를 내면 바로 풀립니다')
 }}
}
export const duesShown=shop=>(shop.dues||[]).slice(-12).reverse().map(({id,upto,won,fee,vat,over=0,n,until,state,paidAt,how,batch,fail})=>({id,upto,won,fee,vat,over,n,until,state,paidAt:paidAt||'',how:how||'',batch:batch||'',fail:state==='unpaid'&&fail||''}))
export async function dueOf(site,id){const x=((await shopDoc(site)).dues||[]).find(x=>x.id===id);check(x,'청구한 수수료를 찾을 수 없습니다.',404);return x}
// 대표가 계좌로 받은 것을 확인하거나 받지 않기로 한다
export async function dueAct(b){const how={paid:'계좌이체',waive:'받지 않음'}[b.act];check(how,'지원하지 않는 작업입니다.',400);await setDue(String(b.site||''),String(b.id||''),x=>{check(x.state==='unpaid','이미 처리했거나 결제를 확인하고 있습니다.',409);x.state=b.act==='paid'?'paid':'waived';x.how=how;x.paidAt=now();delete x.fail})}
// 판매자가 카드로 낼 때 결제 기록(pay/engine.mjs)이 부르는 자리
export function dueBook(p){const at=(fn)=>setDue(p.site,p.order,fn);return {
 async lock(){await openList(p.oid,true);try{await at(x=>{check(x.won===p.amount&&(x.state==='unpaid'||x.state==='paying'&&x.oid===p.oid),'이미 냈거나 금액이 바뀌었습니다. 결제하지 않았습니다.',409);x.state='paying';x.oid=p.oid;delete x.fail})}catch(e){await openList(p.oid,false);throw e}},
 async unlock(r){await at(x=>{if(x.state==='paying'&&x.oid===p.oid){x.state='unpaid';delete x.oid;if(r?.msg)x.fail=text(r.msg,120)}});await openList(p.oid,false)},
 async settle(){await at(x=>{if(x.state==='paid'&&x.oid===p.oid)return;check(x.state==='unpaid'||x.state==='paying'&&x.oid===p.oid,'이미 낸 수수료입니다.',409);x.state='paid';x.oid=p.oid;x.how='카드';x.paidAt=p.paid.paidAt||now()});await openList(p.oid,false)},
 async refund(r){await at(x=>{if(x.oid!==p.oid||(x.backs||[]).includes(r.ref))return;(x.backs??=[]).push(r.ref);x.back=(x.back||0)+r.amount;if(x.back>=x.won&&x.state==='paid'){x.state='unpaid';x.until=plus(kday(),9);delete x.paidAt;delete x.how;delete x.back;delete x.oid}})},
 async warn(m){console.error('due',p.oid,m)}
}}
export async function office(){
 const L=[];for(const d of ((await read(SETTLES)).value?.dates||[]).slice(-26).reverse())L.push((await read(batchKey(d))).value)
 const next=await ripeRows(),sites=(await read(SHOPS)).value?.sites||{},totals=[],dues=[]
 for(const [site,x] of Object.entries(sites)){const shop=await shopDoc(site);let g=0,c=0,f=0,n=0;for(const m of (shop.months||[]).slice(-14))for(const r of await rows(site,m))if(r.paid){g+=r.total-r.refunded;if(r.b)c+=r.total-r.refunded;f+=r.fee.fee;n++}totals.push({site,shop:x.shop,orders:n,gross:g,bank:c,fee:f,account:!!shop.account,deal:agreed(shop),at:x.at});for(const d of duesShown(shop))dues.push({site,shop:x.shop,...d,late:d.state==='unpaid'&&d.until<kday()})}
 return {batches:L,next,dues:dues.sort((a,b)=>b.until.localeCompare(a.until)),totals:totals.sort((a,b)=>b.gross-a.gross),config:await config(),mode:payMode()}
}
// 자동 송금(payout.mjs)이 쓰는 자리
export async function batches(){const L=[];for(const d of ((await read(SETTLES)).value?.dates||[]).slice(-26)){const v=(await read(batchKey(d))).value;if(v)L.push(v)}return L}
export const setRow=(date,site,fn)=>change(v=>{const r=v?.rows.find(r=>r.site===site);check(r,'정산 내역을 찾을 수 없습니다.',404);fn(r);return {value:v}},batchKey(date))
export const setAccount=(site,key)=>setShop(site,s=>{if(s.account?.key===key)delete s.account})
export const notifySeller=(r,title,body)=>soon({title,body:(r.shop||'홈페이지')+' · '+body,url:'/maker.html#/desk/'+r.site+'/money'},r.uid,r.site)
export async function payout(b){
 await change(v=>{const r=v?.rows.find(r=>r.site===b.site);check(r,'정산 내역을 찾을 수 없습니다.',404);check(r.state!=='지급 완료','이미 지급 완료로 표시했습니다.',409);check(!['asked','running','unknown'].includes(r.pay?.st)||b.sure===true,'페이플로 보내는 중입니다. 두 번 보내지 않게 결과를 먼저 확인해 주세요.',409);if(b.account===true)return {value:v};check(r.account?.no,'정산 계좌가 없습니다.',409);r.state='지급 완료';r.paidAt=now();r.memo=text(b.memo,60);return {value:v}},batchKey(text(b.date,10)));return office()
}
export async function refreshAccounts(date){const B=(await read(batchKey(date))).value;if(!B)return;for(const r of B.rows)if(!r.account){const a=(await shopDoc(r.site)).account;if(a)await change(v=>{const x=v.rows.find(y=>y.site===r.site);x.account=a;x.state='지급 대기';return {value:v}},batchKey(date))}}

// ---- 매일 아침: 기한이 지난 주문을 확정하고, 결제하지 않은 주문의 개인정보를 지우고, 금요일이면 정산을 마감한다
export async function daily(at=Date.now()){
 const d=kday(at),out={closed:0,wiped:0},sites=(await read(SHOPS)).value?.sites||{}
 for(const site of Object.keys(sites)){
  const shop=await shopDoc(site)
  for(const m of (shop.months||[]).slice(-14))for(const r of await rows(site,m)){
   if(r.closeAt&&r.closeAt<=d&&!r.claim&&['paid','ready','sent','done'].includes(r.state)){const {value}=await edit(r.id,v=>{if(v.closeAt&&v.closeAt<=d&&!v.claim&&['paid','ready','sent','done'].includes(v.state)){v.state='closed';v.closed=now();delete v.closeAt;note(v,'자동','기한이 지나 구매 확정')}return {value:v}});await index(value);await perks.earn(value).catch(()=>{});out.closed++}
   if(r.state==='bank'&&r.until<d){const {value,hit}=await edit(r.id,v=>{if(v.state!=='bank')return {value:v};v.state='cancelled';v.lapsed=1;note(v,'자동','입금 기한이 지나 취소');return {value:v,hit:1}});if(hit){await setShop(site,s=>release(s,value));await perks.back(value);await alert(value,'입금 기한이 지나 주문을 취소했습니다',value.bank.payer+' · '+won(value.total)+' · 이미 입금됐다면 주문에서 입금 확인을 눌러 주세요');await tellBuyer(value,'lapsed');await hubSay(value,'gone',{why:'입금 기한이 지나 취소됐어요'});out.lapsed=(out.lapsed||0)+1}await index(value)}
   const age=at-Date.parse(r.at);if(!r.paid&&(r.state==='wait'&&age>2*86400000||age>90*86400000)){const o=await get(r.id).catch(()=>null);if(o?.paying)continue;await change(()=>({value:{gone:now()}}),orderKey(r.id));await change(v=>{delete v.rows[r.id];return {value:v}},monthKey(site,m));out.wiped++}
  }
 }
 const dates=(await read(SETTLES)).value?.dates||[];for(const x of dates.slice(-3))await refreshAccounts(x)
 if(isFriday(d))out.settle=await closeWeek(d,at)
 const m=d.slice(0,7),C=await config();if(C.billed!==m){if(C.billed)out.dues=await billDues(d,at);await change(v=>({value:{...(v||{}),billed:m}}),CONF)}
 await remind(d)
 return out
}
// 플랫폼에서 거래가 끝났다고 알려 오면 구매가 확정된 것으로 적는다. 그 주 금요일 정산에 들어간다
export async function hubClose(id){const {value}=await edit(id,v=>{if(v.hub&&['paid','ready','sent','done'].includes(v.state)){v.state='closed';v.closed=now();delete v.closeAt;note(v,'자동','플랫폼에서 거래가 끝나 확정')}return {value:v}});await index(value);return value}
export const moneyOf=money,shopEdit=setShop
export const addShop=(site,x)=>change(v=>{v=v||{sites:{}};v.sites[site]={...x,at:now()};return {value:v}},SHOPS)
// 탈퇴한 판매자를 정산과 청구 명단에서 뺀다. 주문과 정산 기록은 그대로 남는다
export const dropShops=L=>change(v=>{v=v||{sites:{}};for(const k of L)delete v.sites[k];return {value:v}},SHOPS)
export const sellers=async()=>Object.entries((await read(SHOPS)).value?.sites||{}).map(([site,x])=>({site,...x}))
export {isFar,METHOD}
