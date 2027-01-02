import * as guard from './guard/list.mjs'
import {WAYS,won} from './studio/site/price.mjs'
import * as PAY from './pay/promise.mjs'
import {SAMPLES} from './studio/showcase.mjs'
import {meTopics,meMarketingPaths} from './seo/me-topics.mjs'
import {mePage,templates,advice} from './seo/render.mjs'
import fs from 'node:fs'
import * as brand from './brand/install.mjs'
import {createRequire} from 'node:module'
import {createCanvas,GlobalFonts,loadImage} from '@napi-rs/canvas'
const {parseExpressionAt}=createRequire(import.meta.url)('next/dist/compiled/acorn')
const origin='https://gujo.me',read=p=>fs.readFileSync('public/'+p,'utf8')
const eul=w=>{const c=(String(w).match(/[가-힣](?=[^가-힣]*$)/)||[''])[0].charCodeAt(0)-44032;return w+(c>=0&&c%28?'을':'를')} // 앞말의 받침에 맞춰 을, 를을 붙인다
function write(p,x){fs.mkdirSync('public/'+p.split('/').slice(0,-1).join('/'),{recursive:true});fs.writeFileSync('public/'+p,x)}
const main='assets/index-vf1xhrg0.js',order='assets/index-e56e1dsf.js'
const bundle=read(order)
// Read only the literal data in the existing product catalog.
function data(src,marker){
 const start=src.indexOf(marker)
 if(start<0)throw Error(marker)
 const unpack=n=>{
  if(n.type==="SequenceExpression")return unpack(n.expressions[0])
  if(n.type==='Literal')return n.value
  if(n.type==='TemplateLiteral'&&!n.expressions.length)return n.quasis[0].value.cooked
  if(n.type==='Identifier')return src.match(new RegExp('var '+n.name+'="(\\./assets/[^"]+)"'))?.[1]?.slice(1)
  if(n.type==='ArrayExpression')return n.elements.map(unpack)
  if(n.type==='ObjectExpression')return Object.fromEntries(n.properties.map(p=>[p.key.name||p.key.value,unpack(p.value)]))
 }
 return unpack(parseExpressionAt(src,start+marker.length,{ecmaVersion:'latest'}))
}
export const samples=data(bundle,'var Ce=')
const fashion=data(bundle,'Ce.push(')
if(fashion.photo.startsWith('data:')){
 write('search/fashion.jpg',Buffer.from(fashion.photo.split(',')[1],'base64'));fashion.photo='/search/fashion.jpg'
}
samples.push(fashion)
;[samples[1],samples[12]]=[samples[12],samples[1]]
const src=read(main).replaceAll('견본 구조 11종','견본 구조 '+samples.length+'종')
write(main,src)
const regular=data(src,'var Ic='),plans=data(src,'var Ca='),services=[...regular,...plans],legal=data(src,'var pA=')
const menu=read('menu-photo.html'),credits=data(menu,'const PLANS=')
const names={homepage:'소상공인 홈페이지 제작','place-setup':'네이버 플레이스 등록·세팅','review-care':'플레이스 리뷰 답글 관리',logo:'가게 로고 제작','menu-photo':'음식·메뉴 사진 AI 보정',reels:'인스타 릴스·유튜브 쇼츠 편집','menu-qr':'QR 메뉴판 제작','instagram-start':'가게 인스타그램 계정 세팅','detail-page':'스마트스토어·쿠팡 상세페이지 제작','store-setup':'스마트스토어·배달앱 입점 지원','season-campaign':'시즌 이벤트 랜딩페이지 제작'}
const tips={homepage:'가게 소개와 대표 사진, 전화·예약 링크를 준비해 주세요. 업종이 달라도 원하는 견본을 선택할 수 있어요.','place-setup':'상호와 실제 주소, 최신 영업시간, 주차 안내를 준비하면 손님이 방문 전에 필요한 정보를 빠르게 정리할 수 있어요.','review-care':'자주 받는 질문과 가게에서 쓰는 말투, 답변하기 어려운 리뷰의 대응 기준을 먼저 정해 주세요.',logo:'간판에 들어갈 정확한 상호와 영문 표기, 선호하는 색상, 실제로 로고를 쓸 곳을 알려 주세요.','menu-photo':'음식 전체가 선명하고 접시가 잘리지 않은 사진을 골라 주세요. 배달앱과 매장 메뉴판 중 어디에 쓸지 정하면 배경을 고르기 쉬워요.',reels:'세로 원본 영상과 강조할 장면, 가게 이름과 영상 마지막에 안내할 예약 방법을 준비해 주세요.','menu-qr':'메뉴 이름, 가격과 옵션을 최신 순서로 정리하고 품절 안내나 외국어 표기가 필요한지 알려 주세요.','instagram-start':'대표 메뉴 사진과 매장 위치, 프로필에 넣을 예약 링크를 정리해 주세요.','detail-page':'상품의 크기와 소재, 구성품, 배송 및 교환 조건과 실제 사용 사진을 준비해 주세요.','store-setup':'입점할 플랫폼과 판매할 상품 목록, 가격, 옵션, 배송 또는 배달 가능 지역을 먼저 정해 주세요.','season-campaign':'행사 기간, 할인 대상, 적용 조건과 예약 경로를 정리해 주세요. 종료일 이후의 안내도 함께 정하면 좋아요.'}
for(const item of services){
 item.label=names[item.id]||'소상공인 마케팅 월 구독 '+item.shortName
 item.url=item.id==='homepage'?'/order.html':item.id==='menu-photo'?'/menu-photo':'/services/'+item.id
}
if(!services.every(s=>s.price&&s.detail&&s.includes?.length)||!samples.every(s=>s.desc&&s.structureLabel))throw Error('Incomplete catalog')
export const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pages=[],held=[],org={'@type':'Organization','@id':origin+'/#organization',name:'구조픽',alternateName:'GUJOPICK',url:origin+'/',logo:{'@type':'ImageObject',url:origin+'/brand/logo.png',width:1024,height:1024},email:'hello@gujopick.com',telephone:'+82-70-8027-1512',contactPoint:{'@type':'ContactPoint',contactType:'customer service',telephone:'+82-70-8027-1512',email:'hello@gujopick.com',areaServed:'KR',availableLanguage:'ko'},areaServed:'KR',description:'구조픽은 소상공인을 위한 간편 웹제작·홈페이지 제작·사이트 제작, 플랫폼 제작, 영상제작, 광고물 제작·마케팅 서비스입니다. 디자인을 골라 우리 가게로 바꿔 보고, 마음에 들 때 결제합니다.',knowsAbout:['웹제작','웹사이트 제작','사이트 만들기','플랫폼 제작','AI 사이트 제작','AI 홈페이지 제작','간편웹제작','사이트제작','웹만들기','홈페이지 제작','홈페이지 만들기','웹사이트 제작','소상공인 홈페이지','펜션 홈페이지 제작','중고차 홈페이지 제작','카페 홈페이지 제작','음식점 홈페이지 제작','미용실 홈페이지 제작','필라테스 홈페이지 제작','헬스장 홈페이지 제작','회사 홈페이지 제작','의류 쇼핑몰 홈페이지 제작','업종별 홈페이지 제작','프로필 링크 제작','디지털 명함 제작','랜딩페이지 제작','네이버 플레이스 세팅','로고 제작','영상제작','광고 영상 제작','릴스·쇼츠 영상제작','광고물 제작','광고물제작','인쇄 광고물 제작','상세페이지 제작','QR 메뉴판 제작','중고차 사이트제작','중고차 웹제작','중고차 웹만들기','카페 사이트제작','카페 웹제작','카페 웹만들기','음식점 사이트제작','음식점 웹제작','미용실 사이트제작','미용실 웹제작','펜션 사이트제작','펜션 웹제작','펜션 웹만들기','회사 사이트제작','회사 웹제작','업종별 사이트제작','업종별 웹제작','업종별 웹만들기'],areaServed:{'@type':'Country',name:'대한민국'},contactPoint:{'@type':'ContactPoint',email:'hello@gujopick.com',contactType:'customer support',availableLanguage:['ko']},logo:{'@type':'ImageObject',url:origin+'/icon-512.png',width:512,height:512},image:origin+'/icon-512.png'}
const website={'@type':'WebSite','@id':origin+'/#website',name:'구조픽',alternateName:['GUJOPICK','gujo.me'],url:org.url,inLanguage:'ko-KR',publisher:{'@id':org['@id']}}
const a=(url,label,cls='')=>'<a href="'+esc(url)+'" class="'+cls+'">'+esc(label)+'</a>'
const list=items=>'<ul>'+items.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>'
const h=t=>'<h2>'+esc(t)+'</h2>'
const p=t=>'<p>'+esc(t)+'</p>'
const cards=items=>'<div class="tiles">'+items.map(x=>'<a href="'+x.url+'">'+(x.photo?'<img src="'+esc(x.photo)+'" alt="'+esc(x.photoAlt||x.category)+'" width="500" height="320" loading="lazy">':'')+'<b>'+esc(x.label)+'</b><span>'+esc(x.price||x.structureLabel||x.desc)+'</span></a>').join('')+'</div>'
for(const s of samples){
 s.photo||='/assets/'+fs.readdirSync('public/assets').find(f=>f.startsWith(s.id+'-main-'))
 if(!fs.existsSync('public'+s.photo))throw Error('Missing '+s.photo)
 s.label=s.category+' 홈페이지 견본';s.url='/examples/'+s.id
}
const hub=[{url:'/services',label:'제작 서비스',desc:'제작 범위와 비용'},{url:'/examples',label:'홈페이지 견본',desc:'업종별 실제 화면'},{url:'/pricing',label:'가격표',desc:'건별 비용과 월 구독'},{url:'/photo',label:'실사네컷',desc:'솔로·친구 초대'},{url:'/me',label:'개인 홈페이지',desc:'사진·소개·포트폴리오'},{url:'/profile',label:'미니 프로필',desc:'사진으로 만드는 캐릭터'},{url:'/menu-photo',label:'메뉴 사진 변환',desc:'보정·포스터·배경 교체'},{url:'/faq',label:'자주 묻는 질문',desc:'신청부터 결제까지'},{url:'/web-design',label:'웹제작 안내',desc:'비용·순서·견본 비교'},{url:'/easy-web-design',label:'간편웹제작',desc:'시안 먼저 비교'},{url:'/site-making',label:'사이트제작',desc:'처음이어도 쉽게'},{url:'/web-making',label:'웹만들기',desc:'준비물과 순서'}]
const links='<nav class="gp-links" aria-label="구조픽 전체 서비스">'+[{url:'/',label:'구조픽 홈'},{url:'/portfolio',label:'포트폴리오'},...hub,{url:'/diagnosis',label:'AI 검색 무료 진단'},{url:'/industry-homepage',label:'업종별 제작 안내'},{url:'/homepage-maker',label:'홈페이지 만들기'},{url:'/ai-homepage',label:'AI 사이트 제작'},{url:'/platform-making',label:'플랫폼 제작'},{url:'/video-making',label:'영상제작'},{url:'/insights',label:'구조픽 가이드'},{url:'/blog',label:'구조픽 블로그'},...['profile-link','digital-business-card','portfolio-homepage','mobile-invitation','landing-page'].map((id,i)=>({url:'/'+id+'-design',label:['프로필 링크','디지털 명함','포트폴리오 홈페이지','모바일 초대장','랜딩페이지'][i]})),{url:'/terms',label:'이용약관'},{url:'/privacy',label:'개인정보처리방침'}].map(x=>a(x.url,x.label)).join('')+'</nav>'
const meTopicLinks=meTopics.map(t=>a('/me/'+t.slug,t.title)).join('')
const meNav=links.replace('</nav>',meTopicLinks+'</nav>')
const simple='<style>.gp-links[hidden]{display:none!important}.gp-links{display:flex;flex-wrap:wrap;justify-content:center;gap:10px 18px;padding:24px 16px 42px;background:#f6f8fc;font:500 13px/1.6 system-ui;letter-spacing:-.03em}.gp-links a{color:#41516a;text-decoration:none}.gp-links a:hover{text-decoration:underline}'+
'html.gp-loading .gp-prerender,html.gp-loading .gp-links,html.gp-ready .gp-prerender{display:none!important}'+
'html.gp-loading body{background:#fff}'+
'html.gp-loading body::before{content:"구조픽";position:fixed;inset:0;display:grid;place-items:center;background:#fff;font:900 30px system-ui;letter-spacing:-.05em;color:#172033;z-index:9998;opacity:0;animation:gp-show .25s ease .35s forwards}'+
'html.gp-loading body::after{content:"";position:fixed;left:50%;top:calc(50% + 46px);width:120px;height:4px;margin-left:-60px;border-radius:99px;background:linear-gradient(90deg,#1b4fce 40%,#dbe6ff 40%);background-size:200% 100%;opacity:0;animation:gp-load 1s linear infinite,gp-show .25s ease .35s forwards;z-index:9999}'+
'@keyframes gp-load{to{background-position:-200% 0}}@keyframes gp-show{to{opacity:1}}@media(prefers-reduced-motion:reduce){html.gp-loading body::after{animation:none}}'+
'[data-generated-space-root]>.gp-prerender,#app>.gp-prerender{max-width:1050px;margin:auto;padding:40px 24px;font:16px/1.7 system-ui,sans-serif;color:#172033;letter-spacing:-.03em}'+
'.gp-prerender h1{font-size:clamp(30px,5vw,52px);line-height:1.25;letter-spacing:-.05em}.gp-prerender h2{margin-top:44px;letter-spacing:-.04em}'+
'.gp-prerender a{color:#1548ad;text-decoration:none}.gp-prerender .lead{font-size:19px;color:#48576b}'+
'.gp-prerender .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:14px;margin:22px 0}'+
'.gp-prerender .tiles a{background:#f5f8fc;border:1px solid #ebeff6;border-radius:18px;padding:20px;overflow:hidden}'+
'.gp-prerender .tiles b{display:block;font-size:18px;color:#172033}.gp-prerender .tiles span{display:block;color:#2856ae;font-size:15px;padding-top:4px}'+
'.gp-prerender .tiles img{width:calc(100% + 40px);margin:-20px -20px 14px;height:180px;object-fit:cover}</style>'
const css=`
@font-face{font-family:GP;src:url(/mini-kr.woff2);font-weight:700 950;font-display:swap}
*{box-sizing:border-box}body{margin:0;font:16px/1.7 system-ui,'Apple SD Gothic Neo',sans-serif;letter-spacing:-.035em;color:#172033;word-break:keep-all;overflow-wrap:anywhere}
a{text-decoration:none;color:inherit}header,main{max-width:1050px;margin:auto;padding:0 24px}header{display:flex;height:76px;align-items:center;justify-content:space-between;border-bottom:1px solid #edf1f6}header a:first-child{font:900 22px GP;color:#1755ec}header a:last-child{font-size:14px;font-weight:700}main{padding-block:54px 90px}
h1,h2,b{font-family:GP,system-ui;line-height:1.32;letter-spacing:-.05em}h1{font-size:clamp(33px,5vw,58px);margin:16px 0 22px}h2{margin:52px 0 14px;font-size:clamp(23px,3vw,32px)}
p,li{max-width:720px;color:#48576b;font-size:17px}ul{padding-left:22px}li{padding:4px}small{color:#1b54cf;font-size:14px;font-weight:700}.lead{font-size:clamp(18px,2vw,21px);margin-bottom:24px}
.cta,.alt{display:inline-block;border-radius:14px;background:#1957ee;color:white;padding:14px 21px;margin:10px 8px 0 0;font-weight:700}.alt{color:#1548ad;background:#edf4ff}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(275px,100%),1fr));gap:16px;margin:24px 0}.tiles a{background:#f5f8fc;border:1px solid #ebeff6;border-radius:20px;overflow:hidden;padding:22px;transition:background .2s}.tiles a:hover{background:#e8f1ff}.tiles b{display:block;font-size:19px}.tiles span{display:block;color:#2856ae;padding-top:6px;font-size:15px}.tiles img{width:calc(100% + 44px);margin:-22px -22px 16px;height:190px;object-fit:cover}
.hero{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:30px}.hero img{width:100%;aspect-ratio:5/4;border-radius:26px;object-fit:cover}
.gp-prerender a.cta{color:#fff}.gp-prerender a.alt{color:#1548ad}.gp-prerender a:is(.cta,.alt):hover{filter:brightness(.95)}
.tp section{margin-top:clamp(56px,7vw,92px)}.tp h2{margin:0 0 18px;font-size:clamp(24px,2.6vw,32px)}.tp h3{margin:0 0 12px;font:700 19px/1.4 GP,system-ui;letter-spacing:-.04em}.tp p,.tp li{font-size:17px;line-height:1.75;margin:0 0 12px}.tp ul,.tp ol{margin:0 0 14px}.tp li{padding:2px 0;margin:0 0 4px}
.tp .cr{display:flex;flex-wrap:wrap;gap:6px;font-size:14px;color:#6a7688}.tp .cr>*+*::before{content:"/";margin-right:6px;color:#b9c2cf}
.tp .top{margin-top:22px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.08fr);gap:clamp(28px,4vw,60px);align-items:center}.tp .top h1{margin:0 0 18px;font-size:clamp(32px,4.1vw,50px)}.tp h1 span{display:block;margin-top:10px;font-size:.52em;color:#3a63c8;letter-spacing:-.04em}.tp .go{display:flex;flex-wrap:wrap;gap:10px;margin:22px 0 0}.tp .go a{margin:0}
.tp figure{margin:0}.tp .ph1 img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:18px}
.tp .shot{position:relative;padding:0 0 7% 0}.tp .shot .pc{display:block;width:94%;height:auto;aspect-ratio:4/3;object-fit:cover;object-position:top;border-radius:14px;box-shadow:0 0 0 1px #e4e9f1,0 24px 50px -22px rgba(20,38,80,.34)}.tp .shot .ph{position:absolute;right:0;bottom:0;width:23%;height:auto;aspect-ratio:1/2;object-fit:cover;object-position:top;border-radius:16px;border:5px solid #fff;box-shadow:0 0 0 1px #dfe5ee,0 18px 34px -14px rgba(20,38,80,.42)}
.tp .two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(28px,5vw,72px);align-items:start}.tp .two>div>ol{padding-left:22px}
.tp .in{margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:0 44px}.tp .two .in{grid-template-columns:1fr}.tp .in div{padding:16px 0;border-top:1px solid #e3e9f2}.tp .in dt{font-weight:700;font-size:17px}.tp .in dt em{font-style:normal;font-weight:600;font-size:15px;color:#2b5bd0;margin-left:10px}.tp .hd{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:14px}.tp .hd li{margin:0;padding:24px 26px;border-radius:14px;background:#f4f7fc;color:#172033;font:700 22px/1.45 GP,system-ui;letter-spacing:-.045em}.tp .in dd{margin:4px 0 0;color:#48576b;font-size:16px;line-height:1.65}
.tp .dg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:26px 22px}.tp .ds img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;object-position:top;border-radius:12px;box-shadow:0 0 0 1px #e4e9f1;transition:box-shadow .2s}.tp .ds:hover img{box-shadow:0 0 0 2px #1957ee}.tp .ds b{display:block;margin-top:14px;font-size:18px;color:#172033}.tp .ds span{display:block;font-size:15px;color:#5a677a;line-height:1.5;margin-top:3px}
.tp .st{list-style:none;padding:0;counter-reset:n;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(170px,100%),1fr));gap:24px 24px}.tp .st li{counter-increment:n;padding:18px 0 0;border-top:2px solid #172033;margin:0}.tp .st b{display:block;font-size:18px;color:#172033}.tp .st b::before{content:counter(n) ". "}.tp .st span{display:block;margin-top:6px;font-size:16px;line-height:1.65;color:#48576b}
.tp .fm{background:#f4f7fc;border-radius:18px;padding:26px 28px}.tp .fm>b{font-size:20px}.tp .fm p{margin:14px 0 0;font-size:15px}.tp .fm i{font-style:normal;font-weight:700;color:#33415a;display:block}.tp .fm em{font-style:normal;font-size:13px;color:#1b54cf;margin-left:4px}.tp .fm p span{display:block;margin-top:5px;background:#fff;border:1px solid #dde5f1;border-radius:10px;padding:10px 14px;color:#6a7688;line-height:1.5}
.tp .gal{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.tp .gal img{width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:12px;display:block}
.tp .cost{background:#12244f;border-radius:20px;padding:clamp(26px,4vw,46px)}.tp .cost h2{color:#fff}.tp .cost p{color:#d3def6;margin:0;max-width:860px}
.tp .qa details{border-top:1px solid #e3e9f2;padding:16px 0}.tp .qa summary{cursor:pointer;font-weight:700;font-size:17px}.tp .qa p{margin:10px 0 0;font-size:16px}.tp .nt{font-size:15px;color:#6a7688}
.tp .tags,.tags{display:flex;flex-wrap:wrap;gap:8px;max-width:none}.tags a{background:#f1f5fb;border-radius:9px;padding:8px 13px;font-size:15px;line-height:1.4;color:#2b3c5c}.tags a:hover{background:#dfe9fb}
.tp .tb{overflow-x:auto}.tp table{width:100%;min-width:640px;border-collapse:collapse;font-size:16px;line-height:1.6}.tp th,.tp td{text-align:left;vertical-align:top;padding:14px 18px 14px 0;border-top:1px solid #e3e9f2;color:#48576b}.tp thead th{border-top:0;border-bottom:2px solid #172033;color:#172033}.tp tbody th{color:#172033;white-space:nowrap}
@media(max-width:860px){.tp .top,.tp .two{grid-template-columns:minmax(0,1fr)}.tp .dg{grid-template-columns:repeat(2,minmax(0,1fr))}.tp .gal{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){.tp .dg{gap:22px 14px}.tp .dg .ds:nth-child(3):last-child{display:none}.tp .ds b{font-size:16px}.tp .ds span{font-size:14px}.tp .go a{flex:1 1 auto;text-align:center}}
.price{font:700 26px GP;color:#1c55d2}article{margin-top:34px;border-top:1px solid #e3eaf3}article h2{margin-top:26px;font-size:22px}
@media(max-width:720px){.hero{grid-template-columns:1fr}main{padding:32px 19px 65px}header{height:62px}p,li{font-size:16px}.cta,.alt{font-size:15px}}
`
write('search/pages.css',css)
brand.files()
function publish(path,title,desc,body,options={}){
 const isME=path==='/me'||path.startsWith('/me/')
 if(!options.guide&&!options.quietFaq&&options.questions&&path!=='/faq')body+=h('자주 묻는 질문')+options.questions.map(([q,r])=>'<details><summary>'+esc(q)+'</summary>'+p(r)+'</details>').join('')
 const {file,group,items,service,questions,app,slot,photo,keywords}=options
 const url=origin+path
 const card='/search/'+(path.slice(1).replaceAll('/','-').replace('.html','')||'home')+'.jpg'
 const tags=[org,website,{'@type':items?'CollectionPage':'WebPage','@id':url+'#page',url,name:title,description:desc,inLanguage:'ko-KR',isPartOf:{'@id':website['@id']},primaryImageOfPage:{'@type':'ImageObject',url:origin+card}}]
 if(path!=='/'){
  const crumbs=[['/','구조픽'],...(group&&group[0]!==path?[group]:[]),[path,title]]
  tags.push({'@type':'BreadcrumbList',itemListElement:crumbs.map(([u,n],i)=>({'@type':'ListItem',position:i+1,name:n,item:origin+u}))})
 }
 if(items)tags.push({'@type':'ItemList',itemListElement:items.map((x,i)=>({'@type':'ListItem',position:i+1,name:x.label,url:origin+x.url}))})
 if(service)tags.push({'@type':'Service',name:title,description:desc,serviceType:service.label,url,provider:{'@id':org['@id']},offers:{'@type':'Offer',url,description:service.price,priceCurrency:'KRW',...(!service.price.includes('부터')?{price:service.price.replace(/\D/g,'')}:{priceSpecification:{'@type':'PriceSpecification',minPrice:service.price.replace(/\D/g,''),priceCurrency:'KRW'}})}})
 if(app)tags.push({'@type':'WebApplication',name:title,url,description:desc,applicationCategory:'MultimediaApplication',operatingSystem:'Web',offers:{'@type':'Offer',price:'0',priceCurrency:'KRW'}})
 if(questions)tags.push({'@type':'FAQPage',mainEntity:questions.map(([q,r])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:r}}))})
 if(options.work)tags.push({'@type':'CreativeWork','@id':url+'#design',name:options.work.name,about:options.work.about,genre:'홈페이지 시안',url:origin+options.work.url,image:photo?origin+photo:origin+card,inLanguage:'ko-KR',creator:{'@id':org['@id']},isAccessibleForFree:true})
 if(options.post)tags.push({'@type':'Article',headline:title,description:desc,image:origin+photo,author:{'@id':org['@id']},publisher:{'@id':org['@id']},datePublished:options.post.date,dateModified:options.post.updated||options.post.date,mainEntityOfPage:url,inLanguage:'ko-KR'})
 const full=title+(isME?' | 구조픽 ME':' | 구조픽')
 const head='<meta name="keywords" content="'+esc(keywords||'홈페이지 제작,웹제작,사이트제작,사이트 제작,웹사이트 제작,홈페이지 만들기,사이트 만들기,플랫폼 제작,AI 사이트 제작,AI 웹제작,영상제작,소상공인 홈페이지,구조픽')+'"><meta name="author" content="구조픽"><meta name="application-name" content="구조픽"><meta name="apple-mobile-web-app-title" content="구조픽"><meta name="theme-color" content="#1b4fce"><link rel="alternate" hreflang="ko-KR" href="'+url+'"><link rel="alternate" hreflang="x-default" href="'+url+'">'+brand.links+'<link rel="manifest" href="/site.webmanifest"><link rel="alternate" type="application/rss+xml" title="구조픽 웹제작 안내" href="https://gujo.me/feed.xml"><title>'+esc(full)+'</title><link rel="canonical" href="'+url+'"><meta name="description" content="'+esc(desc)+'"><meta name="robots" content="'+(options.hold?'noindex,follow':'index,follow,max-image-preview:large')+'">'+Object.entries({'og:type':'website','og:site_name':'구조픽','og:locale':'ko_KR','og:url':url,'og:title':full,'og:description':desc,'og:image':origin+card,'og:image:width':'1200','og:image:height':'630','og:image:alt':title,'twitter:card':'summary_large_image','twitter:title':full,'twitter:description':desc,'twitter:image':origin+card}).map(([k,v])=>'<meta '+(k.startsWith('og:')?'property':'name')+'="'+k+'" content="'+esc(v)+'">').join('')+'<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':tags}).replaceAll('<','\\u003c')+'</script>'+simple
 const intro='<small>'+a('/','구조픽')+'　/　'+(group?a(...group):'서비스 안내')+'</small><h1>'+esc(path==='/'?'소상공인 홈페이지 제작 · 업종만 적으면 홈페이지가 완성돼요':title)+'</h1><p class="lead">'+esc(desc)+'</p>'
 const content=options.raw?'<div class="gp-prerender tp">'+body+'</div>':options.topic?'<div id="app">'+intro+body+'</div>':isME?mePage(path):'<div class="gp-prerender">'+(options.hero?'<div class="hero"><div>'+intro+options.hero+'</div><img src="'+esc(photo)+'" alt="'+esc(title)+'"></div>':intro)+body+'</div>'
 let html
 if(file){
  html=(isME?fs.readFileSync(file,'utf8'):read(file)).replace(/<head[^>]*>[\s\S]*?<\/head>/i,x=>x.replace(/<title[^>]*>[\s\S]*?<\/title>|<meta\s+(?:name|property)="(?:description|robots|og:[^"]+|twitter:[^"]+)"[^>]*>|<link rel="canonical"[^>]*>|<link[^>]+rel="(?:icon|apple-touch-icon)"[^>]*>/gi,'').replace('</head>',()=>head+(slot&&!isME?'<script>(function(){var d=document.documentElement;d.classList.add("gp-loading");var done=false,o=null,i=null,t=null;function stop(){if(o)o.disconnect();clearInterval(i);clearTimeout(t)}function ready(){if(done)return;done=true;d.classList.add("gp-ready");d.classList.remove("gp-loading");stop()}function fallback(){if(done)return;done=true;d.classList.remove("gp-loading");stop()}function check(){var r=document.querySelector("[data-generated-space-root],#app");if(!r)return;for(var k=0;k<r.children.length;k++)if(!r.children[k].classList.contains("gp-prerender"))return ready();if(!r.querySelector(".gp-prerender")&&r.children.length)return ready()}if(window.MutationObserver){o=new MutationObserver(check);o.observe(d,{childList:true,subtree:true})}i=setInterval(check,16);t=setTimeout(fallback,1800);check()})()</'+'script><noscript><style>html.gp-loading .gp-prerender{display:block!important}html.gp-loading .gp-links{display:flex!important}html.gp-loading body::before,html.gp-loading body::after{display:none!important}</style></noscript>':'')+'<script defer src="/search/routes.js"></script></head>'))
  if(path==='/menu-photo')html=html.replace('</head>','<style>.layout>*,.opts>*{min-width:0}.upload input{max-width:100%}@media(max-width:760px){.gp-links{padding-bottom:104px}}</style></head>')
  // ME 첫 화면은 내용이 이미 다 들어 있다
  if(slot&&path!=='/me'){
   if(!slot.test(html))throw Error('No content root '+file)
   html=html.replace(slot,x=>x+content)
  }
  const more=path==='/photo'?['solo','single','invite'].map((mode,i)=>a('/photo/'+mode,['솔로 네컷','둘이 찍은 네컷','친구 초대 방법'][i])).join(''):path==='/menu-photo'?a('/menu-photo/pricing','요금 안내')+a('/menu-photo/studio','사진 변환 방법'):path==='/order.html'?a('/examples','업종별 견본 전체 보기'):''
  const nav=isME?meNav:more?links.replace('<nav class="gp-links" aria-label="구조픽 전체 서비스">',x=>x+more):links
  html=html.replace('</body>',()=>nav+'</body>')
  if(path==='/profile')html=html.replace(head,'<!--gp-search-->'+head+'<!--/gp-search-->').replace(nav,'<!--gp-nav-->'+nav+'<!--/gp-nav-->')
 }else html='<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+head+'<link rel="stylesheet" href="/search/pages.css"><script defer src="/site-visits.js?v=5"></script></head><body><header>'+a('/','구조픽')+(options.topic?a('/me/editor?start=1','무료로 시작하기 ↗'):a('/#apply','제작 상담 신청 ↗'))+'</header><main>'+content+'</main>'+(isME?meNav:links)+'</body></html>'
 if(options.guide)html=html.replace(a('/#apply','제작 상담 신청 ↗'),a('/services','서비스 선택 ↗')).replace('/search/pages.css','/search/guide.css').replace('</head>','<script defer src="/search/browse.js"></script></head>').replace('<body>',options.post?'<body class="post">':'<body>').replace('<header>'+a('/','구조픽'),'<header>'+a('/','구조픽')+a('/insights','가이드')).replace('서비스 안내</small>','마케팅</small>')
 const target=options.target||file||path.slice(1)+'.html'
 write(target,html)
 // 검색에서 뺀 페이지도 링크를 보내면 공유 그림이 떠야 한다
 const row={path,title,desc,url,card,photo,target,quiet:!!options.quiet}
 if(options.hold)held.push(row)
 else pages.push(row)
}
const root=/<div\s+data-generated-space-root=""\s*>/
const directory=h('제작 서비스와 이용 요금')+cards(services)
const serviceGroup=['/services','제작 서비스'],sampleGroup=['/examples','홈페이지 견본']
const home=regular[0],photo=regular.find(x=>x.id==='menu-photo')
export const fee='기본 제작비 '+home.price+' 한 번, 월 이용료는 없어요. 도메인을 새로 살 때만 도메인 대행(연 29,000원)을 선택해요.'
// 견본 수는 목록 화면과 같은 곳(studio/showcase.mjs)에서 센다
const allSamples='업종별 홈페이지 견본 '+SAMPLES.length+'종'
const cta=(link,label)=>a(link,label,'cta')
const webGuide=h('웹제작, 간편하게 시작하는 방법')+p('구조픽의 간편웹제작은 사이트제작이 처음인 소상공인도 부담 없이 웹만들기를 시작할 수 있게 만든 방식이에요. 업종을 적고 견본을 고르면 사진과 문구가 우리 가게에 맞게 바뀌고, 직접 고쳐 본 뒤 마음에 들 때만 기본 제작비 99,000원을 결제해요.')+list(['웹제작 비용: 기본 제작비 99,000원 한 번, 월 이용료는 없어요. 도메인 대행(연 29,000원)은 필요할 때만 선택해요.','사이트제작 순서: 업종 적기 → 디자인 고르기 → 가게 이름과 사진·문구 넣기 → 공개해 보고 결제.','웹만들기가 처음이어도 가게 소개, 대표 사진, 전화·예약 링크만 준비하면 시작할 수 있어요.'])
// 제작 방식별 금액은 한 곳(studio/site/price.mjs)에서 가져온다.
const ways=h('홈페이지 만드는 방법 세 가지')+list(['업종만 적기: '+won(WAYS.trade.price)+'. 지역과 하는 일을 적으면 업종에 맞는 디자인과 사진, 문구, 문의 양식을 채워 드려요.','디자인 견본 고르기: '+won(WAYS.sample.price)+'. 견본에 내 업종을 넣으면 사진과 메뉴, 버튼이 함께 바뀌어요.','참고 사이트로 만들기: 총 '+won(WAYS.url.price)+'. 기본 제작비가 포함된 금액이고, 참고한 사이트의 로고와 사진, 문구는 가져오지 않아요.'])+p('제작과 편집, 비공개 미리보기는 무료예요. 처음 공개한 때부터 하루(24시간) 동안 무료로 열리고, 계속 운영할 때만 결제해요. 결제하면 만든 내용과 주소가 그대로 이어져요.')
publish('/','홈페이지 제작 99,000원 · 업종만 적으면 완성되는 사이트 제작','구조픽 홈페이지 제작. 업종만 적거나 견본을 고르면 99,000원, 참고 사이트로 만들면 총 199,000원. 만들어 보고 마음에 들 때만 결제하세요. 영상, 상세페이지, 디자인, 플레이스 관리도 구조픽에서 함께합니다.',ways+a('/maker.html#/new','홈페이지 만들기','cta')+cards(hub)+webGuide+directory+h(allSamples)+cards(samples),{file:'index.html',slot:root,items:hub})
publish('/services','웹제작·사이트제작과 소상공인 마케팅 서비스','홈페이지 웹제작부터 로고와 플레이스 등록까지, 개업 후 매달 필요한 리뷰 관리와 SNS 콘텐츠까지, 제작 범위와 요금을 비교하세요.',cards(regular)+h('월 구독')+cards(plans)+a('/pricing','가격 한눈에 보기','alt'),{items:services})
publish('/pricing','웹제작 비용·홈페이지 제작 가격표',fee+' 간편웹제작 기본형부터 사이트제작 옵션과 월 관리 비용까지 한눈에 비교하세요.',ways+h('온라인 결제')+p(PAY.long())+h('건별 제작과 채널 관리')+cards(regular)+h('월 구독 요금 비교')+cards(plans)+p('월 구독에는 홈페이지 신규 제작비, 광고비, 출장 촬영비와 별도 개발비가 포함되지 않아요.')+cta('/#calculator','예상 비용 계산하기'),{items:services})
publish('/order.html','간편 웹제작 99,000원 · 사이트제작 견본','웹만들기가 처음이어도 괜찮아요. '+allSamples+'에서 원하는 구성을 고르고 우리 가게로 바꿔 본 뒤 마음에 들 때 결제하세요. 제작비 '+home.price+' 한 번, 월 이용료는 없어요.',cta('/examples','업종별 견본 보기')+webGuide+cards(samples)+list(home.includes),{file:'order.html',slot:root,service:home,items:samples})
publish('/examples','웹제작 견본 · '+allSamples,'카페·음식점·미용실·필라테스·펜션부터 기업과 자동차 시공까지, 사이트제작 전에 가게 사진과 예약 정보를 어떻게 보여줄지 견본에서 직접 확인하세요.',cards(samples)+p(fee)+cta('/maker.html#/new','홈페이지 만들기')+a('/industry-homepage','업종별 홈페이지 제작 안내','alt'),{items:samples})
for(const s of services){
 if(s===home||s===photo)continue
 const sub=plans.includes(s)
 const related=(sub?plans:regular).filter(t=>t!==s)
 publish(s.url,s.label+' · '+s.price,s.tagline+'. '+s.detail,
  cta('/#/service/'+s.id,'상세 조건 확인하고 신청하기')+a('/pricing','전체 가격표','alt')+h('비용과 포함 범위')+'<div class="price">'+esc(s.price)+'</div>'+list(s.includes)+(s.priceNote?p(s.priceNote):'')+
  h(sub?'월 이용료 외에 드는 비용':'신청 전 준비할 것')+p(sub?'광고비, 출장 촬영비, 별도 개발비와 신규 홈페이지 제작비는 월 이용료에 포함되지 않아요. 관리할 채널과 게시물 수를 확인해 주세요.':tips[s.id])+
  h(sub?'다른 구독과 비교하기':'관련 서비스')+cards(sub?related:related.slice(0,3)),{group:serviceGroup,service:s})
}
// 견본(/examples/<번호>), 업종(/homepage/<업종>), 많이 찾는 말의 안내 페이지는 seo/pages.mjs 가 견본과 업종 목록에서 저절로 만든다.
const more=await import('./seo/pages.mjs')
more.morePages({publish,esc,fee})
publish('/menu-photo','음식·메뉴 사진 보정과 배경 교체','배달앱과 네이버 플레이스에 쓸 음식 사진을 최대 10장까지 올리고 배경·밝기·포스터 스타일을 선택하세요. 한 장 2,900원부터 이용할 수 있어요.',list(photo.includes)+cta('/menu-photo/pricing','사진 요금제 비교')+a('/menu-photo/studio','변환 방법','alt'),{file:'menu-photo.html',slot:/<main id="app" class="wrap">/,service:photo})
const menuGroup=['/menu-photo','메뉴 사진 변환']
publish('/menu-photo/pricing','메뉴 사진 변환 가격과 크레딧 요금제','한 장만 바꾸거나 여러 메뉴를 한꺼번에 손볼 때, 필요한 사진 수에 맞춰 비용과 장당 가격을 비교하세요.',credits.map(c=>h(c.name+' · '+c.price.toLocaleString('ko-KR')+'원')+p(c.desc+' · 장당 약 '+Math.round(c.price/c.credits).toLocaleString('ko-KR')+'원')).join('')+cta('/menu-photo#/pricing','요금제 선택하기'),{group:menuGroup})
publish('/menu-photo/studio','배달앱 음식 사진 변환 방법',tips['menu-photo'],h('배경을 고르는 기준')+p('재료 색을 선명하게 보여주려면 밝은 스튜디오를, 식탁에 차린 분위기를 내고 싶다면 나무 테이블이나 한식 상차림을 선택하세요.')+h('사진을 보내는 순서')+list(['한 번에 사진을 최대 10장까지 선택하세요.','배경과 보정 옵션을 고르고 미리보기를 확인하세요.','메뉴명과 가격을 넣을 때는 오탈자를 확인한 후 신청하세요.'])+cta('/menu-photo#/studio','사진 변환 시작하기')+a('/menu-photo/pricing','요금제 비교','alt'),{group:menuGroup})
publish('/photo','무료 AI 실사네컷 · 혼자 또는 친구와 온라인 포토부스','셀카 한 장, 둘이 찍은 사진 또는 친구 초대 링크로 네컷 사진을 만드세요. 프레임을 꾸미고 인스타그램 스토리와 Threads용 이미지를 저장할 수 있어요.','',{file:'booth.html',app:true,photo:'/booth-sample.webp'})
// Share the four original embedded fashion photos with ME.
const fashionFrames=Array.from(fs.readFileSync('fashion14.html','utf8').matchAll(/data:image\/jpeg;base64,([A-Za-z0-9+/=]+)/g),m=>m[1])
if(fashionFrames.length<4)throw Error('Missing fashion template photos')
fashionFrames.slice(0,4).forEach((src,i)=>write('meimg-'+i+'.jpg',Buffer.from(src,'base64')))
const editor=fs.readFileSync('me.html','utf8')
write('me.html',editor.replace('</head>','<meta name="robots" content="noindex,nofollow"></head>'))
write('me-view.html',editor.replace('<title>구조픽 ME</title>','<title>구조픽 ME · 개인 홈페이지</title><meta name="robots" content="noindex,follow"><meta property="og:title" content="구조픽 ME · 개인 홈페이지"><meta property="og:image" content="https://gujo.me/search/me.jpg">').replace('<body>','<body class="public">'))
const meSlot=/<main id="app">/
publish('/me','인스타 프로필 링크 · 무료 개인 홈페이지 만들기','인스타그램 프로필 링크, 개인 프로필 사이트, 회사·직원 디지털 명함을 무료로 시작하세요. 상품·예약·문의와 SNS 링크를 한 주소로 모으고 방문 통계를 확인할 수 있어요.',h('구조픽 ME로 만들 수 있는 것')+list(['프로필 링크와 디지털 명함','포트폴리오와 랜딩페이지','상품 등록과 주문 받기','문의·신청·예약 접수와 고객 접수함','방문 통계와 QR·스토리 카드 공유'])+p('현재 제공 중인 기능은 무료로 시작할 수 있습니다. 카드 결제는 결제대행사 심사가 끝나면 열립니다.')+cta('/me/editor','무료로 시작하기')+a('/me/cases','예시 템플릿 36종 보기','alt'),{file:'me-home.html',app:true,slot:meSlot,keywords:'인스타 프로필 링크,개인 프로필 사이트,개인 홈페이지 만들기,링크인바이오,멀티링크,디지털 명함,구조픽 ME',photo:'/assets/hair-main-f5w61w1r.jpg'})
const meGroup=['/me','구조픽 ME']
publish('/me/cases','구조픽 ME 활용사례 · 예시 템플릿 36종','프로필 링크, 디지털 명함, 포트폴리오, 공간 예약, 공동구매, 디지털 파일, 모바일 초대장 등 12개 카테고리 예시 템플릿 36종을 미리 보고 그 디자인으로 시작하세요. 실제 고객 사례가 아닌 예시입니다.',h('12개 카테고리, 36종 예시 템플릿')+list(['프로필 링크·디지털 명함·랜딩페이지','포트폴리오·브로슈어·공간 대여 예약','공동구매·디지털 파일·모바일 초대장','제휴 마케팅·커미션 재능 판매·홍보 프로모션'])+p('각 예시는 모바일과 PC로 미리 볼 수 있고, 마음에 드는 디자인은 편집기로 불러와 사진과 문구를 바꿀 수 있습니다. 실제 고객 사례가 아닌 예시 템플릿입니다.')+cta('/me/templates','템플릿 고르기')+a('/me/editor','무료로 시작하기','alt'),{file:'me-service.html',target:'me/cases.html',group:meGroup,slot:meSlot,photo:'/assets/hair-main-f5w61w1r.jpg'})
publish('/me/templates','구조픽 ME 디자인 템플릿 36종','업종별 예시 템플릿 36종을 골라 편집기로 불러오세요. 모든 블록과 사진, 문구를 내 소개와 상품에 맞게 바꿀 수 있어요.',h('템플릿을 고르는 방법')+list(['목적에 맞는 카테고리부터 고르기','모바일과 PC 화면을 함께 확인하기','편집기로 불러와 사진·문구·블록 교체하기','내 주소로 공개하고 QR로 공유하기'])+cta('/me/cases','활용사례 보기')+a('/me/editor','무료로 시작하기','alt'),{file:'me-service.html',target:'me/templates.html',group:meGroup,slot:meSlot,photo:'/assets/cafe-space-7hs6xd2a.jpg'})
publish('/me/features','구조픽 ME 기능 소개','60종 블록, 12종 디자인 프리셋, 상품 주문 받기, 고객 접수함, 방문 통계와 팀원 권한까지 현재 이용할 수 있는 기능과 준비 중인 기능을 구분해 안내해요.',h('지금 쓸 수 있는 기능')+list(['60종 콘텐츠 블록과 12종 디자인 프리셋','상품 등록과 주문 받기','문의·신청·예약 접수와 고객 접수함','방문·클릭 통계와 캠페인 추적','팀원 편집·분석 권한과 QR 공유'])+p('외부 서비스 심사나 추가 비용이 필요한 기능은 준비 중으로 구분해 안내하며, 되는 것처럼 홍보하지 않습니다.')+cta('/me/editor','무료로 시작하기')+a('/me/pricing','요금제 보기','alt'),{file:'me-service.html',target:'me/features.html',group:meGroup,slot:meSlot,photo:'/assets/cine-night-7c49ff8m.jpg'})
publish('/me/pricing','구조픽 ME 요금제','만들기, 공개, 접수, 방문 통계는 무료예요. 플러스는 월 3,900원, 프리미엄은 월 16,900원이에요.',h('무료로 시작하세요')+list(['만들기, 공개, 접수, 통계 무료','상품 등록과 주문 받기 무료','카드 결제는 결제대행사 심사가 끝나면 열림','만지는 연출은 플러스 4종, 프리미엄 15종'])+cta('/me/editor','무료로 시작하기')+a('/me/features','기능 보기','alt'),{file:'me-service.html',target:'me/pricing.html',group:meGroup,slot:meSlot,photo:'/assets/insta-latte-h0jc65fv.jpg'})
publish('/me/guide','구조픽 ME 사용 가이드','템플릿 고르기부터 사진·소개 바꾸기, 블록 쌓기, 내 주소 공개와 QR 공유까지 순서대로 안내해요.',h('이 순서대로 하면 돼요')+list(['목적에 맞는 예시 템플릿 고르기','사진과 한 줄 소개 바꾸기','링크·상품·예약 블록 쌓기','내 주소로 공개하기','QR 코드와 스토리 카드로 공유하기'])+cta('/me/templates','템플릿 고르기')+a('/me/editor','무료로 시작하기','alt'),{file:'me-service.html',target:'me/guide.html',group:meGroup,slot:meSlot,photo:'/booth-sample.webp'})
for(const t of templates) publish('/me/cases/'+t.id,t.title+' 예시 · ME',t.desc+'. '+t.doc.bio+' 실제 고객 사례가 아닌 편집용 예시입니다.','',{file:'me-service.html',target:'me/cases/'+t.id+'.html',group:['/me/cases','활용사례'],slot:meSlot,photo:t.doc.photo})
for(const topic of meTopics){
 const related=meTopics.filter(t=>t.slug!==topic.slug)
 const body=topic.sections.map(([title,paragraph])=>h(title)+p(paragraph)).join('')+h('함께 살펴볼 가이드')+cards(related.map(t=>({url:'/me/'+t.slug,label:t.title,desc:t.description})))+cta('/me/editor?start=1','무료 프로필 만들기')+a('/me/features','실제 기능 확인','alt')
 publish('/me/'+topic.slug,topic.title,topic.description,body,{topic:true,group:meGroup,questions:topic.questions,keywords:topic.keywords})
}
if(JSON.stringify(pages.filter(x=>x.path==='/me'||x.path.startsWith('/me/')).map(x=>x.path).sort())!==JSON.stringify([...meMarketingPaths].sort()))throw Error('ME sitemap manifest mismatch')

