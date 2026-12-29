// 고객별 홈페이지(총관리자 전용)의 안전 규칙을 실제 API 처리기로 확인한다: 대표만 열고, 읽기만 하고, 손님 정보는 나가지 않는다.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
if(process.env.VERCEL)throw Error('Run offline')
process.env.GP_TEST_DB=':memory:'
global.fetch=()=>{throw Error('No external requests')}
const {default:projects}=await import('../../api/projects.js'),{default:account}=await import('../../api/account.js'),{change,read}=await import('../database.mjs'),{digest}=await import('../workflow.mjs'),{docId}=await import('./store.mjs'),{latest}=await import('../../templates/registry.mjs')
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
for(const who of ['a','b','staff','guest'])for(const x of [{action:'own.list'},{action:'own.person',key:'x'},{action:'own.see',id:a1,do:'open'}]){const r=await call(who,{body:x});assert.equal(r.status,who.length===1?403:401,who);assert.deepEqual(Object.keys(r.body),['error'])}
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
assert.equal(await dump(),before,'고객 자료가 그대로');for(const x of [people,P,got,await see('stats')])assert(!/비밀손님|비밀내용|1234|9876/.test(JSON.stringify(x)),'손님 정보가 나가지 않음')
assert(!JSON.stringify([people,P]).includes((await read('session-'+digest(jar.a.split('=')[1]))).value.user.id),'회원 번호를 내보내지 않음')
// 5. 개인정보 처리를 요청한 고객의 화면은 열지 않고, 지운 홈페이지는 목록에서 빠진다.
await change(s=>{s.orders.find(x=>x.kind==='service'&&x.site===a1).privacy='회원 탈퇴 요청';return {}});await see('open',{},409);assert.equal((await api('owner',{action:'own.person',key:A.key})).sites.find(s=>s.id===a1).shut,true)
await api('b',{action:'site.remove',id:b1});assert(!(await api('owner',{action:'own.list'})).people.some(p=>p.key===B.key));await api('owner',{action:'own.see',id:b1,do:'open'},404)
console.log('PASS 고객별 홈페이지: 대표 전용, 읽기 전용, 손님 정보 비공개, 열람 기록')
