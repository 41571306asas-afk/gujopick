import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {parseHTML} from 'linkedom'
const file=p=>read(p,'utf8')
const h=file('me.html'),server=file('api/me.js')
const between=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return s.slice(i,j)}
new Function(between(h,'<script>','</script><script defer').slice(8))
const client=between(h,'function meVia','function bizCheckout')+between(h,'function classifyJob',"$('aiPage').onclick")
const {meVia,meSignature,mergeLinks,classifyJob}=new Function(client+';return {meVia,meSignature,mergeLinks,classifyJob}')()
const {littlySource,extractProfile,publicDetails}=new Function(between(server,'const esc=','async function publicSite').replace(/^import .*$/gm,'')+';return {littlySource,extractProfile,publicDetails}')()
for(const url of ['http://litt.ly/a','https://litt.ly@localhost/x','https://litt.ly/../','https://litt.ly/a/b','https://127.0.0.1/a','https://litt.ly/%2f','https://litt.ly.evil.org/a'])assert.throws(()=>littlySource(url))
assert.equal(littlySource('https://litt.ly/abc_1?x=test'),'https://litt.ly/abc_1')
const old=extractProfile(parseHTML('<html><head><meta property="og:description" content="bio"></head><body><h1>Test</h1><a href="https://example.org/a">A</a><a href="https://example.org/a">B</a><a href="javascript:alert(1)">bad</a><footer><a href="https://example.org/help">Footer</a></footer></body></html>').document)
assert.equal(old.name,'Test');assert.equal(old.bio,'bio');assert.equal(old.rows.length,1)
assert.equal(mergeLinks(old.rows,old.rows).length,0)
assert.equal(mergeLinks([],[...old.rows,{url:'javascript:alert(1)'}]).length,1)
assert.ok(meSignature('한글').endsWith(meVia('한글','dm')))
assert.equal(new URL(meVia('한글','profile')).searchParams.get('mevia'),'한글')
for(const [name,type] of [['헤어숍','예약'],['미용실','예약'],['카페','매장'],['쇼핑몰','상품'],['디자이너','작업']])assert.equal(classifyJob(name)[0],type)
const detail=publicDetails({name:'가게',job:'공방',blocks:[{kind:'text',label:'</script><script>danger'},{kind:'link',label:'secret',hidden:true},{kind:'text',label:'pending',from:Date.now()+86400000}]},'https://gujopick.com/@test','img')
assert.ok(!detail.body.includes('secret')&&!detail.ld.includes('pending')&&!detail.body.includes('<script>'))
assert.equal(JSON.parse(detail.ld.split('json">')[1].split('</script>')[0]).name,'가게')
const account=file('api/account.js')
const buildHandler=new Function('account','preview',account.replace(/^import .*$/gm,'').replace('export default async function handler','return async function handler'))
let payload
const mock=async data=>{payload=data;return {ok:true,status:200,d:data.op==='meRefer'?{ticket:'f'.repeat(64)}:{session:'a'.repeat(64)}}}
const handler=buildHandler(mock,false)
const res={headers:{},getHeader(k){return this.headers[k]},setHeader(k,v){this.headers[k]=v},status(i){this.code=i;return this},end(){},json(){}}
await handler({method:'GET',headers:{},query:{mevia:'test',src:'dm'}},res)
assert.equal(res.code,302);assert.equal(payload.p.channel,'dm')
const cookie=res.headers['Set-Cookie'];assert.match(cookie,/HttpOnly/)
await handler({method:'POST',headers:{cookie,'content-type':'application/json'},body:{op:'register',p:{meTicket:'fake'}}},res)
assert.equal(payload.p.meTicket,'f'.repeat(64));assert.equal(res.headers['Set-Cookie'].length,2)
assert.ok(file('public/me.html').includes('quickME'))
assert.ok(file('public/booth-admin.js').includes('meReferralReport'))
console.log('ME growth checks passed')