publish('/profile','무료 미니 프로필 만들기 · AI 캐릭터와 QR 코드','사진으로 만든 캐릭터를 드래그해 돌려 보세요. 내 이름 주소에 소개와 인스타그램 링크를 담고 QR 코드와 스토리 카드로 공유하세요.','',{file:'profile.html',app:true,photo:'/mini-minjun-feed.jpg'})
const modes=[
 ['solo','셀카 한 장으로 혼자 네컷 찍기','정면 얼굴이 선명한 사진을 선택하세요. 원본 그대로 모드에서는 최대 네 장의 구도를 직접 조정할 수 있고, 자연스럽게 모드에서는 한 장으로 AI가 다른 표정과 포즈를 만들어요.','/booth-solo.webp'],
 ['single','같이 찍은 사진으로 커플·친구 네컷 만들기','두 사람이 함께 나온 사진에서 얼굴이 가려지지 않았는지 확인하세요. 두 사람의 동의를 받은 뒤 사진을 선택하고, 완성된 네컷에 날짜나 기념일을 넣을 수 있어요.','/booth-sample.webp'],
 ['invite','멀리 있는 친구와 초대 링크로 네컷 만들기','함께 찍은 사진이 없어도 돼요. 내 사진을 올리고 초대 링크를 한 사람에게 보내세요. 친구가 자신의 사진을 올리면 두 사람의 가상 네컷이 만들어져요.','/booth-sample.webp']
]
for(const [mode,title,desc,image] of modes)publish('/photo/'+mode,title,desc,h('어떻게 진행되나요?')+list([mode==='invite'?'초대는 30분 안에 참여해야 해요. 친구 초대는 AI 모드로 진행돼요.':'얼굴 보정을 원하지 않으면 원본 그대로를 선택하세요.','AI가 생성한 사진은 얼굴과 표정이 실제와 다를 수 있어요.','프레임과 스티커를 선택하고 완성 사진이나 스토리용 이미지를 저장하세요.'])+p('성인 전용이며 일일 생성 한도가 있어요. 사진 처리와 보관 조건은 촬영 전에 확인해 주세요.')+a('/photo','다른 모드 선택','alt'),{group:['/photo','실사네컷'],photo:image,hero:cta('/photo?mode='+mode+'&face=natural','네컷 만들기')})

