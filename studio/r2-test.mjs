// R2 사진과 한 곳만 읽기 시험. 메모리 저장소와 가짜 R2만 쓴다. 실행: node --no-warnings studio/r2-test.mjs
import assert from 'node:assert/strict'
if(process.env.VERCEL)process.exit(1)
process.env.GP_TEST_DB=':memory:'
const bucket=new Map(),calls=[];let down=false
globalThis.fetch=async(u,o={})=>{
 calls.push([o.method,String(u)]);if(down)return new Response('',{status:503})
 assert.match(String(u),/^https:\/\/a{32}\.r2\.cloudflarestorage\.com\/gujopick\/p\/[a-f0-9]{40}\.webp$/);assert.match(o.headers.authorization,/^AWS4-HMAC-SHA256 Credential=KEY\/\d{8}\/auto\/s3\/aws4_request/)
 const name=String(u).split('/gujopick/')[1];if(o.method==='PUT'){assert.equal(o.headers['content-type'],'image/webp');assert.match(o.headers['cache-control'],/immutable/);bucket.set(name,o.body)}else bucket.delete(name);return new Response('')
}
const {change,read,saveImage,siteOf}=await import('./database.mjs'),r2=await import('./r2.mjs'),{sync,clean,kick}=await import('./r2-photos.mjs'),{serveTrial}=await import('./trial.mjs')
const img=n=>'img-'+String(n).repeat(64),src='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
const order=(k,x={})=>({kind:'service',site:'ST-'+k,receipt:'PJ-'+k,uid:'u'+k,service:'홈페이지',status:'정식 운영',profile:{v2:true},design:{one:'가게'},trial:{key:k.repeat(36),start:new Date().toISOString(),end:new Date(Date.now()+3600000).toISOString()},images:{s1:img(1),s2:img(2)},photos:[],log:[],...x})
for(const n of [1,2,3])await saveImage(img(n),src)
await change(s=>{s.orders.push(order('a',{paid:'2026-12-30',publicKey:'a'.repeat(36)}),order('b',{status:'견적 제안'}),order('c',{paid:'2026-12-30',custom:{active:true,host:'shop.example.com'}}));return {}})
const one=async k=>(await read()).value.orders.find(x=>x.receipt==='PJ-'+k)
// 1. 열쇠가 없으면 아무것도 하지 않는다
assert.equal(r2.on(),false);assert.equal(await sync('PJ-a'),0);assert.equal(r2.urlOf(await one('a'),'s1'),'');assert.equal(r2.allow("img-src 'self'"),"img-src 'self'");assert.equal(calls.length,0)
Object.assign(process.env,{R2_ACCOUNT_ID:'a'.repeat(32),R2_ACCESS_KEY_ID:'KEY',R2_SECRET_ACCESS_KEY:'S',R2_BUCKET:'gujopick',R2_PUBLIC_URL:'https://img.example.com/'});assert.equal(r2.on(),true)
process.env.R2_PUBLIC_URL='https://gujo.me';assert.equal(r2.on(),false);process.env.R2_PUBLIC_URL='https://img.example.com/'
console.log('PASS 열쇠가 없거나 주소가 잘못되면 꺼짐')
// 2. 결제한 곳만 올린다. 무료 공개 중인 사진은 올리지 않는다
assert.equal(await sync('PJ-a'),2);assert.equal(bucket.size,2);assert.equal(await sync('PJ-a'),0);assert.equal(await sync('PJ-b'),0)
let a=await one('a');assert.equal(r2.urlOf(a,'s1'),'https://img.example.com/'+r2.nameOf(img(1)));assert(!r2.urlOf(a,'s1').includes('1'.repeat(20)),'원본 번호가 주소에 없음')
assert.equal(r2.urlOf({...a,paid:null},'s1'),'','결제하지 않은 곳은 예전 주소')
assert.equal(r2.allow("default-src 'none'; img-src 'self'; media-src 'self'"),"default-src 'none'; img-src https://img.example.com 'self'; media-src https://img.example.com 'self'")
console.log('PASS 결제한 홈페이지 사진만 한 번씩 올림')
// 3. R2가 멈추면 예전 주소로 보이고, 돌아오면 이어서 올린다
down=true;assert.equal(await sync('PJ-c'),0);assert.equal(r2.urlOf(await one('c'),'s1'),'');down=false;await kick(await one('c'));assert.equal(Object.keys((await one('c')).cdn).length,2)
console.log('PASS R2가 멈춰도 사진이 비지 않고, 돌아오면 이어서 올림')
// 4. 사진을 바꾸면 옛 파일을 지우되 다른 곳이 쓰는 사진은 남긴다. 취소하면 모두 지운다
await change(s=>{s.orders.find(x=>x.receipt==='PJ-a').images={s1:img(3),s2:img(2)};return {}});assert.equal(r2.urlOf(await one('a'),'s2')!=='',true)
assert.equal(await sync('PJ-a'),1);assert.equal(bucket.size,3);await clean();assert.equal(bucket.size,3,'c 가 아직 쓰는 사진')
await change(s=>{s.orders.find(x=>x.receipt==='PJ-c').status='취소됨';return {}});assert.equal(await clean(),2);assert.equal(bucket.has(r2.nameOf(img(1))),false);assert.equal(bucket.has(r2.nameOf(img(2))),true);assert.equal((await one('c')).cdn,undefined)
await change(s=>{s.orders.find(x=>x.receipt==='PJ-a').status='취소됨';return {}});down=true;assert.equal(await clean(),0);assert((await one('a')).cdn);down=false;assert.equal(await clean(),2);assert.equal(bucket.size,0)
console.log('PASS 바꾸거나 취소한 사진은 지우고, 못 지우면 다음에 다시 함')
// 5. 사진을 바꾼 직후에는 옛 사진 주소를 쓰지 않는다
const stale={...a,images:{s1:img(3)}};assert.equal(r2.urlOf(stale,'s1'),'','바뀐 사진이 올라가기 전에는 예전 주소')
// 6. 한 곳만 읽기
const L=(await read()).value.orders;assert.equal(siteOf(L,{key:'b'.repeat(36)}).receipt,'PJ-b');assert.equal(siteOf(L,{host:'shop.example.com'}).receipt,'PJ-c');assert.equal(siteOf(L,{key:'z'.repeat(36)}),undefined)
let asked=0,status=0;const res={setHeader(){},status(c){status=c;return this},send(){return this}};await serveTrial({query:{trial:'z'.repeat(8)+'-'+'0'.repeat(27)}},res,async()=>{throw Error('전체를 읽음')},async()=>{asked++});assert.equal(status,404)
await serveTrial({query:{trial:'0'.repeat(36)}},res,async()=>{throw Error('전체를 읽음')},async()=>{asked++;return undefined});assert.equal(asked,1);assert.equal(status,404)
console.log('PASS 홈페이지를 열 때 그 주문 한 건만 읽음')
