import assert from 'node:assert/strict'
import {apply,initial,view,fileAccess} from './workflow.mjs'
import {confirm} from './payments.mjs'
import {searchReport} from './reports.mjs'
import {randomUUID} from 'node:crypto'
const db=initial()
const a={role:'owner',id:'admin'},b={id:'buyer',role:'customer'},c={id:'other',role:'customer'}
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
const {google,credential}=await import('./google.mjs')
const {randomBytes}=await import('node:crypto')
const fs=await import('node:fs')
const dir=fs.mkdtempSync('/tmp/gp-oauth-')
process.env.GP_TEST_DB=dir+'/gp-test.sqlite'
process.env.GP_GSC_VAULT=randomBytes(32).toString('base64')
process.env.GP_GSC_REDIRECT='https://sample.invalid/api/search-console'
const admin={role:'owner',id:randomUUID()}
const incoming={method:'POST',headers:{origin:'https://sample.invalid',host:'sample.invalid','content-type':'application/json'}}
const res={setHeader(k,v){this[k]=v},json(v){this.data=v},redirect(code){this.code=code}}
await assert.rejects(()=>google(incoming,res,b))
await google(incoming,res,admin)
const state=new URL(res.data.url).searchParams.get('state')
const callback={method:'GET',headers:{...incoming.headers,cookie:res['Set-Cookie'].split(';')[0]},query:{state,code:'code'}}
const real=global.fetch
try{
 global.fetch=async()=>({ok:true,json:async()=>({refresh_token:'fixture',scope:'https://www.googleapis.com/auth/webmasters.readonly'})})
 await google(callback,res,admin)
 assert.equal(await credential(admin),'fixture')
 assert.equal(await credential(b),null)
 await assert.rejects(()=>google(callback,res,admin))
 await google({...incoming,body:{unlink:true}},res,admin)
 assert.equal(await credential(admin),null)
}finally{global.fetch=real;fs.rmSync(dir,{recursive:true,force:true})}
console.log('PASS consent callback, replay rejection and disconnect with stub provider')
const l=doIt(b,'list',{price:12000,title:'시안 작업'})
assert.throws(()=>doIt(b,'activate',{id:l.listing,active:true}))
doIt(a,'activate',{id:l.listing,active:true})
const sale=doIt(c,'me',{...l,qty:2,key:randomUUID(),pay:100}).receipt
doIt(a,'paid',{id:sale,method:'입금 확인'})
doIt(a,'status',{id:sale,status:'완료'})
const statement={id:sale,fee:1300,pg:700,refund:2000}
doIt(a,'settle',statement)
assert.throws(()=>doIt(a,'settle',statement))
assert.equal(view(db,b).settlements[0].net,20000)
assert(!view(db,c).settlements.length)
console.log('PASS seller isolation, quantity, net and duplicate checks')
const fresh=initial(), run=(user,op,body)=>apply(fresh,user,{op,...body})
run(b,'file',{key:'sample'})
const take=()=>run(b,'order',{...order,key:randomUUID()})
assert.throws(take,e=>e.status===409)
const charge=()=>run(b,'buy',{key:randomUUID(),plan:'single',price:1})
const top=charge().receipt
assert.equal(charge().receipt,top)
assert.equal(fresh.creditOrders[0].price,2900)
assert.match(fresh.creditOrders[0].bankCode,/^GP[A-F0-9]{8}$/)
assert.throws(()=>run(b,'prepare',{id:top}))
assert.throws(take,e=>e.status===409)
run(a,'paid',{id:top,method:'입금 확인'})
const used=take().receipt
assert.equal(fresh.wallet.buyer,0)
assert.throws(take,e=>e.status===409)
run(a,'paid',{id:top,method:'입금 확인'})
assert.equal(fresh.wallet.buyer,0)
run(b,'cancel',{id:used})
assert.equal(fresh.wallet.buyer,1)
console.log('PASS credit-only, pending reuse, receipt code, zero balance, no double grant, restoration')
