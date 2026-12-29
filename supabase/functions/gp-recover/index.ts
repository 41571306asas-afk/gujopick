// 비밀번호 재설정. 우리 사이트 서버(Vercel)만 부를 수 있고, 가입 여부는 어디에도 드러내지 않는다
import {createRemoteJWKSet, jwtVerify} from "npm:jose@6"
const globalIssuer="https://oidc.vercel.com"
const issuers=[globalIssuer+"/itpick",globalIssuer].map(issuer=>({issuer,jwks:createRemoteJWKSet(new URL(issuer+"/.well-known/jwks"))}))
async function allowed(req:Request){
 const token=req.headers.get("authorization")?.replace(/^Bearer /,"")||""
 if(!token||token.length>8192)return false
 for(const {issuer,jwks} of issuers){
  try{
   const {payload}=await jwtVerify(token,jwks,{issuer,audience:"https://vercel.com/itpick",subject:"owner:itpick:project:gujopick:environment:production",algorithms:["RS256"],requiredClaims:["exp","iat"]})
   if(payload.owner_id==="team_HsgS6KzU3AllegPdh6AGdhD8"&&payload.project==="gujopick"&&payload.environment==="production")return true
  }catch{}
 }
 return false
}
const env=(k:string)=>Deno.env.get(k)||''
const enc=(s:string)=>new TextEncoder().encode(s)
const hex=(b:ArrayBuffer)=>[...new Uint8Array(b)].map(n=>n.toString(16).padStart(2,'0')).join('')
const opaque=()=>hex(crypto.getRandomValues(new Uint8Array(32)).buffer)
async function rpc(fn:string,data:any){
 const key=env('SUPABASE_SERVICE_ROLE_KEY')
 const r=await fetch(env('SUPABASE_URL')+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(6000)})
 if(!r.ok)throw Error('db')
 return r.json()
}
const db=(op:string,d:any)=>rpc('gp_recover',{op,d})
// SOLAPI는 등록한 고정 주소에서만 받는다. TM 문자와 같은 서울 중계기를 거쳐 보낸다
async function sms(gate:any,to:string,text:string){
 const date=new Date().toISOString(),salt=opaque().slice(0,32)
 const key=await crypto.subtle.importKey('raw',enc(gate.secret),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 const auth='HMAC-SHA256 apiKey='+gate.key+', date='+date+', salt='+salt+', signature='+hex(await crypto.subtle.sign('HMAC',key,enc(date+salt)))
 const task=await rpc('gp_seoul_enqueue',{payload:{path:'/messages/v4/send-many/detail',body:{messages:[{type:'SMS',from:gate.from,to,text}]},auth}})
 if(!task)throw Error('offline')
 for(const until=Date.now()+15000;Date.now()<until;){
  await new Promise(done=>setTimeout(done,450))
  const r=await rpc('gp_seoul_read',{task})
  if(!r)continue
  if(!r.ok||!r.value?.groupInfo?.groupId||r.value.failedMessageList?.length)throw Error('provider')
  return
 }
 throw Error('timeout')
}
const canMail=()=>!!env('RESEND_API_KEY')&&!!env('ME_MAIL_FROM')
async function mail(to:string,code:string,min=10){
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env('RESEND_API_KEY'),'Content-Type':'application/json'},body:JSON.stringify({from:'구조픽 <'+env('ME_MAIL_FROM')+'>',to:[to],subject:'구조픽 인증번호 '+code,text:'비밀번호를 다시 정하는 인증번호예요.\n\n'+code+'\n\n'+min+'분 안에 넣어 주세요. 요청한 적이 없다면 이 메일은 무시하셔도 돼요.'}),signal:AbortSignal.timeout(8000)})
 if(!r.ok)throw Error('mail')
}
Deno.serve(async req=>{
 const say=(x:unknown,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'no-store'}})
 if(req.method!=='POST'||Number(req.headers.get('content-length'))>4000||!await allowed(req))return new Response(null,{status:403})
 try{
  const {op,p={},sid='',ip=''}=await req.json()
  const email=String(p.email||'').trim().toLowerCase().slice(0,200),token=String(p.token||'')
  if(op==='start'){
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return say({error:'이메일을 확인해 주세요.'})
   const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0')
   const r=await db('start',{email,code,ip,mail:canMail()?'yes':'no'})
   if(r.error)return say(r)
   if(r.offline)return say({error:'지금은 인증번호를 보낼 수 없어요. 카카오로 가입했다면 카카오 로그인을 쓰고, 아니라면 hello@gujopick.com으로 알려 주세요.'})
   // 확실히 못 보냈을 때만 번호를 버린다. 결과를 모르면 문자가 도착했을 수 있다
   // 보낸 뒤에 답하면 걸린 시간으로 가입 여부가 드러난다. 답을 먼저 하고 보낸다
   if(r.id)EdgeRuntime.waitUntil((r.to?sms(r.gate,r.to,'[구조픽] 인증번호 '+code+'\n5분 안에 넣어 주세요. 다른 사람에게 알려 주지 마세요.'):mail(r.mailto,code)).catch(async e=>{console.warn('recover',e.message)
    // 문자가 확실히 나가지 않았으면 가입한 이메일로 같은 번호를 보낸다
    if(r.to&&['offline','provider'].includes(e.message)&&canMail())try{return await mail(email,code,5)}catch{console.warn('recover mail')}
    if(['offline','provider','mail'].includes(e.message))await db('drop',{id:r.id})}))
   return say({ok:true})
  }
  if(op==='check'){
   if(!/^\d{6}$/.test(p.code))return say({error:'인증번호 6자리를 넣어 주세요.'})
   const made=opaque(),r=await db('check',{email,code:p.code,token:made,ip})
   return say(r.ok?{ok:true,token:made}:{error:r.error})
  }
  if(op==='look'||op==='finish'){
   if(!/^[a-f0-9]{64}$/.test(token))return say({error:'주소가 맞지 않아요. 처음부터 다시 해 주세요.'})
   return say(await db(op,{token,password:String(p.password||'').slice(0,200),ip}))
  }
  if(op==='link'){
   if(!/^[a-f0-9-]{36}$/.test(p.member))return say({error:'회원을 확인해 주세요.'})
   const made=opaque(),r=await db('link',{sid,member:p.member,token:made})
   return say(r.ok?{ok:true,name:r.name,email:r.email,url:'https://gujo.me/reset.html#t='+made}:r)
  }
  return say({error:'잘못된 요청이에요.'})
 }catch(e){console.error('recover',(e as Error).message);return say({error:'잠시 후 다시 시도해 주세요.'},503)}
})
