// 구조픽 ME 손님 결제, 환불, 판매자 금요일 입금. 돈의 계산은 모두 db/me-settle-20261230.sql이 하고, 여기서는 페이플과 순서대로 주고받기만 한다.
import {randomUUID} from 'node:crypto'
import {check} from '../studio/workflow.mjs'
import * as payple from './payple.mjs'
import * as hub from './hub.mjs'
import {work,user,push,slip,files} from './market-db.mjs'
import {fileOn,fileDrop} from '../studio/r2.mjs'
export const oidOk=v=>/^GPS[A-Z0-9]{26}$/.test(String(v||''))
const newOid=()=>'GPS'+randomUUID().replaceAll('-','').slice(0,26).toUpperCase()
const log=(what,e)=>console.warn('settle',what,String(e?.message||e).slice(0,100))
const won=n=>Number(n).toLocaleString('ko-KR')+'원'
const tell=(member,title,body,tab='sell')=>push(member,{title,body,tab}).catch(e=>log('push',e))
const fine=r=>{check(!r.error,r.error,409);return r}
export const attempt=async oid=>{const t=await work('try',{oid});return t.oid?t:null}

// ── 손님 결제
export async function begin(receipt){
 check(payple.mode()!=='off','카드 결제는 아직 준비 중이에요.',409)
 const t=fine(await work('open',{receipt,oid:newOid()}))
 if(t.checking){const p=await resolve(t.checking).catch(e=>{log('resolve',e)});check(false,p?.state==='paid'?'이미 결제한 주문이에요. 새로고침해 주세요.':'앞서 한 결제를 확인하고 있어요. 잠시 후 다시 봐 주세요.',409)}
 return t
}
export const topup=async sid=>{
 check(payple.mode()!=='off','카드 결제는 아직 준비 중이에요.',409)
 const t=await user('topup',sid,{oid:newOid()});return t.login?t:fine(t)
}
// 결제창이 돌려준 값. 금액은 서버 기록과 대조하고, 잠근 뒤에만 승인을 요청한다
export async function back(oid,f,number=false){
 const p=await attempt(oid);check(p,'결제 기록이 없어요.',404)
 if(p.state!=='ready')return p
 if(f.PCD_PAY_RST!=='success'){await work('mark',{oid,state:'failed',code:f.PCD_PAY_RST==='close'?'close':String(f.PCD_PAY_CODE||''),msg:String(f.PCD_PAY_MSG||'')});return attempt(oid)}
 if(f.PCD_PAY_OID!==oid||Number(f.PCD_PAY_TOTAL)!==p.amount||!f.PCD_AUTH_KEY||!f.PCD_PAY_REQKEY){await work('mark',{oid,state:'failed',code:'AMOUNT',msg:'결제 금액이 주문과 달라 결제하지 않았어요.'});return attempt(oid)}
 const l=await work('lock',{oid,amount:p.amount})
 if(l.error){await work('mark',{oid,state:'failed',code:'LOCK',msg:l.error});return attempt(oid)}
 let r
 const payer=number&&/^[\w+/=.-]{8,255}$/.test(String(f.PCD_PAYER_ID||''))?String(f.PCD_PAYER_ID):''
 // 카드번호로 낸 손님의 카드는 등록해 두지 않는다. 승인 결과와 상관없이 등록값을 지운다
 const wipe=async()=>{if(payer)for(let i=0;i<2;i++)try{if((await payple.drop(payer)).ok)return}catch(e){if(i)log('wipe',e)}}
 try{r=payer?await payple.confirmNumber(String(f.PCD_AUTH_KEY),String(f.PCD_PAY_REQKEY),payer):await payple.confirm(String(f.PCD_AUTH_KEY),String(f.PCD_PAY_REQKEY));await wipe()}catch(e){log('unknown',e);await wipe();await work('mark',{oid,state:'unknown'});return resolve(oid)}
 if(!r.ok){await work('mark',{oid,state:'failed',code:r.code,msg:r.msg});return attempt(oid)}
 if(r.oid!==oid||r.total!==p.amount){await work('mark',{oid,state:'unknown'});return resolve(oid)}
 return finish(oid,r)
}
async function finish(oid,r){
 const d=await work('paid',{oid,paid:{paidAt:r.paidAt,card:r.card,num:r.num,no:r.no,receipt:r.receipt}})
 if(d.orphan)return giveBack(oid)
 const p=await attempt(oid)
 if(!d.again){
  if(d.topup)await refunds()
  else{await tell(p.seller,d.tip?'후원이 들어왔어요':'결제가 완료됐어요',p.goods+', '+won(p.amount),'inbox');await slip(d.letter).catch(e=>log('slip',e))}
 }
 return p
}
// 받았지만 주문에 적을 수 없는 돈은 바로 전액 돌려준다
async function giveBack(oid){
 const p=await attempt(oid);let r
 try{r=await payple.cancel({oid,paidAt:p.paid.paidAt,amount:p.amount})}catch(e){log('give back',e)}
 if(r&&(r.ok||r.code==='PAYC0007'))await work('returned',{oid})
 return attempt(oid)
}
// 결과를 모르는 결제를 페이플 거래내역으로 확인한다
export async function resolve(oid){
 const p=await attempt(oid);if(!p)return null
 if(p.state==='paid')return String(p.msg||'').startsWith('적지 못함')?giveBack(oid):p.kind==='order'?sync(oid):p
 const age=Date.now()-Date.parse(p.tried||p.created)
 if(p.state==='approving'&&age<60000||!['approving','unknown'].includes(p.state))return p
 const x=await payple.find(oid,p.created)
 if(x&&x.total===p.amount){await finish(oid,x);return sync(oid,x)}
 if(!x&&age>1200000)await work('mark',{oid,state:'failed',code:'NONE',msg:'승인되지 않았어요.'})
 return attempt(oid)
}
async function sync(oid,seen){
 const p=await attempt(oid);if(p?.state!=='paid')return p
 const x=seen||await payple.find(oid,p.paid.paidAt).catch(()=>null);if(!x)return p
 const r=await work('refundSync',{oid,gone:x.total-x.left})
 if(r.waiting&&Date.now()-Date.parse(p.refunding.at)>600000)await work('refundDrop',{oid,msg:'페이플에 취소 기록이 없어 다시 보내요.'})
 return attempt(oid)
}

