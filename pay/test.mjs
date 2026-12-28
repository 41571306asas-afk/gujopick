// 카드 결제 시험. 메모리 저장소와 모의 페이플만 쓴다. 실행: node --no-warnings pay/test.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
if(process.env.VERCEL||process.env.GP_TEST_DB&&process.env.GP_TEST_DB!==':memory:')process.exit(1)
process.env.GP_TEST_DB=':memory:'
const {read,change}=await import('../studio/database.mjs')
const {apply}=await import('../studio/workflow.mjs')
const {project,dashboard}=await import('../studio/projects.mjs')
const {day}=await import('../studio/cycles.mjs')
const {report}=await import('../studio/production.mjs')
const payple=await import('./payple.mjs'),engine=await import('./engine.mjs'),ledger=await import('./ledger.mjs')
const {answer,faults,reply}=await import('./mock.mjs')
const uuid=()=>crypto.randomUUID(),warn=console.warn;console.warn=()=>{}
const boss={id:'boss',role:'owner',email:'boss@t.kr'},a={id:'a',role:'customer',email:'a@t.kr',shopName:'온빵집'},b={id:'b',role:'customer',email:'b@t.kr'}
const S=async()=>(await read()).value,get=async id=>ledger.locate(await S(),id).o
const act=(u,id,action,x={})=>change(s=>{const o=s.orders.find(o=>o.receipt===id);return project(s,u,{action,id,token:uuid(),version:o?.log.length,...x})})
async function order(u=a,price=99000,service='메뉴 사진'){
 const {id}=await change(s=>{for(const o of s.orders)if(o.kind==='service')o.date='2026-01-01T00:00:00Z';return project(s,u,{action:'create',token:uuid(),service,shop:'온빵집',note:'신청 '+uuid(),consent:true})})
 await act(boss,id,'quote',{price,limit:1,note:'작업 범위'});await act(u,id,'accept',{price,consent:true,signer:'홍길동'});return id
}
const pay=async(id,u=a,choice='ok',what='pay')=>{const p=await engine.begin(u,id,what);return [p.oid,await answer(p,choice)]}
const denied=(fn,re)=>assert.rejects(fn,e=>e.status>=400&&e.status<500&&(!re||re.test(e.message)))
const captured=async oid=>{const r=await reply(new URL('https://democpay.payple.kr/php/PayChkActList.php'),{PCD_PAY_OID:oid});return r.PCD_DATA.PCD_CONTENT[0]}
const shift=async(oid,ms)=>{const {digest}=await import('../studio/workflow.mjs');await change(v=>{for(const k of ['at','tried'])if(v[k])v[k]=new Date(Date.parse(v[k])-ms).toISOString();return {}},'doc-'+digest('pay|'+oid))}

// 1. 정상 결제: 입금 확인과 같은 결과, 두 번 돌아와도 한 번만 반영
let id=await order(),[oid,f]=await pay(id)
const twice=await Promise.allSettled([engine.back(oid,f),engine.back(oid,f),engine.back(oid,f)])
assert(twice.some(x=>x.status==='fulfilled'&&x.value.applied))
let o=await get(id);assert.equal(o.status,'제작 중');assert.equal(o.deposit,oid);assert.equal(o.card.oid,oid);assert(!o.paying&&o.paid);assert.equal(o.log.filter(e=>/카드 결제/.test(e.note)).length,1)
await engine.back(oid,f);await engine.resolve(oid);assert.equal((await get(id)).log.length,o.log.length,'다시 불러도 그대로')
await denied(()=>engine.begin(a,id,'pay'));await denied(()=>engine.begin(b,id,'pay'))
const seen=dashboard(await S(),a,false).rows.find(x=>x.receipt===id);assert(!('oid' in seen.card)&&!('deposit' in seen)&&!('tries' in seen))
console.log('PASS 카드 결제 한 번만 반영')

// 2. 금액을 바꾸거나, 주문이 바뀌거나, 창을 닫으면 승인하지 않는다
id=await order();[oid,f]=await pay(id);await denied(()=>engine.back(oid,{...f,PCD_PAY_TOTAL:'100'}),/금액/);assert(!await captured(oid));assert.equal((await engine.attempt(oid)).state,'ready')
const [other]=await pay(await order());await denied(()=>engine.back(other,f));assert(!await captured(other))
await act(a,id,'cancel',{note:'취소'});await denied(()=>engine.back(oid,f),/바뀌었습니다/);assert(!await captured(oid));assert.equal((await engine.attempt(oid)).state,'failed')
id=await order();for(const c of ['close','deny']){const [x,y]=await pay(id,a,c),p=await engine.back(x,y);assert.equal(p.state,'failed');assert.equal(p.closed,c==='close')}
assert.equal((await get(id)).status,'입금 대기')
console.log('PASS 금액 조작, 취소된 주문, 창 닫기')

