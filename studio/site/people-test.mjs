// 고객별 홈페이지(총관리자 전용)의 안전 규칙을 실제 API 처리기로 확인한다: 대표만 열고, 읽기만 하고, 손님 정보는 나가지 않는다.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
if(process.env.VERCEL)throw Error('Run offline')
process.env.GP_TEST_DB=':memory:'
global.fetch=()=>{throw Error('No external requests')}
const {default:projects}=await import('../../api/projects.js'),{default:account}=await import('../../api/account.js'),{change,read}=await import('../database.mjs'),{digest}=await import('../workflow.mjs'),{docId}=await import('./store.mjs'),{useShopSource,moneyOf}=await import('./people.mjs'),{latest}=await import('../../templates/registry.mjs')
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
for(const who of ['a','b','staff','guest'])for(const x of [{action:'own.list'},{action:'own.person',key:'x'},{action:'own.see',id:a1,do:'open'},{action:'own.leads',id:a1},{action:'own.trade',key:'x'}]){const r=await call(who,{body:x});assert.equal(r.status,who.length===1?403:401,who);assert.deepEqual(Object.keys(r.body),['error'])}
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
// 6. 주문과 예약, 매출. 주문 장부가 연결되지 않으면 0원이 아니라 비어 있다고 알린다.
const svc=(await read()).value.orders.find(x=>x.kind==='service'&&x.site===a1),uidA=svc.uid
await change(()=>({value:{services:[],version:1,reservations:[{id:'r1',key:'k',buyer:'비밀회원번호',service:'s',label:'커트',contact:'010-2222-3333',amount:20000,status:'confirmed',date:'2099-01-01',time:'10:00',start:4e12,end:4e12+1,created:2},{id:'r2',key:'k2',buyer:'비밀회원번호',service:'s',label:'염색',amount:50000,status:'cancelled',date:'2099-01-02',start:4e12,end:4e12+1,created:1}]}}),'doc-'+digest('booking|'+svc.receipt))
let T=await api('owner',{action:'own.trade',key:A.key}),Q=await api('owner',{action:'own.person',key:A.key});assert.equal(T.orders,null);assert.equal(Q.shop,null);assert.equal(people.every(p=>p.sold===null),true)
assert.deepEqual(T.books.map(x=>[x.label,x.status,x.contact||'']),[['커트','confirmed','010-2222-3333'],['염색','cancelled','']]);assert(!JSON.stringify(T).includes('비밀회원번호'));assert.deepEqual(Q.book.on,{n:1,won:20000});assert.deepEqual(Q.book.off,{n:1,won:50000});assert(!JSON.stringify(Q).includes('2222-3333'));assert.equal((await api('owner',{action:'own.trade',key:B.key})).books.length,0)
const asked=[];useShopSource(async(sid,m)=>{asked.push(m);return m==='all'?{watch:true,rows:[{who:uidA,month:1000,all:5000}]}:m===uidA?{watch:true,total:{gross:6000,refunds:1000,fee:175,paid:1,orders:1,cancelled:0,asked:6000},months:[],items:1,me:[],payouts:[],orders:[{id:'o',channel:'shop',place:svc.receipt,lines:[{label:'상품',qty:1}],amount:6000,gross:6000,back:1000,refunds:[],state:'requested',email:'buyer@example.invalid'}]}:{watch:true,total:{},months:[],items:0,me:[],payouts:[],orders:[]}})
T=await api('owner',{action:'own.trade',key:A.key});Q=await api('owner',{action:'own.person',key:A.key});assert.equal(T.orders[0].shop,'가게하나');assert.equal(Q.shop.total.gross,6000);assert(!Q.shop.orders,'구매자는 주문내역을 눌러야 보임');const ps=(await api('owner',{action:'own.list'})).people;assert.deepEqual(ps.find(p=>p.key===A.key).sold,{all:5000,month:1000});assert.deepEqual(ps.find(p=>p.key===B.key).sold,{all:0,month:0});assert(asked.includes(uidA));assert(!JSON.stringify(ps).includes(uidA))
useShopSource(async()=>({requests:[],admin:true}));assert.equal((await api('owner',{action:'own.person',key:A.key})).shop,null,'조회 함수를 넣기 전에는 연결 전으로 본다');useShopSource(async()=>{throw Error('x')});assert.equal((await api('owner',{action:'own.person',key:A.key})).shop,null)
// 구조픽에 낸 돈: 제작비, 월 관리, 메뉴 사진에서 환불을 뺀다. 결제 전 금액은 입금 대기로 따로 센다.
const now=new Date().toISOString(),old='2020-01-05T00:00:00.000Z',M=moneyOf({audit:[{op:'transfer',receipt:'C1',amount:3000,date:now}],creditOrders:[{uid:'u',receipt:'C1',plan:'10장',paid:true,paidAt:now,price:9000}],orders:[{kind:'service',uid:'u',service:'홈페이지',shop:'가',paid:old,quote:{price:99000},refund:20000,refundHistory:[{date:now,amount:5000}],plan:{price:19000,end:'2027-01-01',bills:[{date:now,price:19000,card:{}}]}},{kind:'service',uid:'u',status:'입금 대기',quote:{price:70000}},{kind:'service',uid:'남',paid:now,quote:{price:1}}]},'u')
assert.equal(M.all,99000-5000-15000+19000+9000-3000);assert.equal(M.month,-5000+19000+9000-3000);assert.equal(M.wait,70000);assert.equal(M.rows.length,6);assert.equal(M.plans.length,1)
// 7. 개인정보 처리를 요청한 고객의 화면은 열지 않고, 지운 홈페이지는 목록에서 빠진다.
await change(s=>{s.orders.find(x=>x.kind==='service'&&x.site===a1).privacy='회원 탈퇴 요청';return {}});await see('open',{},409);await api('owner',{action:'own.leads',id:a1},409);assert.equal((await api('owner',{action:'own.person',key:A.key})).sites.find(s=>s.id===a1).shut,true)
await api('b',{action:'site.remove',id:b1});assert(!(await api('owner',{action:'own.list'})).people.some(p=>p.key===B.key));await api('owner',{action:'own.see',id:b1,do:'open'},404)
console.log('PASS 고객별 홈페이지: 대표 전용, 읽기 전용, 문의함, 주문·예약, 매출, 열람 기록')
