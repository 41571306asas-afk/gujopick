// 회원가입·로그인·신청. 요청 횟수는 손님 주소마다 센다.
// 우리 사이트 서버(Vercel)가 서명과 함께 보낸 손님 주소만 믿는다. 그 밖에는 부른 곳의 주소로 센다.
import {createRemoteJWKSet, jwtVerify} from "npm:jose@6"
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
Deno.serve(async req=>{
 const answer=(o:unknown,status=200)=>Response.json(o,{status,headers:{"cache-control":"no-store"}})
 if(req.method!=="POST")return answer({},405)
 try{
  const {op,p,sid,ip}=await req.json()
  if(typeof op!=='string'||typeof sid!=='string'||sid.length>100||!p||typeof p!=='object'||JSON.stringify(p).length>32000)return answer({error:"잘못된 요청입니다."},400)
  const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  const seen=spot(ip),caller=(req.headers.get('x-forwarded-for')||'unknown').split(',')[0].trim().slice(0,70)
  const source_id=seen&&await ours(req)?'v:'+seen:caller
  const r=await fetch(Deno.env.get('SUPABASE_URL')+"/rest/v1/rpc/gp_call",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({op,p,sid,source_id})})
  const data=await r.json()
  if(!r.ok){console.error("database",data.code);return answer({error:data.code==="P0001"?data.message:"저장에 실패했습니다. 입력 내용을 확인해 주세요."},400)}
  return answer(data,data.error?403:200)
 }catch{return answer({error:"요청을 처리하지 못했습니다."},400)}
})
