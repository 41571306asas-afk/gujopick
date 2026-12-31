import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import kakao from '../api/kakao.js'
const source=fs.readFileSync('build.mjs','utf8').match(/function resolveMeHost\(\)\{[\s\S]*?\n\}/)[0]
async function route(host,pathname='/',result={handle:'abc'}){
 const calls=[],document={documentElement:{style:{}}},location={hostname:host,pathname,protocol:'https:',search:'?a=1',hash:'#x',replace:v=>calls.push(v)}
 await vm.runInNewContext('('+source+')()', {location,document,fetch:async()=>({json:async()=>result}),AbortSignal,encodeURIComponent})
 await new Promise(r=>setImmediate(r));return calls
}
for(const h of ['gujo.me','www.gujo.me','gujopick.com','www.gujopick.com','test.vercel.app'])assert.deepEqual(await route(h),[])
assert.deepEqual(await route('customer.example'),['/@abc?a=1#x'])
assert.deepEqual(await route('customer.example','/',{}),['https://gujo.me/me'])
assert.deepEqual(await route('customer.example','/me'),[])
const original=globalThis.fetch;process.env.VERCEL_ENV='production'
let requests=[];globalThis.fetch=async(url,opt)=>{const body=JSON.parse(opt.body);requests.push(body);return {ok:true,json:async()=>body.intent==='start'?{url:'https://kauth.kakao.com/oauth/authorize?state='+body.state}:body.intent==='status'?{enabled:true}:{error:'cancel'}}}
async function request(host,method,query={},body={},cookie='',origin='https://'+host){
 const headers={},res={setHeader:(k,v)=>headers[k]=v,status(n){this.code=n;return this},json(x){this.data=x;return this},end(){return this}}
 await kakao({method,headers:{host,origin,cookie,'content-type':'application/json'},query,body},res);return {headers,...res}
}
try{
 const start=await request('gujo.me','POST',{}, {intent:'login'});assert.equal(start.code,200)
 const fresh=requests.at(-1).state;assert.match(fresh,/^c17e6e[0-9a-f]{58}$/);assert.equal(requests.at(-1).home,true)
 const first=start.headers['Set-Cookie'][0].split(';')[0]
 await request('gujo.me','GET',{state:fresh,code:'fake'},{},first);assert.equal(requests.at(-1).code,'fake');assert.equal(requests.at(-1).home,true,'시작한 주소와 같은 주소로 토큰을 바꾼다')
 const wrong=requests.length;assert.match((await request('gujopick.com','GET',{state:fresh,code:'fake'})).headers.Location,/kakao=state/);assert.equal(requests.length,wrong,'새 로그인은 예전 주소에서 받지 않는다')
 // 바꾸기 전에 시작한 로그인도 끝까지 된다
 const state='a17e6e'+fresh.slice(6),cookie=first.replace(fresh,state)
 const relay=await request('gujopick.com','GET',{state,code:'fake'});assert.equal(relay.code,303);assert.equal(relay.headers.Location,'https://gujo.me/api/kakao?state='+state+'&code=fake');assert(!relay.headers['Set-Cookie'])
 const missing=await request('gujo.me','GET',{state,code:'fake'});assert.match(missing.headers.Location,/kakao=state/)
 const finish=await request('gujo.me','GET',{state,code:'fake'}, {},cookie);assert.equal(requests.at(-1).code,'fake');assert.equal(requests.at(-1).home,false);assert.match(finish.headers.Location,/kakao=unavailable/)
 const old=await request('gujopick.com','POST',{}, {intent:'login'});assert.match(requests.at(-1).state,/^b17e6e/);assert.equal(requests.at(-1).home,false);assert.equal(old.code,200)
 assert.equal((await request('gujo.me','POST',{}, {intent:'login'},'','https://evil.example')).code,403)
 assert.equal((await request('evil.example','GET',{status:'1'})).data.enabled,false)
}finally{globalThis.fetch=original}
console.log('Domain migration: host routing, legacy Kakao relay, state and origin checks passed')

// Origin hint must be set by the server, not accepted from an untrusted payload.
const {default:me}=await import('../api/me.js')
let forwarded
try{
 globalThis.fetch=async(_url,opts)=>{forwarded=JSON.parse(opts.body);return {ok:true,json:async()=>({ok:true})}}
 for(const host of ['gujo.me','gujopick.com','preview.vercel.app'])for(const op of ['igStart','billingStart','billingManage']){
  const res={setHeader(){},status(n){this.code=n;return this},json(){}}
  await me({method:'POST',headers:{host,origin:'https://'+host,'content-type':'application/json'},body:{op,d:{platformHost:'evil.example'}}},res)
  assert.equal(forwarded.d.platformHost,host==='gujo.me'?'gujo.me':'gujopick.com')
 }
}finally{globalThis.fetch=original}
console.log('ME external return routing: trusted host validation passed')
