// 사진 메뉴의 영상 자리. 파일은 서버를 거치지 않고 저장소(R2)로 바로 올린다. 올릴 자리와 용량 확인은 서버가 한다.
import {$,h,url,putPhoto,ask,filmBy} from './kit.mjs'
import {FILM_MAX,filmFile,openFilm} from '../film.mjs'
import {size} from '../plans.mjs'
let base='',job=null
export const filmFrom=v=>{base=v||''}
export const film=k=>base?base+'/'+filmFile(k):''
filmBy(film)
export function filmBox(doc,r){
 if(!r?.film)return ''
 const c=doc.clip
 if(job)return `<div class="room film"><div class="room-t"><b>영상 올리는 중 <span data-filmp>${job.p}%</span></b><button type="button" class="link" data-film="stop">그만두기</button></div><div class="room-b"><i data-filmb style="width:${job.p}%"></i></div><p>이 화면을 닫지 마세요.</p></div>`
 if(!r.video)return `<div class="room film"><div class="room-t"><b>영상</b><button type="button" class="link" data-room>플랜 보기</button></div><p>${c?'지금 플랜에서는 올려 둔 영상이 손님에게 보이지 않습니다.':'월 9,900원 플랜부터 홈페이지에서 바로 재생되는 영상을 올릴 수 있습니다.'}</p></div>`
 if(!c)return `<div class="room film"><div class="room-t"><b>영상</b><button type="button" class="link" data-film="pick">영상 올리기</button></div><p>매장이나 작업 영상을 올리면 홈페이지 아래쪽에서 바로 재생됩니다. 한 편에 ${size(FILM_MAX)}까지, MP4나 MOV 파일입니다.</p></div>`
 return `<div class="room film"><div class="film-c">${c.p?`<img src="${h(url(c.p.src))}" alt="">`:'<i></i>'}<div><b>영상</b><button type="button" class="link" data-film="pick">바꾸기</button><button type="button" class="link" data-film="drop">빼기</button></div></div><label>제목<input data-clip="t" maxlength="40" value="${h(c.t||'')}" placeholder="예: 매장을 영상으로 보세요"></label><label>설명<textarea data-clip="b" maxlength="200" rows="2">${h(c.b||'')}</textarea></label></div>`
}
// 크기와 첫 장면을 읽는다. 재생할 수 없는 파일은 여기에서 걸러진다
async function look(file){
 const u=URL.createObjectURL(file),v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto'
 const once=(k,ms)=>new Promise((r,x)=>{const t=setTimeout(()=>x(Error('영상을 읽지 못했습니다. 다른 파일로 다시 시도해 주세요.')),ms);v.addEventListener(k,()=>{clearTimeout(t);r()},{once:true});v.addEventListener('error',()=>{clearTimeout(t);x(Error('이 영상은 손님 화면에서 재생되지 않습니다. MP4(H.264) 파일로 바꿔 올려 주세요.'))},{once:true})})
 try{
  const ready=once('loadeddata',20000);v.src=u;await ready
  if(!v.videoWidth)throw Error('화면이 없는 파일입니다. 영상 파일을 골라 주세요.')
  const at=once('seeked',8000).catch(()=>{});v.currentTime=Math.min(1,(v.duration||2)/3);await at
  const k=Math.min(1,1280/Math.max(v.videoWidth,v.videoHeight)),c=document.createElement('canvas');c.width=Math.round(v.videoWidth*k);c.height=Math.round(v.videoHeight*k);c.getContext('2d').drawImage(v,0,0,c.width,c.height)
  return {w:v.videoWidth,h:v.videoHeight,cover:c.toDataURL('image/jpeg',.84),cw:c.width,ch:c.height}
 }finally{URL.revokeObjectURL(u);v.removeAttribute('src')}
}
export async function sendFilm(file,{api,id,redraw}){
 if(job)throw Error('다른 영상을 올리고 있습니다.')
 if(!/\.(mp4|m4v|mov)$/i.test(file.name)&&!/^video\/(mp4|quicktime)$/.test(file.type))throw Error('MP4나 MOV 영상을 골라 주세요.')
 if(file.size>FILM_MAX)throw Error(`영상이 ${size(file.size)}입니다. ${size(FILM_MAX)}보다 작게 줄여서 올려 주세요.`)
 // 아이폰의 고효율(HEVC) 영상은 안드로이드와 PC에서 재생되지 않는 일이 많다. 파일 머리의 표시로 알아낸다
 const o=await openFilm(file);if(!o)throw Error('영상을 읽지 못했습니다. MP4나 MOV 파일이 맞는지 확인해 주세요.')
 if(o.heavy)throw Error('아이폰 고효율 영상은 안드로이드와 PC에서 재생되지 않을 수 있습니다. 아이폰 설정의 카메라, 포맷에서 ‘높은 호환성’으로 바꿔 다시 찍거나 MP4로 바꿔 올려 주세요.')
 file=o.file;const v=await look(file),got=await api('site.film',{id,step:'start',size:file.size}),x=new XMLHttpRequest();job={p:0,x,k:got.k};redraw()
 try{
  await new Promise((ok,no)=>{
   x.open('PUT',got.put);x.setRequestHeader('Content-Type','video/mp4')
   x.upload.onprogress=e=>{if(!e.lengthComputable)return;job.p=Math.min(99,Math.round(e.loaded/e.total*100));const a=$('[data-filmp]'),b=$('[data-filmb]');if(a)a.textContent=job.p+'%';if(b)b.style.width=job.p+'%'}
   x.onload=()=>x.status>=200&&x.status<300?ok():no(Error('영상을 올리지 못했습니다. 잠시 뒤 다시 시도해 주세요.'));x.onerror=()=>no(Error('영상을 올리다가 끊겼습니다. 인터넷 연결을 확인하고 다시 올려 주세요.'));x.onabort=()=>no(Object.assign(Error('영상 올리기를 그만뒀습니다.'),{stop:true}));x.send(file)
  })
  const key=await putPhoto(v.cover);await api('site.film',{id,step:'done',k:got.k})
  return {k:got.k,w:v.w,h:v.h,p:{src:key,orig:key,fx:50,fy:50,z:1,w:v.cw,h:v.ch}}
 }catch(e){api('site.film',{id,step:'stop',k:got.k}).catch(()=>{});throw e}
 finally{job=null}
}
export const stopFilm=()=>job?.x.abort(),filming=()=>!!job
export function pickFilm(run){const i=document.createElement('input');i.type='file';i.accept='video/mp4,video/quicktime,.mp4,.mov,.m4v';i.onchange=()=>i.files[0]&&run(i.files[0]);i.click()}
export const dropFilm=()=>ask('영상을 뺄까요?','게시하면 손님 화면에서도 사라집니다. 실행 취소로 되돌릴 수 있습니다.','빼기')