// 키워드 의도별 전용 랜딩 + 가이드 콘텐츠 클러스터 (실제 정보만, 과장 없음)
const kwVariants=(kw)=>{const base=kw.replace(/ 홈페이지 제작$/,'').replace(/ 제작$/,'');return{base,site:base+' 사이트 제작',site2:base+' 사이트제작',web:base+' 웹제작',web2:base+' 웹 제작',make:base+' 웹만들기',make2:base+' 웹 만들기',homeMake:base+' 홈페이지 만들기',justMake:base+' 만들기',home:base+' 홈페이지 제작',home2:base+' 홈페이지제작'}}
const kwList=kw=>kw
const kwQuestions=(kw,price)=>[[kw+' 비용은 얼마인가요?',price]]
const guideGroup=['/web-design','웹제작 안내']
const guideLinks=h('웹제작 가이드 더 보기')+cards([
 {url:'/web-design',label:'웹제작 안내',desc:'비용·순서·견본 비교'},
 {url:'/easy-web-design',label:'간편웹제작',desc:'직접 고쳐 보고 결제'},
 {url:'/site-making',label:'사이트제작',desc:'처음 만드는 사장님용'},
 {url:'/web-making',label:'웹만들기',desc:'준비물과 제작 순서'},
 {url:'/homepage-maker',label:'홈페이지 만들기',desc:'업종부터 공개까지 직접'},
 {url:'/ai-homepage',label:'AI 사이트 제작',desc:'자동으로 되는 것과 확인할 것'},
 {url:'/platform-making',label:'플랫폼 제작',desc:'만들기 전에 정할 다섯 가지'},
 {url:'/video-making',label:'영상제작',desc:'광고 영상부터 릴스까지'},
 {url:'/web-design-cost',label:'웹제작 비용 가이드',desc:'99,000원 구성과 별도 비용'},
 {url:'/homepage-checklist',label:'홈페이지 필수 구성',desc:'전화·예약·사진·가격'},
 {url:'/pension-homepage',label:'펜션 홈페이지·사이트·웹 제작',desc:'예약 구조 견본 10종'},
 {url:'/industry-homepage',label:'업종별 홈페이지·사이트·웹 제작',desc:'중고차·카페·미용실 등 카테고리별'},
 {url:'/examples',label:'업종별 견본',desc:allSamples},
])
const howSteps=list(['업종을 말하듯 적습니다.','우리 업종으로 바뀐 견본 중에서 마음에 드는 디자인을 고릅니다.','가게 이름과 사진, 문구, 전화·예약 링크를 넣고 고칩니다.','공개해서 하루 무료로 확인하고, 계속 운영할 때 기본 제작비 99,000원을 결제합니다.','월 이용료는 없고, 도메인 대행(연 29,000원)은 필요할 때만 선택합니다.'])
publish('/web-design','웹제작 · 웹사이트 제작 비용과 순서','웹제작과 웹사이트 제작을 처음 알아보는 소상공인을 위해 제작 비용, 디자인 고르는 방식, 준비물과 순서를 정리했어요. 기본 제작비 99,000원 한 번, 월 이용료는 없습니다.',
 h('웹제작, 무엇부터 정해야 하나요?')+p('웹제작에서 가장 먼저 정할 것은 디자인 취향보다 손님이 홈페이지에서 할 행동이에요. 전화 문의, 예약, 메뉴 확인, 위치 찾기 중 무엇이 중요한지 정하면 필요한 화면 구조가 보입니다. 구조픽은 업종을 적고 견본을 고르면 우리 가게 모습으로 바뀌고, 직접 고쳐 본 뒤 결제하는 방식이라 완성 모습을 보고 결정할 수 있어요.')+h('웹제작 비용 구성')+list(['기본 제작비 99,000원 (한 번)','월 이용료 없음','도메인 대행 연 29,000원 (선택, 보유 도메인 사용 가능)','주문제작·추가 기능은 상담 후 별도 견적'])+h('제작 순서')+howSteps+cta('/maker.html#/new','홈페이지 만들기')+a('/examples','견본 먼저 보기','alt')+guideLinks,
 {group:guideGroup,service:home,questions:[['웹제작 비용은 얼마인가요?','기본 제작비 99,000원을 한 번 내면 되고, 월 이용료는 없어요. 도메인 대행(연 29,000원)은 필요할 때만 선택해요.'],['웹제작 시안은 먼저 볼 수 있나요?','네. 업종을 적으면 견본이 우리 가게 모습으로 바뀌고, 직접 고쳐 본 뒤 마음에 들 때 결제합니다.']]})
