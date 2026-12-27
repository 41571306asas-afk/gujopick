// 홈페이지 문서 → 완성된 HTML. 서버에서 만들어 검색엔진이 첫 응답만으로 내용을 읽을 수 있다.
import {blocks,renderSection,esc,target,frameOf,icon} from './blocks.mjs'
import {words,fill,palette,FONTS,normalize} from './model.mjs'
import {runtime} from './runtime.mjs'
const FONT_CSS={
 plex:'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap',
 pretendard:'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css',
 serif:'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Noto+Serif+KR:wght@400;600;700;900&display=swap',
 round:'https://fonts.googleapis.com/css2?family=Gowun+Dodum&family=IBM+Plex+Mono:wght@400;500;600&display=swap'
}
// 사진 초점은 모든 스타일이 같은 규칙을 쓴다. 모바일 초점(--mx,--my)이 있으면 좁은 화면에서 바꿔 적용한다.
export const BASE_CSS='.pic img{object-position:var(--fx,50%) var(--fy,50%);transform:scale(var(--z,1));transform-origin:var(--fx,50%) var(--fy,50%)}@media(max-width:900px){.pic img{object-position:var(--mx,var(--fx,50%)) var(--my,var(--fy,50%));transform:scale(var(--mz,var(--z,1)));transform-origin:var(--mx,var(--fx,50%)) var(--my,var(--fy,50%))}}'
// media: templates/media/media.json 의 items. paid 화면에서는 sample 사진을 쓰지 않는다.
export function mediaUrl(src,big,{media={},paid=false,base=''}={}){
 const name=/^media:([a-z0-9-]+)$/.exec(src||'')?.[1]
 if(!name)return null
 const m=media[name]
 if(!m||paid&&m.scope!=='customer')return ''
 return base+'/tpl/media/'+name+(big?'':'-s')+'.webp'
}
function context(doc,o){
 const w=words(doc)
 return {doc,w,edit:!!o.edit,lead:o.lead||'',paid:!!o.paid,
  alt:src=>/^media:/.test(src)?o.media?.[src.slice(6)]?.alt||'':'',
  img:(src,big)=>{const m=mediaUrl(src,big,o);return m!==null?m:(o.image?o.image(src)||'':'')}}
}
// 표시할 사진이 없는 갤러리·비교 항목은 공개 화면에서 뺀다.
function visible(doc,c){
 if(c.edit)return doc
 const ok=v=>v&&c.img(v.src)
 return {...doc,data:{...doc.data,gallery:doc.data.gallery.filter(x=>ok(x.image)),compare:doc.data.compare.filter(x=>ok(x.before)&&ok(x.after))}}
}
export function themeVars(theme){
 const p=palette(theme.accent)
 return `--accent:${p.accent};--on:${p.on};--deep:${p.deep};--glow:${p.glow};--wash:${p.wash};--font:${FONTS[theme.font].css}`
}
export function renderBody(raw,o={}){
 const c=context(raw,o);const doc=c.doc=visible(raw,c)
 const i=doc.info,w=c.w,t=v=>esc(fill(v,w))
 const logo=doc.logo&&c.img(doc.logo.src,true)
 const shown=new Set(doc.sections.filter(s=>c.edit||renderSection(c,s)).map(s=>s.id))
 const menu=doc.menu.filter(m=>shown.has(m.to))
 const main=doc.sections.find(s=>s.type==='hero')?.d.cta,call=target(c,'call'),ask=main&&target(c,main.to)||target(c,'inquiry')
 const name=esc(i.shop||'업체명')
 const social=[['instagram','인스타그램'],['youtube','유튜브'],['blog','블로그'],['kakao','카카오톡'],['place','네이버 플레이스'],['store','구매 페이지']].filter(([k])=>i[k])
 const law=[i.shop&&'상호 '+i.shop,i.owner&&'대표 '+i.owner,i.registration&&'사업자등록번호 '+i.registration,i.address,i.phone,i.email].filter(Boolean)
 const sections=doc.sections.map(s=>renderSection(c,s)).join('\n'),mark=`<a class="brand" href="#hero"${c.edit?' data-i="logo"':''}>${logo?`<img src="${esc(logo)}" alt="${name}">`:`<b>${name}</b>`}</a>`
 const nav=menu.length?`<nav class="menu" aria-label="주요 메뉴"${c.edit?' data-menu':''}>${menu.map(m=>`<a href="#${m.to}">${t(m.label)}</a>`).join('')}</nav><button class="burger" type="button" aria-expanded="false" aria-label="메뉴 열기"><i></i></button>`:''
 if(frameOf(doc.tpl.style)==='shop'){
  // 쇼핑몰형 틀: 로고 옆 메뉴, 검색과 문의 버튼, 2단 하단, 모바일 하단 탭.
  const box=doc.sections.find(s=>s.type==='items'&&shown.has(s.id)&&doc.data.items.length>5),list=doc.sections.find(s=>['items','board','price'].includes(s.type)&&shown.has(s.id)),label=t(main?.label||'{action}'),faq=doc.sections.find(s=>s.type==='faq'&&shown.has(s.id)),talk=i.kakao||ask
  const ext=u=>/^https:/.test(u)?' target="_blank" rel="noopener noreferrer"':''
  return `<a class="skip" href="#main">본문으로 바로가기</a>
<header class="top" data-top><div class="top-in">${mark}${nav}<div class="tools">${box?`<button type="button" class="t-i" data-find aria-label="상품 검색">${icon('find')}</button>`:''}${call?`<a class="t-i" href="${esc(call)}" aria-label="전화 ${esc(i.phone)}">${icon('call')}</a>`:''}${ask?`<a class="t-ask" href="${esc(ask)}"${ext(ask)}>${label}</a>`:''}</div></div></header>
<main id="main">${sections}</main>
<footer class="foot"><div class="wrap foot-in"><div><p class="foot-n">${name}</p><p class="law">${law.map(esc).join('<span> · </span>')}</p>${social.length?`<ul>${social.map(([k,l])=>`<li><a href="${esc(i[k])}" target="_blank" rel="noopener noreferrer">${l}</a></li>`).join('')}</ul>`:''}</div>
${call||i.hours||ask?`<div class="help"><h2>고객센터</h2>${call?`<p class="help-n"><a href="${esc(call)}">${esc(i.phone)}</a></p>`:''}<dl>${i.hours?`<div><dt>운영시간</dt><dd>${esc(i.hours)}</dd></div>`:''}${i.closed?`<div><dt>휴무일</dt><dd>${esc(i.closed)}</dd></div>`:''}</dl><div class="help-b">${ask?`<a href="${esc(ask)}"${ext(ask)}>${label}</a>`:''}${faq?`<a href="#${faq.id}">자주 묻는 질문</a>`:''}</div></div>`:''}</div></footer>
<div class="float"><button type="button" data-up hidden aria-label="맨 위로">${icon('up')}</button>${talk?`<a href="${esc(talk)}"${ext(talk)} aria-label="${i.kakao?'카카오톡 상담':label}">${icon('ask')}</a>`:''}</div>
<nav class="dock" aria-label="빠른 이동"><a href="#hero">${icon('home')}<span>홈</span></a>${list?`<a href="#${list.id}">${icon('list')}<span>${t(menu.find(m=>m.to===list.id)?.label||'{items}')}</span></a>`:''}${ask&&ask!==call?`<a href="${esc(ask)}"${ext(ask)}>${icon('ask')}<span>${esc((i=>i.length>7?'문의하기':i)(fill(main?.label||'{action}',w)))}</span></a>`:''}${call?`<a href="${esc(call)}">${icon('call')}<span>전화</span></a>`:''}</nav>`
 }
 return `<a class="skip" href="#main">본문으로 바로가기</a>
<header class="top" data-top>${mark}
${nav}
${call?`<a class="top-call" href="${esc(call)}">${esc(i.phone)}</a>`:''}</header>
<main id="main">${sections}</main>
<footer class="foot"><div class="wrap"><p class="foot-n">${name}</p>${social.length?`<ul>${social.map(([k,l])=>`<li><a href="${esc(i[k])}" target="_blank" rel="noopener noreferrer">${l}</a></li>`).join('')}</ul>`:''}<p class="law">${law.map(esc).join('<span> · </span>')}</p></div></footer>
${call||ask?`<nav class="dock" aria-label="빠른 문의">${call?`<a href="${esc(call)}">전화</a>`:''}${ask&&ask!==call?`<a class="on" href="${esc(ask)}">${t(main?.label||'{action}')}</a>`:''}</nav>`:''}`
}
const absolute=(u,base)=>/^https?:|^data:/.test(u)?u:base+u
export function seo(doc,o={}){
 const c=context(doc,o),i=doc.info,w=c.w,t=v=>fill(v,w).replace(/\s+/g,' ').trim()
 const region=(i.address||'').split(' ').slice(0,2).map(x=>x.replace(/(특별시|광역시|특별자치시|특별자치도)$/,'')).join(' ').trim()
 const hero=doc.sections.find(s=>s.type==='hero')
 const title=[i.shop,[region,doc.ind.label].filter(Boolean).join(' ')].filter(Boolean).join(' | ').slice(0,60)
 const names=doc.data.items.slice(0,5).map(x=>t(x.name)).filter(Boolean)
 const desc=[i.intro||t(hero?.d.body||''),names.length?words(doc).items+': '+names.join(', '):'',i.address,i.hours].filter(Boolean).join(' · ').slice(0,155)
 const pic=hero?.d.image&&c.img(hero.d.image.src,true)
 const origin=o.canonical?new URL(o.canonical).origin:'https://gujopick.com'
 const same=[i.place,i.kakao,i.instagram,i.youtube,i.blog].filter(Boolean)
 const prune=x=>Object.fromEntries(Object.entries(x).filter(([,v])=>v!==undefined&&v!==''&&!(Array.isArray(v)&&!v.length)))
 // 고객이 입력한 값만 넣는다. 평점·수상·판매량은 만들지 않는다.
 const biz=prune({'@type':doc.schema,name:i.shop,description:desc,telephone:i.phone,email:i.email,url:o.canonical||undefined,image:pic?absolute(pic,origin):undefined,
  address:i.address?{'@type':'PostalAddress',streetAddress:i.address,addressCountry:'KR'}:undefined,openingHours:undefined,sameAs:same,hasMap:target(c,'map')||undefined,
  hasOfferCatalog:names.length?{'@type':'OfferCatalog',name:t('{items}'),itemListElement:doc.data.items.slice(0,30).map(x=>({'@type':'Offer',itemOffered:prune({'@type':'Service',name:t(x.name),description:t(x.desc||'')}),...(/^[\d,]+원$/.test(x.price||'')?{price:x.price.replace(/\D/g,''),priceCurrency:'KRW'}:{})}))}:undefined})
 const faq=doc.sections.some(s=>s.type==='faq'&&!s.hide)?doc.data.faq.filter(x=>t(x.body||'')):[]
 const graph=[biz,...(faq.length?[{'@type':'FAQPage',mainEntity:faq.map(x=>({'@type':'Question',name:t(x.title),acceptedAnswer:{'@type':'Answer',text:t(x.body)}}))}]:[])]
 return {title,desc,image:pic?absolute(pic,origin):'',keywords:[region&&region+' '+doc.ind.label,doc.ind.label,...names].filter(Boolean).join(', '),graph:{'@context':'https://schema.org','@graph':graph}}
}
export function renderPage(raw,o={}){
 const doc=normalize(raw),m=seo(doc,o),nonce=o.nonce?` nonce="${o.nonce}"`:''
 return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${o.head||''}
<title>${esc(m.title)}</title><meta name="description" content="${esc(m.desc)}"><meta name="keywords" content="${esc(m.keywords)}">
${o.canonical?`<link rel="canonical" href="${esc(o.canonical)}"><meta name="robots" content="index,follow,max-image-preview:large"><meta property="og:url" content="${esc(o.canonical)}">`:'<meta name="robots" content="noindex,nofollow">'}
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="${esc(doc.info.shop||'')}"><meta property="og:title" content="${esc(m.title)}"><meta property="og:description" content="${esc(m.desc)}">${m.image?`<meta property="og:image" content="${esc(m.image)}"><meta name="twitter:card" content="summary_large_image">`:''}
<meta name="theme-color" content="${doc.theme.accent}"><script type="application/ld+json">${JSON.stringify(m.graph).replaceAll('<','\\u003c')}</script>
<link rel="stylesheet" href="${FONT_CSS[doc.theme.font]}"><style>:root{${themeVars(doc.theme)}}${BASE_CSS}${o.css||''}</style></head>
<body data-tpl="${esc(doc.tpl.id)}"${doc.theme.motion?' data-motion':''}>${o.trial?'<p class="trial">무료 체험 중인 홈페이지입니다</p>':o.note?`<p class="trial">${esc(o.note)}</p>`:''}${renderBody(doc,o)}
${o.edit?'':`<script${nonce}>(${runtime.toString().replaceAll('</','<\\/')})(window)</script>`}</body></html>`
}
export {FONT_CSS,blocks}
