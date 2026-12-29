// 외부 통신 없이 실제 API 처리기로 전체 흐름을 확인한다.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
if(process.env.VERCEL)throw Error('Run offline')
process.env.GP_TEST_DB=':memory:'
global.fetch=()=>{throw Error('No external requests')}
const {default:projects}=await import('../../api/projects.js'),{default:account}=await import('../../api/account.js'),{default:studio}=await import('../../api/studio.js')
const {change,read,cleanup}=await import('../database.mjs'),{digest}=await import('../workflow.mjs')
const model=await import('./model.mjs'),{renderPage,seo}=await import('./render.mjs'),{validatePackage}=await import('./package.mjs')
const {packages,latest,styles,industries,media}=await import('../../templates/registry.mjs'),{fixtures}=await import('./fixtures.mjs')
const jar={}
async function call(who,fn,o){
 let status=200,body;const head={}
 const res={setHeader(k,v){head[k.toLowerCase()]=v;if(k==='Set-Cookie')jar[who]=v.split(';')[0]},status(v){status=v;return this},send(x){body=x;return this},json(x){body=x;return this},end(){return this}}
 await fn({method:'POST',query:{},...o,headers:{origin:'https://t.local',host:'t.local','content-type':'application/json',cookie:jar[who]||'',...o.headers}},res);return {status,body,head}
}
const api=async(who,b,ok=200)=>{const r=await call(who,projects,{body:b});assert.equal(r.status,ok,JSON.stringify([b.action,r.body]).slice(0,300));return r.body}
const visit=q=>call('guest',projects,{method:'GET',query:q})
const lead=(q,b)=>call('guest',projects,{query:q,headers:{origin:'null','content-type':'text/plain'},body:JSON.stringify(b)})
for(const who of ['owner','a','b'])assert.equal((await call(who,account,{body:{op:'register',p:{email:who+who+'@example.invalid',password:randomUUID()}}})).status,200)
await change(s=>{s.user.role='owner';return {}},'session-'+digest(jar.owner.split('=')[1]))
const px='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
const upload=async who=>{const r=await call(who,studio,{body:{op:'file',src:'data:image/png;base64,'+px}});assert.equal(r.status,200);return r.body.key}