publish('/easy-web-design','간편웹제작 · 시안 먼저 비교하고 결제','간편웹제작은 업종별 견본 구조를 골라 가게 사진과 문구를 반영하는 방식이에요. 직접 고쳐 보고 마음에 들 때 99,000원을 결제합니다.',
 h('간편웹제작이 맞는 경우')+list(['가게 소개, 메뉴·가격, 사진, 전화·예약 링크가 핵심인 경우','빠르게 검색에 보이는 홈페이지를 열고 싶은 경우','디자인을 처음부터 정하기 어려운 경우'])+h('주문제작이 필요한 경우')+p('예약 결제, 회원 전용 기능, 복잡한 관리자처럼 견본 구조를 크게 벗어나는 기능은 상담 후 별도 견적을 받아요. 간편웹제작과 주문제작을 섞어 과장하지 않고, 신청 전에 범위를 나눠 안내합니다.')+h('진행 순서')+howSteps+cta('/maker.html#/new','홈페이지 만들기')+guideLinks,
 {group:guideGroup,service:home,questions:[['간편웹제작과 주문제작은 뭐가 다른가요?','간편웹제작은 견본 구조에 가게 정보를 반영하는 정해진 비용 방식이고, 주문제작은 기능과 구성을 새로 설계해 별도 견적을 받는 방식입니다.']]})
