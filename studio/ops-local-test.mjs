import {strict as assert} from 'node:assert'
import {randomUUID as key} from 'node:crypto'
import sharp from 'sharp'
if(process.env.VERCEL)throw Error('Local tests only')
process.env.GP_TEST_DB=':memory:'
process.env.CRON_SECRET=key()
global.fetch=()=>{throw Error('External access not allowed')}
const {default:studio}=await import('../api/studio.js')
const {default:cron}=await import('../api/studio-retention.js')
const {default:account}=await import('../api/account.js')
const {read,change}=await import('./database.mjs')
const {digest}=await import('./workflow.mjs')
const cookies={}
async function req(w,op,data={},want=200,fn=studio){
 const get=op==='image'||op==='cron'
 const headers={origin:'https://localhost',host:'localhost','content-type':'application/json',cookie:cookies[w]||''}
 if(op==='cron'&&w==='a')headers.authorization='Bearer '+process.env.CRON_SECRET
 let status=200,out
 const res={status(v){status=v;return this},setHeader(k,v){if(k==='Set-Cookie')cookies[w]=v.split(';')[0]},json(v){out=v},send(v){out=v},end(){}}
 await fn({headers,method:get?'GET':'POST',query:data,body:{op,...data}},res)
 assert.equal(status,want,op+' '+status+' '+out?.error)
 return out
}
const email='trial@example.invalid',password=key()
await req('b','register',{p:{email,password}},200,account)
await req('b','logout',{},200,account)
await req('b','login',{p:{email,password}},200,account)
const uid=(await req('b','state')).user.id
await req('a','register',{email:'admin@example.invalid',password:key()})
await change(s=>{s.user.role='owner';return {}},'session-'+digest(cookies.a.split('=')[1]))
await req('c','register',{email:'other@example.invalid',password:key()})
const buy=async plan=>(await req('b','buy',{plan,key:key()})).receipt
const pre=await buy('single')
await req('b','voidBuy',{id:pre,key:key()})
await req('a','paid',{id:pre},400)
const id=await buy('pack10')
await req('b','paid',{id},403)
await Promise.all([req('a','paid',{id}),req('a','paid',{id})])
const state=()=>req('b','state')
assert.equal((await state()).credits,10)
assert.match((await req('b','alerts')).alerts[0].label,/입금 확인/)
const png=await sharp({create:{width:12,height:9,channels:3,background:'blue'}}).png().toBuffer()
const upload=async w=>(await req(w,'file',{src:'data:image/png;base64,'+png.toString('base64')})).key
await req('b','file',{src:'data:image/png;base64,AAAA'},400)
const f=await upload('b'),g=await upload('a'),orphan=await upload('b')
const order={use:1,key:key(),photos:[{id:f}],options:['bright']}
const first=await req('b','order',order)
await req('b','cancel',{id:first.receipt})
assert.equal((await state()).credits,10)
order.key=key()
const oid=(await req('b','order',order)).receipt
assert.equal((await req('b','order',order)).receipt,oid)
assert.equal((await req('a','alerts')).alerts[0].label,'사진 신청')
const cmd={id:oid,index:0}
await req('b','enhance',cmd,403)
const auto=(await req('a','enhance',cmd)).file
await req('b','image',{id:auto},403)
await req('a','enhance',cmd,409)
assert.equal((await sharp(await req('a','image',{id:auto})).metadata()).format,'jpeg')
await req('a','result',{id:oid,index:0,file:g})
await req('b','image',{id:g},403)
await req('a','status',{id:oid,status:'완료'})
await req('c','image',{id:g},403)
assert.ok((await req('b','image',{id:g})).length>0)
assert.match((await state()).alerts[0].label,/다운로드/)
await req('b','seen',{events:(await state()).alerts.map(e=>e.event)})
assert.equal((await state()).alerts.length,0)
await req('b','revision',{id:oid,message:'수정'})
await req('b','image',{id:g},403)
await req('a','status',{id:oid,status:'완료'})
const adj={id:uid,balance:9,amount:3,key:key(),reason:'시험'}
await req('b','adjust',adj,403)
await req('a','adjust',adj);await req('a','adjust',adj)
await req('a','adjust',{...adj,balance:12,amount:-3,key:key()})
for(const op of ['denyRefund','refunded']){
 const request=key()
 const {won}=await req('b','refund',{id,key:request,amount:2,reason:'시험'})
 assert.equal(won,3980)
 await req('a',op,{id,request,won,reason:key(),key:key()})
}
const s=await state()
assert.equal(s.credits,7)
assert.equal(s.history.reduce((n,e)=>n+e.delta,0),7)
const totals=(await req('a','state')).sums
assert.equal(totals.live.net,0)
assert.equal(totals.test.net,15920)
await req('b','cron',{},403,cron)
const sweep=()=>req('a','cron',{},200,cron)
assert.equal((await sweep()).removed,0)
const past=new Date(Date.now()-31*86400000).toISOString()
await change(s=>{s.files.find(x=>x.id===orphan).date=past;return {}})
assert.equal((await sweep()).removed,1)
assert.equal((await read(orphan)).value,null)
assert.ok((await read(f)).value)
await change(s=>{for(const o of s.orders)o.keepUntil=past;return {}})
await req('b','image',{id:f},403)
assert.equal((await sweep()).removed,2)
assert.equal((await read(f)).value,null)
assert.equal((await read(g)).value,null)
assert.equal((await sweep()).removed,0)
assert.equal((await state()).credits,7)
console.log('PASS isolated SQLite API flow, images, refunds, reminders, retention and retry',totals)
