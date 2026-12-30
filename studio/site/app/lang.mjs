// 관리페이지의 외국어 화면(#/desk/홈페이지/lang). 언어를 켜고 끄고, 자동 번역한 글을 사장님이 고친다.
// 번역할 글은 숨겨 연 홈페이지를 끝까지 내려 보며 모은다. 단추를 누르거나 화면이 열린 뒤에 만들어지는 글까지 번역하기 위해서다.
import {$,$$,h,api,toast,dialog,pageOf} from './kit.mjs'
import {planDialog} from './room.mjs'
import {LANGS,lookScript} from '../lang.mjs'
import {PLANS,PAID} from '../plans.mjs'
const num=n=>Number(n||0).toLocaleString('ko-KR'),won=n=>num(n)+'원',busy=async(b,fn)=>{if(b)b.disabled=true;try{return await fn()}catch(e){toast(e.message)}finally{if(b)b.disabled=false}}
// 이 언어가 들어 있는 가장 싼 플랜
const from=l=>PLANS[PAID.find(k=>PLANS[k].langs?.includes(l))]
// 게시한 화면에 실제로 그려지는 글. 화면을 못 열면 빈 목록을 돌려주고, 서버가 뽑은 글만 번역한다
async function look(id){
 try{
  const {doc,tpl}=await api('site.version',{id,v:'live'}),html=await pageOf(doc,{tpl}),i=html.lastIndexOf('</body>'),s=lookScript(),f=document.createElement('iframe')
  f.setAttribute('sandbox','allow-scripts');f.setAttribute('aria-hidden','true');f.tabIndex=-1;f.style.cssText='position:fixed;left:-3000px;top:0;width:1280px;height:900px;border:0;opacity:0;pointer-events:none'
  return await new Promise(ok=>{const end=v=>{clearTimeout(t);removeEventListener('message',on);f.remove();ok(v)},on=e=>{if(e.source===f.contentWindow&&Array.isArray(e.data?.gpSeen))end(e.data.gpSeen)},t=setTimeout(()=>end([]),14000);addEventListener('message',on);f.srcdoc=i<0?html+s:html.slice(0,i)+s+html.slice(i);document.body.append(f)})
 }catch{return []}
}
// 남은 글이 없을 때까지 나눠서 번역한다. say(끝난 수, 전체 수)
async function run(id,l,{seen,say=()=>{},on}={}){
 let r,last=Infinity;seen??=await look(id)
 for(let i=0;i<12;i++){r=await api('site.lang',{id,step:'run',l,...(i?{}:{seen}),...(on===undefined?{}:{on})});say(r.all-r.left,r.all);if(!r.left||r.left>=last)break;last=r.left}
 return r
}
// 게시한 뒤 부른다. 켜 둔 언어에서 새로 생긴 글만 조용히 번역한다
export async function autoLang(id){
 const s=await api('site.lang',{id}).catch(()=>null);if(!s?.on?.length)return
 const seen=await look(id),done=[];for(const l of s.on)try{const r=await run(id,l,{seen});if(r)done.push(LANGS[l].ko)}catch{}
 if(done.length)toast(done.join(', ')+' 화면도 새 내용으로 바꿨습니다.')
}
export async function langView(b,X){
 const {id,open,none,edit}=X;b.innerHTML='<p class="dk-h" role="status">불러오는 중입니다.</p>'
 let S;try{S=await api('site.lang',{id})}catch(e){b.innerHTML=none(h(e.message),`<a class="dk-b" href="${edit()}">홈페이지 고치기</a>`);return}if(!b.isConnected)return
 const url=l=>open?open+'?lang='+l:'',plan=x=>busy(x,async()=>{const r=await api('site.room',{id});planDialog(r.room,{api,card:r.card,reload:async()=>{S=await api('site.lang',{id});draw()}})})
 const state=l=>{const c=S.n?.[l];if(!S.can.includes(l))return ['off','월 '+won(from(l).price)+' 플랜부터'];if(!S.ok[l])return ['wait','아직 번역하지 않았습니다'];return S.on.includes(l)?['on',c.left?`새로 생긴 글 ${num(c.left)}개를 번역해야 합니다`:`글 ${num(c.all)}개를 번역했습니다`+(c.own?`. ${num(c.own)}개는 직접 고쳤습니다`:'')]:['off','꺼 두었습니다. 손님에게 보이지 않습니다']}
 function draw(){
  if(!b.isConnected)return
  b.innerHTML=`<section class="dk-c lg-top"><div><h2>외국인 손님에게는 그 나라 말로 보여 줍니다</h2><p>손님 휴대폰의 언어에 맞춰 자동으로 바뀝니다. 손님이 화면에서 직접 언어를 고를 수도 있습니다. 한국어 홈페이지는 지금 그대로입니다.</p></div></section>
  <section class="dk-c"><header><h2>언어</h2></header><ul class="dk-l dk-rows lg-l">${Object.entries(LANGS).map(([l,x])=>{const [c,t]=state(l),can=S.can.includes(l),ok=S.ok[l],on=S.on.includes(l),left=S.n?.[l]?.left
   return `<li data-l="${l}"><span class="dk-w"><b>${x.ko} <i lang="${x.html}">${x.label}</i></b><small class="${c}">${t}</small></span>${!can?'<button type="button" class="dk-b" data-plan>플랜 보기</button>':!ok?'<button type="button" class="dk-b main" data-run>번역하기</button>':`${left?'<button type="button" class="dk-b main" data-run>새 글 번역</button>':''}<button type="button" class="dk-b" data-fix>고치기</button>${on&&url(l)?`<a class="dk-b" href="${h(url(l))}" target="_blank" rel="noopener">열어 보기</a>`:''}<label class="lg-sw"><input type="checkbox" role="switch" ${on?'checked':''} aria-label="${x.ko} 화면 켜기"><i></i></label>`}</li>`}).join('')}</ul></section>
  <section class="dk-c"><header><h2>알아 두세요</h2></header><ul class="ck lg-ck"><li>홈페이지를 고쳐서 다시 게시하면 바뀐 글만 새로 번역합니다. 직접 고친 번역은 그대로 둡니다.</li><li>손님이 고른 상품과 문의 항목은 사장님께 한국어로 옵니다. 손님이 직접 적은 글은 적은 그대로 옵니다.</li><li>사진 속에 들어 있는 글자는 바뀌지 않습니다.</li><li>주문서와 결제 화면은 아직 한국어로 열립니다.</li></ul></section>`
  $$('[data-plan]',b).forEach(x=>x.onclick=()=>plan(x));$$('[data-fix]',b).forEach(x=>x.onclick=()=>busy(x,()=>fix(x.closest('li').dataset.l)))
  $$('[data-run]',b).forEach(x=>x.onclick=()=>{const li=x.closest('li'),l=li.dataset.l,s=$('small',li);$$('[data-run]',b).forEach(y=>y.disabled=true);x.textContent='번역하는 중';s.className='go';s.setAttribute('role','status');s.textContent='홈페이지의 글을 모으고 있습니다'
   run(id,l,{say:(n,all)=>{s.textContent=`글 ${num(all)}개 가운데 ${num(n)}개를 번역했습니다`}}).then(async r=>{S=await api('site.lang',{id});draw();toast(r.left>Math.max(2,r.all*.03)?`${num(r.left)}개가 남았습니다. 잠시 뒤 다시 눌러 주세요.`:LANGS[l].ko+' 화면이 열렸습니다.')},e=>{toast(e.message);draw()})})
  $$('.lg-sw input',b).forEach(x=>x.onchange=()=>busy(x,async()=>{const l=x.closest('li').dataset.l;try{S={...S,...await api('site.lang',{id,step:'on',l,v:x.checked})}}finally{draw()}toast(LANGS[l].ko+(S.on.includes(l)?' 화면을 켰습니다.':' 화면을 껐습니다.'))}))
 }
 // 번역 고치기. 칸을 벗어나면 바로 저장한다. 비우면 다음에 다시 번역한다
 async function fix(l){
  const R=await api('site.lang',{id,l}),x=LANGS[l],d=dialog(`<div class="sh-d lg-d"><header><h2>${x.ko} 번역 고치기</h2><button type="button" class="dk-b" data-close>닫기</button></header><div class="dk-in"><p class="dk-h">칸을 고치고 다른 곳을 누르면 저장됩니다. 맨 위 업체 이름부터 확인해 주세요.</p><label class="dk-find"><input type="search" placeholder="한국어나 ${x.ko}로 찾기" aria-label="번역 찾기"></label><ol></ol><p class="dk-h" data-none hidden>찾는 글이 없습니다.</p></div></div>`,'dk-draw wide'),ol=$('ol',d)
  const row=(r,i)=>`<li data-i="${i}"><label for="lg-${i}">${h(r.k)}</label><span><textarea id="lg-${i}" rows="1" lang="${x.html}" spellcheck="false" maxlength="1200">${h(r.t)}</textarea>${r.own?'<em>직접 고침</em>':r.t?'':'<em class="no">번역 없음</em>'}</span></li>`,grow=t=>{t.style.height='auto';t.style.height=t.scrollHeight+2+'px'}
  const list=q=>{q=q.trim().toLowerCase();const L=R.rows.map((r,i)=>[r,i]).filter(([r])=>!q||r.k.toLowerCase().includes(q)||r.t.toLowerCase().includes(q)).slice(0,300);ol.innerHTML=L.map(([r,i])=>row(r,i)).join('');$('[data-none]',d).hidden=L.length>0;$$('textarea',ol).forEach(grow)}
  list('');$('input[type=search]',d).oninput=e=>list(e.target.value);ol.addEventListener('input',e=>{if(e.target.matches('textarea'))grow(e.target)})
  let dirty=false;ol.addEventListener('change',e=>{const t=e.target.closest('textarea');if(!t)return;const r=R.rows[+t.closest('li').dataset.i],v=t.value.trim();if(v===r.t)return
   busy(null,async()=>{await api('site.lang',{id,step:'save',l,edits:{[r.k]:v}});const old=r.t;r.t=v;r.own=v?1:0;dirty=true;if(r===R.rows[0]&&v&&old.length>1){for(const x of R.rows)if(x!==r&&!x.own&&x.k.includes(r.k))x.t=x.t.replaceAll(old,v);list($('input[type=search]',d).value);return}const e=$('em',t.parentNode)||t.parentNode.appendChild(document.createElement('em'));e.textContent=v?'저장했습니다':'번역 없음';e.className=v?'':'no'})})
  d.addEventListener('close',async()=>{if(dirty)try{S=await api('site.lang',{id});draw()}catch{}})
 }
 draw()
}
