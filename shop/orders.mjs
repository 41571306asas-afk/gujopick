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
import {policy,price,goods,norm,today,isFar} from '../studio/site/pay-offers.mjs'
import {sealed} from '../studio/site/pay-clean.mjs'
import {split,direct,month,kday,plus,isFriday} from './fees.mjs'
const now=()=>new Date().toISOString(),won=n=>Number(n).toLocaleString('ko-KR')+'원'
const id_=(k,v)=>'doc-'+digest(k+'|'+v),orderKey=id=>id_('order',id),shopKey=site=>id_('shop',site),monthKey=(site,m)=>id_('orders',site+'|'+m),SHOPS=id_('shops','all'),OPEN=id_('shop-open','all'),CONF=id_('shop-config','all')
const text=(v,n)=>String(v??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim().slice(0,n),digits=v=>String(v??'').replace(/\D/g,'')
export const orderId=v=>/^S\d{6}-[A-Z0-9]{7}$/.test(String(v||''))
const newId=()=>'S'+kday().slice(2).replaceAll('-','')+'-'+[...randomBytes(7)].map(b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%31]).join('')
export const LABEL={wait:'결제 전',asked:'결제 전 주문',bank:'입금 대기',paid:'결제 완료',ready:'준비 중',sent:'배송 중',done:'배송 완료',closed:'구매 확정',cancelled:'취소됨'}
const label=o=>o.type==='stay'&&o.state==='ready'?'예약 확정':o.type==='stay'&&o.state==='closed'?'이용 완료':o.type==='pass'&&o.state==='closed'?'확정됨':o.how==='pickup'&&o.state==='done'?'전달 완료':LABEL[o.state]

