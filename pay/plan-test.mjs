// 홈페이지 용량 플랜 시험. 메모리 저장소와 모의 페이플만 쓴다. 실행: node --no-warnings pay/plan-test.mjs
import assert from 'node:assert/strict'
if(process.env.VERCEL||process.env.GP_TEST_DB&&process.env.GP_TEST_DB!==':memory:')process.exit(1)
process.env.GP_TEST_DB=':memory:'
const {read,change}=await import('../studio/database.mjs')
const {project,dashboard}=await import('../studio/projects.mjs')
const {day,later}=await import('../studio/cycles.mjs')
const {report}=await import('../studio/production.mjs'),{reminders}=await import('../studio/notices.mjs')
const engine=await import('./engine.mjs'),ledger=await import('./ledger.mjs'),{answer,faults}=await import('./mock.mjs')
const {tierOf,planOf,room,usage,started,PLANS,GB,gap,size}=await import('../studio/site/plans.mjs')
const uuid=()=>crypto.randomUUID(),warn=console.warn;console.warn=()=>{}
const boss={id:'boss',role:'owner',email:'boss@t.kr'},a={id:'a',role:'customer',email:'a@t.kr',shopName:'온빵집'},b={id:'b',role:'customer',email:'b@t.kr'}
const S=async()=>(await read()).value,get=async id=>ledger.locate(await S(),id).o
const act=(u,id,action,x={})=>change(s=>{const o=s.orders.find(o=>o.receipt===id);return project(s,u,{action,id,token:uuid(),version:o?.log.length,...x})})
const denied=(fn,re)=>assert.rejects(fn,e=>e.status>=400&&e.status<500&&(!re||re.test(e.message)))
const card=async(id,choice='ok')=>{const p=await engine.begin(a,id,'card');return engine.back(p.oid,await answer(p,choice))}
// 결제한 지 n일이 지난 것처럼 날짜를 당긴다
const ago=(id,n)=>change(s=>{const p=s.orders.find(o=>o.receipt===id).plan,m=v=>new Date(Date.parse(v)-n*86400000).toISOString().slice(0,10);p.end=m(p.end);p.at=new Date(Date.parse(p.at)-n*86400000).toISOString();for(const b of p.bills){b.previous=m(b.previous);b.end=m(b.end);b.date=m(b.date)}return {}})
async function site(){
 const {id}=await change(s=>{for(const o of s.orders)if(o.kind==='service')o.date='2026-01-01T00:00:00Z';return project(s,a,{action:'create',token:uuid(),service:'메뉴 사진',shop:'온빵집',note:'신청 '+uuid(),consent:true})})
 await act(boss,id,'quote',{price:99000,limit:1,note:'작업 범위'});await act(a,id,'accept',{price:99000,consent:true,signer:'홍길동'})
 const p=await engine.begin(a,id,'pay');await engine.back(p.oid,await answer(p,'ok'))
 await change(s=>{const o=s.orders.find(o=>o.receipt===id);o.site='S-'+id;o.status='정식 운영';return {}});return id
}
const pick=(id,tier,u=a,price=PLANS[tier]?.price)=>act(u,id,'hostPlan',{tier,price})
const today=day(),month=later(today,Number(today.slice(-2)))

// 1. 신청만 하면 기본 그대로, 카드를 등록하면 바로 첫 달을 결제한다
let id=await site();assert.equal(tierOf(await get(id)),'base')
await denied(()=>pick(id,'p15',a,100),/금액/);await denied(()=>pick(id,'base',a,0));await denied(()=>pick(id,'p15',b));await denied(()=>pick(id,'p15',boss))
await pick(id,'p15');let o=await get(id);assert.equal(tierOf(o),'base');assert(!started(o));assert.equal(dashboard(await S(),a,false).rows.find(x=>x.receipt===id).cycle,null,'결제 전에는 이용 중으로 보이지 않는다')
assert.equal(reminders(structuredClone(await S()),today).ids.length,0);assert.equal(report(await S(),false).mrr,0)
await card(id);o=await get(id);assert.equal(tierOf(o),'p15');assert.equal(o.plan.bills.length,1);assert.equal(o.plan.bills[0].price,9900);assert.equal(o.plan.end,month);assert(o.plan.auto.on&&!o.paying);assert.equal(planOf(o).clean,true)
assert.equal(report(await S(),false).mrr,9900);await engine.daily();assert.equal((await get(id)).plan.bills.length,1,'같은 달에 두 번 결제하지 않는다')
await denied(()=>pick(id,'p15'),/이미/);await denied(()=>act(boss,id,'payPlan',{end:o.plan.end,price:9900,reference:'x'}),/자동결제로만/)
console.log('PASS 신청, 첫 결제')

