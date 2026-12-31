// 제작 방식별 금액, 하루 무료 공개, 결제와 복구, 참고 사이트 분석의 안전 규칙을 실제 API 처리기로 확인한다. 외부 통신은 하지 않는다.
import assert from 'node:assert/strict'
import dns from 'node:dns/promises'
import https from 'node:https'
import http from 'node:http'
import zlib from 'node:zlib'
import {EventEmitter} from 'node:events'
import {Readable} from 'node:stream'
import {randomUUID} from 'node:crypto'
if(process.env.VERCEL)throw Error('Run offline')
process.env.GP_TEST_DB=':memory:'
const asked=[];global.fetch=u=>{asked.push(String(u));throw Error('No external requests')}
// ---- 가짜 인터넷: 주소마다 돌려줄 화면을 정해 둔다
const NET={},DNS={},seen=[];let running=0,peak=0
dns.lookup=async h=>{if(!(h in DNS)&&!Object.keys(NET).some(k=>k.startsWith(h+'/')))throw Error('ENOTFOUND');return (DNS[h]||['93.184.216.34']).map(address=>({address,family:address.includes(':')?6:4}))}
const wire=(o,cb)=>{const q=new EventEmitter();q.destroy=()=>{q.dead=true};q.end=()=>{o.lookup(o.hostname,{all:true},(e,list)=>{seen.push({host:o.hostname,path:o.path,to:list[0].address,headers:o.headers});const f=NET[o.hostname+o.path];running++;peak=Math.max(peak,running)
 setTimeout(()=>{running--;if(q.dead)return;if(f?.dead)return q.emit('error',Error('ECONNREFUSED'));const r=f?.stream?Readable.from(f.stream()):Readable.from([Buffer.from(f?.body??'')]);r.destroyed||Object.assign(r,{statusCode:f?f.status||200:404,headers:{'content-type':f?.type||'text/html; charset=utf-8',...(f?.headers||{})}});cb(r);r.on('close',()=>q.emit('close'))},f?.wait||0)})};return q}
https.request=wire;http.request=(o,cb)=>wire({...o,hostname:o.hostname,path:o.path},cb)
const {default:projects}=await import('../../api/projects.js'),{default:account}=await import('../../api/account.js'),{change,read}=await import('../database.mjs'),{digest}=await import('../workflow.mjs'),{live}=await import('../trial.mjs')
const {priceOf,isRefer}=await import('./price.mjs'),{address,isPublic,WHY}=await import('./refer/net.mjs'),{LIMIT}=await import('./refer/index.mjs'),{renderPage}=await import('./render.mjs'),{styles,media}=await import('../../templates/registry.mjs'),{normalize}=await import('./model.mjs')
const jar={};async function call(who,o){let status=200,body;const head={},res={setHeader(k,v){head[k.toLowerCase()]=v;if(k==='Set-Cookie')jar[who]=v.split(';')[0]},status(v){status=v;return this},send(x){body=x;return this},json(x){body=x;return this},end(){return this}};await (o.fn||projects)({method:'POST',query:{},...o,headers:{origin:'https://t.local',host:'t.local','content-type':'application/json',cookie:jar[who]||'',...o.headers}},res);return {status,body,head}}
const api=async(who,b,ok=200)=>{const r=await call(who,{body:b});assert.equal(r.status,ok,JSON.stringify([b.action,r.body]).slice(0,400));return r.body},visit=q=>call('guest',{method:'GET',query:q})
for(const who of ['owner','a','b','c'])assert.equal((await call(who,{fn:account,body:{op:'register',p:{email:who+who+'@example.invalid',password:randomUUID()}}})).status,200)
await change(s=>{s.user.role='owner';return {}},'session-'+digest(jar.owner.split('=')[1]))
const state=async()=>(await read()).value,order=async id=>(await state()).orders.find(o=>o.site===id),site=async id=>(await state()).orders.find(o=>o.receipt===id)
const act=async(who,id,action,x={},ok=200)=>{const o=await order(id);return api(who,{action,id:o.receipt,version:o.log.length,token:randomUUID(),...x},ok)}
let reg=1e9;const info=shop=>({shop,owner:'시험대표',registration:String(++reg),phone:'0200000000',address:'서울 중구 세종대로 110'})
const make=async(who,b)=>{const {id}=await api(who,{action:'site.create',industry:'중고노트북 매입',info:info('시험'+reg),...b});return id},open=(who,id)=>api(who,{action:'site.open',id}),push=async(who,id,how='publish',ok=200)=>{const o=await open(who,id);return api(who,{action:'site.'+how,id,rev:o.rev,consent:true,facts:true},ok)}
const shut=async(id,ms=1000)=>change(s=>{s.orders.find(o=>o.site===id).trial.end=new Date(Date.now()-ms).toISOString();return {}})

