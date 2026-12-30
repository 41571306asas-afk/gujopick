// 상담 채팅으로 가는 문. 운영 배포가 가진 서명(OIDC)만 받는다. 결제 함수와 나눠 두어 서로 영향을 주지 않는다.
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
// 회원 없이 서버가 하는 일은 운영 서버가 부를 때만 있다. 이 함수 자체가 운영 서버만 받으므로 trust 를 여기서 붙인다
const inside=new Set(['room','sweep','art'])
Deno.serve(async req=>{
 if(req.method!=='POST'||Number(req.headers.get('content-length'))>1300000||!await allowed(req))return new Response(null,{status:403})
 try{
  const b=await req.json(),d=b.d&&typeof b.d==='object'?b.d:{}
  delete d.trust;if(inside.has(b.op))d.trust=true
  return Response.json(await rpc('gp_talk',{op:String(b.op),sid:String(b.sid||''),d}),{headers:{'Cache-Control':'private,no-store'}})
 }catch(e){console.error('gp-talk',(e as Error).message);return new Response(null,{status:503})}
})
