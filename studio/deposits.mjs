import {apply, digest, check} from './workflow.mjs'
const day=86400000
export const kst=ms=>new Date(ms+9*3600000).toISOString().slice(0,19).replace(/\D/g,'')
const pending=o=>o.bankCode&&!o.paid&&!o.paymentId&&o.status==='입금 대기'
const robot={role:'owner',id:'deposit-worker'}

// Only consider full references on incoming transfers. Never save the bank feed.
export function reconcile(s,rows,field,now=Date.now()){
 check(/^remark[123]$/.test(field))
 const used=new Set(s.creditOrders.map(o=>o.depositRef).filter(Boolean))
 const byCode=new Map(), byId=new Map(), blocked=new Set()
 const summary={credited:0,review:0}
 for(const r of rows){
  const code=String(r[field]??'').trim().toUpperCase()
  if(!/^GP[A-F0-9]{8}$/.test(code))continue
  if(typeof r.tid!=='string'||!r.tid.trim()||r.tid.length>32){blocked.add(code);continue}
  const ref=digest('popbill:'+r.tid.trim())
  const sig=JSON.stringify([code,r.accIn,r.accOut,r.trdt])
  const prev=byId.get(ref)
  if(prev){
   if(prev.sig!==sig){blocked.add(code);blocked.add(prev.code)}
   continue
  }
  byId.set(ref,{sig,code})
  if(byCode.has(code))blocked.add(code)
  byCode.set(code,{r,ref})
 }
 for(const o of s.creditOrders){
  if(!pending(o))continue
  const code=o.bankCode, match=byCode.get(code)
  if(!match&&!blocked.has(code))continue
  const {r,ref}=match||{}
  const start=Date.parse(o.date)
  const invalid=blocked.has(code)||used.has(ref)||s.creditOrders.filter(x=>x.bankCode===code).length!==1||
   String(r.accOut)!=='0'||String(r.accIn)!==String(o.price)||!Number.isSafeInteger(o.price)||o.price<=0||
   !/^\d{14}$/.test(r.trdt)||!Number.isFinite(start)||r.trdt<=kst(start)||r.trdt>kst(now)||now-start>7*day
  if(invalid||o.bankReview){
   o.bankReview=true;summary.review++;continue
  }
  apply(s,robot,{op:'paid',id:o.receipt,method:'농협 자동입금 확인'})
  o.depositRef=ref;o.depositTime=r.trdt;used.add(ref);summary.credited++
 }
 return summary
}
export function provider(env,preview){
 const {POPBILL_MODE:mode,POPBILL_CORP:corp,POPBILL_USER:user,POPBILL_REMARK:field,POPBILL_LINK_ID:LinkID,POPBILL_SECRET:SecretKey}=env
 const account=(env.GP_CREDIT_ACCOUNT||'').replace(/[ -]/g,'')
 if(!LinkID||!SecretKey||!user||!/^\d{10}$/.test(corp)||!/^351\d{10}$/.test(account)||!/^remark[123]$/.test(field))return null
 if(preview?mode!=='test':mode!=='live'||env.VERCEL_ENV!=='production')return null
 return {corp,user,field,account,config:{LinkID,SecretKey,IsTest:!!preview}}
}
export async function collect(api,cfg,now=Date.now(),pause=ms=>new Promise(r=>setTimeout(r,ms))){
 const {corp,account,user}=cfg
 const invoke=(fn,...args)=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('Popbill timeout')),8000)
  const done=v=>{clearTimeout(timer);resolve(v)}
  const fail=()=>{clearTimeout(timer);reject(Error('Popbill request failed'))}
  try{api[fn](corp,...args,user,done,fail)}catch{fail()}
 })
 const job=await invoke('requestJob','0011',account,kst(now-7*day).slice(0,8),kst(now).slice(0,8))
 check(typeof job==='string'&&job.length===18)
 for(let attempt=0;attempt<10;attempt++){
  const status=await invoke('getJobState',job)
  check(status.jobID===job)
  if(String(status.jobState)!=='3'){await pause(1500);continue}
  check(Number(status.errorCode)===1)
  const rows=[]
  let total
  for(let page=1;page<=50;page++){
   const data=await invoke('search',job,['I'],'',page,1000,'A')
   check(Number(data.code)===1&&Number(data.pageNum)===page&&Array.isArray(data.list))
   total??=Number(data.total)
   check(total===Number(data.total)&&Number.isSafeInteger(total)&&total>=0)
   rows.push(...data.list)
   if(rows.length===total)return rows
   check(rows.length<total&&data.list.length>0)
  }
  break
 }
 throw Error('Incomplete bank collection')
}
export const hasPending=s=>s.creditOrders.some(pending)
