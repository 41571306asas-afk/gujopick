import assert from 'node:assert/strict'
import fs from 'node:fs'
import {routeNames,exampleNames,cardNames,profileURL,isReservedHandle} from '../studio/profile-address.mjs'
import me from '../api/me.js'
const routes=JSON.parse(fs.readFileSync('vercel.json','utf8'))
const matcher=routes.rewrites.find(r=>r.has?.some(h=>h.type==='host'&&h.value==='gujo.me')&&r.destination.includes('mehandle'))
assert(matcher)
const rex=new RegExp('^'+matcher.source.replace('/:handle','/')+'$')
for(const h of routeNames)assert(!rex.test('/'+h),h)
for(const h of exampleNames)assert(rex.test('/'+h),h)
assert(rex.test('/내가게'));assert(rex.test('/user_01'));assert(!rex.test('/api/account'))
assert(!rex.test('/robots.txt'));assert(!rex.test('/me/editor'))
assert.equal(profileURL('한글'),'https://gujo.me/%ED%95%9C%EA%B8%80')
assert.equal(profileURL('bunjive'),'https://gujo.me/bunjive')
assert(isReservedHandle('ADMIN'));assert(isReservedHandle('bunjive'));assert(!isReservedHandle('my-shop'))
for(const h of cardNames){assert(isReservedHandle(h),h);const card=routes.rewrites.findIndex(r=>r.source==='/'+h);assert(card>=0&&card<routes.rewrites.indexOf(matcher),h)}
async function request(host,query,method='GET',body={}){
 const headers={}
 const res={headers,status(n){this.code=n;return this},setHeader(k,v){headers[k]=v},removeHeader(k){delete headers[k]},send(data){this.data=data;return this},json(data){this.data=data;return this},end(data){this.data=data;return this}}
 await me({method,headers:{host,origin:'https://'+host,'content-type':'application/json'},query,body},res)
 return res
}
const result=await request('gujo.me',{mehandle:'bunjive'})
assert.equal(result.code,200);assert(result.data.includes('<body class="public">'))
assert(result.data.includes('href="https://gujo.me/bunjive"'))
const redirect=await request('gujo.me',{mehandle:'bunjive',legacy:'1',utm_source:'instagram',tag:['x','y']})
assert.equal(redirect.code,308);assert.equal(redirect.headers.Location,'https://gujo.me/bunjive?utm_source=instagram&tag=x&tag=y')
const customer=await request('customer.example',{mehandle:'bunjive',legacy:'1'})
assert.equal(customer.code,200);assert(!customer.headers.Location)
const check=await request('gujo.me',{},'POST',{op:'check',h:'admin'})
assert.deepEqual(check.data,{available:false})
assert.equal((await request('gujo.me',{},'POST',{op:'save',h:'admin'})).code,400)
for(const v of [undefined,0,null,'x'])assert.equal((await request('gujo.me',{},'POST',{op:'save',h:'baro',v})).code,400) // 새로 가질 수 없다. 이미 발급된 주인의 저장(v>0)만 저장소로 간다
const doc=fs.readFileSync('me.html','utf8')
for(const m of doc.matchAll(/<script(?:\s[^>]*?)?>([\s\S]*?)<\/script>/g))if(m[1].trim()&&!m[0].includes('type="application/json"'))new Function(m[1])
console.log('Profile route, reserved paths, Unicode, canonical, legacy redirect, custom-domain compatibility and JS syntax passed')
