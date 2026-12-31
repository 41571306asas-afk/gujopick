// 블로그: 순서표, 하루 다섯 편, 앞으로 올라갈 글이 새지 않는지, 글마다 제목과 설명이 다른지 확인한다.
import assert from 'node:assert/strict'
import {schedule,post,live,has} from '../blog/posts.mjs'
import {ORDER} from '../blog/order.mjs'
import {SAMPLES} from '../studio/showcase.mjs'
import {announce} from '../seo/announce.mjs'
import handler from '../api/blog.js'
const S=schedule();assert.equal(new Set(S.map(x=>x.slug)).size,S.length);assert(S.every((x,i)=>!i||x.at>=S[i-1].at));assert(S.every(x=>has(x.slug)))
for(const id of SAMPLES)assert(S.some(x=>x.slug==='sample-'+id),'시안 글이 없는 견본 '+id)
const day=t=>new Date(t+32400000).toISOString().slice(0,10),per={};for(const x of S.slice(ORDER.first))per[day(x.at)]=(per[day(x.at)]||0)+1
assert(Object.values(per).slice(0,-1).every(n=>n===5),'하루 다섯 편이 아닌 날이 있습니다')
const T=new Set(),D=new Set();for(const x of S){const p=post(x.slug);assert(p.title&&p.desc&&p.b.length>3&&p.l?.length===2,x.slug);assert(!T.has(p.title)&&!D.has(p.desc),'겹치는 제목이나 설명 '+x.slug);T.add(p.title);D.add(p.desc);assert(!/undefined|NaN|\[object|\{(?:shop|thing|hours|label)/.test(JSON.stringify(p)),x.slug)}
const call=async(query,headers={})=>{const r={h:{},status(n){this.code=n;return this},setHeader(k,v){this.h[k]=v},send(b){this.body=b;return this},json(b){this.body=b;return this},end(){return this}};await handler({method:'GET',query,headers},r);return r}
const real=Date.now,at=S[ORDER.first+2].at+60000;Date.now=()=>at
try{
 assert.equal(live().length,ORDER.first+3)
 const next=S[ORDER.first+3].slug,done=S[ORDER.first+2].slug
 assert.equal((await call({slug:next})).code,404);const ok=await call({slug:done});assert.equal(ok.code,200);assert(ok.body.includes('<link rel="canonical" href="https://gujo.me/blog/'+done+'">'));assert.equal((ok.body.match(/<h1[ >]/g)||[]).length,1)
 for(const q of [{},{file:'rss'},{file:'sitemap'}])assert(!(await call(q)).body.includes('/blog/'+next),'아직 올라오지 않은 글이 보입니다')
 assert.equal((await call({ping:'1'})).code,403)
 const seen=[],r=await announce(live(),{send:async(u,o)=>{if(!o.body)return {ok:true,json:async()=>({at:new Date(at).toISOString(),urls:['https://gujo.me/','https://evil.example/']})};seen.push(JSON.parse(o.body));return {status:200}}})
 assert(r.sent&&seen.length===2&&seen[0].urlList.includes('https://gujo.me/blog/'+done)&&seen[0].urlList.every(u=>u.startsWith('https://gujo.me/')))
}finally{Date.now=real}
console.log('PASS 블로그',S.length,'편, 하루 5편, 마지막 날',day(S.at(-1).at))
