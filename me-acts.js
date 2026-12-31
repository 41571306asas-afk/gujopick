// 구조픽 ME 연출: 같은 글과 사진을 전혀 다른 방식으로 보여 주는 한 장짜리 무대
// 원래 페이지는 그대로 만들어 두고 가린다. 연출 안의 단추는 가려 둔 원래 단추를 눌러 주므로 신청, 저장, 통계가 똑같이 동작한다
;(()=>{
const list={app:['앱 화면','아래 탭과 앱 홈 화면으로 보여요'],card:['명함','종이 명함과 연락처가 한 화면에 나와요'],lock:['잠금화면','링크가 알림으로 쌓여요'],plan:['도면','명함이 집으로 일어서요'],type:['글자 속으로','글자를 통과하면 사진이 열려요'],slot:['슬롯머신','손잡이를 당겨 메뉴를 뽑아요'],run:['달리는 코스','스크롤한 만큼 달려요'],scoop:['떠먹기','손가락으로 떠먹으면 아래가 보여요'],fridge:['냉장고','문을 열면 상품이 나와요'],candle:['촛불','손끝에 불을 들고 둘러봐요'],smash:['격파','송판을 깨면 띠가 올라가요'],rest:['10초 쉼','아무것도 안 하면 열려요'],pet:['쓰다듬기','천천히 쓰다듬으면 열려요'],water:['수면','해를 끌면 저녁이 돼요']}
const acts={},css=[]
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const src=v=>/^(data:image\/(jpeg|png|webp);base64,|\/assets\/|\/_blob\/|\/x\/|https:\/\/)/.test(v||'')?v:''
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),out=t=>1-Math.pow(1-t,3)
// 고객이 고른 색 하나로 밝은 색, 어두운 색, 읽히는 글자색을 만든다
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),hexOf=a=>'#'+a.map(v=>Math.round(clamp(v,0,255)).toString(16).padStart(2,'0')).join('')
const blend=(a,c,t)=>{const x=rgb(a),y=rgb(c);return hexOf(x.map((v,i)=>mix(v,y[i],t)))},lift=(h,t)=>blend(h,'#ffffff',t),sink=(h,t)=>blend(h,'#000000',t)
const pale=h=>{const [r,g,b]=rgb(h).map(v=>(v/=255)<=.04?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b>.24},onIt=h=>pale(h)?sink(h,.86):'#ffffff',bright=h=>{for(let i=0;i<12&&!pale(h);i++)h=lift(h,.12);return h}
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches
const img=(s,alt='',c='')=>src(s)?`<img${c?` class="${c}"`:''} src="${esc(s)}" alt="${esc(alt)}" draggable="false">`:''
const ico=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const I={mail:ico('<path d="M3.5 5.5h17v13h-17zM4 6.5l8 6.5 8-6.500"/>'),link:ico('<path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>'),go:ico('<path d="M7 17 17 7M8.500 7H17v8.500"/>'),'홈페이지':ico('<circle cx="12" cy="12" r="8.300"/><path d="M3.700 12h16.600M12 3.700c2.500 2.500 3.500 5.300 3.500 8.300s-1 5.800-3.500 8.300c-2.500-2.500-3.500-5.300-3.500-8.300s1-5.800 3.500-8.300"/>'),torch:ico('<path d="M8 3.500h8v3l-2 3.500v10.500h-4V10L8 6.500zM8 6.500h8"/>'),cam:ico('<path d="M4 8h3l1.500-2.500h7L17 8h3v11H4z"/><circle cx="12" cy="13.200" r="3.500"/>')}
// 채널은 서비스의 진짜 로고
const logos={Instagram:'instagram',Threads:'threads',YouTube:'youtube',TikTok:'tiktok',X:'x',Facebook:'facebook',LinkedIn:'linkedin',Pinterest:'pinterest','카카오톡':'kakaotalk','네이버 블로그':'naver','네이버 스토어':'naver'}
const mark=x=>Object.hasOwn(logos,x.label)?`<img class="lg" src="/assets/ic1/sns/${logos[x.label]}.svg" alt="" draggable="false">`:''
// 문서에서 연출이 쓸 재료만 골라낸다
function read(d){
 const o={name:d.name||'',en:d.en||'',job:d.job||'',city:d.city||'',photo:src(d.photo),gallery:(d.gallery||[]).map(src).filter(Boolean),links:[],menu:[],goods:[],forms:[],sns:[],hours:[],line:[],stats:[],texts:[],vcard:null,place:null,tel:null,talk:null,logo:src(d.style?.extra?.logo),set:d.style?.look?.set&&typeof d.style.look.set==='object'?d.style.look.set:{}}
 for(const b of d.blocks||[]){
  if(b.hidden)continue
  const x=b.data||{},id=b.id,rows=x.items||[]
  if(b.kind==='link'||b.kind==='imageLink')o.links.push({id,i:0,label:b.label,sub:x.body||'',photo:src(x.photo),url:x.url})
  else if(b.kind==='group')rows.forEach((r,i)=>o.links.push({id,i,label:r.label,sub:r.body||'',photo:src(r.photo),url:r.url}))
  else if(b.kind==='menuList')o.menu.push({id,title:b.label,rows:rows.map(r=>({...r,photo:src(r.photo)}))})
  else if(['goods','digital','vod'].includes(b.kind))o.goods.push({id,i:0,label:b.label,sub:x.description||'',price:x.price,photo:src(x.photo)})
  else if(['reservation','inquiry','application'].includes(b.kind))o.forms.push({id,i:0,kind:b.kind,label:b.label,sub:x.description||''})
  else if(b.kind==='sns')rows.forEach((r,i)=>o.sns.push({id,i,label:r.network,url:r.url}))
  else if(b.kind==='hours')o.hours=rows
  else if(b.kind==='timeline')o.line=rows
  else if(b.kind==='statsBox')o.stats=rows
  else if(b.kind==='vcard')o.vcard={id,i:0,label:b.label,...x}
  else if(b.kind==='contact')o.tel={id,i:0,...x}
  else if(b.kind==='kakao')o.talk={id,i:0,label:'카톡'}
  else if(b.kind==='location')o.place={id,i:0,label:b.label,...x}
  else if(b.kind==='text')o.texts.push(b.label||x.body)
 }
 return o
}
const won=n=>typeof n==='number'?n.toLocaleString('ko-KR')+'원':esc(n||'')
const b=(x,c,html,tag='button')=>`<button type="button" class="${c}" data-go="${esc(x.id)}|${x.i||0}">${html}</button>`
// 무대: 크기, 스크롤, 되풀이 그리기를 한곳에서 맡는다
function stage(host,opt){
 let sc=opt.win?null:(opt.at||host).parentElement;while(sc&&sc!==document.body&&!/(auto|scroll)/.test(getComputedStyle(sc).overflowY))sc=sc.parentElement
 const win=!sc||sc===document.body||sc===document.documentElement;if(win)sc=window
 const ends=[],loops=new Set(),S={host,sc,win,w:390,h:800,y:0,on:true}
 const size=()=>{const w=host.clientWidth||390,h=win?innerHeight:sc.clientHeight;if(!win||w!==S.w||Math.abs(h-S.h)>130||!S.set){S.w=w;S.h=Math.max(480,h);S.set=true;host.style.setProperty('--w',S.w);host.style.setProperty('--h',S.h+'px');host.style.setProperty('--u',clamp(S.w/390,.7,1.25)+'px');ro.forEach(f=>f(S))}}
 const ro=[],so=[]
 S.size=f=>{ro.push(f);f(S)}
 S.top=el=>{let t=0;for(let n=el;n&&n!==sc&&n!==document.body;n=n.offsetParent)t+=n.offsetTop;return t}
 const seen=()=>{S.y=win?scrollY:sc.scrollTop;so.forEach(f=>f(S.y))}
 S.scroll=f=>{so.push(f);S.y=win?scrollY:sc.scrollTop;f(S.y)}
 // 고정된 구역이 얼마나 지나갔는지 0~1
 S.pass=el=>clamp((S.y-S.top(el))/Math.max(1,el.offsetHeight-S.h))
 S.on2=(t,e,f,o)=>{t.addEventListener(e,f,o);ends.push(()=>t.removeEventListener(e,f,o))}
 S.loop=f=>{loops.add(f);return ()=>loops.delete(f)}
 S.at=(e,el)=>{const r=el.getBoundingClientRect(),k=el.offsetWidth/(r.width||1);return [(e.clientX-r.left)*k,(e.clientY-r.top)*k]}
 S.later=(f,ms)=>{const t=setTimeout(()=>{if(host.isConnected)f()},ms);ends.push(()=>clearTimeout(t))}
 S.buzz=n=>{try{if(opt.touch!==false)navigator.vibrate?.(n)}catch{}}
 S.end=()=>{ends.forEach(f=>f());loops.clear();S.dead=true}
 S.on2(sc,'scroll',seen,{passive:true});S.on2(window,'resize',size)
 if(window.ResizeObserver){const r=new ResizeObserver(size);r.observe(win?host:sc);ends.push(()=>r.disconnect())}
 if(window.IntersectionObserver){const o=new IntersectionObserver(x=>{S.on=x.at(-1).isIntersecting});o.observe(host);ends.push(()=>o.disconnect())}
 let was=performance.now();const tick=t=>{if(S.dead||!host.isConnected&&S.live)return S.end();S.live||=host.isConnected;const dt=Math.min(.05,(t-was)/1000);was=t;if(S.on)for(const f of [...loops])f(dt,t/1000);requestAnimationFrame(tick)};requestAnimationFrame(tick)
 size();return S
}
const canvas=(c,S,f)=>{const g=c.getContext('2d');S.size(()=>{const r=Math.min(2,devicePixelRatio||1),w=c.offsetWidth,h=c.offsetHeight;c.width=w*r;c.height=h*r;g.setTransform(r,0,0,r,0,0);f?.(g,w,h)});return g}
const load=s=>new Promise(ok=>{const i=new Image();i.crossOrigin=/^https/.test(s)?'anonymous':null;i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=s})
// 연출은 바깥 스타일과 섞이지 않게 따로 떼어 그린다. 이것만 바깥에 필요하다
const outer='.site.actOn>:not(.gpStage){display:none!important}.site.actOn{padding:0!important;max-width:480px;margin-inline:auto;min-height:100dvh;overflow:clip;border-radius:0!important;box-shadow:none!important}.public #screen:has(.actOn),.full #screen:has(.actOn){padding:0}.public :is(main,#studio,#stage,#screen):has(.actOn){overflow:visible!important}'
css.push(`
:host{display:block}
.gpAct{position:relative;font-family:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;line-height:1.45;letter-spacing:-.02em;word-break:keep-all;-webkit-font-smoothing:antialiased;text-align:left;overflow:clip;-webkit-tap-highlight-color:transparent}
.gpAct *,.gpAct *::before,.gpAct *::after{box-sizing:border-box}.gpAct :is(h1,h2,h3,p,ul){margin:0;padding:0}.gpAct img{display:block;user-select:none;-webkit-user-drag:none}
.gpAct button{font:inherit;color:inherit;letter-spacing:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:inherit;touch-action:manipulation}.gpAct svg{width:1.5em;height:1.5em;display:block}
.gpAct :is(button,[tabindex]):focus-visible{outline:3px solid #5b8cff;outline-offset:3px}
.gpAct .pin{position:sticky;top:0;height:var(--h);overflow:hidden}
.gpAct .made{display:block;text-align:center;padding:34px 20px 40px;font-size:13px;opacity:.62;color:inherit;text-decoration:none}
@media(prefers-reduced-motion:reduce){.gpAct *{transition-duration:.01s!important}}`)

/* ───── 앱 화면 ───── */
// 서브페이지 이름이 아래 탭이 되고, 사진 있는 메뉴판은 아이콘 격자, 누르면 아래에서 창이 올라온다
css.push(`
.a-app{--ink:#191f28;--sub:#6b7684;--bg:#f2f4f6;--card:#fff;--hair:rgba(2,32,71,.06);--soft:#f2f4f6;--press:rgba(2,32,71,.045);color:var(--ink);background:var(--bg);height:var(--h);display:flex;flex-direction:column;overflow:hidden;letter-spacing:-.025em}
.a-app.win{height:100dvh}.a-app.dark{--ink:#f5f6f7;--sub:#9aa3ad;--bg:#101214;--card:#1b1e22;--hair:rgba(255,255,255,.07);--soft:#262a2f;--press:rgba(255,255,255,.05)}
.a-app button{-webkit-user-select:none;user-select:none}
.a-app .bar{flex:none;height:56px;padding:0 10px 0 20px;display:flex;align-items:center;justify-content:space-between;position:relative;z-index:3;transition:background .2s,box-shadow .2s}.a-app .bar.on{background:color-mix(in srgb,var(--bg) 93%,transparent);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);box-shadow:0 .5px 0 var(--hair)}
.a-app .bar .lo{height:26px;width:auto;max-width:180px;object-fit:contain}.a-app .bar>b{font-size:19px;font-weight:800}.a-app .bar .mid{position:absolute;left:70px;right:70px;text-align:center;font-size:16px;font-weight:700;opacity:0;transform:translateY(6px);transition:opacity .2s,transform .2s;pointer-events:none}.a-app .bar .mid.on{opacity:1;transform:none}
.a-app .rt{display:flex}.a-app .rt button{width:44px;height:44px;display:grid;place-items:center;border-radius:50%;color:color-mix(in srgb,var(--ink) 74%,var(--bg))}.a-app .rt svg{width:23px;height:23px}
.a-app .vs{flex:1;position:relative;min-height:0}.a-app .v{position:absolute;inset:-56px 0 0;padding:56px 16px 28px;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scrollbar-width:none}.a-app .v::-webkit-scrollbar{display:none}.a-app .v[hidden]{display:none}
.a-app .v.in{animation:apIn .34s cubic-bezier(.2,.8,.2,1)}@keyframes apIn{from{opacity:0;transform:translateY(10px)}}
.a-app .big{font-size:27px;font-weight:800;letter-spacing:-.045em;padding:10px 6px 18px;line-height:1.3}
.a-app .s{margin-bottom:12px}.a-app .s>h2{font-size:19px;font-weight:800;letter-spacing:-.04em;padding:18px 6px 12px;display:flex;justify-content:space-between;align-items:center}.a-app .s>h2 button{font-size:14.5px;font-weight:600;color:var(--sub);display:flex;align-items:center;padding:8px 0 8px 12px;margin:-8px 0}.a-app .s>h2 svg{width:15px;height:15px;margin-left:2px}
.a-app .card{background:var(--card);border-radius:24px;overflow:hidden}
.a-app .hero{display:flex;flex-direction:column;justify-content:flex-end;width:100%;height:clamp(332px,calc(var(--h)*.485),430px);border-radius:28px;overflow:hidden;position:relative;color:#fff;background:#0b0c0d;padding:0 20px 20px;transition:transform .22s cubic-bezier(.2,.8,.2,1);transform:translateZ(0)}
.a-app .hero>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 0;animation:apZoom 1.5s cubic-bezier(.16,.8,.2,1) backwards}@keyframes apZoom{from{transform:scale(1.09)}}
.a-app .hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,9,10,0) 42%,rgba(8,9,10,.55) 62%,#08090a 84%)}
.a-app .hero>*{position:relative;z-index:1}.a-app .hero>img{z-index:0}.a-app .hero strong{display:block;font-size:33px;line-height:1.2;font-weight:800;letter-spacing:-.05em;padding:0 4px;max-width:9.5em}.a-app .hero em{font-style:normal;display:block;font-size:15px;color:rgba(255,255,255,.72);padding:8px 4px 18px;font-weight:500}
.a-app .cta{display:flex;align-items:center;justify-content:center;width:100%;min-height:56px;border-radius:17px;background:var(--pt);color:var(--on);font-size:17px;font-weight:750;letter-spacing:-.03em;transition:transform .16s,filter .16s}
.a-app button.hero:active{transform:scale(.985)}.a-app .cta:active{transform:scale(.975);filter:brightness(.95)}
.a-app .q{display:grid;grid-template-columns:repeat(4,1fr);padding:16px 6px 14px}.a-app .q.n3{grid-template-columns:repeat(3,1fr)}.a-app .q button{display:flex;flex-direction:column;align-items:center;gap:8px;font-size:13.5px;font-weight:650;padding:4px 0;transition:transform .16s;text-align:center;line-height:1.3}.a-app .q button:active{transform:scale(.92)}.a-app .q i{width:56px;height:56px;border-radius:20px;background:var(--soft);overflow:hidden;display:block}.a-app .q img{width:100%;height:100%;object-fit:cover}
.a-app .row{display:flex;align-items:center;gap:14px;width:100%;min-height:72px;padding:13px 16px 13px 18px;position:relative;transition:background .12s}.a-app .row:active{background:var(--press)}.a-app .row+.row::before{content:"";position:absolute;top:0;left:18px;right:18px;height:1px;background:var(--hair)}.a-app .row.pic+.row.pic::before{left:84px}
.a-app .row i{flex:none;width:52px;height:52px;border-radius:16px;background:var(--soft);overflow:hidden;display:grid;place-items:center}.a-app .row i img{width:100%;height:100%;object-fit:cover}.a-app .row i svg{width:24px;height:24px}
.a-app .row span{flex:1;min-width:0}.a-app .row b{display:block;font-size:16.5px;font-weight:700;line-height:1.38}.a-app .row small{display:block;font-size:14px;color:var(--sub);line-height:1.45;margin-top:1px}.a-app .row>svg{flex:none;width:18px;height:18px;color:color-mix(in srgb,var(--sub) 62%,var(--card))}.a-app .row u{flex:none;text-decoration:none;font-size:14.5px;font-weight:700;background:var(--soft);border-radius:12px;padding:10px 14px}.a-app .row u.p{background:var(--pt);color:var(--on)}
.a-app .st{display:flex;gap:10px;overflow-x:auto;margin:0 -16px;padding:0 16px 4px;scroll-snap-type:x proximity;scroll-padding:16px;scrollbar-width:none}.a-app .st::-webkit-scrollbar{display:none}.a-app .st button{flex:none;width:156px;border-radius:22px;background:var(--card);overflow:hidden;scroll-snap-align:start;transition:transform .18s}.a-app .st button:active{transform:scale(.965)}.a-app .st i{display:block;height:122px;background:var(--card);overflow:hidden}.a-app .st img{width:100%;height:100%;object-fit:cover}.a-app .st b{display:flex;justify-content:space-between;align-items:center;font-size:15.5px;font-weight:700;padding:10px 14px 16px 16px}.a-app .st b svg{width:16px;height:16px;color:color-mix(in srgb,var(--sub) 62%,var(--card))}
.a-app details{position:relative}.a-app details+details::before{content:"";position:absolute;top:0;left:18px;right:18px;height:1px;background:var(--hair)}.a-app summary{list-style:none;display:flex;justify-content:space-between;align-items:center;gap:14px;padding:19px 16px 19px 18px;font-size:16px;font-weight:650;cursor:pointer}.a-app summary::-webkit-details-marker{display:none}.a-app summary svg{flex:none;width:18px;height:18px;color:var(--sub);transform:rotate(90deg);transition:transform .22s}.a-app details[open] summary svg{transform:rotate(-90deg)}.a-app details p{padding:0 44px 20px 18px;font-size:15px;line-height:1.65;color:var(--sub)}
.a-app .tx{padding:4px 6px 12px;font-size:15px;line-height:1.65;color:var(--sub);white-space:pre-line}.a-app .stp{padding:8px 18px}.a-app .stp div{display:flex;gap:14px;padding:12px 0}.a-app .stp i{flex:none;width:28px;height:28px;border-radius:50%;background:var(--pt);color:var(--on);display:grid;place-items:center;font-style:normal;font-size:14px;font-weight:750}.a-app .stp b{display:block;font-size:16px}.a-app .stp small{font-size:14px;color:var(--sub)}
.a-app .kv{display:flex;justify-content:space-between;gap:14px;padding:12px 18px;font-size:15.5px}.a-app .kv b{font-weight:600;color:var(--sub)}.a-app .kv span{font-weight:650;text-align:right}.a-app .ph{width:100%;border-radius:24px}
.a-app .tb{flex:none;display:flex;background:color-mix(in srgb,var(--card) 92%,transparent);box-shadow:0 -.5px 0 rgba(2,32,71,.1);border-radius:22px 22px 0 0;padding:7px 8px calc(7px + env(safe-area-inset-bottom));position:relative;z-index:4}.a-app .tb button{flex:1;display:grid;justify-items:center;gap:3px;padding:4px 0 3px;font-size:11.5px;font-weight:650;color:color-mix(in srgb,var(--sub) 66%,var(--card));transition:color .15s;min-height:48px}.a-app .tb svg{width:25px;height:25px;transition:transform .32s cubic-bezier(.3,1.7,.5,1)}.a-app .tb button[aria-selected=true]{color:var(--ink)}.a-app .tb button[aria-selected=true] svg{transform:scale(1.07)}.a-app .tb button:active svg{transform:scale(.86)}
.a-app .sh{position:absolute;inset:0;z-index:8;visibility:hidden;transition:visibility 0s .3s}.a-app .sh.on{visibility:visible;transition:none}.a-app .sh>.dim{position:absolute;inset:0;width:100%;background:rgba(0,0,0,.44);opacity:0;transition:opacity .28s}.a-app .sh.on>.dim{opacity:1}
.a-app .pn{position:absolute;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));background:var(--card);border-radius:30px;padding:12px 20px 20px;transform:translateY(calc(100% + 40px));transition:transform .36s cubic-bezier(.22,.9,.28,1);touch-action:none}.a-app .sh.on .pn{transform:translateY(var(--dy,0px))}.a-app .pn.drag{transition:none}.a-app .pn .hd{width:38px;height:5px;border-radius:9px;background:color-mix(in srgb,var(--sub) 30%,var(--card));margin:0 auto 22px}
.a-app .pn .pc{width:92px;height:92px;border-radius:30px;overflow:hidden;background:var(--soft);margin:0 auto 16px;animation:apPop .5s cubic-bezier(.3,1.6,.5,1) .08s backwards}@keyframes apPop{from{transform:scale(.6);opacity:0}}.a-app .pn .pc img{width:100%;height:100%;object-fit:cover}.a-app .pn h3{text-align:center;font-size:23px;font-weight:800;letter-spacing:-.045em}.a-app .pn .pr{display:block;text-align:center;font-size:15px;font-weight:700;margin-top:4px}.a-app .pn p{white-space:pre-line;text-align:center;color:var(--sub);font-size:15.500px;line-height:1.6;margin:10px 0 24px}
.a-app .spl{position:absolute;inset:0;z-index:12;background:var(--card);display:grid;place-items:center;animation:apOff .34s ease .62s forwards;pointer-events:none}.a-app .spl img{height:44px;max-width:62%;object-fit:contain;animation:apPop .5s cubic-bezier(.3,1.5,.5,1) backwards}.a-app .spl b{font-size:28px;font-weight:800;animation:apPop .5s backwards}@keyframes apOff{to{opacity:0;visibility:hidden}}
.a-app .made{display:flex;align-items:center;justify-content:center;gap:7px;width:fit-content;max-width:100%;margin:26px auto 6px;padding:12px 18px 12px 15px;border-radius:99px;font-size:13px;font-weight:650;line-height:1.3;color:#14181f;background:#fff;opacity:1;box-shadow:0 0 0 1px #0a10240d,0 4px 16px #0a102414;transition:transform .16s}.a-app .made:active{transform:scale(.97)}.a-app .made b{flex:none;width:20px;height:20px;font-size:0;background:url("/brand/mark.webp?v=1") center/contain no-repeat}.a-app .made i{display:none}
@media(prefers-reduced-motion:reduce){.a-app .spl{display:none}.a-app :is(.v,.hero>img,.pc){animation:none!important}}
`)
const solid=d=>`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`
const A={next:ico('<path d="m9 5.500 6.500 6.500L9 18.500" stroke-width="2.200"/>'),
 call:solid('<path d="M6.300 3.200c.7-.5 1.700-.4 2.300.3l2 2.500c.5.600.5 1.500.1 2.200l-1 1.500c-.200.3-.200.7 0 1 1 1.700 2.400 3.100 4.100 4.100.3.200.7.200 1 0l1.500-1c.7-.4 1.600-.4 2.200.1l2.500 2c.7.600.8 1.600.3 2.300l-1.200 1.700c-.6.900-1.700 1.300-2.700 1.100C10.300 19.700 4.300 13.700 3 6.600c-.2-1 .2-2.100 1.100-2.700z"/>'),
 home:solid('<path d="M10.700 2.900 3.600 8.600A2.600 2.600 0 0 0 2.600 10.700V18.500A2.700 2.700 0 0 0 5.300 21.200H8.600A.9.9 0 0 0 9.500 20.300V16.200A1.700 1.700 0 0 1 11.200 14.500H12.800A1.700 1.700 0 0 1 14.500 16.200V20.300A.9.9 0 0 0 15.400 21.200H18.700A2.700 2.700 0 0 0 21.400 18.500V10.700A2.600 2.600 0 0 0 20.400 8.600L13.300 2.900A2.100 2.100 0 0 0 10.700 2.900Z"/>'),
 price:solid('<rect x="3" y="12" width="4.800" height="9" rx="1.700"/><rect x="9.600" y="7.300" width="4.800" height="13.700" rx="1.700"/><rect x="16.200" y="3" width="4.800" height="18" rx="1.700"/>'),
 pin:solid('<path fill-rule="evenodd" d="M12 2.300a7.700 7.700 0 0 0-7.700 7.700c0 5 4.900 9.500 6.800 11 .5.400 1.300.4 1.800 0 1.900-1.500 6.800-6 6.800-11A7.700 7.700 0 0 0 12 2.300Zm0 10.600a2.900 2.900 0 1 1 0-5.800 2.900 2.900 0 0 1 0 5.800Z"/>'),
 talk:solid('<path fill-rule="evenodd" d="M12 3C6.600 3 2.300 6.600 2.300 11.100c0 2.500 1.300 4.700 3.500 6.200-.1 1-.5 2-1.200 2.900-.3.4 0 1 .5 1 1.900-.1 3.600-.8 4.900-1.900.6.100 1.300.2 2 .2 5.400 0 9.700-3.700 9.700-8.300S17.400 3 12 3ZM7.900 12.500a1.300 1.300 0 1 0 0-2.600 1.300 1.300 0 0 0 0 2.600Zm4.100 0a1.300 1.300 0 1 0 0-2.600 1.300 1.300 0 0 0 0 2.600Zm5.400-1.300a1.300 1.300 0 1 1-2.600 0 1.300 1.300 0 0 1 2.600 0Z"/>'),
 day:solid('<path fill-rule="evenodd" d="M7.500 2.300c.6 0 1 .4 1 1v.9h7v-.9a1 1 0 1 1 2 0v1A3.700 3.700 0 0 1 21 8v9.500a3.700 3.700 0 0 1-3.700 3.700H6.700A3.700 3.700 0 0 1 3 17.500V8a3.700 3.700 0 0 1 3.500-3.700v-1c0-.6.400-1 1-1ZM5 10v7.500c0 .9.800 1.700 1.700 1.700h10.600c.9 0 1.700-.8 1.700-1.700V10H5Z"/>'),
 bag:solid('<path fill-rule="evenodd" d="M12 2.300a4.400 4.400 0 0 0-4.400 4.400v.500H6.300c-1.200 0-2.200.9-2.300 2.100l-.7 8.900a2.800 2.800 0 0 0 2.800 3h11.800a2.800 2.800 0 0 0 2.800-3L20 9.300a2.300 2.300 0 0 0-2.300-2.100h-1.300v-.5A4.400 4.400 0 0 0 12 2.300Zm2.500 4.900v-.5a2.500 2.500 0 0 0-5 0v.5h5Z"/>'),
 more:solid('<rect x="3" y="3" width="8" height="8" rx="2.600"/><rect x="13" y="3" width="8" height="8" rx="2.600"/><rect x="3" y="13" width="8" height="8" rx="2.600"/><rect x="13" y="13" width="8" height="8" rx="2.600"/>')}
const tabIcon=n=>/시세|가격|견적|요금/.test(n)?A.price:/지점|매장|위치|오시는|길|지도/.test(n)?A.pin:/상담|문의|채팅|톡|연락/.test(n)?A.talk:/예약|일정|시간/.test(n)?A.day:/상품|메뉴|스토어|구매|판매/.test(n)?A.bag:A.more
acts.app=(host,d,S)=>{
 const o=read(d),T=said(d,'app',o),list=(d.blocks||[]).filter(x=>!x.hidden),pages=['',...new Set(list.map(x=>x.page).filter(Boolean))].slice(0,5),pt=T.bg||(/^#[0-9a-f]{6}$/i.test(d.style?.pop||'')?d.style.pop:'#2b62ff')
 const find=k=>list.find(x=>!x.page&&k.includes(x.kind)),main=list.find(x=>x.kind==='link'&&x.emphasis)||find(['link'])||find(['reservation','application','inquiry'])||null,phone=list.find(x=>x.kind==='contact'),sheets=[]
 host.classList.toggle('win',S.win);host.classList.toggle('dark',T.tone==='dark');host.style.setProperty('--pt',pt);host.style.setProperty('--on',onIt(pt))
 const go=(id,i=0)=>`data-go="${esc(id)}|${i}"`,cut2=v=>{const n=String(v).indexOf(', ');return n>0?[v.slice(0,n),v.slice(n+2)]:[v,'']}
 const row=(at,pic,label,sub,end=A.next)=>`<button type="button" class="row${pic?' pic':''}" ${at}>${pic?`<i>${pic}</i>`:''}<span><b>${esc(label)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span>${end}</button>`
 const sec=(t,html,more='')=>`<section class="s">${t?`<h2>${esc(t)}${more}</h2>`:''}${html}</section>`,card=h=>`<div class="card">${h}</div>`
 const draw={
  link:b=>row(go(b.id),b.src?img(b.src):'',b.label,b.note),
  imageLink:(b,x)=>sec('',`<button type="button" class="card" style="width:100%" ${go(b.id)}>${img(x.photo,x.alt)}</button>`),
  group:(b,x)=>{const r=x.items||[],cards=x.layout!=='목록'&&r.some(v=>src(v.photo)),deep=cards&&!b.page&&list.find(v=>v.page&&v.kind==='group'&&v.data.items.some(i=>i.url===r[0].url))
   return sec(x.label,cards?`<div class="st">${r.map((v,i)=>`<button type="button" ${go(b.id,i)}><i>${img(v.photo)}</i><b>${esc(v.label)}${A.next}</b></button>`).join('')}</div>`:card(r.map((v,i)=>row(go(b.id,i),img(v.photo),...cut2(v.label))).join('')),deep?`<button type="button" data-tab="${pages.indexOf(deep.page)}">전체${A.next}</button>`:'')},
  menuList:(b,x)=>{const r=x.items||[],pic=r.every(v=>src(v.photo))&&r.length<9
   return sec(pic&&!b.page?'':x.label,pic?card(`<div class="q${r.length===3||r.length===6?' n3':''}">${r.map(v=>`<button type="button" data-sheet="${sheets.push(v)-1}"><i>${img(v.photo)}</i>${esc(v.label)}</button>`).join('')}</div>`):card(r.map(v=>`<div class="row${src(v.photo)?' pic':''}">${src(v.photo)?`<i>${img(v.photo)}</i>`:''}<span><b>${esc(v.label)}</b>${v.body?`<small>${esc(v.body)}</small>`:''}</span><b>${esc(v.price)}</b></div>`).join('')))},
  contact:(b,x)=>sec('',card(row(go(b.id),`<em style="color:var(--ink)">${A.call}</em>`,x.phone,x.label,x.method==='문자만'?'<u>문자</u>':'<u class="p">전화</u>'))),
  kakao:(b,x)=>sec('',card(row(go(b.id),`<img src="/assets/ic1/sns/kakaotalk.svg" alt="">`,x.label||'카카오톡','눌러서 바로 대화해요'))),
  faq:(b,x)=>sec(x.label,card((x.items||[]).map(v=>`<details><summary>${esc(v.question)}${A.next}</summary><p>${esc(v.answer)}</p></details>`).join(''))),
  steps:(b,x)=>sec(x.label,card(`<div class="stp">${(x.items||[]).map((v,i)=>`<div><i>${i+1}</i><span><b>${esc(v.label)}</b><small>${esc(v.body)}</small></span></div>`).join('')}</div>`)),
  location:(b,x)=>sec('',card(row(go(b.id),A.pin,x.label||'오시는 길',x.address))),
  hours:(b,x)=>sec(x.label||'영업시간',card((x.items||[]).map(v=>`<div class="kv"><b>${esc(v.day)}</b><span>${esc(v.open)} - ${esc(v.close)}</span></div>`).join(''))),
  statsBox:(b,x)=>sec(x.label,card((x.items||[]).map(v=>`<div class="kv"><b>${esc(v.metric)}</b><span>${esc(v.value)}</span></div>`).join(''))),
  timeline:(b,x)=>sec(x.label,card((x.items||[]).map(v=>`<div class="kv"><b>${esc(v.when)}</b><span>${esc(v.label)}</span></div>`).join(''))),
  sns:(b,x)=>sec(x.label,card((x.items||[]).map((v,i)=>row(go(b.id,i),mark({label:v.network})||I['홈페이지'],v.network,'')).join(''))),
  vcard:(b,x)=>sec('',card(row(go(b.id),'',x.label||b.label,x.org||'연락처 저장'))),
  title:b=>sec(b.label,''),text:b=>`<p class="tx">${esc(b.label)}</p>`,photo:b=>sec('',`<img class="ph" src="${esc(src(b.src))}" alt="">`),
  notice:(b,x)=>sec('',card(row(go(b.id),'',x.label||b.label,x.body,'')))
 }
 for(const k of ['goods','digital','vod'])draw[k]=(b,x)=>row(go(b.id),img(x.photo),b.label,won(x.price))
 for(const k of ['inquiry','application','reservation','subscribe'])draw[k]=(b,x)=>row(go(b.id),'',b.label,x.description)
 // 줄로 나오는 블록이 이어지면 카드 하나로 묶는다
 const page=k=>{let html='',held='';const drop=()=>{if(held)html+=sec('',card(held));held=''}
  for(const b of list){if((b.page||'')!==k||b===main&&!k)continue;const out=draw[b.kind]?.(b,b.data||{});if(!out)continue;if(out.startsWith('<button type="button" class="row'))held+=out;else{drop();html+=out}}
  drop();return html}
 const hero=main||o.photo?`<section class="s"><${main?`button type="button" ${go(main.id)}`:'div'} class="hero">${img(o.photo)}<strong>${esc(T.title)}</strong><em>${esc(T.sub||o.job)}</em>${main?`<span class="cta">${esc(main.label)}</span>`:''}</${main?'button':'div'}></section>`:''
 const logo=T.cut?`<img class="lo" src="${esc(T.cut)}" alt="${esc(o.name)}">`:`<b>${esc(o.name)}</b>`
 host.innerHTML=`<header class="bar">${logo}<span class="mid"></span><div class="rt">${phone?`<button type="button" aria-label="전화하기" ${go(phone.id)}>${A.call}</button>`:''}</div></header>
<div class="vs">${pages.map((k,i)=>`<div class="v" role="tabpanel" id="p${i}"${i?' hidden':''}>${k?`<h1 class="big">${esc(k)}</h1>`:hero}${page(k)}</div>`).join('')}</div>
${pages.length>1?`<nav class="tb" role="tablist">${pages.map((k,i)=>`<button type="button" role="tab" data-tab="${i}" aria-selected="${!i}">${i?tabIcon(k):A.home}${esc(k||'홈')}</button>`).join('')}</nav>`:''}
<div class="sh"><button type="button" class="dim" aria-label="닫기" tabindex="-1"></button><div class="pn" role="dialog" aria-modal="true"></div></div>
<div class="spl">${T.cut?`<img src="${esc(T.cut)}" alt="">`:`<b>${esc(o.name)}</b>`}</div>`
 const q=s=>host.querySelector(s),all=s=>[...host.querySelectorAll(s)],views=all('.v'),bar=q('.bar'),mid=q('.mid'),sh=q('.sh'),pn=q('.pn');let now=0,from=null
 const roll=()=>{const y=views[now].scrollTop;bar.classList.toggle('on',y>6);mid.classList.toggle('on',!!now&&y>34)}
 views.forEach(v=>v.addEventListener('scroll',roll,{passive:true}))
 // 전화에서 뒤로 가기를 누르면 창이 먼저 닫히고, 다른 탭이면 홈으로 돌아온다
 const push=()=>{if(S.win)try{history.pushState({gpApp:1},'')}catch{}},back=()=>{if(S.win&&history.state?.gpApp)try{history.back();return true}catch{}}
 const tab=(i,quiet)=>{if(i===now){views[i].scrollTo({top:0,behavior:'smooth'});return}if(!now&&!quiet)push();views[now].hidden=true;now=i;const v=views[i];v.hidden=false;v.scrollTop=0;v.classList.remove('in');void v.offsetWidth;v.classList.add('in');mid.textContent=pages[i];all('.tb button').forEach((b,k)=>b.setAttribute('aria-selected',k===i));roll();S.buzz(8)}
 const shut=()=>{sh.classList.remove('on');pn.style.removeProperty('--dy');from?.focus?.({preventScroll:true});from=null}
 const open=(x,at)=>{pn.innerHTML=`<div class="hd"></div>${src(x.photo)?`<div class="pc">${img(x.photo)}</div>`:''}<h3>${esc(x.label)}</h3><span class="pr">${esc(x.price)}</span><p>${esc(x.body||'')}</p>${main?`<button type="button" class="cta" ${go(main.id)}>${esc(main.label)}</button>`:''}`;pn.setAttribute('aria-label',x.label);from=at;sh.classList.add('on');push();S.buzz(8);pn.querySelector('button')?.focus({preventScroll:true})}
 S.on2(host,'click',e=>{const n=e.target.closest('[data-tab],[data-sheet],.dim');if(!n)return;if(n.matches('.dim')){if(!back())shut()}else if(n.dataset.tab)tab(+n.dataset.tab);else open(sheets[+n.dataset.sheet],n)})
 S.on2(host,'keydown',e=>{if(e.key==='Escape'&&sh.classList.contains('on')&&!back())shut()})
 S.on2(window,'popstate',()=>{if(sh.classList.contains('on'))shut();else if(now)tab(0,true)})
 let y0=null;pn.onpointerdown=e=>{if(e.target.closest('button'))return;y0=e.clientY;pn.setPointerCapture(e.pointerId);pn.classList.add('drag')}
 pn.onpointermove=e=>{if(y0!=null)pn.style.setProperty('--dy',Math.max(0,e.clientY-y0)+'px')}
 pn.onpointerup=pn.onpointercancel=e=>{if(y0==null)return;const far=e.clientY-y0>70;y0=null;pn.classList.remove('drag');if(far){if(!back())shut()}else pn.style.setProperty('--dy','0px')}
 return {foot:views,demo:[[1.4,()=>open(sheets[0]||{},null)],[3,()=>shut()],[3.8,()=>tab(1,true)],[6,()=>tab(0,true)]]}
}

/* ───── 명함 ───── */
// 빈 명함 그림 위에 고객의 로고, 이름, 번호를 종이 기울기에 맞춰 얹는다. 옆면 색만 따로 물들인다
css.push(`
.a-card{--ink:#14171c;--sub:#5b616c;color:var(--ink);background:#fff}
.a-card .pic{--ph:calc(var(--w)*.9487px);position:relative;width:100%;height:clamp(250px,calc(var(--h) - 452px),var(--ph));overflow:hidden;background:#eceded}
.a-card .pl{position:absolute;left:0;top:calc((100% - var(--ph))*.52);width:1170px;height:1110px;transform-origin:0 0;transform:scale(calc(var(--w)/1170));animation:cdIn .7s cubic-bezier(.2,.8,.2,1) backwards}@keyframes cdIn{from{opacity:0;transform:scale(calc(var(--w)/1170*1.045))}}
.a-card .pl>img{width:1170px;height:1110px;max-width:none}.a-card .eg{position:absolute;inset:0;background:var(--edge);mix-blend-mode:multiply;-webkit-mask:url(/assets/acts/card-edge.webp) 0 0/100% 100%;mask:url(/assets/acts/card-edge.webp) 0 0/100% 100%}.a-card .eg.hi{mix-blend-mode:normal;opacity:.42}
.a-card .fc{position:absolute;left:0;top:0;width:900px;height:500px;transform-origin:0 0;color:#23272e;white-space:nowrap;mix-blend-mode:multiply}
.a-card .f1{transform:matrix3d(0.93439179,-0.0714245,0,0.00003124,-0.03927847,0.58821684,0,-0.0002573,0,0,1,0,116.476,418.664,0,1)}.a-card .f2{transform:matrix3d(0.68169953,0.16048831,0,-0.0000702,-0.36870021,0.46407356,0,-0.00020299,0,0,1,0,796.885,68.593,0,1)}
.a-card .f2 img{position:absolute;left:96px;top:120px;width:250px;height:260px;object-fit:contain}
.a-card .f1 .lo{position:absolute;left:62px;top:58px;max-width:270px;height:74px;object-fit:contain;object-position:0 50%}.a-card .f1 .co{position:absolute;left:62px;top:62px;font-size:38px;font-weight:720;letter-spacing:-.04em;line-height:1.3}
.a-card .f1 .nm{position:absolute;left:62px;bottom:56px;font-size:var(--n);line-height:1;font-weight:720;letter-spacing:-.045em}.a-card .f1 .nm small{font-size:27px;font-weight:560;letter-spacing:-.03em;margin-left:14px}
.a-card .f1 .at{position:absolute;right:62px;bottom:58px;text-align:right;font-size:21.5px;line-height:1.62;font-weight:520;letter-spacing:-.02em}
.a-card .in{padding:26px 22px 0}
.a-card h1{font-size:36px;line-height:1.15;font-weight:760;letter-spacing:-.05em;margin:0 2px}.a-card .jb{margin:5px 2px 0;font-size:17px;color:var(--sub)}
.a-card dl{margin:18px 2px 0}.a-card dl>div{display:flex;align-items:center;gap:12px;min-height:54px;padding:12px 0;border-top:1px solid #e7e9ec}.a-card dl>div:last-child{border-bottom:1px solid #e7e9ec}.a-card dt{flex:none;width:68px;color:#6b717c;font-size:15px}.a-card dd{margin:0;flex:1;min-width:0;font-size:16px;font-weight:600;line-height:1.45;white-space:pre-line;overflow-wrap:anywhere}
.a-card .tl{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;margin-top:18px}
.a-card .tl button{height:92px;border-radius:20px;background:#f3f4f6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;font-size:15px;font-weight:650;white-space:nowrap;transition:transform .16s,background .16s}.a-card .tl button:active{transform:scale(.96);background:#e8eaed}.a-card .tl img{width:36px;height:36px;object-fit:contain}
.a-card .rw{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:56px;padding:0 18px;margin-top:8px;border-radius:18px;background:#f3f4f6;font-size:16px;font-weight:650}.a-card .rw svg{width:18px;height:18px;color:#9aa0a9;flex:none}
.a-card .bt{position:sticky;bottom:0;z-index:2;padding:10px 22px calc(18px + env(safe-area-inset-bottom));background:linear-gradient(#fff0,#fff 16px)}
.a-card .sv{display:block;width:100%;height:60px;border-radius:20px;background:var(--ink);color:#fff;font-size:18px;font-weight:700;text-align:center;transition:transform .16s}.a-card .sv:active{transform:scale(.98)}
.a-card .made{padding:6px 20px 26px}
@media(max-height:700px){.a-card .pic{height:clamp(210px,calc(var(--h) - 398px),var(--ph))}.a-card .in{padding-top:18px}.a-card h1{font-size:32px}.a-card .jb{font-size:16px;margin-top:3px}.a-card dl{margin-top:12px}.a-card dl>div{min-height:44px;padding:8px 0}.a-card .tl{margin-top:12px}.a-card .tl button{height:78px;gap:5px;border-radius:18px}.a-card .tl img{width:31px;height:31px}.a-card .bt{padding:8px 22px calc(12px + env(safe-area-inset-bottom))}.a-card .sv{height:54px;border-radius:18px}}
@media(prefers-reduced-motion:reduce){.a-card .pl{animation:none}}
`)
acts.card=(host,d)=>{
 const o=read(d),T=said(d,'card',o),phone=o.vcard?.phone||o.tel?.phone||'',place=o.place?[o.place.address,o.place.body].filter(Boolean):[],only=o.tel?.method||''
 host.style.setProperty('--edge',T.bg||'#2b62ff');host.style.setProperty('--n',clamp(330/Math.max(1,[...o.name].length*.92),34,66)+'px')
 const pic=n=>`<img src="/assets/ic1/${n}.webp" alt="">`,tile=(x,i,ic,t)=>b({id:x.id,i},'',ic+esc(t))
 const tiles=[]
 if(o.tel&&only!=='문자만')tiles.push(tile(o.tel,0,pic('call'),'전화'))
 if(o.tel&&only!=='전화만')tiles.push(tile(o.tel,only==='문자만'?0:1,pic('chat'),'문자'))
 if(o.place)tiles.push(tile(o.place,o.place.mode==='Google 지도'?1:0,pic('pin'),'지도'))
 const rest=[];for(const x of o.links){if(tiles.length<4&&[...x.label].length<6)tiles.push(tile(x,x.i,pic(/스토어|쇼핑|상점|몰$/.test(x.label)?'shop':/예약/.test(x.label)?'cal':'globe'),x.label));else rest.push(x)}
 if(o.talk)tiles.length<4?tiles.push(tile(o.talk,0,'<img src="/assets/ic1/sns/kakaotalk.svg" alt="">','카톡')):rest.push({...o.talk,label:'카카오톡으로 상담하기'})
 const rows=[[/^\+?(82)?0?1[016-9]/.test(phone.replace(/\D/g,''))?'휴대전화':'전화',phone],['이메일',o.vcard?.email],['주소',place.join('\n')]].filter(x=>x[1])
 host.innerHTML=`<div class="pic" role="img" aria-label="${esc(o.name)} 종이 명함"><div class="pl" aria-hidden="true"><img src="/assets/acts/card-stack.webp" alt=""><i class="eg"></i><i class="eg hi"></i>
<div class="fc f2">${img(T.cut)}</div>
<div class="fc f1">${o.logo?`<img class="lo" src="${esc(o.logo)}" alt="">`:T.co?`<span class="co">${esc(T.co)}</span>`:''}<b class="nm">${esc(o.name)}${T.post?`<small>${esc(T.post)}</small>`:''}</b><span class="at">${[phone,...place].filter(Boolean).map(esc).join('<br>')}</span></div></div></div>
<div class="in"><h1>${esc(o.name)}</h1><p class="jb">${esc([o.job,o.city].filter(Boolean).join(' · '))}</p>
<dl>${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
${tiles.length?`<div class="tl">${tiles.join('')}</div>`:''}${rest.map(x=>b(x,'rw',esc(x.label)+A.next)).join('')}</div>
${o.vcard?`<div class="bt">${b(o.vcard,'sv',esc(T.save))}</div>`:''}`
}

/* ───── 잠금화면 ───── */
css.push(`
.a-lock{color:#fff;background:#1c1a1b}
.a-lock .bg{position:sticky;top:0;height:var(--h);margin-bottom:calc(var(--h)*-1);overflow:hidden}
.a-lock .bg img{width:100%;height:100%;object-fit:cover;object-position:50% 0;transform:scale(calc(1.0 + var(--p,0)*.12));filter:blur(calc(var(--p,0)*22px)) brightness(calc(1 - var(--p,0)*.42))}
.a-lock .bg::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,14,14,.42),rgba(20,14,14,.02) 26%,rgba(20,14,14,0) 46%,rgba(20,14,14,.6))}
.a-lock .lk{position:relative;height:var(--h);display:flex;flex-direction:column;padding:calc(var(--u)*54) calc(var(--u)*14) calc(var(--u)*20)}
.a-lock .tm{text-align:center;text-shadow:0 2px 18px rgba(0,0,0,.28)}.a-lock .tm small{display:block;font-size:calc(var(--u)*18);font-weight:600}.a-lock .tm b{display:block;font-size:calc(var(--u)*94);line-height:1.04;font-weight:650;letter-spacing:-.045em;font-variant-numeric:tabular-nums}
.a-lock .ns{margin-top:auto;display:flex;flex-direction:column;gap:calc(var(--u)*8)}
.a-lock .n{display:grid;grid-template-columns:calc(var(--u)*42) 1fr auto;gap:0 calc(var(--u)*12);align-items:center;width:100%;padding:calc(var(--u)*11) calc(var(--u)*14);border-radius:calc(var(--u)*22);background:rgba(250,244,242,.74);-webkit-backdrop-filter:blur(26px) saturate(1.6);backdrop-filter:blur(26px) saturate(1.6);color:#1b1718;animation:lkN .7s cubic-bezier(.2,1.25,.35,1) backwards;animation-delay:calc(var(--i)*.55s + .5s);transition:transform .2s}
.a-lock .n:active{transform:scale(.97)}@keyframes lkN{from{opacity:0;transform:translateY(46px) scale(.9)}}
.a-lock .ic{grid-row:1/3;grid-column:1;width:calc(var(--u)*42);height:calc(var(--u)*42);border-radius:calc(var(--u)*11);overflow:hidden;display:grid;place-items:center;background:#1b1718;color:#fff;font-size:calc(var(--u)*17)}.a-lock .ic img{width:100%;height:100%;object-fit:cover}
.a-lock .n .ic svg{width:1.7em;height:1.7em}.a-lock .n b{font-size:calc(var(--u)*15);font-weight:700;line-height:1.35;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.a-lock .n span{font-size:calc(var(--u)*14);line-height:1.35;opacity:.82;grid-column:2/4;grid-row:2;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.a-lock .n time{font-size:calc(var(--u)*12.500);opacity:.6}
.a-lock .low .n:nth-child(n+3){display:none}.a-lock .ft{margin-top:calc(var(--u)*18);display:flex;justify-content:space-between;align-items:center}.a-lock .ft button{width:calc(var(--u)*50);height:calc(var(--u)*50);border-radius:50%;display:grid;place-items:center;background:rgba(30,24,24,.42);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);transition:background .2s,color .2s}.a-lock .ft button[aria-pressed=true]{background:#fff;color:#111}.a-lock .ft p{font-size:calc(var(--u)*14);font-weight:600;animation:lkU 1.8s ease-in-out infinite}@keyframes lkU{50%{transform:translateY(-6px);opacity:.65}}
.a-lock .fl{position:absolute;inset:0;z-index:5;pointer-events:none;background:#fff;opacity:0}.a-lock .fl.on{animation:lkF .5s}@keyframes lkF{0%{opacity:.95}}
.a-lock .torch{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .25s;background:radial-gradient(circle at 24% 100%,rgba(255,250,225,.95),rgba(255,246,214,.35) 34%,rgba(255,246,214,0) 66%)}.a-lock .torch.on{opacity:1}
.a-lock .hm{position:relative;padding:calc(var(--u)*40) calc(var(--u)*20) 0;display:flex;flex-direction:column;gap:calc(var(--u)*22);min-height:var(--h)}
.a-lock .wg{position:relative;height:calc(var(--u)*330);border-radius:calc(var(--u)*30);overflow:hidden;background:rgba(255,255,255,.14);width:100%}
.a-lock .wg img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:opacity .5s,transform .8s;opacity:0;transform:scale(1.08)}.a-lock .wg img.on{opacity:1;transform:none}
.a-lock .wg span{position:absolute;left:0;right:0;bottom:0;padding:calc(var(--u)*50) calc(var(--u)*18) calc(var(--u)*16);background:linear-gradient(0deg,rgba(0,0,0,.6),transparent);font-weight:700;font-size:calc(var(--u)*18);display:flex;justify-content:space-between}.a-lock .wg small{font-weight:500;opacity:.8;font-size:calc(var(--u)*14)}
.a-lock .ap{display:grid;align-items:start;grid-template-columns:repeat(4,1fr);gap:calc(var(--u)*20) calc(var(--u)*14)}.a-lock .ap button{text-align:center;font-size:calc(var(--u)*12.500);font-weight:600;line-height:1.3;transition:transform .2s}.a-lock .ap button:active{transform:scale(.88)}.a-lock .ap .ic{width:calc(var(--u)*66);height:calc(var(--u)*66);border-radius:calc(var(--u)*17);margin:0 auto calc(var(--u)*7);font-size:calc(var(--u)*22);box-shadow:0 8px 18px rgba(0,0,0,.24)}
.a-lock i{font-style:normal}.a-lock .rp{border-radius:calc(var(--u)*30);background:rgba(250,244,242,.9);color:#1b1718;padding:calc(var(--u)*20);width:100%}.a-lock .rp small{font-size:calc(var(--u)*14);opacity:.65}.a-lock .rp b{display:block;font-size:calc(var(--u)*22);letter-spacing:-.04em;line-height:1.3;margin-top:2px}.a-lock .rp i{font-style:normal;display:flex;justify-content:space-between;align-items:center;margin-top:calc(var(--u)*14);background:#fff;border-radius:40px;padding:calc(var(--u)*11) calc(var(--u)*11) calc(var(--u)*11) calc(var(--u)*18);color:#8c8285;font-size:calc(var(--u)*15)}.a-lock .rp i::after{content:"↑";width:calc(var(--u)*32);height:calc(var(--u)*32);border-radius:50%;background:#e8395b;color:#fff;display:grid;place-items:center;font-weight:800}
`)
const tone=x=>!x.photo&&mark(x)?'transparent':x.label==='홈페이지'?'#2b62ff':x.photo?'#fff':'#1b1718'
const badge=x=>x.photo?img(x.photo):mark(x)||I[x.label]||I.link
acts.lock=(host,d,S)=>{
 const o=read(d),T=said(d,'lock',o),mail=o.forms[0],ns=[...o.links.slice(0,2),...(o.sns[0]?[{...o.sns[0],sub:T.news}]:[]),...(mail?[{...mail,label:mail.label,sub:mail.sub}]:[])].slice(0,3),shots=o.gallery.length?o.gallery:[o.photo]
 host.innerHTML=`<div class="bg">${img(o.photo,o.name)}<div class="torch"></div></div>
<section class="lk"><h1 class="tm"><small></small><b></b></h1><div class="ns">${ns.map((x,i)=>b(x,'n',`<i class="ic" style="background:${tone(x)}">${x.kind?I.mail:badge(x)}</i><b>${esc(x.label)}</b><time>${['지금','2분 전','오늘'][i]}</time><span>${esc(x.sub||'눌러서 바로 보기')}</span>`).replace('class="n"',`class="n" style="--i:${i}"`)).join('')}</div>
<div class="ft"><button type="button" class="tc" aria-label="손전등" aria-pressed="false">${I.torch}</button><p>${esc(T.swipe)}</p><button type="button" class="cm" aria-label="사진 넘기기">${I.cam}</button></div></section>
<section class="hm"><button type="button" class="wg" aria-label="다음 사진">${shots.map((s,i)=>img(s,'',i?'':'on')).join('')}<span>${esc(o.job)}<small></small></span></button>
<div class="ap">${[...o.sns,...o.links].map(x=>b(x,'',`<i class="ic" style="background:${tone(x)}">${badge(x)}</i>${esc(x.label)}`)).join('')}</div>
${mail?b(mail,'rp',`<small>${esc(T.reply)}</small><b>${esc(mail.sub||mail.label)}</b><i>${esc(mail.label)} 보내기</i>`):''}</section><div class="fl"></div>`
 const q=s=>host.querySelector(s),clock=()=>{const n=new Date();q('.tm small').textContent=n.toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'long'});q('.tm b').textContent=(n.getHours()%12||12)+':'+String(n.getMinutes()).padStart(2,'0')}
 S.size(()=>q('.lk').classList.toggle('low',S.h/S.w<1.86));clock();const t=setInterval(()=>host.isConnected?clock():clearInterval(t),5000)
 let k=0;const pics=[...host.querySelectorAll('.wg img')],flip=()=>{pics[k]?.classList.remove('on');k=(k+1)%pics.length;pics[k]?.classList.add('on');q('.wg small').textContent=(k+1)+'/'+pics.length};k=-1;flip()
 q('.wg').onclick=flip
 q('.cm').onclick=()=>{q('.fl').classList.remove('on');void q('.fl').offsetWidth;q('.fl').classList.add('on');S.buzz(20);flip();S.sc.scrollTo({top:S.top(q('.hm')),behavior:'smooth'})}
 q('.tc').onclick=e=>{const v=q('.torch').classList.toggle('on');q('.tc').setAttribute('aria-pressed',v);S.buzz(15)}
 S.scroll(y=>q('.bg').style.setProperty('--p',ease(clamp(y/S.h))))
 return {demo:[[.3,()=>0],[2.6,()=>S.h],[4,()=>flip()]]}
}

