/* 구조픽 ME 꾸미기: 움직이는 배경, 글꼴, 버튼 표현, 프로필 배치.
   편집기 미리보기와 공개 페이지(/@주소)가 이 파일 하나를 함께 쓴다. */
(()=>{
'use strict'
const fonts=[
 ['noto','고딕','Noto Sans KR','본고딕','400;700;900'],
 ['plex','고딕','IBM Plex Sans KR','플렉스 산스','400;700'],
 ['gothica','고딕','Gothic A1','고딕 A1','400;700;900'],
 ['dodum','고딕','Gowun Dodum','고운돋움',''],
 ['myeongjo','명조','Nanum Myeongjo','나눔명조','400;800'],
 ['serif','명조','Noto Serif KR','본명조','400;700'],
 ['batang','명조','Gowun Batang','고운바탕','400;700'],
 ['hahmlet','명조','Hahmlet','함렛','400;700'],
 ['song','명조','Song Myung','송명',''],
 ['pen','손글씨','Nanum Pen Script','나눔펜',''],
 ['gaegu','손글씨','Gaegu','개구','400;700'],
 ['melody','손글씨','Hi Melody','하이멜로디',''],
 ['gamja','손글씨','Gamja Flower','감자꽃',''],
 ['poor','손글씨','Poor Story','푸어스토리',''],
 ['brush','손글씨','Nanum Brush Script','나눔붓',''],
 ['single','손글씨','Single Day','싱글데이',''],
 ['jua','제목용','Jua','주아',''],
 ['dohyeon','제목용','Do Hyeon','도현',''],
 ['blackhan','제목용','Black Han Sans','검은고딕',''],
 ['bagel','제목용','Bagel Fat One','베이글팻',''],
 ['gasoek','제목용','Gasoek One','가석',''],
 ['dongle','제목용','Dongle','동글','400;700'],
 ['gugi','제목용','Gugi','구기',''],
 ['orbit','제목용','Orbit','오르빗',''],
 ['yeonsung','제목용','Yeon Sung','연성',''],
 ['diphylleia','제목용','Diphylleia','산하엽','']
]
const tall={pen:.66,brush:.5,gaegu:.46,melody:.4,gamja:.47,dongle:.47}
// [이름, 바탕색, 글자색, 버튼색, 위→아래 하늘색]
const scenes={
 star:['별빛 밤','#0d1330','#f6f4ff','#ffd98a',['#0a0f28','#1a2150','#3a2f66']],
 aurora:['오로라','#04141f','#eafff8','#7df0c4',['#030d18','#06202e','#0b3a3f']],
 firefly:['반딧불 숲','#0a211b','#f4ffe9','#d9f27c',['#06160f','#0e2b21','#1c4a35']],
 city:['도시 야경','#15122b','#fff5ee','#ffb48a',['#0c0d22','#291f49','#6d3a5d']],
 rain:['비 오는 창가','#202c39','#f1f6fb','#a9d3ff',['#17212c','#2a3a4b','#465a6c']],
 snow:['첫눈','#22344e','#ffffff','#ffffff',['#17273f','#33507a','#6484a8']],
 sunset:['노을 구름','#70407c','#ffffff','#fff0cf',['#2a2861','#74407f','#b9546a','#d3745a']],
 sea:['여름 바다','#dff5fa','#0c3547','#0a6f92',['#e9f9fc','#b5e7f0','#74cadd']],
 blossom:['벚꽃 바람','#ffeef2','#4a2333','#d5446f',['#fff6f7','#ffe6ec','#fbcbd9']],
 bubble:['비눗방울','#eef3ff','#26314d','#5b62e8',['#eaf6ff','#f1edff','#ffeef6']],
 leaf:['가을 낙엽','#fbe9d0','#43230f','#b4481c',['#fdf3e1','#f8d9ae','#eeb27a']],
 confetti:['축하 종이','#fffaf0','#2b2440','#f0503c',['#fffdf7','#fff5e4','#ffeed6']]
}
const fx={none:'없음',beat:'두근두근',ring:'퍼지는 빛',shine:'반짝',sway:'살랑살랑',hop:'통통'}
const shades={none:'없음',soft:'은은하게',solid:'또렷하게',press:'도톰하게'}
const heroes={full:'큰 사진',edge:'사진 그대로',round:'동그라미',square:'둥근 네모',cover:'표지와 사진',text:'글자만'}
const css=document.createElement('style')
css.textContent=`
.site.lkOn{overflow:clip}
.site .guest small{color:inherit;opacity:.72}
.lkScene{position:absolute;inset:0;z-index:-1;pointer-events:none}
.lkScene canvas{position:sticky;top:0;display:block;width:100%}
.site.lkMove{--rule:color-mix(in srgb,var(--ink) 20%,transparent)}
.site.lkMove .hero{background:none!important}
.site.lkDark{text-shadow:0 1px 9px color-mix(in srgb,var(--paper) 78%,transparent)}.site.lkDark :is(.go.custom,a.meEm,.share){text-shadow:none}
.site.lkMove.lk-solid{--edge2:var(--btn)}
.site.lkTint .info .go.custom:not(.outline),.site.lkTint a.meEm{background:var(--btn);color:var(--btnText)}
.site.lkTint .info .go.custom.outline{border-color:var(--btn)}
.site.lkTint.lkPoint .info .go.custom:not(.outline):not(.lkMain),.site.lkCard a.meCard:not(.meEm),.site.lkCard .bizCard{background:var(--card,color-mix(in srgb,var(--paper) 72%,white));color:var(--ink);border:1px solid var(--rule)}
.site.lkMove.lkPoint .info .go.custom:not(.outline):not(.lkMain),.site.lkMove a.meCard:not(.meEm),.site.lkMove .bizCard{background:color-mix(in srgb,var(--paper) 42%,transparent);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.site.lkTint .info .bizCard button.go.custom:not(.outline){background:var(--btn)!important;color:var(--btnText)!important}
.site.lkRad .info .go.custom,.site.lkRad a.meCard,.site.lkRad .bizCard,.site.lkRad .info .bizCard button.go.custom{border-radius:var(--rad)!important}
.site.lkRad a.meCard>img{border-radius:max(0px,calc(var(--rad) - 6px))}
.site.lkRad a.meCard.large{border-radius:min(var(--rad),26px)!important}.site.lkRad a.meCard.large>img{border-radius:0}.site.lkRad .bizCard{border-radius:min(var(--rad),24px)!important}
.site.lk-soft :is(.go.custom:not(.bizCard *),a.meCard,.bizCard){box-shadow:0 calc(var(--dep)*.8px) calc(var(--dep)*2.6px) #0a10242e}
.site.lk-solid :is(.go.custom:not(.bizCard *),a.meCard,.bizCard){box-shadow:calc(var(--dep)*1px) calc(var(--dep)*1px) 0 var(--edge2,color-mix(in srgb,var(--ink) 88%,transparent));border:1.5px solid var(--edge2,var(--ink))}
.site.lk-press :is(.go.custom:not(.bizCard *),a.meCard,.bizCard){box-shadow:0 calc(var(--dep)*1px) 0 color-mix(in srgb,var(--btn) 62%,#111827)}
.site.lk-press :is(.go.custom,a.meCard):active{transform:translateY(calc(var(--dep)*.7px));box-shadow:none}
.site.lkTint .info.linkBox{padding-block:calc(var(--space,5cqw)*.36 + var(--dep,0)*.4px)}
.site.phonePage.lkH .names .big{font-size:calc(clamp(19px,6.1cqw,29px)*var(--nameK,1))!important;letter-spacing:-.03em}
.site.phonePage.lkH-round .portraitCrop,.site.phonePage.lkH-square .portraitCrop{width:33cqw;max-width:158px;margin:18cqw auto 4cqw;mask-image:none;-webkit-mask-image:none;border-radius:50%;box-shadow:0 0 0 4px color-mix(in srgb,var(--paper) 40%,white),0 8px 26px #0b12282e}
.site.phonePage.lkH-square .portraitCrop{border-radius:30%}
.site.phonePage.lkH-edge .portraitCrop{mask-image:none;-webkit-mask-image:none}
.site.phonePage.lkTall .subname{font-size:max(1.32em,18px)!important}
.site.phonePage.lkH-edge .names{padding-top:22px}
.site.phonePage.lkH-text .portraitCrop{display:none}
.site.phonePage.lkH-text .names{padding-top:23cqw}
.site.phonePage.lkH-cover .lkCover{height:42cqw;overflow:hidden;position:relative}
.site.phonePage.lkH-cover .lkCover img{position:absolute;inset:-12%;width:124%;height:124%;max-width:none;object-fit:cover;filter:blur(16px) saturate(1.25)}
.site.phonePage.lkH-cover .portraitCrop{width:29cqw;max-width:140px;margin:-15cqw auto 3cqw;mask-image:none;-webkit-mask-image:none;border-radius:50%;box-shadow:0 0 0 4px var(--paper)}
/* 블록 하나에만 준 버튼 모양 (style.look.only) */
.site .x1c:not(.outline){background:var(--btn)!important;color:var(--btnText)!important;border-color:transparent!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
.site .x1c.outline{background:none!important;border:1.5px solid var(--btn)!important;color:inherit!important}
.site .x1t{color:var(--btnText)!important}
.site .x1r{border-radius:var(--rad)!important}
.site .x1s-none{box-shadow:none!important}.site.lk-solid .x1s-none:not(.outline){border-color:transparent!important}
.site .x1s-soft{box-shadow:0 calc(var(--dep)*.8px) calc(var(--dep)*2.6px) #0a10242e!important}
.site .x1s-solid{box-shadow:calc(var(--dep)*1px) calc(var(--dep)*1px) 0 color-mix(in srgb,var(--ink) 88%,transparent)!important;border:1.5px solid var(--ink)!important}
.site .x1s-press{box-shadow:0 calc(var(--dep)*1px) 0 color-mix(in srgb,var(--btn) 62%,#111827)!important}
/* 카드와 목록: 사진은 카드 끝까지 채우고, 글은 왼쪽, 화살표는 오른쪽에 둔다 */
.meCard i{font-style:normal}
.site.lkOn .blockTitle{text-wrap:balance;word-break:keep-all}
.site.lkOn .bodytext{text-wrap:pretty;word-break:keep-all;line-height:1.6;color:color-mix(in srgb,var(--ink) 74%,var(--paper))}
.site.lkOn .info:has(>.blockTitle):has(+.info>.bodytext){padding-bottom:0}.site.lkOn .info:has(>.blockTitle)+.info:has(>.bodytext){padding-top:2.6cqw}
.site.lkOn .info:has(>.bodytext)+.info.linkBox{padding-top:0}
.site.lkCard a.meCard.small:not(:has(>img,small)){justify-content:center;min-height:56px;padding:4cqw;font-size:clamp(15px,4.3cqw,20px);letter-spacing:-.03em;text-align:center}
.site.lkCard a.meCard.small:not(:has(>img,small)) i{display:none}
.site.lkCard .cxList>a.go.custom{font-size:clamp(15px,4.2cqw,20px);letter-spacing:-.03em}
/* 글을 왼쪽에 맞추면 사진과 이름도 왼쪽에 놓는다 */
.site.phonePage:is(.lkH-round,.lkH-square)[style*="text-align: left"] .portraitCrop{width:21cqw;max-width:100px;margin:19cqw 0 4.4cqw 6cqw;box-shadow:0 6px 20px #0b12281f}
.site.phonePage:is(.lkH-round,.lkH-square,.lkH-text)[style*="text-align: left"] .names{text-align:left;padding:0 6cqw 3cqw}
.site.phonePage.lkH-text[style*="text-align: left"] .names{padding-top:23cqw}
.site.lkCard [data-block]>.micro:first-child:has(+p){display:none}
.site.lkCard .info :is(.gpCols,.gpCards,.gpStrip)>a.go.custom:has(>img){display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:0;padding:0;min-height:0;overflow:hidden;text-align:start;background:var(--card);color:var(--ink);border:1px solid var(--line);font-size:clamp(14px,4.1cqw,19px);font-weight:650;letter-spacing:-.03em;line-height:1.35}
.site.lkRad .info :is(.gpCols,.gpCards,.gpStrip)>a.go.custom:has(>img){border-radius:min(var(--rad),22px)!important}
.site.lkCard :is(.gpCols,.gpCards,.gpStrip)>a.go.custom>img{grid-column:1/-1;width:100%;height:auto;aspect-ratio:3/2;object-fit:cover;border-radius:0}
.site.lkCard :is(.gpCols,.gpCards,.gpStrip)>a.go.custom:has(>img)>span{padding:3.2cqw 0 3.4cqw 3.8cqw;min-width:0}
.site.lkCard :is(.gpCols,.gpCards,.gpStrip)>a.go.custom:has(>img)>b{padding-right:3.8cqw}
.site.lkCard .gpThree>a.go.custom:has(>img){font-size:clamp(12.5px,3.4cqw,16px)}.site.lkCard .gpThree>a.go.custom:has(>img)>b{display:none}
.site.lkCard .gpCols{gap:3cqw}
.site.lkCard .cx a.go>b{font-size:0;font-size-adjust:none;line-height:0;display:grid;place-items:center}
.site.lkCard .cx a.go>b::after{content:"";width:8px;height:8px;border:solid currentColor;border-width:2px 2px 0 0;border-radius:1px;transform:rotate(45deg);margin-right:3px;opacity:.38}
.site.lkCard[style*="text-align: left"] .cxList>a.go.custom{justify-content:space-between;padding-inline:4.6cqw}
.site.lkCard .cx[data-section="menuList"]>.cxList{background:var(--card);border:1px solid var(--line);border-radius:min(var(--rad,18px),22px);padding:1.6cqw 4.6cqw}
.site.lkCard .cx[data-section="menuList"]>.cxList>:first-child{border-top:0}.site.lkCard .cx[data-section="menuList"]>.cxList>:last-child{border-bottom:0}
.site.lkCard .cx[data-section="menuList"] .cxCard:has(.mnPic){grid-template-columns:54px minmax(0,1fr);column-gap:14px;padding:15px 0}
.site.lkCard .mnPic{width:54px;height:54px;border-radius:15px}
.site.lkCard .cx[data-section] h3{font-size:clamp(19px,5.3cqw,25px);letter-spacing:-.045em}
.site.lkCard .cx:is([data-section="statsBox"],[data-section="hours"],[data-section="list"]) .cxCard{background:var(--card);border:1px solid var(--line);border-radius:min(var(--rad,18px),22px);padding:4.4cqw 4.6cqw}
.site.lkCard .stepNo i{display:none}
.site.lkCard .cx>.cxCard{background:var(--card);border:1px solid var(--line);border-radius:min(var(--rad,18px),22px);padding:4.4cqw 4.6cqw}
.site.lkCard .bizCard{padding:4.4cqw 4.6cqw}
.site.lkCard .info.linkBox+.info:has(h3){padding-top:7cqw}
.site.lkCard[style*="text-align: center"] .cx[data-section]>h3{text-align:center}
.site.lkCard .cxList>a.go.custom:has(>img){display:grid;grid-template-columns:46px minmax(0,1fr) auto;gap:14px;align-items:center;text-align:start;padding:3.2cqw 4.6cqw 3.2cqw 3.6cqw}
.site.lkCard .cxList>a.go.custom>img{width:46px;height:46px;aspect-ratio:1;object-fit:cover;border-radius:13px}
.site.lkCard.lk-soft .cx:is([data-section="menuList"],[data-section="steps"],[data-section="faq"])>.cxList{box-shadow:0 calc(var(--dep)*.8px) calc(var(--dep)*2.6px) #0a10242e}
.site.lkCard.lk-solid .cx:is([data-section="menuList"],[data-section="steps"],[data-section="faq"])>.cxList{box-shadow:calc(var(--dep)*1px) calc(var(--dep)*1px) 0 var(--edge2,color-mix(in srgb,var(--ink) 88%,transparent));border:1.5px solid var(--edge2,var(--ink))}
.site.lkCard.lk-press .cx:is([data-section="menuList"],[data-section="steps"],[data-section="faq"])>.cxList{box-shadow:0 calc(var(--dep)*1px) 0 color-mix(in srgb,var(--btn) 62%,#111827)}
.site.lkCard :is(.bizCard,a.meCard:not(.meEm)),.site.lkTint.lkPoint .info .cxList>a.go.custom:not(.outline):not(.lkMain){border-color:var(--line)}
.site.lkCard .cx[data-section="steps"]>.cxList{gap:0;background:var(--card);border:1px solid var(--line);border-radius:min(var(--rad,18px),22px);padding:1.6cqw 4.6cqw}
.site.lkCard .cx[data-section="steps"]>.cxList>.cxCard{position:relative;display:grid;grid-template-columns:30px minmax(0,1fr);column-gap:14px;row-gap:3px;padding:15px 0;background:none;border:0;border-radius:0;text-align:start}
.site.lkCard .cx[data-section="steps"] .cxCard>*{grid-column:2}
.site.lkCard .cx[data-section="steps"] .cxCard>.stepNo{grid-area:1/1/span 2;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--markBg);color:var(--mark);font:700 14px/1 inherit;font-family:inherit;letter-spacing:0;z-index:1}
.site.lkCard .cx[data-section="steps"] .cxCard:not(:last-child)::before{content:"";position:absolute;left:14px;top:51px;bottom:-9px;width:2px;border-radius:2px;background:color-mix(in srgb,var(--btn) 14%,transparent)}
.site.lkCard .cx[data-section="faq"]>.cxList{background:var(--card);border:1px solid var(--line);border-radius:min(var(--rad,18px),22px);padding:1.2cqw 4.6cqw}
.site.lkCard .cx[data-section="faq"]>.cxList>:first-child{border-top:0}.site.lkCard .cx[data-section="faq"]>.cxList>:last-child{border-bottom:0}
.site.lkMove.lkCard :is(.cx:is([data-section="menuList"],[data-section="steps"],[data-section="faq"])>.cxList,:is(.gpCols,.gpCards,.gpStrip)>a.go.custom:has(>img)){-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
/* 이름 아래 협업 제안 단추 */
.site .lkOffer{display:inline-flex;align-items:center;gap:7px;min-height:42px;margin:13px 0 2px;padding:0 17px 0 14px;border:1.5px solid currentColor;border-radius:99px;background:color-mix(in srgb,var(--paper) 46%,transparent);color:var(--ink);font:inherit;font-size:14px;font-weight:650;letter-spacing:-.02em;line-height:1.2;cursor:pointer;text-shadow:none}
.site .lkOffer svg{width:18px;height:18px;flex:none}
@media(prefers-reduced-motion:no-preference){
.lkFx-beat .lkHot,.x1f-beat{animation:lkBeat 1.9s ease-in-out infinite}
.lkFx-ring .lkHot,.x1f-ring{animation:lkRing 1.8s ease-out infinite}
.lkFx-sway .lkHot,.x1f-sway{animation:lkSway 2.6s ease-in-out infinite}
.lkFx-hop .lkHot,.x1f-hop{animation:lkHop 2.2s ease infinite}
.lkFx-shine .lkHot,.x1f-shine{position:relative;overflow:hidden}
.lkFx-shine .lkHot::after,.x1f-shine::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 38%,#ffffffa8 50%,transparent 62%);transform:translateX(-110%);animation:lkShine 2.8s ease-in-out infinite;pointer-events:none}
}
@keyframes lkBeat{0%,36%,100%{transform:scale(1)}12%{transform:scale(1.035)}22%{transform:scale(1)}29%{transform:scale(1.022)}}
@keyframes lkRing{0%{outline:0 solid var(--btn);outline-offset:0;outline-color:color-mix(in srgb,var(--btn) 65%,transparent)}70%,100%{outline:9px solid transparent;outline-offset:2px}}
@keyframes lkSway{0%,60%,100%{transform:rotate(0)}10%{transform:rotate(-1.5deg)}24%{transform:rotate(1.5deg)}38%{transform:rotate(-1deg)}50%{transform:rotate(.5deg)}}
@keyframes lkHop{0%,44%,100%{transform:translateY(0)}12%{transform:translateY(-8px)}24%{transform:translateY(0)}33%{transform:translateY(-3px)}}
@keyframes lkShine{0%,30%{transform:translateX(-110%)}75%,100%{transform:translateX(110%)}}
`
document.head.append(css)

const loaded=new Set()
function fontCSS(id,sample){
 const f=fonts.find(x=>x[0]===id);if(!f)return ''
 const key=id+(sample?'~':'')
 if(!loaded.has(key)&&!(sample&&loaded.has(id))){
  loaded.add(key)
  const l=document.createElement('link');l.rel='stylesheet'
  l.href='https://fonts.googleapis.com/css2?family='+f[2].replaceAll(' ','+')+(f[4]?':wght@'+(sample?f[4].split(';')[1]:f[4]):'')+'&display=swap'+(sample?'&text='+encodeURIComponent(sample):'')
  document.head.append(l)
 }
 return '"'+f[2]+'","Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif'
}
const light=hex=>{const [r,g,b]=hex.slice(1).match(/../g).map(x=>parseInt(x,16));return r*.299+g*.587+b*.114>158}

/* ---------- 움직이는 배경 ---------- */
function rng(seed){return ()=>{seed=seed*16807%2147483647;return (seed-1)/2147483646}}
const glowCache={}
function glow(color){
 if(glowCache[color])return glowCache[color]
 const c=document.createElement('canvas');c.width=c.height=64
 const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32)
 r.addColorStop(0,color+'ff');r.addColorStop(.25,color+'99');r.addColorStop(1,color+'00')
 g.fillStyle=r;g.fillRect(0,0,64,64)
 return glowCache[color]=c
}
const dot=(g,color,x,y,r,a)=>{g.globalAlpha=Math.max(0,Math.min(1,a));g.drawImage(glow(color),x-r,y-r,r*2,r*2);g.globalAlpha=1}
const make={
 star(w,h,R){
  const st=Array.from({length:Math.round(w*h/2600)},()=>[R()*w,R()*h,.4+R()*1.3,R()*6.3,.5+R()*1.6])
  const dust=Array.from({length:26},(_,i)=>{const k=i/25;return [w*(1.15-k*1.3)+(R()-.5)*w*.25,h*(.02+k*.75)+(R()-.5)*h*.12,w*(.13+R()*.2)]})
  return (g,t)=>{
   for(const [x,y,r] of dust)dot(g,'#7d7be0',x,y,r,.11)
   for(const [x,y,r,p,s] of st){
    const a=.35+.65*Math.abs(Math.sin(t*s*.6+p))
    if(r>1.35)dot(g,'#fff2cf',x,y,r*5.5,a*.55)
    g.globalAlpha=a;g.fillStyle='#fff';g.beginPath();g.arc(x,y,r*.8,0,7);g.fill()
   }
   g.globalAlpha=1
   const k=(t%7)/1.1
   if(k<1){const x=w*(.95-k*.75),y=h*(.08+k*.24),l=w*.24*(1-k*.4),q=g.createLinearGradient(x,y,x+l,y-l*.34);q.addColorStop(0,'#fff');q.addColorStop(1,'#ffffff00');g.strokeStyle=q;g.lineWidth=1.6;g.globalAlpha=Math.sin(k*3.14);g.beginPath();g.moveTo(x,y);g.lineTo(x+l,y-l*.34);g.stroke();g.globalAlpha=1}
  }
 },
 aurora(w,h,R){
  const st=Array.from({length:60},()=>[R()*w,R()*h*.8,.4+R()*.9,R()*6])
  const bands=[['#38e3a5',.30,.36,1.1],['#46b9e8',.38,.30,.8],['#9d7bff',.24,.26,1.4]]
  return (g,t)=>{
   for(const [x,y,r,p] of st){g.globalAlpha=.3+.4*Math.abs(Math.sin(t*.5+p));g.fillStyle='#fff';g.fillRect(x,y,r,r)}
   g.globalCompositeOperation='lighter'
   const n=46
   bands.forEach(([c,y0,len,s],b)=>{
    for(let i=0;i<n;i++){
     const u=i/n,x=u*w,wave=Math.sin(u*5.2*s+t*.32+b*2)*.07+Math.sin(u*11+t*.21*s)*.025
     const y=h*(y0+wave),L=h*len*(.72+.28*Math.sin(u*9+t*.55+b))
     const q=g.createLinearGradient(0,y-L,0,y+L*.22)
     q.addColorStop(0,c+'00');q.addColorStop(.72,c+'38');q.addColorStop(.86,c+'70');q.addColorStop(1,c+'00')
     g.globalAlpha=.55+.45*Math.sin(u*7-t*.4+b*1.7);g.fillStyle=q;g.fillRect(x,y-L,w/n+1,L*1.22)
    }
   })
   g.globalCompositeOperation='source-over';g.globalAlpha=1
   ridge(g,w,h,.9,.05,'#02090f',3)
  }
 },
 firefly(w,h,R){
  const fl=Array.from({length:26},()=>[R()*w,h*(.25+R()*.7),R()*6.3,.3+R()*.6,3+R()*5])
  const trees=[[.60,'#0c2a20',.9],[.72,'#081f17',1.2],[.84,'#04130d',1.6]].map(([y,c,k])=>[c,Array.from({length:Math.ceil(9/k)+2},(_,i)=>[(i-.5+R()*.6)*w/(8/k),h*(y+R()*.05),w*.085*k*(.8+R()*.5),h*.2*k*(.8+R()*.5)])])
  return (g,t)=>{
   dot(g,'#8fd48a',w*.62,h*.42,w*.75,.18)
   for(const [c,row] of trees){g.fillStyle=c;for(const [x,y,tw,th] of row){g.beginPath();for(let j=0;j<4;j++){const yy=y-th*.5+j*th*.2,ww=tw*(.38+j*.24);g.moveTo(x,yy-th*.34);g.lineTo(x+ww,yy+th*.2);g.lineTo(x-ww,yy+th*.2)}g.fill();g.fillRect(x-tw*2,y+th*.27,tw*4,h)}}
   for(const [x,y,p,s,r] of fl){
    const px=x+Math.sin(t*s*.5+p)*w*.09,py=y+Math.cos(t*s*.37+p*2)*h*.05,a=Math.pow(.5+.5*Math.sin(t*s*2+p),2)
    dot(g,'#e8ff8a',px,py,r*3.4,a*.8);g.globalAlpha=a;g.fillStyle='#fbffd9';g.beginPath();g.arc(px,py,r*.27,0,7);g.fill();g.globalAlpha=1
   }
  }
 },
 city(w,h,R){
  const bk=Array.from({length:12},()=>[R()*w,h*(.12+R()*.5),w*(.035+R()*.07),['#ffb27a','#ff7fa3','#8fa2ff','#ffd9a0'][R()*4|0],R()*6])
  const rows=[[.66,'#241b40',.075],[.76,'#17122e',.1],[.87,'#0c0a1c',.13]].map(([y,c,bw],ri)=>{const out=[];let x=-w*.05;while(x<w*1.05){const W=w*bw*(.7+R()*.8),top=h*(y-R()*.13),win=[];for(let yy=top+10;yy<h;yy+=9)for(let xx=x+5;xx<x+W-6;xx+=8)if(R()<.3)win.push([xx,yy,R()*40]);out.push([x,top,W,win]);x+=W+R()*4}return [c,out,ri]})
  return (g,t)=>{
   dot(g,'#ff9a7a',w*.5,h*.72,w*.95,.34)
   for(const [x,y,r,c,p] of bk)dot(g,c,x+Math.sin(t*.12+p)*10,y+Math.cos(t*.1+p)*8,r*1.7,.2+.1*Math.sin(t*.7+p))
   for(const [c,bs,ri] of rows){for(const [x,top,W,win] of bs){g.fillStyle=c;g.fillRect(x,top,W,h-top);g.fillStyle='#ffd48f';for(const [a,b,p] of win){g.globalAlpha=(Math.sin(t*.25+p)>-.6?.62:.08)*(.45+ri*.25);g.fillRect(a,b,3.4,4.2)}g.globalAlpha=1}}
  }
 },
 rain(w,h,R){
  const bk=Array.from({length:15},()=>[R()*w,h*(.3+R()*.6),w*(.06+R()*.12),['#ffc37a','#7ab8ff','#ff9a8f','#b9d9ff'][R()*4|0],R()*6])
  const st=Array.from({length:Math.round(w*h/6200)},()=>[R()*w*1.1,R()*h,14+R()*26,340+R()*260,.12+R()*.22])
  const drops=Array.from({length:46},()=>[R()*w,R()*h,1.1+R()*2.6,R()*20,R()<.24])
  return (g,t)=>{
   for(const [x,y,r,c,p] of bk)dot(g,c,x,y,r*1.6,.26+.07*Math.sin(t*.6+p))
   g.strokeStyle='#d9ebff';g.lineWidth=1
   for(const [x,y,l,s,a] of st){const yy=(y+t*s)%(h+60)-40;g.globalAlpha=a;g.beginPath();g.moveTo(x,yy);g.lineTo(x-l*.09,yy+l);g.stroke()}
   for(const [x,y,r,p,run] of drops){
    let yy=y;if(run){const k=(t*.055+p)%1;yy=(y+Math.pow(k,1.8)*h*1.1)%(h+30);g.globalAlpha=.12;g.fillStyle='#fff';g.fillRect(x-r*.35,yy-46,r*.7,46)}
    g.globalAlpha=.5;g.fillStyle='#e6f2ff';g.beginPath();g.ellipse(x,yy,r,r*1.25,0,0,7);g.fill()
    g.globalAlpha=.95;g.fillStyle='#fff';g.beginPath();g.arc(x-r*.3,yy-r*.4,r*.3,0,7);g.fill()
   }
   g.globalAlpha=1
  }
 },
 snow(w,h,R){
  const fl=Array.from({length:Math.round(w*h/3300)},()=>[R()*w,R()*h,.8+R()*2.8,R()*6.3,14+R()*34])
  return (g,t)=>{
   dot(g,'#ffffff',w*.76,h*.16,w*.22,.32)
   ridge(g,w,h,.72,.07,'#4d6a8b',2);ridge(g,w,h,.82,.06,'#64829f',5);ridge(g,w,h,.92,.04,'#7f9ab5',8)
   for(const [x,y,r,p,s] of fl){const yy=(y+t*s)%(h+10)-5,xx=x+Math.sin(t*.5+p)*12;g.globalAlpha=r>2.4?.9:.62;g.fillStyle='#fff';g.beginPath();g.arc(xx,yy,r,0,7);g.fill()}
   g.globalAlpha=1
  }
 },
 sunset(w,h,R){
  const cl=[]
  for(let i=0;i<7;i++){const y=h*(.2+i*.105+R()*.03),s=.7+R()*.8,parts=Array.from({length:13},(_,k)=>[(k-6)*w*.047*s+(R()-.5)*14,(R()-.7)*h*.018*s-(6-Math.abs(k-6))*h*.0032*s,w*(.05+R()*.06)*s]);cl.push([R()*w*1.6,y,4+R()*7,parts,i%2?'#f7b08f':'#ef8f93'])}
  return (g,t)=>{
   dot(g,'#ffc58a',w*.5,h*.86,w*.75,.5);dot(g,'#ffe9c4',w*.5,h*.88,w*.15,.95)
   for(const [x,y,s,parts,c] of cl){const xx=(x+t*s)%(w*1.8)-w*.4;for(const [a,b,r] of parts)dot(g,c,xx+a,y+b,r*1.5,.3)}
   ridge(g,w,h,.93,.03,'#43284f',4)
  }
 },
 sea(w,h,R){
  const sp=Array.from({length:44},()=>[R()*w,h*(.62+R()*.36),R()*6.3,1+R()*2])
  const layers=[[.60,'#b9e9f1',7,.9],[.69,'#93dae8',9,1.2],[.78,'#6bcade',11,.8],[.88,'#48b7cf',13,1.1]]
  return (g,t)=>{
   dot(g,'#ffffff',w*.76,h*.14,w*.42,.9)
   layers.forEach(([y,c,a,s],i)=>{
    const top=x=>h*y+Math.sin(x/w*7*s+t*(.7+i*.12))*a+Math.sin(x/w*13+t*.5+i)*a*.4
    g.fillStyle=c;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=8)g.lineTo(x,top(x));g.lineTo(w,h);g.fill()
    g.strokeStyle='#ffffff';g.globalAlpha=.5;g.lineWidth=1.6;g.beginPath();for(let x=0;x<=w;x+=8)x?g.lineTo(x,top(x)):g.moveTo(x,top(x));g.stroke();g.globalAlpha=1
   })
   for(const [x,y,p,r] of sp){const a=Math.pow(Math.max(0,Math.sin(t*1.6+p)),4);g.globalAlpha=a*.9;g.fillStyle='#fff';g.fillRect(x-r*2,y,r*4,1.1);g.globalAlpha=1}
  }
 },
 blossom(w,h,R){
  const pt=Array.from({length:Math.round(w*h/7000)},()=>[R()*w,R()*h,4+R()*6,R()*6.3,16+R()*22,['#f59ab6','#f8b4c8','#fdd3de'][R()*3|0]])
  const soft=Array.from({length:7},()=>[R()*w,R()*h,w*(.16+R()*.2)])
  return (g,t)=>{
   for(const [x,y,r] of soft)dot(g,'#ffffff',x,y,r,.6)
   for(const [x,y,r,p,s,c] of pt){
    const yy=(y+t*s)%(h+24)-12,xx=((x+t*s*.45+Math.sin(t*.8+p)*16)%(w+24)+w+24)%(w+24)-12
    g.save();g.translate(xx,yy);g.rotate(t*.5+p);g.scale(1,.45+.55*Math.abs(Math.cos(t*.9+p)));g.fillStyle=c;g.globalAlpha=.9
    g.beginPath();g.moveTo(0,r);g.bezierCurveTo(-r*1.1,r*.3,-r*.8,-r,-r*.18,-r*.85);g.lineTo(0,-r*.6);g.lineTo(r*.18,-r*.85);g.bezierCurveTo(r*.8,-r,r*1.1,r*.3,0,r);g.fill();g.restore()
   }
  }
 },
 bubble(w,h,R){
  const bb=Array.from({length:20},()=>[R()*w,R()*h,w*(.018+R()*R()*.12),R()*6.3,8+R()*16])
  return (g,t)=>{
   dot(g,'#bfe3ff',w*.15,h*.2,w*.6,.5);dot(g,'#e2c9ff',w*.9,h*.5,w*.6,.45);dot(g,'#ffd3e6',w*.3,h*.88,w*.6,.5)
   for(const [x,y,r,p,s] of bb){
    const yy=((y-t*s)%(h+r*4)+h+r*4)%(h+r*4)-r*2,xx=x+Math.sin(t*.5+p)*12
    const q=g.createRadialGradient(xx-r*.25,yy-r*.3,r*.1,xx,yy,r);q.addColorStop(0,'#ffffff18');q.addColorStop(.74,'#ffffff30');q.addColorStop(.92,'#b7c6ff70');q.addColorStop(1,'#ffc7ea90')
    g.fillStyle=q;g.beginPath();g.arc(xx,yy,r,0,7);g.fill()
    g.strokeStyle='#ffffffcc';g.lineWidth=Math.max(.7,r*.035);g.beginPath();g.arc(xx,yy,r*.97,0,7);g.stroke()
    g.lineWidth=Math.max(1,r*.09);g.lineCap='round';g.beginPath();g.arc(xx,yy,r*.74,3.6,4.35);g.stroke()
   }
  }
 },
 leaf(w,h,R){
  const lf=Array.from({length:Math.round(w*h/13000)},()=>[R()*w,R()*h,7+R()*9,R()*6.3,15+R()*20,['#c8501f','#e0832f','#a93c1c','#dba139'][R()*4|0]])
  return (g,t)=>{
   dot(g,'#fffbe8',w*.8,h*.12,w*.6,.8);dot(g,'#ffe0ac',w*.2,h*.6,w*.7,.4)
   for(const [x,y,r,p,s,c] of lf){
    const yy=(y+t*s)%(h+40)-20,xx=x+Math.sin(t*.7+p)*24
    g.save();g.translate(xx,yy);g.rotate(Math.sin(t*.6+p)*1.1+p);g.scale(1,.5+.5*Math.abs(Math.cos(t*.7+p)))
    g.fillStyle=c;g.beginPath();g.moveTo(0,-r);g.bezierCurveTo(r*.95,-r*.5,r*.7,r*.6,0,r);g.bezierCurveTo(-r*.7,r*.6,-r*.95,-r*.5,0,-r);g.fill()
    g.strokeStyle='#5c22104d';g.lineWidth=1;g.beginPath();g.moveTo(0,-r*.8);g.lineTo(0,r*1.4);g.stroke();g.restore()
   }
  }
 },
 confetti(w,h,R){
  const cf=Array.from({length:Math.round(w*h/4800)},()=>[R()*w,R()*h,4+R()*5,R()*6.3,22+R()*30,['#f0503c','#ffb928','#2f6bff','#22b07d','#f48fb7'][R()*5|0],R()*3|0])
  return (g,t)=>{
   for(const [x,y,r,p,s,c,k] of cf){
    const yy=(y+t*s)%(h+24)-12,xx=x+Math.sin(t+p)*10
    g.save();g.translate(xx,yy);g.rotate(t*1.1+p);g.fillStyle=g.strokeStyle=c;g.globalAlpha=.85
    if(k===0){g.scale(1,Math.max(.15,Math.abs(Math.cos(t*2+p))));g.fillRect(-r*.5,-r,r,r*2)}
    else if(k===1){g.beginPath();g.arc(0,0,r*.55,0,7);g.fill()}
    else{g.lineWidth=2.2;g.lineCap='round';g.beginPath();g.moveTo(-r,0);g.quadraticCurveTo(-r*.5,-r,0,0);g.quadraticCurveTo(r*.5,r,r,0);g.stroke()}
    g.restore()
   }
  }
 }
}
function ridge(g,w,h,y,a,c,s){
 g.fillStyle=c;g.beginPath();g.moveTo(0,h)
 for(let x=0;x<=w+6;x+=6){const u=x/w;g.lineTo(x,h*(y+Math.sin(u*4.1+s)*a*.6+Math.sin(u*9.3+s*2)*a*.28))}
 g.lineTo(w,h);g.fill()
}
function painter(canvas,id,w,h,dpr){
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
 const g=canvas.getContext('2d'),sky=scenes[id][4],draw=make[id](w,h,rng(id.length*7919+id.charCodeAt(0)))
 const base=g.createLinearGradient(0,0,0,h);sky.forEach((c,i)=>base.addColorStop(i/(sky.length-1),c))
 return t=>{g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;g.fillStyle=base;g.fillRect(0,0,w,h);draw(g,t)}
}
function thumb(canvas,id){const k=2.1;painter(canvas,id,(canvas.clientWidth||78)*k,(canvas.clientHeight||110)*k,2/k)(2.4)}