// ── 환불. need가 돌아오면 판매자가 그만큼 채워야 나간다
export async function refund(id,force=false){
 const t=await work('refundTake',{id,force})
 if(t.need||t.error)return t
 if(t.checking){await sync(t.oid);return {checking:true}}
 if(payple.mode()==='test'&&t.amount!==t.total){await work('refundDrop',{oid:t.oid,msg:''});return {error:'페이플 시험 환경에서는 전액 취소만 돼요.'}}
 const had=(await attempt(t.oid)).back;let r
 try{r=await payple.cancel({oid:t.oid,paidAt:t.paidAt,amount:t.amount})}catch(e){log('cancel unknown',e)}
 if(r?.ok){await work('refundSync',{oid:t.oid,gone:had+t.amount});return {ok:true}}
 if(r&&r.code!=='PAYC0007'){await work('refundDrop',{oid:t.oid,msg:r.msg||r.code});return {error:'카드 취소가 되지 않았어요. '+(r.msg||r.code)+' 잠시 뒤 자동으로 다시 시도해요.'}}
 await sync(t.oid);return {checking:true}
}
export async function refunds(){
 let done=0
 for(const id of (await work('refundQueue')).rows){const r=await refund(id).catch(e=>{log('refund',e);return {}});if(r.ok)done++}
 return done
}