publish('/site-making','사이트제작 처음이어도 · 사이트 제작 준비물과 비용','사이트제작이 처음인 사장님을 위해 준비물, 비용, 만드는 순서를 쉽게 정리했어요. 가게 소개와 대표 사진, 전화·예약 링크만 있으면 시작할 수 있습니다.',
 h('사이트제작 준비물 3가지')+list(['가게 소개 한두 문장과 대표 사진','메뉴·서비스 가격 또는 대표 상품','전화번호, 예약 링크, 주소와 영업시간'])+h('사이트제작에서 피해야 할 것')+p('사진이 흐리거나 가격·영업시간이 비어 있으면 손님은 문의 전에 떠나요. 반대로 모든 정보를 한 화면에 몰아넣으면 읽기 어려워집니다. 구조픽 견본은 업종별로 손님이 먼저 보는 정보를 앞에 배치한 구조예요.')+h('비용')+p(fee)+cta('/examples','사이트제작 견본 보기')+a('/maker.html#/new','홈페이지 만들기','alt')+guideLinks,
 {group:guideGroup,service:home,questions:[['사이트제작이 처음인데 무엇을 준비해야 하나요?','가게 소개, 대표 사진, 전화·예약 링크, 주소와 영업시간을 준비하면 시작할 수 있어요.']]})
publish('/web-making','웹만들기 순서 · 견본 고르기부터 공개까지','웹만들기 전에 알아야 할 순서와 준비물을 정리했어요. 업종 적기, 디자인 고르기, 가게 정보 넣기, 공개와 결제까지 한 번에 확인하세요.',
 h('웹만들기 순서')+howSteps+h('공개 후 챙길 것')+list(['네이버 플레이스와 홈페이지의 주소·영업시간 맞추기','대표 사진과 가격을 계절·메뉴 변경 때 갱신하기','전화·예약 링크가 실제로 열리는지 확인하기'])+cta('/maker.html#/new','웹만들기 시작하기')+guideLinks,
 {group:guideGroup,service:home,questions:[['웹만들기는 어떤 순서로 진행되나요?','업종 적기, 디자인 고르기, 가게 이름과 사진·문구 넣기, 공개해 보고 결제하는 순서입니다.']]})
publish('/web-design-cost','웹제작 비용 가이드 · 99,000원 구성','웹제작 비용을 기본 제작비, 월 이용료, 도메인, 옵션으로 나눠 설명해요. 구조픽 기본 제작비는 99,000원 한 번이며 월 이용료는 없습니다.',
 h('비용을 나눠 보는 법')+list(['기본 제작비 99,000원: 견본 구조 기반 홈페이지 제작 (한 번)','월 이용료 없음: 홈페이지를 인터넷에 올려두는 비용이 제작비에 들어 있어요','도메인 대행 연 29,000원: 가게 주소 등록 대행 (선택)','옵션·주문제작: 필요한 기능만 상담 후 견적'])+h('첫 결제 예시')+list(['제작비만: 99,000원','제작비+도메인 대행: 128,000원'])+p('도메인 대행은 선택사항이라 새 주소가 필요할 때만 더하면 돼요. 이미 가진 도메인은 무료로 연결합니다. 총액은 결제 전에 확인할 수 있습니다.')+cta('/pricing','전체 가격표 보기')+guideLinks,
 {group:guideGroup,service:home,questions:[['웹제작 첫 결제는 얼마인가요?','제작비만이면 99,000원, 도메인 대행을 더하면 128,000원입니다. 월 이용료는 없습니다.']]})