function scene(root,id,scroller){
 root.querySelector(':scope>.lkScene')?.remove()
 const box=document.createElement('div');box.className='lkScene';box.setAttribute('aria-hidden','true')
 const canvas=document.createElement('canvas');box.append(canvas);root.prepend(box)
 if(!scroller&&root.parentElement)root.parentElement.style.overflow='visible'
 let paint=null,w=0,h=0,last=0
 const calm=matchMedia('(prefers-reduced-motion:reduce)').matches
 const size=()=>{
  const nw=root.clientWidth,nh=Math.round(scroller?(root.parentElement?.clientHeight||scroller.clientHeight):innerHeight-(innerWidth>=540&&root.classList.contains('phonePage')?64:0))
  if(!nw||!nh||nw===w&&Math.abs(nh-h)<90&&nh<=h)return
  w=nw;h=nh;canvas.style.height=h+'px'
  paint=painter(canvas,id,w,h,Math.min(2,devicePixelRatio||1));paint(performance.now()/1000)
 }
 // 다시 그려져서 화면에서 빠진 배경은 스스로 멈춘다
 const loop=now=>{
  if(!box.isConnected)return
  if(now-last>32&&!document.hidden){last=now;size();if(paint&&canvas.offsetParent!==null)paint(now/1000)}
  requestAnimationFrame(loop)
 }
 size()
 if(calm)addEventListener('resize',size);else requestAnimationFrame(loop)
}

