import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
if(process.env.VERCEL)throw Error('Local isolated tests only')
process.env.GP_TEST_DB=':memory:'
globalThis.fetch=()=>{throw Error('External calls are prohibited in this test')}
const {read,change}=await import('../studio/database.mjs')
const {initial,digest}=await import('../studio/workflow.mjs')
const {bookingAction,bookingLink,purgeBookingContacts}=await import('../studio/booking.mjs')
const {catalog,getPackage}=await import('../studio/site/catalog.mjs')
const {composeOrig}=await import('../studio/site/orig-model.mjs')
const {compose}=await import('../studio/site/model.mjs')
const {industries}=await import('../templates/registry.mjs')
const {serveTrial}=await import('../studio/trial.mjs')
const {project}=await import('../studio/projects.mjs')
const {applyMainCapture}=await import('../studio/main-payment.mjs')
const seller={id:'seller',role:'customer',email:'seller@example.invalid'}
const buyer={id:'buyer',role:'customer',email:'buyer@example.invalid'}
const buyer2={id:'buyer2',role:'customer'}
const admin={id:'admin',role:'owner'}
const day=new Date(Date.now()+3*86400000).toISOString().slice(0,10)
const nextDay=new Date(Date.parse(day)+86400000).toISOString().slice(0,10)
const info={shop:'시험 예약 업체',owner:'시험대표',registration:'0000000000',phone:'0200000000',address:'서울 중구 세종대로 110',hours:'평일 10시'}
const b=(u,id,op,extra={})=>bookingAction(u,{action:'booking.'+op,project:id,...extra})
const make=async(t)=>{
 const pkg=await getPackage(t.id),id='PJ-'+randomUUID(),site='ST-'+randomUUID(),key=randomUUID()
 const doc=pkg.kind==='orig'?composeOrig(pkg,{info}):compose(pkg,industries.find(x=>x.id==='general'),{info})
 await change(()=>({value:{live:{v:1,doc}}}),'doc-'+digest('site|'+site))
 const o={kind:'service',receipt:id,uid:seller.id,test:true,profile:{shop:info.shop,template:t.id},shop:info.shop,paid:new Date().toISOString(),status:'정식 운영',site,trial:{key,end:new Date(Date.now()+3600000).toISOString()},publicKey:key,design:{one:info.shop},images:{}}
 await change(s=>{s.orders.unshift(o);return {}})
 return o
}
const visit=async o=>{let status=200,body;await serveTrial({query:{trial:o.publicKey}},{setHeader(){},status(n){status=n;return this},send(s){body=s;return this}},read);return {status,body}}
const templates=await catalog()
let checked=0,example
for(const t of templates){
 assert.equal(t.engine,2)
 const o=await make(t),p=o.receipt,stay=/^pension-|^stay$/.test(t.id)
 const service={label:'검증용 '+t.title,kind:stay?'stay':'slot',price:30000,capacity:1,enabled:true,open:'09:00',close:'18:00',duration:60,days:[0,1,2,3,4,5,6],minNights:1}
 assert.equal((await bookingLink(o)),'')
 const saved=await b(seller,p,'save',{version:0,service})
 assert((await bookingLink(o)).includes('booking='+p))
 const html=await visit(o);assert.equal(html.status,200,t.id);assert(html.body.includes('data-gp-powered'),t.id+' footer');assert(html.body.includes('data-gp-booking'),t.id);assert(html.body.includes('booking='+p),t.id);assert(html.body.includes('data-gp-service="'+saved.service.id+'"'),t.id);assert(html.body.includes('data-gp-date'),t.id)
 const spec={service:saved.service.id,date:day,...(stay?{end:nextDay}:{time:'10:00'})}
 const q=await b(null,p,'quote',spec);assert.equal(q.amount,30000,t.id);assert.equal(q.available,1)
 const x={...spec,key:randomUUID(),amount:q.amount,contact:'buyer@example.invalid',consent:true}
 await assert.rejects(b(buyer,p,'request',{...x,amount:1}))
 const result=await b(buyer,p,'request',x)
 assert.equal(result.reservation.status,'requested');const intent=await b(buyer,p,'payment',{id:result.reservation.id});assert.equal(intent.amount,q.amount);assert.equal(intent.date,spec.date);assert.equal(intent.enabled,false);await assert.rejects(b(buyer2,p,'payment',{id:result.reservation.id}));
 assert.equal((await b(buyer,p,'request',x)).reservation.id,result.reservation.id)
 assert.equal((await b(null,p,'list')).reservations.length,0)
 assert.equal((await b(buyer2,p,'list')).reservations.length,0)
 await assert.rejects(b(buyer2,p,'request',{...x,key:randomUUID()}))
 await assert.rejects(b(buyer2,p,'cancel',{id:result.reservation.id,version:2}))
 const owner=await b(seller,p,'list');assert.equal(owner.reservations.length,1)
 await b(seller,p,'confirm',{id:result.reservation.id,version:owner.version})
 let mine=await b(buyer,p,'list');assert.equal(mine.reservations[0].status,'confirmed')
 await b(buyer,p,'cancel',{id:result.reservation.id,version:mine.version})
 assert.equal((await b(null,p,'quote',spec)).available,1)
 if(!stay&&!example)example={o,p,spec,x}
 checked++
}
console.log('PASS all '+checked+' current public templates: published HTML booking link + quote, request, owner confirm, buyer cancel, private view')
const {o,p,spec,x}=example
const pair=await Promise.allSettled([b(buyer,p,'request',{...x,key:randomUUID()}),b(buyer2,p,'request',{...x,key:randomUUID()})])
assert.equal(pair.filter(r=>r.status==='fulfilled').length,1)
assert.equal(pair.filter(r=>r.status==='rejected').length,1)
await assert.rejects(b(buyer2,p,'save',{version:0,service:{}}))
await change(s=>{s.orders.find(r=>r.receipt===p).status='취소됨';return {}})
await assert.rejects(b(null,p,'quote',spec))
assert.equal((await b(seller,p,'list')).open,false)
await purgeBookingContacts(Date.now()+100*86400000)
assert(!(await b(seller,p,'list')).reservations.some(r=>r.contact))
console.log('PASS concurrent availability, cross-account access, closed site, retention')
const s=initial(),call=(u,action,data={})=>project(s,u,{id:s.orders[0]?.receipt,version:s.orders[0]?.log.length,action,token:randomUUID(),...data},true)
call(seller,'selfPublish',{consent:true,profile:{shop:'테스트',template:'hair',registration:'0000000000',industry:'미용실',phone:'0200000000',representative:'시험대표'}})
call(seller,'accept',{price:99000,signer:'시험',consent:true})
const ord=s.orders[0];ord.trial.end=new Date(Date.now()-1000).toISOString()
const capture={verified:true,currency:'KRW',status:'captured',provider:'local-test',reference:'test-1',amount:99000,order:ord.receipt}
await assert.rejects(async()=>applyMainCapture(s,{...capture,verified:false},{test:true}))
await assert.rejects(async()=>applyMainCapture(s,{...capture,amount:98000},{test:true}))
await assert.rejects(async()=>applyMainCapture(s,capture))
applyMainCapture(s,capture,{test:true})
assert.equal(ord.status,'정식 운영')
const before=ord.log.length
assert(applyMainCapture(s,capture,{test:true}).replayed)
assert.equal(ord.log.length,before)
assert.throws(()=>applyMainCapture(s,{...capture,reference:'test-2'},{test:true}))
console.log('PASS local-only verified payment boundary: exact amount, reject fake, idempotent, reopening; no real PG request')
const {prepareAppCard,prepareConfirm}=await import('../studio/payple-preparation.mjs')
const config={order:ord.receipt,amount:99000,goods:'구조픽 홈페이지 제작',clientKey:'synthetic-test-key',returnPath:'/api/payple/result/'+randomUUID()}
const start=prepareAppCard(config)
assert.equal(start.parameters.PCD_PAY_TOTAL,99000)
assert.equal(start.parameters.PCD_PAY_OID,ord.receipt)
assert.equal(start.parameters.PCD_CARD_VER,'02')
assert(!JSON.stringify(start).includes('custKey'))
assert.throws(()=>prepareAppCard({...config,returnPath:'https://untrusted.invalid/'}))
const auth={PCD_PAY_RST:'success',PCD_PAY_CODE:'0000',PCD_PAY_OID:ord.receipt,PCD_PAY_TOTAL:'99000',PCD_AUTH_KEY:'synthetic-auth',PCD_PAY_REQKEY:'synthetic-req'}
const params={order:ord.receipt,amount:99000,auth,cstId:'test',custKey:'synthetic-secret'}
assert.throws(()=>prepareConfirm({...params,auth:{...auth,PCD_PAY_TOTAL:'1'}}))
assert.throws(()=>prepareConfirm({...params,auth:{...auth,PCD_PAY_OID:'other'}}))
assert.throws(()=>prepareConfirm({...params,auth:{...auth,PCD_PAY_RST:'error'}}))
assert.equal(prepareConfirm(params).url,'https://demo-api-v2.payple.kr/api/v1/payments/cards/approval/confirm')
console.log('PASS Payple test payload preparation only; no provider call or public callback')
