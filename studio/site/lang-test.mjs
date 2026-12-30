// 외국어 화면 시험. 외부로 나가지 않고, 번역은 시험용 가짜 번역기(GP_LANG_STUB)가 돌려준다. 실행: node studio/site/lang-test.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import {randomUUID} from 'node:crypto'
if(process.env.VERCEL&&!process.env.GP_BUILD_TEST)throw Error('Run offline')
const keep={...process.env};for(const k of ['VERCEL','VERCEL_ENV','GEMINI_API_KEY'])delete process.env[k]
process.env.GP_TEST_DB=':memory:';const stub=fs.mkdtempSync(os.tmpdir()+'/lang-')+'/stub.mjs';process.env.GP_LANG_STUB=stub
// 한글을 뺀 가짜 번역. 숫자와 자리표시는 그대로 두고, 태그처럼 보이는 글도 섞어 안전하게 나오는지 본다
fs.writeFileSync(stub,"let n=0;export const calls=[];export default async(list,l)=>{calls.push([l,list.length]);return Object.fromEntries(list.map(x=>[x.k,(l==='en'?'<b>T'+(++n)+'</b> ':'訳'+(++n)+' ')+(x.k.match(/\\{\\d\\}|\\d[\\d,.:]*\\d|\\d/g)||[]).join(' ')]))}")
global.fetch=()=>{throw Error('No external requests')}
const {speak,gather,dress,literals,choose,LANGS,hangul}=await import('./lang.mjs'),{base}=await import('./lang-base.mjs'),{phrases,langDoc}=await import('./lang-store.mjs'),{PLANS}=await import('./plans.mjs')

// 1. 공통 번역: 네 언어 모두 있고, 자리표시 말고는 한글이 남지 않는다
for(const l of Object.keys(LANGS)){const b=base(l);for(const [k,v] of Object.entries(b)){assert(v.trim()&&!hangul(v),l+' '+k);if(!/^(이 \{0\}|\{0\} 보내기)/.test(k))assert.deepEqual((v.match(/\{\d\}/g)||[]).sort(),(k.match(/\{\d\}/g)||[]).sort(),l+' '+k)}}
// 2. 한 줄 바꾸기
{const s=speak({l:'en',m:{...base('en'),'커트':'Haircut','3개 남음':'3 left','하늘가게':'Haneul'}}),J=speak({l:'ja',m:base('ja')})
 for(const [a,b] of [['5개 남음','5 left'],['35,000원','₩35,000'],['3만 5천원','₩35,000'],['2만원부터','From ₩20,000'],['커트 35,000원','Haircut ₩35,000'],['12월 31일(목)','Dec 31 (Thu)'],['2027년 1월','January 2027'],['하늘가게 문의하기','Ask about Haneul'],['매주 월요일','Closed Mondays'],[' 커트 ',' Haircut '],['상호 하늘가게 · 전화 02-123-4567','Haneul · Tel 02-123-4567'],['가격 알려드릴게요!\n커트 35,000원','Here are our prices!\nHaircut ₩35,000'],['공원',null],['모르는 이름 문의하기',null],['Hello',null]])assert.equal(s(a),b,a)
 assert.equal(J('12월 31일 (목)'),'12月31日(木)');assert.equal(J('52만'),'52万')}
// 3. 글 뽑기: 줄이 나뉜 문장은 전체 문장을 함께 주고, 코드가 이어 붙이는 글은 자리표시로 남긴다
{assert.deepEqual(gather('<h1>매일 아침<br>끓이는 <b>밥</b></h1><!-- 주석 --><style>/* 색 */</style>'),[{k:'매일 아침',c:'매일 아침 끓이는 밥'},{k:'끓이는',c:'매일 아침 끓이는 밥'},{k:'밥',c:'매일 아침 끓이는 밥'}])
 const L=literals("x='총 '+n+'개';y=`<b>${a} 담음</b><i title=\"닫기\"></i>`;z='안녕'// 주석 '아님'\n");assert.deepEqual(L.sort(),['닫기','안녕','총 {0}개','{0} 담음'].sort())
 assert(gather("<script>a($gp.t(\"j1\",'이전 ')+l+$gp.t(\"j2\",' 보기'))</script>",{t:{j2:' 열기'}}).some(x=>x.k==='이전 {0} 열기'))}
