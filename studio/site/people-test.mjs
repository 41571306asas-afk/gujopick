// 고객별 홈페이지(총관리자 전용)의 안전 규칙을 실제 API 처리기로 확인한다: 대표만 열고, 읽기만 하고, 손님 정보는 나가지 않는다.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
if(process.env.VERCEL)throw Error('Run offline')
process.env.GP_TEST_DB=':memory:'
global.fetch=()=>{throw Error('No external requests')}
const {default:projects}=await import('../../api/projects.js'),{default:account}=await import('../../api/account.js'),{change,read}=await import('../database.mjs'),{digest}=await import('../workflow.mjs'),{docId}=await import('./store.mjs'),{moneyOf}=await import('./people.mjs'),{default:shopApi}=await import('../../api/shop.js'),{default:pay}=await import('../../api/pay.js'),{latest}=await import('../../templates/registry.mjs')
const jar={},call=async(who,o)=>{let status=200,body;const res={setHeader(k,v){if(k==='Set-Cookie')jar[who]=v.split(';')[0]},status(v){status=v;return this},send(x){body=x;return this},json(x){body=x;return this},end(){return this}};await (o.fn||projects)({method:'POST',query:{},...o,headers:{origin:'https://t.local',host:'t.local','content-type':'application/json',cookie:jar[who]||'',...o.headers}},res);return {status,body}}
const api=async(who,b,ok=200)=>{const r=await call(who,{body:b});assert.equal(r.status,ok,JSON.stringify([b.action,r.body]).slice(0,300));return r.body}
for(const who of ['owner','staff','a','b'])assert.equal((await call(who,{fn:account,body:{op:'register',p:{email:who+who+'@example.invalid',password:randomUUID()}}})).status,200)
for(const who of ['owner','staff'])await change(s=>{s.user.role=who;return {}},'session-'+digest(jar[who].split('=')[1]))
let reg=2e9;const info=shop=>({shop,owner:'시험대표',registration:String(++reg),phone:'0200000000',address:'서울 중구 세종대로 110'})
const make=async(who,shop)=>(await api(who,{action:'site.create',template:Object.keys(latest)[0],industry:'중고노트북 매입',info:info(shop)})).id
const a1=await make('a','가게하나'),a2=await make('a','가게둘'),b1=await make('b','다른가게')
let o=await api('a',{action:'site.open',id:a1});await api('a',{action:'site.publish',id:a1,rev:o.rev,consent:true,facts:true})
const key=(await api('a',{action:'site.open',id:a1})).site.order.key
assert.equal((await call('guest',{query:{lead:key},headers:{origin:'null','content-type':'text/plain'},body:JSON.stringify({name:'비밀손님',phone:'010-1234-9876',item:'x',message:'비밀내용',consent:'on'})})).status,200)