publish('/homepage-checklist','소상공인 홈페이지 필수 구성 체크리스트','소상공인 홈페이지에 꼭 들어가야 할 전화·예약 버튼, 대표 사진, 가격, 위치, 영업시간 구성을 체크리스트로 정리했어요.',
 h('필수 구성 체크리스트')+list(['첫 화면에서 업종과 지역이 바로 보이는 제목','전화·예약·상담 버튼','대표 사진과 메뉴·서비스 가격','주소, 영업시간, 주차 안내','네이버 플레이스·인스타그램 링크'])+h('업종별로 달라지는 것')+p('음식점은 메뉴와 가격, 미용실은 시술 가격과 예약, 펜션은 객실 사진과 예약 금액 계산이 중요합니다. 구조픽 견본은 업종마다 손님이 먼저 확인하는 정보를 앞에 둔 구조로 나뉘어 있어요.')+cta('/examples','업종별 견본 확인하기')+guideLinks,
 {group:guideGroup,questions:[['소상공인 홈페이지에 꼭 필요한 것은 무엇인가요?','업종과 지역이 보이는 제목, 전화·예약 버튼, 대표 사진, 가격, 주소와 영업시간이 기본입니다.']]})
publish('/pension-homepage','펜션 홈페이지 제작 · 예약 견본 10종','달력 예약형부터 한옥과 키즈 풀빌라까지, 객실과 요금을 보여주는 열 가지 방식을 비교하세요.',
 h('펜션 홈페이지에서 중요한 것')+list(['객실 사진과 기준 인원, 면적, 풀·스파 여부','날짜별 가격과 추가 인원 요금','체크인·체크아웃, 취소 안내','예약 문의 버튼과 위치 안내'])+h('구조가 다른 견본 10종')+p('숲결스테이 별장형, 블루아워 달력 예약형, 담연재 한옥형, 노을재 커플형, 뛰뛰하우스 키즈형, 라온하제 클래식 럭셔리형, 달빛정원 밤 시네마틱형, 소요스테이 미니멀형, 바다숲 리조트형, 청운재 풀스크린 스냅형을 모아보기에서 비교할 수 있어요.')+cta('/pension/','펜션 견본 10종 보기')+a('/maker.html#/new/sample/펜션','펜션 홈페이지 만들기','alt')+guideLinks,
 {group:guideGroup,service:home,keywords:kwList('펜션 홈페이지 제작')+',풀빌라 홈페이지 제작,풀빌라 사이트제작,풀빌라 웹제작,풀빌라 웹만들기,구조픽',questions:[['펜션 홈페이지 견본은 몇 종인가요?','구조가 서로 다른 펜션·풀빌라 견본 10종이 있으며 사진과 가격은 예시입니다.'],...kwQuestions('펜션 홈페이지 제작','기본 제작비 99,000원을 한 번 내면 되고, 월 이용료는 없어요.')]})


// 업종·카테고리별 제작 키워드 페이지 (견본·서비스로 실제 취급하는 카테고리만, 페이지마다 고유 구성)
const categoryPages=[
 ['used-car-homepage','중고차 홈페이지 제작','중고차 사이트 제작,중고차 웹제작,자동차 매매 홈페이지','매물을 보고 전화·상담으로 이어지는 것이 핵심이에요. 차량 사진, 연식·주행거리·가격, 사고 이력 안내를 카드로 한눈에 비교하게 만드는 구조가 중요합니다.',['매물 카드: 대표 사진, 차종, 연식, 주행거리, 가격','차량별 상담 전화·카카오 문의 버튼','매장 위치, 영업시간, 할부·탁송 안내','판매 완료 매물 표시로 신뢰 유지'],'대표 매물 사진과 차종·연식·주행거리·가격 목록','/examples/car','중고차 매물 카드형 견본','중고차 홈페이지에 매물을 계속 올릴 수 있나요?','견본 구조는 매물 카드형이라 차량 사진과 정보를 바꿔 적용할 수 있어요. 매물 등록·관리 방식과 범위는 신청 시 상담으로 정합니다.'],
 ['cafe-homepage','카페 홈페이지 제작','카페 사이트 제작,카페 웹제작,커피숍 홈페이지','메뉴와 분위기를 보고 방문·예약으로 이어져야 해요. 대표 메뉴 사진, 가격, 매장 공간 사진, 위치를 앞에 두는 구성이 중요합니다.',['대표 메뉴와 가격, 시즌 메뉴 안내','매장 공간·좌석 사진','주소, 영업시간, 주차 안내','인스타그램·네이버 플레이스 링크'],'대표 메뉴 사진, 메뉴판 가격, 매장 사진','/examples/cafe','카페 메뉴형 견본','카페 홈페이지에 메뉴 가격을 넣을 수 있나요?','네. 대표 메뉴와 가격을 넣을 수 있고, 메뉴가 바뀌면 수정 범위를 상담해 반영합니다.'],
 ['restaurant-homepage','음식점 홈페이지 제작','식당 홈페이지 제작,음식점 사이트 제작,맛집 홈페이지','대표 메뉴를 보고 예약·전화로 이어져야 해요. 메뉴 사진과 가격, 단체 예약 안내, 위치를 빠르게 확인하게 만드는 것이 중요합니다.',['대표 메뉴 사진과 가격','예약 전화·네이버 예약 링크','단체·모임 안내와 주차 정보','주소, 영업시간, 휴무일'],'대표 메뉴 사진, 가격, 예약 방법','/examples/restaurant','음식점 대표메뉴형 견본','음식점 홈페이지에 예약 버튼을 넣을 수 있나요?','네. 전화 연결과 네이버 예약 등 실제로 쓰는 예약 링크를 버튼으로 연결할 수 있어요.'],
 ['bakery-homepage','베이커리 홈페이지 제작','빵집 홈페이지 제작,베이커리 사이트 제작','대표 빵을 보고 방문·주문으로 이어져야 해요. 빵 종류별 사진, 가격, 나오는 시간, 예약 주문 안내가 중요합니다.',['대표 빵 컬렉션과 가격','빵 나오는 시간·품절 안내','케이크·단체 주문 예약 안내','주소, 영업시간, 주차'],'대표 빵 사진, 가격, 주문 안내','/examples/bakery','베이커리 대표빵형 견본','베이커리 홈페이지에 주문 예약을 받을 수 있나요?','전화·메신저 등 실제로 쓰는 주문 경로를 버튼으로 연결할 수 있어요.'],
 ['hair-salon-homepage','미용실 홈페이지 제작','헤어샵 홈페이지 제작,미용실 사이트 제작','스타일을 보고 예약으로 이어져야 해요. 시술 사진 룩북, 가격표, 디자이너 소개, 예약 버튼 구성이 중요합니다.',['시술 룩북 사진','컷·펌·염색 가격표','디자이너 소개와 휴무 안내','네이버 예약·전화 버튼'],'시술 사진, 가격표, 디자이너 정보','/examples/hair','미용실 룩북형 견본','미용실 홈페이지에 가격표를 넣을 수 있나요?','네. 시술별 가격과 예약 링크를 함께 보여줄 수 있어요.'],
 ['nail-salon-homepage','네일샵 홈페이지 제작','네일 홈페이지 제작,네일샵 사이트 제작','디자인을 고르고 예약으로 이어져야 해요. 이달의 디자인 사진, 가격, 예약 방법, 위치 안내가 중요합니다.',['이달의 네일 디자인 사진','시술 가격과 소요 시간','예약 방법과 노쇼 안내','주소, 영업시간'],'네일 디자인 사진, 가격, 예약 방법','/examples/nail','네일샵 디자인 예약형 견본','네일샵 홈페이지 디자인을 자주 바꿀 수 있나요?','디자인 사진 교체 범위는 신청 시 상담해 정할 수 있어요.'],
 ['pilates-homepage','필라테스 홈페이지 제작','필라테스 사이트 제작,요가 홈페이지 제작','프로그램을 보고 체험 신청으로 이어져야 해요. 수업 종류, 강사 소개, 가격, 체험 신청 버튼 구성이 중요합니다.',['그룹·개인 레슨 프로그램 안내','강사 소개와 수업 시간표','이용 가격과 체험 신청 버튼','주소, 주차, 상담 전화'],'프로그램, 강사 사진, 가격, 시간표','/examples/pilates','필라테스 프로그램형 견본','필라테스 홈페이지에 체험 신청을 받을 수 있나요?','전화·메신저·신청 링크 등 실제로 쓰는 상담 경로를 연결할 수 있어요.'],
 ['gym-homepage','헬스장 홈페이지 제작','피트니스 홈페이지 제작,헬스장 사이트 제작,PT 홈페이지','시설을 보고 상담·등록으로 이어져야 해요. 운동 공간 사진, 회원권 가격, PT 안내, 운영시간 구성이 중요합니다.',['시설·기구 사진','회원권·PT 가격 안내','트레이너 소개','운영시간, 주소, 상담 버튼'],'시설 사진, 회원권 가격, 운영시간','/examples/gym','헬스장 멤버십형 견본','헬스장 홈페이지에 회원권 가격을 공개할 수 있나요?','네. 가격 공개 범위는 사장님이 정한 대로 반영합니다.'],
 ['bar-homepage','술집·바 홈페이지 제작','바 홈페이지 제작,술집 사이트 제작,이자카야 홈페이지','분위기와 메뉴를 보고 예약으로 이어져야 해요. 공간 사진, 대표 안주·주류 메뉴, 예약 안내가 중요합니다.',['공간 분위기 사진','대표 메뉴와 가격','단체 예약 안내','주소, 영업시간, 전화'],'공간 사진, 메뉴 가격, 예약 방법','/examples/bar','바 무드·탭메뉴형 견본','술집 홈페이지에 단체 예약 안내를 넣을 수 있나요?','네. 인원, 예약 방법, 전화 버튼을 함께 안내할 수 있어요.'],
 ['company-homepage','회사·기업 홈페이지 제작','기업 홈페이지 제작,회사 사이트 제작,법인 홈페이지','회사 소개와 사업 영역을 보고 문의로 이어져야 해요. 회사 소개, 서비스·제품, 연혁, 문의 경로 구성이 중요합니다.',['회사 소개와 핵심 사업 영역','제품·서비스 안내','연혁·인증 등 신뢰 정보','문의 전화·이메일·주소'],'회사 소개 문구, 사업 영역, 대표 이미지','/examples/company','기업 랜딩형 견본','회사 홈페이지에 문의 양식을 넣을 수 있나요?','전화·이메일 등 실제로 확인하는 문의 경로를 연결할 수 있어요. 필요한 기능 범위는 상담으로 정합니다.'],
 ['car-detailing-homepage','자동차 디테일링·랩핑 홈페이지 제작','자동차 시공 홈페이지,랩핑 홈페이지 제작,세차 홈페이지','시공 전후 사진을 보고 견적 문의로 이어져야 해요. 시공 종류, 전후 비교 사진, 가격 안내, 예약 버튼이 중요합니다.',['랩핑·PPF·디테일링 시공 종류','시공 전후 비교 사진','시공 가격 안내','예약·견적 문의 버튼과 위치'],'시공 사진, 가격표, 예약 방법','/examples/detailing','자동차 시공형 견본','자동차 시공 홈페이지에 전후 사진을 넣을 수 있나요?','네. 실제 시공 사진으로 전후 비교 구성을 만들 수 있어요.'],
 ['supercar-homepage','수입차·슈퍼카 홈페이지 제작','자동차 브랜드 홈페이지 제작,수입차 사이트 제작','차량의 존재감을 보여주고 상담으로 이어져야 해요. 큰 차량 사진·영상, 모델 소개, 상담 버튼 구성이 중요합니다.',['모델별 대표 사진·영상','차량 스펙과 가격 안내','시승·상담 신청 버튼','전시장 위치와 영업시간'],'차량 사진, 모델 정보, 상담 방법','/examples/supercar','3D 시네마틱 자동차 견본','수입차 홈페이지에 모델별 페이지를 만들 수 있나요?','견본 구조를 모델 소개에 맞게 바꿀 수 있어요. 페이지 수와 범위는 상담으로 정합니다.'],
 ['fashion-mall-homepage','의류 쇼핑몰 홈페이지 제작','패션 홈페이지 제작,의류 사이트 제작,쇼핑몰 제작','옷을 보고 구매·문의로 이어져야 해요. 상품 사진, 가격, 코디 제안, 구매 경로 안내 구성이 중요합니다.',['상품 사진과 가격','코디·세트 제안','사이즈·배송·교환 안내','구매 링크와 문의 버튼'],'상품 사진, 가격, 구매 방법','/examples/fashion','위아래 코디 맞춤 패션 견본','의류 쇼핑몰 홈페이지에서 바로 결제까지 되나요?','견본은 상품을 보여주는 구조예요. 결제·주문 기능 범위는 신청 시 상담으로 정하고, 스마트스토어 등 실제 판매 채널 링크 연결도 가능합니다.'],
 ['traditional-bar-homepage','전통주점·주막 홈페이지 제작','한옥 주막 홈페이지,전통주 홈페이지 제작','공간 분위기와 대표 메뉴를 보고 예약으로 이어져야 해요. 한옥 공간 사진, 전통주·안주 메뉴, 예약 안내가 중요합니다.',['한옥 공간 사진','전통주·대표 안주 메뉴와 가격','예약 안내와 단체 이용 정보','주소, 영업시간, 주차'],'공간 사진, 메뉴 가격, 예약 방법','/examples/cinematic','한옥 주막 시네마틱 견본','전통주점 홈페이지 분위기를 살릴 수 있나요?','네. 시네마틱 스크롤 견본처럼 공간 사진을 크게 보여주는 구조를 쓸 수 있어요.'],
]
const categoryLinks=cards([...categoryPages.map(([slug,kw])=>({url:'/'+slug,label:kw,desc:'구성·비용·견본'})),{url:'/pension-homepage',label:'펜션 홈페이지·사이트·웹 제작',desc:'예약 구조 견본 10종'}])
publish('/industry-homepage','업종별 홈페이지 제작 비용과 준비물','매장, 숙박, 자동차, 기업 등 업종별 준비물과 견본을 비교하세요. 기본 제작비는 99,000원입니다.',
 h('업종마다 홈페이지 구성이 달라요')+p('손님이 홈페이지에서 하는 행동은 업종마다 다릅니다. 중고차는 매물 비교, 카페는 메뉴 확인, 미용실은 스타일과 예약, 펜션은 객실과 예약 금액이 핵심이에요. 구조픽은 업종별 견본을 골라 우리 가게로 바꿔 보고 마음에 들 때 결제하는 간편웹제작 방식입니다.')+categoryLinks+h('업종 전체')+more.tradeIndex(esc)+h('공통 비용')+p(fee)+cta('/examples','업종별 견본 전체 보기')+guideLinks,
 {group:guideGroup,service:home,keywords:'업종별 홈페이지 제작,업종별 사이트제작,업종별 웹제작,업종별 웹만들기,'+categoryPages.map(([,kw])=>kwList(kw)).join(',')+',펜션 홈페이지 제작,펜션 사이트제작,펜션 웹제작,펜션 웹만들기,웹제작,사이트제작,웹만들기,구조픽',questions:[['업종별 홈페이지 제작 비용은 얼마인가요?','기본 제작비 99,000원을 한 번 내면 되고, 월 이용료는 없어요. 도메인 대행(연 29,000원)은 필요할 때만 선택해요.']]})
