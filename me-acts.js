// 구조픽 ME 연출: 같은 글과 사진을 전혀 다른 방식으로 보여 주는 한 장짜리 무대
// 원래 페이지는 그대로 만들어 두고 가린다. 연출 안의 단추는 가려 둔 원래 단추를 눌러 주므로 신청, 저장, 통계가 똑같이 동작한다
;(()=>{
const list={lock:['잠금화면','링크가 알림으로 쌓여요'],plan:['도면','명함이 집으로 일어서요'],type:['글자 속으로','글자를 통과하면 사진이 열려요'],slot:['슬롯머신','손잡이를 당겨 메뉴를 뽑아요'],run:['달리는 코스','스크롤한 만큼 달려요'],scoop:['떠먹기','손가락으로 떠먹으면 아래가 보여요'],fridge:['냉장고','문을 열면 상품이 나와요'],candle:['촛불','손끝에 불을 들고 둘러봐요'],smash:['격파','송판을 깨면 띠가 올라가요'],rest:['10초 쉼','아무것도 안 하면 열려요'],pet:['쓰다듬기','천천히 쓰다듬으면 열려요'],water:['수면','해를 끌면 저녁이 돼요']}
const acts={},css=[]
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const src=v=>/^(data:image\/(jpeg|png|webp);base64,|\/assets\/|\/_blob\/|\/x\/|https:\/\/)/.test(v||'')?v:''
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),out=t=>1-Math.pow(1-t,3)
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches
const img=(s,alt='',c='')=>src(s)?`<img${c?` class="${c}"`:''} src="${esc(s)}" alt="${esc(alt)}" draggable="false">`:''
const ico=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const I={mail:ico('<path d="M3.5 5.5h17v13h-17zM4 6.5l8 6.5 8-6.500"/>'),link:ico('<path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>'),go:ico('<path d="M7 17 17 7M8.500 7H17v8.500"/>'),Instagram:ico('<rect x="4" y="4" width="16" height="16" rx="4.800"/><circle cx="12" cy="12" r="3.700"/><circle cx="16.700" cy="7.300" r=".7" fill="currentColor"/>'),YouTube:ico('<rect x="3" y="6" width="18" height="12.500" rx="3.800"/><path d="m10.300 9.300 4.800 2.950-4.800 2.950z" fill="currentColor"/>'),TikTok:ico('<path d="M13.500 4v10.700a3.300 3.300 0 1 1-3.300-3.300M13.500 4c.4 2.700 2 4.100 4.700 4.400"/>'),X:ico('<path d="m5 4.500 14 15M18.500 4.500l-13 15"/>'),'카카오톡':ico('<path d="M12 5c-4.700 0-8.300 2.700-8.300 6.200 0 2.200 1.500 4.100 3.800 5.200L6.800 20l3.900-2.500c.4 0 .9.100 1.300.100 4.700 0 8.300-2.800 8.300-6.300S16.700 5 12 5Z"/>'),'홈페이지':ico('<circle cx="12" cy="12" r="8.300"/><path d="M3.700 12h16.600M12 3.700c2.500 2.500 3.500 5.300 3.500 8.300s-1 5.800-3.500 8.300c-2.500-2.500-3.500-5.300-3.500-8.300s1-5.800 3.500-8.300"/>'),torch:ico('<path d="M8 3.500h8v3l-2 3.500v10.500h-4V10L8 6.500zM8 6.500h8"/>'),cam:ico('<path d="M4 8h3l1.500-2.500h7L17 8h3v11H4z"/><circle cx="12" cy="13.200" r="3.500"/>')}
// 문서에서 연출이 쓸 재료만 골라낸다
function read(d){
 const o={name:d.name||'',en:d.en||'',job:d.job||'',city:d.city||'',photo:src(d.photo),gallery:(d.gallery||[]).map(src).filter(Boolean),links:[],menu:[],goods:[],forms:[],sns:[],hours:[],line:[],stats:[],texts:[],vcard:null,place:null}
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
const tone={Instagram:'linear-gradient(45deg,#f9a13b,#e23a6d 52%,#8a3fd0)',YouTube:'#ec2323',TikTok:'#111',X:'#111','카카오톡':'#ffe03b;color:#241c08','홈페이지':'#2b62ff'}
const badge=x=>x.photo?img(x.photo):I[x.label]||I.link
acts.lock=(host,d,S)=>{
 const o=read(d),mail=o.forms[0],ns=[...o.links.slice(0,2),...(o.sns[0]?[{...o.sns[0],sub:o.name+'님이 새 게시물을 올렸어요'}]:[]),...(mail?[{...mail,label:mail.label,sub:mail.sub}]:[])].slice(0,3),shots=o.gallery.length?o.gallery:[o.photo]
 host.innerHTML=`<div class="bg">${img(o.photo,o.name)}<div class="torch"></div></div>
<section class="lk"><h1 class="tm"><small></small><b></b></h1><div class="ns">${ns.map((x,i)=>b(x,'n',`<i class="ic" style="background:${tone[x.label]||'#1b1718'}">${x.kind?I.mail:badge(x)}</i><b>${esc(x.label)}</b><time>${['지금','2분 전','오늘'][i]}</time><span>${esc(x.sub||'눌러서 바로 보기')}</span>`).replace('class="n"',`class="n" style="--i:${i}"`)).join('')}</div>
<div class="ft"><button type="button" class="tc" aria-label="손전등" aria-pressed="false">${I.torch}</button><p>밀어서 ${esc(o.name)} 폰 구경하기</p><button type="button" class="cm" aria-label="사진 넘기기">${I.cam}</button></div></section>
<section class="hm"><button type="button" class="wg" aria-label="다음 사진">${shots.map((s,i)=>img(s,'',i?'':'on')).join('')}<span>${esc(o.job)}<small></small></span></button>
<div class="ap">${[...o.sns,...o.links].map(x=>b(x,'',`<i class="ic" style="background:${tone[x.label]||'#fff'}">${badge(x)}</i>${esc(x.label)}`)).join('')}</div>
${mail?b(mail,'rp',`<small>${esc(o.name)}에게 답장하기</small><b>${esc(mail.sub||mail.label)}</b><i>${esc(mail.label)} 보내기</i>`):''}</section><div class="fl"></div>`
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
.a-plan .pin{perspective:1100px;background:radial-gradient(120% 70% at 50% 34%,#f3efe7,#ddd6ca);touch-action:pan-y;cursor:grab}
.a-plan .pin.dark::before{opacity:1}.a-plan .pin::before{content:"";position:absolute;inset:0;background:radial-gradient(110% 70% at 50% 40%,#3a3431,#171412);opacity:0;transition:opacity .9s}
.a-plan .hd{position:absolute;z-index:3;left:calc(var(--u)*24);right:calc(var(--u)*24);top:calc(var(--u)*34);display:flex;justify-content:space-between;align-items:flex-start;transition:color .6s}.a-plan .dark .hd,.a-plan .dark .cp{color:#f6efe4}
.a-plan .hd h1{font-size:calc(var(--u)*40);line-height:1.08;letter-spacing:-.06em;font-weight:800}.a-plan .hd p{font-size:calc(var(--u)*14.500);line-height:1.5;margin-top:6px}.a-plan .hd span{font-size:calc(var(--u)*12.500);text-align:right;line-height:1.55;font-variant-numeric:tabular-nums}
.a-plan .wd{position:absolute;left:50%;top:50%;width:320px;height:440px;margin:-196px 0 0 -160px;transform-style:preserve-3d;transform-origin:50% 50%;will-change:transform}
.a-plan .cd{position:absolute;inset:-34px -22px -54px;background:#fdfbf6;box-shadow:0 2px 3px rgba(60,46,30,.18),0 34px 60px rgba(60,46,30,.24);transition:opacity .5s,background .8s}.a-plan .dark .cd{background:#4a3f37}
.a-plan svg.ln{position:absolute;inset:-34px -22px -54px;width:364px;height:528px;overflow:visible}
.a-plan .ln :is(path,line,circle){fill:none;stroke:#1d1a17;vector-effect:non-scaling-stroke}.a-plan .ln .wl{stroke-width:5}.a-plan .ln .th{stroke-width:1;opacity:.55}.a-plan .ln .rd{stroke:var(--red);stroke-width:1.2}.a-plan .ln text{font-size:10.500px;fill:#1d1a17;font-weight:600;letter-spacing:0}.a-plan .ln .rt{fill:var(--red);font-size:9.500px}.a-plan .dark .ln{opacity:.42}
.a-plan .rm{position:absolute;transition:background .5s;background:transparent;cursor:pointer;transform:translateZ(.6px)}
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
acts.plan=(host,d,S)=>{
 const o=read(d),W=320,H=440
 // 방: 자리와 담을 내용
 const R=[['현관',0,340,128,100,o.vcard&&{t:'연락처 저장',h:o.vcard.label,p:o.vcard.phone,x:o.vcard}],['거실',0,164,204,176,{t:'작업',h:o.links[0]?.label||'작업 보기',p:o.links[0]?.sub,x:o.links[0]}],['서재',0,0,186,164,{t:'이력',h:o.line[0]?.label,p:o.line[0]?.when}],['마당',186,0,134,164,o.place&&{t:'오시는 길',h:o.place.address,p:'누르면 지도가 열려요',x:o.place}],['부엌',204,164,116,176,o.forms[0]&&{t:'차 한잔',h:o.forms[0].label,p:o.forms[0].sub,x:o.forms[0]}],['작업실',128,340,192,100,o.sns[0]&&{t:'요즘 짓는 것',h:o.sns[0].label,p:'현장 사진이 올라와요',x:o.sns[0]}]]
 const D=62,Wl=[[0,0,W,0],[W,0,W,H],[0,H,30,H],[84,H,W,H],[0,0,0,H],[186,0,186,54],[186,108,186,164],[0,164,64,164],[118,164,204,164],[204,164,W,164,1],[204,164,204,214],[204,276,204,340],[0,340,36,340],[92,340,176,340],[232,340,W,340],[128,340,128,384],[128,424,128,440]]
 const arc=(x,y,r,a)=>`<path class="th" pathLength="1" d="M${x} ${y}l${a[0]*r} ${a[1]*r}A${r} ${r} 0 0 ${a[4]} ${x+a[2]*r} ${y+a[3]*r}"/>`
 host.innerHTML=`<section class="go3"><div class="pin"><header class="hd"><div><h1>${esc(o.vcard?.label||o.name)}</h1><p>${esc(o.job)}</p></div><span>도면번호 A-01<br>축척 1:100</span></header>
<div class="wd"><div class="cd"></div><svg class="ln" viewBox="-22 -34 364 528" aria-hidden="true"><g>${Wl.map(([a,c,e,f])=>`<line class="wl" pathLength="1" x1="${a}" y1="${c}" x2="${e}" y2="${f}"/>`).join('')}${arc(84,440,54,[0,-1,-1,0,0])}${arc(186,54,54,[-1,0,0,1,0])}${arc(64,164,54,[0,1,1,0,0])}${arc(204,276,62,[-1,0,0,-1,1])}${arc(36,340,56,[0,-1,1,0,1])}${arc(176,340,56,[0,1,1,0,0])}
<g class="th">${[[222,24,16],[284,40,11],[232,112,9]].map(([x,y,r])=>`<circle class="th" pathLength="1" cx="${x}" cy="${y}" r="${r}"/><circle class="th" pathLength="1" cx="${x}" cy="${y}" r="${r*.45}"/>`).join('')}<path class="th" pathLength="1" d="M18 22h54v26H18zM120 18h48v84h-48zM132 18v84M20 200h30v98H20zM50 226h34v46H50zM214 172h98v24h-98zM246 172v24M286 172v24M230 232h56v44h-56zM150 358h72v28h-72zM252 366h46v56h-46z"/></g>
<path class="rd" pathLength="1" d="M0 -18H320M0 -23v10M186 -23v10M320 -23v10M-13 0V440M-18 0h10M-18 164h10M-18 340h10M-18 440h10"/><text class="rt" x="82" y="-22">5,800</text><text class="rt" x="242" y="-22">4,200</text><text class="rt" transform="translate(-16 92) rotate(-90)">5,100</text><text class="rt" transform="translate(-16 266) rotate(-90)">5,500</text></g>
<text x="0" y="470" style="font-size:12px;font-weight:750">${esc(o.name)}</text><text x="320" y="470" text-anchor="end">${esc(o.vcard?.phone||'')}</text></svg>
${R.map(([n,x,y,w,h],i)=>`<button type="button" class="rm" data-r="${i}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><b>${n}</b></button>`).join('')}
${Wl.map(([a,c,e,f,g])=>{const L=Math.hypot(e-a,f-c),v=a===e;return `<div class="wa" style="left:${a}px;top:${c}px;width:${L}px;height:${D}px;transform:rotateZ(${v?90:0}deg) rotateX(90deg)"><i style="background:${g?'linear-gradient(90deg,#f7f1e6 0 12%,rgba(255,236,200,.35) 12% 88%,#f7f1e6 88%)':v?'linear-gradient(0deg,#d9d0c1,#efe8db)':'linear-gradient(0deg,#e9e1d3,#fffdf8)'}"></i></div>`}).join('')}</div>
<div class="cp"><p class="hint">내리면 명함이 집이 돼요</p><div class="in" aria-live="polite"></div></div></div></section>
<section class="sh">${o.photo?`<div class="me">${img(o.photo,o.vcard?.label||o.name)}<div><b>${esc(o.vcard?.label||o.name)}</b><p>${esc(o.vcard?.org||o.job)}</p></div></div>`:''}<h2>지금까지<br>이렇게 지었어요</h2><div class="tl">${o.line.map(r=>`<div><span>${esc(r.when)}</span><div style="display:block;border:0;padding:0">${esc(r.label)}<p>${esc(r.body)}</p></div></div>`).join('')}</div>
${o.gallery.length?`<div class="ph">${o.gallery.map(s=>img(s,'작업 사진')).join('')}</div>`:''}
${o.vcard?b(o.vcard,'sv',`<span>${esc(o.vcard.label)} 연락처 저장</span>${I.go}`):''}<p class="no">${[o.vcard?.org,o.vcard?.phone,o.vcard?.email,o.place?.address].filter(Boolean).map(esc).join('<br>')}</p></section>`
 const q=s=>host.querySelector(s),pin=q('.pin'),wd=q('.wd'),walls=[...host.querySelectorAll('.wa i')],rooms=[...host.querySelectorAll('.rm')],lines=[...host.querySelectorAll('.ln [pathLength]')],box=q('.in'),sec=q('.go3')
 let yaw=0,vy=0,drag=null,cur=-1,p=0,draw=calm?1:0,pick=-1
 lines.forEach(n=>{n.style.strokeDasharray=1})
 const show=i=>{if(i===cur)return;cur=i;rooms.forEach((n,k)=>n.classList.toggle('on',k===i));const c=R[i]?.[5];box.classList.toggle('on',!!c);q('.hint').style.opacity=c?0:1;if(c)box.innerHTML=`<small>${esc(R[i][0])} · ${esc(c.t)}</small><h3>${esc(c.h)}</h3><p>${esc(c.p||'')}</p>${c.x?b(c.x,'',I.go).replace('class=""',`class="" aria-label="${esc(c.t)}"`):''}`}
 const paint=()=>{
  const k=Math.min(1.12,S.w/390)*Math.min(1,S.h/760),t=ease(clamp((p-.06)/.34)),up=out(clamp((p-.18)/.34))
  wd.style.transform=`translateY(${mix(0,-26,t)}px) scale(${mix(.92,.77,t)*k}) rotateX(${mix(0,57,t)}deg) rotateZ(${mix(-3,-38,t)*1+yaw}deg)`
  walls.forEach(n=>{n.style.transform=`translateY(${0}px) scaleY(${up})`;n.style.visibility=up<.01?'hidden':''})
  pin.classList.toggle('dark',p>.5)
  lines.forEach((n,i)=>{n.style.strokeDashoffset=1-clamp(draw*2.2-i/lines.length*1.2)})
  const i=p<.54?-1:Math.min(R.length-1,Math.floor((p-.54)/.46*R.length));show(pick>=0?pick:i)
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
.a-type .sn{display:flex;gap:calc(var(--u)*22);justify-content:center;padding-top:calc(var(--u)*28);font-size:calc(var(--u)*18)}
`)
acts.type=(host,d,S)=>{
 const o=read(d),rows=o.menu[0]?.rows||[],word=[...(o.en||o.name).replace(/\s/g,'')].slice(0,4),pics=o.gallery.length?o.gallery:[o.photo],L=o.links[0]
 const pal=[['#0a0a0b','#ffffff'],['#efeeec','#0a0a0b'],['#d9261c','#ffffff'],['#0a0a0b','#ffffff']]
 host.innerHTML=word.map((c,i)=>`<section class="z"><div class="pin">${img(pics[i%pics.length],rows[i]?.label||o.name)}<canvas aria-hidden="true"></canvas>${i?'':`<h1 class="hd" style="--c:${pal[0][1]}"><span>${esc(o.name)}</span><span>${esc(o.job)}</span></h1><p class="sw" style="--c:${pal[0][1]}">글자 속으로 들어가 보세요</p>`}<div class="lb"><b>${esc(rows[i]?.label||'')}</b><span>${won(rows[i]?.price)}${o.forms[0]?b(o.forms[0],'','사이즈 묻기'):''}</span></div></div></section>`).join('')+
`<section class="en"><h2>${esc(word.join(''))}</h2><div class="rw">${rows.map((r,i)=>`<div>${img(pics[i%pics.length])||'<i></i>'}<span>${esc(r.label)}</span><span>${won(r.price)}</span></div>`).join('')}</div>${o.forms[0]?b(o.forms[0],'fm',esc(o.forms[0].label)):''}<div class="sn">${o.sns.map(x=>b(x,'',I[x.label]||I.link).replace('class=""',`class="" aria-label="${esc(x.label)}"`)).join('')}</div></section>`
 const F='900 100px "Pretendard Variable",Pretendard,"Arial Black",sans-serif',secs=[...host.querySelectorAll('.z')].map((n,i)=>({n,pin:n.firstElementChild,c:n.querySelector('canvas'),ch:word[i],bg:pal[i%pal.length][0]}))
 // 글자 획 가운데 한 점을 찾아 그 점으로 파고든다
 const spot=ch=>{const c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d',{willReadFrequently:true});g.font=F;g.textAlign='center';g.textBaseline='alphabetic';const m=g.measureText(ch),h=m.actualBoundingBoxAscent;g.fillText(ch,80,120);const a=g.getImageData(0,0,160,160).data,ink=(x,y)=>x>=0&&y>=0&&x<160&&y<160&&a[(y*160+x)*4+3]>200;let best=[0,80,80];for(let y=20;y<130;y+=2)for(let x=20;x<140;x+=2){if(!ink(x,y))continue;let r=1;while(r<40&&ink(x+r,y)&&ink(x-r,y)&&ink(x,y+r)&&ink(x,y-r)&&ink(x+(r*.7|0),y+(r*.7|0))&&ink(x-(r*.7|0),y-(r*.7|0)))r++;if(r>best[0])best=[r,x,y]}return {x:best[1]-80,y:best[2]-120,r:best[0],w:m.actualBoundingBoxLeft+m.actualBoundingBoxRight,h,l:m.actualBoundingBoxLeft}}
 const paint=x=>{
  const p=S.pass(x.n);if(!x.g||p===x.p)return;x.p=p
  const g=x.g,w=x.w,h=x.h,m=x.m;g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);x.pin.classList.toggle('on',p>.72);x.pin.classList.toggle('go',p>.12)
  if(p>=.8)return
  const base=Math.min(w*1.02/m.w,h*.66/m.h),end=Math.hypot(w,h)*.62/m.r,t=clamp(p/.8),s=base*Math.pow(end/base,t*t*(1.6-.6*t))
  // 처음엔 글자가 화면 가운데, 갈수록 파고들 점이 가운데로 온다
  const k=clamp(t*1.5),cx=mix((m.l-m.w/2),m.x*-1*0+0,1)*0,ox=mix(-(m.w/2-m.l),-m.x,k),oy=mix(m.h/2,-m.y,k)
  g.fillStyle=x.bg;g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-out';g.save();g.translate(w/2+cx,h/2);g.scale(s,s*mix(Math.max(1,h*.8/(m.h*base)),1,clamp(t*1.6)));g.font=F;g.textAlign='center';g.fillText(x.ch,ox,oy);g.restore()
 }
 const ready=()=>{for(const x of secs){x.m=spot(x.ch);x.g=canvas(x.c,S,(g,w,h)=>{x.w=w;x.h=h;x.p=-1});x.w=x.c.offsetWidth;x.h=x.c.offsetHeight;x.p=-1;paint(x)}const t=host.querySelector('.en h2');const f=()=>{t.style.transform='';t.style.display='inline-block';t.style.fontSize='100px';t.style.fontSize=100*(S.w-44*S.w/390)/t.offsetWidth+'px';t.style.display=''};S.size(f)}
 ;(document.fonts?.load?document.fonts.load(F,word.join('')).catch(()=>{}):Promise.resolve()).then(()=>{ready();S.scroll(()=>secs.forEach(paint));S.size(()=>secs.forEach(x=>{x.p=-1;paint(x)}))})
}

/* ───── 슬롯머신 ───── */
css.push(`
.a-slot{--r:#b3121f;--c:#fff3dc;--y:#ffc62e;background:var(--r);color:var(--c);font-family:"Do Hyeon","Pretendard Variable",sans-serif;font-synthesis:none}
.a-slot .top{position:relative;min-height:var(--h);padding:calc(var(--u)*26) calc(var(--u)*18) calc(var(--u)*22);display:flex;flex-direction:column;align-items:center;justify-content:space-between;overflow:hidden;background:repeating-conic-gradient(from 0deg at 50% 46%,#a50e1a 0 10deg,#b8142200 10deg 20deg),radial-gradient(80% 60% at 50% 46%,#d92432,#a40d19)}
.a-slot .lg{width:calc(var(--u)*190);height:calc(var(--u)*158);background:var(--c);-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat}.a-slot h1.tx{font-size:calc(var(--u)*56);font-weight:400;line-height:1.1}
.a-slot .mc{position:relative;width:calc(var(--u)*318);margin-right:calc(var(--u)*34);border-radius:calc(var(--u)*34);padding:calc(var(--u)*24) calc(var(--u)*18) calc(var(--u)*18);background:linear-gradient(180deg,#fff,#d8d8da 8%,#f6f6f7 16%,#a9abb0 52%,#ededee 60%,#c3c4c8);box-shadow:0 calc(var(--u)*28) calc(var(--u)*50) rgba(60,0,6,.55),inset 0 0 0 calc(var(--u)*2) rgba(255,255,255,.7)}
.a-slot .bl{position:absolute;inset:calc(var(--u)*7);border-radius:calc(var(--u)*28);pointer-events:none}.a-slot .bl i{position:absolute;width:calc(var(--u)*9);height:calc(var(--u)*9);margin:calc(var(--u)*-4.500);border-radius:50%;background:#8b6a1c;box-shadow:inset 0 0 0 1px rgba(0,0,0,.2)}.a-slot .bl i.on{background:#fff6c9;box-shadow:0 0 calc(var(--u)*9) calc(var(--u)*3) #ffd34a}
.a-slot .wn{position:relative;display:grid;grid-template-columns:repeat(3,1fr);gap:calc(var(--u)*5);height:calc(var(--u)*214);border-radius:calc(var(--u)*14);overflow:hidden;background:#1b0507;padding:0 calc(var(--u)*5);box-shadow:inset 0 0 0 calc(var(--u)*4) #2a0609}
.a-slot .wn::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,2,4,.86),rgba(20,2,4,.12) 26%,rgba(255,255,255,.12) 44%,rgba(20,2,4,0) 56%,rgba(20,2,4,.12) 74%,rgba(20,2,4,.86));pointer-events:none}
.a-slot .wn::before{content:"";position:absolute;z-index:2;left:0;right:0;top:50%;height:calc(var(--u)*2.500);margin-top:-1px;background:var(--y);opacity:.9;box-shadow:0 0 10px var(--y)}
.a-slot .rl{overflow:hidden}.a-slot .st{will-change:transform}.a-slot .st img{width:100%;height:calc(var(--u)*118);object-fit:cover;border-radius:calc(var(--u)*8);margin-bottom:calc(var(--u)*6)}
.a-slot .led{margin-top:calc(var(--u)*14);background:#1b0507;color:var(--y);border-radius:calc(var(--u)*12);padding:calc(var(--u)*11) calc(var(--u)*10);text-align:center;font-size:calc(var(--u)*22);line-height:1.25;min-height:calc(var(--u)*76);display:grid;place-content:center;text-shadow:0 0 12px rgba(255,190,40,.55)}.a-slot .led small{display:block;font-size:calc(var(--u)*17);color:var(--c);text-shadow:none}
.a-slot .lv{position:absolute;right:calc(var(--u)*-46);top:calc(var(--u)*60);width:calc(var(--u)*60);height:calc(var(--u)*200);touch-action:none;cursor:grab;z-index:3}.a-slot .lv:active{cursor:grabbing}
.a-slot .lv::before{content:"";position:absolute;left:0;top:calc(var(--u)*96);width:calc(var(--u)*24);height:calc(var(--u)*50);border-radius:0 calc(var(--u)*12) calc(var(--u)*12) 0;background:linear-gradient(180deg,#f4f4f5,#8f9197 60%,#d6d7da)}
.a-slot .lv span{position:absolute;left:calc(var(--u)*14);top:calc(var(--u)*120);width:calc(var(--u)*11);height:calc(var(--u)*108);margin-top:calc(var(--u)*-108);transform-origin:50% 100%;transform:scaleY(var(--k,1));background:linear-gradient(90deg,#8f9197,#fff 40%,#9a9ca2)}
.a-slot .lv i{position:absolute;left:calc(var(--u)*-3);top:0;width:calc(var(--u)*46);height:calc(var(--u)*46);border-radius:50%;background:radial-gradient(circle at 34% 28%,#fff 0 6%,#ff7a7f 14%,#e01c2b 44%,#86060f);box-shadow:0 8px 14px rgba(0,0,0,.35);transform:translateY(var(--d,0px))}
.a-slot .lv b{position:absolute;right:calc(var(--u)*6);top:calc(var(--u)*-34);font-weight:400;font-size:calc(var(--u)*17);white-space:nowrap;animation:slB 1s ease-in-out infinite}@keyframes slB{50%{transform:translateY(8px)}}.a-slot .done .lv b{opacity:0}
.a-slot .od{width:100%;background:var(--y);color:#3a0508;border-radius:calc(var(--u)*20);padding:calc(var(--u)*18);font-size:calc(var(--u)*22);text-align:center;box-shadow:0 calc(var(--u)*6) 0 #a87400;transition:transform .12s,box-shadow .12s}.a-slot .od:active{transform:translateY(calc(var(--u)*5));box-shadow:0 1px 0 #a87400}
.a-slot .ck{height:calc(var(--u)*36);background:conic-gradient(var(--c) 25%,#1b0507 0 50%,var(--c) 0 75%,#1b0507 0) 0 0/calc(var(--u)*36) calc(var(--u)*36)}
.a-slot .mn{background:var(--c);color:var(--r);padding:calc(var(--u)*44) calc(var(--u)*22) calc(var(--u)*10)}.a-slot .mn h2{font-size:calc(var(--u)*60);font-weight:400;line-height:1}.a-slot .mn ul{list-style:none;margin:calc(var(--u)*18) 0 calc(var(--u)*34)}.a-slot .mn li{display:flex;align-items:baseline;gap:8px;font-size:calc(var(--u)*24);padding:calc(var(--u)*8) 0}.a-slot .mn li::before{content:"";order:1;flex:1;border-bottom:3px dotted currentColor;opacity:.5}.a-slot .mn li b{order:2;font-weight:400}
.a-slot .lc{position:relative;display:block;width:100%}.a-slot .lc img{width:100%;aspect-ratio:16/11;object-fit:cover}.a-slot .lc span{position:absolute;left:0;right:0;bottom:0;padding:calc(var(--u)*50) calc(var(--u)*22) calc(var(--u)*20);background:linear-gradient(0deg,rgba(60,0,6,.85),transparent);color:var(--c);font-size:calc(var(--u)*26);display:flex;justify-content:space-between;align-items:center}
.a-slot .cf{position:absolute;inset:0;pointer-events:none;z-index:5}
`)
acts.slot=(host,d,S)=>{
 const o=read(d),all=o.menu.flatMap(m=>m.rows.map(r=>({...r,id:m.id}))),it=all.filter(r=>r.photo),n=it.length,logo=src(d.style?.extra?.logo),go=o.links[0]||o.forms[0]
 const strip=()=>Array.from({length:3},()=>it.map(r=>img(r.photo)).join('')).join('')
 host.innerHTML=`<section class="top">${logo?`<h1 class="lg" role="img" aria-label="${esc(o.name)}" style="--m:url('${esc(logo)}')"></h1>`:`<h1 class="tx">${esc(o.name)}</h1>`}
<div class="mc"><div class="bl"></div><div class="wn">${[0,1,2].map(()=>`<div class="rl"><div class="st">${strip()}</div></div>`).join('')}</div><div class="led" aria-live="polite">뭐 먹을지 모르겠으면<small>손잡이를 당겨 보세요</small></div>
<button type="button" class="lv" aria-label="손잡이 당기기"><b>당겨요</b><span></span><i></i></button></div>
${go?b(go,'od',esc(go.label)):''}<canvas class="cf" aria-hidden="true"></canvas></section><div class="ck"></div>
<section class="mn">${o.menu.map(m=>`<h2>${esc(m.title)}</h2><ul>${m.rows.map(r=>`<li>${esc(r.label)}<b>${won(r.price)}</b></li>`).join('')}</ul>`).join('')}</section>
${o.links.find(x=>x.photo)?(x=>b(x,'lc',`${img(x.photo,x.label)}<span>${esc(x.label)}<em style="font-style:normal;font-size:.75em">${o.hours[0]?esc(o.hours[0].open+'~'+o.hours[0].close):''}</em></span>`))(o.links.find(x=>x.photo)):''}`
 const q=s=>host.querySelector(s),st=[...host.querySelectorAll('.st')],mc=q('.mc'),led=q('.led'),lv=q('.lv'),bulbs=q('.bl');let step=1,R=[0,1,2].map(i=>({y:i%n,v:0,on:false})),busy=false,hot=0,dots=[],bits=[],down=0,drag=null
 S.size(()=>{step=(st[0].firstElementChild.offsetHeight||118)+6*S.w/390;const w=bulbs.offsetWidth,h=bulbs.offsetHeight,g=22*S.w/390,P=[];for(let x=g;x<w-g/2;x+=g)P.push([x,0]);for(let y=g;y<h-g/2;y+=g)P.push([w,y]);for(let x=w-g;x>g/2;x-=g)P.push([x,h]);for(let y=h-g;y>g/2;y-=g)P.push([0,y]);bulbs.innerHTML=P.map(p=>`<i style="left:${p[0]}px;top:${p[1]}px"></i>`).join('');dots=[...bulbs.children]})
 const g=canvas(q('.cf'),S,(g,w,h)=>{g.w=w;g.h=h});g.w||=S.w;g.h||=S.h
 const put=()=>st.forEach((e,i)=>{const y=((R[i].y%n)+n)%n;e.style.transform=`translateY(${-(y+n)*step+(q('.wn').offsetHeight-step)/2+3}px)`;e.style.filter=R[i].v>9?`blur(${Math.min(5,R[i].v/5)}px)`:''})
 const spin=()=>{if(busy)return;busy=true;mc.parentElement.classList.add('done');led.innerHTML='두구두구두구';S.buzz([20,40,20]);R.forEach((r,i)=>{r.from=r.y;r.to=Math.floor(r.y)+n*(5+i*3)+Math.floor(Math.random()*n);r.t=0;r.len=1.5+i*.55;r.on=true})}
 const stop=()=>{busy=false;hot=2.4;const pick=R.map(r=>it[((Math.round(r.y)%n)+n)%n]),same=pick.every(p=>p===pick[0]),cnt={};pick.forEach(p=>cnt[p.label]=(cnt[p.label]||0)+1);const sum=pick.reduce((a,p)=>a+(+String(p.price).replace(/\D/g,'')||0),0);led.innerHTML=(same?'잭팟! ':'')+Object.entries(cnt).map(([k,v])=>esc(k)+(v>1?' '+v+'개':'')).join(', ')+`<small>오늘은 이렇게 ${sum.toLocaleString('ko-KR')}원</small>`;S.buzz([60,50,120]);for(let i=0;i<(same?140:60);i++)bits.push({x:S.w/2,y:S.h*.46,vx:(Math.random()-.5)*620,vy:-Math.random()*760-120,r:Math.random()*6.3,s:5+Math.random()*7,c:['#ffc62e','#fff3dc','#ff5a62','#1b0507'][i%4]})}
 let acc=0,ph=0
 S.loop(dt=>{acc+=dt*(busy?22:hot>0?14:5);if((acc|0)!==ph){ph=acc|0;dots.forEach((e,i)=>e.classList.toggle('on',hot>0?ph%2===i%2:(i+ph)%3===0))}hot-=dt
  if(busy){let live=false;R.forEach((r,i)=>{if(!r.on)return;live=true;r.t+=dt;const k=clamp(r.t/r.len),e=k<1?1-Math.pow(1-k,3.4):1,y=r.from+(r.to-r.from)*e+Math.sin(clamp((k-.86)/.14)*Math.PI)*.12;r.v=Math.abs(y-r.y)/Math.max(dt,.001);r.y=y;if(k>=1){r.on=false;r.v=0;r.y=r.to;S.buzz(25)}});put();if(!live)stop()}
  if(!drag&&down){down*=Math.pow(.0009,dt);if(down<.01)down=0;lv.style.setProperty('--d',down*150*S.w/390+'px');lv.style.setProperty('--k',1-down*1.36)}
  if(bits.length||g.dirty){g.clearRect(0,0,g.w,g.h);g.dirty=bits.length>0;bits=bits.filter(p=>p.y<g.h+30);for(const p of bits){p.vy+=1500*dt;p.vx*=.985;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=dt*6;g.save();g.translate(p.x,p.y);g.rotate(p.r);g.fillStyle=p.c;g.fillRect(-p.s/2,-p.s/3,p.s,p.s*.66*Math.abs(Math.cos(p.r*1.3)));g.restore()}}})
 const pull=v=>{down=clamp(v);lv.style.setProperty('--d',down*150*S.w/390+'px');lv.style.setProperty('--k',1-down*1.36)}
 S.on2(lv,'pointerdown',e=>{drag={y:e.clientY,m:0};lv.setPointerCapture?.(e.pointerId)});S.on2(lv,'pointermove',e=>{if(!drag)return;const k=(e.clientY-drag.y)/(130*S.w/390);drag.m=Math.max(drag.m,k);pull(k);if(k>=.95&&!drag.f){drag.f=true;spin()}});const end=()=>{if(!drag)return;if(!drag.f){if(drag.m>.35||drag.m<.06){if(drag.m<.06)pull(1);spin()}}drag=null};S.on2(lv,'pointerup',end);S.on2(lv,'pointercancel',end)
 S.on2(lv,'keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pull(1);spin()}})
 put();return {play:()=>{pull(1);spin()}}
}

/* ───── 달리는 코스 ───── */
css.push(`
.a-run{--n:#d4f522;background:#0b0c0b;color:#f4f6ee;font-family:"Do Hyeon","Pretendard Variable",sans-serif;font-synthesis:none}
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
acts.run=(host,d,S)=>{
 const o=read(d),L=o.links.slice(0,3),km=parseFloat(o.stats.map(s=>s.value).find(v=>/km/i.test(v)))||5,form=o.forms[0]
 host.innerHTML=`<section class="rt"><div class="pin"><canvas aria-hidden="true"></canvas><header class="hd"><h1>${esc(o.name)}<small>${esc(o.job)}</small></h1><span class="ck"></span></header>
${L.map((x,i)=>b(x,'cp',`${img(x.photo,x.label)}<span>${esc(x.label)}<small>${esc(x.sub)}</small></span>`)).join('')}<p class="fi">오늘 코스는<br><b>댕댕런</b>이었어요</p>
<div class="km"><span>0.0</span><small>km</small></div><div class="ds"><div><small>시간</small><span class="tm">00:00</span></div><div><small>페이스</small><span class="pc">0'00"</span></div><span class="hint">스크롤로 달리기 ↓</span></div></div></section>
${form?`<section class="bb">${b(form,'no',`<small>${esc(o.name)}</small><b>${String(1000+Math.floor(Math.random()*8999))}</b><em>${esc(form.label)}</em>`)}<p>${esc(form.sub)}</p></section>`:''}
<section class="ph">${img(o.photo,o.name)}<dl>${o.stats.map(s=>`<div><dt>${esc(s.metric)}</dt><dd>${esc(s.value)}</dd></div>`).join('')}</dl></section>`
 const q=s=>host.querySelector(s),sec=q('.rt'),cps=[...host.querySelectorAll('.cp')]
 // 길을 부드럽게 잇고 거리를 잰다
 const P=[];const n=dogRun.length;for(let i=0;i<n;i++){const a=dogRun[(i-1+n)%n],b0=dogRun[i],c=dogRun[(i+1)%n],e=dogRun[(i+2)%n];for(let k=0;k<14;k++){const t=k/14,t2=t*t,t3=t2*t,f=j=>.5*((2*b0[j])+(-a[j]+c[j])*t+(2*a[j]-5*b0[j]+4*c[j]-e[j])*t2+(-a[j]+3*b0[j]-3*c[j]+e[j])*t3);P.push([mix(b0[0]+(c[0]-b0[0])*t,f(0),.7),mix(b0[1]+(c[1]-b0[1])*t,f(1),.7)])}}P.push(P[0])
 const D=[0];for(let i=1;i<P.length;i++)D[i]=D[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);const T=D.at(-1),at=s=>{let i=1;while(i<D.length-1&&D[i]<s)i++;const k=clamp((s-D[i-1])/(D[i]-D[i-1]||1));return [mix(P[i-1][0],P[i][0],k),mix(P[i-1][1],P[i][1],k),i,k]}
 // 동네 지도: 길과 강
 let rs=11;const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647,streets=[];for(let x=-60;x<170;x+=5.5+rnd()*4)streets.push([x,-60,x+(rnd()-.5)*14,150,rnd()]);for(let y=-60;y<150;y+=5+rnd()*4)streets.push([-60,y,170,y+(rnd()-.5)*16,rnd()])
 const blocks=Array.from({length:210},()=>[rnd()*230-60,rnd()*210-60,1.5+rnd()*3.4,1.5+rnd()*3.4,rnd()])
 let p=0,cam=null,time=0;const draw=()=>{
  const g=ctx,w=g.w,h=g.h;if(!w)return;const s=clamp(p/.8),fin=ease(clamp((p-.8)/.09)),[x,y,i,k]=at(s*T),ah=at(Math.min(T,s*T+3.2)),z0=w/22,z1=w/112,z=Math.exp(mix(Math.log(z0),Math.log(z1),fin)),ang=Math.atan2(ah[1]-y,ah[0]-x)+Math.PI/2
  if(!cam)cam={a:ang};let da=((ang-cam.a+Math.PI*3)%(Math.PI*2))-Math.PI;cam.a+=da*.12;const a=mix(-cam.a,0,fin)+(fin>0?Math.PI*2*Math.round((cam.a)/(Math.PI*2))*0:0),cx=mix(x,54,fin),cy=mix(y,46,fin)
  g.setTransform(g.r,0,0,g.r,0,0);g.fillStyle='#0b0c0b';g.fillRect(0,0,w,h);g.save();g.translate(w/2,h*mix(.5,.44,fin));g.rotate(a);g.scale(z,z);g.translate(-cx,-cy)
  g.fillStyle='#141815';for(const b of blocks){g.globalAlpha=.5+b[4]*.5;g.fillRect(b[0],b[1],b[2],b[3])}g.globalAlpha=1
  g.lineCap='round';for(const l of streets){g.strokeStyle=l[4]>.8?'#2b302b':'#1c201c';g.lineWidth=l[4]>.8?1:.38;g.beginPath();g.moveTo(l[0],l[1]);g.lineTo(l[2],l[3]);g.stroke()}
  g.strokeStyle='#132430';g.lineWidth=15;g.beginPath();g.moveTo(-70,96);g.bezierCurveTo(10,78,60,104,180,84);g.stroke();g.strokeStyle='#1b3341';g.lineWidth=.3;g.stroke()
  g.lineJoin='round';g.strokeStyle='rgba(212,245,34,.16)';g.lineWidth=mix(1.5,1.1,fin);g.beginPath();P.forEach((v,j)=>j?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]));if(s<1&&fin<.01){g.setLineDash([.8,1.6]);g.stroke();g.setLineDash([])}
  g.beginPath();for(let j=0;j<i;j++)j?g.lineTo(P[j][0],P[j][1]):g.moveTo(P[j][0],P[j][1]);g.lineTo(x,y);g.shadowColor='#d4f522';g.shadowBlur=22;g.strokeStyle='#d4f522';g.lineWidth=mix(.95,1.7,fin);g.stroke();g.shadowBlur=0
  const pu=1+Math.sin(time*6)*.18;g.fillStyle='rgba(212,245,34,.25)';g.beginPath();g.arc(x,y,mix(1.7,2.6,fin)*pu,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x,y,mix(.75,1.3,fin),0,7);g.fill();if(fin>.5){g.fillStyle='#d4f522';g.beginPath();g.arc(24,41.500,1.3,0,7);g.fill()}g.restore()
  const v=s*km;q('.km span').textContent=v.toFixed(v>=km?0:1);const sec1=Math.round(v*372);q('.tm').textContent=String(sec1/60|0).padStart(2,'0')+':'+String(sec1%60).padStart(2,'0');q('.pc').textContent=v?`6'${String(12-(s*9|0)).padStart(2,'0')}"`:`0'00"`
  q('.hint').style.display=p>.02?'none':'';q('.fi').classList.toggle('on',fin>.7);cps.forEach((c,j)=>{const a0=.12+j*.225;c.classList.toggle('on',p>a0&&p<a0+.165);c.classList.toggle('off',p>=a0+.165)})}
 const cv=q('.pin canvas'),ctx=cv.getContext('2d');S.size(()=>{const r=Math.min(2,devicePixelRatio||1);cv.width=cv.offsetWidth*r;cv.height=cv.offsetHeight*r;ctx.r=r;ctx.w=cv.offsetWidth;ctx.h=cv.offsetHeight;draw()})
 S.scroll(()=>{p=S.pass(sec)});S.loop((dt,t)=>{time=t;if(p<1)draw()})
 const ck=()=>{q('.ck').textContent=(o.stats.find(s=>/요일|날/.test(s.metric))?.value||'')+' '+(o.stats.find(s=>/출발|시작/.test(s.metric))?.value||'')};ck()
}

/* ───── 떠먹기 ───── */
css.push(`
.a-scoop{background:#6d0c2e;color:#ffd3e0;font-family:Jua,"Pretendard Variable",sans-serif;font-synthesis:none}
.a-scoop .cup{position:relative;height:var(--h);overflow:hidden;background:radial-gradient(90% 60% at 50% 48%,#a31c4b,#6d0c2e 70%)}
.a-scoop .un{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:calc(var(--u)*30) calc(var(--u)*20)}
.a-scoop .un .ph{width:calc(var(--u)*330);height:calc(var(--u)*380);object-fit:contain;filter:drop-shadow(0 26px 30px rgba(40,0,14,.5));animation:scB 5s ease-in-out infinite}@keyframes scB{50%{transform:translateY(-10px) rotate(1.500deg)}}
.a-scoop .un h2{font-size:calc(var(--u)*42);font-weight:400;line-height:1.14;text-align:center;text-wrap:balance;margin-top:calc(var(--u)*16)}
.a-scoop canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:none;filter:drop-shadow(0 7px 9px rgba(50,0,18,.45));transition:opacity .9s,transform 1s}.a-scoop .open canvas{opacity:0;transform:scale(1.12);pointer-events:none}
.a-scoop .lg{position:absolute;z-index:2;left:50%;top:calc(var(--u)*56);width:calc(var(--u)*300);height:calc(var(--u)*140);margin-left:calc(var(--u)*-150);background:#7c1238;-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat;pointer-events:none;transition:opacity .5s}.a-scoop .open .lg{opacity:0}
.a-scoop svg.sp{height:auto;position:absolute;z-index:3;left:0;top:0;width:calc(var(--u)*92);pointer-events:none;transform:translate(-30%,-18%);filter:drop-shadow(0 12px 10px rgba(60,0,20,.4))}.a-scoop .open .sp{opacity:0;transition:opacity .3s}
.a-scoop .ga{position:absolute;z-index:4;left:calc(var(--u)*20);right:calc(var(--u)*20);bottom:calc(var(--u)*24);display:flex;justify-content:space-between;align-items:center;background:#6d0c2e;border-radius:40px;padding:calc(var(--u)*13) calc(var(--u)*14) calc(var(--u)*13) calc(var(--u)*22);font-size:calc(var(--u)*20)}.a-scoop .ga button{background:#ffc3d6;color:#6d0c2e;border-radius:30px;padding:calc(var(--u)*9) calc(var(--u)*17);font-size:calc(var(--u)*17)}
.a-scoop .mn{background:#ffc3d6;color:#6d0c2e;padding:calc(var(--u)*50) calc(var(--u)*22) calc(var(--u)*56);border-radius:calc(var(--u)*50) calc(var(--u)*50) 0 0;margin-top:calc(var(--u)*-10);position:relative}.a-scoop .mn h2{font-size:calc(var(--u)*46);font-weight:400;line-height:1.1}.a-scoop .mn li{list-style:none;display:flex;justify-content:space-between;font-size:calc(var(--u)*25);padding:calc(var(--u)*12) 0;border-bottom:3px solid rgba(109,12,46,.16)}.a-scoop .mn ul{margin-top:calc(var(--u)*14)}
.a-scoop .ls{padding:calc(var(--u)*44) calc(var(--u)*20) 0;display:grid;gap:calc(var(--u)*16)}.a-scoop .ls button{position:relative;overflow:hidden;border-radius:calc(var(--u)*36);width:100%}.a-scoop .ls img{width:100%;aspect-ratio:16/10;object-fit:cover}.a-scoop .ls span{position:absolute;left:calc(var(--u)*14);bottom:calc(var(--u)*14);background:#ffc3d6;color:#6d0c2e;border-radius:30px;padding:calc(var(--u)*9) calc(var(--u)*18);font-size:calc(var(--u)*20)}
`)
const spoon='<svg class="sp" viewBox="0 0 92 190" aria-hidden="true"><defs><linearGradient id="spG" x1="0" x2="1"><stop offset="0" stop-color="#9aa0a8"/><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#8d939b"/></linearGradient></defs><g transform="rotate(-24 46 60)"><path d="M41 74c-1 34-3 76-1 104 1 9 11 9 12 0 2-28 0-70-1-104z" fill="url(#spG)"/><ellipse cx="46" cy="42" rx="25" ry="36" fill="url(#spG)"/><ellipse cx="46" cy="42" rx="19" ry="29" fill="#c9ced5"/><ellipse cx="41" cy="34" rx="8" ry="15" fill="#fff" opacity=".8"/></g></svg>'
acts.scoop=(host,d,S)=>{
 const o=read(d),logo=src(d.style?.extra?.logo),cut=src(d.style?.extra?.cut)||o.photo,tex=src(d.style?.extra?.texture)||'/assets/acts/t-yogurt.webp'
 host.innerHTML=`<section class="cup"><div class="un">${img(cut,o.name,'ph')}<h2>${esc(o.texts[0]||o.job)}</h2></div><canvas></canvas>${logo?`<h1 class="lg" role="img" aria-label="${esc(o.name)}" style="--m:url('${esc(logo)}')"></h1>`:`<h1 style="position:absolute;z-index:2;top:60px;left:0;right:0;text-align:center;font-size:52px;pointer-events:none">${esc(o.name)}</h1>`}${spoon}<div class="ga"><span aria-live="polite">손가락으로 떠먹어 보세요</span><button type="button">메뉴 ↓</button></div></section>
<section class="mn"><h2>${esc(o.menu[0]?.title||'메뉴')}</h2><ul>${(o.menu[0]?.rows||[]).map(r=>`<li>${esc(r.label)}<b style="font-weight:400">${won(r.price)}</b></li>`).join('')}</ul></section><section class="ls">${o.links.map(x=>b(x,'',`${img(x.photo,x.label)}<span>${esc(x.label)}</span>`)).join('')}</section>`
 const q=s=>host.querySelector(s),c=q('canvas'),cup=q('.cup'),sp=q('.sp'),say=q('.ga span');let g,w,h,ready=false,last=null,eaten=0,open=false,idle=0,cells=new Set()
 load(tex).then(t=>{if(!t)return;S.size(()=>{if(open)return;const r=Math.min(1.6,devicePixelRatio||1);w=c.offsetWidth;h=c.offsetHeight;c.width=w*r;c.height=h*r;g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);const k=Math.max(w/t.width,h/t.height);g.drawImage(t,(w-t.width*k)/2,(h-t.height*k)/2,t.width*k,t.height*k);cells.clear();ready=true})})
 const R=()=>42*S.w/390
 const bite=(x,y)=>{const a=last||[x,y],r=R(),len=Math.hypot(x-a[0],y-a[1]),line=(wd,dx,dy,col,op)=>{g.globalCompositeOperation=op;g.strokeStyle=col;g.lineWidth=wd;g.lineCap='round';g.beginPath();g.moveTo(a[0]+dx,a[1]+dy);g.lineTo(x+dx+.01,y+dy);g.stroke()}
  line(r*2+15,3,4,'rgba(196,82,120,.16)','source-atop');line(r*2+11,-2,-3,'rgba(255,244,248,.34)','source-atop');line(r*2,0,0,'#000','destination-out')
  for(let i=0;i<=len;i+=r/2){const px=mix(a[0],x,len?i/len:0),py=mix(a[1],y,len?i/len:0);for(let u=-r;u<=r;u+=20)for(let v=-r;v<=r;v+=20)if(u*u+v*v<r*r){const X=(px+u)/20|0,Y=(py+v)/20|0;if(X>=0&&Y>=0&&X<w/20&&Y<h/20)cells.add(X+','+Y)}}
  last=[x,y];eaten=cells.size/(Math.ceil(w/20)*Math.ceil(h/20));say.textContent=eaten<.06?'손가락으로 떠먹어 보세요':eaten<.3?'오, 한 번 더!':eaten<.5?'한 번만 더!':'거의 다 먹었어요';if(eaten>.55&&!open){open=true;cup.classList.add('open');say.textContent='잘 먹었습니다';S.buzz([30,40,60])}}
 const mv=(x,y)=>{sp.style.left=x+'px';sp.style.top=y+'px'};let down=false
 S.on2(c,'pointerdown',e=>{if(!ready)return;down=true;idle=-1;last=null;const p=S.at(e,c);mv(...p);bite(...p);S.buzz(8)});S.on2(c,'pointermove',e=>{const p=S.at(e,c);idle=-1;mv(...p);if(down&&ready)bite(...p)});S.on2(window,'pointerup',()=>{down=false;last=null})
 q('.ga button').onclick=()=>S.sc.scrollTo({top:S.top(q('.mn'))-20,behavior:'smooth'})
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
.a-fridge .dr>div{position:absolute;inset:0;backface-visibility:hidden}.a-fridge .fc{background:linear-gradient(100deg,rgba(255,255,255,.5),rgba(255,255,255,0) 16%),radial-gradient(120% 70% at 26% 12%,#ffeb93,rgba(255,235,147,0)),linear-gradient(90deg,#f9dd66,#f3cf45 82%,#dcb52e);box-shadow:inset calc(var(--u)*-10) 0 calc(var(--u)*18) rgba(140,104,0,.24)}
.a-fridge .bk{transform:rotateY(180deg);background:linear-gradient(90deg,#f4f8fa,#dfe9ef);box-shadow:inset 0 0 0 calc(var(--u)*14) #fbfdfe,inset 0 0 40px calc(var(--u)*14) rgba(120,150,175,.3)}
.a-fridge .hn{position:absolute;right:calc(var(--u)*16);top:39%;width:calc(var(--u)*25);height:calc(var(--u)*196);border-radius:20px;background:linear-gradient(90deg,#8f959d,#fff 34%,#c9cdd3 60%,#7f858d);box-shadow:calc(var(--u)*-7) calc(var(--u)*11) calc(var(--u)*13) rgba(110,80,0,.4)}
.a-fridge .hn+span{position:absolute;right:calc(var(--u)*50);top:calc(39% + var(--u)*14);font-size:calc(var(--u)*19);animation:frH 1.2s ease-in-out infinite}@keyframes frH{50%{transform:translateX(-9px)}}
.a-fridge .lg{position:absolute;left:calc(var(--u)*34);top:calc(var(--u)*54);width:calc(var(--u)*206);height:calc(var(--u)*206);background:var(--b);-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat}.a-fridge .lgs{position:absolute;inset:0;filter:drop-shadow(0 2px 1px rgba(120,90,0,.5)) drop-shadow(0 9px 8px rgba(120,90,0,.3));pointer-events:none}
.a-fridge .nt{position:absolute;width:calc(var(--u)*146);touch-action:none;cursor:grab;color:#26304a;font-family:"Nanum Pen Script",Jua,cursive;font-size:calc(var(--u)*27);line-height:1.05;padding:calc(var(--u)*26) calc(var(--u)*13) calc(var(--u)*13);background:#fffdf4;box-shadow:0 1px 1px rgba(110,80,0,.3),0 13px 15px rgba(110,80,0,.24);transition:box-shadow .2s}.a-fridge .nt img{width:100%;aspect-ratio:1.24;object-fit:cover;margin-bottom:calc(var(--u)*8)}.a-fridge .nt::before{content:"";position:absolute;left:50%;top:calc(var(--u)*-9);width:calc(var(--u)*27);height:calc(var(--u)*27);margin-left:calc(var(--u)*-13);border-radius:50%;background:radial-gradient(circle at 34% 28%,#fff 0 8%,var(--g,#ff6b57) 30%,color-mix(in srgb,var(--g,#ff6b57) 66%,#000));box-shadow:0 5px 5px rgba(80,50,0,.4)}
.a-fridge .fog{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(70% 34% at 60% 96%,#fff,rgba(255,255,255,0)),radial-gradient(60% 30% at 26% 70%,rgba(255,255,255,.95),rgba(255,255,255,0)),radial-gradient(50% 26% at 78% 44%,rgba(255,255,255,.85),rgba(255,255,255,0))}.a-fridge .fog.on{animation:frF 2.6s ease-out}@keyframes frF{0%{opacity:0;transform:none}18%{opacity:1}100%{opacity:0;transform:translateY(80px) scale(1.4)}}
.a-fridge .cl{position:absolute;z-index:3;right:calc(var(--u)*18);top:calc(var(--u)*20);transform:translateY(-200%);background:var(--b);color:var(--y);border-radius:40px;padding:calc(var(--u)*12) calc(var(--u)*24);font-size:calc(var(--u)*18);transition:transform .5s;white-space:nowrap}.a-fridge .open .cl{transform:none}
`)
acts.fridge=(host,d,S)=>{
 const o=read(d),logo=src(d.style?.extra?.logo),pos=[[7,45,-4,'#ff6b57'],[46,64,4,'#2f8f5b'],[10,81,3,'#0c2c8c']]
 host.innerHTML=`<section class="fr"><div class="ins">${o.goods.slice(0,3).map(x=>`<div class="sf">${b(x,'gd',`<span class="im">${img(x.photo,x.label)}</span><span class="tg">${esc(x.label)}<small>${esc(x.sub)}</small><b>${won(x.price)}</b></span>`)}</div>`).join('')}</div><div class="fog"></div>
<div class="dr"><div class="bk"></div><div class="fc"><div class="lgs">${logo?`<h1 class="lg" role="img" aria-label="${esc(o.name)}" style="--m:url('${esc(logo)}')"></h1>`:`<h1 style="position:absolute;left:34px;top:60px;font-size:60px">${esc(o.name)}</h1>`}</div>${o.links.slice(0,3).map((x,i)=>`<button type="button" class="nt" data-go="${x.id}|${x.i}" style="left:${pos[i][0]}%;top:${pos[i][1]-4}%;rotate:${pos[i][2]}deg;--g:${pos[i][3]}">${i===0?img(x.photo):''}${esc(x.label)}</button>`).join('')}<div class="hn"></div><span>열어 보세요</span></div></div><button type="button" class="cl">문 닫기</button></section>`
 window.GP_ME_LOOK?.fontCSS?.('pen')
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
 const o=read(d),G=o.gallery.length?o.gallery:[o.photo],form=o.forms[0]
 host.innerHTML=`<div class="rm"><section class="pc">${img(G[1]||G[0],o.name)}<h1>${esc(o.name)}</h1><p>${esc(o.job)}</p></section>
<section class="pc">${img(G[0])}</section><section class="mn"><h2>${esc(o.menu[0]?.title||'')}</h2><ul style="margin:0;padding:0">${(o.menu[0]?.rows||[]).map(r=>`<li>${esc(r.label)}<small>${won(r.price)}</small></li>`).join('')}</ul></section><section class="pc">${img(G[2]||G[0])}<p class="al"></p></section>
<div class="hold"><canvas></canvas></div></div><p class="hn">불은 손님이 켜 주세요</p>
<section class="en">${form?b(form,'',esc(form.label)):''}<p>${esc(form?.sub||'')}<br>${o.hours[0]?esc(o.hours[0].day+' '+o.hours[0].open+'~'+o.hours[0].close):''}<br>${esc(o.place?.address||'')}</p></section>`
 const q=s=>host.querySelector(s),rm=q('.rm'),c=q('.hold canvas'),g=c.getContext('2d')
 // 켤 수 있는 초: 켜 두면 그 자리는 계속 밝다
 const spots=[[.5,.86],[.22,1.62],[.78,2.1],[.84,3.1]].map(([x,y],i)=>{const n=document.createElement('button');n.type='button';n.className='cn';n.innerHTML='<i></i><span>'+(i?'':'누르면 켜져요')+'</span>';n.setAttribute('aria-label','초 켜기');rm.append(n);return {n,x,y,v:0,on:false,i}})
 const place=()=>{const H=rm.offsetHeight,secs=[...rm.querySelectorAll('section')];const a=[secs[0].offsetHeight*.985,secs[1].offsetTop+secs[1].offsetHeight*.9,secs[2].offsetTop+secs[2].offsetHeight*.98,secs[3].offsetTop+secs[3].offsetHeight*.93];spots.forEach((s,i)=>{s.py=a[i]-90*S.w/390;s.n.style.setProperty('--x',s.x*100+'%');s.n.style.setProperty('--y',H-a[i]-4+'px')})}
 let P={x:.5,y:.36,tx:.5,ty:.36,r:0},idle=0,w=0,h=0,sc=1
 S.size(()=>{sc=.5;w=c.offsetWidth;h=c.offsetHeight;c.width=w*sc;c.height=h*sc;place()});setTimeout(place,600)
 spots.forEach(s=>s.n.onclick=()=>{s.on=!s.on;s.n.classList.toggle('on',s.on);S.buzz(14);const n=spots.filter(z=>!z.on).length;q('.al').textContent=n?n+'개 더 켜면 다 보여요':'불이 다 켜졌어요'})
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
.a-smash .stk{position:absolute;inset:0}.a-smash .stk b{position:absolute;inset:0;background-size:cover;filter:brightness(.8)}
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
 const o=read(d),tex=src(d.style?.extra?.texture)||'/assets/acts/t-wood.webp',B=[['#f3f1ec','흰 띠','하나'],['#f0c420','노란 띠','둘'],['#1f4fb8','파란 띠','셋'],['#c4161c','빨간 띠','넷'],['#17130f','검은 띠','']],form=o.forms[0],bg=o.gallery[1]||o.photo
 host.innerHTML=`<section class="dj"><div class="bg" style="background-image:url('${esc(bg)}')"></div><header class="hd"><h1>${esc(o.name)}<small>${esc(o.job)}</small></h1><span class="lv">${B[0][1]}</span></header><div class="cam" style="position:absolute;inset:0"><div class="bd"><div class="stk"></div><div class="pl"></div><svg class="ck" viewBox="0 0 334 226" preserveAspectRatio="none" aria-hidden="true"></svg></div></div>
<div class="win"><h2>검은 띠!</h2>${form?b(form,'',esc(form.label)):''}<small>${esc(form?.sub||'')}</small></div><canvas aria-hidden="true"></canvas><div class="bt"><p aria-live="polite">송판을 세게 두드려 보세요</p><div class="bel"></div></div></section>
<section class="inf"><h2>수업 시간</h2>${o.hours.map(h=>`<div><span>${esc(h.day)}</span><span>${esc(h.open)}~${esc(h.close)}</span></div>`).join('')}${o.place?`<div><span>오시는 길</span><span>${esc(o.place.address)}</span></div>`:''}</section>${o.gallery.length?`<div class="ph">${o.gallery.map(s=>img(s)).join('')}</div>`:''}`
 const q=s=>host.querySelector(s),dj=q('.dj'),pl=q('.pl'),ck=q('.ck'),stk=q('.stk'),say=q('.bt p'),bel=q('.bel');let k=0,hits=0,parts=[],bits=[],busy=false,line=[]
 const g=canvas(q('canvas'),S,(g,w,h)=>{g.w=w;g.h=h})
 const crack=()=>{let y=113+(Math.random()-.5)*24;line=[[0,y]];for(let x=26;x<334;x+=18+Math.random()*20){y+=(Math.random()-.5)*46;y=clamp(y,72,154);line.push([Math.min(x,334),y])}line.push([334,clamp(y+(Math.random()-.5)*20,72,154)]);const m=line[line.length>>1],L=line.map(p=>p.map(v=>v.toFixed(1)).join(' ')),mid=L.length>>1,br=()=>{let x=m[0],yy=m[1],s='M'+x+' '+yy;const a=Math.random()*6.3;for(let i=0;i<4;i++){x+=Math.cos(a)*22+(Math.random()-.5)*20;yy+=Math.sin(a)*20+(Math.random()-.5)*18;s+='L'+x.toFixed(1)+' '+yy.toFixed(1)}return s};ck.innerHTML=[`M${L.slice(mid-2,mid+3).join('L')}`,br(),`M${L.slice(0,mid+1).join('L')}`,`M${L.slice(mid).join('L')}`,br(),br()].map(p=>`<path pathLength="1" d="${p}"/>`).join('')}
 const pct=p=>(p[0]/3.34).toFixed(2)+'% '+(p[1]/2.26).toFixed(2)+'%'
 const next=()=>{const u=`background-image:url('${esc(tex)}');background-position:${(k*37)%100}% ${(k*61)%100}%;background-size:130% auto`;crack();ck.setAttribute('class','ck');const t=B[k][2];pl.innerHTML=`<i data-t="${t}" style="${u};clip-path:polygon(0 0,100% 0,${line.slice().reverse().map(pct).join(',')})"></i><i data-t="${t}" style="${u};clip-path:polygon(${line.map(pct).join(',')},100% 100%,0 100%)"></i>`;stk.innerHTML=Array.from({length:Math.max(0,3-k)},(_,i)=>`<b style="${u};transform:translateY(${(i+1)*9}px) scale(${1-(i+1)*.02});z-index:${-i}"></b>`).reverse().join('');hits=0;busy=false}
 const strike=e=>{if(busy||k>3)return;const [x,y]=e?S.at(e,dj):[S.w/2,S.h*.48];hits++;S.buzz(hits>2?[40,30,80]:35);const c=q('.cam');c.classList.remove('shake');void c.offsetWidth;c.classList.add('shake');const n=document.createElement('div');n.className='hit';n.style.left=x+'px';n.style.top=y+'px';dj.append(n);S.later(()=>n.remove(),300);for(let i=0;i<(hits>2?46:14);i++)bits.push({x,y,vx:(Math.random()-.5)*760,vy:-Math.random()*620-60,r:Math.random()*6,s:3+Math.random()*(hits>2?13:7),a:1,c:['#ecc78f','#b47a3f','#8a5628'][i%3]})
  if(hits<3){ck.setAttribute('class','ck h'+hits);say.textContent=hits===1?'금이 갔어요. 더 세게!':'한 방만 더!';return}
  busy=true;ck.innerHTML='';const [a,b2]=pl.children;parts=[{n:a,x:0,y:0,r:0,vx:-90-Math.random()*120,vy:-430,vr:-1.7},{n:b2,x:0,y:0,r:0,vx:90+Math.random()*120,vy:-150,vr:1.5}];k++;bel.style.setProperty('--k',B[k][0]);q('.lv').textContent=B[k][1];say.textContent=k>3?'':`격파! ${B[k][1]}로 올라갔어요`;S.later(()=>{parts=[];if(k>3){pl.innerHTML='';stk.innerHTML='';dj.classList.add('done');S.buzz([60,40,60,40,160])}else next()},760)}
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
 const o=read(d),mark=src(d.style?.extra?.logo),T=10
 host.innerHTML=`<section class="rs"><p class="n"><b>${esc(o.name)}</b>${esc(o.job)}</p><div class="mk" ${mark?`style="--m:url('${esc(mark)}')"`:'style="--m:none;border-radius:50%;overflow:hidden"'}><canvas aria-hidden="true"></canvas></div><div class="tx" aria-live="polite"><h1>10초만 아무것도<br>하지 마세요</h1><p>손을 떼면 시작돼요</p></div><button type="button" class="sk">바빠서 그냥 볼게요</button>
<div class="rv">${img(o.gallery[0]||o.photo,o.name)}<div class="cu"><b>${esc(o.texts[0]||'잘 쉬었어요')}</b><span><i style="font-style:normal">${esc(o.name)}</i><i style="font-style:normal" class="dt"></i></span></div></div></section>
<section class="mn"><h2>${esc(o.menu[0]?.title||'')}</h2><ul>${(o.menu[0]?.rows||[]).map(r=>`<li>${esc(r.label)}<span>${won(r.price)}</span></li>`).join('')}</ul></section><div class="ph">${o.gallery.slice(1,3).map(s=>img(s)).join('')}</div><p class="ad">${esc(o.place?.address||'')}</p>`
 const q=s=>host.querySelector(s),rs=q('.rs'),h1=q('h1'),p=q('.tx p');let t=0,open=false,was=-1,w,h,warn=0
 const g=canvas(q('canvas'),S,(g,a,c)=>{w=a;h=c})
 const move=()=>{if(open)return;if(t>.8){h1.innerHTML='방금 움직였죠?';p.textContent='괜찮아요. 처음부터 다시 쉬어요';warn=1.6;S.buzz(30)}t=0;was=-1}
 for(const e of ['pointerdown','pointermove','wheel','keydown'])S.on2(rs,e,x=>{if(x.target.closest?.('.sk'))return;move()},{passive:true});S.scroll(y=>{if(Math.abs(y-(S.ly||0))>3)move();S.ly=y})
 q('.sk').onclick=()=>{t=T;S.sc.scrollTo({top:S.top(q('.mn')),behavior:'smooth'})}
 S.loop((dt,now)=>{
  if(!open){if(warn>0)warn-=dt;else{t+=dt;const n=Math.ceil(T-t);if(n!==was&&t>.2){was=n;const L=['숨을 한 번 크게 쉬고','어깨 힘을 빼고','커피가 채워지는 걸 보세요','거의 다 왔어요'];h1.innerHTML=t<1.2?'10초만 아무것도<br>하지 마세요':L[Math.min(3,(t-1)/2.4|0)];p.textContent=n>0?n+'초':''}}if(t>=T){open=true;rs.classList.add('open');q('.sk').hidden=true;q('.dt').textContent=new Date().toLocaleDateString('ko-KR',{month:'long',day:'numeric'})+' 하루만';S.buzz([20,60,40])}}
  if(!w)return;const k=clamp(t/T);g.fillStyle='rgba(205,230,251,.26)';g.clearRect(0,0,w,h);g.fillRect(0,0,w,h);for(const [a,s,l,c] of [[7,1.3,0,'rgba(255,255,255,.55)'],[6,1.7,2,'#cde6fb']]){g.fillStyle=c;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=6)g.lineTo(x,h*(1-k*1.06)+Math.sin(x/34+now*s+l)*a*(1-k*.7));g.lineTo(w,h);g.fill()}
 })
 return {skip:()=>{t=T-.05}}
}
const used={lock:[],plan:[],type:[],slot:['dohyeon'],run:['dohyeon'],scoop:['jua'],fridge:['jua'],candle:['song'],smash:['brush'],rest:['dodum'],pet:['jua'],water:['diphylleia']}

/* ───── 사진 위에 물리를 얹는 바탕 ───── */
const gl0=(c,frag,S)=>{const g=c.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!g)return null;const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(x));return x},p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));g.attachShader(p,sh(g.FRAGMENT_SHADER,'precision mediump float;varying vec2 v;'+frag));g.linkProgram(p);g.useProgram(p);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const l=g.getAttribLocation(p,'a');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);const U={},u=n=>U[n]??=g.getUniformLocation(p,n)
 const tex=(i,im)=>{const t=g.createTexture();g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);for(const [k,v] of [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,k,v);if(im instanceof Uint8Array)g.texImage2D(g.TEXTURE_2D,0,g.LUMINANCE,im.w,im.h,0,g.LUMINANCE,g.UNSIGNED_BYTE,im);else g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,im);return t}
 S.size(()=>{const r=Math.min(1.75,devicePixelRatio||1);c.width=c.offsetWidth*r;c.height=c.offsetHeight*r;g.viewport(0,0,c.width,c.height)});return {g,u,tex,draw:()=>g.drawArrays(g.TRIANGLES,0,3)}}

/* ───── 쓰다듬기 ───── */
css.push(`
.a-pet{background:#e6b94c;color:#3b2408;font-family:Jua,"Pretendard Variable",sans-serif;font-synthesis:none}
.a-pet .pt{position:relative;height:var(--h);overflow:hidden;background:#e6b94c}.a-pet .pt canvas,.a-pet .pt>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.a-pet .pt canvas{touch-action:pan-y;cursor:grab}.a-pet .pt canvas:active{cursor:grabbing}
.a-pet .hd{position:absolute;left:0;right:0;top:calc(var(--u)*34);text-align:center;pointer-events:none}.a-pet .hd h1{font-size:calc(var(--u)*66);font-weight:400;line-height:1}.a-pet .hd p{font-size:calc(var(--u)*20);margin-top:calc(var(--u)*8)}
.a-pet .ht{position:absolute;pointer-events:none;font-size:calc(var(--u)*30);color:#e8395b;animation:ptH 1.3s ease-out forwards}.a-pet .ht svg{width:1em;height:1em;fill:currentColor}@keyframes ptH{from{transform:translate(-50%,-50%) scale(.3)}30%{transform:translate(-50%,-90%) scale(1.1)}to{transform:translate(calc(-50% + var(--x)),-420%) scale(.8);opacity:0}}
.a-pet .bx{position:absolute;left:calc(var(--u)*18);right:calc(var(--u)*18);bottom:calc(var(--u)*24);background:#fffaf0;border-radius:calc(var(--u)*30);padding:calc(var(--u)*20) calc(var(--u)*22);box-shadow:0 14px 30px rgba(110,74,0,.26);font-size:calc(var(--u)*22);line-height:1.25}.a-pet .bx::before{content:"";position:absolute;left:50%;top:calc(var(--u)*-13);border:calc(var(--u)*14) solid transparent;border-top:0;border-bottom-color:#fffaf0;margin-left:calc(var(--u)*-14)}
.a-pet .br{height:calc(var(--u)*16);border-radius:20px;background:#f0e2c2;margin-top:calc(var(--u)*13);overflow:hidden}.a-pet .br i{display:block;height:100%;width:calc(var(--v,0)*100%);background:#e8395b;border-radius:20px;transition:width .2s}
.a-pet .bx button{display:none;width:100%;background:#2f6fe0;color:#fff;border-radius:40px;padding:calc(var(--u)*16);font-size:calc(var(--u)*22);text-align:center;margin-top:calc(var(--u)*13)}.a-pet .ok .br{display:none}.a-pet .ok button{display:block;animation:lkN .6s cubic-bezier(.2,1.3,.3,1)}
.a-pet .mn{background:#fffaf0;padding:calc(var(--u)*46) calc(var(--u)*24) calc(var(--u)*40)}.a-pet .mn h2{font-size:calc(var(--u)*42);font-weight:400}.a-pet .mn li{list-style:none;display:flex;justify-content:space-between;font-size:calc(var(--u)*24);padding:calc(var(--u)*13) 0;border-bottom:3px dotted #e6b94c}.a-pet .mn ul{padding:0;margin:calc(var(--u)*8) 0 0}
.a-pet .ph{display:grid;grid-template-columns:1fr 1fr;gap:calc(var(--u)*12);padding:calc(var(--u)*20)}.a-pet .ph img{width:100%;aspect-ratio:.8;object-fit:cover;border-radius:calc(var(--u)*30)}.a-pet .ph img:nth-child(2){margin-top:calc(var(--u)*36)}
`)
acts.pet=(host,d,S)=>{
 const o=read(d),form=o.forms[0],heart='<svg viewBox="0 0 24 24"><path d="M12 21C5 15.500 2.500 12 2.500 8.300 2.500 5.400 4.700 3.300 7.400 3.300c1.800 0 3.500 1 4.600 2.700 1.100-1.700 2.800-2.700 4.600-2.700 2.700 0 4.900 2.100 4.900 5C21.500 12 19 15.500 12 21Z"/></svg>'
 host.innerHTML=`<section class="pt">${img(o.photo,o.name)}<canvas aria-hidden="true"></canvas><header class="hd"><h1>${esc(o.name)}</h1><p>${esc(o.job)}</p></header><div class="bx"><span aria-live="polite">저 좀 쓰다듬어 주실래요?</span><div class="br"><i></i></div>${form?b(form,'',esc(form.label)):''}</div></section>
<section class="mn"><h2>${esc(o.menu[0]?.title||'안내')}</h2><ul>${(o.menu[0]?.rows||[]).map(r=>`<li>${esc(r.label)}<span>${won(r.price)}</span></li>`).join('')}</ul></section><div class="ph">${o.gallery.map(s=>img(s,'')).join('')}</div>`
 const q=s=>host.querySelector(s),c=q('canvas'),bx=q('.bx'),say=q('.bx span'),pt=q('.pt');let v=0,ok=false,down=false,last=null,P=[.5,.5],D=[0,0],V=[0,0],drop=0,scold=0,gone=0
 load(o.photo).then(im=>{if(!im)return;const G=gl0(c,`uniform sampler2D t;uniform vec2 s,i,p,d;uniform float k,z;void main(){vec2 q=v;float r=length((q-p)*s/s.x);float w=exp(-r*r*26.);q-=d*w;q+=(q-p)*w*k*.18;float a=s.x/s.y,b=i.x/i.y;vec2 u=q;if(a>b){float f=b/a;u.y=(q.y-.5)*f+.5;}else{float f=a/b;u.x=(q.x-.5)*f+.5;}u=(u-vec2(.5,.52))/z+vec2(.5,.52);vec3 c=texture2D(t,clamp(u,.001,.999)).rgb;gl_FragColor=vec4(c*(1.+w*k*.06),1.);}`,S);if(!G)return;q('.pt>img').hidden=true;G.tex(0,im)
  S.loop((dt,t)=>{for(const i of [0,1]){V[i]+=(-D[i]*170-V[i]*13)*dt*(down?.35:1);D[i]+=V[i]*dt}drop+=((down?1:0)-drop)*Math.min(1,dt*9);G.g.uniform2f(G.u('s'),c.width,c.height);G.g.uniform2f(G.u('i'),im.width,im.height);G.g.uniform2f(G.u('p'),P[0],1-P[1]);G.g.uniform2f(G.u('d'),D[0],-D[1]);G.g.uniform1f(G.u('k'),drop);G.g.uniform1f(G.u('z'),1.02+Math.sin(t*1.7)*.008);G.draw();if(scold>0)scold-=dt;gone-=dt})})
 const pat=(x,y,dx,dy)=>{P=[x,y];D[0]=clamp(D[0]+dx*.62,-.1,.1);D[1]=clamp(D[1]+dy*.62,-.08,.08);const sp=Math.hypot(dx*S.w,dy*S.h);if(sp>58){if(scold<=0){say.textContent='앗, 조금만 천천히요';scold=1.3;v=Math.max(0,v-.06)}}else if(!ok&&scold<=0){v=clamp(v+sp*.00062);say.textContent=v<.3?'오, 손이 따뜻하네요':v<.7?'거기요, 거기!':'꼬리가 멈추질 않아요';if(gone<=0){gone=.24;const n=document.createElement('span');n.className='ht';n.innerHTML=heart;n.style.left=x*100+'%';n.style.top=y*100+'%';n.style.setProperty('--x',(Math.random()*90-45)+'px');pt.append(n);S.later(()=>n.remove(),1300);S.buzz(6)}if(v>=1){ok=true;bx.classList.add('ok');say.textContent='이제 친해졌어요. 놀러 갈래요!';S.buzz([30,40,30,40,60])}}bx.style.setProperty('--v',v)}
 S.on2(c,'pointerdown',e=>{down=true;last=S.at(e,c);P=[last[0]/S.w,last[1]/S.h]});S.on2(window,'pointermove',e=>{if(!down)return;const p=S.at(e,c);pat(p[0]/S.w,p[1]/S.h,(p[0]-last[0])/S.w,(p[1]-last[1])/S.h);last=p},{passive:true});for(const n of ['pointerup','pointercancel'])S.on2(window,n,()=>{down=false})
 return {pat,hold:x=>{down=x}}
}

/* ───── 수면 ───── */
css.push(`
.a-water{background:#17141b;color:#fbf1e6;font-family:Diphylleia,"Nanum Myeongjo",serif;font-synthesis:none}
.a-water .wt{position:relative;height:var(--h);overflow:hidden}.a-water .wt canvas,.a-water .wt>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.a-water .wt canvas{touch-action:pan-y;cursor:pointer}
.a-water .hd{position:absolute;left:0;right:0;top:calc(var(--u)*46);text-align:center;pointer-events:none;text-shadow:0 2px 22px rgba(0,0,0,.4)}.a-water .hd h1{font-size:calc(var(--u)*74);font-weight:400;line-height:1.05;letter-spacing:0}.a-water .hd p{font-size:calc(var(--u)*20);margin-top:calc(var(--u)*4);text-shadow:0 1px 3px rgba(0,0,0,.7),0 0 18px rgba(0,0,0,.6)}
.a-water .sn{position:absolute;left:calc(var(--u)*30);right:calc(var(--u)*30);bottom:calc(var(--u)*30);height:calc(var(--u)*92);touch-action:none}.a-water .sn svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}.a-water .sn path{fill:none;stroke:#fff;stroke-width:1.2;opacity:.65;stroke-dasharray:2 6;stroke-linecap:round;vector-effect:non-scaling-stroke}
.a-water .sn button{position:absolute;width:calc(var(--u)*48);height:calc(var(--u)*48);margin:calc(var(--u)*-24);border-radius:50%;touch-action:none;cursor:grab;background:radial-gradient(circle at 40% 36%,#fff,#ffe9a8 50%,#ffc95a);box-shadow:0 0 calc(var(--u)*30) calc(var(--u)*8) rgba(255,214,120,.65);transition:background .4s,box-shadow .4s}.a-water .nt .sn button{background:radial-gradient(circle at 40% 36%,#ffe2c4,#ff9a5c 60%,#e8663a);box-shadow:0 0 calc(var(--u)*34) calc(var(--u)*10) rgba(255,120,60,.6)}
.a-water .sn span{position:absolute;bottom:calc(var(--u)*-8);font-size:calc(var(--u)*16)}.a-water .sn span+span{right:0}.a-water .sn em{position:absolute;left:0;right:0;top:calc(var(--u)*46);text-align:center;font-style:normal;font-size:calc(var(--u)*17);transition:opacity .4s}
.a-water .in{padding:calc(var(--u)*70) calc(var(--u)*30) calc(var(--u)*30);text-align:center}.a-water .in h2{font-size:calc(var(--u)*35);font-weight:400;line-height:1.5}.a-water .in p{font-size:calc(var(--u)*18);margin-top:calc(var(--u)*18);opacity:.85;line-height:1.8}.a-water .in button{margin-top:calc(var(--u)*34);border-radius:60px;border:1px solid;width:100%;padding:calc(var(--u)*20);font-size:calc(var(--u)*21);text-align:center}
.a-water .ph img{width:100%;aspect-ratio:3/2;object-fit:cover}.a-water .ph{display:grid;gap:calc(var(--u)*10);padding-top:calc(var(--u)*30)}
`)
acts.water=(host,d,S)=>{
 const o=read(d),form=o.forms[0],[day,dusk]=o.gallery.length>1?o.gallery:[o.photo,o.photo]
 host.innerHTML=`<section class="wt nt">${img(dusk,o.name)}<canvas aria-hidden="true"></canvas><header class="hd"><h1>${esc(o.name)}</h1><p>${esc(o.job)}</p></header><div class="sn"><svg viewBox="0 0 330 92" preserveAspectRatio="none" aria-hidden="true"><path d="M0 74Q165 -52 330 74"/></svg><button type="button" role="slider" aria-label="시간" aria-valuemin="0" aria-valuemax="100"></button><span>낮</span><span>저녁</span><em>해를 끌어 보세요</em></div></section>
<section class="in"><h2>${esc(form?.sub||o.job)}</h2><p>${o.texts.map(esc).join('<br>')}<br>${esc(o.place?.address||'')}</p>${form?b(form,'',esc(form.label)):''}</section><div class="ph">${o.gallery.slice(2).map(s=>img(s)).join('')}</div>`
 const q=s=>host.querySelector(s),c=q('.wt canvas'),wt=q('.wt'),sun=q('.sn button'),sn=q('.sn');let k=.06,to=.06,auto=0,drag=false
 const N=96,M=168;let a=new Float32Array(N*M),b2=new Float32Array(N*M);const px=new Uint8Array(N*M);px.w=N;px.h=M
 const poke=(x,y,f)=>{const X=x*N|0,Y=(1-y)*M|0;for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const u=X+i,v=Y+j;if(u>0&&v>0&&u<N-1&&v<M-1)a[v*N+u]-=f*Math.max(0,1-Math.hypot(i,j)/3.6)}}
 const put=()=>{const t=k,x=t*100,y=(1-t)*(1-t)*74+2*(1-t)*t*-52+t*t*74;sun.style.left=x+'%';sun.style.top=y/92*100+'%';sun.setAttribute('aria-valuenow',Math.round(k*100));wt.classList.toggle('nt',k>.55)};put()
 Promise.all([load(day),load(dusk)]).then(([A,B])=>{if(!A||!B)return;const G=gl0(c,`uniform sampler2D x,y,n;uniform vec2 s,i,m;uniform float k,e;float h(vec2 q){return texture2D(n,q).r-.5;}void main(){float a=s.x/s.y,b=i.x/i.y;vec2 u=v;if(a>b)u.y=(v.y-.5)*b/a+.5;else u.x=(v.x-.5)*a/b+.5;float w=smoothstep(.385,.35,u.y);vec2 g=vec2(h(v+vec2(m.x,0.))-h(v-vec2(m.x,0.)),h(v+vec2(0.,m.y))-h(v-vec2(0.,m.y)));float f=(.385-u.y)*2.6;g+=vec2(sin(u.y*150.-e*2.1+sin(u.x*21.+e)*2.),sin(u.y*96.+u.x*26.-e*1.6))*.013*w*clamp(f,.2,1.);vec2 o=g*w*.34;vec3 p=texture2D(x,u+o).rgb,r=texture2D(y,u+o).rgb;float l=clamp((g.y*1.7+g.x*.8),-1.,1.)*w;vec3 mid=p*vec3(1.1,.86,.66);vec3 z=k<.5?mix(p,mid,k*2.):mix(mid,r,k*2.-1.);z+=max(l,0.)*mix(vec3(.75,.85,.9),vec3(1.,.66,.36),k)*1.2;z-=max(-l,0.)*.35;gl_FragColor=vec4(z,1.);}`,S);if(!G)return;q('.wt>img').hidden=true;const g=G.g;G.tex(0,A);G.tex(1,B);G.tex(2,px);g.uniform1i(G.u('x'),0);g.uniform1i(G.u('y'),1);g.uniform1i(G.u('n'),2);g.uniform2f(G.u('i'),A.width,A.height);g.uniform2f(G.u('m'),1/N,1/M);let acc=0,rain=0
  S.loop((dt,t)=>{if(auto>=0){auto+=dt;to=auto<1?.06:.06+.9*ease(clamp((auto-1)/3.4));if(auto>5){auto=-1;q('.sn em').textContent='물도 만져 보세요'}}k+=(to-k)*Math.min(1,dt*7);put();rain-=dt;if(rain<0){rain=1.6+Math.random()*1.6;poke(.12+Math.random()*.76,.7+Math.random()*.24,70)}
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
.a-globe .gb{position:relative;height:var(--h);overflow:hidden;background:radial-gradient(90% 60% at 50% 38%,#fbfcfe,#d3dbe5);touch-action:pan-y;cursor:grab;user-select:none}.a-globe .gb:active{cursor:grabbing}
.a-globe .hd{position:absolute;left:0;right:0;top:calc(var(--u)*32);text-align:center}.a-globe .hd h1{font-size:calc(var(--u)*39);font-weight:700;letter-spacing:-.05em;line-height:1.2}.a-globe .hd p{font-size:calc(var(--u)*16.500);margin-top:calc(var(--u)*3)}
.a-globe .ob{position:absolute;left:50%;top:calc(var(--h)*.5);width:calc(var(--u)*346);margin-left:calc(var(--u)*-173);transform-origin:50% 100%;translate:0 -50%}
.a-globe .sp{position:relative;width:calc(var(--u)*346);height:calc(var(--u)*346);border-radius:50%;overflow:hidden;box-shadow:0 calc(var(--u)*20) calc(var(--u)*44) rgba(60,70,96,.3);isolation:isolate}
.a-globe .sp img{position:absolute;left:-7%;top:-4%;width:114%;height:128%;object-fit:cover;object-position:50% 12%}.a-globe .sp canvas{position:absolute;inset:0;width:100%;height:100%}
.a-globe .sp::before{content:"";position:absolute;inset:0;z-index:2;border-radius:50%;box-shadow:inset 0 0 calc(var(--u)*30) calc(var(--u)*7) rgba(255,255,255,.75),inset calc(var(--u)*-16) calc(var(--u)*-22) calc(var(--u)*46) rgba(56,66,100,.42),inset 0 0 0 1.500px rgba(255,255,255,.8)}
.a-globe .sp::after{content:"";position:absolute;z-index:3;left:13%;top:8%;width:36%;height:22%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.85),rgba(255,255,255,0));transform:rotate(-32deg)}
.a-globe .bs{position:relative;z-index:-1;width:calc(var(--u)*262);height:calc(var(--u)*92);margin:calc(var(--u)*-34) auto 0;background:linear-gradient(90deg,#5a1f2a,#a8485a 28%,#c9667d 46%,#8f3447 74%,#4c1822);border-radius:calc(var(--u)*16) calc(var(--u)*16) calc(var(--u)*30) calc(var(--u)*30)/calc(var(--u)*30) calc(var(--u)*30) calc(var(--u)*22) calc(var(--u)*22);box-shadow:0 calc(var(--u)*24) calc(var(--u)*30) rgba(60,40,60,.32)}.a-globe .bs::after{content:attr(data-t);position:absolute;left:18%;right:18%;bottom:calc(var(--u)*17);height:calc(var(--u)*31);display:grid;place-items:center;background:linear-gradient(180deg,#f3dfae,#caa35c);border-radius:4px;font-size:calc(var(--u)*15);color:#4c2a12;font-weight:700}
.a-globe .ht{position:absolute;left:0;right:0;bottom:calc(var(--u)*34);text-align:center;font-size:calc(var(--u)*19)}
.a-globe .in{background:#fff;padding:calc(var(--u)*56) calc(var(--u)*26) calc(var(--u)*44)}.a-globe .in h2{font-size:calc(var(--u)*31);line-height:1.4;letter-spacing:-.05em}.a-globe .in li{list-style:none;display:flex;justify-content:space-between;font-size:calc(var(--u)*19);padding:calc(var(--u)*15) 0;border-bottom:1px solid #e4dbe0}.a-globe .in ul{padding:0;margin:calc(var(--u)*12) 0 0}.a-globe .in button{width:100%;text-align:center;background:#a8485a;color:#fff;font-size:calc(var(--u)*20);font-weight:700;padding:calc(var(--u)*20);margin-top:calc(var(--u)*30)}.a-globe .in p{text-align:center;font-size:calc(var(--u)*16);margin-top:calc(var(--u)*16)}
`)
used.globe=['batang']
acts.globe=(host,d,S)=>{
 const o=read(d),form=o.forms[0]
 host.innerHTML=`<section class="gb"><header class="hd"><h1>${esc(o.name)}</h1><p>${esc(o.job)}</p></header><div class="ob"><div class="sp">${img(o.photo,o.name)}<canvas aria-hidden="true"></canvas></div><div class="bs" data-t="${esc(o.place?.address||o.name)}"></div></div><p class="ht">좌우로 흔들어 보세요</p></section>
<section class="in"><h2>${esc(form?.sub||'')}</h2><ul>${(o.menu[0]?.rows||[]).map(r=>`<li>${esc(r.label)}<span>${won(r.price)}</span></li>`).join('')}</ul>${form?b(form,'',esc(form.label)):''}<p>${esc(o.place?.address||'')}</p></section>`
 const q=s=>host.querySelector(s),ob=q('.ob'),gb=q('.gb'),ht=q('.ht');let w=0,h=0,x=0,vx=0,r=0,vr=0,drag=null,wind=0,storm=1.3,told=0
 const g=canvas(q('canvas'),S,(g,a,c)=>{w=a;h=c}),N=230,F=Array.from({length:N},(_,i)=>({x:Math.random(),y:Math.random(),vx:0,vy:0,s:.7+Math.pow(Math.random(),2.4)*4.6,p:Math.random()*6.3}))
 const push=(dx,dy=0)=>{dx=clamp(dx,-60,60);wind=clamp(wind+dx*.012,-1.3,1.3);storm=Math.min(3.2,storm+Math.abs(dx)*.012+Math.abs(dy)*.01);for(const f of F)if(f.y>.86||Math.random()<.4){f.vy-=Math.random()*Math.min(1.7,Math.abs(dx)*.045);f.vx+=dx*.012*(Math.random()-.2)}if(storm>2.4&&told<1){told=1;ht.textContent='눈 오는 날, 여기서 만나요';S.buzz([20,30,20])}}
 S.on2(gb,'pointerdown',e=>{drag={x:e.clientX,y:e.clientY}});S.on2(window,'pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;x+=dx*.8;vx=dx;push(dx,dy)},{passive:true});for(const n of ['pointerup','pointercancel'])S.on2(window,n,()=>{drag=null})
 let mo=null;S.on2(window,'devicemotion',e=>{const a=e.accelerationIncludingGravity;if(!a)return;if(mo){const dx=(a.x||0)-mo.x,dy=(a.y||0)-mo.y;if(Math.hypot(dx,dy)>4)push(dx*5,dy*5)}mo={x:a.x||0,y:a.y||0}})
 S.loop((dt,t)=>{if(!drag){vx+=(-x*150-vx*9)*dt;x+=vx*dt}const tr=clamp(x*.12,-16,16);r+=(tr-r)*Math.min(1,dt*12);ob.style.transform=`translateX(${clamp(x,-70,70)}px) rotate(${r}deg)`;wind*=Math.pow(.12,dt);storm=Math.max(.35,storm-dt*.34);if(!w)return
  g.clearRect(0,0,w,h);for(const f of F){f.vx+=((wind+Math.sin(t*1.1+f.p+f.y*5)*.07*storm)-f.vx)*dt*1.8;f.vy+=((.09+f.s*.018)-f.vy)*dt*1.4;f.vx=clamp(f.vx,-1.6,1.6);f.vy=clamp(f.vy,-1.6,1.2);f.x+=f.vx*dt;f.y+=f.vy*dt;let X=(f.x-.5)*2,Y=(f.y-.5)*2;const R=Math.hypot(X,Y);if(R>.985){if(Y>.3&&storm<1.1&&f.vy>0){f.x=.5+X/R*.49;f.y=.5+Y/R*.49;f.vx*=.8;f.vy=0;if(Math.random()<dt*.5){f.y=.06+Math.random()*.1;f.x=.25+Math.random()*.5}}else{const k=.5+Math.random()*.4;f.x=.5+(Math.random()-.5)*k;f.y=Y>0?.04+Math.random()*.2:.5+(Math.random()-.5)*k;f.vx*=.3;f.vy=Math.abs(f.vy)*.2}}
   g.globalAlpha=.6+.4*Math.min(1,f.s/3);g.fillStyle='#fff';if(f.s>3.4){const k=g.createRadialGradient(f.x*w,f.y*h,0,f.x*w,f.y*h,f.s*1.5);k.addColorStop(0,'#fff');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.beginPath();g.arc(f.x*w,f.y*h,f.s*1.5,0,7);g.fill()}else{g.beginPath();g.arc(f.x*w,f.y*h,f.s,0,7);g.fill()}}g.globalAlpha=1})
 return {push:(dx)=>{x+=dx*.8;vx=dx;push(dx)}}
}

/* ───── 폴라로이드 현상 ───── */
list.develop=['현상실','흔들수록 사진이 떠올라요'];css.push(`
.a-develop{background:#1a0505;color:#ffd9cf;font-family:"Pretendard Variable",Pretendard,sans-serif}
.a-develop .dk{position:relative;height:var(--h);overflow:hidden;background:radial-gradient(90% 60% at 50% 6%,rgba(255,58,28,.62),rgba(120,12,6,.3) 50%,transparent),repeating-linear-gradient(92deg,#2a0b08 0 3px,#240806 3px 7px,#2d0d09 7px 9px);touch-action:pan-y;user-select:none;cursor:grab}.a-develop .dk:active{cursor:grabbing}
.a-develop .lp{position:absolute;left:50%;top:0;width:calc(var(--u)*120);height:calc(var(--u)*46);margin-left:calc(var(--u)*-60);border-radius:0 0 60px 60px;background:radial-gradient(60% 90% at 50% 100%,#fff0e4,#ff5a34 46%,#7a130a);box-shadow:0 0 calc(var(--u)*90) calc(var(--u)*30) rgba(255,66,30,.5)}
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
 const o=read(d),form=o.forms[0],G=o.gallery.length?o.gallery:[o.photo]
 host.innerHTML=`<section class="dk"><div class="lp"></div><header class="hd"><h1>${esc(o.name)}</h1><p>${esc(o.job)}</p></header><div class="bk" style="transform:rotate(5deg)"></div><div class="bk" style="transform:rotate(-4deg)"></div><div class="pl" style="--d:0"><div class="f">${img(G[0],o.name)}</div><b>${esc(o.texts[0]||'')}</b></div><p class="ht"><span>사진을 잡고 흔들어 보세요</span><small>흔들수록 빨리 떠올라요</small></p></section>
<section class="wl"><div class="rp">${G.map((s,i)=>`<figure style="--r:${[-3,2,-1.5,3][i%4]}deg">${img(s,o.texts[i]||'')}</figure>`).join('')}</div></section><section class="in"><ul>${(o.menu[0]?.rows||[]).map(r=>`<li>${esc(r.label)}<span>${won(r.price)}</span></li>`).join('')}</ul>${form?b(form,'',esc(form.label)):''}<p>${esc(form?.sub||'')}</p></section>`
 const q=s=>host.querySelector(s),pl=q('.pl'),dk=q('.dk'),ht=q('.ht');let k=0,v=0,x=0,y=0,vx=0,vy=0,drag=null,out0=0
 const swing=(dx,dy)=>{v=clamp(v+Math.min(60,Math.hypot(dx,dy))*.00085);vx=dx*14;vy=dy*14}
 const next=()=>{out0=.001}
 S.on2(dk,'pointerdown',e=>{drag={x:e.clientX,y:e.clientY,m:0};if(v>=1)drag.done=true});S.on2(window,'pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.m+=Math.hypot(dx,dy);x=clamp(x+dx,-90,90);y=clamp(y+dy*.6,-60,60);if(!drag.done)swing(dx,dy)},{passive:true});for(const n of ['pointerup','pointercancel'])S.on2(window,n,()=>{if(drag?.done&&!out0)next();drag=null})
 let mo=null;S.on2(window,'devicemotion',e=>{const a=e.accelerationIncludingGravity;if(!a)return;if(mo){const m=Math.hypot((a.x||0)-mo.x,(a.y||0)-mo.y);if(m>5&&v<1){swing(m*3,0);x+=((a.x||0)-mo.x)*3}}mo={x:a.x||0,y:a.y||0}})
 let said='';S.loop((dt,t)=>{if(v<1)v=clamp(v+dt*.012);if(!drag){vx+=(-x*210-vx*7.5)*dt;vy+=(-y*210-vy*7.5)*dt;x+=vx*dt;y+=vy*dt}
  if(out0){out0+=dt;if(out0>.42){out0=0;k=(k+1)%G.length;v=0;pl.querySelector('img').src=G[k];pl.querySelector('b').textContent=o.texts[k]||'';x=0;y=0}}
  const f=out0?ease(out0/.42):0;pl.style.setProperty('--d',v.toFixed(3));pl.style.transform=`translate(${x+f*460}px,${y-f*60}px) rotate(${x*.11+Math.sin(t)*.8-1+f*26}deg)`
  const m=v>=1?'다 나왔어요':v>.45?'조금만 더 흔들어요':'사진을 잡고 흔들어 보세요';if(m!==said){said=m;ht.innerHTML=`<span>${m}</span><small>${v>=1?'누르면 다음 장':'흔들수록 빨리 떠올라요'}</small>`;if(v>=1)S.buzz([20,40])}})
 return {swing:(a,c)=>{x=clamp(x+a,-90,90);swing(a,c)}}
}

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
 const made=root.querySelector('.badge');if(made){const a=made.cloneNode(true);a.className='made';it.host.append(a)}
 return true
}
window.GP_ME_ACTS={list,mount,apply,has:n=>Object.hasOwn(acts,n)}
})()
