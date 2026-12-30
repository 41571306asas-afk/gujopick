// 신년 이벤트 손님에게만 보이는 비밀 배너. 추적 링크(gujo.me/2027/…)나 공유 주소(?e=…)로 들어온 브라우저에서만 움직인다.
// 그냥 들어온 손님에게는 아무 요청도 보내지 않고 아무것도 그리지 않는다. 혜택은 화면이 아니라 서버가 정한다.
(()=>{
 if(window.top!==window||location.hostname==='admin.gujo.me')return
 const params=new URLSearchParams(location.search),given=params.get('e')||'',known=/(?:^|; )gp2027=1/.test(document.cookie)
 const page=/^\/2027(\.html)?$/.test(location.pathname)?'detail':location.pathname==='/maker.html'?'maker':['/','/index.html'].includes(location.pathname)?'home':''
 const none=()=>{if(page==='detail')location.replace('/')}
 if(!page||!given&&!known){none();return}
 const call=(op,p={})=>fetch('/api/tm',{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,body:JSON.stringify({op:'ad.'+op,p})}).then(r=>{if(!r.ok)throw Error();return r.json()})
 const ref=(()=>{try{const h=new URL(document.referrer).hostname;return h===location.hostname?'':h}catch{return ''}})()
 let code='',full=false
 const url=()=>'https://gujo.me/?e='+code
 // 주소창에는 언제나 이 사람의 공유 번호를 둔다. 앱의 공유 단추나 주소 복사로 보내도 공유받아 들어온 것을 알 수 있다.
 const mark=()=>{if(page==='maker')return;const q=new URLSearchParams(location.search);if(q.get('e')===code)return;q.set('e',code);history.replaceState(history.state,'',location.pathname+'?'+q+location.hash)}
 const ready=call('me',{e:given,ref}).then(d=>{if(!d.code){none();return ''}code=d.code;full=!!d.full;mark();if(page!=='home')call('step',{step:page==='maker'?'start':'detail'}).catch(()=>{});return code},()=>'')
 async function share(){
  await ready;call('step',{step:'share'}).catch(()=>{})
  const data={title:'2027년, 사장님만 평생 무료',text:'홈페이지도 쇼핑몰도 제작비 0원. 이 링크로 들어와야 적용돼요.',url:url()}
  if(navigator.share)try{await navigator.share(data);return ''}catch(e){if(e.name==='AbortError')return ''}
  try{await navigator.clipboard.writeText(data.url);return '링크를 복사했어요. 붙여넣어 보내 주세요.'}
  catch{const t=document.createElement('textarea');t.value=data.url;t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();return ok?'링크를 복사했어요. 붙여넣어 보내 주세요.':data.url}
 }
 window.gpEvent={ready,share}
 if(page==='detail')return
 const SEEN='gp2027-seen',seen=()=>{try{return localStorage.getItem(SEEN)}catch{return 1}},keep=()=>{try{localStorage.setItem(SEEN,'1')}catch{}}
 // 손님이 보는 화면에만 띄운다. 관리자, 로그인, 편집 화면에서는 감춘다.
 const quiet=()=>page==='home'?/^#\/(admin|login|signup|mypage)/.test(location.hash):/^#\/(edit|try|desk|shop|boss|settle|people|person)/.test(location.hash)
 ready.then(ok=>{
  if(!ok)return
  const host=document.createElement('gp-2027'),root=host.attachShadow({mode:'open'})
  root.innerHTML=`<style>
:host{all:initial;font-family:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;color:#0b1636;word-break:keep-all;-webkit-font-smoothing:antialiased}
*{box-sizing:border-box;margin:0}button,a{font:inherit;color:inherit;letter-spacing:inherit;text-decoration:none;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}:focus-visible{outline:3px solid #8fb0ff;outline-offset:2px}
dialog{border:0;padding:0;width:min(420px,calc(100vw - 32px));max-width:none;max-height:calc(100% - 24px);margin:auto;border-radius:28px;overflow:hidden auto;background:#1a4fe0;color:#fff;box-shadow:0 30px 80px #0b163666}
dialog::backdrop{background:#0b1636a6}
.pic{display:block;width:100%;height:min(316px,42vh);object-fit:cover;object-position:50% 34%;-webkit-mask-image:linear-gradient(#000 82%,#0000);mask-image:linear-gradient(#000 82%,#0000)}
.in{padding:0 26px 24px;display:grid;gap:10px}h2{font-size:38px;line-height:1.16;font-weight:850;letter-spacing:-.055em}h2:focus-visible{outline:0}h2 small{display:block;margin-bottom:6px;font-size:20px;font-weight:750;letter-spacing:-.04em}p{font-size:16px;line-height:1.55;font-weight:500;letter-spacing:-.025em;color:#e4ecff}
.go{display:flex;align-items:center;justify-content:center;gap:6px;min-height:58px;margin-top:12px;border-radius:18px;background:#fff;color:#1a4fe0;font-size:18px;font-weight:800;letter-spacing:-.035em}.go svg{width:18px;height:18px}
.no{min-height:44px;margin-bottom:-8px;font-size:15px;font-weight:600;color:#d5e1ff}
dialog[open]{animation:up .42s cubic-bezier(.2,.9,.25,1.08)}dialog[open]::backdrop{animation:dim .25s}@keyframes up{from{transform:translateY(40px) scale(.96);opacity:0}}@keyframes dim{from{opacity:0}}
.pill{position:fixed;z-index:38;left:max(14px,env(safe-area-inset-left));bottom:calc(var(--b,24px) + env(safe-area-inset-bottom));display:flex;align-items:center;gap:9px;min-height:48px;padding:6px 15px 6px 7px;border-radius:24px;background:#1a4fe0;color:#fff;font-size:15px;font-weight:750;letter-spacing:-.035em;box-shadow:0 8px 24px #0b163640;white-space:nowrap}.pill[hidden]{display:none}.pill i{display:grid;place-items:center;width:36px;height:36px;border-radius:12px;background:linear-gradient(#fff,#e3e8f6);color:#1a52f0;font-style:normal;font-weight:900;font-size:21px;box-shadow:0 2px 5px #0b163655}.pill b{font-weight:inherit}.pill svg{width:14px;height:14px;opacity:.85}
@media(max-width:430px){.home b{display:none}}@media(max-width:380px){.home svg{display:none}}@media(max-width:350px){.home{--b:84px}h2{font-size:33px}}@media(max-height:620px){.pic{height:33vh;object-position:50% 14%}.in{gap:7px;padding-bottom:18px}.go{margin-top:6px;min-height:52px}}
@media(min-width:700px){dialog{width:460px}h2{font-size:44px}.in{padding:0 34px 28px}}
@media(prefers-reduced-motion:reduce){dialog[open],dialog[open]::backdrop{animation:none}}@media print{:host{display:none}}
</style><dialog aria-labelledby="t"><img class="pic" src="/ads/tiles.webp" alt="" width="1200" height="1111"><div class="in"><h2 id="t" tabindex="-1" autofocus><small>오셨군요!</small>2027년 사장님만<br>평생 무료!</h2><p>이 링크로 들어오는 사장님에게만<br>나오는 비밀 배너예요!</p><a class="go" href="/2027">자세히 보기<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></a><button type="button" class="no">먼저 둘러볼게요</button></div></dialog><a class="pill ${page}" href="/2027" hidden><i aria-hidden="true">0</i><span>${page==='maker'?'공개하면 평생 무료':'평생 무료<b> 적용 중</b>'}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></a>`
  document.body.append(host)
  const box=root.querySelector('dialog'),pill=root.querySelector('.pill'),link=()=>'/2027?e='+code
  root.querySelectorAll('a').forEach(a=>{a.href=link();a.addEventListener('click',keep)})
  const draw=()=>{const off=full||quiet();pill.hidden=off||box.open;if(off&&box.open)box.close()}
  root.querySelector('.no').onclick=()=>box.close();box.addEventListener('click',e=>{if(e.target===box)box.close()});box.addEventListener('close',()=>{keep();draw()})
  if(page==='maker'){
   // 만들기 화면 아래쪽에는 이전·다음 줄이나 질문 칸이 붙어 있다. 그 위로 올려 단추를 가리지 않는다.
   let wait=0
   const fit=()=>{wait=0;const H=innerHeight;let b=16;for(const e of document.querySelectorAll('.foot,.ask2')){const r=e.getBoundingClientRect();if(r.height&&r.top<H-8&&r.bottom>H-80)b=Math.max(b,H-r.top+12)}pill.style.setProperty('--b',b+'px')},soon=()=>{wait||=requestAnimationFrame(fit)}
   new MutationObserver(soon).observe(document.body,{childList:true,subtree:true});addEventListener('scroll',soon,{passive:true});addEventListener('resize',soon);fit()
  }
  if(page==='home'&&!full&&!seen()&&!quiet())box.showModal()
  addEventListener('gp-gift',()=>call('me').then(d=>{full=!!d.full;draw()},()=>{})) // 방금 무료를 썼으면 표시를 거둔다
  draw();addEventListener('hashchange',()=>{mark();draw()});addEventListener('pageshow',e=>{if(e.persisted)draw()})
 })
})()
