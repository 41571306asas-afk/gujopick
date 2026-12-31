// 지금 뜨는 HOT: 누구나 읽고 대표만 바꾼다. 견본 카테고리 표가 어긋나지 않는지도 본다.
import assert from 'node:assert/strict'
process.env.GP_TEST_DB=':memory:';delete process.env.VERCEL
const {GROUPS,HOT,SAMPLES,fair,mend,groupOf}=await import('../studio/showcase.mjs'),{hotList,hotAction}=await import('../studio/hot.mjs')
const {change}=await import('../studio/database.mjs'),{digest}=await import('../studio/workflow.mjs')
const owner={id:'1',role:'owner'},guest={id:'2',role:'customer'},next=['bike','pet-wave','company','wear-knit','cafe']
assert.equal(HOT.length,5);assert(fair(HOT));assert(HOT.every(groupOf));assert.equal(new Set(GROUPS.map(g=>g.id)).size,GROUPS.length)
for(const g of GROUPS)assert.equal(new Set(g.ids).size,g.ids.length,g.label)
assert.deepEqual(await hotList(),HOT)
await assert.rejects(hotAction(guest,{action:'hot.save',ids:next}),e=>e.status===403);await assert.rejects(hotAction(owner,{action:'hot.없는일'}),e=>e.status===400)
for(const bad of [next.slice(1),[...next,'gym'],[...next.slice(1),'cafe'],[...next.slice(1),'<script>'],'bike',null,[...next.slice(1),{}]])await assert.rejects(hotAction(owner,{action:'hot.save',ids:bad}),e=>e.status===400)
assert.deepEqual(await hotList(),HOT)
assert.deepEqual((await hotAction(owner,{action:'hot.save',ids:next})).ids,next);assert.deepEqual(await hotList(),next)
await change(()=>({value:{ids:['bike','없어진견본','bike']}}),'doc-'+digest('showcase|hot'));const left=await hotList();assert.equal(left.length,5);assert.equal(left[0],'bike');assert(fair(left))
assert.deepEqual(mend(undefined),HOT)
// 로그인하지 않은 사람과 다른 사이트에서 온 요청
const {default:api}=await import('../api/projects.js')
const send=async req=>{const out={head:{}};const res={setHeader(k,v){out.head[k.toLowerCase()]=v},status(c){out.code=c;return res},json(v){out.body=v;return res},send(v){out.body=v;return res},end(){return res}};out.code=200;await api({headers:{host:'gujo.me'},query:{},...req},res);return out}
let r=await send({method:'GET',query:{hot:'1'}});assert.equal(r.code,200);assert.deepEqual(Object.keys(r.body),['ids']);assert.match(r.head['cache-control'],/s-maxage=60/)
r=await send({method:'POST',headers:{host:'gujo.me',origin:'https://gujo.me','content-type':'application/json'},body:{action:'hot.save',ids:next}});assert.equal(r.code,401);assert.match(r.head['cache-control'],/no-store/)
r=await send({method:'POST',headers:{host:'gujo.me',origin:'https://example.com','content-type':'application/json'},body:{action:'hot.save',ids:next}});assert.equal(r.code,403)
// 노출 교체 단추: 대표 로그인일 때만 그렇다고 답한다. 답은 어디에도 담아 두지 않는다.
r=await send({method:'GET',query:{hot:'me'}});assert.deepEqual(r.body,{admin:false,user:false});assert.match(r.head['cache-control'],/no-store/)
if(!process.env.VERCEL_ENV||process.env.VERCEL_ENV==='preview')for(const [k,role] of [['a','owner'],['b','customer']]){
 await change(()=>({value:{user:{id:k,role,email:k+'@example.invalid'},until:Date.now()+9e6}}),'session-'+digest(k.repeat(64)))
 r=await send({method:'GET',query:{hot:'me'},headers:{host:'gujo.me',cookie:'__Host-gp-qa='+k.repeat(64)}});assert.deepEqual(r.body,role==='owner'?{admin:true,ids:left}:{admin:false,user:true})
}
assert.deepEqual(await hotList(),left)
// 만들기 첫 화면: 견본 소개, 휴대폰 네 자리, 디자인 순서
import fs from 'node:fs'
const {CARDS,ORDER,PHONES,SWAPPED,makerId,arrange,fairPhones,mendPhones}=await import('../studio/showcase.mjs'),{startList}=await import('../studio/hot.mjs'),{catalog}=await import('../studio/site/catalog.mjs'),{homeOf}=await import('../studio/site/try.mjs')
const all=(await catalog()).map(t=>t.id)
for(const id of SAMPLES){const c=CARDS[makerId(id)];assert(c?.id===id&&c.name&&c.type&&c.desc&&/^\/[\w/.-]+$/.test(c.src)&&c.photo,'studio/showcase.mjs 의 CARDS 에 '+id+' 견본을 적어 주세요. (studio/site/made.mjs 에 등록하면 저절로 들어갑니다)');assert(all.includes(makerId(id)),id);const f=c.phone.replace(/^\/maker\/app\//,'studio/site/app/').slice(c.phone.startsWith('/maker')?0:1);assert(fs.existsSync(f),'휴대폰 화면 그림이 없습니다: '+f);assert(homeOf(makerId(id)))}
assert.equal(Object.keys(CARDS).length,SAMPLES.length);assert.deepEqual([...ORDER].sort(),Object.keys(CARDS).sort(),'기본 순서에 빠지거나 겹친 견본이 있습니다.')
for(const x of SWAPPED)assert(fs.existsSync('studio/site/app/shots/'+x.id+'.webp'),x.id)
let v=await startList();assert.deepEqual(v.phones,PHONES);assert.deepEqual(v.order,arrange(null,all));assert.equal(v.order.length,all.length);assert.deepEqual(v.ids,left)
const four=[{id:'gym',label:' 헬스장 '},...PHONES.slice(1)]
await assert.rejects(hotAction(guest,{action:'hot.phones',phones:four}),e=>e.status===403);await assert.rejects(hotAction(guest,{action:'hot.order',ids:all}),e=>e.status===403)
for(const bad of [null,four.slice(1),[...four,PHONES[0]],[four[1],...four.slice(1)],[{id:'gym',label:'  '},...four.slice(1)],[{id:'없는견본',label:'가'},...four.slice(1)],[{id:'constructor',label:'가'},...four.slice(1)],[null,...four.slice(1)]])await assert.rejects(hotAction(owner,{action:'hot.phones',phones:bad}),e=>e.status===400)
await hotAction(owner,{action:'hot.phones',phones:four});v=await startList();assert.deepEqual(v.phones[0],{id:'gym',label:'헬스장'});assert(fairPhones(v.phones));assert.equal((await hotAction(owner,{action:'hot.phones',phones:[{id:'gym',label:'가'.repeat(40)+'<b>'},...four.slice(1)]})).phones[0].label.length,12)
for(const bad of [null,[],['없는견본'],[all[0],all[0]],'gym',[{}]])await assert.rejects(hotAction(owner,{action:'hot.order',ids:bad}),e=>e.status===400)
const back=[...all].reverse();await hotAction(owner,{action:'hot.order',ids:back});assert.deepEqual((await startList()).order,back)
await hotAction(owner,{action:'hot.order',ids:back.slice(5)});assert.equal((await startList()).order.length,all.length) // 새로 등록한 견본은 맨 뒤에 붙는다
assert.deepEqual(mendPhones([{id:'사라진견본',label:'가'},{id:'gym',label:'헬스장'}]).length,4)
r=await send({method:'GET',query:{hot:'start'}});assert.equal(r.code,200);assert.deepEqual(Object.keys(r.body),['ids','phones','order']);assert.match(r.head['cache-control'],/s-maxage=60/)
r=await send({method:'GET',query:{hot:'edit'}});assert.equal(r.code,403);assert.match(r.head['cache-control'],/no-store/)
for(const body of [{action:'hot.phones',phones:four},{action:'hot.order',ids:all}]){r=await send({method:'POST',headers:{host:'gujo.me',origin:'https://gujo.me','content-type':'application/json'},body});assert.equal(r.code,401)}
// 메인 첫 화면: 업종마다 대표 견본 세 자리. 누구나 읽고 대표만 바꾼다
const {FRONT,FRONT_SEATS,wide,fairFront,mendFront}=await import('../studio/showcase.mjs'),{frontList}=await import('../studio/hot.mjs'),{assets}=await import('../studio/site/assets.mjs'),files=assets()
for(const t of await catalog())if(CARDS[t.id]){assert.equal(wide(t.id),t.thumbs.pc,t.id);assert(files[wide(t.id).slice(1)],'견본 첫 화면 그림이 없습니다: '+wide(t.id))}
for(const [w,ink,ids] of FRONT){assert(fairFront(w,ids),w);assert.match(ink,/^#[0-9a-f]{6}$/)}assert.equal(new Set(FRONT.map(x=>x[0])).size,FRONT.length)
let f=(await frontList()).front;assert.deepEqual(f,mendFront(null));assert.deepEqual(f.map(x=>x.word),FRONT.map(x=>x[0]));assert(f.every(x=>x.cards.length===FRONT_SEATS&&x.cards.every(c=>c.name&&c.type&&c.img)))
const [w1,w2]=FRONT.map(x=>x[0]),three=['bike','gauge','pension-01']
await assert.rejects(hotAction(guest,{action:'hot.front',word:w1,ids:three}),e=>e.status===403)
for(const [w,ids] of [[w1,null],[w1,three.slice(1)],[w1,[...three,'gym']],[w1,['bike','bike','gym']],[w1,['constructor','gym','bike']],[w1,[{},'gym','bike']],['없는업종',three],['__proto__',three],[undefined,three]])await assert.rejects(hotAction(owner,{action:'hot.front',word:w,ids}),e=>e.status===400)
await Promise.all([hotAction(owner,{action:'hot.front',word:w1,ids:three}),hotAction(owner,{action:'hot.front',word:w2,ids:['gym','hair','nail']})])
f=(await frontList()).front;assert.deepEqual(f[0].cards.map(c=>c.id),three);assert.deepEqual(f[1].cards.map(c=>c.id),['gym','hair','nail'],'두 업종을 함께 바꾸면 하나가 지워집니다.');assert.deepEqual(f[2].cards.map(c=>c.id),FRONT[2][2])
assert.deepEqual(mendFront({[w1]:['bike','사라진견본','bike']})[0].cards.map(c=>c.id),['bike',...FRONT[0][2].slice(0,2)])
r=await send({method:'GET',query:{hot:'front'}});assert.equal(r.code,200);assert.deepEqual(Object.keys(r.body),['front']);assert.match(r.head['cache-control'],/s-maxage=60/);assert(!JSON.stringify(r.body).includes('"by"'))
r=await send({method:'GET',query:{hot:'front-edit'}});assert.equal(r.code,403);assert.match(r.head['cache-control'],/no-store/)
r=await send({method:'POST',headers:{host:'gujo.me',origin:'https://gujo.me','content-type':'application/json'},body:{action:'hot.front',word:w1,ids:three}});assert.equal(r.code,401)
// 메인 맨 아래(푸터) 글자: 누구나 읽고 대표만 고친다
const {footList}=await import('../studio/hot.mjs'),{clean,mendFoot,spot}=await import('../studio/foot.mjs'),foot=(key,text)=>hotAction(owner,{action:'hot.foot',key,text})
assert.deepEqual((await footList()).foot,{});await assert.rejects(hotAction(guest,{action:'hot.foot',key:'owner',text:'가나다'}),e=>e.status===403)
for(const [k,t] of [['owner',''],['owner','  '],['owner',5],['name','가'.repeat(61)],['number','123'],['number','12345678901'],['email','메일'],['email','a@b.co"onx'],['link:#/terms',''],['없는자리','가'],['__proto__','가'],['constructor','가'],['link:javascript:alert(1)','가'],['link:https://x.kr','가'],[undefined,'가'],['owner',{}]])await assert.rejects(foot(k,t),e=>e.status===400,String(k)+' '+String(t))
await Promise.all([foot('owner',' 시험\n이름\u200b '),foot('number','1234567890'),foot('link:#checkup','')]);assert.deepEqual((await footList()).foot,{owner:'시험 이름',number:'123-45-67890','link:#checkup':''},'함께 고치면 하나가 지워집니다.')
await foot('owner',null);assert.equal((await footList()).foot.owner,undefined);assert.deepEqual(mendFoot({owner:'가',없는자리:'나',number:'1',tag:5}),{owner:'가'});assert.equal(spot('link:#/privacy').must,true);assert.equal(clean('copy','© {년} 가'),'© {년} 가')
r=await send({method:'GET',query:{hot:'foot'}});assert.equal(r.code,200);assert.deepEqual(Object.keys(r.body),['foot']);assert.match(r.head['cache-control'],/s-maxage=60/)
r=await send({method:'GET',query:{hot:'foot-edit'}});assert.equal(r.code,403);assert.match(r.head['cache-control'],/no-store/)
r=await send({method:'POST',headers:{host:'gujo.me',origin:'https://gujo.me','content-type':'application/json'},body:{action:'hot.foot',key:'owner',text:'가나다'}});assert.equal(r.code,401)
console.log('PASS 지금 뜨는 HOT '+HOT.length+'자리, 견본 '+SAMPLES.length+'종 카테고리 '+GROUPS.filter(g=>g.ids.length).length+'개, 대표만 변경')
