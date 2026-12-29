// 새 문의 알림. 브라우저와 휴대폰이 원래 갖고 있는 알림(웹 푸시)을 써서 보내는 비용이 없다.
// 알림 글에는 손님 이름, 번호, 문의 내용을 넣지 않는다. 잠금 화면에 보여도 되는 말만 보낸다.
import {createECDH,createCipheriv,createPrivateKey,createPublicKey,generateKeyPairSync,hkdfSync,randomBytes,sign} from 'node:crypto'
import {read,change} from '../database.mjs'
import {check,digest} from '../workflow.mjs'
const keyId=()=>'doc-'+digest('push|key'),rowId=uid=>'doc-'+digest('push|u|'+uid),b64=v=>Buffer.from(v).toString('base64url'),raw=v=>Buffer.from(String(v||''),'base64url')
const MAX=8
const pubOf=key=>{const {x,y}=createPublicKey(key).export({format:'jwk'});return b64(Buffer.concat([Buffer.from([4]),raw(x),raw(y)]))}
// 보내는 쪽 열쇠. 처음 쓸 때 한 번 만들어 저장소에만 두고, 화면에는 공개 열쇠만 준다.
async function key(){
 let v=(await read(keyId())).value
 if(!v?.pem){const pem=generateKeyPairSync('ec',{namedCurve:'P-256'}).privateKey.export({type:'pkcs8',format:'pem'});v=(await change(r=>({value:r?.pem?r:{pem}}),keyId())).value}
 const k=createPrivateKey(v.pem);return {key:k,pub:pubOf(k)}
}
// 브라우저 회사가 운영하는 알림 주소만 받는다. 크롬 계열은 구글, 엣지는 마이크로소프트, 사파리는 애플, 파이어폭스는 모질라 주소를 쓴다. 엣지 주소는 /w/?token= 모양이라 물음표 뒤까지 센다.
export function address(v){
 let u;try{u=new URL(v)}catch{check(false,'지원하지 않는 알림 주소입니다.',400)}
 check(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.href.length<1500&&(u.pathname+u.search).length>8&&(['fcm.googleapis.com','updates.push.services.mozilla.com'].includes(u.hostname)||/^[a-z0-9-]+\.(?:notify\.windows|push\.apple)\.com$/.test(u.hostname)),'이 브라우저의 알림은 아직 지원하지 않습니다.',400);return u
}
// RFC 8291 로 잠근다. 받는 기기만 풀 수 있다.
export function seal(text,p256dh,auth,{salt=randomBytes(16),secret}={}){
 const e=createECDH('prime256v1');if(secret)e.setPrivateKey(secret);else e.generateKeys()
 const ua=raw(p256dh),mine=e.getPublicKey(),h=(ikm,s,info,n)=>Buffer.from(hkdfSync('sha256',ikm,s,info,n)),ikm=h(e.computeSecret(ua),raw(auth),Buffer.concat([Buffer.from('WebPush: info\0'),ua,mine]),32)
 const c=createCipheriv('aes-128-gcm',h(ikm,salt,Buffer.from('Content-Encoding: aes128gcm\0'),16),h(ikm,salt,Buffer.from('Content-Encoding: nonce\0'),12)),rs=Buffer.alloc(4);rs.writeUInt32BE(4096)
 return Buffer.concat([salt,rs,Buffer.from([mine.length]),mine,c.update(Buffer.concat([Buffer.from(text),Buffer.from([2])])),c.final(),c.getAuthTag()])
}
async function post(sub,text,k,send){
 const u=address(sub.e),claim=b64(JSON.stringify({alg:'ES256',typ:'JWT'}))+'.'+b64(JSON.stringify({aud:u.origin,exp:Math.floor(Date.now()/1000)+3600,sub:'https://gujo.me/'})),jwt=claim+'.'+b64(sign('sha256',Buffer.from(claim),{key:k.key,dsaEncoding:'ieee-p1363'}))
 const r=await send(u,{method:'POST',redirect:'error',headers:{TTL:'86400',Urgency:'high','Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',Authorization:'vapid t='+jwt+', k='+k.pub},body:seal(text,sub.p,sub.a),signal:AbortSignal.timeout(3500)});return r.status
}
export async function tell(uid,{title,body,url},send=fetch){
 const subs=(await read(rowId(uid))).value?.subs||[];if(!subs.length)return 0
 const k=await key(),text=JSON.stringify({title:String(title).slice(0,60),body:String(body).slice(0,120),url}),got=await Promise.all(subs.map(s=>post(s,text,k,send).catch(()=>0)))
 const gone=new Set(subs.filter((_,i)=>got[i]===404||got[i]===410).map(s=>s.e)) // 알림을 끈 기기
 if(gone.size)await change(r=>({value:{subs:(r?.subs||[]).filter(s=>!gone.has(s.e))}}),rowId(uid)).catch(()=>{})
 return got.filter(s=>s>=200&&s<300).length
}
// 알림을 켜 둔 기기 수
export const bells=async uid=>((await read(rowId(uid))).value?.subs||[]).length
export async function alertAction(u,b,send){
 const mine=()=>read(rowId(u.id)).then(r=>r.value?.subs||[])
 if(b.op==='state'){const L=await mine();return {key:(await key()).pub,on:L.some(s=>s.e===b.address),count:L.length}}
 if(b.op==='on'){
  const e=address(b.sub?.endpoint).href,p=String(b.sub?.keys?.p256dh||''),a=String(b.sub?.keys?.auth||'');check(raw(p).length===65&&raw(p)[0]===4&&raw(a).length===16,'알림 정보를 확인하지 못했습니다. 다시 눌러 주세요.',400)
  await change(r=>({value:{subs:[...(r?.subs||[]).filter(s=>s.e!==e),{e,p,a,at:new Date().toISOString()}].slice(-MAX)}}),rowId(u.id));return {on:true}
 }
 if(b.op==='off'){await change(r=>({value:{subs:(r?.subs||[]).filter(s=>s.e!==b.address)}}),rowId(u.id));return {on:false}}
 if(b.op==='test')return {sent:await tell(u.id,{title:'구조픽 알림 시험',body:'새 문의가 오면 이렇게 알려 드립니다.',url:'/maker.html#/'},send)}
 check(false,'지원하지 않는 작업입니다.',400)
}
