// 참고 사이트에서 뽑은 디자인 특징(숫자, 색, 배치, 순서)을 구조픽 블록으로 다시 구성한다. 서버와 브라우저가 함께 쓴다.
// 상대 사이트의 문구, 사진, 로고, 코드는 들어오지 않는다. 여기서 받는 값은 모두 정해진 범위로 맞춘다.
import {REFER} from './price.mjs'
const n=(v,a,b,d)=>{v=+v;return Number.isFinite(v)?Math.min(b,Math.max(a,Math.round(v*100)/100)):d},one=(v,L,d=L[0])=>L.includes(v)?v:d,hex=(v,d=null)=>/^#[0-9a-f]{6}$/i.test(v||'')?v.toLowerCase():d
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]},gap=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)}
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('')
export const FONTS5=['pretendard','plex','serif','jua','round']
export function cleanRef(r){
 if(!r||typeof r!=='object')return null;const c=r.c||{},t=r.t||{},h=r.head||{},v=r.hero||{},m=r.m||{},bg=hex(c.bg,'#ffffff');let ink=hex(c.ink,'#1b1f24');if(gap(ink,bg)<5)ink=lum(bg)>.4?'#1b1f24':'#ffffff'
 const h1=n(t.h1,26,104,44),h2=n(t.h2,20,60,30)
 return {host:String(r.host||'').replace(/[^\p{L}\p{N}.-]/gu,'').slice(0,60),...(r.shot?{shot:1}:{}),
  c:{bg,ink,soft:hex(c.soft),dark:hex(c.dark),head:hex(c.head),foot:hex(c.foot),accent2:hex(c.accent2),nav:hex(c.nav),...Object.fromEntries(['btn','hero','card','fork'].map(k=>[k,hex(c[k])]).filter(x=>x[1])),...(Array.isArray(c.tints)&&c.tints.some(x=>hex(x))?{tints:c.tints.slice(0,3).map(x=>hex(x)||hex(c.soft)||bg)}:{})},
  w:n(r.w,900,1600,1200),sp:n(r.pad,16,150,64),g:n(r.gap,6,60,22),
  t:{h1,h1m:n(t.h1m,24,Math.min(56,h1),Math.min(38,h1*.72)),h2,h2m:n(t.h2m,19,36,Math.min(28,h2*.82)),b:n(t.b,14,19,16),hw:n(t.hw,300,900,700),ls:n(t.ls,-8,12,-3),...(t.lh>=1&&t.lh<1.5?{lh:n(t.lh,1.04,1.4,1.18)}:{})},
  r:{card:n(r.r?.card,0,40,0),btn:n(r.r?.btn,0,99,8),...Object.fromEntries([['box',0,60],['hero',0,99],['head',0,99]].filter(([k])=>r.r?.[k]!==undefined&&r.r[k]!==null).map(([k,a,b])=>[k,n(r.r[k],a,b,0)]))},sh:r.sh?1:0,ln:r.ln?1:0,btn:one(r.btn,['fill','line']),
  fl:r.fl?1:0,hv:one(r.hv,['','up','zoom']),ay:n(r.ay,0,80,38),ad:n(r.ad,.3,1.4,.7),
  head:{k:one(h.k,['row','two','mid']),h:n(h.h,52,190,76),menu:one(h.menu,['c','l','r']),fix:h.fix?1:0,top:h.top?1:0,tone:one(h.tone,['l','d','x']),...(h.btn?{btn:1}:{}),...(h.lq?{lq:1}:{})},
  hero:{k:one(v.k,['full','box','duo','text']),h:n(v.h,300,980,560),al:one(v.al,['l','c','r']),tone:one(v.tone,['d','l']),side:one(v.side,['r','l']),...(v.open?{open:1}:{}),...(v.pill?{pill:1}:{}),...(v.card?{card:1,tilt:n(v.tilt,-9,9,0)}:{}),...(v.over?{over:n(v.over,20,160,0)}:{}),...Object.fromEntries(['run','fork','chip','live','hl'].filter(k=>v[k]).map(k=>[k,1])),...(v.run||v.fork?{cw:n(v.cw,180,340,230),pad:n(v.pad,30,150,80)}:{})},
  an:one(r.an,['none','up','fade','zoom','side']),m:{dock:m.dock?1:0},foot:one(typeof r.foot==='object'?r.foot?.k:r.foot,['row','cols','mid'])}
}
const BG=['','soft','dark','accent'],ST=['plain','line','up','fill'],KIND=['icons','mix','line','poster','tape','chat']
export function cleanX(x){
 if(!x||typeof x!=='object')return null;const o={}
 if(BG.includes(x.bg)&&x.bg)o.bg=x.bg;if(x.al==='c')o.al='c';if(x.ca==='c')o.ca='c';if(x.f)o.f=1;if(ST.includes(x.st))o.st=x.st;if(KIND.includes(x.k))o.k=x.k;for(const k of ['b','d','g','h','i','s','l'])if(x[k])o[k]=1
 for(const [k,a,b] of [['c',1,6],['m',1,3],['p',8,170],['o',20,160],['t',30,110],['hi',60,160],['bh',90,480],['bw',480,1440],['bt',1,3]])if(x[k]!==undefined)o[k]=n(x[k],a,b,undefined);if(/^(16\/9|4\/3|1\/1|4\/5|3\/4)$/.test(x.r))o.r=x.r;return Object.keys(o).length?o:null
}
export const xAttr=x=>{if(!x)return '';const t=[x.bg&&'bg-'+x.bg,x.al&&'al-c',x.ca&&'ca-c',x.f&&'flip',x.st&&'st-'+x.st,x.k&&'k-'+x.k,x.b&&'box',x.d&&'lead-d',x.g&&'tag',x.i&&'ico',x.s&&'auto',x.l&&'rail',x.bt&&'bt-'+x.bt,x.o&&'over',x.t&&'big'].filter(Boolean).join(' '),s=[x.c&&'--c:'+x.c,x.m&&'--m:'+x.m,x.p&&'--p:'+x.p+'px',x.r&&'--xr:'+x.r,x.o&&'--over:'+x.o+'px',x.t&&'--xt:'+x.t+'px',x.hi&&'--hi:'+x.hi/100,x.bh&&'--bh:'+x.bh+'px',x.bw&&'--bw:'+x.bw+'px'].filter(Boolean).join(';');return (t?` data-x="${t}"`:'')+(s?` style="${s}"`:'')}
// 첫 화면과 머리줄에만 쓰는 색과 모서리. 참고한 화면에서 읽은 값이 있을 때만 붙는다.
function extraVars(r,accent,soft){
 const {c,t}=r,ink=h=>lum(h)>.35?'#101215':'#ffffff',out={}
 if(c.btn){out.btnc=c.btn;out.btni=ink(c.btn)}if(c.hero){out.heroc=c.hero;out.heroi=lum(c.hero)>.35?mix(c.ink,'#000000',lum(c.ink)<.2?.3:0):'#ffffff'}if(c.card)out.cardc=c.card;if(gap(accent,'#ffffff')>=3)out.onw='#ffffff';if(c.fork)out.forkc=c.fork;if(c.accent2)out.ac2=c.accent2;(c.tints||[]).forEach((v,i)=>out['soft'+(i+2)]=v)
 if(r.r.box!==undefined)out.r2=Math.max(r.r.box,r.r.card)+'px';if(r.r.hero!==undefined)out.hbr=r.r.hero+'px';if(r.r.head!==undefined)out.tbr=r.r.head+'px';if(t.lh)out.hl=t.lh;if(r.hero.tilt)out.tilt=r.hero.tilt+'deg';if(r.hero.over)out.over0=r.hero.over+'px'
 return Object.entries(out).map(([k,v])=>`;--${k}:${v}`).join('')
}
export function referVars(r,accent){
 const {c,t}=r,on=lum(c.bg)>.4,soft=c.soft||mix(c.bg,on?accent:'#ffffff',.06),dark=c.dark&&lum(c.dark)<.25?c.dark:mix('#14181f',accent,.1),head=r.head.tone==='d'?(c.head&&lum(c.head)<.3?c.head:dark):c.head&&lum(c.head)>.5?c.head:c.bg,foot=c.foot||soft
 return `--ay:${r.ay}px;--ad:${r.ad}s;${r.hero.run||r.hero.fork?`--cw:${r.hero.cw}px;--fp:${r.hero.pad}px;`:''}--bg:${c.bg};--ink:${c.ink};--dim:${mix(c.ink,c.bg,.32)};--line:${mix(c.ink,c.bg,.86)};--soft:${soft};--ground:${soft};--card:${soft};--mint:${mix(c.bg,accent,.13)};--navy:${dark};--dark:${dark};--headc:${head};--headi:${lum(head)>.35?(lum(c.ink)<.35?c.ink:'#1b1f24'):'#ffffff'};--footc:${foot};--footi:${lum(foot)>.3?'#3b434e':'#c5cad2'};--foots:${lum(foot)>.3?'#1b1f24':'#ffffff'};--navc:${c.nav||'transparent'};--navi:${c.nav?(lum(c.nav)>.35?'#1b1f24':'#ffffff'):'inherit'};--rw:${r.w}px;--sp:${r.sp}px;--spm:${Math.max(30,Math.round(r.sp*.68))}px;--g:${r.g}px;--gm:${Math.max(10,Math.round(r.g*.62))}px;--h1:${r.hero.open?t.h1:Math.min(84,t.h1)}px;--h1m:${r.hero.open?t.h1m:Math.min(48,t.h1m)}px;--h2:${t.h2}px;--h2m:${t.h2m}px;--b:${t.b}px;--hw:${t.hw};--ls:${t.ls/100}em;--r1:${r.r.card}px;--lr:${r.r.card}px;--br:${r.r.btn}px;--bar:${r.head.h}px;--hh:${r.hero.h}px`+extraVars(r,accent,soft)
}
export const referTags=r=>['h-'+r.head.k,'menu-'+r.head.menu,'tone-'+r.head.tone,r.head.fix?'fix':'still','hero-'+r.hero.k,'al-'+r.hero.al,'hero-t'+r.hero.tone,'side-'+r.hero.side,'foot-'+r.foot,'an-'+r.an,'btn-'+r.btn,r.hero.open&&'hero-open',(r.hero.run||r.hero.fork)&&'hero-run',r.hero.fork&&'hero-fork',r.hero.chip&&'hero-chip',r.fl&&'pill',r.hv&&'hv-'+r.hv,r.head.lq&&'h-lq',r.head.btn&&'h-btn',r.hero.over&&'hero-over',r.sh&&'sh',r.ln&&'ln',r.c.nav&&'navbar'].filter(Boolean).join(' ')
export const referFrame=r=>({bar:r.head.top?'hours':'',tools:r.head.lq?['call','find']:['call','ask'],...(r.head.lq?{pair:'top'}:{}),...(r.fl?{pill:true}:{}),foot:{row:'help',cols:'cols',mid:'thin'}[r.foot],dock:r.m.dock?'pair':'tabs'})
// ---- 섹션 구성: 참고한 순서를 따르되, 없는 사실(후기, 실적, 협력사)은 만들지 않는다.
const cta={label:'{action}',to:'inquiry'},TEXT={
 items:[{title:'{cItems}',body:'{cItemsLead}'}],gallery:[{title:'{cGallery}'}],price:[{title:'{cPrice}',note:'{cPriceNote}'}],steps:[{title:'{cSteps}',image:'process'}],faq:[{title:'자주 묻는 질문'}],notices:[{title:'공지사항'}],reviews:[{title:'{review}'}],
 board:[{title:'{cPrice}',body:'{cPriceNote}',side:'{cSide}',sideNote:'{label}',image:'product',cta}],quick:[{title:'{cSide}',image:'scene3',one:{label:'{action}',to:'inquiry'},oneNote:'{cQuickAsk}',oneImage:'product2',two:{label:'{see}',to:'#items'},twoNote:'{cQuickSee}',twoImage:'product3'}],
 feats:[{title:'{cBannerOne}'}],faqs:[{title:'자주 묻는 질문'}],roll:[{title:'{cPrice}',body:'{cPriceNote}'}],words:[{title:'{cItems}'}],twin:[{title:'{cSceneOne}',body:'{cSceneTwo}',cta,cta2:{label:'{see}',to:'#items'}}],
 story:[{title:'{cStory}',body:'{cBody}',image:'store',cta},{title:'{cBannerOne}',body:'{cTrust}',image:'detail',cta},{title:'{cBannerTwo}',body:'{cSceneTwo}',image:'scene3',cta}],banner:[{title:'{cBand}',cta,image:'scene2'},{title:'{cTrust}',cta,image:'scene3'}],panel:[{title:'{cSceneOne}',body:'{cSceneTwo}',cta,image:'scene2'},{title:'{cBand}',body:'{cTrust}',cta,image:'scene3'}],
 inquiry:[{title:'{cInquiry}',body:'{cInquiryLead}',done:'접수했습니다. 확인 후 연락드리겠습니다.'}],visit:[{title:'{visit}',image:'store'}]}
