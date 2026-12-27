import assert from 'node:assert/strict'
import fs from 'node:fs'
import {approve,day,due,verify,generate,keywords} from './editorial.mjs'
import {norm,valid} from './topics.mjs'
const a=JSON.parse(fs.readFileSync('seo/articles.json')).map(valid)
const article={...a[2],keywords:['네이버','플레이스']}
const source={id:'fixture',status:'needs_review',url:article.sources[0][1],title:article.title,excerpt:'검증용 문장'}
const checks={source:true,market:true,facts:true,rights:true}
const now=Date.now(),at=new Date(now-1000).toISOString()
assert.notEqual(norm('한글 검색'),norm('한글 사진'))
assert.equal(keywords('가이드 가이드 홈페이지')[0],'가이드')
assert.throws(()=>approve(source,article,[],at,{}))
assert.throws(()=>verify(source,article,[article]))
assert.throws(()=>verify(source,{...article,slug:'../test'},[]))
assert.throws(()=>verify(source,{...article,sources:[['test','javascript:alert(1)']]},[]))
const scheduled=approve(source,article,[],at,checks)
assert.equal(due([scheduled],[],now).length,0)
assert.equal(due([source],[],now,true).length,0)
assert.equal(due([scheduled],[],now-60000,true).length,0)
assert.equal(due([{...scheduled,article:{...article,title:'승인 뒤 변경'}}],[],now,true).length,0)
assert.equal(due([scheduled,...Array(3).fill({status:'published',published:day(now)})],[],now,true).length,0)
const published=due([scheduled],[],now,true)
assert.equal(published[0].status,'approved')
assert.equal(due([scheduled],published,now,true).length,0)
process.env.OPENAI_API_KEY='test';process.env.GUIDE_MODEL='test'
const ai=await generate(source,async(url,opts)=>{
 assert.equal(JSON.parse(opts.body).store,false)
 return Response.json({output:[{content:[{type:'output_text',text:JSON.stringify({...article,sources:[['X','https://invalid.example']]})}]}]})
})
assert.equal(ai.sources[0][1],source.url)
assert.equal(ai.status,undefined)
console.log('PASS review, schedule, kill switch, duplicate, tampering, daily quota, mocked generation')

