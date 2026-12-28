// 카드 결제 단계별 주문을 JSON으로 찍는다. tests/pay_sales.sql 에서 인센티브 장부를 맞춰 본다.
if(process.env.VERCEL)process.exit(1)
process.env.GP_TEST_DB=':memory:'
const {read,change}=await import('../studio/database.mjs'),{apply}=await import('../studio/workflow.mjs'),{project}=await import('../studio/projects.mjs'),{day}=await import('../studio/cycles.mjs')
const engine=await import('./engine.mjs'),{answer}=await import('./mock.mjs')
const uuid=()=>crypto.randomUUID(),boss={id:'boss',role:'owner',email:'boss@t.kr'},a={id:'a',role:'customer',email:'card@t.kr',shopName:'카드가게'},out=[]
const act=(u,id,action,x={})=>change(s=>project(s,u,{action,id,token:uuid(),version:s.orders.find(o=>o.receipt===id)?.log.length,...x}))
const save=async step=>{const s=(await read()).value;out.push({step,rows:[...s.orders.map(o=>({cat:'orders',id:o.receipt,body:o})),...s.creditOrders.map(o=>({cat:'creditOrders',id:o.receipt,body:o}))]})}
const pay=async(id,what)=>{const p=await engine.begin(a,id,what);return engine.back(p.oid,await answer(p,'ok'))}
const {id}=await act(a,undefined,'create',{service:'홈페이지',shop:'카드가게',note:'신청',consent:true})
await change(s=>{const o=s.orders[0];o.choice=0;return {}});await act(boss,id,'quote',{price:99000,limit:1,note:'범위'});await act(a,id,'accept',{price:99000,consent:true,signer:'홍길동'})
const p=await pay(id);await save('홈페이지 카드 결제');await engine.resolve(p.oid);await save('같은 결제 다시 알림')
await act(boss,id,'plan',{price:19900,until:day()});await pay(id,'card');await save('월 관리 자동결제')
await engine.giveBack((await read()).value.orders[0].plan.bills[0].reference,19900);await save('월 관리 카드 취소')
await act(a,id,'dispute',{price:99000,note:'취소'});await engine.giveBack(p.oid,99000);await save('홈페이지 카드 취소')
const {result}=await change(s=>({result:apply(s,a,{op:'buy',plan:'pack10',key:uuid()})}));await pay(result.receipt);await save('메뉴 사진 카드 결제')
process.stdout.write(JSON.stringify(out))