// 3. 두 창에서 동시에 결제해도 한 건만 승인된다. 결제 중에는 수동 입금 확인과 취소도 막힌다
const two=[await pay(id),await pay(id)];await Promise.allSettled(two.map(([x,y])=>engine.back(x,y)))
assert.equal((await Promise.all(two.map(([x])=>captured(x)))).filter(Boolean).length,1);assert.equal((await get(id)).status,'제작 중')
id=await order();[oid,f]=await pay(id);faults.confirm='lost';let p=await engine.back(oid,f);assert.equal(p.state,'unknown');assert((await get(id)).paying)
await denied(()=>act(boss,id,'paid',{price:99000,note:'이체1'}),/카드로 결제/);await denied(()=>act(a,id,'cancel',{note:'x'}));await denied(()=>engine.begin(a,id,'pay'),/확인하고 있습니다/)
await shift(oid,1300000);p=await engine.resolve(oid);assert.equal(p.state,'failed');assert(!(await get(id)).paying)
await act(boss,id,'paid',{price:99000,note:'이체1'});assert.equal((await get(id)).status,'제작 중')
console.log('PASS 동시 결제, 승인 안 된 응답 유실')

// 4. 승인됐는데 응답만 잃어버린 경우: 거래내역으로 찾아 반영한다
id=await order();[oid,f]=await pay(id);faults.confirm='late';p=await engine.back(oid,f);assert(p.applied);assert.equal((await get(id)).card.oid,oid)
id=await order();[oid,f]=await pay(id);faults.confirm='late';faults.find='lost';p=await engine.back(oid,f).catch(()=>null);assert(!(await get(id)).paid);delete faults.find
await engine.daily();assert((await get(id)).paid,'아침 확인에서 반영')
console.log('PASS 승인됐지만 응답을 잃은 결제')

// 5. 돈은 나갔는데 주문에 적을 수 없으면 바로 돌려준다
id=await order();[oid,f]=await pay(id);faults.confirm='late';faults.find='lost';await engine.back(oid,f).catch(()=>null);delete faults.find
await change(s=>{const o=s.orders.find(o=>o.receipt===id);o.status='취소됨';return {}});p=await engine.resolve(oid)
assert(p.orphan&&p.refunded===99000);assert.equal((await captured(oid)).PCD_PAY_TOTAL,0);assert(!(await get(id)).paid&&!(await get(id)).paying)
id=await order();[oid,f]=await pay(id);faults.confirm='late';faults.find='lost';await engine.back(oid,f).catch(()=>null);delete faults.find
await change(s=>{s.orders.find(o=>o.receipt===id).status='취소됨';return {}});faults.cancel='deny';await engine.resolve(oid);assert((await S()).audit.some(x=>x.label==='서비스 · 결제 확인 필요'));await engine.daily();assert.equal((await engine.attempt(oid)).refunded,99000,'다음 날 다시 돌려준다')
console.log('PASS 반영할 수 없는 결제 자동 취소')

// 6. 환불: 고객 요청 → 대표가 카드 취소. 페이플 관리자에서 직접 취소한 건도 맞춘다
id=await order();[oid,f]=await pay(id);await engine.back(oid,f);await act(a,id,'dispute',{price:40000,note:'일부 취소'})
await Promise.allSettled([engine.giveBack(oid,40000),engine.giveBack(oid,40000)]);o=await get(id);assert.equal(o.refund,40000);assert.equal(o.refundHistory.length,1);assert.equal(o.status,'제작 중');assert(!o.claim);assert.equal((await captured(oid)).PCD_PAY_TOTAL,59000)
await denied(()=>engine.giveBack(oid,60000),/금액/)
await payple.cancel({oid,paidAt:o.card.at,amount:59000});await engine.resolve(oid);await engine.resolve(oid);o=await get(id);assert.equal(o.refund,99000);assert.equal(o.refundHistory.length,2);assert.equal(o.status,'취소됨')
id=await order();[oid,f]=await pay(id);await engine.back(oid,f);await act(a,id,'dispute',{price:99000,note:'전액'});faults.cancel='late';await engine.giveBack(oid,99000);o=await get(id);assert.equal(o.refund,99000);assert.equal(o.refundHistory.length,1);assert.equal(o.status,'취소됨')
id=await order();[oid,f]=await pay(id);await engine.back(oid,f);await act(a,id,'dispute',{price:99000,note:'전액'});faults.cancel='deny';await denied(()=>engine.giveBack(oid,99000),/실패/);assert.equal((await get(id)).status,'환불 검토');await engine.giveBack(oid,99000);assert.equal((await get(id)).status,'취소됨')
console.log('PASS 부분 취소, 전액 취소, 직접 취소, 취소 응답 유실')

