// 메인 맨 아래(푸터) 글자를 눌러서 고치는 도구. 대표로 로그인했을 때만 public/foot.js 가 불러온다. 권한은 저장할 때 서버가 다시 확인한다.
import {api,h} from './kit.mjs'
const CSS=`.ft-own{display:flex;align-items:center;justify-content:space-between;gap:12px 20px;margin-bottom:34px;padding:14px 18px;border-radius:14px;background:#edf3ff;color:#173f9e;font-size:16px;line-height:1.5;font-weight:600;letter-spacing:-.02em;word-break:keep-all}.ft-own button{flex:none;min-height:44px;padding:0 20px;border-radius:12px;background:#1b58e8;color:#fff;font-weight:700}.ft-own button:hover{background:#1344cb}
.ft-on [data-ft]{outline:1.5px dashed #8fb0f7;outline-offset:1px;padding-inline:3px;border-radius:4px;cursor:text;text-decoration:none}.ft-on [data-ft]:hover,.ft-on [data-ft]:focus-visible{outline:2px solid #1b58e8;background:#edf3ff}.ft-on [data-ft][contenteditable]{outline:2.5px solid #1b58e8;background:#fff;color:#14171f;min-width:3em;white-space:pre-wrap;overflow-wrap:anywhere}.ft-on a[data-ft],.ft-on span[data-ft]{display:inline-block;max-width:100%;margin:2px 3px 2px 0;line-height:1.6}.ft-on b[data-ft]{margin-left:4px}.ft-on p[data-ft],.ft-on h3[data-ft]{width:fit-content;min-width:3em}.ft-on p[data-ft]+p[data-ft]{margin-top:10px}.ft-on{padding-bottom:300px!important}.ft-on .ft-0:not([contenteditable])::after{content:"비워서 숨긴 자리";color:#8a94a5}
.ft-bar{position:fixed;z-index:2147483000;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:14px 18px;width:max-content;max-width:min(94vw,760px);padding:14px 14px 14px 22px;border-radius:18px;background:#14171f;color:#fff;font-size:16px;line-height:1.5;letter-spacing:-.02em;word-break:keep-all;box-shadow:0 14px 44px #0005}.ft-bar b{display:block;font-weight:700}.ft-bar span{display:block;color:#c9d1df;font-size:15px}.ft-bar .er{color:#ffb4a8}.ft-bar div:last-child{display:flex;flex:none;gap:8px}.ft-bar button{min-height:46px;padding:0 18px;border-radius:12px;background:#2c323f;color:#fff;font-size:16px;font-weight:700;white-space:nowrap}.ft-bar .go{background:#2f6bff}.ft-bar button:disabled{opacity:.6}.ft-bar :focus-visible,.ft-own :focus-visible{outline:3px solid #8fb0f7;outline-offset:2px}
@media(max-width:700px){.ft-own{flex-direction:column;align-items:flex-start;font-size:15px}.ft-bar{flex-direction:column;align-items:stretch;width:calc(100vw - 24px);max-width:none;padding:16px;bottom:calc(12px + env(safe-area-inset-bottom))}.ft-bar div:last-child button{flex:1}}`
const SAY=['푸터 글자를 눌러 고치세요','파란 점선이 있는 글자를 누르면 그 자리에서 바로 고칠 수 있어요.']
export async function edit({root,list,paint,map,year}){
 const got=await fetch('/api/projects?hot=foot-edit',{cache:'no-store',credentials:'same-origin'}).then(r=>r.ok?r.json():null);if(!got)return null
 map(got.foot);const css=document.createElement('style');css.textContent=CSS;document.head.append(css)
 const own=document.createElement('div'),bar=document.createElement('div');own.className='ft-own';bar.className='ft-bar';bar.setAttribute('role','status')
 let on=false,cur=null,busy=false,undo=null,host=null
 const rule=k=>got.spots[k]||{label:'메뉴 이름',max:30,must:/\/(terms|privacy)$/.test(k)}
 // 화면의 연도는 {년}으로 적어 두어 해가 바뀌면 저절로 바뀐다
 const pack=(k,t)=>{t=t.replace(/\s+/g,' ').trim();return k==='copy'?t.replace(year,'{년}'):t}
 function say(a,b,btns=[],bad=false){bar.innerHTML=`<div><b>${h(a)}</b>${b?`<span${bad?' class="er"':''}>${h(b)}</span>`:''}</div><div>${btns.map(([k,t,go])=>`<button type="button" data-do="${k}"${go?' class="go"':''}${busy?' disabled':''}>${t}</button>`).join('')}</div>`}
 const idle=(a=SAY[0],b=SAY[1])=>say(a,b,[...(undo?[['undo','되돌리기']]:[]),['done','다 고쳤어요',true]])
 const ask=(msg='')=>{const r=rule(cur.x.k);say(r.label+' 고치기',msg||[r.hint,r.must?'':'비우면 손님 화면에서 숨겨요.'].filter(Boolean).join(' ')||'다 적었으면 저장을 눌러 주세요.',[['cancel','취소'],['save','저장',true]],!!msg)}
 const texts=()=>{own.innerHTML=`<span>${on?'글자를 눌러 고치는 중이에요.':'관리자에게만 보여요. 이 아래 글자를 눌러서 바로 고칠 수 있어요.'}</span>${on?'':'<button type="button">푸터 고치기</button>'}`}
 function mark(){for(const {k,e} of list()){if(!host?.contains(e))continue;if(on){e.dataset.ft=k;e.tabIndex=0;e.setAttribute('aria-label',rule(k).label+' 고치기')}else{delete e.dataset.ft;e.removeAttribute('aria-label');if(e.tagName!=='A')e.removeAttribute('tabindex')}}}
 function mode(v){if(!v&&cur)stop();on=v;tool.on=v;host?.classList.toggle('ft-on',v);const d=host?.querySelector('.gp-company');if(d)d.open=v;texts();mark();paint();if(v){undo=null;document.body.append(bar);idle()}else bar.remove()}
 function start(e){
  const x=list().find(x=>x.e===e);if(!x||busy)return
  e.removeAttribute('aria-label');e.contentEditable='true';e.textContent=e.textContent.trim();cur={x,old:map()[x.k]??null,first:pack(x.k,e.textContent)};e.focus()
  const s=getSelection(),r=document.createRange();r.selectNodeContents(e);r.collapse(false);s.removeAllRanges();s.addRange(r);ask()
  // 아래 안내판이나 위쪽 메뉴에 가리면 가운데로 옮긴다
  const b=e.getBoundingClientRect();if(b.top<90||b.bottom>bar.getBoundingClientRect().top-16)e.scrollIntoView({block:'center',behavior:'smooth'})
 }
 function stop(){const e=cur?.x.e;cur=null;if(e){e.removeAttribute('contenteditable');mark();paint()}}
 async function send(k,text){busy=true;try{map((await api('hot.foot',{key:k,text})).foot);return true}finally{busy=false}}
 // 저장하면 true. 바뀐 게 없으면 저장하지 않고 닫는다
 async function save(){
  if(!cur||busy)return false;const {x,old,first}=cur,t=pack(x.k,x.e.textContent);if(t===first){stop();idle();return true}
  busy=true;say(rule(x.k).label+' 저장하고 있어요','',[['save','저장',true]])
  try{await send(x.k,t===pack(x.k,x.was)?null:t);undo={k:x.k,text:old};stop();idle(rule(x.k).label+' 바꿨어요','손님 화면에는 1분 안에 보여요. 다른 글자도 눌러서 이어 고치세요.');return true}
  catch(e){ask(e.message);x.e.focus();return false}
 }
 bar.onclick=async e=>{
  const k=e.target.closest('button')?.dataset.do;if(!k||busy)return
  if(k==='save')save();else if(k==='cancel'){stop();idle()}else if(k==='done')mode(false)
  else if(k==='undo'&&undo){const u=undo;try{say('되돌리고 있어요','');await send(u.k,u.text);undo=null;paint();idle(rule(u.k).label+' 되돌렸어요','손님 화면에는 1분 안에 보여요.')}catch(x){idle('되돌리지 못했어요',x.message)}}
 }
 // 휴대폰 자판이 올라오면 안내판도 그 위로 올린다
 const vv=window.visualViewport,lift=()=>{const k=vv?innerHeight-vv.height-vv.offsetTop:0;bar.style.bottom=k>60?k+12+'px':''};vv?.addEventListener('resize',lift);vv?.addEventListener('scroll',lift)
 own.onclick=e=>{if(e.target.closest('button'))mode(!on)}
 // 고치는 동안에는 링크로 넘어가거나 사업자 정보가 접히지 않게 한다
 async function press(e){
  if(!on||own.contains(e.target))return;const t=e.target.closest?.('[data-ft]');if(!t){if(e.target.closest?.('a,summary'))e.preventDefault();return}
  e.preventDefault();e.stopPropagation();if(cur?.x.e===t||busy)return;if(cur&&!await save())return;start(t)
 }
 function key(e){
  const t=e.target.closest?.('[data-ft]');if(!on||!t)return
  if(cur?.x.e!==t){if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();press(e)}return}
  e.stopPropagation();if(e.isComposing)return
  if(e.key==='Enter'){e.preventDefault();save()}else if(e.key==='Escape'){e.preventDefault();stop();idle();t.focus()}
  else if(e.key===' '){e.preventDefault();document.execCommand('insertText',false,' ')} // 접는 제목 안에서는 빈칸이 접기 단추로 먹힌다
 }
 const up=e=>{if(cur?.x.e.contains(e.target)&&(e.key===' '||e.key==='Enter')){e.preventDefault();e.stopPropagation()}}
 const paste=e=>{if(!cur?.x.e.contains(e.target))return;e.preventDefault();document.execCommand('insertText',false,(e.clipboardData?.getData('text/plain')||'').replace(/\s+/g,' '))}
 const drop=e=>{if(cur)e.preventDefault()},ear=[['click',press,true],['keydown',key,true],['keyup',up,true],['paste',paste,true],['drop',drop,true],['dragstart',drop,true]]
 const tool={on:false,
  at(f){if(f===host)return mark();if(host)for(const [k,fn,c] of ear)host.removeEventListener(k,fn,c);if(cur)cur=null;host=f;own.remove();if(!f){bar.remove();return}
   for(const [k,fn,c] of ear)f.addEventListener(k,fn,c);(f.firstElementChild||f).prepend(own);if(on)mode(false);else texts()},
  off(){if(on)mode(false);if(host)for(const [k,fn,c] of ear)host.removeEventListener(k,fn,c);own.remove();bar.remove();css.remove();vv?.removeEventListener('resize',lift);vv?.removeEventListener('scroll',lift)}
 }
 return tool
}