// 2. 종료일에 자동으로 한 달 더 결제한다. 하루 늦어도 쓰던 플랜은 그대로다
await ago(id,gap(today,month));o=await get(id);assert.equal(o.plan.end,today);await Promise.allSettled([engine.bill(id),engine.bill(id)]);o=await get(id);assert.equal(o.plan.bills.length,2);assert.equal(o.plan.end,month);assert.equal(tierOf(o),'p15')
console.log('PASS 다음 달 자동결제')

// 3. 올리면 바로 결제하고 남은 날의 값만큼 더한다
await ago(id,10);o=await get(id);const left=gap(today,o.plan.end),more=Math.floor(left*9900/39000)
await pick(id,'p100');assert.equal(tierOf(await get(id)),'p15','결제 전에는 바뀌지 않는다');let p=await engine.bill(id);assert.equal(p.amount,39000);o=await get(id);assert.equal(tierOf(o),'p100');assert(!o.plan.next);assert.equal(o.plan.price,39000);assert.equal(o.plan.auto.price,39000);assert.equal(gap(month,o.plan.end),more);assert.equal(ledger.due(o),null)
// 남은 날이 한 달보다 길어도 다음 결제는 종료일에 새 금액으로 한다
await ago(id,gap(today,o.plan.end));p=await engine.bill(id);assert.equal(p.amount,39000);o=await get(id);assert.equal(o.plan.bills.length,4)
console.log('PASS 바로 올리기, 남은 기간')

// 4. 올리는 결제가 거절되면 쓰던 플랜과 자동결제가 그대로다. 다시 시도할 수 있다
id=await site();await pick(id,'p15');await card(id);const before=await get(id);await pick(id,'p30');faults.charge='deny';p=await engine.bill(id);delete faults.charge
assert.equal(p.state,'failed');o=await get(id);assert.equal(tierOf(o),'p15');assert(!o.plan.next&&!o.paying&&o.plan.auto.on&&!o.plan.auto.fail);assert.equal(o.plan.end,before.plan.end);assert.equal(o.plan.bills.length,1)
await new Promise(r=>setTimeout(r,3));await pick(id,'p30');p=await engine.bill(id);assert.equal(p.state,'paid');assert.equal(tierOf(await get(id)),'p30')
// 응답을 잃어버려도 두 번 결제하지 않고 아침에 확인해 반영한다
await pick(id,'p100');faults.charge='late';faults.find='lost';await engine.bill(id).catch(()=>null);delete faults.find;o=await get(id);assert.equal(tierOf(o),'p30');await denied(()=>pick(id,'p15'),/결제를 확인/);await engine.daily();o=await get(id);assert.equal(tierOf(o),'p100');assert.equal(o.plan.bills.filter(b=>b.tier==='p100').length,1)
console.log('PASS 올리기 실패, 응답 유실')

// 5. 내리면 결제한 날까지 그대로 쓰고 다음 결제부터 바뀐다. 취소도 된다
await pick(id,'p15');o=await get(id);assert.equal(tierOf(o),'p100');assert.equal(ledger.due(o),null);await pick(id,'p100');assert(!(await get(id)).plan.next)
await pick(id,'p15');await ago(id,gap(today,(await get(id)).plan.end));p=await engine.bill(id);assert.equal(p.amount,9900);o=await get(id);assert.equal(tierOf(o),'p15');assert.equal(o.plan.price,9900);assert(!o.plan.next)
console.log('PASS 내리기')