// ---- 시험용 사이트 두 곳
const page=(css,body,head='')=>`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>비밀상호 전자</title>${head}<style>${css}</style></head><body>${body}</body></html>`
const boxes=n=>Array.from({length:n},(_,i)=>`<li class="card"><img src="/x${i}.jpg" width="400" height="300"><h4>비밀상품 ${i}</h4><p>비밀문구 상태를 확인하고 안내합니다</p></li>`).join('')
NET['one.co.kr/']={body:page('body{font-size:15px;color:#222;margin:0}header{height:90px;border-bottom:1px solid #ddd}.in{width:1100px;margin:0 auto}.row{display:flex;justify-content:space-between;align-items:center}nav ul{display:flex;gap:30px}.visual{height:640px;background:url(/v.jpg);color:#fff;padding:200px 0 0;box-sizing:border-box}.visual h2{font-size:58px;font-weight:800}.sec{padding:100px 0}.sec h3{font-size:38px;font-weight:800;text-align:center}.list{display:grid;grid-template-columns:repeat(4,1fr);gap:24px}.card{border-radius:18px;box-shadow:0 4px 12px #0002;background:#fff}.btn{background:#d61f2c;color:#fff;padding:14px 30px;border-radius:40px;display:inline-block}footer{background:#111;color:#999;padding:60px 0}@media(max-width:700px){.list{grid-template-columns:repeat(2,1fr)}}','<header><div class="in row"><a class="logo"><img src="/logo.png" width="120" height="40"></a><nav><ul><li><a>비밀메뉴</a></li><li><a>둘</a></li><li><a>셋</a></li></ul></nav></div></header><div class="visual"><div class="in"><h2>비밀 큰 제목입니다</h2><p>비밀 설명 문구</p><a class="btn">상담하기</a></div></div><div class="sec"><div class="in"><h3>제품 목록</h3><ul class="list">'+boxes(8)+'</ul></div></div><div class="sec" style="background:#f4f6fa"><div class="in"><h3>진행 절차</h3><ul class="list"><li class="card"><b>1</b><p>접수합니다</p></li><li class="card"><b>2</b><p>확인합니다</p></li><li class="card"><b>3</b><p>안내합니다</p></li></ul></div></div><footer><div class="in">비밀 대표자 서울 비밀주소</div></footer>','<link rel="stylesheet" href="/a.css"><script>steal()</script>')}
NET['one.co.kr/a.css']={type:'text/css',body:zlib.gzipSync('.card h4{font-size:20px}@import url(//evil.internal/x.css);.sec{padding:100px 0}'),headers:{'content-encoding':'gzip'}}
NET['two.co.kr/']={body:page('body{background:#14110f;color:#eee;font-family:"Noto Serif KR",serif;margin:0}.top{text-align:center;padding:30px}.menu{display:flex;justify-content:center;gap:60px}.hero{display:flex;width:1300px;margin:0 auto;align-items:center}.hero>div{width:50%}.hero h1{font-size:44px;font-weight:400}.p{padding:40px 0}.p h2{font-size:26px;font-weight:400}.g{display:flex;flex-wrap:wrap}.g li{width:33.33%}.more{border:1px solid #c9a35c;color:#c9a35c;padding:10px 26px}.split{display:flex}.split>*{width:50%}','<header class="top"><div class="logo"><img src="/l.png" width="90" height="90"></div><nav class="menu"><a>가</a><a>나</a><a>다</a><a>라</a></nav></header><section class="hero"><div><h1>비밀 제목 둘</h1><p>비밀 설명을 길게 적어 둔 문장입니다. 두 번째 문장도 있습니다.</p><a class="more">더 보기</a></div><div><img src="/h.jpg" width="650" height="700"></div></section><section class="p split"><img src="/a.jpg" width="600" height="500"><div><h2>비밀 소개</h2><p>비밀 소개 글을 조금 길게 적어서 나란히 놓인 구역임을 알 수 있게 합니다.</p></div></section><section class="p"><h2>사진</h2><ul class="g">'+Array.from({length:6},(_,i)=>`<li><img src="/g${i}.jpg" width="400" height="500"></li>`).join('')+'</ul></section><footer>비밀 바닥글 주소 연락처</footer>')}
NET['spa.co.kr/']={body:'<!doctype html><html><head><title>x</title></head><body><div id="root"></div><script src="/m.js"></script><script>1</script></body></html>'}
NET['login.co.kr/']={status:302,headers:{location:'/member/login.php'}};NET['login.co.kr/member/login.php']={body:'<form><input type="password"></form>'}
NET['hop.co.kr/']={status:302,headers:{location:'http://169.254.169.254/latest/meta-data/'}};NET['hop2.co.kr/']={status:301,headers:{location:'https://inner.co.kr/'}};DNS['inner.co.kr']=['10.1.2.3'];DNS['mixed.co.kr']=['93.184.216.34','192.168.0.9']
NET['loop.co.kr/']={status:302,headers:{location:'https://loop.co.kr/'}};NET['bot.co.kr/']={status:403};NET['file.co.kr/']={type:'application/pdf',body:'%PDF'};NET['gone.co.kr/']={status:404};NET['big.co.kr/']={stream:function*(){for(let i=0;i<60;i++)yield Buffer.alloc(100000,32)}};NET['bomb.co.kr/']={headers:{'content-encoding':'gzip'},body:zlib.gzipSync(Buffer.alloc(20000000,32))}
NET['old.co.kr/']={body:NET['one.co.kr/'].body.replace('https','http')};NET['old2.co.kr/']={dead:true}

