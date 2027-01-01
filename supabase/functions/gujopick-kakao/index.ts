import {createRemoteJWKSet, jwtVerify} from "npm:jose@6"
// 가입 횟수는 손님 주소마다 센다. 우리 사이트 서버가 서명과 함께 보낸 주소만 믿는다
const globalIssuer="https://oidc.vercel.com"
const issuers=[globalIssuer+"/itpick",globalIssuer].map(issuer=>({issuer,jwks:createRemoteJWKSet(new URL(issuer+"/.well-known/jwks"))}))
async function ours(req:Request){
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
// IPv6 는 한 사람이 뒷자리를 마음대로 바꿀 수 있어 앞 네 칸만 쓴다
const spot=(ip:unknown)=>typeof ip==='string'&&/^[0-9a-f.:]{3,45}$/i.test(ip)?(ip.includes(':')?ip.split(':').slice(0,4).join(':'):ip):''
// The app secret and the service role stay in Edge Function secrets.
// 카카오에 등록한 돌아오는 주소는 두 개다. 받은 값은 새 주소를 쓸지 고르는 데만 쓰고, 주소 자체는 받지 않는다.
const backTo=(b:{home?:unknown})=>b.home===true?'https://gujo.me/api/kakao':'https://gujopick.com/api/kakao'
const valid=(s:unknown)=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
const json=(data:object,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
const post=(url:string,init:RequestInit)=>fetch(url,{...init,redirect:'error',signal:AbortSignal.timeout(9000)})
Deno.serve(async(req:Request)=>{
 if(req.method!=='POST'||req.headers.has('origin')||!req.headers.get('content-type')?.startsWith('application/json'))return json({},403)
 const key=Deno.env.get('KAKAO_REST_API_KEY')?.trim(),secret=Deno.env.get('KAKAO_CLIENT_SECRET')?.trim()
 try{
  const b=await req.json()
  if(!key||!secret)return b.intent==='status'?json({enabled:false}):json({error:'disabled'},503)
  const redirect_uri=backTo(b)
  if(b.intent==='start'){
   if(!valid(b.state))return json({error:'invalid'},400)
   const params=new URLSearchParams({client_id:key,redirect_uri,response_type:'code',state:b.state})
   return json({url:'https://kauth.kakao.com/oauth/authorize?'+params})
  }
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))
  const app_hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
  const rpc=(name:string,args:object)=>{const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;return post(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/'+name,{method:'POST',headers:{'Content-Type':'application/json',apikey:service,Authorization:'Bearer '+service},body:JSON.stringify(args)})}
  // 로그인한 회원이 이미 이 카카오 앱과 이어져 있는지. 확인하지 못하면 단추를 그대로 보인다
  if(b.intent==='status'){
   const linked=valid(b.sid)&&await rpc('gp_kakao_linked',{app_hash,sid:b.sid}).then(async r=>r.ok&&await r.json()===true).catch(()=>false)
   return json({enabled:true,linked})
  }
  let sub_id='',verified_mail=''
  if(b.intent==='login'||b.intent==='link'){
   if(typeof b.code!=='string'||!b.code||b.code.length>2048||(b.intent==='link'&&!valid(b.sid)))return json({error:'invalid'},400)
   const token=await post('https://kauth.kakao.com/oauth/token',{method:'POST',body:new URLSearchParams({grant_type:'authorization_code',client_id:key,client_secret:secret,redirect_uri,code:b.code})})
   if(!token.ok)return json({error:'token'},400)
   const {access_token}=await token.json()
   if(!access_token)return json({error:'token'},400)
   const profile=await post('https://kapi.kakao.com/v2/user/me',{method:'POST',headers:{Authorization:'Bearer '+access_token},body:new URLSearchParams({property_keys:'["kakao_account.email"]'})})
   if(!profile.ok)return json({error:'profile'},400)
   const {id,kakao_account:k}=await profile.json()
   if(!Number.isSafeInteger(id)||id<1)return json({error:'invalid'},400)
   sub_id=String(id)
   if(k?.is_email_valid===true&&k?.is_email_verified===true&&typeof k.email==='string')verified_mail=k.email
  }else if(b.intent!=='signup'||!valid(b.details?.ticket)||JSON.stringify(b.details).length>2500)return json({error:'invalid'},400)
  const seen=b.intent==='signup'?spot(b.ip):'',request_source=seen&&await ours(req)?'kakao:'+seen:'kakao'
  const r=await rpc('gp_kakao_exchange',{
    app_hash,sub_id,verified_mail,intent:b.intent,current_sid:b.intent==='link'?b.sid:'',referral:valid(b.referral)?b.referral:'',request_source,details:b.intent==='signup'?b.details:{}
  })
  if(!r.ok)return json({error:'unavailable'},503)
  const d=await r.json()
  if(d?.linked===true)return json({linked:true})
  if(valid(d?.session))return json({session:d.session})
  if(valid(d?.ticket))return json({ticket:d.ticket})
  return json({error:d?.error||'invalid'},400)
 }catch{return json({error:'unavailable'},503)}
})