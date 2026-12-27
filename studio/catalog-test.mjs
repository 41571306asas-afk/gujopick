import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {project,dashboard} from './projects.mjs'
import {initial} from './workflow.mjs'
import {kitExample as spec,kitParse,business,businessPage,enabled} from './self.mjs'
assert.deepEqual(JSON.parse(readFileSync(new URL('../templates/example.json',import.meta.url))),spec)
const a={role:'owner',id:'owner'},u={role:'customer',id:'customer',email:'test@example.invalid'}
const s=initial(),list=()=>dashboard(s,u,true).catalog
const request=(user,data)=>project(s,user,{token:randomUUID(),...data},true)
const cat=(mode,base,stamp,extra={})=>({action:'catalog',mode,spec,base,stamp,rank:10,...extra})
const first=cat('save',0,0)
assert.throws(()=>request(u,first))
for(const bad of [{id:'../x'},{js:'evil'},{color:'#fff;'},{sections:['hero']},{locked:[]},{font:'url(x)'}])assert.throws(()=>kitParse({...spec,...bad}))
const key=request(a,first).key
assert.throws(()=>request(a,first))
assert.equal(list().length,0)
const profile={shop:'예시',template:key,kit:{...spec,layout:'poster'},registration:'0000000000',industry:'중고폰',phone:'0000000000',representative:'시험대표',intro:'</script><script>alert(1)</script>'}
const data={action:'selfPublish',profile,consent:true}
assert.throws(()=>request(u,data))
request(a,cat('live',1,0,{key}))
assert.equal(list().length,1)
assert.throws(()=>request(u,{...data,profile:{...profile,design:{sections:['hero']}}}))
const {id}=request(u,data)
const next=request(a,cat('save',1,1,{spec:{...spec,layout:'poster'}})).key
request(a,cat('live',2,0,{key:next}))
assert.equal(list()[0].key,next)
request(a,cat('archived',2,1,{key}))
request(u,{...data,id,version:s.orders[0].log.length,action:'selfEdit'})
assert.equal(s.orders[0].profile.kit.layout,'split')
assert.equal(s.orders[0].quote.price,99000)
assert.throws(()=>request(u,{...data,profile:{...profile,registration:'0000000001'}}))
for(const [industry,title] of [['중고폰','제품 상담'],['헤어샵','시술 예약 문의'],['애견미용','미용 예약 문의'],['카페','매장 문의'],['기업','프로젝트 문의']]){
 for(const layout of ['split','poster','reverse','center']){
  const html=businessPage(business({...profile,industry,kit:{...spec,layout}}),{cover:'/a.jpg'})
  assert.ok(html.includes(title)&&html.includes('noindex')&&!html.includes('<script>alert'))
 }
 for(const template of enabled)assert.ok(businessPage(business({...profile,industry,kit:undefined,template})).includes('gp-payload'))
}
console.log('PASS catalogue ACL, immutable revisions, stale writes, locks, 5 industries × 4 layouts and '+enabled.length+' legacy render paths')