for(const [slug,kw,alt,core,essentials,prep,sampleUrl,sampleLabel,q,ans] of categoryPages){
 const v=kwVariants(kw)
 publish('/'+slug,kw+' · '+advice[slug.replace(/-homepage$/,'')][0],kw+' 구성·준비물·비용을 정리했어요. '+core+' 기본 제작비 99,000원, 직접 고쳐 보고 결제.',
  h(kw+', 무엇이 중요한가요?')+p(core)+h(advice[slug.replace(/-homepage$/,'')][0])+p(advice[slug.replace(/-homepage$/,'')][1])+h('필수 구성')+list(essentials)+h('준비물')+p(eul(prep)+' 준비하면 시작할 수 있어요. 사진과 문구는 우리 가게 것으로 바꿔 반영합니다.')+h('비용')+p(fee+' 견본 구조를 크게 벗어나는 기능은 상담 후 별도 견적을 받아요.')+cta(sampleUrl,sampleLabel+' 보기')+a('/maker.html#/new',kw+' 만들기','alt')+h('제작 전 확인하기')+a('/industry-homepage','다른 업종 비교')+' · '+a('/web-design-cost','제작비 상세 안내'),
  {group:['/industry-homepage','업종별 홈페이지·사이트·웹 제작'],service:home,keywords:kwList(kw)+','+alt+',홈페이지 제작,웹제작,간편웹제작,사이트제작,웹만들기,홈페이지 만들기,구조픽',questions:[[q,ans],...kwQuestions(kw,'기본 제작비 99,000원을 한 번 내면 되고, 월 이용료는 없어요. 도메인 대행(연 29,000원)은 필요할 때만 선택해요.')]})
}
const meCategoryPages=[
 ['profile-link-design','프로필 링크 제작','링크인바이오 제작,프로필 링크 만들기,인스타 프로필 링크','인스타그램 프로필에 링크 하나로 사진, 소개, 상품, 예약 경로를 모으는 페이지예요. 구조픽 ME는 무료로 시작할 수 있습니다.',['프로필 사진과 한 줄 소개','인스타그램·블로그·스마트스토어 링크','상품·예약·문의 블록','QR 코드와 공유 카드'],'프로필 사진, 소개 문구, 연결할 링크','/me/templates','구조픽 ME 템플릿 36종'],
 ['digital-business-card-design','디지털 명함 제작','모바일 명함 제작,디지털 명함 만들기,QR 명함','이름, 연락처, 소개, 포트폴리오를 링크와 QR로 건네는 디지털 명함이에요. 구조픽 ME 템플릿으로 무료로 시작할 수 있습니다.',['이름·직함·연락처','소개와 포트폴리오 링크','전화·메신저 버튼','QR 코드 공유'],'프로필 사진, 이름, 연락처, 소개','/me/cases/card-1','디지털 명함 예시 템플릿'],
 ['portfolio-homepage-design','포트폴리오 홈페이지 제작','포트폴리오 사이트 제작,개인 홈페이지 제작','작업물을 모아 보여주고 문의로 이어지는 개인 포트폴리오 페이지예요. 사진·영상 블록을 조합해 무료로 시작할 수 있습니다.',['대표 작업물 사진·영상','소개와 경력','문의·커미션 신청 경로','SNS 링크'],'작업물 사진, 소개 문구','/me/cases/portfolio-1','포트폴리오 예시 템플릿'],
 ['mobile-invitation-design','모바일 초대장 제작','모바일 청첩장 제작,초대장 홈페이지 제작','날짜, 장소, 사진, 참석 여부를 한 링크로 전하는 모바일 초대장이에요. 예시 템플릿을 골라 문구와 사진을 바꿀 수 있습니다.',['행사 날짜·장소 안내','사진 갤러리','참석·문의 경로','지도 링크'],'행사 정보와 사진','/me/cases/invite-1','모바일 초대장 예시 템플릿'],
 ['landing-page-design','랜딩페이지 제작','랜딩 페이지 제작,이벤트 페이지 제작,프로모션 페이지 제작','광고·SNS에서 들어온 방문자를 신청·예약·구매 한 가지 행동으로 이끄는 페이지예요. 시즌 이벤트 랜딩은 월 29,900원 서비스로 안내합니다.',['한 가지 핵심 제안과 제목','가격·기간·조건 안내','신청·예약 버튼','자주 묻는 질문'],'행사 기간, 혜택, 신청 경로','/services/season-campaign','시즌 이벤트 랜딩페이지 제작'],
]
for(const [slug,kw,alt,core,essentials,prep,sampleUrl,sampleLabel] of meCategoryPages){
 const v=kwVariants(kw)
 publish('/'+slug,kw+' · 구성과 시작 방법',kw+' 구성과 시작 방법을 정리했어요. '+core,
  h(kw+', 어떻게 구성하나요?')+p(core)+h('필수 구성')+list(essentials)+h('준비물')+p(eul(prep)+' 준비하면 시작할 수 있어요.')+cta(sampleUrl,sampleLabel+' 보기')+a('/me','구조픽 ME 무료로 시작하기','alt')+h('업종별 홈페이지·사이트·웹 제작')+categoryLinks+guideLinks,
  {group:guideGroup,keywords:kwList(kw)+','+alt+',홈페이지 제작,웹제작,사이트제작,웹만들기,구조픽 ME,구조픽',questions:[[kw+'은 어떻게 시작하나요?',core],...kwQuestions(kw,'구조픽 ME는 무료로 시작할 수 있고, 유료 템플릿·기능은 확정 후 안내합니다.')]})
}

const faq=[['웹제작 비용은 얼마인가요?','구조픽 간편웹제작 기본 제작비는 99,000원 한 번이고 월 이용료는 없어요. 도메인 대행(연 29,000원)은 필요할 때만 선택하며, 별도 주문제작은 상담 후 견적을 받아요.'],['간편웹제작과 주문제작은 뭐가 다른가요?','간편웹제작은 업종별 견본 구조를 골라 가게 사진과 문구를 반영하는 방식이라 비용이 정해져 있어요. 원하는 기능이나 구성이 견본과 크게 다르면 주문제작으로 상담해요.'],['사이트제작이 처음인데 웹만들기를 맡길 수 있나요?','네. 원하는 견본 구조를 고르고 가게 소개, 대표 사진, 전화·예약 링크를 준비하면 돼요. 직접 고쳐 보고 마음에 들 때 결제해요.'],['홈페이지를 신청하면 바로 결제하나요?','아니요. 만들고 고치는 것은 무료이고, 공개한 때부터 하루 동안 먼저 확인할 수 있어요. 계속 운영할 때 결제하며 기본형은 99,000원이며 별도 주문제작은 상담 후 견적을 받아요.'],['호스팅 비용이나 도메인도 따로 내야 하나요?','아니요. 홈페이지를 열어 두는 비용은 제작비 99,000원에 들어 있어 월 이용료나 호스팅 비용을 따로 내지 않아요. 도메인은 새 주소가 필요할 때만 도메인 대행(연 29,000원)을 선택하고, 이미 가진 도메인은 무료로 연결해요.'],['제 업종과 다른 견본을 골라도 되나요?','네. 원하는 화면 구성을 고른 뒤 매장 사진과 문구, 메뉴 등을 업종에 맞춰 바꿀 수 있어요.'],['매달 관리해 주는 서비스가 있나요?',plans.map(s=>s.shortName+' '+s.price).join(', ')+'. 홈페이지 신규 제작비와 광고비는 별도예요.'],['메뉴 사진은 한 번에 몇 장까지 올릴 수 있나요?','한 번에 최대 10장까지 올릴 수 있어요. 1장 2,900원, 10장 팩 19,900원이에요.'],['실사네컷과 미니 프로필은 어떻게 다른가요?','실사네컷은 사진을 네 장의 이미지로 완성하는 서비스예요. 미니 프로필은 캐릭터, 소개와 링크를 담아 공유하는 웹페이지예요.']]
publish('/faq','웹제작 비용·사이트제작 자주 묻는 질문','웹제작과 홈페이지 제작 신청 전에 결제 시점, 월 이용료와 업종별 견본 선택 방법을 확인하세요.',faq.map(([q,r])=>'<article>'+h(q)+p(r)+'</article>').join('')+h('서비스 바로가기')+cards(hub.slice(0,-1)),{questions:faq})
for(const [id,x] of Object.entries(legal))publish('/'+id,x.title,'구조픽 서비스 이용과 개인정보 처리에 관한 '+x.title+'입니다. '+x.sections.map(([t])=>t).join(', ')+' 항목을 확인하세요.',x.sections.map(([title,body])=>h(title)+p(body)).join(''))
await (await import('./guide/pages.mjs')).guides({publish,esc,write})
;await (await import('./portfolio/page.mjs')).portfolio({publish,esc,read,write,origin})