// 1. 대표가 아니면 아무것도 열지 못한다.
for(const who of ['a','b','staff','guest'])for(const x of [{action:'own.list'},{action:'own.person',key:'x'},{action:'own.see',id:a1,do:'open'},{action:'own.leads',id:a1},{action:'own.trade',key:'x'},{action:'own.order',id:'x'},{action:'own.home',key:'x'},{action:'own.board',id:a1},{action:'own.desk',id:a1},{action:'own.sale',id:a1,order:'x'}]){const r=await call(who,{body:x});assert.equal(r.status,who.length===1?403:401,who);assert.deepEqual(Object.keys(r.body),['error'])}
// 2. 고객마다 따로 묶인다.
const {people}=await api('owner',{action:'own.list'}),A=people.find(p=>p.email.startsWith('aa@')),B=people.find(p=>p.email.startsWith('bb@'));assert.equal(people.length,2);assert.equal(A.n,2);assert.equal(B.n,1);assert.deepEqual(A.count,{free:1,draft:1});assert.deepEqual([...A.shops].sort(),['가게둘','가게하나'])
const dump=async()=>{const {audit,...s}=(await read()).value,rows=[];for(const id of [a1,a2,b1])for(const k of ['site','leads','hits'])rows.push(await read(docId(k,id)));return JSON.stringify([s,rows])},before=await dump(),logs=async()=>(await read()).value.audit.filter(x=>x.op==='see')
const P=await api('owner',{action:'own.person',key:A.key});assert.deepEqual(P.sites.map(s=>s.id).sort(),[a1,a2].sort());assert.equal(P.sites.find(s=>s.id===a1).n.fresh,1);await api('owner',{action:'own.person',key:'없음'},404)
// 3. 관리 화면은 고객이 보는 것과 같고, 연 기록은 한 시간에 한 번만 남는다.
const see=(d,x={},ok=200)=>api('owner',{action:'own.see',id:a1,do:d,...x},ok),mine=await api('a',{action:'site.open',id:a1}),got=await see('open')
assert.deepEqual(got.draft,mine.draft);assert.equal(got.leads,1);assert.equal(got.who,A.key);await see('open');assert.equal((await logs()).length,1);assert.equal((await logs())[0].id,a1)
assert((await see('version',{v:'live'})).doc);assert.equal((await see('stats')).days.length,30);if((await import('qrcode').catch(()=>null))?.default?.toDataURL)assert.match((await see('qr')).src,/^data:image\/png/) // 부품이 없는 기기에서는 건너뛴다
// 4. 바꾸는 작업과 손님 문의는 통로가 없다.
for(const d of ['save','publish','order','restore','reset','switch','design','plain','remove','leads','lead','alerts','create','list','','constructor',['save'],undefined])await see(d,{rev:got.rev,doc:got.draft,consent:true,lead:'x',status:'삭제',v:1,mode:'all'},403)
for(const id of [a1,a2,b1])for(const x of ['site.open','site.save','site.leads','site.remove'])await api('owner',{action:x,id,rev:1,doc:got.draft},404)
assert.equal(await dump(),before,'고객 자료가 그대로');for(const x of [people,P,got,await see('stats')])assert(!/비밀손님|비밀내용|1234-9876/.test(JSON.stringify(x)),'문의함을 누르기 전에는 손님 정보가 나가지 않음')
assert(!JSON.stringify([people,P]).includes((await read('session-'+digest(jar.a.split('=')[1]))).value.user.id),'회원 번호를 내보내지 않음')
// 5. 문의함: 고객이 보는 것과 같은 내용. 처리 상태는 바꾸지 못하고, 90일 지난 문의는 나오지 않고, 연 기록이 남는다.
const lead=await api('owner',{action:'own.leads',id:a1}),his=await api('a',{action:'site.leads',id:a1});assert.deepEqual(lead.rows.map(({shop,site,...r})=>r),his.rows);assert.equal(lead.rows[0].phone,'010-1234-9876');assert.equal(lead.rows[0].shop,'가게하나')
assert.deepEqual((await api('owner',{action:'own.leads',key:A.key})).rows,lead.rows);assert.equal((await api('owner',{action:'own.leads',key:B.key})).rows.length,0);assert.equal((await logs()).filter(x=>x.what==='leads').length,1,'한 시간에 한 번만 적음');await api('owner',{action:'own.leads',id:'없음'},404)
await change(r=>{r.rows.push({...r.rows[0],id:'OLD',at:new Date(Date.now()-91*86400000).toISOString()});return {value:r}},docId('leads',a1));assert.equal((await api('owner',{action:'own.leads',id:a1})).rows.length,1);assert.equal((await read(docId('leads',a1))).value.rows.length,2,'지우는 일도 하지 않음')
// 6. 주문과 매출: 고객의 주문 관리 화면과 같은 값이고, 대표 화면에서는 아무 처리도 할 수 없다.
const shop=async(who,b,ok=200)=>{const r=await call(who,{fn:shopApi,body:b});assert.equal(r.status,ok,JSON.stringify([b.op,r.body]).slice(0,300));return r.body},buyer={n:'주문손님',p:'010-3333-4444'},to={zip:'06236',a:'비밀주소 테헤란로 1',d:'101호'}
const c1=(await api('b',{action:'site.create',way:'sample',asis:true,template:'fashion',industry:'의류 쇼핑몰',info:info('옷가게')})).id;o=await api('b',{action:'site.open',id:c1});const sk=(await api('b',{action:'site.publish',id:c1,rev:o.rev,consent:true,facts:true,prices:true})).order.key
const {goods}=await import('./pay-offers.mjs'),{original}=await import('./originals.mjs'),item=goods(original('fashion'),o.draft)[0],cart={g:[[item.n,'검정, L',1,item.p]]}
const buy=async(paid=true)=>{const q=await shop('guest',{op:'quote',key:sk,...cart}),r=await shop('guest',{op:'place',key:sk,...cart,to,total:q.total,buyer,agree:true,method:'card'});if(paid)await call('guest',{fn:pay,query:{window:r.pay.mock.split('=')[1]},body:{choice:'ok'}});return {...r,total:q.total}}
const w1=await buy(),w2=await buy(),w3=await buy(false);await shop('b',{op:'do',site:c1,id:w1.id,act:'ready'});await shop('guest',{op:'act',id:w1.id,token:w1.token,act:'cancel',reason:'하자가 있어요'});await shop('b',{op:'do',site:c1,id:w2.id,act:'refund',amount:1000,reason:'덜 보냄'})
const snap=async()=>JSON.stringify([await shop('b',{op:'board',site:c1}),await shop('b',{op:'order',site:c1,id:w1.id}),await shop('b',{op:'order',site:c1,id:w2.id})]),was=await snap(),board=await shop('b',{op:'board',site:c1})
let T=await api('owner',{action:'own.trade',key:B.key}),Q=await api('owner',{action:'own.person',key:B.key}),G=Q.shop.total;assert.deepEqual(T.orders.map(x=>x.id).sort(),[w1.id,w2.id].sort(),'결제창만 연 주문은 빠짐');assert(!T.orders.some(x=>x.id===w3.id))
assert.deepEqual([G.orders,G.paid,G.claims,G.gross,G.refunds],[2,2,1,w1.total+w2.total,1000]);assert.equal(G.gross-G.refunds,board.money.gross,'판매자 화면과 같은 매출');assert.equal(G.gross-G.refunds-G.fee-G.vat-G.pg,G.due);assert.equal(G.due,board.money.hold);assert.equal(Q.shop.months.length,1);assert.equal(Q.shop.months[0].due,G.due)
const D=await api('owner',{action:'own.order',id:w1.id});assert.equal(D.claim.reason,'하자가 있어요');assert.equal(D.buyer.p,'01033334444');assert(D.log.length>1);for(const x of [T,Q,D])assert(!/비밀주소|테헤란로/.test(JSON.stringify(x)),'받는 주소는 싣지 않음');assert(!JSON.stringify([T,Q]).includes('33334444'),'연락처는 주문을 열어야 보임');await api('owner',{action:'own.order',id:'S261230-AAAAAAA'},404)
let ps=(await api('owner',{action:'own.list'})).people;assert.deepEqual(ps.find(p=>p.key===B.key).sold,{all:G.gross-1000,month:G.gross-1000});assert.deepEqual(ps.find(p=>p.key===A.key).sold,{all:0,month:0});assert.equal((await api('owner',{action:'own.trade',key:A.key})).orders.length,0)
for(const x of ['own.do','own.refund','own.setup','own.payout'])await api('owner',{action:x,id:w1.id,key:B.key,site:c1,act:'refund',amount:1},400);assert.equal(await snap(),was,'주문이 그대로')
// 사장님 관리페이지: 고객이 로그인해서 보는 것과 똑같다.
const V=await api('owner',{action:'own.home',key:B.key});assert.deepEqual(V.sites,(await api('b',{action:'site.list'})).sites.map((x,i)=>({...x,order:V.sites[i].order})));assert.equal(V.email,B.email);await api('owner',{action:'own.home',key:'없음'},404)
{const {who,email,...x}=await api('owner',{action:'own.board',id:c1});assert.deepEqual(x,await shop('b',{op:'board',site:c1}));assert.equal(who,B.key);assert.equal((await api('owner',{action:'own.board',id:a2})).none,true);assert.deepEqual(await api('owner',{action:'own.sale',id:c1,order:w1.id}),await shop('b',{op:'order',site:c1,id:w1.id}));await api('owner',{action:'own.sale',id:a1,order:w1.id},404);await api('owner',{action:'own.board',id:'없음'},404)}
{const {who,email,...x}=await api('owner',{action:'own.desk',id:c1}),y=await shop('b',{op:'desk',site:c1}),fix=v=>({...v,card:{...v.card,order:{...v.card.order,now:0}}});assert.deepEqual(fix(x),fix(y));await shop('owner',{op:'desk',site:c1},404);await shop('a',{op:'desk',site:c1},404);assert.equal((await shop('a',{op:'desk',site:a2})).none,true)
 // 숫자가 주문과 맞는지: 날짜별 매출 합계, 단계별 건수, 상품별 판매, 달마다 받을 돈
 const sum=(L,k)=>L.reduce((n,x)=>n+x[k],0);assert.equal(y.days.length,90);assert.equal(sum(y.days,'won'),w1.total+w2.total-1000);assert.equal(sum(y.days,'n'),2);assert.equal(y.days.at(-1).won,sum(y.days,'won'));assert.deepEqual([y.stage.claim,y.stage.paid,y.stage.ready,y.stage.asked],[1,1,0,0]);assert.equal(y.top[0].n,item.n);assert.equal(y.top[0].q,2);assert.equal(y.months[0].due,G.due);assert.equal(y.months[0].gross-y.months[0].refunds-y.months[0].cut,y.months[0].due);assert.equal(y.goods.find(g=>g.n===item.n).sold,2);assert.equal(y.goods.length,new Set(y.goods.map(g=>g.n)).size);assert.equal(y.orders.length,2);assert(!JSON.stringify(y).includes('비밀주소')&&!JSON.stringify(y).includes('33334444'),'목록에는 주소와 연락처가 없음')
 const z=await shop('a',{op:'desk',site:a1});assert.equal(z.leads.fresh,1);assert.equal(z.leads.rows[0].name,'비밀손님');assert.equal(sum(z.days,'l'),1);assert.equal(sum(z.days,'won'),0)}
