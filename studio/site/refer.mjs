// 참고 사이트에서 뽑은 디자인 특징(숫자, 색, 배치, 순서)을 구조픽 블록으로 다시 구성한다. 서버와 브라우저가 함께 쓴다.
// 상대 사이트의 문구, 사진, 로고, 코드는 들어오지 않는다. 여기서 받는 값은 모두 정해진 범위로 맞춘다.
import {REFER} from './price.mjs'
const n=(v,a,b,d)=>{v=+v;return Number.isFinite(v)?Math.min(b,Math.max(a,Math.round(v*100)/100)):d},one=(v,L,d=L[0])=>L.includes(v)?v:d,hex=(v,d=null)=>/^#[0-9a-f]{6}$/i.test(v||'')?v.toLowerCase():d
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]},gap=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)}
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('')
export const FONTS5=['pretendard','plex','serif','jua','round']
export function cleanRef(r){
 if(!r||typeof r!=='object')return null;const c=r.c||{},t=r.t||{},h=r.head||{},v=r.hero||{},m=r.m||{},bg=hex(c.bg,'#ffffff');let ink=hex(c.ink,'#1b1f24');if(gap(ink,bg)<5)ink=lum(bg)>.4?'#1b1f24':'#ffffff'
 const h1=n(t.h1,26,84,44),h2=n(t.h2,20,60,30)
 return {host:String(r.host||'').replace(/[^\p{L}\p{N}.-]/gu,'').slice(0,60),...(r.shot?{shot:1}:{}),
  c:{bg,ink,soft:hex(c.soft),dark:hex(c.dark),head:hex(c.head),foot:hex(c.foot),accent2:hex(c.accent2),nav:hex(c.nav)},
  w:n(r.w,900,1600,1200),sp:n(r.pad,16,150,64),g:n(r.gap,6,60,22),
  t:{h1,h1m:n(t.h1m,24,Math.min(48,h1),Math.min(38,h1*.72)),h2,h2m:n(t.h2m,19,36,Math.min(28,h2*.82)),b:n(t.b,14,19,16),hw:n(t.hw,300,900,700),ls:n(t.ls,-8,12,-3)},
  r:{card:n(r.r?.card,0,40,0),btn:n(r.r?.btn,0,99,8)},sh:r.sh?1:0,ln:r.ln?1:0,btn:one(r.btn,['fill','line']),
  head:{k:one(h.k,['row','two','mid']),h:n(h.h,52,150,76),menu:one(h.menu,['c','l','r']),fix:h.fix?1:0,top:h.top?1:0,tone:one(h.tone,['l','d','x'])},
  hero:{k:one(v.k,['full','box','duo','text']),h:n(v.h,300,980,560),al:one(v.al,['l','c','r']),tone:one(v.tone,['d','l']),side:one(v.side,['r','l'])},
  an:one(r.an,['none','up','fade','zoom','side']),m:{dock:m.dock?1:0},foot:one(typeof r.foot==='object'?r.foot?.k:r.foot,['row','cols','mid'])}
}
const BG=['','soft','dark','accent'],ST=['plain','line','up','fill']
export function cleanX(x){
 if(!x||typeof x!=='object')return null;const o={}
 if(BG.includes(x.bg)&&x.bg)o.bg=x.bg;if(x.al==='c')o.al='c';if(x.ca==='c')o.ca='c';if(x.f)o.f=1;if(ST.includes(x.st))o.st=x.st
 for(const [k,a,b] of [['c',1,6],['m',1,3],['p',8,170]])if(x[k]!==undefined)o[k]=n(x[k],a,b,undefined);if(/^(16\/9|4\/3|1\/1|4\/5|3\/4)$/.test(x.r))o.r=x.r;return Object.keys(o).length?o:null
}
export const xAttr=x=>{if(!x)return '';const t=[x.bg&&'bg-'+x.bg,x.al&&'al-c',x.ca&&'ca-c',x.f&&'flip',x.st&&'st-'+x.st].filter(Boolean).join(' '),s=[x.c&&'--c:'+x.c,x.m&&'--m:'+x.m,x.p&&'--p:'+x.p+'px',x.r&&'--xr:'+x.r].filter(Boolean).join(';');return (t?` data-x="${t}"`:'')+(s?` style="${s}"`:'')}
export function referVars(r,accent){
 const {c,t}=r,on=lum(c.bg)>.4,soft=c.soft||mix(c.bg,on?accent:'#ffffff',.06),dark=c.dark&&lum(c.dark)<.25?c.dark:mix('#14181f',accent,.1),head=r.head.tone==='d'?(c.head&&lum(c.head)<.3?c.head:dark):c.head&&lum(c.head)>.5?c.head:c.bg,foot=c.foot||soft
 return `--bg:${c.bg};--ink:${c.ink};--dim:${mix(c.ink,c.bg,.32)};--line:${mix(c.ink,c.bg,.86)};--soft:${soft};--ground:${soft};--card:${soft};--mint:${mix(c.bg,accent,.13)};--navy:${dark};--dark:${dark};--headc:${head};--headi:${lum(head)>.35?(lum(c.ink)<.35?c.ink:'#1b1f24'):'#ffffff'};--footc:${foot};--footi:${lum(foot)>.3?'#3b434e':'#c5cad2'};--foots:${lum(foot)>.3?'#1b1f24':'#ffffff'};--navc:${c.nav||'transparent'};--navi:${c.nav?(lum(c.nav)>.35?'#1b1f24':'#ffffff'):'inherit'};--rw:${r.w}px;--sp:${r.sp}px;--spm:${Math.max(30,Math.round(r.sp*.68))}px;--g:${r.g}px;--gm:${Math.max(10,Math.round(r.g*.62))}px;--h1:${t.h1}px;--h1m:${t.h1m}px;--h2:${t.h2}px;--h2m:${t.h2m}px;--b:${t.b}px;--hw:${t.hw};--ls:${t.ls/100}em;--r1:${r.r.card}px;--lr:${r.r.card}px;--br:${r.r.btn}px;--bar:${r.head.h}px;--hh:${r.hero.h}px`
}
export const referTags=r=>['h-'+r.head.k,'menu-'+r.head.menu,'tone-'+r.head.tone,r.head.fix?'fix':'still','hero-'+r.hero.k,'al-'+r.hero.al,'hero-t'+r.hero.tone,'side-'+r.hero.side,'foot-'+r.foot,'an-'+r.an,'btn-'+r.btn,r.sh&&'sh',r.ln&&'ln',r.c.nav&&'navbar'].filter(Boolean).join(' ')
export const referFrame=r=>({bar:r.head.top?'hours':'',tools:['call','ask'],foot:{row:'help',cols:'cols',mid:'thin'}[r.foot],dock:r.m.dock?'pair':'tabs'})
// ---- 섹션 구성: 참고한 순서를 따르되, 없는 사실(후기, 실적, 협력사)은 만들지 않는다.
const cta={label:'{action}',to:'inquiry'},TEXT={
 items:[{title:'{cItems}',body:'{cItemsLead}'}],gallery:[{title:'{cGallery}'}],price:[{title:'{cPrice}',note:'{cPriceNote}'}],steps:[{title:'{cSteps}',image:'process'}],faq:[{title:'자주 묻는 질문'}],notices:[{title:'공지사항'}],reviews:[{title:'{review}'}],
 board:[{title:'{cPrice}',body:'{cPriceNote}',side:'{cSide}',sideNote:'{label}',image:'product',cta}],quick:[{title:'{cSide}',image:'scene3',one:{label:'{action}',to:'inquiry'},oneNote:'{cQuickAsk}',oneImage:'product2',two:{label:'{see}',to:'#items'},twoNote:'{cQuickSee}',twoImage:'product3'}],
 story:[{title:'{cStory}',body:'{cBody}',image:'store',cta},{title:'{cBannerOne}',body:'{cTrust}',image:'detail',cta},{title:'{cBannerTwo}',body:'{cSceneTwo}',image:'scene3',cta}],banner:[{title:'{cBand}',cta},{title:'{cTrust}',cta}],panel:[{title:'{cSceneOne}',body:'{cSceneTwo}',cta,image:'scene2'},{title:'{cBand}',body:'{cTrust}',cta,image:'scene3'}],
 inquiry:[{title:'{cInquiry}',body:'{cInquiryLead}',done:'접수했습니다. 확인 후 연락드리겠습니다.'}],visit:[{title:'{visit}',image:'store'}]}