// ---- 홈페이지 찾기
export async function shopBy(key){
 check(typeof key==='string'&&/^[-a-f0-9]{36}$/.test(key),'홈페이지를 찾을 수 없습니다.',404)
 const o=(await read()).value.orders.find(x=>x.kind==='service'&&x.site&&(x.trial?.key===key||x.publicKey===key))
 check(o&&!expired(o)&&live(o),'지금은 공개하지 않는 홈페이지입니다.',410);return load(o,key)
}
export async function load(o,key){
 const row=(await read(id_('site',o.site))).value,doc=sealed(row?.live?.doc);check(doc,'공개한 홈페이지가 없습니다.',404)
 const tpl=isOrig(doc)?await pinned(doc.tpl.id,doc.tpl.version):null,pack=tradeOf(doc.ind)||industries.find(p=>p.id===doc.ind.id)||null
 return {o,key:key||o.publicKey||o.trial?.key,doc,tpl,pack,policy:policy(tpl,doc,pack)}
}
export const shopDoc=async site=>(await read(shopKey(site))).value||{}
const setShop=(site,fn)=>change(v=>{v=v&&!v.gone?v:{};const r=fn(v)||{};return {...r,value:r.value||v}},shopKey(site))
// 실제 카드 결제를 받을 수 있는지. 안 되면 주문만 먼저 받는다.
export function gate(S,shop){
 const m=payMode()
 if(m==='off')return {mode:'off',why:'soon'}
 if(m==='live'&&(!S.o.paid||S.o.test))return {mode:'off',why:'trial'}
 if(m==='live'&&!shop.account?.no)return {mode:'off',why:'account'}
 return {mode:m,why:''}
}
// 손님에게 보일 결제 수단. 새 수단(예: 휴대폰 결제)을 붙이면 여기에 더한다. 휴대폰 결제는 페이플에 없어 다른 결제사와 계약해야 한다.
// 무통장입금은 판매자 계좌로 바로 들어가므로 누구나 하루 열 수 있는 무료 공개 홈페이지에서는 받지 않는다.
const cashOk=(S,shop)=>!!(shop.deposit?.on&&shop.deposit.no&&(preview||S.o.paid&&!S.o.test))
const paysOf=(S,shop,g=gate(S,shop))=>[...(g.mode==='off'?[]:['card','kakao','naver']),...(cashOk(S,shop)?['bank']:[])]
export const picture=(S,k)=>{const v=k&&typeof k==='object'?k.src:k;if(typeof v!=='string')return '';if(/^img-/.test(v)){const s=v.slice(4,24);return S.o.images?.[s]?'/api/projects?trial='+S.key+'&asset='+s:''}if(/^media:/.test(v))return '/tpl/media/'+v.slice(6)+'.webp';return /^https:\/\/images\.(unsplash|pexels)\.com\//.test(v)||/^\/(?!\/)/.test(v)?v:''}
const seller=S=>{const i=S.doc.info;return {name:i.shop||'',owner:i.owner||'',reg:i.registration||'',mail:i.mailorder||'',phone:i.phone||'',address:i.address||'',email:i.email||''}}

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
export async function quote(b){
 const S=await shopBy(b.key),shop=await shopDoc(S.o.site),q=price(S.tpl,S.doc,S.pack,{g:b.g,s:b.s,how:b.how,zip:text(b.zip,5)}),g=gate(S,shop)
 let sold='';try{free(shop,S.policy,{...q,id:''})}catch(e){if(!e.status)throw e;sold=e.message}
 return {...q,lines:q.lines.map(l=>({...l,k:picture(S,l.k)})),sold,mode:g.mode,why:g.why,pays:paysOf(S,shop,g),seller:seller(S),rule:S.policy.rule,ways:{ship:S.policy.ship,pickup:S.policy.pickup},far:q.far,farFee:S.policy.far,free:S.policy.free,url:'/site/'+S.key}
}
const METHOD={card:'신용카드',kakao:'카카오페이',naver:'네이버페이',bank:'무통장입금'}
export async function place(b){
 check(b.agree===true,'주문 내용과 개인정보 전달에 동의해 주세요.',400)
 const S=await shopBy(b.key),zip=text(b.to?.zip,5),q=price(S.tpl,S.doc,S.pack,{g:b.g,s:b.s,how:b.how,zip}),site=S.o.site
 check(q.total===b.total,'금액이 바뀌었습니다. 새로고침한 뒤 다시 확인해 주세요.',409)
 const buyer={n:text(b.buyer?.n,30),p:digits(b.buyer?.p).slice(0,12)};check(buyer.n&&/^0\d{8,10}$/.test(buyer.p),'주문하는 분의 이름과 휴대폰 번호를 확인해 주세요.',400)
 let to=null
 if(q.how==='ship'){to={n:text(b.to?.n,30)||buyer.n,p:digits(b.to?.p).slice(0,12)||buyer.p,zip,a:text(b.to?.a,120),d:text(b.to?.d,80),memo:text(b.to?.memo,80)};check(/^\d{5}$/.test(zip)&&to.a.length>4,'받는 주소를 확인해 주세요.',400);check(/^0\d{8,10}$/.test(to.p),'받는 분의 연락처를 확인해 주세요.',400)}
 const shop=await shopDoc(site),g=gate(S,shop),at=now(),m=month(at),rows=Object.values((await read(monthKey(site,m))).value?.rows||{})
 check(rows.filter(r=>Date.now()-Date.parse(r.at)<3600000&&['wait','asked','bank'].includes(r.state)).length<60,'주문이 몰리고 있습니다. 잠시 후 다시 시도해 주세요.',429)
 const bank=b.method==='bank';if(bank)check(cashOk(S,shop),'지금은 무통장입금을 받지 않습니다. 다른 결제 수단을 골라 주세요.',409)
 const cash=bank?digits(b.cash).slice(0,14):'';check(!cash||/^\d{10,11}$/.test(cash),'현금영수증 번호는 휴대폰 번호나 사업자등록번호로 적어 주세요.',400)
 const token=randomBytes(18).toString('base64url'),o={id:newId(),site,svc:S.o.receipt,key:S.key,uid:S.o.uid,test:!!S.o.test||g.mode==='mock'||g.mode==='test',at,...q,lines:q.lines.map(l=>({...l,k:picture(S,l.k)})),one:S.policy.one||0,rule:S.policy.rule,seller:seller(S),buyer,to,ask:text(b.ask,300),when:text(b.when,60),hash:digest(token),state:bank?'bank':g.mode==='off'?'asked':'wait',...(bank?{bank:{bank:shop.deposit.bank,no:shop.deposit.no,name:shop.deposit.name,payer:text(b.payer,30)||buyer.n,until:plus(kday(),q.type==='stay'?1:2)},...(cash?{cash}:{})}:{}),refunds:[],refunded:0,log:[{at,by:'손님',t:bank?'주문 (무통장입금)':g.mode==='off'?'주문 접수 (결제 전)':'주문서 작성'}]}
 free(shop,S.policy,o)
 if(bank)await setShop(site,s=>{reserve(s,S.policy,o)}) // 입금을 기다리는 동안 다른 손님에게 팔리지 않게 잡아 둔다
 try{await change(v=>{check(!v,'다시 시도해 주세요.',409);return {value:o}},orderKey(o.id))}catch(e){if(bank)await setShop(site,s=>release(s,o));throw e}
 await index(o)
 await change(v=>{v=v||{sites:{}};v.sites[site]={uid:o.uid,shop:o.seller.name,at};return {value:v}},SHOPS)
 if(o.state==='asked')await alert(o,'새 주문이 들어왔습니다',o.seller.name+' · '+won(o.total)+' · 결제 전')
 if(bank)await alert(o,'무통장입금 주문이 들어왔습니다',o.bank.payer+' · '+won(o.total)+' · 통장을 확인하고 입금 확인을 눌러 주세요')
 return {id:o.id,token,mode:bank?'bank':g.mode,why:g.why}
}
export async function get(id){check(orderId(id),'주문 번호를 확인해 주세요.',404);const v=(await read(orderKey(id))).value;check(v?.id,'주문을 찾을 수 없습니다.',404);return v}
const edit=(id,fn)=>change(v=>{check(v?.id,'주문을 찾을 수 없습니다.',404);return fn(v)||{}},orderKey(id))
const note=(o,by,t)=>{o.log.push({at:now(),by,t});if(o.log.length>120)o.log.splice(1,o.log.length-120)}
// 판매자 목록과 정산에 쓰는 한 줄. 언제든 주문 문서에서 다시 만들 수 있다.
const rowOf=o=>({id:o.id,at:o.at,state:o.state,type:o.type,how:o.how,total:o.total,refunded:o.refunded||0,n:o.lines[0]?.n||'',c:o.lines.length,g:o.lines.slice(0,12).map(l=>[l.n,l.q,l.p*l.q]),who:o.buyer?.n||'',...(o.claim?{claim:1}:{}),...(o.pay?{paid:o.pay.at,fee:o.fee,out:o.out||0,closeAt:o.closeAt||''}:{}),...(o.state==='bank'?{until:o.bank.until}:{}),...(o.pay?.method==='bank'?{b:1}:{}),...(o.stay?{a:o.stay.a,b:o.stay.b,room:o.stay.room}:{})})
async function index(o){const m=month(o.at);await change(v=>{v=v?.rows?v:{rows:{}};v.rows[o.id]=rowOf(o);return {value:v}},monthKey(o.site,m));await setShop(o.site,s=>{if(!(s.months??=[]).includes(m))s.months=[...s.months,m].sort()})}
export async function rows(site,m){return Object.values((await read(monthKey(site,m))).value?.rows||{})}
const alert=(o,title,body)=>Promise.race([tell(o.uid,{title,body,url:'/maker.html#/desk/'+o.site+'/orders'}),new Promise(r=>setTimeout(r,4000))]).catch(()=>{})
// 손님에게 보이는 주문. 다른 손님의 정보와 판매자 정산은 싣지 않는다.
export function forBuyer(o){
 const g=o.state==='wait'||o.state==='asked'
 return {id:o.id,at:o.at,state:o.state,label:label(o),type:o.type,how:o.how,lines:o.lines,deals:o.deals,sum:o.sum,ship:o.ship,far:o.far,total:o.total,refunded:o.refunded||0,stay:o.stay||null,when:o.when||'',ask:o.ask||'',buyer:o.buyer,to:o.to,seller:o.seller,rule:o.rule,paying:!!o.paying,bank:o.state==='bank'?o.bank:null,lapsed:!!o.lapsed,cash:o.cash||'',pay:o.pay?{name:o.pay.name,num:o.pay.num,method:METHOD[o.pay.method]||'카드',at:o.pay.at,receipt:o.pay.receipt}:null,track:o.track||null,claim:o.claim?{at:o.claim.at,reason:o.claim.reason}:null,refunds:o.refunds.map(r=>({at:r.at,amount:r.amount})),
  can:{pay:g&&!o.paying,cancel:!g&&!o.claim&&['paid','ready','sent','done'].includes(o.state),drop:(g||o.state==='bank')&&!o.paying,back:!g&&o.pay?.method==='bank',confirm:['sent','done'].includes(o.state)&&!o.claim},closeAt:o.closeAt||'',fail:o.fail||'',url:'/site/'+o.key,test:o.test}
}
export const opens=(o,token)=>typeof token==='string'&&token.length<80&&digest(token)===o.hash
export async function find(id,phone){const o=await get(id).catch(()=>null);check(o&&digits(phone).length>8&&[o.buyer.p,o.to?.p].includes(digits(phone)),'주문 번호와 휴대폰 번호가 맞지 않습니다. 다시 확인해 주세요.',404);const token=randomBytes(18).toString('base64url');await edit(id,v=>{v.also=[...(v.also||[]).slice(-4),digest(token)]});return {id,token}}
export const allowed=(o,token)=>opens(o,token)||typeof token==='string'&&(o.also||[]).includes(digest(token))

// ---- 결제 기록(pay/engine.mjs)이 부르는 자리. ledger.mjs 와 같은 이름의 일을 주문 문서에 한다.
const openList=(oid,on)=>change(v=>{v=v||{oids:{}};if(on)v.oids[oid]=now();else delete v.oids[oid];return {value:v}},OPEN)
export function book(p){return {
 async lock(){
  const o=await get(p.order);check(['wait','asked'].includes(o.state)&&o.total===p.amount&&(!o.paying||o.paying.oid===p.oid),'주문 금액이나 상태가 바뀌었습니다. 결제하지 않았습니다.',409)
  await openList(p.oid,true)
  await setShop(o.site,s=>{if(s.held?.[p.oid])return;reserve(s,{one:o.one},o);(s.held??={})[p.oid]=o.id})
  try{await edit(o.id,v=>{check(['wait','asked'].includes(v.state)&&(!v.paying||v.paying.oid===p.oid),'이미 결제하고 있습니다.',409);v.paying={oid:p.oid,at:now()};delete v.fail})}catch(e){await letGo(o,p.oid);throw e}
 },
 async unlock(r){const o=await get(p.order);await letGo(o,p.oid);const {value}=await edit(o.id,v=>{if(v.paying?.oid===p.oid)delete v.paying;if(r?.msg)v.fail=text(r.msg,120);return {value:v}});await index(value);await openList(p.oid,false)},
 async settle(){
  const o=await get(p.order);if(o.pay?.oid===p.oid){await openList(p.oid,false);return}
  check(['wait','asked'].includes(o.state)&&o.total===p.amount,'주문 상태가 바뀌었습니다.',409)
  const at=p.paid.paidAt||now(),base=await baseOf(o),pg=(await config()).pg||0
  const {value}=await edit(o.id,v=>{check(['wait','asked'].includes(v.state),'주문 상태가 바뀌었습니다.',409);v.pay={oid:p.oid,method:p.method||'card',name:p.paid.card,num:p.paid.num,no:p.paid.no,receipt:p.paid.receipt,at};v.state='paid';delete v.paying;delete v.fail;v.fee=cut({base,rate:pg},v.total);v.out=0;endOf(v,at);note(v,'자동','결제 완료 · '+won(v.total));return {value:v}})
  await setShop(o.site,s=>{if(s.held)delete s.held[p.oid]});await index(value);await openList(p.oid,false)
  await alert(value,value.type==='stay'?'새 예약이 결제됐습니다':'새 주문이 결제됐습니다',value.seller.name+' · '+(value.lines[0]?.n||'')+(value.lines.length>1?' 외 '+(value.lines.length-1)+'건':'')+' · '+won(value.total))
 },
 async refund(r){await applyRefund(p.order,r)},
 async warn(msg){const {value}=await edit(p.order,v=>{if(!v.log.some(l=>l.t===msg))note(v,'자동',msg);v.warn=msg;return {value:v}});await alert(value,'주문 확인이 필요합니다',msg)}
}}
// 돌려준 금액을 적는다. 카드는 페이플 취소가 끝난 뒤, 무통장입금은 판매자가 손님 계좌로 보낸 뒤에 부른다
async function applyRefund(id,r,how='카드 취소'){
 const {value,full}=await edit(id,v=>{if(v.refunds.some(x=>x.ref===r.ref))return {value:v};v.refunds.push({ref:r.ref,amount:r.amount,at:r.at});v.refunded=v.refunds.reduce((n,x)=>n+x.amount,0);const all=v.refunded>=v.total,back=all&&!['sent','done','closed'].includes(v.state);v.fee=cut(v.fee,v.total-v.refunded);if(all){v.state='cancelled';delete v.closeAt}delete v.claim;note(v,how==='카드 취소'?'자동':'판매자',how+' · '+won(r.amount));return {value:v,full:back}})
 if(full)await setShop(value.site,s=>release(s,value));await index(value)
}
const cut=({base,rate,direct:d,free:f},net)=>({base,rate,...(d?{direct:1}:{}),...(f?{free:1}:{}),...(f?{fee:0,vat:0,pg:0,due:0}:d?direct(base,net):split(base,net,rate))})
const baseOf=async o=>(await rows(o.site,month(o.at))).filter(r=>r.paid&&r.id!==o.id).reduce((n,r)=>n+r.total-r.refunded,0)
const endOf=(v,at)=>{if(v.type==='pass')v.closeAt=plus(kday(at),8);if(v.type==='stay')v.closeAt=plus(v.stay.b,1)}
async function letGo(o,oid){await setShop(o.site,s=>{if(!s.held?.[oid])return;release(s,o);delete s.held[oid]})}
export const pending=async()=>Object.keys((await read(OPEN)).value?.oids||{})

// ---- 손님이 하는 일
export async function buyerAct(o,act,b,refund){
 if(act==='drop'){const {value,held}=await edit(o.id,v=>{check(['wait','asked','bank'].includes(v.state)&&!v.paying,'결제를 확인하고 있어 취소할 수 없습니다.',409);const held=v.state==='bank';v.state='cancelled';note(v,'손님','주문 취소');return {value:v,held}});if(held)await setShop(value.site,s=>release(s,value));return index(value)}
 if(act==='confirm'){const {value}=await edit(o.id,v=>{check(['sent','done'].includes(v.state)&&!v.claim,'지금은 구매를 확정할 수 없습니다.',409);v.state='closed';v.closed=now();delete v.closeAt;note(v,'손님','구매 확정');return {value:v}});return index(value)}
 if(act==='cancel'){
  const reason=text(b.reason,200);check(reason,'취소하는 이유를 적어 주세요.',400)
  // 판매자가 준비를 시작하기 전에는 바로 카드 취소까지 한다. 숙소는 취소 규정이 있어 판매자가 확인한다.
  const cash=o.pay?.method==='bank',back=cash?{bank:text(b.back?.bank,20),no:digits(b.back?.no).slice(0,20),name:text(b.back?.name,30)}:null;if(cash)check(back.bank&&back.no.length>=8&&back.name,'돌려받을 계좌의 은행, 계좌번호, 예금주를 적어 주세요.',400)
  if(o.state==='paid'&&o.type==='cart'&&!cash){await edit(o.id,v=>{check(v.state==='paid'&&!v.claim,'주문 상태가 바뀌었습니다. 새로고침해 주세요.',409);note(v,'손님','취소 · '+reason)});await refund(o.pay.oid,o.total-(o.refunded||0));await alert(o,'주문이 취소됐습니다',o.id+' · '+won(o.total));return}
  const {value}=await edit(o.id,v=>{check(['paid','ready','sent','done'].includes(v.state)&&!v.claim,'지금은 취소를 요청할 수 없습니다. 판매자에게 연락해 주세요.',409);v.claim={at:now(),reason,...(back?{back}:{})};note(v,'손님',(['sent','done'].includes(v.state)?'반품 요청 · ':'취소 요청 · ')+reason);return {value:v}})
  await index(value);return alert(value,'취소 요청이 들어왔습니다',o.id+' · '+reason.slice(0,40))
 }
 check(false,'지원하지 않는 요청입니다.',400)
}

// ---- 판매자가 하는 일
const SHIPPERS=['CJ대한통운','우체국택배','한진택배','롯데택배','로젠택배','경동택배','대신택배','GS25 편의점택배','CU 편의점택배','직접 배달','기타']
export async function sellerAct(o,act,b,refund){
 const step=(from,fn)=>edit(o.id,v=>{check(from.includes(v.state),'주문 상태가 바뀌었습니다. 새로고침해 주세요.',409);fn(v);return {value:v}}).then(r=>index(r.value))
 if(act==='deposit'){ // 입금 확인. 기한이 지나 저절로 취소된 주문도 늦게 들어온 돈을 확인하면 되살린다
  check(o.bank&&!o.pay&&(o.state==='bank'||o.state==='cancelled'&&o.lapsed),'입금을 기다리는 주문이 아닙니다.',409)
  const at=now(),base=await baseOf(o),free=(await config()).direct===false,again=o.state==='cancelled';if(again)await setShop(o.site,s=>{reserve(s,{one:o.one},o)})
  try{const {value}=await edit(o.id,v=>{check(v.state===o.state&&!v.pay,'주문 상태가 바뀌었습니다. 새로고침해 주세요.',409);v.pay={oid:'',method:'bank',name:v.bank.bank,num:'',at};v.state='paid';delete v.lapsed;v.fee=cut({base,rate:0,direct:1,free},v.total);v.out=0;endOf(v,at);note(v,'판매자','입금 확인 · '+v.bank.payer+' · '+won(v.total));return {value:v}});return index(value)}
  catch(e){if(again)await setShop(o.site,s=>release(s,o));throw e}
 }
 if(act==='ready')return step(['paid'],v=>{v.state='ready';note(v,'판매자',v.type==='stay'?'예약 확정':'주문 확인')})
 if(act==='sent'){
  check(o.how==='ship','배송하는 주문이 아닙니다.',409);const co=text(b.co,20),no=text(b.no,30).replace(/[^0-9A-Za-z-]/g,'');check(SHIPPERS.includes(co)&&(no.length>=6||['직접 배달','기타'].includes(co)),'택배사와 송장 번호를 확인해 주세요.',400)
  return step(['paid','ready','sent'],v=>{check(!v.claim,'취소 요청을 먼저 처리해 주세요.',409);const again=v.state==='sent';v.state='sent';v.track={co,no,at:now()};v.closeAt=plus(kday(),10);note(v,'판매자',(again?'송장 수정 · ':'배송 시작 · ')+co+' '+no)})
 }
 if(act==='done')return step(o.how==='ship'?['sent']:['paid','ready'],v=>{check(o.how!=='none','배송이 없는 주문입니다.',409);v.state='done';v.closeAt=plus(kday(),8);note(v,'판매자',v.how==='pickup'?'전달 완료':'배송 완료')})
 if(act==='keep')return step(['paid','ready','sent','done'],v=>{check(v.claim,'처리할 요청이 없습니다.',409);const why=text(b.reason,200);check(why,'손님에게 보일 이유를 적어 주세요.',400);delete v.claim;note(v,'판매자','요청을 받지 않음 · '+why)})
 if(act==='refund'){
  const left=o.total-(o.refunded||0),amount=Number(b.amount);check(o.pay&&!['closed','cancelled'].includes(o.state),o.state==='closed'?'구매가 확정된 주문입니다. 환불이 필요하면 구조픽에 문의해 주세요.':'결제한 주문이 아닙니다.',409);check(Number.isSafeInteger(amount)&&amount>0&&amount<=left,'환불할 금액을 확인해 주세요. '+won(left)+'까지 돌려줄 수 있습니다.',400)
  if(o.pay.method==='bank')return applyRefund(o.id,{ref:'D'+randomUUID(),amount,at:now()},'계좌로 환불'+(b.reason?' ('+text(b.reason,120)+')':''))
  await edit(o.id,v=>note(v,'판매자','환불 '+won(amount)+(b.reason?' · '+text(b.reason,120):'')));return refund(o.pay.oid,amount)
 }
 if(act==='drop'){await step(['asked','wait','bank'],v=>{check(!v.paying,'결제를 확인하고 있습니다.',409);v.state='cancelled';note(v,'판매자','주문 취소')});if(o.state==='bank')await setShop(o.site,s=>release(s,o));return}
 check(false,'지원하지 않는 작업입니다.',400)
}
export const forSeller=o=>({...forBuyer(o),payer:o.bank?.payer||'',...(o.claim?.back?{claim:{at:o.claim.at,reason:o.claim.reason,back:o.claim.back}}:{}),fee:o.fee||null,out:o.out||0,log:o.log,warn:o.warn||'',shippers:SHIPPERS})
// 판매자 설정: 정산 계좌, 재고, 막아 둔 날짜
export async function setup(site,b){
 if(b.account){const a={bank:text(b.account.bank,20),no:digits(b.account.no).slice(0,20),name:text(b.account.name,30)};check(a.bank&&a.no.length>=8&&a.name,'은행, 계좌번호, 예금주를 확인해 주세요.',400);await setShop(site,s=>{s.account={...a,at:now()}})}
 if(b.deposit){ // 손님이 무통장입금할 판매자 계좌
  const d={on:b.deposit.on!==false,bank:text(b.deposit.bank,20),no:digits(b.deposit.no).slice(0,20),name:text(b.deposit.name,30)},fresh=!!(d.bank||d.no||d.name);if(fresh)check(d.bank&&d.no.length>=8&&d.name,'은행, 계좌번호, 예금주를 확인해 주세요.',400)
  await setShop(site,s=>{check(fresh||s.deposit?.no,'입금 받을 계좌를 먼저 넣어 주세요.',400);s.deposit={...(fresh?d:s.deposit),on:d.on,at:now()}})
 }
 if(b.stock)await setShop(site,s=>{const n=norm(b.stock.n).slice(0,120),q=b.stock.q;check(n,'상품을 확인해 주세요.',400);if(q===null)delete (s.stock??={})[n];else{check(Number.isInteger(q)&&q>=0&&q<=99999,'재고 수량을 확인해 주세요.',400);(s.stock??={})[n]=q}})
 if(b.block){const {room,a,b:e}=b.block;check(/^\d{4}-\d\d-\d\d$/.test(a)&&/^\d{4}-\d\d-\d\d$/.test(e)&&e>a,'막을 날짜를 확인해 주세요.',400);await setShop(site,s=>{const L=s.blocks||[];check(L.length<400,'막아 둔 날짜가 너무 많습니다.',409);check(!L.some(x=>x.id?.[0]==='S'&&(!room||x.room===room)&&x.a<e&&x.b>a),'이미 예약이 있는 날짜입니다.',409);s.blocks=[...L,{room:text(room,60),a,b:e,id:'B'+randomUUID().slice(0,8)}]})}
 if(b.unblock)await setShop(site,s=>{s.blocks=(s.blocks||[]).filter(x=>x.id!==b.unblock||x.id[0]!=='B')})
 return {}
}
export const shown=shop=>shop.deposit?.no?{on:shop.deposit.on,...hide(shop.deposit)}:null
export const hide=a=>a?.no?{bank:a.bank,name:a.name,no:'*'.repeat(Math.max(0,a.no.length-4))+a.no.slice(-4)}:null
export async function board(o,m){
 const S=await load(o).catch(()=>null),shop=await shopDoc(o.site),months=(shop.months||[]).slice().reverse(),cur=months.includes(m)?m:months[0]||month(now()),L=(await rows(o.site,cur)).filter(r=>r.state!=='wait').sort((a,b)=>b.at.localeCompare(a.at))
 const all=[];for(const k of months.slice(0,14))all.push(...(k===cur?L:await rows(o.site,k)))
 const g=S?gate(S,shop):{mode:'off',why:'soon'},P=S?.policy||{}
 return {shop:o.shop,months,month:cur,rows:L,todo:all.filter(r=>['paid','asked','bank'].includes(r.state)||r.claim).length,mode:g.mode,why:g.why,policy:P,account:hide(shop.account),deposit:shown(shop),pays:S?paysOf(S,shop,g):[],bankFee:(await config()).direct!==false,stock:P.type==='cart'?[...new Set(goods(S.tpl,S.doc).map(x=>x.n))].map(n=>({n,q:stockOf(shop,P,n)})):[],rooms:P.type==='stay'?goods(S.tpl,S.doc).map(x=>x.n):[],blocks:(shop.blocks||[]).filter(b=>b.b>=today()).sort((a,b)=>a.a.localeCompare(b.a)),money:money(all),bills:(await bills()).filter(x=>x.site===o.site).slice(0,20),pg:(await config()).pg||0}
}
// 내 홈페이지 목록에 보일 할 일 수. 결제를 켰거나 주문이 있던 홈페이지만 돌려준다
export async function counts(uid){
 const out={};for(const o of (await read()).value.orders.filter(x=>x.kind==='service'&&x.site&&x.uid===uid&&!expired(x)).slice(-20)){
  const shop=await shopDoc(o.site),S=shop.months?.length?null:await load(o).catch(()=>null);if(!shop.months?.length&&!S?.policy.on)continue
  let n=0;for(const m of (shop.months||[]).slice(-3))n+=(await rows(o.site,m)).filter(r=>['paid','asked','bank'].includes(r.state)||r.claim).length
  out[o.site]={todo:n}
 }
 return out
}
// 정산 예정: 구매 확정 전, 이번 금요일에 받을 금액, 이미 받은 금액
const due=r=>r.paid?r.fee.due-(r.out||0):0,ripe=r=>r.paid&&(r.state==='closed'||(r.out||0)!==0)&&due(r)!==0
const money=L=>({gross:L.filter(r=>r.paid).reduce((n,r)=>n+r.total-r.refunded,0),bank:L.filter(r=>r.paid&&r.b).reduce((n,r)=>n+r.total-r.refunded,0),hold:L.filter(r=>r.paid&&!r.b&&!ripe(r)&&r.state!=='cancelled'&&!(r.out||0)).reduce((n,r)=>n+r.fee.due,0),ready:L.filter(ripe).reduce((n,r)=>n+due(r),0),paid:L.reduce((n,r)=>n+(r.out||0),0)})

// ---- 정산. 매주 금요일 구매가 확정된 주문을 판매자별로 모은다. 송금은 대표가 하고 '지급 완료'를 누른다.
const SETTLES=id_('settles','all'),batchKey=d=>id_('settle',d)
export const config=async()=>(await read(CONF)).value||{}
// pg: 카드사 요율, direct: 무통장입금 주문에도 구조픽 수수료를 받을지. 바꾼 뒤의 주문부터 적용한다
export async function setConfig(b){const pg=Number(b.pg);if(b.pg!==undefined)check(Number.isInteger(pg)&&pg>=0&&pg<=1000,'PG 수수료율을 확인해 주세요.',400);await change(v=>({value:{...(v||{}),...(b.pg===undefined?{}:{pg}),...(typeof b.direct==='boolean'?{direct:b.direct}:{}),at:now()}}),CONF);return config()}
async function bills(){const out=[];for(const d of ((await read(SETTLES)).value?.dates||[]).slice(-26).reverse())for(const r of (await read(batchKey(d))).value?.rows||[])out.push({date:d,...r,account:hide(r.account)});return out}
async function ripeRows(){
 const sites=(await read(SHOPS)).value?.sites||{},out=[]
 for(const [site,x] of Object.entries(sites)){const shop=await shopDoc(site),L=[];for(const m of (shop.months||[]).slice(-14))L.push(...(await rows(site,m)).filter(ripe));if(!L.length)continue
  const s=k=>L.reduce((n,r)=>n+(r.out?0:r.fee[k]),0),net=L.reduce((n,r)=>n+due(r),0);out.push({site,uid:x.uid,shop:x.shop,account:shop.account||null,orders:L.map(r=>({id:r.id,won:due(r)})),gross:L.reduce((n,r)=>n+(r.out||r.b?0:r.total-r.refunded),0),bank:L.reduce((n,r)=>n+(r.b&&!r.out?r.total-r.refunded:0),0),fee:s('fee'),vat:s('vat'),pg:s('pg'),net})}
 return out
}
export async function closeWeek(date=kday()){
 const old=(await read(batchKey(date))).value
 if(!old){const L=(await ripeRows()).filter(r=>r.net>0);if(!L.length)return {date,rows:0};await change(v=>v?{value:v}:{value:{date,at:now(),rows:L.map(r=>({...r,state:r.account?'지급 대기':'계좌 없음'}))}},batchKey(date));await change(v=>{v=v||{dates:[]};if(!v.dates.includes(date))v.dates=[...v.dates,date].sort();return {value:v}},SETTLES)}
 // 중간에 멈췄더라도 다시 부르면 남은 주문만 이어서 표시한다
 const B=(await read(batchKey(date))).value
 for(const r of B.rows)for(const x of r.orders){const o=await get(x.id).catch(()=>null);if(!o||o.bills?.includes(date))continue;const {value}=await edit(x.id,v=>{if(v.bills?.includes(date))return {value:v};(v.bills??=[]).push(date);v.out=(v.out||0)+x.won;note(v,'자동','정산 '+won(x.won)+' · '+date);return {value:v}});await index(value)}
 return {date,rows:B.rows.length,net:B.rows.reduce((n,r)=>n+r.net,0)}
}
export async function office(){
 const L=[];for(const d of ((await read(SETTLES)).value?.dates||[]).slice(-26).reverse())L.push((await read(batchKey(d))).value)
 const next=await ripeRows(),sites=(await read(SHOPS)).value?.sites||{},totals=[]
 for(const [site,x] of Object.entries(sites)){const shop=await shopDoc(site);let g=0,c=0,f=0,n=0;for(const m of (shop.months||[]).slice(-14))for(const r of await rows(site,m))if(r.paid){g+=r.total-r.refunded;if(r.b)c+=r.total-r.refunded;f+=r.fee.fee;n++}totals.push({site,shop:x.shop,orders:n,gross:g,bank:c,fee:f,account:!!shop.account,at:x.at})}
 return {batches:L,next,totals:totals.sort((a,b)=>b.gross-a.gross),config:await config(),mode:payMode()}
}
export async function payout(b){
 await change(v=>{const r=v?.rows.find(r=>r.site===b.site);check(r,'정산 내역을 찾을 수 없습니다.',404);check(r.state!=='지급 완료','이미 지급 완료로 표시했습니다.',409);if(b.account===true)return {value:v};check(r.account?.no,'정산 계좌가 없습니다.',409);r.state='지급 완료';r.paidAt=now();r.memo=text(b.memo,60);return {value:v}},batchKey(text(b.date,10)));return office()
}
export async function refreshAccounts(date){const B=(await read(batchKey(date))).value;if(!B)return;for(const r of B.rows)if(!r.account){const a=(await shopDoc(r.site)).account;if(a)await change(v=>{const x=v.rows.find(y=>y.site===r.site);x.account=a;x.state='지급 대기';return {value:v}},batchKey(date))}}

// ---- 매일 아침: 기한이 지난 주문을 확정하고, 결제하지 않은 주문의 개인정보를 지우고, 금요일이면 정산을 마감한다
export async function daily(at=Date.now()){
 const d=kday(at),out={closed:0,wiped:0},sites=(await read(SHOPS)).value?.sites||{}
 for(const site of Object.keys(sites)){
  const shop=await shopDoc(site)
  for(const m of (shop.months||[]).slice(-14))for(const r of await rows(site,m)){
   if(r.closeAt&&r.closeAt<=d&&!r.claim&&['paid','ready','sent','done'].includes(r.state)){const {value}=await edit(r.id,v=>{if(v.closeAt&&v.closeAt<=d&&!v.claim&&['paid','ready','sent','done'].includes(v.state)){v.state='closed';v.closed=now();delete v.closeAt;note(v,'자동','기한이 지나 구매 확정')}return {value:v}});await index(value);out.closed++}
   if(r.state==='bank'&&r.until<d){const {value,hit}=await edit(r.id,v=>{if(v.state!=='bank')return {value:v};v.state='cancelled';v.lapsed=1;note(v,'자동','입금 기한이 지나 취소');return {value:v,hit:1}});if(hit){await setShop(site,s=>release(s,value));await alert(value,'입금 기한이 지나 주문을 취소했습니다',value.bank.payer+' · '+won(value.total)+' · 이미 입금됐다면 주문에서 입금 확인을 눌러 주세요');out.lapsed=(out.lapsed||0)+1}await index(value)}
   const age=at-Date.parse(r.at);if(!r.paid&&(r.state==='wait'&&age>2*86400000||age>90*86400000)){const o=await get(r.id).catch(()=>null);if(o?.paying)continue;await change(()=>({value:{gone:now()}}),orderKey(r.id));await change(v=>{delete v.rows[r.id];return {value:v}},monthKey(site,m));out.wiped++}
  }
 }
 const dates=(await read(SETTLES)).value?.dates||[];for(const x of dates.slice(-3))await refreshAccounts(x)
 if(isFriday(d))out.settle=await closeWeek(d)
 return out
}
export {isFar,METHOD}
