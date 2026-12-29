// 편집기와 관리자 화면이 함께 쓰는 도구: 서버 호출, 사진 처리, 미리보기.
import {renderPage} from '../render.mjs'
import {isImage,INFO} from '../model.mjs'
import {styles,media} from '../../../templates/registry.mjs'
import {studioPhoto} from '../photo-process.mjs'
import {render as renderOriginal} from '../orig-render.mjs'
import {stockUrl} from '../photos.mjs'
export const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)]
export const h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
export const icon={bell:'M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7M10 20a2 2 0 0 0 4 0',full:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',up:'M12 19V5M6 11l6-6 6 6',down:'M12 5v14M6 13l6 6 6-6',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',off:'M3 3l18 18M10 6c7-2 12 6 12 6s-1 2-3 4M6 7c-3 2-4 5-4 5s4 7 10 7c1 0 3 0 4-1',x:'M5 5l14 14M19 5L5 19',undo:'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12',redo:'M15 7l5 5-5 5M20 12H10a6 6 0 0 0 0 12',copy:'M8 8h12v12H8zM4 16V4h12',del:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',plus:'M12 5v14M5 12h14',back:'M15 5l-7 7 7 7',pc:'M3 4h18v12H3zM8 20h8',ph:'M7 2h10v20H7zM11 18h2',list:'M4 6h16M4 12h16M4 18h16',box:'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8',pic:'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M15 9h.01',paint:'M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3s0-3 2-3h3a3 3 0 0 0 3-3c0-5-4-9-9-9zM7 11h.01M10 7h.01M15 7h.01',shop:'M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0',menu:'M4 7h10M4 12h16M4 17h7',mail:'M3 5h18v14H3zM3 6l9 7 9-7',hist:'M3 12a9 9 0 1 0 3-7L3 8M3 3v5h5M12 7v5l4 2'}
export const ic=(k,label,attr='')=>`<button type="button" class="ic" aria-label="${label}" title="${label}" ${attr}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon[k]}"/></svg></button>`
export const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon[k]}"/></svg>`
export async function api(action,data={}){
 const r=await fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data})}).catch(()=>{throw Object.assign(Error('인터넷 연결을 확인해 주세요.'),{status:0})})
 const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(j.error||'처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.'),{status:r.status});return j
}
let timer;export function toast(msg,action,fn,ms=4200){clearTimeout(timer);let t=$('.toast');if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.append(t)}t.innerHTML='<span>'+h(msg)+'</span>'+(action?'<button type="button">'+h(action)+'</button>':'');t.hidden=false;if(action)$('button',t).onclick=()=>{t.hidden=true;fn()};timer=setTimeout(()=>t.hidden=true,ms)}
export function dialog(html,cls=''){const d=document.createElement('dialog');d.className=cls;d.innerHTML=html;document.body.append(d);d.addEventListener('close',()=>d.remove());d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.close()});d.showModal();return d}
export const ask=(title,body,ok)=>new Promise(res=>{const d=dialog(`<div class="dlg"><h2>${h(title)}</h2><p>${h(body)}</p><div class="acts"><button type="button" data-close>취소</button><button type="button" class="go" data-ok>${h(ok)}</button></div></div>`);let v=false;$('[data-ok]',d).onclick=()=>{v=true;d.close()};d.addEventListener('close',()=>res(v))})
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
async function upload(src){const r=await fetch('/api/studio',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'file',src})});const j=await r.json().catch(()=>({}));if(!r.ok||!j.key)throw Error(j.error||'사진을 올리지 못했습니다.');cache.set(j.key,src);return j.key}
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
const GUARD='<script>addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href],area[href]");if(!a||e.defaultPrevented)return;var u=a.getAttribute("href")||"";if(/^javascript:/i.test(u))return;e.preventDefault();if(u==="#"||u===""){scrollTo({top:0,behavior:"smooth"});return}if(u[0]==="#"){if(u[1]==="/"){location.hash=u;return}var t=document.getElementById(decodeURIComponent(u.slice(1)));if(t)t.scrollIntoView({behavior:"smooth"});return}parent.postMessage({gpPreview:/^tel:/.test(u)?"tel":/^sms:/.test(u)?"sms":"link"},"*")});window.open=function(){parent.postMessage({gpPreview:"link"},"*");return null}<\/script>'
if(typeof addEventListener==='function')addEventListener('message',e=>{const k=e.data?.gpPreview;if(k)toast({tel:'게시하면 이 버튼으로 바로 전화가 걸립니다.',sms:'게시하면 이 버튼으로 문자가 보내집니다.',link:'게시하면 새 창으로 열리는 버튼입니다.'}[k]||'')})
export const fullscreen=el=>{const f=el.requestFullscreen||el.webkitRequestFullscreen;if(document.fullscreenElement)return document.exitFullscreen();if(f)return Promise.resolve(f.call(el)).catch(()=>el.classList.toggle('fill'));el.classList.toggle('fill')}
export async function pageOf(doc,o={}){const html=await pageRaw(doc,o);return html.includes('</body>')?html.replace(/<\/body>(?![\s\S]*<\/body>)/,()=>GUARD+'</body>'):html+GUARD}
async function pageRaw(doc,{paid=false,tpl,pop}={}){
 const keys=[...new Set(JSON.stringify(doc).match(/img-[a-f0-9]{64}/g)||[])],m={};await Promise.all(keys.map(async k=>{m[k]=await photoData(k).catch(()=>'')}))
 if(doc.kind==='orig')return renderOriginal(tpl,doc,{pop,image:k=>m[k]||''})
 return renderPage(doc,{css:styles[doc.tpl.style]||'',media,paid,pop,image:k=>m[k]||''})
}
export const thumb=t=>t.thumbs?.pc?`<img src="${h(/^img-/.test(t.thumbs.pc)?'/api/studio?id='+t.thumbs.pc:t.thumbs.pc)}" alt="" loading="lazy">${t.thumbs.mobile?`<img class="m" src="${h(/^img-/.test(t.thumbs.mobile)?'/api/studio?id='+t.thumbs.mobile:t.thumbs.mobile)}" alt="" loading="lazy">`:''}`:`<span class="none">${h(t.title)}</span>`
export const infoField=(k,v='')=>{const f=INFO[k],a=`name="${k}" maxlength="${f.max}" value="${h(v)}" placeholder="${h(f.hint||(f.kind==='url'?'https://':''))}"`;return `<label>${f.label}${f.must?' <small>필수</small>':''}${f.kind==='long'?`<textarea name="${k}" maxlength="${f.max}">${h(v)}</textarea>`:`<input ${a} ${f.kind==='tel'?'inputmode="tel" autocomplete="tel"':f.kind==='url'?'inputmode="url"':f.kind==='email'?'inputmode="email"':''}>`}<small data-bad></small></label>`}
export {styles,media,isImage}
