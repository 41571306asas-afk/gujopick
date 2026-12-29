// 결제 한 건의 진행: ready → approving → paid(또는 failed, unknown). 한 건은 문서 한 줄이고, 줄 번호(rev)로 동시에 두 번 진행되는 것을 막는다.
import {randomUUID} from 'node:crypto'
import {read,change} from '../studio/database.mjs'
import {check,digest} from '../studio/workflow.mjs'
import {day} from '../studio/cycles.mjs'
import * as payple from './payple.mjs'
import * as ledger from './ledger.mjs'
import * as shop from '../shop/orders.mjs'
export const oidOk=v=>/^GP[CMS][A-Z0-9]{20,30}$/.test(String(v||''))
const key=oid=>'doc-'+digest('pay|'+oid),cardKey=order=>'doc-'+digest('paycard|'+order)
const now=()=>new Date().toISOString(),state=async()=>(await read()).value
export const attempt=async oid=>{const v=(await read(key(oid))).value;return v?.oid?v:null}
const mark=(oid,fn)=>change(v=>{check(v,'결제 기록이 없습니다.',404);return fn(v)||{}},key(oid))
export const memberNo=uid=>BigInt('0x'+digest('payer|'+uid).slice(0,14)).toString()
// 결과를 적는 곳. 구조픽 주문은 ledger.mjs, 고객 홈페이지에서 들어온 주문(GPS)은 shop/orders.mjs 이다.
const book=p=>p.type==='shop'?shop.book(p):p.type==='due'?shop.dueBook(p):{lock:()=>change(s=>ledger.lock(s,p)),unlock:()=>change(s=>ledger.unlock(s,p)),settle:()=>change(s=>ledger.settle(s,p)),refund:r=>change(s=>ledger.refund(s,p,r)),warn:m=>change(s=>ledger.warn(s,p,m))}
const log=(what,e)=>console.warn('pay',what,String(e?.message||e).slice(0,80))

