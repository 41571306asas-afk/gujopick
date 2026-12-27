import assert from 'node:assert/strict'
import {Writable} from 'node:stream'
import site from '../customer-host/api/site.js'
const calls=[]
globalThis.fetch=async(url,options)=>{
 calls.push({url,options})
 return options.headers?.Range?new Response('abcd',{status:206,headers:{'Content-Range':'bytes 0-3/9000000','Content-Type':'video/mp4','Accept-Ranges':'bytes'}}):new Response('ok')
}
async function get(path,range){
 const headers={},chunks=[]
 const res=new Writable({write(c,enc,next){chunks.push(c);next()}})
 res.setHeader=(k,v)=>{headers[k.toLowerCase()]=v;return res}
 res.status=n=>{res.code=n;return res}
 await site({headers:{host:'demo.example.invalid',cookie:'never-forward',range},method:'GET',url:path},res)
 return {headers,data:Buffer.concat(chunks).toString(),status:res.code}
}
for(const path of ['/forge13.mp4','/bike/img/ride-l.mp4','/assets/supercar-city-landscape-z8qh4mc9.mp4']){
 const r=await get(path,'bytes=0-3')
 assert.equal(r.status,206);assert.equal(r.data,'abcd');assert.equal(r.headers['content-range'],'bytes 0-3/9000000')
 assert.deepEqual(calls.at(-1).options.headers,{Range:'bytes=0-3'})
}
assert.equal((await get('/forge13.mp4','bytes=1-3,6-7')).status,416)
assert.equal((await get('/api/account')).status,404)
await get('/');assert.equal(calls.at(-1).url.searchParams.get('website'),'demo.example.invalid')
assert.ok(!calls.at(-1).options.headers)
console.log('PASS tenant routing, range, session isolation')
