// 탈퇴: 막는 까닭과 지울 것을 빠짐없이 모으는지 시험 저장소에서 확인한다. 데이터베이스 쪽 규칙은 tests/leave.sh
process.env.GP_TEST_DB=':memory:'
import assert from 'node:assert/strict'
const {read,change}=await import('../studio/database.mjs'),{digest}=await import('../studio/workflow.mjs'),{run}=await import('../hub/store.mjs'),L=await import('../studio/leave.mjs')
const doc=(k,v)=>'doc-'+digest(k+'|'+v),put=(k,v,value)=>change(()=>({value}),doc(k,v)),A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',P1='a'.repeat(32),P2='b'.repeat(32),P3='c'.repeat(32)
const base=()=>[
 {kind:'site',receipt:'ST-1',uid:A,shop:'에이',order:'PJ-1',photos:[]},{kind:'service',receipt:'PJ-1',uid:A,shop:'에이',service:'홈페이지',site:'ST-1',status:'견적 제안',quote:{price:1},trial:{key:'k1'},photos:[],log:[]},
 {kind:'site',receipt:'ST-2',uid:B,shop:'비',photos:[]}]
const set=fn=>change(s=>{s.orders=base();for(const c of s.creditOrders)c.status='취소됨';s.wallet={[A]:3};s.files=[{id:'f',uid:A,date:new Date().toISOString()}];fn?.(s);return {}})
await set()
await put('mall','ST-1',{goods:{가방:{pics:[P1]}},more:[{id:'g1',n:'모자'}]});await put('item','ST-1|가방',{blocks:[{t:'i',v:P2}]});await put('rev','ST-1|모자',{list:[]})
await put('members','ST-1|a',{rows:{Ma1:{id:'Ma1',e:'x@y.kr'}}});await put('member','ST-1|x@y.kr',{id:'Ma1',links:[{p:'kakao',id:'9'}]})
await put('shop','ST-1',{account:{no:'1'},months:['2026-12']});await put('mpic',P1,{site:'ST-1',d:'x'})
await change(()=>({value:{sites:{'ST-1':{uid:A},'ST-2':{uid:B}}}}),doc('shops','all'))
await run('_',async db=>{await db.put('hubs',{id:'hubaaa',owner:A,slug:'에이몰',name:'에이몰',host:'a.kr'});await db.put('hubs',{id:'hubbbb',owner:B,slug:'비몰',name:'비몰'})})
await run('hubaaa',async db=>{await db.put('members',{id:'m1',email:'q@q.kr'});await db.put('vendors',{id:'v1',name:'업체'});await db.put('files',{id:'f1',by:'v1'})})
const g=await L.gather(A),has=(k,v)=>assert(g.docs.includes(doc(k,v)),'빠짐 '+k+' '+v)
assert.deepEqual(g.stops,[]);for(const [k,v] of [['site','ST-1'],['leads','ST-1'],['hits','ST-1'],['booking','PJ-1'],['paycard','PJ-1'],['lang','ST-1|en'],['mall','ST-1'],['item','ST-1|가방'],['rev','ST-1|모자'],['members','ST-1|a'],['members','ST-1|f'],['member','ST-1|x@y.kr'],['mlink','ST-1|kakao|9'],['push','u|'+A],['mpic',P1],['mpic',P2],['social','hub-hubaaa']])has(k,v)
assert(!g.docs.some(d=>[doc('site','ST-2'),doc('shop','ST-1'),doc('leads','ST-2')].includes(d)),'남의 것과 장부는 지우지 않는다')
assert.deepEqual(g.trim,[doc('shop','ST-1')]);assert.deepEqual([g.files,g.hosts,g.credits,g.photos],[['h/hubaaa/f1'],['a.kr'],3,1]);assert.deepEqual(g.hubs,[{name:'에이몰',members:1,vendors:1}]);assert.equal(g.paid,false)
// 먼저 끝내야 할 일
const why=async fn=>{await set(fn);return (await L.gather(A,false)).stops.map(x=>x.t)}
const svc=s=>s.orders[1]
assert.match((await why(s=>{svc(s).status='입금 대기'}))[0],/입금 확인/);assert.match((await why(s=>{Object.assign(svc(s),{paid:'2026-12-01',status:'제작 중'})}))[0],/만들고/);assert.match((await why(s=>{Object.assign(svc(s),{paid:'2026-12-01',status:'정식 운영',plan:{auto:{on:true}}})}))[0],/자동결제/)
assert.match((await why(s=>{svc(s).claim={price:1}}))[0],/환불/);assert.match((await why(s=>{s.creditOrders=[{uid:A,receipt:'C1',status:'입금 대기',photos:[]}]}))[0],/입금 확인/)
await set();const fee={due:900,fee:80,vat:8,pg:12},row=x=>put('orders','ST-1|2026-12',{rows:{S1:{id:'S1',at:'2026-12-20',paid:'2026-12-20',total:1000,refunded:0,type:'cart',fee,...x}}}),stops=async()=>(await L.gather(A,false)).stops.map(x=>x.t)
await row({state:'sent'});assert.match((await stops())[0],/손님 주문이 1건/);await row({state:'closed'});assert.match((await stops())[0],/정산금 900원/);await row({state:'closed',out:900});assert.deepEqual(await stops(),[])
await put('settles','all',{dates:['2026-12-25']});await put('settle','2026-12-25',{date:'2026-12-25',rows:[{site:'ST-1',net:900,state:'지급 대기'}]});assert.match((await stops())[0],/정산금 900원/);await put('settle','2026-12-25',{date:'2026-12-25',rows:[{site:'ST-1',net:900,state:'지급 완료'}]})
await put('shop','ST-1',{months:['2026-12'],dues:[{id:'F1',won:3000,state:'unpaid'}]});assert.match((await stops())[0],/수수료 3,000원/);await put('shop','ST-1',{account:{no:'1'},months:['2026-12']})
await run('hubaaa',db=>db.put('deals',{id:'d1',state:'on',user:'m1',vendor:'v1'}));assert.match((await stops())[0],/거래가 1건/);await run('hubaaa',db=>db.put('deals',{id:'d1',state:'done',user:'m1',vendor:'v1'}));assert.deepEqual(await stops(),[])
// 지우기: 데이터베이스가 거절하면 아무것도 건드리지 않고, 끝나면 남은 파일과 명단을 정리한다
const calls=[],db=(go)=>async b=>{calls.push(b.op);return {status:200,d:b.op==='look'?{ok:true,user:{id:A,email:'a@x.kr'},stops:[],pages:[]}:go(b)}}
assert.equal((await L.leave({},'',db(()=>({error:'비밀번호가 맞지 않아요.'})))).d.error,'비밀번호가 맞지 않아요.');assert((await read(doc('mpic',P1))).value.d);assert(!(await read(doc('leave','left'))).value)
assert.deepEqual((await L.leave({},'',async b=>({status:200,d:{ok:true,user:{id:A,email:'a'},stops:['settle'],pages:[]}}))).d.stops.map(x=>x.t),['ME 정산이 남아 있어요'])
let sent;const r=await L.leave({word:'탈퇴'},'s',db(b=>{sent=b;return {ok:true,kept:false,pics:[P3]}}));assert.deepEqual(r.d,{ok:true,kept:false,boss:undefined});assert(sent.docs.length>40&&sent.trim.length===1&&sent.docs.every(x=>/^doc-[0-9a-f]{64}$/.test(x)))
assert((await read(doc('mpic',P1))).value.gone);assert(!(await read(doc('mpic',P3))).value,'없는 사진 문서를 새로 만들지 않는다');assert.deepEqual(Object.keys((await read(doc('shops','all'))).value.sites),['ST-2']);assert.deepEqual((await read(doc('leave','left'))).value,{pics:[],files:[],hosts:[],shops:[]})
const v=await L.look({},'',db());assert.equal(v.d.sites[0].name,'에이');assert.equal(v.d.hubs[0].members,1)
console.log('PASS 탈퇴: 지울 것 모으기, 먼저 끝낼 일, 남은 파일 정리')
