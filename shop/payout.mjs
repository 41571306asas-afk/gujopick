// 금요일 정산을 페이플 정산지급대행으로 보낸다. 통신은 구조픽 ME 와 같은 pay/hub.mjs 를 쓴다. 페이플 키가 없으면 아무것도 하지 않고, 대표가 직접 보내던 방식 그대로다.
// 실행하면 페이플 대기 묶음에 있는 이체가 모두 나간다. 그래서 구조픽 ME 입금과 같은 자물쇠(lease)를 쓰고, 실행하기 전에 대기 목록이 우리 장부와 한 건이라도 다르면 모두 거둔다.
// 결과를 모르는 이체는 실패로 보지 않고 다시 보내지도 않는다. 사람이 확인한다.
import {check,digest} from '../studio/workflow.mjs'
import {mode} from '../pay/payple.mjs'
import * as hub from '../pay/hub.mjs'
import {work} from '../pay/market-db.mjs'
import {batches,setRow,setAccount,notifySeller,config} from './orders.mjs'
const now=()=>new Date().toISOString(),won=n=>Number(n).toLocaleString('ko-KR')+'원',log=(w,e)=>console.warn('payout',w,String(e?.message||e).slice(0,90))
export const CODE={국민은행:'004',신한은행:'088',우리은행:'020',하나은행:'081',농협은행:'011',기업은행:'003',카카오뱅크:'090',토스뱅크:'092',케이뱅크:'089',새마을금고:'045',우체국:'071',신협:'048',수협은행:'007',SC제일은행:'023',부산은행:'032','대구은행(iM뱅크)':'031',광주은행:'034',전북은행:'037',경남은행:'039',제주은행:'035'}
export const ready=()=>mode()!=='off'
// 예금주 확인. 생년월일이나 사업자등록번호는 페이플에 보내 확인만 하고 저장하지 않는다
export async function verify(site,a,b){
 const info=String(b.info||'').replace(/\D/g,''),kind=b.kind==='6'?'6':'0';check(CODE[a.bank],'정산 계좌로 쓸 수 없는 은행입니다. 다른 은행을 골라 주세요.',400);check(kind==='6'?info.length===10:[6,10].includes(info.length),kind==='6'?'사업자등록번호 열 자리를 적어 주세요.':'예금주 생년월일 여섯 자리를 적어 주세요.',400)
 let r;try{r=await hub.account({bank:CODE[a.bank],num:a.no,kind,info,sub:digest('hub|'+site).slice(0,20)})}catch(e){log('verify',e);r={ok:false,code:'T'}}
 check(r.ok&&r.key,hub.badAccount(r.code)||/^A/.test(r.code||'')?'계좌를 확인하지 못했습니다. 은행, 계좌번호, 예금주 정보를 다시 봐 주세요.':'지금은 계좌를 확인할 수 없습니다. 잠시 후 다시 해 주세요.',409);return {...a,name:r.holder||a.name,key:r.key}
}
const distinct=(date,site,n)=>digest('payout|'+date+'|'+site).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12}).*$/,'$1-$2-$3-$4-$5')+'-'+n
const busy=st=>['asked','running','unknown'].includes(st)
let mine=false // 모의에서는 같은 서버 안에서만 막으면 된다
const lease=async()=>{if(mode()==='mock'){if(mine)return false;mine=true;return true}return (await work('lease')).ok===true}
const free=async()=>{if(mode()==='mock'){mine=false;return}await work('lease',{off:true}).catch(e=>log('lease',e))}
async function look(date,r){
 const p=r.pay,x=await hub.result(p.distinct)
 if(x.ok){
  if(x.distinct!==p.distinct||x.amount!==p.won||x.key!==p.key){await setRow(date,r.site,y=>{y.pay.st='unknown';y.pay.msg='페이플 기록과 금액이나 계좌가 다릅니다.'});return 'odd'}
  let first=false;await setRow(date,r.site,y=>{first=y.state!=='지급 완료';y.state='지급 완료';y.paidAt=now();y.memo='자동 송금';y.pay={st:'sent',distinct:p.distinct,won:p.won,n:p.n}});if(first)await notifySeller(r,'정산금을 보냈습니다',won(p.won)+' · '+r.account.bank+' '+String(r.account.no).slice(-4));return 'sent'
 }
 if(x.none){if(p.st==='running'&&Date.now()-Date.parse(p.at)>86400000)await setRow(date,r.site,y=>{y.pay.st='unknown';y.pay.msg='페이플에서 보낸 기록을 찾지 못했습니다.'});return 'none'}
 if(hub.pending(x.code)||/^T|^D/.test(x.code))return 'wait'
 const bad=hub.badAccount(x.code);await setRow(date,r.site,y=>{y.pay={st:'failed',n:p.n,msg:x.msg};if(bad){y.account=null;y.state='계좌 없음'}});if(bad)await setAccount(r.site,p.key);await notifySeller(r,'정산금을 보내지 못했습니다',bad?'정산 받을 계좌를 다시 확인해 주세요':'다음 영업일에 다시 보냅니다');return 'failed'
}
// 보냈지만 결과를 못 본 것만 다시 확인한다. 대표가 정산 화면을 열 때도 부른다
export async function recheck(){if(!ready())return 0;let n=0;for(const b of await batches())for(const r of b.rows)if(['running','unknown'].includes(r.pay?.st)&&r.state!=='지급 완료'){await look(b.date,r).catch(e=>log('look',e));n++}return n}
async function clear(L,why){let ok=true;for(const g of new Set(L.map(x=>x.r.pay?.grp).filter(Boolean)))try{const r=await hub.drop(g);if(!r.ok&&!['R0142','R0144','R0147'].includes(r.code))ok=false}catch{ok=false}
 if(ok)for(const {date,r} of L)await setRow(date,r.site,y=>{if(y.pay?.st==='asked')y.pay={st:'ready',n:y.pay.n,msg:why}});return ok}