// 7. 메뉴 사진 크레딧
const buy=async()=>(await change(s=>({result:apply(s,a,{op:'buy',plan:'pack10',key:uuid()})}))).result.receipt
id=await buy();[oid,f]=await pay(id);await engine.back(oid,f);await engine.resolve(oid);assert.equal((await S()).wallet.a,10);assert.equal((await get(id)).method,'카드 결제')
await change(s=>({result:apply(s,a,{op:'refund',id,amount:4,reason:'남음',key:uuid()})}));let hold=(await get(id)).hold;await engine.giveBack(oid,hold.won);o=await get(id);assert.equal(o.refunded,7960);assert.equal(o.status,'부분 환불');assert.equal((await S()).wallet.a,6)
await payple.cancel({oid,paidAt:o.card.at,amount:19900-7960});await engine.resolve(oid);assert.equal((await S()).wallet.a,0);assert.equal((await get(id)).status,'전액 환불')
console.log('PASS 크레딧 충전과 취소')

// 8. 월 관리 자동결제
const plan=async(left,price=19900)=>{const id=await order();const [x,y]=await pay(id);await engine.back(x,y);await act(boss,id,'plan',{price,until:day()});await change(s=>{const p=s.orders.find(o=>o.receipt===id);p.plan.end=p.until=day(Date.now()+left*86400000);return {}});return id}
const monthly=await plan(5);id=monthly;[oid,f]=await pay(id,a,'ok','card');p=await engine.back(oid,f);assert.equal(p.state,'done');o=await get(id);assert(o.plan.auto.on&&!o.plan.bills.length,'종료일 전에는 결제하지 않는다')
assert(!JSON.stringify(await S()).includes(f.PCD_PAYER_ID)&&!JSON.stringify(dashboard(await S(),a,false)).includes(f.PCD_PAYER_ID),'빌링키는 주문에 남기지 않는다')
const end=o.plan.end;await Promise.allSettled([engine.bill(id,end),engine.bill(id,end)]);o=await get(id);assert.equal(o.plan.bills.length,1);assert(o.plan.end>end&&!o.paying);await engine.bill(id,end);assert.equal((await get(id)).plan.bills.length,1)
// 실패하면 1일, 3일 뒤 다시. 세 번이면 멈춘다
id=await plan(5);[oid,f]=await pay(id,a,'ok','card');await engine.back(oid,f);let e0=(await get(id)).plan.end;const plus=n=>new Date(Date.parse(e0)+n*86400000).toISOString().slice(0,10)
const failOn=async n=>{await change(s=>{const x=s.orders.find(o=>o.receipt===id).plan.auto.fail;if(x)x.next=n===1?plus(1):plus(3);return {}});faults.charge='deny';return engine.bill(id,plus(n))}
await failOn(0);o=await get(id);assert.equal(o.plan.auto.fail.n,1);assert.equal(await engine.bill(id,e0),null,'같은 날 다시 청구하지 않는다');delete faults.charge
await failOn(1);assert.equal((await get(id)).plan.auto.fail.n,2);await failOn(3);o=await get(id);assert(!o.plan.auto.on&&/세 번/.test(o.plan.auto.why)&&!o.plan.bills.length&&!o.paying)
id=await plan(0);[oid,f]=await pay(id,a,'ok','card');faults.charge='dead';await engine.back(oid,f);o=await get(id);assert(!o.plan.auto.on&&/다시 등록/.test(o.plan.auto.why))
// 종료일이 지난 뒤 등록하면 바로 결제, 응답을 잃어도 한 번만
id=await plan(-3);[oid,f]=await pay(id,a,'ok','card');faults.charge='late';await engine.back(oid,f);o=await get(id);assert.equal(o.plan.bills.length,1);assert(o.plan.end>day())
const bill=o.plan.bills[0].reference;await engine.giveBack(bill,19900);o=await get(id);assert.equal(o.plan.bills[0].refunds[0].amount,19900);assert.equal(o.plan.end,o.plan.bills[0].previous)
// 해지하면 결제하지 않고 카드도 지운다
await engine.quit(id,'a');assert.equal(await engine.bill(id,'2030-01-01'),null);await denied(()=>engine.quit(id,'b'))
id=await plan(5);[oid,f]=await pay(id,a,'ok','card');await engine.back(oid,f);await act(a,id,'stopPlan',{end:(await get(id)).plan.end});assert.equal(await engine.bill(id,'2030-01-01'),null);await engine.daily();assert(!(await get(id)).plan.auto.on);assert(!(await payple.member(f.PCD_PAYER_ID)).ok,'페이플에서도 카드 해지')
await engine.giveBack((await get(monthly)).card.oid,99000);assert.equal(dashboard(await S(),a,false).rows.find(x=>x.receipt===monthly).cycle,null,'취소된 주문의 월 관리는 화면에 그리지 않는다')
const m=report(await S(),false);assert(m.returned>0&&m.paid>0)
console.log('PASS 월 관리 자동결제, 재시도, 해지')

