// 연출 15종: 엔진, 편집기, 서버 검사, 예시가 서로 맞는지 본다. 예시는 편집기로 만든 그대로라 재료가 빠지면 안 된다
import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=f=>fs.readFileSync(f,'utf8'),w={}
new Function('window','matchMedia','document',read('me-acts.js'))(w,()=>({matches:false}),{})
new Function('window',read('me-show.js'))(w)
const {list,fields,needs,has,inks}=w.GP_ME_ACTS,names=Object.keys(list).sort(),show=w.GP_ME_SHOW
const studio=[...read('me-studio.js').match(/const acts=\[(.+?)\]\]/)[1].matchAll(/\['(\w+)'/g)].map(m=>m[1]).sort()
const server=read('supabase/functions/gujopick-me/look.ts').match(/ act:\[(.+?)\]/)[1].match(/\w+/g).sort()
assert.equal(names.length,15);assert.deepEqual(studio,names,'편집기 목록');assert.deepEqual(server,names,'서버 목록')
for(const k of names){
 assert.ok(fs.existsSync('me-assets/acts/pick-'+k+'.webp'),k+' 고르기 그림')
 const f=fields(k);assert.ok(f.length>1,k+' 설정')
 // 색 칸: 추천 색이 화면에 보일 색 표에 모두 있어야 한다
 for(const x of f)if(x.type==='c'){const t=typeof x.rule==='string'&&f.find(y=>y.k===x.rule);if(t)assert.deepEqual(Object.keys(inks[k][t.k]).sort(),Object.keys(t.rule).sort(),k+' 색 표');else{assert.ok(inks[k][x.k],k+' 처음 색');for(const c of x.rule)assert.match(c,/^#[0-9a-f]{6}$/,k+' 추천 색')}}
 for(const x of f){assert.match(x.k,/^[a-z]{1,6}\d?$/,k+'.'+x.k+' 서버가 받는 이름');if(x.type==='p')assert.ok(Object.hasOwn(x.rule,x.base),k+'.'+x.k+' 기본값');if(x.type==='t')assert.ok(x.rule<=60&&String(x.base).length<=60,k+'.'+x.k+' 글자 수')}
}
// 연출 없이 만든 예시(김도윤 주황 명함)는 사진만 확인한다
const acted=Object.values(show).filter(d=>d.style.look.act)
assert.equal(acted.length,15);assert.equal(new Set(acted.map(d=>d.style.look.act)).size,15,'예시마다 다른 연출')
for(const [h,d] of Object.entries(show)){
 for(const m of JSON.stringify(d).matchAll(/\/assets\/acts\/([\w.-]+)/g))assert.ok(fs.existsSync('me-assets/acts/'+m[1]),h+' 사진 '+m[1])
 const act=d.style.look.act;if(!act)continue
 assert.ok(has(act),h);assert.deepEqual(needs(act,d).filter(n=>n.must&&!n.ok),[],h+' 재료')
 const known=new Set(fields(act).map(f=>f.k));for(const k in d.style.look.set||{})assert.ok(known.has(k),h+' 모르는 설정 '+k)
 for(const m of JSON.stringify(d).matchAll(/\/assets\/acts\/([\w.-]+)/g))assert.ok(fs.existsSync('me-assets/acts/'+m[1]),h+' 사진 '+m[1])
 assert.ok(!JSON.stringify(d).includes('data:image'),h+' 사진은 파일로')
}
console.log('PASS 연출 15종과 예시 15장')