// 4. 바꿔 내기: 태그 모양과 값은 그대로, 번역 글은 글자로만 들어간다
{const say=speak({l:'en',m:{'커트':'<script>x</script>','이름':'Na"me'}}),r=dress('<select><option>커트</option><option value="펌">커트</option></select><input placeholder="이름" data-n="이름"><textarea placeholder="이름">이름</textarea><script>const a="커트"</script>',say).html
 assert.equal(r,'<select><option value="커트">&lt;script&gt;x&lt;/script&gt;</option><option value="펌">&lt;script&gt;x&lt;/script&gt;</option></select><input placeholder="Na&quot;me" data-n="이름"><textarea placeholder="Na&quot;me">이름</textarea><script>const a="커트"</script>')}
// 5. 어떤 언어로 보일지
{const all=['en','ja','zh','tw'];for(const [a,c,w,h=all] of [['ko-KR,ko;q=0.9','JP','ko'],['ja,en;q=0.5','JP','ja'],['ja','KR','ja'],['en-US,en;q=0.9,ko;q=0.8','KR','ko'],['en-US,en','US','en'],['zh-TW','TW','tw'],['zh-HK','HK','tw'],['zh-CN','CN','zh'],['fr-FR,fr;q=0.9,en;q=0.8','FR','en'],['vi-VN','JP','ja'],['th','TH','en'],['','US','ko'],[undefined,'US','ko'],['ja','JP','en',['en']],['en','US','ko',[]]])assert.equal(choose({accept:a,country:c,have:h}),w,a+' '+c)
 assert.equal(choose({want:'ko',accept:'en',country:'US',have:all}),'ko');assert.equal(choose({want:'zh',accept:'en',country:'US',have:['en']}),'en')}
// 검색: 언어마다 다른 주소를 알리고, 한국어 화면의 대표 주소는 그대로다
{const {wear}=await import('./lang.mjs'),h='<html lang="ko"><head><link rel="canonical" href="https://a.kr/"><meta property="og:url" content="https://a.kr/"><meta property="og:locale" content="ko_KR"></head><body>커트</body></html>',m={'커트':'Haircut'},e=wear(h,{now:'en',have:['en','tw'],map:m,say:speak({l:'en',m}),url:'https://a.kr/'}),k=wear(h,{have:['en','tw'],url:'https://a.kr/'})
 for(const x of ['rel="canonical" href="https://a.kr/?lang=en"','og:url" content="https://a.kr/?lang=en"','content="en_US"','hreflang="ko" href="https://a.kr/"','hreflang="zh-Hant" href="https://a.kr/?lang=tw"','hreflang="x-default" href="https://a.kr/?lang=en"','>Haircut<'])assert(e.includes(x),x);assert(k.includes('rel="canonical" href="https://a.kr/"')&&k.includes('hreflang="en"')&&k.includes('>커트<'))}
console.log('PASS 공통 번역, 한 줄 바꾸기, 글 뽑기, 바꿔 내기, 언어 고르기')

