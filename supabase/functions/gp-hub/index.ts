// 웹플랫폼 저장소의 문. 구조픽 서버(Vercel)만 들어올 수 있고, 미리보기 배포는 이름 앞에 qa- 를 붙여 운영 자료와 섞이지 않는다.
import {createClient} from "npm:@supabase/supabase-js@2"
import {createRemoteJWKSet, jwtVerify} from "npm:jose@6"
const globalIssuer="https://oidc.vercel.com"
const issuers=[globalIssuer+"/itpick",globalIssuer].map(issuer=>({issuer,jwks:createRemoteJWKSet(new URL(issuer+"/.well-known/jwks"))}))
async function from(req:Request) {
 const token=req.headers.get("authorization")?.replace(/^Bearer /,"")||""
 if(!token||token.length>8192)return ""
 for(const {issuer,jwks} of issuers){
  try{
   const {payload}=await jwtVerify(token,jwks,{issuer,audience:"https://vercel.com/itpick",algorithms:["RS256"],requiredClaims:["exp","iat"]})
   const env=String(payload.environment||"")
   if(payload.owner_id==="team_HsgS6KzU3AllegPdh6AGdhD8"&&payload.project==="gujopick"&&["production","preview"].includes(env)&&payload.sub==="owner:itpick:project:gujopick:environment:"+env)return env
  }catch{}
 }
 return ""
}
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}})
const T=/^[a-z]{2,20}$/,okId=(v:unknown)=>typeof v==="string"&&v.length>0&&v.length<=120,okRev=(v:unknown)=>Number.isSafeInteger(v)&&(v as number)>=0
const bad=()=>new Response(null,{status:400}),reply=(v:unknown)=>Response.json(v,{headers:{"cache-control":"private,no-store"}})
Deno.serve(async req=>{
 if(req.method!=="POST")return new Response(null,{status:405})
 const env=await from(req);if(!env)return new Response(null,{status:403})
 const b=await req.json().catch(()=>null);if(!b||!/^(?:_|[a-z0-9]{6,24})$/.test(b.h||""))return bad()
 const h=(env==="preview"?"qa-":"")+b.h
 if(b.op==="read"){
  if(!Array.isArray(b.q)||b.q.length>200||!b.q.every((x:any)=>["get","list","count","sum","days"].includes(x?.o)&&T.test(x.t||"")&&(x.o!=="get"||okId(x.id))))return bad()
  const {data,error}=await db.rpc("gp_hub_read",{h,q:b.q});if(error){console.error("read",error.code);return new Response(null,{status:502})}
  return reply({r:data})
 }
 if(b.op==="commit"){
  if(!Array.isArray(b.reads)||!Array.isArray(b.writes)||b.reads.length>3000||b.writes.length>3000||![...b.reads,...b.writes].every((x:any)=>T.test(x?.t||"")&&okId(x.id)&&okRev(x.rev)))return bad()
  const {data,error}=await db.rpc("gp_hub_commit",{h,reads:b.reads,writes:b.writes});if(error){console.error("commit",error.code);return new Response(null,{status:502})}
  return reply({ok:data===true})
 }
 return bad()
})
