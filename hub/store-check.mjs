// 진짜 저장소(gp-hub)가 시험용 저장소와 똑같이 움직이는지 확인한다. 미리보기 배포를 만들 때 한 번 돌고, 쓴 줄은 모두 지운다.
// 회원가입이나 로그인은 거치지 않는다. 저장과 동시에 누르기만 본다.
import {run,KEYS} from './store.mjs'
import {makeCore,dayOf} from './app/core.js'
import {KINDS} from './app/kinds.js'
import {seed} from './app/seed.js'
const h='zzcheck'+Math.random().toString(36).slice(2,10),t0=Date.now();let ok=0,bad=0;const eq=(a,n)=>{a?ok++:(bad++,console.log('틀림: '+n))},tables=new Set(['conf','counter'])
const go=fn=>run(h,fn).then(x=>x.r)
try{
 // 한 줄씩: 쓰기, 읽기, 찾기, 세기, 더하기, 날짜별, 지우기
 const now=Date.now();await go(async db=>{for(let i=0;i<5;i++)await db.put('deals',{id:'d'+i,user:i%2?'u1':'u2',state:'on',fee:100*(i+1),at:now-i*1000})});tables.add('deals')
 eq((await go(db=>db.get('deals','d0'))).fee===100,'읽기');eq(await go(db=>db.get('deals','none'))===null,'없는 줄');eq((await go(db=>db.list('deals',{user:'u1'}))).map(x=>x.id).join()==='d1,d3','찾기와 순서');eq((await go(db=>db.list('deals',{},{n:2,asc:true}))).map(x=>x.id).join()==='d4,d3','거꾸로 두 개');eq(await go(db=>db.count('deals',{state:'on'}))===5,'세기');eq(await go(db=>db.sum('deals',{},'fee'))===1500,'더하기');eq((await go(db=>db.days('deals',now-864e5)))[dayOf(now)]>=1,'날짜별')
 // 같은 줄을 여덟 명이 한꺼번에 고치기: 하나도 잃지 않는다
 await go(db=>db.put('counter',{id:'n',v:0}));await Promise.all(Array.from({length:8},()=>go(async db=>{const x=await db.get('counter','n');x.v++;await db.put('counter',x)})));eq((await go(db=>db.get('counter','n'))).v===8,'동시에 고치기');await go(db=>db.put('counter',{id:'n',v:99}));eq((await go(db=>db.get('counter','n'))).v===99,'읽지 않고 덮어쓰기')
 // 거래 엔진: 한 요청에 두 견적을 동시에 고르면 하나만 된다
 const K=KINDS.hand,T=seed(K);await go(async db=>{for(const t in T){tables.add(t);for(const x of Object.values(T[t]))await db.put(t,x)}});for(const t of Object.keys(KEYS))tables.add(t)
 const act=(c,op,b)=>go(db=>makeCore(K,db)({...c,server:true},op,b)),me={uid:'me'},a={};for(const s of K.form)if(s.t!=='photos')a[s.k]=s.t==='pick'?s.opts[0]:s.t==='many'?[s.opts[0]]:s.t==='num'?10:s.t==='region'?K.regions[0]:s.t==='date'?dayOf(now+3*864e5):'시험'
 const r=await act(me,'ask',{field:'clean',a,photos:[]}),V=(await go(db=>db.list('vendors',{state:'ok'}))).filter(v=>v.fields.includes('clean')).slice(0,2),x=Object.fromEntries(K.quote.map(q=>[q.k,q.opts?.[0]||'1'])),Q=[];for(const v of V)Q.push(await act({vid:v.id,uid:v.owner||'x'},'quote',{req:r.id,price:100000,x}).catch(()=>null));const q=Q.filter(Boolean);eq(q.length>0,'견적 '+q.length)
 const z=await Promise.allSettled([...q,...q].slice(0,2).map(y=>act(me,'pick',{id:y.id,price:y.price})));eq(z.filter(y=>y.status==='fulfilled').length===1,'동시에 고르면 하나만');eq((await act(me,'deals',{})).length>0,'거래 목록')
}catch(e){bad++;console.log('저장소 확인이 멈췄다: '+String(e.message).slice(0,200))}
finally{for(const t of tables)for(let i=0;i<5;i++){const n=await go(async db=>{const l=await db.list(t,{},{n:400});for(const x of l)await db.del(t,x.id);return l.length}).catch(()=>0);if(n<400)break}}
console.log(`진짜 저장소 확인 ${ok}개 통과, ${bad}개 틀림, ${Date.now()-t0}ms`);if(bad)process.exit(1)
