// 아이디.gujo.me 주소 시험. 외부 통신 없이 실제 API 처리기로 확인한다. 실행: node studio/site/address-test.mjs
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
if(process.env.VERCEL)throw Error('Run offline')
process.env.GP_TEST_DB=':memory:';process.env.GP_ADDR='1'
global.fetch=()=>{throw Error('No external requests')}
const A=await import('./address.mjs')
// 1. 쓸 수 있는 이름과 없는 이름
for(const x of ['isk0309','bit-na','a1b'])assert.equal(A.why(A.clean(x)),'')
assert.equal(A.clean(' https://ISK0309.gujo.me/?x '),'isk0309')
for(const x of ['','ab','한글','a b','a--b','-ab','ab-','www','admin','shop','photo','naver','a'.repeat(31)])assert(A.why(A.clean(x)),x)
assert.equal(A.roman('빛나네일'),'bitnaneil');assert.equal(A.idOf('isk0309.gujo.me'),'isk0309');assert.equal(A.idOf('a.b.gujo.me'),'');assert.equal(A.idOf('gujo.me'),'');assert.equal(A.idOf('isk0309.gujo.me.evil.kr'),'')
assert.equal(A.idOf(A.subHost('빛나네일')),'빛나네일');assert.equal(A.subHost('admin'),'');assert.equal(A.subHost('뷁쉛똠햏꿹쭸긇뒒쏇뛩쿻튦꽯뾻짧휅뀸믜셰쫅'),'') // 너무 긴 한글 이름은 예전 주소를 쓴다

