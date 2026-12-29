// 총관리자가 고객별 홈페이지, 문의, 주문, 매출을 보는 자리. 읽기만 한다. 고객이 쓰는 처리기에 정해진 읽기 작업만 넘기므로 여기서 고객 자료가 바뀌지 않는다.
// 손님 이름과 연락처가 들어 있는 문의와 주문은 누를 때만 읽고, 언제 열어 보았는지 기록을 남긴다.
import {getVercelOidcToken} from '@vercel/oidc'
import {read,change,preview} from '../database.mjs'
import {qa} from '../ops.mjs'
import {bookingRows} from '../booking.mjs'
import {check,digest} from '../workflow.mjs'
import {live} from '../trial.mjs'
import {siteAction,card,docId} from './store.mjs'
import {bells} from './alerts.mjs'
import {HITS,today} from './extra.mjs'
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
 const mine=o=>o.uid===uid&&(!!preview||!qa(o)),rows=[],plans=[];let wait=0
 const put=(at,what,shop,won,how='')=>rows.push({at:when(at),what,shop:shop||'',won,how}),how=o=>o.card?'카드':'계좌이체'
 for(const o of s.orders.filter(o=>o.kind==='service'&&mine(o))){
  if(o.paid&&o.quote?.price)put(o.paid,o.service,o.shop,o.quote.price,how(o));else if(o.status==='입금 대기')wait+=o.quote?.price||0
  let back=0;for(const x of o.refundHistory||[]){back+=x.amount;put(x.date,o.service+' 환불',o.shop,-x.amount)}
  if((o.refund||0)>back)put(null,o.service+' 환불',o.shop,back-o.refund)
  for(const b of o.plan?.bills||[]){put(b.date,'월 관리',o.shop,b.price,how(b));for(const x of b.refunds||[])put(x.date,'월 관리 환불',o.shop,-x.amount)}
  if(o.plan&&o.status!=='취소됨')plans.push({shop:o.shop||'',price:o.plan.price,end:o.plan.end,stop:!!o.plan.stop,auto:!!o.plan.auto?.on})
 }
 for(const o of s.creditOrders.filter(mine)){
  if(o.paid)put(o.paidAt,'메뉴 사진 '+o.plan,'',o.price,o.card?'카드':o.method||'계좌이체');else if(o.status==='입금 대기')wait+=o.price
  for(const a of s.audit)if(a.op==='transfer'&&a.receipt===o.receipt)put(a.date,'메뉴 사진 환불','',-a.amount)
 }
 rows.sort((a,b)=>(a.at||'')<(b.at||'')?1:-1)
 const month=today().slice(0,7);return {rows,plans,wait,all:rows.reduce((n,x)=>n+x.won,0),month:rows.filter(x=>x.at&&today(Date.parse(x.at)).startsWith(month)).reduce((n,x)=>n+x.won,0)}
}
// 고객 쇼핑몰과 구조픽 ME의 주문 장부는 다른 저장소에 있다. 대표의 로그인으로만 물어보고, 연결되지 않으면 null 을 준다(화면에는 0원이 아니라 불러오지 못했다고 적는다).
let shopSource=async(sid,member)=>{
 if(process.env.VERCEL_ENV!=='production'||!sid)return null
 const r=await fetch('https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gp-checkout',{method:'POST',headers:{Authorization:'Bearer '+await getVercelOidcToken(),'Content-Type':'application/json'},body:JSON.stringify({sid,p:{op:'list',member}}),signal:AbortSignal.timeout(12000),redirect:'error'})
 return r.ok?await r.json():null
}
export const useShopSource=f=>shopSource=f // 시험에서만 쓴다
const shopData=async(sid,member)=>{try{const d=await shopSource(sid,member);return d?.watch===true?d:null}catch{return null}}
const books=async(s,uid)=>(await Promise.all(s.orders.filter(o=>o.kind==='service'&&o.uid===uid&&o.receipt?.startsWith('PJ-')&&(!!preview||!qa(o))).map(async o=>(await bookingRows(o.receipt)).map(r=>({...r,shop:o.shop||''}))))).flat().sort((a,b)=>b.created-a.created)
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
export async function peopleAction(u,b,sid=''){
 must(u?.role==='owner','대표 전용입니다.',403)
 const act=String(b.action).slice(4),s=(await read()).value
 if(act==='list'){
  const shop=await shopData(sid,'all'),by=new Map(shop?.rows.map(r=>[key(r.who),r])),uids=new Map(all(s).map(o=>[key(o.uid),o.uid]))
  return {people:group(s,u.id).map(p=>{const m=moneyOf(s,uids.get(p.key)),x=by.get(p.key);return {...p,fee:{all:m.all,month:m.month,wait:m.wait},sold:shop?{all:x?.all||0,month:x?.month||0}:null}})}
 }
 if(act==='person'){
  const p=group(s,u.id).find(p=>p.key===b.key);must(p,'고객을 찾을 수 없습니다.')
  const uid=all(s).find(o=>key(o.uid)===p.key).uid,rows=all(s).filter(o=>o.uid===uid).sort((a,b)=>(a.touched||a.date)<(b.touched||b.date)?1:-1).slice(0,40)
  const [shop,book]=await Promise.all([shopData(sid,uid),books(s,uid)]),B=x=>{const r=book.filter(r=>x.includes(r.status));return {n:r.length,won:r.reduce((n,r)=>n+r.amount,0)}},ids=new Set([p.key,...rows.map(o=>o.receipt)])
  return {person:{...p,bells:await bells(uid)},fee:moneyOf(s,uid),shop:shop&&{total:shop.total,months:shop.months,items:shop.items,me:shop.me,payouts:shop.payouts},book:{wait:B(['requested']),on:B(['confirmed']),done:B(['completed']),off:B(['cancelled'])},
   logs:s.audit.filter(x=>x.op==='see'&&ids.has(x.id)).slice(-12).reverse().map(x=>({at:x.date,what:x.what||'site',shop:rows.find(o=>o.receipt===x.id)?.shop||''})),sites:await Promise.all(rows.map(async o=>({...card(s,o),step:step(s,o),shut:left(s,o),n:await counts(o.receipt)})))}
 }
 // 손님 문의. 고객이 보는 문의함과 같은 내용이고, 처리 상태는 고객만 바꾼다. 90일이 지난 문의는 보여 주지 않는다.
 if(act==='leads'){
  const mine=all(s).filter(o=>b.id?o.receipt===b.id:key(o.uid)===b.key);must(mine.length,'고객을 찾을 수 없습니다.');const open=mine.filter(o=>!left(s,o));must(open.length,'개인정보 처리를 요청한 고객이라 문의를 열 수 없습니다.',409)
  const rows=(await Promise.all(open.map(async o=>((await read(docId('leads',o.receipt))).value?.rows||[]).filter(x=>Date.parse(x.at)>=day90()).map(x=>({...x,shop:o.shop||'',site:o.receipt}))))).flat().sort((a,b)=>a.at<b.at?1:-1)
  for(const o of open)if(rows.some(r=>r.site===o.receipt))await note(s,u,o.receipt,'leads')
  return {rows}
 }
 // 주문과 예약 내역. 구매자 배송지는 가져오지 않는다.
 if(act==='trade'){
  const uid=all(s).find(o=>key(o.uid)===b.key)?.uid;must(uid,'고객을 찾을 수 없습니다.')
  const [shop,book]=await Promise.all([shopData(sid,uid),books(s,uid)]),names=new Map(s.orders.filter(o=>o.uid===uid).map(o=>[o.receipt,o.shop||'']))
  if(shop?.orders.length||book.length)await note(s,u,b.key,'trade')
  return {orders:shop&&shop.orders.map(o=>({...o,shop:o.channel==='me'?'구조픽 ME':names.get(o.place)||''})),books:book.slice(0,300)}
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
