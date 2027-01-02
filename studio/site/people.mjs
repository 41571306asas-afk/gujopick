// 총관리자가 고객별 홈페이지, 문의, 주문, 매출을 보는 자리. 파트너로 정하는 일 말고는 읽기만 한다. 고객이 쓰는 처리기에 정해진 읽기 작업만 넘기므로 여기서 고객 자료가 바뀌지 않는다.
// 손님 이름과 연락처가 들어 있는 문의와 주문은 누를 때만 읽고, 언제 열어 보았는지 기록을 남긴다.
import {read,change,preview} from '../database.mjs'
import {qa,expired} from '../ops.mjs'
import {bookingRows} from '../booking.mjs'
import {shopDoc,rows as orderRows,get as orderOf,forSeller,board} from '../../shop/orders.mjs'
import {month} from '../../shop/fees.mjs'
import {desk,dueWays} from '../../shop/desk.mjs'
import {people as buyers} from '../../shop/members.mjs'
import {ready} from '../../shop/payout.mjs'
import {check,digest} from '../workflow.mjs'
import {live} from '../trial.mjs'
import {siteAction,card,docId} from './store.mjs'
import {bells} from './alerts.mjs'
import {partnerIds,setPartner} from './partners.mjs'
import {HITS,today} from './extra.mjs'
import {started,tierOf,hostName} from './plans.mjs'
const must=(ok,m,c=404)=>check(ok,m,c),SEE=['open','version','stats','qr']
const key=uid=>digest('person|'+uid).slice(0,20)
const service=(s,o)=>o.order?s.orders.find(x=>x.kind==='service'&&x.receipt===o.order):null
const left=(s,o)=>!!service(s,o)?.privacy // 정정이나 탈퇴를 요청한 고객의 화면은 열지 않는다
const step=(s,o)=>{const v=service(s,o);return !v?'draft':v.paid?'paid':live(v)?'free':v.status==='입금 대기'?'wait':v.trial?.start?'end':'draft'}
const all=s=>s.orders.filter(o=>o.kind==='site'&&!o.expired&&!o.wiped)
function group(s,me){
 const by=new Map();for(const o of all(s)){const k=key(o.uid),p=by.get(k)||{key:k,email:o.email||'',me:o.uid===me,shops:[],count:{},first:o.date,last:'',n:0};p.n++;if(o.shop&&!p.shops.includes(o.shop))p.shops.push(o.shop);const t=step(s,o);p.count[t]=(p.count[t]||0)+1;if(o.date<p.first)p.first=o.date;if((o.touched||o.date)>p.last)p.last=o.touched||o.date;p.email||=o.email||'';by.set(k,p)}
 return [...by.values()].sort((a,b)=>a.last<b.last?1:-1)
}
const day90=()=>Date.now()-90*86400000,when=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?v:null
// 고객이 구조픽에 낸 돈: 제작비, 월 관리, 메뉴 사진. 돌려준 돈은 빼기로 적는다. 운영에서는 시험 주문을 뺀다.
export function moneyOf(s,uid){
 const mine=o=>o.uid===uid&&counted(o),rows=[],plans=[];let wait=0,photo=0
 const put=(at,what,shop,won,how='')=>rows.push({at:when(at),what,shop:shop||'',won,how}),how=o=>o.card?'카드':'계좌이체'
 for(const o of s.orders.filter(o=>o.kind==='service'&&mine(o))){
  if(o.paid&&o.quote?.price)put(o.paid,o.service,o.shop,o.quote.price,how(o));else if(o.status==='입금 대기')wait+=o.quote?.price||0
  let back=0;for(const x of o.refundHistory||[]){back+=x.amount;put(x.date,o.service+' 환불',o.shop,-x.amount)}
  if((o.refund||0)>back)put(null,o.service+' 환불',o.shop,back-o.refund)
  for(const b of o.plan?.bills||[]){const w=b.tier?hostName(b.tier):'월 관리';put(b.date,w,o.shop,b.price,how(b));for(const x of b.refunds||[])put(x.date,w+' 환불',o.shop,-x.amount)}
  if(started(o)&&o.status!=='취소됨')plans.push({name:o.plan.tier?hostName(tierOf(o)):'월 관리',shop:o.shop||'',price:o.plan.price,end:o.plan.end,stop:!!o.plan.stop,auto:!!o.plan.auto?.on})
 }
 for(const o of s.creditOrders.filter(mine)){
  if(o.paid)put(o.paidAt,'메뉴 사진 '+o.plan,'',o.price,o.card?'카드':o.method||'계좌이체');else if(o.status==='입금 대기'){wait+=o.price;photo+=o.price}
  for(const a of s.audit)if(a.op==='transfer'&&a.receipt===o.receipt)put(a.date,'메뉴 사진 환불','',-a.amount)
 }
 rows.sort((a,b)=>(a.at||'')<(b.at||'')?1:-1)
 const month=today().slice(0,7);return {rows,plans,wait,photo,all:rows.reduce((n,x)=>n+x.won,0),month:rows.filter(x=>x.at&&today(Date.parse(x.at)).startsWith(month)).reduce((n,x)=>n+x.won,0)}
}
// 고객 홈페이지에서 들어온 주문(shop/orders.mjs). 결제창만 열었다 닫은 주문(wait)은 세지 않는다. 금액은 주문한 달에 묶고, 판매자 화면과 같은 값을 쓴다.
const counted=o=>!!preview||!qa(o)
async function orders(s,list){
 const out=[];for(const o of list){if(!o.order||!counted(service(s,o)||o))continue;const shop=await shopDoc(o.receipt);for(const m of (shop.months||[]).slice(-24))for(const r of await orderRows(o.receipt,m))if(r.state!=='wait'){const {p,u,...x}=r;out.push({...x,site:o.receipt,shop:o.shop||''})}}
 return out.sort((a,b)=>a.at<b.at?1:-1)
}
function sales(L){
 const paid=L.filter(r=>r.paid),sum=(L,f)=>L.reduce((n,r)=>n+f(r),0),cut=L=>({gross:sum(L,r=>r.total),refunds:sum(L,r=>r.refunded),fee:sum(L,r=>r.fee.fee),vat:sum(L,r=>r.fee.vat),pg:sum(L,r=>r.fee.pg),due:sum(L,r=>r.b?r.total-r.refunded+r.fee.due:r.fee.due),bank:sum(L,r=>r.b?r.total-r.refunded:0)}),months={}
 for(const r of paid)(months[month(r.at)]??=[]).push(r)
 return {total:{orders:L.filter(r=>r.state!=='cancelled'||r.paid).length,todo:L.filter(r=>['paid','asked','bank'].includes(r.state)||r.claim).length,asked:L.filter(r=>['asked','bank'].includes(r.state)).length,claims:L.filter(r=>r.claim).length,paid:paid.length,...cut(paid),out:sum(paid,r=>r.out||0)},months:Object.keys(months).sort().reverse().map(m=>({month:m,...cut(months[m])}))}
}
const books=async(s,uid)=>(await Promise.all(s.orders.filter(o=>o.kind==='service'&&o.uid===uid&&o.receipt?.startsWith('PJ-')&&counted(o)).map(async o=>(await bookingRows(o.receipt)).map(r=>({...r,shop:o.shop||''}))))).flat().sort((a,b)=>b.created-a.created)
// 같은 자료를 한 시간 안에 다시 열면 한 번만 적는다.
async function note(s,u,id,what){
 const hour=Date.now()-3600000,same=x=>x.op==='see'&&x.id===id&&x.what===what&&x.uid===u.id&&Date.parse(x.date)>hour
 if(!s.audit.some(same))await change(s=>{s.audit.push({op:'see',id,...(what?{what}:{}),uid:u.id,date:new Date().toISOString()});return {}})
}
// 최근 7일과 30일의 횟수. 손님을 알아볼 수 있는 값은 없다.
async function counts(id){
 const H=(await read(docId('hits',id))).value?.days||{},R=(await read(docId('leads',id))).value?.rows||[],sum=(n,f)=>{let t=0;for(let i=0;i<n;i++){const d=today(Date.now()-i*86400000);t+=f(d)}return t}
 const v=d=>(H[d]?.v||0)+(H[d]?.q||0),c=d=>H[d]?.c||0,l=d=>R.filter(x=>today(Date.parse(x.at))===d).length
 return {v7:sum(7,v),v30:sum(30,v),c30:sum(30,c),l30:sum(30,l),fresh:R.filter(x=>x.status==='신규').length}
}
export async function peopleAction(u,b){
 must(u?.role==='owner','대표 전용입니다.',403)
 const act=String(b.action).slice(4),s=(await read()).value
 if(act==='list'){
  // 주문이 한 번이라도 있던 홈페이지만 읽는다
  const had=(await read(docId('shops','all'))).value?.sites||{},now=month(new Date().toISOString()),uids=new Map(all(s).map(o=>[key(o.uid),o.uid])),sold=new Map()
  for(const r of await orders(s,all(s).filter(o=>had[o.receipt])))if(r.paid){const k=key(all(s).find(o=>o.receipt===r.site).uid),x=sold.get(k)||{all:0,month:0},n=r.total-r.refunded;x.all+=n;if(month(r.at)===now)x.month+=n;sold.set(k,x)}
  const mates=await partnerIds()
  return {people:group(s,u.id).map(p=>{const m=moneyOf(s,uids.get(p.key));return {...p,partner:mates.has(uids.get(p.key)),fee:{all:m.all,month:m.month,wait:m.wait,photo:m.photo},sold:sold.get(p.key)||{all:0,month:0}}})}
 }
 // 검색 성적표를 적을 때 쓰는 한 달 횟수. 방문과 문의는 90일치만 남으므로 그보다 오래된 날이 끼면 whole 이 거짓이다. 손님을 알아볼 수 있는 값은 없다
 if(act==='month'){
  const m=String(b.month||''),now=today();must(/^20\d\d-(0[1-9]|1[0-2])$/.test(m)&&m<=now.slice(0,7),'달을 확인하세요.',400)
  const end=new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).getUTCDate(),days=Array.from({length:end},(_,i)=>m+'-'+String(i+1).padStart(2,'0')).filter(d=>d<=now)
  const mine=all(s).filter(o=>o.uid===String(b.uid||'')&&service(s,o)&&!left(s,o)).sort((x,y)=>(x.touched||x.date)<(y.touched||y.date)?1:-1).slice(0,20)
  return {month:m,whole:days[0]>today(Date.now()-89*86400000),sites:await Promise.all(mine.map(async o=>{
   const H=(await read(docId('hits',o.receipt))).value?.days||{},R=(await read(docId('leads',o.receipt))).value?.rows||[]
   return {id:o.receipt,shop:o.shop||'',visits:days.reduce((n,d)=>n+(H[d]?.v||0)+(H[d]?.q||0),0),asks:R.filter(x=>today(Date.parse(x.at)).startsWith(m)).length}
  }))}
 }
 if(act==='person'){
  const p=group(s,u.id).find(p=>p.key===b.key);must(p,'고객을 찾을 수 없습니다.')
  const uid=all(s).find(o=>key(o.uid)===p.key).uid,rows=all(s).filter(o=>o.uid===uid).sort((a,b)=>(a.touched||a.date)<(b.touched||b.date)?1:-1).slice(0,40)
  const [L,book]=await Promise.all([orders(s,rows),books(s,uid)]),B=x=>{const r=book.filter(r=>x.includes(r.status));return {n:r.length,won:r.reduce((n,r)=>n+r.amount,0)}},ids=new Set([p.key,...rows.map(o=>o.receipt)])
  return {person:{...p,bells:await bells(uid),partner:(await partnerIds()).has(uid)},fee:moneyOf(s,uid),shop:sales(L),book:{wait:B(['requested']),on:B(['confirmed']),done:B(['completed']),off:B(['cancelled'])},
   logs:s.audit.filter(x=>x.op==='see'&&ids.has(x.id)).slice(-12).reverse().map(x=>({at:x.date,what:x.what||'site',shop:rows.find(o=>o.receipt===x.id)?.shop||''})),sites:await Promise.all(rows.map(async o=>({...card(s,o),step:step(s,o),shut:left(s,o),n:await counts(o.receipt)})))}
 }
 // 파트너로 정하거나 거둔다. 거두어도 이미 넘긴 홈페이지와 사장님 계정은 그대로다.
 if(act==='partner'){
  const o=all(s).find(o=>key(o.uid)===b.key);must(o,'고객을 찾을 수 없습니다.');must(typeof b.on==='boolean','켤지 끌지 정해 주세요.',400)
  if(typeof b.sync==='function')await b.sync(o.uid,b.on);await setPartner(o.uid,b.on,u.id);await change(s=>{s.audit.push({op:'partner',id:b.key,on:b.on,uid:u.id,date:new Date().toISOString()});return {}});return {partner:b.on}
 }
 // 손님 문의. 고객이 보는 문의함과 같은 내용이고, 처리 상태는 고객만 바꾼다. 90일이 지난 문의는 보여 주지 않는다.
 if(act==='leads'){
  const mine=all(s).filter(o=>b.id?o.receipt===b.id:key(o.uid)===b.key);must(mine.length,'고객을 찾을 수 없습니다.');const open=mine.filter(o=>!left(s,o));must(open.length,'개인정보 처리를 요청한 고객이라 문의를 열 수 없습니다.',409)
  const rows=(await Promise.all(open.map(async o=>((await read(docId('leads',o.receipt))).value?.rows||[]).filter(x=>Date.parse(x.at)>=day90()).map(x=>({...x,shop:o.shop||'',site:o.receipt}))))).flat().sort((a,b)=>a.at<b.at?1:-1)
  for(const o of open)if(rows.some(r=>r.site===o.receipt))await note(s,u,o.receipt,'leads')
  return {rows}
 }
 // 주문과 예약 내역. 받는 주소는 싣지 않는다.
 if(act==='trade'){
  const mine=all(s).filter(o=>key(o.uid)===b.key);must(mine.length,'고객을 찾을 수 없습니다.')
  const [L,book]=await Promise.all([orders(s,mine),books(s,mine[0].uid)])
  if(L.length||book.length)await note(s,u,b.key,'trade')
  return {orders:L.slice(0,300).map(({fee,...r})=>r),books:book.slice(0,300)}
 }
 // 주문 한 건. 손님 연락처, 취소를 요청한 이유, 처리 기록까지 보고 처리는 하지 않는다. 받는 주소는 주문 관리 화면에서만 본다.
 if(act==='order'){
  const o=await orderOf(b.id),site=all(s).find(x=>x.receipt===o.site);must(site,'주문을 찾을 수 없습니다.');await note(s,u,key(site.uid),'trade')
  const {to,shippers,url,can,...r}=forSeller(o);return {...r,receiver:to?.n||'',claim:o.claim||null}
 }
 // 고객(사장님)이 로그인하면 보는 화면 그대로: 내 홈페이지 목록, 주문 관리와 정산, 주문 한 건. 읽기만 한다.
 if(act==='home'){
  const mine=all(s).filter(o=>key(o.uid)===b.key);must(mine.length,'고객을 찾을 수 없습니다.');must(mine.some(o=>!left(s,o)),'개인정보 처리를 요청한 고객이라 화면을 열 수 없습니다.',409);const uid=mine[0].uid
  const shut=new Set(mine.filter(o=>left(s,o)).map(o=>o.receipt)),{sites}=await siteAction({id:uid,role:'customer',email:''},{action:'site.list'});await note(s,u,b.key,'home')
  return {who:b.key,email:mine[0].email||'',sites:sites.filter(x=>!shut.has(x.id))}
 }
 if(['board','sale','desk','people'].includes(act)){
  const o=act==='sale'?await orderOf(b.order):null,site=all(s).find(x=>x.receipt===b.id&&(!o||o.site===x.receipt));must(site,'홈페이지를 찾을 수 없습니다.');must(!left(s,site),'개인정보 처리를 요청한 고객이라 화면을 열 수 없습니다.',409);await note(s,u,key(site.uid),'trade')
  if(o)return forSeller(o)
  // 고객 홈페이지에 가입한 손님의 이름과 연락처는 대표에게도 주지 않고 몇 명인지만 알린다
  if(act==='people'){const L=await buyers(site.receipt),buy=L.filter(x=>x.c);return {n:{m:L.filter(x=>x.k==='M').length,buy:buy.length,again:buy.filter(x=>x.c>1).length}}}
  if(act==='desk'){const x={...await desk(s,site),hub:ready()},pay=await dueWays(x.dues);return {...x,...(pay?{pay}:{}),allow:(await shopDoc(site.receipt)).phone?.allow===true,who:key(site.uid),email:site.email||''}}
  const svc=service(s,site),who={who:key(site.uid),email:site.email||''};return !svc||expired(svc)?{none:true,shop:site.shop||'',...who}:await (async()=>{const B=await board(svc,b.month);return {...B,rows:B.rows.map(({p,u,...r})=>r),hub:ready(),...who}})()
 }
 if(act==='see'){
  const o=all(s).find(o=>o.receipt===b.id);must(o,'홈페이지를 찾을 수 없습니다.');must(!left(s,o),'개인정보 처리를 요청한 고객이라 화면을 열 수 없습니다.',409);must(SEE.includes(b.do),'보기 전용이라 바꿀 수 없습니다.',403)
  const r=await siteAction({id:o.uid,role:'customer',email:''},{action:'site.'+b.do,id:o.receipt,...(b.v!==undefined?{v:b.v}:{})})
  if(b.do!=='open')return r
  await note(s,u,o.receipt)
  return {...r,who:key(o.uid),email:o.email||'',bells:await bells(o.uid)}
 }
 must(false,'지원하지 않는 작업입니다.',400)
}
