// 무료 공개 종료 안내: 언제, 누구에게, 몇 번 가는지. 밖으로 보내지 않고 시험 저장소만 쓴다
import assert from 'node:assert/strict'
if(!process.env.GP_TEST_DB){const {execFileSync}=await import('node:child_process');execFileSync(process.execPath,[...process.execArgv,'--no-warnings',new URL(import.meta.url).pathname],{env:{PATH:process.env.PATH,NODE_OPTIONS:process.env.NODE_OPTIONS||'',GP_TEST_DB:':memory:'},stdio:'inherit'});process.exit(0)}
const {due,awake,when,words,expiryNotices}=await import('../studio/site/expiry.mjs'),{change,read}=await import('../studio/database.mjs'),{outbox}=await import('../shop/mail.mjs')
const K=s=>Date.parse(s+':00+09:00'),iso=t=>new Date(t).toISOString(),order=(end,more={})=>({kind:'service',receipt:'GP-T'+Math.random().toString(16).slice(2,8),uid:'u1',email:'boss@example.com',shop:'소담빵집',site:'site1',status:'견적 제안',quote:{price:99000},trial:{key:'k',start:iso(K(end)-864e5),end:iso(K(end))},photos:[],log:[],...more})
// 매시간 40분에 돈다고 보고, 어느 시각에 무엇이 가는지 센다
const walk=(o,from,hours)=>{const L=[];for(let t=K(from),i=0;i<hours;i++,t+=36e5){if(!awake(t))continue;const k=due(o,t);if(k){(o.told||={})[k]=o.trial.end;L.push(k+'@'+new Date(t+324e5).toISOString().slice(8,16))}}return L}
assert.deepEqual(walk(order('2027-01-02T15:00'),'2027-01-01T15:40',60),['soon@02T12:40','end@02T15:40'])
assert.deepEqual(walk(order('2027-01-02T22:30'),'2027-01-01T22:40',60),['soon@02T19:40','end@03T09:40']) // 밤에 끝나면 전날 저녁과 다음 날 아침
assert.deepEqual(walk(order('2027-01-02T03:00'),'2027-01-01T03:40',60),['soon@01T20:40','end@02T09:40']) // 새벽에 끝난다
assert.deepEqual(walk(order('2027-01-02T12:00'),'2027-01-01T12:40',60),['soon@02T09:40','end@02T12:40'])
for(let h=0;h<24;h++){const e='2027-01-02T'+String(h).padStart(2,'0')+':10',L=walk(order(e),'2027-01-01T'+String(h).padStart(2,'0')+':40',72);assert.deepEqual(L.map(x=>x.split('@')[0]),['soon','end'],e)
 const soon=K('2027-01-'+L[0].split('@')[1]);assert(K(e)-soon>=36e5,e+' 끝나기 한 시간 전까지는 알린다')}
// 결제했거나 입금을 기다리거나 취소한 고객, 오래전에 끝난 고객에게는 가지 않는다
const noon=K('2027-01-02T12:40');for(const x of [{paid:true},{paying:{}},{status:'입금 대기'},{status:'취소됨'},{expired:true},{email:''},{kind:'site'},{trial:null}])assert.equal(due(order('2027-01-02T14:00',x),noon),'',JSON.stringify(x))
assert.equal(due(order('2026-12-30T14:00'),noon),'');assert.equal(due(order('2027-01-02T14:00',{trial:{start:null,end:null}}),noon),'')
// 기간을 늘려 주면 새로 끝나는 시각에 맞춰 다시 알린다
{const o=order('2027-01-02T14:00',{told:{soon:iso(K('2027-01-02T14:00'))}});assert.equal(due(o,noon),'');o.trial.end=iso(K('2027-01-02T14:30'));assert.equal(due(o,noon),'soon')}
assert.equal(when(K('2027-01-02T00:05')),'1월 2일 오전 12시 5분');assert.equal(when(K('2027-01-02T12:00')),'1월 2일 오후 12시')
{const o={shop:'소담빵집',price:99000,end:iso(K('2027-01-02T15:00'))};for(const k of ['soon','end'])assert(words(o,k).lines.join(' ').includes('99,000원 한 번이고 월 이용료는 없습니다.'))}
// 실제로 도는 모습: 한 번만 가고, 못 보내면 다음에 다시 간다
await change(s=>{s.orders.push(order('2027-01-02T14:00',{receipt:'GP-A'}),order('2027-01-02T12:00',{receipt:'GP-B'}),order('2027-01-02T14:00',{receipt:'GP-C',paid:true}));return {}})
const calls=[];let r=await expiryNotices({now:noon,send:{mail:async(o,k)=>{calls.push('m'+o.receipt+k);return false},kakao:async(o,k)=>{calls.push('k'+o.receipt+k);return o.receipt==='GP-B'}}})
assert.deepEqual(r,{sent:1,mail:0,kakao:1,failed:1});assert.equal(calls.length,4)
r=await expiryNotices({now:noon+36e5/2});assert.equal(r.sent,1);assert.equal(r.mail,1) // 못 보낸 GP-A 만 이메일로 다시
const box=await outbox();assert.equal(box.length,1);assert.equal(box[0].subject,'무료 공개가 1월 2일 오후 2시에 끝납니다 · 소담빵집');assert.equal(box[0].link,'https://gujo.me/maker.html#/edit/site1/pay');assert.equal(box[0].to,'boss@example.com')
assert.deepEqual(await expiryNotices({now:noon+36e5/2}),{sent:0});assert.deepEqual(await expiryNotices({now:K('2027-01-02T23:40')}),{sent:0,night:true})
assert.deepEqual((await read()).value.orders.find(o=>o.receipt==='GP-C').told,undefined)
console.log('PASS 무료 공개 종료 안내')
