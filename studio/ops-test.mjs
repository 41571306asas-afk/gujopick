import assert from 'node:assert/strict'
import {randomUUID as key} from 'node:crypto'
import {initial,apply,view,fileAccess} from './workflow.mjs'
import {sweep} from './ops.mjs'
import {account} from './auth-recovery.mjs'
const a={role:'owner',id:'admin'},b={role:'customer',id:'cust',email:'b@example.invalid'},c={role:'customer',id:'other',test:true,email:'c@example.invalid'}
const s=initial()
function run(u,op,args={}){return apply(s,u,{op,key:key(),...args})}
const buy=(u,plan)=>run(u,'buy',{plan}).receipt
const paid=id=>run(a,'paid',{id,method:'입금 확인'})
const id=buy(b,'monthly50')
paid(id);paid(id);paid(buy(c,'single'))
assert.equal(s.wallet.other,1);assert.equal(s.wallet.cust,50)
assert.equal(view(s,c).history.length,1)
assert.equal(view(s,b).accounts,undefined)
assert.equal(view(s,a).sums.test.net,2900)
assert.equal(view(s,a).sums.live.net,29900)
assert.throws(()=>run(c,'refund',{id,amount:1,reason:'x'}))
const change={key:key(),id:b.id,balance:50,amount:3,reason:'수정'}
run(a,'adjust',change);run(a,'adjust',change)
assert.throws(()=>run(a,'adjust',{...change,key:key()}))
assert.throws(()=>run(b,'adjust',{...change,key:key(),balance:53}))
assert.throws(()=>run(a,'adjust',{...change,key:key(),balance:53,amount:-54}))
assert.throws(()=>run(a,'refund',{id,amount:1,reason:'관리자 요청 차단'}))
let ref=key()
run(b,'refund',{id,key:ref,amount:1,reason:'부분'})
assert.throws(()=>run(a,'refunded',{id,request:ref,reason:'test',won:600}))
run(a,'denyRefund',{id,request:ref,reason:'거절'})
assert.equal(s.wallet.cust,53)
for(const amount of [1,49]){
 const request=key(),{won}=run(b,'refund',{id,key:request,amount,reason:'잔액'})
 assert.throws(()=>run(b,'refunded',{id,request,reason:'A',won}))
 assert.throws(()=>run(a,'refunded',{id,request:ref,reason:'A',won}))
 run(a,'refunded',{id,request,won,reason:key()})
 assert.throws(()=>run(a,'refunded',{id,request,won,reason:key()}))
}
assert.equal(view(s,a).sums.live.net,0)
assert.equal(s.wallet.cust,3)
assert.equal(view(s,b).history.reduce((n,e)=>n+e.delta,0),3)
const base=Date.now(),day=86400000
for(const id of ['active','done','orphan','shared'])run(b,'file',{key:id})
function order(id){return run(b,'order',{use:1,options:['bg'],photos:[{id}]}).receipt}
run(b,'cancel',{id:order('done')})
run(b,'cancel',{id:order('shared')})
order('shared');order('active')
assert.deepEqual(sweep(s,base+day-1),[])
assert.deepEqual(sweep(s,base+2*day),['orphan'])
assert.deepEqual(sweep(s,base+31*day),['done','orphan'])
assert.throws(()=>fileAccess(s,b,'done'))
assert.throws(()=>order('done'))
fileAccess(s,b,'active');fileAccess(s,b,'shared')
const register={op:'register'}
let i=0
assert.equal((await account(register,async()=>new Response('{}',{status:i++?200:503}))).status,200)
assert.equal(i,2)
i=0
assert.equal((await account(register,async()=>{i++;throw Error()})).status,503)
assert.equal(i,2)
i=0
assert.equal((await account(register,async()=>{i++;return new Response('{}',{status:400})})).status,400)
assert.equal(i,1)
await assert.rejects(account({op:'createApplication'},async()=>{throw Error()}))
console.log('PASS refunds, ledger, isolation, retention, signup recovery')
