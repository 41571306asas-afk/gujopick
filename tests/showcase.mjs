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
console.log('PASS 지금 뜨는 HOT '+HOT.length+'자리, 견본 '+SAMPLES.length+'종 카테고리 '+GROUPS.filter(g=>g.ids.length).length+'개, 대표만 변경')
