// 구조픽 ME 전자책, 강의 파일. 파일 자체는 이 서버를 거치지 않고 기기와 비공개 저장소(R2) 사이를 바로 오간다. 여기서는 권한을 확인하고 잠깐 열리는 주소만 만든다.
import {serviceCors,sameOrOfficial} from '../studio/service-domains.mjs'
import {check} from '../studio/workflow.mjs'
import * as r2 from '../studio/r2.mjs'
import {files} from '../pay/market-db.mjs'
// 받을 수 있는 형식. 실행 파일과 웹 문서는 받지 않는다
const types={pdf:'application/pdf',epub:'application/epub+zip',zip:'application/zip',mp4:'video/mp4',mov:'video/quicktime',m4v:'video/mp4',webm:'video/webm',mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',txt:'text/plain',csv:'text/csv',hwp:'application/x-hwp',hwpx:'application/hwp+zip',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',psd:'image/vnd.adobe.photoshop',dng:'image/x-adobe-dng',xmp:'application/rdf+xml',lrtemplate:'application/octet-stream',cube:'application/octet-stream'}
// 이름만 바꾼 파일을 거른다. 앞부분이 형식과 다르면 지운다
const looks=(ext,h)=>{const s=h.toString('latin1'),at=(t,i=0)=>s.slice(i,i+t.length)===t
 if(ext==='pdf')return at('%PDF-');if(['zip','epub','docx','xlsx','pptx','hwpx'].includes(ext))return at('PK');if(['mp4','m4v','mov','m4a'].includes(ext))return /^(ftyp|moov|mdat|wide|free)/.test(s.slice(4,8));if(ext==='webm')return h[0]===0x1a&&h[1]===0x45
 if(['jpg','jpeg'].includes(ext))return h[0]===0xff&&h[1]===0xd8;if(ext==='png')return at('PNG',1);if(ext==='webp')return at('RIFF')&&at('WEBP',8);return !/^(MZ|\x7fELF|#!|\s*<(!doctype|html|script|svg))/i.test(s)}
const uuid=v=>{check(/^[0-9a-f-]{36}$/.test(String(v||'')),'파일을 확인해 주세요.');return v}
const block=v=>{check(/^b[a-f0-9]{12}$/.test(String(v||'')),'상품을 확인해 주세요.');return v}
const title=v=>{const n=String(v||'').normalize('NFC').replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g,' ').replace(/\s+/g,' ').trim().slice(-120).trim();check(n,'파일 이름을 적어 주세요.');return n}
const signed=r=>{if(!r.login)check(!r.error,r.error,409);return r}
export default async function handler(req,res){
 if(serviceCors(req,res,'files'))return
 res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Robots-Tag','noindex')
 try{
  check(req.method==='POST'&&sameOrOfficial(req,'files')&&req.headers['content-type']?.startsWith('application/json'),'요청 경로를 확인해 주세요.',403)
  const b=req.body||{},sid=(req.headers.cookie||'').match(/(?:^|; *)__Host-gp=([a-f0-9]{64})(?:;|$)/)?.[1]||''
  if(!r2.fileOn())return res.json({off:true})
  if(b.op==='open'||b.op==='get'){ // 산 사람. 접수증이나 메일의 열쇠로 연다
   const token=String(b.token||'');check(/^[a-f0-9]{64}$/.test(token),'주문 주소가 맞지 않아요.')
   if(b.op==='open')return res.json(await files('open','',{token}))
   const f=signed(await files('get','',{token,id:uuid(b.id)}));check(f.key,f.why||'파일을 찾을 수 없어요.',404)
   return res.json({url:r2.fileGet(f.key,{file:f.name,type:f.type,view:b.view===true&&/^(video|audio)\//.test(f.type)})})
  }
  if(!sid)return res.json({login:true})
  const handle=String(b.handle||'').toLowerCase();check(/^[a-z0-9가-힣][a-z0-9가-힣_-]{1,19}$/.test(handle),'페이지를 먼저 공개해 주세요.')
  if(b.op==='list')return res.json(signed(await files('list',sid,{handle,block:block(b.block)})))
  if(b.op==='start'){
   const name=title(b.name),ext=(name.match(/\.([a-z0-9]{2,10})$/i)||[])[1]?.toLowerCase(),type=types[ext];check(type,'이 형식은 올릴 수 없어요. PDF, EPUB, ZIP, MP4, MP3, 사진, 문서 파일을 올려 주세요.')
   const size=Number(b.size),secs=Number.isInteger(b.secs)&&b.secs>0&&b.secs<360000?b.secs:null;check(Number.isSafeInteger(size)&&size>0,'빈 파일은 올릴 수 없어요.')
   const r=signed(await files('start',sid,{handle,block:block(b.block),name,ext:ext.slice(0,5),type,size,secs}));if(r.login)return res.json(r)
   return res.json({id:r.id,type,url:r2.filePut(r.key,{size,type})})
  }
  if(b.op==='done'){
   const f=signed(await files('find',sid,{handle,id:uuid(b.id)}));if(f.login)return res.json(f)
   const x=await r2.fileSize(f.key).catch(()=>null);check(x&&x.size===Number(f.size),'파일이 끝까지 올라오지 않았어요. 다시 올려 주세요.',409)
   if(!looks(f.key.split('.').pop(),x.head)){const g=await files('drop',sid,{handle,id:b.id});if(g.key)await r2.fileDrop(g.key).catch(()=>{});check(false,'파일 내용이 이름의 형식과 달라요. 원본 파일을 다시 골라 주세요.',409)}
   await files('done',sid,{handle,id:b.id,trust:true});return res.json({ok:true})
  }
  if(b.op==='view'){const f=signed(await files('find',sid,{handle,id:uuid(b.id)}));return res.json(f.login?f:{url:r2.fileGet(f.key,{file:f.name,type:f.type,view:/^(video|audio)\//.test(f.type)})})}
  if(b.op==='name')return res.json(signed(await files('name',sid,{handle,id:uuid(b.id),name:title(b.name)})))
  if(b.op==='move')return res.json(signed(await files('move',sid,{handle,id:uuid(b.id),by:b.by===-1?-1:1})))
  if(b.op==='drop'){const r=signed(await files('drop',sid,{handle,id:uuid(b.id)}));if(r.key)await r2.fileDrop(r.key).then(()=>files('sweep','',{trust:true,done:[r.key]})).catch(()=>{});return res.json(r.login?r:{ok:true})}
  check(false,'지원하지 않는 요청이에요.')
 }catch(e){
  const ok=e.status>=400&&e.status<500;if(!ok)console.error('files',String(e.message).slice(0,100))
  return res.status(ok?e.status:503).json({error:ok?e.message:'지금은 자료를 열 수 없어요. 잠시 후 다시 해 주세요.'})
 }
}