export async function begin(u,id,what){
 check(payple.mode()!=='off','카드 결제는 아직 준비 중입니다.',409)
 let s=await state(),t=ledger.locate(s,id)
 check(t&&t.o.uid===u.id&&u.role==='customer','주문을 확인하세요.',403)
 if(t.o.paying){await resolve(t.o.paying.oid).catch(e=>log('resolve',e));s=await state();t=ledger.locate(s,id);check(t&&!t.o.paying,'앞서 진행한 결제를 확인하고 있습니다. 잠시 후 다시 확인하세요.',409)}
 const p={oid:'GPC'+randomUUID().replaceAll('-','').slice(0,26).toUpperCase(),order:id,uid:u.id,email:u.email,at:now(),state:'ready'}
 if(what==='card'){
  check(t.type==='order'&&t.o.plan&&t.o.paid&&!['환불 검토','취소됨'].includes(t.o.status),'월 관리 내역을 확인하세요.',409)
  Object.assign(p,{type:'card',amount:ledger.charge(t.o),goods:'구조픽 '+ledger.monthly(t.o)+' 자동결제'})
 }else{
  check(ledger.payable(t),'결제할 수 있는 상태가 아닙니다. 새로고침 후 확인하세요.',409)
  Object.assign(p,{type:t.type,amount:t.price,goods:t.goods})
 }
 // 결제창을 끝없이 만들지 못하게 주문마다 하루 40번까지
 await change(s=>{const o=ledger.locate(s,id)?.o,d=day();check(o);if(o.tries?.day!==d)o.tries={day:d,n:0};check(o.tries.n<40,'시도 횟수가 많습니다. 내일 다시 시도하거나 문의해 주세요.',429);o.tries.n++;return {}})
 await change(v=>{check(!v);return {value:p}},key(p.oid))
 return p
}
// 고객 홈페이지 주문. 손님은 로그인하지 않으므로 주문 문서와 주문 열쇠로 확인한 뒤에 부른다(api/shop.js).
export async function beginShop(o,method,token){
 check(payple.mode()!=='off','카드 결제는 아직 준비 중입니다.',409)
 if(o.paying){await resolve(o.paying.oid).catch(e=>log('resolve',e));o=await shop.get(o.id);check(!o.paying,'앞서 진행한 결제를 확인하고 있습니다. 잠시 후 다시 확인하세요.',409)}
 check(['wait','asked'].includes(o.state),'결제할 수 있는 상태가 아닙니다. 새로고침 후 확인하세요.',409)
 const p={oid:'GPS'+randomUUID().replaceAll('-','').slice(0,26).toUpperCase(),order:o.id,uid:o.uid,at:now(),state:'ready',type:'shop',amount:o.total,method,token,payer:'shop|'+o.buyer.p,goods:(o.seller.name+' '+(o.lines[0]?.n||'')+(o.lines.length>1?' 외 '+(o.lines.length-1)+'건':'')).replace(/[^0-9A-Za-z가-힣 ]/g,' ').replace(/\s+/g,' ').trim().slice(0,40)}
 await change(v=>{check(!v);return {value:p}},key(p.oid));return p
}
// 고객사가 구조픽에 내는 밀린 수수료. 청구서 번호와 금액은 서버 기록(shop/orders.mjs)에서 읽는다
export async function beginDue(site,uid,email,id){
 check(payple.mode()!=='off','카드 결제는 아직 준비 중입니다. 계좌로 보내 주세요.',409)
 let x=await shop.dueOf(site,id);if(x.state==='paying'){await resolve(x.oid).catch(e=>log('resolve',e));x=await shop.dueOf(site,id);check(x.state!=='paying','앞서 진행한 결제를 확인하고 있습니다. 잠시 후 다시 확인하세요.',409)}
 check(x.state==='unpaid','이미 낸 수수료입니다. 새로고침해 주세요.',409)
 const p={oid:'GPC'+randomUUID().replaceAll('-','').slice(0,26).toUpperCase(),order:id,site,uid,email,at:now(),state:'ready',type:'due',amount:x.won,goods:'구조픽 판매 수수료'}
 await change(v=>{check(!v);return {value:p}},key(p.oid));return p
}
// 결제창이 돌려준 값. 금액과 주문을 서버 기록과 대조하고, 잠근 뒤에만 승인을 요청한다.
export async function back(oid,f){
 const p=await attempt(oid);check(p,'결제 기록이 없습니다.',404)
 if(p.state!=='ready')return p
 if(f.PCD_PAY_RST!=='success'){await mark(oid,v=>{if(v.state==='ready'){v.state='failed';v.closed=f.PCD_PAY_RST==='close';v.msg=String(f.PCD_PAY_MSG||'').slice(0,120);v.code=String(f.PCD_PAY_CODE||'').slice(0,20)}});return attempt(oid)}
 if(p.type==='card')return register(p,f)
 await mark(oid,v=>{
  check(v.state==='ready'&&Date.now()-Date.parse(v.at)<3600000,'결제 시간이 지났습니다. 다시 결제해 주세요.',409)
  check(f.PCD_PAY_OID===oid&&Number(f.PCD_PAY_TOTAL)===v.amount&&f.PCD_AUTH_KEY&&f.PCD_PAY_REQKEY,'결제 금액이 주문과 다릅니다. 결제하지 않았습니다.',409)
  v.state='approving';v.tried=now()
 })
 try{await book(p).lock()}catch(e){await fail(oid,{code:'LOCK',msg:e.status?e.message:'주문을 확인하지 못했습니다.'});throw e}
 return approve(oid,()=>payple.confirm(String(f.PCD_AUTH_KEY),String(f.PCD_PAY_REQKEY)))
}
async function approve(oid,call){
 const p=await attempt(oid);let r
 try{r=await call()}catch(e){log('unknown',e);await mark(oid,v=>{if(v.state==='approving')v.state='unknown'});return resolve(oid)}
 if(!r.ok)return fail(oid,r)
 if(r.oid!==oid||r.total!==p.amount){await mark(oid,v=>{v.state='unknown'});return resolve(oid)}
 return finish(oid,r)
}
async function fail(oid,r){
 // 페이플에 연결조차 못 한 월 결제는 횟수에 넣지 않고 다음 날 같은 주문번호로 다시 한다
 const b=await attempt(oid);if(b?.type==='bill'&&/^AUTH/.test(r.code)){await change(()=>({value:{gone:now()}}),key(oid));await change(s=>ledger.unlock(s,b));return {...b,state:'failed',msg:r.msg}}
 await mark(oid,v=>{if(['ready','approving','unknown'].includes(v.state)){v.state='failed';v.code=r.code;v.msg=r.msg}})
 const p=await attempt(oid)
 if(p.state==='failed')await (p.type==='bill'?change(s=>ledger.failed(s,p,r)):book(p).unlock(r))
 return p
}
// 돈이 빠져나간 것이 확인된 뒤. 주문에 적지 못하면(그사이 취소 등) 받은 돈을 바로 돌려준다.
async function finish(oid,r){
 await mark(oid,v=>{if(v.state!=='paid'){v.state='paid';v.paid={paidAt:r.paidAt,card:r.card,num:r.num,no:r.no,receipt:r.receipt};v.refunded=0;v.refunds=[]}})
 const p=await attempt(oid)
 if(p.applied)return p
 try{await book(p).settle()}catch(e){
  if(!e.status)throw e // 저장소 장애: 결제 기록은 남아 있고 다음 확인 때 다시 적는다
  log('give back',e);await mark(oid,v=>{v.orphan=e.message});await book(p).unlock()
  await orphan(oid);return attempt(oid)
 }
 await mark(oid,v=>{v.applied=true});return attempt(oid)
}
async function orphan(oid){
 const p=await attempt(oid),left=p.amount-(p.refunded||0)
 try{if(left>0)await giveBack(oid,left)}catch(e){log('give back failed',e);await book(p).warn('결제됐지만 주문에 반영하지 못했고 자동 취소도 되지 않았습니다. 페이플 관리자에서 취소해 주세요. '+oid)}
}
// 확실하지 않은 결제를 페이플 거래내역으로 확인한다. 알림, 화면 새로고침, 매일 아침 확인이 모두 여기로 온다.
export async function resolve(oid){
 const p=await attempt(oid);if(!p||p.type==='card')return p
 if(p.state==='paid'){if(!p.applied&&!p.orphan)await finish(oid,p.paid);return sync(oid)}
 const age=Date.now()-Date.parse(p.tried||p.at)
 if(p.state==='approving'&&age<60000)return p
 if(p.state==='ready'&&age<60000||p.state==='failed'&&!p.tried)return p
 const x=await payple.find(oid,p.at)
 if(x&&x.total===p.amount){
  await finish(oid,x);return sync(oid,x)
 }
 // 20분이 지나도 거래가 없으면 결제되지 않은 것으로 본다
 if(!x&&age>1200000&&['approving','unknown'].includes(p.state))return fail(oid,{code:'NONE',msg:'승인되지 않았습니다.'})
 return p
}
// 취소 금액을 페이플 기록에 맞춘다. 페이플 관리자에서 직접 취소한 건도 여기서 반영된다.
async function sync(oid,seen){
 let p=await attempt(oid);const x=seen||await payple.find(oid,p.paid.paidAt).catch(()=>null)
 if(x&&p.state==='paid'){
  await mark(oid,v=>{
   const gone=x.total-x.left,extra=gone-(v.refunded||0)
   if(extra>0){v.refunds.push({ref:'취소 '+oid+'-'+(v.refunds.length+1),amount:extra,at:now(),by:v.refunding?'refund':'payple'});v.refunded=gone;delete v.refunding}
   else if(v.refunding&&Date.now()-Date.parse(v.refunding.at)>600000)delete v.refunding
  })
 }
 p=await attempt(oid)
 if(p.state==='paid'&&p.applied)for(const r of p.refunds.filter(r=>!r.applied)){await book(p).refund(r);await mark(oid,v=>{const q=v.refunds.find(q=>q.ref===r.ref);if(q)q.applied=true})}
 return attempt(oid)
}
export async function giveBack(oid,amount){
 const p=await attempt(oid);check(p?.state==='paid','결제 기록을 확인하세요.',409)
 if(payple.mode()==='test')check(amount===p.amount,'페이플 테스트 환경에서는 전액 취소만 됩니다.',409)
 await mark(oid,v=>{check(!v.refunding,'앞선 취소를 확인하고 있습니다. 잠시 후 새로고침하세요.',409);check(Number.isSafeInteger(amount)&&amount>0&&amount<=v.amount-(v.refunded||0),'취소할 수 있는 금액을 확인하세요.',409);v.refunding={amount,at:now()}})
 let r
 try{r=await payple.cancel({oid,paidAt:p.paid.paidAt,amount})}catch(e){log('cancel unknown',e);r=null}
 if(r&&!r.ok&&r.code!=='PAYC0007'){await mark(oid,v=>{delete v.refunding});check(false,'카드 취소 실패 · '+(r.msg||r.code),409)}
 if(!r||!r.ok){const q=await sync(oid);check(!q.refunding,'취소 결과를 확인하고 있습니다. 잠시 후 새로고침하세요.',409);return q}
 await mark(oid,v=>{if(v.refunding){v.refunds.push({ref:'취소 '+oid+'-'+(v.refunds.length+1),amount,at:now(),by:'refund'});v.refunded=(v.refunded||0)+amount;delete v.refunding}})
 const q=await attempt(oid)
 if(q.applied)for(const x of q.refunds.filter(x=>!x.applied)){await book(q).refund(x);await mark(oid,v=>{const y=v.refunds.find(y=>y.ref===x.ref);if(y)y.applied=true})}
 return attempt(oid)
}
// 자동결제 카드. 빌링키는 이 문서에만 두고 주문이나 화면에는 카드사와 가린 번호만 적는다.
async function register(p,f){
 const payer=String(f.PCD_PAYER_ID||'');await mark(p.oid,v=>{check(v.state==='ready'&&Date.now()-Date.parse(v.at)<3600000&&payer.length>5&&payer.length<300,'카드를 등록하지 못했습니다. 다시 시도해 주세요.',409);v.state='approving';v.tried=now()})
 let m;try{m=await payple.member(payer)}catch{m={ok:false,msg:'카드 등록을 확인하지 못했습니다.'}}
 if(!m.ok){await mark(p.oid,v=>{v.state='failed';v.msg=m.msg});return attempt(p.oid)}
 const old=(await read(cardKey(p.order))).value
 await change(()=>({value:{payer,uid:p.uid,at:now()}}),cardKey(p.order))
 try{await change(s=>ledger.enroll(s,p,m))}catch(e){await change(()=>({value:{gone:now()}}),cardKey(p.order));await payple.drop(payer).catch(()=>{});await mark(p.oid,v=>{v.state='failed';v.msg=e.message});throw e}
 await mark(p.oid,v=>{v.state='done'})
 if(old?.payer&&old.payer!==payer)await payple.drop(old.payer).catch(e=>log('drop',e))
 await bill(p.order).catch(e=>log('first bill',e)) // 이미 종료일이 지났으면 바로 결제한다
 return attempt(p.oid)
}
export async function quit(id,uid){
 await change(s=>ledger.quit(s,id,uid));return forget(id)
}
async function forget(id){
 const {value}=await read(cardKey(id));if(!value?.payer)return {}
 await change(()=>({value:{gone:now()}}),cardKey(id));await payple.drop(value.payer).catch(e=>log('drop',e));return {}
}
export async function bill(id,today=day()){
 const o=ledger.locate(await state(),id)?.o,d=o&&ledger.due(o,today);if(!d)return null
 const c=(await read(cardKey(id))).value
 if(!c?.payer){await change(s=>ledger.quit(s,id,'','카드를 다시 등록해 주세요.'));return null}
 // 같은 달 같은 회차는 주문번호가 같아서 두 번 청구될 수 없다
 const p={...d,oid:'GPM'+digest([id,d.end,d.n,...(d.run?[d.run]:[]),...(d.swap?[d.swap]:[])].join('|')).slice(0,26).toUpperCase(),at:now(),tried:now(),day:today,state:'approving'}
 const old=await attempt(p.oid)
 if(old?.state==='failed'){await change(s=>ledger.failed(s,old,old));return old}
 if(old)return resolve(p.oid)
 await change(v=>{check(!v?.oid,'이미 결제하고 있습니다.',409);return {value:p}},key(p.oid))
 try{await change(s=>ledger.lock(s,p))}catch(e){await mark(p.oid,v=>{v.state='failed';v.msg=e.message});throw e}
 return approve(p.oid,()=>payple.charge({payer:c.payer,no:memberNo(p.uid),oid:p.oid,goods:p.goods,amount:p.amount,email:p.email}))
}
// 매일 아침: 확인이 덜 된 결제, 월 관리 결제, 어제와 오늘 거래 대조
export async function daily(){
 const out={checked:0,billed:0,failed:0,odd:[]},until=Date.now()+90000
 if(payple.mode()==='off')return out
 let s=await state()
 for(const o of [...s.orders,...s.creditOrders])if(o.paying&&Date.now()<until){await resolve(o.paying.oid).catch(e=>log('resolve',e));out.checked++}
 for(const oid of await shop.pending().catch(()=>[]))if(Date.now()<until){await resolve(oid).catch(e=>log('resolve',e));out.checked++}
 s=await state()
 for(const o of s.orders){
  if(o.plan?.auto?.on&&(o.plan.stop||o.status==='취소됨')){await change(s=>ledger.quit(s,o.receipt,'','갱신 중단'));await forget(o.receipt);continue}
  if(o.plan?.auto&&!o.plan.auto.on)await forget(o.receipt)
  if(!ledger.due(o)||Date.now()>until)continue
  const p=await bill(o.receipt).catch(e=>{log('bill',e);return null});if(p?.state==='paid')out.billed++;else out.failed++
 }
 const rows=await payple.history(Date.now()-2*86400000,Date.now()).catch(e=>{log('history',e);return null})
 for(const x of rows||[]){
  if(/^GPS/.test(x.oid))continue // 구조픽 ME 판매는 pay/market.mjs가 따로 대조한다
  const p=oidOk(x.oid)?await attempt(x.oid):null
  if(!p){out.odd.push(x.oid);continue}
  if(p.orphan&&(p.refunded||0)<p.amount&&x.left>0){await orphan(x.oid);continue}
  if(p.state!=='paid'||!p.applied&&!p.orphan||x.total-x.left!==(p.refunded||0))await resolve(x.oid).catch(e=>log('reconcile',e))
 }
 return out
}