// 6. 실제 처리기로: 플랜, 번역, 고치기, 다시 게시, 손님 화면, 문의
const {default:projects}=await import('../../api/projects.js'),{default:account}=await import('../../api/account.js'),{change,read}=await import('../database.mjs'),{gap,kday}=await import('./plans.mjs')
const jar={};async function call(who,fn,o){let status=200,body;const head={},res={setHeader(k,v){head[k.toLowerCase()]=v;if(k==='Set-Cookie')jar[who]=v.split(';')[0]},status(v){status=v;return this},send(x){body=x;return this},json(x){body=x;return this},end(){return this}};await fn({method:'POST',query:{},...o,headers:{origin:'https://t.local',host:'t.local','content-type':'application/json',cookie:jar[who]||'',...o.headers}},res);return {status,body,head}}
const api=async(who,b,ok=200)=>{const r=await call(who,projects,{body:b});assert.equal(r.status,ok,JSON.stringify([b.action,b.step,r.body]).slice(0,300));return r.body},see=async(key,h={},q={})=>(await call('guest',projects,{method:'GET',query:{trial:key,...q},headers:h})).body
for(const who of ['a','b'])await call(who,account,{body:{op:'register',p:{email:who+who+'@example.invalid',password:randomUUID()}}})
const info={shop:'시험밥상',owner:'시험대표',registration:'0000000000',phone:'0212345678',address:'서울 중구 세종대로 110',hours:'매일 11:00–21:00',closed:'매주 월요일'}
const {id}=await api('a',{action:'site.create',template:'restaurant',asis:true,industry:'한식당',info});let o=await api('a',{action:'site.open',id})
await api('a',{action:'site.lang',id},409)
const pub=async()=>{o=await api('a',{action:'site.open',id});return await api('a',{action:'site.publish',id,rev:o.rev,consent:true,facts:true,prices:true})},key=(await pub()).order.key,set=(tier)=>change(s=>{const x=s.orders.find(x=>x.kind==='service'&&x.site===id),end=kday(Date.now()+20*864e5);x.paid=new Date().toISOString();x.status='정식 운영';x.publicKey=x.trial.key;if(tier)x.plan={tier,price:1,end,bills:[{tier,price:1,end,reference:'t'}],auto:{on:true}};else delete x.plan;return {}})
await set();const norm=h=>h.replace(/nonce(="|-)[\w-]+/g,'N'),before=norm(await see(key,{'accept-language':'ja'}));assert(before.includes('lang="ko"')&&!before.includes('gp-lang'),'번역을 쓰지 않는 홈페이지는 그대로')
let L=await api('a',{action:'site.lang',id});assert.deepEqual(L.can,[]);await api('a',{action:'site.lang',id,step:'run',l:'en'},403)
await set('p15');await api('a',{action:'site.lang',id,step:'run',l:'ja'},403);await api('b',{action:'site.lang',id,step:'run',l:'en'},404)
assert.equal(norm(await see(key,{'accept-language':'en'})),norm(await see(key)),'번역하기 전에는 그대로')
let r;for(let i=0;i<9;i++){r=await api('a',{action:'site.lang',id,step:'run',l:'en',...(i?{}:{seen:['시험밥상 예약하기','화면에서만 보이는 글',5,'x'.repeat(900)]})});if(!r.left)break}
assert.equal(r.left,0);assert.deepEqual(r.on,['en'])
const en=await see(key,{'accept-language':'en-US,en','x-vercel-ip-country':'US'}),body=en.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g,'')
assert(/<html[^>]*lang="en"/.test(en)&&en.includes('href="tel:+82212345678"'));assert(!hangul(body),(body.match(/[^<>]*[가-힣][^<>]*/)||[])[0]);assert(!/<b>T\d/.test(body)&&body.includes('&lt;b&gt;T'),'번역 글은 태그로 읽히지 않는다')
assert((await see(key,{'accept-language':'ko-KR'})).includes('lang="ko"'));assert((await see(key,{},{lang:'en'})).includes('lang="en"'));assert((await see(key)).includes('lang="ko"'),'검색 로봇에게는 한국어')
// 고친 번역은 다시 게시하고 번역해도 남고, 새 글만 번역한다
await api('a',{action:'site.lang',id,step:'save',l:'en',edits:{'시험밥상':'Test Table','없는 글':'x'}});let R=await api('a',{action:'site.lang',id,l:'en'});assert.equal(R.rows[0].k,'시험밥상');assert(R.rows.find(x=>x.k==='시험밥상').own&&!R.rows.some(x=>x.k==='없는 글'));assert((await see(key,{},{lang:'en'})).includes('Test Table'))
o=await api('a',{action:'site.open',id});const d=o.draft;d.pop=[{t:'새해 휴무 안내',b:'1월 1일은 쉽니다.'}];await api('a',{action:'site.save',id,rev:o.rev,doc:d});await pub()
L=await api('a',{action:'site.lang',id});assert(L.n.en.left>0&&L.n.en.left<12,'새 글만 남는다 '+L.n.en.left);r=await api('a',{action:'site.lang',id,step:'run',l:'en',seen:[]});assert.equal(r.left,0);assert.equal((await read(langDoc(id,'en'))).value.m['시험밥상'],'Test Table')
{const k=await see(key,{'accept-language':'ko-KR,ko;q=0.9,en;q=0.8'},{lang:'en'}),e=await see(key,{'accept-language':'en-US'});assert(k.includes('<html translate="no"')&&k.includes('content="notranslate"'),'한국 사람이 연 영어 화면은 브라우저가 다시 번역하지 않는다');assert(!e.includes('notranslate'),'외국 손님은 자기 나라 말로 더 번역할 수 있다')}
// 끄기, 플랜 내리기
await api('a',{action:'site.lang',id,step:'on',l:'en',v:false});assert((await see(key,{'accept-language':'en'})).includes('lang="ko"'));await api('a',{action:'site.lang',id,step:'on',l:'en',v:true});await set('p30');r=await api('a',{action:'site.lang',id,step:'run',l:'tw'});assert.deepEqual(r.on,['en','tw'])
const tw=await see(key,{'accept-language':'zh-TW'});assert(tw.includes('lang="zh-Hant"')&&tw.includes('?lang=ko'));await set();assert.equal(norm(await see(key,{'accept-language':'en'})).includes('gp-lang'),false,'플랜이 끝나면 한국어만')
// 외국어 화면에서 남긴 문의
await set('p15');assert.equal((await call('guest',projects,{query:{lead:key,l:'en'},headers:{origin:'null','content-type':'text/plain'},body:JSON.stringify({name:'Emma',phone:'01012345678',message:'Table for 2',consent:'on'})})).status,200);const lead=(await api('a',{action:'site.leads',id})).rows[0];assert.equal(lead.lang,'en')
// 7. 실제 번역기를 부르는 부분: 주소와 이름은 윗단계 모델에, 잘못 온 글은 받지 않고 다시 묻는다. 윗단계 모델이 답하지 않으면 원래 모델로 한다
{const {translate}=await import('./lang-store.mjs'),hold=process.env.GP_LANG_STUB,ask=[];let down=false;delete process.env.GP_LANG_STUB;process.env.GEMINI_API_KEY='test'
 global.fetch=async(u,o)=>{const b=JSON.parse(o.body),L=JSON.parse(b.contents[0].parts[0].text),strong=!/lite/.test(u);if(strong&&down)return {ok:false,status:503};ask.push({L,strong,guide:b.systemInstruction.parts[0].text,g:b.generationConfig});return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:'생각',thought:true},{text:JSON.stringify(L.map(x=>({i:x.i,t:x.k==='비움'&&x.c?'写真は最大3枚まで お伝えしたいことをご記入ください':x.k==='연무장길'&&!strong?'練武場길':x.k==='평당 12,000원'?'1坪 12,000원':'訳'+x.i})))}]}}]})}}
 const go=(L,o)=>translate(L,'ja',o),A='서울시 성동구 연무장길 1, 2층'
 let out=await go([{k:'비움',c:'사진 최대 3장 하고 싶은 말 비움'},{k:'가격 안내'},{k:'연무장길'},{k:'평당 12,000원'}],{shop:'11',name:'11'});assert.deepEqual(out,{'비움':'訳0','가격 안내':'訳1','연무장길':'訳1','평당 12,000원':'1坪 12,000ウォン'})
 assert.deepEqual(ask.map(x=>x.strong),[false,true]);assert.deepEqual(ask[1].L,[{i:0,k:'비움'},{i:1,k:'연무장길'}]);assert(ask[0].guide.includes('exactly as "11", with nothing added')&&ask[0].g.temperature&&!ask[1].g.temperature)
 ask.length=0;out=await go([{k:A},{k:'커트'},{k:'대표 김하늘'},{k:'매일 10:00'}],{keys:['매일 10:00']});assert.deepEqual(ask.find(x=>x.strong).L.map(x=>x.k),[A,'대표 김하늘','매일 10:00']);assert.equal(Object.keys(out).length,4)
 ask.length=0;down=true;const err=console.error;console.error=()=>{};out=await go([{k:A},{k:'커트'}],{});console.error=err;assert.equal(Object.keys(out).length,2);assert(ask.every(x=>!x.strong))
 process.env.GP_LANG_STUB=hold;delete process.env.GEMINI_API_KEY;global.fetch=()=>{throw Error('No external requests')}}
{const {wear}=await import('./lang.mjs'),h='<html><head><style>:root{--f:"Pretendard Variable",Pretendard,sans-serif}@font-face{font-family:"A";src:url(a)}b{font:700 15px/1.2 "Noto Serif KR",serif}</style></head><body style="font-family:\'Noto Sans KR\',sans-serif"><script>const s="font:9px \\"Jua\\",sans-serif"</script></body></html>',w=l=>wear(h,{now:l,have:['en','ja'],map:{},say:speak({l,m:{}})}).replace(/<style id="gp-lang-css">[\s\S]*?<\/style>/,'')
 const J=w('ja');for(const x of ['--f:GpHan,"Pretendard Variable",Pretendard,sans-serif','1.2 GpHanSerif,"Noto Serif KR",serif',"font-family:GpHan,'Noto Sans KR',sans-serif",'9px GpHan,\\"Jua\\",sans-serif','@font-face{font-family:"A"'])assert(J.includes(x),x);assert(!w('en').includes('GpHan'))}
assert(PLANS.base.langs===undefined&&PLANS.p15.langs.join()==='en'&&PLANS.p30.langs.length===4)
fs.rmSync(stub,{force:true});Object.assign(process.env,keep)
console.log('PASS 플랜, 번역, 고친 글 유지, 새 글만 번역, 손님 화면, 끄기, 문의 언어, 번역기 응답 검사, 글꼴')
