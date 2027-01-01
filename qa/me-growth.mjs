import {serviceCors,sameOrOfficial} from '../studio/service-domains.mjs'
import {isRouteName,isReservedHandle,profileURL} from '../studio/profile-address.mjs'
import {meMarketingPaths} from '../seo/me-topics.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {parseHTML} from 'linkedom'
const file=p=>read(p,'utf8')
const h=file('me.html'),server=file('api/me.js')
const between=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return s.slice(i,j)}
new Function(between(h,'<script>','</script><script defer').slice(8))
const client=between(h,'function meVia','function businessValid(')+between(h,'function classifyJob',"$('aiPage').onclick")
const {meVia,meSignature,mergeLinks,classifyJob}=new Function('location',client+';return {meVia,meSignature,mergeLinks,classifyJob}')({hostname:'gujo.me',origin:'https://gujo.me'})
const {littlySource,extractProfile,publicDetails}=new Function(between(server,'const esc=','async function publicSite').replace(/^import .*$/gm,'')+';return {littlySource,extractProfile,publicDetails}')()
for(const url of ['http://litt.ly/a','https://litt.ly@localhost/x','https://litt.ly/../','https://litt.ly/a/b','https://127.0.0.1/a','https://litt.ly/%2f','https://litt.ly.evil.org/a'])assert.throws(()=>littlySource(url))
assert.equal(littlySource('https://litt.ly/abc_1?x=test'),'https://litt.ly/abc_1')
const old=extractProfile(parseHTML('<html><head><meta property="og:description" content="bio"></head><body><h1>Test</h1><a href="https://example.org/a">A</a><a href="https://example.org/a">B</a><a href="javascript:alert(1)">bad</a><footer><a href="https://example.org/help">Footer</a></footer></body></html>').document)
assert.equal(old.name,'Test');assert.equal(old.bio,'bio');assert.equal(old.rows.length,1)
assert.equal(mergeLinks(old.rows,old.rows).length,0)
assert.equal(mergeLinks([],[...old.rows,{url:'javascript:alert(1)'}]).length,1)
assert.ok(meSignature('한글').endsWith(meVia('한글','dm')))
assert.equal(new URL(meVia('한글','profile')).searchParams.get('mevia'),'한글')
for(const host of ['gujo.me','gujopick.com','customer.example']){
 const via=new Function('location',client+';return meVia')({hostname:host,origin:'https://'+host})
 assert.equal(new URL(via('test','profile')).hostname,host==='customer.example'?'gujo.me':host)
}
for(const [name,type] of [['헤어숍','예약'],['미용실','예약'],['카페','매장'],['쇼핑몰','상품'],['디자이너','작업']])assert.equal(classifyJob(name)[0],type)
const detail=publicDetails({name:'가게',job:'공방',blocks:[{kind:'text',label:'</script><script>danger'},{kind:'link',label:'secret',hidden:true},{kind:'text',label:'pending',from:Date.now()+86400000}]},'https://gujo.me/test','img')
assert.ok(!detail.body.includes('secret')&&!detail.ld.includes('pending')&&!detail.body.includes('<script>'))
assert.equal(JSON.parse(detail.ld.split('json">')[1].split('</script>')[0]).name,'가게')
const account=file('api/account.js')
const buildHandler=new Function('account','preview','serviceCors','sameOrOfficial','visitor','LIMITED',account.replace(/^import .*$/gm,'').replace('export default async function handler','return async function handler'))
let payload
const mock=async data=>{payload=data;return {ok:true,status:200,d:data.op==='meRefer'?{ticket:'f'.repeat(64)}:{session:'a'.repeat(64)}}}
const handler=buildHandler(mock,false,serviceCors,sameOrOfficial,async()=>null,new Set(['register']))
const res={headers:{},getHeader(k){return this.headers[k]},setHeader(k,v){this.headers[k]=v},status(i){this.code=i;return this},end(){},json(){}}
await handler({method:'GET',headers:{},query:{mevia:'test',src:'dm'}},res)
assert.equal(res.code,302);assert.equal(payload.p.channel,'dm')
const cookie=res.headers['Set-Cookie'];assert.match(cookie,/HttpOnly/)
await handler({method:'POST',headers:{cookie,'content-type':'application/json'},body:{op:'register',p:{meTicket:'fake'}}},res)
assert.equal(payload.p.meTicket,'f'.repeat(64));assert.equal(res.headers['Set-Cookie'].length,2)
assert.ok(file('public/me.html').includes('quickME'))
assert.ok(file('public/booth-admin.js').includes('meReferralReport'))
console.log('ME growth checks passed')

