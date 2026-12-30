// 편집기와 관리자 화면이 함께 쓰는 도구: 서버 호출, 사진 처리, 미리보기.
import {renderPage} from '../render.mjs'
import {isImage,INFO} from '../model.mjs'
import {styles,media} from '../../../templates/registry.mjs'
import {studioPhoto} from '../photo-process.mjs'
import {render as renderOriginal} from '../orig-render.mjs'
import {stockUrl} from '../photos.mjs'
import {paperOf,papers,fitPaper} from '../paper.mjs'
import {tradeOf} from '../trade.mjs'
import {payFor} from '../pay-hooks.mjs'
export const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)]
export const h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
export const icon={bell:'M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7M10 20a2 2 0 0 0 4 0',full:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',up:'M12 19V5M6 11l6-6 6 6',down:'M12 5v14M6 13l6 6 6-6',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',off:'M3 3l18 18M10 6c7-2 12 6 12 6s-1 2-3 4M6 7c-3 2-4 5-4 5s4 7 10 7c1 0 3 0 4-1',x:'M5 5l14 14M19 5L5 19',undo:'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12',redo:'M15 7l5 5-5 5M20 12H10a6 6 0 0 0 0 12',copy:'M8 8h12v12H8zM4 16V4h12',del:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',plus:'M12 5v14M5 12h14',back:'M15 5l-7 7 7 7',pc:'M3 4h18v12H3zM8 20h8',ph:'M7 2h10v20H7zM11 18h2',list:'M4 6h16M4 12h16M4 18h16',box:'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8',pic:'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M15 9h.01',paint:'M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3s0-3 2-3h3a3 3 0 0 0 3-3c0-5-4-9-9-9zM7 11h.01M10 7h.01M15 7h.01',shop:'M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0',menu:'M4 7h10M4 12h16M4 17h7',mail:'M3 5h18v14H3zM3 6l9 7 9-7',hist:'M3 12a9 9 0 1 0 3-7L3 8M3 3v5h5M12 7v5l4 2'}
export const ic=(k,label,attr='')=>`<button type="button" class="ic" aria-label="${label}" title="${label}" ${attr}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon[k]}"/></svg></button>`
export const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon[k]}"/></svg>`
// 로그인 화면은 gujo.me 한 곳만 쓴다. 누르는 순간 돌아올 곳을 적어 두면 members.js 가 로그인한 뒤 여기로 되돌린다.
export const LOGIN='/#/login',JOIN='/#/signup'
export const comeBack=(to=location.pathname+location.search+(location.hash||''))=>{try{sessionStorage.setItem('gp-login-back',JSON.stringify({to,at:Date.now()}))}catch{}}
document.addEventListener('click',e=>{if(e.target.closest?.(`a[href="${LOGIN}"],a[href="${JOIN}"],a[href$="gujo.me${LOGIN}"],a[href$="gujo.me${JOIN}"]`))comeBack()},true)
// 시험 주소인지. 예시 자료와 시험 입장은 여기서만 켠다.
export const TRYHOST=/\.vercel\.app$|^localhost$|^127\./.test(location.hostname)
export async function api(action,data={}){
 const r=await fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data})}).catch(()=>{throw Object.assign(Error('인터넷 연결을 확인해 주세요.'),{status:0})})
 const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(j.error||'처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.'),{status:r.status});return j
}
let timer;export function toast(msg,action,fn,ms=4200){clearTimeout(timer);let t=$('.toast');if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.append(t)}t.innerHTML='<span>'+h(msg)+'</span>'+(action?'<button type="button">'+h(action)+'</button>':'');t.hidden=false;if(action)$('button',t).onclick=()=>{t.hidden=true;fn()};timer=setTimeout(()=>t.hidden=true,ms)}
export function dialog(html,cls=''){const d=document.createElement('dialog');d.className=cls;d.innerHTML=html;document.body.append(d);d.addEventListener('close',()=>d.remove());d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.close()});d.showModal();return d}
export const ask=(title,body,ok)=>new Promise(res=>{const d=dialog(`<div class="dlg"><h2>${h(title)}</h2><p>${h(body)}</p><div class="acts"><button type="button" data-close>${/취소/.test(ok)?'닫기':'취소'}</button><button type="button" class="go" data-ok>${h(ok)}</button></div></div>`);let v=false;$('[data-ok]',d).onclick=()=>{v=true;d.close()};d.addEventListener('close',()=>res(v))})
// ---- 사진: 원본은 따로 올려 두고, 보정본을 화면에 쓴다.
const cache=new Map()
export const url=src=>/^media:/.test(src)?stockUrl(src.slice(6),false)||'/tpl/media/'+src.slice(6)+'-s.webp':src?cache.get(src)||'/api/studio?id='+src:''
// 로그인 전 고쳐 보기: 사진을 서버에 올리지 않고 이 기기에만 둔다. 저장할 때 한꺼번에 올린다.
let held=null
const box=(mode,fn)=>new Promise((ok,no)=>{const q=indexedDB.open('gp-try',1);q.onupgradeneeded=()=>q.result.createObjectStore('p');q.onerror=()=>no(q.error);q.onsuccess=()=>{const t=q.result.transaction('p',mode),r=fn(t.objectStore('p'));t.oncomplete=()=>{q.result.close();ok(r?.result)};t.onerror=t.onabort=()=>{q.result.close();no(t.error)}}})
const keysIn=doc=>[...new Set(JSON.stringify(doc).match(/img-[a-f0-9]{64}/g)||[])]
export const holdPhotos=on=>{held=on?new Map():null}
export async function heldPhotos(doc){for(const k of keysIn(doc)){const v=await box('readonly',s=>s.get(k)).catch(()=>null);if(v){held?.set(k,v);cache.set(k,v)}}}
// 이 기기에 둔 사진을 내 계정으로 올리고 문서 안의 사진 번호를 새 번호로 바꾼다.
export async function sendPhotos(doc,say=()=>{}){
 const keys=keysIn(doc);let text=JSON.stringify(doc),n=0
 for(const k of keys){const src=held?.get(k)||await box('readonly',s=>s.get(k)).catch(()=>null);if(!src)throw Error('이 기기에 둔 사진을 찾지 못했습니다. 사진을 다시 넣어 주세요.');say(++n,keys.length);const to=await upload(src);text=text.split(k).join(to)}
 return JSON.parse(text)
}
export const dropPhotos=()=>box('readwrite',s=>s.clear()).catch(()=>{})
export async function putPhoto(src){
 if(!held)return upload(src)
 const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(src)),k='img-'+[...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,'0')).join('')
 held.set(k,src);cache.set(k,src);await box('readwrite',s=>s.put(src,k)).catch(()=>{});return k
}
// 어느 홈페이지에 올리는 사진인지 함께 보내야 그 홈페이지의 용량으로 센다. 용량이 가득 차면 편집기가 용량 창을 연다.
let filmAt=null;export const filmBy=f=>{filmAt=f} // 미리보기에 쓸 영상 주소(app/film.mjs)
let site='';export const uploadTo=id=>{site=id||''}
async function upload(src){const r=await fetch('/api/studio',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'file',src,...(site?{site}:{})})});const j=await r.json().catch(()=>({}));if(r.status===413)document.dispatchEvent(new Event('gp-full'));if(!r.ok||!j.key)throw Error(j.error||'사진을 올리지 못했습니다.');if(site)document.dispatchEvent(new Event('gp-room'));cache.set(j.key,src);return j.key}
const load=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('사진을 읽지 못했습니다. JPG, PNG, WebP 파일을 골라 주세요.'));i.src=src})
// 해상도, 흐림, 밝기 검사와 자동 초점. 초점은 윤곽이 많이 모인 곳으로 잡는다.
export function inspect(img,spec){
 const w=img.naturalWidth,hh=img.naturalHeight,k=Math.min(1,256/Math.max(w,hh)),c=document.createElement('canvas'),W=c.width=Math.max(8,Math.round(w*k)),H=c.height=Math.max(8,Math.round(hh*k)),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,W,H)
 const d=x.getImageData(0,0,W,H).data,g=new Float32Array(W*H);let sum=0;for(let i=0;i<g.length;i++){g[i]=d[i*4]*.21+d[i*4+1]*.72+d[i*4+2]*.07;sum+=g[i]}
 let s=0,ss=0,n=0,fx=0,fy=0,ft=0;for(let y=1;y<H-1;y++)for(let X=1;X<W-1;X++){const i=y*W+X,l=4*g[i]-g[i-1]-g[i+1]-g[i-W]-g[i+W];s+=l;ss+=l*l;n++;const e=Math.abs(l)*(1-.55*Math.hypot(X/W-.5,y/H-.5));if(e>9){fx+=X*e;fy+=y*e;ft+=e}}
 const sharp=ss/n-(s/n)**2,light=sum/g.length,notes=[],min=spec?.min
 if(min&&(w<min[0]*.75||hh<min[1]*.75))notes.push(`사진이 작습니다 (${w}×${hh}). ${min[0]}×${min[1]} 이상을 권장합니다.`)
 if(sharp<28)notes.push('초점이 흐려 보입니다. 더 선명한 사진이 있으면 바꿔 주세요.')
 if(light<52)notes.push('사진이 많이 어둡습니다.');if(light>228)notes.push('사진이 너무 밝아 형태가 흐릴 수 있습니다.')
 return {w,h:hh,notes,fx:ft?Math.round(Math.min(85,Math.max(15,fx/ft/W*100))):50,fy:ft?Math.round(Math.min(85,Math.max(15,fy/ft/H*100))):50}
}
export async function addPhoto(file,spec={},mode){
 if(!file||file.size>12000000)throw Error('12MB 이하 사진을 골라 주세요.')
 const o=URL.createObjectURL(file)
 try{
  const img=await load(o),q=inspect(img,spec),k=Math.min(1,2000/Math.max(q.w,q.h)),c=document.createElement('canvas');c.width=Math.round(q.w*k);c.height=Math.round(q.h*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height)
  let raw=c.toDataURL(file.type==='image/png'?'image/png':'image/jpeg',.9);if(raw.length>3200000)raw=c.toDataURL('image/jpeg',.82);if(raw.length>3200000)throw Error('사진 용량이 큽니다. 더 작은 파일을 골라 주세요.')
  const {src,color,cut}=await studioPhoto(file,mode||(spec.logo?'logo':spec.cut?'auto':'tone'))
  const orig=await putPhoto(raw),key=await putPhoto(src)
  return {value:{src:key,orig,fx:cut?50:q.fx,fy:cut?50:q.fy,z:1,w:c.width,h:c.height,...(cut?{cut:true}:{})},notes:q.notes,color:'#'+color,file}
 }finally{URL.revokeObjectURL(o)}
}
export async function rework(orig,mode){const b=await(await fetch(url(orig))).blob(),{src,color,cut}=await studioPhoto(new File([b],'o',{type:b.type}),mode);return {key:await putPhoto(src),cut,color:'#'+color}}
// 격리된 미리보기 화면에는 로그인 쿠키가 전달되지 않으므로 사진을 데이터로 바꿔 넣는다.
export async function photoData(key){const u=cache.get(key);if(u)return u;const b=await(await fetch('/api/studio?id='+key)).blob();const s=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)});cache.set(key,s);return s}
// 미리보기 안에서 누른 링크가 창 밖으로 나가 오류 화면이 되지 않게 한다. 같은 화면 안의 이동은 그대로 움직이고, 전화·외부 주소는 안내만 한다.
// 배경색을 바꾸면 바뀐 자리가 보이는 곳까지 미리보기를 내려 준다. 첫 화면이 사진으로 꽉 찬 디자인은 위에서만 보면 바뀐 줄 모른다.
function peek(){
 addEventListener('message',function(e){
  if(e.source!==parent||!e.data||e.data.gp!=='peek')return
  var c=[1,3,5].map(function(i){return parseInt(e.data.c.slice(i,i+2),16)}),H=innerHeight,V=Math.min(H,e.data.v||H),best=0,to=0,left=4,max=Math.min(document.documentElement.scrollHeight-H,H*9),jump=function(y,b){scrollTo({top:y,behavior:b||'instant'})}
  function plain(x,y){var L=document.elementsFromPoint(x,y);for(var k=0;k<L.length;k++){var n=L[k];if(/^(IMG|VIDEO|CANVAS|IFRAME)$/.test(n.tagName))return 0;var s=getComputedStyle(n);if(s.backgroundImage!=='none')return 0;var m=s.backgroundColor.match(/[\d.]+/g)||[];if(m.length>3&&+m[3]<.05)continue;return m.length>2&&Math.abs(m[0]-c[0])+Math.abs(m[1]-c[1])+Math.abs(m[2]-c[2])<45?1:0}return 0}
  function seen(){var n=0;for(var i=1;i<6;i++)for(var j=1;j<9;j++)n+=plain(innerWidth*i/6,V*j/9);return n/40}
  if(seen()>.3)return;for(var y=V*.3;y<=max&&left;y+=V*.15){jump(y);var s=seen();if(s>best+.02){best=s;to=scrollY}if(best>.4)left--}
  jump(0);if(best>.4)jump(to,matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth')
 })
}
const GUARD='<script>addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href],area[href]");if(!a||e.defaultPrevented)return;var u=a.getAttribute("href")||"";if(/^javascript:/i.test(u))return;e.preventDefault();if(u==="#"||u===""){scrollTo({top:0,behavior:"smooth"});return}if(u.indexOf("/shop-terms.html")>=0){parent.postMessage({gpPreview:"terms",to:a.href},"*");return}if(u[0]==="#"){if(u[1]==="/"){location.hash=u;return}var t=document.getElementById(decodeURIComponent(u.slice(1)));if(t)t.scrollIntoView({behavior:"smooth"});return}parent.postMessage({gpPreview:/^tel:/.test(u)?"tel":/^sms:/.test(u)?"sms":"link"},"*")});window.open=function(){parent.postMessage({gpPreview:"link"},"*");return null}<\/script><script>('+peek+')()<\/script>'
if(typeof addEventListener==='function')addEventListener('message',e=>{const k=e.data?.gpPreview;if(k==='buy'||k==='terms'){if(typeof e.data.to==='string'&&(k==='buy'?['/buy.html#','/mall/']:['/shop-terms.html']).some(x=>e.data.to.startsWith(location.origin+x))&&!open(e.data.to,'_blank'))toast('새 창이 막혀 있습니다. 이 사이트의 팝업을 허용한 뒤 다시 눌러 주세요.');return}if(k)toast({tel:'게시하면 이 버튼으로 바로 전화가 걸립니다.',sms:'게시하면 이 버튼으로 문자가 보내집니다.',link:'게시하면 새 창으로 열리는 버튼입니다.'}[k]||'')})
export const fullscreen=el=>{const f=el.requestFullscreen||el.webkitRequestFullscreen;if(document.fullscreenElement)return document.exitFullscreen();if(f)return Promise.resolve(f.call(el)).catch(()=>el.classList.toggle('fill'));el.classList.toggle('fill')}
export async function pageOf(doc,o={}){const html=await pageRaw(doc,o);return html.includes('</body>')?html.replace(/<\/body>(?![\s\S]*<\/body>)/,()=>GUARD+'</body>'):html+GUARD}
async function pageRaw(doc,{paid=false,tpl,pop}={}){
 const keys=[...new Set(JSON.stringify(doc).match(/img-[a-f0-9]{64}/g)||[])],m={};await Promise.all(keys.map(async k=>{m[k]=await photoData(k).catch(()=>'')}))
 const pay=payFor(tpl,doc,tradeOf(doc.ind),{demo:1,frame:1,base:location.origin,shop:doc.info.shop||''})
 const terms=location.origin+'/shop-terms.html'
 if(doc.kind==='orig')return renderOriginal(tpl,doc,{pay,terms,pop,film:filmAt,image:k=>m[k]||''})
 return renderPage(doc,{pay,terms,css:styles[doc.tpl.style]||'',media,paid,pop,film:filmAt,image:k=>m[k]||''})
}
export const thumb=t=>t.thumbs?.pc?`<img src="${h(/^img-/.test(t.thumbs.pc)?'/api/studio?id='+t.thumbs.pc:t.thumbs.pc)}" alt="" loading="lazy">${t.thumbs.mobile?`<img class="m" src="${h(/^img-/.test(t.thumbs.mobile)?'/api/studio?id='+t.thumbs.mobile:t.thumbs.mobile)}" alt="" loading="lazy">`:''}`:`<span class="none">${h(t.title)}</span>`
export const infoField=(k,v='')=>{const f=INFO[k],a=`name="${k}" maxlength="${f.max}" value="${h(v)}" placeholder="${h(f.hint||(f.kind==='url'?'https://':''))}"`;return `<label>${f.label}${f.must?' <small>필수</small>':f.opt?' <small>선택</small>':''}${f.kind==='long'?`<textarea name="${k}" maxlength="${f.max}">${h(v)}</textarea>`:`<input ${a} ${f.kind==='tel'?'inputmode="tel" autocomplete="tel"':f.kind==='url'?'inputmode="url"':f.kind==='email'?'inputmode="email"':''}>`}<small data-bad></small></label>`}
// 배경색 고르기. 3단계 화면과 편집 화면이 같은 것을 쓴다. 밝은 디자인에는 밝은 색, 어두운 디자인에는 어두운 색만 보여 준다.
export function paperPick(x,now){
 const L=papers(x),p=paperOf(x),own=now&&!L.some(([,c])=>c===now)
 if(!p)return '<p class="bg-no"><b>배경색</b>사진이나 영상이 배경까지 이어진 디자인이라 배경색을 따로 바꾸지 않아요.</p>'
 return `<p class="bg-h"><b>배경색</b><span role="status">${now?own?'직접 고른 색':L.find(([,c])=>c===now)[0]:'디자인 그대로'}</span></p><div class="bg-l" role="group" aria-label="배경색 고르기"><button type="button" data-bg="" style="background:${p.b}" aria-label="디자인 원래 배경색" aria-pressed="${!now}"><i>원래</i></button>${L.map(([n,c])=>`<button type="button" data-bg="${c}" style="background:${c}" title="${n}" aria-label="${n}" aria-pressed="${c===now}"></button>`).join('')}<label class="bg-own${own?' on':''}" ${own?`style="background:${now}"`:''} title="다른 색"><input type="color" value="${now||p.b}" aria-label="다른 배경색 직접 고르기"></label></div><p class="bg-t" hidden></p>`
}
// 직접 고른 색이 너무 진하거나 밝으면 글자가 읽히는 색으로 맞추고, 맞췄다고 알린다.
export function paperAsk(box,{pkg,now,set}){
 let wait;const tell=()=>{const t=$('.bg-t',box);if(t){t.hidden=false;t.textContent=paperOf(pkg()).light?'글자가 잘 보이게 조금 밝게 맞췄어요.':'글자가 잘 보이게 조금 어둡게 맞췄어요.'}}
 box.addEventListener('click',e=>{const b=e.target.closest('[data-bg]');if(!b)return;e.stopImmediatePropagation();clearTimeout(wait);if(b.dataset.bg===(now()||''))return;set(b.dataset.bg,true);$(`[data-bg="${b.dataset.bg}"]`,box)?.focus()})
 for(const k of ['input','change'])box.addEventListener(k,e=>{if(!e.target.closest('.bg-own'))return;e.stopImmediatePropagation();const v=e.target.value,c=fitPaper(pkg(),v);clearTimeout(wait);const go=()=>{set(c,k==='change');if(k==='change'&&c&&c!==v)tell()};if(k==='change')go();else wait=setTimeout(go,250)})
}
export {styles,media,isImage}
