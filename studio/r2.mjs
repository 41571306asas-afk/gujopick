// 결제한 홈페이지의 사진을 Cloudflare R2에 한 벌 더 두고 손님에게는 그 주소로 보여 준다. R2는 내보내는 전송비가 없다.
// 원본은 지금처럼 비공개 저장소에 그대로 있다. 열쇠가 없거나 올리지 못한 사진은 예전 주소로 보이므로 화면이 비지 않는다.
// 켜는 방법: Vercel 환경변수 R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL(예: https://img.example.com)
import {createHash,createHmac} from 'node:crypto'
const env=k=>(process.env[k]||'').trim()
const sha=v=>createHash('sha256').update(v).digest('hex'),mac=(k,v)=>createHmac('sha256',k).update(v).digest()
// 손님 화면에 넣을 주소. 고객 도메인이나 우리 사이트 주소를 잘못 넣으면 켜지 않는다.
export const base=()=>{const v=env('R2_PUBLIC_URL').replace(/\/+$/,'');return /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/.test(v)&&!/(^|\.)gujo\.me$/.test(new URL(v).hostname)?v:''}
export const on=()=>!!(base()&&/^[a-f0-9]{32}$/.test(env('R2_ACCOUNT_ID'))&&env('R2_ACCESS_KEY_ID')&&env('R2_SECRET_ACCESS_KEY')&&/^[a-z0-9-]{3,63}$/.test(env('R2_BUCKET')))
// 아마존 S3와 같은 서명 방식(SigV4). 외부 꾸러미 없이 만든다.
export function sign({method,host,path,query='',headers={},hash,key,secret,region='auto',service='s3',at=new Date()}){
 const time=at.toISOString().replace(/[-:]|\.\d{3}/g,''),day=time.slice(0,8),scope=[day,region,service,'aws4_request'].join('/')
 const all=Object.fromEntries(Object.entries({...headers,host,'x-amz-date':time,'x-amz-content-sha256':hash}).map(([k,v])=>[k.toLowerCase(),String(v).trim()])),names=Object.keys(all).sort()
 const request=[method,path,query,names.map(k=>k+':'+all[k]+'\n').join(''),names.join(';'),hash].join('\n')
 const signature=createHmac('sha256',mac(mac(mac(mac('AWS4'+secret,day),region),service),'aws4_request')).update(['AWS4-HMAC-SHA256',time,scope,sha(request)].join('\n')).digest('hex')
 const {host:_,...send}=all
 return {...send,authorization:`AWS4-HMAC-SHA256 Credential=${key}/${scope}, SignedHeaders=${names.join(';')}, Signature=${signature}`}
}
async function call(method,name,body,headers={},bucket=env('R2_BUCKET')){
 if(!/^[a-z]\/[a-zA-Z0-9._/-]+$/.test(name)||name.includes('..'))throw Error('R2 name')
 const host=env('R2_ACCOUNT_ID')+'.r2.cloudflarestorage.com',path='/'+bucket+'/'+name,hash=sha(body||'')
 const r=await fetch('https://'+host+path,{method,body,headers:sign({method,host,path,headers,hash,key:env('R2_ACCESS_KEY_ID'),secret:env('R2_SECRET_ACCESS_KEY')}),redirect:'error',signal:AbortSignal.timeout(20000)})
 if(!r.ok&&!(method==='DELETE'&&r.status===404))throw Error('R2 '+method+' '+r.status)
 return r
}
const FOREVER='public, max-age=31536000, immutable'
export const put=(name,body,type,cache=FOREVER)=>call('PUT',name,body,{'content-type':type,'cache-control':cache})
export const drop=name=>call('DELETE',name)
// 큰 영상은 고객 기기에서 R2로 바로 올린다. 크기와 형식까지 서명하므로 허락한 파일 말고는 올라가지 않는다. 10분 동안만 쓸 수 있다.
const enc=v=>encodeURIComponent(v).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase())
export function presign(name,{size,type,headers={'content-length':String(size),'content-type':type},method='PUT',region='auto',at=new Date(),ttl=600,extra={},host=env('R2_ACCOUNT_ID')+'.r2.cloudflarestorage.com',path='/'+env('R2_BUCKET')+'/'+name,key=env('R2_ACCESS_KEY_ID'),secret=env('R2_SECRET_ACCESS_KEY')}={}){
 const time=at.toISOString().replace(/[-:]|\.\d{3}/g,''),day=time.slice(0,8),scope=day+'/'+region+'/s3/aws4_request',all={...headers,host},names=Object.keys(all).sort()
 const query=Object.entries({'X-Amz-Algorithm':'AWS4-HMAC-SHA256','X-Amz-Credential':key+'/'+scope,'X-Amz-Date':time,'X-Amz-Expires':String(ttl),'X-Amz-SignedHeaders':names.join(';'),...extra}).map(([k,v])=>enc(k)+'='+enc(v)).sort().join('&')
 const request=[method,path,query,names.map(k=>k+':'+all[k]+'\n').join(''),names.join(';'),'UNSIGNED-PAYLOAD'].join('\n')
 return 'https://'+host+path+'?'+query+'&X-Amz-Signature='+createHmac('sha256',mac(mac(mac(mac('AWS4'+secret,day),region),'s3'),'aws4_request')).update(['AWS4-HMAC-SHA256',time,scope,sha(request)].join('\n')).digest('hex')
}
// 올라온 파일의 앞부분만 읽어 크기와 형식을 확인한다
export async function peek(name){
 const r=await call('GET',name,undefined,{range:'bytes=0-31'}),size=Number((r.headers.get('content-range')||'').split('/')[1])||0
 return {size,type:r.headers.get('content-type')||'',head:Buffer.from(await r.arrayBuffer())}
}
// ── 산 사람에게만 주는 파일. 공개 주소가 없는 다른 버킷(R2_FILE_BUCKET)에 두고, 필요할 때마다 잠깐 열리는 주소를 만든다
export const fileOn=()=>!!(/^[a-f0-9]{32}$/.test(env('R2_ACCOUNT_ID'))&&env('R2_ACCESS_KEY_ID')&&env('R2_SECRET_ACCESS_KEY')&&/^[a-z0-9-]{3,63}$/.test(env('R2_FILE_BUCKET'))&&env('R2_FILE_BUCKET')!==env('R2_BUCKET'))
const inFile=name=>'/'+env('R2_FILE_BUCKET')+'/'+name
export const filePut=(name,{size,type})=>presign(name,{size,type,ttl:3600,path:inFile(name)})
// 내려받기는 10분, 영상 보기는 6시간 동안만 열린다. 파일 이름은 판매자가 정한 이름으로 받는다
export const fileGet=(name,{file,type,view=false})=>presign(name,{method:'GET',headers:{},ttl:view?21600:600,path:inFile(name),extra:{'response-content-disposition':(view?'inline':'attachment')+"; filename*=UTF-8''"+encodeURIComponent(file).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase()),'response-content-type':type}})
export const fileDrop=name=>call('DELETE',name,undefined,{},env('R2_FILE_BUCKET'))
// 작은 사진처럼 우리 서버를 거치는 파일
export const filePutBody=(name,body,type)=>call('PUT',name,body,{'content-type':type,'cache-control':'private, no-store'},env('R2_FILE_BUCKET'))
export async function fileBody(name){return Buffer.from(await (await call('GET',name,undefined,{},env('R2_FILE_BUCKET'))).arrayBuffer())}
export async function fileSize(name){const r=await call('GET',name,undefined,{range:'bytes=0-15'},env('R2_FILE_BUCKET'));return {size:Number((r.headers.get('content-range')||'').split('/')[1])||0,head:Buffer.from(await r.arrayBuffer())}}
// 공개 주소에 원본 번호를 드러내지 않는다. 같은 사진은 언제나 같은 이름이라 두 번 올려도 하나만 남는다.
export const nameOf=id=>'p/'+sha('r2|'+id).slice(0,40)+'.webp'
// 사진을 바꾼 직후에는 새 사진이 올라갈 때까지 예전 주소로 보인다
export const urlOf=(o,slot)=>on()&&o?.paid&&o.images?.[slot]&&o.cdn?.[slot]===nameOf(o.images[slot])?base()+'/'+o.cdn[slot]:''
// 화면 보안 규칙에 R2 주소를 더한다. 꺼져 있으면 그대로 둔다.
export const allow=rule=>on()?rule.replace(/(^|;\s*)(img-src|media-src) /g,(_,a,b)=>a+b+' '+base()+' '):rule
// 매일 한 번 작은 그림을 올리고, 손님이 보는 주소로 다시 읽고, 지운다. 열쇠나 주소가 어긋나면 여기서 드러난다
export async function probe(){
 const body=Buffer.from('UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v3AgAA=','base64'),name='p/check-'+Date.now().toString(36)+'.webp'
 await put(name,body,'image/webp','no-store')
 try{const r=await fetch(base()+'/'+name,{signal:AbortSignal.timeout(10000)}),b=Buffer.from(await r.arrayBuffer());if(!r.ok||!b.equals(body))throw Error('R2 public '+r.status)}finally{await drop(name)}
}
// 아직 올리지 않은 사진만 줄여서 올린다. 하나가 실패해도 나머지는 계속하고, 성공한 것만 돌려준다.
export async function mirror(images,done,load,{limit=20000,wide=1800}={}){
 const {default:sharp}=await import('sharp'),end=Date.now()+limit,jobs=Object.entries(images||{}).filter(([slot,id])=>/^img-[a-f0-9]{64}$/.test(id)&&done?.[slot]!==nameOf(id)),out={}
 const work=async()=>{for(let x;(x=jobs.shift())&&Date.now()<end;){const [slot,id]=x
  try{
   const src=(await load(id)).value;if(!/^data:image\/(jpeg|png|webp);base64,/.test(src||''))continue
   // 다시 저장하면서 촬영 위치 같은 사진 속 정보는 지운다
   const body=await sharp(Buffer.from(src.split(',')[1],'base64'),{limitInputPixels:24000000}).rotate().resize(wide,wide,{fit:'inside',withoutEnlargement:true}).webp({quality:84}).toBuffer()
   await put(nameOf(id),body,'image/webp');out[slot]=nameOf(id)
  }catch(e){console.warn('r2',e.message)}
 }}
 await Promise.all([work(),work(),work(),work()]);return out
}
// 응답을 먼저 보내고 뒤에서 이어서 한다. Vercel이 아니면 그냥 돌린다.
export const later=job=>{const p=Promise.resolve().then(job).catch(e=>console.warn('r2 later',e.message));try{globalThis[Symbol.for('@vercel/request-context')]?.get?.()?.waitUntil?.(p)}catch{}return p}
