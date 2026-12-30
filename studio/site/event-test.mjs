// 신년 이벤트: 링크로 온 손님만 결제 없이 정식 운영, 이미 결제하던 손님과 링크 없는 손님은 그대로인지 실제 API 처리기로 확인한다. 외부 통신은 하지 않는다.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
if(process.env.VERCEL)throw Error('Run offline')
process.env.GP_TEST_DB=':memory:';global.fetch=()=>{throw Error('No external requests')}
const {default:projects}=await import('../../api/projects.js'),{default:account}=await import('../../api/account.js'),{default:tm}=await import('../../api/tm.js'),{change,read}=await import('../database.mjs'),{digest}=await import('../workflow.mjs'),{live}=await import('../trial.mjs')
const {PLATFORM}=await import('./event.mjs')
const jar={};async function call(who,o={}){
 let status=200,body;const head={},res={getHeader(k){return head[k.toLowerCase()]},setHeader(k,v){head[k.toLowerCase()]=v;if(k==='Set-Cookie')for(const x of [v].flat()){const [n,...r]=x.split(';')[0].split('=');(jar[who]??={})[n]=r.join('=')}},status(v){status=v;return this},send(x){body=x;return this},json(x){body=x;return this},end(){return this}}
 await (o.fn||projects)({method:'POST',query:{},...o,headers:{origin:'https://t.local',host:'t.local','content-type':'application/json','user-agent':'Mozilla/5.0 (iPhone) Instagram 360',cookie:Object.entries(jar[who]||{}).map(([k,v])=>k+'='+v).join('; '),...o.headers}},res);return {status,body,head}}
const api=async(who,b,ok=200)=>{const r=await call(who,{body:b});assert.equal(r.status,ok,JSON.stringify([b.action,r.body]).slice(0,400));return r.body}
for(const who of ['owner','a','b','c','d'])assert.equal((await call(who,{fn:account,body:{op:'register',p:{email:who+who+'@example.invalid',password:randomUUID()}}})).status,200)
await change(s=>{s.user.role='owner';return {}},'session-'+digest(jar.owner['__Host-gp-qa']))
let reg=1e9;const info=shop=>({shop,owner:'시험대표',registration:String(++reg),phone:'0200000000',address:'서울 중구 세종대로 110'})
const make=async who=>(await api(who,{action:'site.create',industry:'중고노트북 매입',way:'trade',info:info('시험'+reg)})).id,open=(who,id)=>api(who,{action:'site.open',id})
const push=async(who,id,x={},ok=200,how='publish')=>{const o=await open(who,id);return api(who,{action:'site.'+how,id,rev:o.rev,consent:true,facts:true,...x},ok)},order=async id=>(await read()).value.orders.find(o=>o.site===id)

// 링크로 들어오기: 쿠키를 받고, 주소에는 공유 번호가 붙는다
let r=await call('a',{fn:tm,method:'GET',query:{ad:'i'}});assert.equal(r.status,302);assert.match(r.head.location,/^\/\?e=[a-z2-9]{8}$/);assert.match(jar.a['__Host-gpad'],/^[a-f0-9]{64}$/);assert.equal(jar.a.gp2027,'1')
assert(r.head['set-cookie'].some(x=>/^__Host-gpad=.*HttpOnly/.test(x)))
const code=r.head.location.slice(4);r=await call('a',{fn:tm,body:{op:'ad.me',p:{e:code}}});assert.equal(r.body.code,code) // 새로고침해도 같은 번호
r=await call('x',{fn:tm,body:{op:'ad.me',p:{}}});assert.deepEqual(r.body,{}) // 그냥 들어온 사람에게는 아무것도 주지 않는다
r=await call('y',{fn:tm,body:{op:'ad.me',p:{e:code}}});assert(r.body.live&&r.body.code!==code) // 공유받은 사람은 자기 번호를 따로 받는다
r=await call('z',{fn:tm,method:'GET',query:{ad:'없는링크'}});assert.equal(r.head.location,'/');assert(!jar.z)
console.log('PASS 추적 링크와 공유 번호')

