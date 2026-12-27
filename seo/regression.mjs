import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import handler from '../api/account.js'
const memory=new Map(),events=[]
const storage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}
const noop=()=>{}
async function visit(pathname,referrer,search='',hash=''){
 const window={}
 window.top=window
 const ctx={window,crypto,URL,URLSearchParams,TextEncoder,location:{pathname,hostname:'gujopick.com',search,hash},navigator:{userAgent:'Mozilla/5.0'},document:{referrer,addEventListener:noop,querySelector:noop},localStorage:storage,sessionStorage:storage,addEventListener:noop,setInterval:noop,MutationObserver:class{observe(){}},fetch:async(url,r)=>events.push(JSON.parse(r.body))}
 vm.runInNewContext(fs.readFileSync('public/site-visits.js','utf8'),ctx)
 return window
}
await visit('/','https://search.naver.com/search.naver')
await visit('/pricing','https://gujopick.com/')
const order=await visit('/order.html','https://gujopick.com/pricing')
await order.gpApplied('SYNTHETIC-ONLY')
assert(events.length===4&&events.every(e=>e.source==='naver'))
assert.equal(events.at(-1).event,'applied')
assert.match(events.at(-1).proof,/^[0-9a-f]{64}$/)
await visit('/','https://www.google.com/','?utm_source=google&utm_medium=cpc&utm_campaign=test')
assert.equal(events.at(-1).source,'google_ad')
await visit('/','','','#/admin')
assert.equal(events.length,5)
memory.clear()
await visit('/insights/first-year-cost','https://search.naver.com/')
await visit('/order.html','https://gujopick.com/insights/first-year-cost')
assert(events.slice(-2).every(e=>e.campaign==='guide-first-year-cost'&&e.source==='naver'))
await visit('/insights/free-site','https://www.google.com/','?utm_source=google&utm_campaign=keep')
assert.equal(events.at(-1).campaign,'keep')
const original=global.fetch
try{
 for(const op of ['signup','login','getViewerAccess','logout','createApplication']){
 const session='a'.repeat(64)
 global.fetch=async()=>({ok:true,status:200,json:async()=>op==='login'?{session,user:{id:1}}:{}})
 const res={setHeader(k,v){this[k]=v},status(n){this.code=n;return this},json(x){this.data=x}}
 await handler({method:'POST',body:{op},headers:{'content-type':'application/json',host:'localhost',cookie:'__Host-gp='+session}},res)
 assert.equal(res.code,200)
 assert(!res.data.session)
 if(op==='login')assert.match(res['Set-Cookie'],/Secure; HttpOnly/)
 if(['logout','getViewerAccess'].includes(op))assert.match(res['Set-Cookie'],/Max-Age=0/)
 }
}finally{global.fetch=original}
console.log('PASS simulated attribution, receipt, admin exclusion and session proxy')