// 1. 주소 검사
for(const v of ['file:///etc/passwd','ftp://a.co.kr','http://127.0.0.1','http://[::1]/','http://2130706433/','http://0x7f.1/','localhost','a.local','http://a.internal/','https://u:p@one.co.kr/','http://one.co.kr:22/','http://one.co.kr:8080','javascript:alert(1)','','한글만','https://gujopick.com/api/account'])assert.throws(()=>address(v),e=>!!WHY[e.code],v)
assert.equal(address('it49.kr').href,'https://it49.kr/');assert.equal(address(' IT49.kr/shop?utm_source=x&a=1#y ').href,'https://it49.kr/shop?a=1')
for(const ip of ['10.0.0.1','127.0.0.1','169.254.169.254','172.20.1.1','192.168.1.1','100.64.0.1','0.0.0.0','224.0.0.1','::1','::','fc00::1','fe80::1','::ffff:10.0.0.1','::ffff:7f00:1','2002:a00:1::','64:ff9b::a00:1'])assert.equal(isPublic(ip),false,ip);for(const ip of ['93.184.216.34','8.8.8.8','2606:4700::1111'])assert.equal(isPublic(ip),true,ip)
const refer=(who,url)=>api(who,{action:'site.refer',url}),why=async(url,code)=>{const r=await refer('a',url);assert.equal(r.ok,false,url);assert.equal(r.code,code,url+' '+r.code);assert(r.why&&!r.key&&!r.pkg);return r}
for(const [u,c] of [['spa.co.kr','script'],['login.co.kr','login'],['hop.co.kr','private'],['hop2.co.kr','private'],['inner.co.kr','private'],['mixed.co.kr','private'],['loop.co.kr','loop'],['bot.co.kr','blocked'],['file.co.kr','type'],['gone.co.kr','missing'],['big.co.kr','big'],['bomb.co.kr','big'],['none.co.kr','dns']])await why(u,c)
assert(!seen.some(x=>!isPublic(x.to)),'내부 주소로 연결하지 않음');assert(seen.every(x=>!x.headers.Cookie&&!x.headers.cookie&&!x.headers.Authorization&&!x.headers.Referer),'고객 정보를 보내지 않음')
console.log('PASS 참고 사이트: 주소·이동·내부망·용량·로그인 화면 차단, 실패 이유')