export async function payouts(){
 const out={sent:0,running:0,waiting:0,failed:0,note:''};if(!ready())return {...out,note:'페이플 키가 없어 직접 보내야 합니다.'}
 const hour=new Date(Date.now()+32400000).getUTCHours();if(mode()!=='mock'&&(hour>=23||hour<1))return {...out,note:'페이플 이체 시간이 아닙니다. 새벽 1시부터 밤 11시 사이에 해 주세요.'}
 if(!await lease())return {...out,note:'다른 입금 작업이 돌고 있습니다. 잠시 후 다시 해 주세요.'}
 try{
  await recheck();const all=(await batches()).flatMap(b=>b.rows.map(r=>({date:b.date,r}))),stale=all.filter(x=>x.r.pay?.st==='asked')
  if(stale.length&&!await clear(stale,'지난 작업이 중간에 멈춰 다시 보냅니다.'))return {...out,note:'페이플에 남은 대기 건을 지우지 못했습니다. 페이플 관리자에서 확인해 주세요.'}
  const plan=(await batches()).flatMap(b=>b.rows.map(r=>({date:b.date,r}))).filter(({r})=>r.state==='지급 대기'&&r.account?.key&&r.net>0&&!busy(r.pay?.st)).sort((a,b)=>a.date.localeCompare(b.date));if(!plan.length)return {...out,note:'보낼 정산이 없습니다.'}
  const have=await hub.remain();if(!have.ok)return {...out,note:'페이플 잔액을 확인하지 못했습니다. '+have.msg}
  let left=have.won,broken='';const L=[]
  for(const {date,r} of plan){
   if(r.net>left){await setRow(date,r.site,y=>{y.pay={st:'ready',n:y.pay?.n||0,msg:'페이플에 돈이 들어오면 보냅니다.'}});out.waiting++;continue}
   const n=(r.pay?.n||0)+1,d=distinct(date,r.site,n);let q
   try{q=await hub.queue({key:r.account.key,amount:r.net,sub:digest('hub|'+r.site).slice(0,20),distinct:d,print:'구조픽정산'})}catch(e){log('queue',e);broken='이체 등록 결과를 받지 못했습니다.';await setRow(date,r.site,y=>{y.pay={st:'ready',n,msg:broken}});out.waiting++;break}
   if(q.ok&&q.grp){const pay={st:'asked',n,grp:q.grp,distinct:d,won:r.net,key:r.account.key,at:now()};await setRow(date,r.site,y=>{y.pay=pay});L.push({date,r:{...r,pay}});left-=r.net}
   else if(hub.badAccount(q.code)){await setRow(date,r.site,y=>{y.account=null;y.state='계좌 없음';y.pay={st:'failed',n,msg:q.msg}});await setAccount(r.site,r.account.key);await notifySeller(r,'정산금을 보내지 못했습니다','정산 받을 계좌를 다시 확인해 주세요');out.failed++}
   else{await setRow(date,r.site,y=>{y.pay={st:'ready',n,msg:q.msg}});out.waiting++;if(/^T/.test(q.code)){broken=q.msg||'페이플에 연결하지 못했습니다.';break}}
  }
  for(const g of new Set(L.map(x=>x.r.pay.grp))){
   const rows=L.filter(x=>x.r.pay.grp===g);let same=false
   if(!broken)try{const w=await hub.waiting(g),seen=new Map(w.list.map(x=>[x.distinct_key,x]));same=w.ok&&w.list.length===rows.length&&seen.size===rows.length&&rows.every(({r})=>{const x=seen.get(r.pay.distinct);return x&&Number(x.tran_amt)===r.pay.won&&x.billing_tran_id===r.pay.key})}catch(e){log('waiting',e)}
   if(!same){out.note=broken||'페이플 대기 목록이 장부와 달라 보내지 않았습니다.';await clear(rows,out.note);out.waiting+=rows.length;continue}
   for(const {date,r} of rows)await setRow(date,r.site,y=>{y.pay.st='running'})
   let x;try{x=await hub.run(g)}catch(e){log('run',e);for(const {date,r} of rows)await setRow(date,r.site,y=>{y.pay.st='unknown';y.pay.msg='보낸 결과를 받지 못해 확인하고 있습니다.'});out.note='보낸 결과를 확인하고 있습니다.';continue}
   if(!x.ok&&x.code!=='R0145'){await hub.drop(g).catch(e=>log('drop',e));for(const {date,r} of rows)await setRow(date,r.site,y=>{y.pay={st:'ready',n:y.pay.n,msg:x.msg}});out.waiting+=rows.length;out.note=x.msg;continue}
   out.running+=rows.length
  }
  if(broken&&!out.note)out.note=broken
  for(const {date,r} of L){const y=(await batches()).find(b=>b.date===date)?.rows.find(z=>z.site===r.site);if(y?.pay?.st==='running'){const s=await look(date,y).catch(e=>{log('look',e);return ''});if(s==='sent'){out.sent++;out.running--}if(s==='failed'){out.failed++;out.running--}}}
  return out
 }finally{await free()}
}
// 매일 아침: 대표가 자동 송금을 켜 두었을 때만 보낸다
export async function auto(){return ready()&&(await config()).auto===true?payouts():null}
