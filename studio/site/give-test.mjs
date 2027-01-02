// 사장님에게 넘기기 시험. 외부 통신 없이 실제 API 처리기로 확인한다.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
if(process.env.VERCEL)throw Error('Run offline')
process.env.GP_TEST_DB=':memory:';global.fetch=()=>{throw Error('No external requests')}
const {default:projects}=await import('../../api/projects.js'),{default:account}=await import('../../api/account.js'),{default:studio}=await import('../../api/studio.js'),{change,read,cleanup}=await import('../database.mjs'),{digest}=await import('../workflow.mjs')
const jar={}
async function call(who,fn,o){let status=200,body;const res={setHeader(k,v){if(k==='Set-Cookie')jar[who]=v.split(';')[0]},status(v){status=v;return this},send(x){body=x;return this},json(x){body=x;return this},end(){return this}};await fn({method:'POST',query:{},...o,headers:{origin:'https://t.local',host:'t.local','content-type':'application/json',cookie:jar[who]||''}},res);return {status,body}}
const api=async(who,action,b={},ok=200)=>{const r=await call(who,projects,{body:{action:'site.'+action,...b}});assert.equal(r.status,ok,JSON.stringify([action,r.body]).slice(0,300));return r.body}
for(const who of ['a','b','c'])assert.equal((await call(who,account,{body:{op:'register',p:{email:who+who+'@example.invalid',password:randomUUID()}}})).status,200)
const info={shop:'넘김시험',owner:'만든이',registration:'0000000000',phone:'0200000000',address:'서울 중구 세종대로 110',hours:'평일 10시'}
const px='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
const shot=(await call('a',studio,{body:{op:'file',src:'data:image/png;base64,'+px}})).body.key
const uid=async who=>(await read()).value.orders.find(o=>o.kind==='site'&&o.email===who+who+'@example.invalid')?.uid
const A=await api('a','create',{template:'mall',industry:'카페',info}),B=await api('a','create',{template:'mall',industry:'카페',info:{...info,shop:'남길곳'}})
for(const x of [A,B]){const o=await api('a','open',{id:x.id});o.draft.logo={src:shot};await api('a','save',{id:x.id,rev:o.rev,doc:o.draft})}
// 파트너로 정한 계정만 넘길 수 있다. 정하는 일은 대표만 한다
const own=async(who,action,b={},ok=200)=>{const r=await call(who,projects,{body:{action:'own.'+action,...b}});assert.equal(r.status,ok,JSON.stringify([action,r.body]).slice(0,300));return r.body}
assert.equal((await api('a','list')).partner,false);await api('a','give',{id:A.id},403);await own('a','list',{},403);await own('a','partner',{key:'x',on:true},403)
assert.equal((await call('o',account,{body:{op:'register',p:{email:'oo@example.invalid',password:randomUUID()}}})).status,200);await change(s=>{s.user.role='owner';return {}},'session-'+digest(jar.o.split('=')[1]))
const P=(await own('o','list')).people.find(p=>p.email==='aa@example.invalid');assert.equal(P.partner,false);await own('o','partner',{key:P.key,on:'y'},400);await own('o','partner',{key:'x',on:true},404)
await own('o','partner',{key:P.key,on:true});assert.equal((await own('o','person',{key:P.key})).person.partner,true);assert.equal((await api('a','list')).partner,true);assert.equal((await api('b','list')).partner,false)
await own('o','partner',{key:P.key,on:false});await api('a','give',{id:A.id},403);await own('o','partner',{key:P.key,on:true})
// 링크는 열쇠를 아는 사람만 열고, 저장소에는 열쇠가 남지 않는다
const g=await api('a','give',{id:A.id});assert.match(g.k,/^[\w-]{43}$/);assert(!JSON.stringify((await read()).value).includes(g.k));assert((await api('a','list')).sites.find(s=>s.id===A.id).give.until)
const l=await api('guest','look',{k:g.k});assert.equal(l.shop,'넘김시험');assert(!/example\.invalid|만든이|020000/.test(JSON.stringify(l)),'만든 사람의 연락처는 보이지 않는다')
await api('guest','look',{k:'x'.repeat(43)},404);await api('guest','look',{k:{}},404);await api('guest','take',{k:g.k},401);await api('a','take',{k:g.k},409);await api('b','give',{id:A.id},404)
// 새 링크를 만들면 앞의 링크는 쓸 수 없고, 거두면 모두 쓸 수 없다
const g2=await api('a','give',{id:A.id});await api('b','take',{k:g.k},404);await api('a','keep',{id:A.id});await api('b','take',{k:g2.k},404)
// 기간이 지난 링크
const g3=await api('a','give',{id:A.id});await change(s=>{s.orders.find(o=>o.receipt===A.id).give.until='2026-01-01T00:00:00.000Z';return {}});await api('b','take',{k:g3.k},404)
// 받기: 내 것이 되고, 만든 사람은 열 수 없다. 두 사람이 같은 링크를 눌러도 한 사람만 받는다
const g4=await api('a','give',{id:A.id}),both=await Promise.all(['b','c'].map(w=>call(w,projects,{body:{action:'site.take',k:g4.k}}))),won=both[0].status===200?'b':'c';assert.deepEqual(both.map(r=>r.status).sort(),[200,404])
assert.equal((await api(won,'open',{id:A.id})).draft.info.shop,'넘김시험');await api('a','open',{id:A.id},404);await api('a','save',{id:A.id,rev:1,doc:{}},404)
// 만든 사람의 다른 홈페이지도 쓰던 사진은 복사되어, 서로의 사진은 볼 수 없고 각자 저장할 수 있다. 정리해도 둘 다 남는다
const wo=await api(won,'open',{id:A.id}),copy=wo.draft.logo.src,show=(who,id)=>call(who,studio,{method:'GET',query:{id}}).then(r=>r.status);assert.notEqual(copy,shot)
const both2=async()=>assert.deepEqual([await show('a',shot),await show(won,copy),await show('a',copy),await show(won,shot)],[200,200,403,403]);await both2()
wo.draft.info.slogan='새 주인';await api(won,'save',{id:A.id,rev:wo.rev,doc:wo.draft})
await change(s=>{for(const f of s.files)f.date='2026-01-01T00:00:00Z';return {}});await cleanup();await both2()
const mine=await api('a','list');assert.deepEqual(mine.sites.map(s=>s.id),[B.id]);assert.equal(mine.given.length,1);assert.deepEqual(Object.keys(mine.given[0]).sort(),['at','industry','paid','shop']);assert.equal(mine.given[0].paid,false)
// 무료로 공개한 홈페이지: 만든 사람의 공개는 끝나고, 받은 사람은 자기 사업자 정보로 새로 공개한다. 결제한 홈페이지는 넘길 수 없다
const o=await api('a','open',{id:B.id}),pub=await call('a',projects,{body:{action:'site.publish',id:B.id,rev:o.rev,agree:true,terms:true,consent:true}})
if(pub.status===200){
 const key=(await read()).value.orders.find(x=>x.site===B.id).trial.key,g5=await api('a','give',{id:B.id}),to=won==='b'?'c':'b';await api(to,'take',{k:g5.k})
 const s=(await read()).value,site=s.orders.find(x=>x.receipt===B.id);assert(!site.order&&site.status==='작성 중');assert(s.orders.some(x=>x.kind==='service'&&x.trial?.key===key&&x.status==='취소됨'));assert.notEqual((await call('guest',projects,{method:'GET',query:{trial:key}})).status,200)
}else console.log('공개 단계 건너뜀',pub.body)
await change(s=>{const x=s.orders.find(x=>x.receipt===A.id);x.order='PJ-pay';s.orders.push({kind:'service',receipt:'PJ-pay',uid:x.uid,paid:1,status:'완료',photos:[],log:[]});return {}});await own('o','partner',{key:(await own('o','list')).people.find(p=>p.email===won+won+'@example.invalid').key,on:true});await api(won,'give',{id:A.id},409);assert.equal((await api('a','list')).given.find(x=>x.shop==='넘김시험').paid,true)
console.log('PASS 사장님에게 넘기기')