const map=Object.fromEntries(pages.filter(x=>!x.quiet).map(x=>[x.path,[x.title,x.desc,x.card]]))
write('search/routes.js',`(()=>{
const info=${JSON.stringify(map).replaceAll('<','\\u003c')}
const routes=${JSON.stringify(Object.fromEntries(services.map(x=>['#/service/'+x.id,x.url])))}
const base=document.querySelector('link[rel=canonical]')
if(!base)return
const initial=new URL(base.href).pathname
const robot=document.querySelector('meta[name=robots]')
const ld=document.querySelector('script[type="application/ld+json"]')
const markup=ld?.textContent
function refresh(){
 const hash=location.hash.split('?')[0],q=new URLSearchParams(location.search)
 const personal=/^#(join=|room=|\\/(admin|login|signup|mypage|auth|my|photo\\/jobs))/.test(hash)||['join','gpForm','miniShop','miniIndustry'].some(k=>q.has(k))
 robot.content=personal?'noindex,nofollow':'index,follow,max-image-preview:large'
 document.querySelector('.gp-links')?.toggleAttribute('hidden',personal)
 if(personal)return
 const slug=routes[hash]||({'#/terms':'/terms','#/privacy':'/privacy','#/pricing':'/menu-photo/pricing','#/studio':'/menu-photo/studio'})[hash]||
 (initial==='/order.html'&&q.has('sample')?'/examples/'+q.get('sample'):initial)
 const path=Object.hasOwn(info,slug)?slug:initial
 const [name,summary,img]=info[path]
 base.href='https://gujo.me'+path
 if(ld)ld.textContent=initial===path?markup:'{}'
 const title=name+' | 구조픽'
 if(initial!=='/profile')document.title=title
 for(const m of document.head.querySelectorAll('meta')){
 const key=m.getAttribute('property')||m.name
 if(['description','og:description','twitter:description'].includes(key))m.content=summary
 if(['og:title','twitter:title'].includes(key))m.content=title
 if(['og:image','twitter:image'].includes(key))m.content='https://gujo.me'+img
 if(key==='og:url')m.content=base.href
 }
}
addEventListener('hashchange',()=>setTimeout(refresh,100));addEventListener('load',()=>setTimeout(refresh,250));refresh()
})()`)
for(const f of ['forge13.html','fashion14.html']){
 write(f,read(f).replace(/<head>/i,'<head><meta name="robots" content="noindex,follow">'))
}
const feed=[...pages].sort((a,b)=>Number(b.path.startsWith('/insights/'))-Number(a.path.startsWith('/insights/'))).filter(x=>!x.quiet&&!['/privacy','/terms'].includes(x.path))
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'+pages.map(x=>'  <url><loc>'+esc(x.url)+'</loc><changefreq>'+(['/', '/web-design','/easy-web-design','/site-making','/web-making'].includes(x.path)?'weekly':'monthly')+'</changefreq><priority>'+(x.path==='/'?'1.0':['/web-design','/easy-web-design','/site-making','/web-making','/order.html','/pricing','/examples'].includes(x.path)?'0.9':'0.7')+'</priority><image:image><image:loc>'+origin+x.card+'</image:loc><image:title>'+esc(x.title)+'</image:title></image:image></url>').join('\n')+'\n</urlset>\n')
const bots=['Googlebot','Googlebot-Image','Yeti','Daumoa','bingbot','BingPreview','GPTBot','OAI-SearchBot','ChatGPT-User','ClaudeBot','PerplexityBot','Google-Extended','Applebot','facebookexternalhit','Twitterbot','LinkedInBot','Slackbot','Discordbot','TelegramBot','WhatsApp','kakaotalk-scrap']
write('robots.txt',['User-agent: *','Allow: /','Disallow: /api/','',...bots.filter(b=>!guard.TRAIN.includes(b)&&!guard.FETCH.includes(b)).flatMap(b=>['User-agent: '+b,'Allow: /','Disallow: /api/','']),guard.robots(),'Sitemap: '+origin+'/sitemap.xml','Sitemap: '+origin+'/blog-sitemap.xml',''].join('\n'))
write('gujopick-indexnow-key.txt','gujopick-indexnow-20261227')
write('gujopick-indexnow-20261227.txt','gujopick-indexnow-20261227') // 빙은 열쇠와 이름이 같은 파일을 먼저 찾는다
write('site.webmanifest',JSON.stringify({name:'구조픽',short_name:'구조픽',description:'소상공인 홈페이지 제작, 영상제작, 광고물 제작',lang:'ko-KR',start_url:'/',display:'standalone',background_color:'#ffffff',theme_color:'#1b4fce',icons:[{src:'/icon-192.png?v='+brand.version,sizes:'192x192',type:'image/png',purpose:'any'},{src:'/icon-512.png?v='+brand.version,sizes:'512x512',type:'image/png',purpose:'any'},{src:'/icon-maskable-512.png?v='+brand.version,sizes:'512x512',type:'image/png',purpose:'maskable'}]}))
write('feed.xml','<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>구조픽 가이드</title><link>'+origin+'/</link><description>소상공인 마케팅 가이드, 제작 비용과 업종별 견본</description><language>ko-KR</language><atom:link href="'+origin+'/feed.xml" rel="self" type="application/rss+xml"/>'+feed.map(x=>'<item><title>'+esc(x.title)+'</title><link>'+esc(x.url)+'</link><guid isPermaLink="true">'+esc(x.url)+'</guid><description>'+esc(x.desc)+'</description></item>').join('')+'</channel></rss>\n')
write('404.html','<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>페이지를 찾을 수 없어요 | 구조픽</title><meta name="robots" content="noindex,follow">'+brand.links+'<link rel="stylesheet" href="/search/pages.css"></head><body><header><a href="/"><img src="'+brand.mark+'" width="30" height="30" alt="" style="display:inline-block;width:30px;height:30px;vertical-align:-7px;margin-right:6px">구조픽</a><a href="/#apply">제작 상담 신청 ↗</a></header><main><small>404</small><h1>페이지를 찾을 수 없어요</h1><p class="lead">주소가 바뀌었거나 삭제된 페이지예요. 아래에서 원하는 곳으로 이동해 주세요.</p>'+cards(hub)+'</main>'+links+'</body></html>')
write('llms.txt','# 구조픽 (GUJOPICK)\n\n> 구조픽은 소상공인을 위한 간편 웹제작(사이트제작·홈페이지 제작), 영상제작, 광고물 제작과 매장 마케팅 서비스입니다. 디자인을 골라 우리 가게로 바꿔 보고, 마음에 들 때 결제합니다. '+fee+'\n\n'+['서비스 및 이용 안내','업종별 홈페이지 견본','업종별 홈페이지 제작 안내'].map((group,i)=>'## '+group+'\n\n'+pages.filter(x=>(x.path.startsWith('/examples/')?1:x.path.startsWith('/homepage/')?2:0)===i).map(x=>'- ['+x.title+']('+x.url+'): '+x.desc).join('\n')).join('\n\n')+'\n')

GlobalFonts.register(fs.readFileSync('public/mini-kr.woff2'),'GpHangul')
write('llms-full.txt','# 구조픽 (GUJOPICK) 전체 안내\n\n> 구조픽은 소상공인 간편 웹제작·사이트제작, 영상제작, 광고물 제작 서비스입니다. 디자인을 골라 우리 가게로 바꿔 보고, 마음에 들 때 결제합니다. '+fee+'\n\n## 핵심 키워드\n\n웹제작, 간편웹제작, 웹사이트 제작, 홈페이지 만들기, 사이트 만들기, 플랫폼 제작, 플랫폼 사이트 제작, AI 사이트 제작, AI 웹제작, AI 홈페이지 제작, 사이트제작, 웹만들기, 홈페이지 제작, 영상제작, 광고 영상 제작, 광고물 제작, 광고물제작, 소상공인 홈페이지, 업종별 홈페이지 제작, 중고차 홈페이지 제작, 카페 홈페이지 제작, 음식점 홈페이지 제작, 베이커리 홈페이지 제작, 미용실 홈페이지 제작, 네일샵 홈페이지 제작, 필라테스 홈페이지 제작, 헬스장 홈페이지 제작, 술집·바 홈페이지 제작, 회사·기업 홈페이지 제작, 자동차 디테일링·랩핑 홈페이지 제작, 수입차·슈퍼카 홈페이지 제작, 의류 쇼핑몰 홈페이지 제작, 전통주점·주막 홈페이지 제작, 펜션 홈페이지 제작, 프로필 링크 제작, 디지털 명함 제작, 포트폴리오 홈페이지 제작, 모바일 초대장 제작, 랜딩페이지 제작, 중고차 사이트제작, 중고차 웹제작, 중고차 웹만들기, 중고차 홈페이지 만들기, 카페 사이트제작, 카페 웹제작, 카페 웹만들기, 음식점 사이트제작, 음식점 웹제작, 음식점 웹만들기, 베이커리 사이트제작, 베이커리 웹제작, 미용실 사이트제작, 미용실 웹제작, 미용실 웹만들기, 네일샵 사이트제작, 네일샵 웹제작, 필라테스 사이트제작, 필라테스 웹제작, 헬스장 사이트제작, 헬스장 웹제작, 술집 사이트제작, 술집 웹제작, 회사 사이트제작, 회사 웹제작, 회사 웹만들기, 자동차 디테일링 사이트제작, 수입차 사이트제작, 의류 쇼핑몰 사이트제작, 의류 쇼핑몰 웹제작, 전통주점 사이트제작, 펜션 사이트제작, 펜션 웹제작, 펜션 웹만들기, 펜션 홈페이지 만들기, 프로필 링크 만들기, 디지털 명함 만들기, 포트폴리오 사이트제작, 포트폴리오 웹제작, 모바일 초대장 만들기, 랜딩페이지 만들기\n\n## 자주 묻는 질문\n\n'+faq.map(([q,r])=>'### '+q+'\n\n'+r).join('\n\n')+'\n\n## 전체 페이지\n\n'+pages.map(x=>'- ['+x.title+']('+x.url+'): '+x.desc).join('\n')+'\n')
write('llms-full.txt',read('llms-full.txt')+'\n## 구조픽 ME 실사용 가이드\n\n'+meTopics.map(t=>'### '+t.title+'\nhttps://gujo.me/me/'+t.slug+'\n'+t.sections.map(([q,r])=>q+'\n'+r).join('\n\n')+'\n'+t.questions.map(([q,r])=>q+'\n'+r).join('\n')).join('\n\n')+'\n')
GlobalFonts.register(fs.readFileSync('public/mini-title.woff2'),'GpLatin')
const shareMark=await loadImage('brand/share-mark.png')
// 아직 public 으로 옮기기 전인 사진은 원본 폴더에서 읽는다. 어디에도 없으면 글자만 있는 카드로 만든다.
const find=u=>u&&['public'+u,u.slice(1),u.replace(/^\/sites\/([^/]+)\/card/,'site-cards/$1')].find(f=>fs.existsSync(f))
for(const page of [...pages,...held]){
 const picture=find(page.photo)
 const c=createCanvas(1200,630),g=c.getContext('2d')
 g.fillStyle='#1246de';g.fillRect(0,0,1200,630)
 if(picture){
  const img=await loadImage(picture)
  const ratio=Math.max(445/img.width,630/img.height)
  g.save();g.beginPath();g.rect(755,0,445,630);g.clip()
  g.drawImage(img,755+(445-img.width*ratio)/2,(630-img.height*ratio)/2,img.width*ratio,img.height*ratio);g.restore()
 }
 g.drawImage(shareMark,56,36,84,84);g.fillStyle='#fff';g.font='38px GpLatin';g.fillText('GUJOPICK',152,92)
 g.font='60px GpHangul, GpLatin, sans-serif'
 let line='',y=200
 const max=picture?632:1060
 for(const word of page.title.split(' ')){
  if(line&&g.measureText(line+' '+word).width>max){g.fillText(line,62,y,max);y+=76;line=''}
  line+=(line?' ':'')+word
 }
 g.fillText(line,62,y,max)
 g.fillStyle='#cfebff';g.font='31px GpHangul, sans-serif';g.fillText('구조픽   /   gujo.me',66,559)
 write(page.card.slice(1),c.toBuffer('image/jpeg',90))
}
console.log('Published',pages.length,'search pages')
