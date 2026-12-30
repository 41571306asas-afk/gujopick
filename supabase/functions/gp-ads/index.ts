// 이벤트 추적 링크. 우리 사이트 서버(Vercel 운영)만 부를 수 있고, 누가 무엇을 볼 수 있는지는 DB 함수(gp_ads)가 로그인으로 확인한다.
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
Deno.serve(async req=>{
 const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
 if(req.method!=='POST'||Number(req.headers.get('content-length'))>9000||!await allowed(req))return new Response(null,{status:403})
 try{
  const {op,p,sid=''}=await req.json()
  if(typeof op!=='string'||op.length>20||!p||typeof p!=='object'||JSON.stringify(p).length>6000||typeof sid!=='string'||!/^(?:[a-f0-9]{64})?$/.test(sid))return reply({},400)
  const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/gp_ads',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({op,p,sid}),signal:AbortSignal.timeout(20000)})
  const data=await r.json()
  if(r.ok)return reply(data)
  // P0001 은 DB 함수가 사람에게 보여 주려고 쓴 안내문이다. 나머지 오류 내용은 밖으로 내보내지 않는다.
  if(data.code==='P0001')return reply({error:data.message})
  console.error('ads',data.code)
 }catch{}
 return reply({error:'입력 내용을 확인해 주세요.'},400)
})