/* ───── 도면이 집으로 ───── */
css.push(`
.a-plan{background:#e7e2d8;color:#1d1a17;--red:#e2401b}
.a-plan .go3{height:calc(var(--h)*3.4)}
.a-plan .pin{perspective:1100px;color:var(--gi,inherit);background:radial-gradient(120% 70% at 50% 34%,var(--g0,#f3efe7),var(--g1,#ddd6ca));touch-action:pan-y;cursor:grab}
.a-plan .pin.dark::before{opacity:1}.a-plan .pin::before{content:"";position:absolute;inset:0;background:radial-gradient(110% 70% at 50% 40%,#3a3431,#171412);opacity:0;transition:opacity .9s}
.a-plan .hd{position:absolute;z-index:3;left:calc(var(--u)*24);right:calc(var(--u)*24);top:calc(var(--u)*34);display:flex;justify-content:space-between;align-items:flex-start;transition:color .6s}.a-plan .dark .hd,.a-plan .dark .cp{color:#f6efe4}
.a-plan .hd h1{font-size:calc(var(--u)*40);line-height:1.08;letter-spacing:-.06em;font-weight:800}.a-plan .hd p{font-size:calc(var(--u)*14.500);line-height:1.5;margin-top:6px}.a-plan .hd span{font-size:calc(var(--u)*12.500);text-align:right;line-height:1.55;font-variant-numeric:tabular-nums}
.a-plan .wd{position:absolute;left:50%;top:50%;width:320px;height:440px;margin:-196px 0 0 -160px;transform-style:preserve-3d;transform-origin:50% 50%;will-change:transform}
.a-plan .cd{position:absolute;inset:-34px -22px -54px;background:#fdfbf6;box-shadow:0 2px 3px rgba(60,46,30,.18),0 34px 60px rgba(60,46,30,.24);transition:opacity .5s,background .8s}.a-plan .dark .cd{background:#4a3f37}
.a-plan svg.ln{position:absolute;inset:-34px -22px -54px;width:364px;height:528px;overflow:visible}
.a-plan .ln :is(path,line,circle){fill:none;stroke:#1d1a17;vector-effect:non-scaling-stroke}.a-plan .ln .wl{stroke-width:5}.a-plan .ln .th{stroke-width:1;opacity:.55}.a-plan .ln .rd{stroke:var(--red);stroke-width:1.2}.a-plan .ln text{font-size:10.500px;fill:#1d1a17;font-weight:600;letter-spacing:0}.a-plan .ln .rt{fill:var(--red);font-size:9.500px}.a-plan .dark .ln{opacity:.42}
.a-plan .wd{color:#1d1a17}.a-plan .rm{position:absolute;transition:background .5s;background:transparent;cursor:pointer;transform:translateZ(.6px)}
.a-plan .rm::after{content:"";position:absolute;inset:0;opacity:0;transition:opacity .6s;background:radial-gradient(75% 75% at 50% 50%,rgba(255,214,140,.98),rgba(255,176,84,.82) 55%,rgba(214,110,40,.7))}.a-plan .rm.on::after{opacity:1}
.a-plan .rm b{position:absolute;z-index:2;left:50%;top:50%;transform:translate(-50%,-50%);font-size:15px;font-weight:750;white-space:nowrap;letter-spacing:-.03em}.a-plan .dark .rm:not(.on) b{color:#cfc4b4}
.a-plan .wa{position:absolute;transform-origin:0 0;backface-visibility:visible}.a-plan .wa i{position:absolute;inset:0;transform-origin:0 0;border-top:4px solid #1d1a17}
.a-plan .cp{position:absolute;z-index:4;left:calc(var(--u)*20);right:calc(var(--u)*20);bottom:calc(var(--u)*24);transition:color .6s}
.a-plan .hint{text-align:center;font-size:calc(var(--u)*15);font-weight:650;transition:opacity .4s}
.a-plan .in{position:absolute;left:0;right:0;bottom:0;background:#fdfbf6;color:#1d1a17;padding:calc(var(--u)*18) calc(var(--u)*20);opacity:0;transform:translateY(24px);transition:opacity .35s,transform .45s cubic-bezier(.2,.9,.3,1);pointer-events:none;display:grid;grid-template-columns:1fr auto;gap:4px 14px;align-items:center;box-shadow:0 24px 50px rgba(0,0,0,.24)}.a-plan .in.on{opacity:1;transform:none;pointer-events:auto}
.a-plan .in small{color:var(--red);font-weight:700;font-size:calc(var(--u)*13)}.a-plan .in h3{font-size:calc(var(--u)*21);letter-spacing:-.045em;line-height:1.3;font-weight:800;grid-column:1}.a-plan .in p{font-size:calc(var(--u)*14.500);line-height:1.5;grid-column:1;color:#5b544c}.a-plan .in button{grid-row:1/4;grid-column:2;width:calc(var(--u)*56);height:calc(var(--u)*56);border-radius:50%;background:var(--red);color:#fff;display:grid;place-items:center;font-size:calc(var(--u)*18)}
.a-plan .sh{position:relative;background:#fdfbf6;padding:calc(var(--u)*56) calc(var(--u)*24) 0}.a-plan .sh h2{font-size:calc(var(--u)*34);letter-spacing:-.055em;line-height:1.2;font-weight:800}
.a-plan .tl{margin-top:calc(var(--u)*24);border-top:2px solid #1d1a17}.a-plan .tl div{display:grid;grid-template-columns:calc(var(--u)*78) 1fr;padding:calc(var(--u)*15) 0;border-bottom:1px solid #d8d0c3;font-size:calc(var(--u)*17);font-weight:650}.a-plan .tl span{color:var(--red);font-variant-numeric:tabular-nums}.a-plan .tl p{font-weight:450;font-size:calc(var(--u)*15);color:#5b544c}
.a-plan .ph{display:grid;grid-template-columns:1fr 1fr;gap:calc(var(--u)*10);margin:calc(var(--u)*28) calc(var(--u)*-24) 0}.a-plan .ph img{width:100%;aspect-ratio:1;object-fit:cover}.a-plan .ph img:nth-child(3n+1){grid-column:1/-1;aspect-ratio:4/3}
.a-plan .sv{display:flex;justify-content:space-between;align-items:center;width:100%;margin-top:calc(var(--u)*28);background:var(--red);color:#fff;padding:calc(var(--u)*20) calc(var(--u)*22);font-size:calc(var(--u)*19);font-weight:750}
.a-plan .me{display:grid;grid-template-columns:calc(var(--u)*150) 1fr;gap:calc(var(--u)*18);align-items:end;margin-bottom:calc(var(--u)*46)}.a-plan .me img{width:100%;aspect-ratio:3/4;object-fit:cover;object-position:50% 20%}.a-plan .me b{display:block;font-size:calc(var(--u)*30);letter-spacing:-.05em;line-height:1.2}.a-plan .me p{font-size:calc(var(--u)*15);line-height:1.55;color:#5b544c;margin-top:4px}
.a-plan .no{padding-top:calc(var(--u)*18);font-size:calc(var(--u)*15.500);line-height:1.7}
`)
// 방 [이름, x, y, 너비, 높이], 벽 [x1, y1, x2, y2, 유리]. 벽이 끊긴 자리가 문이다
const plans={
home:{x:186,y:[164,340],room:[['현관',0,340,128,100],['거실',0,164,204,176],['서재',0,0,186,164],['마당',186,0,134,164],['부엌',204,164,116,176],['작업실',128,340,192,100]],
 wall:[[0,0,320,0],[320,0,320,440],[0,440,30,440],[84,440,320,440],[0,0,0,440],[186,0,186,54],[186,108,186,164],[0,164,64,164],[118,164,204,164],[204,164,320,164,1],[204,164,204,214],[204,276,204,340],[0,340,36,340],[92,340,176,340],[232,340,320,340],[128,340,128,384],[128,424,128,440]],
 door:[[84,440,54,[0,-1,-1,0,0]],[186,54,54,[-1,0,0,1,0]],[64,164,54,[0,1,1,0,0]],[204,276,62,[-1,0,0,-1,1]],[36,340,56,[0,-1,1,0,1]],[176,340,56,[0,1,1,0,0]]],tree:[[222,24,16],[284,40,11],[232,112,9]],
 set:'M18 22h54v26H18zM120 18h48v84h-48zM132 18v84M20 200h30v98H20zM50 226h34v46H50zM214 172h98v24h-98zM246 172v24M286 172v24M230 232h56v44h-56zM150 358h72v28h-72zM252 366h46v56h-46z'},
shop:{x:150,y:[150,340],room:[['입구',0,340,140,100],['홀',0,150,210,190],['주방',0,0,150,150],['창가',150,0,170,150],['계산대',210,150,110,190],['창고',140,340,180,100]],
 wall:[[0,0,150,0],[150,0,320,0,1],[320,0,320,150,1],[320,150,320,440],[0,440,40,440],[100,440,320,440],[0,0,0,440],[150,0,150,48],[150,102,150,150],[0,150,96,150],[210,150,320,150],[210,150,210,200],[210,268,210,340],[0,340,30,340],[104,340,176,340],[232,340,320,340],[140,340,140,380],[140,424,140,440]],
 door:[[100,440,60,[0,-1,-1,0,0]],[150,48,54,[-1,0,0,1,0]],[176,340,56,[0,1,1,0,0]]],tree:[[296,24,11],[296,126,9]],
 set:'M10 10h130v24H10zM46 10v24M86 10v24M10 58h26v72H10zM164 14h108v18h-108zM18 182h38v38H18zM100 182h38v38h-38zM18 262h38v38H18zM100 262h38v38h-38zM154 220h38v38h-38zM226 170h24v150h-24zM226 218h24M270 176h40v60h-40zM156 392h64v36h-64zM238 392h64v36h-64z'},
studio:{x:170,y:[190,330],room:[['입구',0,330,120,110],['작업대',0,0,320,190],['책장',0,190,150,140],['회의실',150,190,170,140],['라운지',120,330,110,110],['창고',230,330,90,110]],
 wall:[[0,0,320,0,1],[320,0,320,440],[0,440,34,440],[90,440,320,440],[0,0,0,440],[0,190,44,190],[100,190,206,190],[262,190,320,190],[150,190,150,232],[150,288,150,330],[0,330,36,330],[92,330,140,330],[196,330,320,330],[120,330,120,372],[120,424,120,440],[230,330,230,366],[230,414,230,440]],
 door:[[90,440,56,[0,-1,-1,0,0]],[44,190,56,[0,1,1,0,0]],[262,190,56,[0,1,-1,0,1]],[36,330,56,[0,-1,1,0,1]]],tree:[[28,30,12],[292,30,12]],
 set:'M60 40h200v44H60zM60 110h200v44H60zM127 40v44M193 40v44M127 110v44M193 110v44M10 204h18v112H10zM10 242h18M10 280h18M122 204h18v20h-18zM184 226h102v64H184zM196 210h18v10h-18zM256 210h18v10h-18zM196 296h18v10h-18zM256 296h18v10h-18zM136 392h78v34h-78zM244 350h62v22h-62zM244 402h62v22h-62z'}
}
acts.plan=(host,d,S)=>{
 const o=read(d),T=said(d,'plan',o),W=320,H=440,P=plans[T.shape],D=62,Wl=P.wall,f0=o.forms[0]
 // 방 여섯 칸에 연락처, 링크, 이력, 위치, 문의, SNS가 차례로 들어간다. 없는 것은 빈 방으로 둔다
 const put=[o.vcard&&{t:'연락처 저장',h:o.vcard.label,p:o.vcard.phone,x:o.vcard},o.links[0]&&{t:'바로 가기',h:o.links[0].label,p:o.links[0].sub,x:o.links[0]},o.line[0]?{t:'걸어온 길',h:o.line[0].label,p:o.line[0].when}:o.links[1]&&{t:'바로 가기',h:o.links[1].label,p:o.links[1].sub,x:o.links[1]},o.place&&{t:'오시는 길',h:o.place.address,p:'누르면 지도가 열려요',x:o.place},f0&&{t:{reservation:'예약',application:'신청'}[f0.kind]||'문의',h:f0.label,p:f0.sub,x:f0},o.sns[0]&&{t:'소식',h:o.sns[0].label,p:'누르면 열려요',x:o.sns[0]}]
 if(T.bg)host.style.cssText+=`;background:${T.bg};--g0:${lift(T.bg,pale(T.bg)?.6:.16)};--g1:${T.bg};--gi:${onIt(T.bg)}`
 const R=P.room.map((r,i)=>[T['r'+(i+1)]||r[0],...r.slice(1),put[i]])
 const arc=(x,y,r,a)=>`<path class="th" pathLength="1" d="M${x} ${y}l${a[0]*r} ${a[1]*r}A${r} ${r} 0 0 ${a[4]} ${x+a[2]*r} ${y+a[3]*r}"/>`
 host.innerHTML=`<section class="go3"><div class="pin"><header class="hd"><div><h1>${esc(o.vcard?.label||o.name)}</h1><p>${esc(o.job)}</p></div><span>${esc(T.code)}<br>축척 1:100</span></header>
<div class="wd"><div class="cd"></div><svg class="ln" viewBox="-22 -34 364 528" aria-hidden="true"><g>${Wl.map(([a,c,e,f])=>`<line class="wl" pathLength="1" x1="${a}" y1="${c}" x2="${e}" y2="${f}"/>`).join('')}${P.door.map(q=>arc(...q)).join('')}
<g class="th">${P.tree.map(([x,y,r])=>`<circle class="th" pathLength="1" cx="${x}" cy="${y}" r="${r}"/><circle class="th" pathLength="1" cx="${x}" cy="${y}" r="${r*.45}"/>`).join('')}<path class="th" pathLength="1" d="${P.set}"/></g>
<path class="rd" pathLength="1" d="M0 -18H320M0 -23v10M${P.x} -23v10M320 -23v10M-13 0V440M-18 0h10M-18 ${P.y[0]}h10M-18 ${P.y[1]}h10M-18 440h10"/>${[[P.x/2-10,-22,P.x],[(P.x+W)/2-10,-22,W-P.x]].map(q=>`<text class="rt" x="${q[0]}" y="-22">${(Math.round(q[2]*.31)*100).toLocaleString()}</text>`).join('')}${[[P.y[0]/2+10,P.y[0]],[(P.y[0]+P.y[1])/2+10,P.y[1]-P.y[0]]].map(q=>`<text class="rt" transform="translate(-16 ${q[0]}) rotate(-90)">${(Math.round(q[1]*.31)*100).toLocaleString()}</text>`).join('')}</g>
<text x="0" y="470" style="font-size:12px;font-weight:750">${esc(o.name)}</text><text x="320" y="470" text-anchor="end">${esc(o.vcard?.phone||'')}</text></svg>
${R.map(([n,x,y,w,h],i)=>`<button type="button" class="rm" data-r="${i}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><b>${esc(n)}</b></button>`).join('')}
${Wl.map(([a,c,e,f,g])=>{const L=Math.hypot(e-a,f-c),v=a===e;return `<div class="wa" style="left:${a}px;top:${c}px;width:${L}px;height:${D}px;transform:rotateZ(${v?90:0}deg) rotateX(90deg)"><i style="background:${g?'linear-gradient(90deg,#f7f1e6 0 12%,rgba(255,236,200,.35) 12% 88%,#f7f1e6 88%)':v?'linear-gradient(0deg,#d9d0c1,#efe8db)':'linear-gradient(0deg,#e9e1d3,#fffdf8)'}"></i></div>`}).join('')}</div>
<div class="cp"><p class="hint">${esc(T.hint)}</p><div class="in" aria-live="polite"></div></div></div></section>
<section class="sh">${o.photo?`<div class="me">${img(o.photo,o.vcard?.label||o.name)}<div><b>${esc(o.vcard?.label||o.name)}</b><p>${esc(o.vcard?.org||o.job)}</p></div></div>`:''}${o.line.length?`<h2>${esc(T.title)}</h2>`:''}<div class="tl"${o.line.length?'':' hidden'}>${o.line.map(r=>`<div><span>${esc(r.when)}</span><div style="display:block;border:0;padding:0">${esc(r.label)}<p>${esc(r.body)}</p></div></div>`).join('')}</div>
${o.gallery.length?`<div class="ph">${o.gallery.map(s=>img(s,'작업 사진')).join('')}</div>`:''}
${o.vcard?b(o.vcard,'sv',`<span>${esc(o.vcard.label)} 연락처 저장</span>${I.go}`):''}<p class="no">${[o.vcard?.org,o.vcard?.phone,o.vcard?.email,o.place?.address].filter(Boolean).map(esc).join('<br>')}</p></section>`
 const q=s=>host.querySelector(s),pin=q('.pin'),wd=q('.wd'),walls=[...host.querySelectorAll('.wa i')],rooms=[...host.querySelectorAll('.rm')],lines=[...host.querySelectorAll('.ln [pathLength]')],box=q('.in'),sec=q('.go3')
 const full=R.map((r,i)=>r[5]?i:-1).filter(i=>i>=0),tour=full.length?full:R.map((r,i)=>i);let yaw=0,vy=0,drag=null,cur=-1,p=0,draw=calm?1:0,pick=-1
 lines.forEach(n=>{n.style.strokeDasharray=1})
 const show=i=>{if(i===cur)return;cur=i;rooms.forEach((n,k)=>n.classList.toggle('on',k===i));const c=R[i]?.[5];box.classList.toggle('on',!!c);q('.hint').style.opacity=c?0:1;if(c)box.innerHTML=`<small>${esc(R[i][0])} · ${esc(c.t)}</small><h3>${esc(c.h)}</h3><p>${esc(c.p||'')}</p>${c.x?b(c.x,'',I.go).replace('class=""',`class="" aria-label="${esc(c.t)}"`):''}`}
 const paint=()=>{
  const k=Math.min(1.12,S.w/390)*Math.min(1,S.h/760),t=ease(clamp((p-.06)/.34)),up=out(clamp((p-.18)/.34))
  wd.style.transform=`translateY(${mix(0,-26,t)}px) scale(${mix(.92,.77,t)*k}) rotateX(${mix(0,57,t)}deg) rotateZ(${mix(-3,-38,t)*1+yaw}deg)`
  walls.forEach(n=>{n.style.transform=`translateY(${0}px) scaleY(${up})`;n.style.visibility=up<.01?'hidden':''})
  pin.classList.toggle('dark',p>.5)
  lines.forEach((n,i)=>{n.style.strokeDashoffset=1-clamp(draw*2.2-i/lines.length*1.2)})
  const i=p<.54?-1:tour[Math.min(tour.length-1,Math.floor((p-.54)/.46*tour.length))];show(pick>=0?pick:i)
 }
 S.loop(dt=>{if(draw<1){draw=Math.min(1,draw+dt/1.9)}if(!drag&&Math.abs(vy)>.01){yaw+=vy;vy*=.94}if(draw<1||Math.abs(vy)>.01||drag)paint()})
 S.scroll(()=>{const n=S.pass(sec);if(Math.abs(n-p)>.02)pick=-1;p=n;paint()});S.size(paint)
 S.on2(pin,'pointerdown',e=>{drag={x:e.clientX,y:yaw,m:0}});S.on2(window,'pointermove',e=>{if(!drag)return;const x=e.clientX-drag.x;drag.m=Math.max(drag.m,Math.abs(x));if(p>.2){const n=drag.y+x*.4;vy=(n-yaw)*.5;yaw=n;paint()}});S.on2(window,'pointerup',()=>{drag&&(S.moved=drag.m>8);drag=null})
 rooms.forEach((n,i)=>n.onclick=()=>{if(S.moved)return;if(p<.5){S.sc.scrollTo({top:S.top(sec)+(sec.offsetHeight-S.h)*.6,behavior:'smooth'});return}pick=i;show(i);S.buzz(12)})
}

/* ───── 글자 속으로 ───── */
css.push(`
.a-type{background:#efeeec;color:#0a0a0b}
.a-type .z{height:calc(var(--h)*2.1);position:relative}.a-type .z .pin{background:#0a0a0b}
.a-type .z img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 30%}
.a-type canvas{position:absolute;inset:0;width:100%;height:100%}
.a-type .hd{position:absolute;z-index:3;left:calc(var(--u)*22);right:calc(var(--u)*22);top:calc(var(--u)*26);display:flex;justify-content:space-between;font-weight:700;font-size:calc(var(--u)*16);color:var(--c)}
.a-type .lb{position:absolute;z-index:3;left:0;right:0;bottom:0;padding:calc(var(--u)*110) calc(var(--u)*22) calc(var(--u)*30);color:#fff;background:linear-gradient(0deg,rgba(0,0,0,.72),transparent);opacity:0;transform:translateY(20px);transition:opacity .35s,transform .5s cubic-bezier(.2,.9,.3,1)}.a-type .on .lb{opacity:1;transform:none}
.a-type .lb b{display:block;font-size:calc(var(--u)*38);line-height:1.1;letter-spacing:-.055em;font-weight:800}.a-type .lb span{display:flex;justify-content:space-between;align-items:center;margin-top:calc(var(--u)*10);font-size:calc(var(--u)*18);font-weight:600}.a-type .lb button{background:#fff;color:#0a0a0b;padding:calc(var(--u)*11) calc(var(--u)*20);font-size:calc(var(--u)*16);font-weight:750}
.a-type .sw{position:absolute;z-index:3;left:0;right:0;bottom:calc(var(--u)*34);text-align:center;font-size:calc(var(--u)*15);font-weight:650;color:var(--c)}
.a-type .go .sw{opacity:0}.a-type .sw{transition:opacity .3s}.a-type .go .hd{color:#fff;mix-blend-mode:difference}
.a-type .en{padding:calc(var(--u)*64) calc(var(--u)*22) 0}.a-type .en h2{font-size:calc(var(--u)*92);line-height:.86;letter-spacing:-.075em;font-weight:900;transform-origin:0 50%}
.a-type .rw{margin-top:calc(var(--u)*30);border-top:3px solid}.a-type .rw>div{display:grid;grid-template-columns:calc(var(--u)*56) 1fr auto;gap:calc(var(--u)*14);align-items:center;padding:calc(var(--u)*10) 0;border-bottom:1px solid #c9c7c3;font-weight:650;font-size:calc(var(--u)*17)}.a-type .rw img{width:calc(var(--u)*56);height:calc(var(--u)*70);object-fit:cover;object-position:50% 20%}
.a-type .fm{display:block;width:100%;background:#0a0a0b;color:#fff;padding:calc(var(--u)*22);margin-top:calc(var(--u)*28);font-weight:750;font-size:calc(var(--u)*19);text-align:center}
.a-type .sn img{display:block;width:calc(var(--u)*40);height:calc(var(--u)*40);object-fit:contain}.a-type .sn{display:flex;align-items:center;gap:calc(var(--u)*22);justify-content:center;padding-top:calc(var(--u)*28);font-size:calc(var(--u)*18)}
`)
acts.type=(host,d,S)=>{
 const o=read(d),T=said(d,'type',o),rows=o.menu.flatMap(m=>m.rows),word=[...(T.word||o.en||o.name).replace(/\s/g,'')].slice(0,4),shots=rows.filter(r=>r.photo).length>1?rows.map(r=>r.photo).filter(Boolean):pics(o),btn=T.btn||o.forms[0]?.label||''
 const pal={mono:[['#0a0a0b','#ffffff'],['#efeeec','#0a0a0b'],['#d9261c','#ffffff'],['#0a0a0b','#ffffff']],navy:[['#10204a','#ffffff'],['#f4ecdc','#10204a'],['#c98f3a','#ffffff'],['#10204a','#ffffff']],green:[['#0f3d2e','#ffffff'],['#eef1ea','#0f3d2e'],['#e4b429','#0f3d2e'],['#0f3d2e','#ffffff']],pink:[['#f7a8c4','#1a1014'],['#141013','#ffffff'],['#fbe3ea','#1a1014'],['#f7a8c4','#1a1014']]}[T.tone],own=T.bg
 if(own){const q=pale(own)?sink(own,.84):lift(own,.9),z=pale(own)?lift(own,.45):lift(own,.35);pal.splice(0,4,[own,onIt(own)],[q,onIt(q)],[z,onIt(z)],[own,onIt(own)])}
 host.innerHTML=word.map((c,i)=>`<section class="z"><div class="pin">${img(shots[i%shots.length],rows[i]?.label||o.name)}<canvas aria-hidden="true"></canvas>${i?'':`<h1 class="hd" style="--c:${pal[0][1]}"><span>${esc(o.name)}</span><span>${esc(o.job)}</span></h1><p class="sw" style="--c:${pal[0][1]}">${esc(T.go)}</p>`}<div class="lb"><b>${esc(rows[i]?.label||'')}</b><span><i style="font-style:normal">${won(rows[i]?.price)}</i>${o.forms[0]?b(o.forms[0],'',esc(btn)):''}</span></div></div></section>`).join('')+
`<section class="en"><h2>${esc(word.join(''))}</h2><div class="rw">${rows.map((r,i)=>`<div>${img(r.photo||shots[i%shots.length])||'<i></i>'}<span>${esc(r.label)}</span><span>${won(r.price)}</span></div>`).join('')}</div>${o.forms[0]?b(o.forms[0],'fm',esc(o.forms[0].label)):''}<div class="sn">${o.sns.map(x=>b(x,'',mark(x)||I[x.label]||I.link).replace('class=""',`class="" aria-label="${esc(x.label)}"`)).join('')}</div></section>`
 const F='900 100px "Pretendard Variable",Pretendard,"Arial Black",sans-serif',secs=[...host.querySelectorAll('.z')].map((n,i)=>({n,pin:n.firstElementChild,c:n.querySelector('canvas'),ch:word[i],bg:pal[i%pal.length][0]}))
 // 글자 획 가운데 한 점을 찾아 그 점으로 파고든다
 const spot=ch=>{const c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d',{willReadFrequently:true});g.font=F;g.textAlign='center';g.textBaseline='alphabetic';const m=g.measureText(ch),up=m.actualBoundingBoxAscent,dn=Math.max(0,m.actualBoundingBoxDescent),h=up+dn;g.fillText(ch,80,120);const a=g.getImageData(0,0,160,160).data,ink=(x,y)=>x>=0&&y>=0&&x<160&&y<160&&a[(y*160+x)*4+3]>200;let best=[0,80,80];for(let y=20;y<130;y+=2)for(let x=20;x<140;x+=2){if(!ink(x,y))continue;let r=1;while(r<40&&ink(x+r,y)&&ink(x-r,y)&&ink(x,y+r)&&ink(x,y-r)&&ink(x+(r*.7|0),y+(r*.7|0))&&ink(x-(r*.7|0),y-(r*.7|0)))r++;if(r>best[0])best=[r,x,y]}return {x:best[1]-80,y:best[2]-120,r:best[0],w:m.actualBoundingBoxLeft+m.actualBoundingBoxRight,h,c:(up-dn)/2,l:m.actualBoundingBoxLeft}}
 const paint=x=>{
  const p=S.pass(x.n);if(!x.g||p===x.p)return;x.p=p
  const g=x.g,w=x.w,h=x.h,m=x.m;g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);x.pin.classList.toggle('on',p>.72);x.pin.classList.toggle('go',p>.12)
  if(p>=.8)return
  const base=Math.min(w*1.02/m.w,h*.66/m.h),end=Math.hypot(w,h)*.62/m.r,t=clamp(p/.8),s=base*Math.pow(end/base,t*t*(1.6-.6*t))
  // 처음엔 글자가 화면 가운데, 갈수록 파고들 점이 가운데로 온다
  const k=clamp(t*1.5),cx=mix((m.l-m.w/2),m.x*-1*0+0,1)*0,ox=mix(-(m.w/2-m.l),-m.x,k),oy=mix(m.c,-m.y,k)
  g.fillStyle=x.bg;g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-out';g.save();g.translate(w/2+cx,h/2);g.scale(s,s*mix(Math.max(1,h*.75/(m.h*base)),1,clamp(t*1.6)));g.font=F;g.textAlign='center';g.fillText(x.ch,ox,oy);g.restore()
 }
 const ready=()=>{for(const x of secs){x.m=spot(x.ch);x.g=canvas(x.c,S,(g,w,h)=>{x.w=w;x.h=h;x.p=-1});x.w=x.c.offsetWidth;x.h=x.c.offsetHeight;x.p=-1;paint(x)}const t=host.querySelector('.en h2');const f=()=>{t.style.transform='';t.style.display='inline-block';t.style.fontSize='100px';t.style.fontSize=100*(S.w-44*S.w/390)/t.offsetWidth+'px';t.style.display=''};S.size(f)}
 ;(document.fonts?.load?document.fonts.load(F,word.join('')).catch(()=>{}):Promise.resolve()).then(()=>{ready();S.scroll(()=>secs.forEach(paint));S.size(()=>secs.forEach(x=>{x.p=-1;paint(x)}))})
}

/* ───── 슬롯머신 ───── */
css.push(`
.a-slot{--r:#b3121f;--c:#fff3dc;--y:#ffc62e;background:var(--r);color:var(--c);font-family:"Do Hyeon","Pretendard Variable",sans-serif;font-synthesis:none}
.a-slot .top{position:relative;min-height:var(--h);padding:calc(var(--u)*26) calc(var(--u)*18) calc(var(--u)*22);display:flex;flex-direction:column;align-items:center;justify-content:space-between;overflow:hidden;background:repeating-conic-gradient(from 0deg at 50% 46%,color-mix(in srgb,var(--r1) 62%,transparent) 0 10deg,transparent 10deg 20deg),radial-gradient(80% 60% at 50% 46%,var(--r0),var(--r1))}
.a-slot .top.solo{justify-content:center;gap:calc(var(--u)*44)}.a-slot .lg{width:calc(var(--u)*190);height:calc(var(--u)*158);background:var(--c);-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat}.a-slot h1.tx{font-size:calc(var(--u)*56);font-weight:400;line-height:1.1}
.a-slot .mc{position:relative;width:calc(var(--u)*318);margin-right:calc(var(--u)*34);border-radius:calc(var(--u)*34);padding:calc(var(--u)*24) calc(var(--u)*18) calc(var(--u)*18);background:linear-gradient(180deg,#fff,#d8d8da 8%,#f6f6f7 16%,#a9abb0 52%,#ededee 60%,#c3c4c8);box-shadow:0 calc(var(--u)*28) calc(var(--u)*50) rgba(60,0,6,.55),inset 0 0 0 calc(var(--u)*2) rgba(255,255,255,.7)}
.a-slot .bl{position:absolute;inset:calc(var(--u)*7);border-radius:calc(var(--u)*28);pointer-events:none}.a-slot .bl i{position:absolute;width:calc(var(--u)*9);height:calc(var(--u)*9);margin:calc(var(--u)*-4.500);border-radius:50%;background:#8b6a1c;box-shadow:inset 0 0 0 1px rgba(0,0,0,.2)}.a-slot .bl i.on{background:#fff6c9;box-shadow:0 0 calc(var(--u)*9) calc(var(--u)*3) #ffd34a}
.a-slot .wn{position:relative;display:grid;grid-template-columns:repeat(3,1fr);gap:calc(var(--u)*5);height:calc(var(--u)*214);border-radius:calc(var(--u)*14);overflow:hidden;background:#1b0507;padding:0 calc(var(--u)*5);box-shadow:inset 0 0 0 calc(var(--u)*4) #2a0609}
.a-slot .wn::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,2,4,.86),rgba(20,2,4,.12) 26%,rgba(255,255,255,.12) 44%,rgba(20,2,4,0) 56%,rgba(20,2,4,.12) 74%,rgba(20,2,4,.86));pointer-events:none}
.a-slot .wn::before{content:"";position:absolute;z-index:2;left:0;right:0;top:50%;height:calc(var(--u)*2.500);margin-top:-1px;background:var(--y);opacity:.9;box-shadow:0 0 10px var(--y)}
.a-slot .rl{overflow:hidden}.a-slot .st{will-change:transform}.a-slot .st img{width:100%;height:calc(var(--u)*118);object-fit:cover;border-radius:calc(var(--u)*8);margin-bottom:calc(var(--u)*6)}
.a-slot .led{margin-top:calc(var(--u)*14);background:#1b0507;color:var(--y);border-radius:calc(var(--u)*12);padding:calc(var(--u)*11) calc(var(--u)*10);text-align:center;font-size:calc(var(--u)*22);line-height:1.25;min-height:calc(var(--u)*76);display:grid;place-content:center;text-shadow:0 0 12px rgba(255,190,40,.55)}.a-slot .led small{display:block;font-size:calc(var(--u)*17);color:#fff3dc;text-shadow:none}
.a-slot .lv{position:absolute;right:calc(var(--u)*-46);top:calc(var(--u)*60);width:calc(var(--u)*60);height:calc(var(--u)*200);touch-action:none;cursor:grab;z-index:3}.a-slot .lv:active{cursor:grabbing}
.a-slot .lv::before{content:"";position:absolute;left:0;top:calc(var(--u)*96);width:calc(var(--u)*24);height:calc(var(--u)*50);border-radius:0 calc(var(--u)*12) calc(var(--u)*12) 0;background:linear-gradient(180deg,#f4f4f5,#8f9197 60%,#d6d7da)}
.a-slot .lv span{position:absolute;left:calc(var(--u)*14);top:calc(var(--u)*120);width:calc(var(--u)*11);height:calc(var(--u)*108);margin-top:calc(var(--u)*-108);transform-origin:50% 100%;transform:scaleY(var(--k,1));background:linear-gradient(90deg,#8f9197,#fff 40%,#9a9ca2)}
.a-slot .lv i{position:absolute;left:calc(var(--u)*-3);top:0;width:calc(var(--u)*46);height:calc(var(--u)*46);border-radius:50%;background:radial-gradient(circle at 34% 28%,#fff 0 6%,#ff7a7f 14%,#e01c2b 44%,#86060f);box-shadow:0 8px 14px rgba(0,0,0,.35);transform:translateY(var(--d,0px))}
.a-slot .lv b{position:absolute;right:calc(var(--u)*6);top:calc(var(--u)*-34);font-weight:400;font-size:calc(var(--u)*17);white-space:nowrap;animation:slB 1s ease-in-out infinite}@keyframes slB{50%{transform:translateY(8px)}}.a-slot .done .lv b{opacity:0}
.a-slot .od{width:100%;background:var(--y);color:#3a0508;border-radius:calc(var(--u)*20);padding:calc(var(--u)*18);font-size:calc(var(--u)*22);text-align:center;box-shadow:0 calc(var(--u)*6) 0 #a87400;transition:transform .12s,box-shadow .12s}.a-slot .od:active{transform:translateY(calc(var(--u)*5));box-shadow:0 1px 0 #a87400}
.a-slot .ck{height:calc(var(--u)*36);background:conic-gradient(var(--c) 25%,#1b0507 0 50%,var(--c) 0 75%,#1b0507 0) 0 0/calc(var(--u)*36) calc(var(--u)*36)}
.a-slot .mn{background:var(--c);color:var(--r);padding:calc(var(--u)*44) calc(var(--u)*22) calc(var(--u)*10)}.a-slot .mn h2{font-size:calc(var(--u)*60);font-weight:400;line-height:1}.a-slot .mn ul{list-style:none;margin:calc(var(--u)*18) 0 calc(var(--u)*34)}.a-slot .mn li{display:flex;align-items:baseline;gap:8px;font-size:calc(var(--u)*24);padding:calc(var(--u)*8) 0}.a-slot .mn li::before{content:"";order:1;flex:1;border-bottom:3px dotted currentColor;opacity:.5}.a-slot .mn li b{order:2;font-weight:400}
.a-slot .lc{position:relative;display:block;width:100%}.a-slot .lc img{width:100%;aspect-ratio:16/11;object-fit:cover}.a-slot .lc span{position:absolute;left:0;right:0;bottom:0;padding:calc(var(--u)*50) calc(var(--u)*22) calc(var(--u)*20);background:linear-gradient(0deg,rgba(60,0,6,.85),transparent);color:#fff3dc;font-size:calc(var(--u)*26);display:flex;justify-content:space-between;align-items:center}
.a-slot .cf{position:absolute;inset:0;pointer-events:none;z-index:5}
`)
acts.slot=(host,d,S)=>{
 const o=read(d),T=said(d,'slot',o),it=reel(o).length?reel(o):[{label:o.name,photo:''}],n=it.length,logo=o.logo,go=o.links[0]||o.forms[0],[r0,r1,r2]={red:['#d92432','#a40d19','#b3121f'],green:['#23864f','#0d4a2a','#146238'],navy:['#2c4fb0','#101f55','#18307c'],black:['#3b3b40','#101013','#1c1c20'],pink:['#f06a9b','#b92a62','#d64580']}[T.tone],own=T.bg
 host.style.cssText+=own?`;--r:${own};--r0:${lift(own,.14)};--r1:${sink(own,.32)}${pale(own)?';--c:'+sink(own,.84):''}`:`;--r:${r2};--r0:${r0};--r1:${r1}`
 const strip=()=>Array.from({length:3},()=>it.map(r=>img(r.photo)||`<img alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='9' height='11'/%3E">`).join('')).join('')
 host.innerHTML=`<section class="top${go?'':' solo'}">${logo?`<h1 class="lg" role="img" aria-label="${esc(o.name)}" style="--m:url('${esc(logo)}')"></h1>`:`<h1 class="tx">${esc(o.name)}</h1>`}
<div class="mc"><div class="bl"></div><div class="wn">${[0,1,2].map(()=>`<div class="rl"><div class="st">${strip()}</div></div>`).join('')}</div><div class="led" aria-live="polite">${esc(T.say)}<small>${esc(T.tip)}</small></div>
<button type="button" class="lv" aria-label="손잡이 당기기"><b>당겨요</b><span></span><i></i></button></div>
${go?b(go,'od',esc(go.label)):''}<canvas class="cf" aria-hidden="true"></canvas></section><div class="ck"></div>
<section class="mn"${o.menu.length?'':' hidden'}>${o.menu.map(m=>`<h2>${esc(m.title)}</h2><ul>${m.rows.map(r=>`<li>${esc(r.label)}<b>${won(r.price)}</b></li>`).join('')}</ul>`).join('')}</section>
${o.links.find(x=>x.photo)?(x=>b(x,'lc',`${img(x.photo,x.label)}<span>${esc(x.label)}<em style="font-style:normal;font-size:.75em">${o.hours[0]?esc(o.hours[0].open+'~'+o.hours[0].close):''}</em></span>`))(o.links.find(x=>x.photo)):''}`
 const q=s=>host.querySelector(s),st=[...host.querySelectorAll('.st')],mc=q('.mc'),led=q('.led'),lv=q('.lv'),bulbs=q('.bl');let step=1,R=[0,1,2].map(i=>({y:i%n,v:0,on:false})),busy=false,hot=0,dots=[],bits=[],down=0,drag=null
 S.size(()=>{step=(st[0].firstElementChild.offsetHeight||118)+6*S.w/390;const w=bulbs.offsetWidth,h=bulbs.offsetHeight,g=22*S.w/390,P=[];for(let x=g;x<w-g/2;x+=g)P.push([x,0]);for(let y=g;y<h-g/2;y+=g)P.push([w,y]);for(let x=w-g;x>g/2;x-=g)P.push([x,h]);for(let y=h-g;y>g/2;y-=g)P.push([0,y]);bulbs.innerHTML=P.map(p=>`<i style="left:${p[0]}px;top:${p[1]}px"></i>`).join('');dots=[...bulbs.children]})
 const g=canvas(q('.cf'),S,(g,w,h)=>{g.w=w;g.h=h});g.w||=S.w;g.h||=S.h
 const put=()=>st.forEach((e,i)=>{const y=((R[i].y%n)+n)%n;e.style.transform=`translateY(${-(y+n)*step+(q('.wn').offsetHeight-step)/2+3}px)`;e.style.filter=R[i].v>9?`blur(${Math.min(5,R[i].v/5)}px)`:''})
 const spin=()=>{if(busy)return;busy=true;mc.parentElement.classList.add('done');led.innerHTML='두구두구두구';S.buzz([20,40,20]);R.forEach((r,i)=>{r.from=r.y;r.to=Math.floor(r.y)+n*(5+i*3)+Math.floor(Math.random()*n);r.t=0;r.len=1.5+i*.55;r.on=true})}
 const stop=()=>{busy=false;hot=2.4;const pick=R.map(r=>it[((Math.round(r.y)%n)+n)%n]),same=pick.every(p=>p===pick[0]),cnt={};pick.forEach(p=>cnt[p.label]=(cnt[p.label]||0)+1);const sum=pick.reduce((a,p)=>a+(+String(p.price).replace(/\D/g,'')||0),0);led.innerHTML=(same?'잭팟! ':'')+(Object.entries(cnt).filter(([k])=>k).map(([k,v])=>esc(k)+(v>1?' '+v+'개':'')).join(', ')||esc(o.name))+`<small>${esc(T.sum)}${sum?' '+sum.toLocaleString('ko-KR')+'원':''}</small>`;S.buzz([60,50,120]);for(let i=0;i<(same?140:60);i++)bits.push({x:S.w/2,y:S.h*.46,vx:(Math.random()-.5)*620,vy:-Math.random()*760-120,r:Math.random()*6.3,s:5+Math.random()*7,c:['#ffc62e','#fff3dc','#ff5a62','#1b0507'][i%4]})}
 let acc=0,ph=0
 S.loop(dt=>{acc+=dt*(busy?22:hot>0?14:5);if((acc|0)!==ph){ph=acc|0;dots.forEach((e,i)=>e.classList.toggle('on',hot>0?ph%2===i%2:(i+ph)%3===0))}hot-=dt
  if(busy){let live=false;R.forEach((r,i)=>{if(!r.on)return;live=true;r.t+=dt;const k=clamp(r.t/r.len),e=k<1?1-Math.pow(1-k,3.4):1,y=r.from+(r.to-r.from)*e+Math.sin(clamp((k-.86)/.14)*Math.PI)*.12;r.v=Math.abs(y-r.y)/Math.max(dt,.001);r.y=y;if(k>=1){r.on=false;r.v=0;r.y=r.to;S.buzz(25)}});put();if(!live)stop()}
  if(!drag&&down){down*=Math.pow(.0009,dt);if(down<.01)down=0;lv.style.setProperty('--d',down*150*S.w/390+'px');lv.style.setProperty('--k',1-down*1.36)}
  if(bits.length||g.dirty){g.clearRect(0,0,g.w,g.h);g.dirty=bits.length>0;bits=bits.filter(p=>p.y<g.h+30);for(const p of bits){p.vy+=1500*dt;p.vx*=.985;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=dt*6;g.save();g.translate(p.x,p.y);g.rotate(p.r);g.fillStyle=p.c;g.fillRect(-p.s/2,-p.s/3,p.s,p.s*.66*Math.abs(Math.cos(p.r*1.3)));g.restore()}}})
 const pull=v=>{down=clamp(v);lv.style.setProperty('--d',down*150*S.w/390+'px');lv.style.setProperty('--k',1-down*1.36)}
 S.on2(lv,'pointerdown',e=>{drag={y:e.clientY,m:0};lv.setPointerCapture?.(e.pointerId)});S.on2(lv,'pointermove',e=>{if(!drag)return;const k=(e.clientY-drag.y)/(130*S.w/390);drag.m=Math.max(drag.m,k);pull(k);if(k>=.95&&!drag.f){drag.f=true;spin()}});const end=()=>{if(!drag)return;if(!drag.f){if(drag.m>.35||drag.m<.06){if(drag.m<.06)pull(1);spin()}}drag=null};S.on2(lv,'pointerup',end);S.on2(lv,'pointercancel',end)
 S.on2(lv,'keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pull(1);spin()}})
 put();logoed(host,logo);return {play:()=>{pull(1);spin()}}
}

/* ───── 달리는 코스 ───── */
css.push(`
.a-run{--n:#d4f522;--g:212,245,34;background:#0b0c0b;color:#f4f6ee;font-family:"Do Hyeon","Pretendard Variable",sans-serif;font-synthesis:none}
.a-run .rt{height:calc(var(--h)*6)}.a-run .pin canvas{position:absolute;inset:0;width:100%;height:100%}
.a-run .hd{position:absolute;z-index:3;left:calc(var(--u)*22);right:calc(var(--u)*22);top:calc(var(--u)*28);display:flex;justify-content:space-between;align-items:flex-start;font-size:calc(var(--u)*19)}.a-run .hd h1{font-size:calc(var(--u)*25);font-weight:400;line-height:1.1}.a-run .hd h1 small{display:block;font-size:.62em;opacity:.7;margin-top:5px}
.a-run .km{position:absolute;z-index:3;left:calc(var(--u)*18);bottom:calc(var(--u)*92);line-height:.8;font-size:calc(var(--u)*158);letter-spacing:-.05em;color:var(--n);font-variant-numeric:tabular-nums;pointer-events:none}.a-run .km small{font-size:.2em;letter-spacing:0;margin-left:.25em}
.a-run .ds{position:absolute;z-index:3;left:calc(var(--u)*22);right:calc(var(--u)*22);bottom:calc(var(--u)*28);display:flex;gap:calc(var(--u)*26);font-size:calc(var(--u)*24);line-height:1.1;font-variant-numeric:tabular-nums;border-top:2px solid rgba(244,246,238,.24);padding-top:calc(var(--u)*13)}.a-run .ds small{display:block;font-size:.56em;opacity:.62;margin-bottom:3px}.a-run .ds .hint{margin-left:auto;align-self:center;font-size:calc(var(--u)*17);color:var(--n);animation:lkU 1.6s ease-in-out infinite}
.a-run .cp{position:absolute;z-index:4;right:calc(var(--u)*16);top:calc(var(--u)*110);width:calc(var(--u)*226);background:var(--n);color:#0b0c0b;transform:translate(120%,0) rotate(7deg);transition:transform .55s cubic-bezier(.2,1.1,.3,1);text-align:left}.a-run .cp.on{transform:rotate(-3deg)}.a-run .cp.off{transform:translate(0,-160%) rotate(-12deg)}.a-run .cp img{width:100%;aspect-ratio:1.12;object-fit:cover}.a-run .cp span{display:block;padding:calc(var(--u)*11) calc(var(--u)*13) calc(var(--u)*13);font-size:calc(var(--u)*21);line-height:1.2}.a-run .cp small{display:block;font-size:.72em;opacity:.75;margin-top:3px;font-family:"Pretendard Variable",sans-serif;font-weight:600}
.a-run .fi{position:absolute;z-index:4;left:0;right:0;top:calc(var(--u)*86);text-align:center;font-size:calc(var(--u)*42);line-height:1.08;opacity:0;transform:scale(.8);transition:opacity .4s,transform .6s cubic-bezier(.2,1.3,.3,1)}.a-run .fi.on{opacity:1;transform:none}.a-run .fi b{color:var(--n);font-weight:400}
.a-run .bb{background:var(--n);color:#0b0c0b;padding:calc(var(--u)*46) calc(var(--u)*20) calc(var(--u)*40)}.a-run .no{position:relative;display:block;width:100%;background:#fff;border-radius:calc(var(--u)*8);text-align:center;padding:calc(var(--u)*20) calc(var(--u)*16) calc(var(--u)*24);box-shadow:0 calc(var(--u)*18) calc(var(--u)*34) rgba(70,80,0,.34);transform:rotate(-2deg);transition:transform .25s}.a-run .no:active{transform:scale(.97)}.a-run .no::before,.a-run .no::after{content:"";position:absolute;top:calc(var(--u)*12);width:calc(var(--u)*13);height:calc(var(--u)*13);border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#8b8e93 60%,#54575c)}.a-run .no::before{left:calc(var(--u)*14)}.a-run .no::after{right:calc(var(--u)*14)}
.a-run .no small{font-size:calc(var(--u)*22)}.a-run .no b{display:block;font-weight:400;font-size:calc(var(--u)*138);line-height:.98;letter-spacing:-.03em}.a-run .no em{display:block;font-style:normal;background:#0b0c0b;color:var(--n);font-size:calc(var(--u)*24);padding:calc(var(--u)*13);margin-top:calc(var(--u)*8)}.a-run .bb p{text-align:center;font-size:calc(var(--u)*19);margin-top:calc(var(--u)*22)}
.a-run .ph{position:relative}.a-run .ph img{width:100%;aspect-ratio:1/1.05;object-fit:cover}.a-run .ph dl{position:absolute;left:0;right:0;bottom:0;margin:0;padding:calc(var(--u)*80) calc(var(--u)*20) calc(var(--u)*20);background:linear-gradient(0deg,#0b0c0b,transparent);display:grid;grid-template-columns:1fr 1fr;gap:calc(var(--u)*10)}.a-run dt{font-size:calc(var(--u)*15);opacity:.7}.a-run dd{margin:0;font-size:calc(var(--u)*30);line-height:1.1;color:var(--n)}
`)
// 강아지 모양 코스. 달리는 동안에는 모르다가 끝에서 멀리 보면 드러난다
const dogRun=[[42,74],[42,60],[36,54],[26,53],[15,50],[11,44],[14,38],[22,36],[27,31],[28,22],[32,13],[36,21],[42,20],[48,13],[51,23],[52,34],[58,40],[74,41],[84,41],[90,33],[93,22],[98,24],[97,36],[92,47],[93,60],[93,76],[86,76],[85,63],[80,59],[64,60],[56,62],[55,75],[48,75],[47,66]]
// 고르는 코스와 손으로 그린 코스. 0~100 칸 안의 점을 차례로 잇는다
const roads={dog:dogRun,
 heart:[[50,84],[36,72],[22,58],[13,44],[13,29],[22,18],[35,17],[45,25],[50,36],[55,25],[65,17],[78,18],[87,29],[87,44],[78,58],[64,72]],
 star:[[50,8],[56,24],[61,37],[78,38],[95,39],[82,50],[69,60],[74,76],[79,92],[65,83],[50,73],[35,83],[21,92],[26,76],[31,60],[18,50],[5,39],[22,38],[39,37],[44,24]],
 cup:[[18,26],[34,24],[50,24],[66,24],[74,27],[74,36],[86,34],[94,42],[92,55],[82,62],[72,60],[68,73],[58,81],[46,82],[34,81],[24,73],[20,58],[18,42]]}
const drawn=v=>{const a=String(v||'').split(' ').map(p=>p.split(',').map(Number)).filter(p=>p.length===2&&p.every(n=>n>=0&&n<=100));return a.length>5?a.slice(0,80):null}
acts.run=(host,d,S)=>{
 const o=read(d),T=said(d,'run',o),L=o.links.slice(0,3),km=o.set.km?T.km:parseFloat(o.stats.map(s=>s.value).find(v=>/km/i.test(v)))||T.km,form=o.forms[0],own=T.shape==='draw'&&drawn(T.path),road=own||roads[T.shape]||dogRun,ends=T.name||(own?o.name:{heart:'하트런',star:'별별런',cup:'카페런'}[T.shape]||'댕댕런')
 const [nx,ng]={lime:['#d4f522','212,245,34'],pink:['#ff5fa2','255,95,162'],sky:['#4fd8ff','79,216,255'],orange:['#ff8a2b','255,138,43']}[T.tone].map((v,i)=>T.bg?[bright(T.bg),rgb(bright(T.bg)).join()][i]:v);host.style.cssText+=`;--n:${nx};--g:${ng}`
 host.innerHTML=`<section class="rt"><div class="pin"><canvas aria-hidden="true"></canvas><header class="hd"><h1>${esc(o.name)}<small>${esc(o.job)}</small></h1><span class="ck"></span></header>
${L.map((x,i)=>b(x,'cp',`${img(x.photo,x.label)}<span>${esc(x.label)}<small>${esc(x.sub)}</small></span>`)).join('')}<p class="fi">${esc(T.fin)}<br><b>${esc(ends)}</b>${esc(T.end)}</p>
<div class="km"><span>0.0</span><small>km</small></div><div class="ds"><div${T.clock?'':' hidden'}><small>시간</small><span class="tm">00:00</span></div><div${T.clock?'':' hidden'}><small>페이스</small><span class="pc">0'00"</span></div><span class="hint">${esc(T.hint)}</span></div></div></section>
${form?`<section class="bb">${b(form,'no',`<small>${esc(o.name)}</small><b>${String(1000+Math.floor(Math.random()*8999))}</b><em>${esc(form.label)}</em>`)}<p>${esc(form.sub)}</p></section>`:''}
<section class="ph">${img(o.photo,o.name)}<dl>${o.stats.map(s=>`<div><dt>${esc(s.metric)}</dt><dd>${esc(s.value)}</dd></div>`).join('')}</dl></section>`
 const q=s=>host.querySelector(s),sec=q('.rt'),cps=[...host.querySelectorAll('.cp')]
 // 길을 부드럽게 잇고 거리를 잰다
 const P=[];const n=road.length;for(let i=0;i<n;i++){const a=road[(i-1+n)%n],b0=road[i],c=road[(i+1)%n],e=road[(i+2)%n];for(let k=0;k<14;k++){const t=k/14,t2=t*t,t3=t2*t,f=j=>.5*((2*b0[j])+(-a[j]+c[j])*t+(2*a[j]-5*b0[j]+4*c[j]-e[j])*t2+(-a[j]+3*b0[j]-3*c[j]+e[j])*t3);P.push([mix(b0[0]+(c[0]-b0[0])*t,f(0),.7),mix(b0[1]+(c[1]-b0[1])*t,f(1),.7)])}}P.push(P[0])
 const D=[0];for(let i=1;i<P.length;i++)D[i]=D[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);const Z=D.at(-1),at=s=>{let i=1;while(i<D.length-1&&D[i]<s)i++;const k=clamp((s-D[i-1])/(D[i]-D[i-1]||1));return [mix(P[i-1][0],P[i][0],k),mix(P[i-1][1],P[i][1],k),i,k]}
 // 동네 지도: 길과 강
 let rs=11;const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647,streets=[];for(let x=-60;x<170;x+=5.5+rnd()*4)streets.push([x,-60,x+(rnd()-.5)*14,150,rnd()]);for(let y=-60;y<150;y+=5+rnd()*4)streets.push([-60,y,170,y+(rnd()-.5)*16,rnd()])
 const blocks=Array.from({length:210},()=>[rnd()*230-60,rnd()*210-60,1.5+rnd()*3.4,1.5+rnd()*3.4,rnd()])
 let p=0,cam=null,time=0;const draw=()=>{
  const g=ctx,w=g.w,h=g.h;if(!w)return;const s=clamp(p/.8),fin=ease(clamp((p-.8)/.09)),[x,y,i,k]=at(s*Z),ah=at(Math.min(Z,s*Z+3.2)),z0=w/22,z1=w/112,z=Math.exp(mix(Math.log(z0),Math.log(z1),fin)),ang=Math.atan2(ah[1]-y,ah[0]-x)+Math.PI/2
  if(!cam)cam={a:ang};let da=((ang-cam.a+Math.PI*3)%(Math.PI*2))-Math.PI;cam.a+=da*.12;const a=mix(-cam.a,0,fin)+(fin>0?Math.PI*2*Math.round((cam.a)/(Math.PI*2))*0:0),cx=mix(x,54,fin),cy=mix(y,46,fin)
  g.setTransform(g.r,0,0,g.r,0,0);g.fillStyle='#0b0c0b';g.fillRect(0,0,w,h);g.save();g.translate(w/2,h*mix(.5,.44,fin));g.rotate(a);g.scale(z,z);g.translate(-cx,-cy)
  g.fillStyle='#141815';for(const b of blocks){g.globalAlpha=.5+b[4]*.5;g.fillRect(b[0],b[1],b[2],b[3])}g.globalAlpha=1
  g.lineCap='round';for(const l of streets){g.strokeStyle=l[4]>.8?'#2b302b':'#1c201c';g.lineWidth=l[4]>.8?1:.38;g.beginPath();g.moveTo(l[0],l[1]);g.lineTo(l[2],l[3]);g.stroke()}
  g.strokeStyle='#132430';g.lineWidth=15;g.beginPath();g.moveTo(-70,96);g.bezierCurveTo(10,78,60,104,180,84);g.stroke();g.strokeStyle='#1b3341';g.lineWidth=.3;g.stroke()
  g.lineJoin='round';g.strokeStyle=`rgba(${ng},.16)`;g.lineWidth=mix(1.5,1.1,fin);g.beginPath();P.forEach((v,j)=>j?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]));if(s<1&&fin<.01){g.setLineDash([.8,1.6]);g.stroke();g.setLineDash([])}
  g.beginPath();for(let j=0;j<i;j++)j?g.lineTo(P[j][0],P[j][1]):g.moveTo(P[j][0],P[j][1]);g.lineTo(x,y);g.shadowColor=nx;g.shadowBlur=22;g.strokeStyle=nx;g.lineWidth=mix(.95,1.7,fin);g.stroke();g.shadowBlur=0
  const pu=1+Math.sin(time*6)*.18;g.fillStyle=`rgba(${ng},.25)`;g.beginPath();g.arc(x,y,mix(1.7,2.6,fin)*pu,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x,y,mix(.75,1.3,fin),0,7);g.fill();if(fin>.5&&road===dogRun){g.fillStyle=nx;g.beginPath();g.arc(24,41.500,1.3,0,7);g.fill()}g.restore()
  const v=s*km;q('.km span').textContent=v.toFixed(v>=km?0:1);const sec1=Math.round(v*372);q('.tm').textContent=String(sec1/60|0).padStart(2,'0')+':'+String(sec1%60).padStart(2,'0');q('.pc').textContent=v?`6'${String(12-(s*9|0)).padStart(2,'0')}"`:`0'00"`
  q('.hint').style.display=p>.02?'none':'';q('.fi').classList.toggle('on',fin>.7);cps.forEach((c,j)=>{const a0=.12+j*.225;c.classList.toggle('on',p>a0&&p<a0+.165);c.classList.toggle('off',p>=a0+.165)})}
 const cv=q('.pin canvas'),ctx=cv.getContext('2d');S.size(()=>{const r=Math.min(2,devicePixelRatio||1);cv.width=cv.offsetWidth*r;cv.height=cv.offsetHeight*r;ctx.r=r;ctx.w=cv.offsetWidth;ctx.h=cv.offsetHeight;draw()})
 S.scroll(()=>{p=S.pass(sec)});S.loop((dt,t)=>{time=t;if(p<1)draw()})
 const ck=()=>{q('.ck').textContent=(o.stats.find(s=>/요일|날/.test(s.metric))?.value||'')+' '+(o.stats.find(s=>/출발|시작/.test(s.metric))?.value||'')};ck()
}

/* ───── 떠먹기 ───── */
css.push(`
.a-scoop{background:var(--c0);color:var(--c2);font-family:Jua,"Pretendard Variable",sans-serif;font-synthesis:none}
.a-scoop .cup{position:relative;height:var(--h);overflow:hidden;background:radial-gradient(90% 60% at 50% 48%,var(--c1),var(--c0) 70%)}
.a-scoop .un{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:calc(var(--u)*30) calc(var(--u)*20)}
.a-scoop .un .ph{width:calc(var(--u)*330);height:calc(var(--u)*380);object-fit:contain;filter:drop-shadow(0 26px 30px rgba(40,0,14,.5));animation:scB 5s ease-in-out infinite}@keyframes scB{50%{transform:translateY(-10px) rotate(1.500deg)}}
.a-scoop .nm{position:absolute;z-index:2;top:calc(var(--u)*54);left:0;right:0;text-align:center;font-weight:400;line-height:1.1;font-size:calc(var(--u)*54);color:var(--c0);text-shadow:0 2px 0 rgba(255,255,255,.35);pointer-events:none;transition:opacity .5s}.a-scoop .open .nm{opacity:0}.a-scoop .dkk .nm{color:#fff6ec;text-shadow:0 2px 10px rgba(0,0,0,.3)}.a-scoop .un .sq{width:calc(var(--u)*300);height:calc(var(--u)*340);object-fit:cover;border-radius:calc(var(--u)*40)}
.a-scoop .un h2{font-size:calc(var(--u)*42);font-weight:400;line-height:1.14;text-align:center;text-wrap:balance;margin-top:calc(var(--u)*16)}
.a-scoop canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:none;filter:drop-shadow(0 7px 9px rgba(50,0,18,.45));transition:opacity .9s,transform 1s}.a-scoop .open canvas{opacity:0;transform:scale(1.12);pointer-events:none}
.a-scoop .lg{position:absolute;z-index:2;left:50%;top:calc(var(--u)*56);width:calc(var(--u)*300);height:calc(var(--u)*140);margin-left:calc(var(--u)*-150);background:var(--c0);-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat;pointer-events:none;transition:opacity .5s}.a-scoop .open .lg{opacity:0}
.a-scoop svg.sp{height:auto;position:absolute;z-index:3;left:0;top:0;width:calc(var(--u)*92);pointer-events:none;transform:translate(-30%,-18%);filter:drop-shadow(0 12px 10px rgba(60,0,20,.4))}.a-scoop .open .sp{opacity:0;transition:opacity .3s}
.a-scoop .ga{position:absolute;z-index:4;left:calc(var(--u)*20);right:calc(var(--u)*20);bottom:calc(var(--u)*24);display:flex;justify-content:space-between;align-items:center;background:var(--c0);border-radius:40px;padding:calc(var(--u)*13) calc(var(--u)*14) calc(var(--u)*13) calc(var(--u)*22);font-size:calc(var(--u)*20)}.a-scoop .ga button{background:var(--c2);color:var(--c0);border-radius:30px;padding:calc(var(--u)*9) calc(var(--u)*17);font-size:calc(var(--u)*17)}
.a-scoop .mn{background:var(--c2);color:var(--c0);padding:calc(var(--u)*50) calc(var(--u)*22) calc(var(--u)*56);border-radius:calc(var(--u)*50) calc(var(--u)*50) 0 0;margin-top:calc(var(--u)*-10);position:relative}.a-scoop .mn h2{font-size:calc(var(--u)*46);font-weight:400;line-height:1.1}.a-scoop .mn li{list-style:none;display:flex;justify-content:space-between;font-size:calc(var(--u)*25);padding:calc(var(--u)*12) 0;border-bottom:3px solid rgba(109,12,46,.16)}.a-scoop .mn ul{margin-top:calc(var(--u)*14)}
.a-scoop .ls{padding:calc(var(--u)*44) calc(var(--u)*20) 0;display:grid;gap:calc(var(--u)*16)}.a-scoop .ls button{position:relative;overflow:hidden;border-radius:calc(var(--u)*36);width:100%}.a-scoop .ls img{width:100%;aspect-ratio:16/10;object-fit:cover}.a-scoop .ls span{position:absolute;left:calc(var(--u)*14);bottom:calc(var(--u)*14);background:var(--c2);color:var(--c0);border-radius:30px;padding:calc(var(--u)*9) calc(var(--u)*18);font-size:calc(var(--u)*20)}
`)
const spoon='<svg class="sp" viewBox="0 0 92 190" aria-hidden="true"><defs><linearGradient id="spG" x1="0" x2="1"><stop offset="0" stop-color="#9aa0a8"/><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#8d939b"/></linearGradient></defs><g transform="rotate(-24 46 60)"><path d="M41 74c-1 34-3 76-1 104 1 9 11 9 12 0 2-28 0-70-1-104z" fill="url(#spG)"/><ellipse cx="46" cy="42" rx="25" ry="36" fill="url(#spG)"/><ellipse cx="46" cy="42" rx="19" ry="29" fill="#c9ced5"/><ellipse cx="41" cy="34" rx="8" ry="15" fill="#fff" opacity=".8"/></g></svg>'
acts.scoop=(host,d,S)=>{
 const o=read(d),T=said(d,'scoop',o),logo=o.logo,cut=T.cut||o.photo,tex='/assets/acts/t-yogurt.webp',tint={choco:'#7d4a2c',matcha:'#c3dc7c',straw:'#ff8fae'}[T.tex],[c0,c1,c2]={cherry:['#6d0c2e','#a31c4b','#ffc3d6'],forest:['#0f3b2a','#1f6b4b','#d5efcf'],cocoa:['#3a1d10','#6d3b20','#f6dfc4'],sky:['#0f3a66','#2a72b8','#cfe7fb']}[T.tone].map((v,i)=>T.bg?[T.bg,lift(T.bg,.2),pale(T.bg)?sink(T.bg,.82):lift(T.bg,.86)][i]:v),msg=T.msg||o.texts[0]||o.job
 host.style.cssText+=`;--c0:${c0};--c1:${c1};--c2:${c2}`
 host.innerHTML=`<section class="cup${T.tex==='choco'?' dkk':''}"><div class="un">${img(cut,o.name,T.cut?'ph':'ph sq')}<h2>${esc(msg)}</h2></div><canvas></canvas>${logo?`<h1 class="lg" role="img" aria-label="${esc(o.name)}" style="--m:url('${esc(logo)}')"></h1>`:`<h1 class="nm">${esc(o.name)}</h1>`}${spoon}<div class="ga"><span aria-live="polite">${esc(T.say)}</span><button type="button">${o.menu.length?'메뉴':'더 보기'} ↓</button></div></section>
<section class="mn"${o.menu.length?'':' hidden'}><h2>${esc(o.menu[0]?.title||'메뉴')}</h2><ul>${(o.menu[0]?.rows||[]).map(r=>`<li>${esc(r.label)}<b style="font-weight:400">${won(r.price)}</b></li>`).join('')}</ul></section><section class="ls">${o.links.map(x=>b(x,'',`${img(x.photo,x.label)}<span>${esc(x.label)}</span>`)).join('')}</section>`
 const q=s=>host.querySelector(s),c=q('canvas'),cup=q('.cup'),sp=q('.sp'),say=q('.ga span');let g,w,h,ready=false,last=null,eaten=0,open=false,idle=0,cells=new Set()
 load(tex).then(t=>{if(!t)return;S.size(()=>{if(open)return;const r=Math.min(1.6,devicePixelRatio||1);w=c.offsetWidth;h=c.offsetHeight;c.width=w*r;c.height=h*r;g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);const k=Math.max(w/t.width,h/t.height);g.drawImage(t,(w-t.width*k)/2,(h-t.height*k)/2,t.width*k,t.height*k);if(tint){for(const [m,f] of [['saturation','#808080'],['multiply',tint],['screen','#1a120c']]){g.globalCompositeOperation=m;g.fillStyle=f;g.fillRect(0,0,w,h)}g.globalCompositeOperation='source-over'}cells.clear();ready=true})})
 const R=()=>42*S.w/390
 const bite=(x,y)=>{const a=last||[x,y],r=R(),len=Math.hypot(x-a[0],y-a[1]),line=(wd,dx,dy,col,op)=>{g.globalCompositeOperation=op;g.strokeStyle=col;g.lineWidth=wd;g.lineCap='round';g.beginPath();g.moveTo(a[0]+dx,a[1]+dy);g.lineTo(x+dx+.01,y+dy);g.stroke()}
  line(r*2+15,3,4,tint?'rgba(0,0,0,.14)':'rgba(196,82,120,.16)','source-atop');line(r*2+11,-2,-3,'rgba(255,248,246,.3)','source-atop');line(r*2,0,0,'#000','destination-out')
  for(let i=0;i<=len;i+=r/2){const px=mix(a[0],x,len?i/len:0),py=mix(a[1],y,len?i/len:0);for(let u=-r;u<=r;u+=20)for(let v=-r;v<=r;v+=20)if(u*u+v*v<r*r){const X=(px+u)/20|0,Y=(py+v)/20|0;if(X>=0&&Y>=0&&X<w/20&&Y<h/20)cells.add(X+','+Y)}}
  last=[x,y];eaten=cells.size/(Math.ceil(w/20)*Math.ceil(h/20));say.textContent=eaten<.06?T.say:eaten<.3?'오, 한 번 더!':eaten<.5?'한 번만 더!':'거의 다 먹었어요';if(eaten>.55&&!open){open=true;cup.classList.add('open');say.textContent=T.done;S.buzz([30,40,60])}}
 const mv=(x,y)=>{sp.style.left=x+'px';sp.style.top=y+'px'};let down=false
 S.on2(c,'pointerdown',e=>{if(!ready)return;down=true;idle=-1;last=null;const p=S.at(e,c);mv(...p);bite(...p);S.buzz(8)});S.on2(c,'pointermove',e=>{const p=S.at(e,c);idle=-1;mv(...p);if(down&&ready)bite(...p)});S.on2(window,'pointerup',()=>{down=false;last=null})
 q('.ga button').onclick=()=>S.sc.scrollTo({top:S.top(q(o.menu.length?'.mn':'.ls'))-20,behavior:'smooth'})
 logoed(host,logo);if(q('.un img'))peel(q('.un img'),()=>q('.un img').classList.add('sq'),()=>q('.un img').classList.remove('sq'))
 // 만지기 전에는 숟가락이 먼저 한 번 떠 보인다
 S.loop(dt=>{if(idle<0||!ready||open)return;idle+=dt;const t=idle-.6;if(t<0){mv(w*.3,h*.5);return}if(t<1.5){const k=ease(t/1.5),x=mix(w*.24,w*.74,k),y=h*.5+Math.sin(k*3.1)*h*.07;mv(x,y);bite(x,y)}else{last=null;mv(w*.7,h*.56+Math.sin(idle*2.4)*8)}})
}

/* ───── 냉장고 ───── */
css.push(`
.a-fridge{--y:#f7d95c;--b:#0c2c8c;background:#e9c640;color:var(--b);font-family:Jua,"Pretendard Variable",sans-serif;font-synthesis:none}
.a-fridge .fr{position:relative;height:var(--h);overflow:hidden;perspective:1500px;background:#dfeaf2}
.a-fridge .ins{position:absolute;inset:0;background:linear-gradient(90deg,rgba(120,150,175,.42),transparent 12% 88%,rgba(120,150,175,.42)),linear-gradient(180deg,#fff,#eef6fb 40%,#dce8f0);padding:calc(var(--u)*20) calc(var(--u)*20) 0;display:grid;grid-template-rows:1.12fr 1.12fr .82fr}
.a-fridge .ins::before{content:"";position:absolute;left:18%;right:18%;top:0;height:calc(var(--u)*9);border-radius:0 0 10px 10px;background:#fff;box-shadow:0 0 calc(var(--u)*70) calc(var(--u)*34) #fff}
.a-fridge .sf{position:relative;display:flex;align-items:flex-end;justify-content:center;padding:0 calc(var(--u)*6) calc(var(--u)*13)}.a-fridge .sf::after{content:"";position:absolute;left:calc(var(--u)*-20);right:calc(var(--u)*-20);bottom:0;height:calc(var(--u)*13);background:linear-gradient(180deg,rgba(190,220,236,.95),rgba(255,255,255,.75) 35%,rgba(150,186,206,.7));box-shadow:0 10px 16px rgba(80,110,135,.2)}
.a-fridge .gd{position:relative;display:flex;align-items:flex-end;gap:calc(var(--u)*12);width:100%;transition:transform .25s}.a-fridge .gd:active{transform:scale(.97)}.a-fridge .gd:nth-child(1) .im{order:0}.a-fridge .sf:nth-child(even) .gd{flex-direction:row-reverse}
.a-fridge .im{flex:0 0 52%;display:block;filter:drop-shadow(0 6px 6px rgba(40,60,90,.3))}.a-fridge .im img{width:100%;max-height:calc(var(--h)*.27);object-fit:contain;object-position:50% 100%}.a-fridge .sf:nth-child(3) .im{flex-basis:44%}
.a-fridge .tg{flex:1;padding-bottom:calc(var(--u)*16);font-size:calc(var(--u)*23);line-height:1.18}.a-fridge .tg small{display:block;font-size:calc(var(--u)*15);opacity:.72;line-height:1.35;margin-top:5px}.a-fridge .tg b{display:inline-block;margin-top:calc(var(--u)*9);font-weight:400;background:var(--b);color:var(--y);border-radius:30px;padding:calc(var(--u)*6) calc(var(--u)*15);font-size:calc(var(--u)*19)}
.a-fridge .dr{position:absolute;inset:0;transform-origin:0 50%;transform-style:preserve-3d;transform:rotateY(calc(var(--o,0)*-104deg));will-change:transform;cursor:pointer}
.a-fridge .dr>div{position:absolute;inset:0;backface-visibility:hidden}.a-fridge .fc{background:linear-gradient(100deg,rgba(255,255,255,.5),rgba(255,255,255,0) 16%),radial-gradient(120% 70% at 26% 12%,var(--k3),transparent),linear-gradient(90deg,var(--k0),var(--k1) 82%,var(--k2));color:var(--k4);box-shadow:inset calc(var(--u)*-10) 0 calc(var(--u)*18) rgba(40,30,0,.2)}
.a-fridge .bk{transform:rotateY(180deg);background:linear-gradient(90deg,#f4f8fa,#dfe9ef);box-shadow:inset 0 0 0 calc(var(--u)*14) #fbfdfe,inset 0 0 40px calc(var(--u)*14) rgba(120,150,175,.3)}
.a-fridge .im.sq{filter:none}.a-fridge .im.sq img{aspect-ratio:1;object-fit:cover;border-radius:calc(var(--u)*18);box-shadow:0 8px 14px rgba(40,60,90,.28)}
.a-fridge .hn{position:absolute;right:calc(var(--u)*16);top:39%;width:calc(var(--u)*25);height:calc(var(--u)*196);border-radius:20px;background:linear-gradient(90deg,#8f959d,#fff 34%,#c9cdd3 60%,#7f858d);box-shadow:calc(var(--u)*-7) calc(var(--u)*11) calc(var(--u)*13) rgba(110,80,0,.4)}
.a-fridge .hn+span{position:absolute;right:calc(var(--u)*50);top:calc(39% + var(--u)*14);font-size:calc(var(--u)*19);animation:frH 1.2s ease-in-out infinite}@keyframes frH{50%{transform:translateX(-9px)}}
.a-fridge .lg{position:absolute;left:calc(var(--u)*34);top:calc(var(--u)*54);width:calc(var(--u)*206);height:calc(var(--u)*206);background:var(--k4);-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat}.a-fridge .lgs{position:absolute;inset:0;filter:drop-shadow(0 2px 1px rgba(120,90,0,.5)) drop-shadow(0 9px 8px rgba(120,90,0,.3));pointer-events:none}
.a-fridge .nt{position:absolute;width:calc(var(--u)*146);touch-action:none;cursor:grab;color:#26304a;font-family:"Nanum Pen Script",Jua,cursive;font-size:calc(var(--u)*27);line-height:1.05;padding:calc(var(--u)*26) calc(var(--u)*13) calc(var(--u)*13);background:#fffdf4;box-shadow:0 1px 1px rgba(110,80,0,.3),0 13px 15px rgba(110,80,0,.24);transition:box-shadow .2s}.a-fridge .nt img{width:100%;aspect-ratio:1.24;object-fit:cover;margin-bottom:calc(var(--u)*8)}.a-fridge .nt::before{content:"";position:absolute;left:50%;top:calc(var(--u)*-9);width:calc(var(--u)*27);height:calc(var(--u)*27);margin-left:calc(var(--u)*-13);border-radius:50%;background:radial-gradient(circle at 34% 28%,#fff 0 8%,var(--g,#ff6b57) 30%,color-mix(in srgb,var(--g,#ff6b57) 66%,#000));box-shadow:0 5px 5px rgba(80,50,0,.4)}
.a-fridge .fog{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(70% 34% at 60% 96%,#fff,rgba(255,255,255,0)),radial-gradient(60% 30% at 26% 70%,rgba(255,255,255,.95),rgba(255,255,255,0)),radial-gradient(50% 26% at 78% 44%,rgba(255,255,255,.85),rgba(255,255,255,0))}.a-fridge .fog.on{animation:frF 2.6s ease-out}@keyframes frF{0%{opacity:0;transform:none}18%{opacity:1}100%{opacity:0;transform:translateY(80px) scale(1.4)}}
.a-fridge .cl{position:absolute;z-index:3;right:calc(var(--u)*18);top:calc(var(--u)*20);transform:translateY(-200%);background:var(--b);color:var(--y);border-radius:40px;padding:calc(var(--u)*12) calc(var(--u)*24);font-size:calc(var(--u)*18);transition:transform .5s;white-space:nowrap}.a-fridge .open .cl{transform:none}
`)
acts.fridge=(host,d,S)=>{
 const o=read(d),T=said(d,'fridge',o),logo=o.logo,G=shelf(o),[k0,k1,k2,k3,k4]={yellow:['#f9dd66','#f3cf45','#dcb52e','#ffeb93','#0c2c8c'],mint:['#bfe8d6','#97d3ba','#74b79c','#e3fbf0','#0d4a39'],red:['#e0453f','#c4302b','#9c1f1c','#ff8f84','#fff1dc'],cream:['#f6eedd','#e9dcc3','#cdbd9e','#ffffff','#4a3420'],navy:['#2b437f','#1f3264','#142347','#5b78bd','#f7e6b0']}[T.tone].map((v,i)=>T.bg?[T.bg,sink(T.bg,.08),sink(T.bg,.24),lift(T.bg,.42),pale(T.bg)?sink(T.bg,.78):'#fff6e0'][i]:v),pos=[[7,45,-4,'#ff6b57'],[46,64,4,'#2f8f5b'],[10,81,3,'#0c2c8c']]
 host.innerHTML=`<section class="fr"><div class="ins">${G.slice(0,3).map(x=>`<div class="sf">${b(x,'gd',`<span class="im">${img(x.photo,x.label)}</span><span class="tg">${esc(x.label)}<small>${esc(x.sub)}</small>${x.price?`<b>${won(x.price)}</b>`:''}</span>`)}</div>`).join('')}</div><div class="fog"></div>
<div class="dr"><div class="bk"></div><div class="fc"><div class="lgs">${logo?`<h1 class="lg" role="img" aria-label="${esc(o.name)}" style="--m:url('${esc(logo)}')"></h1>`:`<h1 style="position:absolute;left:34px;top:60px;font-size:60px">${esc(o.name)}</h1>`}</div>${o.links.slice(0,3).map((x,i)=>`<button type="button" class="nt" data-go="${x.id}|${x.i}" style="left:${pos[i][0]}%;top:${pos[i][1]-4}%;rotate:${pos[i][2]}deg;--g:${pos[i][3]}">${i===0?img(x.photo):''}${esc(x.label)}</button>`).join('')}<div class="hn"></div><span>${esc(T.say)}</span></div></div><button type="button" class="cl">문 닫기</button></section>`
 window.GP_ME_LOOK?.fontCSS?.('pen');logoed(host,logo);host.querySelectorAll('.im img').forEach(n=>peel(n,()=>n.parentElement.classList.add('sq')));host.style.cssText+=`;--k0:${k0};--k1:${k1};--k2:${k2};--k3:${k3};--k4:${k4}`
 const q=s=>host.querySelector(s),dr=q('.dr'),fr=q('.fr');let o0=0,v=0,to=0,drag=null,moved=false
 const set=t=>{if(t!==to&&t){q('.fog').classList.remove('on');void q('.fog').offsetWidth;q('.fog').classList.add('on')}to=t;fr.classList.toggle('open',!!t);dr.style.pointerEvents=t?'none':'';S.buzz(18)}
 S.loop(dt=>{if(drag)return;v+=(to-o0)*(to?42:80)*dt;v*=Math.pow(.002,dt);if(Math.abs(to-o0)+Math.abs(v)<.0004)return;o0+=v*dt*2.4;if(o0<0){o0=0;v=-v*.24}dr.style.setProperty('--o',o0.toFixed(4))})
 S.on2(dr,'pointerdown',e=>{if(e.target.closest('.nt'))return;drag={x:e.clientX,o:o0,m:0}});S.on2(window,'pointermove',e=>{if(!drag)return;const k=(drag.x-e.clientX)/(S.w*.8);drag.m=Math.max(drag.m,Math.abs(k));if(drag.m>.03){o0=clamp(drag.o+k,0,1.04);dr.style.setProperty('--o',o0)}});S.on2(window,'pointerup',()=>{if(!drag)return;const m=drag.m;drag=null;set(m<.03||o0>.22?1:0)})
 q('.cl').onclick=()=>set(0)
 host.querySelectorAll('.nt').forEach(n=>{let a=null;S.on2(n,'pointerdown',e=>{a={x:e.clientX,y:e.clientY,l:n.offsetLeft,t:n.offsetTop,m:0};n.setPointerCapture?.(e.pointerId);n.style.zIndex=9;e.stopPropagation()});S.on2(n,'pointermove',e=>{if(!a)return;const x=e.clientX-a.x,y=e.clientY-a.y;a.m=Math.max(a.m,Math.hypot(x,y));n.style.left=a.l+x+'px';n.style.top=a.t+y+'px'});S.on2(n,'pointerup',()=>{n.dataset.m=a?.m>7?1:'';a=null});n.addEventListener('click',e=>{if(n.dataset.m)e.stopPropagation()},true)})
 return {play:()=>set(1),back:()=>set(0)}
}

/* ───── 촛불 ───── */
css.push(`
.a-candle{--g:#ecd3a4;background:#090404;color:var(--g);font-family:"Song Myung","Nanum Myeongjo",serif;font-synthesis:none}
.a-candle .rm{position:relative;overflow:clip}
.a-candle .pc{position:relative;height:calc(var(--h)*.92);overflow:hidden}.a-candle .pc img{width:100%;height:100%;object-fit:cover;filter:brightness(1.25) saturate(1.08)}.a-candle .pc::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#090404,rgba(9,4,4,0) 22% 76%,#090404)}
.a-candle .pc p{position:absolute;z-index:1;left:0;right:0;bottom:calc(var(--u)*76);text-align:center;font-size:calc(var(--u)*31);line-height:1.4}.a-candle .pc h1{position:absolute;z-index:1;left:0;right:0;bottom:calc(var(--u)*120);text-align:center;font-size:calc(var(--u)*76);font-weight:400;line-height:1.1}.a-candle .pc h1+p{font-size:calc(var(--u)*20)}
.a-candle .mn{padding:calc(var(--u)*90) calc(var(--u)*34);text-align:center}.a-candle .mn h2{font-size:calc(var(--u)*34);font-weight:400}.a-candle .mn li{list-style:none;font-size:calc(var(--u)*28);line-height:1.3;margin-top:calc(var(--u)*30)}.a-candle .mn li small{display:block;font-size:.66em;opacity:.8;margin-top:4px}
.a-candle canvas{position:sticky;display:block;top:0;width:100%;height:var(--h);margin-top:calc(var(--h)*-1);pointer-events:none;z-index:3}.a-candle .hold{position:absolute;inset:0;z-index:2;pointer-events:none}.a-candle .hold canvas{margin:0}
.a-candle .cn{position:absolute;z-index:4;left:var(--x);bottom:var(--y);width:calc(var(--u)*72);height:calc(var(--u)*130);margin-left:calc(var(--u)*-36)}
.a-candle .cn::before{content:"";position:absolute;left:50%;bottom:0;width:calc(var(--u)*30);height:calc(var(--u)*74);margin-left:calc(var(--u)*-15);border-radius:calc(var(--u)*6) calc(var(--u)*6) 3px 3px;background:linear-gradient(90deg,#4a3828,#8a6e50 40%,#4d3a29);opacity:.5;transition:opacity .6s,background .6s}.a-candle .cn.on::before{opacity:1;background:linear-gradient(180deg,#fff0c4,#f0c987 30%,#a87b49),#c99a5f}
.a-candle .cn::after{content:"";position:absolute;left:50%;bottom:calc(var(--u)*74);width:2px;height:calc(var(--u)*9);background:#b8a184;margin-left:-1px}.a-candle .cn i{position:absolute;left:50%;bottom:calc(var(--u)*80);width:calc(var(--u)*17);height:calc(var(--u)*40);margin-left:calc(var(--u)*-8.500);border-radius:50% 50% 46% 46%/72% 72% 30% 30%;background:radial-gradient(60% 50% at 50% 78%,#fff,#ffe08a 50%,#ff9a2e 86%,rgba(255,120,20,0));opacity:0;transform-origin:50% 100%;animation:cdF .32s infinite alternate}.a-candle .cn.on i{opacity:1}@keyframes cdF{to{transform:scale(.9,1.1) rotate(2deg)}}
.a-candle .cn span{position:absolute;left:50%;bottom:calc(var(--u)*-32);transform:translateX(-50%);white-space:nowrap;font-size:calc(var(--u)*17);opacity:.95}.a-candle .cn.on span{opacity:0}
.a-candle .hn{position:absolute;z-index:4;left:0;right:0;top:calc(var(--u)*50);text-align:center;font-size:calc(var(--u)*20);transition:opacity .6s;pointer-events:none}
.a-candle .en{position:relative;z-index:5;text-align:center;padding:calc(var(--u)*30) calc(var(--u)*30) 0}.a-candle .en button{border:1px solid var(--g);padding:calc(var(--u)*20) calc(var(--u)*34);font-size:calc(var(--u)*23);width:100%;text-align:center;transition:background .3s,color .3s}.a-candle .en button:hover{background:var(--g);color:#1a0a08}.a-candle .en p{margin-top:calc(var(--u)*22);font-size:calc(var(--u)*17);line-height:1.8;opacity:.85}
`)
acts.candle=(host,d,S)=>{
 const o=read(d),T=said(d,'candle',o),G=pics(o),form=o.forms[0]
 host.innerHTML=`<div class="rm"><section class="pc">${img(G[1]||G[0],o.name)}<h1>${esc(o.name)}</h1><p>${esc(o.job)}</p></section>
<section class="pc">${img(G[0])}</section><section class="mn">${o.menu.length?'':`<h2>${esc(o.texts[0]||o.job)}</h2>`}<h2>${esc(o.menu[0]?.title||'')}</h2><ul style="margin:0;padding:0">${(o.menu[0]?.rows||[]).map(r=>`<li>${esc(r.label)}<small>${won(r.price)}</small></li>`).join('')}</ul></section><section class="pc">${img(G[2]||G[0])}<p class="al"></p></section>
<div class="hold"><canvas></canvas></div></div><p class="hn">${esc(T.say)}</p>
<section class="en">${form?b(form,'',esc(form.label)):''}<p>${esc(form?.sub||'')}<br>${o.hours[0]?esc(o.hours[0].day+' '+o.hours[0].open+'~'+o.hours[0].close):''}<br>${esc(o.place?.address||'')}</p></section>`
 const q=s=>host.querySelector(s),rm=q('.rm'),c=q('.hold canvas'),g=c.getContext('2d')
 // 켤 수 있는 초: 켜 두면 그 자리는 계속 밝다
 const spots=[[.5,.86],[.22,1.62],[.78,2.1],[.84,3.1]].map(([x,y],i)=>{const n=document.createElement('button');n.type='button';n.className='cn';n.innerHTML='<i></i><span>'+(i?'':esc(T.tip))+'</span>';n.setAttribute('aria-label','초 켜기');rm.append(n);return {n,x,y,v:0,on:false,i}})
 const place=()=>{const H=rm.offsetHeight,secs=[...rm.querySelectorAll('section')];const a=[secs[0].offsetHeight*.985,secs[1].offsetTop+secs[1].offsetHeight*.9,secs[2].offsetTop+secs[2].offsetHeight*.98,secs[3].offsetTop+secs[3].offsetHeight*.93];spots.forEach((s,i)=>{s.py=a[i]-90*S.w/390;s.n.style.setProperty('--x',s.x*100+'%');s.n.style.setProperty('--y',H-a[i]-4+'px')})}
 let P={x:.5,y:.36,tx:.5,ty:.36,r:0},idle=0,w=0,h=0,sc=1
 S.size(()=>{sc=.5;w=c.offsetWidth;h=c.offsetHeight;c.width=w*sc;c.height=h*sc;place()});setTimeout(place,600)
 spots.forEach(s=>s.n.onclick=()=>{s.on=!s.on;s.n.classList.toggle('on',s.on);S.buzz(14);const n=spots.filter(z=>!z.on).length;q('.al').textContent=n?n+'개 더 켜면 다 보여요':T.done})
 S.on2(host,'pointermove',e=>{const r=S.win?{top:0,left:host.getBoundingClientRect().left,width:S.w,height:S.h}:S.sc.getBoundingClientRect();P.tx=(e.clientX-r.left)/r.width;P.ty=(e.clientY-r.top)/r.height;idle=-1;q('.hn').style.opacity=0},{passive:true});S.on2(host,'pointerdown',e=>{const r=S.win?{top:0,left:host.getBoundingClientRect().left,width:S.w,height:S.h}:S.sc.getBoundingClientRect();P.tx=(e.clientX-r.left)/r.width;P.ty=(e.clientY-r.top)/r.height;idle=-1;q('.hn').style.opacity=0})
 S.loop((dt,t)=>{
  if(idle>=0){idle+=dt;P.tx=.5+Math.sin(t*.8)*.3;P.ty=.42+Math.sin(t*1.3)*.2}
  P.x+=(P.tx-P.x)*Math.min(1,dt*7);P.y+=(P.ty-P.y)*Math.min(1,dt*7);const fl=1+Math.sin(t*13)*.022+Math.sin(t*7.3)*.03,W=w*sc,H=h*sc,top=S.top(rm),off=clamp(S.y-top,0,Math.max(0,rm.offsetHeight-h))
  g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);g.fillStyle='rgba(9,4,4,.965)';g.fillRect(0,0,W,H);g.globalCompositeOperation='destination-out'
  const hole=(x,y,r,a)=>{const k=g.createRadialGradient(x,y,0,x,y,r);k.addColorStop(0,`rgba(0,0,0,${a})`);k.addColorStop(.35,`rgba(0,0,0,${a*.8})`);k.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=k;g.fillRect(x-r,y-r,r*2,r*2)}
  hole(P.x*W,P.y*H,W*.54*fl,1);for(const s of spots){s.v+=((s.on?1:0)-s.v)*Math.min(1,dt*2.4);if(s.v>.01)hole(s.x*W,(s.py-off)*sc,W*(.5+s.v*.72)*fl,s.v)}
  g.globalCompositeOperation='source-over';const glow=(x,y,r,a)=>{const k=g.createRadialGradient(x,y,0,x,y,r);k.addColorStop(0,`rgba(255,196,96,${a})`);k.addColorStop(1,'rgba(255,140,40,0)');g.fillStyle=k;g.fillRect(x-r,y-r,r*2,r*2)}
  glow(P.x*W,P.y*H,W*.32*fl,.3);glow(P.x*W,P.y*H,W*.05,.95);for(const s of spots)if(s.v>.01)glow(s.x*W,(s.py-off)*sc,W*.4*fl,.3*s.v)
 })
 return {play:()=>spots[0].n.click()}
}

/* ───── 격파 ───── */
css.push(`
.a-smash{--r:#c4161c;background:#14110f;color:#fff;font-family:"Do Hyeon","Pretendard Variable",sans-serif;font-synthesis:none}
.a-smash .dj{position:relative;height:var(--h);overflow:hidden;touch-action:manipulation;user-select:none;cursor:pointer}
.a-smash .bg{position:absolute;inset:0;background-size:cover;background-position:50% 30%;filter:blur(5px) brightness(.5);transform:scale(1.08)}.a-smash .dj::after{content:"";position:absolute;inset:0;background:radial-gradient(75% 55% at 50% 48%,rgba(20,14,10,0),rgba(12,8,6,.82));pointer-events:none}
.a-smash .hd{position:absolute;z-index:5;left:calc(var(--u)*22);right:calc(var(--u)*22);top:calc(var(--u)*30);display:flex;justify-content:space-between;align-items:flex-start;font-size:calc(var(--u)*18);pointer-events:none}.a-smash .hd h1{font-size:calc(var(--u)*30);font-weight:400;line-height:1.1}.a-smash .hd small{display:block;font-size:.6em;opacity:.8;margin-top:5px}
.a-smash .bd{position:absolute;z-index:2;left:50%;top:50%;width:calc(var(--u)*334);height:calc(var(--u)*226);margin:calc(var(--u)*-128) 0 0 calc(var(--u)*-167)}.a-smash .bd .pl{position:absolute;inset:0;filter:drop-shadow(0 26px 24px rgba(0,0,0,.55))}.a-smash .pl i{position:absolute;inset:0;background-size:cover;will-change:transform}.a-smash .pl i::after{content:attr(data-t);position:absolute;inset:0;display:grid;place-items:center;font:400 calc(var(--u)*112)/1 "Nanum Brush Script","Do Hyeon",cursive;color:rgba(40,18,6,.86);font-style:normal}
.a-smash .bel[hidden]{display:none}.a-smash .pl i{filter:var(--sk,none)}.a-smash .stk{position:absolute;inset:0}.a-smash .stk b{position:absolute;inset:0;background-size:cover;filter:brightness(.8)}
.a-smash svg.ck{position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none;overflow:visible}.a-smash .ck path{fill:none;stroke:#2a1206;stroke-width:3;stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1}.a-smash .ck.h1 path:nth-child(-n+2),.a-smash .ck.h2 path{stroke-dashoffset:0;transition:stroke-dashoffset .12s}
.a-smash .shake{animation:smS .3s}@keyframes smS{0%{transform:translate(0,0)}20%{transform:translate(-13px,9px) rotate(-1.200deg)}45%{transform:translate(11px,-7px) rotate(1deg)}70%{transform:translate(-6px,4px)}}
.a-smash canvas{position:absolute;inset:0;z-index:4;width:100%;height:100%;pointer-events:none}
.a-smash .hit{position:absolute;z-index:4;width:calc(var(--u)*170);height:calc(var(--u)*170);margin:calc(var(--u)*-85);pointer-events:none;background:conic-gradient(#fff 0 4%,transparent 0 9%,#fff 0 12%,transparent 0 20%,#fff 0 25%,transparent 0 33%,#fff 0 36%,transparent 0 46%,#fff 0 51%,transparent 0 58%,#fff 0 62%,transparent 0 71%,#fff 0 75%,transparent 0 84%,#fff 0 88%,transparent 0);-webkit-mask:radial-gradient(circle,transparent 24%,#000 26%,transparent 70%);mask:radial-gradient(circle,transparent 24%,#000 26%,transparent 70%);animation:smH .26s ease-out forwards}@keyframes smH{from{transform:scale(.3) rotate(0)}to{transform:scale(1.25) rotate(14deg);opacity:0}}
.a-smash .bt{position:absolute;z-index:5;left:0;right:0;bottom:calc(var(--u)*30);padding:0 calc(var(--u)*22);text-align:center;pointer-events:none}.a-smash .bt p{font-size:calc(var(--u)*24);line-height:1.25;margin-bottom:calc(var(--u)*20);min-height:2.5em;display:grid;align-content:end}
.a-smash .bel{position:relative;height:calc(var(--u)*30);background:var(--k,#f3f1ec);transition:background .5s;box-shadow:0 8px 16px rgba(0,0,0,.4),inset 0 calc(var(--u)*8) 0 -6px rgba(0,0,0,.14),inset 0 calc(var(--u)*15) 0 -13.500px rgba(0,0,0,.16),inset 0 calc(var(--u)*22) 0 -20.500px rgba(0,0,0,.14);margin:0 calc(var(--u)*-22)}.a-smash .bel::before{content:"";position:absolute;left:50%;top:50%;width:calc(var(--u)*62);height:calc(var(--u)*46);margin:calc(var(--u)*-23) 0 0 calc(var(--u)*-31);background:inherit;border-radius:10px;box-shadow:0 6px 12px rgba(0,0,0,.45),inset 0 0 0 2px rgba(0,0,0,.08);transform:skewX(-9deg)}
.a-smash .bel::after{content:"";position:absolute;left:calc(50% + var(--u)*16);top:60%;width:calc(var(--u)*27);height:calc(var(--u)*62);background:inherit;transform:rotate(-17deg);transform-origin:50% 0;box-shadow:0 7px 12px rgba(0,0,0,.35),inset 0 0 0 1px rgba(0,0,0,.08)}
.a-smash .win{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;opacity:0;transform:scale(.7);transition:opacity .3s,transform .6s cubic-bezier(.2,1.4,.3,1);pointer-events:none}.a-smash .done .win{opacity:1;transform:none;pointer-events:auto}.a-smash .win h2{font:400 calc(var(--u)*118)/.9 "Nanum Brush Script","Do Hyeon",cursive}.a-smash .win button{background:var(--r);padding:calc(var(--u)*18) calc(var(--u)*34);font-size:calc(var(--u)*26);margin-top:calc(var(--u)*20)}.a-smash .win small{font-size:calc(var(--u)*17);margin-top:calc(var(--u)*12);opacity:.85}
.a-smash .inf{background:#efe6d6;color:#15110f;padding:calc(var(--u)*50) calc(var(--u)*22) calc(var(--u)*46)}.a-smash .inf h2{font-size:calc(var(--u)*50);font-weight:400;line-height:1.05}.a-smash .inf div{display:flex;justify-content:space-between;font-size:calc(var(--u)*27);padding:calc(var(--u)*15) 0;border-bottom:3px solid #15110f}.a-smash .inf div:first-of-type{margin-top:calc(var(--u)*18);border-top:3px solid #15110f}
.a-smash .ph{display:grid;grid-template-columns:1fr 1fr}.a-smash .ph img{width:100%;aspect-ratio:1;object-fit:cover}.a-smash .ph img:first-child{grid-column:1/-1;aspect-ratio:16/11}
`)
acts.smash=(host,d,S)=>{
 const o=read(d),T=said(d,'smash',o),tex='/assets/acts/t-wood.webp',B=[['#f3f1ec','흰 띠',T.w1],['#f0c420','노란 띠',T.w2],['#1f4fb8','파란 띠',T.w3],['#c4161c','빨간 띠',T.w4],['#17130f','검은 띠','']],form=o.forms[0],bg=o.gallery[1]||o.photo,skin={wood:'',dark:'brightness(.62) saturate(1.1)',black:'grayscale(1) brightness(.34) contrast(1.2)',red:'sepia(1) hue-rotate(-42deg) saturate(5) brightness(.52)'}[T.board],lv=i=>T.belt?B[i][1]:i+' / 4'
 host.innerHTML=`<section class="dj"><div class="bg" style="background-image:url('${esc(bg)}')"></div><header class="hd"><h1>${esc(o.name)}<small>${esc(o.job)}</small></h1><span class="lv">${lv(0)}</span></header><div class="cam" style="position:absolute;inset:0"><div class="bd"><div class="stk"></div><div class="pl"></div><svg class="ck" viewBox="0 0 334 226" preserveAspectRatio="none" aria-hidden="true"></svg></div></div>
<div class="win"><h2>${esc(T.win)}</h2>${form?b(form,'',esc(form.label)):''}<small>${esc(form?.sub||'')}</small></div><canvas aria-hidden="true"></canvas><div class="bt"><p aria-live="polite">${esc(T.say)}</p><div class="bel"${T.belt?'':' hidden'}></div></div></section>
<section class="inf"${o.hours.length||o.place?'':' hidden'}><h2>${esc(o.hours.length?T.time:'오시는 길')}</h2>${o.hours.map(h=>`<div><span>${esc(h.day)}</span><span>${esc(h.open)}~${esc(h.close)}</span></div>`).join('')}${o.place?`<div><span>${o.hours.length?'오시는 길':'주소'}</span><span>${esc(o.place.address)}</span></div>`:''}</section>${o.gallery.length?`<div class="ph">${o.gallery.map(s=>img(s)).join('')}</div>`:''}`
 const q=s=>host.querySelector(s),dj=q('.dj'),pl=q('.pl'),ck=q('.ck'),stk=q('.stk'),say=q('.bt p'),bel=q('.bel');let k=0,hits=0,parts=[],bits=[],busy=false,line=[]
 const g=canvas(q('canvas'),S,(g,w,h)=>{g.w=w;g.h=h})
 const crack=()=>{let y=113+(Math.random()-.5)*24;line=[[0,y]];for(let x=26;x<334;x+=18+Math.random()*20){y+=(Math.random()-.5)*46;y=clamp(y,72,154);line.push([Math.min(x,334),y])}line.push([334,clamp(y+(Math.random()-.5)*20,72,154)]);const m=line[line.length>>1],L=line.map(p=>p.map(v=>v.toFixed(1)).join(' ')),mid=L.length>>1,br=()=>{let x=m[0],yy=m[1],s='M'+x+' '+yy;const a=Math.random()*6.3;for(let i=0;i<4;i++){x+=Math.cos(a)*22+(Math.random()-.5)*20;yy+=Math.sin(a)*20+(Math.random()-.5)*18;s+='L'+x.toFixed(1)+' '+yy.toFixed(1)}return s};ck.innerHTML=[`M${L.slice(mid-2,mid+3).join('L')}`,br(),`M${L.slice(0,mid+1).join('L')}`,`M${L.slice(mid).join('L')}`,br(),br()].map(p=>`<path pathLength="1" d="${p}"/>`).join('')}
 const pct=p=>(p[0]/3.34).toFixed(2)+'% '+(p[1]/2.26).toFixed(2)+'%'
 const next=()=>{const u=`${skin?`--sk:${skin};`:''}background-image:url('${esc(tex)}');background-position:${(k*37)%100}% ${(k*61)%100}%;background-size:130% auto`;crack();ck.setAttribute('class','ck');const t=esc(B[k][2]);pl.innerHTML=`<i data-t="${t}" style="${u};clip-path:polygon(0 0,100% 0,${line.slice().reverse().map(pct).join(',')})"></i><i data-t="${t}" style="${u};clip-path:polygon(${line.map(pct).join(',')},100% 100%,0 100%)"></i>`;stk.innerHTML=Array.from({length:Math.max(0,3-k)},(_,i)=>`<b style="${u};transform:translateY(${(i+1)*9}px) scale(${1-(i+1)*.02});z-index:${-i}"></b>`).reverse().join('');hits=0;busy=false}
 const strike=e=>{if(busy||k>3)return;const [x,y]=e?S.at(e,dj):[S.w/2,S.h*.48];hits++;S.buzz(hits>2?[40,30,80]:35);const c=q('.cam');c.classList.remove('shake');void c.offsetWidth;c.classList.add('shake');const n=document.createElement('div');n.className='hit';n.style.left=x+'px';n.style.top=y+'px';dj.append(n);S.later(()=>n.remove(),300);for(let i=0;i<(hits>2?46:14);i++)bits.push({x,y,vx:(Math.random()-.5)*760,vy:-Math.random()*620-60,r:Math.random()*6,s:3+Math.random()*(hits>2?13:7),a:1,c:['#ecc78f','#b47a3f','#8a5628'][i%3]})
  if(hits<3){ck.setAttribute('class','ck h'+hits);say.textContent=hits===1?'금이 갔어요. 더 세게!':'한 방만 더!';return}
  busy=true;ck.innerHTML='';const [a,b2]=pl.children;parts=[{n:a,x:0,y:0,r:0,vx:-90-Math.random()*120,vy:-430,vr:-1.7},{n:b2,x:0,y:0,r:0,vx:90+Math.random()*120,vy:-150,vr:1.5}];k++;bel.style.setProperty('--k',B[k][0]);q('.lv').textContent=lv(k);say.textContent=k>3?'':T.belt?`격파! ${B[k][1]}로 올라갔어요`:`좋아요! ${4-k}장 남았어요`;S.later(()=>{parts=[];if(k>3){pl.innerHTML='';stk.innerHTML='';dj.classList.add('done');S.buzz([60,40,60,40,160])}else next()},760)}
 S.on2(dj,'pointerdown',e=>{if(e.target.closest('.win button'))return;strike(e)})
 S.loop(dt=>{for(const p of parts){p.vy+=1900*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;p.n.style.transform=`translate(${p.x}px,${p.y}px) rotate(${p.r}rad)`}if(!bits.length&&!g.dirty)return;g.clearRect(0,0,g.w,g.h);g.dirty=bits.length>0;bits=bits.filter(p=>p.y<g.h+20);for(const p of bits){p.vy+=1700*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=dt*9;g.save();g.translate(p.x,p.y);g.rotate(p.r);g.fillStyle=p.c;g.fillRect(-p.s,-p.s*.18,p.s*2,p.s*.36);g.restore()}})
 window.GP_ME_LOOK?.fontCSS?.('dohyeon');next();return {play:()=>strike()}
}

/* ───── 10초 쉼 ───── */
css.push(`
.a-rest{--b:#0a2aa0;--s:#cde6fb;background:var(--b);color:var(--s);font-family:"Gowun Dodum","Pretendard Variable",sans-serif}
.a-rest .rs{position:relative;height:var(--h);overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:background 1s}
.a-rest .mk{position:relative;width:calc(var(--u)*250);height:calc(var(--u)*272);animation:rsB 5s ease-in-out infinite}@keyframes rsB{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
.a-rest .mk canvas{width:100%;height:100%;-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat}
.a-rest .tx{text-align:center;margin-top:calc(var(--u)*38);min-height:calc(var(--u)*118)}.a-rest .tx h1{font-size:calc(var(--u)*29);line-height:1.38;font-weight:400;letter-spacing:-.04em}.a-rest .tx p{font-size:calc(var(--u)*17);margin-top:calc(var(--u)*10);opacity:.85}
.a-rest .n{position:absolute;top:calc(var(--u)*40);left:0;right:0;text-align:center;font-size:calc(var(--u)*18)}.a-rest .n b{display:block;font-size:calc(var(--u)*24);font-weight:400}
.a-rest .sk{position:absolute;bottom:calc(var(--u)*30);font-size:calc(var(--u)*16);opacity:.8;border-bottom:1px solid;padding-bottom:3px}
.a-rest .rv{position:absolute;inset:0;clip-path:circle(0 at 50% 42%);transition:clip-path 1.6s cubic-bezier(.5,0,.1,1);background:var(--s);color:var(--b)}.a-rest .open .rv{clip-path:circle(150% at 50% 42%)}
.a-rest .rv img{width:100%;height:62%;object-fit:cover}.a-rest .cu{position:absolute;left:calc(var(--u)*20);right:calc(var(--u)*20);bottom:calc(var(--u)*32);background:#fff;border-radius:calc(var(--u)*24);padding:calc(var(--u)*26) calc(var(--u)*24) calc(var(--u)*24);-webkit-mask:radial-gradient(circle calc(var(--u)*11) at 0 66%,transparent 98%,#000) left/51% 100% no-repeat,radial-gradient(circle calc(var(--u)*11) at 100% 66%,transparent 98%,#000) right/51% 100% no-repeat;mask:radial-gradient(circle calc(var(--u)*11) at 0 66%,transparent 98%,#000) left/51% 100% no-repeat,radial-gradient(circle calc(var(--u)*11) at 100% 66%,transparent 98%,#000) right/51% 100% no-repeat}.a-rest .cu b{display:block;font-size:calc(var(--u)*27);line-height:1.35;font-weight:400;letter-spacing:-.04em}.a-rest .cu span{display:flex;justify-content:space-between;font-size:calc(var(--u)*15);margin-top:calc(var(--u)*22);padding-top:calc(var(--u)*16);border-top:2px dashed #b9d3ea}
.a-rest .mn{background:var(--s);color:var(--b);padding:calc(var(--u)*50) calc(var(--u)*24)}.a-rest .mn h2{font-size:calc(var(--u)*31);font-weight:400;letter-spacing:-.045em}.a-rest .mn li{list-style:none;display:flex;justify-content:space-between;padding:calc(var(--u)*17) 0;font-size:calc(var(--u)*20);border-bottom:1px solid rgba(10,42,160,.25)}.a-rest .mn ul{padding:0;margin:calc(var(--u)*10) 0 0}
.a-rest .ph{display:grid;grid-template-columns:1fr 1fr;gap:calc(var(--u)*8);padding:calc(var(--u)*8)}.a-rest .ph img{width:100%;aspect-ratio:.86;object-fit:cover}.a-rest .ad{text-align:center;padding:calc(var(--u)*30) 0 0;font-size:calc(var(--u)*17)}
`)
acts.rest=(host,d,S)=>{
 const o=read(d),X=said(d,'rest',o),mark=o.logo,T=X.sec,first=X.say.replaceAll('{초}',T),[k0,k1]={blue:['#0a2aa0','#cde6fb'],brown:['#4a2413','#f6e2c8'],green:['#0f4a35','#d6f1df'],plum:['#5b1140','#fbd6e8']}[X.tone].map((v,i)=>X.bg?[X.bg,pale(X.bg)?sink(X.bg,.82):lift(X.bg,.87)][i]:v)
 host.style.cssText+=`;--b:${k0};--s:${k1}`
 host.innerHTML=`<section class="rs"><p class="n"><b>${esc(o.name)}</b>${esc(o.job)}</p><div class="mk" ${mark?`style="--m:url('${esc(mark)}')"`:'style="--m:none;border-radius:50%;overflow:hidden"'}><canvas aria-hidden="true"></canvas></div><div class="tx" aria-live="polite"><h1>${esc(first)}</h1><p>손을 떼면 시작돼요</p></div><button type="button" class="sk">${esc(X.skip)}</button>
<div class="rv">${img(pics(o)[0],o.name)}<div class="cu"><b>${esc(o.set.gift?X.gift:o.texts[0]||X.gift)}</b><span><i style="font-style:normal">${esc(o.name)}</i><i style="font-style:normal" class="dt"></i></span></div></div></section>
<section class="mn"${o.menu.length?'':' hidden'}><h2>${esc(o.menu[0]?.title||'')}</h2><ul>${(o.menu[0]?.rows||[]).map(r=>`<li>${esc(r.label)}<span>${won(r.price)}</span></li>`).join('')}</ul></section><div class="ph">${o.gallery.slice(1,3).map(s=>img(s)).join('')}</div><p class="ad">${esc(o.place?.address||'')}</p>`
 const q=s=>host.querySelector(s),rs=q('.rs'),h1=q('h1'),p=q('.tx p');let t=0,open=false,was=-1,w,h,warn=0
 const g=canvas(q('canvas'),S,(g,a,c)=>{w=a;h=c})
 const move=()=>{if(open)return;if(t>.8){h1.textContent=X.move;p.textContent='괜찮아요. 처음부터 다시 쉬어요';warn=1.6;S.buzz(30)}t=0;was=-1}
 for(const e of ['pointerdown','pointermove','wheel','keydown'])S.on2(rs,e,x=>{if(x.target.closest?.('.sk'))return;move()},{passive:true});S.scroll(y=>{if(Math.abs(y-(S.ly||0))>3)move();S.ly=y})
 q('.sk').onclick=()=>{t=T;S.sc.scrollTo({top:S.top(q('.mn')),behavior:'smooth'})}
 S.loop((dt,now)=>{
  if(!open){if(warn>0)warn-=dt;else{t+=dt;const n=Math.ceil(T-t);if(n!==was&&t>.2){was=n;h1.textContent=t<1.2?first:[X.s1,X.s2,X.s3,X.s4][Math.min(3,(t-1)/((T-1)/3.8)|0)];p.textContent=n>0?n+'초':''}}if(t>=T){open=true;rs.classList.add('open');q('.sk').hidden=true;q('.dt').textContent=new Date().toLocaleDateString('ko-KR',{month:'long',day:'numeric'})+' 하루만';S.buzz([20,60,40])}}
  if(!w)return;const k=clamp(t/T);g.fillStyle=k1+'42';g.clearRect(0,0,w,h);g.fillRect(0,0,w,h);for(const [a,s,l,c] of [[7,1.3,0,'rgba(255,255,255,.55)'],[6,1.7,2,k1]]){g.fillStyle=c;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=6)g.lineTo(x,h*(1-k*1.06)+Math.sin(x/34+now*s+l)*a*(1-k*.7));g.lineTo(w,h);g.fill()}
 })
 return {skip:()=>{t=T-.05}}
}
const used={app:[],card:[],lock:[],plan:[],type:[],slot:['dohyeon'],run:['dohyeon'],scoop:['jua'],fridge:['jua'],candle:['song'],smash:['brush'],rest:['dodum'],pet:['jua'],water:['diphylleia']}

/* ───── 사진 위에 물리를 얹는 바탕 ───── */
const gl0=(c,frag,S)=>{const g=c.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!g)return null;const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(x));return x},p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));g.attachShader(p,sh(g.FRAGMENT_SHADER,'precision mediump float;varying vec2 v;'+frag));g.linkProgram(p);g.useProgram(p);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const l=g.getAttribLocation(p,'a');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);const U={},u=n=>U[n]??=g.getUniformLocation(p,n)
 const tex=(i,im)=>{const t=g.createTexture();g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);for(const [k,v] of [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,k,v);if(im instanceof Uint8Array)g.texImage2D(g.TEXTURE_2D,0,g.LUMINANCE,im.w,im.h,0,g.LUMINANCE,g.UNSIGNED_BYTE,im);else g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,im);return t}
 S.size(()=>{const r=Math.min(1.75,devicePixelRatio||1);c.width=c.offsetWidth*r;c.height=c.offsetHeight*r;g.viewport(0,0,c.width,c.height)});return {g,u,tex,draw:()=>g.drawArrays(g.TRIANGLES,0,3)}}

/* ───── 쓰다듬기 ───── */
css.push(`
.a-pet{background:var(--k0,#e6b94c);color:var(--k1,#3b2408);font-family:Jua,"Pretendard Variable",sans-serif;font-synthesis:none}
.a-pet .pt{position:relative;height:var(--h);overflow:hidden;background:var(--k0,#e6b94c)}.a-pet .pt canvas,.a-pet .pt>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.a-pet .pt canvas{touch-action:pan-y;cursor:grab}.a-pet .pt canvas:active{cursor:grabbing}
.a-pet .hd{position:absolute;left:0;right:0;top:calc(var(--u)*34);text-align:center;pointer-events:none}.a-pet .hd h1{font-size:calc(var(--u)*66);font-weight:400;line-height:1}.a-pet .hd p{font-size:calc(var(--u)*20);margin-top:calc(var(--u)*8)}
.a-pet .light::before{content:"";position:absolute;z-index:1;left:0;right:0;top:0;height:38%;background:linear-gradient(180deg,rgba(20,12,0,.55),transparent);pointer-events:none}.a-pet .hd{z-index:2}.a-pet .light .hd{color:#fff;text-shadow:0 2px 14px rgba(20,12,0,.35)}.a-pet .bx,.a-pet .ht{z-index:3}
.a-pet .ht{position:absolute;pointer-events:none;font-size:calc(var(--u)*30);color:#e8395b;animation:ptH 1.3s ease-out forwards}.a-pet .ht svg{width:1em;height:1em;fill:currentColor}@keyframes ptH{from{transform:translate(-50%,-50%) scale(.3)}30%{transform:translate(-50%,-90%) scale(1.1)}to{transform:translate(calc(-50% + var(--x)),-420%) scale(.8);opacity:0}}
.a-pet .bx{position:absolute;left:calc(var(--u)*18);right:calc(var(--u)*18);bottom:calc(var(--u)*24);background:#fffaf0;border-radius:calc(var(--u)*30);padding:calc(var(--u)*20) calc(var(--u)*22);box-shadow:0 14px 30px rgba(110,74,0,.26);font-size:calc(var(--u)*22);line-height:1.25}.a-pet .bx::before{content:"";position:absolute;left:50%;top:calc(var(--u)*-13);border:calc(var(--u)*14) solid transparent;border-top:0;border-bottom-color:#fffaf0;margin-left:calc(var(--u)*-14)}
.a-pet .br{height:calc(var(--u)*16);border-radius:20px;background:#f0e2c2;margin-top:calc(var(--u)*13);overflow:hidden}.a-pet .br i{display:block;height:100%;width:calc(var(--v,0)*100%);background:#e8395b;border-radius:20px;transition:width .2s}
.a-pet .bx button{display:none;width:100%;background:#2f6fe0;color:#fff;border-radius:40px;padding:calc(var(--u)*16);font-size:calc(var(--u)*22);text-align:center;margin-top:calc(var(--u)*13)}.a-pet .ok .br{display:none}.a-pet .ok button{display:block;animation:lkN .6s cubic-bezier(.2,1.3,.3,1)}
.a-pet .mn{background:#fffaf0;padding:calc(var(--u)*46) calc(var(--u)*24) calc(var(--u)*40)}.a-pet .mn h2{font-size:calc(var(--u)*42);font-weight:400}.a-pet .mn li{list-style:none;display:flex;justify-content:space-between;font-size:calc(var(--u)*24);padding:calc(var(--u)*13) 0;border-bottom:3px dotted var(--k0,#e6b94c)}.a-pet .mn ul{padding:0;margin:calc(var(--u)*8) 0 0}
.a-pet .ph{display:grid;grid-template-columns:1fr 1fr;gap:calc(var(--u)*12);padding:calc(var(--u)*20)}.a-pet .ph img{width:100%;aspect-ratio:.8;object-fit:cover;border-radius:calc(var(--u)*30)}.a-pet .ph img:nth-child(2){margin-top:calc(var(--u)*36)}
`)
acts.pet=(host,d,S)=>{
 const o=read(d),T=said(d,'pet',o),form=o.forms[0],[p0,p1]={sand:['#e6b94c','#3b2408'],mint:['#9ed8c2','#0f3d30'],pink:['#f5b3c8','#4a1026'],gray:['#c9cfd8','#1c222c']}[T.tone].map((v,i)=>T.bg?[T.bg,sink(T.bg,pale(T.bg)?.84:.2)][i]:v),heart='<svg viewBox="0 0 24 24"><path d="M12 21C5 15.500 2.500 12 2.500 8.300 2.500 5.400 4.700 3.300 7.400 3.300c1.800 0 3.500 1 4.600 2.700 1.100-1.700 2.800-2.700 4.600-2.700 2.700 0 4.900 2.100 4.900 5C21.500 12 19 15.500 12 21Z"/></svg>'
 host.style.cssText+=`;--k0:${p0};--k1:${p1}`
 host.innerHTML=`<section class="pt ${T.ink}">${img(o.photo,o.name)}<canvas aria-hidden="true"></canvas><header class="hd"><h1>${esc(o.name)}</h1><p>${esc(o.job)}</p></header><div class="bx"><span aria-live="polite">${esc(T.ask)}</span><div class="br"><i></i></div>${form?b(form,'',esc(form.label)):''}</div></section>
<section class="mn"${o.menu.length?'':' hidden'}><h2>${esc(o.menu[0]?.title||'안내')}</h2><ul>${(o.menu[0]?.rows||[]).map(r=>`<li>${esc(r.label)}<span>${won(r.price)}</span></li>`).join('')}</ul></section><div class="ph">${o.gallery.map(s=>img(s,'')).join('')}</div>`
 const q=s=>host.querySelector(s),c=q('canvas'),bx=q('.bx'),say=q('.bx span'),pt=q('.pt');let v=0,ok=false,down=false,last=null,P=[.5,.5],D=[0,0],V=[0,0],drop=0,scold=0,gone=0
 load(o.photo).then(im=>{if(!im)return;const G=gl0(c,`uniform sampler2D t;uniform vec2 s,i,p,d;uniform float k,z;void main(){vec2 q=v;float r=length((q-p)*s/s.x);float w=exp(-r*r*26.);q-=d*w;q+=(q-p)*w*k*.18;float a=s.x/s.y,b=i.x/i.y;vec2 u=q;if(a>b){float f=b/a;u.y=(q.y-.5)*f+.5;}else{float f=a/b;u.x=(q.x-.5)*f+.5;}u=(u-vec2(.5,.52))/z+vec2(.5,.52);vec3 c=texture2D(t,clamp(u,.001,.999)).rgb;gl_FragColor=vec4(c*(1.+w*k*.06),1.);}`,S);if(!G)return;q('.pt>img').hidden=true;G.tex(0,im)
  S.loop((dt,t)=>{for(const i of [0,1]){V[i]+=(-D[i]*170-V[i]*13)*dt*(down?.35:1);D[i]+=V[i]*dt}drop+=((down?1:0)-drop)*Math.min(1,dt*9);G.g.uniform2f(G.u('s'),c.width,c.height);G.g.uniform2f(G.u('i'),im.width,im.height);G.g.uniform2f(G.u('p'),P[0],1-P[1]);G.g.uniform2f(G.u('d'),D[0],-D[1]);G.g.uniform1f(G.u('k'),drop);G.g.uniform1f(G.u('z'),1.02+Math.sin(t*1.7)*.008);G.draw();if(scold>0)scold-=dt;gone-=dt})})
 const pat=(x,y,dx,dy)=>{P=[x,y];D[0]=clamp(D[0]+dx*.62,-.1,.1);D[1]=clamp(D[1]+dy*.62,-.08,.08);const sp=Math.hypot(dx*S.w,dy*S.h);if(sp>58){if(scold<=0){say.textContent=T.fast;scold=1.3;v=Math.max(0,v-.06)}}else if(!ok&&scold<=0){v=clamp(v+sp*.00062);say.textContent=v<.3?T.a1:v<.7?T.a2:T.a3;if(gone<=0){gone=.24;const n=document.createElement('span');n.className='ht';n.innerHTML=heart;n.style.left=x*100+'%';n.style.top=y*100+'%';n.style.setProperty('--x',(Math.random()*90-45)+'px');pt.append(n);S.later(()=>n.remove(),1300);S.buzz(6)}if(v>=1){ok=true;bx.classList.add('ok');say.textContent=T.ok;S.buzz([30,40,30,40,60])}}bx.style.setProperty('--v',v)}
 S.on2(c,'pointerdown',e=>{down=true;last=S.at(e,c);P=[last[0]/S.w,last[1]/S.h]});S.on2(window,'pointermove',e=>{if(!down)return;const p=S.at(e,c);pat(p[0]/S.w,p[1]/S.h,(p[0]-last[0])/S.w,(p[1]-last[1])/S.h);last=p},{passive:true});for(const n of ['pointerup','pointercancel'])S.on2(window,n,()=>{down=false})
 return {pat,hold:x=>{down=x}}
}

/* ───── 수면 ───── */
css.push(`
.a-water{background:#17141b;color:#fbf1e6;font-family:Diphylleia,"Nanum Myeongjo",serif;font-synthesis:none}
.a-water .wt::before{content:"";position:absolute;z-index:1;left:0;right:0;top:0;height:34%;background:linear-gradient(180deg,rgba(24,16,28,.5),transparent);pointer-events:none}.a-water .hd,.a-water .sn{z-index:2}
.a-water .wt{position:relative;height:var(--h);overflow:hidden}.a-water .wt canvas,.a-water .wt>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.a-water .wt canvas{touch-action:pan-y;cursor:pointer}
.a-water .hd{position:absolute;left:0;right:0;top:calc(var(--u)*46);text-align:center;pointer-events:none;text-shadow:0 2px 22px rgba(0,0,0,.4)}.a-water .hd h1{font-size:calc(var(--u)*74);font-weight:400;line-height:1.05;letter-spacing:0}.a-water .hd p{font-size:calc(var(--u)*20);margin-top:calc(var(--u)*4);text-shadow:0 1px 3px rgba(0,0,0,.7),0 0 18px rgba(0,0,0,.6)}
.a-water .sn{position:absolute;left:calc(var(--u)*30);right:calc(var(--u)*30);bottom:calc(var(--u)*30);height:calc(var(--u)*92);touch-action:none}.a-water .sn svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}.a-water .sn path{fill:none;stroke:#fff;stroke-width:1.2;opacity:.65;stroke-dasharray:2 6;stroke-linecap:round;vector-effect:non-scaling-stroke}
.a-water .sn button{position:absolute;width:calc(var(--u)*48);height:calc(var(--u)*48);margin:calc(var(--u)*-24);border-radius:50%;touch-action:none;cursor:grab;background:radial-gradient(circle at 40% 36%,#fff,#ffe9a8 50%,#ffc95a);box-shadow:0 0 calc(var(--u)*30) calc(var(--u)*8) rgba(255,214,120,.65);transition:background .4s,box-shadow .4s}.a-water .nt .sn button{background:radial-gradient(circle at 40% 36%,#ffe2c4,#ff9a5c 60%,#e8663a);box-shadow:0 0 calc(var(--u)*34) calc(var(--u)*10) rgba(255,120,60,.6)}
.a-water .sn span{position:absolute;bottom:calc(var(--u)*-8);font-size:calc(var(--u)*16)}.a-water .sn span+span{right:0}.a-water .sn em{position:absolute;left:0;right:0;top:calc(var(--u)*46);text-align:center;font-style:normal;font-size:calc(var(--u)*17);transition:opacity .4s}
.a-water .in{padding:calc(var(--u)*70) calc(var(--u)*30) calc(var(--u)*30);text-align:center}.a-water .in h2{font-size:calc(var(--u)*35);font-weight:400;line-height:1.5}.a-water .in p{font-size:calc(var(--u)*18);margin-top:calc(var(--u)*18);opacity:.85;line-height:1.8}.a-water .in button{margin-top:calc(var(--u)*34);border-radius:60px;border:1px solid;width:100%;padding:calc(var(--u)*20);font-size:calc(var(--u)*21);text-align:center}
.a-water .ph img{width:100%;aspect-ratio:3/2;object-fit:cover}.a-water .ph{display:grid;gap:calc(var(--u)*10);padding-top:calc(var(--u)*30)}
`)
acts.water=(host,d,S)=>{
 const o=read(d),T=said(d,'water',o),form=o.forms[0],two=T.pair&&o.gallery.length>1,[day,dusk]=two?o.gallery:[o.photo,o.photo],L=T.mode==='photo'?T.line/100:.36
 host.innerHTML=`<section class="wt nt">${img(dusk,o.name)}<canvas aria-hidden="true"></canvas><header class="hd"><h1>${esc(o.name)}</h1><p>${esc(o.job)}</p></header><div class="sn"><svg viewBox="0 0 330 92" preserveAspectRatio="none" aria-hidden="true"><path d="M0 74Q165 -52 330 74"/></svg><button type="button" role="slider" aria-label="시간" aria-valuemin="0" aria-valuemax="100"></button><span>${esc(T.a)}</span><span>${esc(T.b)}</span><em>${esc(T.say)}</em></div></section>
<section class="in"><h2>${esc(form?.sub||o.job)}</h2><p>${o.texts.map(esc).join('<br>')}<br>${esc(o.place?.address||'')}</p>${form?b(form,'',esc(form.label)):''}</section><div class="ph">${o.gallery.slice(two?2:0).map(s=>img(s)).join('')}</div>`
 const q=s=>host.querySelector(s),c=q('.wt canvas'),wt=q('.wt'),sun=q('.sn button'),sn=q('.sn');let k=.06,to=.06,auto=0,drag=false
 const N=96,M=168;let a=new Float32Array(N*M),b2=new Float32Array(N*M);const px=new Uint8Array(N*M);px.w=N;px.h=M
 const poke=(x,y,f)=>{const X=x*N|0,Y=(1-y)*M|0;for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const u=X+i,v=Y+j;if(u>0&&v>0&&u<N-1&&v<M-1)a[v*N+u]-=f*Math.max(0,1-Math.hypot(i,j)/3.6)}}
 const put=()=>{const t=k,x=t*100,y=(1-t)*(1-t)*74+2*(1-t)*t*-52+t*t*74;sun.style.left=x+'%';sun.style.top=y/92*100+'%';sun.setAttribute('aria-valuenow',Math.round(k*100));wt.classList.toggle('nt',k>.55)};put()
 const flow=(dt,still)=>{if(auto>=0){auto+=dt;to=auto<1?.06:.06+.9*ease(clamp((auto-1)/3.4));if(auto>5){auto=-1;q('.sn em').textContent=still?'':'물도 만져 보세요'}}k+=(to-k)*Math.min(1,dt*7);put()}
 // 3D 그래픽이 꺼진 기기에서는 물결 없이 두 사진을 겹쳐 낮과 저녁만 바꾼다
 const plain=()=>{const n=q('.wt>img'),f=n.cloneNode();f.src=day;f.alt='';n.after(f);if(!two)n.style.filter='brightness(.62) saturate(.9) sepia(.18)';S.loop(dt=>{flow(dt,true);f.style.opacity=clamp(1.06-k*1.06)})}
 Promise.all([load(day),load(dusk)]).then(([A,B])=>{if(!A||!B)return;const G=gl0(c,`uniform sampler2D x,y,n;uniform vec2 s,i,m;uniform float k,e,l,mi,o1;float h(vec2 q){return texture2D(n,q).r-.5;}void main(){float a=s.x/s.y,b=i.x/i.y,wet;vec2 q=v,u;if(mi>.5){a=s.x/(s.y*(1.-l));wet=smoothstep(l+.004,l-.004,v.y);q.y=v.y<l?l+(l-v.y)*1.02:v.y;q.y=(q.y-l)/(1.-l);}u=q;if(a>b)u.y=(q.y-.5)*b/a+.5;else u.x=(q.x-.5)*a/b+.5;float w=mi>.5?wet:smoothstep(l+.005,l-.03,u.y),dp=mi>.5?l-v.y:l-u.y;vec2 g=vec2(h(v+vec2(m.x,0.))-h(v-vec2(m.x,0.)),h(v+vec2(0.,m.y))-h(v-vec2(0.,m.y)));float f=dp*2.6;g+=vec2(sin(dp*150.+e*2.1+sin(v.x*21.+e)*2.),sin(dp*96.+v.x*26.+e*1.6))*.013*w*clamp(f,.2,1.);vec2 o=g*w*.34;vec3 p=texture2D(x,clamp(u+o,.002,.998)).rgb,r=texture2D(y,clamp(u+o,.002,.998)).rgb;if(o1>.5)r=p*vec3(.66,.46,.6)+vec3(.09,.015,.05);float lt=clamp((g.y*1.7+g.x*.8),-1.,1.)*w;vec3 mid=p*vec3(1.1,.86,.66);vec3 z=k<.5?mix(p,mid,k*2.):mix(mid,r,k*2.-1.);z+=max(lt,0.)*mix(vec3(.75,.85,.9),vec3(1.,.66,.36),k)*1.2;z-=max(-lt,0.)*.35;if(mi>.5)z=mix(z,z*mix(vec3(.62,.76,.84),vec3(.6,.48,.66),k),w*(.5+.5*clamp(f,0.,1.)));gl_FragColor=vec4(z,1.);}`,S);if(!G)return plain();q('.wt>img').hidden=true;const g=G.g;G.tex(0,A);G.tex(1,B);G.tex(2,px);g.uniform1i(G.u('x'),0);g.uniform1i(G.u('y'),1);g.uniform1i(G.u('n'),2);g.uniform2f(G.u('i'),A.width,A.height);g.uniform2f(G.u('m'),1/N,1/M);g.uniform1f(G.u('l'),L);g.uniform1f(G.u('mi'),T.mode==='photo'?0:1);g.uniform1f(G.u('o1'),two?0:1);let acc=0,rain=0
  S.loop((dt,t)=>{flow(dt);rain-=dt;if(rain<0){rain=1.6+Math.random()*1.6;poke(.12+Math.random()*.76,1-L*(.15+Math.random()*.7),70)}
   for(acc+=dt;acc>.016;acc-=.016){for(let y=1;y<M-1;y++)for(let x=1,i=y*N+1;x<N-1;x++,i++)b2[i]=((a[i-1]+a[i+1]+a[i-N]+a[i+N])*.5-b2[i])*.982;[a,b2]=[b2,a]}
   for(let i=0;i<px.length;i++){const z=a[i]+128;px[i]=z<0?0:z>255?255:z}g.activeTexture(g.TEXTURE2);g.texSubImage2D(g.TEXTURE_2D,0,0,0,N,M,g.LUMINANCE,g.UNSIGNED_BYTE,px);g.uniform2f(G.u('s'),c.width,c.height);g.uniform1f(G.u('k'),k);g.uniform1f(G.u('e'),t%1000);G.draw()})})
 const at=e=>{const [x]=S.at(e,sn);to=clamp(x/sn.offsetWidth);auto=-1;q('.sn em').style.opacity=0};S.on2(sn,'pointerdown',e=>{drag=true;at(e)});S.on2(window,'pointermove',e=>{if(drag)at(e)});S.on2(window,'pointerup',()=>{drag=false})
 S.on2(sun,'keydown',e=>{if(/Arrow/.test(e.key)){auto=-1;to=clamp(to+(/Right|Up/.test(e.key)?.1:-.1));e.preventDefault()}})
 let down=false;S.on2(c,'pointerdown',e=>{down=true;const [x,y]=S.at(e,c);poke(x/S.w,y/S.h,120);S.buzz(10)});S.on2(c,'pointermove',e=>{if(!down&&e.pointerType!=='mouse')return;const [x,y]=S.at(e,c);poke(x/S.w,y/S.h,down?46:20)},{passive:true});S.on2(window,'pointerup',()=>{down=false})
 return {poke}
}

/* ───── 스노볼 ───── */
list.globe=['스노볼','흔들면 눈이 내려요'];css.push(`
.a-globe{background:#e3e8ee;color:#2b2330;font-family:"Gowun Batang","Nanum Myeongjo",serif}
.a-globe .gb{position:relative;height:var(--h);overflow:hidden;color:var(--gi,inherit);background:radial-gradient(90% 60% at 50% 38%,var(--g0,#fbfcfe),var(--g1,#d3dbe5));touch-action:pan-y;cursor:grab;user-select:none}.a-globe .gb:active{cursor:grabbing}
.a-globe .hd{position:absolute;left:0;right:0;top:calc(var(--u)*32);text-align:center}.a-globe .hd h1{font-size:calc(var(--u)*39);font-weight:700;letter-spacing:-.05em;line-height:1.2}.a-globe .hd p{font-size:calc(var(--u)*16.500);margin-top:calc(var(--u)*3)}
.a-globe .ob{position:absolute;left:50%;top:calc(var(--h)*.5);width:calc(var(--u)*346);margin-left:calc(var(--u)*-173);transform-origin:50% 100%;translate:0 -50%}
.a-globe .sp{position:relative;width:calc(var(--u)*346);height:calc(var(--u)*346);border-radius:50%;overflow:hidden;box-shadow:0 calc(var(--u)*20) calc(var(--u)*44) rgba(60,70,96,.3);isolation:isolate}
.a-globe .sp img{position:absolute;left:-7%;top:-4%;width:114%;height:128%;object-fit:cover;object-position:50% 12%}.a-globe .sp canvas{position:absolute;inset:0;width:100%;height:100%}
.a-globe .sp::before{content:"";position:absolute;inset:0;z-index:2;border-radius:50%;box-shadow:inset 0 0 calc(var(--u)*30) calc(var(--u)*7) rgba(255,255,255,.75),inset calc(var(--u)*-16) calc(var(--u)*-22) calc(var(--u)*46) rgba(56,66,100,.42),inset 0 0 0 1.500px rgba(255,255,255,.8)}
.a-globe .sp::after{content:"";position:absolute;z-index:3;left:13%;top:8%;width:36%;height:22%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.85),rgba(255,255,255,0));transform:rotate(-32deg)}
.a-globe .bs{position:relative;z-index:-1;width:calc(var(--u)*262);height:calc(var(--u)*92);margin:calc(var(--u)*-34) auto 0;background:linear-gradient(90deg,var(--k0),var(--k1) 28%,var(--k2) 46%,var(--k1) 70%,var(--k3));border-radius:calc(var(--u)*16) calc(var(--u)*16) calc(var(--u)*30) calc(var(--u)*30)/calc(var(--u)*30) calc(var(--u)*30) calc(var(--u)*22) calc(var(--u)*22);box-shadow:0 calc(var(--u)*24) calc(var(--u)*30) rgba(60,40,60,.32)}.a-globe .bs::after{content:attr(data-t);position:absolute;left:18%;right:18%;bottom:calc(var(--u)*17);height:calc(var(--u)*31);display:grid;place-items:center;background:linear-gradient(180deg,#f3dfae,#caa35c);border-radius:4px;font-size:calc(var(--u)*15);color:#4c2a12;font-weight:700}
.a-globe .ht{position:absolute;left:0;right:0;bottom:calc(var(--u)*34);text-align:center;font-size:calc(var(--u)*19)}
.a-globe .in{background:#fff;padding:calc(var(--u)*56) calc(var(--u)*26) calc(var(--u)*44)}.a-globe .in h2{font-size:calc(var(--u)*31);line-height:1.4;letter-spacing:-.05em}.a-globe .in li{list-style:none;display:flex;justify-content:space-between;font-size:calc(var(--u)*19);padding:calc(var(--u)*15) 0;border-bottom:1px solid #e4dbe0}.a-globe .in ul{padding:0;margin:calc(var(--u)*12) 0 0}.a-globe .in button{width:100%;text-align:center;background:var(--k1);color:#fff;font-size:calc(var(--u)*20);font-weight:700;padding:calc(var(--u)*20);margin-top:calc(var(--u)*30)}.a-globe .in p{text-align:center;font-size:calc(var(--u)*16);margin-top:calc(var(--u)*16)}
`)
used.globe=['batang']
acts.globe=(host,d,S)=>{
 const o=read(d),T=said(d,'globe',o),form=o.forms[0],[k0,k1,k2,k3]={wine:['#5a1f2a','#a8485a','#c9667d','#4c1822'],green:['#123d2c','#2c7a58','#4fa37d','#0d2f22'],navy:['#141f45','#33508f','#5b7cc0','#0f1836'],gold:['#7a5414','#c8963a','#ecc678','#5f400d']}[T.base]
 host.style.cssText+=`;--k0:${k0};--k1:${k1};--k2:${k2};--k3:${k3}`+(T.bg?`;background:${T.bg};--g0:${lift(T.bg,pale(T.bg)?.6:.16)};--g1:${T.bg};--gi:${onIt(T.bg)}`:'')
 host.innerHTML=`<section class="gb"><header class="hd"><h1>${esc(o.name)}</h1><p>${esc(o.job)}</p></header><div class="ob"><div class="sp">${img(o.photo,o.name)}<canvas aria-hidden="true"></canvas></div><div class="bs" data-t="${esc(T.plate||o.place?.address||o.name)}"></div></div><p class="ht">${esc(T.say)}</p></section>
<section class="in"><h2>${esc(form?.sub||'')}</h2><ul>${(o.menu[0]?.rows||[]).map(r=>`<li>${esc(r.label)}<span>${won(r.price)}</span></li>`).join('')}</ul>${form?b(form,'',esc(form.label)):''}<p>${esc(o.place?.address||'')}</p></section>`
 const q=s=>host.querySelector(s),ob=q('.ob'),gb=q('.gb'),ht=q('.ht');let w=0,h=0,x=0,vx=0,r=0,vr=0,drag=null,wind=0,storm=1.3,told=0
 const g=canvas(q('canvas'),S,(g,a,c)=>{w=a;h=c}),N=230,F=Array.from({length:N},(_,i)=>({x:Math.random(),y:Math.random(),vx:0,vy:0,s:.7+Math.pow(Math.random(),2.4)*4.6,p:Math.random()*6.3}))
 const push=(dx,dy=0)=>{dx=clamp(dx,-60,60);wind=clamp(wind+dx*.012,-1.3,1.3);storm=Math.min(3.2,storm+Math.abs(dx)*.012+Math.abs(dy)*.01);for(const f of F)if(f.y>.86||Math.random()<.4){f.vy-=Math.random()*Math.min(1.7,Math.abs(dx)*.045);f.vx+=dx*.012*(Math.random()-.2)}if(storm>2.4&&told<1){told=1;ht.textContent=T.done;S.buzz([20,30,20])}}
 S.on2(gb,'pointerdown',e=>{drag={x:e.clientX,y:e.clientY}});S.on2(window,'pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;x+=dx*.8;vx=dx;push(dx,dy)},{passive:true});for(const n of ['pointerup','pointercancel'])S.on2(window,n,()=>{drag=null})
 // 눈이 아닌 것들: 꽃잎, 금가루, 단풍은 뒤집히며 떨어진다
 const flake=T.fall==='snow'?null:(f,t)=>{if(T.fall!=='gold'&&f.s<1.5)return;const c={petal:['#ffc2d6','#ff9fbf','#ffe3ec'],gold:['#ffe08a','#f1b93c','#fff3c4'],leaf:['#d9532b','#e98a2e','#b3301f']}[T.fall],z=f.s*(T.fall==='gold'?.9:2.1),a=t*1.6+f.p*3;g.save();g.translate(f.x*w,f.y*h);g.rotate(a*.7+f.p);g.scale(1,.35+.65*Math.abs(Math.cos(a)));g.fillStyle=c[f.p*10%3|0];g.beginPath();if(T.fall==='petal'){g.moveTo(0,z);g.bezierCurveTo(-z*1.1,z*.2,-z*.7,-z,0,-z*.62);g.bezierCurveTo(z*.7,-z,z*1.1,z*.2,0,z)}else if(T.fall==='gold')g.rect(-z*.6,-z*.6,z*1.2,z*1.2);else for(let i=0;i<10;i++){const r=(i%2?.42:1)*z,q=i*Math.PI/5-Math.PI/2;i?g.lineTo(Math.cos(q)*r,Math.sin(q)*r):g.moveTo(Math.cos(q)*r,Math.sin(q)*r)}g.fill();g.restore()}
 let mo=null;S.on2(window,'devicemotion',e=>{const a=e.accelerationIncludingGravity;if(!a)return;if(mo){const dx=(a.x||0)-mo.x,dy=(a.y||0)-mo.y;if(Math.hypot(dx,dy)>4)push(dx*5,dy*5)}mo={x:a.x||0,y:a.y||0}})
 S.loop((dt,t)=>{if(!drag){vx+=(-x*150-vx*9)*dt;x+=vx*dt}const tr=clamp(x*.12,-16,16);r+=(tr-r)*Math.min(1,dt*12);ob.style.transform=`translateX(${clamp(x,-70,70)}px) rotate(${r}deg)`;wind*=Math.pow(.12,dt);storm=Math.max(.35,storm-dt*.34);if(!w)return
  g.clearRect(0,0,w,h);for(const f of F){f.vx+=((wind+Math.sin(t*1.1+f.p+f.y*5)*.07*storm)-f.vx)*dt*1.8;f.vy+=((.09+f.s*.018)-f.vy)*dt*1.4;f.vx=clamp(f.vx,-1.6,1.6);f.vy=clamp(f.vy,-1.6,1.2);f.x+=f.vx*dt;f.y+=f.vy*dt;let X=(f.x-.5)*2,Y=(f.y-.5)*2;const R=Math.hypot(X,Y);if(R>.985){if(Y>.3&&storm<1.1&&f.vy>0){f.x=.5+X/R*.49;f.y=.5+Y/R*.49;f.vx*=.8;f.vy=0;if(Math.random()<dt*.5){f.y=.06+Math.random()*.1;f.x=.25+Math.random()*.5}}else{const k=.5+Math.random()*.4;f.x=.5+(Math.random()-.5)*k;f.y=Y>0?.04+Math.random()*.2:.5+(Math.random()-.5)*k;f.vx*=.3;f.vy=Math.abs(f.vy)*.2}}
   g.globalAlpha=.6+.4*Math.min(1,f.s/3);if(flake){flake(f,t);continue}g.fillStyle='#fff';if(f.s>3.4){const k=g.createRadialGradient(f.x*w,f.y*h,0,f.x*w,f.y*h,f.s*1.5);k.addColorStop(0,'#fff');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.beginPath();g.arc(f.x*w,f.y*h,f.s*1.5,0,7);g.fill()}else{g.beginPath();g.arc(f.x*w,f.y*h,f.s,0,7);g.fill()}}g.globalAlpha=1})
 return {push:(dx)=>{x+=dx*.8;vx=dx;push(dx)}}
}

/* ───── 폴라로이드 현상 ───── */
list.develop=['현상실','흔들수록 사진이 떠올라요'];css.push(`
.a-develop{background:#1a0505;color:#ffd9cf;font-family:"Pretendard Variable",Pretendard,sans-serif}
.a-develop .dk{position:relative;height:var(--h);overflow:hidden;background:var(--room,radial-gradient(90% 60% at 50% 6%,rgba(255,58,28,.62),rgba(120,12,6,.3) 50%,transparent),repeating-linear-gradient(92deg,#2a0b08 0 3px,#240806 3px 7px,#2d0d09 7px 9px));touch-action:pan-y;user-select:none;cursor:grab}.a-develop .dk:active{cursor:grabbing}
.a-develop .lp{position:absolute;left:50%;top:0;width:calc(var(--u)*120);height:calc(var(--u)*46);margin-left:calc(var(--u)*-60);border-radius:0 0 60px 60px;background:radial-gradient(60% 90% at 50% 100%,#fff0e4,var(--lamp,#ff5a34) 46%,var(--lamp1,#7a130a));box-shadow:0 0 calc(var(--u)*90) calc(var(--u)*30) color-mix(in srgb,var(--lamp,#ff421e) 50%,transparent)}
.a-develop .hd{position:absolute;left:calc(var(--u)*24);right:calc(var(--u)*24);top:calc(var(--u)*70);display:flex;justify-content:space-between;align-items:flex-end}.a-develop .hd h1{font-size:calc(var(--u)*41);letter-spacing:-.06em;font-weight:800;line-height:1.05}.a-develop .hd p{font-size:calc(var(--u)*14.500);text-align:right;line-height:1.4;max-width:9em}
.a-develop .pl{position:absolute;left:50%;top:calc(var(--h)*.54);width:calc(var(--u)*292);margin-left:calc(var(--u)*-146);translate:0 -50%;background:linear-gradient(160deg,#fffdf8,#ece5db);padding:calc(var(--u)*16) calc(var(--u)*16) calc(var(--u)*72);box-shadow:0 2px 3px rgba(0,0,0,.4),0 calc(var(--u)*28) calc(var(--u)*44) rgba(0,0,0,.55);will-change:transform}
.a-develop .pl .f{position:relative;aspect-ratio:.94;overflow:hidden;background:#3c4a43}.a-develop .pl img{width:100%;height:100%;object-fit:cover;object-position:50% 22%;opacity:calc(var(--d)*1.25);filter:blur(calc((1 - var(--d))*9px)) sepia(calc(1 - var(--d))) saturate(calc(.2 + var(--d)*.86)) contrast(calc(.55 + var(--d)*.45)) brightness(calc(.6 + var(--d)*.42))}.a-develop .f::after{content:"";position:absolute;inset:0;background:linear-gradient(130deg,rgba(255,255,255,.2),rgba(255,255,255,0) 40%);box-shadow:inset 0 0 18px rgba(0,0,0,.4)}
.a-develop .pl b{position:absolute;left:0;right:0;bottom:calc(var(--u)*15);text-align:center;font:400 calc(var(--u)*36)/1 "Nanum Pen Script",cursive;color:#2b2320;opacity:calc((var(--d) - .8)*5)}
.a-develop .bk{position:absolute;left:50%;top:calc(var(--h)*.54);width:calc(var(--u)*292);height:calc(var(--u)*366);margin:calc(var(--u)*-183) 0 0 calc(var(--u)*-146);background:#e4dcd0;box-shadow:0 12px 24px rgba(0,0,0,.4)}
.a-develop .ht{position:absolute;left:0;right:0;bottom:calc(var(--u)*30);text-align:center;font-size:calc(var(--u)*19);font-weight:650}.a-develop .ht small{display:block;font-size:calc(var(--u)*14.500);font-weight:500;opacity:.8;margin-top:4px}
.a-develop .wl{padding:calc(var(--u)*50) 0 calc(var(--u)*20);overflow:hidden}.a-develop .rp{position:relative;display:flex;gap:calc(var(--u)*14);padding:calc(var(--u)*20) calc(var(--u)*20) calc(var(--u)*30);overflow-x:auto;scrollbar-width:none}.a-develop .rp::before{content:"";position:absolute;left:0;width:calc(var(--u)*900);top:calc(var(--u)*21);border-top:2px solid #6d2a1e}.a-develop .rp figure{position:relative;flex:none;width:calc(var(--u)*168);margin:0;background:#f7f1e8;padding:calc(var(--u)*9) calc(var(--u)*9) calc(var(--u)*34);transform:rotate(var(--r));transform-origin:50% 0}.a-develop .rp figure::before{content:"";position:absolute;left:50%;top:calc(var(--u)*-13);width:calc(var(--u)*11);height:calc(var(--u)*32);margin-left:-5px;background:#c99b62;border-radius:2px}.a-develop .rp img{width:100%;aspect-ratio:.94;object-fit:cover;object-position:50% 22%;filter:none}
.a-develop .in{padding:calc(var(--u)*16) calc(var(--u)*24) 0}.a-develop .in li{list-style:none;display:flex;justify-content:space-between;font-size:calc(var(--u)*18);padding:calc(var(--u)*16) 0;border-bottom:1px solid rgba(255,217,207,.24)}.a-develop .in ul{padding:0;margin:0}.a-develop .in button{width:100%;background:#ff4a2b;color:#1a0505;text-align:center;font-weight:800;font-size:calc(var(--u)*20);padding:calc(var(--u)*20);margin-top:calc(var(--u)*26)}.a-develop .in p{text-align:center;font-size:calc(var(--u)*15);opacity:.8;margin-top:calc(var(--u)*12)}
`)
used.develop=['pen']
acts.develop=(host,d,S)=>{
 const o=read(d),T=said(d,'develop',o),form=o.forms[0],G=pics(o),cap=i=>T['c'+(i+1)]||o.texts[i]||''
 if(T.bg){const n=sink(T.bg,.84);host.style.cssText+=`;background:${n};color:${lift(T.bg,.84)};--lamp:${bright(T.bg)};--lamp1:${sink(T.bg,.5)};--room:radial-gradient(90% 62% at 50% 6%,${blend(n,T.bg,.72)},${blend(n,T.bg,.3)} 52%,${n})`}
 host.innerHTML=`<section class="dk"><div class="lp"></div><header class="hd"><h1>${esc(o.name)}</h1><p>${esc(o.job)}</p></header><div class="bk" style="transform:rotate(5deg)"></div><div class="bk" style="transform:rotate(-4deg)"></div><div class="pl" style="--d:0"><div class="f">${img(G[0],o.name)}</div><b>${esc(cap(0))}</b></div><p class="ht"><span>${esc(T.say)}</span><small>${esc(T.tip)}</small></p></section>
<section class="wl"><div class="rp">${G.map((s,i)=>`<figure style="--r:${[-3,2,-1.5,3][i%4]}deg">${img(s,cap(i))}</figure>`).join('')}</div></section><section class="in"><ul>${(o.menu[0]?.rows||[]).map(r=>`<li>${esc(r.label)}<span>${won(r.price)}</span></li>`).join('')}</ul>${form?b(form,'',esc(form.label)):''}<p>${esc(form?.sub||'')}</p></section>`
 const q=s=>host.querySelector(s),pl=q('.pl'),dk=q('.dk'),ht=q('.ht');let k=0,v=0,x=0,y=0,vx=0,vy=0,drag=null,out0=0
 const swing=(dx,dy)=>{v=clamp(v+Math.min(60,Math.hypot(dx,dy))*.00085);vx=dx*14;vy=dy*14}
 const next=()=>{out0=.001}
 S.on2(dk,'pointerdown',e=>{drag={x:e.clientX,y:e.clientY,m:0};if(v>=1)drag.done=true});S.on2(window,'pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.m+=Math.hypot(dx,dy);x=clamp(x+dx,-90,90);y=clamp(y+dy*.6,-60,60);if(!drag.done)swing(dx,dy)},{passive:true});for(const n of ['pointerup','pointercancel'])S.on2(window,n,()=>{if(drag?.done&&!out0)next();drag=null})
 let mo=null;S.on2(window,'devicemotion',e=>{const a=e.accelerationIncludingGravity;if(!a)return;if(mo){const m=Math.hypot((a.x||0)-mo.x,(a.y||0)-mo.y);if(m>5&&v<1){swing(m*3,0);x+=((a.x||0)-mo.x)*3}}mo={x:a.x||0,y:a.y||0}})
 let tell='';S.loop((dt,t)=>{if(v<1)v=clamp(v+dt*.012);if(!drag){vx+=(-x*210-vx*7.5)*dt;vy+=(-y*210-vy*7.5)*dt;x+=vx*dt;y+=vy*dt}
  if(out0){out0+=dt;if(out0>.42){out0=0;k=(k+1)%G.length;v=0;pl.querySelector('img').src=G[k];pl.querySelector('b').textContent=cap(k);x=0;y=0}}
  const f=out0?ease(out0/.42):0;pl.style.setProperty('--d',v.toFixed(3));pl.style.transform=`translate(${x+f*460}px,${y-f*60}px) rotate(${x*.11+Math.sin(t)*.8-1+f*26}deg)`
  const m=v>=1?'다 나왔어요':v>.45?'조금만 더 흔들어요':T.say;if(m!==tell){tell=m;ht.innerHTML=`<span>${esc(m)}</span><small>${esc(v>=1?'누르면 다음 장':T.tip)}</small>`;if(v>=1)S.buzz([20,40])}})
 return {swing:(a,c)=>{x=clamp(x+a,-90,90);swing(a,c)}}
}

/* ───── 손끝 화보 ─────
   손가락을 좌우로 문지르면 사람이 돌면서 옷, 색, 글자, 소품이 함께 바뀐다.
   사진 한 장씩을 얕은 부조로 세워 돌리고, 앞·옆·뒤 사진이 있으면 그 사진으로 실제로 한 바퀴를 돈다 */
list.turn=['손끝 화보','문지르면 돌면서 옷이 바뀌어요'];css.push(`
.a-turn{--fg:#111;--bg:#f3f1ec;--gm:#111;--on:#fff;background:var(--bg);color:var(--fg);transition:background .5s}
.a-turn .st{position:relative;height:var(--h);overflow:hidden;touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:grab;outline-offset:-4px}.a-turn .st:active{cursor:grabbing}
.a-turn .st canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.a-turn .st .tr{opacity:.4}.a-turn .st .no{position:absolute;left:50%;top:calc(var(--u)*76);height:calc(100% - var(--u)*240);width:auto;max-width:92%;object-fit:contain;transform:translateX(-50%);pointer-events:none}
.a-turn .hd{position:absolute;z-index:2;left:calc(var(--u)*22);right:calc(var(--u)*22);top:calc(var(--u)*22);display:flex;justify-content:space-between;align-items:baseline;gap:16px;pointer-events:none;transition:color .2s}.a-turn .hd h1{font-size:calc(var(--u)*21);font-weight:800;letter-spacing:-.05em;line-height:1.2;white-space:nowrap}.a-turn .hd p{font-size:calc(var(--u)*13.500);font-weight:600;text-align:right;line-height:1.35}
.a-turn .ft{position:absolute;z-index:2;left:calc(var(--u)*22);right:calc(var(--u)*22);bottom:calc(var(--u)*20);transition:color .2s}
.a-turn .nm{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;pointer-events:none}.a-turn .nm b{display:block;font-size:calc(var(--u)*25);font-weight:800;letter-spacing:-.05em;line-height:1.15}.a-turn .nm span{display:block;font-size:calc(var(--u)*15);font-weight:600;margin-top:calc(var(--u)*3);font-variant-numeric:tabular-nums;min-height:1.45em}
.a-turn .dt{display:flex;gap:calc(var(--u)*2);margin-right:calc(var(--u)*-9);pointer-events:auto}.a-turn .dt button{width:calc(var(--u)*32);height:calc(var(--u)*44);display:grid;place-items:center}.a-turn .dt i{display:block;width:calc(var(--u)*15);height:calc(var(--u)*15);border-radius:50%;background:var(--d);box-shadow:0 0 0 1.500px var(--bg),0 0 0 2.500px color-mix(in srgb,var(--fg) 45%,transparent);transition:transform .3s cubic-bezier(.2,1.4,.4,1)}.a-turn .dt [aria-current=true] i{transform:scale(1.42)}
.a-turn .ct{display:block;width:100%;margin-top:calc(var(--u)*13);height:calc(var(--u)*56);border-radius:calc(var(--u)*28);background:var(--fg);color:var(--on);text-align:center;font-weight:750;font-size:calc(var(--u)*17);transition:background .4s,color .4s,transform .2s}.a-turn .ct:active{transform:scale(.98)}
.a-turn .in{position:relative;background:#fff;color:#111;padding:calc(var(--u)*44) calc(var(--u)*22) calc(var(--u)*10)}.a-turn .in ul{list-style:none}
.a-turn .in li button{display:grid;grid-template-columns:calc(var(--u)*26) 1fr auto;align-items:center;width:100%;padding:calc(var(--u)*17) 0;border-bottom:1px solid #e4e4e2;font-size:calc(var(--u)*18);font-weight:700}.a-turn .in li i{width:calc(var(--u)*13);height:calc(var(--u)*13);border-radius:50%;background:var(--d);box-shadow:0 0 0 1px rgba(0,0,0,.16)}.a-turn .in li span{font-weight:600;font-variant-numeric:tabular-nums}
.a-turn .lk{display:flex;flex-direction:column;gap:calc(var(--u)*10);margin-top:calc(var(--u)*30)}.a-turn .lk button{display:flex;align-items:center;gap:calc(var(--u)*13);min-height:calc(var(--u)*62);padding:calc(var(--u)*9) calc(var(--u)*18) calc(var(--u)*9) calc(var(--u)*9);background:#f4f4f2;border-radius:calc(var(--u)*16);font-size:calc(var(--u)*16);font-weight:700}.a-turn .lk button:not(:has(img)){padding-left:calc(var(--u)*18)}.a-turn .lk img{width:calc(var(--u)*46);height:calc(var(--u)*46);border-radius:calc(var(--u)*11);object-fit:cover}.a-turn .lk svg{margin-left:auto;opacity:.5;width:1.2em;height:1.2em}
.a-turn .sn{display:flex;justify-content:center;gap:calc(var(--u)*10);padding:calc(var(--u)*24) 0 0}.a-turn .sn button{min-width:calc(var(--u)*48);height:calc(var(--u)*48);display:grid;place-items:center;font-weight:700;font-size:calc(var(--u)*14);padding:0 8px}.a-turn .sn img{width:calc(var(--u)*27);height:calc(var(--u)*27)}
`)
used.turn=['blackhan']
// 민무늬 배경에서 찍은 사진은 사람이나 물건만 남긴다. 줄마다 왼쪽 끝과 오른쪽 끝 색을 이어 배경을 짐작하고, 가장자리에서 이어진 배경만 지운다
const lift3d=(i,max)=>{const k=Math.min(1,max/i.height,1100/i.width),w=Math.max(8,Math.round(i.width*k)),h=Math.max(8,Math.round(i.height*k)),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,w,h)
 let q;try{q=g.getImageData(0,0,w,h)}catch{return {c,w,h,x:0,y:0,bw:w,bh:h,flat:true}}
 const a=q.data;let clear=0;for(let p=3;p<a.length;p+=4*37)if(a[p]<20)clear++
 let flat=false
 if(clear<a.length/4/37*.02){
  const E=Math.max(2,Math.round(w*.02)),L=new Float32Array(h*3),R=new Float32Array(h*3);for(let y=0;y<h;y++)for(let x=0;x<E;x++){const p=(y*w+x)*4,r=(y*w+w-1-x)*4;for(let n=0;n<3;n++){L[y*3+n]+=a[p+n]/E;R[y*3+n]+=a[r+n]/E}}
  // 양옆 가장자리가 고르지 않으면 배경이 있는 사진이다. 그대로 네모 사진으로 세운다
  let rough=0;for(let y=2;y<h;y++)for(let n=0;n<3;n++)rough+=Math.abs(L[y*3+n]-L[(y-2)*3+n])+Math.abs(R[y*3+n]-R[(y-2)*3+n]);rough/=h*6;flat=rough>2.6
  if(!flat){const D=new Float32Array(w*h),Dl=new Float32Array(w*h),Dc=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=(y*w+x)*4,t=x/w,d0=a[p]-mix(L[y*3],R[y*3],t),d1=a[p+1]-mix(L[y*3+1],R[y*3+1],t),d2=a[p+2]-mix(L[y*3+2],R[y*3+2],t),l=.3*d0+.59*d1+.11*d2;Dl[y*w+x]=l;Dc[y*w+x]=Math.hypot((d0-l)*1.3,(d2-l)*1.1);D[y*w+x]=Math.hypot(Dc[y*w+x],l*(l<0?.15:.42))}
   const T=7.5,seen=new Uint8Array(w*h),s=[];for(let x=0;x<w;x++)s.push(x);for(let y=0;y<h;y++)s.push(y*w,y*w+w-1);for(let x=0;x<w;x++)if(D[(h-1)*w+x]<T)s.push((h-1)*w+x)
   while(s.length){const p=s.pop();if(seen[p]||D[p]>=T)continue;seen[p]=1;const x=p%w;if(x)s.push(p-1);if(x<w-1)s.push(p+1);if(p>=w)s.push(p-w);if(p<w*(h-1))s.push(p+w)}
   // 잔구멍을 메우고 떨어진 조각을 버린다. 그래도 너덜너덜하면(흰 배경에 흰옷처럼) 지우지 않고 네모 사진으로 쓴다
   const grow=(m,v,R)=>{for(const [A,B,sa,sb] of [[h,w,w,1],[w,h,1,w]]){const o=m.slice();for(let i=0;i<A;i++){let n=-1e9;for(let j=0;j<B;j++){const p=i*sa+j*sb;if(o[p]===v)n=j;if(j-n<=R)m[p]=v}n=1e9;for(let j=B;j--;){const p=i*sa+j*sb;if(o[p]===v)n=j;if(n-j<=R)m[p]=v}}}};grow(seen,0,3);grow(seen,1,3)
   const id=new Int32Array(w*h),size=[0];for(let p0=0;p0<w*h;p0++){if(seen[p0]||id[p0])continue;const k=size.length;let c=0;s.push(p0);id[p0]=k;while(s.length){const p=s.pop(),x=p%w;c++;for(const z of [x?p-1:-1,x<w-1?p+1:-1,p>=w?p-w:-1,p<w*(h-1)?p+w:-1])if(z>=0&&!seen[z]&&!id[z]){id[z]=k;s.push(z)}}size.push(c)}
   const most=Math.max(...size);let area=0,rim=0;for(let p=0;p<w*h;p++){if(!seen[p]&&size[id[p]]<most*.05)seen[p]=1;if(!seen[p]){area++;if(p%w===0||p<w||seen[p-1]||seen[p+1]||seen[p-w]||seen[p+w])rim++}}
   flat=area<w*h*.03||rim/Math.sqrt(area)>10.5
   // 가장자리는 부드럽게. 발밑의 바닥 그림자는 배경째 남기지 않고 투명한 그림자로 바꾼다
   if(!flat){let t0=h,t1=0;for(let p=0;p<w*h;p++)if(!seen[p]){const y=p/w|0;if(y<t0)t0=y;if(y>t1)t1=y}
    const low=t1-(t1-t0)*.13,M=new Float32Array(w*h),N=new Float32Array(w*h);for(let p=0;p<w*h;p++)M[p]=seen[p]?0:1
    const shade=p=>p/w>low&&Dc[p]<11&&Dl[p]<0&&Dl[p]>-64;for(let p=0;p<w*h;p++)if(M[p]&&shade(p))M[p]=0
    for(let k=0;k<5;k++){for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x;N[p]=(M[p]*2+M[x?p-1:p]+M[x<w-1?p+1:p])/4}for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x;M[p]=(N[p]*2+N[y?p-w:p]+N[y<h-1?p+w:p])/4}}
    for(let p=0;p<w*h;p++){const m=clamp((M[p]-.54)/.42);if(m<1&&!seen[p]&&shade(p)){const k=Math.min(.42,-Dl[p]/150)*(1-m);a[p*4]=a[p*4]*m;a[p*4+1]=a[p*4+1]*m;a[p*4+2]=a[p*4+2]*m;a[p*4+3]=255*Math.max(m,k)}else a[p*4+3]=255*m}}
   if(!flat)g.putImageData(q,0,0)}}
 let x0=w,x1=0,y0=h,y1=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>60){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 if(x1<=x0)return {c,w,h,x:0,y:0,bw:w,bh:h,flat:true}
 let foot=0;for(let x=x0;x<=x1;x++)if(a[(Math.max(y0,y1-2)*w+x)*4+3]>60)foot++
 return {c,w,h,x:x0,y:y0,bw:x1-x0+1,bh:y1-y0+1,flat,cut:y1>h-4&&foot>(x1-x0)*.42,data:a}}
acts.turn=(host,d,S)=>{
 const o=read(d),T=said(d,'turn',o),G=o.gallery.length?o.gallery:pics(o),rows=o.menu.flatMap(m=>m.rows),form=o.forms[0]||o.goods[0]||o.links[0],round=T.way==='turn'&&G.length>1
 // 볼거리(옷) 목록. round: 앞·옆·뒤가 한 벌, 4~6번째는 첫 화면에 나올 다른 옷
 const own=[T.k1,T.k2,T.k3].filter(Boolean),looks=round?[...(G[3]?[{f:3,s:G[4]?4:-1,b:G[5]?5:-1,k:''}]:[]),...['',...own].map(k=>({f:0,s:1,b:G[2]?2:-1,k}))]:G.map((_,i)=>({f:i,s:-1,b:-1,k:''}))
 const n=looks.length;looks.forEach((l,i)=>{l.label=rows[i]?.label||'';l.price=rows[i]?.price;l.prop=rows[i]?.photo||''})
 host.innerHTML=`<section class="st" tabindex="0" role="group" aria-label="${esc(o.name)} 화보. 좌우로 문지르거나 화살표 키를 누르면 바뀝니다"><canvas class="gl" aria-hidden="true"></canvas><canvas class="tr" aria-hidden="true"></canvas><header class="hd"><h1>${esc(o.name)}</h1><p>${esc(o.job)}</p></header>
<div class="ft"><div class="nm"><div aria-live="polite"><b></b><span></span></div><div class="dt">${n>1&&n<8?looks.map((l,i)=>`<button type="button" data-i="${i}" aria-label="${esc(l.label||(i+1)+'번째')} 보기"><i></i></button>`).join(''):''}</div></div>${form?b(form,'ct',esc(form.label)):''}</div></section>
<section class="in"><ul>${looks.map((l,i)=>l.label?`<li><button type="button" data-i="${i}"><i></i>${esc(l.label)}<span>${won(l.price)}</span></button></li>`:'').join('')}</ul>
<div class="lk">${o.links.map(x=>b(x,'',`${img(x.photo)}${esc(x.label)}${I.go}`)).join('')}${o.forms.slice(form===o.forms[0]?1:0).map(x=>b(x,'',esc(x.label)+I.go)).join('')}</div>${o.sns.length?`<div class="sn">${o.sns.map(x=>b(x,'',mark(x)||esc(x.label))).join('')}</div>`:''}</section>`
 const q=s=>host.querySelector(s),st=q('.st'),cv=q('.gl'),name=q('.nm b'),cost=q('.nm span'),dots=[...host.querySelectorAll('.dt button')],items=[...host.querySelectorAll('.in li button')]
 const gl=cv.getContext('webgl',{alpha:false,antialias:true,powerPreference:'high-performance'})
 // 입체를 못 그리는 기기: 사진을 넘겨 보는 화면으로 바꾼다
 if(!gl){const m=document.createElement('img');m.className='no';m.alt='';cv.replaceWith(m);let k=0,x0=null;const show=i=>{k=(i+n)%n;m.src=G[looks[k].f];name.textContent=looks[k].label||o.name;cost.innerHTML=won(looks[k].price);[dots,items].forEach(a=>a.forEach(e=>{e.style.setProperty('--d',looks[e.dataset.i].k||'#1a1a1a');e.setAttribute('aria-current',+e.dataset.i===k)}))};show(0)
  S.on2(st,'pointerdown',e=>{x0=e.clientX});S.on2(window,'pointerup',e=>{if(x0!==null&&Math.abs(e.clientX-x0)>30)show(k+(e.clientX>x0?1:-1));x0=null});S.on2(host,'click',e=>{const b=e.target.closest('[data-i]');if(b){show(+b.dataset.i);if(b.closest('.in'))S.sc.scrollTo({top:S.top(st),behavior:'smooth'})}});return {}}
 S.on2({addEventListener(){},removeEventListener(){gl.getExtension('WEBGL_lose_context')?.loseContext()}},'x',()=>{})
 /* 그리개 셋: 바탕, 부조(사람과 소품), 입체 글자 */
 const make=(v,f)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,'precision highp float;'+f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())console.error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);const u={};for(let i=0,m=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;i<m;i++){const x=gl.getActiveUniform(p,i).name;u[x]=gl.getUniformLocation(p,x)}return {p,u}}
 const cam=`uniform vec2 P;uniform vec3 M;uniform vec3 R;uniform vec3 Z;vec3 spin(vec3 v,float a){float s=sin(a),c=cos(a);return vec3(v.x*c+v.z*s,v.y,v.z*c-v.x*s);}vec4 see(vec3 v){return vec4(v.x/P.x,v.y,0.,(P.y-v.z)/P.y);}`
 const back=make('attribute vec3 a;varying vec2 v;void main(){v=a.xy*2.-1.;gl_Position=vec4(v,0.,1.);}','varying vec2 v;uniform vec3 A,B;uniform vec4 K;uniform vec2 F;void main(){vec2 q=vec2(v.x*K.x,v.y)-vec2(0.,-.1);float r=length(q)+.035*sin(atan(q.y,q.x)*5.+K.y*9.);float m=smoothstep(K.y,K.y-.012,r);vec3 c=mix(A,B,m);vec2 s=(vec2(v.x*K.x,v.y)-vec2(0.,F.x))/vec2(.36,.05);c*=1.-F.y*exp(-dot(s,s)*1.7);gl_FragColor=vec4(c,1.);}')
 const body=make('attribute vec3 a;varying vec2 v;varying float h;uniform sampler2D H;uniform float W;uniform vec4 X;'+cam+'void main(){v=vec2(X.x>0.?a.x:1.-a.x,a.y);float e=texture2D(H,v).r;h=e;e=max(0.,e-X.z)/(1.-X.z);vec3 q=vec3((a.x-.5)*Z.x,(.5-a.y)*Z.y,e*Z.z*X.y);q=spin(q,R.x+W*(.5-a.y));float s=sin(R.y),c=cos(R.y);q.xy=vec2(q.x*c-q.y*s,q.x*s+q.y*c);gl_Position=see(q+M);}',
  `varying vec2 v;varying float h;uniform sampler2D I;uniform vec4 X;uniform vec4 B;uniform vec4 K;uniform vec3 C;uniform vec2 T;
float like(vec4 t){vec3 c=t.rgb/max(t.a,.02);float y=dot(c,vec3(.299,.587,.114));return (1.-smoothstep(.034,.074,length(vec2((c.b-y)*.564,(c.r-y)*.713)-K.xy)))*step(.02,t.a);}
vec4 tex(vec2 p){vec4 t=texture2D(I,p);if(K.w>0.&&t.a>.01){vec3 c=t.rgb/t.a;float y=dot(c,vec3(.299,.587,.114));float m=like(t);if(B.x<.002)m=(m*2.+like(texture2D(I,p+T))+like(texture2D(I,p-T))+like(texture2D(I,p+vec2(T.x,-T.y)))+like(texture2D(I,p+vec2(-T.x,T.y))))/6.;float l=y/K.z;vec3 n=mix(C*pow(l,1.45),vec3(1.),smoothstep(1.02,1.34,l)*.62);t.rgb=mix(c,clamp(n,0.,1.),m)*t.a;}return t;}
void main(){vec4 t=vec4(0.);if(B.x>.002){for(int i=0;i<13;i++)t+=tex(v+vec2((float(i)-6.)*.1667*B.x,0.));t/=13.;}else t=tex(v);t.rgb*=mix(1.,.9+.22*h,B.z)*B.w;gl_FragColor=t*B.y;}`)
 const word=make('attribute vec3 a;varying vec2 v;varying float l;'+cam+'void main(){v=a.xy;l=a.z;vec3 q=vec3((a.x-.5)*Z.x,(.5-a.y)*Z.y,(a.z-.5)*Z.z);float s=sin(R.y),c=cos(R.y);q.xy=vec2(q.x*c-q.y*s,q.x*s+q.y*c);q=spin(q,R.x);gl_Position=see(q+M);}','varying vec2 v;varying float l;uniform sampler2D I;uniform vec3 C,E;uniform float A;void main(){vec4 t=texture2D(I,v);vec3 c=l>.97?mix(E*.82,C,t.r):E*(.72+.3*l);gl_FragColor=vec4(c,1.)*(l>.97?t.a:t.g)*A;}')
 const mesh=(d,k)=>{const x=gl.createBuffer(),y=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,x);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,y);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(k),gl.STATIC_DRAW);return {x,y,n:k.length}}
 const net=(c,r)=>{const d=[],k=[];for(let y=0;y<=r;y++)for(let x=0;x<=c;x++)d.push(x/c,y/r,0);for(let y=0;y<r;y++)for(let x=0;x<c;x++){const p=y*(c+1)+x;k.push(p,p+1,p+c+1,p+1,p+c+2,p+c+1)}return mesh(d,k)}
 const LAY=28,many=net(40,96),few=net(26,36),one=net(1,1),pile=(()=>{const d=[],k=[];for(let i=0;i<LAY;i++){const p=i*4,z=i/(LAY-1);d.push(0,0,z,1,0,z,0,1,z,1,1,z);k.push(p,p+1,p+2,p+1,p+3,p+2)}return mesh(d,k)})()
 gl.enableVertexAttribArray(0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 const tex=c=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);for(const [a,b] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);return t}
 // 사진 한 장 → 여백을 둔 그림, 두께 그림, 옷 색
 const solid=(i,max)=>{const s=lift3d(i,max),pad=Math.round(Math.max(10,s.bw*.2)),w=s.bw+pad*2,h=s.bh+8,c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(s.c,s.x,s.y,s.bw,s.bh,pad,4,s.bw,s.bh)
  const W=48,H=96,m=document.createElement('canvas');m.width=W;m.height=H;const g=m.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0,W,H);const q=g.getImageData(0,0,W,H),a=q.data,dx=w/W/h,dy=1/H,dd=Math.hypot(dx,dy),D=new Float32Array(W*H);for(let p=0;p<D.length;p++)D[p]=a[p*4+3]>110?9:0
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=y*W+x;if(D[p])D[p]=Math.min(D[p],(x?D[p-1]:0)+dx,(y?D[p-W]:0)+dy,(x&&y?D[p-W-1]:0)+dd,(x<W-1&&y?D[p-W+1]:0)+dd)}
  for(let y=H;y--;)for(let x=W;x--;){const p=y*W+x;if(D[p])D[p]=Math.min(D[p],(x<W-1?D[p+1]:0)+dx,(y<H-1?D[p+W]:s.cut?9:0)+dy,(x<W-1&&y<H-1?D[p+W+1]:9)+dd,(x&&y<H-1?D[p+W-1]:9)+dd)}
  const rad=.085;for(let p=0;p<D.length;p++){const e=s.flat?0:Math.sqrt(Math.max(0,1-(1-Math.min(1,D[p]/rad))**2))*255;a[p*4]=a[p*4+1]=a[p*4+2]=e;a[p*4+3]=255}g.putImageData(q,0,0);const z=document.createElement('canvas');z.width=W;z.height=H;const zg=z.getContext('2d');zg.filter='blur(1.2px)';zg.drawImage(m,0,0)
  // 옷 색: 살색과 무채색을 뺀 나머지 가운데 가장 넓은 색
  let key=null;if(s.data){const bin=new Map(),A=s.data;let all=0;for(let y=s.y;y<s.y+s.bh;y+=3)for(let x=s.x;x<s.x+s.bw;x+=3){const p=(y*s.w+x)*4;if(A[p+3]<250)continue;all++;const Y=(.299*A[p]+.587*A[p+1]+.114*A[p+2])/255,U=(A[p+2]/255-Y)*.564,V=(A[p]/255-Y)*.713;if(Math.hypot(U,V)<.028||V>.03&&U<.01||Y<.12)continue;const k=Math.round(U*50)+','+Math.round(V*50),b=bin.get(k)||{n:0,u:0,v:0,y:[]};b.n++;b.u+=U;b.v+=V;b.y.push(Y);bin.set(k,b)}
   const B=[...bin.values()].sort((a,b)=>b.n-a.n)[0];if(B&&B.n>all*.13){B.y.sort((a,b)=>a-b);key=[B.u/B.n,B.v/B.n,B.y[B.y.length*.7|0]]}}
  return {t:tex(c),h:tex(z),px:[1.7/w,1.7/h],r:w/h,full:s.bh/h,key,cut:s.cut&&!s.flat,flat:s.flat}}
 const Ph=[],Pr=[];let ready=0,fontOn=false
 const top=()=>Math.min(1300,Math.round(S.h*Math.min(2,devicePixelRatio||1)*.86))
 const need=[...new Set(looks.flatMap(l=>[l.f,l.s,l.b]).filter(i=>i>=0))]
 // 첫 화면에 나올 사진부터 하나씩 준비한다. 한꺼번에 하면 휴대폰이 멈칫한다
 ;(async()=>{for(const i of need.sort((a,b)=>(a===looks[0].f?-1:0)-(b===looks[0].f?-1:0))){const m=await load(G[i]);if(S.dead)return;if(m)Ph[i]=solid(m,top());ready++;if(i===looks[0].f)paintUI(true);await new Promise(r=>setTimeout(r,16))}
  for(let i=0;i<n;i++)if(looks[i].prop){const same=looks.findIndex(l=>l.prop===looks[i].prop);if(same<i){Pr[i]=Pr[same];continue}const m=await load(looks[i].prop);if(S.dead)return;if(m)Pr[i]=solid(m,460);await new Promise(r=>setTimeout(r,16))}
  paintUI(true)})()
 /* 색: 옷 색에서 가장 먼 바탕색을 고른다 */
 const hue=h=>{const [r,g,b]=rgb(h),M=Math.max(r,g,b),m=Math.min(r,g,b),c=M-m;return c<18?-1:((M===r?(g-b)/c:M===g?2+(b-r)/c:4+(r-g)/c)*60+360)%360}
 // 옷 색마다 잘 붙는 바탕색을 앞에서부터 고르고, 바로 앞 옷과 같은 바탕은 건너뛴다
 const wall=(h,last)=>(h<20||h>=325?['#0d7a53','#1f5cff']:h<75?['#1f5cff','#7a45f0']:h<175?['#ff5b34','#ff8fbb']:h<235?['#ff5b34','#ffcb2b']:['#ffcb2b','#0d7a53']).find(x=>x!==last),keyHex=k=>{const [u,v,y]=k,m=Math.max(1,.085/Math.hypot(u,v)),b=y+u*m/.564,r=y+v*m/.713,g=(y-.299*r-.114*b)/.587;return hexOf([r*255,g*255,b*255])}
 const dye=()=>{let last='';looks.forEach((l,i)=>{const base=Ph[l.f]?.key,c=l.k||(base?keyHex(base):''),h=c?hue(c):-1;l.c=c||'#111111';if(T.bg)l.bg=i?(i%2?blend(T.bg,'#ffffff',.0):lift(T.bg,.16)):T.bg;else if(h<0)l.bg='#f3f1ec';else last=l.bg=wall(h,last)
  l.ink=h<0?(pale(l.bg)?'#ff4a26':'#ffffff'):lift(l.c,.08);l.fg=pale(l.bg)?'#141414':'#ffffff';l.dot=h<0?'#1a1a1a':l.c})}
 let now=-1;const paintUI=force=>{const i=((Math.round(th)%n)+n)%n;if(i===now&&!force)return;now=i;dye();const l=looks[i];host.style.setProperty('--fg',l.fg);host.style.setProperty('--on',l.fg==='#ffffff'?l.bg:'#ffffff');host.style.setProperty('--bg',l.bg);name.textContent=l.label||o.name;cost.innerHTML=won(l.price)||'';[dots,items].forEach(a=>a.forEach(e=>{e.style.setProperty('--d',looks[e.dataset.i].dot);e.setAttribute('aria-current',+e.dataset.i===i)}))}
 /* 글자: 한 자씩 그려 두께를 준다 */
 const glyph=new Map(),letter=c=>{const k=c;if(glyph.has(k))return glyph.get(k);const s=224,e=document.createElement('canvas');e.width=e.height=s;const g=e.getContext('2d'),t=document.createElement('canvas');t.width=t.height=s;const j=t.getContext('2d');for(const x of [g,j]){x.font=`400 ${s*.8}px "Black Han Sans","Pretendard Variable",sans-serif`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round'}
  const y=s*.53;j.fillStyle='#0f0';j.strokeStyle='#0f0';j.lineWidth=s*.075;j.strokeText(c,s/2,y);j.fillText(c,s/2,y);g.globalCompositeOperation='source-over';g.drawImage(t,0,0);g.fillStyle='#ff0';g.fillText(c,s/2,y);const o={t:tex(e)};glyph.set(k,o);return o}
 Promise.race([document.fonts?.load?.('400 40px "Black Han Sans"',(T.w1+T.w2+T.w3+looks.map(l=>l.label).join('')||'가')),new Promise(r=>setTimeout(r,2500))]).catch(()=>{}).then(()=>{glyph.clear();fontOn=true})
 // 글자 자리. 첫 화면은 세 줄로 몸 앞뒤에, 나머지는 머리 위에 둥글게
 const chars=s=>[...String(s||'').replace(/\s/g,'')]
 const place=i=>{const l=looks[i],A=S.w/S.h,out=[];if(!T.big)return out;const wide=Math.min(A,.62)
  if(i===0){[[T.w1,.705,-.3],[T.w2,.17,.36],[T.w3,-.09,.4]].forEach(([s,y,z],r)=>{const c=chars(s).slice(0,6),w=Math.min(r?.19:.235,wide*1.72/Math.max(3,c.length));c.forEach((ch,k)=>out.push({ch,x:(k-(c.length-1)/2)*w*(r?1.02:1.06),y:y+Math.sin(k*2.1+r)*.014,z,s:w*1.14,r:Math.sin(k*3.7+r*2)*.07,q:k*.7+r}))})}
  else{const c=chars(l.label.split(/[ ·,+/]/)[0]).slice(0,5),m=c.length,w=Math.min(m>2?.27:.31,wide*1.9/Math.max(2.3,m));c.forEach((ch,k)=>{const u=m>1?k/(m-1)*2-1:0;out.push({ch,x:u*(wide-w*.5)*.98,y:.76-Math.abs(u)*(m<3?.17:.21),z:-.24+Math.abs(u)*.3,s:w*1.12,r:-u*.17,q:k})})}
  return out}
 const spots=[[-.33,.3,.3,.3,-.5],[.36,.16,.28,.36,.55],[-.36,-.18,.42,.38,-.25],[.34,-.42,.44,.32,.4],[-.24,.02,-.42,.24,.9],[.25,.42,-.4,.22,-.8]]
 /* 손끝 */
 let hold=null,th=0,v=0,drag=null,free=0,auto=calm?-1:1.15,run=null,trail=[],born=0
 const go=(i,ms=900)=>{const f=th;let to=Math.floor(th/n)*n+i;for(const c of [to-n,to+n])if(Math.abs(c-th)<Math.abs(to-th))to=c;run={f,to,t:0,ms:calm?1:ms*Math.min(2.2,Math.max(1,Math.abs(to-f)*.75))};v=0},touch=()=>{auto=-1;free=0}
 const px=e=>{const r=st.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 S.on2(st,'pointerdown',e=>{if(e.target.closest('button'))return;const [x,y]=px(e);touch();run=null;drag={x,y,id:e.pointerId,t:performance.now(),m:0};if(e.pointerType==='mouse')st.setPointerCapture?.(e.pointerId);trail.push({x,y,a:1,s:1})})
 S.on2(window,'pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const [x,y]=px(e),dx=x-drag.x,t=performance.now();drag.m+=Math.abs(dx);th+=dx/(S.w*.92);v=mix(v,dx/(S.w*.92)/Math.max(.008,(t-drag.t)/1000),.4);drag.x=x;drag.y=y;drag.t=t;trail.push({x,y,a:1})},{passive:true})
 for(const k of ['pointerup','pointercancel'])S.on2(window,k,e=>{if(!drag||e.pointerId!==drag.id)return;if(performance.now()-drag.t>90)v=0;if(k==='pointerup'&&drag.m<6)run=null,v=1.5;drag=null;v=clamp(v,-5,5);S.buzz(8)})
 S.on2(st,'keydown',e=>{if(e.target!==st)return;const k={ArrowRight:1,ArrowLeft:-1}[e.key];if(!k)return;e.preventDefault();touch();go((((Math.round(th)+k)%n)+n)%n,700)})
 S.on2(host,'click',e=>{const x=e.target.closest('[data-i]');if(!x)return;touch();if(x.closest('.in'))S.sc.scrollTo({top:S.top(st),behavior:'smooth'});go(+x.dataset.i)})
 /* 그리기 */
 const wire=canvas(q('.tr'),S);S.size(()=>{const r=Math.min(2,devicePixelRatio||1);cv.width=Math.round(st.clientWidth*r);cv.height=Math.round(S.h*r);gl.viewport(0,0,cv.width,cv.height)})
 const c3=h=>rgb(h).map(x=>x/255),D=3.3,use=(p,m)=>{gl.useProgram(p.p);gl.bindBuffer(gl.ARRAY_BUFFER,m.x);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.y);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0)},cast=(i,t,u)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u,i)}
 const relief=(m,f,o)=>{const u=body.u;cast(0,f.t,u.I);cast(1,f.h,u.H);gl.uniform2f(u.P,S.w/S.h,D);gl.uniform3f(u.M,o.x,o.y,o.z||0);gl.uniform3f(u.R,o.a,o.r||0,0);const h=o.h/f.full;gl.uniform3f(u.Z,h*f.r,h,o.h*(o.d||.1));gl.uniform1f(u.W,o.w||0);const C=o.k&&f.key;gl.uniform4f(u.K,C?f.key[0]:0,C?f.key[1]:0,C?f.key[2]:1,C?1:0);gl.uniform3fv(u.C,c3(o.k||'#ffffff'));gl.uniform2f(u.T,...f.px);for(const s of o.two?(Math.cos(o.a)>0?[-1,1]:[1,-1]):[1]){gl.uniform4f(u.X,o.flip?-1:1,s,o.two?.34:0,0);gl.uniform4f(u.B,o.b||0,o.o??1,f.flat?0:1,o.two&&s*Math.cos(o.a)<0?.8:1);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0)}}
 const LOW=-.62,TALL=1.21
 // 한 바퀴를 넷으로(앞·오른쪽·뒤·왼쪽) 나누거나, 앞모습만 있으면 반 바퀴마다 다음 사진으로
 const shot=k=>{const M=(x,m)=>((x%m)+m)%m;if(!round){const l=looks[M(k,n)];return {f:Ph[l.f],k:l.k}}
  const i=Math.floor(k/4),r=M(k,4),A=looks[M(i,n)],B=looks[M(i+1,n)],pick=(l,s,flip)=>({f:Ph[l[s]]||null,k:l.k,flip,l,s})
  if(!r)return pick(A,'f');if(r===1)return pick(A,'s').f?pick(A,'s'):pick(A,'f');if(r===2)return pick(B,'b').f?pick(B,'b'):pick(A,'b').f?pick(A,'b'):pick(B,'f');return pick(B,'s').f?pick(B,'s',true):pick(B,'f')}
 // 사람이 도는 각도: 손끝을 따라 도는 만큼(NEAR)과 새 자세가 돌아 들어오기 시작하는 각도(FAR)
 const step=round?4:1,NEAR=.42,FAR=round?.6:.8;let pose=null,yaw=0,vy=0,hop=0
 S.loop((dt,t)=>{
  if(!Ph[looks[0].f]){gl.clearColor(...c3('#f3f1ec'),1);gl.clear(gl.COLOR_BUFFER_BIT);return}
  born=Math.min(1,born+dt*1.4);const was=th;let fade=dt;if(hold){[th,v,t]=hold;fade=hold.new?1/30:0;hold.new=false}
  // 가만히 있으면 보이지 않는 손가락이 먼저 한 번씩 문질러 보인다
  if(!hold&&auto>0&&(auto-=dt)<=0&&ready>=need.length&&!run&&!drag){run={f:Math.round(th),to:Math.round(th)+1,t:0,ms:1500,show:true};auto=3.3}
  if(!hold&&auto<0&&!drag&&!run&&!calm&&(free+=dt)>9)auto=.01
  if(hold);else if(run){run.t+=dt*1000;const k=clamp(run.t/run.ms),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;th=mix(run.f,run.to,e);if(run.show&&k<.97)trail.push({x:S.w*mix(.14,.9,e),y:S.h*(.62-.1*Math.sin(e*Math.PI*2.2)),a:.9});if(k>=1)run=null;v=(th-was)/Math.max(dt,.001)}
  else if(!drag){th+=v*dt;v*=Math.pow(.05,dt);if(Math.abs(v)<.9){const to=Math.round(th),K=46;v+=((to-th)*K-v*11)*dt}if(!isFinite(th))th=0}
  if(!hold&&!drag&&!run&&Math.abs(v)<.002&&Math.abs(th-Math.round(th))<.001){th=Math.round(th);v=0}
  paintUI()
  const sway=drag||run||hold?0:Math.sin(t*1.1)*.012*(calm?0:1),at=th+sway,i0=Math.floor(at),fr=at-i0,A=looks[((i0%n)+n)%n],B=looks[(((i0+1)%n)+n)%n],asp=S.w/S.h,sp=Math.abs(v)
  use(back,one);gl.uniform3fv(back.u.A,c3(A.bg));gl.uniform3fv(back.u.B,c3(B.bg));gl.uniform4f(back.u.K,asp,n>1?ease(clamp((fr-.2)/.37))*1.7-.06:-1,0,0);gl.uniform2f(back.u.F,LOW-.015,.2);gl.drawElements(gl.TRIANGLES,one.n,gl.UNSIGNED_SHORT,0)
  // 글자와 소품은 지금 옷과 함께 돌아 들어오고 돌아 나간다
  const sets=[[((i0%n)+n)%n,fr,A],[(((i0+1)%n)+n)%n,fr-1,B]].map(([i,f,l])=>({i,l,ph:f*Math.PI*2,s:ease(clamp(1.3-Math.abs(f)*5.2))*ease(born)})).filter(x=>x.s>.01&&(n>1||x.i===0&&x.ph>-1)),far=[]
  for(const g of sets){const co=Math.cos(g.ph),si=Math.sin(g.ph),grow=1+(1-g.s)*.55
   if(fontOn)for(const e of place(g.i)){const X=e.x*grow,Z=e.z*grow;far.push({k:'w',z:Z*co-X*si,x:X*co+Z*si,y:e.y*(1+(1-g.s)*.2)+Math.sin(t*1.3+e.q)*.006,a:g.ph+Math.sin(t*.9+e.q*1.7)*.2,r:e.r,s:e.s*(.55+.45*g.s),g,e})}
   const f=Pr[g.i];if(f)spots.forEach((p,j)=>{const wide=clamp(asp/.46,1,1.55),X=p[0]*wide*grow,Z=p[2]*grow;far.push({k:'p',z:Z*co-X*si,x:X*co+Z*si,y:p[1]*grow+Math.sin(t*.8+j*1.9)*.014,a:Math.sin(g.ph+p[4]+Math.sin(t*.5+j)*.35)*.72,r:p[4]*.9+Math.sin(t*.7+j*2)*.08,h:p[3]*(.35+.65*g.s),g,f})})}
  far.sort((a,b)=>a.z-b.z);let last='';const paint=e=>{if(e.k==='w'){if(last!=='w')use(word,pile),last='w';const u=word.u,l=e.g.l;cast(0,letter(e.e.ch).t,u.I);gl.uniform2f(u.P,asp,D);gl.uniform3f(u.M,e.x,e.y,e.z);gl.uniform3f(u.R,e.a,e.r,0);gl.uniform3f(u.Z,e.s,e.s,e.s*.34);gl.uniform3fv(u.C,c3(l.ink));gl.uniform3fv(u.E,c3(sink(l.ink,.42)));gl.uniform1f(u.A,clamp(e.g.s*3.5));gl.drawElements(gl.TRIANGLES,pile.n,gl.UNSIGNED_SHORT,0)}else{if(last!=='p')use(body,few),last='p';relief(few,e.f,{x:e.x,y:e.y,z:e.z,a:e.a,r:e.r,h:e.h,d:.12,two:true,b:Math.min(.045,sp*.014),o:clamp(e.g.s*3.5)})}}
  // 얼굴 높이를 지나는 글자와 소품은 늘 사람 뒤로 돈다
  const hide=e=>e.z<0||(e.k==='w'?e.e.y>.5:e.y>.1);far.filter(hide).forEach(paint)
  // 사람. 얼굴이 상하지 않도록 흐리거나 겹치지 않고, 눌려 보이지 않는 각도까지만 돌린 뒤 다음 자세로 한 번에 바꾼다.
  // 바뀌는 움직임은 손끝의 자리가 아니라 시간으로 흘러서, 어디에서 멈춰도 한 장의 또렷한 사진으로 선다
  use(body,many);last='';const p=at*step;if(pose===null)pose=Math.round(p);else if(Math.abs(p-pose)>.54){const nx=Math.round(p),dir=Math.sign(nx-pose);pose=nx;if(!calm){yaw=-dir*FAR;vy=dir*2;hop=1}}
  const f=clamp((p-pose)/.54,-1,1),goal=NEAR*Math.sin(f*Math.PI/2);if(calm)yaw=goal;else for(let k=Math.ceil(fade*120),d=fade/Math.max(1,k);k-->0;){vy+=((goal-yaw)*430-vy*31)*d;yaw+=vy*d}hop*=Math.pow(.0004,fade)
  const s=shot(pose);if(s.f){const h=TALL*(s.f.cut?1.06:1)*(1+hop*.02),low=s.f.cut?-1.02:LOW;relief(many,s.f,{x:0,y:low+h/2+(1-ease(born))*-.05,a:clamp(yaw,-FAR,FAR),h,d:.085,w:clamp(v*.05,-.14,.14),k:s.k,flip:s.flip})}
  far.filter(e=>!hide(e)).forEach(paint)
  // 손끝이 지나간 자국
  const w2=wire;w2.clearRect(0,0,S.w,S.h);trail=trail.filter(p=>(p.a-=fade*1.7)>0).slice(-90);if(trail.length>2){w2.lineCap='round';w2.lineJoin='round';w2.strokeStyle=looks[now<0?0:now].fg;const L=[[]];for(const p of trail){if(p.s)L.push([]);L.at(-1).push(p)}for(const s of L)for(let i=2;i<s.length;i++){w2.lineWidth=1.5+s[i].a*11;w2.beginPath();w2.moveTo((s[i-2].x+s[i-1].x)/2,(s[i-2].y+s[i-1].y)/2);w2.quadraticCurveTo(s[i-1].x,s[i-1].y,(s[i-1].x+s[i].x)/2,(s[i-1].y+s[i].y)/2);w2.stroke()}}
 })
 paintUI(true)
 return {play:()=>{touch();go((((Math.round(th)+1)%n)+n)%n,1300)},to:(x,w=0,t=0,p)=>{hold=[x,w,t];hold.new=true;if(p)trail.push({x:p[0],y:p[1],a:1,s:p[2]})},ready:()=>ready>=need.length&&fontOn}
}

