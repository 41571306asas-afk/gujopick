(()=>{
 async function call(op,args={}){
  const {token,...p}=args;
  const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,p}),credentials:'same-origin',cache:'no-store'});
  const d=await r.json();
  if(!r.ok||d.error)throw Error(d.error||'처리하지 못했습니다. 다시 시도해 주세요.');
  return d;
 }
 window.gpCall=call;
 const auth=async(op,a)=>{
  const d=await call(op,a);
  return {...d,token:crypto.randomUUID(),user:d.user?.role==='owner'?{...d.user,role:'staff'}:d.user};
 };
 const api={login:a=>auth('login',a),register:a=>auth('register',a),changePassword:a=>auth('changePassword',a),
 async submitRevisionRequest(a){
  const {user:u}=await call('getViewerAccess');
  return sendRequest({name:u.name,phone:u.phone,shop:u.shopName,email:u.email,type:'수정 요청 '+a.category,message:a.content,revision:{category:a.category,content:a.content}});
 }};
 for(const op of ['getViewerAccess','logout','getMyPage','getAdminData','claimApplication','updateProfile','setUserActive','updateApplication','createApplication','deleteApplication','updateRevisionRequest'])api[op]=a=>call(op,a);
 window.memberActions=api;
})();

// Premium white UI for 구조픽 포토 내 작업 + 마이페이지: same blue/white
// system as the main site, Toss/Apple-style spacing and soft filled inputs.
(()=>{
 const css=`
 body.gp-premium{background:#f7f9fc!important;color:#191f28;letter-spacing:-.025em;word-break:keep-all}
 body.gp-premium h1,body.gp-premium h2,body.gp-premium h3{letter-spacing:-.045em;color:#191f28}
 body.gp-premium main section,body.gp-premium main>div>div{border-color:rgba(0,0,0,.04)!important}
 body.gp-premium input:not([type=checkbox]):not([type=radio]),body.gp-premium textarea,body.gp-premium select{
   background:#f2f4f6!important;border:2px solid transparent!important;border-radius:16px!important;
   min-height:54px;padding:14px 18px!important;font-size:16px;color:#191f28;outline:none!important;transition:.15s}
 body.gp-premium input:focus,body.gp-premium textarea:focus,body.gp-premium select:focus{
   background:#fff!important;border-color:#2975f9!important;box-shadow:0 0 0 4px rgba(41,117,249,.10)}
 body.gp-premium button{border-radius:16px!important;font-weight:700;transition:.15s}
 body.gp-premium button:active{transform:scale(.99)}
 body.gp-premium a{transition:.15s}
 @media(max-width:800px){body.gp-premium main{padding-left:16px;padding-right:16px}}`;
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 const rgb=v=>{const m=v.match(/[\d.]+/g);return m?m.slice(0,3).map(Number):null};
 const isOrange=c=>c&&c[0]>180&&c[1]>50&&c[1]<150&&c[2]<90;
 const isWarm=c=>c&&c[0]>245&&c[1]>230&&c[1]<250&&c[2]>215&&c[2]<245;
 function paint(){
  const photo=location.hash.startsWith('#/photo'),my=location.hash.startsWith('#/mypage');
  document.body.classList.toggle('gp-premium',photo||my);
  if(!photo)return;
  document.querySelectorAll('body *').forEach(el=>{
   const s=getComputedStyle(el),bg=rgb(s.backgroundColor),fg=rgb(s.color);
   if(isOrange(bg))el.style.setProperty('background-color','#2064e8','important');
   if(isOrange(fg))el.style.setProperty('color','#2064e8','important');
   if(isWarm(bg))el.style.setProperty('background-color','#f7f9fc','important');
   if(isOrange(rgb(s.borderTopColor)))el.style.setProperty('border-color','#2064e8','important');
  });
 }
 let queued=false;
 const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;paint()})};
 new MutationObserver(schedule).observe(document.documentElement,{childList:true,subtree:true});
 addEventListener('hashchange',schedule);
 if(document.readyState==='loading')addEventListener('DOMContentLoaded',schedule);else schedule();
})();

// Sample apply: open the application form in a same-window popup sheet.
(()=>{
 function openApply(src){
  document.querySelector('.gp-apply-pop')?.remove();
  const wrap=document.createElement('div');wrap.className='gp-apply-pop';
  wrap.innerHTML=`<style>
   .gp-apply-pop{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.45);backdrop-filter:blur(6px);display:flex;align-items:flex-end;justify-content:center}
   .gp-apply-sheet{background:#fff;width:min(760px,100%);height:min(92svh,900px);border-radius:28px 28px 0 0;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 -12px 64px rgba(0,0,0,.25);animation:gpUp .28s ease}
   @keyframes gpUp{from{transform:translateY(40px);opacity:.6}}
   .gp-apply-head{display:flex;align-items:center;justify-content:space-between;padding:18px 22px;border-bottom:1px solid #eef1f5}
   .gp-apply-head b{font-size:18px;letter-spacing:-.03em;color:#191f28}
   .gp-apply-head button{width:40px;height:40px;border-radius:14px;background:#f2f4f6;font-size:18px;color:#4e5968}
   .gp-apply-sheet iframe{flex:1;width:100%;border:0}
   @media(min-width:760px){.gp-apply-pop{align-items:center;padding:24px}.gp-apply-sheet{border-radius:28px}}
  </style><div class="gp-apply-sheet" role="dialog" aria-modal="true" aria-label="시안 신청">
   <div class="gp-apply-head"><b>이 구조로 시안 신청하기</b><button type="button" aria-label="닫기">✕</button></div>
   <iframe title="시안 신청 폼" src="${src}"></iframe></div>`;
  const close=()=>{wrap.remove();document.body.style.overflow=''};
  wrap.addEventListener('click',e=>{if(e.target===wrap)close()});
  wrap.querySelector('button').onclick=close;
  addEventListener('keydown',function esc(e){if(e.key==='Escape'){close();removeEventListener('keydown',esc)}});
  document.body.append(wrap);document.body.style.overflow='hidden';
 }
 document.addEventListener('click',e=>{
  const el=e.target.closest('a,button');if(!el||el.closest('.gp-apply-pop'))return;
  if(!el.textContent.includes('이 구조로 신청'))return;
  e.preventDefault();e.stopPropagation();
  let src=el.getAttribute('href')||'';
  if(!src||src.startsWith('#'))src='/order.html'+(location.search||'')+'#/homepage';
  else if(!src.includes('order.html'))src='/order.html#/homepage';
  openApply(src);
 },true);
})();