/* ---------- 페이지에 적용 ---------- */
const hex=v=>/^#[0-9a-f]{6}$/i.test(v||'')
const shapes=['pill','soft','square','outline','line']
const buttonsIn=n=>[...n.querySelectorAll('a.go,button.go,a.meCard,.share')]
const blockIn=(root,id)=>id==='me'?root.querySelector('.hero'):/^b[a-f0-9]{12}$/.test(id)?root.querySelector('[data-block="'+id+'"]'):null
// 블록 크기: w 너비, h 높이, z 글자(내용) 크기는 모두 처음 크기를 100으로 본 값이고, x는 좁아진 블록의 좌우 자리(0 왼쪽~100 오른쪽)다
const sizes={w:[20,100],h:[40,300],z:[50,250],x:[0,100]}
const pics='.bannerImg,.album:not(.gpMosaic) img,.cx .cxImage:not(.shCard *),.cx iframe,.info>iframe,.cx video,.shCard,a.meCard.large>img,a.meCard.medium>img,:is(.gpCols,.gpCards) a>img,.gpStrip>a>img'
const tools='.plusHere,.gripHere,.rz,.rzSay'
function fit(n,o,root){
 const v=k=>Number.isFinite(o?.[k])?Math.max(sizes[k][0],Math.min(sizes[k][1],o[k])):k==='x'?null:100
 const W=root.clientWidth;if(!W)return
 if(n.matches('.hero')){
  const p=n.querySelector('.portraitCrop');if(!p)return
  const badge=['round','square','cover'].some(k=>root.classList.contains('lkH-'+k))
  p.style.zoom=badge&&v('z')!==100?v('z')/100:'';p.style.aspectRatio=!badge&&v('z')!==100?String(100/v('z')):''
  return
 }
 if(n.matches('.ghostBlock'))return
 const show=n.querySelector('.cxShow'),kids=[...n.children].filter(c=>!c.matches(tools)),z=v('z'),h=v('h')/100
 for(const c of kids)c.style.zoom=z===100||show?'':z/100
 n.style.width=n.style.marginInline=n.style.paddingBlock=''
 const cs=getComputedStyle(n),side=(parseFloat(cs.paddingLeft)+parseFloat(cs.paddingRight))/W*100,T=parseFloat(cs.paddingTop),B=parseFloat(cs.paddingBottom)
 if(show)show.style.setProperty('--cw',v('w')/100)
 else if(v('w')<100){
  const wide=side+(100-side)*v('w')/100,x=v('x')??({left:0,right:100}[getComputedStyle(root).textAlign]??50)
  n.style.width=wide.toFixed(2)+'cqw';n.style.marginInline=((100-wide)*x/100).toFixed(2)+'cqw 0'
 }
 // 높이: 사진과 영상은 비율을, 버튼은 안쪽 여백을, 나머지는 위아래 여백을 바꾼다
 const album=n.querySelector('.gpMosaic');if(album)album.style.gridAutoRows=h===1?'':(26*h).toFixed(2)+'cqw'
 const media=[...n.querySelectorAll(pics)]
 for(const m of media){
  m.style.aspectRatio=m.style.height='';if(h===1)continue
  const set=()=>{m.style.aspectRatio=m.style.height='';const r=m.offsetWidth/m.offsetHeight;if(r>0&&r<50){m.style.aspectRatio=String(+(r/h).toFixed(4));m.style.height='auto';m.style.objectFit='cover'}}
  if(m.matches('img')&&!m.complete)m.addEventListener('load',set,{once:true});else set()
 }
 if(media.length||album)return
 const taps=[...n.querySelectorAll('a.go,a.meCard')].filter(b=>!b.closest('.bizCard'))
 for(const b of taps){
  b.style.paddingBlock=b.style.minHeight='';if(h===1)continue
  const q=getComputedStyle(b),H=b.offsetHeight,inner=H-parseFloat(q.paddingTop)-parseFloat(q.paddingBottom)
  b.style.minHeight='0';b.style.paddingBlock=(Math.max(3,(H*h-Math.min(inner,H-6))/2)/W*100).toFixed(2)+'cqw'
 }
 if(taps.length||h===1)return
 const H=n.offsetHeight;n.style.paddingBlock=(Math.max(0,(H*h-(H-T-B))/2)/W*100).toFixed(2)+'cqw'
}
function one(root,id,o,style){
 const n=blockIn(root,id);if(!n||!o)return
 if(hex(o.ink)){n.style.setProperty('--ink',o.ink);n.style.color=o.ink}
 const fam=o.font==='base'?'"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif':o.font?fontCSS(o.font):''
 if(fam){n.style.fontFamily=fam;for(const t of n.querySelectorAll('.big,.subname'))t.style.setProperty('font-family',fam,'important')}
 if(id==='me')return fit(n,o,root)
 for(const b of buttonsIn(n)){
  if(shapes.includes(o.shape)&&!b.matches('.meCard,.share')){b.classList.remove('custom',...shapes);if(o.shape!=='line'||b.closest('.bizCard'))b.classList.add('custom');if(o.shape!=='line')b.classList.add(o.shape)}
  if(o.shape==='outline')b.classList.add('outline')
  const line=o.shape==='line'&&!b.closest('.bizCard')
  if(hex(o.btn)||o.shape==='outline'){
   const c=hex(o.btn)?o.btn:hex(style.look?.btn)?style.look.btn:hex(style.pop)?style.pop:'#274fff'
   b.style.setProperty('--btn',c);if(!hex(o.btnText))b.style.setProperty('--btnText',light(c)?'#151a26':'#ffffff')
   if(line)b.style.color=c;else b.classList.add('x1c')
  }
  if(hex(o.btnText)){b.style.setProperty('--btnText',o.btnText);b.classList.add('x1t')}
  if(Number.isFinite(o.radius)&&!line){b.style.setProperty('--rad',Math.max(0,Math.min(40,o.radius))+'px');b.classList.add('x1r')}
  if(Object.hasOwn(shades,o.shade)&&!line){b.style.setProperty('--dep',String(Math.max(1,Math.min(12,o.depth||4))));b.classList.add('x1s-'+o.shade)}
  if(Object.hasOwn(fx,o.fx)){b.classList.remove('lkHot');if(o.fx!=='none')b.classList.add('x1f-'+o.fx)}
 }
 if(['w','h','z'].some(k=>Number.isFinite(o[k])))fit(n,o,root)
}
// 협업 제안은 문의 블록 하나를 이름 아래 단추로 옮겨 보여 주는 것이다
function putOffer(root,id){
 const n=id==='me'?null:blockIn(root,id),send=n?.querySelector('[data-send]'),names=root.querySelector('.hero .names');if(!send||!names)return
 const b=document.createElement('button');b.type='button';b.className='lkOffer'
 b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.500 5.500h17v13h-17zM4 6.500l8 6.500 8-6.500"/></svg>협업 제안'
 b.onclick=()=>send.click()
 const row=document.createElement('div');row.append(b);names.append(row);n.remove()
}
function apply(root,style,scroller){
 const x=style.look
 if(!x||typeof x!=='object')return
 const {only,offer,...whole}=x
 if(offer)putOffer(root,offer.id)
 // tone 'keep': 색은 그대로 두고 고른 것만 바꾼다. 'flat': 모든 버튼에 색을 넣되 카드 바탕은 그대로 둔다. 값이 이것뿐이면 페이지 전체에는 손대지 않는다
 if(Object.keys(whole).some(k=>k!=='tone'||whole[k]!=='keep'))applyAll(root,style,x,scroller)
 if(only)for(const [id,o] of Object.entries(only))one(root,id,o,style)
}
function applyAll(root,style,x,scroller){
 root.classList.add('lkOn');if(x.tone!=='keep')root.classList.add('lkTint');if(!['keep','flat'].includes(x.tone))root.classList.add('lkCard')
 const cs=getComputedStyle(root)
 const pop=/^#[0-9a-f]{6}$/i.test(x.btn||'')?x.btn:/^#[0-9a-f]{6}$/i.test(style.pop||'')?style.pop:(cs.getPropertyValue('--pop').trim()||'#274fff')
 root.style.setProperty('--btn',pop)
 root.style.setProperty('--btnText',/^#[0-9a-f]{6}$/i.test(x.btnText||'')?x.btnText:/^#[0-9a-f]{6}$/i.test(pop)&&light(pop)?'#151a26':'#ffffff')
 if(Number.isFinite(x.radius)){root.classList.add('lkRad');root.style.setProperty('--rad',Math.max(0,Math.min(40,x.radius))+'px')}
 if(Object.hasOwn(shades,x.shade)&&x.shade!=='none'){root.classList.add('lk-'+x.shade);root.style.setProperty('--dep',String(Math.max(1,Math.min(12,x.depth||4))))}
 if(x.tone==='point')root.classList.add('lkPoint')
 // 카드 바탕: 밝은 바탕색에서는 흰색, 어두운 바탕색에서는 바탕보다 조금 밝게
 const floor=[style.paper,cs.getPropertyValue('--paper').trim()].find(v=>/^#[0-9a-f]{6}$/i.test(v||'')),lit=floor?floor.slice(1).match(/../g).map(v=>parseInt(v,16)).reduce((n,v,i)=>n+v*[.299,.587,.114][i],0):180
 const sky=Object.hasOwn(scenes,x.scene),pale=/^#[0-9a-f]{6}$/i.test(pop)&&light(pop)&&lit>110
 root.style.setProperty('--mark',pale?'var(--btnText)':'var(--btn)');root.style.setProperty('--markBg',pale?'var(--btn)':'color-mix(in srgb,var(--btn) 11%,transparent)')
 root.style.setProperty('--card','color-mix(in srgb,var(--paper) '+(sky?'42%,transparent':lit>226?'0%,white':lit<110?'90%,white':'72%,white')+')')
 root.style.setProperty('--line','color-mix(in srgb,var(--ink) '+(sky?18:lit<110?14:lit>226&&lit<253?5:10)+'%,transparent)')
 if(x.font){const fam=fontCSS(x.font);if(fam){root.style.fontFamily=fam;
  // 굵기가 하나뿐인 글꼴을 억지로 굵게 만들면 글자가 뭉개진다
  if(!fonts.find(f=>f[0]===x.font)[4])root.style.fontSynthesis='none'
  // 손글씨 글꼴은 같은 크기로 적어도 글자가 작게 나와 읽기 어렵다
  if(tall[x.font]){root.style.fontSizeAdjust=tall[x.font];root.classList.add('lkTall')}
  for(const n of root.querySelectorAll('.big,.subname'))n.style.setProperty('font-family',fam,'important')}}
 if(Object.hasOwn(heroes,x.hero)&&root.classList.contains('phonePage')){
  root.classList.add('lkH','lkH-'+x.hero)
  root.style.setProperty('--nameK',(({sm:.84,md:1,lg:1.4})[style.size]||1)*(tall[x.font]?1.2:1))
  root.querySelector('.big')?.style.removeProperty('font-size')
  if(x.hero==='cover'){
   const src=root.querySelector('.portraitCrop img')?.getAttribute('src')
   const c=document.createElement('div');c.className='lkCover';if(src){const i=new Image();i.alt='';i.src=src;c.append(i)}
   root.querySelector('.hero').prepend(c)
  }
 }
 const buttons=[...root.querySelectorAll('a.meEm')]
 const first=buttons.length?buttons:[...root.querySelectorAll('.info .go.custom:not(.bizCard *,:has(>img)),a.meCard,.bizCard button.go')].slice(0,1)
 first.forEach(b=>b.classList.add('lkMain'))
 if(Object.hasOwn(fx,x.fx)&&x.fx!=='none'){root.classList.add('lkFx-'+x.fx);first.forEach(b=>b.classList.add('lkHot'))}
 if(Object.hasOwn(scenes,x.scene)){root.classList.add('lkMove');if(!light(scenes[x.scene][1]))root.classList.add('lkDark');root.style.backgroundImage='none';scene(root,x.scene,scroller)}
}
window.GP_ME_LOOK={sizes,fit,buttonsIn,blockIn,fonts,scenes,fx,shades,heroes,apply,thumb,fontCSS,light}
})()
