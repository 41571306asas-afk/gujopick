import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {project,dashboard} from './projects.mjs'
import {initial,view,apply} from './workflow.mjs'
import {sweep} from './ops.mjs'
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
const b={service:'홈페이지',shop:'데모',note:'메뉴',consent:true,token:randomUUID()}
id=run(u,'create',b)
assert.equal(run(u,'create',b),id)
assert.throws(()=>run(v,'message',{note:'test'}))
assert.equal(dashboard(s,v,true).rows.length,0)
assert.equal(view(s,u).orders.length,0)
assert.throws(()=>apply(s,u,{op:'cancel',id}))
run(a,'manage',{cost:15000,manager:'담당',note:'private'})
assert(!JSON.stringify(clients()).includes('private'))
run(a,'quote',{price:99000,limit:1,note:'기본형'})
assert.throws(()=>run(u,'accept',{signer:'시험 고객',price:99000,consent:true,version:1}))
assert.throws(()=>run(u,'accept',{signer:'시험 고객',price:99000,consent:true}))
const first='https://example.invalid/a',second='https://example.invalid/b'
assert.throws(()=>run(a,'deliver',{url:'javascript:alert(1)'}))
run(a,'samples',{first,second})
run(u,'select',{choice:1})
run(u,'accept',{signer:'시험 고객',price:99000,consent:true})
assert.throws(()=>run(u,'paid',{price:99000,note:'tx1'}))
assert.throws(()=>run(a,'paid',{price:9000,note:'tx1'}))
run(a,'paid',{price:99000,note:'tx1'})
run(a,'deliver',{url:first})
run(u,'revise',{note:'사진 수정'})
run(a,'deliver',{url:second})
assert.equal(clients()[0].delivery,second)
assert.throws(()=>run(u,'revise',{note:'추가 수정'}))
run(u,'opened');run(u,'finish')
run(u,'review',{note:'좋아요',rating:5})
assert.throws(()=>run(u,'review',{note:'중복',rating:5}))
run(a,'report',{note:'보고서',until:'2027-01-01'})
run(u,'dispute',{price:9000,note:'부분 요청'})
run(a,'resolve',{price:9000,note:'rf1',approve:true})
assert.equal(clients()[0].refund,9000)
assert.equal(clients()[0].status,'완료')
assert.equal(dashboard(s,a,true).totals['시험 · 홈페이지'].cost,15000)
assert(!JSON.stringify(clients()).includes('rf1'))
sweep(s,Date.now()+32*86400000)
assert(!clients()[0].delivery)
assert.throws(()=>run(u,'opened'))
for(const service of dashboard(s,a,true).services.slice(1)){
 id=run(u,'create',{service,shop:'샘플',note:service,consent:true})
 run(u,'cancel',{note:'취소'})
 s.orders[0].date='2020-01-01'
}
console.log('PASS projects: quote, accept, payment, choice, revision, delivery, review, adjustment, retention, role separation')