assert.equal(await snap(),was,'보기만 해서는 바뀌지 않음')
// 날짜 예약은 결제가 아니므로 매출과 따로 센다.
const svc=(await read()).value.orders.find(x=>x.kind==='service'&&x.site===a1)
await change(()=>({value:{services:[],version:1,reservations:[{id:'r1',key:'k',buyer:'비밀회원번호',service:'s',label:'커트',contact:'010-2222-3333',amount:20000,status:'confirmed',date:'2099-01-01',time:'10:00',start:4e12,end:4e12+1,created:2},{id:'r2',key:'k2',buyer:'비밀회원번호',service:'s',label:'염색',amount:50000,status:'cancelled',date:'2099-01-02',start:4e12,end:4e12+1,created:1}]}}),'doc-'+digest('booking|'+svc.receipt))
T=await api('owner',{action:'own.trade',key:A.key});Q=await api('owner',{action:'own.person',key:A.key})
assert.deepEqual(T.books.map(x=>[x.label,x.status,x.contact||'']),[['커트','confirmed','010-2222-3333'],['염색','cancelled','']]);assert(!JSON.stringify(T).includes('비밀회원번호'));assert.deepEqual(Q.book.on,{n:1,won:20000});assert.deepEqual(Q.book.off,{n:1,won:50000});assert(!JSON.stringify(Q).includes('2222-3333'));assert.equal(Q.shop.total.gross,0);assert.equal((await logs()).filter(x=>x.what==='trade').length,2)
// 구조픽에 낸 돈: 제작비, 월 관리, 메뉴 사진에서 환불을 뺀다. 결제 전 금액은 입금 대기로 따로 센다.
const now=new Date().toISOString(),old='2020-01-05T00:00:00.000Z',M=moneyOf({audit:[{op:'transfer',receipt:'C1',amount:3000,date:now}],creditOrders:[{uid:'u',receipt:'C1',plan:'10장',paid:true,paidAt:now,price:9000}],orders:[{kind:'service',uid:'u',service:'홈페이지',shop:'가',paid:old,quote:{price:99000},refund:20000,refundHistory:[{date:now,amount:5000}],plan:{price:19000,end:'2027-01-01',bills:[{date:now,price:19000,card:{}}]}},{kind:'service',uid:'u',status:'입금 대기',quote:{price:70000}},{kind:'service',uid:'남',paid:now,quote:{price:1}}]},'u')
assert.equal(M.all,99000-5000-15000+19000+9000-3000);assert.equal(M.month,-5000+19000+9000-3000);assert.equal(M.wait,70000);assert.equal(M.rows.length,6);assert.equal(M.plans.length,1)
// 7. 개인정보 처리를 요청한 고객의 화면은 열지 않고, 지운 홈페이지는 목록에서 빠진다.
await change(s=>{s.orders.find(x=>x.kind==='service'&&x.site===a1).privacy='회원 탈퇴 요청';return {}});await see('open',{},409);await api('owner',{action:'own.leads',id:a1},409);await api('owner',{action:'own.board',id:a1},409);assert(!(await api('owner',{action:'own.home',key:A.key})).sites.some(x=>x.id===a1));assert.equal((await api('owner',{action:'own.person',key:A.key})).sites.find(s=>s.id===a1).shut,true)
await api('b',{action:'site.remove',id:b1});assert.equal((await api('owner',{action:'own.list'})).people.find(p=>p.key===B.key).n,1);await api('owner',{action:'own.see',id:b1,do:'open'},404)
console.log('PASS 고객별 홈페이지: 대표 전용, 읽기 전용, 문의함, 주문·예약, 매출, 열람 기록')
