import assert from 'node:assert/strict'
import {apply,initial,view,fileAccess} from './workflow.mjs'
import {randomUUID} from 'node:crypto'
const s=initial(),owner={id:'a',role:'owner'},customer={id:'b',role:'customer'},other={id:'c',role:'customer'}
const run=(u,op,b)=>apply(s,u,{...b,op})
const charge=()=>run(customer,'buy',{key:randomUUID(),plan:'single',price:1,credits:500})
const {receipt:id}=charge()
assert.equal(charge().receipt,id)
assert.equal(s.creditOrders[0].price,2900)
const pay={id,method:'입금 확인'}
assert.throws(()=>run(customer,'paid',pay))
run(customer,'file',{key:'src'})
const order={photos:[{id:'src'}],options:['bright'],use:1,key:randomUUID()}
assert.throws(()=>run(customer,'order',order))
run(owner,'paid',pay);run(owner,'paid',pay);assert.equal(s.wallet.b,1)
const item=run(customer,'order',order)
assert.equal(item.receipt,run(customer,'order',order).receipt)
assert.equal(s.wallet.b,0)
run(customer,'cancel',{id:item.receipt})
assert.throws(()=>run(customer,'cancel',{id:item.receipt}))
assert.equal(s.wallet.b,1)
const key=run(customer,'order',{...order,key:randomUUID()}).receipt
run(owner,'file',{key:'dst'})
run(owner,'result',{id:key,index:0,file:'dst'})
assert.throws(()=>fileAccess(s,customer,'dst'))
run(owner,'status',{id:key,status:'완료'})
fileAccess(s,customer,'dst')
assert.throws(()=>fileAccess(s,other,'dst'))
assert.equal(view(s,other).orders.length,0)
assert.throws(()=>run(other,'revision',{id:key,message:'revision'}))
run(customer,'revision',{id:key,message:'revision'})
assert.equal(s.wallet.b,0)
console.log('PASS bank flow and access checks')
