import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {project,dashboard} from './projects.mjs'
import {initial} from './workflow.mjs'
const a={role:'owner',id:'o'},u={role:'customer',id:'c',email:'sample@example.invalid'},v={...u,id:'v'}
const s=initial()
const clients=()=>dashboard(s,u,true).rows
let id
function run(user,action,data={}){
 const b={id,action,token:randomUUID(),version:clients()[0]?.version,...data}
 const copy=structuredClone(s)
 const r=project(copy,user,b,true)
 Object.assign(s,copy)
 return r.id
}
import {connectDomain} from './domains.mjs'
import {live} from './trial.mjs'
import {enabled,styles,businessPage,wearKeys} from './self.mjs'
assert.deepEqual(new Set(enabled),new Set(styles.map(x=>x[0])))
const data={consent:true,profile:{shop:'시험',template:'hair',registration:'0000000000',industry:'중고폰',phone:'0000000000',representative:'시험대표',intro:'</script><script>throw 1</script>'}}
assert.throws(()=>run(u,'selfPublish',{...data,consent:false}))
id=run(u,'selfPublish',data)
const site=()=>s.orders[0]
assert.equal(Date.parse(site().trial.end)-Date.parse(site().trial.start),3600000)
assert(!businessPage(site().profile).includes('<script>throw'))
assert.throws(()=>run(v,'selfEdit',data))
assert.throws(()=>run(v,'selfPublish',data))
assert.throws(()=>run(u,'extendTrial',{hours:1}))
assert.throws(()=>run(u,'selfEdit',{...data,images:{cover:'img-'+'1'.repeat(64)}}))
site().trial.end=new Date(Date.now()-500).toISOString()
assert(!live(site()))
assert.throws(()=>run(u,'selfEdit',data))
run(a,'extendTrial',{hours:1})
assert(live(site()))
run(u,'accept',{price:99000,signer:'시험 고객',consent:true})
assert.throws(()=>run(u,'paid',{price:99000,note:'qa'}))
assert.throws(()=>run(a,'paid',{price:90000,note:'qa'}))
run(a,'paid',{price:99000,note:'qa'})
assert.equal(site().status,'정식 운영')
assert.throws(()=>run(u,'requestDomain',{domain:'gujopick.com'}))
run(u,'requestDomain',{domain:'example.org'})
const o=structuredClone(site())
await assert.rejects(connectDomain(o,{}))
o.test=false
const env={GP_SITES_TOKEN:'fake',GP_SITES_PROJECT:'demo',GP_SITES_TEAM:'team',VERCEL_ENV:'production'}
await assert.rejects(connectDomain(o,env,async()=>[['wrong']],async()=>assert.fail()))
const answer=await connectDomain(o,env,async()=>[[o.custom.token]],async url=>({ok:true,json:async()=>url.includes('/config?')?{misconfigured:false}:{name:'example.org',verified:true}}))
assert.equal(answer.host,'example.org')
console.log('PASS trial, ownership, consent, payment, mock DNS')
// The review link and customer editor share the same photo renderer.
const {business}=await import('./self.mjs')
for(const template of enabled){
 const submitted={...data.profile,template,treatment:{cover:{color:'d36d00',cut:true},second:{color:'red;display:none',cut:true},extra:{color:'123456'}}}
 const profile=business(submitted)
 assert.deepEqual(profile.treatment,{cover:{color:'d36d00',cut:true}})
 const html=businessPage(profile,{cover:'/image/cover'})
 if(wearKeys[template]){
  assert.ok(html.includes('src="/wear-'+wearKeys[template]+'.js"')&&html.includes('/image/cover')&&!html.includes('red;display:none'))
  continue
 }
 assert.ok(html.includes('src="/photo-motion.js"'),template)
 assert.equal(html.includes('src="/industry-motion.js"'),template==='dealer-3d')
 assert.ok(!businessPage(profile).includes('src="/photo-motion.js"'))
 assert.ok(!html.includes('red;display:none'))
}
console.log('PASS photo metadata and motion routing across catalogue')
