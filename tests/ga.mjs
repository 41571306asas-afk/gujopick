// 구글 애널리틱스가 구조픽 화면에서만 켜지고, 주소에 붙은 값이 구글로 나가지 않는지 확인한다.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const ga=fs.readFileSync('ga.js','utf8'),code=fs.readFileSync('site-visits.js','utf8')+ga // build.mjs가 내보내는 것과 같다
function open(url,{referrer='',customer=false,frame=false,nav={},title='시험 화면',run=code}={}){
 const u=new URL(url),on={},added=[],store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
 const location={href:u.href,origin:u.origin,hostname:u.hostname,pathname:u.pathname,search:u.search,hash:u.hash}
 const listen=(n,f)=>(on[n]||=[]).push(f),window={};window.top=frame?{location:{origin:'https://other.example'}}:window
 const document={referrer,title,hidden:false,addEventListener:listen,querySelector:()=>null,body:{classList:{contains:c=>customer&&c==='public'}},head:{append:e=>added.push(e)},createElement:()=>({})}
 const ctx={window,document,location,crypto,URL,URLSearchParams,TextEncoder,navigator:{userAgent:'Mozilla/5.0 Chrome/142',...nav},localStorage:storage,sessionStorage:storage,addEventListener:listen,setInterval(){},MutationObserver:class{observe(){}},fetch:async()=>({})}
 vm.runInNewContext(run,ctx)
 const sent=()=>Array.from(window.dataLayer||[]).map(a=>JSON.parse(JSON.stringify([...a])))
 return {window,added,sent,views:()=>sent().filter(a=>a[0]==='event'&&a[1]==='page_view').map(a=>a[2]),events:()=>sent().filter(a=>a[0]==='event').map(a=>a[1]),
  go(hash){location.hash=hash;on.hashchange.forEach(f=>f())},click(target){on.click.forEach(f=>f({target}))}}
}
const off=(url,o)=>{const p=open(url,o);assert.equal(p.added.length,0,'켜지면 안 되는 화면: '+url);assert.equal(p.window.dataLayer,undefined)}
const ok=(url,o)=>{const p=open(url,o);assert.equal(p.added.length,1,'켜져야 하는 화면: '+url);assert.equal(p.added[0].src,'https://www.googletagmanager.com/gtag/js?id=G-17EE7DBDWH');assert.equal(p.views().length,1);return p}

for(const u of ['https://gujo.me/','https://www.gujo.me/','https://me.gujo.me/','https://ad.gujo.me/','https://photo.gujo.me/','https://shop.gujo.me/','https://dm.gujo.me/','https://gujo.me/site-making','https://gujo.me/pricing','https://gujo.me/platform','https://gujo.me/portfolio/a','https://gujo.me/blog/a','https://gujo.me/maker.html#/new','https://me.gujo.me/me/editor','https://gujo.me/2027'])ok(u)
// 만들기와 웹플랫폼 화면은 ga.js만 쓴다
for(const u of ['https://gujo.me/maker.html#/new/trade/카페','https://gujo.me/platform','https://gujo.me/platform/demo#worth-home','https://gujo.me/partner','https://gujo.me/maker.html?give=TOKEN-SECRET','https://gujo.me/maker.html#/give/TOKEN-SECRET'])assert.doesNotMatch(JSON.stringify(ok(u,{run:ga}).sent()),/카페|worth-home|TOKEN-SECRET/)
ok('https://gujo.me/gujo',{customer:true}) // 구조픽 공식 프로필
off('https://gujo.me/it49',{customer:true});off('https://gujo.me/@someone',{customer:true});off('https://shop.example.com/')
for(const p of ['admin','ads.html','sales.html','tm.html','me-admin.html','maker-admin.html','reset.html?token=a','p/abc','mall/abc','site/abc','app/abc','r/abc','talk.html'])off('https://gujo.me/'+p)
off('https://admin.gujo.me/#/admin');off('https://gujopick-git-x-itpick.vercel.app/');off('http://localhost:3000/')
off('https://gujo.me/',{frame:true});off('https://gujo.me/',{nav:{doNotTrack:'1'}});off('https://gujo.me/',{nav:{globalPrivacyControl:true}});off('https://gujo.me/',{nav:{userAgent:'Googlebot/2.1'}})

// 광고 표시만 남고 나머지는 사라진다
let p=ok('https://gujo.me/checkout.html?order=GP-SECRET-1&key=abcdef&utm_source=instagram&utm_medium=paid_social&utm_campaign=new_year&gclid=Cj0K_x&utm_term=01012345678&utm_content=a@b.com',{referrer:'https://gujo.me/member.html?token=LEAK#x'})
assert.equal(p.views()[0].page_location,'https://gujo.me/checkout.html?utm_source=instagram&utm_medium=paid_social&utm_campaign=new_year&gclid=Cj0K_x')
assert.equal(p.views()[0].page_referrer,'https://gujo.me/member.html')
assert.doesNotMatch(JSON.stringify(p.sent()),/SECRET|abcdef|LEAK|01012345678|b\.com/)
const conf=p.sent().find(a=>a[0]==='config');assert.equal(conf[1],'G-17EE7DBDWH');assert.equal(conf[2].send_page_view,false);assert.equal(conf[2].allow_google_signals,false);assert.equal(conf[2].allow_ad_personalization_signals,false)
assert(p.sent().findIndex(a=>a[0]==='set')<p.sent().findIndex(a=>a[0]==='config')) // 자동 집계보다 먼저 주소를 정리한다

// 한 화면 안의 이동
p=ok('https://gujo.me/?utm_source=naver',{referrer:'https://search.naver.com/search.naver?query=x'})
p.go('#services');assert.equal(p.views().length,1)
p.go('#/signup?ref=abc');p.go('#/signup');p.go('#/admin')
assert.deepEqual(p.views().map(v=>v.page_location),['https://gujo.me/?utm_source=naver','https://gujo.me/signup'])
assert.equal(p.views()[1].page_referrer,'https://gujo.me/')
p=ok('https://gujo.me/maker.html#/edit/my-secret-shop/7');assert.equal(p.views()[0].page_location,'https://gujo.me/maker.html/edit');assert.doesNotMatch(JSON.stringify(p.sent()),/secret-shop/)

// 신청과 문의
p=ok('https://gujo.me/order.html')
await p.window.gpApplied('RECEIPT-SECRET');assert(p.events().includes('generate_lead'));assert.doesNotMatch(JSON.stringify(p.sent()),/RECEIPT/)
const el=(text,href)=>{const e={textContent:text,id:'',getAttribute:()=>href};e.closest=s=>s==='a[href]'&&!href?null:s==='#apply'?null:e;return e}
p.click(el('신청하기'));p.click(el('전화 문의','tel:0200000000'))
assert(p.events().includes('apply_click'));assert.deepEqual(p.sent().at(-1),['event','contact_click',{method:'phone'}])
console.log('PASS 구글 애널리틱스: 켜지는 화면, 빠지는 화면, 주소 정리, 신청 집계')