const NEXT={items:['items','gallery','price','steps'],gallery:['gallery','items','price'],steps:['steps','quick','faq'],quick:['quick','steps','price'],notices:['notices','faq'],reviews:['reviews','gallery'],board:['board','price'],faq:['faq'],story:['story'],banner:['banner'],panel:['panel','banner'],price:['price','board'],inquiry:['inquiry','banner'],visit:['visit'],video:['panel','story']}
const look=(t,x,i)=>({items:x.s?'shelf':x.c===1?'list':x.ca==='c'?'round':x.c>=4&&x.st!=='plain'?'course':'grid',gallery:x.s?(x.c===1?'stage':'strip'):x.c>=5?'mosaic':x.r==='3/4'||x.r==='4/5'?'look':'cards',steps:x.c>=3||x.c===1?'row':'cards',quick:x.bg==='dark'?'zone':'tiles',story:x.f!==undefined&&x.w?'half':'split',banner:'band',panel:x.al==='c'?'center':i%2?'right':'full',board:'flow',price:'sheet',inquiry:'form',visit:'split',faq:'fold',notices:'list',reviews:'cards'}[t])
export function referPackage(spec){
 const ref=cleanRef(spec),made=[],used={},put=(t,x={})=>{
  const pick=(NEXT[t]||[t]).find(k=>(used[k]||0)<TEXT[k].length);if(!pick||made.length>16)return;const i=used[pick]||0;used[pick]=i+1
  const same=pick===t,y=same?x:{bg:x.bg,al:x.al,p:x.p,c:x.c,m:x.m,r:x.r,st:x.st,ca:x.ca,s:x.s},cx=cleanX(y);made.push({id:pick+(i?i+1:''),type:pick,variant:look(pick,y,i),...(cx?{x:cx}:{}),d:structuredClone(TEXT[pick][i])})}
 for(const {t,x} of (spec.order||[]).slice(0,24)){const last=made.at(-1);if(last&&last.type===t&&/^(banner|inquiry|visit)$/.test(t))continue;put(t,x||{})}
 const has=t=>made.some(s=>s.type===t),tail=[];if(!has('items'))made.splice(Math.min(1,made.length),0,...(()=>{const n0=made.length;put('items',{c:3,m:2,st:ref.sh?'up':ref.ln?'line':'plain'});return made.splice(n0)})())
 if(!has('gallery')&&made.length<6)put('gallery',{c:3,m:2});for(const t of ['faq','inquiry','visit'])if(!has(t))put(t,{})
 const hero={full:'wide',box:'wide',duo:'duo',text:'plain'}[ref.hero.k],slides=!!spec.hero?.slide&&hero==='wide'
 const sections=[{id:'hero',type:'hero',variant:hero,d:{kicker:'{cKicker}',title:'{cHeadline}',body:'{cLead}',cta,cta2:{label:'{see}',to:'#items'},image:'hero'}},...made]
 const MENU={items:'{items}',steps:'{steps}',gallery:'{gallery}',price:'{price}',story:'{shop} 소개',faq:'자주 묻는 질문',visit:'{visit}',inquiry:'{inquiry}',board:'{items}'},menu=[];for(const s of made)if(MENU[s.type]&&!menu.some(m=>m.label===MENU[s.type]))menu.push({label:MENU[s.type],to:s.id})
 const want=Math.min(6,Math.max(4,spec.head?.n||5));while(menu.length>want){const i=menu.findIndex(m=>/^(faq|price|board)/.test(m.to));menu.splice(i<0?menu.length-2:i,1)}
 return {manifest:{id:REFER,version:'1.0.0',title:(ref.shot?'화면 사진 참고 디자인':'참고 디자인 '+ref.host).slice(0,40),kind:'standard',category:'참고 디자인',industries:[],style:'refer@1.0.0'},schema:{sections:{hero:{move:false,hide:false,remove:false},inquiry:{remove:false}}},ref,
  defaults:{theme:{accent:hex(spec.c?.accent)||'#2264e6',font:one(spec.t?.font,FONTS5),motion:ref.an!=='none'||slides,keep:!!hex(spec.c?.accent)},menu,sections,data:slides?{banners:[{small:'{label}',title:'{cBannerOne}',image:'scene1'},{small:'{label}',title:'{cBannerTwo}',image:'scene2'}]}:{}}}
}
// ---- 고객에게 보여줄 참고 특징
const NM={items:'목록',gallery:'사진',steps:'순서 안내',quick:'바로가기',notices:'소식',reviews:'후기',board:'흐르는 현황판',faq:'질문과 답',story:'소개',banner:'강조 띠',panel:'넓은 사진',price:'가격표',inquiry:'문의',visit:'오시는 길',video:'영상'}
export function features(spec){
 const r=cleanRef(spec),o=(spec.order||[]),grid=o.filter(s=>s.x?.c>1),g=grid.find(s=>s.t==='items')||grid[0]
 return [
  ['위쪽 메뉴',`${{row:'로고와 메뉴를 한 줄에',two:'로고 아래 메뉴 줄',mid:'가운데 로고'}[r.head.k]} · 메뉴 ${{l:'왼쪽',c:'가운데',r:'오른쪽'}[r.head.menu]} · 높이 ${Math.round(r.head.h)}px${r.head.fix?' · 따라오는 메뉴':''}`],
  ['첫 화면',`${{full:'화면 폭 가득한 사진',box:'본문 폭 안의 사진',duo:'글과 사진을 나란히',text:'글 중심'}[r.hero.k]} · 높이 ${Math.round(r.hero.h)}px · 글 ${{l:'왼쪽',c:'가운데',r:'오른쪽'}[r.hero.al]}${spec.hero?.slide?' · 넘어가는 배너':''}`],
  ['본문 폭과 여백',`폭 ${Math.round(r.w)}px · 구역 위아래 여백 ${Math.round(r.sp)}px`],
  ['글자',`큰 제목 ${Math.round(r.t.h1)}px, 구역 제목 ${Math.round(r.t.h2)}px, 본문 ${Math.round(r.t.b)}px · 굵기 ${r.t.hw}`],
  ['색',[hex(spec.c?.accent)&&'대표색 '+spec.c.accent,'배경 '+r.c.bg,r.c.soft&&'구역 배경 '+r.c.soft].filter(Boolean).join(' · ')],
  ...(g?[['카드 배치',`PC ${g.x.c}칸, 모바일 ${g.x.m||1}칸${g.x.r?' · 사진 '+g.x.r.replace('/','대'):''} · 모서리 ${Math.round(r.r.card)}px${r.sh?' · 그림자':r.ln?' · 테두리':''}`]]:[]),
  ['버튼',`${r.btn==='fill'?'색을 채운':'테두리만 있는'} 버튼 · 모서리 ${Math.round(r.r.btn)}px`],
  ['구역 순서',o.slice(0,9).map(s=>NM[s.t]||s.t).filter((x,i,a)=>x!==a[i-1]).join(' → ')],
  ['움직임',{none:'움직임 없음',up:'아래에서 올라오며 나타남',fade:'서서히 나타남',zoom:'커지며 나타남',side:'옆에서 나타남'}[r.an]],
  ...(spec.shot?[]:[['모바일',spec.m?.view===false?'모바일 화면이 따로 없어 구조픽 기준으로 맞춤':[spec.m?.drawer&&'접히는 메뉴',r.m.dock&&'아래 고정 버튼',g&&`카드 ${g.x.m||1}칸`].filter(Boolean).join(' · ')||'한 줄 배치']])
 ]
}