const NEXT={items:['items','gallery','price','steps'],gallery:['gallery','items','price'],steps:['steps','quick','faq'],quick:['quick','steps','price'],notices:['notices','faq'],reviews:['reviews','gallery'],board:['board','price'],faq:['faq'],story:['story'],banner:['banner'],feats:['feats','faqs','quick'],roll:['roll','story','price'],words:['words'],twin:['twin','banner'],panel:['panel','banner'],price:['price','board'],inquiry:['inquiry','banner'],visit:['visit'],video:['panel','story']}
const HIDDEN={'banner/band':['image'],'steps/row':['image'],'board/tape':['image'],'quick/tiles':['image'],'quick/zone':['oneImage','twoImage']}
const EXTRA={icons:{title:'무엇을 찾으시나요?'},ways:{title:'물어볼 게 있다면'}}
// 모양 이름으로 적은 구역이 실제로 쓰는 블록
const REAL={roll:'items',words:'board',twin:'banner',faqs:'faq'}
// 같은 문구가 한 화면에 두 번 나오지 않게 바꿔 끼우는 말
const SPARE={title:['{cSceneOne}','{cBannerTwo}','{cSide}','{cBannerOne}','{cBand}'],body:['{cSceneTwo}','{cTrust}','{cItemsLead}']},FREE=/^(feats|banner|panel|story|board|quick)$/
const look=(t,x,i)=>({feats:'grid',faqs:'cards',roll:'roll',words:'words',twin:'twin',items:x.k==='poster'?'poster':x.s?'shelf':x.c===1?'list':x.ca==='c'?'round':x.c>=4&&x.st!=='plain'?'course':'grid',gallery:x.s?(x.c===1?'stage':'strip'):x.c>=5?'mosaic':x.r==='3/4'||x.r==='4/5'?'look':'cards',steps:x.c>=3||x.c===1?'row':'cards',quick:x.bg==='dark'&&x.k!=='mix'?'zone':'tiles',story:x.f!==undefined&&x.w?'half':'split',banner:x.b&&x.bh?'cut':'band',panel:x.al==='c'?'center':i%2?'right':'full',board:x.k==='tape'?'tape':'flow',price:'sheet',inquiry:'form',visit:'split',faq:x.k==='chat'?'chat':'fold',notices:'list',reviews:'cards'}[t])
export function referPackage(spec){
 const ref=cleanRef(spec),made=[],used={},plan=(spec.order||[]).slice(0,24),goods=plan.some(o=>/^(items|board)$/.test(o.t)),mix=plan.some(o=>o.t==='quick'&&o.x?.k==='mix'),lines=plan.filter(o=>o.t==='quick'&&o.x?.k==='line'),put=(t,x={})=>{
  if(made.length>16)return
  // 바로가기는 모양마다 담을 내용이 다르다: 아이콘 판, 크고 작은 칸, 마지막에 오는 문의 길
  if(t==='quick'){const k=x.k==='icons'?'icons':x.k==='line'&&x===lines.at(-1)?.x&&(mix||lines.length>1||used.icons)?'ways':'';if(k){if(used[k])return;used[k]=1;const cx=cleanX(x);made.push({id:k==='icons'?'quick':'ways',type:'quick',variant:k,...(cx?{x:cx}:{}),d:structuredClone(EXTRA[k])});return}
   if(mix&&x.k!=='mix'||used.icons&&x.k==='line')return}
  // 앞에 이미 금액이 보이는 목록이 있으면 빈자리를 가격표로 또 채우지 않는다
  const pick=(NEXT[t]||[t]).find(k=>(used[k]||0)<TEXT[k].length&&!(k==='price'&&k!==t&&goods)&&!(k==='faqs'&&(used.faq||plan.some(o=>o.t==='faq'))));if(!pick)return;const i=used[pick]||0;used[pick]=i+1
  const same=pick===t,d=structuredClone(TEXT[pick][i]),y=same?x:{bg:x.bg,al:x.al,p:x.p,c:x.c,m:x.m,r:x.r,st:x.st,ca:x.ca,s:x.s,g:x.g,h:x.h,bt:x.bt,i:x.i},cx=cleanX(y);made.push({id:pick==='quick'&&used.icons?'tiles':pick+(i?i+1:''),type:REAL[pick]||pick,variant:look(pick,y,i),...(cx?{x:cx}:{}),d});
  // 이 모양에서 보이지 않는 사진 자리는 비워, 업종 사진이 보이는 자리에 먼저 가게 한다
  for(const k of HIDDEN[pick+'/'+made.at(-1).variant]||[])delete d[k]}
 for(const {t,x} of plan){const last=made.at(-1);if(last&&last.type===t&&/^(banner|inquiry|visit)$/.test(t))continue;put(t,x||{});
  // 후기는 받은 것이 있을 때만 보이므로, 그 자리의 넘겨 보는 줄은 실제 사진으로 채운다
  if(t==='reviews'&&x?.s&&!used.gallery)put('gallery',{...x,c:Math.max(3,x.c||3),r:'4/3'})}
 const has=t=>made.some(s=>s.type===t),tail=[];if(!made.some(s=>s.type==='items'&&s.variant!=='roll')&&!ref.hero.run)made.splice(Math.min(1,made.length),0,...(()=>{const n0=made.length;put('items',{c:3,m:2,st:ref.sh?'up':ref.ln?'line':'plain'});return made.splice(n0)})())
 if(!has('gallery')&&made.length<6)put('gallery',{c:3,m:2});for(const t of ['faq','inquiry','visit'])if(!has(t))put(t,{})
 for(const k of ['title','body']){const all=made.map(s=>s.d[k]),got=new Set();for(const s of made){const v=s.d[k];if(!/^\{c/.test(v||''))continue;if(got.has(v)&&FREE.test(s.type)){const n=SPARE[k].find(x=>!all.includes(x));if(n){s.d[k]=n;all.push(n)}}got.add(s.d[k])}}
 const shelf=(made.find(s=>s.type==='items')||made.find(s=>/^(price|gallery)$/.test(s.type))||{id:'items'}).id;for(const s of made)for(const v of Object.values(s.d))if(v?.to==='#items')v.to='#'+shelf
 const flowy=ref.hero.run||ref.hero.fork,hero=flowy?'flow':ref.hero.open?'open':{full:'wide',box:'wide',duo:'duo',text:'plain'}[ref.hero.k],slides=!!spec.hero?.slide&&hero==='wide'
 const sections=[{id:'hero',type:'hero',variant:hero,d:{kicker:ref.hero.open||flowy&&!ref.hero.chip?'':'{cKicker}',title:flowy?'{cHeadTwo}':'{cHeadline}',body:'{cLead}',cta,cta2:{label:'{see}',to:'#'+shelf},image:'hero'}},...made]
 const MENU={items:'{items}',steps:'{steps}',gallery:'{gallery}',price:'{price}',story:'{shop} 소개',faq:'자주 묻는 질문',visit:'{visit}',inquiry:'{inquiry}',board:'{items}'},menu=[];for(const s of made)if(MENU[s.type]&&s.variant!=='words'&&!menu.some(m=>m.label===MENU[s.type]))menu.push({label:MENU[s.type],to:s.id})
 const want=Math.min(6,Math.max(4,spec.head?.n||5));while(menu.length>want){const i=menu.findIndex(m=>/^(faq|price|board)/.test(m.to));menu.splice(i<0?menu.length-2:i,1)}
 return {manifest:{id:REFER,version:'1.2.0',title:(ref.shot?'화면 사진 참고 디자인':'참고 디자인 '+ref.host).slice(0,40),kind:'standard',category:'참고 디자인',industries:[],style:'refer@1.2.0'},schema:{sections:{hero:{move:false,hide:false,remove:false},inquiry:{remove:false}}},ref,
  defaults:{theme:{accent:hex(spec.c?.accent)||'#2264e6',font:one(spec.t?.font,FONTS5),motion:ref.an!=='none'||slides,keep:!!hex(spec.c?.accent)},menu,sections,data:slides?{banners:[{small:'{label}',title:'{cBannerOne}',image:'scene1'},{small:'{label}',title:'{cBannerTwo}',image:'scene2'}]}:made.some(s=>s.variant==='cut'&&plan.some(o=>o.t==='banner'&&o.x?.s))&&hero!=='wide'?{banners:['{cBannerTwo}','{cSide}','{cSceneOne}'].filter(x=>!made.some(s=>s.d.title===x)).slice(0,2).map((title,i)=>({title,image:['detail','process'][i]}))}:{}}}
}
// ---- 고객에게 보여줄 참고 특징
const NM={items:'목록',gallery:'사진',steps:'순서 안내',quick:'바로가기',notices:'소식',reviews:'후기',board:'흐르는 현황판',faq:'질문과 답',story:'소개',banner:'강조 띠',panel:'넓은 사진',price:'가격표',inquiry:'문의',visit:'오시는 길',video:'영상',feats:'장점 카드',roll:'위로 도는 목록',words:'흐르는 띠',twin:'두 갈래 안내',cut:'둥근 배너'}
export function features(spec){
 const r=cleanRef(spec),o=(spec.order||[]),grid=o.filter(s=>s.x?.c>1),g=grid.find(s=>s.t==='items')||grid[0]
 return [
  ['위쪽 메뉴',`${{row:'로고와 메뉴를 한 줄에',two:'로고 아래 메뉴 줄',mid:'가운데 로고'}[r.head.k]} · 메뉴 ${{l:'왼쪽',c:'가운데',r:'오른쪽'}[r.head.menu]} · 높이 ${Math.round(r.head.h)}px${r.head.lq?' · 왼쪽 단추 두 개':''}${r.head.fix?' · 따라오는 메뉴':''}`],
  ['첫 화면',`${r.hero.run?'가운데 큰 글 아래로 상품이 흐름':r.hero.open?'밝은 바탕, 글 옆으로 넓은 사진':{full:'화면 폭 가득한 사진',box:'본문 폭 안의 사진',duo:'글과 사진을 나란히',text:'글 중심'}[r.hero.k]}${r.hero.fork?' · 두 갈래 바로가기':''}${r.hero.run?'':` · 높이 ${Math.round(r.hero.h)}px`} · 글 ${{l:'왼쪽',c:'가운데',r:'오른쪽'}[r.hero.al]}${r.hero.chip?' · 작은 이름표':''}${r.hero.live?' · 살아 있는 알림줄':''}${r.hero.hl?' · 색 낱말':''}${r.hero.pill?' · 한 줄 입력칸':''}${r.hero.card?' · 사진 위 카드':''}${spec.hero?.slide?' · 넘어가는 배너':''}`],
  ['본문 폭과 여백',`폭 ${Math.round(r.w)}px · 구역 위아래 여백 ${Math.round(r.sp)}px`],
  ['글자',`큰 제목 ${Math.round(r.t.h1)}px, 구역 제목 ${Math.round(r.t.h2)}px, 본문 ${Math.round(r.t.b)}px · 굵기 ${r.t.hw}`],
  ['색',[hex(spec.c?.accent)&&'대표색 '+spec.c.accent,r.c.btn&&r.c.btn!==hex(spec.c?.accent)&&'첫 화면 버튼 '+r.c.btn,'배경 '+r.c.bg,r.c.soft&&'구역 배경 '+r.c.soft,o.some(s=>s.x?.bg==='dark')&&r.c.dark&&'어두운 구역 '+r.c.dark].filter(Boolean).join(' · ')],
  ...(g?[['카드 배치',`PC ${g.x.c}칸, 모바일 ${g.x.m||1}칸${g.x.r?' · 사진 '+g.x.r.replace('/','대'):''} · 모서리 ${Math.round(r.r.card)}px${r.sh?' · 그림자':r.ln?' · 테두리':''}`]]:[]),
  ['버튼',`${r.btn==='fill'?'색을 채운':'테두리만 있는'} 버튼 · 모서리 ${Math.round(r.r.btn)}px`],
  ['구역 순서',o.slice(0,12).map(s=>NM[s.t==='banner'&&s.x?.bh?'cut':s.t]||s.t).filter((x,i,a)=>x!==a[i-1]).join(' → ')],
  ['움직임',[{none:'',up:`아래에서 ${Math.round(r.ay)}px 올라오며 나타남`,fade:'서서히 나타남',zoom:'커지며 나타남',side:'옆에서 나타남'}[r.an],(r.hero.run||o.some(s=>/^(words|roll|board)$/.test(s.t)))&&'저절로 흐르는 줄',r.fl&&'아래에 떠서 따라오는 단추',r.hv&&{up:'마우스를 올리면 카드가 떠오름',zoom:'마우스를 올리면 커짐'}[r.hv]].filter(Boolean).join(' · ')||'움직임 없음'],
  ...(spec.shot?[]:[['모바일',spec.m?.view===false?'모바일 화면이 따로 없어 구조픽 기준으로 맞춤':[spec.m?.drawer&&'접히는 메뉴',r.m.dock&&'아래 고정 버튼',g&&`카드 ${g.x.m||1}칸`].filter(Boolean).join(' · ')||'한 줄 배치']])
 ]
}
