import assert from 'node:assert/strict'
import {apply,initial,view,fileAccess} from './workflow.mjs'
import {confirm} from './payments.mjs'
import {searchReport} from './reports.mjs'
import {randomUUID} from 'node:crypto'
const db=initial()
const a={role:'owner',id:'admin'},b={id:'buyer'},c={id:'other'}
const doIt=(u,op,fields={})=>apply(db,u,{op,...fields})
const item=doIt(b,'buy',{plan:'pack10',key:randomUUID()})
assert.throws(()=>doIt(b,'paid',{id:item.receipt}))
const ref={id:item.receipt,method:'입금 확인'}
doIt(a,'paid',ref);doIt(a,'paid',ref);assert.equal(db.wallet.buyer,10)
const photo={id:'sample'}
doIt(b,'file',{key:photo.id})
const order={photos:[photo],options:['bg'],use:1,key:randomUUID()}
assert.throws(()=>doIt(c,'order',order))
assert.throws(()=>doIt(b,'order',{...order,use:0}))
assert.equal(db.wallet.buyer,10)
const {receipt:id}=doIt(b,'order',order)
assert.equal(doIt(b,'order',order).receipt,id)
assert.equal(db.wallet.buyer,9)
doIt(b,'cancel',{id});assert.throws(()=>doIt(b,'cancel',{id}));assert.equal(db.wallet.buyer,10)
const second=doIt(b,'order',{...order,key:randomUUID()}).receipt
doIt(a,'file',{key:'result'})
doIt(a,'result',{id:second,index:0,file:'result'})
assert.throws(()=>fileAccess(db,b,'result'))
doIt(a,'status',{id:second,status:'완료'})
fileAccess(db,b,'result')
assert.throws(()=>fileAccess(db,c,'result'))
assert.equal(view(db,c).orders.length,0)
doIt(b,'revision',{id:second,message:'밝게'})
assert.equal(view(db,a).orders[0].revision,'밝게')
const mid=doIt(b,'me',{key:randomUUID(),qty:2,pay:1}).receipt
const {amount,orderId}=doIt(b,'prepare',{id:mid})
assert.equal(amount,5800)
const o=db.orders[0],paymentKey='fixture'
process.env.TOSS_CLIENT_KEY='test_ck_fixture'
process.env.TOSS_SECRET_KEY='test_sk_fixture'
const fake=async()=>({ok:true,json:async()=>({status:'DONE',paymentKey,orderId,totalAmount:amount,currency:'KRW'})})
await assert.rejects(()=>confirm(o,{amount:1,orderId,paymentKey},fake))
await assert.rejects(()=>confirm(o,{amount,orderId,paymentKey:'wrong'},fake))
const valid=await confirm(o,{amount,orderId,paymentKey},fake)
apply(db,b,valid);apply(db,b,valid);assert(o.paid)
assert.equal(db.wallet.buyer,9)
const web=doIt(b,'website',{shop:'QA',key:randomUUID()}).receipt
assert.equal(db.orders[0].drafts.length,2)
const fields={id:web,month:'2026-02'}
Object.assign(process.env,{GP_GSC_SITES:JSON.stringify({[web]:'sc-domain:example.invalid'}),GP_GSC_ID:'fixture',GP_GSC_SECRET:'fixture',GP_GSC_REFRESH_TOKEN:'fixture'})
const cmd=await searchReport(db,a,fields,async(url,opts)=>{
 if(url.includes('oauth2'))return {ok:true,json:async()=>({access_token:'fixture'})}
 assert.equal(JSON.parse(opts.body).endDate,'2026-02-28')
 return {ok:true,json:async()=>({rows:[{clicks:30,impressions:800}]})}
})
assert.throws(()=>apply(db,b,cmd))
apply(db,a,cmd);apply(db,a,cmd)
assert.equal(view(db,b).reports.length,1);assert.equal(view(db,c).reports.length,0)
console.log('PASS permissions, idempotent credits and payments, delivery, revisions, ME, drafts, mocked Toss and Search Console')