// 2. 특징 추출, 원문 비노출, 캐시와 합치기
await change(()=>({value:{n:0}}),'doc-'+digest('refer-day|'+(await read('session-'+digest(jar.a.split('=')[1]))).value.user.id+'|'+new Date(Date.now()+32400000).toISOString().slice(0,10)))
const one=await refer('a','one.co.kr'),two=await refer('a','https://two.co.kr/');assert(one.ok&&two.ok,JSON.stringify([one,two]).slice(0,300))
for(const r of [one,two]){assert(!/비밀|logo\.png|v\.jpg|steal|g0\.jpg/.test(JSON.stringify(r)),'상대 사이트의 문구·사진·코드가 결과에 없음');assert(r.features.length>=8)}
const F=r=>Object.fromEntries(r.features);assert.match(F(one)['첫 화면'],/가득한 사진 · 높이 640px/);assert.match(F(one)['카드 배치'],/PC 4칸, 모바일 2칸 · 사진 4대3 · 모서리 18px · 그림자/);assert.match(F(one)['색'],/#d61f2c/);assert.match(F(one)['위쪽 메뉴'],/한 줄에 · 메뉴 오른쪽 · 높이 90px/)
assert.match(F(two)['첫 화면'],/나란히/);assert.match(F(two)['위쪽 메뉴'],/가운데 로고/);assert.match(F(two)['버튼'],/테두리만/);assert.equal(two.pkg.ref.c.bg,'#14110f');assert.equal(two.pkg.defaults.theme.font,'serif')
assert.notEqual(one.pkg.defaults.sections.map(s=>s.type+s.variant).join(),two.pkg.defaults.sections.map(s=>s.type+s.variant).join(),'주소가 다르면 구성도 다름')
let n=seen.length;const again=await refer('b','http://www.one.co.kr/');assert(again.ok&&again.cached);assert.equal(seen.length,n,'같은 주소는 다시 읽지 않음')
NET['slow.co.kr/']={...NET['one.co.kr/'],wait:300};n=seen.filter(x=>x.host==='slow.co.kr'&&x.path==='/').length;const both=await Promise.all([refer('a','slow.co.kr'),refer('b','slow.co.kr'),refer('a','slow.co.kr/')]);assert(both.every(r=>r.ok));assert.equal(seen.filter(x=>x.host==='slow.co.kr'&&x.path==='/').length-n,1,'동시에 온 같은 요청은 한 번만')
for(let i=0;i<7;i++)NET[`many${i}.co.kr/`]={...NET['one.co.kr/'],wait:400};const many=await Promise.all(Array.from({length:7},(_,i)=>refer('b',`many${i}.co.kr`)));assert.equal(many.filter(r=>r.ok).length,LIMIT.run);assert.equal(many.filter(r=>r.code==='busy').length,7-LIMIT.run)
for(let i=0;i<LIMIT.day+3;i++)NET[`d${i}.co.kr/`]={status:404};let last;for(let i=0;i<LIMIT.day+3;i++)last=await refer('c',`d${i}.co.kr`);assert.equal(last.code,'limit')
assert.equal((await call('nobody',{body:{action:'site.refer',url:'one.co.kr'}})).status,401);assert.equal((await call('nobody',{body:{action:'site.catalog'}})).status,200)
// 요즘 구성: 흐르는 상품 줄, 두 갈래 안내, 장점 카드, 둥근 배너, 위로 도는 목록, 떠 있는 단추, 올라오는 움직임을 그대로 따라간다
const flow=async file=>{const {measure}=await import('./refer/analyze.mjs'),{parseHtml,parseCss}=await import('./refer/parse.mjs'),{referPackage,features}=await import('./refer.mjs'),u=new URL('https://flow.example-r.co.kr/'),doc=parseHtml((await import('node:fs')).readFileSync('qa/refer/'+file,'utf8')),css=doc.styles.filter(x=>x.css!==undefined).map(x=>{const c=parseCss(x.css,u);return {media:x.media,rules:c.rules,keys:c.keys||0}}),spec=measure(doc,css,u),pkg=referPackage(spec),S=pkg.defaults.sections,at=k=>S.find(x=>x.type+'/'+x.variant===k);return {spec,pkg,S,at,features}}
for(const [file,want] of [['flow.html',['hero/flow','feats/grid','banner/cut','steps/row','reviews/cards','gallery/strip','items/roll','faq/cards','banner/twin','board/words','inquiry/form','visit/split']],['flow2.html',['hero/flow','feats/grid','banner/cut','steps/row','reviews/cards','gallery/strip','items/roll','faq/cards','story/split','banner/twin','board/words','banner/cut','inquiry/form','visit/split']]]){const {spec,pkg,S,at,features}=await flow(file)
assert.deepEqual(S.map(x=>x.type+'/'+x.variant),want,file)
assert.deepEqual([spec.head.k,spec.head.lq,spec.hero.run,spec.hero.fork,spec.hero.chip,spec.hero.live,spec.hero.hl,spec.fl,spec.an,spec.ay,spec.hv],['mid',1,1,1,1,1,1,1,'up',32,'up']);assert.equal(spec.head.n,7,'로그인·도움말 줄이 아니라 본 메뉴를 읽음');assert.equal(at('banner/cut').x.bh,140);assert.deepEqual([at('items/roll').x.bt,at('faq/cards').x.bt,pkg.ref.c.tints.length],[1,2,file==='flow2.html'?3:2]);assert.equal(at('banner/cut').x.bw,file==='flow2.html'?732:1024);assert.equal(at('steps/row').x.l,file==='flow2.html'?1:undefined)
const T=S.map(x=>x.d.title);assert.equal(new Set(T).size,T.length,'같은 제목이 두 번 나오지 않음');const ids=new Set(S.map(x=>'#'+x.id));for(const x of S)for(const v of Object.values(x.d))if(/^#/.test(v?.to||''))assert(ids.has(v.to),x.id+' 이동할 곳 '+v.to);assert(!/돌려쓰기|전동 자전거|12,345|이하 \|/.test(JSON.stringify([pkg,spec])),'참고한 화면의 글이 결과에 없음');assert.match(Object.fromEntries(features(spec))['움직임'],/올라오며.*흐르는 줄.*떠서 따라오는 단추.*떠오름/)}
console.log('PASS 참고 사이트: 특징 추출, 원문 비노출, 캐시, 요청 합치기, 동시 실행과 하루 횟수 제한')

// 3. 방식별 금액. 화면에서 보낸 값이 아니라 저장된 시안으로 정한다
const T=await make('a',{way:'trade'}),S=await make('a',{way:'sample',template:'mall'}),U=await make('a',{way:'url',ref:one.key})
assert.equal((await site(T)).way,'trade');assert.equal((await site(U)).way,'url');assert(isRefer((await open('a',U)).draft))
await api('a',{action:'site.create',way:'url',industry:'카페',info:info('실패')},409);await api('a',{action:'site.create',way:'url',ref:'0'.repeat(64),industry:'카페',info:info('실패')},409);await api('a',{action:'site.create',template:'refer',industry:'카페',info:info('실패')},409)
let p=await push('a',T);assert.equal(p.order.price,99000);p=await push('a',S);assert.equal(p.order.price,99000);p=await push('a',U);assert.equal(p.order.price,199000);assert.match((await order(U)).quote.terms,/총 199,000원 \(기본 제작비 포함\)/)
await act('a',U,'accept',{price:99000,signer:'시험 고객',consent:true},409)
// 시안은 그대로 두고 값만 낮추려는 저장
{const o=await open('a',U),d=structuredClone(o.draft);d.ref.shot=1;d.ref.host='x';d.way='trade';const r=await api('a',{action:'site.save',id:U,rev:o.rev,doc:d});const x=await open('a',U);assert(!x.draft.ref.shot&&x.draft.ref.host==='one.co.kr');await api('a',{action:'site.save',id:U,rev:r.rev,doc:{...d,tpl:{...d.tpl,id:'mall',style:'mall@1.0.0'}}},409);assert.equal((await push('a',U)).order.price,199000)}
// 같은 주소·다른 업종은 디자인 유지, 내용만 바뀐다
{const c=await make('b',{way:'url',ref:one.key,industry:'애견카페'}),x=(await open('b',c)).draft,y=(await open('a',U)).draft;assert.deepEqual(x.ref,y.ref);assert.deepEqual(x.sections.map(s=>[s.type,s.variant,s.x]),y.sections.map(s=>[s.type,s.variant,s.x]));assert.notDeepEqual(x.data.items.map(i=>i.name),y.data.items.map(i=>i.name));assert.notEqual(x.vocab.action,y.vocab.action);for(const d of [x,y]){const h=renderPage(d,{css:styles[d.tpl.style],media});assert(!/undefined|NaN|비밀/.test(h.replace(/<script[\s\S]*?<\/script>/g,'')))}}
console.log('PASS 금액: 업종·견본 99,000원, 참고 사이트 총 199,000원, 낮추기 차단, 같은 주소·다른 업종')

// 4. 방식 바꾸기: 일반 → 참고 → 일반 (원래 시안과 금액이 돌아온다)
{const id=await make('b',{way:'sample',template:'mall'});let o=await open('b',id);const d=structuredClone(o.draft);d.sections[0].d.title='직접 고친 제목';await api('b',{action:'site.save',id,rev:o.rev,doc:d})
 let r=await api('b',{action:'site.design',id,ref:two.key});assert.equal(r.way,'url');assert.equal((await site(id)).way,'url');p=await push('b',id);assert.equal(p.order.price,199000)
 r=await api('b',{action:'site.plain',id});assert.equal(r.way,'sample');assert.equal(r.draft.tpl.id,'mall');assert.equal(r.draft.sections[0].d.title,'직접 고친 제목');assert.equal((await order(id)).quote.price,199000,'공개 중인 시안은 아직 참고 디자인')
 p=await push('b',id);assert.equal(p.order.price,99000)
 // 지난 참고 시안으로 되돌리면 금액도 다시 199,000원
 await api('b',{action:'site.restore',id,v:1});assert.equal((await site(id)).way,'url');p=await push('b',id);assert.equal(p.order.price,199000)
 await act('b',id,'accept',{price:199000,signer:'시험 고객',consent:true});await api('b',{action:'site.plain',id});await push('b',id,'publish',409) // 입금 대기 중에는 금액이 바뀌는 게시를 막는다
 await act('b',id,'reopen');p=await push('b',id);assert.equal(p.order.price,99000);await act('b',id,'accept',{price:199000,signer:'시험 고객',consent:true},409);await act('b',id,'accept',{price:99000,signer:'시험 고객',consent:true})
 await act('owner',id,'paid',{price:199000,note:'n1'},409);await act('owner',id,'paid',{price:99000,note:'n1'})
 await api('b',{action:'site.design',id,ref:one.key});const e=await push('b',id,'publish',409);assert.match(e.error,/199,000원/)}
// 4-2. 예시 금액: 고객이 정하지 않은 금액은 공개 화면에 나오지 않는다. 고친 금액과 맞다고 확인한 금액은 나온다.
const fakeWon=/1,650,000원|850,000원|2,100,000원/
for(const way of [{way:'trade'},{way:'sample',template:'pension-05'},{way:'sample',template:'bike'},{way:'sample',template:'supercar'}]){const id=await make('c',way);let o=await open('c',id);if(way.template==='pension-05'||way.template==='bike')assert.equal(o.draft.kind,'orig')
 p=await push('c',id);let html=String((await visit({trial:p.order.key})).body);assert.equal(p.order.price,99000);assert.doesNotMatch(html,fakeWon,(way.template||'업종만')+' 공개 화면에 예시 금액');assert.equal((await open('c',id)).same,true)
 o=await open('c',id);if(o.draft.kind!=='orig'){const d=structuredClone(o.draft);d.data.items[0].price='123,000원까지';await api('c',{action:'site.save',id,rev:o.rev,doc:d});p=await push('c',id);html=String((await visit({trial:p.order.key})).body);assert.match(html,/123,000원/);assert.doesNotMatch(html,fakeWon)}
 o=await open('c',id);p=await api('c',{action:'site.publish',id,rev:o.rev,consent:true,facts:true,prices:true});if(way.template!=='supercar')assert.match(String((await visit({trial:p.order.key})).body),/1,650,000|1650000|850,000/,(way.template||'업종만')+' 확인한 금액')}
console.log('PASS 예시 금액: 고객이 정하지 않은 금액은 공개 화면에서 문의로 표시, 고친 금액과 확인한 금액은 유지')
console.log('PASS 방식 전환: 시안과 금액 복원, 입금 대기 중 변경 차단, 99,000원 결제 뒤 참고 디자인 게시 차단')

// 5. 하루 무료 공개: 서버 시각, 경계, 초기화 불가, 만료 뒤 결제와 같은 주소로 복구
{const o=await order(T),k=o.trial.key,start=Date.parse(o.trial.start);assert.equal(Date.parse(o.trial.end)-start,86400000);assert.equal(live(o,start+3600001),true,'1시간이 지나도 열려 있음');assert.equal(live(o,start+86399000),true,'23시간 59분 59초');assert.equal(live(o,start+86399999),true);assert.equal(live(o,start+86400000),false,'24시간')
 let v=await visit({trial:k});assert.equal(v.status,200);assert(v.body.includes('남은 시간'));assert.match(v.body,/data-left>(24시간|23시간 \d+분)</);assert.match(v.head['cache-control'],/no-store/);assert.match(v.head['x-robots-tag'],/noindex/)
 const end=o.trial.end;await push('a',T);assert.equal((await order(T)).trial.end,end,'다시 게시해도 시간이 늘지 않음')
 await shut(T);v=await visit({trial:k});assert.equal(v.status,410);assert(!v.body.includes(o.shop)&&!/중고노트북/.test(v.body),'만료된 본문을 내보내지 않음');assert.match(v.head['cache-control'],/no-store/);assert.match(v.head['x-robots-tag'],/noindex/)
 const d=await open('a',T);await api('a',{action:'site.save',id:T,rev:d.rev,doc:d.draft});await push('a',T,'publish',409)
 await api('a',{action:'site.create',way:'trade',industry:'카페',info:{...info('또'),registration:o.profile.registration}}).then(x=>push('a',x.id,'publish',409))
 p=await push('a',T,'order');assert.equal(p.order.price,99000);assert.equal(p.order.open,false);assert.equal((await visit({trial:k})).status,410);await act('a',T,'accept',{price:99000,signer:'시험 고객',consent:true});assert.equal((await visit({trial:k})).status,410);await act('owner',T,'paid',{price:99000,note:'n2'})
 v=await visit({trial:k});assert.equal(v.status,200,'같은 주소로 다시 열림');assert(!v.body.includes('남은 시간'));assert.equal((await order(T)).publicKey,k);assert.equal(live(await order(T),Date.now()+9e9),true)}
// 만료 전에 결제하면 멈추지 않는다
{const k=(await order(S)).trial.key;await act('a',S,'accept',{price:99000,signer:'시험 고객',consent:true});assert.equal((await visit({trial:k})).status,200);await act('owner',S,'paid',{price:99000,note:'n3'});await shut(S);assert.equal((await visit({trial:k})).status,200)}
// 공개하지 않고 바로 결제
{const id=await make('b',{way:'url',ref:two.key});p=await push('b',id,'order');assert.equal(p.order.price,199000);assert.equal(p.order.tried,false);assert.equal(p.order.until,null);const k=p.order.key;assert.equal((await visit({trial:k})).status,410);p=await push('b',id);assert(p.order.open&&p.order.tried,'결제 전이라도 처음 공개하면 하루가 시작됨');await shut(id);await act('b',id,'accept',{price:199000,signer:'시험 고객',consent:true});await act('owner',id,'paid',{price:199000,note:'n4'});assert.equal((await visit({trial:k})).status,200)
 // 부분 환불과 전액 환불
 await act('b',id,'dispute',{price:50000,note:'사유'});await act('owner',id,'resolve',{approve:true,price:50000,note:'t1'});let o=await order(id);assert.equal(o.refund,50000);assert.equal(o.status,'정식 운영');await act('b',id,'dispute',{price:149001,note:'사유'},409);await act('b',id,'dispute',{price:149000,note:'사유'});await act('owner',id,'resolve',{approve:true,price:149000,note:'t2'});o=await order(id);assert.equal(o.status,'취소됨');assert.equal((await visit({trial:k})).status,404)}
// 사업자가 아닌 개인: 번호 없이 만들고 공개하고 결제한다. 무료 공개는 계정과 전화번호로 한 번만
for(const who of ['d','e','f'])assert.equal((await call(who,{fn:account,body:{op:'register',p:{email:who+who+'@example.invalid',password:randomUUID()}}})).status,200)
{const me=(shop,phone)=>({shop,owner:'김개인',phone}),n1=await make('d',{way:'trade',info:me('개인하나','010-1111-2222')});p=await push('d',n1);assert(p.order.open);const k=p.order.key;let v=await visit({trial:k});assert.equal(v.status,200);assert(v.body.includes('대표 김개인')&&!/사업자(등록)?번호|undefined/.test(v.body.replace(/<script[\s\S]*?<\/script>/g,'')),'번호가 없으면 하단에도 적지 않음')
 const n2=await make('d',{way:'trade',info:me('개인둘','010-3333-4444')});assert.match((await push('d',n2,'publish',409)).error,/한 사람당 한 번/)
 const n3=await make('e',{way:'trade',info:me('개인셋','01011112222')});await push('e',n3,'publish',409) // 같은 전화번호로 새 계정
 const n4=await make('f',{way:'trade',info:me('개인넷','010-5555-6666')});assert((await push('f',n4)).order.open,'다른 사람은 따로 한 번')
 const n5=await make('d',{way:'trade',info:{...info('사업자됨'),phone:'010-1111-2222'}});assert((await push('d',n5)).order.open,'사업자번호가 있으면 번호마다 한 번')
 // 공개하지 않고 결제하는 것은 언제나 된다
 p=await push('d',n2,'order');await act('d',n2,'accept',{price:99000,signer:'김개인',consent:true});await act('owner',n2,'paid',{price:99000,note:'n9'});assert.equal((await visit({trial:p.order.key})).status,200)
 // 나중에 사업자번호를 넣을 수 있고, 넣은 뒤에는 바꾸거나 지울 수 없다
 const put=async(reg,ok)=>{const o=await open('d',n1),d=structuredClone(o.draft);if(reg)d.info.registration=reg;else delete d.info.registration;await api('d',{action:'site.save',id:n1,rev:o.rev,doc:d});return push('d',n1,'publish',ok)}
 await put('3214567890',200);assert.match((await visit({trial:k})).body,/321-45-67890/);await put('3214567891',409);await put('',409)}
// 기존 방식 주문(방식 기록이 없는 고객)은 그대로 열린다
await change(s=>{const o=s.orders.find(o=>o.site===S);delete o.way;delete s.orders.find(x=>x.receipt===S).way;o.publicKey=randomUUID();return {}});assert.equal((await visit({trial:(await order(S)).publicKey})).status,200);p=await push('a',S);assert(p.order.paid&&p.order.price===99000)
assert.deepEqual(asked,[],'외부 AI나 다른 서비스를 부르지 않음');assert.equal(priceOf('이상한값'),99000)
assert.equal(normalize({...(await open('a',S)).draft,ref:{c:{}}}).ref,undefined)
console.log('PASS 개인: 사업자번호 없이 공개와 결제, 계정과 전화번호로 무료 한 번, 나중에 번호 넣기')
console.log('PASS 하루 공개: 23시간 59분 59초와 24시간, 초기화 차단, 만료 화면, 결제 뒤 같은 주소 복구, 환불, 기존 고객')
process.exit(0)
