// 고객이 직접 올린 영상 한 편(doc.clip). 어느 견본이든 맨 아래 업체 정보 바로 위에 붙는다. 영상을 넣지 않은 홈페이지는 한 글자도 달라지지 않는다.
// k 파일 이름, t 제목, b 설명, w·h 크기, p 표지 사진. 영상 파일은 R2에만 두고 편집기와 서버가 같은 주소를 쓴다(o.film).
const clean=(v,n)=>String(v??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim().slice(0,n),esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
export const FILM_MAX=300*1048576,FILM_KEY=/^[a-f0-9]{40}$/
export const filmId=k=>'vid-'+k,filmFile=k=>'v/'+k+'.mp4'
export function cleanClip(raw,image){
 if(!raw||typeof raw!=='object'||!FILM_KEY.test(raw.k))return {}
 const side=v=>Number.isInteger(v)&&v>=16&&v<=8192?v:0,w=side(raw.w),h=side(raw.h),p=raw.p&&image(raw.p),t=clean(raw.t,40),b=clean(raw.b,200)
 return {clip:{k:raw.k,...(t?{t}:{}),...(b?{b}:{}),...(w&&h?{w,h}:{}),...(p?{p}:{})}}
}
export const films=doc=>doc?.clip?.k?[filmId(doc.clip.k)]:[]
const CSS='#gp-clip{all:revert;box-sizing:border-box;display:block;position:relative;z-index:1;margin:0;padding:56px 20px;background:#15171a;color:#fff;font:17px/1.65 "Pretendard Variable",Pretendard,system-ui,"Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif;text-align:center;word-break:keep-all;overflow-wrap:anywhere}#gp-law>#gp-clip{margin:-26px -20px 26px;border-bottom:1px solid #2b2f36}#gp-clip h2{all:unset;display:block;font-weight:700;font-size:clamp(24px,3.4vw,36px);line-height:1.35;letter-spacing:-.03em;color:#fff}#gp-clip .b{all:unset;display:block;margin:10px auto 0;max-width:640px;color:#c9ced6;font-size:17px;line-height:1.65;white-space:pre-line}#gp-clip video{all:revert;display:block;box-sizing:border-box;margin:28px auto 0;width:auto;height:auto;max-width:min(100%,1040px);max-height:78vh;border-radius:16px;background:#000;object-fit:contain}#gp-clip video:first-child{margin-top:0}'
// 주소가 없으면(플랜이 끝났거나 저장소가 꺼져 있으면) 자리까지 통째로 뺀다
export function clipHtml(doc,o={}){
 const c=doc.clip,u=c&&o.film?.(c.k);if(!u)return ''
 const fill=v=>String(v||'').replaceAll('{shop}',doc.info?.shop||''),name=c.t?fill(c.t):(doc.info?.shop||'')+' 영상',poster=c.p&&o.image?.(c.p.src)
 // 누르기 전에는 영상을 내려받지 않는다. 표지만 먼저 보인다
 return `<section id="gp-clip" aria-label="${esc(name)}"><style>${CSS}</style>${c.t?`<h2>${esc(fill(c.t))}</h2>`:''}${c.b?`<p class="b">${esc(fill(c.b))}</p>`:''}<video controls playsinline preload="none"${c.w?` width="${c.w}" height="${c.h}" style="aspect-ratio:${c.w}/${c.h};width:min(100%,1040px,${(78*c.w/c.h).toFixed(1)}vh)"`:''}${poster?` poster="${esc(poster)}"`:''} src="${esc(u)}"></video></section>`
}
// MP4와 MOV의 머리(moov)만 읽어 재생하기 어려운 형식을 가려내고, 촬영 위치와 기기 정보가 적힌 칸을 비운다. 영상 자체는 건드리지 않고 크기도 그대로다.
const tag=(b,i)=>String.fromCharCode(b[i],b[i+1],b[i+2],b[i+3])
export async function openFilm(file){
 let at=0,first='';for(let n=0;at+8<=file.size&&n<200;n++){
  const h=new DataView(await file.slice(at,at+16).arrayBuffer()),b=new Uint8Array(h.buffer),t=tag(b,4);let size=h.getUint32(0),head=8
  if(size===1&&h.byteLength===16){size=Number(h.getBigUint64(8));head=16}else if(size===0)size=file.size-at
  if(!n)first=t;if(size<head)break
  if(t==='moov'){
   if(first!=='ftyp'||size>80*1048576||at+size>file.size)break
   const m=new Uint8Array(await file.slice(at,at+size).arrayBuffer()),v=new DataView(m.buffer);let heavy=false
   const walk=(i,end,deep)=>{while(i+8<=end){const n=v.getUint32(i),k=tag(m,i+4);if(n<8||i+n>end)return;if(k==='udta'||k==='meta'){m.set([102,114,101,101],i+4);m.fill(0,i+8,i+n)}else if(k==='stsd'){if(/hvc1|hev1|dvh1|dvhe/.test(new TextDecoder('latin1').decode(m.subarray(i,i+n))))heavy=true}else if(deep<5&&['trak','mdia','minf','stbl'].includes(k))walk(i+8,i+n,deep+1);i+=n}}
   walk(head,m.length,0);return {heavy,file:new Blob([file.slice(0,at),m,file.slice(at+size)],{type:'video/mp4'})}
  }
  at+=size
 }
 return null
}
