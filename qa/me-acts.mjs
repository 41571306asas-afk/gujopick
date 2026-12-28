// 연출 14종: 엔진, 편집기, 서버 검사, 예시가 서로 맞는지 본다. 예시는 편집기로 만든 그대로라 재료가 빠지면 안 된다
import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=f=>fs.readFileSync(f,'utf8'),w={}
new Function('window','matchMedia','document',read('me-acts.js'))(w,()=>({matches:false}),{})
new Function('window',read('me-show.js'))(w)
const {list,fields,needs,has}=w.GP_ME_ACTS,names=Object.keys(list).sort(),show=w.GP_ME_SHOW
const studio=[...read('me-studio.js').match(/const acts=\[(.+?)\]\]/)[1].matchAll(/\['(\w+)'/g)].map(m=>m[1]).sort()
const server=read('supabase/functions/gujopick-me/look.ts').match(/ act:\[(.+?)\]/)[1].match(/\w+/g).sort()
assert.equal(names.length,14);assert.deepEqual(studio,names,'편집기 목록');assert.deepEqual(server,names,'서버 목록')
for(const k of names){
 assert.ok(fs.existsSync('me-assets/acts/pick-'+k+'.webp'),k+' 고르기 그림')
 const f=fields(k);assert.ok(f.length>1,k+' 설정')
 for(const x of f){assert.match(x.k,/^[a-z]{1,6}\d?$/,k+'.'+x.k+' 서버가 받는 이름');if(x.type==='p')assert.ok(Object.hasOwn(x.rule,x.base),k+'.'+x.k+' 기본값');if(x.type==='t')assert.ok(x.rule<=60&&String(x.base).length<=60,k+'.'+x.k+' 글자 수')}
}
assert.equal(Object.keys(show).length,14);assert.equal(new Set(Object.values(show).map(d=>d.style.look.act)).size,14,'예시마다 다른 연출')
for(const [h,d] of Object.entries(show)){
 const act=d.style.look.act;assert.ok(has(act),h);assert.deepEqual(needs(act,d).filter(n=>n.must&&!n.ok),[],h+' 재료')
 const known=new Set(fields(act).map(f=>f.k));for(const k in d.style.look.set||{})assert.ok(known.has(k),h+' 모르는 설정 '+k)
 for(const m of JSON.stringify(d).matchAll(/\/assets\/acts\/([\w.-]+)/g))assert.ok(fs.existsSync('me-assets/acts/'+m[1]),h+' 사진 '+m[1])
 assert.ok(!JSON.stringify(d).includes('data:image'),h+' 사진은 파일로')
}
// 요금 스위치가 꺼져 있는 동안 금액과 수수료율이 화면 파일에 섞이면 안 된다. 숫자는 켰을 때 서버가 내려준다
for(const f of ['me-home.html','me-service.html','me-rates.js','me.html','me-studio.js','public/checkout.js','search-pages.mjs'])assert.ok(!/3,?900원|16,?900|3\.5\s*%|1\.5\s*%/.test(read(f)),f+' 요금이나 수수료율 노출')
assert.ok(read('me-home.html').includes('/me-rates.js')&&read('me-service.html').includes('/me-rates.js'),'요금 스위치 연결')
console.log('PASS 연출 14종과 예시 14장, 요금 비노출')
