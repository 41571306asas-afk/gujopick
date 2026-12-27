import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {initial,apply} from './workflow.mjs'
import {reconcile,collect,provider,kst} from './deposits.mjs'
import handler from '../api/deposits.js'
const now=Date.now()+5000, user={id:'qa',role:'customer'}
const setup=()=>{
 const s=initial()
 apply(s,user,{op:'buy',key:randomUUID(),plan:'pack10'})
 const r={tid:randomUUID().replaceAll('-',''),trdt:kst(now),accIn:'19900',accOut:'0',remark1:s.creditOrders[0].bankCode}
 return {s,r}
}
const {s,r}=setup()
const post=(s,rows)=>reconcile(s,rows,'remark1',now)
for(const fields of [{accIn:'2900'},{accIn:'019900'},{accOut:'100'},{remark1:'Wrong'},{trdt:kst(now-60000)},{trdt:kst(now+60000)},{tid:''}]){
 const t=structuredClone(s)
 assert.equal(post(t,[{...r,...fields}]).credited,0)
 assert(!t.wallet.qa)
}
assert.equal(post(structuredClone(s),[r,{...r,tid:'second'}]).review,1)
assert.equal(post(structuredClone(s),[r,{...r,accIn:'5'}]).review,1)
assert.equal(post(s,[r,r]).credited,1)
assert.equal(post(s,[r]).credited,0)
assert.equal(s.wallet.qa,10)
apply(s,user,{op:'buy',key:randomUUID(),plan:'pack10'})
assert.equal(post(s,[{...r,remark1:s.creditOrders[0].bankCode}]).credited,0)
assert.equal(s.wallet.qa,10)
const job='1'.repeat(18)
let polls=0
const mock={
 requestJob(c,bank,num,start,end,u,ok){assert.equal(bank,'0011');ok(job)},
 getJobState(c,j,u,ok){ok({jobID:j,jobState:++polls===1?'2':'3',errorCode:1})},
 search(c,j,type,q,p,n,ord,u,ok){assert.deepEqual(type,['I']);ok({code:1,total:2,pageNum:p,list:[{...r,tid:String(p)}]})}
}
const rows=await collect(mock,{},now,async()=>{})
assert.equal(rows.length,2)
await assert.rejects(collect({...mock,getJobState(c,j,u,ok){ok({jobID:j,jobState:'3',errorCode:-1})}},{}))
await assert.rejects(collect({...mock,search(c,j,type,q,p,n,ord,u,ok){ok({code:1,total:1,pageNum:p,list:[]})}},{}))
assert.equal(provider({},true),null)
const env={POPBILL_MODE:'live',POPBILL_LINK_ID:'fixture',POPBILL_SECRET:'fake',POPBILL_USER:'qa',POPBILL_CORP:'0000000000',GP_CREDIT_ACCOUNT:'3510000000000',POPBILL_REMARK:'remark1',VERCEL_ENV:'production'}
assert.equal(provider(env,true),null)
assert.equal(provider({...env,POPBILL_MODE:'test'},false),null)
const res={setHeader(){},status(n){this.n=n;return this},end(){}}
await handler({headers:{},method:'POST'},res)
assert.equal(res.n,403)
console.log('PASS exact match, mismatch, duplicate, replay, debit, dates, polling, pagination, failure, environment isolation and auth')