// ── 판매자 입금
const kstHour=()=>new Date(Date.now()+32400000).getUTCHours()
const when=v=>{const m=/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)/.exec(String(v||'').replace(/\D/g,''));return m?`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+09:00`:undefined}
// 실행한 입금의 결과를 페이플에서 확인한다. 성공을 확인하기 전에는 보냈다고 적지 않는다
export async function look(b){
 const r=await hub.result(b.distinct)
 if(r.ok){
  if(r.distinct!==b.distinct||r.amount!==b.amount||r.key!==b.key){await work('payoutSet',{id:b.id,state:'unknown',code:'MISMATCH',msg:'페이플 기록과 금액이나 계좌가 달라요.'});return 'odd'}
  const s=await work('payoutSet',{id:b.id,state:'sent',code:r.code,tran:r.tran,at:when(r.at)})
  if(s.ok)await tell(b.seller,'정산금이 입금됐어요',won(b.amount)+', '+b.bank_name+' '+b.tail)
  return 'sent'
 }
 if(r.none){ // 접수 직후에는 조회되지 않을 수 있다. 하루가 지나도 없으면 사람이 확인한다
  if(b.state==='running'&&Date.now()-Date.parse(b.ran_at)>86400000)await work('payoutSet',{id:b.id,state:'unknown',code:r.code,msg:'페이플에서 입금 기록을 찾지 못했어요.'})
  return 'none'
 }
 if(hub.pending(r.code)||/^T|^TOKEN|^D/.test(r.code))return 'wait'
 const s=await work('payoutSet',{id:b.id,state:'failed',code:r.code,msg:r.msg,account:hub.badAccount(r.code)})
 if(s.ok)await tell(b.seller,'정산금을 보내지 못했어요',hub.badAccount(r.code)?'정산 화면에서 계좌를 다시 확인해 주세요.':'다음 영업일에 다시 보낼게요.')
 return 'failed'
}
// 실행하지 않은 대기 건을 모두 지우고 처음 상태로 되돌린다
async function clear(rows,why){
 const groups=[...new Set(rows.map(r=>r.grp).filter(Boolean))];let ok=true
 for(const g of groups){try{const r=await hub.drop(g);if(!r.ok&&!['R0142','R0144','R0147'].includes(r.code))ok=false}catch{ok=false}}
 if(ok)for(const r of rows)await work('payoutSet',{id:r.id,state:'ready',again:true,msg:why})
 return ok
}
export async function payouts(today){
 const out=await round(today)
 // 어제 남은 대기 건이 섞여 있어 모두 지웠다면 한 번만 바로 다시 한다
 return out.again?{...await round(today),before:out.note}:out
}
async function round(today){
 const out={sent:0,running:0,waiting:0,failed:0,note:''}
 if(payple.mode()==='off')return {...out,note:'off'}
 if(payple.mode()!=='mock'&&(kstHour()>=23||kstHour()<1))return {...out,note:'페이플 이체 시간이 아니에요.'}
 if(!(await work('lease')).ok)return {...out,note:'다른 입금 작업이 돌고 있어요.'}
 try{
  // 지난번에 끝내지 못한 것부터 확인한다
  const old=(await work('payoutOpen')).rows,stale=old.filter(b=>b.state==='asked')
  for(const b of old.filter(b=>b.state!=='asked')){const r=await look(b).catch(e=>{log('look',e);return 'wait'});if(r==='sent')out.sent++;if(r==='failed')out.failed++}
  if(stale.length&&!await clear(stale,'지난 작업이 중간에 멈춰 다시 보내요.'))return {...out,note:'남은 대기 건을 지우지 못했어요.'}
  const plan=await work('plan',{today});if(plan.paused)return {...out,note:'자동 입금이 멈춰 있어요.'}
  if(!plan.rows.length)return out
  const have=await hub.remain();if(!have.ok)return {...out,note:'페이플 잔액을 확인하지 못했어요. '+have.msg}
  // 페이플에 들어와 있는 돈 안에서만 보낸다
  let left=have.won;const mine=[];let broken=''
  for(const b of plan.rows){
   if(b.amount>left){await work('payoutSet',{id:b.id,state:'waiting',msg:'페이플에 돈이 들어오면 바로 보내요.'});out.waiting++;continue}
   let q
   try{q=await hub.queue({key:b.key,amount:b.amount,sub:b.seller,distinct:b.distinct})}catch(e){log('queue',e);broken='이체 등록 결과를 받지 못했어요.';await work('payoutSet',{id:b.id,state:'ready',again:true,msg:broken});out.waiting++;break}
   if(q.ok&&q.grp){await work('payoutSet',{id:b.id,state:'asked',grp:q.grp});mine.push({...b,grp:q.grp});left-=b.amount}
   else if(hub.badAccount(q.code)){await work('payoutSet',{id:b.id,state:'failed',code:q.code,msg:q.msg,account:true});await tell(b.seller,'정산금을 보내지 못했어요','정산 화면에서 계좌를 다시 확인해 주세요.');out.failed++}
   else{await work('payoutSet',{id:b.id,state:'waiting',code:q.code,msg:q.msg});out.waiting++;if(/^T|^TOKEN/.test(q.code)){broken=q.msg;break}}
  }
  // 실행하면 묶음 안의 대기 건이 모두 나간다. 우리가 등록한 것과 하나라도 다르면 실행하지 않는다
  for(const g of new Set(mine.map(b=>b.grp))){
   const rows=mine.filter(b=>b.grp===g);let same=false
   if(!broken)try{const w=await hub.waiting(g),seen=new Map(w.list.map(x=>[x.distinct_key,x]));same=w.ok&&w.list.length===rows.length&&seen.size===rows.length&&rows.every(b=>{const x=seen.get(b.distinct);return x&&Number(x.tran_amt)===b.amount&&x.billing_tran_id===b.key})}catch(e){log('waiting',e)}
   if(!same){out.note=broken||'대기 목록이 장부와 달라 보내지 않았어요.';out.again=await clear(rows,out.note)&&!broken;out.waiting+=rows.length;continue}
   for(const b of rows)await work('payoutSet',{id:b.id,state:'running'})
   let r
   try{r=await hub.run(g)}catch(e){log('run',e);for(const b of rows)await work('payoutSet',{id:b.id,state:'unknown',msg:'실행 결과를 받지 못해 확인하고 있어요.'});out.note='실행 결과를 확인하고 있어요.';continue}
   if(!r.ok&&r.code!=='R0145'){for(const b of rows)await work('payoutSet',{id:b.id,state:'waiting',refused:true,again:true,code:r.code,msg:r.msg});await hub.drop(g).catch(e=>log('drop',e));out.waiting+=rows.length;out.note=r.msg;continue}
   out.running+=rows.length
  }
  if(broken&&!out.note)out.note=broken
  return out
 }finally{await work('lease',{off:true}).catch(e=>log('lease',e))}
}
// 페이플 알림에는 서명이 없다. 어떤 건인지만 꺼내고 내용은 다시 조회한다
export async function transferHook(distinct){
 if(!/^[0-9a-f-]{36}-\d{1,3}$/.test(String(distinct||'')))return
 const b=await work('payoutFind',{distinct});if(b.id&&['running','unknown'].includes(b.state))await look(b)
}
// 판매자가 지운 파일과 올리다 만 파일을 저장소에서도 지운다
export async function sweepFiles(){
 if(!fileOn())return 0
 const done=[];for(const key of (await files('sweep','',{trust:true})).keys||[])try{await fileDrop(key);done.push(key)}catch(e){log('file',e);break}
 if(done.length)await files('sweep','',{trust:true,done});return done.length
}
export async function daily(today){
 const out={checked:0,refunds:0,odd:0}
 out.files=await sweepFiles().catch(e=>{log('sweep',e);return 0})
 if(payple.mode()==='off')return out
 for(const oid of (await work('openTries')).rows){await resolve(oid).catch(e=>log('resolve',e));out.checked++}
 for(const x of await payple.history(Date.now()-2*86400000,Date.now()).catch(e=>{log('history',e);return []})){
  if(!oidOk(x.oid))continue
  const p=await attempt(x.oid)
  if(!p)out.odd++
  else if(p.state!=='paid'&&p.state!=='returned'||p.state==='paid'&&x.total-x.left!==p.back)await resolve(x.oid).catch(e=>log('reconcile',e))
 }
 out.refunds=await refunds();out.payouts=await payouts(today)
 return out
}