const introAPI=new Function('globalThis',client+';return localIntro')
assert.equal(await introAPI({})('봄','카페'),'')
let calls=0
const mockLM={availability:async()=>'downloadable',create:async()=>{calls++;return {prompt:async()=>'봄 카페입니다.'}}}
assert.equal(await introAPI({LanguageModel:mockLM})('봄','카페'),'');assert.equal(calls,0)
mockLM.availability=async()=>'available'
assert.equal(await introAPI({LanguageModel:mockLM})('봄','카페'),'봄 카페입니다.')
const dom=parseHTML(h).document
for(const id of ['moveME','quickME','composeMe'])assert.equal(dom.querySelectorAll('#'+id).length,1)
const apiSource=server.replace(/^import .*$/gm,'').replace('export default async function handler','return async function handler')
const createME=new Function('readFileSync','path','fetch','account','meMarketingPaths','isRouteName','isReservedHandle','profileURL','serviceCors','sameOrOfficial',apiSource)
for(const index of [true,false]){
 const mockRead=async()=>({ok:true,json:async()=>({doc:{name:'라온',config:{index},blocks:[{kind:'link',label:'메뉴'},{kind:'text',hidden:true,label:'숨김'}]}})})
 const api=createME(p=>p==='me-show.js'?file('me-show.js'):h,{join(_root,name){return name}},mockRead,async()=>({ok:true,d:{pages:[{handle:'라온',updated:new Date()}]}}),meMarketingPaths,isRouteName,isReservedHandle,profileURL,serviceCors,sameOrOfficial)
 const response={...res,headers:{},send(body){this.body=body}}
 await api({method:'GET',headers:{host:'gujo.me'},query:{mehandle:'라온'}},response)
 assert.equal(response.code,200)
 assert.equal(response.body.includes('type="application/ld+json"'),index)
 assert.equal(response.headers['X-Robots-Tag'].startsWith('index,'),index)
 await api({method:'GET',query:{directory:'1'}},response)
 assert.ok(response.body.includes(encodeURIComponent('라온')))
}


const sitemapAPI=createME(p=>p==='me-show.js'?file('me-show.js'):h,{join(_root,name){return name}},async()=>{throw Error('No external fetch expected')},async()=>({ok:true,d:{pages:[]}}),meMarketingPaths,isRouteName,isReservedHandle,profileURL,serviceCors,sameOrOfficial)
const sitemapRes={...res,headers:{},send(body){this.body=body},removeHeader(k){delete this.headers[k]}}
await sitemapAPI({method:'GET',query:{directory:'1'}},sitemapRes)
assert.equal(sitemapRes.code,200)
assert.equal(sitemapRes.headers['Content-Type'],'application/xml; charset=utf-8')
assert.equal(sitemapRes.headers['X-Robots-Tag'],undefined)
assert.deepEqual([...sitemapRes.body.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]),meMarketingPaths.map(p=>'https://gujo.me'+p))
assert.ok(!sitemapRes.body.includes('/me/editor')&&!sitemapRes.body.includes('/me/dashboard'))
console.log('ME marketing sitemap coverage:',meMarketingPaths.length)



const start=h.indexOf('async function composeME(')
const end=h.indexOf('\n}\n\nconst',start)
assert.ok(end>start)
const compose=h.slice(start,end+2)
const init=new Function('read','fields','photo','classifyJob','localIntro',`
 const pickBlocks=()=>30,blocks=[{kind:'about'},{kind:'link',url:'https://example.org'}],unit=(kind,v)=>({kind,...v}),$=id=>fields[id]||{},deck=()=>{},refresh=()=>{},pushUndo=()=>{},panel=()=>{},toast=()=>{},dxSetPreset=()=>{}
 let loading=0,customized=false
 ${compose}
 return async()=>{await composeME(true);await composeME(true);return blocks}`)
for(const [job,kind] of [['네일샵','reservation'],['쇼핑몰','goods'],['작가','inquiry']]){
 const fields={modal:{close(){}},bio:{value:''},en:{value:'가게'},'cfg-title':{},'cfg-summary':{}}
 const arr=await init(()=>({name:'가게',job}),fields,'cover',classifyJob,async()=>'')()
 assert.equal(arr.filter(b=>b.kind===kind).length,1)
 assert.ok(fields.bio.value.includes(job)&&arr[1].url==='https://example.org')
}
console.log('ME editor draft, directory, referral and import checks passed')