// 링크로 온 손님: 결제 없이 정식 운영
let id=await make('a'),o=await open('a',id);assert.equal(o.gift,'2027 신년 이벤트')
let x=await push('a',id,{gift:true});assert(x.order.paid&&x.order.gift&&x.order.price===0);o=await order(id);assert.equal(o.status,'정식 운영');assert(live(o,Date.now()+3650*86400000),'10년 뒤에도 열려 있음');assert.equal(o.publicKey,o.trial.key);assert.equal(o.quote.price,0)
assert.equal((await open('a',id)).gift,undefined) // 이미 적용한 홈페이지에는 다시 권하지 않는다
await push('a',id);assert.equal((await order(id)).quote.price,0) // 고친 뒤 다시 게시해도 그대로
console.log('PASS 링크로 온 손님은 결제 없이 정식 운영')

// 하루 무료 공개가 끝난 홈페이지와 결제 신청 중인 홈페이지에도 적용된다
id=await make('b');await push('b',id);await change(s=>{s.orders.find(o=>o.site===id).trial.end=new Date(Date.now()-1000).toISOString();return {}});await push('b',id,{},409)
await call('b',{fn:tm,method:'GET',query:{ad:'t'}});x=await push('b',id,{gift:true});assert(x.order.paid&&(await order(id)).status==='정식 운영')
await call('d',{fn:tm,method:'GET',query:{ad:'t'}});const id2=await make('d');await push('d',id2,{},200,'order');o=await order(id2);assert(!o.paid&&o.trial.start===null);x=await push('d',id2,{gift:true});o=await order(id2);assert(o.paid&&o.trial.start&&live(o))
console.log('PASS 공개가 끝났거나 결제 신청 중이던 홈페이지')

// 무료는 한 아이디에 한 개. 두 번째는 하루 무료와 99,000원으로 간다
assert.match((await order(id)).quote.terms,/한 아이디에 1개/);const idb=await make('b');assert.equal((await open('b',idb)).gift,undefined);r=await push('b',idb,{gift:true},409);assert.match(r.error,/한 아이디에 1개까지/);assert.equal(await order(idb),undefined)
x=await push('b',idb);assert(!x.order.paid&&x.order.price===99000&&x.order.tried);assert((await order(id)).paid)
assert.equal((await call('b',{fn:tm,body:{op:'ad.me',p:{}}})).body.full,true);assert.equal((await call('c',{fn:tm,body:{op:'ad.me',p:{e:code}}})).body.full,undefined);delete jar.c['__Host-gpad'];delete jar.c.gp2027
await call('owner',{fn:tm,body:{op:'ad.set',p:{per:2}}});assert((await open('b',await make('b'))).gift);await call('owner',{fn:tm,body:{op:'ad.set',p:{per:1}}})
console.log('PASS 한 아이디에 한 개')

// 링크 없이 gift 를 적어 보내도 통하지 않고, 하루 무료와 99,000원은 그대로다
const id3=await make('c');assert.equal((await open('c',id3)).gift,undefined);await push('c',id3,{gift:true},409);assert.equal(await order(id3),undefined)
x=await push('c',id3);assert(!x.order.paid&&x.order.price===99000&&x.order.tried)
// 플랫폼형 견본은 뺀다
await call('c',{fn:tm,method:'GET',query:{ad:'i'}});assert((await open('c',id3)).gift);const tpl=(await open('c',id3)).draft.tpl.id;PLATFORM.add(tpl);assert.equal((await open('c',id3)).gift,undefined);await push('c',id3,{gift:true},409);PLATFORM.delete(tpl)
console.log('PASS 링크 없는 손님과 플랫폼형 제외')

// 성과 화면은 대표만, 매출에는 0원으로
r=await call('owner',{fn:tm,body:{op:'ad.report',p:{}}});assert(r.body.sample&&r.body.links.length===2)
r=await call('owner',{body:{action:'list'}});assert(r.body.rows.some(o=>o.gift&&o.quote.price===0))
r=await call('q',{fn:tm,method:'GET',query:{ad:'i'},headers:{'user-agent':'facebookexternalhit/1.1'}});assert.equal(r.status,302)
console.log('PASS 관리자')