// 6. 해지하면 결제한 날까지 쓰고 기본으로 돌아간다. 다시 신청하면 새로 결제한다
await engine.quit(id,a.id);o=await get(id);assert.equal(tierOf(o),'p15');assert(o.plan.stop&&!o.plan.auto.on);await engine.daily();assert.equal((await get(id)).plan.bills.length,o.plan.bills.length)
await pick(id,'p15');await card(id);o=await get(id);assert(o.plan.auto.on&&!o.plan.stop);const n=o.plan.bills.length;assert.equal(ledger.due(o),null,'남은 기간이 있으면 다시 켜도 결제하지 않는다')
await engine.quit(id,a.id);await ago(id,gap(today,o.plan.end)+5);assert.equal(tierOf(await get(id)),'base');assert.equal(planOf(await get(id)).clean,undefined)
await pick(id,'p30');await card(id);o=await get(id);assert.equal(tierOf(o),'p30');assert.equal(o.plan.bills.length,n+1);assert.equal(o.plan.end,month)
console.log('PASS 해지, 다시 켜기, 다시 신청')

// 7. 전액 취소하면 그 전 플랜으로 돌아가고 자동결제를 멈춘다. 같은 날 다시 신청해도 결제된다
await engine.giveBack(o.plan.bills.at(-1).reference,15000);o=await get(id);assert.equal(tierOf(o),'base');assert(!o.plan.auto.on);await engine.daily();assert.equal((await get(id)).plan.bills.length,n+1)
await pick(id,'p15');await card(id);o=await get(id);assert.equal(tierOf(o),'p15');assert.equal(o.plan.bills.length,n+2)
const end=o.plan.end;await pick(id,'p100');await engine.bill(id);o=await get(id);assert.equal(tierOf(o),'p100');await engine.giveBack(o.plan.bills.at(-1).reference,39000);o=await get(id);assert.equal(tierOf(o),'p15','올린 결제를 취소하면 쓰던 플랜으로');assert.equal(o.plan.end,end);assert.equal(o.plan.price,9900)
console.log('PASS 결제 취소, 같은 날 다시 신청')

// 8. 세 번 결제하지 못하면 며칠 뒤 기본으로 돌아간다
id=await site();await pick(id,'p15');await card(id);await ago(id,gap(today,month));const plus=k=>new Date(Date.parse(today)+k*86400000).toISOString().slice(0,10)
for(const k of [0,1,3]){await change(s=>{const x=s.orders.find(o=>o.receipt===id).plan.auto.fail;if(x)x.next=plus(k);return {}});faults.charge='deny';await engine.bill(id,plus(k));delete faults.charge}
o=await get(id);assert(!o.plan.auto.on&&/세 번/.test(o.plan.auto.why));assert.equal(tierOf(o,plus(4)),'p15');assert.equal(tierOf(o,plus(5)),'base');await pick(id,'p15');await card(id);assert.equal(tierOf(await get(id)),'p15')
console.log('PASS 결제 실패 세 번')

// 9. 용량: 지금 쓰는 사진만 세고, 문의 사진과 기록에만 남은 사진은 세지 않는다
const site1={receipt:'H1',photos:[{dataUrl:'img-1'},{dataUrl:'img-2',old:true},{dataUrl:'img-3',lead:'x'}]},files=[{id:'img-1',site:'H1',size:300*1048576},{id:'img-2',site:'H1',size:5*GB},{id:'img-3',size:5*GB},{id:'img-4',site:'H1',size:100*1048576},{id:'img-5',site:'H2',size:5*GB},{id:'img-6',site:'H1',size:5*GB,deleted:'x'}]
assert.deepEqual(usage({files},site1),{photos:2,used:400*1048576});files.push({id:'img-7',site:'H1',size:624*1048576});let r=room({files},site1,null);assert(r.full&&r.cap===GB&&r.tier==='base'&&!r.paid);r=room({files},site1,await get(id));assert(!r.full&&r.cap===15*GB&&r.paid&&r.auto);assert.equal(size(GB),'1GB');assert.equal(size(1.5*GB),'1.5GB');assert.equal(size(0),'0KB')
// 월 관리를 쓰는 곳은 섞이지 않는다
id=await site();await act(boss,id,'plan',{price:19900,until:month});await denied(()=>pick(id,'p15'),/월 관리/);assert.equal(tierOf(await get(id)),'base')
console.log('PASS 용량 계산, 월 관리와 구분')
console.warn=warn
