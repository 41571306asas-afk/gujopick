import {clipHtml} from './film.mjs'
import {policyLinks,policyNote} from './policy-bar.mjs'
import {poweredBy} from './powered.mjs'
// 홈페이지 문서 → 완성된 HTML. 서버에서 만들어 검색엔진이 첫 응답만으로 내용을 읽을 수 있다.
import {blocks,renderSection,esc,target,frameOf,icon} from './blocks.mjs'
import {words,fill,palette,FONTS,normalize} from './model.mjs'
import {runtime} from './runtime.mjs'
import {stockUrl,stockAlt,creditHtml,CREDIT_CSS} from './photos.mjs'
import {sizeCss,grow,hemRun} from './size.mjs'
import {tail} from './extra.mjs'
import {botTail} from './bot.mjs'
import {referVars,referTags,referFrame} from './refer.mjs'
import {fitPaper,pageCss,paperRef} from './paper.mjs'
const FONT_CSS={
 plex:'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap',
 pretendard:'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css',
 serif:'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Noto+Serif+KR:wght@400;600;700;900&display=swap',
 jua:'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&family=Jua&display=swap',
 round:'https://fonts.googleapis.com/css2?family=Gowun+Dodum&family=IBM+Plex+Mono:wght@400;500;600&display=swap',
 dohyeon:'https://fonts.googleapis.com/css2?family=Do+Hyeon&family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap',
 black:'https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap',
 pen:'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&family=Nanum+Pen+Script&display=swap'
}
// 사진 초점은 모든 스타일이 같은 규칙을 쓴다. 모바일 초점(--mx,--my)이 있으면 좁은 화면에서 바꿔 적용한다.
export const BASE_CSS=CREDIT_CSS+'.pic img{object-position:var(--fx,50%) var(--fy,50%);transform:scale(var(--z,1));transform-origin:var(--fx,50%) var(--fy,50%)}@media(max-width:900px){.pic img{object-position:var(--mx,var(--fx,50%)) var(--my,var(--fy,50%));transform:scale(var(--mz,var(--z,1)));transform-origin:var(--mx,var(--fx,50%)) var(--my,var(--fy,50%))}}'
// media: templates/media/media.json 의 items. paid 화면에서는 sample 사진을 쓰지 않는다.
export function mediaUrl(src,big,{media={},paid=false,base=''}={}){
 const name=/^media:([a-z0-9-]+)$/.exec(src||'')?.[1]
 if(!name)return null
 const m=media[name];if(!m){const u=stockUrl(name,big,base);if(u)return u}
 if(!m||paid&&m.scope!=='customer')return ''
 return base+'/tpl/media/'+name+(big?'':'-s')+'.webp'
}
function context(doc,o){
 const w=words(doc)
 return {doc,w,edit:!!o.edit,lead:o.lead||'',paid:!!o.paid,
  alt:src=>/^media:/.test(src)?o.media?.[src.slice(6)]?.alt||stockAlt(src.slice(6)):'',
  img:(src,big)=>{const m=mediaUrl(src,big,o);return m!==null?m:(o.image?o.image(src)||'':'')}}
}
// 표시할 사진이 없는 갤러리·비교 항목은 공개 화면에서 뺀다.
function visible(doc,c){
 if(c.edit)return doc
 const ok=v=>v&&c.img(v.src)
 return {...doc,data:{...doc.data,gallery:doc.data.gallery.filter(x=>ok(x.image)),compare:doc.data.compare.filter(x=>ok(x.before)&&ok(x.after))}}
}
// 고른 배경색(theme.bg)이 있으면 바탕 자리까지 함께 적는다. 편집 화면과 공개 화면이 같은 것을 쓴다.
export function themeCss(doc){
 const ref=doc.ref&&doc.theme.bg?paperRef(doc.ref,doc.theme.bg):doc.ref
 return `:root{${themeVars(doc.theme,ref,fitPaper(doc,doc.theme.bg)||undefined)}}`+pageCss(doc)
}
function themeVars(theme,ref,paper){
 const p=palette(theme.accent,paper)
 return `--accent:${p.accent};--on:${p.on};--deep:${p.deep};--glow:${p.glow};--wash:${p.wash};--font:${FONTS[theme.font].css};--head:${FONTS[theme.font].head||FONTS[theme.font].css}`+(ref?';'+referVars(ref,theme.accent):'')
}
// 예시 사진이 남아 있으면 맨 아래에 예시라고 적고, 출처 표시 의무가 있는 사진은 출처도 적는다. 고객 사진으로 바꾸면 함께 사라진다.
export function renderBody(raw,o={}){const html=body(raw,o),c=(/images\.unsplash\.com\/photo-|\/tpl\/media\/|\/originals\/velora\/device\/|\/assets\/[a-z]+-[\w-]+\.jpg/.test(html)?'<p class="law">일부 사진은 예시 이미지입니다</p>':'')+creditHtml(html,raw),at=html.lastIndexOf('</footer>');return c&&at>=0?html.slice(0,at)+`<div class="wrap">${c}</div>`+html.slice(at):html}
function body(raw,o={}){
 const c=context(raw,o);const doc=c.doc=visible(raw,c)
 const i=doc.info,w=c.w,t=v=>esc(fill(v,w))
 const logo=doc.logo&&c.img(doc.logo.src,true)
 const shown=new Set(doc.sections.filter(s=>c.edit||renderSection(c,s)).map(s=>s.id))
 const menu=doc.menu.filter(m=>shown.has(m.to))
 const main=doc.sections.find(s=>s.type==='hero')?.d.cta,call=target(c,'call'),ask=main&&target(c,main.to)||target(c,'inquiry')
 const name=esc(i.shop||'업체명')
 const social=[['instagram','인스타그램'],['youtube','유튜브'],['blog','블로그'],['kakao','카카오톡'],['place','네이버 플레이스'],['store','구매 페이지']].filter(([k])=>i[k])
 const law=[i.shop&&'상호 '+i.shop,i.owner&&'대표 '+i.owner,i.registration&&'사업자등록번호 '+i.registration,i.mailorder&&'통신판매업신고 '+i.mailorder,i.address,i.phone,i.email].filter(Boolean)
 const pol=policyLinks(doc,o,'display:inline-block;margin:0 18px 0 0;padding:8px 0;font-weight:600;text-decoration:underline;text-underline-offset:4px;color:inherit'),polHtml=pol?`<p class="law" data-policy style="opacity:1">${pol}</p>`:'',noteHtml=policyNote(o)?`<p class="law">${policyNote(o)}</p>`:''
 const sections=doc.sections.map(s=>renderSection(c,s)).join('\n'),mark=`<a class="brand" href="#hero"${c.edit?' data-i="logo"':''}>${logo?`<img src="${esc(logo)}" alt="${name}">`:`<b>${name}</b>`}</a>`
 const nav=menu.length?`<nav class="menu" aria-label="주요 메뉴"${c.edit?' data-menu':''}>${menu.map(m=>`<a href="#${m.to}">${t(m.label)}</a>`).join('')}</nav><button class="burger" type="button" aria-expanded="false" aria-label="메뉴 열기"><i></i></button>`:''
 const F=doc.ref?referFrame(doc.ref):frameOf(doc.tpl.style)
 if(F){
  // 견본마다 켜는 부분만 다르다: 윗줄, 왼쪽 세로 메뉴, 빠른 메뉴, 하단 종류. 모양은 스타일이 정한다.
  const box=doc.sections.find(s=>s.type==='items'&&shown.has(s.id)&&doc.data.items.length>5),list=doc.sections.find(s=>['items','board','price'].includes(s.type)&&shown.has(s.id)),label=t(main?.label||'{action}'),talk=i.kakao||ask
  const at=k=>{const s=doc.sections.find(s=>s.type===k&&shown.has(s.id));return s?'#'+s.id:k==='visit'?at('branches'):''},faq=at('faq'),ext=u=>/^https:/.test(u)?' target="_blank" rel="noopener noreferrer"':''
  const short=(l=>l.length>7?'문의하기':l)(fill(main?.label||'{action}',w)),A=(u,h,c='')=>u?`<a${c?` class="${c}"`:''} href="${esc(u)}"${ext(u)}>${h}</a>`:''
  const has=k=>F.tools?.includes(k),spots=c.doc.data.branches,links=social.map(([k,l])=>A(i[k],l)).join('')
  const rows=[at('inquiry')||ask,at('items')||at('board'),at('price')||at('board'),at('visit'),call]
  const bar={branches:()=>`<div class="bar-t"><span>${spots.length?'지점 안내':esc(i.hours||t('{label}'))}</span>${spots.length?spots.slice(0,8).map(x=>A(at('branches')||(x.phone?'tel:'+x.phone.replace(/\D/g,''):''),esc(x.name))).join(''):A(at('visit'),t('{visit}'))+A(at('items'),t('{items}'))+A(call,'전화')}</div>`,
   notice:()=>{const n=doc.data.notices[0];return `<div class="bar-t">${n&&at('notices')?A(at('notices'),`<b>${esc(n.title)}</b> <u>자세히 보기</u>`):A(ask,`<b>${t('{cBand}')}</b> <u>${label}</u>`)}</div>`},
   hours:()=>`<div class="bar-t"><b>${name}</b>${i.hours?`<span>${esc(i.hours)}</span>`:''}${A(call,esc(i.phone||''))}</div>`}[F.bar]?.()||''
  const legal=polHtml+`<p class="law">${law.map(esc).join('<span> · </span>')}</p>`+noteHtml
  const help=call||i.hours||ask?`<div class="help"><h2>고객센터</h2>${call?`<p class="help-n"><a href="${esc(call)}">${esc(i.phone)}</a></p>`:''}<dl>${i.hours?`<div><dt>운영시간</dt><dd>${esc(i.hours)}</dd></div>`:''}${i.closed?`<div><dt>휴무일</dt><dd>${esc(i.closed)}</dd></div>`:''}</dl><div class="help-b">${A(ask,label)}${A(faq,'자주 묻는 질문')}</div></div>`:''
  const foot={
   help:()=>`<div class="wrap foot-in"><div><p class="foot-n">${name}</p>${legal}${links?`<ul>${social.map(([k,l])=>`<li>${A(i[k],l)}</li>`).join('')}</ul>`:''}</div>${help}</div>`,
   cols:()=>`<div class="wrap"><div class="f-cols"><div><h2>문의</h2>${A(call,esc(i.phone||''))}${i.email?A('mailto:'+i.email,esc(i.email)):''}${i.address?`<p>${esc(i.address)}</p>`:''}</div><div><h2>운영시간</h2>${i.hours?`<p>${esc(i.hours)}</p>`:''}${i.closed?`<p>휴무 ${esc(i.closed)}</p>`:''}</div><div><h2>둘러보기</h2>${menu.map(m=>A('#'+m.to,t(m.label))).join('')}</div>${links?`<div><h2>팔로우</h2>${links}</div>`:''}</div><p class="foot-n">${name}</p>${legal}</div>`,
   branches:()=>`<div class="wrap"><p class="foot-n">${name}</p><div class="f-cols">${(spots.length?spots.slice(0,8):[{name:i.shop,address:i.address,phone:i.phone,hours:i.hours}]).map(x=>`<div><h2>${esc(x.name||'업체명')}</h2>${x.address?`<p>${esc(x.address)}</p>`:''}${x.phone?A('tel:'+x.phone.replace(/\D/g,''),esc(x.phone)):''}${x.hours?`<p>${esc(x.hours)}</p>`:''}</div>`).join('')}</div><div class="f-btn">${A(at('steps')||at('story'),t('{steps}'))}${A(at('items'),t('{items}'))}${A(at('visit'),t('{visit}'))}${A(faq,'자주 묻는 질문')}</div>${legal}</div>`,
   thin:()=>`<div class="wrap foot-in"><div>${menu.map(m=>A('#'+m.to,t(m.label))).join('')}</div>${links?`<div>${links}</div>`:''}${legal}</div>`}[F.foot||'help']()
  const dock={tabs:()=>`<a href="#hero">${icon('home')}<span>홈</span></a>${list?`<a href="#${list.id}">${icon('list')}<span>${t(menu.find(m=>m.to===list.id)?.label||'{items}')}</span></a>`:''}${ask&&ask!==call?A(ask,`${icon('ask')}<span>${esc(short)}</span>`):''}${A(call,`${icon('call')}<span>전화</span>`)}`,
   pair:()=>`${ask&&ask!==call?A(ask,F.pair===true?t('{sell}'):label,'d1'):''}${A(call,'전화 상담','d2')}`}[F.dock||'tabs']()
  return `<a class="skip" href="#main">본문으로 바로가기</a>${bar}
<header class="top" data-top><div class="top-in">${F.pair==='top'?`<div class="pair-s">${A(ask,label,'p1')}${A(at('gallery')||at('items'),t('{see}'),'p2')}</div>`:F.pair?`<div class="pair-s">${A(ask,t('{sell}'),'p1')}${A(at('gallery')||at('items'),t('{buy}'),'p2')}</div>`:''}${mark}${nav}<div class="tools">${has('find')&&box?`<button type="button" class="t-i" data-find aria-label="상품 검색">${icon('find')}</button>`:''}${has('links')?A(ask,'예약 · 문의')+A(call,'전화')+(i.instagram?A(i.instagram,'인스타그램'):''):''}${has('call')&&call?`<a class="t-i" href="${esc(call)}" aria-label="전화 ${esc(i.phone)}">${icon('call')}</a>`:''}${has('ask')?A(ask,label,'t-ask'):''}</div></div></header>
${F.rail?`<aside class="rail-l" aria-label="바로가기">${box?`<button type="button" class="t-i" data-find aria-label="상품 검색">${icon('find')}</button>`:''}${call?`<a class="t-i" href="${esc(call)}" aria-label="전화">${icon('call')}</a>`:''}${talk?`<a class="t-i" href="${esc(talk)}"${ext(talk)} aria-label="상담">${icon('ask')}</a>`:''}</aside>`:''}
${F.quick?`<nav class="quick-r" aria-label="빠른 메뉴">${[['ask','{inquiry}'],['list','{items}'],['won','{price}'],['pin','{visit}'],['call','전화']].map(([k,l],n)=>A(rows[n],`${icon(k)}<span>${t(l)}</span>`)).join('')}</nav>`:''}
${F.dots?`<nav class="dots" data-dots aria-label="화면 이동">${doc.sections.filter(s=>shown.has(s.id)&&['hero','panel'].includes(s.type)).map((s,n)=>`<a href="#${s.id}" aria-label="${n+1}번째 화면"></a>`).join('')}</nav>`:''}
<main id="main">${sections}</main>
${clipHtml(doc,o)}<footer class="foot">${foot}${o.powered?poweredBy():''}</footer>
<div class="float"><button type="button" data-up hidden aria-label="맨 위로">${icon('up')}</button>${talk?`<a href="${esc(talk)}"${ext(talk)} aria-label="${i.kakao?'카카오톡 상담':label}">${icon('ask')}<span>${i.kakao?'카카오톡 상담':esc(short)}</span></a>`:''}</div>
<nav class="dock" aria-label="빠른 이동">${dock}</nav>${F.pill&&ask?`<nav class="fpill" data-fp aria-label="바로 가기">${A(at('items')||at('price')||at('gallery'),t('{see}'),'f2')}${A(ask,label,'f1')}</nav>`:''}`
 }
 return `<a class="skip" href="#main">본문으로 바로가기</a>
<header class="top" data-top>${mark}
${nav}
${call?`<a class="top-call" href="${esc(call)}">${esc(i.phone)}</a>`:''}</header>
<main id="main">${sections}</main>
${clipHtml(doc,o)}<footer class="foot"><div class="wrap"><p class="foot-n">${name}</p>${social.length?`<ul>${social.map(([k,l])=>`<li><a href="${esc(i[k])}" target="_blank" rel="noopener noreferrer">${l}</a></li>`).join('')}</ul>`:''}${polHtml}<p class="law">${law.map(esc).join('<span> · </span>')}</p>${noteHtml}</div>${o.powered?poweredBy():''}</footer>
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
 const origin=o.canonical?new URL(o.canonical).origin:'https://gujo.me'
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
<link rel="stylesheet" href="${FONT_CSS[doc.theme.font]}"><style>${themeCss(doc)}${BASE_CSS}${o.css||''}</style>${doc.sz?`<style id="gp-size">${sizeCss(doc.sz)}</style>`:''}</head>
<body data-tpl="${esc(doc.tpl.id)}"${doc.ref?` data-ref="${referTags(doc.ref)}"`:''}${doc.theme.motion?' data-motion':''}>${o.free?o.free:o.trial?'<p class="trial">무료 공개 중인 홈페이지입니다</p>':o.note?`<p class="trial">${esc(o.note)}</p>`:''}${renderBody(doc,o)}
${o.pay?o.pay.head(o.nonce):''}${o.edit?'':`<script${nonce}>(${runtime.toString().replaceAll('</','<\\/')})(window)</script>`}${doc.sz?.g?`<script${nonce}>(${grow.toString().replaceAll('</','<\\/')})(document)</script>`:''}${o.edit?'':hemRun(doc.sz,nonce)}${tail(doc,o)}${botTail(null,doc,o)}</body></html>`
}
export {FONT_CSS,blocks}
