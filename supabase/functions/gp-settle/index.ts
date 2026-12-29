// 구조픽 ME 정산 장부로 가는 문. 운영 배포가 가진 서명(OIDC)만 받는다.
import {createRemoteJWKSet, jwtVerify} from "npm:jose@6"
const globalIssuer="https://oidc.vercel.com"
const issuers=[globalIssuer+"/itpick",globalIssuer].map(issuer=>({issuer,jwks:createRemoteJWKSet(new URL(issuer+"/.well-known/jwks"))}))
async function allowed(req:Request) {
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
async function rpc(fn:string,data:unknown){
 const key=env('SUPABASE_SERVICE_ROLE_KEY')
 const r=await fetch(env('SUPABASE_URL')+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error(fn+' '+(await r.text()).slice(0,160))
 return r.json()
}
const paths=['/oauth/token','/inquiry/real_name','/account/remain','/transfer/request','/request/result/group_key','/transfer/execute','/transfer/result']
Deno.serve(async req=>{
 const say=(x:unknown,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'private,no-store'}})
 if(req.method!=='POST'||Number(req.headers.get('content-length'))>20000||!await allowed(req))return new Response(null,{status:403})
 try{
  const b=await req.json(),d=b.d&&typeof b.d==='object'?b.d:{}
  if(b.fn==='work')return say(await rpc('gp_settle_work',{op:String(b.op),d}))
  if(b.fn==='user')return say(await rpc('gp_settle',{op:String(b.op),sid:String(b.sid||''),d}))
  if(b.fn==='push'){ // 알림은 이미 있는 gujopick-me가 보낸다
   const t=await rpc('gp_settle_work',{op:'devices',d:{member:b.member}})
   if(t.devices?.length)await fetch(env('SUPABASE_URL')+'/functions/v1/gujopick-me',{method:'POST',headers:{'Content-Type':'application/json','x-gp-inside':env('SUPABASE_SERVICE_ROLE_KEY')},body:JSON.stringify({op:'notify',sid:'',h:'',d:{devices:t.devices,h:t.handle,title:String(b.note?.title||'').slice(0,60),body:String(b.note?.body||'').slice(0,120),tab:b.note?.tab}}),signal:AbortSignal.timeout(12000)})
   return say({ok:true})
  }
  if(b.fn==='files')return say(await rpc('gp_me_files',{op:String(b.op),sid:String(b.sid||''),d}))
  if(b.fn==='slip'){ // 결제가 끝난 손님에게 주문 확인 메일을 한 번 보낸다. 보내는 일은 gujopick-me가 한다
   const m=await rpc('gp_me_files',{op:'mail',sid:'',d:{trust:true,letter:String(b.letter)}})
   if(m.to)await fetch(env('SUPABASE_URL')+'/functions/v1/gujopick-me',{method:'POST',headers:{'Content-Type':'application/json','x-gp-inside':env('SUPABASE_SERVICE_ROLE_KEY')},body:JSON.stringify({op:'slipMail',sid:'',h:'',d:m}),signal:AbortSignal.timeout(12000)})
   return say({ok:true})
  }
  if(b.fn==='relay'){ // 페이플은 등록한 고정 주소만 받는다. 서울 서버가 대신 보낸다
   const j=b.job;if(!['live','test'].includes(j?.hub)||!paths.includes(j.path)||typeof j.body!=='object')return say({ok:false},400)
   const task=await rpc('gp_seoul_enqueue',{payload:{hub:j.hub,path:j.path,body:j.body,auth:String(j.auth||'')}})
   if(!task)return say({ok:false,offline:true})
   for(const until=Date.now()+16000;Date.now()<until;){
    await new Promise(done=>setTimeout(done,400))
    const r=await rpc('gp_seoul_read',{task});if(r)return say(r)
   }
   return say({ok:false})
  }
  return say({},400)
 }catch(e){console.error('gp-settle',(e as Error).message);return new Response(null,{status:503})}
})
