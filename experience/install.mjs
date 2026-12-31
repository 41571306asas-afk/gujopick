import {standaloneSamples} from '../portfolio/sample-pages.mjs'
import {loopSources} from './loop.mjs'
import {live,LIVE,tradeCount} from './live.mjs'
import {homeShelf} from '../hub/site/shelf.mjs'
import {WAYS,won} from '../studio/site/price.mjs'
import {FRONT,SAMPLES,frontCard} from '../studio/showcase.mjs'
import fs from 'node:fs'
import {links as brandLinks} from '../brand/install.mjs'
import {createHash} from 'node:crypto'
const read=f=>fs.readFileSync(f,'utf8'),write=(f,t)=>fs.writeFileSync(f,t)
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,12)
const file='public/assets/index-vf1xhrg0.js'
let js=read(file)
function swap(a,b){
 if(js.split(a).length!==2)throw Error('Header anchor '+a.slice(0,38))
 js=js.replace(a,()=>b)
}
swap('className:"sticky top-0 z-40 border-b border-[var(--border)] bg-white/95 pt-safe backdrop-blur"','className:"gp-bar"')
const hero=read('experience/hero.html').replace('<!--웹플랫폼-->',()=>homeShelf()).replace(/(<\w+ data-count>)\d+/g,(_,x)=>x+SAMPLES.length),care=read('experience/film.html')
const made=live('public')
const a=js.indexOf('n("div",{className:`${tr} grid items-center gap-8 pb-8 pt-8')
const b=js.indexOf('s("div",{className:tr,children:s("dl"',a)
if(a<0||b<a)throw Error('Missing home')
// Same 621 frames, capped peak bitrate. Keep original sources as fallbacks.
const [normal,lite]=['brand','brand-lite'].map(name=>{
 const bytes=fs.readFileSync('experience/'+name+'.mp4')
 const url='/assets/video-brand-'+hash(bytes)+'.mp4'
 write('public'+url,bytes)
 return url
})
// 값을 한 번만 만들어 둔다. 그릴 때마다 새로 만들면 화면이 바뀔 때마다 첫 화면을 통째로 다시 그려서, 손님이 적던 업종이 지워진다.
swap(js.slice(a,b),`n("div",{className:"gp-stage",children:[
 s("div",{dangerouslySetInnerHTML:globalThis.gpHeroHtml??={__html:${JSON.stringify(hero)}}},"make"),
 n("div",{className:"gp-intro gp-care",children:[
 s("div",{className:"gp-words",dangerouslySetInnerHTML:globalThis.gpCareHtml??={__html:${JSON.stringify(care)}},onClick:q=>{if(q.target.closest("[data-start]"))e()}}),
 s("div",{className:"gp-visual",children:s(gpBrandFilm,{hd:$R,original:dR,standard:"${normal}",compact:"${lite}",poster:oR})})
]},"care")]}),`)
// 지표와 자주 묻는 질문을 지금의 제작 방식에 맞춘다.
swap('{value:99000,suffix:"원",label:"구조픽 웹사이트"},{value:2,suffix:"가지",label:"시안 비교 후 결정"}',`{value:99000,suffix:"원",label:"홈페이지 제작비"},{value:${tradeCount()},suffix:"개",label:"문구와 사진이 준비된 업종"}`)
swap('a:"홈페이지는 두 가지 구조 시안을 먼저 보여드립니다. 마음에 들 때만 결제하시면 되고, 결제 후에도 구조 교체 1회는 무료입니다."','a:"직접 만드실 때는 결제 전에 마음껏 고치고 미리 볼 수 있습니다. 공개한 때부터 하루는 무료로 열리고, 계속 운영할 때만 결제합니다. 제작을 맡기시면 범위와 일정을 상담한 뒤 견적을 안내해 드립니다."')
swap('홈페이지는 두 가지 구조 시안을 비교해 보여드립니다. 마음에 드는 방향을 골라주세요.','직접 만드는 홈페이지는 고치면서 바로 확인하고, 맡기신 작업은 시안을 먼저 보여드립니다.')
swap('check:"시안 2가지 비교 후 결제"','check:"고치는 것까지 0원, 계속 운영할 때 결제"')
swap('a:"네, 주문제작도 가능합니다. 원하는 방향을 신청 폼에 적어주시면 상담 후 비용을 안내드립니다."','a:"네. 참고할 사이트 주소를 넣으면 배치와 색, 움직임을 참고해 우리 업종으로 새로 만듭니다. 기본 제작비를 포함해 총 199,000원이고, 그 사이트의 로고와 사진, 문구는 가져오지 않습니다. 완전히 새로 그리는 주문제작은 상담 후 비용을 안내드립니다."')
// Keep its live values and accessible labels. Start only once the row is visible.
const metricsStart=js.indexOf('function qA({to:e,suffix:r=""})')
const metricsEnd=js.indexOf('function RA({onApply:e})',metricsStart)
if(metricsStart<0||metricsEnd<metricsStart)throw Error('Missing home metrics')
swap(js.slice(metricsStart,metricsEnd),read('experience/film.js').replace('__LOOP_SOURCES__',JSON.stringify(loopSources('public/assets')))+'\n'+read('experience/counter.js'))
write(file,js)
const assets=['ui.js','ui.css'].map(f=>{
 const text=read('experience/'+f).replace('/*BAR*/',()=>read('experience/bar.js').replace(/\{\{(trade|hub)\}\}/g,(_,k)=>won(WAYS[k].price))),name='gp-'+hash(text)+'.'+f.split('.')[1]
 write('public/'+name,text)
 return '/'+name
})
// 블로그(api/blog.js)는 서버에서 그리므로 이름이 바뀌지 않는 사본을 쓴다
fs.mkdirSync('public/blog-assets',{recursive:true});for(const f of assets)fs.copyFileSync('public'+f,'public/blog-assets/ui.'+f.split('.')[1]);fs.copyFileSync('blog/blog.css','public/blog-assets/blog.css')
const homeAssets=[['home.js',t=>t.replace('/*LIVE*/[]',()=>JSON.stringify(made)).replace('/*TPL*/',LIVE).replace('/*FRONT*/[]',()=>JSON.stringify(FRONT.map(([word,ink,ids])=>({word,ink,cards:ids.map(frontCard)})))).replace('/*COUNT*/93',()=>String(SAMPLES.length))],['home.css',t=>t]].map(([f,fill])=>{const text=fill(read('experience/'+f)),name='gp-'+hash(text)+'.'+f.split('.')[1];write('public/'+name,text);return '/'+name})
const homeInject='<link rel="stylesheet" href="'+homeAssets[1]+'"><script defer src="'+homeAssets[0]+'"></script>'
const inject='<link rel="stylesheet" href="'+assets[1]+'"><script defer src="'+assets[0]+'"></script>'
function previewAsset(name,text){
 const url='/sample-'+hash(text)+'.'+name
 write('public'+url,text)
 return url
}
const tools=previewAsset('js',read('experience/sample-tools.js'))
const previewCss=previewAsset('css',read('experience/sample-tools.css'))
const palette='/paint.js?v='+hash(read('public/paint.js'))
let count=0
for(const path of fs.readdirSync('public',{recursive:true})){
 if(!path.endsWith('.html')||/^(tm\.html|sales\.html|me-admin\.html|reset\.html|leave\.html|me-view\.html|mini-|_next\/|live\/|maker|projects\.html|buy\.html|member\.html|talk\.html|shop-terms\.html|template-demo|original-demo|selfdemo-|self-demo|demo-original|motion-|photo-demo|qa-|me-home\.html|platform\/demo)/.test(path))continue // me-home과 웹플랫폼 견본은 자기 헤더와 메뉴를 쓴다
 const p='public/'+path
 let html=read(p)
 if(path==='forge13.html')html=html.replace('<html lang="ko">','<html lang="ko"><head>').replace('<header>','</head><body><header>')
 if(!/<\/head>/i.test(html))throw Error('Missing head: '+path)
 const mode=path==='index.html'||path==='portfolio.html'||path==='examples.html'||path.startsWith('portfolio/')||['contact.html','diagnosis.html'].includes(path)?'overlay':
  path==='me.html'?'editor':
  standaloneSamples.has(path)||/^(demo-|dealer\/|stay\/|bike\/|wear\/|samples\/|sites\/|pension\/(?!index)|fashion14|forge13)/.test(path)?'sample': // 갤러리에 올린 견본은 폴더가 어디든 사이트 머리글을 붙이지 않는다
  path==='order.html'?'order':
  /^(me-service\.|me\/|menu-photo\.|profile\.|booth\.)/.test(path)?'tools':'simple'
 const standalone=standaloneSamples.has(path)
 if(standalone)html=html.replace('<body','<body data-gp-sample="'+standaloneSamples.get(path)+'"')
 if(standalone||html.includes('data-gp-demo="')||mode==='order'){
  const scripts=standalone?`<script defer src="${tools}"></script><script defer src="${palette}"></script>`:''
  html=html.replace('/paint.js?v=2',palette).replace('</head>',()=>`<link rel="stylesheet" href="${previewCss}">${scripts}</head>`)
 }
 html=html.replace('<body', '<body data-gp-layout="'+mode+'"').replace(/<link\b[^>]*\brel=["'](?:shortcut icon|icon|apple-touch-icon)["'][^>]*>/gi,'')
 .replace(/<\/head>/i,()=>brandLinks+inject+(path==='index.html'?homeInject:'')+'</head>')
 .replace(/index-vf1xhrg0\.js(\?v=\w+)?/g,'index-vf1xhrg0.js?v='+hash(js))
 .replace(/<link rel="preload" as="image" fetchpriority="high" href="\/assets\/video-brand-poster-[^"]+">/,'')
 write(p,html);count++
}
console.log('Public navigation installed',count)