// 9. 주소와 권한
const {default:handler}=await import('../api/pay.js')
const call=async(req)=>{const r={code:200,headers:{},setHeader(k,v){this.headers[k]=v},status(c){this.code=c;return this},json(d){this.body=d;return this},send(d){this.body=d;return this},end(){return this}};await handler({query:{},headers:{host:'t.kr'},method:'POST',...req},r);return r}
const json={host:'t.kr',origin:'https://t.kr','content-type':'application/json'}
assert.equal((await call({headers:{...json,origin:'https://evil.kr'},body:{op:'view',id}})).code,403);assert.deepEqual((await call({headers:json,body:{op:'view',id}})).body,{login:true});assert.deepEqual((await call({headers:json,body:{op:'refund',id,amount:1}})).body,{login:true})
assert.equal((await call({method:'GET'})).code,403);assert.equal((await call({query:{hook:''},body:{PCD_PAY_OID:'GPCNOPE',PCD_WEBHOOK_TYPE:'PAYMENT',PCD_PAY_RST:'success'}})).code,200)
// 위조한 알림: 결제하지 않은 주문은 그대로다
id=await order();[oid]=await pay(id);await shift(oid,120000);await call({query:{hook:''},body:{PCD_WEBHOOK_TYPE:'PAYMENT',PCD_PAY_RST:'success',PCD_PAY_OID:oid,PCD_PAY_TOTAL:'99000'}});assert(!(await get(id)).paid)
id=await order();[oid,f]=await pay(id);const r=await call({query:{back:oid},headers:{host:'t.kr',origin:'https://democpay.payple.kr'},body:f});assert.equal(r.code,200);assert(r.body.includes('/checkout.html?main='+id));assert((await get(id)).paid)
// 운영은 라이브 키가 있을 때만 켜진다
const keep={...process.env},mode=x=>{for(const k of ['VERCEL','VERCEL_ENV','PAYPLE_MODE','PAYPLE_CST_ID','PAYPLE_CUST_KEY','PAYPLE_CLIENT_KEY','PAYPLE_REFUND_KEY'])delete process.env[k];Object.assign(process.env,x);const m=payple.mode();for(const k of Object.keys(x))delete process.env[k];Object.assign(process.env,keep);return m}
const keys={PAYPLE_CST_ID:'x',PAYPLE_CUST_KEY:'x',PAYPLE_CLIENT_KEY:'x',PAYPLE_REFUND_KEY:'x'},prod={VERCEL:'1',VERCEL_ENV:'production'},pre={VERCEL:'1',VERCEL_ENV:'preview'}
assert.equal(mode(prod),'off');assert.equal(mode({...prod,...keys,PAYPLE_MODE:'test'}),'off');assert.equal(mode({...prod,...keys}),'off');assert.equal(mode({...prod,...keys,PAYPLE_MODE:'live'}),'live');assert.equal(mode({...pre,...keys,PAYPLE_MODE:'live'}),'mock');assert.equal(mode({...pre,...keys,PAYPLE_MODE:'test'}),'test');assert.equal(mode(pre),'mock')
console.log('PASS 위조 알림, 권한, 운영 스위치')
if(process.env.PAY_DUMP){const s=await S();fs.writeFileSync(process.env.PAY_DUMP,JSON.stringify({orders:s.orders,creditOrders:s.creditOrders}))}
console.warn=warn