const {default:projects}=await import('../../api/projects.js'),{default:account}=await import('../../api/account.js')
const {change,read,cleanup}=await import('../database.mjs'),{digest}=await import('../workflow.mjs'),hub=await import('../../hub/server.mjs'),{run}=await import('../../hub/store.mjs')
const jar={}
async function call(who,fn,o){
 let status=200,body;const head={}
 const res={setHeader(k,v){head[k.toLowerCase()]=v;if(k==='Set-Cookie')jar[who]=v.split(';')[0]},getHeader(k){return head[k.toLowerCase()]},status(v){status=v;return this},send(x){body=x;return this},json(x){body=x;return this},end(x){if(x!==undefined)body=x;return this}}
 await fn({method:'POST',query:{},...o,headers:{origin:'https://t.local',host:'t.local','content-type':'application/json',cookie:jar[who]||'',...o.headers}},res);return {status,body,head}
}
const api=async(who,b,ok=200)=>{const r=await call(who,projects,{body:b});assert.equal(r.status,ok,JSON.stringify([b.action,r.body]).slice(0,300));return r.body}
const visit=q=>call('guest',projects,{method:'GET',query:q}),lead=(q,b)=>call('guest',projects,{query:q,headers:{origin:'null','content-type':'text/plain'},body:JSON.stringify(b)})
for(const who of ['owner','a','b'])assert.equal((await call(who,account,{body:{op:'register',p:{email:who+who+'@example.invalid',password:randomUUID()}}})).status,200)
await change(s=>{s.user.role='owner';return {}},'session-'+digest(jar.owner.split('=')[1]))
const make=async(who,shop,reg)=>{const {id}=await api(who,{action:'site.create',template:'mall',industry:'카페',info:{shop,owner:'시험대표',registration:reg,phone:'0200000000',address:'서울 중구 세종대로 110'}});return id}
const pub=async(who,id,more={},ok=200)=>{const o=await api(who,{action:'site.open',id});return api(who,{action:'site.publish',id,rev:o.rev,consent:true,facts:true,...more},ok)}
// 2. 공개하면서 정한 주소로 열리고, 예전 주소는 새 주소로 넘어간다
const a=await make('a','빛나네일','0000000000');assert.equal((await api('a',{action:'site.addr',id:a,check:true,shop:'빛나네일'})).name,'bitnaneil')
assert.deepEqual(await api('a',{action:'site.addr',id:a,check:true,name:'ISK0309'}),{ok:true,name:'isk0309'});assert.equal((await api('a',{action:'site.addr',id:a,check:true,name:'admin'})).ok,false)
const p=await pub('a',a,{addr:'isk0309'});assert.equal(p.order.url,'https://isk0309.gujo.me/');assert.equal(p.order.addr,'isk0309')
let v=await visit({website:'isk0309.gujo.me'});assert.equal(v.status,200);assert(v.body.includes('빛나네일')&&v.body.includes('data-lead="/lead"'))
v=await visit({trial:p.order.key,from:'qr'});assert.equal(v.status,302);assert.equal(v.head.location,'https://isk0309.gujo.me/?from=qr');assert.equal((await visit({website:'none.gujo.me'})).status,404)
assert.equal((await lead({lead:'host',website:'isk0309.gujo.me'},{name:'손님',phone:'010-1234-5678',message:'문의',consent:'on'})).status,200);assert.equal((await api('a',{action:'site.leads',id:a})).rows.length,1)
assert.equal((await api('a',{action:'site.qr',id:a})).url,'https://isk0309.gujo.me/')
// 3. 남이 쓰는 주소는 쓸 수 없고, 적지 않으면 상호로 정해 준다. 같은 상호면 뒤에 숫자가 붙는다
const b=await make('b','빛나네일','0000000001');assert.equal((await api('b',{action:'site.addr',id:b,check:true,name:'isk0309'})).ok,false);await pub('b',b,{addr:'isk0309'},409);assert.equal((await visit({website:'isk0309.gujo.me'})).status,200)
const q=await pub('b',b);assert.equal(q.order.addr,'bitnaneil');await api('b',{action:'site.addr',id:a,name:'steal01'},404)
// 4. 바꾸면 새 주소로 열리고 예전 주소로 온 손님은 새 주소로 간다. 예전 주소를 남이 가져갈 수 없다
await api('a',{action:'site.addr',id:a,name:'bitna-gangnam'});v=await visit({website:'isk0309.gujo.me'});assert.equal(v.head.location,'https://bitna-gangnam.gujo.me/');assert.equal((await visit({website:'bitna-gangnam.gujo.me'})).status,200)
assert.equal((await api('b',{action:'site.addr',id:b,check:true,name:'isk0309'})).ok,false)
for(const x of ['name-3','name-4','name-5'])await api('a',{action:'site.addr',id:a,name:x});await api('a',{action:'site.addr',id:a,name:'name-6'},409);await api('a',{action:'site.addr',id:a,name:'isk0309'});assert.equal((await visit({website:'isk0309.gujo.me'})).status,200)
// 주소를 정하기 전에 공개했던 홈페이지도 설정에서 정할 수 있다
await change(s=>{for(const o of s.orders)if(o.receipt===b||o.site===b)delete o.addrs;return {}});assert.equal((await visit({trial:q.order.key})).status,200);assert.equal((await api('b',{action:'site.addr',id:b,name:'bitnaneil'})).order.url,'https://bitnaneil.gujo.me/');assert.equal((await visit({trial:q.order.key})).status,302)
// 5. 웹플랫폼이 쓰는 이름과 겹치지 않는다
await run('_',db=>db.put('slugs',{id:'dent-seoul',hub:'x',at:1}));assert.equal((await api('b',{action:'site.addr',id:b,check:true,name:'dent-seoul'})).ok,false);assert(await hub.siteUsed('isk0309'));assert(!await hub.siteUsed('free-name'))
// 웹플랫폼도 이름.gujo.me 로 열린다. 한글 이름과, 이름을 바꾸기 전 주소도 된다. 운영 화면은 gujo.me 에 남는다
{const {default:hubApi}=await import('../../api/hub.js'),key=randomUUID(),h={id:'abcdef0123456789',slug:'빛나치과',name:'빛나치과 모음',kind:'dent',owner:'u',key,receipt:'GP-H1',at:1},see=(app,host)=>call('guest',hubApi,{method:'GET',query:{app},headers:host?{'x-hub-host':host}:{}})
 await run('_',async db=>{await db.put('slugs',{id:h.slug,hub:'abcdef0123456789',at:1});await db.put('slugs',{id:'old-dent',hub:'abcdef0123456789',at:1});await db.put('hubs',h)});await change(s=>{s.orders.push({kind:'service',receipt:'GP-H1',uid:'u',hub:'abcdef0123456789',status:'견적 제안',design:{one:h.name},images:{},photos:[],log:[],quote:{price:990000},trial:{key,start:new Date().toISOString(),end:new Date(Date.now()+864e5).toISOString()}});return {}});hub.forget()
 const host=A.subHost(h.slug);assert(host.startsWith('xn--'));assert.equal(hub.urlOf(h),'https://'+host+'/');assert.equal(hub.bossUrl(h,'board'),'https://gujo.me/app/'+encodeURIComponent(h.slug)+'?boss=1#adm-board')
 let v=await see(h.slug);assert.equal(v.status,302);assert.equal(v.head.location,'https://'+host+'/');v=await see('',host);assert.equal(v.status,200);assert(v.body.includes('빛나치과 모음'));v=await see('','old-dent.gujo.me');assert.equal(v.head.location,'https://'+host+'/');assert.equal((await see('','nobody.gujo.me')).status,404)
 v=await call('guest',hubApi,{method:'GET',query:{app:h.slug,boss:'1'}});assert.equal(v.status,200);v=await visit({trial:key});assert.equal(v.head.location,'https://'+host+'/')
 await change(s=>{s.orders=s.orders.filter(o=>o.receipt!=='GP-H1');return {}})}
