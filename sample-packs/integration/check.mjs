import assert from 'node:assert/strict'
import fs from 'node:fs'
import {parseHTML} from 'linkedom'
import {bind,prepare} from './bind.mjs'
import {compose} from '../../studio/site/model.mjs'
import {packages,latest,industries} from '../../templates/registry.mjs'
import {assignments} from './assignments.mjs'
import {checkDelivery,toInquiry} from './bridge.mjs'
assert.equal(new Set(assignments.map(x=>x.reference)).size,41)
assert.equal(new Set(assignments.map(x=>x.id)).size,41)
const questions=[{k:'course',label:'관심 수업',type:'select',req:true,opts:['개인','그룹']},{k:'date',label:'희망일',type:'date'}]
for(const [team,n] of [['claude',21],['muse',20]]){
 const fixtures=assignments.filter(r=>r.team===team).map(r=>({id:r.id,name:'예시',questions}))
 assert.equal(fixtures.length,n)
 assert.throws(()=>checkDelivery(team,[fixtures[0],fixtures[0]]))
 assert.throws(()=>checkDelivery(team,fixtures.slice(1),{complete:true}))
 assert.throws(()=>checkDelivery(team,[{...fixtures[0],id:'gp-align'}]))
 const {ready}=checkDelivery(team,fixtures,{complete:true})
 for(const r of ready){
  const doc={form:r.form,data:{items:[{name:'체험'}]}}
  const input={name:'예시',phone:'010-0000-0000',item:'체험',consent:true,answers:{date:'2028-02-29',course:'개인'}}
  assert.deepEqual(toInquiry(doc,input).answers,{q0:'개인',q1:'2028-02-29'})
  for(const patch of [{consent:false},{item:'없는 상품'},{answers:{}},{answers:{course:'기타'}},{answers:{course:'그룹',date:'2027-02-29'}}])assert.throws(()=>toInquiry(doc,{...input,...patch}))
 }
 const base='sample-packs/'+team+'/'
 if(!fs.existsSync(base+'handoff.json')){
  console.log(team,'awaiting handoff',n)
  assert(!process.argv.includes('--complete'),'Missing handoff: '+team)
  continue
 }
 const result=checkDelivery(team,JSON.parse(fs.readFileSync(base+'handoff.json','utf8')),{complete:process.argv.includes('--complete')})
 // Probe the actual markup without running designer code or making remote requests.
 const baseDoc=compose(packages['class@'+latest.class],industries[0],{info:{shop:'검수용',phone:'010-0000-0000'}})
 for(const {entry,id,name,form} of result.ready){
  const content=entry.replace(/index\.html$/,'content.json')
  const data=JSON.parse(fs.readFileSync(content,'utf8'))
  assert(data&&typeof data==='object',content)
  const {document}=parseHTML(fs.readFileSync(entry,'utf8'))
  const {doc}=prepare(team,{id,name,questions:form},baseDoc)
  const report=bind(document,doc,()=>'/tpl/media/probe.webp')
  assert(report.bound.length,'No data-field bindings in '+entry)
  console.log(id,'bound',report.bound.length,'unpopulated in probe',report.missing)
 }
 console.log(team,'delivered',result.ready.length,'pending',result.missing)
}
console.log('PASS 41 assignment and mock inquiry cases')