/* ───── 고객이 바꿀 수 있는 것과 필요한 재료 ─────
   [열쇠, 종류, 이름, 기본값, 조건]  종류: t 글 · p 고르기 · n 숫자 · f 켜고 끄기 · i 그림 · d 직접 그리기 · c 색
   c의 조건은 함께 보일 추천 색. 글자로 적으면 그 고르기 칸(tone)의 색들과 한 줄에 놓인다
   편집기는 이 표를 그대로 읽어 설정 칸을 만든다. 저장은 style.look.set */
const hues=o=>Object.fromEntries(Object.entries(o))
const conf={
app:{f:[['cut','i','왼쪽 위 로고 (배경 없는 PNG가 좋아요)',''],['title','t','첫 화면 큰 글','{이름}',24],['sub','t','큰 글 아래 작은 글','',40],['bg','c','포인트 색','',['#d6ff3d','#2b62ff','#ff5a36','#12b886','#191f28']],['tone','p','바탕','light',{light:'밝게',dark:'어둡게'}]],
 need:o=>[[!!o.photo,'첫 화면 카드에 들어갈 대표 사진','photo',1],[o.links.length+o.forms.length>0,'큰 단추가 될 링크','link'],[o.menu.some(m=>m.rows.some(r=>r.photo)),'아이콘 격자가 될 메뉴판 (사진 있는 것)','menuList']]},
card:{f:[['post','t','명함에 찍히는 직함','',14],['co','t','로고가 없을 때 명함 위쪽 글','',16],['save','t','큰 단추 글','연락처 저장',12],['bg','c','명함 옆면 색','',['#d6ff3d','#ff5a36','#12b886','#c9a24b','#14171c']],['cut','i','뒤쪽 명함에 찍힐 그림 (배경 없는 PNG가 좋아요)','']],
 need:o=>[[!!o.vcard,'큰 단추와 번호가 될 연락처 저장','vcard',1],[!!o.tel,'전화, 문자 단추가 될 전화·문자','contact'],[!!o.place,'주소와 지도 단추가 될 오시는 길','location'],[!!o.links.length,'홈페이지 단추가 될 링크','link'],[!!o.logo,'명함에 찍힐 로고','logo']]},
lock:{f:[['swipe','t','첫 화면 아래 안내','밀어서 {이름} 폰 구경하기',24],['news','t','SNS 알림 글','{이름}님이 새 게시물을 올렸어요',30],['reply','t','문의 칸 작은 글','{이름}에게 답장하기',20]],
 need:o=>[[!!o.photo,'배경이 될 대표 사진','photo',1],[o.links.length+o.sns.length+o.forms.length>1,'알림으로 뜰 링크나 SNS 2개','group',1],[o.gallery.length>1,'넘겨 볼 갤러리 사진 2장','gallery']]},
plan:{f:[['bg','c','배경색','',['#cfe0ee','#dfe8d8','#f3d9d2','#23314f','#1d1f24']],['shape','p','건물 모양','home',{home:'집',shop:'가게',studio:'작업실'}],['r1','t','첫째 방 (연락처)','',8],['r2','t','둘째 방 (대표 링크)','',8],['r3','t','셋째 방 (이력)','',8],['r4','t','넷째 방 (오시는 길)','',8],['r5','t','다섯째 방 (문의)','',8],['r6','t','여섯째 방 (SNS)','',8],['hint','t','첫 화면 아래 안내','내리면 명함이 집이 돼요',24],['code','t','오른쪽 위 작은 글','도면번호 A-01',16],['title','t','아래 구역 제목','지금까지 걸어온 길',20]],
 need:o=>[[!!o.vcard,'첫째 방에 들어갈 연락처 저장','vcard',1],[!!o.links.length,'둘째 방에 들어갈 링크','group'],[!!o.line.length,'셋째 방에 들어갈 이력','timeline'],[!!o.place,'넷째 방에 들어갈 오시는 길','location'],[!!o.forms.length,'다섯째 방에 들어갈 문의','inquiry'],[!!o.sns.length,'여섯째 방에 들어갈 SNS','sns']]},
type:{f:[['bg','c','글자판 색','','tone'],['word','t','큰 글자 (한두 단어)','',4],['go','t','첫 화면 아래 안내','글자 속으로 들어가 보세요',24],['btn','t','사진 위 단추','',12],['tone','p','글자판 색','mono',{mono:'검정·흰색·빨강',navy:'남색·크림',green:'초록·흰색',pink:'분홍·검정'}]],
 need:o=>[[pics(o).length>1||o.menu.flatMap(m=>m.rows).filter(r=>r.photo).length>1,'글자 뒤에 나올 사진 2장 이상','gallery',1],[!!o.menu.length,'사진마다 붙을 이름과 가격 (메뉴판)','menuList'],[!!o.forms.length,'사진 위 단추가 될 문의','inquiry']]},
slot:{f:[['bg','c','기계 색','','tone'],['say','t','전광판 큰 글','뭐 고를지 모르겠으면',16],['tip','t','전광판 작은 글','손잡이를 당겨 보세요',18],['sum','t','합계 앞에 붙는 글','오늘은 이렇게',14],['tone','p','기계 색','red',{red:'빨강',green:'초록',navy:'남색',black:'검정',pink:'분홍'}]],
 need:o=>[[reel(o).length>2,'돌아갈 사진 3장 (메뉴판 사진이 가장 좋아요)','menuList',1],[o.links.length+o.forms.length>0,'아래 큰 단추가 될 링크','group'],[!!o.logo,'이름 대신 보일 로고','logo']]},
run:{f:[['bg','c','형광색','','tone'],['shape','p','코스 모양','dog',{dog:'강아지',heart:'하트',star:'별',cup:'커피잔',draw:'직접 그리기'}],['path','d','손가락으로 코스 그리기',''],['fin','t','다 달리면 나오는 글 1','오늘 코스는',14],['name','t','다 달리면 나오는 글 2','',12],['end','t','다 달리면 나오는 글 3','이었어요',10],['km','n','거리 (km)',5,[1,42]],['hint','t','첫 화면 안내','스크롤로 달리기 ↓',14],['clock','f','시간과 페이스 보이기',true],['tone','p','형광색','lime',{lime:'라임',pink:'분홍',sky:'하늘',orange:'주황'}]],
 need:o=>[[o.links.filter(x=>x.photo).length>1,'길목마다 나올 사진 링크 2개','group',1],[!!o.forms.length,'번호표가 될 신청','application'],[!!o.stats.length,'요일과 장소를 적을 숫자 카드','statsBox']]},
globe:{f:[['bg','c','배경색','',['#ffdfe8','#d9efe4','#f6e7c8','#24335c','#3a1f33']],['fall','p','내리는 것','snow',{snow:'눈',petal:'벚꽃',gold:'금가루',leaf:'단풍'}],['base','p','받침 색','wine',{wine:'와인',green:'초록',navy:'남색',gold:'금색'}],['plate','t','받침 이름표','',16],['say','t','첫 화면 안내','좌우로 흔들어 보세요',20],['done','t','많이 흔들면 나오는 글','{이름}, 여기서 만나요',24]],
 need:o=>[[!!o.photo,'유리 안에 들어갈 대표 사진','photo',1],[!!o.forms.length,'아래 단추가 될 예약이나 문의','reservation'],[!!o.menu.length,'가격을 적을 메뉴판','menuList']]},
scoop:{f:[['bg','c','그릇 색','','tone'],['tex','p','떠먹는 것','yogurt',{yogurt:'요거트',choco:'초콜릿',matcha:'말차',straw:'딸기'}],['cut','i','아래에서 나올 그림 (배경 없는 PNG가 좋아요)',''],['tone','p','그릇 색','cherry',{cherry:'체리',forest:'초록',cocoa:'갈색',sky:'하늘'}],['say','t','처음 안내','손가락으로 떠먹어 보세요',18],['done','t','다 먹으면 나오는 글','잘 먹었습니다',16],['msg','t','그림 아래 글','',30]],
 need:o=>[[!!(o.photo||o.set.cut),'아래에서 나올 사진','photo',1],[!!o.menu.length,'가격을 적을 메뉴판','menuList'],[!!o.links.length,'아래에 이어질 사진 링크','group'],[!!o.logo,'이름 대신 보일 로고','logo']]},
water:{f:[['mode','p','물 만들기','mirror',{mirror:'사진 아래에 물 만들기',photo:'사진 속 물 쓰기'}],['line','n','물이 시작되는 높이 (아래에서 %)',38,[15,75]],['pair','f','갤러리 1·2번을 낮과 저녁 사진으로 쓰기',false],['a','t','왼쪽 글','낮',6],['b','t','오른쪽 글','저녁',6],['say','t','첫 화면 안내','해를 끌어 보세요',16]],
 need:o=>[[!!o.photo,'물 위에 비칠 대표 사진','photo',1],[!!o.forms.length,'아래 단추가 될 예약이나 문의','reservation'],[o.gallery.length>1,'아래에 이어질 갤러리 사진','gallery']]},
smash:{f:[['say','t','처음 안내','판을 세게 두드려 보세요',18],['w1','t','첫째 판 글자','하나',4],['w2','t','둘째 판 글자','둘',4],['w3','t','셋째 판 글자','셋',4],['w4','t','넷째 판 글자','넷',4],['win','t','다 깨면 나오는 글','성공!',8],['board','p','판','wood',{wood:'나무',dark:'짙은 나무',black:'먹칠한 판',red:'붉은 판'}],['belt','f','태권도 띠 보이기',false],['time','t','시간표 제목','이용 시간',12]],
 need:o=>[[!!o.forms.length,'다 깨면 나올 신청 단추','application',1],[!!o.hours.length,'시간표가 될 영업시간','hours'],[o.gallery.length>1,'아래에 이어질 갤러리 사진','gallery']]},
turn:{f:[['bg','c','배경색','',['#f3f1ec','#ff5b34','#1f5cff','#ffcb2b','#0d7a53']],['way','p','갤러리 사진 순서','each',{each:'한 장에 옷 한 벌',turn:'앞·옆·뒤가 한 벌'}],['k1','c','같은 옷 둘째 색','',['#ffd451','#ff5f7e','#a88bff','#6fb4ff']],['k2','c','같은 옷 셋째 색','',['#ff5f7e','#ffd451','#a88bff','#6fb4ff']],['k3','c','같은 옷 넷째 색','',['#a88bff','#ffd451','#ff5f7e','#6fb4ff']],['big','f','입체 글자 보이기',true],['w1','t','첫 화면 입체 글 첫 줄','손끝을',6],['w2','t','첫 화면 입체 글 둘째 줄','문질러',6],['w3','t','첫 화면 입체 글 셋째 줄','보세요',6]],
 need:o=>[[pics(o).length>1,'돌아가며 나올 전신 사진 2장 이상 (민무늬 배경이면 사람만 남겨요)','gallery',1],[!!o.menu.length,'사진 순서대로 붙을 이름과 가격, 떠다닐 소품 사진 (메뉴판)','menuList'],[o.forms.length+o.goods.length+o.links.length>0,'아래 큰 단추가 될 문의나 링크','inquiry']]},
develop:{f:[['bg','c','조명 색','',['#ff8a2b','#e0457a','#2f7bff','#1fa37a','#8a5cff']],['say','t','첫 화면 안내','사진을 잡고 흔들어 보세요',18],['tip','t','안내 아래 작은 글','흔들수록 빨리 떠올라요',20],['c1','t','사진 1 손글씨','',14],['c2','t','사진 2 손글씨','',14],['c3','t','사진 3 손글씨','',14],['c4','t','사진 4 손글씨','',14]],
 need:o=>[[pics(o).length>1,'떠오를 갤러리 사진 2장 이상','gallery',1],[!!o.forms.length,'아래 단추가 될 예약이나 문의','reservation'],[!!o.menu.length,'가격을 적을 메뉴판','menuList']]},
fridge:{f:[['bg','c','냉장고 색','','tone'],['tone','p','냉장고 색','yellow',{yellow:'노랑',mint:'민트',red:'빨강',cream:'크림',navy:'남색'}],['say','t','손잡이 옆 글','열어 보세요',10]],
 need:o=>[[o.goods.some(x=>x.photo)||o.menu.some(m=>m.rows.some(r=>r.photo)),'선반에 놓을 상품이나 사진 있는 메뉴','goods',1],[!!o.links.length,'문에 붙을 메모가 될 링크','group'],[!!o.logo,'이름 대신 붙을 로고','logo']]},
candle:{f:[['say','t','첫 화면 안내','불은 손님이 켜 주세요',18],['tip','t','초 옆 글','누르면 켜져요',12],['done','t','다 켜면 나오는 글','불이 다 켜졌어요',18]],
 need:o=>[[pics(o).length>2,'어둠 속에 놓일 사진 3장','gallery',1],[!!o.menu.length,'불빛으로 읽을 메뉴판','menuList'],[!!o.forms.length,'끝에 나올 예약 단추','reservation']]},
pet:{f:[['bg','c','아래쪽 배경색','','tone'],['ask','t','처음 말','저 좀 쓰다듬어 주실래요?',20],['a1','t','조금 쓰다듬으면','오, 손이 따뜻하네요',20],['a2','t','더 쓰다듬으면','거기요, 거기!',20],['a3','t','거의 다 되면','기분이 점점 좋아져요',20],['fast','t','너무 빠르면','앗, 조금만 천천히요',20],['ok','t','다 친해지면','이제 친해졌어요. 놀러 갈래요!',24],['ink','p','이름 글자색','light',{light:'흰색',dark:'진한 색'}],['tone','p','배경색','sand',{sand:'모래색',mint:'민트',pink:'분홍',gray:'회색'}]],
 need:o=>[[!!o.photo,'쓰다듬을 대표 사진','photo',1],[!!o.forms.length,'친해지면 나올 예약 단추','reservation',1],[!!o.menu.length,'가격을 적을 메뉴판','menuList']]},
rest:{f:[['bg','c','배경색','','tone'],['sec','n','쉬는 시간 (초)',10,[3,30]],['say','t','첫 글','{초}초만 아무것도 하지 마세요',24],['s1','t','쉬는 동안 1','숨을 한 번 크게 쉬고',16],['s2','t','쉬는 동안 2','어깨 힘을 빼고',16],['s3','t','쉬는 동안 3','물이 채워지는 걸 보세요',16],['s4','t','쉬는 동안 4','거의 다 왔어요',16],['move','t','움직이면','방금 움직였죠?',16],['gift','t','다 쉬면 나오는 글','잘 쉬었어요. 이 화면을 보여 주세요',40],['skip','t','건너뛰기 글','바빠서 그냥 볼게요',14],['tone','p','색','blue',{blue:'파랑',brown:'갈색',green:'초록',plum:'자주'}]],
 need:o=>[[!!pics(o).length,'다 쉬면 나올 사진','photo',1],[!!o.menu.length,'이어서 보일 메뉴판','menuList'],[!!o.logo,'가운데에서 채워질 로고','logo']]}
}
// 메뉴 사진 → 상품 사진 → 링크 사진 → 갤러리 순으로 쓸 만한 사진을 모은다
const pics=o=>o.gallery.length?o.gallery:o.photo?[o.photo]:[]
const reel=o=>{const m=o.menu.flatMap(m=>m.rows.filter(r=>r.photo)),g=o.goods.filter(x=>x.photo);const a=[...m,...g];return a.length>2?a:[...a,...[...o.links.filter(x=>x.photo),...pics(o).map((photo,i)=>({label:'',photo}))]].slice(0,8)}
const shelf=o=>{const g=o.goods.filter(x=>x.photo);if(g.length)return g;const m=o.menu.flatMap(m=>m.rows.map((r,i)=>({id:m.id,i:0,label:r.label,sub:r.body||'',price:r.price,photo:r.photo}))).filter(x=>x.photo);if(m.length)return m;const f=o.forms[0]||o.links[0]||{id:''};return pics(o).slice(0,3).map(photo=>({id:f.id,i:f.i||0,label:o.name,sub:o.job,price:'',photo}))}
const inks={turn:{bg:['#f3f1ec'],k1:['#e8e8e6'],k2:['#e8e8e6'],k3:['#e8e8e6']},app:{bg:['#2b62ff'],tone:{light:['#f2f4f6'],dark:['#101214']}},card:{bg:['#2b62ff']},type:{tone:{mono:['#0a0a0b','#efeeec','#d9261c'],navy:['#10204a','#f4ecdc','#c98f3a'],green:['#0f3d2e','#eef1ea','#e4b429'],pink:['#f7a8c4','#141013','#fbe3ea']}},slot:{tone:{red:['#b3121f'],green:['#146238'],navy:['#18307c'],black:['#1c1c20'],pink:['#d64580']}},run:{tone:{lime:['#d4f522'],pink:['#ff5fa2'],sky:['#4fd8ff'],orange:['#ff8a2b']}},globe:{base:{wine:['#a8485a'],green:['#2c7a58'],navy:['#33508f'],gold:['#c8963a']},bg:['#e3e8ee']},scoop:{tone:{cherry:['#6d0c2e'],forest:['#0f3b2a'],cocoa:['#3a1d10'],sky:['#0f3a66']},tex:{yogurt:['#fbf6ec'],choco:['#7d4a2c'],matcha:['#c3dc7c'],straw:['#ff8fae']}},smash:{board:{wood:['#c79a62'],dark:['#6e4a2a'],black:['#26221f'],red:['#8f2a1c']}},fridge:{tone:{yellow:['#f9dd66'],mint:['#bfe8d6'],red:['#e0453f'],cream:['#f6eedd'],navy:['#2b437f']}},pet:{tone:{sand:['#e6b94c'],mint:['#9ed8c2'],pink:['#f5b3c8'],gray:['#c9cfd8']},ink:{light:['#ffffff'],dark:['#2b2320']}},rest:{tone:{blue:['#0a2aa0','#cde6fb'],brown:['#4a2413','#f6e2c8'],green:['#0f4a35','#d6f1df'],plum:['#5b1140','#fbd6e8']}},plan:{bg:['#e7e2d8']},develop:{bg:['#c2301a']}}
// 지금 무대에 실제로 나오는 사진들. 편집기가 그 자리에서 바꿔 끼울 수 있게 순서대로 돌려준다
const shotsIn=(name,d)=>{
 const o=read(d),row=o.menu.flatMap(m=>m.rows).map(r=>r.photo).filter(Boolean)
 const a={app:()=>[o.photo,...o.links.map(x=>x.photo)],card:()=>[],lock:()=>[o.photo,...o.gallery],plan:()=>o.photo?[o.photo,...o.gallery]:o.gallery,type:()=>row.length>1?row:pics(o),slot:()=>reel(o).map(r=>r.photo),run:()=>o.links.slice(0,3).map(x=>x.photo),globe:()=>[o.photo],scoop:()=>[o.set.cut?'':o.photo,...o.links.map(x=>x.photo)],water:()=>[o.photo,...o.gallery],smash:()=>[o.gallery[1]||o.photo,...o.gallery],develop:()=>pics(o),turn:()=>[...pics(o),...row],fridge:()=>shelf(o).map(x=>x.photo),candle:()=>pics(o).slice(0,3),pet:()=>[o.photo,...o.gallery],rest:()=>[pics(o)[0],...o.gallery.slice(1,3)]}[name]?.()||[]
 return [...new Set(a.filter(Boolean))]
}
const fields=name=>conf[name]?.f.map(([k,type,label,base,rule])=>({k,type,label,base,rule}))||[]
const needs=(name,d)=>{const o=read(d);return (conf[name]?.need(o)||[]).map(([ok,text,add,must])=>({ok:!!ok,text,add,must:!!must}))}
// 고객이 적은 값이 있으면 그것, 없으면 기본값. {이름}은 대표문구로 바뀐다
function said(d,name,o){
 const v=o.set,T={}
 for(const [k,type,,base,rule] of conf[name].f){
  let x=v[k]
  if(type==='p')x=Object.hasOwn(rule,x)?x:base
  else if(type==='n')x=Number.isFinite(x)?clamp(Math.round(x),rule[0],rule[1]):base
  else if(type==='f')x=typeof x==='boolean'?x:base
  else if(type==='i')x=src(x)
  else if(type==='c')x=/^#[0-9a-f]{6}$/i.test(x)?x:''
  else x=typeof x==='string'&&x.trim()?x:base
  T[k]=type==='t'?String(x).replaceAll('{이름}',o.name):x
 }
 return T
}
// 로고: 배경이 비어 있으면 한 가지 색으로 찍고, 배경이 있으면 그림 그대로 보여 준다
const logoed=(host,s)=>{const n=host.querySelector('.lg');if(!n||!s)return;load(s).then(i=>{if(!i)return;const c=document.createElement('canvas');c.width=c.height=24;const g=c.getContext('2d');g.drawImage(i,0,0,24,24);let a;try{a=g.getImageData(0,0,24,24).data}catch{return}let hole=0;for(let k=3;k<a.length;k+=4)if(a[k]<40)hole++;if(hole<30){n.style.cssText+=';-webkit-mask:none;mask:none;background:url("'+s.replace(/"/g,'')+'") center/contain no-repeat'}})}
// 흰 배경에서 찍은 상품 사진은 가장자리부터 흰색을 지워 물건만 남긴다. 배경이 있는 사진이면 네모난 사진으로 둔다
const peel=(n,photo,free)=>load(n.getAttribute('src')).then(i=>{if(!i)return;const k=Math.min(1,640/Math.max(i.width,i.height)),w=Math.round(i.width*k),h=Math.round(i.height*k),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,w,h);let q;try{q=g.getImageData(0,0,w,h)}catch{return photo?.()}
 const a=q.data,spot=[[2,2],[w-3,2],[2,h-3],[w-3,h-3],[w>>1,2],[2,h>>1],[w-3,h>>1]].map(([x,y])=>(y*w+x)*4);if(spot.filter(p=>a[p+3]<20).length>4)return free?.()
 const pale=p=>{const r=a[p],b=a[p+1],l=a[p+2],m=Math.min(r,b,l);return m>226&&Math.max(r,b,l)-m<16};if(spot.filter(pale).length<6)return photo?.()
 const seen=new Uint8Array(w*h),stack=[];for(let x=0;x<w;x++)stack.push(x,(h-1)*w+x);for(let y=0;y<h;y++)stack.push(y*w,y*w+w-1)
 while(stack.length){const p=stack.pop();if(seen[p]||!pale(p*4))continue;seen[p]=1;const x=p%w;if(x)stack.push(p-1);if(x<w-1)stack.push(p+1);if(p>=w)stack.push(p-w);if(p<w*(h-1))stack.push(p+w)}
 for(let p=0;p<w*h;p++){if(seen[p]){a[p*4+3]=0;continue}const x=p%w;let near=0;if(x&&seen[p-1])near++;if(x<w-1&&seen[p+1])near++;if(p>=w&&seen[p-w])near++;if(p<w*(h-1)&&seen[p+w])near++;if(near)a[p*4+3]=near>2?0:near>1?90:170}
 g.putImageData(q,0,0);n.src=c.toDataURL('image/webp',.92);free?.()})

/* ───── 붙이기 ───── */
let styled=false
const sheet=()=>css.join('\n').replace(/(\d*\.\d*?[1-9])0+(?=[^\d])/g,'$1')
function mount(at,name,d,opt={}){
 if(!Object.hasOwn(acts,name))return null
 if(!styled){styled=true;const n=document.createElement('style');n.textContent=outer;document.head.append(n)}
 for(const f of used[name])window.GP_ME_LOOK?.fontCSS?.(f)
 const room=at.attachShadow({mode:'open'}),look=document.createElement('style'),host=document.createElement('div')
 at.classList.add('gpStage');look.textContent=sheet();host.className='gpAct a-'+name;room.append(look,host)
 const S=stage(host,{...opt,at}),extra=acts[name](host,d,S)||{}
 S.on2(host,'click',e=>{const n=e.target.closest('[data-go]');if(!n)return;const [id,i]=n.dataset.go.split('|');opt.go?.(id,+i)})
 return {end:S.end,host,...extra}
}
// 원래 페이지를 그린 자리에 연출을 얹는다
function apply(root,d){
 const name=d?.style?.look?.act;if(!Object.hasOwn(acts,name))return false
 const at=document.createElement('div')
 root.classList.add('actOn');root.append(at)
 const it=mount(at,name,d,{win:document.body.classList.contains('public'),go:(id,i)=>{const n=root.querySelector('[data-block="'+id+'"]')||(d.style.look.offer?.id===id&&root.querySelector('.lkOffer'));if(!n)return;const all=n.matches('button,a')?[n]:[...n.querySelectorAll('a[href],button')];(all[i]||all[0])?.click()}})
 // 넓은 화면에서는 양옆을 연출의 바탕색으로 어둡게 채운다
 if(document.body.classList.contains('public')){const m=getComputedStyle(it.host).backgroundColor.match(/[\d.]+/g);if(m)(root.closest('#screen')||document.body).style.setProperty('--surround','rgb('+m.slice(0,3).map(v=>Math.round(v*.8)).join()+')')}
 const made=root.querySelector('.badge');if(made){const a=made.cloneNode(true);a.className='made';if(document.querySelector('#gpDocument[data-show]')){a.href='/me/editor?start=1&act='+name;a.textContent='내 사진으로 이 연출 입혀 보기 ↗'}for(const f of [it.foot||it.host].flat())f.append(a.cloneNode(true))}
 return true
}
window.GP_ME_ACTS={list,mount,apply,fields,needs,shots:shotsIn,inks,words:(name,d)=>said(d,name,read(d)),drawn,road:k=>roads[k],has:n=>Object.hasOwn(acts,n)}
})()
