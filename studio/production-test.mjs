import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {project,dashboard} from './projects.mjs'
import {initial,apply,fileAccess} from './workflow.mjs'
import {generate,report} from './production.mjs'
const s=initial(),u={role:'customer',id:'buyer',email:'demo@example.invalid'},admin={role:'owner',id:'a'},other={...u,id:'b'}
const run=(who,action,b={})=>project(s,who,{id:s.orders[0]?.receipt,version:s.orders[0]?.log.length,action,token:randomUUID(),...b},true)
run(u,'create',{shop:'모닝카페',service:'홈페이지',note:'커피와 디저트',consent:true})
const o=s.orders[0],d=generate(o)
assert(d.hero.includes('cafe-'))
assert(!dashboard(s,u,true).metrics&&!dashboard(s,u,true).rows[0].draft)
assert.throws(()=>run(u,'production'))
assert.throws(()=>run(u,'expense',{amount:100}))
assert.throws(()=>run(u,'sendDraft',d))
run(admin,'production',{ai:200,hosting:1000,outside:2000,hourly:12000,minutes:30,stage:'프리뷰',due:'2026-12-27',domain:'example.invalid',host:'시험',expiry:'2027-01-01'})
assert.equal(o.production.cost,9200)
assert(!dashboard(s,u,true).rows[0].production)
run(admin,'quote',{price:99000,limit:2,note:'홈페이지'})
const file='img-'+'d'.repeat(64)
apply(s,admin,{op:'file',key:file})
run(admin,'saveDraft',{...d,file})
assert.throws(()=>fileAccess(s,u,file))
assert.throws(()=>run(admin,'saveDraft',{...d,target:'javascript:alert(1)'}))
run(admin,'sendDraft',{...d,target:'https://example.invalid'})
fileAccess(s,u,file)
assert.throws(()=>fileAccess(s,other,file))
run(u,'select',{choice:1})
run(u,'accept',{price:99000,consent:true,signer:'시험 고객'})
run(admin,'paid',{price:99000,note:'demo-1'})
run(admin,'saveDraft',{...d,headline:'수정안',target:'https://example.invalid'})
assert.notEqual(dashboard(s,u,true).rows[0].design.headline,'수정안')
run(admin,'sendFinal')
assert.equal(dashboard(s,u,true).rows[0].design.layout,1)
run(u,'finish')
run(u,'dispute',{price:9000,note:'부분 환불'})
run(admin,'resolve',{price:9000,note:'refund1',approve:true})
o.date=o.accepted=o.paid=o.production.booked='2026-12-26T17:00:00Z'
o.refundHistory[0].date='2027-01-01T01:00:00Z'
s.creditOrders.push({test:true,paid:true,price:2900,paidAt:o.paid,uid:u.id},{paid:true,price:999,paidAt:o.paid,uid:'real'})
const expense={amount:10000,date:'2026-12-27',item:'광고',ad:'yes',token:randomUUID()}
run(admin,'expense',expense);run(admin,'expense',expense)
const m=report(s,true,'2026-12-27')
assert.equal(m.paid,101900);assert.equal(m.profit,82700);assert.equal(m.ai,200)
assert.equal(m.cac,10000);assert.equal(m.todayNet,101900);assert.equal(m.won,1)
assert.equal(report(s,false,'2026-12-27').paid,999)
assert.equal(report(s,true,'2027-01-01').profit,-9000)
console.log('PASS production, file permissions, selection, role checks, refund months, cash and cost')