const info={shop:'시험전자',owner:'시험대표',registration:'0000000000',phone:'0200000000',address:'서울 중구 세종대로 110',hours:'평일 10시'}
// 1. 견본 × 업종: 토큰이 남지 않고, 저장소에 등록된 모든 견본이 5개 업종으로 그려진다.
for(const id of Object.keys(latest))for(const f of fixtures){
 const pkg=packages[id+'@'+latest[id]],pack=model.matchIndustry(industries,f.industry);assert.equal(pack.id,f.id)
 const d=model.compose(pkg,pack,{label:pack.label,info:f.info,data:f.data}),html=renderPage(d,{css:styles[d.tpl.style],media})
 const text=html.replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g,'')
 assert(!/\{[a-zA-Z0-9]+(\||\})/.test(text),'token');assert.equal((html.match(/<h1/g)||[]).length,1);assert(html.includes('noindex'));assert(text.includes(f.info.shop))
 assert(d.sections.map(s=>s.type).join()===pkg.defaults.sections.map(s=>s.type).join(),'구성 유지')
 const paid=renderPage(d,{media,paid:true,canonical:'https://x.example/'});for(const [n,m] of Object.entries(media))if(m.scope==='sample')assert(!paid.includes('/tpl/media/'+n),'체험용 사진은 정식 화면에서 제외: '+n);assert(paid.includes('index,follow'))
 const other=industries.find(p=>p.id!==pack.id);for(const w of [other.vocab.action])if(w!==pack.vocab.action)assert(!text.includes(w),f.id+' 화면에 다른 업종 문구')
 assert(!/aggregateRating|수상|누적/.test(JSON.stringify(seo(d,{media}).graph)))
}
assert.equal(model.fill('{shop|이} {shop|을}',{shop:'전자마켓'}),'전자마켓이 전자마켓을');assert.equal(model.fill('{shop|은}',{shop:'카페'}),'카페는')
for(const c of ['#ffffff','#000000','#ffee00','#0000ff','#ff4a1c']){const p=model.palette(c);assert(model.contrast(p.accent,p.on)>=4.5,c);assert(model.contrast(p.deep,'#ffffff')>=4.5,c);assert(model.contrast(p.glow,'#1b1f22')>=4.5,c)}
// 쇼핑몰형 견본: 배너·바로가기·진열·시세판, 스타일에 없는 모양은 버림, 거래 내역은 고객이 넣을 때만
{const pkg=packages['mall@'+latest.mall],pack=industries.find(p=>p.id==='phone'),d=model.compose(pkg,pack,{info:fixtures[0].info}),h=renderPage(d,{css:styles[d.tpl.style],media}).replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g,'')
 assert.equal(d.data.banners.length,2);assert.equal((h.match(/class="slide /g)||[]).length,3);for(const x of ['data-shelf','data-flow','class="kinds"','class="dock"','고객센터','data-find'])assert(h.includes(x),x)
 assert(d.data.items.every(x=>x.image.cut&&x.price==='상태별 견적')&&!d.data.deals.length&&!d.data.reviews.length&&!h.includes('id="reviews"'),'금액·거래·후기를 만들지 않음')
 const own=model.normalize({...d,data:{...d.data,deals:[{name:'직접 넣은 거래',price:'100,000원',date:'2026-12-01'}]}});assert(renderPage(own,{media}).includes('직접 넣은 거래'))
 const odd=model.normalize({...d,sections:[...d.sections,{id:'odd',type:'hero',variant:'slip',d:{}}]});assert.equal(odd.sections.at(-1).variant,'shop')
 const old=packages['slip@'+latest.slip],back=model.switchTemplate(own,old,pack);assert.equal(back.data.deals.length,1);assert(back.sections.every(s=>!['quick','board'].includes(s.type)))
 assert.throws(()=>validatePackage({...structuredClone(old),defaults:{...old.defaults,sections:[...old.defaults.sections,{id:'board',type:'board',variant:'flow',d:{}}]}},{styles:Object.keys(styles)}))}
// 스타일이 허용한 모든 섹션 모양을 빈 내용과 가득 찬 내용으로, 편집 화면과 공개 화면에서 그려 본다.
{const {blocks,looks}=await import('./blocks.mjs'),{renderBody}=await import('./render.mjs'),full=Object.fromEntries(Object.entries(model.LISTS).map(([k,l])=>[k,Array.from({length:3},(_,i)=>Object.fromEntries(Object.entries(l.fields).map(([n,[,x]])=>[n,typeof x==='string'?{src:'media:phone-desk'}:n==='grades'?'가: 1,000원\n나 2,000원':n==='price'?'1,000원':'내용'+i])))]))
 let n=0;for(const style of Object.keys(styles)){const id=style.split('@')[0],pkg=packages[style],base=model.compose(pkg,industries[0],{info})
  for(const type of Object.keys(blocks))if(type!=='hero')for(const variant of looks(style,type))for(const data of [full,Object.fromEntries(Object.keys(full).map(k=>[k,[]]))]){
   const d=model.normalize({...base,data,sections:[base.sections[0],{id:'probe',type,variant,d:{title:'시험 제목',body:'본문',image:{src:'media:phone-desk'},url:'https://youtu.be/x'}}]});assert.equal(d.sections[1].variant,variant)
   for(const edit of [true,false]){const h=renderBody(d,{edit,media});assert(!/undefined|\[object|NaN/.test(h),[id,type,variant,edit].join(' '));n++}}
  assert(!/--(head|font|accent)\s*:/.test(styles[style]),id+' 스타일이 고객이 고른 글꼴이나 색을 덮어씀')
  if(id!=='slip')assert(renderBody(base,{media}).includes('class="dock"'),id+' 모바일 빠른 문의')}
 const g=(await import('./blocks.mjs')).gradesOf({w:{}},{price:'문의',grades:'S급 520,000원\nA급: 410,000원\n파손'});assert.deepEqual(g,[['S급','520,000원'],['A급','410,000원'],['파손','문의']]);console.log('  섹션 모양 '+n+'가지 확인')}
console.log('PASS templates x industries, tokens, contrast, SEO')

// 2. 작성 → 저장 → 게시
assert((await api('a',{action:'site.catalog'})).templates.some(t=>t.id==='mall'))
const {id}=await api('a',{action:'site.create',template:'mall',industry:'중고폰 매입',info})
let o=await api('a',{action:'site.open',id});assert.equal(o.draft.ind.id,'phone');assert.equal(o.live,null)
await api('b',{action:'site.open',id},404);await api('owner',{action:'site.open',id},404)
const evil=structuredClone(o.draft);evil.sections[0].d.title='<img src=x onerror=alert(1)>';evil.sections[0].d.cta={label:'x',to:'javascript:alert(1)'};evil.sections[0].script='x';evil.theme.accent='red;}body{display:none';evil.info.kakao='https://evil.example/'
let r=await api('a',{action:'site.save',id,rev:o.rev,doc:evil});o=await api('a',{action:'site.open',id})
assert.equal(o.draft.sections[0].d.cta,undefined);assert.equal(o.draft.sections[0].script,undefined);assert.equal(o.draft.theme.accent,'#ff4a1c');assert.equal(o.draft.info.kakao,undefined)
assert(!renderPage(o.draft,{media}).includes('<img src=x'))
await api('a',{action:'site.save',id,rev:o.rev-1,doc:o.draft},409) // 다른 창에서 먼저 저장한 경우
const foreign=await upload('b'),mine=await upload('a'),d=structuredClone(o.draft)
d.sections[0].d.title='값부터 확인';d.sections[0].d.image={src:foreign,fx:50,fy:50,z:1};await api('a',{action:'site.save',id,rev:o.rev,doc:d},409)
d.sections[0].d.image={src:mine,fx:20,fy:30,z:1.2};d.data.items[0].price='300,000원'
r=await api('a',{action:'site.save',id,rev:o.rev,doc:d})
await api('a',{action:'site.publish',id,rev:r.rev,consent:false},409)
await api('a',{action:'site.publish',id,rev:r.rev-1,consent:true},409)
await api('a',{action:'site.publish',id,rev:r.rev,consent:true},409) // 예시로 채운 상품과 금액은 확인해야 게시된다
let p=await api('a',{action:'site.publish',id,rev:r.rev,consent:true,facts:true});const key=p.order.key
let v=await visit({trial:key});assert.equal(v.status,200);assert(v.body.includes('값부터 확인')&&v.body.includes('300,000원')&&v.body.includes('noindex'));assert.match(v.head['x-robots-tag'],/noindex/);assert(v.head['content-security-policy'].startsWith('sandbox allow-scripts')&&!v.head['content-security-policy'].includes('allow-same-origin'))
const shot=v.body.match(/asset=([a-f0-9]+)/)[1];assert.equal((await visit({trial:key,asset:shot})).status,200);assert.equal((await visit({trial:key,asset:'constructor'})).status,404)
console.log('PASS create, sanitize, ownership, conflict, publish')

// 3. 작성본과 게시본 분리, 버전 복구, 초기화
d.sections[0].d.title='게시 전 문구';r=await api('a',{action:'site.save',id,rev:p.rev,doc:d});assert((await visit({trial:key})).body.includes('값부터 확인'))
d.info.shop='다른상호';r=await api('a',{action:'site.save',id,rev:r.rev,doc:d});await api('a',{action:'site.publish',id,rev:r.rev,consent:true},409);d.info.shop='시험전자'
r=await api('a',{action:'site.save',id,rev:r.rev,doc:d});p=await api('a',{action:'site.publish',id,rev:r.rev,consent:true,facts:true});assert((await visit({trial:key})).body.includes('게시 전 문구'))
o=await api('a',{action:'site.open',id});assert.deepEqual(o.history.map(h=>h.v),[1]);assert.equal(o.live.v,2)
r=await api('a',{action:'site.restore',id,rev:o.rev,v:1});assert.equal(r.draft.sections[0].d.title,'값부터 확인')
r=await api('a',{action:'site.reset',id,rev:r.rev});assert.equal(r.draft.sections[0].d.title,'{cHeadline}');assert.equal(r.draft.data.items[0].price,'300,000원')
console.log('PASS draft isolation, history, reset')

// 4. 문의 접수
const q={name:'방문객',phone:'010-0000-0000',item:'아이폰',answers:{q0:'액정 파손'},message:'얼마인가요',consent:'on',photos:['data:image/png;base64,'+px]}
assert.equal((await lead({lead:key},{...q,consent:''})).status,400);assert.equal((await lead({lead:key},{...q,phone:'없음'})).status,400);assert.equal((await lead({lead:randomUUID()},q)).status,410)
let l=await lead({lead:key},q);assert.equal(l.status,200);assert(l.body.no);assert.equal((await lead({lead:key},q)).status,409)
assert.equal((await lead({lead:key},{...q,website:'bot'})).body.no,'0000')
let ls=(await api('a',{action:'site.leads',id})).rows;assert.equal(ls.length,1);assert.equal(ls[0].answers[0][1],'액정 파손');assert.equal(ls[0].photos.length,1)
await api('b',{action:'site.leads',id},404);const img=k=>who=>call(who,studio,{method:'GET',query:{id:k},body:{}})
assert.equal((await img(ls[0].photos[0])('a')).status,200);assert.equal((await img(ls[0].photos[0])('b')).status,403)
assert(!JSON.stringify((await read()).value).includes('010-0000-0000'),'방문자 연락처는 문의함에만 저장')
await api('a',{action:'site.lead',id,lead:ls[0].id,status:'연락함'})
console.log('PASS visitor inquiry, limits, privacy')

// 5. 체험 종료 → 관리자 연장 → 입금 신청 → 승인 → 정식 → 재수정
const svc=()=>read().then(x=>x.value.orders.find(o=>o.site===id));const act=async(who,action,x={},ok=200)=>api(who,{action,id:(await svc()).receipt,version:(await svc()).log.length,token:randomUUID(),...x},ok)
await change(s=>{s.orders.find(o=>o.site===id).trial.end=new Date(Date.now()-1000).toISOString();return {}})
assert.equal((await visit({trial:key})).status,410);assert.equal((await lead({lead:key},{...q,message:'2'})).status,410)
o=await api('a',{action:'site.open',id});await api('a',{action:'site.publish',id,rev:o.rev,consent:true},409);r=await api('a',{action:'site.save',id,rev:o.rev,doc:o.draft}) // 종료 뒤에도 작성은 가능
await act('a','extendTrial',{hours:2},403);await act('owner','extendTrial',{hours:2});assert.equal((await visit({trial:key})).status,200)
await act('a','selfEdit',{consent:true,profile:{}},409)
await act('a','accept',{price:99000,signer:'시험 고객',consent:true});await act('a','paid',{price:99000,note:'x'},403);await act('owner','paid',{price:99000,note:'qa-'+randomUUID()})
const pub=(await svc()).publicKey;assert.equal((await svc()).status,'정식 운영');v=await visit({trial:pub});assert.equal(v.status,200);assert(!v.body.includes('무료 체험'));for(const [n,m] of Object.entries(media))if(m.scope==='sample')assert(!v.body.includes('/tpl/media/'+n));assert(!v.body.includes('index,follow'),'시험 주문은 색인하지 않음')
o=await api('a',{action:'site.open',id});o.draft.sections[0].d.title='정식 운영 문구';o.draft.data.items[0].image={src:mine,fx:50,fy:50,z:1};r=await api('a',{action:'site.save',id,rev:o.rev,doc:o.draft});await api('a',{action:'site.publish',id,rev:r.rev,consent:true,facts:true});assert((await visit({trial:pub})).body.includes('정식 운영 문구'))
await change(s=>{s.orders.find(o=>o.site===id).test=false;return {}});v=await visit({trial:pub});assert(v.body.includes('rel="canonical" href="https://gujo.me/site/'+pub));assert.match(v.head['x-robots-tag'],/index, follow/);assert((await visit({trial:pub,map:'1'})).body.includes('<urlset'))
await act('a','requestDomain',{domain:'store.example.com'})
await change(s=>{s.orders.find(o=>o.site===id).custom.active=true;return {}});v=await visit({website:'store.example.com'});assert(v.body.includes('https://store.example.com/')&&v.body.includes('data-lead="/lead"')&&v.body.includes('/image/'));assert.equal((await lead({lead:'host',website:'store.example.com'},{...q,message:'도메인 문의'})).status,200)
// 견본을 그대로 고쳐 보다가 저장한 경우: 업종 글로 갈아 끼우지 않은 견본에서 시작한다.
for(const [template,industry] of [['cinematic','주막'],['class','애견미용실']]){const x=await api('a',{action:'site.create',way:'sample',asis:true,template,industry,info:{shop:'바람결상회',phone:'032-555-0101'}}),o=await api('a',{action:'site.open',id:x.id});assert.equal(o.draft.tpl.id,template);assert(!o.draft.auto);assert.equal(o.draft.info.shop,'바람결상회');assert.equal(o.site.price,99000);assert.deepEqual((await api('a',{action:'site.version',id:x.id,v:'base'})).doc,o.draft);await api('a',{action:'site.remove',id:x.id})}
const dup=await api('b',{action:'site.create',template:'mall',industry:'카페',info});const dd=await api('b',{action:'site.open',id:dup.id});await api('b',{action:'site.publish',id:dup.id,rev:dd.rev,consent:true},409) // 같은 사업자번호
console.log('PASS trial end, extension, deposit, approval, live edit, indexing, domain')

// 6. 관리자 견본: 복제 → 수정 → 배포 → 공개 → 고객 사용 → 수정·삭제해도 고객 홈페이지는 그대로
await api('a',{action:'tpl.list'},403)
await api('owner',{action:'tpl.duplicate',id:'mall',newId:'slip-cafe',title:'카페용 전표'})
let {pkg}=await api('owner',{action:'tpl.get',id:'slip-cafe',version:'draft'});assert(!(await api('b',{action:'site.catalog'})).templates.some(t=>t.id==='slip-cafe'))
await api('owner',{action:'tpl.meta',id:'slip-cafe',patch:{public:true}},409)
for(const bad of [p=>{p.components={x:'alert(1)'}},p=>{p.manifest.script='x'},p=>{p.manifest.style='custom'},p=>{p.defaults.sections[0].type='iframe'},p=>{p.defaults.sections[0].d.title='<script>'},p=>{p.defaults.sections=p.defaults.sections.filter(s=>s.type!=='hero')}]){const x=structuredClone(pkg);bad(x);await api('owner',{action:'tpl.save',pkg:x},409)}
pkg.defaults.sections[0].d.title='카페 전용 문구';pkg.manifest.category='카페';await api('owner',{action:'tpl.save',pkg});assert.equal((await api('owner',{action:'tpl.release',id:'slip-cafe'})).version,'1.0.0')
await api('owner',{action:'tpl.meta',id:'slip-cafe',patch:{public:true,flags:['recommended'],order:1,price:'paid'}});const cat=(await api('b',{action:'site.catalog'})).templates;assert.equal(cat[0].id,'slip-cafe');assert.deepEqual(cat[0].flags,['recommended'])
const c=await api('b',{action:'site.create',template:'slip-cafe',industry:'카페',info:{...info,shop:'느린오후',registration:'1111111111'}});let co=await api('b',{action:'site.open',id:c.id});let cp=await api('b',{action:'site.publish',id:c.id,rev:co.rev,consent:true,facts:true})
pkg.defaults.sections[0].d.title='바뀐 견본 문구';await api('owner',{action:'tpl.save',pkg});assert.equal((await api('owner',{action:'tpl.release',id:'slip-cafe'})).version,'1.0.1');assert((await visit({trial:cp.order.key})).body.includes('카페 전용 문구'))
await api('owner',{action:'tpl.rollback',id:'slip-cafe',version:'1.0.0'});await api('owner',{action:'tpl.remove',id:'slip-cafe'});assert((await visit({trial:cp.order.key})).body.includes('카페 전용 문구'));co=await api('b',{action:'site.open',id:c.id});co.draft.sections[0].d.title='삭제 뒤 수정';r=await api('b',{action:'site.save',id:c.id,rev:co.rev,doc:co.draft});await api('b',{action:'site.publish',id:c.id,rev:r.rev,consent:true,facts:true});assert((await visit({trial:cp.order.key})).body.includes('삭제 뒤 수정'))
await api('b',{action:'site.create',template:'slip-cafe',industry:'카페',info},409)
r=await api('b',{action:'site.switch',id:c.id,rev:r.rev+1,template:'mall'});assert.equal(r.draft.tpl.id,'mall');assert.equal(r.draft.info.shop,'느린오후')
const pk=structuredClone(packages['slip@'+latest.slip]);pk.manifest.id='from-file';await api('owner',{action:'tpl.import',pkg:pk});assert((await api('owner',{action:'tpl.list'})).rows.some(x=>x.id==='from-file'&&x.draft))
console.log('PASS admin templates, code rejection, version pinning, deletion safety')

// 7. 보관: 사진은 작성본·게시본에 쓰이는 동안 지우지 않고, 버려진 작성본은 30일 뒤 비운다.
await change(s=>{for(const f of s.files)f.date=new Date(Date.now()-3*86400000).toISOString();return {}});await cleanup()
assert.equal((await visit({trial:pub,asset:shot})).status,200);assert.equal((await img(mine)('a')).status,200)
await change(s=>{s.orders.find(o=>o.receipt===dup.id).touched=new Date(Date.now()-31*86400000).toISOString();return {}});await cleanup();await api('b',{action:'site.open',id:dup.id},404);assert((await read('doc-'+digest('site|'+dup.id))).value.gone)
// 손님 문의는 업체가 열어 보지 않아도 90일이 지나면 지운다.
{const key='doc-'+digest('leads|'+id),before=(await read(key)).value.rows.length;assert(before>0)
 await change(r=>{r.rows.push({...r.rows[0],id:'OLD00001',at:new Date(Date.now()-91*86400000).toISOString(),photos:[]});return {value:r}},key)
 const {purgeLeads}=await import('./store.mjs');assert.equal(await purgeLeads(),1);const left=(await read(key)).value.rows;assert.equal(left.length,before);assert(!left.some(x=>x.id==='OLD00001'))}
// 대표 계정도 자기 홈페이지를 만들어 볼 수 있고, 남의 홈페이지는 열 수 없다.
{const mineOwner=await api('owner',{action:'site.create',template:'mall',industry:'카페',info:{...info,shop:'대표시험',registration:'1111111119'}});assert((await api('owner',{action:'site.open',id:mineOwner.id})).draft);await api('a',{action:'site.open',id:mineOwner.id},404);await api('owner',{action:'site.remove',id:mineOwner.id})}
console.log('PASS retention')
// 편집기가 불러오는 모듈은 모두 공개 목록에 있어야 한다. 하나라도 빠지면 만들기 화면 전체가 열리지 않는다.
{const fs=await import('node:fs'),{assets}=await import('./assets.mjs'),list=assets(),bad=[]
 for(const [to,src] of Object.entries(list))if(/^maker\/.*\.mjs$|^templates\/.*\.mjs$/.test(to))for(const m of fs.readFileSync(src,'utf8').matchAll(/(?:^|[;\n])\s*(?:import|export)\s[^;\n]*?from\s*'(\.[^']+)'|import\('(\.[^']+)'\)/g)){const x=new URL(m[1]||m[2],'http://x/'+to).pathname.slice(1);if(!list[x]&&x!=='maker/photo-process.mjs')bad.push(to+' → '+x)}
 assert.deepEqual(bad,[],'공개 목록에 없는 모듈')}
console.log('PASS modules')
// 시험 입장은 프리뷰에서만 되고 고객 권한이다. 운영 환경에서는 같은 요청을 거절한다.
{const {default:account}=await import('../../api/account.js'),call=async()=>{let code=200,body,cookie='';const res={setHeader(k,v){if(/set-cookie/i.test(k))cookie=v},status(c){code=c;return this},json(v){body=v;return v}};await account({method:'POST',headers:{'content-type':'application/json',origin:'https://qa.local',host:'qa.local'},body:{op:'guest',p:{role:'owner'}}},res);return {code,body,cookie}}
 const a=await call();assert.equal(a.code,200);assert.equal(a.body.user.role,'customer');assert(/@example\.invalid$/.test(a.body.user.email)&&/Secure; HttpOnly/.test(a.cookie))
 const fs=await import('node:fs'),src=fs.readFileSync('api/account.js','utf8'),id=fs.readFileSync('studio/identity.mjs','utf8');assert(src.indexOf("'guest'")>src.indexOf('if(preview){')&&src.indexOf("'guest'")<src.indexOf('운영 계정과 분리된'));assert(id.indexOf("check(preview,'프리뷰 전용입니다.',403)")<id.indexOf("b.op==='guest'"))}
console.log('PASS preview guest')
// 크기 조절: 자리 이름과 숫자만 남기고, 스타일에 다른 코드를 섞을 수 없다. 크기를 바꾸지 않은 홈페이지는 한 글자도 달라지지 않는다.
{const {cleanSize,sizeCss,dropSize}=await import('./size.mjs'),{normalize,compose}=await import('./model.mjs'),{renderPage}=await import('./render.mjs'),{composeOrig,fit}=await import('./orig-model.mjs'),{render}=await import('./orig-render.mjs'),{originals,original}=await import('./originals.mjs')
 const evil={'#a{}</style><script>':{z:1.2},'#a > p;color:red':{z:1.2},'body > p:hover':{z:1.2},'*':{z:2},'#a > p\\7b':{z:1},'@import x':{z:1},'#a > p':{z:'1;color:red',w:'5'},'#b > p':{z:99,x:1},'#c':{v:'9'}}
 assert.deepEqual(cleanSize({p:evil}),{sz:{p:{'#b > p':{z:3}}}});assert.deepEqual(cleanSize(null),{});assert.deepEqual(cleanSize({p:{'body > main > h1':{f:1}}}),{});assert.deepEqual(cleanSize({g:{p:9,m:1}}),{sz:{g:{p:1.3}}})
 const css=sizeCss({p:{'#a > p':{z:1.2}},m:{'#a > img':{w:80,r:1.5}},g:{p:1.1}});assert(css.startsWith('@media(min-width:901px){')&&css.includes('#a > p[data-gpz]{zoom:1.32!important}')&&css.includes('@media(max-width:900px){#a > img{width:80%'));assert(!/[<@](?!media)/.test(css))
 assert.deepEqual(dropSize({p:{'#a > p':{z:1},'#ab > p':{z:2}}},'a'),{p:{'#ab > p':{z:2}}})
 const o=original(originals()[0].id),d=composeOrig(o,{info:{shop:'시험'}}),plain=render(o,d,{nonce:'n'});assert(!plain.includes('gp-size'));d.sz={p:{'#hero > h1':{z:.8}},g:{m:1.1}};const f=fit(d,o);assert.deepEqual(f.sz,d.sz);const page=render(o,f,{nonce:'n'});assert(page.includes('<style id="gp-size">@media(min-width:901px){#hero > h1{zoom:0.8!important')&&page.includes('<script nonce="n">(function grow('));assert.equal(render(o,{...f,sz:undefined},{nonce:'n'}),plain)}
console.log('PASS sizes')