// 6. 공개가 끝나면 그 주소도 닫히고, 내 도메인을 연결하면 그쪽으로 모인다
await change(s=>{s.orders.find(o=>o.site===b).trial.end=new Date(Date.now()-1000).toISOString();return {}});assert.equal((await visit({website:'bitnaneil.gujo.me'})).status,410)
await change(s=>{Object.assign(s.orders.find(o=>o.site===a),{custom:{host:'store.example.com',active:true}});return {}});assert.equal((await visit({website:'isk0309.gujo.me'})).head.location,'https://store.example.com/');assert.equal((await visit({website:'store.example.com'})).status,200)
// 7. 꺼진 곳(미리보기)에서는 예전 주소를 그대로 쓴다
delete process.env.GP_ADDR;assert.equal((await visit({trial:q.order.key})).status,410);assert.equal((await api('b',{action:'site.list'})).sites[0].order.url,'')
// 8. 운영에서는 손님에게 실제로 열리는지 보고 켠다. 막혀 있거나 오류면 예전 주소를 쓴다
{const reply=(status,t='')=>async()=>({status,text:async()=>t}),good='User-agent: *\nSitemap: https://open-check.gujo.me/sitemap.xml',o={addrs:['isk0309']};process.env.VERCEL_ENV='production'
 const real=Date.now;let t=real();Date.now=()=>t;assert.equal(A.homeUrl(o),'');await A.addrReady(reply(302));assert.equal(A.homeUrl(o),'');await A.addrReady(reply(200,good));assert.equal(A.homeUrl(o),'') // 1분 동안은 다시 묻지 않는다
 t+=61000;await A.addrReady(reply(200,good));await new Promise(r=>setTimeout(r,20));assert.equal(A.homeUrl(o),'https://isk0309.gujo.me/');t+=601000;await A.addrReady(async()=>{throw Error('down')});await new Promise(r=>setTimeout(r,20));assert.equal(A.homeUrl(o),'')
 t+=61000;await A.addrReady(reply(200,'<html>login'));await new Promise(r=>setTimeout(r,20));assert.equal(A.homeUrl(o),'');Date.now=real;delete process.env.VERCEL_ENV}
await cleanup?.(()=>false).catch?.(()=>{});console.log('PASS 주소 정하기, 겹침 막기, 바꾸기, 예전 주소 이어 주기, 문의, QR, 웹플랫폼과 겹침, 내 도메인');process.exit(0)