{
 const {document}=parseHTML('<html><body><div id="screen"></div></body></html>')
 const scene=between(h,'function artDefaults','function artRoom')
 const render=new Function('document','Image','$','colors','pub',scene+';return artPaint')(document,function(){return document.createElement('img')},id=>document.getElementById(id),{mag:['#ffffff']},true)
 const clean=new Function(file('supabase/functions/gujopick-me/artwork.ts').split('export {')[0].replace(/:(any|number)\b/g,'')+';return cleanArtwork')()
 const layout={phone:true,cover:{x:58,y:10,z:163},back:{x:25,y:32,z:200},stickers:[{anchor:'hero',x:50,y:25,z:12,r:30,glyph:'💜'},{anchor:'b000000000001',x:20,y:36,z:15,r:-35,src:'data:image/png;base64,iVBORw0KGgoAAA'}]}
 const saved=clean(JSON.parse(JSON.stringify(layout)))
 assert.deepEqual(saved,layout)
 for(const bad of [{phone:'true'},{stickers:Array(9).fill(layout.stickers[0])},{stickers:[{...layout.stickers[1],src:'data:image/svg+xml;base64,AAAA'}]},{back:{...layout.back,y:-1}},{cover:{...layout.cover,z:301}}])assert.throws(()=>clean({...layout,...bad}))
 for(const phone of [true,false]){
  const root=document.createElement('article')
  root.innerHTML='<div class="hero"><img><div class="names"><div class="big"></div><div class="subname"></div></div></div><div data-block="b000000000001"></div><button id="profileShare"></button>'
  render(root,{theme:'mag',name:'윤',job:'일러스트레이터',en:'Yun'},{artwork:{...saved,phone},extra:{bg:'picture',picture:'data:image/jpeg;base64,/9j/AAA'}})
  assert.equal(root.querySelectorAll('.artDecal').length,2)
  assert.equal(root.querySelector('.hero .artDecal').textContent,'💜')
  assert.equal(root.querySelector('[data-block] img.artDecal').style.left,'20%')
  assert.equal(root.querySelector('.artBack').style.width,'200%')
  assert.equal(!!root.querySelector('.artShare'),phone)
  if(phone)assert.equal(root.querySelector('.portraitCrop img').style.transform,'scale(1.63)')
 }
 assert.ok(!h.includes('class="star">✳')&&h.includes('meTabIcon'))
}

{
 const {document}=parseHTML(h)
 const $=id=>document.getElementById(id)
 const source=between(h,'const art={','function linkForm(')+between(h,'function rowControls(','designInit();deck();')+between(h,'const sets=[','const pic=')+between(h,'function palette()','function manageBlock(')
 const script=`
 const $=id=>document.getElementById(id),esc=s=>String(s).replaceAll('<','&lt;'),blocks=[{id:'test',kind:'goods',label:'<demo>'}],names={goods:'실물 상품'},single=()=>false
 const pickBlocks=()=>30,known='',published=false,photo='',dashboard=()=>{},expand=()=>{},dashView='stats'
 let activeTab='layout',siteRole='owner'
 function panel(t){activeTab=t;syncStudio()}
 function modal(t,x){$('dialogContent').innerHTML=x}
 `+source+`
 studioStart()
 return {rowControls,sets,palette,blocks,panel,role(r){siteRole=r;syncStudio()}}`
 const run=new Function('document',script)(document)
 assert.equal($('meHeading').textContent,'내 페이지')
 assert.equal($('meCount').textContent,'1')
 run.panel('design')
 assert.equal($('meHeading').textContent,'디자인')
 run.role('analyst')
 assert.equal($('meNav').querySelectorAll('button:not([hidden])').length,1)
 run.role('owner');run.panel('layout')
 run.palette()
 const keys=run.sets.flatMap(([,s])=>s.split(' '))
 const listed=()=>[...$('options').querySelectorAll('[data-kind]')].map(n=>n.dataset.kind)
 assert.deepEqual(listed().sort(),keys.slice().sort())
 assert.equal(new Set(listed()).size,keys.length)
 $('findBlock').value='주문'
 $('findBlock').oninput()
 assert.ok(listed().includes('goods'))
 const el=document.createElement('div')
 el.innerHTML='<div class="row">'+('<button></button>'.repeat(6))+'</div>'
 run.rowControls(el,run.blocks[0],0,false)
 assert.equal(el.querySelector('[role=switch]').getAttribute('aria-checked'),'true')
 assert.ok(el.querySelector('.meMore [data-act=star]')&&el.querySelector('.meMore [data-act=time]'))
 assert.equal(el.querySelector('demo'),null)
 el.querySelector('[data-act=more]').click()
 assert.equal(el.querySelector('.meMore').hidden,false)
 console.log('ME workspace navigation, role visibility, row actions and all '+keys.length+' block choices passed')
}
